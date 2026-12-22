// The print model supplies the shape. Light, dust, stars and colours are
// illustrative. No part of the telescope image is projected onto its back.
window.CloudObject={
    shader:`
const vec3 lo=vec3(-42.,-82.,12.), hi=vec3(46.,82.,112.);
float field(vec3 p){
    return (texture(shape,(p-lo)/(hi-lo)).r*255.-128.)/16.;
}
void main(){
    vec3 o=center-dir*distanceToTarget;
    vec3 ray=viewRay((uv+shift)*extent);
    vec3 rcp=1./(ray+vec3(.000001));
    vec3 a=(lo-o)*rcp, b=(hi-o)*rcp;
    vec3 near=min(a,b), far=max(a,b);
    float t=max(.02,max(max(near.x,near.y),near.z));
    float end=min(min(far.x,far.y),far.z);
    vec3 sky=backdrop(ray);
    float trans=1.;
    vec3 gas=vec3(0.);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    t+=jitter*.41;
    const vec3 sun=vec3(.50,-.36,.79);
    for(int i=0;i<166;i++){
        if(t>end||trans<.009)break;
        vec3 p=o+ray*t;
        float d=field(p);
        if(d>3.95){
            t+=d-2.15;
            continue;
        }
        // Break up the outline in object space, then integrate the illuminated
        // gas along the ray. A wider step is used during pointer interaction.
        float h=curl(p*vec3(.44,.42,.25));
        float fine=curl(p*vec3(2.5,2.3,1.45)+h*2.6);
        // Long wisps follow the direction of illumination. Smaller
        // fluctuations break up the surface without changing the mesh.
        vec3 flow=p-sun*dot(p,sun)*.86;
        float veil=noise3(flow*1.38+h*.8);
        float s=d+1.08*h+.33*fine+.23*veil;
        float base=smoothstep(18.,38.,p.z+11.*h);
        float stepSize=mix(.28,.79,moving)+.32*max(0.,s-.5);
        float dust=base*exp(-max(0.,s)*2.12)*max(.08,1.1+.69*h+.51*fine+.74*veil);
        if(dust>.001){
            float scatter=clamp((field(p+sun*1.5)-d)/1.5,.0,1.);
            float exposed=clamp((field(p+sun*5.)-d)/5.,.0,1.);
            // A thin, backlit lip at grazing angles. Probe outwards from
            // this voxel, not a screen-space edge, so it follows the gas.
            float grazing=1.-smoothstep(.08,.75,abs(field(p-ray*.94)-d));
            float filament=1./(1.+125.*pow(abs(veil+.21*fine),2.));
            float rim=exp(-abs(s-.24)*2.6);
            float rays=clamp(.52*scatter+.48*exposed-.26*h+.27*fine,0.,1.);
            float litEdge=rim*(.19+.81*rays)*(.32+.6*grazing+.4*filament);
            vec3 deep=vec3(.064,.033,.035);
            vec3 amber=mix(vec3(.33,.115,.035),vec3(1.28,.83,.32),rays);
            vec3 lit=mix(deep,amber,.10+.65*rays+.24*rim);
            lit+=vec3(.31,.49,.58)*litEdge;
            lit*=max(.16,.75+.8*fine-.62*h+.59*filament+.34*veil);
            lit*=.76+.24*exposed;
            lit+=vec3(.06,.115,.155)*grazing*rim;
            float opacity=1.-exp(-stepSize*dust*1.12);
            gas+=trans*lit*opacity;
            gas+=trans*base*vec3(.017,.041,.065)*exp(-abs(s-1.2)*1.2)*stepSize*(.11+.66*rays)*(.7+.9*filament);
            trans*=1.-opacity;
        }
        t+=stepSize;
    }
    vec3 peak=max(vec3(0.),gas-.71);
    colour=vec4(min(gas,vec3(.71))+peak/(1.+peak*2.45)+trans*sky,1.);
}`,
    async load(){
        const res=await fetch('textures/nurseries/pillars-volume.bin?v=2026122207');
        if(!res.ok)throw Error('Model '+res.status);
        const inflated=res.body.pipeThrough(new DecompressionStream('gzip'));
        const sdf=new Uint8Array(await new Response(inflated).arrayBuffer());
        if(sdf.length!==176*328*200)throw Error('Model dimensions');
        return sdf;
    },
    cameraDistance:near=>362-241*near,
    span:(portrait,view,sn)=>Math.max(portrait?174:123,96*view.height/view.space,(99+77*Math.abs(sn))*view.height/view.width)
};
