(() => {
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('space'),map=$('map'),body=document.body,dialog=$('reference');
const runtime=window.SiteAnalytics?.monitor?.('cluster');
const params=new URLSearchParams(location.search),ids=['Hyades','Pleiades'];
const target=ids.includes(params.get('target'))?params.get('target'):'Pleiades';
const lang=()=>SiteLanguage.read();
const tr=(key,...values)=>{
    const word=ClusterWords[key][['en','zh','pt','es'].indexOf(lang())] ?? SiteLanguage.t(ClusterWords[key][0]);
    return values.reduce((s,v,i)=>s.replaceAll('{'+i+'}',String(v)),word);
};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rail=$('progress'),play=$('play');
let data,renderer,selected=-1,drag,frame,last=0,thrust=0,flight='idle';
// Camera motion is measured in seconds, independent of OS key repeat.
// Multiple physical keys can control one direction, including the arrows.
const held=new Set();
const movementKeys=new Set(['w','s','a','d','q','e','arrowup','arrowdown','arrowleft','arrowright']);
let yawRate=0,pitchRate=0,keyThrust=0;
function updateAxes(){
    const down=(key,arrow)=>Number(held.has(key)||held.has(arrow));
    keyThrust=down('w','arrowup')-down('s','arrowdown');
    yawRate=(down('a','arrowleft')-down('d','arrowright'))*1.7;
    pitchRate=(down('q')-down('e'))*1.4;
}
function stopMoving(){
    held.clear();
    yawRate=pitchRate=keyThrust=thrust=last=0;
}
function move(dt){
    const distance=(thrust||keyThrust)*dt*.00072;
    const turn=yawRate*dt/1000,tilt=pitchRate*dt/1000;
    // Use the midpoint heading when turning and moving at the same time.
    camera.yaw+=turn/2;
    camera.pitch=clamp(camera.pitch+tilt/2,-1.48,1.48);
    if(distance)forward(distance);
    camera.yaw+=turn/2;
    camera.pitch=clamp(camera.pitch+tilt/2,-1.48,1.48);
}
function changeKey(key,pressed){
    const now=performance.now();
    if(flight==='free'&&last)move(clamp(now-last,0,100));
    last=now;
    if(pressed)held.add(key);
    else held.delete(key);
    updateAxes();
    free();
}
let progress=clamp((Number(params.get('at'))||0)/100,0,1);
let formatter;
const format=value=>formatter.format(value);
const stopButtons=[];
const stops=[
    ['approach',0, [0,.08,-2.02],0,-.035],
    ['edge',.25, [.18,-.16,-1.03],-.16,.14],
    ['core',.50, [-.22,.08,-.4],.49,-.13],
    ['center',.75, [.02,-.03,.04],1.40,.16],
    ['exit',1, [.52,.31,1.75],3.43,-.17]
];
// In the catalogue +Z points away from the Sun. Start on the near side.
// A common scale factor on all three axes preserves line-of-sight depth.
function pose(value){
    const i=Math.min(3,Math.floor(value*4)),a=stops[i],b=stops[i+1];
    const t=(value-a[1])/(b[1]-a[1]);
    const mix=(x,y)=>x+(y-x)*t*t*(3-2*t);
    return {pos:a[2].map((v,j)=>mix(v,b[2][j])),yaw:mix(a[3],b[3]),pitch:mix(a[4],b[4])};
}
let camera=pose(progress);
function label(el,text){
    el.title=text;
    el.setAttribute('aria-label',text);
}
function renderText(){
    $('reference-link').textContent=SiteLanguage.phrase(["Sources & credits","来源与致谢","Fontes e créditos","Fuentes y créditos","Nguồn và ghi công","Sources et crédits"])+' ↗';
    formatter=new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:1});
    const back=$('back');
    back.querySelector('.back-label').textContent=tr('back');
    back.href='./?deep=1&lang='+lang()+'&group=clusters';
    if(params.get('from')==='galaxy'){
        back.href='nearby-stars.html?view=galaxy&stop='+encodeURIComponent(params.get('stop')||'sun')+'&lang='+lang()+'&from=gallery';
    }
    for(const el of document.querySelectorAll('[data-label]'))label(el,tr(el.dataset.label));
    for(const el of document.querySelectorAll('[data-word]'))el.textContent=tr(el.dataset.word);
    for(const button of document.querySelectorAll('#cluster-nav button')){
        button.textContent=tr(button.dataset.cluster);
        button.setAttribute('aria-pressed',String(button.dataset.cluster===target));
    }
    $('title').textContent=tr(target);
    document.title=tr(target)+' · Gaia DR3 · '+SiteLanguage.t('3D Solar System');
    $('reference-heading').textContent=tr('about');
    for(const key of ['intro','method','limits'])$('reference-'+key).textContent=tr(key);
    $('gaia-link').textContent=tr('dataLink');
    $('status').querySelector('p').textContent=tr(body.dataset.state==='error'?'error':'loading');
    $('retry').textContent=tr('retry');
    for(const [i,el] of stopButtons.entries()){
        el.textContent=tr(stops[i][0]);
        label(el,el.textContent);
    }
    FlightLinks.refresh(target);
    if(!data)return;
    $('method').textContent='Gaia DR3  ·  '+tr('taurus');
    $('hint').textContent=tr('guideHint');
    $('station').textContent=data.stars.length+' '+tr('candidates');
    $('readout').textContent=tr('median',format(data.median));
    $('reference-range').textContent=tr('envelope',...data.range.map(format));
    if(selected>=0)showDetail(renderer.points()[selected]);
    playback(flight);
    updateRail();
    requestDraw();
}
function playback(next){
    flight=next;
    body.dataset.flight=flight;
    const action=flight==='running'?'pause':flight==='paused'?'resume':'guided';
    label(play,tr(action));
    play.querySelector('span').textContent=tr(action);
    play.querySelector('use').setAttribute('href',flight==='running'?'#pause-icon':'#play-icon');
}
function updateRail(){
    const value=Math.round(progress*1000);
    rail.value=value;
    rail.style.setProperty('--at',value/10+'%');
    body.dataset.progress=String(value);
    rail.setAttribute('aria-valuetext',Math.round(progress*100)+'%');
    const active=Math.round(progress*4);
    for(const [i,el] of stopButtons.entries()){
        const desired=i===active?'step':'false';
        if(el.getAttribute('aria-current')!==desired)el.setAttribute('aria-current',desired);
    }
}
function seek(value){
    if(!data)return;
    stopMoving();
    playback('idle');
    progress=clamp(value,0,1);
    camera=pose(progress);
    clearSelection();
    updateRail();
}
function clearSelection(){
    selected=-1;
    $('detail').hidden=true;
    requestDraw();
}
function showDetail(star){
    $('detail').hidden=false;
    $('star-name').textContent='DR3 '+star.id;
    $('star-mag').textContent=star.mag.toFixed(2);
    $('star-distance').textContent=star.distance.toFixed(2)+' pc';
    $('star-parallax').textContent=star.parallax.toFixed(3)+' mas';
    $('star-note').textContent=tr('confidence',Math.round(star.membership*100));
}
function selectAt(event){
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    let best=null,dist=event.pointerType==='touch'?22:13;
    for(const star of renderer.points()){
        const q=renderer.project(star.p);
        if(!q)continue;
        const d=Math.hypot(q.x-x,q.y-y);
        if(d<dist){dist=d;best=star}
    }
    if(!best)return clearSelection();
    if(flight==='running')playback('paused');
    selected=best.index;
    showDetail(best);
    FlightLinks.once('select');
    requestDraw();
}
// A fixed top-down inset (east vs. depth) shows forward motion even
// during a head-on approach. The wedge indicates the camera direction.
function drawMap(){
    if(!map.offsetWidth)return;
    const ctx=map.getContext('2d'),w=map.width,h=map.height;
    const s=h*.21;
    ctx.clearRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);
    ctx.strokeStyle='#5779aa61';ctx.lineWidth=2;
    for(const radius of [s*.5,s,s*1.5,s*2]){
        ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.stroke();
    }
    for(const {p,index} of renderer.points()){
        ctx.fillStyle=index===selected?'#ffce75':'#b5d6ffad';
        const r=index===selected?8:3;
        ctx.fillRect(-p[0]*s-r/2,-p[2]*s-r/2,r,r);
    }
    ctx.translate(clamp(-camera.pos[0]*s,9-w/2,w/2-9),clamp(-camera.pos[2]*s,9-h/2,h/2-9));
    ctx.rotate(-camera.yaw);
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,s*.92,-2.16,-.98);ctx.closePath();
    ctx.fillStyle='#ffdb8655';ctx.fill();
    ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fillStyle='#ffda90';ctx.fill();
    ctx.restore();
}
function requestDraw(){
    if(frame||!data||document.hidden||dialog.open)return;
    frame=requestAnimationFrame(draw);
}
function pause(){
    runtime?.pause();
    if(flight==='running')playback('paused');
    stopMoving();
    drag=null;
    last=0;
}
function forward(distance){
    const {yaw,pitch,pos}=camera;
    const axis=[Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)];
    camera.pos=pos.map((v,i)=>clamp(v+axis[i]*distance,-8,8));
}
function draw(now){
    frame=null;
    if(document.hidden||dialog.open||body.dataset.state!=='ready'){runtime?.pause();return}
    const dt=last?clamp(now-last,0,100):0;
    last=Math.max(now,last);
    if(flight==='running'){
        progress=Math.min(progress+dt/21500,1);
        camera=pose(progress);
        if(progress===1)playback('idle');
        updateRail();
    }else if(flight==='free')move(dt);
    renderer.draw({camera,selectedIndex:selected});
    if(window.frameElement?.hasAttribute('data-deep-host')){
        const edge=Math.hypot(...camera.pos)>=2.015?'1':'0';
        if(document.body.dataset.outer!==edge)document.body.dataset.outer=edge;
    }
    drawMap();
    const moving=flight==='running'||thrust||keyThrust||yawRate||pitchRate;
    if(moving){runtime?.frame(now);requestDraw()}
    else {runtime?.pause();last=0}
}
function toggle(){
    if(!data)return;
    if(flight==='running'){pause();return}
    if(progress>=1)seek(0);
    clearSelection();
    stopMoving();
    playback('running');
    last=performance.now();
    FlightLinks.once('interact');
    requestDraw();
}
function free(){
    if(flight!=='free')playback('free');
    FlightLinks.once('interact');
    requestDraw();
}
for(const [key,at] of stops){
    const el=document.createElement('button');
    el.type='button';
    el.style.left=at*100+'%';
    el.onclick=()=>seek(at);
    $('stops').append(el);
    stopButtons.push(el);
}
rail.oninput=()=>seek(rail.valueAsNumber/1000);
play.onclick=toggle;
$('reset').onclick=()=>seek(0);
$('detail-close').onclick=clearSelection;
$('about').onclick=()=>{pause();dialog.showModal()};
$('close-reference').onclick=()=>dialog.close();
dialog.onclose=requestDraw;
$('share-flight').addEventListener('click',pause,true);
for(const button of document.querySelectorAll('#cluster-nav button')){
    button.onclick=()=>{
        if(button.dataset.cluster===target)return;
        const url=new URL(location.href);
        url.searchParams.set('target',button.dataset.cluster);
        url.searchParams.set('lang',lang());
        url.searchParams.delete('at');
        location.assign(url);
    };
}
canvas.onpointerdown=event=>{
    if(!data||drag||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:camera.yaw,pitch:camera.pitch,moved:false};
    canvas.setPointerCapture(event.pointerId);
};
canvas.onpointermove=event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
    if(!drag.moved)return;
    camera.yaw=drag.yaw+dx*.005;
    camera.pitch=clamp(drag.pitch+dy*.005,-1.48,1.48);
    free();
};
canvas.onpointerup=event=>{
    if(event.pointerId!==drag?.id)return;
    if(!drag.moved)selectAt(event);
    drag=null;
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===drag?.id)drag=null};
canvas.addEventListener('wheel',event=>{
    if(!data||event.ctrlKey)return;
    event.preventDefault();
    forward(clamp(-event.deltaY*.001,-.15,.15));
    free();
},{passive:false});
for(const [id,sign] of [['forward',1],['reverse',-1]]){
    const button=$(id);
    button.onpointerdown=e=>{
        if(e.button!==0)return;
        button.setPointerCapture(e.pointerId);
        thrust=sign;forward(sign*.035);free();
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=()=>{thrust=0};
    button.onclick=e=>{if(!e.detail){forward(sign*.1);free()}};
}
window.addEventListener('keydown',event=>{
    if(!data||dialog.open||event.altKey||event.ctrlKey||event.metaKey||(event.target!==canvas&&event.target!==body))return;
    const key=event.key.toLowerCase();
    if(key===' '){event.preventDefault();if(!event.repeat)toggle();return}
    if(!movementKeys.has(key))return;
    event.preventDefault();
    if(!event.repeat&&!held.has(key))changeKey(key,true);
});
window.addEventListener('keyup',e=>{
    const key=e.key.toLowerCase();
    if(held.has(key))changeKey(key,false);
});
window.addEventListener('resize',requestDraw);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause();cancelAnimationFrame(frame);frame=null}
    else requestDraw();
});
function model(asset){
    const source=asset.clusters.find(item=>item.name===target);
    const radii=source.stars.map(s=>Math.hypot(...Object.values(s.positionPc))).sort((a,b)=>a-b);
    const extent=radii[Math.floor(radii.length*.95)];
    if(!extent||source.stars.length<2)throw Error('Invalid stellar extent');
    const stars=source.stars.map(s=>({
        id:s.gaiaSourceId,p:[s.positionPc.x/extent,s.positionPc.y/extent,s.positionPc.z/extent],
        mag:s.gMag,bp:s.bpRp,parallax:s.parallaxMas,distance:s.distancePc,membership:s.membershipProbability
    }));
    const {median,p05,p95}=source.statistics.distancePc;
    return {stars,median,range:[p05,p95]};
}
function state(value){
    body.dataset.state=value;
    $('retry').hidden=value!=='error';
    $('status').querySelector('p').textContent=tr(value==='error'?'error':'loading');
}
let trailBound=false;
async function load(){
    state('loading');
    try{
        if(!data){
            const response=await fetch('models/clusters/pleiades-hyades.json?v=2026122301');
            if(!response.ok)throw Error('Missing cluster catalogue');
            data=model(await response.json());
        }
        renderer??=ClusterRenderer.create(canvas);
        renderer.setData(data);
        if(!trailBound){
            const saved=window.DeepTrail?.read(target);
            if(saved && Number.isFinite(saved.progress)){
                progress=clamp(saved.progress,0,1);
                camera=pose(progress);
                flight=progress>0&&progress<1?'paused':'idle';
                const prev=saved.camera;
                if(saved.free && Array.isArray(prev?.pos) && prev.pos.length===3 &&
                    prev.pos.every(v=>Number.isFinite(v)&&Math.abs(v)<=8) &&
                    Number.isFinite(prev.yaw)&&Number.isFinite(prev.pitch)){
                    camera={pos:prev.pos.slice(),yaw:prev.yaw,pitch:clamp(prev.pitch,-1.48,1.48)};
                    flight='free';
                }
                if(saved.star!=null)selected=renderer.points().findIndex(p=>p.id===saved.star);
            }
            window.DeepTrail?.watch(()=>body.dataset.state==='ready'?{id:target,
                data:{progress,free:flight==='free',camera,star:renderer.points()[selected]?.id}}:null);
            trailBound=true;
            FlightLinks.arrive(saved,value=>{
                progress=value;
                camera=pose(progress);
                updateRail();
                requestDraw();
            });
        }
        renderText();
        state('ready');
        requestDraw();
    }catch(error){
        console.warn(error.message);
        FlightLinks.stopArrival();
        state('error');
    }
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();FlightLinks.stopArrival();pause();renderer=null;state('error')});
canvas.addEventListener('webglcontextrestored',load);
$('retry').onclick=load;
body.dataset.cluster=target;
SiteLanguage.bind('lang-toggle',renderText);
load();
})();
