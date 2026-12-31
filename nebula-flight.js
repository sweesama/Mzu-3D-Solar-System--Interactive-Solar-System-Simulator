import {createRenderer,loadVolume} from './flight-volume.js?v=2026122219';
import {pathFor,poseAt,axes,locator,extinction,orbit} from './cloud-path.js?v=2026122219';
import {translate} from './flight-words.js?v=2026122321';

const $=id=>document.getElementById(id);
const space=$('space'),rail=$('progress'),play=$('play'),dialog=$('reference');
const runtime=window.SiteAnalytics?.monitor?.('nebula_flight');
const url=new URL(location.href);
const remnants=['G292','E0102'];
const remnant=remnants.includes(url.searchParams.get('target'));
const targets=remnant?remnants:['Homunculus','Orion','Rosette'];
$('cloud-nav').hidden=remnant;
document.body.classList.toggle('remnant',remnant);
$('remnant-nav').hidden=!remnant;
$('slice').hidden=!remnant;
$('eso-terms').hidden=remnant;
$('model-credit').hidden=!remnant;
const photos={
    Homunculus:['homunculus-eso1637a-wallpaper.jpg','eso1637a','ESO/G. Weigelt'],
    Orion:['orion-a-eso1701a.jpg','eso1701a','ESO/VISION survey'],
    Rosette:['rosette-potw1847a.jpg','potw1847a','ESO'],
    E0102:['e0102_xray.jpg','2018/e0102','NASA/CXC/ESO/F.Vogt et al.'],
    G292:['g292_xray.jpg','2007/g292','NASA/CXC/Penn State/S.Park et al.']
};
let id=targets.includes(url.searchParams.get('target'))?url.searchParams.get('target'):targets[0];
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
// Limit the cut to the sampled far side of each reconstruction.
const cutLimit=id==='E0102'?78:92;
$('section').max=cutLimit;
let section=remnant?clamp(Number(url.searchParams.get('cut'))/100||0,0,cutLimit/100):0;
let progress=clamp(Number(url.searchParams.get('at'))/100||0);
let renderer,request,volume,route,pose,drawMap,frame,lastTime,settle;
let playing=false,free=false,state='loading',lang=SiteLanguage.read();
const t=key=>translate(key,lang);
const pointers=new Map(),keys=new Set(),buttons=new Map();
const touch=matchMedia('(pointer:coarse)');
const kind=()=>remnant?id:id==='Homunculus'?'shell':'dust';
const ready=()=>state==='ready'&&!dialog.open;
const stops=()=>remnant?['overview','rim','inside','reverseView','far']:kind()==='shell'?['overview','lobe1','waist','lobe2','far']:['overview','edge','peak','second','far'];
const label=(el,text)=>{
    el.title=text;
    el.setAttribute('aria-label',text);
};
function syncURL(){
    const next=new URL(location.href);
    next.searchParams.set('target',id);
    if(progress>0)next.searchParams.set('at',Math.round(progress*1000)/10);
    else next.searchParams.delete('at');
    if(section)next.searchParams.set('cut',Math.round(section*100));
    else next.searchParams.delete('cut');
    history.replaceState(history.state,'',next);
    // Browsers may snapshot history before pagehide on a reload. Keep the
    // camera and the public rail/cut parameters on the same revision.
    if(state==='ready')window.DeepTrail?.save();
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
    $('original').href=$('credit').href=remnant?'https://chandra.harvard.edu/photo/'+source+'/more.html':'https://www.eso.org/public/images/'+source+'/';
    $('basis').textContent=t(id+'Title')+' · '+t(kind());
    $('scope').textContent=t(kind()+'Info');
    const shell=kind()==='shell';
    $('study').href=shell?'https://svs.gsfc.nasa.gov/11568/':'https://arxiv.org/abs/2210.03615';
    $('study').textContent=shell?'Steffen et al. · NASA SVS ↗':'Dharmawardena et al. ↗';
    $('data').href=shell?'https://science.nasa.gov/3d-resources/eta-carinae-homunculus-nebula/':'https://zenodo.org/records/7061955';
    $('data').textContent=shell?'NASA · STL ↗':'Zenodo · FITS · CC BY 4.0 ↗';
    if(id==='G292'){
        $('model-credit').textContent='INAF-Osservatorio Astronomico di Palermo / S. Orlando · NASA/CXC/SAO/A. Jubett & N. Wolk';
        $('study').href='https://chandra.si.edu/deadstar/g292.html';
        $('study').textContent='Chandra · G292 ↗';
        $('data').href='https://science.nasa.gov/3d-resources/g292-01-8-supernova-remnant/';
        $('data').textContent='NASA 3D ↗';
    }
    $('headers').hidden=$('terms').hidden=id!=='E0102';
    if(id==='E0102'){
        $('model-credit').textContent='© ESO · MUSE-DEEP · 297.D-5058(A) · 3D Solar System';
        $('study').href='https://doi.org/10.18727/archive/42';
        $('study').textContent='ESO · MUSE-DEEP ↗';
        $('data').href='https://archive.eso.org/dataset/ADP.2017-06-19T13:08:47.981';
        $('data').textContent='ADP.2017-06-19T13:08:47.981 ↗';
    }
    if(dialog.open)$('observation').src=(remnant?'models/remnants/':'models/cloud-flight/')+file;
}
function render(){
    $('reference-link').textContent=SiteLanguage.phrase(["Sources & credits","来源与致谢","Fontes e créditos","Fuentes y créditos","Nguồn và ghi công","Sources et crédits"])+' ↗';
    $('reference-link').href='sources.html?from=atlas#'+(['Orion','Rosette'].includes(id)?'dust':id.toLowerCase());
    document.title=t(id+'Title')+' · 3D Solar System';
    $('title').textContent=t(id+'Title');
    $('back').href='./?deep=1&lang='+lang+'&group='+(remnant?'remnants':'clouds');
    $('hint').textContent=t(remnant?(touch.matches?'meshTouch':'meshMouse'):(touch.matches?'touch':'mouse'));
    if(remnant){
        updateSlice();
        for(const link of $('remnant-nav').children){
            const target=link.dataset.target;
            link.setAttribute('aria-current',target===id?'page':'false');
            const query=new URLSearchParams({target,lang,from:'gallery'});
            for(const key of ['from','via','stop','photo','pair']){
                if(url.searchParams.has(key))query.set(key,url.searchParams.get(key));
            }
            link.href='nebula-flight.html?'+query;
        }
    }
    for(const el of document.querySelectorAll('[data-word]'))el.textContent=t(el.dataset.word);
    for(const el of document.querySelectorAll('[data-label]'))label(el,t(el.dataset.label));
    FlightLinks.refresh(id);
    for(const el of document.querySelectorAll('nav button'))el.setAttribute('aria-pressed',el.dataset.id===id);
    for(const [i,el] of [...$('stops').children].entries()){
        el.textContent=t(stops()[i]);
        label(el,t(stops()[i])+' · '+t(kind()+i));
    }
    setState(state);
    renderReference();
    if(volume&&state==='ready'){
        $('method').textContent=t(kind())+(volume.kind==='dust'?' · '+Math.round(volume.scale*2)+' pc':'');
        updateUI();
    }
}
let lastStep='',lastReading='',lastLanguage,numberFormat;
function updateUI(){
    const action=playing?'pause':free?'rejoin':progress>0&&progress<1?'resume':'play';
    const step=Math.round(progress*4);
    if(play.dataset.action!==action||play.querySelector('span').textContent!==t(action)){
        play.dataset.action=action;
        label(play,t(action));
        play.querySelector('use').setAttribute('href',playing?'#pause-icon':'#play-icon');
        play.querySelector('span').textContent=t(action);
    }
    if(!free&&progress>=.4&&progress<=.6)FlightLinks.once('inside');
    if(!free&&progress===1)FlightLinks.once('end');
    const value=Math.round(progress*1000);
    rail.value=value;
    rail.style.setProperty('--at',value/10+'%');
    rail.setAttribute('aria-valuetext',t(stops()[step])+' · '+value/10+'%');
    const stamp=id+lang+step+free;
    if(stamp!==lastStep){
        lastStep=stamp;
        for(const [i,el] of [...$('stops').children].entries())
            el.setAttribute('aria-current',!free&&i===step?'step':'false');
        $('station').textContent=free?t('manual'):t(kind()+step);
    }
    if(lastLanguage!==lang){
        lastLanguage=lang;
        numberFormat=new Intl.NumberFormat(SiteLanguage.tag(),{maximumSignificantDigits:3});
    }
    const sample=volume.kind==='dust'?extinction(volume,pose.eye):null;
    const reading=volume.kind!=='dust'?(free?t('manual'):t(stops()[step])):
        (sample===null?'—':'≈ '+numberFormat.format(sample))+' mag/pc';
    if(reading!==lastReading)$('readout').textContent=lastReading=reading;
    space.dataset.eye=pose.eye.map(n=>n.toFixed(5)).join(',');
}
function draw(moving=false){
    if(state!=='ready'||document.hidden||dialog.open){runtime?.pause();return}
    const camera=axes(pose);
    renderer.draw(camera,moving,section);
    if(window.frameElement?.hasAttribute('data-deep-host')){
        const edge=Math.hypot(...pose.eye)>=2.17?'1':'0';
        if(document.body.dataset.outer!==edge)document.body.dataset.outer=edge;
    }
    drawMap(camera,section);
    updateUI();
}
let pendingPreview;
function preview(){
    clearTimeout(settle);
    pendingPreview??=requestAnimationFrame(()=>{pendingPreview=null;draw(true)});
    settle=setTimeout(()=>{if(!playing&&!keys.size&&!buttons.size)draw()},145);
}
function stopMotion(){
    FlightLinks.stopArrival();
    runtime?.pause();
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
    FlightLinks.once('interact');
    progress=clamp(value);
    pose=poseAt(route,progress);
    if(moving)preview();
    else {draw();syncURL()}
}
function pause(){
    stopMotion();
    if(state==='ready'){draw();syncURL()}
}
let trailBound=false;
const priorViews=new Map();
const view=()=>({progress,section,free,pose});
async function load(){
    stopMotion();
    request?.abort();
    const {signal}=request=new AbortController();
    volume=null;
    setState('loading');
    render();
    try{
        if(!window.DecompressionStream)throw new Error('gzip unsupported');
        const surface=id==='G292'?await import('./remnant-surface.js?v=2026122219'):null;
        if(signal.aborted)return;
        renderer??=surface?surface.createSurface(space):createRenderer(space);
        const next=await (surface?surface.loadSurface:loadVolume)(id,signal);
        if(signal.aborted)return;
        renderer.upload(next,id==='E0102'?3:targets.indexOf(id));
        volume=next;
        route=pathFor(id,next);
        drawMap=locator($('map'),next,route);
        const saved=priorViews.get(id) || (!trailBound && window.DeepTrail?.read(id));
        if(saved && Number.isFinite(saved.progress)){
            progress=clamp(saved.progress);
            section=remnant&&Number.isFinite(saved.section)?clamp(saved.section,0,cutLimit/100):0;
        }
        pose=poseAt(route,progress);
        free=false;
        const prev=saved?.pose;
        if(saved?.free && Array.isArray(prev?.eye) && prev.eye.length===3 &&
            prev.eye.every(Number.isFinite) && Math.hypot(...prev.eye)<=3.301 &&
            Number.isFinite(prev.yaw)&&Number.isFinite(prev.pitch)){
            pose={eye:prev.eye.slice(),yaw:prev.yaw,pitch:clamp(prev.pitch,-1.53,1.53)};
            free=true;
        }
        const first=!trailBound;
        if(!trailBound){
            window.DeepTrail?.watch(()=>state==='ready'?{id,data:view()}:null);
            trailBound=true;
        }
        if(saved)syncURL();
        setState('ready');
        FlightLinks.once('ready');
        render();
        draw();
        if(first)FlightLinks.arrive(saved,(value,moving)=>{
            progress=value;
            pose=poseAt(route,value);
            draw(moving);
            if(!moving)syncURL();
        });
    }catch(error){
        if(signal.aborted)return;
        console.warn(error.message);
        setState(renderer?'error':'unsupported');
        FlightLinks.once('error');
    }
}
function move(f,r=0,u=0){
    const {forward,right}=axes(pose);
    const next=pose.eye.map((p,i)=>p+f*forward[i]+r*right[i]+(i===1?u:0));
    const scale=Math.max(1,Math.hypot(...next)/3.3);
    pose.eye=next.map(v=>v/scale);
}
function steer(dx,dy){
    const before=remnant&&Math.hypot(...pose.eye)>1.35?axes(pose):null;
    pose.yaw+=dx;
    pose.pitch=clamp(pose.pitch+dy,-1.53,1.53);
    if(before)orbit(pose,before);
}
function detach(){
    if(playing){playing=false;syncURL()}
    FlightLinks.once('interact');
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
    }else{lastTime=0;runtime?.pause();draw();return}
    draw(true);
    runtime?.frame(now);
    frame=requestAnimationFrame(advance);
}
function start(){
    clearTimeout(settle);
    if(!frame){lastTime=0;frame=requestAnimationFrame(advance)}
}
play.onclick=()=>{
    if(playing){pause();return}
    FlightLinks.once('interact');
    if(free){seek(progress);return}
    if(progress>=1)seek(0);
    playing=true;
    updateUI();
    start();
};
function updateSlice(){
    const pct=Math.round(section*100);
    $('section').value=pct;
    $('section').style.setProperty('--at',pct/cutLimit*100+'%');
    $('depth').textContent=pct+'%';
    $('halve').textContent=t(section?'restore':'halve');
}
function slice(value,moving=false){
    if(!ready())return;
    stopMotion();
    FlightLinks.once('cut');
    section=value;
    updateSlice();
    if(moving)preview();
    else{draw();syncURL()}
}
$('section').oninput=e=>slice(e.target.valueAsNumber/100,true);
$('section').onchange=e=>slice(e.target.valueAsNumber/100);
$('halve').onclick=()=>slice(section?0:.5);
$('reset').onclick=()=>{section=0;if(remnant)updateSlice();seek(0)};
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
        if(state==='ready'){
            priorViews.set(id,view());
            window.DeepTrail?.save();
        }
        id=tab.dataset.id;
        progress=section=0;
        syncURL();
        load();
    };
}
$('photo').onclick=()=>{FlightLinks.once('reference');pause();dialog.showModal();renderReference()};
$('share-flight').addEventListener('click',pause,true);
$('close').onclick=()=>dialog.close();
dialog.onclose=()=>{$('observation').removeAttribute('src');draw()};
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
    if((e.target===rail||e.target===$('section'))&&key.startsWith('arrow'))return;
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
