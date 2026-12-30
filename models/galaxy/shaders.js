// WebGL 2 · units in kpc. Authored density field, simulated stellar light.
export const common=`
precision highp float;
precision highp int;
precision highp sampler3D;
uniform vec3 eye,forward,right,above;
uniform vec2 extent,offset;
uniform float moving,dustStrength,amount;
uniform sampler2D surface;
uniform sampler3D noiseField;
#ifdef NEIGHBOR
uniform vec3 nursery;
#endif

float square(float x){return x*x;}
vec4 layers(vec2 p,float lod){
    vec4 raw=textureLod(surface,p*(1./38.4)+.5,lod)*(255./119.);
    return raw*raw*vec4(1.45,2.71,3.15,2.38);
}
vec2 bend(vec2 p,float rd){
    float curl=.68*p.x+.23*p.y;
    float z=.54*smoothstep(8.5,18.,rd)*(p.y+.31*p.x)/max(rd,1.);
    float corr=.032*sin(curl)*sin(p.x-1.35*p.y)+.026*sin(2.1*p.x-.36*p.y);
    return vec2(z+corr,1.+.95*smoothstep(7.1,18.,rd));
}
float dust(vec4 map,vec2 state,float z,float radius,float rough,vec4 base,vec4 grain){
    // A diffuse layer and a thinner, clumpier layer occupy distinct
    // heights. The gradients are generated in the disk's own coordinates.
    float lane=max(0.,map.b-.046);
    float broad=.162*state.y,fine=.044*state.y;
    float apron=smoothstep(5.46,12.,radius)*(.45+.55*rough);
    float coat=(.0165+.041*map.r+.062*map.g+.97*lane)*(.5/broad)*exp(-abs(z)/broad);
    float plane=abs(z-.027*base.g+.028*grain.g)/state.y;
    coat+=apron*.844*exp(-plane*15.76);
    float knot=smoothstep(-.32,.45,.77*base.b+grain.g-.54*grain.r);
    float trace=.32+1.32*knot;
    float cloud=abs(z+.073*base.b+.038*grain.g);
    float stringer=6.29*lane*(.5/fine)*exp(-cloud/fine);
    float sigma=coat*(.54+.46*rough*rough)+stringer*(.37+.63*rough*rough)*square(trace);
    // Some compact clouds extend above the diffuse layer, notably
    // along the central dust lanes. Keep the outer disc translucent.
    float elevated=abs(z-.34*base.b-.089*grain.g);
    float smoke=.18+1.96*smoothstep(-.05,.32,grain.g+.38*base.b+.53*grain.a);
    float plume=lane*lane*smoothstep(.19,1.72,lane);
    sigma+=plume*smoke*(1.22+4.34*(1.-smoothstep(3.72,9.4,radius)))*exp(-3.68*elevated);
    return dustStrength*sigma*(1.-smoothstep(11.83,17.5,radius));
}
const vec3 extinction=vec3(.73,1.03,1.60);

vec2 intersect(vec3 dir){
    vec3 h=vec3(18.6,18.6,4.);
    vec3 inv=1./(mix(vec3(-1.),vec3(1.),greaterThanEqual(dir,vec3(0.)))*max(abs(dir),vec3(.000001)));
    vec3 a=(-h-eye)*inv,b=(h-eye)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    return vec2(max(.0,max(max(lo.x,lo.y),lo.z)),min(min(hi.x,hi.y),hi.z));
}
vec4 curve(vec3 dir,vec2 limits){
    float dz=max(abs(dir.z),.001);
    float lens=mix(.68,.266,smoothstep(.08,.34,dz));
    float z0=(eye.z+dir.z*limits.x)*(dir.z<0.?-1.:1.);
    float z1=z0+(limits.y-limits.x)*dz;
    return vec4(asinh(z0/lens),asinh(z1/lens),z0,lens);
}

// For a camera in the disc, first sample a short interval uniformly
// in the transformed coordinate. A quadratic extension covers the rest.
// Invert the same schedule to find each star in the opacity layers.
vec2 scheduleFor(vec4 arc,float dz){
    float clearance=max(smoothstep(.03,1.42,abs(eye.z)),smoothstep(12.,18.,length(eye.xy)));
    if(clearance>=1.)return vec2(0.,1.);
    float focus=(1.-clearance)*(1.-smoothstep(.02,.46,dz));
#ifdef NEIGHBOR
    // In the disc concentrate samples on the near side of the dust.
    // Use the same monotone warp to look up transmission in the star pass.
    float reach=mix(3.38,1.27,focus);
    float y=(asinh((arc.z+reach*dz)/arc.w)-arc.x)/max(.00001,arc.y-arc.x);
#else
    float y=(asinh((arc.z+3.38*dz)/arc.w)-arc.x)/max(.00001,arc.y-arc.x);
#endif
    float start=.55*focus;
    float q=mix(.073+.927*clearance,clamp(y/.55,.128,1.),focus);
    return vec2(start,q);
}
float atFraction(float u,vec2 state){
    float z=max(0.,u-state.x)/(1.-state.x);
    return u*state.y+(1.-state.y)*z*z;
}
float toFraction(float v,vec2 state){
    float t=state.x;
    float q=state.y;
    float d=v-q*t;
    if(d<=0.)return v/q;
    float k=(1.-q)/square(1.-t);
    return t+2.*d/(q+sqrt(q*q+4.*k*d));
}
`;

// Material of the young, illuminated bubble in the two nearby galaxies.
// Evaluate once per model on the GPU. Cube coordinates stay in world space.
export const bubble=`
precision highp float;
precision highp sampler3D;
uniform sampler3D noiseField;
uniform vec3 nursery;
uniform int face;
in vec2 uv;
out vec4 material;
void main(){
    vec3 axis=face==0?vec3(1.,-uv.y,-uv.x):face==1?vec3(-1.,-uv.y,uv.x):
              face==2?vec3(uv.x,1.,uv.y):face==3?vec3(uv.x,-1.,-uv.y):
              face==4?vec3(uv.x,-uv.y,1.):vec3(-uv.x,-uv.y,-1.);
    vec3 u=normalize(axis);
    vec3 s=u*vec3(.12,.19,.26)+nursery.xyx;
    vec4 a=textureLod(noiseField,s,0.)-.5;
    vec4 b=textureLod(noiseField,s.zxy*2.73+.093*a.xyz,0.)-.5;
    vec4 c=textureLod(noiseField,s.yzx*6.7+.14*b.yzw+.13*a.gbr,0.)-.5;
    vec4 f=textureLod(noiseField,s*17.8+.32*b.xyz+.24*c.yzx,0.)-.5;
    float swath=.88*u.z+.31*u.y-.25*u.x+.66*a.g+.22*b.r-mix(.45,.25,nursery.z);
    swath+=.11*a.a+.083*b.g+.078*c.r;
    float fold=swath+.14*c.g+.066*f.b+.047*f.a;
    float knots=smoothstep(-.14,.35,a.r+.61*b.a+.34*c.b+.25*f.g);
    float cloud=1.-smoothstep(.03,.41,abs(fold-.17));
    float band=(1.-smoothstep(-.34,.11,fold))*(.4+.67*knots);
    float wisp=1.-smoothstep(.014,.146,abs(fold+.087));
    float line=1.-smoothstep(.003,.057,abs(fold+.099+.06*c.b));
    float split=1.-smoothstep(.002,.031,abs(fold+.22+.23*b.g-.096*c.r));
    float lace=1.-smoothstep(.004,.054,abs(c.g+.28*f.r+.45*b.b-.17));
    float ash=clamp(.7+1.76*b.b+1.25*c.a+.87*f.g,.04,1.72);
    float depth=cloud*cloud*ash*(2.05+3.15*knots);
    vec3 hue=mix(vec3(.98,.48,.31),vec3(1.,.396,.30),nursery.z);
    float knotLight=smoothstep(-.11,.29,b.a+.69*c.g+.55*f.a);
    vec3 filaments=hue*band*(.17+.85*knots)*(wisp*.44+(.35+.72*knotLight)*(line*.86+.58*split)+.16*ash+.47*lace);
    filaments+=vec3(.23,.46,.95)*(1.-cloud)*knots*(.065+.21*line)*ash;
    material=sqrt(vec4(filaments,depth)/vec4(2.,2.,2.,9.));
}
`;

export const march=`
in vec2 uv;
layout(location=0) out vec4 outLight;
layout(location=1) out vec4 nearT;
layout(location=2) out vec4 farT;
float disk(float height,float z){return (.5/height)*exp(-abs(z)/height);}
vec3 lightAt(vec3 p,vec4 map,float r,vec2 state,float z,float rough){
    const vec3 late=vec3(1.,.728,.529);
    const vec3 warm=vec3(.886,.903,.96);
    const vec3 young=vec3(.367,.681,1.46);
    const vec3 core=vec3(1.59,.728,.25);
    const vec3 nebula=vec3(2.13,.318,.491);
    float height=state.y;
    float outer=1.-smoothstep(12.2,18.,r);
    float smoothDisc=exp(-r*.224);
    float thin=disk(.167*height,z);
    float thick=disk(.92*height,z);
    float warmDisc=smoothDisc*(.14+3.11*map.r*map.r)*.204;
    float hotDisc=exp(-r*.138)*1.40*map.g;
    float gasDisc=map.a*exp(-r*.087)*4.89;
    float mixed=.256+.744*rough;
    vec3 starlight=warm*thin*warmDisc*mixed+late*thick*smoothDisc*.031;
    starlight+=young*hotDisc*disk(.053*height,z)*mixed*mixed*mixed;
    starlight+=nebula*gasDisc*disk(.023+.009*map.a,z)*rough*rough;
#ifdef NEIGHBOR
    // ESO-derived light and H II proxies. No central Milky Way bar or
    // Andromeda bulge is superimposed on either of these systems.
    float old=map.r*map.r;
    rough=mix(rough,1.,.5*smoothstep(5.,25.,abs(eye.z)));
    float shift=clamp(map.g*2.3,0.,1.);
    vec3 disc=mix(vec3(1.,.766,.59),vec3(.59,.72,1.),.27+.58*shift);
    starlight=disc*old*(disk(.162*height,z)*.53*mix(.74,1.,rough)+disk(.49*height,z)*.24);
    starlight+=vec3(.29,.55,1.15)*map.g*disk(.076*height,z)*(.34+.58*rough*rough);
    starlight+=vec3(1.45,.24,.32)*map.a*disk(.045*height,z)*(.24+.62*rough*rough);
    starlight*=.81+.19*outer;
#elif defined(ANDROMEDA)
    // A warm spheroid and a broad old inner disc. The paired rings and
    // lanes come from the separate M31 atlas rather than the Galactic bar.
    float c=length(vec3(p.xy,p.z*1.43));
    vec3 ivory=vec3(1.22,.88,.61);
    starlight+=ivory*(.49*exp(-c*.86)+1.34*exp(-c*2.48)+25.4*exp(-c*8.1)+160.*exp(-c*33.));
    starlight+=vec3(.94,.89,.82)*disk(.34*height,z)*exp(-r*.282)*.077;
#else
    // The bar has a thick centre and broad, tapered ends.
    vec2 q=vec2(dot(p.xy,vec2(-.898794,.438371)),dot(p.xy,vec2(-.438371,-.898794)));
    float a=square(q.x/4.26);
    float b=square(q.y/.91);
    float s=sqrt(a*a+b*b+square(p.z/.333));
    float bar=exp(-s*1.09);
    starlight+=bar*(.182*late+.239*warm*rough);
    float c=length(vec3(p.xy,p.z*1.76));
    starlight+=core*(.457*exp(-c*1.72)+21.9*exp(-c*10.23)+139.*exp(-c*32.)+.010*exp(-c*.49));
#endif
    return starlight*outer*(1.-smoothstep(1.5,3.9,abs(p.z)));
}
#ifdef NEIGHBOR
// Attenuate light in the cavity around the young associations.
// The thin illuminated surfaces are evaluated at their actual intersections.
void association(vec3 p,float t,vec4 grain,vec4 base,vec4 clump,vec4 map,
                 float resolved,inout vec3 source,inout float optical){
    vec3 local=p-vec3(nursery.xy,.01);
    float zone=dot(local,local)+2.*p.z*p.z;
    float w=(1.-smoothstep(.43,1.48,zone))*resolved;
    float billows=grain.b+.58*base.r+.33*clump.g;
    float bank=smoothstep(-.1,.17,billows);
    float hollow=1.-smoothstep(.018,.249,zone);
    float edge=1.-smoothstep(.024,.131,abs(billows-.04));
    optical*=1.+w*((.14+1.54*bank+.82*edge)*(1.-.85*hollow)-1.);
    source*=1.-w*(.10+.46*bank);
    vec3 hot=vec3(.23,.43,.78)*(.053+.27*nursery.z)*hollow;
    vec3 rim=vec3(1.,.27,.21)*(.021+.54*map.a)*edge;
    source+=w*smoothstep(.065,.42,t)*(hot+rim);
}
uniform highp samplerCube bubbleMap;
vec4 wall(vec3 pos,float radius,float crossing,float range,float level){
    float envelope=level*smoothstep(.08,.33,range)*smoothstep(.28,.78,crossing/radius);
    vec4 raw=textureLod(bubbleMap,pos,log2(max(1.,range*.30/radius)));
    return raw*raw*vec4(2.,2.,2.,9.)*envelope;
}
#endif
// Per-pixel Cranley-Patterson rotation keeps near-plane samples
// stratified even when the observer is embedded in the disc.
float stratification(){
    // Neighbouring pixels cover different parts of the ray interval.
    // Keep this deterministic so a stationary view never crawls.
    // A small hashed offset breaks up the lattice at bright cloud edges.
    uvec2 p=uvec2(gl_FragCoord.xy);
    uint h=(p.x+37031u*p.y)*747796405u;
    h=((h>>16u)^h)*277803737u;
    float shift=float(h)*(.12/4294967296.);
    return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+shift);
}
void main(){
    vec2 q=(uv-offset)*extent;
    vec3 dir=normalize(forward+right*q.x+above*q.y);
    vec2 limits=intersect(dir);
    vec3 trans=vec3(1.);
    vec3 sum=vec3(0.);
    nearT=vec4(1.);
    farT=vec4(1.);
    if(limits.y<=limits.x){outLight=vec4(0.,0.,0.,1.);return;}
    int stride=moving>.5?8:14;
    int n=stride*8;
    float start=limits.x,last=limits.y;
    float dz=max(abs(dir.z),.001);
    vec4 arc=curve(dir,limits);
    float ds=(arc.y-arc.x)/float(n);
    vec2 schedule=scheduleFor(arc,dz);
    float lens=arc.w,a=arc.x,z0=arc.z;
    float jitter=stratification();
    float radial=length(dir.xy);
    vec4 front=vec4(0.),back=vec4(0.);
#ifdef NEIGHBOR
    vec2 direction=normalize(-nursery.xy);
    vec3 origin=eye-vec3(nursery.xy+direction*.09,.02);
    float radius=mix(.276,.344,nursery.z);
    float mid=-dot(origin,dir);
    float depth2=radius*radius-dot(origin,origin)+mid*mid;
    float crossing=sqrt(max(0.,depth2));
    float tFront=mid-crossing,tBack=mid+crossing;
    float weight=1.-smoothstep(3.8,10.,length(origin));
    vec4 frontWall=vec4(0.),backWall=vec4(0.);
    if(crossing>0.&&weight>0.){
        frontWall=wall(origin+dir*tFront,radius,crossing,tFront,weight);
        backWall=wall(origin+dir*tBack,radius,crossing,tBack,weight*.69);
    }
#endif
    int next=stride,index=0;
    for(int i=0;i<n;i++){
        float tip=float(i+1);
        float warped=float(n)*atFraction(tip/float(n),schedule);
        float endOfStep=(i==n-1)?last:limits.x+(lens*sinh(a+ds*warped)-z0)/dz;
        float width=max(0.,endOfStep-start);
#ifdef NEIGHBOR
        float entry=start;
#endif
        float phase=fract(jitter+.6180339*float(i));
        float t=start+width*mix(.5,phase,.89);
        start=endOfStep;
        vec3 p=eye+dir*t;
        float r=length(p.xy);
        if(r<18.){
            vec2 state=bend(p.xy,r);
            float z=p.z-state.x;
            // Far above the cold disc the young layer is negligible.
            // Integrate the smooth old light without sampling the atlas
            // or turbulence. Retain the near limit inside the thick disc.
            if(abs(z)>max(1.38,1.08*state.y)&&t>=4.4){
                sum+=lightAt(p,vec4(0.),r,state,z,1.)*(.715*width)*trans;
            }else{
                // Sample the same arm scale when dragging. The wider moving
                // interval still sets the path length for optical integration.
                float filterWidth=width*(moving>.5?.609:1.);
                float lod=log2(max(1.,radial*filterWidth*11.25));
                #ifdef NEIGHBOR
                // Break up repeated cells in long exposures across the disc.
                vec3 offset3=vec3(.135*sin(p.y*.78+p.z),.105*sin(p.x*.46-p.y*.27),.18*sin(.91*p.x+.86*p.y));
                vec4 base=textureLod(noiseField,p*vec3(.311,.288,.41)+offset3,0.)-.5;
#else
                vec4 base=textureLod(noiseField,p*vec3(.311,.288,.41),0.)-.5;
#endif
                vec4 grain=textureLod(noiseField,p.yzx*1.19+.21*base.zxy,0.)-.5;
                float inPlane=1.-smoothstep(.26,.88,abs(z));
                float rough=clamp(1.+(base.r*1.34+grain.b*1.37)*inPlane,.10,2.1);
                float hot=.064+abs(grain.r+.61*grain.g-.67*base.r);
                float needle=square(.104/hot);
                float atom=.5+grain.r*inPlane;
                vec2 ripple=base.gb*min(.39,abs(z)*1.35)+(.052*grain.ga+.018*base.ba)*inPlane;
                vec4 map=layers(p.xy+ripple,max(lod*.73,log2(1.+2.7*abs(z))));
                z-=(.094*base.a+.041*grain.a)*inPlane;
                vec3 source=lightAt(p,map,r,state,z,rough);
                source*=.27+1.78*square(atom)+.77*needle*inPlane;
                // The map resolves arm-scale structures. Near the camera
                // resolve their light into stars instead of flying through
                // a uniform luminous voxel. Leave distant lanes unchanged.
                float mixNear=1.-smoothstep(.75,4.4,t);
                float opening=smoothstep(.06,1.275,t);
                float opacity=dust(map,state,z,r,rough,base,grain);
                source/=1.+.091*opacity;
                float sigma=opacity/(1.+.253*mixNear*opacity);
                float optical=sigma*width*(.024+.976*opening);
                source*=(.013+.987*opening)*(1.-.475*mixNear)/(1.+.476*mixNear*dot(source,vec3(.2,.67,.13)));
                // Shape a narrow, broken dust front in world space. Fade it
                // into the existing arm field when the ray cannot resolve it.
                float resolved=inPlane*(1.-smoothstep(.054,.225,filterWidth));
                vec4 clump=vec4(0.);
                if(resolved>0.||t<4.4){
                    clump=textureLod(noiseField,mat3(1.83,.91,-1.79, -1.76,1.84,-.86, .94,1.72,1.88)*p
                        +.29*grain.yzw+.24*base.yzw,0.)-.5;
                    // Warp and illuminate the same ridge. Keep the fine edge tied to
                    // the cloud, even when the camera and sampling distance vary.
                    float front=grain.g+.67*base.b-.41*base.g+.38*clump.r;
                    float filament=1.-smoothstep(.018,.147,abs(front-.06));
                    float bank=smoothstep(-.12,.18,front);
                    float lane=resolved*smoothstep(.055,.58,map.b);
                    float edge=1.-smoothstep(.0,.116,abs(front+.104));
                    // Dust ridges and the lit side of the same cloud occupy
                    // different heights. All detail is fixed in world space.
                    float sites=clamp(map.g*.87+map.a*.53,0.,1.);
                    float knot=smoothstep(.04,.34,grain.b+.70*base.r+.54*clump.b);
                    float strand=1.-smoothstep(.018,.136,abs(front+.124));
                    float branch=clump.g+.67*grain.r-.57*grain.a;
                    float seam=1.-smoothstep(.018,.124,abs(branch+.38*front));
                    float scatter=.65+1.35*knot+.51*strand;
                    optical*=1.+lane*(1.40*filament+.50*bank+.98*seam-.59);
                    source*=1.+resolved*(.51*clump.g+.34*edge-.16*bank-.20*seam);
                    source*=mix(vec3(1.),vec3(.98,1.,1.03)*scatter,sites*resolved*.83);
                    source+=vec3(.30,.55,.95)*(edge*knot*sites*resolved*map.g*.33);
                }
#ifdef NEIGHBOR
                if(t<4.4){
                    float fold=grain.g+.75*base.b-.55*base.g+.25*clump.r;
                    float vein=1.-smoothstep(.018,.161,abs(fold-.11));
                    float bank=smoothstep(-.21,.22,fold);
                    float fill=clamp(.79+1.26*clump.g+.87*grain.r+.65*base.g,.04,2.);
                    optical*=mix(1.,square(.14+1.63*bank+vein),mixNear);
                    source*=mix(1.,(.28+.95*fill*fill+.65*vein)*(1.-.68*bank),mixNear);
                }
                association(p,t,grain,base,clump,map,resolved,source,optical);
#else
                if(t<4.4){
                    float fine=1.-smoothstep(.016,.082,filterWidth);
                    // Inside the spiral arms, compact dust concentrations
                    // displace the optical emission and absorb light from
                    // more distant stars. The fields share world coordinates.
                    float turbulence=grain.g+.79*base.b-.53*base.g+.31*fine*clump.r;
                    float vein=1.-smoothstep(.012,.182,abs(turbulence-.123));
                    float cavity=smoothstep(-.21,.22,turbulence);
                    float veil=.082+1.69*cavity+1.05*vein;
                    optical*=mix(1.,veil*veil,mixNear);
                    float rim=1.-smoothstep(.0,.174,abs(turbulence+.13));
                    float fill=clamp(.77+3.26*(fine*clump.g+.64*grain.r+.51*base.g),0.,2.08);
                    float stars=.23+.64*square(fill)+1.14*square(rim);
                    float thread=1.-smoothstep(.012,.117,abs(grain.a-.42*base.r+.27*clump.a+.32*turbulence));
                    stars*=1.+fine*(.49*thread-.08);
                    optical*=1.+fine*mixNear*(.61*thread-.066);
                    source*=mix(1.,stars*(1.-.77*cavity),mixNear);
                }
#endif
                // Approximate light scattered locally at cloud surfaces.
                float cover=opacity/(1.+.31*opacity);
                vec3 field=vec3(.78,.69,.52)*(.0049+.031*exp(-.24*r));
                field+=vec3(.31,.66,.95)*(.008*map.g+.003*map.r);
                source+=cover*field*opening*(1.-.53*mixNear);
                // Integrate constant emission and extinction over the
                // interval. Use the small-depth limit for transparent gas.
                vec3 tau=extinction*optical;
                vec3 pass=exp(-tau);
                vec3 weight=mix(1.-.5*tau,(1.-pass)/max(vec3(.0003),tau),step(vec3(.001),tau));
                sum+=source*trans*weight*width;
                trans*=pass;
                if(trans.r<.001)break;
            }
        }
#ifdef NEIGHBOR
        // Sample each boundary once in the star transmission sequence.
        // The optical depths are independent of the number of march steps.
        if(tFront>=entry&&tFront<endOfStep){
            sum+=trans*frontWall.rgb;
            trans*=exp(-extinction*frontWall.a);
        }
        if(tBack>=entry&&tBack<endOfStep){
            sum+=trans*backWall.rgb;
            trans*=exp(-extinction*backWall.a);
        }
#endif
        // Eight deep opacity samples. Compress the low end before UNORM8.
        if(i+1==next){
            if(index<4)front[index]=sqrt(trans.r);
            else back[index-4]=sqrt(trans.r);
            index++;
            next+=stride;
        }
    }
    nearT=front;farT=back;
    // Only adapt the diffuse light when the observer is in the disc.
    float adapt=1.+.235*(1.-smoothstep(.09,1.38,abs(eye.z)));
    outLight=vec4(sum*(adapt*amount),1.);
}
`;

export const transmission=`
uniform highp sampler2D nearDepth,farDepth;
float screenDust(vec3 dir,float d,vec2 uv){
    if(dustStrength<=0.)return 1.;
    vec2 limits=intersect(dir);
    if(d<=limits.x||limits.y<=limits.x)return 1.;
    vec4 arc=curve(dir,limits);
    float z=arc.z+max(abs(dir.z),.001)*(d-limits.x);
    float v=clamp((asinh(z/arc.w)-arc.x)/max(.00001,arc.y-arc.x),0.,1.);
    vec2 schedule=scheduleFor(arc,max(abs(dir.z),.001));
    float slice=8.*clamp(toFraction(v,schedule),0.,1.);
    int i=min(7,int(slice));
    vec4 a=textureLod(nearDepth,uv,0.),b=textureLod(farDepth,uv,0.);
    float hi=i>=4?b[i-4]:a[i];
    float lo=i==0?1.:(i<=4?a[i-1]:b[i-5]);
    return mix(lo,hi,slice-float(i));
}
`;

export const vertex=transmission+`
layout(location=0) in vec3 star;
layout(location=1) in vec4 pigment;
uniform float px,compensation;
uniform vec2 pixels;
out vec2 where;
out vec4 kernel;
uniform bool localTile;
out vec3 power;
// Adjacent tiles share the same global coordinate system. Hash fixed cells,
// never the camera, and extinguish stars before they leave the neighbourhood.
uint cycle(inout uint seed){
    seed^=seed<<13u;
    seed^=seed>>17u;
    seed^=seed<<5u;
    return seed;
}
float unit(inout uint state){return float(cycle(state))*(1./4294967296.);}
vec3 nearby(out vec4 light){
    const float spacing=1.52;
    vec2 cell=floor(eye.xy/spacing)+vec2(gl_InstanceID%3-1,gl_InstanceID/3-1);
    // Reserve one in four blocks for small, irregular associations. The
    // same bright members survive all LODs. No new particles or buffers.
    uint id=uint(gl_VertexID);
    // Keep adjacent groups of invocations on the same path.
    bool member=(id&192u)==64u;
    uint seed=uint((cell.x+37.)*128.+cell.y+51.)*2246822519u
              +(member?(id&~15u):id)*3266489917u;
    cycle(seed);
    float u=unit(seed);
    float v=unit(seed);
    vec2 location=(cell+vec2(u,v))*spacing;
    float height=0.;
    vec3 scatter=vec3(0.);
    if(member){
        float low=unit(seed);
        height=(low+unit(seed)-1.)*.136;
        float radius=.016+.070*square(unit(seed));
        seed^=(id+13u)*2654435761u;
        cycle(seed);
        float sx=unit(seed);
        float sy=unit(seed);
        float sz=unit(seed);
        scatter=(vec3(sx,sy,sz)-.5)*radius*(.31+2.4*square(unit(seed)));
        // Reflect offsets at tile boundaries so a neighbour never appears
        // or disappears when the observer moves into the adjacent tile.
        vec2 rel=vec2(u,v)*spacing+scatter.xy;
        location=cell*spacing+spacing-abs(spacing-abs(rel));
    }
    // Beyond the tile fade the star contributes exactly zero, regardless of z.
    vec2 delta=location-eye.xy;
    // Before reading the atlas, reject stars outside the horizontal
    // frustum even at their largest possible depth.
    float farthest=dot(delta,forward.xy)+abs(forward.z)*spacing;
#ifdef NEIGHBOR
    // A rolled camera has a vertical component in its right vector.
    // Only reject stars certainly outside the tilted frustum.
    float extentZ=abs(right.z)*spacing;
#else
    const float extentZ=0.;
#endif
    if(dot(delta,delta)>=spacing*spacing||
       abs(dot(delta,right.xy))-extentZ>farthest*(1.081+abs(offset.x))*extent.x){
        light=vec4(0.);return vec3(0.);
    }
    float r=length(location);
    vec2 state=bend(location,r);
    vec4 map=layers(location,.25);
    float youth=unit(seed);
    float tint=smoothstep(0.,.9,.56*map.g+.63*map.a+.37*youth);
    float scale,z;

    // The small associations occupy the young thin disc. Keep each
    // member in 3D, including offsets along the sight line.
    if(member){
        z=height+scatter.z;
        scale=1.;
        youth=.46+.54*youth;
    }else{
        float s=unit(seed);
        float t=unit(seed);
        z=s+t+unit(seed)-1.5;
        scale=unit(seed)>.94?1.93:mix(.69,.17,tint)*state.y;
    }
    vec3 position=vec3(location,state.x+z*scale);
    float d=distance(eye,position);
    float edge=smoothstep(.010,.042,d)*(1.-smoothstep(.93,spacing,d));
    float level=(.57+.30*map.r+.31*map.g+.16*map.a)*edge*(1.-smoothstep(13.2,17.9,r));
    if(member)level*=.68+.54*tint;
#ifdef NEIGHBOR
    // Let the local groups follow the atlas. Scale by the regional
    // population instead of uniformly lighting each neighbouring tile.
    float site=smoothstep(.045,.48,map.g+.73*map.a);
    float bar=nursery.z*smoothstep(.22,.70,map.r)*(1.-site);
    youth=mix(youth,.27,bar*.47);
    level*=member?.46+1.46*site: .81+.23*tint;
#endif
    vec3 warm=vec3(1.,.68,.38);
    vec3 hot=vec3(.44,.73,1.);
    light.rgb=mix(mix(warm,vec3(1.),smoothstep(.02,.44,youth)),hot,smoothstep(.31,.99,youth+tint*.5))*level;
    // Both render budgets keep the same bright end while moving.
    float flux=unit(seed);
    light.a=pow(gl_VertexID<10240?.64+.36*flux:.64*flux,1.52);
    return position;
}
void main(){
    where=vec2(0.);kernel=vec4(0.);
    vec4 light=pigment;
    vec3 p=star;
    if(localTile)p=nearby(light);
    vec3 v=p-eye;
    float depth=dot(v,forward);
    vec2 centre=vec2(dot(v,right),dot(v,above))/max(.0001,depth)/extent+offset;
    if(depth<.0001||light.g<=.0||any(greaterThan(abs(centre),vec2(1.08)))){
        gl_Position=vec4(-4.,0.,0.,1.);
        gl_PointSize=1.;
        power=vec3(0.);
        return;
    }
    gl_Position=vec4(centre,0.,1.);
    where=(centre*.5+.5)*pixels;
    float r=length(v);
    float alpha=screenDust(v/r,r,centre*.5+.5);
    float m=light.a;
    float scale=34./max(.34,r);
    float peak=pow(m,34.);
    float strength=.014+.065*m+.103*m*m+1.04*peak*m*m;
    if(!localTile){
        float blue=smoothstep(.68,1.,light.b);
        strength*=1.19+blue*(1.52+1.09*m*m);
    }
    // Keep the brightest points at the same power while dragging.
    // Fade undersampled faint stars before switching draw counts.
    if(localTile){
        strength*=.282+.798*smoothstep(.17,.605,m);
        if(moving>.5)strength*=1.+.066*(1.-smoothstep(.52,.9,m));
    }else if(moving>.5){
        strength*=1.+compensation*(1.-smoothstep(.50,.96,m));
    }
    float diameter=(1.82+2.32*peak)*pow(scale,.30)*px;
#ifdef NEIGHBOR
    if(!localTile){
        strength*=1.29+1.62*smoothstep(9.,70.,r);
        diameter*=1.+.59*smoothstep(10.,80.,r);
    }
#endif
    if(localTile){
        diameter=(2.52+4.67*peak)*pow(1.1/max(.049,r),.325)*px;
        float nearStar=1.-smoothstep(.035,.34,r);
        strength*=(4.03+.96*(1.-peak))*(1.+.39*nearStar);
        diameter*=1.+.31*nearStar;
    }
#ifdef NEIGHBOR
    // Subpixel stellar cores keep their energy while staying crisp.
    if(localTile){
        diameter*=.84+.13*peak;
        strength*=1.28;
    }
#endif
    float base=square(min(diameter,22.));
    float halo=localTile?1.-smoothstep(.08,.42,r):0.;
    vec2 area=vec2(.0131,.0393+.013*halo)*base;
    vec2 filtered=area+vec2(.085);
    kernel=vec4(-.5/filtered,vec2(1.,.079+.014*halo)*area/filtered);
    // Keep the wings inside the sprite when a close star grows.
    gl_PointSize=clamp(ceil(diameter*(1.18+.49*halo)+1.25),3.,40.);
    vec3 tint=pow(vec3(alpha),extinction*(2./extinction.r));
    power=light.rgb*tint*strength*(localTile?1.:amount)*pow(scale,.187);
}
`;

export const point=`
precision highp float;
in vec3 power;
in vec2 where;
in vec4 kernel;
out vec4 outLight;
void main(){
    // Convolve the two components of the stellar profile with the pixel
    // footprint. Do not quantize the projected centre to a pixel.
    vec2 p=gl_FragCoord.xy-where;
    float r2=dot(p,p);
    float x=dot(exp(r2*kernel.xy),kernel.zw);
    // A radial taper avoids the square cutoff at the sprite boundary.
    x*=1.-smoothstep(2.64,4.42,-r2*kernel.y);
    outLight=vec4(power*x,0.);
}
`;

export const display=`
precision highp float;
uniform highp sampler2D light,suns;
uniform vec2 texel;
uniform float soft;
uniform bool probe;
uniform float exposure;
in vec2 uv;
out vec4 outColour;
void main(){
    vec2 c=uv*.5+.5;
    vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
    vec3 field=texture(light,c).rgb*.798;
    field+=.0505*(texture(light,c+x).rgb+texture(light,c-x).rgb+
                 texture(light,c+y).rgb+texture(light,c-y).rgb);
    if(soft>.001){
        vec2 a=1.1*(x+y),b=1.1*(x-y);
        vec3 wide=.25*(texture(light,c+a).rgb+texture(light,c-a).rgb+
                       texture(light,c+b).rgb+texture(light,c-b).rgb);
        field=mix(field,wide,.595*soft);
    }
    vec3 sparkle=texture(suns,c).rgb;
    if(probe){
        outColour=vec4(field.g,sparkle.g,0.,1.);
        return;
    }
    // Lift unresolved starlight in the plane without whitening the cores
    // of the resolved stars or lifting the empty sky.
    vec3 rgb=(1.147*field+sparkle)*exposure;
    rgb=max(vec3(.0),rgb-vec3(.0003));
    float level=dot(rgb,vec3(.233,.64,.127));
    vec3 scaled=rgb/(rgb+.81);
    scaled=mix(scaled,vec3(1.),smoothstep(.59,6.3,level)*.17);
    outColour=vec4(vec3(.011,.019,.037)+pow(scaled,vec3(.632))*.983,1.);
}
`;
