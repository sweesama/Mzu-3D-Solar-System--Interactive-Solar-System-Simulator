// The print model supplies the shape. Light, dust, stars and colours are
// illustrative. No part of the telescope image is projected onto its back.
window.CloudObject={
    shader:`
const vec3 lo=vec3(-42.,-82.,12.), hi=vec3(46.,82.,112.);
float field(vec3 p){
    return (texture(shape,(p-lo)/(hi-lo)).r*255.-128.)/16.;
}
void main(){
    vec2 xy=uv*extent;
    vec3 o=center+right*xy.x+up*xy.y-dir*180.;
    vec3 rcp=1./(dir+vec3(.000001));
    vec3 a=(lo-o)*rcp, b=(hi-o)*rcp;
    vec3 near=min(a,b), far=max(a,b);
    float t=max(max(near.x,near.y),near.z);
    float end=min(min(far.x,far.y),far.z);
    vec3 sky=backdrop(xy+vec2(dir.x*32.,dir.z*23.));
    float trans=1.;
    vec3 gas=vec3(0.);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    t+=jitter*.41;
    const vec3 sun=vec3(.50,-.36,.79);
    for(int i=0;i<166;i++){
        if(t>end||trans<.009)break;
        vec3 p=o+dir*t;
        float d=field(p);
        if(d>3.95){
            t+=d-2.15;
            continue;
        }
        // Break up the outline in object space, then integrate the illuminated
        // gas along the ray. A wider step is used during pointer interaction.
        float h=curl(p*vec3(.44,.42,.25));
        float fine=curl(p*vec3(2.5,2.3,1.45)+h*2.6);
        float s=d+1.17*h+.32*fine;
        float base=smoothstep(18.,38.,p.z+11.*h);
        float stepSize=mix(.34,.84,moving)+.32*max(0.,s-.5);
        float dust=base*exp(-max(0.,s)*2.12)*(1.1+.69*h+.51*fine);
        if(dust>.001){
            float scatter=clamp((field(p+sun*1.5)-d)/1.5,.0,1.);
            float exposed=clamp((field(p+sun*5.)-d)/5.,.0,1.);
            float rim=exp(-abs(s-.24)*2.6);
            float rays=clamp(.65*scatter+.35*exposed-.24*h+.24*fine,0.,1.);
            vec3 deep=vec3(.064,.033,.035);
            vec3 amber=mix(vec3(.33,.115,.035),vec3(1.28,.83,.32),rays);
            vec3 lit=mix(deep,amber,.10+.65*rays+.24*rim);
            lit+=vec3(.30,.49,.66)*rim*(.3+.61*rays);
            lit*=max(.24,.89+.64*fine-.71*h);
            float opacity=1.-exp(-stepSize*dust*.98);
            gas+=trans*lit*opacity;
            gas+=trans*base*vec3(.016,.041,.088)*exp(-abs(s-1.2)*1.68)*stepSize*(.14+.56*rays);
            trans*=1.-opacity;
        }
        t+=stepSize;
    }
    colour=vec4(gas+trans*sky,1.);
}`,
    async load(){
        const res=await fetch('textures/nurseries/pillars-volume.bin?v=2026122207');
        if(!res.ok)throw Error('Model '+res.status);
        const inflated=res.body.pipeThrough(new DecompressionStream('gzip'));
        const sdf=new Uint8Array(await new Response(inflated).arrayBuffer());
        if(sdf.length!==176*328*200)throw Error('Model dimensions');
        return sdf;
    },
    span:(portrait,view,sn)=>Math.max(portrait?174:123,96*view.height/view.space,(99+77*Math.abs(sn))*view.height/view.width)
};
