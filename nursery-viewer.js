// Interactive star-forming regions. No scene or full-size image is loaded
// by the solar-system explorer. Band B is loaded only on explicit request.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const body=document.body;
const runtime=window.SiteAnalytics?.monitor?.('nursery');
const cliffs=body.dataset.target==='CosmicCliffs';
const pillars=body.dataset.target==='PillarsOfCreation';
const ring=body.dataset.target==='RingNebula';
const orbital=pillars||ring;
const files=ring?['weic2320b','weic2320c']:pillars?['weic2218d','weic2218a']:cliffs?['weic2205a','carinanebula3']:['heic0601a','eso1006a'];
const labels=window.NurseryLabels;
const targetLabels=ring?window.RingLabels:pillars?window.PillarsLabels:labels[cliffs?'cliffs':'orion'];
const t=key=>SiteLanguage.phrase(targetLabels[key]||labels[key]);
const query=new URLSearchParams(location.search);
const atlas=query.get('from')==='atlas';
const gallery=atlas||query.get('from')==='gallery';
const fromGalaxy=query.get('from')==='galaxy';
const viewerId=body.dataset.target;
const returnHref=lang=>{
    if(atlas)return 'deep-space.html?lang='+lang+'#observations';
    if(!fromGalaxy)return gallery?'./?deep=1&group=models&lang='+lang:'./';
    const params=new URLSearchParams({from:'gallery',view:'galaxy',stop:viewerId,lang});
    return './nearby-stars.html?'+params.toString();
};
const homeLabel=fromGalaxy?'galaxy':gallery?'gallery':'home';
const small=innerWidth<800||navigator.deviceMemory<=4||navigator.connection?.saveData;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const main=document.querySelector('main');
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';
const arrow=icon('M20 12H4m7-7-7 7 7 7');
body.insertAdjacentHTML('afterbegin',`
<header translate="no">
  <a class="pill brand-link" id="home" href="${returnHref(SiteLanguage.read())}" aria-label="Back to 3D Solar System">
    ${arrow}<img class="brand-favicon" src="favicon_io/android-chrome-192x192.png" alt="" aria-hidden="true">
    <span class="brand-name">3D Solar System</span><span class="brand-divider" aria-hidden="true">/</span>
    <span class="return-label" data-t="${homeLabel}"></span>
  </a>
  <div id="bands" role="group" data-label="data">
    <button data-band="0" data-t="first" aria-pressed="true"></button>
    <button data-band="1" data-t="second" aria-pressed="false"></button>
    <button data-band="2" data-t="compare" aria-pressed="false"></button>
  </div>
  <div class="tools">
    <button class="pill" id="photo-toggle" aria-pressed="false">${icon('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6')}<span></span></button>
    <button class="round" id="sources" data-label="info" aria-haspopup="dialog">${icon('M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 11v5m0-9v.3')}</button>
    <button class="pill" id="lang-toggle">EN</button>
  </div>
</header>`);
main.insertAdjacentHTML('beforeend',`
  <canvas id="space" tabindex="0" data-label="drag"></canvas>
  <div id="waiting" role="status"><p id="message" data-t="loading"></p><button class="pill" id="retry" data-t="retry" hidden></button></div>
  <div id="divider" role="slider" tabindex="0" data-label="slide" aria-valuemin="5" aria-valuemax="95" aria-valuenow="50" hidden>
    <span>${icon('M8.5 6 3 12l5.5 6M15.5 6 21 12l-5.5 6')}</span>
  </div>
  <div class="zoom" id="camera-tools">
    <button class="round" id="plus" data-label="plus">${icon('M5 12h14M12 5v14')}</button>
    <button class="round" id="minus" data-label="minus">${icon('M5 12h14')}</button>
    ${orbital?'':'<button class="round" id="pivot" data-label="pivot" aria-pressed="false" hidden>'+icon('M3 12a9 5 0 1 0 3.5-4M3 4v5h5M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0')+'</button>'}
    <button class="round" id="reset" data-label="reset">${icon('M8 4H4v4M16 4h4v4M8 20H4v-4M16 20h4v-4M12 16a4 4 0 1 0 0-8 4 4 0 1 0 0 8')}</button>
  </div>
  <section class="dock" id="dock">
    <div class="notes" aria-live="polite">
      <div class="tag" id="scene-tag"></div>
      <h2 id="focus-title"></h2>
      <p id="focus-text"></p>
    </div>
    <div class="dockrow">
      <nav data-label="stages">
        ${['overview','stop1','stop2','stop3'].map((key,i)=>'<button data-stop="'+i+'" data-t="'+key+'"></button>').join('')}
      </nav>
      <button class="fly" id="flight">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="play" d="M4 5l16 7-16 7 3-7zM7 12h13"/><path class="pause" d="M8 5v14M16 5v14"/></svg><span></span>
      </button>
    </div>
    <div id="track" hidden><div></div></div>
  </section>
  <p class="tip"></p>
  <div id="notice" hidden role="status" data-t="failure"></div>
`);
const buttons=[...document.querySelectorAll('[data-band]')];
const stops=[...document.querySelectorAll('[data-stop]')];
const canvas=$('space');
const images=[];
const engine=window.NurseryRenderer;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const poses=ring ? [
    [.5,.5,1,0,0], [.502,.487,3.15,0,0],
    [.747,.458,2.5,0,0], [.196,.371,1.93,0,0]
] : pillars ? [
    [.5,.5,1,0,0], [.711,.195,2.36,0,0],
    [.792,.49,2.8,0,0], [.787,.73,3.15,0,0]
] : cliffs ? [
    [.5,.452,1,0,0], [.193,.342,2.77,-.215,.085],
    [.465,.428,2.06,.112,-.106], [.69,.644,2.63,.173,.077]
] : [
    [.432,.446,1,0,0], [.444,.449,3.32,.102,.042],
    [.273,.352,2.55,-.182,.053], [.321,.207,2.87,.148,-.058]
];
// Separate camera tracks. The mesh axes and the Webb fields have
// different orientations and cannot be registered by a flat transform.
const orbit=ring?[
    [0,0,0,1,0,-.06],[0,0,0,2.26,-.42,.12],
    [26,0,6,1.96,.63,.14],[0,0,0,.91,1.46,.17]
]:[
    [5,0,61,1,-.088,.045],[-11,47,82,2.10,-.59,.14],
    [16,5,77,2.52,.47,.21],[25,-56,50,2.95,-.34,-.11]
];
const pose=([x,y,zoom,yaw,pitch])=>({x,y,zoom,yaw,pitch});
let modelDraw,toggleOrbit,modelPending=false,pivot=false;
let lastOrbit,lastPlate;
let state=pose(poses[0]), stop=0, mode=0, wanted=0, divider=.5;
let flat=orbital,manualFlat=orbital,ready=false,engine3d=false;
let draw,workerField,frame=0,transition=null,tour=null,elapsed=0,last=0,settle=0,dragging=false;
let secondRequest,noticeTimer,quality=small?.75:1;
const pointers=new Map();
let deepTrailRead=false;

const cloneView=view=>view&&typeof view==='object'
    ?Object.fromEntries(Object.entries(view).filter(([,value])=>Number.isFinite(value))) : null;
function trailData(){
    if(!ready||modelPending)return null;
    return {
        id:viewerId,
        data:{
            stop,mode,flat,manualFlat,pivot,divider,
            state:cloneView(state),lastOrbit:cloneView(lastOrbit),lastPlate:cloneView(lastPlate),
            flight:body.dataset.flight==='running'?'paused':body.dataset.flight,
            elapsed:Math.max(0,Math.min(24800,Number(elapsed)||0)),
            tour:Array.isArray(tour)?tour.map(cloneView).filter(Boolean):null
        }
    };
}
window.DeepTrail?.watch?.(trailData);
function finiteView(value){
    if(!value||typeof value!=='object')return null;
    const copy=cloneView(value);
    return copy&&Object.keys(copy).length>=3?copy:null;
}
function stateView(value,isFlat){
    const copy=finiteView(value);
    const keys=(isFlat||!orbital)?['x','y']:['tx','ty','tz'];
    return copy&&['zoom','yaw','pitch',...keys].every(key=>Number.isFinite(copy[key]))?copy:null;
}
async function restoreTrail(raw){
    if(!raw||typeof raw!=='object')return;
    const nextStop=Number(raw.stop),nextMode=Number(raw.mode);
    if(!Number.isInteger(nextStop)||nextStop<0||nextStop>3||!Number.isInteger(nextMode)||nextMode<0||nextMode>2)return;
    const stateIsFlat=raw.flat===true||nextMode===2||!engine3d;
    const nextState=stateView(raw.state,stateIsFlat);
    if(!nextState)return;
    const nextFlat=raw.flat===true;
    const apply=()=>{
        stopFlight();
        stop=nextStop;
        mode=nextMode;
        manualFlat=engine3d&&(nextMode===2||nextFlat);
        wanted=nextMode;
        applyMode(nextMode);
        const savedOrbit=stateView(raw.lastOrbit,orbital?false:stateIsFlat);
        const savedPlate=stateView(raw.lastPlate,true);
        lastOrbit=savedOrbit;lastPlate=savedPlate;
        state=nextState;
        divider=Number.isFinite(Number(raw.divider))?clamp(Number(raw.divider),.05,.95):.5;
        $('divider').style.left=divider*100+'%';
        $('divider').setAttribute('aria-valuenow',Math.round(divider*100));
        if(orbital&&!flat){
            state.zoom=clamp(state.zoom,.67,5);
            state.yaw=((state.yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
            state.pitch=clamp(state.pitch,-1.46,1.46);
            for(const key of ['tx','ty','tz'])state[key]=clamp(state[key],-1e4,1e4);
        }else limitState();
        pivot=!orbital&&raw.pivot===true&&!flat;
        const savedTour=Array.isArray(raw.tour)?raw.tour.map(view=>stateView(view,stateIsFlat)):null;
        const savedElapsed=clamp(Number(raw.elapsed)||0,0,24800);
        if(savedTour?.length===5&&savedTour.every(Boolean)){
            tour=savedTour;elapsed=savedElapsed;
            body.dataset.flight=raw.flight==='paused'?'paused':'idle';
            $('track').firstElementChild.style.transform='scaleX('+Math.min(1,elapsed/24800)+')';
        }else{tour=null;elapsed=0;body.dataset.flight='idle';}
        // A saved flight is deliberately paused. Returning to a page must
        // never begin rendering or audio on the user's behalf.
        renderLabels();redraw();
    };
    if(nextMode!==0&&!images[1]){
        await changeBand(nextMode);
        if(wanted!==nextMode||mode!==nextMode||!images[1])return;
    }
    // These viewers start on a telescope plate. A deliberate 3D resume
    // must load the volume and shader before accepting an orbit camera.
    if(orbital&&!stateIsFlat&&!modelDraw){
        await toggleOrbit();
        if(!ready||!modelDraw||flat||mode!==nextMode)return;
    }
    apply();
}
function restoreTrailOnce(){
    if(deepTrailRead)return;
    deepTrailRead=true;
    const saved=window.DeepTrail?.read?.(viewerId);
    restoreTrail(saved?.data||saved||null);
}

function renderLabels(){
    const flight=body.dataset.flight;
    const orbiting=orbital&&!flat;
    $('scene-tag').textContent=mode===2?t('paired'):!engine3d&&ready?t('fallback'):flat?t(mode===1?'bandB':'bandA'):t('model');
    $('focus-title').textContent=t('title'+stop);
    $('focus-text').textContent=t('text'+stop);
    $('flight').querySelector('span').textContent=t(flight==='idle'?'play':flight==='running'?'pause':'resume');
    $('track').hidden=flight==='idle';
    if(orbital){
        $('photo-toggle').querySelector('path').setAttribute('d',flat?
            'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10':'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6');
    }
    $('photo-toggle').hidden=!engine3d&&ready;
    $('photo-toggle').querySelector('span').textContent=t(flat?'volume':'flat');
    $('photo-toggle').setAttribute('aria-pressed',String(flat));
    if(!orbital){
        $('pivot').hidden=flat||!ready;
        $('pivot').setAttribute('aria-pressed',String(pivot));
    }
    const tip=t(orbiting?'orbitTip':pivot?'pivotHint':'drag');
    document.querySelector('.tip').textContent=mode===2?t('slide'):tip;
    canvas.setAttribute('aria-label',tip);
    stops.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===stop)));
    buttons.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(!orbiting&&mode===i));
        b.setAttribute('aria-busy',String(i===wanted&&i!==mode));
        b.title=t(i===2?'slide':i===0?'bandA':'bandB');
    });
}
SiteLanguage.bind('lang-toggle',lang=>{
    $('home').href=returnHref(lang);
    $('home').setAttribute('aria-label',t(homeLabel));
    document.title=t('name')+(ring?' · M57':pillars?' · M16':cliffs?' · NGC 3324':' · M42');
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
    document.querySelectorAll('[data-label]').forEach(el=>{
        const label=t(el.dataset.label);
        el.setAttribute('aria-label',label);
        if(el.tagName==='BUTTON')el.title=label;
    });
    renderLabels();
});
function stopFlight(){
    runtime?.pause();
    tour=null;
    transition=null;
    if(body.dataset.flight!=='idle'){body.dataset.flight='idle';renderLabels()}
}
function pause(){
    runtime?.pause();
    if(body.dataset.flight==='running'){
        body.dataset.flight='paused';renderLabels();redraw();
    }
}
function viewBox(){
    const width=innerWidth, height=innerHeight;
    const full=Math.min(width,height/aspect);
    const base=Math.min(Math.max(width,height/aspect),width*(cliffs?1.68:1.54),height/aspect*1.52);
    // Show the tips in both Webb bands with identical framing.
    let cy=height*.5,space=height;
    if(orbital&&height>width&&width<=780){
        const top=$('bands').getBoundingClientRect().bottom;
        const bottom=document.querySelector('.notes').getBoundingClientRect().top;
        cy=(top+bottom)*.5;
        space=Math.max(height*.23,bottom-top-14);
    }
    // Keep a close-up at the same magnification when switching between a
    // plate, its registered partner and the inferred depth view. Ease back
    // to a fully fitted photo at 1x, including on narrow phones.
    const fit=flat?Math.min(1,Math.max(0,(state.zoom-1)*1.5)):1;
    const px=state.zoom*(orbital?Math.min(width,space/aspect):full+(base-full)*fit);
    return {width,height,px,aspect,cy,space};
}
function resetAt(index){
    if(orbital&&!flat){
        const [tx,ty,tz,zoom,yaw,pitch]=orbit[index];
        return {tx,ty,tz,zoom,yaw,pitch};
    }
    const to=pose(poses[index]);
    if(flat&&index===0){to.x=.5;to.y=.5}
    return to;
}
function applyMode(i){

    const wasFlat=flat;
    mode=i;
    flat=manualFlat||mode===2||!engine3d;
    body.dataset.flat=String(flat);
    body.dataset.band=String(mode);
    $('divider').hidden=mode!==2;
    if(flat){clearPivot();stopFlight()}
    if(orbital&&flat!==wasFlat){
        // The Webb field and the orbit model have independent coordinate
        // systems. Remember each camera until a different stop is selected.
        if(flat)lastOrbit=state;
        else lastPlate=state;
        transition=null;
        state=(flat?lastPlate:lastOrbit)||resetAt(stop);
    }else if(!orbital&&wasFlat!==flat&&state.zoom===1&&stop===0){
        // Fit the entire registered pair at 1x without discarding a
        // manually tilted overview when the observer returns to 3D.
        if(flat)lastOrbit=state;
        state=flat?resetAt(0):lastOrbit||resetAt(0);
    }
    renderLabels();redraw();
}
function limitTilt(){
    state.yaw=clamp(state.yaw,-.34,.34);
    state.pitch=clamp(state.pitch,-.24,.24);
}
function limitState(){
    state.zoom=clamp(state.zoom,1,7);
    const {width,height,px,aspect}=viewBox();
    const dx=Math.min(.5,width/(px*2)*.74),dy=Math.min(.5,height/(px*aspect*2)*.74);
    state.x=clamp(state.x,dx,1-dx);
    state.y=clamp(state.y,dy,1-dy);
    limitTilt();
}
function interpolate(a,b,t){
    const out={};
    for(const k of Object.keys(a))out[k]=a[k]+(b[k]-a[k])*t;
    out.zoom=a.zoom*(b.zoom/a.zoom)**t;
    return out;
}
const ease=t=>t*t*(3-2*t);
function clearPivot(){
    pivot=false;
    if($('notice').dataset.t!=='failure')$('notice').hidden=true;
}
function go(i){
    lastOrbit=lastPlate=null;
    clearPivot();
    stopFlight();
    stop=i;
    renderLabels();
    const to=resetAt(i);
    if(orbital&&!flat)state.yaw-=Math.round((state.yaw-to.yaw)/(2*Math.PI))*2*Math.PI;
    transition={from:state,to,start:performance.now()};
    redraw();
}
function flight(){
    if(body.dataset.flight==='running'){pause();return}
    if(!tour){
        lastOrbit=lastPlate=null;
        clearPivot();
        transition=null;
        elapsed=0;
        tour=[state,resetAt(1),resetAt(2),resetAt(3),resetAt(0)];
    }
    body.dataset.flight='running';
    last=performance.now();
    renderLabels();redraw();
}
function animate(now){
    frame=0;
    if(!ready||document.hidden){runtime?.pause();return}
    const dt=now-last;
    last=now;
    if(transition){
        const u=reduce.matches?1:clamp((now-transition.start)/1150,0,1);
        state=interpolate(transition.from,transition.to,ease(u));
        if(u===1)transition=null;
    }
    if(body.dataset.flight==='running'){
        elapsed+=clamp(dt,0,500);
        const pos=Math.min(4,elapsed/6200);
        const part=Math.min(3,Math.floor(pos));
        const u=pos-part;
        state=interpolate(tour[part],tour[part+1],ease(u));
        state.yaw+=Math.sin(u*Math.PI)*.09*(part%2?-1:1);
        $('track').firstElementChild.style.transform='scaleX('+pos/4+')';
        const index=(part+1)%4;
        if(stop!==index){stop=index;renderLabels()}
        if(pos===4)stopFlight();
    }
    const view=viewBox();
    const moving=!!transition||body.dataset.flight==='running';
    const fast=moving||dragging;
    if(moving&&dt>0&&(orbital||dt<500))quality=clamp(quality*(dt>70?.92:dt<30?1.05:1),.57,1.25);
    const budget=orbital&&!flat?(fast?490*quality:small?790:1150):
        fast&&engine3d&&!flat?750*quality:small?1000:1550;
    // Lower the cost during touch gestures. A settled Webb comparison
    // must retain its original resolution for inspecting fine filaments.
    const pixelRatioCap=small&&fast?1.35:2;
    const scale=Math.min(devicePixelRatio,pixelRatioCap,budget/Math.sqrt(innerWidth*innerHeight));
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(orbital&&flat){
        // The photo renderer has its origin at viewport centre. Align the
        // comparison handle and the optical centre inside the free space.
        const offset=(view.height*.5-view.cy)/(view.px*view.aspect);
        if(mode===2)$('divider').firstElementChild.style.top=view.cy+'px';
        draw({state:{...state,y:state.y+offset},view,flat,moving:fast,mode,divider});
    }else draw({state,view,flat,moving:fast,mode,divider});
    if(moving){runtime?.frame(now);redraw()}
    else runtime?.pause();
}
function redraw(){if(!frame&&ready)frame=requestAnimationFrame(animate)}
function interact(){
    clearTimeout(settle);dragging=true;
    settle=setTimeout(()=>{dragging=false;redraw()},170);
    redraw();
}
function zoom(factor,cx=innerWidth/2,cy=innerHeight/2){
    stopFlight();
    const {width,px,aspect,cy:centerY}=viewBox();
    if(orbital&&!flat){
        state.zoom=clamp(state.zoom*factor,.67,5);
        interact();return;
    }
    const next=clamp(state.zoom*factor,1,7);
    state.zoom=next;
    const shift=pivot?0:1/px-1/viewBox().px;
    state.x+=(cx-width/2)*shift;
    state.y+=(cy-centerY)*shift/aspect;
    limitState();interact();
}
let pinch=0;
const distance=()=>{
    const [a,b]=[...pointers.values()];
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
};
canvas.onpointerdown=e=>{
    if(!ready||e.button!==0||pointers.size>=2)return;
    stopFlight();
    if(pivot)$('notice').hidden=true;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2)pinch=distance();
};
canvas.onpointermove=e=>{
    const point=pointers.get(e.pointerId);
    if(!point)return;
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    point.x=e.clientX;point.y=e.clientY;
    if(pointers.size===2){
        const next=distance();
        const [a,b]=[...pointers.values()];
        zoom(next/pinch,(a.x+b.x)/2,(a.y+b.y)/2);
        pinch=next;
        return;
    }
    if(orbital&&!flat){
        turn(dx*5/innerWidth,dy*3/innerHeight);
        return;
    }
    if(pivot){
        state.yaw+=1.35*dx/innerWidth;state.pitch+=dy/innerHeight;
        limitTilt();interact();return;
    }
    const {px,aspect}=viewBox();
    state.x-=dx/px;state.y-=dy/(px*aspect);
    if(!flat){state.yaw+=1.35*dx/innerWidth;state.pitch+=dy/innerHeight}
    limitState();interact();
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0021),e.clientX,e.clientY);
},{passive:false});
function turn(yaw,pitch){
    state.yaw=(state.yaw+yaw)%(2*Math.PI);
    state.pitch=clamp(state.pitch+pitch,-1.46,1.46);
    interact();
}
function divide(u){
    divider=clamp(u,.05,.95);
    $('divider').style.left=divider*100+'%';
    $('divider').setAttribute('aria-valuenow',Math.round(divider*100));
    redraw();
}
const slider=$('divider');
slider.onpointerdown=e=>{slider.setPointerCapture(e.pointerId);divide(e.clientX/innerWidth)};
slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))divide(e.clientX/innerWidth)};
slider.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
        divide(e.key==='Home'?0:e.key==='End'?1:divider+(e.key==='ArrowRight'?.04:-.04));
        e.preventDefault();e.stopPropagation();
    }
};
window.addEventListener('resize',redraw);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else redraw()});
document.addEventListener('keydown',e=>{
    if(!ready||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){
        if(!orbital)manualFlat=false;
        wanted=mode===2?0:mode;applyMode(wanted);go(0);
    }
    else if(/^[1-4]$/.test(e.key))go(Number(e.key)-1);
    else if(e.key==='+'||e.key==='=')zoom(1.28);
    else if(e.key==='-')zoom(1/1.28);
    else if(e.key.startsWith('Arrow')){
        stopFlight();
        if(orbital&&!flat){
            turn(((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.14,
                ((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.12);
            e.preventDefault();return;
        }
        const dx=(e.key==='ArrowRight')-(e.key==='ArrowLeft');
        const dy=(e.key==='ArrowDown')-(e.key==='ArrowUp');
        if(pivot){
            state.yaw+=dx*.08;state.pitch+=dy*.06;
            limitTilt();interact();e.preventDefault();return;
        }
        state.x+=dx*.06/state.zoom;state.y+=dy*.06/state.zoom;
        limitState();interact();
    }else return;
    e.preventDefault();
});

// Coefficients [a,b,c,d,e,f] for x'=a*x+c*y+e, y'=b*x+d*y+f.
// Derived by matching stars in each pair of published fields.
// The NIRCam and MIRI releases share a pixel origin and scale.
// M57 also needs rotation, translation and a common crop. The affine
// coefficients below were fitted on the original 4097 and 1257 px JPEGs.
const primary=ring?[3910/4097,0,0,2990/4156,90/4097,500/4156]:[1,0,0,1,0,0];
const registration=ring?[.8716641,-.1375210,.0849962,.8255132,.0037026,.1659791]:pillars?[1931/1987,0,0,1,0,0]:cliffs?
    [1.0003065,.0000674,-.0000476,.9986403,.0002617,.0009993]:
    [.4173833,.0002474,.0004106,.3395591,.2913140,.3930142];
const aspect=ring?2990/3910:pillars?1817/1931:cliffs?2317/4000:1;
async function loadPlate(i){
    const img=new Image();
    img.src='textures/nurseries/'+files[i]+'.jpg';
    await img.decode();
    const transform=i===0?primary:registration;
    const plate=engine.register(img,aspect,transform,small?2048:3200);
    images[i]=plate;
    return plate;
}
async function changeBand(i){
    if(!ready)return;
    wanted=i;
    $('notice').hidden=true;
    if(i!==0&&!images[1]){
        renderLabels();
        try{
            if(!secondRequest)secondRequest=loadPlate(1);
            await secondRequest;
        }catch{
            secondRequest=null;
            if(i!==wanted)return;
            wanted=mode;
            renderLabels();
            $('notice').dataset.t='failure';
            $('notice').textContent=t('failure');
            $('notice').hidden=false;
            clearTimeout(noticeTimer);
            noticeTimer=setTimeout(()=>$('notice').hidden=true,4500);
            return;
        }
    }
    if(i===wanted){
        if(orbital)manualFlat=true;
        applyMode(i);
    }
}
buttons.forEach((button,i)=>button.onclick=()=>changeBand(i));
stops.forEach((button,i)=>button.onclick=()=>go(i));
$('plus').onclick=()=>zoom(1.34);
$('minus').onclick=()=>zoom(1/1.34);
$('reset').onclick=()=>{go(0);divide(.5)};
if(!orbital)$('pivot').onclick=()=>{
    stopFlight();
    pivot=!pivot;
    renderLabels();
    clearTimeout(noticeTimer);
    $('notice').dataset.t=pivot?'pivotHint':'drag';
    $('notice').textContent=t($('notice').dataset.t);
    $('notice').hidden=false;
    noticeTimer=setTimeout(()=>$('notice').hidden=true,2100);
};
$('flight').onclick=flight;
$('sources').onclick=()=>{pause();$('credits').showModal()};
$('retry').onclick=()=>location.reload();
$('photo-toggle').onclick=()=>{
    if(!ready)return;
    manualFlat=!flat;
    wanted=mode===2?0:mode;
    applyMode(wanted);
};

async function initialize(){
    buttons.forEach(b=>b.disabled=true);
    $('photo-toggle').disabled=true;
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,powerPreference:'low-power'});
    const field=!orbital&&gl&&typeof Worker!=='undefined'?
        Promise.resolve().then(()=>engine.buildField(cliffs,small)).catch(()=>null):null;
    try{
        await loadPlate(0);
    }catch{
        body.dataset.scene='error';
        $('message').dataset.t='failure';
        $('message').textContent=t('failure');
        $('retry').hidden=false;
        return;
    }
    workerField=await field;
    if(gl&&workerField){
        try{
            draw=engine.setup(gl,workerField,images);
            engine3d=true;
        }catch(e){console.warn(e.message)}
    }
    if(orbital){
        engine3d=!!(gl&&(ring||(window.DecompressionStream&&gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)>=328)));
        // Only compile the orbit shader and load any field on explicit request.
        const toggle=$('photo-toggle');
        toggleOrbit=async()=>{
            if(!ready||!engine3d||modelPending)return;
            if(!flat){manualFlat=true;wanted=mode;applyMode(mode);return}
            wanted=-1;
            if(!modelDraw){
                modelPending=true;toggle.setAttribute('aria-busy','true');
                try{
                    workerField=await CloudObject.load?.();
                    if(ready)modelDraw=CloudRenderer.setup(gl,workerField);
                }catch(e){
                    console.warn(e.message);
                    if(wanted===-1){
                        wanted=mode;
                        $('notice').dataset.t='modelFailure';
                        $('notice').textContent=t('modelFailure');
                        $('notice').hidden=false;
                        clearTimeout(noticeTimer);
                        noticeTimer=setTimeout(()=>$('notice').hidden=true,4500);
                    }
                    return;
                }finally{
                    toggle.removeAttribute('aria-busy');modelPending=false;
                }
            }
            if(wanted!==-1||!ready||!modelDraw)return;
            $('notice').hidden=true;
            manualFlat=false;
            wanted=mode===2?0:mode;
            applyMode(wanted);
        };
        toggle.onclick=toggleOrbit;
    }
    if(!engine3d||orbital){
        // WebGL cannot be reused for 2D drawing. Keep the same interactive
        // event target and place the flat canvas just behind it.
        const screen=document.createElement('canvas');
        screen.id='flat-space';
        screen.setAttribute('aria-hidden','true');
        screen.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
        canvas.after(screen);
        const ctx=screen.getContext('2d',{alpha:false});
        draw=settings=>{
            screen.hidden=!settings.flat;
            if(!settings.flat)return modelDraw(settings);
            if(screen.width!==canvas.width||screen.height!==canvas.height){
                screen.width=canvas.width;screen.height=canvas.height;
            }
            engine.drawPlates(ctx,images,settings);
        };
    }
    ready=true;
    body.dataset.render=engine3d?'volume':'photo';
    body.dataset.scene='ready';
    $('waiting').hidden=true;
    buttons.forEach(b=>b.disabled=false);
    $('photo-toggle').disabled=false;
    applyMode(0);
    restoreTrailOnce();
    canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();stopFlight();
        ready=false;body.dataset.scene='error';
        $('message').dataset.t='failure';
        $('message').textContent=t('failure');
        $('waiting').hidden=$('retry').hidden=false;
    });
    canvas.addEventListener('webglcontextrestored',()=>{
        if(orbital){
            if(modelDraw)modelDraw=CloudRenderer.setup(gl,workerField);
        }else{
            if(!engine3d)return;
            draw=engine.setup(gl,workerField,images);
        }
        body.dataset.scene='ready';
        $('waiting').hidden=true;ready=true;redraw();
    });
}
initialize();
})();
