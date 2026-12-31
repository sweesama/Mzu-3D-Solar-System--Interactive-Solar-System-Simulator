import {common,march,display,vertex,point,transmission,bubble} from './shaders.js?v=2026123029';
import {viewBasis} from './camera.js?v=2026122721';
const triangle=`
precision highp float;
out vec2 uv;
void main(){
    uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
    gl_Position=vec4(uv,0.,1.);
}`;
const glsl='#version 300 es\n';

export function openCanvas(canvas){
    const gl=canvas.getContext('webgl2',{alpha:false,depth:false,stencil:false,preserveDrawingBuffer:false,
        antialias:false,powerPreference:'high-performance'});
    if(!gl||!gl.getExtension('EXT_color_buffer_float')||gl.getParameter(gl.MAX_DRAW_BUFFERS)<3||
       gl.getParameter(gl.MAX_TEXTURE_SIZE)<1024||gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)<64){
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
        throw Error('Galaxy WebGL 2 features unavailable');
    }
    return gl;
}
// Submit shader work while the density data and the star worker are
// still loading. Defer all synchronous link queries until the upload.
function compile(gl,v,f){
    const program=gl.createProgram();
    if(!program)throw Error('Galaxy GPU program');
    try{
        for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
            const s=gl.createShader(kind);
            if(!s)throw Error('No galaxy stage');
            try{
                gl.shaderSource(s,glsl+src);
                gl.compileShader(s);
                gl.attachShader(program,s);
            }finally{gl.deleteShader(s)}
        }
        gl.linkProgram(program);
        return program;
    }catch(error){gl.deleteProgram(program);throw error}
}
export function prepare(gl,signal,andromeda=false,neighbor=false){
    const pending=[];
    const cancel=()=>{for(const item of pending.splice(0))gl.deleteProgram(item)};
    if(signal?.aborted)throw signal.reason;
    const model=neighbor?'#define NEIGHBOR\n':andromeda?'#define ANDROMEDA\n':'';
    try{
        pending.push(compile(gl,triangle,model+common+march));
        pending.push(compile(gl,(neighbor?model:'')+common+vertex,point));
        pending.push(compile(gl,triangle,display));
        if(neighbor)pending.push(compile(gl,triangle,bubble));
        gl.flush();
    }catch(error){cancel();throw error}
    signal?.addEventListener('abort',cancel,{once:true});
    const take=()=>{
        signal?.removeEventListener('abort',cancel);
        if(pending.length!==(neighbor?4:3))throw Error('Galaxy preparation cancelled');
        return pending.splice(0);
    };
    if(andromeda||neighbor){
        const ext=gl.getExtension('KHR_parallel_shader_compile');
        take.linked=()=>!ext||pending.every(p=>gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR));
    }
    return take;
}
export function renderer(gl,cells,stars,foreground,take=prepare(gl)){
    const free=[];
    let ended=false;
    function own(handle,release){
        if(!handle)throw Error('Galaxy GPU resource');
        free.push(()=>release.call(gl,handle));
        return handle;
    }
    function dispose(){
        if(ended)return;
        ended=true;
        gl.useProgram(null);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.bindVertexArray(null);
        while(free.length)free.pop()();
    }
    function check(label){
        const error=gl.getError();
        if(error||gl.isContextLost())throw Error('Galaxy '+label+' failed '+error);
    }
    function link(v,f){
        return inspect(own(compile(gl,v,f),gl.deleteProgram));
    }
    function inspect(program){
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Galaxy program');
        const uniforms={};
        for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
            const u=gl.getActiveUniform(program,i);
            uniforms[u.name]=gl.getUniformLocation(program,u.name);
        }
        return {program,uniforms};
    }
    const bindings=[];
    function rebind(){
        for(const {unit,target,handle} of bindings){
            gl.activeTexture(gl.TEXTURE0+unit);
            gl.bindTexture(target,handle);
        }
    }
    function tex(unit,target,mip=false,wrap=false){
        const handle=own(gl.createTexture(),gl.deleteTexture);
        bindings.push({unit,target,handle});
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.bindTexture(target,handle);
        gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
        gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
            gl.texParameteri(target,p,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
        return handle;
    }
    try{
        const programs=take().map(p=>own(p,gl.deleteProgram));
        const side=take.side||1024;
        if(cells.length!==side*side*4+64**3||stars.byteLength%16)throw Error('Incomplete Galaxy field');
        const [field,spark,output,material]=programs.map(inspect);
        const count=stars.byteLength/16;
        const n=side*side*4;
        gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
        tex(0,gl.TEXTURE_2D,true);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,cells.subarray(0,n));
        gl.generateMipmap(gl.TEXTURE_2D);
        tex(1,gl.TEXTURE_3D,false,true);
        // Offset channels into one periodic tile. Warp the fine frequencies
        // by the coarse field to avoid radial streaks on long grazing rays.
        const haze=new Uint8Array(64*64*64*4);
        for(let i=0;i<haze.length;i+=4){
            const k=i>>2;
            haze[i]=cells[n+k];haze[i+1]=cells[n+((k+111738)%262144)];
            haze[i+2]=cells[n+((k+63829)%262144)];haze[i+3]=cells[n+((k+219583)%262144)];
        }
        gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,64,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,haze);
        const vao=own(gl.createVertexArray(),gl.deleteVertexArray);
        const buffer=own(gl.createBuffer(),gl.deleteBuffer);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,stars,gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12);
        gl.bindVertexArray(null);
        const foregroundPass=foreground?.({gl,link,own,run,common,point,transmission});
        const target=own(gl.createFramebuffer(),gl.deleteFramebuffer);
        const starBuffer=own(gl.createFramebuffer(),gl.deleteFramebuffer);
        const images=[2,3,4,5].map(unit=>tex(unit,gl.TEXTURE_2D));
        let width=0,height=0,fw=0,fh=0;
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.DITHER);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE,gl.ONE);
        if(material){
            // About 4.5 MiB on desktop, 1.1 MiB on compact devices. The
            // same framebuffer is reused for the normal integration pass.
            const side=take.compact?192:384;
            const cube=tex(6,gl.TEXTURE_CUBE_MAP,true);
            gl.texStorage2D(gl.TEXTURE_CUBE_MAP,1+Math.floor(Math.log2(side)),gl.RGBA8,side,side);
            gl.bindFramebuffer(gl.FRAMEBUFFER,target);
            gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
            gl.viewport(0,0,side,side);
            gl.disable(gl.BLEND);
            gl.useProgram(material.program);
            gl.uniform1i(material.uniforms.noiseField,1);
            gl.uniform3fv(material.uniforms.nursery,take.nursery);
            for(let face=0;face<6;face++){
                gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,cube,0);
                gl.uniform1i(material.uniforms.face,face);
                gl.drawArrays(gl.TRIANGLES,0,3);
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);
            gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
            gl.useProgram(field.program);
            gl.uniform1i(field.uniforms.bubbleMap,6);
            check('bubble');
        }
        gl.useProgram(output.program);
        gl.uniform1i(output.uniforms.light,2);
        gl.uniform1i(output.uniforms.suns,5);
        for(const p of [field,spark]){
            gl.useProgram(p.program);
            if(p.uniforms.surface)gl.uniform1i(p.uniforms.surface,0);
            if(p.uniforms.noiseField)gl.uniform1i(p.uniforms.noiseField,1);
            if(p.uniforms.nursery)gl.uniform3fv(p.uniforms.nursery,take.nursery);
        }
        gl.useProgram(spark.program);
        gl.uniform1i(spark.uniforms.nearDepth,3);
        gl.uniform1i(spark.uniforms.farDepth,4);
        check('upload');
        function attach(fbo,indices,w,h){
            gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
            const outputs=indices.map((k,i)=>{
                const light=k===0||k===3,slot=gl.COLOR_ATTACHMENT0+i;
                gl.activeTexture(gl.TEXTURE2+k);
                gl.bindTexture(gl.TEXTURE_2D,images[k]);
                gl.texImage2D(gl.TEXTURE_2D,0,light?gl.RGBA16F:gl.RGBA8,w,h,0,gl.RGBA,light?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
                gl.framebufferTexture2D(gl.FRAMEBUFFER,slot,gl.TEXTURE_2D,images[k],0);
                return slot;
            });
            gl.drawBuffers(outputs);
            if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Galaxy target');
            check('resize');
        }
        function run(program,camera,motion,dust,weight){
            const u=program.uniforms;
            gl.useProgram(program.program);
            for(const key of ['right','above','forward','eye'])gl.uniform3fv(u[key],camera[key]);
            for(const key of ['extent','offset'])gl.uniform2fv(u[key],camera[key]);
            if(u.moving)gl.uniform1f(u.moving,motion?1:0);
            gl.uniform1f(u.dustStrength,dust);
            gl.uniform1f(u.amount,weight);
        }
        function paint(pose,motion=false,budget=Infinity,probe=false){
            if(ended||gl.isContextLost())throw Error('Galaxy display lost');
            const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
            if(!w||!h)throw Error('Empty Galaxy view');
            const camera=pose.basis||viewBasis(pose,pose.viewportWidth||w,pose.viewportHeight||h);
            const compact=take.side?!!take.compact:count<200000;
            const heightAbove=Math.abs(camera.eye[2]);
            const radius=Math.hypot(camera.eye[0],camera.eye[1]);
            const veil=pose.dust===false?0:1;
            const fraction=Math.min(1,Math.sqrt(budget/(w*h)));
            // Allocate more depth samples to thin bright knots during
            // motion. The star buffer maintains its own pixel budget.
            const cloudSize=motion ? (compact ? .50 : .67)*fraction : (compact ? .81 : .86);
            const suns=take.side?(compact?1.22:.97):compact?1.75:1;
            const a=Math.max(1,Math.round(w*cloudSize)),b=Math.max(1,Math.round(h*cloudSize));
            if(width!==w||height!==h){
                width=w;height=h;
                attach(starBuffer,[3],w,h);
            }
            if(fw!==a||fh!==b){
                fw=a;fh=b;
                attach(target,[0,1,2],fw,fh);
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER,target);
            gl.viewport(0,0,fw,fh);
            gl.disable(gl.BLEND);
            run(field,camera,motion,veil,1);
            gl.drawArrays(gl.TRIANGLES,0,3);
            gl.bindFramebuffer(gl.FRAMEBUFFER,starBuffer);
            gl.viewport(0,0,width,height);
            gl.clearColor(0,0,0,0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.enable(gl.BLEND);
            gl.bindVertexArray(vao);
            run(spark,camera,motion,veil,suns);
            gl.uniform1f(spark.uniforms.px,Math.min(w,h)/820);
            gl.uniform2f(spark.uniforms.pixels,w,h);
            gl.uniform1i(spark.uniforms.localTile,0);
            gl.uniform1f(spark.uniforms.compensation,compact ? .36 : .135);
            gl.drawArrays(gl.POINTS,0,take.side&&motion?Math.min(count,compact?93000:173000):Math.floor(count*(motion ? (compact ? .34 : .54) : 1)));
            if(Math.abs(camera.eye[2])<4.6&&Math.hypot(camera.eye[0],camera.eye[1])<20){
                gl.uniform1i(spark.uniforms.localTile,1);
                gl.drawArraysInstanced(gl.POINTS,0,motion ? (compact?10240:17000) : 28500,9);
            }
            if(foregroundPass)foregroundPass(camera,pose,w,h,probe);
            gl.bindVertexArray(null);
            gl.disable(gl.BLEND);
            gl.bindFramebuffer(gl.FRAMEBUFFER,null);
            gl.useProgram(output.program);
            gl.uniform1f(output.uniforms.exposure,pose.exposure??1.25);
            gl.uniform1i(output.uniforms.probe,probe?1:0);
            gl.uniform2f(output.uniforms.texel,.82/fw,.82/fh);
            // Fade the extra reconstruction filter in across the midplane.
            const softness=Math.min(1,Math.max(0,1.52-heightAbove),Math.max(0,18-radius));
            const recovery=take.side?(motion?.68:.48):(motion?1:.85);
            gl.uniform1f(output.uniforms.soft,recovery*softness);
            gl.drawArrays(gl.TRIANGLES,0,3);
            // The asynchronous probe checks graphics errors after its fence.
            // Neighbour motion already has a fence. Read errors once that
            // draw completes, without synchronising the CPU on submission.
            if((!probe||!take.linked)&&!(motion&&take.nursery))check('draw');
            return camera;
        }
        // The detached canvas is tiny during setup. Exercise all three
        // attachments, point blending and the output pass before revealing it.
        paint({az:318,el:24,span:23},true,Infinity,true);
        // Queue the copy in the draw frame. With preserveDrawingBuffer off,
        // the default framebuffer may be discarded before the fence signals.
        const readback=new Uint8Array(4*gl.drawingBufferWidth*gl.drawingBufferHeight);
        const staging=take.linked?own(gl.createBuffer(),gl.deleteBuffer):null;
        if(staging){
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER,staging);
            gl.bufferData(gl.PIXEL_PACK_BUFFER,readback.byteLength,gl.STREAM_READ);
            gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,0);
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
        }
        function validate(){
            if(staging){
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER,staging);
                gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,readback);
                gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
            }else gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,readback);
            check('probe');
            let glow=0,points=0;
            for(let i=0;i<readback.length;i+=4){
                glow+=readback[i];points+=readback[i+1];
            }
            if(glow<64||points<16)throw Error('Missing Galaxy layer');
        }
        // M31 checks the same tiny probe after the GPU fence signals.
        // The existing Milky Way path keeps its synchronous validation.
        if(take.linked)return {paint,dispose,validate,rebind,checkDraw:()=>check('draw')};
        validate();
        return {paint,dispose};
    }catch(error){dispose();throw error}
}
