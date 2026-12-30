// Loaded only by the map's 3D button or a deliberate deep link. The map
// owns cancellation and remains a separate fallback with its original camera.
import {openCanvas,renderer,prepare} from './engine.js?v=2026123019';
import {population} from './field.js?v=2026123019';
import {landmarks,preset,restore,parameters,clamp,wrap} from './camera.js?v=2026122721';
import {panel} from './panel.js?v=2026122905';

function stylesheet(signal){
    return new Promise((resolve,reject)=>{
        const sheet=document.createElement('link');
        sheet.rel='stylesheet';
        sheet.href=new URL('./view.css?v=2026122905',import.meta.url);
        sheet.onload=resolve;
        sheet.onerror=()=>reject(Error('Galaxy interface unavailable'));
        signal.addEventListener('abort',()=>{sheet.remove();reject(signal.reason)},{once:true});
        document.head.append(sheet);
    });
}

export async function createVolume(app){
    const {signal,root,fail,initial,params,update,exit}=app;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const touch=matchMedia('(pointer: coarse)');
    const host=document.createElement('section');
    host.id='disk';
    const canvas=document.createElement('canvas');
    canvas.width=160;canvas.height=96;
    const gl=openCanvas(canvas);
    let gpu,raf=0,pending=null,resolutionTimer=0;
    signal.addEventListener('abort',()=>{
        cancelAnimationFrame(raf);clearTimeout(resolutionTimer);
        if(pending)gl.deleteSync(pending);
        gpu?.dispose();
        for(const dialog of host.querySelectorAll('dialog[open]'))dialog.close();
        host.remove();
        canvas.width=canvas.height=1;
        if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
    },{once:true});
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()},{signal});
    const light=navigator.deviceMemory<=4||navigator.connection?.saveData||
        (touch.matches&&Math.min(innerWidth,innerHeight)<710);
    const take=prepare(gl,signal);
    const [{cells,stars}]=await Promise.all([
        population(signal,light?144000:349400),
        stylesheet(signal)
    ]);
    if(signal.aborted)throw signal.reason;
    gpu=renderer(gl,cells,stars,null,take);
    const maxSize=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),4096);
    root.append(host);
    const places=landmarks(app.places,app.centre);
    let focus=places.get(initial)||places.get('overview');
    let pose=restore(focus,params);
    let dust=params.mdust!=='0',labels=params.mpins!=='0',orbit=false;
    let dirty=false,dragging=false,changed=false,rotationAt=0,tween=null,trip=null;
    const motionLimit=light?156000:460000;
    let frameStart=0,activeBudget=motionLimit,fastFrames=0;
    let dimensions='',camera=null;
    const pointers=new Map();

    const arrival={target:places.get('center').at,az:0,el:35,span:3.1};
    const departMs=2600,inboundMs=9100;
    const controls=panel(host,canvas,places,app,{
        pause,choose,zoom,fly,
        view:axis=>{
            if(focus.id==='edge'||focus.id==='overview')focus=places.get(axis==='side'?'edge':'overview');
            aim(preset(focus,axis));
        },
        orbit:()=>{
            if(orbit){pause();return}
            takeOver();
            rotationAt=performance.now();
            orbit=true;
            refresh();schedule();
        },
        dust:()=>{dust=!dust;changed=true;refresh();schedule()},
        labels:()=>{labels=!labels;changed=true;refresh();schedule()}
    });
    function refresh(){controls.update({focus,orbit,dust,labels,trip})}
    function publicPose(){
        // Do not serialise a temporary pivot. Once aligned with the centre,
        // the current view is itself a valid, resumable landmark pose.
        const final=tween&&!tween.manual&&trip?.stage!=='inbound'?tween.end:pose;
        return parameters(final,dust,labels);
    }
    function sync(){
        update(focus.id,publicPose());
        changed=false;
    }
    // DeepTrail already keeps view data for this tab and for explicit
    // resume actions. Only validated angles and flags belong in this record.
    function snapshot(){
        return {id:'galaxy',params:{stop:focus.id},data:{
            stop:focus.spot?'sun':focus.id,active:focus.spot?focus.id:'',
            band:'combo',flight:'idle',model:publicPose()
        }};
    }
    function translate(){
        controls.translate();refresh();schedule();
    }
    function schedule(){
        if(signal.aborted)return;
        dirty=true;
        if(!raf&&!document.hidden)raf=requestAnimationFrame(tick);
    }
    function settle(){
        clearTimeout(resolutionTimer);resolutionTimer=0;
        dragging=false;schedule();
    }
    function gesture(){
        takeOver();
        clearTimeout(resolutionTimer);
        dragging=true;changed=true;
        resolutionTimer=setTimeout(settle,180);
        schedule();
    }
    function pause(){
        if(!orbit&&!trip)return;
        orbit=false;
        if(trip)trip.paused=true;
        changed=true;refresh();schedule();
    }
    function takeOver(){
        if(!orbit&&!tween)return;
        const repaint=orbit||trip;
        orbit=false;trip=null;
        // Stop automatic rotation and zoom at the displayed angle. If the
        // pivot was moving, finish just that translation on its original
        // curve. Snapping it to the landmark would move the entire sky.
        if(tween){
            if(tween.from.target.every((x,i)=>x===tween.end.target[i]))tween=null;
            else tween.manual=true;
        }
        changed=true;
        if(repaint)refresh();
        schedule();
    }
    function transition(end,duration){
        const from={...pose};
        const turn=wrap(end.az-from.az+180)-180;
        const travel=Math.hypot(...from.target.map((x,i)=>x-end.target[i]));
        const roll=Math.hypot(turn,end.el-from.el);
        const scale=Math.abs(Math.log(end.span/from.span));
        const length=duration||clamp(720+roll*4.6+205*scale+travel*54,760,2200);
        // Pull back a little on long transfers between close landmarks.
        const lift=duration?0:Math.min(6,Math.max(0,travel-.7*Math.min(from.span,end.span))*.48);
        return {from,end,turn,lift,length,time:0,last:performance.now()};
    }
    function aim(end){
        orbit=false;trip=null;changed=true;
        dragging=false;clearTimeout(resolutionTimer);
        if(reduced.matches){pose=end;tween=null}
        else tween=transition(end);
        refresh();sync();schedule();
    }
    function fly(){
        if(trip){
            if(!trip.paused){pause();return}
            trip.paused=false;
            tween.last=performance.now();
        }else{
            if(reduced.matches){
                focus=places.get('center');
                aim({...arrival});return;
            }
            // Match the existing diagram's Sun-to-centre distance. Looking
            // along +X with this focus span puts the eye at the Sun.
            const sun=places.get('sun').at;
            const span=-2*sun[0]*Math.tan(59*Math.PI/360);
            focus=places.get('center');
            orbit=false;dragging=false;clearTimeout(resolutionTimer);
            trip={stage:'depart',paused:false};
            tween=transition({target:focus.at,az:0,el:0,span},departMs);
        }
        changed=true;refresh();sync();schedule();
    }
    function choose(id){
        if(!places.has(id))return;
        focus=places.get(id);
        labels=true;
        aim(preset(focus));
    }
    function zoom(factor){
        gesture();
        pose.span=clamp(pose.span/factor,1,60);
    }
    function rotate(az,el){
        gesture();
        pose.az=wrap(pose.az+az);
        pose.el=clamp(pose.el+el,-90,90);
    }
    function advance(now){
        if(orbit){
            // A face-on orbit is a rotation of the image plane. Preserve both
            // poles instead of jumping 18 degrees on the first frame.
            pose.az=wrap(pose.az+.010*clamp(now-rotationAt,0,65));
            rotationAt=now;
        }
        if(!tween||trip?.paused)return;
        const {from,end,turn,lift,length,manual}=tween;
        // A slow first frame or a hidden tab must not skip the route.
        tween.time+=clamp(now-tween.last,0,65);
        tween.last=now;
        const x=clamp(tween.time/length,0,1),u=x*x*(3-2*x);
        if(x===1){
            pose=manual?{...pose,target:end.target}:end;
            tween=null;
            if(trip?.stage==='depart'){
                trip.stage='inbound';
                tween=transition({...arrival},inboundMs);
            }else if(trip){
                trip=null;changed=true;refresh();
            }
            return;
        }
        const target=from.target.map((p,i)=>p+(end.target[i]-p)*u);
        if(manual){pose.target=target;return}
        // Follow the plane first, then rise above the absorbing lanes.
        const tilt=trip?.stage==='inbound'?u*u:u;
        pose={target,az:wrap(from.az+turn*u),el:from.el+(end.el-from.el)*tilt,
            span:Math.min(60,from.span*(end.span/from.span)**u+lift*16*u*u*(1-u)*(1-u))};
    }
    // Resolve a movement fence promptly even after an isolated keypress.
    // Otherwise the 180 ms wait for the user to stop could look like GPU time.
    function ready(){
        if(!pending)return true;
        const status=gl.clientWaitSync(pending,0,0);
        const elapsed=performance.now()-frameStart;
        if(status===gl.WAIT_FAILED||elapsed>15000)throw Error('Galaxy frame unavailable');
        if(status===gl.TIMEOUT_EXPIRED)return false;
        gl.deleteSync(pending);pending=null;
        if(elapsed>100)activeBudget=Math.max(135000,activeBudget*(elapsed>160 ? .47 : .76));
        fastFrames=elapsed<36?fastFrames+1:0;
        if(fastFrames>=18){
            activeBudget=Math.min(motionLimit,activeBudget*1.25);
            fastFrames=0;
        }
        return true;
    }
    function paint(now){
        advance(now);
        const moving=!!(orbit||dragging||(tween&&!trip?.paused));
        frameStart=performance.now();
        const w=host.clientWidth,h=host.clientHeight;
        if(!w||!h)return;
        // Keep subpixel star profiles on a finer grid than the gas march.
        // Only scale the expensive volume pass to the active ray budget.
        const settledPixels=light?570000:1580000;
        const pixels=moving?Math.min(settledPixels,activeBudget*(light?16/9:2.56)):settledPixels;
        const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(pixels/(w*h)),maxSize/Math.max(w,h));
        const width=Math.max(1,Math.round(w*dpr)),height=Math.max(1,Math.round(h*dpr));
        if(canvas.width!==width)canvas.width=width;
        if(canvas.height!==height)canvas.height=height;
        if(dimensions!==w+'x'+h){
            dimensions=w+'x'+h;
            if(labels)controls.measure();
        }
        // On a phone, leave room for the Sun marker to the left of the tools.
        const shift=clamp((pose.span-13)/8,0,1)*clamp((1-w/h)*3,0,1);
        const offset=h>w?[-.25*shift,.018]:w<875?[.012,.04]:[.06,.12];
        camera=gpu.paint({...pose,offset,dust,angle:59,viewportWidth:w,viewportHeight:h},moving,activeBudget);
        if(trip){
            const elapsed=(trip.stage==='inbound'?departMs:0)+tween.time;
            controls.progress(trip.stage,elapsed/(departMs+inboundMs));
        }
        controls.frame(camera,pose,focus,labels,w,h);
        host.dataset.frame=moving?'motion':'still';
        if(changed&&!moving)sync();
        if(moving){
            pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
            if(!pending)throw Error('Galaxy fence unavailable');
            gl.flush();
        }
        if(orbit||tween&&!trip?.paused)schedule();
    }
    function tick(now){
        raf=0;
        if(signal.aborted||document.hidden)return;
        try{
            if(ready()&&dirty){
                dirty=false;
                paint(now);
            }
            if(pending&&!raf)raf=requestAnimationFrame(tick);
        }catch(error){console.warn('Galaxy render',error.message);fail()}
    }
    const distance=()=>{
        const [a,b]=pointers.values();
        return Math.max(3,Math.hypot(a.x-b.x,a.y-b.y));
    };
    let tap=null;
    canvas.onpointerdown=e=>{
        if(e.button!==0||pointers.size>=2)return;
        takeOver();canvas.setPointerCapture(e.pointerId);
        const p={x:e.clientX,y:e.clientY};
        pointers.set(e.pointerId,p);
        tap=pointers.size===1?p:null;
    };
    canvas.onpointermove=e=>{
        const p=pointers.get(e.pointerId);
        if(!p)return;
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        if(tap&&Math.hypot(dx,dy)<4)return;
        tap=null;
        const old=pointers.size===2?distance():0;
        p.x=e.clientX;p.y=e.clientY;
        if(old)zoom(distance()/old);
        else rotate(-dx*238/host.clientWidth,dy*144/host.clientHeight);
    };
    canvas.onpointerup=e=>{
        if(!pointers.delete(e.pointerId))return;
        if(tap&&labels)controls.pick(e.clientX,e.clientY,e.pointerType!=='mouse');
        tap=null;
        if(!pointers.size&&dragging)settle();
    };
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{
        if(pointers.delete(e.pointerId))tap=null;
        if(!pointers.size&&dragging)settle();
    };
    canvas.addEventListener('wheel',e=>{
        e.preventDefault();
        zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode ? .041 : .0017),-.44,.44)));
    },{passive:false,signal});
    document.addEventListener('keydown',e=>{
        if(!host.contains(e.target)&&e.target!==document.body||e.altKey||e.metaKey||e.ctrlKey||
            document.querySelector('dialog[open]'))return;
        if(e.key==='ArrowLeft')rotate(-7,0);
        else if(e.key==='ArrowRight')rotate(7,0);
        else if(e.key==='ArrowUp')rotate(0,6);
        else if(e.key==='ArrowDown')rotate(0,-6);
        else if(e.key==='+'||e.key==='=')zoom(1.32);
        else if(e.key==='-')zoom(1/1.32);
        else if(e.key==='Escape')exit();
        else return;
        e.preventDefault();
    },{signal});
    window.addEventListener('resize',schedule,{signal});
    reduced.addEventListener('change',()=>{
        if(!reduced.matches)return;
        if(tween)pose=tween.manual?{...pose,target:focus.at}:tween.end;
        trip=tween=null;orbit=false;changed=true;refresh();settle();
    },{signal});
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden){
            pause();
            if(pending){gl.deleteSync(pending);pending=null}
            cancelAnimationFrame(raf);raf=0;
            if(changed)sync();
        }else{
            if(tween)tween.last=performance.now();
            schedule();
        }
    },{signal});
    return {
        start(){
            host.dataset.quality=light?'compact':'full';
            translate();sync();
            canvas.focus({preventScroll:true});
        },
        translate,snapshot,help:controls.help
    };
}
