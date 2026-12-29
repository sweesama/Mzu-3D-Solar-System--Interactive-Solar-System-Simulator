// Detailed M16, imported only on an explicit 3D request or a saved 3D view.
// No shared-renderer settings, telescope textures or camera state are mutated.
// Geometry, Webb attribution, illustrative quantities and the build are in README.md.
const grid=[160,256,208], region=[112,128,96], tile=[64,64,64];
const lengths=[grid,region,tile].map(([w,h,d])=>4*w*h*d);

async function read(path,size,signal){
    const response=await fetch(new URL(path,import.meta.url),{signal});
    if(!response.ok||!response.body)throw Error('Pillars data '+response.status);
    const reader=response.body.pipeThrough(new DecompressionStream('gzip')).getReader();
    const bytes=new Uint8Array(size);
    let at=0;
    try{
        for(;;){
            const {value,done}=await reader.read();
            if(done)break;
            if(value.length>size-at)throw Error('Pillars data overflow');
            bytes.set(value,at);
            at+=value.length;
        }
        if(at!==size)throw Error('Incomplete pillars data');
        return bytes;
    }finally{
        reader.releaseLock();
    }
}
export async function load(signal){
    const [main,points]=await Promise.all([
        read('nebula.bin?v=2026122731',16+lengths.reduce((a,b)=>a+b),signal),
        read('webb-peaks.bin?v=2026122701',11701*8,signal)
    ]);
    const tag=new DataView(main.buffer,0,16);
    if(tag.getUint32(0)!==0x4d313645||lengths.some((n,i)=>tag.getUint32(4*(i+1),true)!==n))
        throw Error('Incompatible pillars field');
    let start=16;
    const [core,sky,flow]=lengths.map(n=>{
        const part=main.subarray(start,start+n);
        start+=n;
        return part;
    });
    return {depth:true,setup:(gl,compile,vertex)=>create(gl,compile,vertex,{core,sky,flow,points})};
}

// An angled view at the scale of the plate. Ease the roll away on the way
// to each close-up. Bound the four caps after projection, including the
// near side of the group, so a cap cannot disappear behind the top bar.
const caps=[
    [-11,52,95,11],[-20,54,81,12],[-17,26,45,12],
    [15,1,78,9],[28,-60,58,8],[27,-68,42,7]
];
function camera({tx,ty,tz,yaw,pitch,zoom,bank=0,clearance=0},{width,height,cy,space}){
    const portrait=height>width;
    const sn=Math.sin(yaw),cs=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
    const u=Math.min(1,Math.max(0,(zoom-1)/1.35)),near=u*u*(3-2*u),far=1-near;
    const roll=bank+.49*far*(1-.57*sn*sn)*(.62+.38*cp);
    const rc=Math.cos(roll),rs=Math.sin(roll);
    const right=[rc*cs-rs*sn*sp,rc*sn+rs*cs*sp,rs*cp];
    const up=[-rs*cs-rc*sn*sp,-rs*sn+rc*cs*sp,rc*cp];
    const dir=[-sn*cp,cs*cp,-sp];
    const offset=portrait?0:.084*(1-.61*far*sn*sn);
    const distance=CloudObject.limitApproach(CloudObject.cameraDistance(near)/zoom,{tx,ty,tz},...dir);
    let span=CloudObject.span(portrait,{width,height,space},sn*far);
    if(far>0){
        const vertical=Math.max(.19,Math.min(.412,.5-66/height,.5*space/height));
        const horizontal=Math.max(.21,.5-70/width);
        for(const [x,y,z,r] of caps){
            const project=axis=>(x-tx)*axis[0]+(y-ty)*axis[1]+(z-tz)*axis[2];
            const scale=far*distance/Math.max(distance*.64,distance+project(dir));
            const sx=project(right),sy=project(up);
            const room=horizontal-(sx<0?-offset:offset);
            span=Math.max(span,scale*(Math.abs(sy)+r)/vertical,
                scale*(Math.abs(sx)+r)*height/(room*width));
        }
    }
    // Leave room for the small, offset cloud at the crest of a pass.
    span=Math.max(span,far*clearance)/zoom;
    return {center:[tx,ty,tz],right,up,dir,extent:[span*width/height,span],
        shift:[-offset,cy/height-.5],distanceToTarget:distance};
}

function bindView(gl,program){
    const vectors=['center','right','up','dir'];
    const uniforms=Object.fromEntries([...vectors,'extent','shift','distanceToTarget']
        .map(k=>[k,gl.getUniformLocation(program,k)]));
    return view=>{
        gl.useProgram(program);
        for(const k of vectors)gl.uniform3fv(uniforms[k],view[k]);
        gl.uniform2fv(uniforms.extent,view.extent);
        gl.uniform2fv(uniforms.shift,view.shift);
        gl.uniform1f(uniforms.distanceToTarget,view.distanceToTarget);
    };
}

// Point-like peaks in the public NIRCam image are used only for the apparent
// star pattern. Depth, luminosity transfer and field beyond the photo are
// illustrative. Never sample the telescope image as a surface or sky texture.
function makeCluster(bytes){
    const count=bytes.byteLength/8;
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const data=new Float32Array((count+34000)*7);
    let seed=0x261a0b9e;
    const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    let index=0;
    const push=(x,y,z,q,r,g,b)=>{
        data[index++]=x; data[index++]=y; data[index++]=z;
        data[index++]=q; data[index++]=r; data[index++]=g; data[index++]=b;
    };
    // Additional faint field points outside the footprint, which becomes
    // visible as the observer moves around the model.
    for(let i=0;i<34000;i++){
        const x=(rand()-.5)*326,y=(rand()-.48)*320,z=61+(rand()-.5)*236;
        const a=.74982*(x-5)-.00203*y+.66164*(z-61);
        const b=.66153*(x-5)-.01643*y-.74974*(z-61);
        if(a>-75&&a<33&&b>-52&&b<50&&y>-85&&y<148&&rand()<.78)continue;
        const q=.16+.29*rand()+.408*Math.pow(rand(),19);
        const c=rand();
        push(x,y,z,q,.56+.44*c,.74+.15*c,1-.35*c);
    }
    // Only these five measured directions are associated with the five
    // small lamps in the gas model. Their depths are illustrative.
    const lampDepth=new Map([
        [1775.5,{v:776.5,depth:-9.4}],[1622.5,{v:252.5,depth:46.1}],
        [1117.5,{v:583.5,depth:53.6}],[1456.5,{v:814.5,depth:-.8}],
        [557.5,{v:924.5,depth:23.6}]
    ]);
    for(let k=0;k<count;k++){
        const i=k*8;
        const u=view.getUint16(i,true)/16;
        const v=view.getUint16(i+2,true)/16;
        const a=(u-1343)/17.81;
        const b=(v-925)/17.81;
        const sample=rand()*233-85;
        const local=lampDepth.get(u);
        const c=local?.v===v?local.depth:sample;
        const x=5+.74982*a+.66153*b+.01239*c;
        const y=-.00203*a-.01643*b+.99986*c;
        const z=61+.66164*a-.74974*b-.01098*c;
        const r=bytes[i+5]/255,g=bytes[i+6]/255,bl=bytes[i+7]/255;
        const warm=Math.min(1,Math.max(0,.35+1.22*(r-bl)));
        const cool=.48+.52*bl;
        push(x,y,z,bytes[i+4]/255,.47+.53*warm,.49+.44*g,cool);
    }
    return data.subarray(0,index);
}
function starField(gl,bytes,make,link){
    const vs=`#version 300 es
precision highp float;
layout(location=0)in vec3 p;
layout(location=1)in vec4 star;
uniform vec3 center,right,up,dir;
uniform vec2 extent,shift;
uniform float distanceToTarget,device,maxPoint;
uniform vec2 footprint;
out vec4 point;
out float rangeZ,diameter,radius;
void main(){
    vec3 v=p-center;
    float z=dot(v,dir);
    float dist=distanceToTarget+z;
    vec2 xy=vec2(dot(v,right),dot(v,up));
    vec2 pos=xy*(distanceToTarget/max(.01,dist))/extent-shift;
    gl_Position=dist<2.?vec4(2.,2.,2.,1.):vec4(2.*pos,0.,1.);
    float q=star.x;
    float halo=smoothstep(.958,1.,q);
    float size=(3.0+q*q*5.+smoothstep(.71,.958,q)*11.+halo*84.)*device;
    float span=1.-footprint.y;
    radius=.5*min(maxPoint,ceil(size/span))*span;
    diameter=clamp(ceil(size+2.*footprint.y),1.,maxPoint);
    gl_PointSize=diameter;
    rangeZ=clamp(.5+z/552.,0.,1.);
    point=star;
}`;
    const fs=`#version 300 es
precision highp float;
in vec4 point;
in float rangeZ,diameter,radius;
uniform float device;
uniform vec2 footprint;
out vec4 pixel;
void main(){
    vec2 p=(gl_PointCoord-.5)*diameter/device;
    float d2=dot(p,p),d=sqrt(d2),q=point.x;
    float flare=smoothstep(.958,1.,q);
    float f=.44+.48*q*q+.57*flare;
    float hot=pow(q,2.57);
    // At rest the star has the original point spread function. During a
    // drag, integrate a Gaussian over each wider pixel instead of merely
    // drawing the same luminous dot on a smaller raster.
    float reduction=footprint.y;
    float full=footprint.x;
    float variance=f*f+.264*smoothstep(.0,.26,max(.0,1.-full));
    float power=.041+hot*1.47+flare*2.74;
    float core=power*(f*f/variance)*exp(-d2/variance);
    float spread=0.;
    float cover=1.;
    if(reduction>0.){
        // Match the difference in variance of the two square footprints.
        // Use a separable integral and a smooth approximation to erf.
        float delta=.5*sqrt(reduction*(2.-reduction))/device;
        vec4 bounds=(p.xyxy+delta*vec4(-1.,-1.,1.,1.))*inversesqrt(variance);
        bounds=clamp(bounds,vec4(-4.),vec4(4.));
        vec4 erf=tanh(bounds*(1.128379+.102773*bounds*bounds));
        vec2 mass=erf.zw-erf.xy;
        core=power*f*f*.19634954*mass.x*mass.y/(delta*delta);
        spread=variance-f*f+delta*delta*(2./3.);
        // Padding keeps the core continuous across pixel boundaries. Limit
        // the halo to its original footprint, with a small allowance for
        // faint neighbours lost to the point-buffer depth test.
        vec2 edge=clamp(radius+.5-abs(p)*device,.0,1.);
        cover=mix(edge.x*edge.y,1.,.45*smoothstep(.52,.82,reduction));
    }
    float halo=(.108*hot+1.13*flare)/(1.+.14*(d2+spread/(1.+.14*d2)));
    float beams=0.;
    if(flare>.002){
        vec2 v=vec2(.983,.182);
        float l1=abs(dot(p,v));
        float l2=abs(dot(p,vec2(-.65,.76)));
        float l3=abs(dot(p,vec2(.334,.943)));
        float h=min(l1,min(l2,l3));
        float width=sqrt(1.+1.11*spread);
        beams=.41*flare/width*exp(-h*2.11/width-d*.063);
        halo+=.043*flare*exp(-d*.093);
    }
    float value=(core+cover*halo)*(.69+.31*smoothstep(.57,.98,q))+beams;
    // Approximate the RGBA8 peak clipping that occurs before reduction.
    value*=1.-.12*min(1.,1.4*spread)*smoothstep(.72,.98,q);
    if(value<(reduction>0. ? .002 : .006))discard;
    // A dim diffraction spike must not overwrite a brighter stellar core.
    gl_FragDepth=1.-min(.999,value*.38);
    pixel=vec4(value*mix(point.yzw,vec3(1.),min(.79,.23*core)),rangeZ);
}`;
    const program=link(vs,fs);
    const bind=bindView(gl,program);
    const device=gl.getUniformLocation(program,'device');
    const limit=gl.getUniformLocation(program,'maxPoint');
    const footprint=gl.getUniformLocation(program,'footprint');
    const maxPoint=Math.min(127,gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
    const points=makeCluster(bytes);
    const buffer=make('Buffer'),vao=make('VertexArray');
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
    gl.bindBuffer(gl.ARRAY_BUFFER,null);
    gl.bindVertexArray(null);
    const texture=make('Texture'),frame=make('Framebuffer'),depth=make('Renderbuffer');
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    let w=0,h=0;
    return (view,nativeHeight,width,targetHeight)=>{
        bind(view);
        gl.bindVertexArray(vao);
        gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
        if(w!==width||h!==targetHeight){
            w=width;h=targetHeight;
            gl.activeTexture(gl.TEXTURE3);
            gl.bindTexture(gl.TEXTURE_2D,texture);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
            gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
            gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
            gl.bindRenderbuffer(gl.RENDERBUFFER,null);
            if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Field buffer unavailable');
        }
        gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(limit,maxPoint);
        // Preserve apparent size when the motion budget changes the
        // framebuffer. A caller without a separate target keeps native size.
        const height=Math.max(h,nativeHeight||h);
        const relative=h/height;
        const full=Math.min(1.43,Math.max(.75,Math.sqrt(height/788)));
        const scale=relative*full;
        gl.uniform2f(footprint,full,1-relative);
        gl.uniform1f(device,scale);
        gl.drawArrays(gl.POINTS,0,points.length/7);
        gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    };
}

const fragment=single=>`#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D shape,grains;
uniform vec3 center,right,up,dir;
uniform vec2 extent,shift;
uniform float moving,distanceToTarget;
vec3 viewRay(vec2 xy){
    return normalize(dir*distanceToTarget+right*xy.x+up*xy.y);
}
in vec2 uv;
layout(location=0) out vec4 colour;
${single?'':'layout(location=1) out vec4 starFilter;'}
uniform bool separate;
uniform sampler3D lightField;
uniform highp sampler2D cluster;
const vec3 sceneMin=vec3(-126.,-144.,-42.);
const vec3 sceneWidth=vec3(252.,288.,216.);
const vec3 coreMin=vec3(-160.,-256.,-80.)/3.;
const vec3 coreWidth=vec3(320.,512.,416.)/3.;
const vec3 skyUV=1./sceneWidth;
const vec3 coreUV=1./coreWidth;
const vec3 source=vec3(19.,38.,102.);
vec3 palette(vec3 c){
    c=max(vec3(0.),c);
    return pow((c*(1.32*c+.112))/(c*(1.26*c+.728)+.147),vec3(.485));
}
float sq(float x){return x*x;}
float fold(float u,float width){float v=u/width;return 1./(1.+v*v);}
// Average a narrow emissive profile analytically between successive
// signed samples. The antiderivative is x / sqrt(x*x+w*w).
float membrane(float a,float b,float w){
    vec2 x=vec2(a,b);
    vec2 ends=x*inversesqrt(x*x+w*w);
    float h=abs(b-a);
    float m=(a+b)*.5;
    float t=inversesqrt(m*m+w*w);
    return .5*(h<.002?w*w*t*t*t:abs(ends.x-ends.y)/h);
}
// Local continuum scattered in the dust surrounding selected NIRCam peaks.
// Relative depths and energies are just an illustration.
float lightPocket(vec3 r,float power,float radius){
    float d2=dot(r,r);
    float weight=radius/(radius+d2);
    return power*weight*weight;
}
vec4 flow(vec3 u){return (texture(grains,u)-.5)*2.;}
void main(){
    vec3 o=center-dir*distanceToTarget;
    vec3 ray=viewRay((uv+shift)*extent);
    vec3 rcp=1./(ray+vec3(.000001));
    vec3 a=(sceneMin-o)*rcp, b=(sceneMin+sceneWidth-o)*rcp;
    vec3 near=min(a,b), far=max(a,b);
    float t=max(.01,max(max(near.x,near.y),near.z));
    float end=min(min(far.x,far.y),far.z);
    vec3 sky=vec3(.008,.009,.026);
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    vec4 glow=separate?vec4(0.):texelFetch(cluster,pixel,0);
    float depth=(distanceToTarget+(glow.a-.5)*552.)/dot(ray,dir);
    // One expensive ray per block. The four independent star depths
    // remain in the higher resolution point buffer.
    vec4 stop=vec4(0.),tau=vec4(0.);
    if(separate){
        pixel*=2;
        vec4 depths=vec4(texelFetch(cluster,pixel,0).a,
            texelFetch(cluster,pixel+ivec2(1,0),0).a,
            texelFetch(cluster,pixel+ivec2(0,1),0).a,
            texelFetch(cluster,pixel+ivec2(1,1),0).a);
        stop=(distanceToTarget+(depths-.5)*552.)/dot(ray,dir);
    }
    vec3 starT=vec3(1.);
    vec3 trans=vec3(1.);
    vec3 signal=vec3(0.);
    float sampling=mix(.174,.224,smoothstep(30.,105.,extent.y));
    // Both render paths use the same ray budget and near/far limits.
    float stepNear=mix(sampling,.5+.58*(sampling-.224),moving);
    float stepFar=mix(mix(1.28,1.85,smoothstep(30.,100.,extent.y)),3.95,moving);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    // Beyond the structured layer, intersect a succession of view-aligned
    // planes. Restarting a constant-length march at each exit produced
    // concentric bands in the light shining through the clearings.
    float qAir=stepFar*mix(.71,.92,moving)/max(.58,dot(ray,dir));
    // Optically thin gas and diffuse grains have distinct phase functions.
    // A broad cluster beyond the illuminated face excites the diffuse field.
    float viewScatter=.44+.15*smoothstep(-.96,.92,dot(ray,normalize(vec3(.29,.91,.31))));
    // Keep extended emission and the bright skin separate. Each is
    // attenuated on its actual ray, then reduced on opaque sight lines.
    vec3 escaped=vec3(0.);
    vec3 aureole=vec3(0.);
    vec2 prev=vec2(11.);
    float lastThread=0.,lastFlux=0.;
    vec4 cell=texture(lightField,(o+ray*t-sceneMin)*skyUV);
    for(int i=0;i<332;i++){
        if(t>=end||trans.r<.002)break;
        vec3 p=o+ray*t;
        vec4 env=cell;
        float d=env.a*18.;
        // Reserve a final sample for the far side on long grazing rays.
        float minStep=i<236?0.:(end-t)/float(332-i);
        if(d>=9.&&max(max(env.r,env.g),env.b)<mix(.025,0.041,moving)){
            prev=vec2(11.);
            t+=max(minStep,min(d-5.45,stepFar*2.63));
            cell=texture(lightField,(o+ray*t-sceneMin)*skyUV);
            continue;
        }
        float qStep=mix(stepNear,qAir,smoothstep(mix(3.34,3.0,moving),mix(8.57,8.05,moving),d));
        // The first interval covers 0.2 to 1.2 cells. Consecutive
        // intervals span one cell unless the adaptive budget intervenes.
        if(d>=mix(8.57,8.05,moving))qStep=qAir*(1.2-fract(t/qAir+.2));
        float ds=min(end-t,max(minStep,qStep));
        // Filter the narrow lines by distance marched, separately from
        // the speed budget. Applying the full movement factor to every
        // ridge displaces bright edges and fills narrow lanes of dust.
        float spread=moving*mix(.11,.24,smoothstep(.24,.55,ds));
        // Preserve the angular width of the lit folds. Diffuse gas can
        // tolerate a broader filter than the ridges on the same ray.
        float lineSpread=.52*spread;
        // Leave the settled sequence alone. Stay near each midpoint on
        // longer motion intervals to limit the displacement of fine fronts.
        float phase=.5+(jitter-.5)*mix(.12,.027,moving);
        vec3 z=p+ray*ds*phase;
        cell=texture(lightField,(p+ray*ds-sceneMin)*skyUV);
        env=mix(env,cell,phase);
        vec3 v=vec3(z.x-.17*z.z,z.y+.18*z.z,.76*z.z);
        vec4 h=flow(v*.0127+.14);
        vec4 k=flow(v.yzx*.0314+.034*h.zxy);
        vec4 l=vec4(0.);
        if(d<6.3||moving<.5||env.r>.16)l=flow(v.zxy*.0672+.029*k.yxz+.015*h.zyx);
        float tangle=h.r+.58*k.a+.32*l.g;
        float track=fold(h.g+.33*k.r+.25*l.b,.062+.081*spread)*(1.-.41*spread);
        float veil=exp(1.26*tangle-.47)*(.48+2.38*track+1.15*abs(k.g+.21*l.b));
        float wake=smoothstep(-.72,.54,h.r+.74*h.a+.54*k.g-.29*l.r);
        float rift=fold(h.g+.29*k.b+.31*l.a-.26*h.r,.092);
        // M16E carries diffuse gas, cold foreground dust, radiation
        // dispersed from the clouds, and a conservative step guide.
        float blue=sq(env.r)*veil*(.15+1.26*wake+2.3*rift)*viewScatter;
        float ionic=sq(env.b);
        float thin=exp(1.42*(h.b+.61*k.a)+.67*l.r-.37);
        float red=.175*sq(env.g)*thin;
        float haze=sq(env.g)*.077*veil;
        float plume=fold(h.a+.26*k.b,.31);
        vec3 diffuseSky=blue*mix(vec3(.00195,.0084,.0217),vec3(.00169,.0167,.0245),plume);
        diffuseSky+=red*vec3(.00658,.0024,.00198);
        vec3 scattered=haze*(vec3(.0046,.0021,.0032)*exp(min(2.5,1.13*red+.86*tangle))+blue*vec3(.24,.065,.024));
        vec3 extinction=vec3(.81,.98,1.32)*haze;
        float lineExcitation=ionic*(.23+thin)*(.17+.76*wake+1.2*track);
        vec3 chasm=(z-vec3(.7,22.,67.))/vec3(17.,30.,16.);
        float glen=1./(1.+dot(chasm,chasm));
        lineExcitation+=sq(glen)*(.48*blue+1.04*ionic)*(.19+wake+.66*track+.88*rift)*thin;
        vec3 lightMist=diffuseSky+lineExcitation*mix(vec3(.008,.021,.046),vec3(.054,.062,.076),smoothstep(.086,.53,ionic));
        vec3 diff=vec3(0.);
        vec3 fringe=vec3(0.);
        if(d<10.){
            // Recombination in the low-density gas streaming away from
            // the warm ridges toward the illuminating cluster.
            vec3 midTip=(z-vec3(.5,20.,71.))/vec3(25.,29.,24.);
            float plumeHead=exp(-.74*dot(midTip,midTip));
            float cone=fold(d-1.12-2.12*tangle-1.03*k.a,1.7+1.24*wake)*(1.-smoothstep(6.,10.,d));
            float pellicle=(.13+1.02*rift+.97*track)*(1.03+.74*k.y+.23*h.y)*thin;
            float fogDelta=cone*(.073+1.12*pellicle)*(.072+.84*wake+.8*abs(tangle));
            lightMist+=mix(vec3(.064,.111,.15),vec3(.31,.204,.097),rift)*plumeHead*fogDelta;
        }
        // Only the inner region needs the detailed three-dimensional
        // flow, stellar terms and a path integral across each membrane.
        if(d<6.3){
            vec4 m=flow(v*.156+.012*h.rgb+.04*l.bgr);
            vec4 n=flow(v.yzx*.437+.046*m.yzx+.036*k.zwy);
            float fibre=fold(l.a+.41*m.r+.21*n.g,.047+.056*spread)*(1.-.387*spread);
            float shear=l.g+.49*m.a+.26*n.r;
            float clouds=tangle*.7+shear*.73;
            vec3 offset=h.rgb*.49+k.ywx*.61+l.wyx*.33+m.rgb*.21+n.zyx*.059;
            vec4 mole=texture(shape,(z+offset-coreMin)*coreUV);
            if(dot(mole,vec4(1.))>.001){
                float boundary=6.-10.*mole.a;
                float dustEdge=boundary+.34*shear+.16*m.g+.107*n.a;
                float beam=mole.g*1.225;
                float light=beam*beam;
                vec3 along=z-source;
                float r2=dot(along,along);
                float view=-dot(along,ray)*inversesqrt(max(.0001,r2));
                float F=.63+.27*inversesqrt(1.07-.99*view);
                float flowPower=smoothstep(.238,.716,mole.b);
                float glowWarm=lightPocket(z-vec3(-16.51,53.93,66.41),1.12,4.82)
                  +lightPocket(z-vec3(-7.64,46.68,99.19),1.65,4.63)
                  +lightPocket(z-vec3(5.66,-.71,69.88),.81,7.2)
                  +lightPocket(z-vec3(-27.8,23.69,31.58),.46,2.81);
                float glowCool=lightPocket(z-vec3(17.59,-9.31,83.42),.24,9.1);
                float outer=1.-smoothstep(3.02,6.15,d);
                float win=.51*mole.b+.17*sqrt(beam)+.087;
                float knots=exp(1.23*clouds+.53*m.y-.47)*(.65+1.07*fibre+.65*track);
                // Cold condensations along the same transported sheets as the gas.
                // Vary absorption with the accumulated dust in each parcel.
                float pocket=smoothstep(.01,.91,.78*h.a-.93*h.r+.71*k.g+.51*l.b+.34*m.r);
                float pool=smoothstep(.13,.88,-.72*h.a+.77*h.g-.85*k.r+.63*l.a+.47*m.y);
                float rho=sq(mole.r)*.79*max(.145,knots)*(.76+1.18*pocket);
                float contact=exp(-abs(dustEdge-.23)*3.25);
                float sunlit=light*(.64+.77*track+1.23*fibre)*(.99-.39*pocket);
                // The apparent left pillar contains two separate clouds. The
                // exposed tip of the lower one faces the intervening cavity.
                vec3 neck=(z-vec3(-16.,26.,50.))/vec3(19.,16.,15.);
                float middle=exp(-dot(neck,neck))*(.77+.28*smoothstep(-.64,.54,.7*h.b-.46*l.g+.38*k.a));
                float height=smoothstep(31.,88.,p.z-.147*p.y+28.*middle);
                float root=smoothstep(2.,49.,p.z+6.1*h.b+3.8*k.y+4.3*l.z+3.*shear);
                float high=smoothstep(56.,91.,p.z+31.*middle-.28*p.y+.18*p.x+2.66*h.r+2.3*k.z);
                float side=sq(win)*(.64+.83*height);
                float threads=fold(m.b+.53*n.g+.46*l.r,.04+.072*lineSpread)*(1.-.507*lineSpread);
                float cover=smoothstep(-.7,.65,h.r-.94*k.g+.69*shear);
                float lane=fold(m.r-.52*l.a+.13*n.b,.127+.025*spread)*(1.-.121*spread);
                float whorl=fold(h.g+.18*k.a+.26*l.b-.09,.19);
                // Distinguish an opaque, weakly emitting molecular core, cold
                // entrained knots and an optically thinner ionized shell.
                // Compress the distance along diverging outflow lines.
                // Keep the derivative finite at the source.
                vec3 wind=along*pow(.206+.000496*r2,-.386);
                vec4 outflow=flow(wind*.195+.065*l.brg+.018*m.wxy);
                float streamer=fold(outflow.r+.39*outflow.g+.14*n.a,.066+.052*spread)*(1.-.343*spread);
                float cold=smoothstep(-.25,.65,-h.g+.73*k.a-.74*l.b+.46*m.a+.16*n.g);
                float plumes=fold(outflow.b+.34*m.a+.52*shear,.185);
                float filament=fold(k.b+.58*l.r-.35*m.r+.22*n.a,.13+.043*lineSpread)*(1.-.148*lineSpread);
                float grain=exp(.79*shear+.6*l.g+.35*m.r-.29);
                float fog=exp(-.71*abs(dustEdge-1.12));
                // Suspended cold condensations. Grains only drift a short
                // distance ahead of the compressed filaments.
                float lump=smoothstep(-.38,.47,.9*k.a-.63*k.b+.65*h.r+.74*l.r-.24*shear);
                float braid=smoothstep(.17,.61,-.69*k.a+.84*h.a+.58*l.b+.37*m.r);
                float fan=exp(-1.11*abs(dustEdge-1.59-.57*l.r-.42*m.x));
                float spin=fold(.66*h.r+.46*k.g-.46*l.r+.28*m.b+.14*n.w,.13);
                float tongue=.87*fan*(sq(lump)*(.52+1.18*spin)+braid*(.34+1.24*filament))*grain;
                float dust=exp(-1.03*abs(dustEdge-.72))*cold*cold*(.089+.82*filament+.58*plumes+.29*track)*grain;
                // Follow the broad folded front through the fine dust.
                // Individual grains modulate intensity, not its entire profile.
                float sheetEdge=boundary+.33*l.g+.096*m.g+.051*n.a;
                vec2 edge=vec2(sheetEdge-.17-.14*m.y-.05*n.w,
                                sheetEdge-.72-.28*shear-.24*outflow.g);
                bool entering=prev.x>=10.;
                vec2 last=entering?edge:prev;
                prev=edge;
                float skin=membrane(last.x,edge.x,.069+.088*lineSpread);
                float front=membrane(last.y,edge.y,.109+.08*lineSpread);
                float exposed=(.083+.93*cover)*(.39+1.62*grain)*(.11+1.06*win);
                float shell=F*(sunlit*.53+.38*light)*(.39+.82*exposed)*(.99-.44*cold);
                float aerosol=fold(dustEdge-1.92,.61+.64*pool)*win;
                float curtain=exp(-.98*abs(dustEdge-.74))*win;

                vec3 rim=mix(vec3(.42,.1,.017),vec3(.76,.45,.21),smoothstep(.06,.37,light));
                vec3 shadow=vec3(.0011,.001,.0018)+vec3(.011,.018,.036)*side*grain;
                float eddies=exp(.78*h.a+.94*k.b+.89*shear+.72*fibre-1.11);
                vec3 embedded=vec3(.21,.041,.009)*(.017+.26*side)*eddies*eddies;
                vec3 warm=vec3(.96,.38,.21);
                vec3 plasma=vec3(.445,.725,1.);
                vec3 cool=vec3(.096,.31,.74);
                scattered+=rho*(shadow+.85*embedded+F*rim*(.08*light+.19*sunlit)*(.89-.47*cold)+.029*beam*warm);
                scattered+=rho*pool*pool*vec3(.34,.078,.022)*(.027+.65*side);
                scattered+=dust*(shadow+.084*rim*sunlit);
                scattered+=tongue*(vec3(.009,.009,.018)*(.14+.36*lane)+.017*rim*sunlit);
                float crimp=fold(outflow.r-.27*outflow.a+.19*m.w+.14*n.x,.087+.054*spread)*(1.-.287*spread);
                float shreds=fold(outflow.g+.16*l.y+.33*m.z+.13*n.y,.052+.055*lineSpread)*(1.-.362*lineSpread);
                float lace=.19+.92*shreds+.79*crimp+.85*threads+.64*filament;
                float cap=win*(.04+.87*light+.09*sunlit)*(.27+.74*win);
                float lightCone=.47+.55*F;
                float split=clamp(.56+.63*tangle-.34*shear+.36*k.a+.46*m.b+.16*n.r,0.,1.);
                float opening=smoothstep(-.51,.37,-h.r+.4*k.r+.34*l.g-.58*k.a-.37*m.y+.24*n.w);
                vec3 excited=mix(vec3(.98,.38,.14),vec3(1.12,.85,.73),split);
                float facula=lightCone*cap*(.08+1.55*opening*opening);
                // Stable distance-integrated skin. The exposed grains
                // thermalize at the compression front. The tenuous
                // recombination layer extends a few model units farther.
                float flowline=smoothstep(-.47,.62,h.r-.54*h.a+.53*k.y+.37*shear);
                float slit=fold(outflow.b-.38*l.y+.19*m.b+.07*n.r,.092+.04*lineSpread);
                float filigree=.13+.54*flowline+.9*streamer+.81*slit+.64*threads+.61*filament;
                float ember=(.28+1.19*win)*(.031+.74*light+.31*sunlit)*(.07+1.11*height);
                float jet=smoothstep(-.17,.64,.63*h.a-.72*h.z+.46*k.b+.56*outflow.r+.26*n.a);
                float rimMix=.173+.78*jet+.53*split+1.3*filament;
                float torn=mix(.19,1.55,smoothstep(-.1,.72,.63*k.y+.77*l.a-.67*shear+.63*m.b));
                float flash=smoothstep(.024,.51,light+side*.25);
                vec3 heat=mix(vec3(.81,.18,.034),vec3(1.15,.65,.32),flash);
                vec3 edgeGlow=mix(vec3(.92,.37,.13),vec3(.94,.94,1.05),smoothstep(.09,.73,light+.31*win));
                float grazing=F*(.28+.82*opening+.66*split);
                diff+=skin*(.009+.58*shell)*filigree*heat*(.12+.94*height)*(.36+1.18*rimMix);
                diff+=skin*(.078+.55*shell)*grain*(.07+.93*height)*vec3(.45,.106,.025)*filament;
                diff+=facula*lace*fog*vec3(.016,.046,.09);
                diff+=contact*sunlit*(.19+.91*streamer)*pool*heat;
                diff+=curtain*side*(.48*threads+.58*fibre+.67*lane)*vec3(.55,.17,.076)*(.18+1.07*whorl);
                diff+=front*facula*lace*excited*(.18+.58*split);
                diff+=fan*spin*F*beam*(.011+.125*lace*lace)*vec3(.4,.207,.186);
                diff+=curtain*shell*(.08+.5*streamer+.36*threads+.24*plumes)*plasma;
                diff+=dust*(.13+.68*spin)*beam*vec3(.4,.07,.014);
                float knot=fold(.44*shear-.47*l.y+.48*k.r+.59*outflow.r+.07*n.a,.17);
                float wash=(.17+.68*cover+.39*knot)*(.63+.71*flowline);
                float nearGlow=fold(dustEdge-.67-.46*outflow.b,.29+.21*spread);
                float flare=fold(dustEdge-1.33-.27*m.b-.27*l.g,.83+.32*fibre);
                float tail=fold(dustEdge-2.56-1.24*shear-.71*k.g,1.36)*(1.-smoothstep(2.4,4.3,boundary));
                float jetGlow=win*(.071+.95*light)*rimMix*wash*(.1+.89*high);
                fringe+=front*ember*filigree*grazing*edgeGlow*(.31+.65*torn);
                fringe+=nearGlow*ember*(.12+filament+.74*lace)*vec3(.31,.18,.084)*rimMix;
                fringe+=flare*jetGlow*vec3(.31,.45,.67)*(.23+.84*jet+1.23*slit+.74*threads);
                fringe+=tail*jetGlow*vec3(.19,.34,.54)*(.09+1.61*streamer+1.91*threads);
                fringe+=aerosol*F*(.11+1.25*streamer+.57*lane)*(.026+.61*light)*cool;
                float hot=smoothstep(.086,.72,win*beam+.41*beam);
                vec3 skirt=vec3(.012,.039,.083)*high*(.071+.93*hot);
                diff+=skirt*tail*(.29+.62*jet+.73*threads)*(.34+.93*torn);
                // Photoevaporating sheets from a transported emissivity field.
                float excitation=flowPower*flowPower;
                float jetLength=smoothstep(-1.27,.91,dustEdge);
                float wakeMix=jetLength*(.07+1.21*height);
                float wave=flowPower-.47+.23*shear+.18*l.a+.21*outflow.r+.09*n.g;
                float crest=fold(wave,.067+.052*spread);
                float tuft=smoothstep(-.34,.71,.53*l.r+.72*k.y+.39*h.a+.27*m.y+.29*n.g);
                float fingers=outer*smoothstep(-.28,.63,wave+.26*jet);
                float surge=(.038*excitation+.18*crest*flowPower+.091*fingers)*wakeMix*(.18+.68*F+.93*fibre+.78*slit)*(.091+1.36*tuft);
                vec3 warmJet=mix(vec3(.96,.25,.067),vec3(1.,.78,.58),smoothstep(.25,.86,light));
                float streamerRidge=fold(outflow.g+.19*shear+.22*m.x+.086*n.y,.074+.055*lineSpread);
                float densityLine=(.25+1.63*streamerRidge+.72*streamer+1.34*filament);
                diff+=.68*surge*warmJet*(.114+.36*jet+.4*streamerRidge+.19*lace)*(.36+.97*split);
                fringe+=surge*vec3(.59,.79,.99)*densityLine*(.73+1.31*slit);
                float curtainLight=(.01+1.77*surge+.046*beam)*high;
                fringe+=curtainLight*(.14+.62*streamer+.75*threads)*vec3(.64,.8,.96);
                // Excited grains break into hot seams along the fluted walls.
                float foldLight=fold(.64*l.b+.48*m.r+.26*n.a+.29*outflow.a,.052+.041*spread);
                float crevice=fold(dustEdge-.3-.52*l.g-.19*n.y,.33+.04*spread);
                float arc=fold(.83*k.r+.69*l.g+.46*m.r+.19*n.b,.074+.063*spread);
                float seams=foldLight*(.21+2.33*crevice)*(.22+1.1*arc+.67*jet)*(.36+.84*slit);
                diff+=vec3(1.05,.34,.124)*seams*(.018+.095*beam+.094*win)*(.18+1.44*pool+.76*opening);
                // Folds reveal secondary surfaces in the half-lit body.
                vec4 ribs=flow(v*vec3(.161,.161,.064)+.143*k.yzw+.063*l.wyx+.016*m.wyz);
                float distortion=.67*l.b+.35*k.a-.24*m.g+.125*n.r;
                float channel=smoothstep(-.14,.41,.59*h.z+.88*k.a-.44*l.w+.32*ribs.y);
                float arch=fold(distortion+.81*ribs.g-.34*ribs.a+.19*n.y,.047+.043*spread);
                float ruffle=fold(.87*ribs.b-.32*ribs.r-.49*l.g+.38*m.r+.17*n.w,.08+.054*spread);
                float ledge=fold(dustEdge-1.01-.91*ribs.g-.83*distortion,.27+.19*spread);
                float throat=fold(dustEdge-.43+.76*shear,.25+.17*spread);
                float carve=smoothstep(-.36,.53,ribs.r-.38*k.g+.71*shear+.26*h.a);
                float inside=.13+.91*win+.43*light;
                float trench=(.18+carve+1.2*pool)*(.27+1.37*channel);
                float heatFlux=(.32+arch+.74*fibre+1.32*ruffle)*trench*inside;
                vec3 midGlow=mix(vec3(.53,.114,.022),vec3(.86,.4,.165),min(1.,.41*beam+channel));
                float mid=1.-smoothstep(52.,93.,z.z-.23*z.y);
                float ridgeLayer=(.14*throat+.17*ledge+.013*flare);
                diff+=heatFlux*midGlow*(.096+.39*mid)*(.14+1.39*sq(pool))*ridgeLayer;
                diff+=vec3(.014,.037,.061)*mid*(.25+.77*channel)*aerosol*(.86+1.84*arch+.57*shear);
                float finger=(.07+.61*ruffle+1.24*arch)*pow(.37+.64*carve,2.)*cold;
                dust+=finger*(.91*ledge+.36*throat+.11*fan);
                rho*=.87+1.39*sq(1.-channel);
                // Warm line emission in eroded pockets. All coordinates are fixed in the cloud.
                float folded=fold(ribs.b+.42*l.a+.44*m.y+.21*n.a,.066+.036*spread);
                float backscatter=beam*F*(.18+.71*channel+filament+.45*folded);
                float lipLight=backscatter*(.81*ruffle+.33*arch+1.18*spin+.27*crimp)*(.13+2.4*carve);
                float lip=membrane(last.x-.26,edge.x-.26,.14+.088*lineSpread);
                diff+=vec3(.94,.51,.34)*lip*lipLight*(.049+.097*jet)*(.1+1.05*height+.46*pool);
                float tipWind=lightPocket(z-vec3(15.,1.,78.),.75,24.);
                diff+=vec3(1.14,.078,.016)*tipWind*(.43*skin+.36*ledge)*torn*(.25+1.22*filament);
                // Directed ionized outflow around the locally exposed tips.
                // Light propagates into a broken, dilute layer beyond the
                // warm skin. Intervening dust attenuates both components.
                float frontHeat=(.04+high+.97*middle)*(.081+.92*smoothstep(-46.,-3.,z.y))*(.35+win+.22*beam);
                float tendril=(.07+1.18*filament+.8*streamer+1.3*arch+.77*slit)*(.15+.74*jet+.69*opening)*frontHeat;
                float tipFurrow=smoothstep(-.47,.68,.61*h.a-.70*k.w+.44*k.r+.86*l.g-.37*m.y);
                float impact=fold(z.z-.12*z.y+.21*z.x-69.,28.)*fold(z.y-14.,36.);
                float burn=(.61+3.42*impact)*(.16+1.27*tipFurrow)*tendril;
                float coronalRidge=burn*(.17*ledge+.35*front+.27*nearGlow+.17*skin);
                float coronalCurtain=burn*(.118*tail+.15*flare+.045*aerosol)*(.17+1.13*streamer+.96*fibre+1.36*filament);
                fringe+=vec3(.99,.41,.16)*coronalRidge+vec3(.52,.59,.71)*coronalCurtain;
                diff+=.021*coronalRidge*vec3(.83,.26,.084)*(.08+.86*hot);
                diff+=.012*coronalCurtain*vec3(.99,.68,.47)*(.07+.83*beam);
                // Neutral knots survive in the escaping layer. Project
                // along source-centred directions so that a strand can
                // interrupt both the ridge and the veil in front of it.
                vec3 vent=along*inversesqrt(3.6+r2);
                vec4 tuftSeed=flow(vent*vec3(1.97,2.08,1.81)+.083*k.wxy+.047*l.yzx);
                float strand=tuftSeed.a+.47*tuftSeed.g+.17*m.x+.07*n.y;
                float strandCore=fold(strand,.093+.045*lineSpread)*(1.-.24*lineSpread);
                float coneShade=smoothstep(-.25,.54,.59*tuftSeed.r-.81*tuftSeed.b+.45*h.g-.23*k.b);
                float coldRays=(.34+.57*coneShade)*(.36+.69*cold+1.56*strandCore);
                float jetPlume=fold(dustEdge-1.26-.42*tuftSeed.y-.28*shear,1.33)*(1.-smoothstep(3.,5.6,boundary));
                float shaded=coldRays*jetPlume*(.32+.83*height);
                float ion=fold(strand-.148,.069+.053*lineSpread)*(1.-.32*lineSpread);
                float ridge=(.19+1.27*ion+.58*arch+.41*ruffle);
                float hotLayer=.04+.94*height;
                dust+=.077*shaded*(.49+.71*lump+.59*carve);
                float visibility=1./(1.+1.3*shaded);
                fringe*=visibility*mix(vec3(.96,.59,.39),vec3(.80,.94,.99),smoothstep(.15,2.75,dustEdge))
                    *(.29+.69*ridge+.38*jet+.21*channel);
                diff*=.39+.61*visibility;
                float seam=hotLayer*exposed*light*visibility*(.07+.93*opening);
                float strandEdge=fold(1.17*strand+.26*shear+.063*n.g,.052+.044*lineSpread);
                float hotVein=(.09+.82*slit+.87*ruffle+.79*strandCore+1.03*strandEdge);
                diff+=.72*seam*vec3(1.,.43,.17)*skin*ridge*(.32+.82*torn);
                float ridgeGlow=seam*visibility*(.01+1.08*skin+.53*front+.25*ledge);
                fringe+=ridgeGlow*vec3(1.,.63,.42)*hotVein*(.52+.98*ridge);
                fringe+=seam*vec3(.21,.47,.63)*tail*ion*(.12+.78*jet+.61*slit);
                // A sheet pointing back to the cluster changes slowly along
                // a light ray. Its opaque fold and lit lip share a single
                // signed coordinate, including when seen from behind.
                vec4 sheet=flow(vent*vec3(1.28,1.41,1.23)+.029*h.zwx+.01*k.zwy);
                float thread=sheet.r+.43*sheet.a+.24*h.y+.11*k.a;
                float prior=entering?thread:lastThread;
                lastThread=thread;
                float threadWidth=.099+.06*lineSpread;
                float lipWidth=.064+.048*lineSpread;
                float knotLine=2.*threadWidth*membrane(prior,thread,threadWidth);
                float lipLine=2.*lipWidth*membrane(prior-.19,thread-.19,lipWidth);
                float plumeMask=height*smoothstep(-.41,.55,sheet.b+.6*h.r-.43*k.g);
                float trail=plumeMask*(.25+.85*win)*fold(dustEdge-1.07-.38*h.r,1.04);
                float block=knotLine*trail;
                dust+=.65*block;
                diff*=(1.-.62*block)*(.72+.45*hot);
                fringe*=(1.-.85*block)*(.59+.39*hot);
                // Concentrate the escaping light into the exposed creases.
                float wisp=trail*(.24+1.2*hot)*lipLine;
                diff+=wisp*(.38+1.27*skin+.8*front)*warmJet;
                fringe+=wisp*(1.02+.73*tail)*edgeGlow;
                // Match the irradiance to the interval used by the two
                // membranes, even on long steps through backlit gas.
                float curl=hotLayer*fold(sheetEdge-.48+.44*h.b+.33*k.r,.56);
                float wall=smoothstep(-.32,.56,h.g-.31*h.r+.7*k.r-.4*l.r);
                dust+=.28*curl*wall;
                float flux=curl*(.017+.5*beam)*(.085+1.07*opening)*(.075+1.48*wall);
                float lit=entering?flux:.5*(flux+lastFlux);
                lastFlux=flux;
                diff+=lit*(.28*skin+1.31*front)*vec3(1.,.46,.22);
                fringe*=root*outer;
                diff*=(.081+.919*root)*outer;
                scattered*=.16+.84*root;
                vec3 colourSource=glowWarm*vec3(1.25,.425,.089)+glowCool*vec3(.53,.72,1.);
                scattered+=colourSource*(.1+.26*beam+.48*rho+.18*tongue)*(.087+.52*grain+.66*filament+.81*slit);
                rho*=max(.002,root);
                dust*=root;
                tongue*=root;
                extinction+=tongue*vec3(.65,.76,.81)+rho*vec3(1.63,1.95,2.31)*(1.+.26*pocket)+dust*vec3(.97,1.21,1.52);
            }else prev=vec2(11.);
        }else prev=vec2(11.);
        vec3 alpha=1.-exp(-ds*extinction);
        vec3 integral=mix(vec3(ds),alpha/max(vec3(.00001),extinction),step(vec3(.00006),extinction));
        signal+=trans*(scattered+diff)*integral;
        escaped+=trans*lightMist*integral;
        aureole+=trans*fringe*integral;
        if(separate)tau+=clamp(stop-t,0.,ds)*extinction.g;
        else if(t<depth)starT=trans*exp(-extinction*min(ds,depth-t));
        trans*=1.-alpha;
        t+=ds;
        jitter=fract(jitter+.618033989);
    }
    // Lock the broadest re-emission to translucent sight lines.
    float holes=pow(max(.0001,trans.g),.37);
    signal*=.78+.22*holes;
    signal+=escaped*(.023+1.003*holes);
    signal+=aureole*(.008+holes*(1.51-.46*holes));
    colour=vec4(palette(signal)+trans*sky+(separate?vec3(0.):glow.rgb*starT),1.);
    // A float can carry an eight-bit colour and an eight-bit transmission
    // separated by eight zero bits. The low byte contributes less than
    // 1/65536 to filtered RGB, but remains exact for the point lookup.
    ${single?`if(separate){
        colour=floor(clamp(colour,0.,1.)*255.+.5)+floor(exp(-tau)*255.+.5)/65536.;
    }`:'starFilter=exp(-tau);'}
}`;

// A visitor who starts the flight on the overview sees the space between
// the two left clouds before approaching the first cap. On the final leg
// pull back before crossing the four tips. The waypoints and timing remain
// identical. The viewer keeps its short route for reduced motion.
function arc(state,part,u,from,to){
    const start=part===0&&Math.abs(from.yaw)<.4&&Math.abs(from.pitch)<.29&&from.zoom<=1.12;
    if(!start&&part!==3)return;
    const x=start?Math.max(0,(u-.32)/.68):Math.min(1,u/.63);
    const t=x*x*(3-2*x);
    for(const key of ['tx','ty','tz','yaw','pitch'])state[key]=from[key]+(to[key]-from[key])*t;
    state.zoom=from.zoom*(to.zoom/from.zoom)**t;
    const sway=Math.sin(u*Math.PI)**2;
    state.yaw+=sway*(start?-1.1:1.30);
    state.pitch+=sway*(start ? .21 : .48);
}

// A single continuous arc from the familiar projection to the far side.
// Reverse when starting closer to the far end. The analytic lens envelope
// avoids a zoom pulse as the limiting cap swaps during a turn.
function flyover(t,origin){
    function path(u){
        const phase=.47*u+.53*u*u*(3-2*u);
        const angle=2*Math.PI*phase,b=Math.sin(angle),c=.5-.5*Math.cos(angle);
        const peak=Math.min(1,phase*3.35);
        return {tx:5-5*c,ty:4*c,tz:61+3*c-5*b*b-3*phase,zoom:1-.027*b*b-.038*phase,
            yaw:-.088+2.948*phase-.094*b,pitch:.045+1.16*c+.141*b-.127*phase,
            bank:.698*b+.49*c-.22*phase,clearance:123+32*peak*peak*(3-2*peak)+7*b*b-12*phase**5};
    }
    const reverse=origin&&Math.cos(origin.yaw-2.86)>Math.cos(origin.yaw+.088);
    const view=path(reverse?1-t:t);
    // Accept a hand-positioned camera without snapping to an endpoint.
    if(origin&&t<.19){
        const start=path(reverse?1:0);
        const u=t/.19,keep=1-u*u*(3-2*u);
        const delta=origin.yaw-start.yaw;
        view.yaw+=keep*Math.atan2(Math.sin(delta),Math.cos(delta));
        for(const key of ['tx','ty','tz','pitch','bank','clearance']){
            const base=key==='clearance'?123:0;
            view[key]+=keep*((origin[key]??base)-start[key]);
        }
        view.zoom*=(origin.zoom/start.zoom)**keep;
        view.zoom=Math.max(.67,Math.min(5,view.zoom));
        view.pitch=Math.max(-1.46,Math.min(1.46,view.pitch));
    }
    return view;
}

// Resolve the dim streaks of light and the cloud image at different scales.
// Reconstruct from a single floating-point output where supported,
// or separate RGBA8 colour and transmission outputs on other devices.
function resolveLight(gl,make,link,single){
    const vs=`#version 300 es
void main(){
    vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
    gl_Position=vec4(corner*2.-1.,0.,1.);
}`;
    const fs=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D cloud,attenuation,lights;
out vec4 pixel;
vec3 gasAt(vec2 p){
    return texture(cloud,p).rgb${single?'/255.':''};
}
// A twofold reconstruction always lands a quarter of a pixel either
// side of the ray centre. Fold the two positive cubic weights into one
// bilinear sample. Signed lobes are limited to avoid bright outlines.
vec3 row(vec3 x,float y){
    return gasAt(vec2(x.y,y))*1.09375
         - gasAt(vec2(x.x,y))*.0703125
         - gasAt(vec2(x.z,y))*.0234375;
}
void main(){
    ivec2 xy=ivec2(gl_FragCoord.xy),cell=xy/2;
    ivec2 sub=xy-2*cell;
    vec2 unit=1./vec2(textureSize(cloud,0));
    vec2 side=(vec2(sub)*2.-1.)*unit;
    vec2 p=(vec2(cell)+.5)*unit;
    vec2 a=p-side,b=p+.207142857*side,c=p+2.*side;
    vec3 x=vec3(a.x,b.x,c.x);
    vec3 coarse=gasAt(p);
    vec3 gas=row(x,b.y)*1.09375-row(x,a.y)*.0703125-row(x,c.y)*.0234375;
    gas=clamp(gas,coarse-.23,coarse+.23);
    vec3 star=texelFetch(lights,xy,0).rgb;
    int index=sub.x+2*sub.y;
    float t=${single?'fract(texelFetch(cloud,cell,0)[index])*65536./255.':'texelFetch(attenuation,cell,0)[index]'};
    // Dust attenuates blue light more strongly. Use the green optical
    // depth above with the representative ratios of this mixture.
    vec3 filterRGB=pow(vec3(t),vec3(.835,1.,1.226));
    pixel=vec4(gas+filterRGB*star,1.);
}`;
    const program=link(vs,fs),frame=make('Framebuffer');
    const attachments=single?[gl.COLOR_ATTACHMENT0]:[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1];
    const targets=attachments.map(()=>make('Texture'));
    gl.useProgram(program);
    for(const [name,unit] of [['lights',3],['cloud',4],['attenuation',5]])
        gl.uniform1i(gl.getUniformLocation(program,name),unit);
    let width=0,height=0;
    function begin(w,h){
        gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
        if(w!==width||h!==height){
            for(let i=0;i<targets.length;i++){
                gl.activeTexture(gl.TEXTURE4+i);
                gl.bindTexture(gl.TEXTURE_2D,targets[i]);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
                gl.texImage2D(gl.TEXTURE_2D,0,single?gl.RGBA32F:gl.RGBA8,w,h,0,
                    gl.RGBA,single?gl.FLOAT:gl.UNSIGNED_BYTE,null);
                gl.framebufferTexture2D(gl.FRAMEBUFFER,attachments[i],gl.TEXTURE_2D,targets[i],0);
            }
            gl.drawBuffers(attachments);
            if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
                throw Error('Cloud buffers unavailable');
            width=w;height=h;
        }
        gl.viewport(0,0,w,h);
    }
    function end(){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.useProgram(program);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    return {begin,end};
}

// On slower devices a full-resolution draw can hold the command queue
// for longer than a whole gesture. Leave the last preview on screen. Fill
// a private colour buffer in bands, with at most one outstanding band.
// An interaction discards the unfinished view, including the fence. The
// sample coordinates and integration order along each ray are unchanged.
function refinement(gl,make,render){
    let target,colour,width,height,job=null,failed=null;
    let previewFence=null,previewStart=0,until=0;
    function preview(){
        previewFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
        if(!previewFence)throw Error('Pillars preview fence unavailable');
        previewStart=performance.now();
        gl.flush();
    }
    function stopWaiting(){
        if(previewFence&&!gl.isContextLost())gl.deleteSync(previewFence);
        previewFence=null;until=0;
    }
    function cancel(){
        stopWaiting();
        if(job?.fence&&!gl.isContextLost())gl.deleteSync(job.fence);
        job=null;
    }
    function allocate(w,h){
        if(!target){
            target=make('Framebuffer');
            colour=make('Renderbuffer');
        }
        if(width===w&&height===h)return;
        gl.bindRenderbuffer(gl.RENDERBUFFER,colour);
        gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,w,h);
        gl.bindRenderbuffer(gl.RENDERBUFFER,null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,target);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,colour);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
            throw Error('Pillars refinement target unavailable');
        width=w;height=h;
    }
    function band(angle,y,rows){
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0,y,width,rows);
        try{render(angle,width,height,target)}
        finally{
            gl.disable(gl.SCISSOR_TEST);
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        }
    }
    function prepare(state,view,w,h){
        try{
            // Queued animation callbacks can run before the preview has
            // finished drawing. Start the short input window only when
            // its commands have retired. Never block the main thread.
            if(previewFence){
                const status=gl.clientWaitSync(previewFence,0,0);
                if(status===gl.WAIT_FAILED||(status===gl.TIMEOUT_EXPIRED&&performance.now()-previewStart>12000))
                    throw Error('Pillars preview interrupted');
                if(status===gl.TIMEOUT_EXPIRED)return false;
                stopWaiting();
                until=performance.now()+115;
            }
            if(until&&performance.now()<until)return false;
            const id=JSON.stringify([state,view,w,h]);
            if(job?.id!==id){
                cancel();allocate(w,h);
                // One band is at most about the cost of a low-resolution
                // interactive frame. Keep boundaries on eight-pixel rows.
                const step=Math.max(8,8*Math.floor(64000/(8*w)));
                job={id,angle:camera(state,view),step,at:0};
            }
            const v=job;
            if(v.fence){
                const status=gl.clientWaitSync(v.fence,0,0);
                if(status===gl.WAIT_FAILED||(status===gl.TIMEOUT_EXPIRED&&performance.now()-v.start>12000))
                    throw Error('Pillars refinement interrupted');
                if(status===gl.TIMEOUT_EXPIRED)return false;
                gl.deleteSync(v.fence);v.fence=null;
            }
            if(h-v.at<=v.step)return true;
            v.start=performance.now();
            band(v.angle,v.at,v.step);
            v.at+=v.step;
            v.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
            if(!v.fence)throw Error('Pillars refinement fence unavailable');
            gl.flush();
            return false;
        }catch(error){
            // Propagate through the same failure path as a one-pass draw.
            cancel();failed=error;
            return true;
        }
    }
    function finish(moving){
        stopWaiting();
        if(failed)throw failed;
        if(!job)return false;
        if(moving||job.fence||gl.drawingBufferWidth!==width||gl.drawingBufferHeight!==height){
            cancel();return false;
        }
        band(job.angle,job.at,height-job.at);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,target);
        gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT,gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
        job=null;
        return true;
    }
    return {prepare,cancel,finish,preview};
}

function create(gl,compile,vertex,fields){
    const owned=[];
    let strips;
    let disposed=false;
    function make(type){
        const obj=gl['create'+type]();
        if(!obj)throw Error('Pillars '+type+' unavailable');
        owned.push([type,obj]);
        return obj;
    }
    function dispose(){
        if(disposed)return;
        disposed=true;
        strips?.cancel();
        if(gl.isContextLost())return;
        gl.useProgram(null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindRenderbuffer(gl.RENDERBUFFER,null);
        gl.bindVertexArray(null);
        gl.bindBuffer(gl.ARRAY_BUFFER,null);
        gl.disable(gl.DEPTH_TEST);
        for(const [type,obj] of owned.reverse())gl['delete'+type](obj);
        gl.activeTexture(gl.TEXTURE0);
    }
    function link(vs,fs){
        const program=make('Program');
        for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
            const obj=compile(gl,kind,src);
            try{gl.attachShader(program,obj)}finally{gl.deleteShader(obj)}
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        return program;
    }
    try{
        // D3D can compile a second volume shader on the first drag that
        // needs two outputs. Use one output from preview to refinement
        // without adding an offscreen pass to the normal draw.
        const single=!!(gl.getExtension('EXT_color_buffer_float')&&gl.getExtension('OES_texture_float_linear'));
        const program=link(vertex,fragment(single));
        const bind=bindView(gl,program);
        const loc=name=>gl.getUniformLocation(program,name);
        const movingUniform=loc('moving'),separate=loc('separate');
        gl.useProgram(program);
        const upload=(unit,name,dims,data,wrap)=>{
            gl.activeTexture(gl.TEXTURE0+unit);
            gl.bindTexture(gl.TEXTURE_3D,make('Texture'));
            for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
                gl.texParameteri(gl.TEXTURE_3D,filter,gl.LINEAR);
            for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
                gl.texParameteri(gl.TEXTURE_3D,axis,wrap);
            gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,...dims,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
            gl.uniform1i(loc(name),unit);
        };
        upload(0,'shape',grid,fields.core,gl.CLAMP_TO_EDGE);
        upload(1,'grains',tile,fields.flow,gl.REPEAT);
        upload(2,'lightField',region,fields.sky,gl.CLAMP_TO_EDGE);
        gl.uniform1i(loc('cluster'),3);
        const stars=starField(gl,fields.points,make,link);
        const upscale=resolveLight(gl,make,link,single);
        if(gl.getError()!==gl.NO_ERROR)throw Error('Pillars resource upload failed');
        let first=true,firstSplit=true;
        function render(angle,w,h,target,view={},moving=false){
            gl.viewport(0,0,w,h);
            stars(angle,moving?view.settledHeight:0,w,h);
            if(target)gl.bindFramebuffer(gl.FRAMEBUFFER,target);
            const split=moving&&view.twice&&w%2===0&&h%2===0;
            if(split)upscale.begin(w/2,h/2);
            bind(angle);
            gl.uniform1i(separate,split?1:0);
            // Keep the long stride at the lowest budgets. Ramp up before
            // half resolution so crossing the split boundary changes only
            // the reconstruction, not the sampling along the ray.
            const ratio=(split ? .5 : 1)*h/(view.settledHeight||Infinity);
            const speed=Math.max(.34,Math.min(1,1.58-3.0*ratio));
            gl.uniform1f(movingUniform,moving?speed:0);
            gl.drawArrays(gl.TRIANGLES,0,3);
            if(split)upscale.end();
            return split;
        }
        strips=refinement(gl,make,render);
        const draw=({state,view,moving})=>{
            if(disposed)throw Error('Pillars already released');
            const split=!strips.finish(moving)&&render(camera(state,view),
                gl.drawingBufferWidth,gl.drawingBufferHeight,null,view,moving);
            if(first||!moving||(split&&firstSplit)){
                if(first&&split)strips.preview();
                if(split)firstSplit=false;
                first=false;
                if(gl.getError()!==gl.NO_ERROR)throw Error('Pillars frame unavailable');
            }
        };
        return Object.assign(draw,{dispose,lighting:'depth',arc,flyover,splitStars:true,prepareStill:strips.prepare});
    }catch(error){
        dispose();throw error;
    }
}
