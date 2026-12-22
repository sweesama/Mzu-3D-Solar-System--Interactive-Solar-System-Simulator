// WebGL 2. The model has a fixed coordinate system. Every fragment starts
// at the current eye, including when it lies inside the data bounds.
const vertex = `#version 300 es
void main() {
    vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(corner*2.-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
precision highp sampler3D;
out vec4 color;
uniform sampler3D volume;
uniform vec3 eye, extent, forward, right, up;
uniform vec2 size;
uniform float tangent, steps, cut;
uniform int model;

// Sparse directional background. It rotates with the view, with no
// parallax and no implied catalogue positions within a molecular cloud.
float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
vec3 sky(vec3 r){
    vec2 p=vec2(atan(r.x,r.z),asin(clamp(r.y,-1.,1.)))*150.;
    vec2 cell=floor(p);
    float h=hash(cell);
    vec2 delta=fract(p)-.2-.6*vec2(hash(cell+15.),hash(cell-3.));
    float d=dot(delta,delta);
    float width=max(.009,14000.*tangent*tangent/(size.y*size.y));
    float s=pow(h,32.)*(exp(-d/width)*.92+.105*exp(-d/(width*6.)));
    return vec3(.009,.016,.032)+s*.75*mix(vec3(.6,.78,1.),vec3(1.,.83,.65),hash(cell+4.));
}
float at(vec3 uv){return texture(volume,uv).r;}
vec3 surface(vec3 uv,vec3 r){
    vec3 a=vec3(.010,0.,0.);
    vec3 n=vec3(at(uv+a.xyy/extent)-at(uv-a.xyy/extent),
                at(uv+a.yxy/extent)-at(uv-a.yxy/extent),
                at(uv+a.yyx/extent)-at(uv-a.yyx/extent));
    n=normalize(n+vec3(.00001));
    if(dot(n,r)>0.) n=-n;
    vec3 p=(uv*2.-1.)*extent;
    float light=.5+.5*dot(n,normalize(vec3(.48,.83,-.55)));
    float rim=pow(1.-abs(dot(n,r)),2.8);
    float waist=exp(-dot(p,p)*10.);
    vec3 base=mix(vec3(.035,.052,.12),vec3(.85,.25,.065),light*light);
    return base*(.84+light*.52)+vec3(1.54,.82,.38)*rim+vec3(2.68,1.64,.92)*waist;
}
void main(){
    vec2 uv=(2.*gl_FragCoord.xy-size)/size.y;
    vec3 ray=normalize(forward+tangent*(right*uv.x+up*uv.y));
    vec3 inv=1./mix(ray,vec3(.000001),lessThan(abs(ray),vec3(.000001)));
    vec3 a=(-extent-eye)*inv,b=(extent-eye)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float nearT=max(0.,max(lo.x,max(lo.y,lo.z)));
    float farT=min(hi.x,min(hi.y,hi.z));
    vec3 bg=sky(ray);
    if(nearT>=farT){color=vec4(bg,1.);return;}
    float dt=min(2.*length(extent),farT-nearT)/steps;
    float t=nearT+dt*hash(gl_FragCoord.xy);
    vec3 origin=.5+.5*eye/extent;
    vec3 dir=.5*ray/extent;
    vec3 sum=vec3(0.),paint=vec3(0.);
    float pass=1.;
    bool wall=false;
    for(int i=0;i<320;i++){
        if(float(i)>=steps||pass<.012) break;
        vec3 point=origin+dir*t;
        float v=at(point);
        float depth;
        if(model==0){
            if(v<.035){wall=false;t+=dt;continue;}
            if(!wall){paint=surface(point,ray);wall=true;}
            depth=v*dt*26.;
        }else if(model==3){
            // E0102 is a spectral cube. Hue encodes Doppler sign, and
            // attenuation traces the log-scaled [O III] residual brightness.
            if(point.z>1.-cut||v<.01){t+=dt;continue;}
            float along=point.z-.5;
            vec3 hue=mix(vec3(1.46,.33,.105),vec3(.076,.61,1.42),smoothstep(-.04,.04,along));
            // Highlight three levels of the measured line signal. Sample
            // neighboring voxels for shading without adding procedural noise.
            vec3 light=vec3(-.005,.006,.006);
            float shade=clamp(.52+(at(point-light)-at(point+light))*1.7,.1,1.);
            float offset=min(abs(v-.18),min(abs(v-.385),abs(v-.62)));
            float layer=exp(-offset*38.);
            paint=hue*(.16+.87*shade+.31*v)+vec3(.95,.84,.74)*(.42*layer+smoothstep(.45,.92,v));
            depth=dt*(7.+115.*layer)*sqrt(v)*smoothstep(.005,.08,t);
        }else{
            float q=(model==1?v-.357:v-.308)*(model==1?1.64:1.99);
            if(q<=0.){t+=dt;continue;}
            q=min(q,1.);
            vec3 low=model==1?vec3(.03,.07,.18):vec3(.14,.034,.11);
            vec3 mid=model==1?vec3(.26,.72,.85):vec3(.96,.29,.19);
            vec3 high=model==1?vec3(2.35,1.27,.52):vec3(2.5,1.22,.52);
            paint=mix(mix(low,mid,smoothstep(.13,.68,q)),high,smoothstep(.61,.97,q));
            // Equal log-extinction sheets. Fade the near field so the camera
            // can look past the peak it is currently passing through.
            float band=fract((v*255.-1.)*3.1/254.*5.);
            float layer=pow(abs(2.*band-1.),10.);
            vec3 edge=min(point,1.-point)*extent;
            float window=smoothstep(0.,.072,min(edge.x,min(edge.y,edge.z)));
            depth=dt*window*(.16+6.25*layer)*q*q*6.*smoothstep(.018,.32,t);
        }
        float opacity=1.-exp(-depth);
        sum+=pass*opacity*paint;
        pass*=1.-opacity;
        t+=dt;
    }
    color=vec4(pow(1.-exp(-sum*1.15),vec3(.78))+bg*pass,1.);
}`;

export function createRenderer(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
    if(!gl)throw new Error('WebGL 2 unavailable');
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,src);
        gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const u=Object.fromEntries('extent eye right forward up size tangent steps cut model'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
        gl.texParameteri(gl.TEXTURE_3D,key,gl.CLAMP_TO_EDGE);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_3D,key,gl.LINEAR);
    let tier=0, slow=0, fast=0;
    return {
        // Only adjust after sustained slow or fast animation frames.
        // Use discrete steps to avoid reallocating the canvas on every draw.
        pace(ms){
            slow=ms>54?slow+1:0;
            fast=ms<24?fast+1:0;
            if(slow>=4){tier=Math.min(2,tier+1);slow=0}
            if(fast>=48){tier=Math.max(0,tier-1);fast=0}
        },
        upload({dims,half,field},model){
            gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,...dims,0,gl.RED,gl.UNSIGNED_BYTE,field);
            if(gl.getError()!==gl.NO_ERROR)throw new Error('3D texture upload failed');
            gl.uniform3fv(u.extent,half);
            gl.uniform1i(u.model,model);
        },
        draw({eye,right,up,forward},moving,section=0){
            const w=canvas.clientWidth,h=canvas.clientHeight;
            if(!w||!h)return;
            const mobile=Math.min(w,h)<600;
            const cap=moving?(mobile?145000:270000)*[1,.58,.32][tier]:(mobile?690000:1430000);
            const ratio=Math.min(devicePixelRatio,Math.sqrt(cap/(w*h)));
            const width=Math.round(w*ratio),height=Math.round(h*ratio);
            if(canvas.width!==width||canvas.height!==height){
                canvas.width=width;canvas.height=height;
                gl.viewport(0,0,width,height);
            }
            gl.uniform2f(u.size,width,height);
            gl.uniform1f(u.cut,section);
            gl.uniform1f(u.steps,moving?[124,108,94][tier]:256);
            gl.uniform1f(u.tangent,Math.max(.48*Math.max(1,1.12*h/w),1.03-Math.hypot(...eye)*.32));
            for(const [key,value] of Object.entries({eye,right,up,forward}))gl.uniform3fv(u[key],value);
            gl.drawArrays(gl.TRIANGLES,0,3);
        }
    };
}

export async function loadVolume(id,signal){
    const folder=id==='E0102'?'remnants':'cloud-flight';
    const res=await fetch('models/'+folder+'/'+id+'.bin?v=2026122219',{signal});
    if(!res.ok)throw new Error('Model HTTP '+res.status);
    const raw=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const bytes=new Uint8Array(raw),end=bytes.indexOf(10);
    if(end<=0||end>2048)throw new Error('Model header missing');
    const meta=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));
    const field=bytes.subarray(end+1);
    if(meta.dims.length!==3||field.length!==meta.dims.reduce((a,b)=>a*b))throw new Error('Incomplete volume');
    return {...meta,field};
}
