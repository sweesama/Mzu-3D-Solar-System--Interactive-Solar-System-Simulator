(() => {
'use strict';
const vertex=`#version 300 es
out vec2 uv;
void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=p-.5;
    gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const fragment=objectShader=>`#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D shape,grains;
uniform vec3 center,right,up,dir;
uniform vec2 extent, shift;
uniform float moving, distanceToTarget;
vec3 viewRay(vec2 xy){
    return normalize(dir*distanceToTarget+right*xy.x+up*xy.y);
}
in vec2 uv;
out vec4 colour;
float noise3(vec3 p){return texture(grains,p/64.).r-.5;}
float curl(vec3 p){
    float a=noise3(p);
    float b=noise3(p.yzx*2.31+a);
    float c=noise3(p.zxy*5.27+b*1.7);
    return a+.59*b+.33*c+.18*noise3(p*12.8+c);
}
vec3 hash(vec2 cell){
    vec3 p=fract(cell.xyx*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.xxy+p.yzz)*p.zyx);
}
vec3 stars(vec2 p, float size){
    vec3 r=hash(floor(p));
    vec2 q=fract(p)-(.12+.76*r.xy);
    q/=size*(.35+r.z*r.z);
    float d=dot(q,q);
    float lum=exp(-d)+.14*exp(-d*.06);
    vec3 col=mix(vec3(.64,.79,1.),vec3(1.,.84,.61),r.y*r.y);
    return col*lum*pow(r.z,3.)*1.34;
}
// Sample the same distant sky from every camera position. Project onto
// the dominant cube face. Fade only the stars at seams, not the gas.
vec3 backdrop(vec3 ray){
    vec3 a=abs(ray);
    vec2 p=a.z>=max(a.x,a.y)?ray.xy/a.z:a.x>=a.y?ray.yz/a.x:ray.xz/a.y;
    float seam=1.-smoothstep(.975,1.,max(abs(p.x),abs(p.y)));
    p*=119.;
    vec3 q=ray*7.7;
    float n=curl(q)+.36*curl(q*4.6);
    float veil=max(0.,.36+.65*n);
    vec3 light=vec3(.007,.012,.032)+vec3(.066,.16,.305)*veil;
    light+=vec3(.045,.017,.012)*max(0.,n+.22);
    light+=seam*(stars(p*.13,.013)+.55*stars(p*.35,.028)+.22*stars(p*.76,.06));
    return light;
}
${objectShader}`;
function compile(gl,kind,source){
    const shader=gl.createShader(kind);
    if(!shader)throw Error('Shader unavailable');
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
        const message=gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw Error(message);
    }
    return shader;
}
function setup(gl,model){
    if(model?.setup)return model.setup(gl,compile,vertex);
    if(model?.light){
        try{return create(gl,model,model.light)}
        catch(error){
            if(gl.isContextLost())throw error;
            console.warn('Using original volume lighting',error.message);
        }
    }
    return create(gl,model);
}
function create(gl,model,light){
    const program=gl.createProgram();
    if(!program)throw Error('3D program unavailable');
    const textures=[];
    let released=false;
    function dispose(){
        if(released)return;
        released=true;
        if(gl.isContextLost())return;
        gl.useProgram(null);
        for(const texture of textures)gl.deleteTexture(texture);
        gl.deleteProgram(program);
    }
    try{
        const render=initialize(gl,model,light,program,textures);
        render.dispose=dispose;
        render.lighting=light?'integrated':'original';
        return render;
    }catch(error){
        dispose();throw error;
    }
}
function initialize(gl,model,light,program,textures){
    const gas=light?CloudObject.lightShader:CloudObject.shader;
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment(gas)]]){
        const shader=compile(gl,kind,source);
        gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc=name=>gl.getUniformLocation(program,name);
    function texture(unit,name,x,y,z,data,wrap){
        gl.activeTexture(gl.TEXTURE0+unit);
        const texture=gl.createTexture();
        if(!texture)throw Error('3D texture unavailable');
        textures.push(texture);
        gl.bindTexture(gl.TEXTURE_3D,texture);
        gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
            gl.texParameteri(gl.TEXTURE_3D,param,wrap);
        gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,x,y,z,0,gl.RED,gl.UNSIGNED_BYTE,data);
        gl.uniform1i(loc(name),unit);
    }
    if(model)texture(0,'shape',...model.size,model.sdf,gl.CLAMP_TO_EDGE);
    if(light)texture(2,'lightField',...model.lightSize,light,gl.CLAMP_TO_EDGE);
    let seed=6179;
    const noise=new Uint8Array(64**3);
    for(let i=0;i<noise.length;i++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        noise[i]=seed>>>24;
    }
    texture(1,'grains',64,64,64,noise,gl.REPEAT);
    if(gl.getError()!==gl.NO_ERROR)throw Error('3D texture unavailable');
    const keys=['center','right','up','dir','extent','shift','distanceToTarget','moving'];
    const at=Object.fromEntries(keys.map(id=>[id,loc(id)]));
    let first=true;
    return ({state,view,moving})=>{
        const {yaw,pitch,tx,ty,tz,zoom}=state;
        const {width,height}=view;
        const sn=Math.sin(yaw),cs=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
        const portrait=height>width;
        // A distant overview has little perspective distortion. Dolly into
        // the volume on approach, keeping the selected 3D position fixed
        // under the optical centre even with a portrait control dock.
        const u=Math.min(1,Math.max(0,(zoom-1)/1.35));
        const near=u*u*(3-2*u);
        const framed=CloudObject.span(portrait,view,sn*(1-near));
        const offset=portrait?0:.084;
        const fit=light?CloudObject.overviewSpan(view,yaw,pitch,offset)*(1-near):0;
        const span=Math.max(framed,fit)/zoom;
        let distance=CloudObject.cameraDistance(near)/zoom;
        if(CloudObject.limitApproach)distance=CloudObject.limitApproach(distance,state,-sn*cp,cs*cp,-sp);
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.uniform2f(at.shift,-offset,view.cy/height-.5);
        gl.uniform1f(at.distanceToTarget,distance);
        gl.uniform3f(at.center,tx,ty,tz);
        gl.uniform3f(at.right,cs,sn,0);
        gl.uniform3f(at.up,-sn*sp,cs*sp,cp);
        gl.uniform3f(at.dir,-sn*cp,cs*cp,-sp);
        gl.uniform2f(at.extent,span*width/height,span);
        gl.uniform1f(at.moving,moving?1:0);
        gl.drawArrays(gl.TRIANGLES,0,3);
        // Avoid a synchronous error query on every motion frame.
        if(model&&(first||!moving)){
            first=false;
            if(gl.getError()!==gl.NO_ERROR)throw Error('3D draw failed');
        }
    };
}
window.CloudRenderer={setup};
})();
