// Two registered telescope fields and a bounded, perspective volume.
// Coordinates use the top-left of the reference observation as (0,0).
// Zoom, drag and wavelength changes always preserve the same sky anchor.
(() => {
'use strict';
const vertex=`#version 300 es
out vec2 uv;
void main(){
    vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    uv=vec2(p.x,1.-p.y);
    gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler3D;
in vec2 uv;
out vec4 outputColor;
uniform sampler2D base, other;
uniform sampler3D volume;
uniform vec2 center, stretch, tilt;
uniform float eye, aspect, divider, lodA, lodB, effect;
uniform int mode, steps;
uniform bool cliffs;

float boundary(vec2 p){
    vec2 m=min(p,1.-p);
    float margin=min(m.x,m.y*aspect);
    return mix(step(0.,margin),smoothstep(0.,.066,margin),effect);
}
vec3 source(vec2 p, bool useB){
    return useB ? textureLod(other,p,lodB).rgb : textureLod(base,p,lodA).rgb;
}
vec3 diffuse(vec2 p,bool useB,float width){
    return useB?textureLod(other,p,lodB+width).rgb:textureLod(base,p,lodA+width).rgb;
}
vec2 projectRay(vec2 pos,vec2 slope,vec2 axis,float z){
    return .5+(pos+slope*z)/(axis*(1.-z/.96));
}
// The thin ionisation front is embedded in the diffuse volume. These
// continuous, low-frequency folds are in world coordinates, never on the
// screen. Keep stellar cores distinct from the extended nebular emission.
float sheet(vec2 p){
    if(cliffs){
        // Put the two eroded spires in front of the diffuse cavity.
        // The transition is deliberately wide to avoid folding the
        // diffraction spikes of compact sources over themselves.
        vec2 tip=(p-vec2(.194,.332))/vec2(.087,.19);
        vec2 ridge=(p-vec2(.453,.41))/vec2(.105,.18);
        float wall=smoothstep(.20,.56,p.y+.04*sin(11.*p.x));
        return -.049+.097*wall+.057*exp(-dot(tip,tip))+.038*exp(-dot(ridge,ridge))
            +.015*sin(13.*p.x+4.*p.y)+.012*cos(15.*p.y-6.*p.x);
    }
    vec2 delta=(p-vec2(.444,.449))*vec2(3.4,3.8);
    vec2 lane=(p-vec2(.263,.336))/vec2(.101,.18);
    vec2 m43=(p-vec2(.321,.206))/vec2(.097,.10);
    return .044-.132*exp(-dot(delta,delta))+.014*sin(10.*p.x+7.*p.y)
        +.055*exp(-dot(lane,lane))-.053*exp(-dot(m43,m43));
}
void main(){
    vec2 front=center+(uv-.5)*stretch;
    bool second=mode==1 || (mode==2 && uv.x>divider);
    // These are the photographic views. The comparison always uses the
    // common line of sight. The 3D overview has the same projection.
    if(steps==0){
        outputColor=vec4(source(front,second)*boundary(front),1.);
        return;
    }
    vec2 axis=vec2(1.,aspect);
    vec2 position=(front-.5)*axis;
    vec2 target=(center-.5)*axis;
    vec2 slope=-position/.96+(target-position)*(1./eye-1./.96)+tilt;
    // Orbit the chosen point on the emission front. The central ray
    // always hits that point, including when changing wavelength.
    position-=tilt*sheet(center);
    vec3 colour=vec3(0.);
    float alpha=0.,column=0.,visibility=1.;
    // Integrate the emissivity from the camera through the cavity. The
    // coordinate of a voxel in the source image is independent of the eye.
    float dz=1./float(steps);
    float weight=float(textureSize(volume,0).z)*dz;
    float angle=length(tilt)+(.96-eye);
    float relief=smoothstep(0.,.33,angle);
    float spread=min(3.6,angle*16.);
    for(int i=0;i<96;i++){
        if(i>=steps)break;
        float t=1.-(float(i)+.5)*dz;
        float z=(t-.5)*.46;
        if(z>=eye)continue;
        vec2 p=projectRay(position,slope,axis,z);
        float value=texture(volume,vec3(p,t)).r*weight*boundary(p);
        if(value<=0.)continue;
        vec3 lit=diffuse(p,second,spread);
        // Front-to-back compositing. Near dust attenuates more distant
        // emission. The near-IR plate is less sensitive to obscuration.
        float opacity=value*relief*(second?.54:1.12)*smoothstep(-.03,.13,z);
        float mass=value*visibility/(1.+.5*opacity);
        visibility/=1.+opacity;
        colour+=lit*mass;
        alpha+=mass;
        column+=value;
    }
    vec3 gas=colour/max(.36,alpha)*clamp(.70+.3*column,.72,1.20);
    // Intersect a thin front inside the cloud. Reproject each iteration
    // into the reference frame to follow the curve of the cavity.
    vec2 skin=front;
    for(int k=0;k<6;k++)skin=mix(skin,projectRay(position,slope,axis,sheet(skin)),.80);
    // Use a single depth for each compact source, including its diffraction
    // spikes. Adding the high-pass residual on another plane would duplicate
    // thin bright rims and stellar halos when the camera moves.
    float coverage=boundary(skin);
    vec3 surface=source(skin,second)*coverage;
    vec3 low=diffuse(skin,second,spread)*coverage;
    vec3 structure=surface-diffuse(skin,second,1.65)*coverage;
    // Only add fine contrast where the plate resolves it. Leave clipped
    // stellar cores intact and bound spill across the dark rims.
    vec3 gain=min(surface,1.-surface);
    vec3 variation=clamp(.46*(gas-low),-.46*surface,.30*surface+.015);
    vec3 result=surface+relief*(variation+clamp(.29*structure,-.4*gain,.45*gain)
        +surface*(1.-surface)*(.36*visibility-.30));
    outputColor=vec4(result,1.);
}`;

// The affine transform maps coordinates in the reference field to the
// original comparison plate. Register once, at the available resolution.
function register(image,dimensions,affine,limit){
    const [a,b,c,d,e,f]=affine;
    const width=Math.round(Math.min(limit,image.naturalWidth*a));
    const height=Math.round(width*dimensions);
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:false});
    const matrix=new DOMMatrix([a,b,c,d,e,f]);
    ctx.scale(width,height);
    const m=matrix.inverse();
    ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,1,1);
    return canvas;
}
function compile(gl,type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
}
function setup(gl,field,images){
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl,gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl,gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const location={};
    for(const key of ['center','stretch','tilt','eye','aspect','divider','lodA','lodB','effect','mode','steps','base','other','volume']){
        location[key]=gl.getUniformLocation(program,key);
    }
    const textures=[];
    const gl2=gl.TEXTURE_2D,gl3=gl.TEXTURE_3D;
    function bind(slot,kind){
        gl.activeTexture(gl.TEXTURE0+slot);
        textures[slot]=gl.createTexture();
        gl.bindTexture(kind,textures[slot]);
        gl.texParameteri(kind,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(kind,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(kind,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    }
    function upload(slot){
        bind(slot,gl2);
        gl.texParameteri(gl2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texImage2D(gl2,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[slot]);
        gl.generateMipmap(gl2);
        gl.uniform1i(location.other,slot);
    }
    upload(0);
    if(images[1])upload(1);
    gl.uniform1i(location.base,0);
    bind(2,gl3);
    gl.texParameteri(gl3,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl3,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage3D(gl3,0,gl.R8,field.width,field.height,field.depth,0,gl.RED,gl.UNSIGNED_BYTE,field.density);
    gl.uniform1i(location.volume,2);
    gl.uniform1i(gl.getUniformLocation(program,'cliffs'),field.width!==field.height?1:0);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Volume upload failed');
    return ({state,view,flat,moving,mode,divider})=>{
        if(images[1]&&!textures[1])upload(1);
        const {x,y,zoom,yaw,pitch}=state;
        const {width,height,aspect,px}=view;
        const scale=px*gl.canvas.width/width;
        const lod=i=>Math.max(0,Math.log2((images[i]?.width||1)/scale));
        gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
        gl.uniform2f(location.center,x,y);
        gl.uniform2f(location.stretch,width/px,height/(px*aspect));
        gl.uniform2f(location.tilt,yaw,pitch);
        gl.uniform1f(location.eye,.96/(1+.235*(zoom-1)));
        gl.uniform1f(location.aspect,aspect);
        gl.uniform1f(location.divider,divider);
        gl.uniform1i(location.mode,mode);
        gl.uniform1f(location.effect,flat?0:1);
        gl.uniform1f(location.lodA,lod(0));
        gl.uniform1f(location.lodB,lod(1));
        const reference=flat||Math.abs(yaw)+Math.abs(pitch)+Math.abs(zoom-1)<.0001;
        gl.uniform1i(location.steps,reference?0:moving?field.depth/2:field.depth);
        gl.drawArrays(gl.TRIANGLES,0,3);
    };
}

function buildField(cliffs,small){
    const worker=new Worker('nursery-volume.js?v=2026122201');
    let timer;
    return new Promise((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data);
        worker.onerror=e=>reject(Error(e.message));
        timer=setTimeout(()=>reject(Error('Volume timeout')),25000);
        worker.postMessage({cliffs,small});
    }).finally(()=>{clearTimeout(timer);worker.terminate()});
}

function drawPlates(ctx,images,{state,view,mode,divider}){
    const {width,height,px,aspect}=view;
    const ratio=ctx.canvas.width/width;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.fillStyle='#02040a';
    ctx.fillRect(0,0,width,height);
    const draw=id=>ctx.drawImage(images[id],width/2-state.x*px,height/2-state.y*px*aspect,px,px*aspect);
    draw(mode===1?1:0);
    if(mode===2){
        ctx.save();ctx.beginPath();ctx.rect(width*divider,0,width,height);ctx.clip();
        draw(1);ctx.restore();
    }
}

window.NurseryRenderer={register,setup,buildField,drawPlates};
})();
