// One reversible camera path, with astronomical-unit and kpc coordinates
// rendered separately. The original orbit camera and guide remain intact.
import {openCanvas,renderer,prepare} from './engine.js?v=2026123029';
import {population,unpack} from './field.js?v=2026123019';
import {clamp,lyPerKpc,viewBasis,project} from './camera.js?v=2026122721';
import {field,guides,ramp,sunX} from './passage-stars.js?v=2026123020';
import {destinations,visit,sceneFor} from './passage-targets.js?v=2026123101';
import {crossing} from './crossing.js?v=2026123101';
import {words} from './passage-words.js?v=2026123024';

const diskStep=34,groupStep=50,virgoStep=68,maxStep=86;
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
function sheet(signal){
    return new Promise((resolve,reject)=>{
        const css=document.createElement('link');
        css.rel='stylesheet';css.href=new URL('./passage.css?v=2026123101',import.meta.url);
        css.onload=resolve;css.onerror=()=>reject(Error('Passage stylesheet unavailable'));
        signal.addEventListener('abort',()=>{css.remove();reject(signal.reason)},{once:true});
        document.head.append(css);
    });
}
async function sample(signal){
    const url=new URL('./foreground.bin?v=2026123019',import.meta.url);
    return new Uint8Array(await unpack(url,signal,118390));
}

// Ease the turn out of the plane and move the pivot only when the outer
// edge of the disc comes into view. The Sun is never teleported to the centre.
function viewpoint(t,yaw,pitch,w,h){
    const span=5*Math.pow(20500,(t-4)/(diskStep-4));
    const swing=ramp(21,34,t), panorama=ramp(26,34,t);
    // Travel close to the plane long enough to see the dark lanes pass
    // against the bulge, then climb out of the near arm. All motion is a
    // function of zoom so a wheel reversal retraces exactly the same path.
    const bank=ramp(4,15,t)*(1-ramp(16,24,t));
    const rise=ramp(20,33,t);
    const az=-9+10.5*bank-31*swing+yaw;
    const el=clamp(4-4.25*bank+24*rise+pitch,-89.5,89.5);
    const width=span*(1+.24*panorama*(1-ramp(1.05,1.58,w/h)));
    return {span:width/lyPerKpc,target:[sunX*(1-panorama),0,0],az,el,
        angle:59,offset:[.078*bank,.035*rise-.035*bank],viewportWidth:w,viewportHeight:h};
}
// A browser can cache a rejected module for this document. Use a fresh
// URL only after a failed load, even if the user has left the route.
let current=null,groupRetry=0,virgoRetry=0,surveyRetry=0;
export function enter(amount=200){
    if(current||document.querySelector('dialog[open]')||window.self!==window.top)return;
    const flight=window.beginScaleFlight?.();
    if(!flight)return;
    const lang=window.SiteLanguage?.read()||'en',w=words(lang);
    const dialog=document.createElement('dialog');
    dialog.id='scale-flight';dialog.className='mw-flight';dialog.translate=false;
    // The full-screen dialog itself is not a control. Buttons retain their focus rings.
    dialog.style.outline='none';
    dialog.setAttribute('aria-label',w.galaxy);
    dialog.innerHTML=`<canvas class="mw-sky" tabindex="-1" aria-label="${w.how}" hidden></canvas><canvas aria-hidden="true" class="mw-marks" hidden></canvas>
        <div class="mw-chrome" hidden>
          <div class="mw-bar">
           <button type="button" class="mw-back">${svg('M20 12H4m7-7-7 7 7 7')}${w.back}</button>
           <div class="mw-tools"><button type="button" class="mw-switch" aria-label="${w.tags}" title="${w.tags}" aria-pressed="true">${svg('M5 3h9l8 8-10 10-9-9V5a2 2 0 0 1 2-2 M8 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2')}</button>
           <a target="_blank" rel="noopener" href="nearby-stars.html?view=galaxy&amp;mw3d=1&amp;lang=${encodeURIComponent(lang)}">${w.atlas}${svg('M5 19 19 5M7 5h12v12')}</a></div>
          </div>
          <div class="mw-foot">
           <div><div class="mw-kicker"></div><div class="mw-title"></div><div class="mw-caption"></div></div>
           <div class="mw-controls">
            <div class="mw-steps">
             <button type="button" data-to="7">${w.near}</button><button type="button" data-to="34">${w.galaxy}</button><button type="button" data-to="50">${w.group}</button>
             <button type="button" data-to="68">${w.virgo}</button><button type="button" data-to="86">${w.distribution}</button>
             <button type="button" data-step="-1" aria-label="${w.closer}">+</button><button type="button" data-step="1" aria-label="${w.further}">−</button>
            </div>
            <div class="mw-scale"><span class="mw-ruler"></span><span class="mw-mini"></span></div>
           </div>
          </div>
        </div>
        <div class="scale-status"><span role="status">${w.loading}</span><button type="button" aria-label="${w.back}" autofocus>×</button></div>`;
    const $=key=>dialog.querySelector(key);
    const canvas=$('.mw-sky'),marks=$('.mw-marks'),chrome=$('.mw-chrome'),status=$('.scale-status');
    canvas.width=160;canvas.height=96;canvas.style.opacity=marks.style.opacity='0';
    const ctl=new AbortController(),{signal}=ctl;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const light=navigator.deviceMemory<=4||navigator.connection?.saveData||matchMedia('(pointer:coarse)').matches;
    const cap=light?166000:475000, format=new Intl.NumberFormat(lang,{maximumFractionDigits:2});
    let gl,gpu,drawGuide,drawTargets,pending,raf=0,last=0,frameAt=0,fast=0,budget=cap;
    let t=0,target=clamp(4+(amount-200)*.01,3.4,maxStep),yaw=0,pitch=0,labels=true;
    let closing=false,loaded=false,done=false,failed=false,scheduled=false,held=null;
    let timeout,settle,preRoll,prev=-1,presented=false,interactive=false;
    let historyEntry=false,outer,loadingGroup=false,centering=false;
    const atlas=$('.mw-tools a'),insideURL=atlas.href;
    const atlasLabel=atlas.firstChild;
    const groupURL='local-group.html?lang='+encodeURIComponent(lang);
    let survey,loadingSurvey=false,surveyFailed=false;
    let virgo,loadingVirgo=false,virgoFailed=false;
    // For the short approach preserve the user's orbit, including roll, while
    // moving the eye through the same kpc frame used by every galaxy marker.
    let trip=null;
    const visits=new Map();
    function flyTo({id,at,viewer,observe,model,local}){
        if(trip||closing||done||inspecting()||dialog.dataset.region==='survey')return;
        const ride=trip={id,at,local,k:0,start:performance.now(),focus:document.activeElement};
        // Stop any residual wheel motion at precisely the selected frame.
        target=t;centering=false;held=null;
        dialog.dataset.approach=id;
        function reverse(){
            if(trip!==ride||ride.reverse)return;
            ride.retreat?.();ride.cancelCrossing?.();
            if(local&&history.state?.deepObject===ride.id)history.back();
            ride.reverse=true;ride.initial=ride.k;ride.start=performance.now();
            schedule();
        }
        function photo(){
            if(trip!==ride||signal.aborted||closing||ride.reverse)return;
            viewer.addEventListener('close',reverse,{once:true,signal});
            observe();
            if(!viewer.open)reverse();
        }
        ride.reverseNow=reverse;
        if(local){
            visits.set(id,local);
            if(history.state?.deepObject!==id)history.pushState({...history.state,deepObject:id},'',location.href);
            function next(key){
                if(trip!==ride||ride.reverse)return;
                const item=drawTargets.find(key)||sceneFor(key,lang);
                if(!item||item.id===ride.id||item.id==='AndromedaGalaxy')return;
                const from=ride.id,located=outer?.locate(item.id);
                if(located){item.at=located.at;item.name=located.name;item.mapped=true}
                // A remnant or a molecular cloud can have its own interior
                // coordinates. Keep the last astronomical anchor for Back.
                item.at??=ride.at;
                ride.finish();ride.cancelCrossing?.();
                ride.via=from;ride.origin=ride.at;ride.k=0;ride.start=performance.now();
                ride.id=item.id;ride.at=item.at;ride.local=item;
                visits.set(item.id,item);
                dialog.dataset.approach=item.id;
                history.replaceState({...history.state,deepObject:item.id},'',location.href);
                mount();
                ride.cancelCrossing=crossing(dialog,from,item.id,lang);
            }
            function mount(){
                visit({dialog,ride,signal,schedule,back:ride.local.url.startsWith('/nearby-galaxies.html')?w.group:w.galaxy,next});
                schedule();
            }
            mount();
        }else if(model){
            const active=()=>trip===ride&&!signal.aborted&&!closing&&!ride.reverse;
            model({active,signal,ready:root=>{
                if(!active())return;
                ride.root=root;schedule();
            },exit:original=>{if(original)photo();else reverse()}}).catch(()=>{
                if(active()){ride.photo=photo;schedule()}
            });
        }else ride.photo=photo;
        schedule();
    }
    function approach(pose,now){
        if(!trip)return;
        const ride=trip;
        const u=reduced.matches?1:ramp(0,ride.reverse?700:ride.via?1580:1250,now-ride.start);
        ride.k=ride.reverse?ride.initial*(1-u):u;
        if(ride.reverse&&u===1){
            ride.finish?.();trip=null;delete dialog.dataset.approach;
            if(ride.focus?.isConnected)ride.focus.focus({preventScroll:true});
            // Keep fractional steps when returning from an interrupted wheel glide.
            return;
        }
        const basis=pose.basis||viewBasis(pose,pose.viewportWidth,pose.viewportHeight);
        const across=ride.via&&!ride.reverse;
        const aim=across?ride.origin.map((v,i)=>v+(ride.at[i]-v)*ride.k):ride.at;
        const p=project(aim,basis);
        if(!p&&!ride.local){ride.reverseNow();return}
        // Pull clear of the first glyph before growing the next. At midpoint
        // both have their true map sizes, so changing the selection is invisible.
        const k=across?1-ramp(0,.5,ride.k)+ramp(.5,1,ride.k):ride.k,ratio=Math.pow(.21,k),depth=p?p[2]*ratio:0;
        // Centre the target faster than the dolly. The projected path remains
        // continuous even when starting in a corner or with an off-axis lens.
        const shift=basis.offset.map(x=>x*(1-k));
        // A directory selection can start behind us or outside the field of
        // view. Move towards a point on its sightline without a projection flip.
        const wide=ride.local&&(!p||Math.max(Math.abs(p[0]),Math.abs(p[1]))>1.6);
        const xy=!wide&&shift.map((v,i)=>(p[i]*(1-k)**1.55-v)*basis.extent[i]);
        const eye=wide?basis.eye.map((v,i)=>v+(aim[i]-basis.forward[i]*pose.span*.12-v)*k):
            aim.map((x,i)=>x-depth*(basis.forward[i]+xy[0]*basis.right[i]+xy[1]*basis.above[i]));
        pose.basis={...basis,eye,offset:shift};
        if(pose.model){
            const factor=pose.model.span/pose.span;
            pose.model={...pose.model,basis:{...pose.basis,eye:eye.map(x=>x*factor)}};
        }
        ride.paint?.(ride.k,project(ride.at,pose.basis));
        pose.visit={id:across&&ride.k<.5?ride.via:ride.id,k};
        if(ride.k===1&&!ride.reverse){
            if(ride.photo){const show=ride.photo;ride.photo=null;show()}
            if(ride.root){ride.root.classList.add('m31-landed');ride.root=null}
        }
    }
    function innerPose(s,y,p,a,b){
        if(s<=diskStep||!outer)return viewpoint(Math.min(s,diskStep),y,p,a,b);
        const base=outer.pose(Math.min(s,groupStep)-diskStep,y,p,a,b);
        const v=s>groupStep&&virgo?virgo.pose(base,(Math.min(s,virgoStep)-groupStep)/(virgoStep-groupStep)):base;
        return s>virgoStep&&survey?survey.pose(v,(s-virgoStep)/(maxStep-virgoStep),y,p):v;
    }
    // Load only after explicit outward intent. A late import never moves
    // the camera or changes the limit after a reversal or exit.
    async function extendSurvey(){
        const wanted=()=>!done&&!closing&&!failed&&target>virgoStep;
        if(!virgo||survey||loadingSurvey||!wanted())return;
        loadingSurvey=true;prev=-1;
        try{
            const url='./passage-survey.js?v=2026123024'+(surveyRetry?'&retry='+surveyRetry:'');
            const module=await import(url);
            if(!wanted())return;
            const data=await module.catalog(signal,surveyRetry);
            if(!wanted())return;
            survey=module.createSurvey({gl,marks,dialog,lang,w,signal,schedule,reduced,frame:virgo.frame},data);
        }catch(error){
            surveyRetry++;
            if(wanted()){
                surveyFailed=true;target=virgoStep;
                console.warn('Cosmicflows',error.message);
            }
        }finally{
            loadingSurvey=false;prev=-1;schedule();
        }
    }
    async function extend(){
        if(virgo){extendSurvey();return}
        if(target<=groupStep||!outer||virgo||loadingVirgo||done||closing)return;
        loadingVirgo=true;prev=-1;
        try{
            const url='./passage-virgo.js?v=2026123101'+(virgoRetry?'&retry='+virgoRetry:'');
            const module=await import(url);
            if(done||closing||failed||target<=groupStep)return;
            virgo=module.createVirgo({dialog,canvas,marks,lang,w,signal,flyTo});
            extendSurvey();
        }catch(error){
            virgoRetry++;
            if(!done&&!closing&&target>groupStep){
                virgoFailed=true;target=groupStep;
                console.warn('Virgo',error.message);
            }
        }finally{
            loadingVirgo=false;prev=-1;schedule();
        }
    }
    const inspecting=()=>!!trip||outer?.observing()||virgo?.observing()||survey?.observing();
    async function beyond(){
        if(outer){extend();return}
        if(target<=diskStep||outer||loadingGroup||done||closing)return;
        loadingGroup=true;
        try{
            const url='./passage-group.js?v=2026123101'+(groupRetry?'&retry='+groupRetry:'');
            const module=await import(url);
            if(done||closing||failed||target<=diskStep)return;
            outer=module.createGroup({dialog,canvas,marks,lang,w,signal,schedule,reduced,flyTo,go});
            extend();
        }catch(error){
            groupRetry++;
            if(!done&&!closing&&target>diskStep){
                target=diskStep;
                $('.mw-caption').textContent=w.retry;
                console.warn('Local Group',error.message);
            }
        }finally{
            loadingGroup=false;
            schedule();
        }
    }
    current={close:()=>leave(true),pop:state=>{
        // Forward can arrive before the 610 ms reverse dolly has ended.
        if(state.deepObject&&trip?.local&&trip.reverse){
            trip.finish?.();trip=null;delete dialog.dataset.approach;
        }
        if(trip?.local&&state.deepObject!==trip.id)trip.reverseNow();
        else if(state.deepObject&&!trip){
            const local=visits.get(state.deepObject);
            if(local)flyTo({id:local.id,at:local.at,local});else drawTargets?.reopen(state.deepObject);
        }
    }};
    const on=(obj,name,callback,opts={})=>obj.addEventListener(name,callback,{...opts,signal});
    function release(){
        if(done)return;
        done=true;cancelAnimationFrame(preRoll);cancelAnimationFrame(raf);clearTimeout(timeout);clearTimeout(settle);
        ctl.abort();
        if(pending)gl.deleteSync(pending);
        gpu?.dispose();
        if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
        dialog.close();dialog.remove();
        document.body.classList.remove('scale-away');
        current=null;flight.restore();
    }
    function leave(pop=false){
        if(done)return;
        if(pop)historyEntry=false;
        if(closing)return;
        closing=true;trip?.cancelCrossing?.();trip?.finish?.();trip=null;delete dialog.dataset.approach;
        if(historyEntry&&history.state?.milkyWayWheel){
            historyEntry=false;history.back();
        }
        if(!presented||failed||reduced.matches||document.hidden){release();return}
        target=0;held=null;interactive=false;clearTimeout(settle);
        // A click on Back is a quick return. A wheel reversal retraces
        // the entire physical route at the user's speed.
        schedule();
    }
    function unavailable(e){
        if(done||failed)return;
        console.warn('Milky Way route',e?.message||'Graphics unavailable');
        clearTimeout(timeout);failed=true;
        if(closing){release();return}
        status.hidden=false;status.firstElementChild.textContent=w.failure;
        chrome.hidden=true;canvas.style.opacity=marks.style.opacity='0';
        clearTimeout(settle);timeout=setTimeout(()=>leave(),2600);
    }
    function schedule(){
        scheduled=true;
        if(!done&&!failed&&loaded&&!raf&&!document.hidden)raf=requestAnimationFrame(tick);
    }
    function wake(){
        interactive=true;clearTimeout(settle);
        settle=setTimeout(()=>{interactive=false;schedule()},175);
        schedule();
    }
    function zoom(delta,exact=false){
        if(closing||done||!delta)return;
        if(failed||(!loaded&&delta<0)){leave();return}
        // Reversing over a slow connection cancels the pending outward
        // intent. A late module must never reopen a leg we already left.
        if(!exact&&!outer&&loadingGroup&&delta<0&&target>diskStep)
            target=Math.min(t,diskStep);
        if(!exact&&loadingVirgo&&delta<0&&target>groupStep)
            target=Math.min(t,groupStep);
        if(!exact&&loadingSurvey&&delta<0&&target>virgoStep)
            target=Math.min(t,virgoStep);
        if(surveyFailed||loadingSurvey){surveyFailed=false;prev=-1}
        if(virgoFailed||loadingVirgo){virgoFailed=false;prev=-1}
        const next=clamp(target+delta,0,maxStep);
        if(next===target)return;
        target=next;
        if(groupRetry&&$('.mw-caption').textContent===w.retry)prev=-1;
        beyond();
        if(target<1.1){target=0;leave();return}
        wake();
    }
    function updateUI(ly,width,height){
        const group=t>diskStep+.12,near=ly<=65,galaxy=!group&&ly>=2900;
        const far=t>groupStep+.08,arrived=t>=60;
        const distant=t>virgoStep+.01;
        const region=distant?6:arrived?5:far?4:group?3:near?0:galaxy?2:1;
        if(prev!==region){
            $('.mw-kicker').textContent=group?w.positions:near?w.within:galaxy?w.model:w.sample;
            $('.mw-title').textContent=group?w.group:near?w.near:galaxy?w.galaxy:w.space;
            $('.mw-caption').textContent=group?w.select:w.how;
            dialog.setAttribute('aria-label',group?w.group:w.galaxy);
            dialog.dataset.region=group?'group':galaxy?'galaxy':near?'nearby':'stars';
            atlas.href=group?groupURL:insideURL;
            atlasLabel.nodeValue=group?w.groupAtlas:w.atlas;
            $('[data-to="50"]').setAttribute('aria-current',String(group&&!far));
            $('[data-to="68"]').setAttribute('aria-current',String(far&&!distant));
            $('[data-to="86"]').setAttribute('aria-current',String(distant));
            if(distant){
                dialog.dataset.region='survey';
                dialog.setAttribute('aria-label',w.distribution);
                $('.mw-title').textContent=w.distribution;
                $('.mw-kicker').textContent='Cosmicflows-4 · '+w.count;
                $('.mw-caption').textContent=w.how;
            }else if(far){
                dialog.dataset.region=arrived?'virgo':'volume';
                dialog.setAttribute('aria-label',arrived?w.virgo:w.volume);
                $('.mw-title').textContent=arrived?w.virgo:w.volume;
                $('.mw-kicker').textContent=arrived?w.survey:w.positions;
                $('.mw-caption').textContent=arrived?w.look:w.how;
                if(surveyFailed)$('.mw-caption').textContent=w.retrySurvey;
                else if(loadingSurvey&&target>virgoStep)$('.mw-caption').textContent=w.loadingSurvey;
            }else if(group&&virgoFailed){
                $('.mw-caption').textContent=w.retryVirgo;
            }else if(group&&target>groupStep&&loadingVirgo){
                $('.mw-caption').textContent=w.loadingVirgo;
            }
            $('[data-to="7"]').setAttribute('aria-current',String(near));
            $('[data-to="34"]').setAttribute('aria-current',String(galaxy));
            prev=region;
        }
        if(distant)survey.describe();
        const extent=Math.min(width,height),limit=Math.min(145,extent*(width<=480?.15:.2));
        const wanted=limit*ly/extent,power=10**Math.floor(Math.log10(wanted));
        const unit=power*(wanted/power>=5?5:wanted/power>=2?2:1);
        $('.mw-ruler').style.width=(extent*unit/ly)+'px';
        const value=format.format(unit)+' '+w.ly;
        if($('.mw-mini').textContent!==value)$('.mw-mini').textContent=value;
        dialog.dataset.ly=ly.toFixed(2);
    }
    function ready(){
        if(!pending)return true;
        const wait=gl.clientWaitSync(pending,0,0);
        const ms=performance.now()-frameAt;
        if(wait===gl.WAIT_FAILED||wait===gl.TIMEOUT_EXPIRED&&ms>15000)throw Error('GPU unavailable');
        if(wait===gl.TIMEOUT_EXPIRED)return false;
        gl.deleteSync(pending);pending=null;
        fast=ms<34?fast+1:0;
        if(ms>76)budget=Math.max(140000,budget*(ms>135?.60:.82));
        if(fast>=14){budget=Math.min(cap,budget*1.16);fast=0}
        return true;
    }
    function outerPose(){
        return flight.draw(ramp(0,3,t),{x:.5,y:.5,outerRadius:Math.max(1,flight.outerRadius*.30),limitRange:true});
    }
    // Ease into the first part of the pullback while the worker builds
    // stars. No galaxy frame is shown until the full three-pass probe succeeds.
    function coast(start){
        if(done||failed||loaded||closing)return;
        const elapsed=performance.now()-start;
        if(elapsed>550)status.hidden=false;
        if(!reduced.matches){
            t=1.28*(1-Math.exp(-elapsed/420));
            outerPose();
        }
        if(elapsed<2100)preRoll=requestAnimationFrame(()=>coast(start));
    }
    function draw(now){
        const dt=last?clamp((now-last)/1000,.001,.075):1/60;
        last=now;
        const goal=Math.min(target,survey?maxStep:virgo?virgoStep:outer?groupStep:diskStep);
        const speed=closing?Math.max(8,t*4.5):t<3?5:15-6*ramp(34,38,t);
        if(centering){
            const k=reduced.matches?0:Math.exp(-dt*11);
            yaw*=k;pitch*=k;
            if(Math.abs(yaw)+Math.abs(pitch)<.02){yaw=pitch=0;centering=false}
        }
        const diff=goal-t;
        t=reduced.matches||Math.abs(diff)<.008?goal:
          t+clamp(diff*(1-Math.exp(-dt*(closing?13:11))),-speed*dt,speed*dt);
        if(closing&&t<.02){release();return}
        const approaching=trip&&(trip.k!==1||trip.reverse);
        const moving=interactive||t!==goal||centering||!!approaching;
        const width=innerWidth,height=innerHeight;
        const pixels=light?525000:1580000;
        const dpr=Math.min(2,devicePixelRatio,4096/Math.max(width,height),
            Math.sqrt((moving?Math.min(pixels,budget*(light?1.95:2.62)):pixels)/(width*height)));
        const a=Math.max(1,Math.round(width*dpr)),b=Math.max(1,Math.round(height*dpr));
        if(canvas.width!==a)canvas.width=a;
        if(canvas.height!==b)canvas.height=b;
        const pose=innerPose(t,yaw,pitch,width,height);
        approach(pose,now);
        if(t<=3){
            const sun=outerPose();
            if(sun)pose.offset=[sun.x,sun.y];
        }
        frameAt=performance.now();
        const distant=pose.cosmic>=.43;
        // At this scale a separate three-pass Milky Way becomes subpixel.
        // The survey clears its own target once the crossfade is over.
        const view=distant?pose.basis:gpu.paint(pose.model||pose,moving,budget);
        const changing=pose.cosmic&&survey.paint(pose,now,distant);
        const ly=pose.span*lyPerKpc;
        const fade=ramp(diskStep,diskStep+1.35,t);
        drawGuide(view,ly,width,height,labels&&!trip,1-fade);
        drawTargets(view,ly,labels&&!trip,t<=diskStep&&!closing&&!trip);
        const fading=outer?.draw(pose,distant?0:t-diskStep,labels&&!trip,fade*(1-ramp(0,.43,pose.cosmic||0)));
        virgo?.draw(pose,labels&&!trip&&!pose.cosmic);
        if(pose.cosmic&&labels)survey.draw(pose);
        const opacity=ramp(1.28,2.95,t);
        canvas.style.opacity=marks.style.opacity=String(opacity);
        chrome.style.opacity=String(ramp(1.7,3.15,t));
        updateUI(ly,width,height);
        dialog.dataset.frame=moving||changing?'motion':fading?'fading':'still';
        if(!presented){
            status.hidden=true;chrome.hidden=canvas.hidden=marks.hidden=false;
            canvas.focus({preventScroll:true});
            presented=true;
        }
        if(moving||changing){
            pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
            if(!pending)throw Error('GPU sync unavailable');
            gl.flush();
        }
        if(t!==goal||centering||changing||approaching)schedule();
    }
    function tick(now){
        raf=0;
        if(done||failed||document.hidden)return;
        try{
            if(ready()&&scheduled){scheduled=false;draw(now)}
            if(pending&&!raf)raf=requestAnimationFrame(tick);
        }catch(error){unavailable(error)}
    }
    on(dialog,'wheel',e=>{
        if(trip?.reverse){e.preventDefault();return}
        if(inspecting()||e.ctrlKey||e.metaKey||!e.deltaY)return;
        e.preventDefault();e.stopPropagation();
        if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
        const delta=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?320:1);
        zoom(clamp(delta/96,-3.5,3.5));
    },{passive:false});
    on(dialog,'cancel',e=>{e.preventDefault();if(trip)trip.reverseNow();else leave()});
    on(dialog,'close',()=>{if(!done)leave()});
    on(dialog,'keydown',e=>{
        e.stopPropagation();
        if(trip&&e.key==='Escape'&&!dialog.querySelector('dialog[open]')){e.preventDefault();trip.reverseNow();return}
        if(inspecting())return;
        if(e.key==='Escape'){e.preventDefault();leave();return}
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        if(['+','=','-','_'].includes(e.key)){
            e.preventDefault();zoom(e.key==='-'||e.key==='_'?1.6:-1.6);
        }else if(e.key==='Home'){e.preventDefault();leave()}
        else if(e.key==='End'){e.preventDefault();go(maxStep)}
    });
    for(const el of dialog.querySelectorAll('.mw-back,.scale-status button'))on(el,'click',()=>trip?trip.reverseNow():leave());
    for(const el of dialog.querySelectorAll('[data-step]'))on(el,'click',()=>zoom(+el.dataset.step*1.7));
    function go(step){
        if(closing||done)return;
        // A selected marker or scale shortcut may disappear as the view changes.
        // Keep subsequent keyboard gestures in the active flight.
        canvas.focus({preventScroll:true});
        yaw=((yaw%360)+540)%360-180;
        centering=true;
        zoom(step-target,true);wake();
    }
    for(const el of dialog.querySelectorAll('[data-to]'))on(el,'click',()=>go(+el.dataset.to));
    on($('.mw-switch'),'click',()=>{
        labels=!labels;$('.mw-switch').setAttribute('aria-pressed',String(labels));schedule();
    });
    on(canvas,'pointerdown',e=>{
        if(closing||e.button||held||trip)return;
        centering=false;
        canvas.setPointerCapture(e.pointerId);
        held={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    on(canvas,'pointermove',e=>{
        if(!held||held.id!==e.pointerId||closing)return;
        yaw-=(e.clientX-held.x)*218/innerWidth;
        const base=innerPose(t,0,0,innerWidth,innerHeight).el;
        pitch=clamp(pitch+(e.clientY-held.y)*121/innerHeight,-89-base,89-base);
        held.x=e.clientX;held.y=e.clientY;wake();
    });
    on(canvas,'lostpointercapture',()=>{held=null});
    on(window,'resize',()=>{last=0;schedule()});
    on(window,'pagehide',release);
    on(document,'visibilitychange',()=>{
        if(document.hidden){
            if(closing)release();
            cancelAnimationFrame(raf);raf=0;
        }else{last=0;schedule()}
    });
    on(canvas,'webglcontextlost',unavailable);
    async function load(){
        try{
            document.body.append(dialog);
            status.hidden=true;
            dialog.showModal();document.body.classList.add('scale-away');
            coast(performance.now());
            if(!history.state?.milkyWayWheel){
                history.pushState({...history.state,milkyWayWheel:true},'',location.href);
            }
            historyEntry=true;
            gl=openCanvas(canvas);
            timeout=setTimeout(()=>unavailable(Error('Load timeout')),18000);
            const take=prepare(gl,signal);
            const [{cells,stars},catalog]=await Promise.all([
                population(signal,light?144000:349400),sample(signal),
                import('../../nearby-scene.js?v=2026122203'),
                import('../../nearby-catalog.js?v=2026122202'),
                sheet(signal)
            ]);
            if(done||failed)return;
            gpu=renderer(gl,cells,stars,params=>field(catalog,params),take);
            drawGuide=guides(marks,lang,w);
            drawTargets=destinations({dialog,lang,w,signal,flyTo});
            if(history.state?.deepObject)drawTargets.reopen(history.state.deepObject);
            clearTimeout(timeout);
            cancelAnimationFrame(preRoll);loaded=true;beyond();schedule();
        }catch(e){unavailable(e)}
    }
    load();
}
window.addEventListener('popstate',e=>{
    if(!e.state?.milkyWayWheel)current?.close();
    else if(!current)enter();
    else current.pop(e.state);
});
