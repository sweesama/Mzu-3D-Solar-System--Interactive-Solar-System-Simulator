// A local map uses real 3D Cartesian positions, independent of the
// direction-only background in the Solar System explorer.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const body=document.body;
const params=new URLSearchParams(location.search);
const lang=()=>SiteLanguage.read();
const t=(key,value)=>SiteLanguage.phrase(window.NearbyWords[key]).replace('{0}',()=>String(value));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
const ease=t=>t*t*(3-2*t);
const centerEntry=params.get('focus')==='GalacticCenter'&&params.get('from')==='sky';
const trail=window.DeepTrail;
function syncZoomJourney(){
    const link=$('zoom-journey');
    if(!link)return;
    const large=body.dataset.view==='galaxy';
    const focus=large?($('milky')?.dataset.point||$('milky')?.dataset.stop||'overview'):(body.dataset.target||'ProximaCentauri');
    ZoomNavigation.update(large?'galaxy':'nearby',large?'center':'proxima',focus);
}
const ranges=[10,20,30];
const canvas=$('chart');
const renderText=()=>{
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
    document.querySelectorAll('[data-label]').forEach(el=>{
        const label=t(el.dataset.label);
        el.setAttribute('aria-label',label);
        if(el.tagName==='BUTTON')el.title=label;
    });
    document.title=t('title')+' · 3D Solar System';
    $('query').placeholder=t('placeholder');
    $('back').querySelector('span').textContent=t('back');
    syncZoomJourney();
};
if(!window.NearbyCatalog?.stars?.length||!window.NearbyScene||!canvas.getContext('2d',{alpha:false})){
    body.dataset.scene='error';
    $('error').hidden=false;
    for(const el of document.querySelectorAll('.heading,.tools,#journey,aside,#find,#help,#switch-scale,#zoom-journey'))el.hidden=true;
    SiteLanguage.bind('lang-toggle',renderText);
    return;
}
const {position,separation,mix,color}=window.NearbyScene;
const sources=NearbyCatalog.sources;
const sun={id:'Sun',ly:0,ra:0,dec:0,mag:-26.7,en:'Sun',zh:'太阳',pt:'Sol',es:'Sol',spectral:'G2V'};
const merged=NearbyCatalog.byId.AlphaCentauriB;
const stars=[sun,...NearbyCatalog.stars.filter(s=>s!==merged&&s.ly<=ranges.at(-1)).map(s=>{
    if(s.id!=='AlphaCentauriA')return s;
    return {...s,en:'Alpha Centauri AB',zh:'南门二 AB',pt:'Alfa Centauri AB',es:'Alfa Centauri AB',
        spectral:'G2V + K1V',aliases:[...s.aliases,s.en,s.zh,merged.en,merged.zh,merged.id,merged.skyId,...merged.aliases]};
})].sort((a,b)=>a.ly-b.ly);
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f\s'’._\-\/]/g,'').toLowerCase();
const name=s=>s[lang()]||SiteLanguage.t(s.en);
const markers=stars.map(s=>({
    ...s,p:position(s.ra,s.dec,s.ly),tint:color(s),bright:s.mag<3||s.ly<6,
    index:[s.id,s.skyId,s.en,s.zh,s.pt,s.es,SiteLanguage.t(s.en,"vi"),SiteLanguage.t(s.en,"fr"),...(s.aliases||[]),...(s.hip?['HIP '+s.hip]:[])].filter(Boolean).map(norm)
}));
const solar=markers[0];
const initial=markers.find(s=>s.id==='ProximaCentauri')||markers[1];
const focusId=params.get('focus')||'';
const linked=focusId&&markers.find(s=>s.skyId===focusId||s.id===focusId||s.id==='AlphaCentauriA'&&focusId==='Toliman');
const fromSky=params.get('from')==='sky'&&linked&&linked!==solar;
if(fromSky)$('back').href='./?focus='+encodeURIComponent(focusId);
function syncBackLink(){
    const back=$('back');
    if(ZoomNavigation.fromZoom){
        back.href=ZoomNavigation.backHref();
        back.querySelector('span').textContent=ZoomNavigation.label();
    }else if(centerEntry){
        back.href='./?focus=GalacticCenter';
        back.querySelector('span').textContent=t('sky');
    }
    back.setAttribute('aria-label',back.querySelector('span').textContent);
}
const rangeFor=d=>ranges.find(r=>r>=d)||ranges.at(-1);
let origin=solar,target=linked&&linked!==solar?linked:initial,range=rangeFor(target.ly);
// A resize can draw before a requested language has finished downloading.
let visible=markers.filter(s=>s.ly<=range),grid=true,hover=null,flight='idle',arrived=false;
const distanceFormatter=()=>new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:2});
let formatter=distanceFormatter(),frame=0,animation=null,elapsed=0,last=0,progress=0,blocked=[],measure=true;
let tripStart=null,tripEnd=null,resumedAt=0;
function trailData(){
    if(body.dataset.scene!=='ready')return null;
    if(body.dataset.view==='galaxy')return galaxy?.trailData?.()||null;
    const focus=arrived?origin:target;
    return {id:'nearby',data:{origin:origin.id,target:target.id,range,grid,arrived,
        names:[focus.en,focus.zh,focus.pt,focus.es],
        flight:flight==='running'?'paused':flight,progress,elapsed,
        camera:{yaw:camera.yaw,pitch:camera.pitch,zoom:camera.zoom,center:Array.isArray(camera.center)?camera.center.slice():null}}};
}
const number=n=>formatter.format(n);
const ly=d=>t('ly',number(d));
const gap=(a,b)=>separation(a.p,b.p);
const scene=NearbyScene.create(canvas,redraw);
const camera=viewFor(origin,target);

function viewFor(a,b){
    const [x,y,z]=b.p.map((p,i)=>p-a.p[i]);
    const d=gap(a,b),flat=Math.hypot(x,y);
    // Prefer a three-quarter view where the route is near the image plane.
    const yaw=Math.atan2(y,x)+(z<-flat*.32?.55:-.75);
    const pitch=.57;
    const zoom=cap(.71*range/Math.max(d,.01),.32,a===solar?1:24);
    return {yaw,pitch,zoom,center:mix(a.p,b.p,.42)};
}
function boundAngle(a,b){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function blend(a,b,t){
    return {
        yaw:a.yaw+(boundAngle(a.yaw,b.yaw)-a.yaw)*t,
        pitch:a.pitch+(b.pitch-a.pitch)*t,
        zoom:a.zoom*Math.pow(b.zoom/a.zoom,t),
        center:mix(a.center,b.center,t)
    };
}
function redraw(){if(!frame&&!document.hidden&&body.dataset.view!=='galaxy')frame=requestAnimationFrame(draw)}
function aim(view,now=false){
    animation=null;
    if(now||reduced.matches)Object.assign(camera,view);
    else animation={start:performance.now(),from:{...camera},to:view};
    redraw();
}
function labelBounds(){
    return [...document.querySelectorAll('header>a,header .row,.heading,.tools,.readout,#journey .row,aside')].map(el=>{
        const r=el.getBoundingClientRect();
        return [r.left-5,r.top-5,r.right+5,r.bottom+5];
    });
}
function draw(now){
    frame=0;
    if(body.dataset.view==='galaxy')return;
    if(animation){
        const u=cap((now-animation.start)/700,0,1);
        Object.assign(camera,blend(animation.from,animation.to,ease(u)));
        if(u===1)animation=null;
    }
    if(flight==='running'){
        elapsed+=cap(now-last,0,200);last=now;
        progress=ease(Math.min(1,elapsed/6000));
        if(!reduced.matches){
            const u=(progress-resumedAt)/(1-resumedAt);
            Object.assign(camera,blend(tripStart,tripEnd,u));
            camera.zoom*=1+.65*(1-resumedAt)*Math.sin(Math.PI*u);
        }
        const span=gap(origin,target)*(1-progress);
        $('meter').firstElementChild.style.transform='scaleX('+progress+')';
        $('distance').textContent=t('remaining',ly(span));
        if(progress>=1){
            origin=target;target=origin===solar?initial:solar;
            flight='idle';progress=0;arrived=true;
            if(reduced.matches)Object.assign(camera,tripEnd);
            update();
        }
    }
    if(measure){blocked=labelBounds();measure=false}
    scene.draw({camera,origin,target:arrived?origin:target,visible,range,progress,grid,hover,name,format:ly,blocked});
    if(animation||flight==='running')redraw();
}
function update(){
    body.dataset.origin=origin.id;
    body.dataset.target=target.id;
    body.dataset.flight=flight;
    body.dataset.range=range;
    visible=markers.filter(s=>s.ly<=range);
    const d=gap(origin,target);
    $('count').textContent=t('count',visible.length);
    $('scale').textContent=t('scale',ly(range/5));
    for(const button of $('range').children){
        button.textContent=ly(+button.dataset.range);
        button.setAttribute('aria-pressed',String(+button.dataset.range===range));
    }
    $('grid').setAttribute('aria-pressed',String(grid));
    const highlighted=arrived?origin:target;
    $('direction').textContent=arrived?t('arrived'):t('from',name(origin));
    $('target').textContent=name(highlighted);
    $('type').textContent=highlighted.spectral;
    $('distance').textContent=flight!=='idle'?t('remaining',ly(d*(1-progress))):
        ly(d)+'  ·  '+(d<1?t('days',number(Math.round(d*365.25))):t('years',number(d)));
    if(arrived)$('distance').textContent=origin===solar?t('onward'):t('away',ly(origin.ly));
    $('home').textContent=t(flight==='idle'?'resetMap':'home');
    $('home').hidden=flight==='idle'&&origin===solar;
    $('meter').hidden=flight==='idle';
    $('fly').querySelector('span').textContent=t(flight==='running'?'pause':flight==='paused'?'resume':target===solar?'return':'fly');
    $('fly').querySelector('use').setAttribute('href',flight==='running'?'#pause':'#ship');
    measure=true;redraw();
    syncZoomJourney();
}
function restoreNearbyTrail(){
    const d=trail?.read('nearby');
    if(!d||params.get('view')==='galaxy')return;
    const nextOrigin=markers.find(item=>item.id===d.origin)||solar;
    const nextTarget=markers.find(item=>item.id===d.target)||initial;
    if(nextOrigin===nextTarget)return;
    origin=nextOrigin;target=nextTarget;
    const nextRange=Number(d.range);
    range=Math.max(ranges.includes(nextRange)?nextRange:range,rangeFor(target.ly),rangeFor(origin.ly));
    arrived=Boolean(d.arrived);
    flight=d.flight==='paused'||d.flight==='running'?'paused':'idle';
    progress=cap(Number(d.progress)||0,0,1);
    elapsed=cap(Number(d.elapsed)||progress*6000,0,6000);
    grid=typeof d.grid==='boolean'?d.grid:true;
    const c=d.camera||{};
    const validCenter=Array.isArray(c.center)&&c.center.length===3&&c.center.every(n=>Number.isFinite(n)&&Math.abs(n)<=30);
    const view=viewFor(origin,target);
    if(Number.isFinite(c.yaw))view.yaw=c.yaw%(2*Math.PI);
    if(Number.isFinite(c.pitch))view.pitch=cap(c.pitch,-1.5,1.5);
    if(Number.isFinite(c.zoom))view.zoom=cap(c.zoom,.24,28);
    if(validCenter)view.center=c.center.slice();
    Object.assign(camera,view);
    update();
    if(flight==='paused')$('meter').firstElementChild.style.transform='scaleX('+progress+')';
}
function select(s){
    if(!s||s===origin)return;
    hover=null;arrived=false;flight='idle';progress=0;
    range=Math.max(range,rangeFor(s.ly));
    target=s;update();aim(viewFor(origin,target));
    // Without a camera transition, commit labels and hit boxes with the
    // readout. Close neighbours can trade places before the next paint.
    if(reduced.matches&&frame){
        cancelAnimationFrame(frame);
        draw(performance.now());
    }
}
function showHome(){
    origin=solar;range=ranges[0];
    select(initial);
}
function changeRange(r){
    if(r===range)return;
    range=r;
    if(origin.ly>r)origin=solar;
    if(target.ly>r||target===origin)target=origin===solar?initial:solar;
    progress=0;flight='idle';arrived=false;hover=null;
    update();aim({...viewFor(origin,target),zoom:1,center:[0,0,0]});
}
function step(dir){
    const choices=visible.filter(s=>s!==origin);
    const at=choices.indexOf(target);
    select(choices[(at+dir+choices.length)%choices.length]);
}
function pause(){
    if(flight!=='running')return;
    flight='paused';update();
}
function fly(){
    if(flight==='running'){pause();return}
    if(flight==='idle'){
        elapsed=0;progress=0;arrived=false;
        $('meter').firstElementChild.style.transform='scaleX(0)';
    }
    // A camera intervention can pause a journey without changing its endpoints.
    // Rebase interpolation on the current view when resuming.
    resumedAt=progress;
    tripStart={...camera};
    tripEnd={...viewFor(origin,target),center:mix(origin.p,target.p,.9)};
    tripEnd.yaw+=.18;
    tripEnd.zoom=cap(tripEnd.zoom*1.18,.9,2.5);
    animation=null;last=performance.now();flight='running';update();
}
function zoom(factor){
    pause();animation=null;
    camera.zoom=cap(camera.zoom*factor,.24,28);redraw();
}
function rotate(x,y){
    pause();animation=null;
    camera.yaw+=x;camera.pitch=cap(camera.pitch+y,-1.5,1.5);redraw();
}
for(const r of ranges){
    const button=document.createElement('button');
    button.dataset.range=r;
    button.onclick=()=>changeRange(r);
    $('range').append(button);
}
$('zoom-in').onclick=()=>zoom(1.28);
$('zoom-out').onclick=()=>zoom(1/1.28);
$('grid').onclick=()=>{grid=!grid;update()};
$('recenter').onclick=()=>{pause();aim(viewFor(origin,target))};
$('previous').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
$('fly').onclick=fly;
$('home').onclick=showHome;

function search(){
    const query=norm($('query').value);
    const matches=markers.filter(s=>s.index.some(word=>word.includes(query)))
        .sort((a,b)=>gap(origin,a)-gap(origin,b));
    $('summary').textContent=matches.length?t('sorted',name(origin)):t('noMatch');
    const results=$('results');results.replaceChildren();
    for(const s of matches){
        const button=document.createElement('button');
        button.dataset.id=s.id;
        button.style.setProperty('--star',s.tint);
        if(s===(arrived?origin:target))button.setAttribute('aria-current','true');
        const value=document.createElement('small');
        value.textContent=s===origin?t('here'):ly(gap(origin,s));
        button.append(name(s),value);
        button.disabled=s===origin;
        button.onclick=()=>{$('library').close();select(s)};
        results.appendChild(button);
    }
    results.scrollTop=0;
}
$('find').onclick=()=>{
    pause();$('query').value='';search();
    $('library').showModal();$('query').focus();
};
$('query').oninput=search;
$('query').onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing){
        e.preventDefault();
        $('results').querySelector('button:enabled')?.click();
    }
};
$('help').onclick=()=>{if(body.dataset.view==='galaxy'){galaxy?.help();return}pause();$('notes').showModal()};
for(const [title,url] of [
    ...Object.values(sources).map(s=>[s.name,s.url]),
    ['HYG · CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
    ['Yale Bright Star Catalogue · BSC5','https://cdsarc.cds.unistra.fr/viz-bin/cat/V/50']
]){
    const a=document.createElement('a');
    a.href=url;a.textContent=title+' ↗';a.target='_blank';a.rel='noopener noreferrer';
    $('refs').append(a);
}
for(const el of [$('notes'),$('library')]){
    el.addEventListener('click',e=>{
        if(e.target!==el)return;
        const r=el.getBoundingClientRect();
        if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)el.close();
    });
}
const pointers=new Map();
let pinching=0,moved=false,pressed=null;
function span(){
    const [a,b]=[...pointers.values()];
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
canvas.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2)return;
    pressed=scene.pick(e.clientX,e.clientY,e.pointerType!=='mouse');
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    moved=pointers.size>1;
    if(moved)pinching=span();
};
canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p){
        if(pointers.size||e.pointerType!=='mouse')return;
        const next=scene.pick(e.clientX,e.clientY);
        if(hover!==next){hover=next;canvas.style.cursor=hover?'pointer':'';redraw()}
        return;
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!moved&&Math.hypot(dx,dy)<5)return;
    moved=true;hover=null;
    p.x=e.clientX;p.y=e.clientY;
    if(pointers.size===2){
        const next=span();zoom(next/pinching);pinching=next;
    }else rotate(4.1*dx/innerWidth,3.2*dy/innerHeight);
};
canvas.onpointerleave=()=>{
    canvas.style.cursor='';
    if(hover){hover=null;redraw()}
};
canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId)||moved)return;
    const s=pressed||scene.pick(e.clientX,e.clientY,e.pointerType!=='mouse');
    pressed=null;
    if(s&&s!==origin)select(s);
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
canvas.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(-cap(e.deltaY,-200,200)*.002));
},{passive:false});
document.addEventListener('keydown',e=>{
    if(body.dataset.view==='galaxy'||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='/')$('find').click();
    else if(e.key==='+'||e.key==='=')zoom(1.3);
    else if(e.key==='-')zoom(1/1.3);
    else if(e.key==='Escape')$('recenter').click();
    else if(e.key==='ArrowLeft')rotate(-.13,0);
    else if(e.key==='ArrowRight')rotate(.13,0);
    else if(e.key==='ArrowUp')rotate(0,-.1);
    else if(e.key==='ArrowDown')rotate(0,.1);
    else return;
    e.preventDefault();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else redraw()});
window.addEventListener('resize',()=>{scene.resize();measure=true;redraw()});
// The two scales share a page. Leave the local camera and a paused route
// intact when opening the Galaxy, including browser Back/Forward navigation.
let galaxy,loading,scaleRequest=0,galaxyJourneyObserver;
function scaleLabels(){
    const large=body.dataset.view==='galaxy';
    $('switch-scale').querySelector('span').textContent=t(large?'title':'galaxy');
    $('switch-scale').setAttribute('aria-label',t(large?'title':'galaxy'));
    $('switch-scale').title=t(large?'title':'galaxy');
    syncBackLink();
    syncZoomJourney();
    $('help').setAttribute('aria-label',t(large?'galaxyInfo':'help'));
    $('help').title=t(large?'galaxyInfo':'help');
    if(large){
        document.title=t('galaxy')+' · 3D Solar System';
        galaxy?.translate();
    }
}
const modelKeys=['mw3d','maz','mel','mpc','mdust','mpins'];
function setAddress(isGalaxy,push=false,stop='overview',band='combo',compare='',model=null){
    const url=new URL(location.href);
    for(const k of ['view','stop','band','compare',...modelKeys])url.searchParams.delete(k);
    if(isGalaxy){
        url.searchParams.set('view','galaxy');
        if(stop!=='overview')url.searchParams.set('stop',stop);
        if(model)for(const key of modelKeys){
            if(model[key]!=null)url.searchParams.set(key,model[key]);
        }
        if(stop==='center'&&band!=='combo')url.searchParams.set('band',band);
        if(stop==='center'&&['hubble','spitzer','chandra'].includes(compare)&&compare!==band)
            url.searchParams.set('compare',compare);
    }
    if(String(url)===location.href)return;
    // Browser Back still walks each scale. The viewer's own Back link
    // returns past just the entries created by this map, even after reload.
    if(push)history.pushState({...history.state,mapSteps:(history.state?.mapSteps||0)+1},'',url);
    else history.replaceState(history.state,'',url);
}
async function changeScale(large,push=false){
    const ticket=++scaleRequest;
    if(push){
        trail?.save();
        setAddress(large,true);
    }
    const url=new URL(location.href);
    if(!large){
        galaxy?.suspend();
        body.dataset.view='nearby';
        document.title=t('title')+' · 3D Solar System';
        $('mw-loading').hidden=true;
        $('milky').hidden=true;
        $('find').hidden=false;
        scaleLabels();
        scene.resize();measure=true;redraw();
        return;
    }
    pause();
    body.dataset.view='galaxy';
    $('find').hidden=true;
    $('mw-retry').hidden=true;
    $('mw-wait').textContent=t('galaxyWait');
    $('mw-loading').hidden=!!galaxy;
    scaleLabels();
    try{
        loading??=import('./galaxy-view.js?v=2026123019');
        const api=await loading;
        if(ticket!==scaleRequest)return;
        galaxy??=api.createGalaxy($('milky'),(stop,band,compare,model)=>{
            setAddress(true,false,stop,band,compare,model);
            syncZoomJourney();
        });
        if(!galaxyJourneyObserver){
            galaxyJourneyObserver=new MutationObserver(syncZoomJourney);
            galaxyJourneyObserver.observe($('milky'),{attributes:true,attributeFilter:['data-stop','data-point','data-state']});
        }
        $('milky').hidden=false;
        $('mw-loading').hidden=true;
        galaxy.show(url.searchParams.get('stop'),url.searchParams.get('band'),push,url.searchParams.get('compare'));
    }catch(e){
        if(ticket!==scaleRequest)return;
        console.warn('Galaxy view',e.message);
        $('mw-loading').hidden=false;
        $('mw-wait').textContent=t('error');
        $('mw-retry').hidden=false;
    }
}
$('switch-scale').onclick=()=>changeScale(body.dataset.view!=='galaxy',true);
$('mw-retry').onclick=()=>location.reload();
window.addEventListener('popstate',()=>changeScale(new URL(location.href).searchParams.get('view')==='galaxy'));
SiteLanguage.bind('lang-toggle',()=>{
    formatter=distanceFormatter();
    renderText();
    update();
    if($('library').open)search();
    scaleLabels();
});
body.dataset.scene='ready';
trail?.watch?.(trailData);
restoreNearbyTrail();
changeScale(params.get('view')==='galaxy');
})();
