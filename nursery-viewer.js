// Interactive star-forming regions. No scene or full-size image is loaded
// by the solar-system explorer. Band B is loaded only on explicit request.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const body=document.body;
const cliffs=body.dataset.target==='CosmicCliffs';
const files=cliffs?['weic2205a','carinanebula3']:['heic0601a','eso1006a'];
const labels=window.NurseryLabels;
const langKeys=['en','zh','pt','es'];
const t=key=>(labels[cliffs?'cliffs':'orion'][key]||labels[key])[langKeys.indexOf(SiteLanguage.read())];
const query=new URLSearchParams(location.search);
const gallery=query.get('from')==='gallery';
const fromGalaxy=query.get('from')==='galaxy';
const viewerId=body.dataset.target;
const returnHref=lang=>{
    if(!fromGalaxy)return gallery?'./?deep=1':'./';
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
  <a class="pill" id="home" href="${returnHref(SiteLanguage.read())}">${arrow}<span data-t="${homeLabel}"></span></a>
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
const poses=cliffs ? [
    [.5,.452,1,0,0], [.193,.342,2.77,-.215,.085],
    [.465,.428,2.06,.112,-.106], [.69,.644,2.63,.173,.077]
] : [
    [.432,.446,1,0,0], [.444,.449,3.32,.102,.042],
    [.273,.352,2.55,-.182,.053], [.321,.207,2.87,.148,-.058]
];
const pose=([x,y,zoom,yaw,pitch])=>({x,y,zoom,yaw,pitch});
let state=pose(poses[0]), stop=0, mode=0, wanted=0, divider=.5;
let flat=false,manualFlat=false,ready=false,engine3d=false;
let draw,workerField,frame=0,transition=null,tour=null,elapsed=0,last=0,settle=0,dragging=false;
let secondRequest,noticeTimer,quality=small?.75:1;
const pointers=new Map();

function renderLabels(){
    const flight=body.dataset.flight;
    $('scene-tag').textContent=mode===2?t('paired'):!engine3d&&ready?t('fallback'):flat?t(mode===1?'bandB':'bandA'):t('model');
    $('focus-title').textContent=t('title'+stop);
    $('focus-text').textContent=t('text'+stop);
    $('flight').querySelector('span').textContent=t(flight==='idle'?'play':flight==='running'?'pause':'resume');
    $('track').hidden=flight==='idle';
    $('photo-toggle').hidden=!engine3d&&ready;
    $('photo-toggle').querySelector('span').textContent=t(flat?'volume':'flat');
    $('photo-toggle').setAttribute('aria-pressed',String(flat));
    document.querySelector('.tip').textContent=mode===2?t('slide'):t('drag');
    stops.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===stop)));
    buttons.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(mode===i));
        b.setAttribute('aria-busy',String(i===wanted&&i!==mode));
        b.title=t(i===2?'slide':i===0?'bandA':'bandB');
    });
}
SiteLanguage.bind('lang-toggle',lang=>{
    $('home').href=returnHref(lang);
    document.title=t('name')+(cliffs?' · NGC 3324':' · M42');
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
    document.querySelectorAll('[data-label]').forEach(el=>{
        const label=t(el.dataset.label);
        el.setAttribute('aria-label',label);
        if(el.tagName==='BUTTON')el.title=label;
    });
    renderLabels();
});
function stopFlight(){
    tour=null;
    transition=null;
    if(body.dataset.flight!=='idle'){body.dataset.flight='idle';renderLabels()}
}
function pause(){
    if(body.dataset.flight==='running'){
        body.dataset.flight='paused';renderLabels();redraw();
    }
}
function viewBox(){
    const width=innerWidth, height=innerHeight;
    const aspect=cliffs?2317/4000:1;
    const full=Math.min(width,height/aspect);
    const base=Math.min(Math.max(width,height/aspect),width*(cliffs?1.68:1.54),height/aspect*1.52);
    const px=state.zoom*(flat&&mode!==2?full:base);
    return {width,height,px,aspect};
}
function resetAt(index){
    const to=pose(poses[index]);
    if(flat&&mode!==2&&index===0){to.x=.5;to.y=.5}
    return to;
}
function applyMode(i){

    mode=i;
    flat=manualFlat||mode===2||!engine3d;
    body.dataset.flat=String(flat);
    body.dataset.band=String(mode);
    $('divider').hidden=mode!==2;
    if(flat)stopFlight();
    if(state.zoom===1&&stop===0)state=resetAt(0);
    renderLabels();redraw();
}
function limitState(){
    state.zoom=clamp(state.zoom,1,7);
    const {width,height,px,aspect}=viewBox();
    const dx=Math.min(.5,width/(px*2)*.74),dy=Math.min(.5,height/(px*aspect*2)*.74);
    state.x=clamp(state.x,dx,1-dx);
    state.y=clamp(state.y,dy,1-dy);
    state.yaw=clamp(state.yaw,-.34,.34);
    state.pitch=clamp(state.pitch,-.24,.24);
}
function interpolate(a,b,t){
    const out={};
    for(const k of Object.keys(a))out[k]=a[k]+(b[k]-a[k])*t;
    out.zoom=a.zoom*(b.zoom/a.zoom)**t;
    return out;
}
const ease=t=>t*t*(3-2*t);
function go(i){
    stopFlight();
    stop=i;
    renderLabels();
    transition={from:state,to:resetAt(i),start:performance.now()};
    redraw();
}
function flight(){
    if(body.dataset.flight==='running'){pause();return}
    if(!tour){
        transition=null;
        elapsed=0;
        tour=[state,pose(poses[1]),pose(poses[2]),pose(poses[3]),pose(poses[0])];
    }
    body.dataset.flight='running';
    last=performance.now();
    renderLabels();redraw();
}
function animate(now){
    frame=0;
    if(!ready||document.hidden)return;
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
    if(moving&&dt>0&&dt<500)quality=clamp(quality*(dt>70?.92:dt<30?1.05:1),.57,1.25);
    const budget=fast&&engine3d&&!flat?750*quality:small?1000:1550;
    const scale=Math.min(devicePixelRatio,2,budget/Math.sqrt(innerWidth*innerHeight));
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    draw({state,view,flat,moving:fast,mode,divider});
    if(moving)redraw();
}
function redraw(){if(!frame&&ready)frame=requestAnimationFrame(animate)}
function interact(){
    clearTimeout(settle);dragging=true;
    settle=setTimeout(()=>{dragging=false;redraw()},170);
    redraw();
}
function zoom(factor,cx=innerWidth/2,cy=innerHeight/2){
    stopFlight();
    const {width,height,px,aspect}=viewBox();
    const next=clamp(state.zoom*factor,1,7);
    const shift=(1-state.zoom/next)/px;
    state.x+=(cx-width/2)*shift;
    state.y+=(cy-height/2)*shift/aspect;
    state.zoom=next;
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
    const {px,aspect}=viewBox();
    state.x-=dx/px;state.y-=dy/(px*aspect);
    if(!flat){state.yaw+=1.35*dx/innerWidth;state.pitch+=dy/innerHeight}
    limitState();interact();
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0021),e.clientX,e.clientY);
},{passive:false});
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
    if(e.key==='Escape'){manualFlat=false;wanted=mode===2?0:mode;applyMode(wanted);go(0)}
    else if(/^[1-4]$/.test(e.key))go(Number(e.key)-1);
    else if(e.key==='+'||e.key==='=')zoom(1.28);
    else if(e.key==='-')zoom(1/1.28);
    else if(e.key.startsWith('Arrow')){
        stopFlight();
        state.x+=((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*.06/state.zoom;
        state.y+=((e.key==='ArrowDown')-(e.key==='ArrowUp'))*.06/state.zoom;
        limitState();interact();
    }else return;
    e.preventDefault();
});

// Coefficients [a,b,c,d,e,f] for x'=a*x+c*y+e, y'=b*x+d*y+f.
// Derived by matching stars in each pair of published fields.
const registration=cliffs?
    [1.0003065,.0000674,-.0000476,.9986403,.0002617,.0009993]:
    [.4173833,.0002474,.0004106,.3395591,.2913140,.3930142];
const aspect=cliffs?2317/4000:1;
async function loadPlate(i){
    const img=new Image();
    img.src='textures/nurseries/'+files[i]+'.jpg';
    await img.decode();
    const transform=i===0?[1,0,0,1,0,0]:registration;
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
            $('notice').hidden=false;
            clearTimeout(noticeTimer);
            noticeTimer=setTimeout(()=>$('notice').hidden=true,4500);
            return;
        }
    }
    if(i===wanted)applyMode(i);
}
buttons.forEach((button,i)=>button.onclick=()=>changeBand(i));
stops.forEach((button,i)=>button.onclick=()=>go(i));
$('plus').onclick=()=>zoom(1.34);
$('minus').onclick=()=>zoom(1/1.34);
$('reset').onclick=()=>{go(0);divide(.5)};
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
    const field=gl&&typeof Worker!=='undefined'?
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
    if(!engine3d){
        // WebGL cannot be reused for 2D drawing. Keep the same interactive
        // event target and place the flat canvas just behind it.
        const screen=document.createElement('canvas');
        screen.id='flat-space';
        screen.setAttribute('aria-hidden','true');
        screen.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
        canvas.after(screen);
        const ctx=screen.getContext('2d',{alpha:false});
        draw=settings=>{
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
    canvas.addEventListener('webglcontextlost',e=>{
        e.preventDefault();stopFlight();
        ready=false;body.dataset.scene='error';
        $('message').dataset.t='failure';
        $('message').textContent=t('failure');
        $('waiting').hidden=$('retry').hidden=false;
    });
    canvas.addEventListener('webglcontextrestored',()=>{
        if(!engine3d)return;
        draw=engine.setup(gl,workerField,images);
        body.dataset.scene='ready';
        $('waiting').hidden=true;ready=true;redraw();
    });
}
initialize();
})();
