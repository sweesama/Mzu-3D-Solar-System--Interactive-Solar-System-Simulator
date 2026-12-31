// A local camera over the M31 disk. The host's camera remains mounted.
import {openCanvas,prepare,renderer} from './engine.js?v=2026123023';
import {clamp,lyPerKpc} from './camera.js?v=2026122721';
import {camera,population,scale} from './m31-model.js?v=2026123023';
import {outward} from './edge.js?v=2026123101';
import {words} from './m31-words.js?v=2026123023';

const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const button=(cls,title,d,txt='')=>'<button type="button" class="m31-'+cls+'" aria-label="'+title+'" title="'+title+'">'+icon(d)+txt+'</button>';
function styles(signal){
    return new Promise((resolve,reject)=>{
        const link=document.createElement('link');
        link.rel='stylesheet';link.href=new URL('./m31.css?v=2026123101',import.meta.url);
        link.onload=resolve;link.onerror=reject;
        signal.addEventListener('abort',()=>{link.remove();reject(signal.reason)},{once:true});
        document.head.append(link);
    });
}
function markup(t){
    return `<canvas class="m31-sky" tabindex="-1" aria-label="${t[11]}"></canvas><canvas class="m31-plot" aria-hidden="true"></canvas>
    <div class="m31-wait" role="status"><span>${t[8]}</span></div>
    <div class="m31-hud">
        <div class="m31-bar">
          ${button('back',t[1],'M20 12H4m7-7-7 7 7 7',t[1])}
          <div class="m31-row">
           <button type="button" class="m31-hop">M33 →</button>
           ${button('observe',t[2],'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 8h.4','<span>'+t[2]+'</span>')}
           ${button('dust',t[3],'M3 8q3-4 9 0t9 0M3 13q3-4 9 0t9 0M3 18q3-4 9 0t9 0','<span>'+t[3]+'</span>')}
           ${button('grid','PHAST · '+t[4],'M3 3H21V21H3ZM3 12H21M12 3V21','PHAST <span>'+t[4]+'</span>')}
           ${button('doc',t[5],'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.75')}
          </div>
        </div>
        <div class="m31-foot" hidden>
          <div><div class="m31-kicker"></div><h2 class="m31-name"></h2><div class="m31-note"></div></div>
          <div class="m31-nav">
            <div class="m31-row">
              ${t.slice(16,21).map((label,i)=>'<button type="button" data-stage="'+i+'">'+label+'</button>').join('')}
              <button type="button" data-step="1" aria-label="${t[29]}">+</button>
              <button type="button" data-step="-1" aria-label="${t[30]}">−</button>
            </div>
            <div class="m31-scale"><span class="m31-ruler"></span><span class="m31-length"></span></div>
          </div>
        </div>
        <div class="m31-reading" hidden>
            <div class="m31-eyebrow"></div><output></output><small>${t[22]}</small>
            <div class="m31-key"></div><div class="m31-range"><span>0</span><span>17</span><span>65</span><span>237</span><span>861</span></div>
            <button type="button" class="m31-go">${t[7]}${icon('M4 12h16m-6-6 6 6-6 6')}</button>
        </div>
    </div>
    <dialog class="m31-panel" aria-label="${t[5]}"><button type="button" aria-label="${t[25]}">×</button>
        <div class="m31-eyebrow">M31 · NGC 224</div><h2>${t[0]}</h2>
        <p>${t[26]}</p><p>${t[27]}</p>
        <footer>${t[31]} · <a target="_blank" rel="noopener" href="https://iopscience.iop.org/article/10.1088/0004-637X/798/1/58">Kirk et al. (2015) ↗</a><br>
        ${t[32]} · <a target="_blank" rel="noopener" href="https://iopscience.iop.org/article/10.3847/1538-4357/ae6db9">Wainer et al. (2026) ↗</a><br>
        PHAST II · Table 1 → M31 · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></footer>
    </dialog>`;
}
let active=false,attempt=0;
export async function openM31(host,lang,route=null){
    if(active||(!route&&!host.open))throw Error('Unavailable M31');
    const ctl=new AbortController(),{signal}=ctl,t=words(lang);
    active=true;
    try{await styles(signal)}catch(e){active=false;ctl.abort();throw e}
    if(route?!route.active():!host.open||host.querySelector('.m31-enter')?.hidden){active=false;ctl.abort();return}
    const root=document.createElement('dialog');
    root.className='m31-view';root.translate=false;
    if(route)root.classList.add('m31-arrival');
    root.setAttribute('aria-label',t[0]);root.innerHTML=markup(t);
    const $=sel=>root.querySelector(sel);
    const on=(node,k,fn,opts={})=>node.addEventListener(k,fn,{...opts,signal});
    const canvas=$('.m31-sky'),plot=$('.m31-plot'),ctx=plot.getContext('2d');
    const panel=$('.m31-panel'),grid=$('.m31-grid'),dust=$('.m31-dust');
    const format=new Intl.NumberFormat(lang,{maximumFractionDigits:1});
    const reduce=matchMedia('(prefers-reduced-motion:reduce)');
    const compact=navigator.deviceMemory<=4||matchMedia('(pointer:coarse)').matches;
    const cap=compact?166000:475000;
    let gl,gpu,preparing,raf=0,fence,submitted=0,last=0,budget=cap,fast=0,limit;
    const pointers=new Map();
    let failed=false,drag=null,step=0,to=0,yaw=0,pitch=0,centering=false,veil=true;
    let focus=defaultFocus(),custom=0,phast=null,chart=false,current,request=0;
    let pushed=false,oldStage=-1,motionUntil=0,settle;
    const trail=window.DeepTrail;
    let arrived=false;
    const started=performance.now();
    const track=(name,data)=>window.SiteAnalytics?.track(name,{target_id:'AndromedaGalaxy',
        language:lang,source:route?.source||(route?'galaxy':'atlas'),...data});
    track('deep_enter');
    function reportFrame(){
        if(arrived||failed||signal.aborted||!root.dataset.frame)return;
        if(route&&!root.classList.contains('m31-landed'))return;
        arrived=true;
        track('deep_arrival_ready',{load_ms:Math.round(performance.now()-started)});
        watch.disconnect();
    }
    const watch=new MutationObserver(reportFrame);
    watch.observe(root,{attributes:true,attributeFilter:['class','data-frame']});
    let touched=false,showing=false,bridge=false;
    const prior=trail?.load()?.visits.find(v=>v.id==='M31')?.data;
    if(prior&&[prior.step,prior.yaw,prior.pitch].every(Number.isFinite)&&!new URLSearchParams(location.search).has('photo')){
        to=step=clamp(prior.step,0,32);
        yaw=prior.yaw%360;
        const base=camera(step,0,0,focus,innerWidth,innerHeight).el;
        pitch=clamp(prior.pitch,-89.8-base,89.8-base);
        veil=prior.dust!==false;
        if(prior.focus?.length===2&&Array.isArray(prior.focus)&&prior.focus.every(x=>Number.isFinite(x)&&Math.abs(x)<100)&&Number.isSafeInteger(prior.custom)){
            focus=prior.focus.slice();custom=prior.custom;
        }
    }
    const save=()=>{
        if(!touched||!gpu||failed)return;
        trail?.recordM31?.({step,yaw,pitch,dust:veil,progress:step/32,focus,custom});
        touched=false;
    };
    for(const type of ['wheel','pointermove','keydown','click'])on(root,type,e=>{
        if(!e.target.closest?.('.m31-back,.m31-panel,.mw-portal')&&e.key!=='Escape'&&(type!=='pointermove'||e.buttons))touched=true;
    },{passive:true});
    function defaultFocus(){return [-10.716,-4.607]}
    function exit(group=false,back=true,original=false){
        if(signal.aborted)return;
        watch.disconnect();
        if(arrived)track('deep_return');
        else if(!failed)track('deep_arrival_cancel');
        save();cancelAnimationFrame(raf);clearTimeout(settle);clearTimeout(limit);
        ctl.abort();
        if(fence)gl.deleteSync(fence);
        preparing?.dispose();gpu?.dispose();
        if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
        if(panel.open)panel.close();
        root.close();root.remove();active=false;
        if(!route&&group&&host.open)host.close();
        const pop=back&&pushed&&history.state?.m31Model;
        // A stand-alone photo writes its own query parameters. Apply them to
        // the map entry only after the transient model entry has been popped.
        if(route&&original&&pop){
            window.addEventListener('popstate',()=>route.exit(true),{once:true,signal:route.signal});
        }else route?.exit(original);
        if(pop)history.back();
    }
    function fail(error){
        if(signal.aborted||failed)return;
        console.warn('Andromeda model',error?.message||'GPU lost');
        failed=true;clearTimeout(limit);watch.disconnect();
        track(arrived?'deep_view_error':route?'deep_arrival_fallback':'deep_arrival_error');
        if(route){exit(false,true,true);return}
        $('.m31-wait').hidden=false;
        $('.m31-wait').dataset.failed='';
        $('.m31-wait span').textContent=t[9];
        $('.m31-foot').hidden=$('.m31-reading').hidden=grid.hidden=dust.hidden=true;
    }
    function caption(span){
        const stage=chart?5:Math.min(4,Math.round(step/8));
        if(!chart&&custom&&step===0){custom=0;focus=defaultFocus()}
        $('[data-stage="2"]').textContent=custom?'PHAST':t[18];
        if(stage!==oldStage){
            oldStage=stage;
            $('.m31-kicker').textContent=chart?'PHAST · '+t[33]:'M31 · '+t[10];
            $('.m31-name').textContent=chart?t[21]:stage===0?t[0]:custom&&(stage===2||stage===3)?t[28]+' · '+custom:t[16+stage];
            $('.m31-note').textContent=chart?t[23]:custom&&stage===2?t[11]:t[11+stage];
            for(const b of root.querySelectorAll('[data-stage]'))b.setAttribute('aria-current',String(+b.dataset.stage===stage));
            $('.m31-nav .m31-row').hidden=chart;
        }
        const extent=Math.min(innerWidth,innerHeight),wanted=span*Math.min(135/extent,.2);
        const q=10**Math.floor(Math.log10(wanted)),length=q*(wanted/q>=5?5:wanted/q>=2?2:1);
        $('.m31-ruler').style.width=length/span*extent+'px';
        $('.m31-length').textContent=format.format(length)+' '+t[24];
        root.dataset.step=step.toFixed(3);root.dataset.ly=span.toFixed(2);
    }
    async function until(predicate){
        while(!signal.aborted&&!failed&&!predicate()){
            await new Promise(resolve=>setTimeout(resolve,12));
        }
        if(signal.aborted||failed)throw Error('Cancelled M31');
    }
    function wake(){
        if(gpu&&!failed&&!raf&&!document.hidden&&!signal.aborted)raf=requestAnimationFrame(tick);
    }
    function move(){
        motionUntil=performance.now()+140;clearTimeout(settle);
        settle=setTimeout(wake,175);wake();
    }
    function ready(){
        if(!fence)return true;
        const state=gl.clientWaitSync(fence,0,0),ms=performance.now()-submitted;
        if(state===gl.WAIT_FAILED||state===gl.TIMEOUT_EXPIRED&&ms>15000)throw Error('GPU timeout');
        if(state===gl.TIMEOUT_EXPIRED)return false;
        gl.deleteSync(fence);fence=null;
        if(ms>76)budget=Math.max(130000,budget*.76);
        fast=ms<34?fast+1:0;
        if(fast>=14){fast=0;budget=Math.min(cap,budget*1.16)}
        return true;
    }
    function draw(now){
        const dt=last?clamp((now-last)*.001,.001,.075):1/60;last=now;
        const ease=reduce.matches?1:1-Math.exp(-dt*11);
        if(!chart){
            if(centering){
                yaw*=1-ease;pitch*=1-ease;
                if(Math.abs(yaw)+Math.abs(pitch)<.015){yaw=pitch=0;centering=false}
            }
            const diff=to-step;
            step=reduce.matches||Math.abs(diff)<.006?to:step+clamp(diff*ease,-dt*12,dt*12);
        }
        const moving=!chart&&(to!==step||centering||now<motionUntil);
        const w=innerWidth,h=innerHeight;
        const pixels=compact?525000:1580000;
        const dpr=Math.min(2,devicePixelRatio,4096/Math.max(w,h),Math.sqrt((moving?Math.min(pixels,budget*(compact?1.95:2.62)):pixels)/(w*h)));
        const a=Math.max(1,Math.round(w*dpr)),b=Math.max(1,Math.round(h*dpr));
        if(canvas.width!==a)canvas.width=a;
        if(canvas.height!==b)canvas.height=b;
        let pose;
        if(chart){
            plot.width=a;plot.height=b;ctx.setTransform(a/w,0,0,b/h,0,0);
            pose=phast.plane(w,h,ctx,current);
        }else pose=camera(step,yaw,pitch,focus,w,h);
        pose.dust=veil;submitted=performance.now();
        gpu.paint(pose,moving,budget);
        caption(pose.span*scale*lyPerKpc);
        if(route&&!root.dataset.frame)route.ready(root);
        root.dataset.frame=moving?'motion':'still';
        $('.m31-wait').hidden=true;$('.m31-foot').hidden=false;
        if(moving){
            fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
            if(!fence)throw Error('M31 sync unavailable');
            gl.flush();
        }
        if(!chart&&(to!==step||centering))wake();
    }
    function tick(now){
        raf=0;
        if(document.hidden||signal.aborted||failed)return;
        try{if(!ready()){wake();return}draw(now)}catch(e){fail(e)}
    }

    function select(row){
        current=row;
        $('.m31-eyebrow').textContent='PHAST · '+row.id;
        $('.m31-reading output').textContent=format.format(row.rate)+' M☉ / Myr';
        $('.m31-reading small').textContent=t[22]+'  (+'+format.format(row.high)+' / −'+format.format(row.low)+')';
        wake();
    }
    function map(open){
        chart=open;plot.hidden=!open;drag=null;pointers.clear();
        root.dataset.phast=String(open);
        $('.m31-reading').hidden=!open;
        grid.setAttribute('aria-pressed',String(open));
        grid.setAttribute('aria-label',open?t[6]:'PHAST · '+t[4]);
        grid.title=grid.getAttribute('aria-label');
        if(open)select(current||phast.rows.find(row=>row.id===1137));
        wake();
    }
    async function toggle(){
        if(!gpu||failed)return;
        if(chart){map(false);return}
        if(phast){map(true);return}
        const n=++request;
        const original=grid.innerHTML;
        grid.disabled=true;grid.textContent='PHAST …';
        try{
            const module=await import('./m31-phast.js?v=2026123023'+(attempt?'&retry='+attempt:''));
            if(signal.aborted)return;
            phast=await module.read(signal);
            if(signal.aborted)return;
            grid.innerHTML=original;
            if(n===request&&!failed)map(true);
        }catch(e){
            if(signal.aborted)return;
            attempt++;grid.textContent='↻ PHAST';grid.title=t[9];
        }finally{grid.disabled=false}
    }
    const approach=k=>{
        if(!gpu||failed)return;
        request++;
        if(chart)map(false);
        to=clamp(k,0,32);centering=true;
        yaw=((yaw%360)+540)%360-180;wake();
    };
    function zoom(delta){
        if(!gpu||failed||!delta||chart)return;
        request++;to=clamp(to+delta,0,32);wake();
    }
    on($('.m31-go'),'click',()=>{
        focus=current.at;custom=current.id;
        // Start the descent above the selected field, not from the old camera.
        step=8;yaw=pitch=0;oldStage=-1;approach(24);canvas.focus({preventScroll:true});
    });
    on(grid,'click',toggle);
    on(dust,'click',()=>{veil=!veil;dust.setAttribute('aria-pressed',String(veil));wake()});
    dust.setAttribute('aria-pressed','true');
    on($('.m31-back'),'click',()=>exit(true));
    const hop=$('.m31-hop');
    hop.hidden=location.pathname==='/nearby-galaxies.html';
    hop.setAttribute('aria-label',SiteLanguage.phrase(['Fly to M33','飞向三角座星系','Voar até M33','Volar a M33','Bay đến M33','Voler vers M33']));
    on(hop,'click',async()=>{
        if(bridge||!gpu)return;
        bridge=true;save();
        try{
            const {openPortal}=await import('./portals.js?v=2026123101');
            if(signal.aborted)return;
            await openPortal('M33',{lang,onEnd:()=>{bridge=false}});
        }catch{bridge=false;location.assign('/nearby-galaxies.html?target=M33&lang='+lang)}
    });
    function reference(){
        if(!route?.reference){exit(false,true,true);return}
        showing=!showing;
        const current=$('.m31-original img');
        root.classList.toggle('m31-comparing',!!(showing&&current?.complete&&current.naturalWidth));
        $('.m31-observe').setAttribute('aria-pressed',String(showing));
        if(!$('.m31-original')){
            const box=document.createElement('figure');
            box.className='m31-original';
            box.innerHTML='<img src="/textures/observations/heic1112f.jpg"><figcaption><a target="_blank" rel="noopener" href="https://esahubble.org/images/heic1112f/">ESA/Hubble &amp; Digitized Sky Survey 2 · Davide De Martin (ESA/Hubble) ↗</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption>';
            const image=box.querySelector('img');
            image.alt=t[0]+' · '+t[2];
            image.onload=()=>{if(showing&&!signal.aborted)root.classList.add('m31-comparing')};
            image.onerror=()=>{
                if(signal.aborted)return;
                box.remove();
                if(showing){showing=false;$('.m31-observe').setAttribute('aria-pressed','false');$('.m31-observe').title=t[9]}
            };
            root.insertBefore(box,$('.m31-hud'));
        }
    }
    on($('.m31-observe'),'click',reference);
    on($('.m31-doc'),'click',()=>{request++;panel.showModal()});
    on(panel,'cancel',e=>e.stopPropagation());
    on(panel.querySelector('button'),'click',()=>panel.close());
    on(panel,'click',e=>{if(e.target===panel)panel.close()});
    on(root,'cancel',e=>{e.preventDefault();e.stopPropagation();if(chart)map(false);else exit()});
    for(const b of root.querySelectorAll('[data-stage]'))on(b,'click',()=>approach(+b.dataset.stage*8));
    for(const b of root.querySelectorAll('[data-step]'))on(b,'click',()=>zoom(+b.dataset.step*2));
    on(root,'keydown',e=>{
        e.stopPropagation();
        if(panel.open||e.ctrlKey||e.altKey||e.metaKey)return;
        if(e.key==='Escape'){e.preventDefault();if(showing)reference();else if(chart)map(false);else exit();return}
        if(showing)return;
        if(chart){
            if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){
                e.preventDefault();
                const delta=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
                const rows=phast.rows;select(rows[(rows.indexOf(current)+delta+rows.length)%rows.length]);
            }
            return;
        }
        if(e.key==='Home'||e.key==='End'){e.preventDefault();approach(e.key==='Home'?0:32)}
        else if(['+','=','-','_'].includes(e.key)){e.preventDefault();zoom(e.key==='-'||e.key==='_'?-2:2)}
    });
    const atEdge=outward();
    on(root,'wheel',e=>{
        if(showing||panel.open||e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
        e.preventDefault();e.stopPropagation();
        if(atEdge(e,gpu&&!chart&&to===0&&step<.02&&e.target===canvas)){
            exit();return;
        }
        zoom(clamp(-e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?300:1)/96,-3.5,3.5));
    },{passive:false});
    on(canvas,'pointerdown',e=>{
        if(e.button||!gpu||pointers.size>=2)return;
        if(chart){
            const row=phast.pick(e.clientX,e.clientY);
            if(row)select(row);
            return;
        }
        request++;centering=false;
        pointers.set(e.pointerId,[e.clientX,e.clientY]);
        drag=pointers.size===2?gap():[e.pointerId,e.clientX,e.clientY];
        canvas.setPointerCapture(e.pointerId);
    });
    function gap(){
        const [a,b]=pointers.values();
        return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));
    }
    on(canvas,'pointermove',e=>{
        if(!pointers.has(e.pointerId))return;
        pointers.set(e.pointerId,[e.clientX,e.clientY]);
        if(pointers.size===2){
            const distance=gap();
            zoom(Math.log(distance/drag)*10);drag=distance;return;
        }
        if(!drag||e.pointerId!==drag[0]||chart)return;
        const base=camera(step,0,0,focus,innerWidth,innerHeight).el;
        yaw-=(e.clientX-drag[1])*199/innerWidth;
        pitch=clamp(pitch+(e.clientY-drag[2])*120/innerHeight,-89.8-base,89.8-base);
        drag[1]=e.clientX;drag[2]=e.clientY;move();
    });
    on(canvas,'lostpointercapture',e=>{
        pointers.delete(e.pointerId);
        const first=pointers.keys().next().value;
        drag=first===undefined?null:[first,...pointers.get(first)];
    });
    on(window,'resize',()=>{last=0;wake()});
    on(document,'visibilitychange',()=>{if(!document.hidden){last=0;wake()}});
    on(window,'pagehide',()=>exit(false,false));
    on(window,'popstate',()=>{if(!bridge||!history.state?.m31Model)exit(false,false)});
    on(host,'close',()=>exit());
    if(route)on(route.signal,'abort',()=>exit(false,false));
    on(canvas,'webglcontextlost',fail);
    // The home flight deliberately fades every unrelated body child.
    // Keep the subview in the active flight while the photo stays mounted.
    (host.closest('#scale-flight')||document.body).append(root);
    root.showModal();canvas.focus({preventScroll:true});
    map(false);
    try{
        history.pushState({...history.state,m31Model:true},'',location.href);pushed=true;
    }catch{/* The visible return buttons still work without a history entry. */}
    try{
        canvas.width=160;canvas.height=96;
        limit=setTimeout(()=>fail(Error('M31 load timeout')),18000);
        gl=openCanvas(canvas);
        const take=prepare(gl,signal,true);
        // Avoid synchronising the GPU process during shader translation.
        // The worker and compiler can finish in parallel.
        const {cells,stars}=await population(signal,compact?144000:349400);
        await until(take.linked);
        if(signal.aborted||failed)return;
        preparing=renderer(gl,cells,stars,null,take);
        // Avoid a blocking readback while the driver compiles its first variants.
        fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
        if(!fence)throw Error('M31 probe sync unavailable');
        submitted=performance.now();gl.flush();
        await until(ready);
        if(signal.aborted||failed)return;
        preparing.validate();gpu=preparing;preparing=null;
        budget=cap;fast=0;
        clearTimeout(limit);wake();
    }catch(e){fail(e)}
}
