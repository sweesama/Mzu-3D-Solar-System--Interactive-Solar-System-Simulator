import {openCanvas,prepare,renderer} from '../galaxy/engine.js?v=2026123101';

// A single WebGL context owns the programs, field and probe. The same path
// runs locally on browsers without worker WebGL. Never queue motion frames.
export function createSurface(canvas,lost){
    const gl=openCanvas(canvas);
    let current,candidate,loading,take,nextCheck=0;
    const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    async function wait(signal,interval){
        const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
        if(!fence)throw Error('GPU fence unavailable');
        const start=performance.now();
        gl.flush();
        try{
            while(!signal?.aborted){
                const state=gl.clientWaitSync(fence,0,0);
                if(state===gl.WAIT_FAILED||performance.now()-start>15000)throw Error('GPU unavailable');
                if(state!==gl.TIMEOUT_EXPIRED)return performance.now()-start;
                await pause(interval);
            }
        }finally{gl.deleteSync(fence)}
    }
    function cancel(){
        loading?.abort();
        loading=null;take=null;
        if(candidate){
            candidate.dispose();candidate=null;
            current?.rebind();
        }
    }
    function onLost(event){event.preventDefault();lost()}
    canvas.addEventListener('webglcontextlost',onLost);
    return {
        begin(){
            cancel();
            loading=new AbortController();
            take=prepare(gl,loading.signal,false,true);
        },
        cancel,
        async upload({size,compact,nursery,cells,stars}){
            if(!loading)throw Error('No pending field');
            const {signal}=loading;
            const start=performance.now();
            while(!signal.aborted&&!take.linked()){
                if(gl.isContextLost()||performance.now()-start>30000)throw Error('Program link stalled');
                await pause(15);
            }
            if(signal.aborted)return;
            Object.assign(take,{side:size,compact,nursery});
            // Validate a small readback before replacing a working scene.
            // A cancelled HD upgrade keeps the original camera and textures.
            canvas.width=120;canvas.height=84;
            try{
                candidate=renderer(gl,cells,stars,null,take);
                await wait(signal,10);
                if(!signal.aborted)candidate.validate();
            }catch(e){
                if(!signal.aborted){cancel();current?.rebind();throw e}
            }
        },
        // Synchronous by design. All commits and subsequent draws are
        // ordered on the same port. Only the fence waits can overlap.
        commit(){
            if(!candidate||!loading)throw Error('No validated field');
            current?.dispose();current=candidate;candidate=null;loading=null;take=null;
            nextCheck=0;
        },
        async paint({width,height,pose,motion,budget}){
            if(canvas.width!==width)canvas.width=width;
            if(canvas.height!==height)canvas.height=height;
            const scene=current;
            scene.paint(pose,motion,budget);
            if(!motion)return 0;
            const elapsed=await wait(null,2);
            const now=performance.now();
            if(scene===current&&!candidate&&now>=nextCheck){scene.checkDraw();nextCheck=now+500}
            return elapsed;
        },
        dispose(){
            canvas.removeEventListener('webglcontextlost',onLost);
            cancel();current?.dispose();current=null;
            if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
    };
}

if(typeof document==='undefined'){
    let surface;
    self.onmessage=async({data:{id,method,arg}})=>{
        try{
            if(method==='open'){
                surface=createSurface(arg,()=>self.postMessage({lost:true}));
                self.postMessage({id});
            }else{
                const value=await surface[method](arg);
                self.postMessage({id,value});
            }
        }catch(e){self.postMessage({id,error:e.message||'Graphics failed'})}
    };
}
