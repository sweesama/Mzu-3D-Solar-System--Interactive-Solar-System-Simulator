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
    lightShader:`
uniform sampler3D lightField;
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
    t+=jitter*.36;
    const vec3 sun=normalize(vec3(.50,-.36,.79));
    // Relative Henyey-Greenstein phase for an illustrative g = 0.32.
    float phase=.8976/pow(1.1024-.64*dot(sun,ray),1.5);
    for(int i=0;i<166;i++){
        if(t>=end||trans<.009)break;
        vec3 p=o+ray*t;
        float d=field(p);
        // Reserve enough distance per remaining sample on long grazing rays.
        float floorStep=i<72?0.:(end-t)/float(166-i);
        if(d>4.25){
            t+=max(d-3.1,floorStep);
            continue;
        }

        // This material is also evaluated by scripts/build-pillars-light.cjs.
        // Stretch the noise along the light direction in object space.
        float broad=noise3(p*vec3(.115,.126,.071)+12.8);
        float h=curl(p*vec3(.44,.409,.247)+broad);
        vec3 flow=p-.751*sun*dot(p,sun);
        float wind=noise3(.95*flow+h*vec3(.85,-.58,.32)+broad);
        float wisp=noise3(2.23*flow+wind*1.17+h*.48);
        float g=noise3(p*vec3(2.83,2.64,1.71)+wisp+h*2.4);
        float fine=g+.66*noise3(p.yzx*vec3(6.34,3.8,6.1)+g);
        float u=wind+.27*wisp+.21*fine;
        float strand=1./(1.+191.*u*u);
        float s=d+1.07*h-.74*wind+.38*fine+.57*broad;
        float bed=smoothstep(18.,24.,p.z)*smoothstep(16.,46.,p.z+15.*h+10.*broad);
        float body=.47*(1.-smoothstep(-2.,.35,s))+.76*exp(-max(s,0.)*2.65);
        float outer=exp(-max(s,0.)*.87)*(1.-smoothstep(2.8,4.25,d));
        float knots=max(.11,1.01+.83*h+1.20*wind+.47*wisp+.68*fine);
        float dust=bed*(body*knots+.022*outer*(.28+2.8*strand));

        // Distances are in the same units on both grids and in motion.
        float ds=min(end-t,max(floorStep,mix(.259,.63,moving)+.29*max(0.,s-.48)));
        if(dust>.00057){
            // R8 stores exp(-tau/2). Square it for direct transmission.
            float beam=texture(lightField,(p-lo)/(hi-lo)).r;
            float T=beam*beam;

            float rim=exp(-abs(s-.32)*3.54);
            float grazing=1.-smoothstep(.13,.74,abs(field(p-ray*.83)-d));
            float fleck=clamp(.74-.83*h+.77*fine+.49*wind-.9*broad+.45*strand,.13,1.96);
            float heat=clamp(T*(.97-.35*h+.44*wisp+.59*fine),0.,1.);
            float thread=wisp-.36*fine;
            float ridge=1./(1.+179.*thread*thread);
            vec3 shadow=vec3(.038,.025,.034)+vec3(.071,.095,.141)*(.5+.48*wind+.59*broad+.17*strand);
            vec3 ember=vec3(.304,.079,.022)*beam;
            vec3 scatter=mix(vec3(.74,.22,.056),vec3(1.15,.99,.56),heat)*heat*(.862+.138*phase);
            vec3 crest=vec3(.21,.399,.51)*rim*(.19+.83*grazing+.57*strand+.68*ridge)*(.2+.8*T);
            vec3 lit=(shadow+ember+scatter+crest)*fleck;
            float plume=clamp(.25+.36*wisp-.53*h+.91*strand+.67*ridge,0.,1.85);
            vec3 veil=mix(vec3(.57,.18,.061),vec3(.12,.29,.44),smoothstep(.53,1.46,s));
            veil*=plume*(.26+.74*T)*(.69+.31*phase);
            lit=mix(lit,veil,smoothstep(.34,1.25,s));
            float opacity=1.-exp(-ds*dust);
            gas+=trans*opacity*lit;
            gas+=trans*bed*ds*vec3(.011,.029,.042)*exp(-abs(s-1.32)*1.68)*plume*
                (.16+.74*T)*(.48+.52*grazing);
            trans*=1.-opacity;
        }
        t+=ds;
    }
    vec3 peak=max(vec3(0.),gas-.71);
    colour=vec4(min(gas,vec3(.71))+peak/(1.+peak*2.45)+trans*sky,1.);
}`,
    // Keep the standard fields for small screens, touch-first hardware and
    // constrained connections. The desktop path is never prefetched.
    supportsDetail(limit){
        return limit>=328&&innerWidth>=960&&innerHeight>=500&&matchMedia('(pointer:fine)').matches
            &&!(navigator.deviceMemory<=4||navigator.hardwareConcurrency<4)
            &&!navigator.connection?.saveData&&!['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType);
    },
    async loadDetail(signal){
        const request=new AbortController();
        const abort=()=>request.abort();
        if(signal.aborted)throw signal.reason;
        signal.addEventListener('abort',abort,{once:true});
        const cancelled=new Promise((_,reject)=>{
            request.signal.addEventListener('abort',()=>reject(request.signal.reason),{once:true});
        });
        const timeout=setTimeout(abort,20000);
        try{
            // The browser cannot cancel a module fetch. A late module must
            // never start a binary download after a band change or timeout.
            const depth=import('./models/pillars/depth.js?v=2026122901').then(module=>{
                if(request.signal.aborted)throw request.signal.reason;
                return module.load(request.signal);
            });
            return await Promise.race([depth,cancelled]);
        }catch(error){
            abort();throw error;
        }finally{
            clearTimeout(timeout);
            signal.removeEventListener('abort',abort);
        }
    },
    async load(limit,signal){
        // Both grids use the same world bounds and distance units. Never
        // allocate the full SDF on the smaller texture path.
        const compact=limit<328;
        const size=compact?[128,240,144]:[176,328,200];
        const lightSize=[88,164,100];
        const shapeURL=compact?'models/pillars/volume-240.bin?v=2026122601':'textures/nurseries/pillars-volume.bin?v=2026122207';
        const read=async(url,[w,h,d],request)=>{
            const response=await fetch(url,{signal:request.signal});
            if(!response.ok)throw Error('Model '+response.status);
            const reader=response.body.pipeThrough(new DecompressionStream('gzip')).getReader();
            const data=new Uint8Array(w*h*d);
            let at=0;
            for(;;){
                const {done,value}=await reader.read();
                if(done)break;
                if(at+value.length>data.length){
                    request.abort();
                    throw Error('Model dimensions');
                }
                data.set(value,at);
                at+=value.length;
            }
            if(at!==data.length)throw Error('Model dimensions');
            return data;
        };
        const shape=new AbortController(),beam=new AbortController();
        const abort=()=>{shape.abort();beam.abort()};
        signal.addEventListener('abort',abort,{once:true});
        let timeout=setTimeout(abort,30000);
        try{
            // An optional file must never strand the original shader.
            const light=read('models/pillars/light.bin?v=2026122601',lightSize,beam).catch(()=>null);
            const sdf=await read(shapeURL,size,shape);
            clearTimeout(timeout);
            timeout=setTimeout(()=>beam.abort(),1500);
            return {size,sdf,lightSize,light:await light};
        }catch(error){
            abort();throw error;
        }finally{
            clearTimeout(timeout);
            signal.removeEventListener('abort',abort);
        }
    },
    // An overview of the long diagonal needs more room on a tablet and
    // at steep pitches. Fit the projected extent of the four clouds, with
    // the same off-centre UI, pose, target and dolly as the original orbit.
    overviewSpan(view,yaw,pitch,offset){
        const side=Math.abs(Math.sin(yaw));
        // The long axis of the occupied field is ~0.41 rad from +Y.
        const along=Math.abs(Math.cos(yaw-.41)*Math.sin(pitch));
        // Smooth envelope of the projected SDF at the overview distance.
        const width=Math.max(99+77*side,90+86*side*(2-side)+24*along*(1-side));
        const height=Math.min(181,108+140*along);
        return Math.max(height,width*view.height/(view.width*(1-2*offset)));
    },
    // Spheres fitted to the four clouds in SDF coordinates. Split the three
    // large clouds along Z and fit the smallest in four parts. The margins
    // include diffuse gas on both grids. Recheck if the field changes.
    envelopes:[
        [7,-9,28,24],[8,-5,51,23],[11,-1,73,22],
        [-14,24,28,28],[-14,26,40,27],
        [-17,57,27,28],[-19,58,49,25],[-17,55,71,24],[-14,53,90,24],
        [21,-64,49,15],[27,-61,54,11],[28,-69,38,16],[29,-58,59,11]
    ],
    limitApproach(distance,{tx,ty,tz},dx,dy,dz){
        for(const [x,y,z,r] of this.envelopes){
            const a=tx-x,b=ty-y,c=tz-z;
            const depth=a*dx+b*dy+c*dz;
            const front=depth+r;
            if(front<=distance)continue;
            const off2=Math.max(0,a*a+b*b+c*c-depth*depth);
            // Extend the hemisphere smoothly from half its depth, avoiding
            // the abrupt change at a tangent. The target and scale stay fixed.
            const side=off2-.75*r*r,at=depth+.5*r;
            if(side<=0)distance=Math.max(distance,depth+Math.sqrt(r*r-off2));
            else if(at>distance)distance=Math.max(distance,at*at/(at+side/r));
        }
        return distance;
    },
    cameraDistance:near=>362-241*near,
    span:(portrait,view,sn)=>Math.max(portrait?174:123,96*view.height/view.space,(99+77*Math.abs(sn))*view.height/view.width)
};
