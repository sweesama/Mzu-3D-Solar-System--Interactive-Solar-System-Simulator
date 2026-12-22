import {createRenderer,loadVolume} from './flight-volume.js?v=2026122218';
import {pathFor,poseAt,axes,locator,extinction} from './cloud-path.js?v=2026122218';
import {translate} from './flight-words.js?v=2026122218';

const $=id=>document.getElementById(id);
const space=$('space'),rail=$('progress'),play=$('play'),dialog=$('reference');
const targets=['Homunculus','Orion','Rosette'];
const photos={
    Homunculus:['homunculus-eso1637a-wallpaper.jpg','eso1637a','ESO/G. Weigelt'],
    Orion:['orion-a-eso1701a.jpg','eso1701a','ESO/VISION survey'],
    Rosette:['rosette-potw1847a.jpg','potw1847a','ESO']
};
const url=new URL(location.href);
let id=targets.includes(url.searchParams.get('target'))?url.searchParams.get('target'):targets[0];
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
let progress=clamp(Number(url.searchParams.get('at'))/100||0);
let renderer,request,volume,route,pose,drawMap,frame,lastTime,settle;
let playing=false,free=false,state='loading',lang=SiteLanguage.read();
const t=key=>translate(key,lang);
const pointers=new Map(),keys=new Set(),buttons=new Map();
const touch=matchMedia('(pointer:coarse)');
const kind=()=>id==='Homunculus'?'shell':'dust';
const ready=()=>state==='ready'&&!dialog.open;
const stops=()=>kind()==='shell'?['overview','lobe1','waist','lobe2','far']:['overview','edge','peak','second','far'];
const label=(el,text)=>{
    el.title=text;
    el.setAttribute('aria-label',text);
};
function syncURL(){
    const next=new URL(location.href);
    next.searchParams.set('target',id);
    if(progress>0)next.searchParams.set('at',Math.round(progress*1000)/10);
    else next.searchParams.delete('at');
    history.replaceState(history.state,'',next);
}
function setState(value){
    state=value;
    document.body.dataset.state=value;
    $('status').querySelector('p').textContent=value==='ready'?'':t(value);
    space.tabIndex=value==='ready'?0:-1;
}
function renderReference(){
    const [file,source,credit]=photos[id];
    $('caption').textContent=$('observation').alt=t(id+'Cap');
    $('credit').textContent=credit;
    $('original').href=$('credit').href='https://www.eso.org/public/images/'+source+'/';
    $('basis').textContent=t(id+'Title')+' · '+t(kind());
    $('scope').textContent=t(kind()+'Info');
    const shell=kind()==='shell';
    $('study').href=shell?'https://svs.gsfc.nasa.gov/11568/':'https://arxiv.org/abs/2210.03615';
    $('study').textContent=shell?'Steffen et al. · NASA SVS ↗':'Dharmawardena et al. ↗';
    $('data').href=shell?'https://science.nasa.gov/3d-resources/eta-carinae-homunculus-nebula/':'https://zenodo.org/records/7061955';
    $('data').textContent=shell?'NASA · STL ↗':'Zenodo · FITS · CC BY 4.0 ↗';
    if(dialog.open)$('observation').src='models/cloud-flight/'+file;
}
function render(){
    document.title=t(id+'Title')+' · 3D Solar System';
    $('title').textContent=t(id+'Title');
    $('back').href='./?deep=1&lang='+lang;
    $('hint').textContent=t(touch.matches?'touch':'mouse');
    for(const el of document.querySelectorAll('[data-word]'))el.textContent=t(el.dataset.word);
    for(const el of document.querySelectorAll('[data-label]'))label(el,t(el.dataset.label));
    for(const el of document.querySelectorAll('nav button'))el.setAttribute('aria-pressed',el.dataset.id===id);
    for(const [i,el] of [...$('stops').children].entries()){
        el.textContent=t(stops()[i]);
        label(el,t(stops()[i])+' · '+t(kind()+i));
    }
    setState(state);
    renderReference();
    if(volume&&state==='ready'){
        $('method').textContent=t(kind())+(volume.scale?' · '+Math.round(volume.scale*2)+' pc':'');
        updateUI();
    }
}
function updateUI(){
    const action=playing?'pause':free?'rejoin':progress>0&&progress<1?'resume':'play';
    const step=Math.round(progress*4);
    if(play.dataset.action!==action||play.querySelector('span').textContent!==t(action)){
        play.dataset.action=action;
        label(play,t(action));
        play.querySelector('use').setAttribute('href',playing?'#pause-icon':'#play-icon');
        play.querySelector('span').textContent=t(action);
    }
    const value=Math.round(progress*1000);
    rail.value=value;
    rail.style.setProperty('--at',value/10+'%');
    rail.setAttribute('aria-valuetext',t(stops()[step])+' · '+value/10+'%');
    for(const [i,el] of [...$('stops').children].entries())
        el.setAttribute('aria-current',!free&&i===step?'step':'false');
    $('station').textContent=free?t('manual'):t(kind()+step);
    const sample=volume.kind==='dust'?extinction(volume,pose.eye):null;
    $('readout').textContent=volume.kind==='shell'?(free?t('manual'):t(stops()[step])):
        (sample===null?'—':'≈ '+sample.toLocaleString(SiteLanguage.tag(),{maximumSignificantDigits:3}))+' mag/pc';
    space.dataset.eye=pose.eye.map(n=>n.toFixed(5)).join(',');
}
function draw(moving=false){
    if(state!=='ready'||document.hidden)return;
    const camera=axes(pose);
    renderer.draw(camera,moving);
    drawMap(camera);
    updateUI();
}
let pendingPreview;
function preview(){
    clearTimeout(settle);
    pendingPreview??=requestAnimationFrame(()=>{pendingPreview=null;draw(true)});
    settle=setTimeout(()=>{if(!playing&&!keys.size&&!buttons.size)draw()},145);
}
function stopMotion(){
    playing=false;
    cancelAnimationFrame(frame);frame=null;
    cancelAnimationFrame(pendingPreview);pendingPreview=null;
    clearTimeout(settle);
    lastTime=0;
    keys.clear();buttons.clear();pointers.clear();
}
function seek(value,moving=false){
    if(!ready())return;
    stopMotion();
    free=false;
    progress=clamp(value);
    pose=poseAt(route,progress);
    if(moving)preview();
    else {draw();syncURL()}
}
function pause(){
    stopMotion();
    if(state==='ready'){draw();syncURL()}
}
async function load(){
    stopMotion();
    request?.abort();
    const {signal}=request=new AbortController();
    volume=null;
    setState('loading');
    render();
    try{
        if(!window.DecompressionStream)throw new Error('gzip unsupported');
        renderer??=createRenderer(space);
        const next=await loadVolume(id,signal);
        if(signal.aborted)return;
        renderer.upload(next,targets.indexOf(id));
        volume=next;
        route=pathFor(id,next);
        drawMap=locator($('map'),next,route);
        pose=poseAt(route,progress);
        free=false;
        setState('ready');
        render();
        draw();
    }catch(error){
        if(signal.aborted)return;
        console.warn(error.message);
        setState(renderer?'error':'unsupported');
    }
}
function move(f,r=0,u=0){
    const {forward,right}=axes(pose);
    const next=pose.eye.map((p,i)=>p+f*forward[i]+r*right[i]+(i===1?u:0));
    const scale=Math.max(1,Math.hypot(...next)/3.3);
    pose.eye=next.map(v=>v/scale);
}
function steer(dx,dy){
    pose.yaw+=dx;
    pose.pitch=clamp(pose.pitch+dy,-1.53,1.53);
}
function detach(){
    if(playing){playing=false;syncURL()}
    free=true;
}
function advance(now){
    frame=null;
    if(!ready()||document.hidden)return;
    if(lastTime)renderer.pace(now-lastTime);
    const dt=lastTime?Math.min((now-lastTime)/1000,.12):0;
    lastTime=now;
    if(playing){
        progress=clamp(progress+dt/32);
        pose=poseAt(route,progress);
        if(progress>=1){pause();return}
    }else if(buttons.size||keys.size){
        const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
        const thrust=[...buttons.values()].reduce((sum,b)=>sum+b.sign,0);
        move((axis('w','s')+thrust)*dt*.52,axis('d','a')*dt*.43,axis('e','q')*dt*.43);
        steer(axis('arrowright','arrowleft')*dt*1.2,axis('arrowup','arrowdown')*dt);
    }else{lastTime=0;draw();return}
    draw(true);
    frame=requestAnimationFrame(advance);
}
function start(){
    clearTimeout(settle);
    if(!frame){lastTime=0;frame=requestAnimationFrame(advance)}
}
play.onclick=()=>{
    if(playing){pause();return}
    if(free){seek(progress);return}
    if(progress>=1)seek(0);
    playing=true;
    updateUI();
    start();
};
$('reset').onclick=()=>seek(0);
rail.oninput=()=>seek(rail.valueAsNumber/1000,true);
rail.onchange=()=>seek(rail.valueAsNumber/1000);
for(let i=0;i<=4;i++){
    const button=document.createElement('button');
    button.style.left=i*25+'%';
    button.onclick=()=>seek(i/4);
    $('stops').append(button);
}
for(const tab of document.querySelectorAll('nav button')){
    tab.onclick=()=>{
        if(tab.dataset.id===id)return;
        id=tab.dataset.id;
        progress=0;
        syncURL();
        load();
    };
}
$('photo').onclick=()=>{pause();dialog.showModal();renderReference()};
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>$('observation').removeAttribute('src');
$('retry').onclick=()=>state==='unsupported'?location.reload():load();

function pinchGap(){
    const [a,b]=pointers.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
}
space.onpointerdown=e=>{
    if(!ready()||e.button!==0||pointers.size>=2)return;
    space.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
space.onpointermove=e=>{
    const old=pointers.get(e.pointerId);
    if(!old||!ready())return;
    const gap=pointers.size===2?pinchGap():0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    detach();
    if(gap)move((pinchGap()-gap)*.003);
    else steer((old.x-e.clientX)*.004,(e.clientY-old.y)*.004);
    preview();
};
space.onlostpointercapture=e=>pointers.delete(e.pointerId);
space.addEventListener('wheel',e=>{
    if(!ready()||e.ctrlKey)return;
    e.preventDefault();
    detach();
    move(clamp(-e.deltaY*(e.deltaMode ? .02 : .00095),-.16,.16));
    preview();
},{passive:false});
for(const control of [$('forward'),$('reverse')]){
    const sign=control.id==='forward'?1:-1;
    control.onpointerdown=e=>{
        if(!ready()||e.button!==0)return;
        control.setPointerCapture(e.pointerId);
        detach();
        buttons.set(e.pointerId,{sign});
        move(sign*.04);
        start();
    };
    control.onlostpointercapture=e=>buttons.delete(e.pointerId);
    control.onclick=e=>{
        if(e.detail===0&&ready()){detach();move(sign*.08);draw()}
    };
}
window.addEventListener('keydown',e=>{
    if(!ready()||e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(e.target===rail&&key.startsWith('arrow'))return;
    if(!['w','s','a','d','q','e','arrowup','arrowdown','arrowleft','arrowright'].includes(key))return;
    e.preventDefault();
    if(e.repeat)return;
    detach();
    keys.add(key);
    start();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>document.hidden?pause():draw());
window.addEventListener('resize',()=>draw(playing));
space.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    stopMotion();
    request?.abort();
    renderer=null;
    setState('unsupported');
});
space.addEventListener('webglcontextrestored',load);
SiteLanguage.bind('lang-toggle',next=>{lang=next;render()});
load();
