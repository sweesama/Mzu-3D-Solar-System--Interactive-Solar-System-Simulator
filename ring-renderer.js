// Procedural, stratified teaching model. Local Y points down the polar
// axis. The Hubble interpretation constrains the geometry, not the exact
// emissivity, colours, or line-of-sight position of any individual knot.
window.CloudObject={
    shader:`
float gaussian(float x){return exp(-x*x);}

// Shell geometry follows the Hubble interpretation of M57. The small-scale
// field is illustrative. Keep directions in the frame of the white dwarf.
vec3 localPoint(vec3 p){
    vec2 xz=mat2(.975,-.222,.222,.975)*p.xz*vec2(.82,1.09);
    return vec3(xz.x,p.y,xz.y);
}
const vec3 lobeAxes=vec3(.046,.0195,.046);
float sq(float x){return x*x;}
float ridge(float x,float width){return 1./(1.+sq(x/width));}

// The interior, the broken ionization front and the polar caps share
// one field in local space. The local corrugation must survive an orbit.
vec3 envelope(vec3 p){
    vec3 q=p*lobeAxes;
    float r=length(q);
    if(r>1.28)return vec3(0.);
    float drift=noise3(q*vec3(4.7,4.25,4.6));
    float leaf=noise3(q.zxy*vec3(13.,12.,8.)+drift*.85);
    float wake=noise3(q*vec3(31.,19.,31.)+.76*leaf);
    float fringe=noise3(q.zxy*vec3(46.,45.,24.)+.57*leaf+1.21*drift);
    float strand=ridge(leaf+.61*drift+.24*wake,.078);
    float skin=r-.934+.198*drift+.102*leaf+.044*wake;
    float thin=gaussian((skin+.037*fringe)/.089);
    float haze=gaussian(skin/.163);
    float cap=smoothstep(.24,.83,abs(q.y));
    float density=exp(1.94*drift+1.19*leaf+1.07*wake+.66*fringe-.31);
    float dim=1.-smoothstep(1.07,1.28,r);
    vec3 shade=mix(vec3(.054,.44,.89),vec3(.075,.58,.86),cap);
    float lace=ridge(wake+.49*fringe-.24*leaf,.05);
    vec3 face=vec3(.145,.91,.76)*(.0029+.017*lace)*strand;
    vec3 ion=shade*(.0068*haze+thin*(.007+.025*strand))+thin*face;
    // Veins on the translucent inner surface, far less emissive than
    // the main belt. Both halves still use the same quadrature.
    float curlEdge=ridge(skin+.024+.031*leaf,.026);
    float fold=smoothstep(-.23,.32,leaf-.72*drift+.33*wake);
    ion+=vec3(.042,.046,.025)*curlEdge*fold*(.065+.71*strand+.34*lace);
    float gauze=ridge(leaf-.51*drift+.22*wake,.046);
    ion+=vec3(.017,.026,.018)*haze*gauze*fold*(.09+1.39*lace);
    return dim*(shade*.00375*gaussian(r)+(.55+.29*cap)*density*ion);
}
// Sample each half of the thin lobe on its own continuous chord.
// Splitting the quadrature at the equatorial bounds gives a visible seam
// when a ray just starts or stops crossing the dense belt.
vec3 polarCap(vec3 o,vec3 v,float a,float b){
    vec3 light=vec3(0.);
    if(b>a){
        // Use exactly the same samples at rest and in motion.
        const int n=8;
        float stepT=(b-a)/float(n);
        for(int j=0;j<n;j++){
            light+=envelope(o+v*(a+(float(j)+.5)*stepT));
        }
        light*=stepT;
    }
    return light;
}
void main(){
    vec3 eye=center-dir*distanceToTarget;
    vec3 ray=viewRay((uv+shift)*extent);
    float closest=-dot(eye,ray);
    vec3 p0=eye+ray*closest;
    vec3 sky=backdrop(ray)*.66;
    float r=length(p0);
    // A compact hot core, enlarged to be legible on the overview.
    float core=gaussian(r/.18)*2.+.43*gaussian(r/.51)+.16*gaussian(r/1.9);
    core+=.23*gaussian(dot(p0,right)/.062)*gaussian(dot(p0,up)/1.2);
    core+=.23*gaussian(dot(p0,up)/.062)*gaussian(dot(p0,right)/1.2);

    // Distances are relative to closest approach, with the near clip at
    // the eye. At the star stop the camera can be inside the outer shell.
    float eyeT=.02-closest;
    vec3 o=localPoint(p0),v=localPoint(ray);
    vec3 u=v*lobeAxes,w=o*lobeAxes;
    float invSpeed=inversesqrt(dot(u,u));
    float mid=-dot(w,u)*sq(invSpeed);
    float halfChord=sqrt(max(0.,sq(1.28)-dot(w+u*mid,w+u*mid)))*invSpeed;
    float lobeNear=max(eyeT,mid-halfChord),lobeFar=max(lobeNear,mid+halfChord);
    // Clip the fine samples to the equatorial band and its projected
    // outer radius. Near a pole this avoids marching a long empty ray.
    float speed2=max(.000001,dot(v.xz,v.xz));
    float m=-dot(o.xz,v.xz)/speed2;
    float nearR=length(o.xz+v.xz*m);
    float reach=sqrt(max(0.,sq(50.)-sq(nearR))/speed2);
    float slope=abs(ray.y)<.00001?(ray.y<0.?-.00001:.00001):ray.y;
    float a=(-18.-o.y)/slope,b=(18.-o.y)/slope;
    float start=max(eyeT,max(min(a,b),m-reach)),end=min(max(a,b),m+reach);
    float split=.5*(lobeNear+lobeFar);
    // Treat the diffuse near and far portions as two depth layers.
    // Track their foreground optical depths along with that of the star.
    vec3 stops=vec3(0.,mix(split,lobeNear,.68),mix(split,lobeFar,.68));
    vec3 columns=vec3(0.);
    float tau=0.;
    vec3 glow=vec3(0.);
    // Keep both polar chords unchanged. Use alternate belt planes during
    // a drag, then fill in the missing planes when the camera rests.
    int steps=moving>.5?42:84;
    // Fixed intervals for short segments. Long grazing rays fit the
    // same budget. Anchor the grid at closest approach, not the
    // moving intersection with the bounding cylinder.
    float fine=max(.49,(end-start)/81.);
    float dt=moving>.5?2.*fine:fine;
    float first=dt*ceil(start/dt);
    float jitter=hash(gl_FragCoord.xy).x-.5;
    if(end>start)for(int i=0;i<84;i++){
        float t=max(start,first+float(i)*dt+.029*jitter*fine);
        if(i>=steps||t>end||tau>5.)break;
        vec3 p=o+v*t;
        float radius=length(p.xz),lat=abs(p.y);
        if(radius<11.||radius>50.)continue;
        vec3 radial=p/max(length(p),.01);
        float angle=atan(p.z,p.x);
        float buckle=sin(angle*3.)+.5*sin(angle*7.);
        float high=p.y+2.55*sin(2.*angle+.9)+1.08*buckle;
        float coarse=noise3(p*vec3(.135,.074,.135));
        float eddy=noise3(p.zxy*vec3(.39,.39,.28)+.74*coarse);
        float grain=noise3(p*.912+eddy*.85+.51*coarse);
        float veil=noise3(p.zxy*1.74+grain);
        float swirl=coarse+.66*eddy+.24*grain+.11*veil;
        // Directions are correlated across radii. An inner condensation
        // can cast a long broken spoke into the outer halo.
        float field=noise3(radial*17.);
        float rake=noise3(radial*53.+field*1.68);
        float tail=noise3(radial*121.+.88*rake+.24*coarse);
        float filament=ridge(tail+.41*rake+.14*grain,.053);
        float seed=rake+.36*tail+.47*field;
        float group=smoothstep(-.21,.58,seed);
        float spoke=noise3(vec3(radial.x*84.,radial.y*19.,radial.z*84.)+.67*field+.69*coarse+.31*eddy);
        float plume=(.226+1.82*group)*(.14+.77*filament+.75*group)*exp(2.37*spoke-.27);
        vec3 az=vec3(radial.x,radial.z,radial.y*.5);
        float cloud=noise3(az*9.31+coarse*.6);
        float rope=noise3(az*32.+cloud+.83*eddy);
        float opening=smoothstep(-.19,.48,cloud+.61*coarse+.34*rope);
        float z=high+coarse*3.8+2.6*cloud;
        float taper=1.-smoothstep(12.,18.,lat);
        float belt=gaussian(z/7.7)*taper;
        float r0=25.65+1.15*buckle+.032*z*z+1.93*field+.87*cloud;
        // The large folds define the wall. Fine grains break its surface
        // brightness without displacing the full front on each step.
        float foldX=radius-r0+4.18*coarse+2.34*eddy;
        float x=foldX+1.41*grain+.48*veil;
        // The denser fragments are dragged out along radial paths, with
        // a cooler inner shadow. They need not line up around the rim.
        float dart=x+.91*rope-.79*spoke;
        float section=length(vec2(.88*x,z*.617));
        float thin=ridge(.67*eddy+.45*grain+.23*veil+.33*coarse,.049);
        float mass=gaussian(section/4.52)*taper;
        float web=exp(2.39*swirl+1.07*grain+.62*veil-.44)*(.31+1.44*thin+.38*plume);
        web*=.36+1.53*opening;
        float gas=mass*web;
        float knot=smoothstep(.046,.52,seed+.83*rope+.37*grain+.19*veil)*belt;
        float head=gaussian((dart+3.07-1.5*seed)/1.95);
        float cold=head*knot;
        float cusp=gaussian((dart+5.12-2.1*seed)/1.28)*belt;
        float rim=gaussian((section-4.29)/.72)*(.17+2.84*thin+1.43*group)*belt;
        float flare=gaussian((x-4.8)/1.31)*(.36+plume)*belt;
        float pores=exp(2.13*grain+1.56*veil+.66*eddy-.33);
        float dying=gaussian((z-2.13*rope)/4.28)*(.32+.68*opening);
        float dust=dying*gaussian((x-3.73)/3.72)*(.17+knot+smoothstep(.0,.5,cloud-.63*eddy));
        float fray=ridge(eddy-.51*rope+.4*veil-.26*coarse,.043);
        float fleck=pores*(.26+1.73*fray+.82*thin)*(.28+1.59*opening);
        fleck/=1.+.082*fleck;
        vec3 tint=mix(vec3(.11,.97,.86),vec3(1.,.77,.47),smoothstep(-5.4,-1.1,x+3.6*coarse));
        tint=mix(tint,vec3(.88,.13,.12),smoothstep(.95,6.1,x+3.6*grain));
        vec3 emission=gas*tint*.092;
        emission+=cusp*(.08+.52*plume+.49*filament)*(.38+.94*fleck)*vec3(.122,.186,.137);
        emission+=rim*vec3(.038,.022,.019)*(.32+.85*fleck)+flare*vec3(.061,.01,.018)*(.24+.82*fleck);
        emission+=cold*vec3(.193,.16,.084)*(.1+thin+veil*.14)*(.64+.83*fleck);
        float shadow=.012*mass+.044*gas+.59*cold+.146*dust;
        emission+=vec3(.053,.017,.012)*dust*(.22+fray+1.37*thin);
        // Follow each knot along the direction from the central star.
        // A warm, broken lip on the inward face shades the gas behind
        // it. Keep this structure in the cloud even at grazing angles.
        vec2 axis=p.xz/radius;
        float braid=noise3(vec3(axis*31.,p.y*.145)+.53*coarse+.28*eddy+.63*field);
        float lane=noise3(vec3(axis*68.,p.y*.32)+1.27*braid+.74*rope+.48*coarse);
        float tongue=smoothstep(-.18,.52,braid+.51*lane+.63*rope+.42*field);
        float foldField=noise3(p*vec3(.29,.09,.29)+.36*swirl+.58*cloud);
        float rib=noise3(p*vec3(.67,.24,.67)+.75*foldField+.41*lane);
        float peak=smoothstep(.03,.53,foldField+.63*rib+.62*lane-.32*coarse);
        // Curl the face of the ridge across a radial wake. The curls
        // vary along the radius, so the cavity is not a comb of rays.
        float warp=noise3(p.yzx*vec3(.16,.23,.23)+.27*coarse+.53*foldField);
        float lace=noise3(p*.55+warp+.52*eddy);
        float crest=foldX+4.18+2.51*warp+1.32*lane+1.48*grain+1.76*peak;
        float wall=gaussian(z/6.6)*taper;
        float wisps=ridge(lane+.51*braid+.21*grain,.069);
        float edge=gaussian(crest/.84)*wall;
        float trail=gaussian((crest-2.05)/2.52)*wall;
        float lip=(.11+.91*tongue)*(.64+1.93*wisps)*(.27+1.28*opening);
        float shade=trail*tongue*(.31+.57*group)*(.15+.98*peak);
        shadow+=.19*shade;
        emission*=1.-.36*shade;
        float seam=ridge(foldField+.35*lane-.19*grain+.57*rib,.085);
        float headLight=(.21+1.36*peak)*(.34+.92*seam+.42*thin+.51*fleck);
        emission+=edge*lip*headLight*vec3(.32,.25,.103);
        float layer=gaussian((foldX-1.36+3.15*foldField+2.17*braid)/2.31)*wall;
        emission+=layer*(.32+1.24*seam)*(.42+.94*opening)*(.27+.63*group+peak)
            *vec3(.092,.076,.071);
        float foldLine=ridge(warp+.46*lace-.34*eddy+.31*coarse,.056);
        float frill=ridge(crest+1.03-.81*lace,.46)*wall;
        float cut=smoothstep(-.13,.31,warp+.73*lace-.52*field+.43*coarse);
        float flecks=(.21+.71*foldLine+.69*seam+.81*peak+.34*fleck);
        float exposed=frill*flecks*(.08+1.31*cut);
        emission+=vec3(.161,.142,.079)*exposed;
        // Small bright heads sit on the inner boundary of a longer,
        // less emissive wake. Break them up in all three dimensions.
        float bead=smoothstep(.13,.48,lace+.67*warp+.71*rib-.48*field);
        float crown=gaussian((crest+.74-1.41*bead)/.69)*wall;
        emission+=crown*bead*(.15+1.17*peak+1.62*foldLine)*vec3(.333,.234,.094);
        float wrap=gaussian((foldX+1.86*warp-1.64*coarse)/4.1)*wall;
        float dark=wrap*cut*(.21+.98*foldLine+.29*peak);
        shadow+=.29*dark;
        emission*=1./(1.+.69*dark);
        emission+=wrap*foldLine*flecks*(.17+.76*opening)*vec3(.171,.139,.084);
        emission+=trail*wisps*(.085+1.23*tongue)*vec3(.058,.11,.126);
        if(radius>28.){
            float outer=radius-.45*buckle+.68*field+.26*coarse;
            float arc=ridge(sin(1.79*outer+.95*braid+.43*rope+.47*warp),.25);
            float halo=gaussian((outer-37.5)/7.46)*belt*smoothstep(28.,32.,radius)*(1.-smoothstep(45.,50.,radius));
            float rays=plume*(.07+.88*filament+.37*thin)*(.31+1.34*opening);
            float streamer=halo*tongue*(.14+1.54*wisps)*(.33+group);
            emission+=streamer*(.31+.95*arc)*vec3(.012,.019,.034);
            float scallop=outer-34.4-2.6*braid-1.67*foldField-1.49*cloud-1.13*warp;
            float skin=ridge(scallop,.44)*(.12+1.45*peak+.81*wisps);
            emission+=halo*skin*(.12+1.26*opening)*vec3(.094,.026,.031);
            float shell=outer-39.-1.42*warp-1.7*cloud-1.44*field;
            float loop=ridge(shell,.35)*halo*(.06+1.32*foldLine+peak);
            emission+=loop*vec3(.018,.014,.029)*(.14+1.19*opening);
            emission+=halo*(rays+1.07*arc*max(0.,.14+1.54*field+.74*group))*vec3(.0043,.0073,.017);
            emission+=halo*rays*gaussian((outer-33.)/4.41)*vec3(.018,.003,.004);
        }
        // Integrate extinction over the segment, including the
        // foreground fraction for the point-like central white dwarf.
        float optical=shadow*dt;
        float weight=optical<.001?1.-.5*optical:(1.-exp(-optical))/optical;
        glow+=exp(-tau)*emission*(dt*weight);
        tau+=optical;
        columns+=optical*clamp(.5+(stops-t)/dt,0.,1.);
    }
    glow+=polarCap(o,v,lobeNear,split)*exp(-columns.y);
    glow+=polarCap(o,v,split,lobeFar)*exp(-columns.z);
    if(closest>0.)glow+=vec3(.86,.94,1.)*core*exp(-columns.x);
    colour=vec4(1.-exp(-glow)+sky*exp(-tau),1.);
}`,
    // At the star stop the observer approaches the polar cavity.
    cameraDistance:near=>200-145*near,
    span:(portrait,view,sn)=>Math.max(portrait?156:111,108*view.height/view.space,
        (114+15*Math.abs(sn))*view.height/view.width)
};
