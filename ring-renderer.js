// Analytic, optically thin teaching model. Local Y points down the polar
// axis. The Hubble interpretation constrains the geometry, not the exact
// emissivity, colours, or line-of-sight position of any individual knot.
window.CloudObject={
    shader:`
float gaussian(float x){return exp(-x*x);}
void main(){
    vec2 xy=uv*extent;
    vec3 anchor=center+right*xy.x+up*xy.y;
    vec3 p0=anchor-dir*dot(anchor,dir);
    vec3 sky=backdrop(xy+vec2(dir.x*32.,dir.z*23.))*.66;
    vec3 glow=vec3(0.);
    float r=length(p0);
    // A compact hot core, enlarged to be legible on the overview.
    float core=gaussian(r/.18)*2.+.43*gaussian(r/.51)+.16*gaussian(r/1.9);
    core+=.23*gaussian(dot(p0,right)/.062)*gaussian(dot(p0,up)/1.2);
    core+=.23*gaussian(dot(p0,up)/.062)*gaussian(dot(p0,right)/1.2);
    glow+=vec3(.86,.94,1.)*core;
    float reach=sqrt(max(0.,61.*61.-r*r));
    int steps=moving>.5?44:100;
    float dt=2.*reach/float(steps);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float tau=0.;
    if(r<61.)for(int i=0;i<100;i++){
        if(i>=steps)break;
        vec3 p=p0+dir*((float(i)+jitter)*dt-reach);
        // Rotate the major axis in the sky plane. A rarefied central
        // ellipsoid extends through both faces of the dense annulus.
        vec2 plane=mat2(.975,-.222,.222,.975)*p.xz;
        float radius=length(plane*vec2(.82,1.09));
        float lat=abs(p.y);
        float lobe=length(vec2(radius*.045,lat*.0192));
        if(radius>48.||(lat>16.&&lobe>1.18))continue;
        float irregular=curl(p*vec3(.42,.29,.44));
        float wisps=noise3(p*1.7+irregular*4.)+.52*noise3(p*3.5);
        // Emission along radial strands, with knots close to the inner rim.
        // Sampling by direction keeps a strand coherent through the shell.
        vec3 radial=p/max(length(p),.01);
        float trail=noise3(radial*96.+irregular*.34);
        float knots=noise3(radial*41.+irregular*.5);
        float edge=radius+1.48*irregular+.63*wisps+.71*knots;
        float fragments=max(.015,.80+1.87*irregular+1.6*wisps+1.32*trail+.91*knots);
        float angle=atan(plane.y,plane.x);
        float axis=26.+1.45*sin(3.*angle)+.77*sin(7.*angle);
        float section=length(vec2(edge-axis,lat*.60));
        float shell=gaussian(section/4.65)*fragments;
        shell*=.55+1.33*smoothstep(-.27,.32,trail+.4*knots);
        float clumps=gaussian((section-3.7)/1.45)*smoothstep(.23,.52,knots+trail*.86);
        float filament=gaussian((section-4.5)/.63)*fragments;
        vec3 lit=mix(vec3(.14,.87,.85),vec3(1.,.80,.51),smoothstep(-6.,-.2,edge-axis));
        lit=mix(lit,vec3(.94,.18,.12),smoothstep(1.,6.,edge-axis));
        vec3 gas=(shell*lit+.27*filament*vec3(1.,.38,.26))*.11;
        gas+=vec3(1.,.62,.30)*clumps*.14;
        gas+=vec3(.48,.13,.18)*max(0.,knots+trail*.66)*gaussian((radius-33.)/5.)*gaussian(lat/7.)*.078;
        float inner=gaussian(lobe*.98);
        float bubble=gaussian((lobe+.043*irregular-.93)/.085);
        gas+=vec3(.06,.42,.68)*(.0058*inner+.015*bubble*fragments);
        // Faint nested arcs and radial filaments outside the dense ring.
        if(edge>30.){
            float stripe=knots+.54*trail;
            float arcs=gaussian(sin((edge-.38*irregular)*1.54)*2.3);
            float halo=gaussian((edge-36.)/6.1)*gaussian(lat/8.);
            gas+=vec3(.22,.45,.94)*halo*max(.0,.14+stripe+.23*arcs)*.046;
        }
        glow+=exp(-tau)*gas*dt;
        tau+=.035*shell*dt;
    }
    colour=vec4(1.-exp(-glow)+sky*exp(-tau),1.);
}`,
    span:(portrait,view,sn)=>Math.max(portrait?156:111,108*view.height/view.space,
        (114+15*Math.abs(sn))*view.height/view.width)
};
