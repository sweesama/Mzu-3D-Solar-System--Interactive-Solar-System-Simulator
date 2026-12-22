// G292 uses the original triangle connectivity and a double-sided surface.
// A depth-tested base and a dim additive pass reveal overlapping folds.
const projection=`
uniform vec3 eye,forward,right,up;
uniform float aspect,tangent;
vec4 project(vec3 p){
    float z=dot(p,forward);
    return vec4(dot(p,right)/(tangent*aspect),dot(p,up)/tangent,
                1.001*z-.010,z);
}`;
const starVertex=`#version 300 es
precision highp float;
`+projection+`
out float energy;
float hash(float p){return fract(sin(p*91.71)*4891.31);}
void main(){
    float i=float(gl_VertexID);
    float t=hash(i)*6.283185,y=2.*hash(i+372.2)-1.;
    float r=sqrt(max(0.,1.-y*y));
    gl_Position=project(vec3(r*cos(t),y,r*sin(t)));
    energy=pow(hash(i+92.6),3.);
    gl_PointSize=1.4+energy*1.8;
}`;
const starFragment=`#version 300 es
precision highp float;
in float energy;
out vec4 color;
void main(){
    float a=1.-smoothstep(0.,.5,length(gl_PointCoord-.5));
    color=vec4(vec3(.7,.83,1.)*a*(.16+.8*energy),1.);
}`;
const meshVertex=`#version 300 es
precision highp float;
`+projection+`
layout(location=0) in vec3 xyz;
layout(location=1) in vec3 normal;
layout(location=2) in float variation;
out vec3 pos,n;
out float crease;
void main(){
    pos=xyz;n=normal;crease=variation;
    gl_Position=project(xyz-eye);
}`;
const meshFragment=`#version 300 es
precision highp float;
uniform vec3 eye;
uniform float cut;
uniform bool glow;
in vec3 pos,n;
in float crease;
out vec4 color;
void main(){
    float delta=cut-pos.z;
    if(delta<0.)discard;
    vec3 v=normalize(eye-pos);
    vec3 face=normalize(n);
    if(dot(face,v)<0.)face=-face;
    float rim=pow(1.-clamp(dot(face,v),0.,1.),2.1);
    vec3 key=normalize(vec3(-.52,.73,.45));
    float diffuse=.5+.5*dot(key,face);
    float shade=.27+.73*diffuse*diffuse;
    float d=length(eye-pos);
    float edge=1.-smoothstep(.001,.014,delta);
    // Cool and warm hues are illustration, never velocity or abundances.
    vec3 tint=mix(vec3(.096,.205,.495),vec3(.235,.86,.97),shade);
    vec3 amber=vec3(1.,.49,.22);
    float mixAmount=smoothstep(.22,.82,.47*pos.y-.24*pos.x+.30*pos.z+.45);
    vec3 hue=mix(tint,amber,mixAmount);
    vec3 spec=vec3(1.,.87,.65)*pow(max(0.,dot(reflect(-v,face),key)),12.);
    float haze=1.-smoothstep(0.,1.3,d);
    float relief=clamp(crease*1.65,0.,1.);
    vec3 lit=hue*(.16+.49*shade+.16*relief)+.22*spec+rim*(.19+.16*relief);
    vec3 fill=lit*(.73+.17*haze)+vec3(1.,.7,.27)*edge;
    vec3 halo=hue*(.017+.14*rim+.059*relief)*(.76+.24*shade);
    color=vec4(glow?halo:fill,1.);
}`;

function program(gl,vertex,fragment){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p,shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const uniforms=Object.fromEntries('eye forward right up aspect tangent glow cut'.split(' ').map(k=>[k,gl.getUniformLocation(p,k)]));
    return (camera,aspect,tangent)=>{
        gl.useProgram(p);
        for(const key of ['eye','forward','right','up'])gl.uniform3fv(uniforms[key],camera[key]);
        gl.uniform1f(uniforms.aspect,aspect);
        gl.uniform1f(uniforms.tangent,tangent);
        return uniforms;
    };
}

export function createSurface(canvas){
    const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:true});
    if(!gl)throw new Error('WebGL 2 unavailable');
    const stars=program(gl,starVertex,starFragment);
    const surface=program(gl,meshVertex,meshFragment);
    const vertices=gl.createBuffer(),indices=gl.createBuffer();
    let data,slow=0;
    gl.clearColor(.008,.015,.032,1);
    gl.blendFunc(gl.ONE,gl.ONE);
    return {
        upload(model){
            data=model;
            gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
            gl.bufferData(gl.ARRAY_BUFFER,data.field.subarray(0,data.vertices*10),gl.STATIC_DRAW);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.field.subarray(data.vertices*10),gl.STATIC_DRAW);
            gl.vertexAttribPointer(0,3,gl.SHORT,true,10,0);
            gl.vertexAttribPointer(1,3,gl.BYTE,true,10,6);
            gl.vertexAttribPointer(2,1,gl.UNSIGNED_BYTE,true,10,9);
            for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
            if(gl.getError()!==gl.NO_ERROR)throw new Error('Mesh upload failed');
        },
        pace(ms){slow=Math.max(0,Math.min(12,slow+(ms>55?1:-.2)))},
        draw(camera,moving,section=0){
            const w=canvas.clientWidth,h=canvas.clientHeight;
            if(!w||!h)return;
            const ratio=Math.min(devicePixelRatio,Math.sqrt((moving?(slow>6?245000:650000):1700000)/(w*h)));
            const width=Math.round(w*ratio),height=Math.round(h*ratio);
            if(canvas.width!==width||canvas.height!==height){
                canvas.width=width;canvas.height=height;
                gl.viewport(0,0,width,height);
            }
            const tangent=Math.max((h<500&&w>h ? .61:.53)*Math.max(1,1.12*h/w),1.12-.29*Math.hypot(...camera.eye));
            gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            stars(camera,w/h,tangent);
            gl.disable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.drawArrays(gl.POINTS,0,14500);
            const u=surface(camera,w/h,tangent);
            gl.uniform1f(u.cut,section===0?1.1:(1-2*section)*data.half[2]);
            gl.disable(gl.BLEND);
            gl.enable(gl.DEPTH_TEST);
            gl.uniform1i(u.glow,0);
            gl.drawElements(gl.TRIANGLES,data.indices,gl.UNSIGNED_SHORT,0);
            gl.disable(gl.DEPTH_TEST);
            gl.enable(gl.BLEND);
            gl.uniform1i(u.glow,1);
            gl.drawElements(gl.TRIANGLES,data.indices,gl.UNSIGNED_SHORT,0);
        }
    };
}

export async function loadSurface(id,signal){
    const res=await fetch('models/remnants/'+id+'.bin?v=2026122219',{signal});
    if(!res.ok)throw new Error('Model HTTP '+res.status);
    const raw=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const bytes=new Uint8Array(raw),end=bytes.indexOf(10);
    if(end<=0||end>2048)throw new Error('Model header missing');
    const meta=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));
    const field=bytes.subarray(end+1);
    if(meta.kind!=='mesh'||field.length!==meta.vertices*10+meta.indices*2)throw new Error('Invalid surface');
    return {...meta,field};
}
