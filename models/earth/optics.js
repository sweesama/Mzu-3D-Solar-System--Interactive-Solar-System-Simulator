// Earth-local optical model. See README.md for approximations and sources.
export const radiusKm=6371;
const cap=60;
export function gauss(count){
    const pairs=[];
    for(let i=0;i<count;i++){
        let x=Math.cos(Math.PI*(i+.75)/(count+.5)),derivative;
        for(let k=0;k<9;k++){
            let prev=1,now=x;
            for(let n=2;n<=count;n++){
                const next=((2*n-1)*x*now-(n-1)*prev)/n;
                prev=now;now=next;
            }
            derivative=count*(x*now-prev)/(x*x-1);
            const step=now/derivative;
            x-=step;
            if(Math.abs(step)<1e-14)break;
        }
        pairs.push([(1-x)*.5,1/((1-x*x)*derivative*derivative)]);
    }
    return pairs;
}
export function makeColumns(T){
    // Air, low haze, ozone and upper aerosol density columns. Parameterise
    // the grazing region with horizon distance and path length to space.
    const K=radiusKm,top=K+cap,H=Math.sqrt(cap*(2*K+cap)),lut=new Uint16Array(128*32*4);
    const rule=gauss(48);
    for(let y=0;y<32;y++){
        const rho=H*y/31,r=Math.sqrt(K*K+rho*rho),d0=Math.max(0,top-r);
        for(let x=0;x<128;x++){
            const d=d0+(H+rho-d0)*x/127;
            const v=d<1.e-10?r:((top-r)*(top+r)-d*d)/(2*d);
            let air=0,dust=0,ozone=0,thin=0;
            for(let i=0;i<rule.length;i++){
                const s=d*rule[i][0],w=d*rule[i][1];
                const h=Math.sqrt(r*r+s*(2*v+s))-K;
                air+=Math.exp(-h/8)*w;
                dust+=Math.exp(-h/1.2)*w;
                thin+=Math.exp(-h/4.0)*w;
                ozone+=Math.max(0,1-Math.abs(h-25)/15)*w;
            }
            const at=4*(x+128*y);
            lut[at]=T.DataUtils.toHalfFloat(air);lut[at+1]=T.DataUtils.toHalfFloat(dust);
            lut[at+2]=T.DataUtils.toHalfFloat(ozone);lut[at+3]=T.DataUtils.toHalfFloat(thin);
        }
    }
    const table=new T.DataTexture(lut,128,32,T.RGBAFormat,T.HalfFloatType);
    table.internalFormat='RGBA16F';
    table.minFilter=table.magFilter=T.LinearFilter;
    table.generateMipmaps=table.flipY=false;
    table.needsUpdate=true;
    return table;
}

// Three r128 catches texImage* exceptions internally. A GL error alone
// cannot distinguish a missing storage allocation in that case. Inspect a
// real attachment once on upload, restoring the renderer’s framebuffer.
export function upload(renderer, texture) {
    const gl = renderer.getContext();
    renderer.initTexture(texture);
    const handle = renderer.properties.get(texture).__webglTexture;
    if (!handle || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Earth texture upload');
    // Half-float filtering is available even on implementations without
    // a renderable RGBA16F attachment.
    if (texture.internalFormat === 'RGBA16F' && !gl.getExtension('EXT_color_buffer_float') &&
        !gl.getExtension('EXT_color_buffer_half_float')) return;
    const current = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
    const fbo = gl.createFramebuffer();
    if (!fbo) throw Error('Earth validation framebuffer');
    try {
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo);
        if (texture.isDataTexture3D) {
            gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, handle, 0, texture.image.depth - 1);
        } else {
            gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, handle, 0);
        }
        const status = gl.checkFramebufferStatus(gl.DRAW_FRAMEBUFFER);
        if (gl.getError() !== gl.NO_ERROR || status !== gl.FRAMEBUFFER_COMPLETE)
            throw Error('Missing Earth texture storage');
    } finally {
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, current);
        gl.deleteFramebuffer(fbo);
    }
}


export const vertexShader=`
varying vec3 vPosition;
void main(){
    vPosition=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

// Optional cloud transport is supplied by the low-orbit lens on demand.
export function earthFragment(weatherLayer='') {
    return `
// Distances in km. s=0 is closest approach along the straight camera ray.
uniform highp sampler2D columns;
uniform vec3 eye,star,solar;
uniform vec4 occult;
uniform vec3 depthLaw,axis;
uniform vec2 nodes[6];
uniform float exposure,weather,angularRadius;
uniform sampler2D dayMap,nightMap,weatherMap;
varying vec3 vPosition;
const float R=6371.;
const float H2=60.*(2.*R+60.);
const float TAU=6.28318530718;
const vec3 rayleigh=vec3(.005802,.013558,.0331);
const float haze=.00421;
const float mist=.0004;
// Approximate Chappuis absorption for 300 DU, 680 / 550 / 440 nm.
const vec3 ozone=vec3(.00065,.001881,.000085);
float sq(float x){return x*x;}
float root(float x){return sqrt(max(0.,x));}
// This lookup represents the column seen from a height in a clear direction.
// The caller clips the region hidden by Earth, including oblique tangents.
vec3 toSpace(float h,float rho,float elevation){
    float cap=60.-h;
    float extent2=cap*(2.*R+60.+h);
    float bound=root(elevation*elevation+extent2);
    float d=elevation>0.?extent2/max(bound+elevation,1.e-12):bound-elevation;
    vec2 q=clamp(vec2((d-cap)/(sqrt(H2)+rho-cap),rho/sqrt(H2)),0.,1.);
    vec4 path=textureLod(columns,(vec2(127.,31.)*q+.5)/vec2(128.,32.),0.);
    return exp(-path.r*rayleigh-path.g*haze-path.b*ozone-path.a*mist);
}
vec3 towardEye(float s,float g){
    float r2=clamp(g+s*s,0.,H2);
    return toSpace(r2/(root(R*R+r2)+R),root(r2),-s);
}
// Keep the Moon, displayed solar diameter and penumbra of the main viewer.
// Supply their relative positions in units of the local Earth's radius.
float eclipse(vec3 point){
    if(occult.w<=0.)return 1.;
    vec3 sun=solar-point;
    vec3 moon=occult.xyz-point;
    float d=length(sun);
    vec3 direction=sun/max(d,1.e-5);
    float t=dot(moon,direction);
    if(t<=0.||t>=d)return 1.;
    float miss=length(moon-direction*t);
    float pen=min(angularRadius*t/d,occult.w*.6);
    return mix(.06,1.,smoothstep(occult.w-pen,occult.w+pen,miss));
}
vec3 integrateRange(float l,float r,float g,float mu,float z,vec3 phase){
    if(r<=l)return vec3(0.);
    vec3 sum=vec3(0.);
    for(int i=0;i<6;i++){
        float s=l+(r-l)*nodes[i].x;
        float p=clamp(g+s*s,0.,H2);
        float h=p/(root(R*R+p)+R);
        float rho=root(p);
        vec3 transmission=toSpace(h,rho,z+mu*s)*toSpace(h,rho,-s);
        vec3 scatter=phase.x*exp(-h/8.)*rayleigh+phase.y*(exp(-h/1.2)*(.90*haze)+exp(-h/4.)*(.94*mist));
        sum+=nodes[i].y*transmission*scatter;
    }
    return sum*(r-l);
}
// The two roots of the shadow cylinder can be ill conditioned near the Sun.
// Evaluate the larger root first. Divide the product of roots by that root
// to recover the smaller one. Use the measured cross product for sin^2.
vec3 alongRay(float l,float r,float g,float mu,float z,float a){
    float k=mu*z,c=g-z*z,det=z*z-a*g;
    float h0=l,h1=r;
    if(a>1.e-12&&det>0.){
        float q=root(det);
        h0=clamp(k>0.?c/(k+q):(k-q)/a,l,r);
        h1=clamp(k<0.?c/(k-q):(k+q)/a,l,r);
    }
    bool shadow=(a>1.e-12?det>0.:c<0.)&&h1>h0&&z+mu*(h0+h1)*.5<0.;
    if(!shadow){h0=r;h1=r;}
    // Split at the density maximum as well as each shadow boundary.
    float u=clamp(0.,l,h0),v=clamp(0.,h1,r);
    vec3 phase=vec3(3.*(1.+mu*mu)/(8.*TAU),.2775/(2.*TAU*pow(1.7225-1.7*mu,1.5)),0.);
    return integrateRange(l,u,g,mu,z,phase)+integrateRange(u,h0,g,mu,z,phase)
          +integrateRange(h1,v,g,mu,z,phase)+integrateRange(v,r,g,mu,z,phase);
}

// Match the r128 SphereGeometry meridian and north pole. The map centre is 0°.
#ifdef ORBITAL
uniform sampler2D reliefMap;
uniform highp sampler3D puffs;
#endif
vec2 geo(vec3 n){
    return vec2(atan(n.z,-n.x)/TAU,.5+asin(clamp(n.y,-1.,1.))*2./TAU);
}
vec3 lookup(sampler2D layer,vec3 n,float shift){
    vec2 uv=geo(n);
    float h2=max(.0000004,dot(n.xz,n.xz));
    vec3 du=vec3(n.z,0.,-n.x)/(h2*TAU);
    float dv=2./(TAU*sqrt(h2));
    vec3 dx=dFdx(n),dy=dFdy(n);
    uv.x-=shift;
    vec2 size=vec2(textureSize(layer,0));
    vec2 u=size*vec2(dot(du,dx),dx.y*dv);
    vec2 v=size*vec2(dot(du,dy),dy.y*dv);
    // Longitude is singular at the poles. A single isotropic footprint
    // there can mix the opposite hemisphere through the legacy wrapT.
    float major=max(abs(u.x),abs(v.x));
    float minor=max(1.,max(abs(u.y),abs(v.y)));
    float lod=log2(max(minor,min(major,minor*1.58)));
    float margin=min(.49,.502*exp2(ceil(lod))/size.y);
    uv.y=clamp(uv.y,margin,1.-margin);
    vec3 middle=textureLod(layer,uv,lod).rgb;
    if(major<minor*1.6)return middle;
    vec2 a=vec2(min(.11,major*.22/size.x),0.);
    vec3 wide=(textureLod(layer,uv-a*1.5,lod).rgb+textureLod(layer,uv+a*1.5,lod).rgb)*.25
              +(textureLod(layer,uv-a*.5,lod).rgb+textureLod(layer,uv+a*.5,lod).rgb)*.25;
    return mix(middle,wide,smoothstep(1.6,3.9,major/minor));
}
float cover(vec3 n){
    float sampleValue=lookup(weatherMap,n,weather).r;
    #ifdef ORBITAL
    return 3.7*sq(max(.0,sampleValue-.035));
    #else
    float weight=smoothstep(.097,.97,sampleValue);
    return 2.55*weight*weight;
    #endif
}
vec3 glaze(vec3 x){
    x=max(x,vec3(0.));
    return (x*(1.52*x+.27))/(x*(1.39*x+.86)+.38);
}
#ifdef ORBITAL
uniform highp sampler2D grid,lamps;
// At source resolution, read the high nibble as the mean and the four
// low bits as a coverage stencil. Redistribute around the mean, keeping
// each 2x2 cell's total coverage. Farther away, use the filtered texture.
float shore(ivec2 p){
    p.y=clamp(p.y,0,4095);
    p.x=p.x&8191;
    int cell=int(texelFetch(reliefMap,p/2,0).b*255.+.5);
    float mean=float(cell>>4)/15.;
    int pair=(cell&5)+((cell>>1)&5);
    float mass=float((pair&3)+(pair>>2))*.25;
    if(mass==0.||mass==1.)return mean;
    int index=(p.x&1)+(p.y&1)*2;
    float wet=float((cell>>index)&1);
    float edge=min(mean/mass,(1.-mean)/(1.-mass));
    return mean+edge*(wet-mass);
}
float lake(vec2 uv,float width,float base){
    if(width>=6.)return base;
    vec2 p=uv*vec2(8192.,4096.)-.5;
    ivec2 q=ivec2(floor(p));
    vec2 f=fract(p);
    float a=mix(shore(q),shore(q+ivec2(1,0)),f.x);
    float b=mix(shore(q+ivec2(0,1)),shore(q+ivec2(1,1)),f.x);
    float area=mix(a,b,f.y);
    float radius=clamp(.163+.045*width,.163,.5);
    float mask=smoothstep(.5-radius,.5+radius,area);
    return mix(mask,base,smoothstep(2.,6.,width));
}
float urban(vec3 n,float px){
    // Pixels in a 13,500 by 6,750 equirectangular atlas. The atmosphere
    // still obscures this light at grazing angles and under cloud.
    vec2 uv=geo(n);
    uv.x=fract(uv.x);
    vec2 p=uv*vec2(13500.,6750.)-.5;
    p.x=mod(p.x,13500.);
    p.y=clamp(p.y,0.,6749.);
    ivec2 cell=ivec2(floor(p*.1));
    vec2 page=floor(texelFetch(grid,cell,0).rg*255.+.5);
    vec2 local=p-vec2(cell)*10.;
    float sampleVal=textureLod(lamps,(11.*page+local+.5)/2816.,0.).r*(255./244.);
    float k=px/(2.963*max(.25,length(n.xz)));
    float low=textureLod(grid,uv,max(.0,log2(max(1.,k*.1)))).b;
    return mix(sampleVal,low*low,smoothstep(1.6,7.,k));
}
#endif
vec3 ground(vec3 n,vec3 ray,float incidence,float light,float footprint){
    vec3 rgb=lookup(dayMap,n,0.);
    vec3 pigment=sRGBToLinear(vec4(rgb,1.)).rgb;
    float ocean=smoothstep(.045,.18,rgb.b-max(rgb.r,rgb.g));
    vec3 localNormal=n;
    #ifdef ORBITAL
    {
        vec3 profile=lookup(reliefMap,n,0.);
        float area=footprint*inversesqrt(max(.11,-dot(n,ray)))/max(.38,length(n.xz));
        vec2 uv=geo(n);
        ocean=lake(uv,area,profile.b);
        vec3 localMean=textureLod(dayMap,uv,1.32).rgb;
        vec3 sharp=rgb+(rgb-localMean)*.65*(1.-smoothstep(1.9,6.,area));
        pigment=sRGBToLinear(vec4(clamp(sharp,0.,1.),1.)).rgb;
        vec2 slope=(profile.rg*255.-128.)/128.;
        vec3 east=normalize(vec3(n.z,.000001,-n.x));
        vec3 north=cross(n,east);
        vec2 steep=4.7*slope*(1.-ocean);
        steep/=sqrt(1.+dot(steep,steep));
        localNormal=normalize(n+steep.x*east+steep.y*north);
        // Small-scale variation of reflectance follows the ground. No
        // extra geometry, no displacement of shorelines or source normals.
        vec3 p=n*R;
        float detail=textureLod(puffs,p/63.,0.).r-.5;
        float fine=textureLod(puffs,p.zxy/16.1,0.).r-.5;
        float matte=detail+.47*fine*(1.-smoothstep(.36,1.71,area));
        float close=1.-smoothstep(1.4,6.,area);
        pigment*=1.-.31*length(steep)+.47*matte*close;
    }
    #endif
    float vegetation=smoothstep(.014,.104,rgb.g-min(rgb.b,rgb.r));
    vec3 land=pigment*mix(vec3(1.05,1.,1.01),vec3(.91,1.15,.91),vegetation);
    vec3 sea=pigment*vec3(.086,.276,.433);
    #ifdef ORBITAL
    float mixWater=smoothstep(.14,.34,rgb.g);
    sea=vec3(.002,.012,.031)+mixWater*vec3(.003,.029,.027);
    #endif
    vec3 reflected=mix(land,sea,ocean);
    float day=max(0.,incidence);
    vec3 sunlight=toSpace(0.,0.,day*R)*max(.0,dot(localNormal,star))*smoothstep(-.03,.03,incidence);
    vec3 zenith=vec3(.05,.157,.33)*(.037+.85*sqrt(smoothstep(-.12,.53,incidence)));
    vec3 diffuse=reflected*(sunlight*light+.49*zenith);
    vec3 halfVector=normalize(star-ray);
    float c=max(.0,dot(n,halfVector));
    float w=max(.0,-dot(n,ray));
    float fresnel=.021+.979*pow(max(0.,1.-dot(star,halfVector)),5.);
    float a=.009;
    #ifdef ORBITAL
    if(ocean>.01&&c>.896){
        vec3 region=n*R;
        float wind=textureLod(puffs,region.yzx/540.,0.).r-.5;
        float wave=(textureLod(puffs,region*.027,0.).r-.5)*(1.-smoothstep(1.3,5.,footprint));
        a*=clamp(1.+1.15*wind+.71*wave,.41,1.82);
    }
    #endif
    float spike=a/max(1.e-7,sq(1.+c*c*(a-1.)));
    float glint=ocean*fresnel*spike/(4.*max(.043,w)*max(.15,day));
    vec3 specular=glint*sunlight*light;
    #ifdef ORBITAL
    float signal=urban(n,footprint*inversesqrt(max(.084,w)));
    vec3 lights=(1.-smoothstep(-.19,-.034,incidence))*pow(signal,1.43)*
        mix(vec3(1.53,.623,.19),vec3(2.93,1.907,.858),signal);
    #else
    vec3 night=lookup(nightMap,n,0.);
    float power=max(.0,night.r-.058);
    vec3 lights=(1.-smoothstep(-.219,-.024,incidence))*pow(power,1.13)*vec3(3.2,1.986,.83);
    #endif
    return exposure*(diffuse+specular)+lights+vec3(.0018,.0037,.011)*(.46+.77*ocean);
}
#ifdef ORBITAL

${weatherLayer}
#endif

void main(){
    vec3 ray=normalize(vPosition-eye);
    float angle1=max(length(dFdx(ray)),length(dFdy(ray)));
    vec3 perpendicular=cross(eye,ray);
    float offset=(length(perpendicular)-1.)*R;
    float g=offset*(2.*R+offset);
    #ifdef ORBITAL
    vec3 disk=sunlight(ray,angle1);
    if(g>=H2||dot(eye,ray)>=0.){
        gl_FragColor=linearToOutputTexel(vec4(glaze(disk),0.));
        return;
    }
    #else
    if(g>=H2)discard;
    #endif
    vec3 foot=cross(ray,perpendicular);
    float sunZ=dot(foot,star)*R;
    float eyeZ=dot(eye,ray)*R;
    float left=-root(H2-g);
    float right=g<0.?-root(-g):-left;
    if(eyeZ>left)discard;
    float mu=dot(star,ray);
    vec3 orth=cross(ray,star);
    vec3 air=alongRay(left,right,g,mu,sunZ,dot(orth,orth));
    float end=min(0.,right);
    vec3 point=foot+ray*(end/R);
    vec3 trans=towardEye(end,g);
    vec3 netT=g<0.?vec3(0.):trans*trans;
    #ifndef ORBITAL
    float depth=(end-eyeZ)*dot(ray,axis)*depthLaw.z/R;
    gl_FragDepth=clamp(.5*(depthLaw.x+depthLaw.y/max(1.e-9,depth))+.5,0.,1.);
    #endif
    vec3 n=normalize(point);
    float sun=dot(n,star);
    float shade=eclipse(point);
    const float layer=7.4;
    const float shell=layer*(2.*R+layer);
    float footprint=max(.01,angle1*(end-eyeZ));
    vec3 colour=vec3(0.);
    #ifdef ORBITAL
    // Keep the volume and its shadow at the same optical depth when the
    // renderer reduces resolution. Filter textures at the real pixel size.
    float cloudFootprint=footprint*cloudScale;
    float airLight=1.;
    #endif
    if(g<0.){
        float d=R*sun;
        float path=shell/max(.0001,root(d*d+shell)+d);
        vec3 shadowN=normalize(point+star*(path/R));
        float shadeCloud=exp(-.60*cover(shadowN)/max(.28,sun));
        #ifdef ORBITAL
        if(sun>.0){
            float high=(1.-smoothstep(2.44,6.55,cloudFootprint))*smoothstep(.0,.048,sun);
            if(high>.0){
                vec3 surface=point*R;
                float light=attenuateCloud(surface,footprint,8,0.);
                shadeCloud=mix(shadeCloud,light,high);
                float atHeight=1.7;
                float t=-root(atHeight*(2.*R+atHeight)-g);
                vec3 samplePoint=foot*R+ray*t;
                if(dot(samplePoint,star)>.025*R){
                    float low=attenuateCloud(samplePoint,footprint,5,atHeight);
                    float visible=high*smoothstep(.064,.36,-dot(ray,n));
                    airLight=1.-visible*(.19*(1.-shadeCloud)+.26*(1.-low));
                }
            }
        }
        #endif
        colour=ground(n,ray,sun,shade*shadeCloud,footprint)*trans;
    }
    float slant=1.-max(0.,-dot(ray,n));
    float lit=smoothstep(-.083,.44,sun);
    vec3 atmosphere=air*TAU*.5*exposure*(.085+.915*shade)*vec3(1.08,1.14,1.54);
    atmosphere+=vec3(.213,.261,.374)*lit*(1.-trans)*slant*slant;
    // When looking into the rising Sun the ballistic component should be
    // clearest at the top of the limb. Don't apply the sky fill to its disc.
    atmosphere+=vec3(.011,.031,.102)*exp(-abs(offset-6.)*.115)*(.033+.96*lit);
    #ifdef ORBITAL
    if(g<weatherTop){
    #else
    if(g<shell){
    #endif
        float s=-root(shell-g);
        vec3 p=foot+ray*(s/R);
        vec3 cn=normalize(p);
        float cosView=max(.062,-dot(cn,ray));
        float cosStar=dot(cn,star);
        float tau=cover(cn);
        float top=1.83+7.04*sqrt(tau*.282);
        float fraction=(1.-exp(-tau/cosView))*smoothstep(-.85,1.38,top-offset);
        vec3 viewT=toSpace(layer,sqrt(shell),-s);
        vec3 sunT=toSpace(layer,sqrt(shell),cosStar*(R+layer));
        float twilight=smoothstep(-.052,.105,cosStar);
        float incident=pow(max(0.,cosStar+.046),.56);
        vec3 clouds=(1.07*sunT*incident*eclipse(p)+vec3(.085,.138,.241)*(.057+.86*twilight))*exposure;
        vec3 vapour=clouds*viewT*fraction;

        #ifdef ORBITAL
        float amount=(1.-smoothstep(2.15,5.4,cloudFootprint))*smoothstep(.104,.32,cosView);
        if(amount>0.){
            vec3 through;
            vec4 layerLight=bank(foot,ray,g,footprint,mu,through);
            vapour=mix(vapour,layerLight.rgb,amount);
            fraction=mix(fraction,layerLight.a,amount);
            if(layerLight.a>.0)viewT=mix(viewT,through,amount);
        }
        float horizon=(1.-smoothstep(.065,.183,cosView))*(1.-smoothstep(1.56,3.5,cloudFootprint));
        if(horizon>0.){
            vec3 through;
            vec4 extended=limbCloud(foot,ray,g,right,mu,footprint,through);
            vapour=mix(vapour,extended.rgb,horizon);
            fraction=mix(fraction,extended.a,horizon);
            if(extended.a>.0)viewT=mix(viewT,through,horizon);
        }
        #endif
        vec3 front=clamp((1.-viewT)/max(vec3(.0001),1.-(g<0.?trans:netT)),0.,1.);
        #ifdef ORBITAL
        if(mu>.85&&g>0.){
            vec3 column=log(max(viewT,vec3(1.e-9)))/log(clamp(netT,1.e-9,.99995));
            front=mix(front,clamp(column,0.,1.),smoothstep(.85,.992,mu));
        }
        #endif
        atmosphere*=1.-fraction*(1.-front);
        colour=colour*(1.-fraction)+vapour;
        netT*=1.-fraction;
    }
    #ifdef ORBITAL
    atmosphere+=vec3(.079,.134,.269)*lit*sqrt(1.-trans)*(.245+.755*slant)*(1.-smoothstep(27.,60.,offset));
    float relative=(1.-smoothstep(.0,.08,1.-mu))*smoothstep(.89,1.,mu);
    atmosphere*=airLight*(1.+1.61*relative);
    colour+=disk*netT;
    #endif
    float alpha=1.-dot(netT,vec3(.27,.57,.16));
    gl_FragColor=linearToOutputTexel(vec4(glaze(colour+atmosphere),alpha));
}`;
}
