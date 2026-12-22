// Analytic, optically thin teaching model. Local Y points down the polar
// axis. The Hubble interpretation constrains the geometry, not the exact
// emissivity, colours, or line-of-sight position of any individual knot.
window.CloudObject={
    shader:`
float gaussian(float x){return exp(-x*x);}
void main(){
    vec3 eye=center-dir*distanceToTarget;
    vec3 ray=viewRay((uv+shift)*extent);
    float closest=-dot(eye,ray);
    vec3 p0=eye+ray*closest;
    vec3 sky=backdrop(ray)*.66;
    vec3 glow=vec3(0.);
    float r=length(p0);
    // A compact hot core, enlarged to be legible on the overview.
    float core=gaussian(r/.18)*2.+.43*gaussian(r/.51)+.16*gaussian(r/1.9);
    core+=.23*gaussian(dot(p0,right)/.062)*gaussian(dot(p0,up)/1.2);
    core+=.23*gaussian(dot(p0,up)/.062)*gaussian(dot(p0,right)/1.2);
    // The ray may now start inside the lobe. Never integrate material
    // or the white dwarf lying behind the camera.
    if(closest>0.)glow+=vec3(.86,.94,1.)*core;
    float reach=sqrt(max(0.,61.*61.-r*r));
    float start=max(-reach,-closest+.02);
    int steps=moving>.5?44:100;
    float dt=(reach-start)/float(steps);
    float jitter=hash(gl_FragCoord.xy).x;
    float tau=0.;
    if(dt>0.)for(int i=0;i<100;i++){
        if(i>=steps)break;
        vec3 p=p0+ray*(start+(float(i)+mix(.5,fract(jitter+float(i)*.618),.32))*dt);
        // Rotate the major axis in the sky plane. A rarefied central
        // ellipsoid extends through both faces of the dense annulus.
        vec2 plane=mat2(.975,-.222,.222,.975)*p.xz;
        float radius=length(plane*vec2(.82,1.09));
        float lat=abs(p.y);
        float lobe=length(vec2(radius*.045,lat*.0192));
        if(radius>48.||(lat>16.&&lobe>1.18))continue;
        // Broad folds interrupt the round cross-section. Resolve the
        // smaller knots in object space so they stay put on rotation.
        float fold=noise3(p*vec3(.15,.092,.15));
        float irregular=curl(p*vec3(.31,.23,.32)+fold*.55);
        float wisps=noise3(p*vec3(1.1,.92,1.1)+irregular*2.7)+.47*noise3(p*2.13);
        // Emission along radial strands, with knots close to the inner rim.
        // Sampling by direction keeps a strand coherent through the shell.
        vec3 radial=p/max(length(p),.01);
        float trail=noise3(radial*78.+irregular*1.6+fold+wisps*.42);
        float knots=noise3(p*.71+irregular*.64+fold*2.);
        float edge=radius+2.65*fold+1.48*irregular+.63*wisps+.71*knots;
        float fragments=max(.015,.74+1.63*irregular+1.48*wisps+.52*trail+1.12*knots);
        float angle=atan(plane.y,plane.x);
        float axis=26.+1.45*sin(3.*angle)+.77*sin(7.*angle);
        float section=length(vec2(edge-axis,(p.y+fold*4.)*.60));
        float strand=gaussian((irregular+.39*fold+.10*wisps)*8.);
        float shell=gaussian(section/4.65)*fragments*max(.12,.62+1.27*strand+fold*1.25);
        shell*=.48+1.45*smoothstep(-.22,.4,knots+.43*trail+.32*fold);
        float clumps=gaussian((section-3.7)/1.45)*smoothstep(.19,.49,knots+trail*.86);
        float rim=gaussian((edge-axis+4.-1.7*knots)*.55)*gaussian(lat/6.);
        float globule=smoothstep(.23,.52,trail+.6*knots)*rim;
        float filament=gaussian((section-4.5)/.63)*fragments;
        vec3 lit=mix(vec3(.14,.87,.85),vec3(1.,.71,.46),smoothstep(-6.,-.2,edge-axis));
        lit=mix(lit,vec3(.94,.18,.12),smoothstep(1.,6.,edge-axis));
        vec3 gas=(shell*lit+.27*filament*vec3(1.,.38,.26))*.102;
        gas+=vec3(1.,.62,.30)*clumps*.21;
        gas+=vec3(.65,1.,.92)*globule*(.23+.38*strand);
        gas+=vec3(.48,.13,.18)*max(0.,knots+trail*.66)*gaussian((radius-33.)/5.)*gaussian(lat/7.)*.078;
        float inner=gaussian(lobe*.98);
        float bubble=gaussian((lobe+.043*irregular-.93)/.085);
        gas+=vec3(.06,.42,.68)*(.0048*inner+.015*bubble*fragments*(.66+strand));
        // Faint nested arcs and radial filaments outside the dense ring.
        if(edge>30.){
            float stripe=.54*knots+.52*trail;
            float arcs=gaussian(sin((radius+fold*.48+.35*knots-.1*irregular)*1.93)*2.3);
            float halo=gaussian((edge-36.)/6.1)*gaussian(lat/8.);
            gas+=vec3(.22,.45,.94)*halo*max(.0,.12+stripe+.45*arcs)*.049;
        }
        glow+=exp(-tau)*gas*dt;
        tau+=(.037*shell+.11*globule)*dt;
    }
    colour=vec4(1.-exp(-glow)+sky*exp(-tau),1.);
}`,
    // At the star stop the observer is within the polar cavity.
    cameraDistance:near=>200-145*near,
    span:(portrait,view,sn)=>Math.max(portrait?156:111,108*view.height/view.space,
        (114+15*Math.abs(sn))*view.height/view.width)
};
