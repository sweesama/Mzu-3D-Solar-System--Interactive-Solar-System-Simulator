// A solar-centred catalogue projected on the ESA/Gaia map. The two artist's
// views are separate from the published telescope fields. All assets here
// are lazy, including the optional high-resolution version of the disc.
import './sky-catalog.js?v=2026122215';
import {words} from './galaxy-words.js?v=2026122216';

const $=id=>document.getElementById(id);
const stops=['overview','sun','edge','center'];
const fields=['combo','hubble','spitzer','chandra','core'];
const nebulae={
    OrionNebula:'orion-nebula',CrabNebula:'crab-nebula',CosmicCliffs:'cosmic-cliffs',
    CassiopeiaA:'cassiopeia-a',PillarsOfCreation:'pillars-of-creation',RingNebula:'ring-nebula',
    HorseheadNebula:'observatory',ButterflyNebula:'observatory',
    Westerlund2:'observatory',OmegaCentauri:'observatory'
};
const volumeCopy={
    enter:['Explore in 3D · 1.9 MB','旋转三维银河 · 1.9 MB','Explorar em 3D · 1,9 MB','Explorar en 3D · 1,9 MB','Khám phá 3D · 1,9 MB','Explorer en 3D · 1,9 Mo'],
    loading:['Building the 3D model…','正在生成三维银河…','Criando o modelo 3D…','Creando el modelo 3D…','Đang tạo mô hình 3D…','Création du modèle 3D…'],
    failed:['3D unavailable. Use the 2D map or try again.','三维模式暂时不可用，可继续查看星图或重试。','3D indisponível. Use o mapa 2D ou tente de novo.','3D no disponible. Usa el mapa 2D o inténtalo de nuevo.','Chưa thể mở 3D. Hãy dùng bản đồ 2D hoặc thử lại.','3D indisponible. Utilisez la carte 2D ou réessayez.'],
    cancel:['Cancel','取消','Cancelar','Cancelar','Hủy','Annuler']
};
const visitHref=(id,lang)=>nebulae[id]==='observatory'
    ? 'observatory.html?'+new URLSearchParams({target:id,from:'galaxy',lang})
    : nebulae[id]+'.html?from=galaxy&arrive=1&lang='+lang;
const groupTargets=new Set(['AndromedaGalaxy','TriangulumGalaxy','LMC','SMC','pair','m31m33']);
const incomingParams=new URLSearchParams(location.search);
const incomingGroupTarget=groupTargets.has(incomingParams.get('groupTarget'))
    ?incomingParams.get('groupTarget'):'';
const incomingGroupReverse=incomingParams.get('groupReverse')==='1';
const t=(key,value)=>SiteLanguage.phrase(words[key]||window.NearbyWords[key]).replace('{0}',()=>String(value));
const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const ease=t=>t*t*(3-2*t);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const base='textures/galactic-center/';
const plates={
    face:'gaia-face.webp',detail:'gaia-detail.webp',edge:'gaia-edge.webp',
    combo:'opo0928b.jpg',hubble:'opo0928e.jpg',spitzer:'opo0928d.jpg',chandra:'opo0928f.jpg',core:'heic1606a.jpg'
};
const credits={
    combo:'NASA, ESA, SSC, CXC and STScI',
    hubble:'NASA, ESA, Q.D. Wang (Univ. of Massachusetts, Amherst, USA) and STScI',
    spitzer:'NASA, JPL-Caltech, E. Churchwell (University of Wisconsin, USA), SSC and STScI',
    chandra:'NASA, CXC, D. Wang (University of Massachusetts, Amherst, USA) and STScI',
    core:'NASA, ESA, and the Hubble Heritage Team (STScI/AURA) · NASA, ESA, T. Do and A. Ghez (UCLA), and V. Bajaj (STScI)'
};
const href=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
const media='https://www.esa.int/media/the-best-milky-way-map-by-gaia';
const entry=id=>window.SkyCatalog.findSkyTarget(id);
const centre=entry('GalacticCenter');
// ESA's technical labelled plate has 5 kpc circles of radius 1/8 of
// the map width. The view looks down from Galactic north, +Y at left.
const widthLy=40000*3.26156;
const sun={x:.5,y:.5+centre.ly/widthLy};
const gc={x:.5,y:.5};
const spots=Object.keys(nebulae).map(id=>{
    const s=entry(id);
    const [x,y]=NearbyScene.position(s.ra,s.dec,s.ly);
    return {id,x:sun.x-y/widthLy,y:sun.y-x/widthLy,ly:s.ly};
});
// Approximate direction of Sgr A* in the small ESA/Hubble fields, using
// the published image centres, orientation and angular spans. The three
// single-instrument panoramas have exactly the same framing.
const stripField={seconds:46.19,minutes:54,arcsec:15.62,angle:58.7,width:20.99,height:9.99};
const fieldOf=band=>band==='core'
    ?{seconds:40.22,deg:29,minutes:0,arcsec:31.04,angle:45,width:6.47,height:5.59}
    :band==='combo'
    ?{seconds:46.57,minutes:54,arcsec:50.03,angle:58.7,width:32.42,height:16.21}
    :stripField;
function anchor(band){
    const field=fieldOf(band);
    const ra=15*(17+45/60+field.seconds/3600);
    const dec=-((field.deg||28)+field.minutes/60+field.arcsec/3600);
    const north=(centre.dec-dec)*60;
    const east=(centre.ra-ra)*Math.cos(dec*Math.PI/180)*60;
    const a=field.angle*Math.PI/180;
    return {
        x:.5-(north*Math.sin(a)+east*Math.cos(a))/field.width,
        y:.5+(-north*Math.cos(a)+east*Math.sin(a))/field.height
    };
}
const icon=id=>'<svg><use href="#'+id+'"/></svg>';
const tool=(id,label,symbol)=>'<button id="mw-'+id+'" class="round glass" data-mw-label="'+label+'">'+icon(symbol)+'</button>';
const text=key=>'<span data-mw-t="'+key+'"></span>';
const buttons=(keys,attr)=>keys.map(key=>'<button '+attr+'="'+key+'" data-mw-t="'+key+'"></button>').join('');
const spotName=spot=>SiteLanguage.phrase(({
    OrionNebula:['Orion Nebula','猎户座大星云','Nebulosa de Órion','Nebulosa de Orión'],
    CrabNebula:['Crab Nebula','蟹状星云','Nebulosa do Caranguejo','Nebulosa del Cangrejo'],
    CosmicCliffs:['Cosmic Cliffs','宇宙悬崖','Penhascos Cósmicos','Acantilados Cósmicos'],
    CassiopeiaA:['Cassiopeia A','仙后座 A','Cassiopeia A','Casiopea A'],
    PillarsOfCreation:['Pillars of Creation','创生之柱','Pilares da Criação','Pilares de la Creación'],
    RingNebula:['Ring Nebula','环状星云','Nebulosa do Anel','Nebulosa del Anillo'],
    HorseheadNebula:['Horsehead Nebula','马头星云','Nebulosa Cabeça de Cavalo','Nebulosa Cabeza de Caballo'],
    ButterflyNebula:['Butterfly Nebula','蝴蝶星云','Nebulosa da Borboleta','Nebulosa de la Mariposa'],
    Westerlund2:['Westerlund 2','韦斯特卢德 2 星团','Westerlund 2','Westerlund 2'],
    OmegaCentauri:['Omega Centauri','半人马座 ω 星团','Ômega Centauri','Omega Centauri']
})[spot.id]);

// Preserve the full accessible names on phones where the visible labels
// use Messier numbers to keep all six markers clear of the controls.
const compactSpotName=spot=>{
    if(innerWidth<680||innerHeight<500){
        const short={PillarsOfCreation:'M16',RingNebula:'M57',HorseheadNebula:'B33',
            ButterflyNebula:'NGC 6302',Westerlund2:'Wd 2',OmegaCentauri:'ω Cen'};
        if(innerWidth>=370&&SiteLanguage.read()==='zh'){
            if(spot.id==='Westerlund2')return 'Wd 2';
            if(spot.id==='OmegaCentauri')return 'ω 星团';
            return spotName(spot);
        }else{
            Object.assign(short,{OrionNebula:'M42',CrabNebula:'M1',CassiopeiaA:'Cas A',CosmicCliffs:'NGC 3324'});
        }
        return short[spot.id]||spotName(spot);
    }
    return spotName(spot);
};

export function createGalaxy(root,address){
    const trail=window.DeepTrail;
    root.innerHTML=`
    <canvas id="mw-chart" tabindex="0" data-mw-label="hint"></canvas>
    <div class="mw-vignette"></div>
    <div class="heading">
      <p class="mw-tag" id="mw-kind"></p>
      <div class="mw-identity"><h1 id="mw-title"></h1>
        <button id="mw-enter3d" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m-9-5 9 5 9-5"/></svg>3D</button>
      </div>
      <a id="mw-map-source" class="mw-credit" target="_blank" rel="noopener noreferrer">ESA/Gaia/DPAC, Stefan Payne-Wardenaar ↗</a>
      <a id="mw-atlas" class="glass"></a>
      <a id="mw-group" class="glass"><span data-mw-t="group"></span> ↗</a>
    </div>
    <div id="mw-bands" class="mw-tabs glass" role="group" data-mw-label="bands">${buttons(fields,'data-band')}</div>
    <div id="mw-compare" class="glass" hidden>
      <button id="mw-compare-toggle" class="glass" data-mw-label="compare"><span data-mw-t="compare"></span></button>
      <button id="mw-compare-next" class="glass" data-mw-label="compareNext" hidden><span></span></button>
    </div>
    <input id="mw-compare-range" type="range" min="8" max="92" value="50" step="1" data-mw-label="split" hidden>
    <div id="mw-grip" hidden aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg></div>
    <div id="mw-markers"></div>
    <div class="tools">
      ${tool('plus','zoomIn','plus')}${tool('minus','zoomOut','minus')}
      ${tool('labels','marks','rings')}${tool('reset','resetMap','reset')}
    </div>
    <div id="mw-status" role="status" hidden>
       <span></span><button id="mw-retry-image" class="glass" data-mw-t="retry"></button>
    </div>
    <section id="mw-dock">
      <div id="mw-story" aria-live="polite">
        <p id="mw-overline" class="mw-tag"></p>
        <h2 id="mw-place"></h2>
        <p id="mw-copy"></p>
        <a id="mw-compare-credit" class="mw-credit" target="_blank" rel="noopener noreferrer" hidden></a>
        <a id="mw-image-source" class="mw-credit" target="_blank" rel="noopener noreferrer"></a>
      </div>
      <div class="row">
        <nav class="mw-tabs glass" data-mw-label="controls">${buttons(stops,'data-mw-stop')}</nav>
        <button class="mw-action" id="mw-fly">${icon('ship')}<span></span></button>
        <a class="mw-action" id="mw-visit" hidden>${text('open')} ↗</a>
      </div>
      <div id="mw-progress" hidden><div></div></div>
    </section>
    <aside><div id="mw-scale"></div><p data-mw-t="hint"></p></aside>
    <div id="mw-model-message" hidden role="status"><span></span><button class="glass"></button></div>
    <dialog id="mw-notes" aria-labelledby="mw-info">
       <form method="dialog"><h2 data-mw-t="info" id="mw-info"></h2><button class="glass round" data-mw-label="close">${icon('cross')}</button></form>
       <article>
         <p data-mw-t="mapInfo"></p><p data-mw-t="scaleInfo"></p>
         <h3>ESA/Gaia/DPAC, Stefan Payne-Wardenaar</h3>
         <div class="mw-links">
           ${href(media,text('faceRef'))} ${href(media+'-labelled',text('ref'))} ${href(media+'-edge-on',text('edge'))}
         </div>
         <p>${text('adapted')} · ${href('https://creativecommons.org/licenses/by-sa/3.0/igo/','CC BY-SA 3.0 IGO')}</p>
         <p>${href('https://arxiv.org/abs/1904.05721','GRAVITY Collaboration · 2019')}</p>
         <h3 data-mw-t="bands"></h3><p data-mw-t="bandInfo"></p>
         ${fields.map(key=>'<p>'+href('https://esahubble.org/images/'+plates[key].split('.')[0]+'/',text(key)+' · '+plates[key].split('.')[0])+' '+credits[key]+'</p>').join('')}
         ${href('https://esahubble.org/copyright/','ESA/Hubble · CC BY 4.0')}
       </article>
    </dialog>`;
    const canvas=$('mw-chart');
    const ctx=canvas.getContext('2d',{alpha:false});
    const status=$('mw-status');
    const cache=new Map();
    // Telescope plates can occupy several tens of megabytes after decode.
    // Keep the current plate and the optional sharp detail plate warm, while
    // evicting older decoded plates so switching between bands does not grow
    // memory for the rest of the visit. Pending requests are never evicted.
    const constrained=navigator.deviceMemory<=4||navigator.connection?.saveData;
    const plateCacheLimit=constrained?2:4;
    function trimPlateCache(keep=''){
        if(cache.size<=plateCacheLimit)return;
        for(const [key,record] of cache){
            if(cache.size<=plateCacheLimit)break;
            if(key===keep||key==='detail'||!record.ready||record.image===plate)continue;
            cache.delete(key);
        }
    }
    const marks=new Map();
    const clickMap={solar:'sun',centerName:'center'};
    for(const key of ['solar','centerName','perseus','carina','local','sgra',...Object.keys(nebulae)]){
        const isSpot=Object.hasOwn(nebulae,key);
        const button=!!clickMap[key]||isSpot;
        const pin=document.createElement(button?'button':'div');
        pin.className='mw-pin '+(isSpot?'mw-nebula':button?'mw-major':key==='sgra'?'mw-cross':'mw-arm');
        pin.dataset.point=key;
        pin.append(document.createElement('span'));
        if(button)pin.onclick=()=>choose(clickMap[key]||'sun','combo',isSpot?key:'');
        $('mw-markers').append(pin);marks.set(key,pin);
    }
    let stop='overview',band='combo',active=null,plate=null;
    let triedDetail=false,open=false,showLabels=true,request=0,timer=0;
    let camera={x:.5,y:.5,zoom:1},tween=null;
    let flight='idle',elapsed=0,last=0,route=0,raf=0;
    const flightDuration=9500;
    let number,retry,hits=[];
    let compareOn=false,compareBand='',compareImage=null,compareRequest=0,compareFraction=.5,compareError=false;
    let restoreCompare='';
    const mapMode=()=>stop==='overview'||stop==='sun';
    const pathFor=key=>(key==='hubble'?'textures/observations/':base)+plates[key];
    const ly=(d,key='ly')=>t(key,number.format(Math.round(d)));
    const isStrip=key=>key==='hubble'||key==='spitzer'||key==='chandra';
    const compareCandidates=()=>fields.filter(key=>isStrip(key)&&key!==band);
    function nextCompareBand(){
        const candidates=compareCandidates();
        if(!candidates.length)return '';
        const index=candidates.indexOf(compareBand);
        return candidates[(index+1+candidates.length)%candidates.length];
    }
    const range=$('mw-compare-range'),grip=$('mw-grip');
    function positionSplit(value){
        compareFraction=cap(Math.round(value),8,92)/100;
        const pct=Math.round(compareFraction*100)+'%';
        range.value=String(Math.round(compareFraction*100));
        range.setAttribute('aria-valuetext',pct);
        grip.style.left=pct;
        drawSoon();
    }
    function updateCompareUI(){
        const eligible=stop==='center'&&isStrip(band);
        const active=eligible&&compareOn;
        const ready=active&&!!compareImage;
        $('mw-compare').hidden=!eligible;
        const credit=$('mw-compare-credit');
        credit.hidden=!ready;
        range.hidden=grip.hidden=!ready;
        root.dataset.compare=ready?compareBand:'';
        if(!eligible)return;
        const toggle=$('mw-compare-toggle');
        toggle.setAttribute('aria-pressed',String(active));
        toggle.firstElementChild.textContent=t(compareError?'compareRetry':active?'compareOn':'compare');
        toggle.setAttribute('aria-label',toggle.firstElementChild.textContent);
        const next=$('mw-compare-next');
        next.hidden=!active;
        if(!active)return;
        const names=t(compareBand)+' ↔ '+t(band);
        next.firstElementChild.textContent=ready?names+'  ↻':t('loading');
        next.disabled=!ready;
        next.setAttribute('aria-label',t('compareNext')+' · '+names);
        if(!ready)return;
        positionSplit(compareFraction*100);
        const current=$('mw-image-source');
        current.title=credits[band];
        current.textContent=t(band)+' ↗';
        credit.href='https://esahubble.org/images/'+plates[compareBand].split('.')[0]+'/';
        credit.title=credits[compareBand];
        credit.textContent=t(compareBand)+' ↗';
        $('mw-place').textContent=names;
        $('mw-copy').textContent=t(compareBand+'Title')+'  /  '+t(band+'Title')+' · '+t('splitHelp');
    }
    async function loadComparison(){
        const target=compareBand;
        if(!target||!isStrip(band)||target===band)return;
        const ticket=++compareRequest;
        compareError=false;
        updateCompareUI();
        try{
            const image=await fetchPlate(target);
            if(ticket!==compareRequest||target!==compareBand)return;
            compareImage=image;labels();drawSoon();
        }catch{
            if(ticket===compareRequest){
                compareImage=null;compareOn=false;compareError=true;
                address(stop,band);labels();
            }
            drawSoon();
        }
    }
    function drawImageWithComparison(image){
        if(!compareOn||!compareImage||!isStrip(band)||!isStrip(compareBand)){
            ctx.drawImage(image,ox-camera.x*px,oy-camera.y*py,px,py);
            return;
        }
        const divider=cap(compareFraction,.08,.92)*w;
        const left=()=>ctx.drawImage(compareImage,ox-camera.x*px,oy-camera.y*py,px,py);
        const right=()=>ctx.drawImage(image,ox-camera.x*px,oy-camera.y*py,px,py);
        ctx.save();ctx.beginPath();ctx.rect(0,0,divider,h);ctx.clip();left();ctx.restore();
        ctx.save();ctx.beginPath();ctx.rect(divider,0,w-divider,h);ctx.clip();right();ctx.restore();
        ctx.save();ctx.strokeStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.lineWidth=1.5;
        const top=oy-camera.y*py;
        ctx.beginPath();ctx.moveTo(divider,Math.max(0,top));ctx.lineTo(divider,Math.min(h,top+py));ctx.stroke();ctx.restore();
    }
    const portrait=()=>innerWidth<680&&innerWidth<innerHeight;
    function fetchPlate(key){
        const hit=cache.get(key);
        if(hit){
            cache.delete(key);
            cache.set(key,hit);
            return hit.promise;
        }
        const image=new Image();
        image.src=pathFor(key);
        const record={image,ready:false};
        record.promise=image.decode().then(()=>{
            record.ready=true;
            trimPlateCache(key);
            return image;
        }).catch(error=>{
            if(cache.get(key)===record)cache.delete(key);
            throw error;
        });
        cache.set(key,record);
        return record.promise;
    }
    function detail(){
        if(modelJob||triedDetail||navigator.connection?.saveData||navigator.deviceMemory<=2)return;
        triedDetail=true;
        fetchPlate('detail').then(drawSoon).catch(()=>{}); // keep the small map on slow or limited connections
    }
    function tabNames(){
        const short=innerWidth<570&&({
            fr:['Aperçu','Soleil','Profil','Centre'],
            vi:['Toàn cảnh','Mặt Trời','Nhìn ngang','Tâm']
        })[SiteLanguage.read()];
        for(const tab of root.querySelectorAll('[data-mw-stop]')){
            const id=tab.dataset.mwStop;
            const name=t(id);
            const brief=short?short[stops.indexOf(id)]:name;
            tab.setAttribute('aria-label',name);
            if(tab.textContent!==brief)tab.textContent=brief;
        }
    }
    function translate(){
        number=new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:0});
        root.querySelectorAll('[data-mw-t]').forEach(el=>el.textContent=t(el.dataset.mwT));
        root.querySelectorAll('[data-mw-label]').forEach(el=>{
            el.setAttribute('aria-label',t(el.dataset.mwLabel));
            if(el.tagName==='BUTTON')el.title=t(el.dataset.mwLabel);
        });
        for(const [key,el] of marks){
            const s=spots.find(p=>p.id===key);
            const full=s?spotName(s):key==='sgra'?'Sgr A*':t(key);
            el.firstChild.textContent=s?compactSpotName(s):full;
            el.setAttribute('aria-label',full);
            el.title=full;
        }
        tabNames();
        if(!status.hidden)status.firstElementChild.textContent=t(retry?'failed':'loading');
        modelMessage();
        if(model){model.translate();return}
        labels();drawSoon();
    }
    function labels(){
        measure=true;
        const photo=stop==='center',flying=flight!=='idle';
        $('mw-enter3d').hidden=photo||flying;
        root.dataset.stop=stop;
        root.dataset.band=photo?band:'';
        root.dataset.flight=flight;
        root.dataset.point=active?.id||'';
        $('mw-kind').textContent=t(photo?'plate':'model');
        $('mw-title').textContent=t(photo?'centerName':'title');
        $('mw-bands').hidden=!photo;
        const atlas=$('mw-atlas');
        atlas.textContent=SiteLanguage.phrase(['3D flights','三维飞行','Voos 3D','Vuelos 3D'])+' ↗';
        atlas.hidden=stop!=='sun'&&stop!=='overview';
        atlas.href='deep-space.html?'+new URLSearchParams({from:'galaxy',lang:SiteLanguage.read(),stop:active?.id||stop})+
            (active?.id==='OrionNebula'?'#Orion':'');
        $('mw-group').title=t('group');
        const groupQuery=new URLSearchParams({from:'galaxy',stop:active?.id||stop,lang:SiteLanguage.read()});
        if(incomingGroupTarget)groupQuery.set('target',incomingGroupTarget);
        if(incomingGroupReverse)groupQuery.set('reverse','1');
        if(stop==='center'&&isStrip(band)){
            groupQuery.set('band',band);
            if(compareOn&&compareBand)groupQuery.set('compare',compareBand);
        }
        $('mw-group').href='local-group.html?'+groupQuery;
        $('mw-map-source').hidden=photo;
        $('mw-map-source').href=media+(stop==='edge'?'-edge-on':'');
        const source=$('mw-image-source');
        source.hidden=!photo;source.removeAttribute('title');
        if(photo){
            source.href='https://esahubble.org/images/'+plates[band].split('.')[0]+'/';
            source.textContent=credits[band]+' ↗';
        }
        $('mw-labels').setAttribute('aria-pressed',String(showLabels));
        $('mw-labels').hidden=stop==='edge';
        $('mw-story').setAttribute('aria-live',flight==='running'?'off':'polite');
        root.querySelectorAll('[data-mw-stop]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mwStop===stop)));
        $('mw-bands').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.band===band)));
        const key=photo?band:stop;
        const field=fieldOf(band);
        const lens=field.width+'′ × '+field.height+'′';
        $('mw-overline').textContent=flying?t('travel'):active?t('distance',ly(active.ly)):
            photo?lens:stop==='edge'?'ESA / GAIA':t('route')+'  ·  '+ly(centre.ly);
        $('mw-place').textContent=flying?t('remaining',ly(centre.ly*(1-route))):active?spotName(active):t(key+'Title');
        $('mw-copy').textContent=flying?t('travelText'):active?'':t(key+'Text');
        $('mw-copy').hidden=!!active;
        updateCompareUI();
        $('mw-fly').hidden=photo||!!active;
        $('mw-fly').lastElementChild.textContent=t(flight==='running'?'pause':flight==='paused'?'resume':'fly');
        $('mw-fly').querySelector('use').setAttribute('href',flight==='running'?'#pause':'#ship');
        $('mw-progress').hidden=!flying;
        $('mw-visit').hidden=!active;
        if(active){
            const lang=SiteLanguage.read();
            const photoView=nebulae[active.id]==='observatory';
            $('mw-visit').firstElementChild.textContent=t(photoView?'observe':'open');
            $('mw-visit').href=visitHref(active.id,lang);
        }
    }
    // The telescope camera belongs to this map. The optional renderer
    // owns its own canvas, abort signal, worker, input handlers and route.
    const launch=$('mw-enter3d'),message=$('mw-model-message');
    let model=null,modelJob=null,unavailable=false;
    function modelMessage(){
        launch.title=SiteLanguage.phrase(volumeCopy.enter);
        launch.setAttribute('aria-label',launch.title);
        message.hidden=!unavailable&&(!modelJob||!!model);
        if(message.hidden)return;
        message.firstElementChild.textContent=SiteLanguage.phrase(volumeCopy[unavailable?'failed':'loading']);
        message.lastElementChild.textContent=unavailable?t('close'):SiteLanguage.phrase(volumeCopy.cancel);
    }
    function cancelModel(){
        unavailable=false;
        if(modelJob){
            const job=modelJob;
            modelJob=null;model=null;
            clearTimeout(job.timer);
            job.control.abort();
            delete root.dataset.volume;
            root.setAttribute('aria-labelledby','mw-title');
            root.removeAttribute('aria-busy');
        }
        modelMessage();
    }
    function exitModel(failed=false){
        if(!modelJob)return;
        const dest=model?.snapshot().params.stop||active?.id||stop;
        const same=plate&&dest===(active?.id||stop);
        cancelModel();
        if(!open)return;
        root.dataset.state='ready';
        resize();
        if(same){
            labels();drawSoon();
            address(dest,band,compareOn?compareBand:'');
        }else{
            const point=Object.hasOwn(nebulae,dest)?dest:'';
            const next=point?'sun':stops.includes(dest)?dest:'overview';
            address(dest,'combo','');
            choose(next,'combo',point).then(ok=>{if(ok)trail?.save()});
        }
        unavailable=failed;
        modelMessage();
        if(failed)message.lastElementChild.focus({preventScroll:true});
        else (launch.hidden?canvas:launch).focus({preventScroll:true});
        trail?.save();
    }
    async function beginModel(params={}){
        if(!open||modelJob)return;
        stopMotion();points.clear();
        cancelAnimationFrame(raf);raf=0;
        unavailable=false;
        const job={control:new AbortController()};
        modelJob=job;
        const fail=()=>{if(modelJob===job)exitModel(true)};
        job.timer=setTimeout(fail,30000);
        cache.delete('detail');triedDetail=false;
        for(const [key,record] of cache)if(record.image!==plate)cache.delete(key);
        root.dataset.volume='loading';
        root.setAttribute('aria-busy','true');
        modelMessage();
        message.lastElementChild.focus({preventScroll:true});
        try{
            const {createVolume}=await import('./models/galaxy/view.js?v=2026123019');
            if(job!==modelJob)return;
            const session=await createVolume({
                root,signal:job.control.signal,fail,exit:()=>exitModel(),
                places:spots.map(p=>({...p,entry:entry(p.id)})),centre,
                initial:active?.id||stop,params,
                translate:t,spotName,visitHref,
                update:(dest,link)=>{
                    if(job!==modelJob||!model)return;
                    const point=Object.hasOwn(nebulae,dest)?dest:'';
                    root.dataset.stop=point?'sun':dest;
                    root.dataset.point=point;
                    address(dest,'combo','',link);
                }
            });
            if(job!==modelJob)return;
            clearTimeout(job.timer);
            model=session;
            canvas.width=canvas.height=1;
            root.dataset.volume='ready';
            root.dataset.state='ready';
            root.setAttribute('aria-labelledby','disk-title');
            root.removeAttribute('aria-busy');
            modelMessage();
            model.start();
            trail?.save();
        }catch(error){
            if(modelJob===job)console.warn('Galaxy model',error.message);
            fail();
        }
    }
    launch.onclick=()=>{if(root.dataset.state==='ready')beginModel()};
    message.lastElementChild.onclick=()=>{
        if(modelJob){exitModel();return}
        unavailable=false;modelMessage();
        (launch.hidden?canvas:launch).focus({preventScroll:true});
    };

    // All cameras use fractions of the original, uncropped plate.
    const mixView=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),zoom:lerp(a.zoom,b.zoom,k)});
    let w,h,dpr,ox,oy,px,py,blocks=[],labelBounds,measure=true;
    const solarView=narrow=>({x:.552,y:.7,zoom:narrow?1.56:2.62});
    const atSolarView=()=>{
        const start=solarView(w<680&&w<h);
        return stop==='sun'&&camera.x===start.x&&camera.y===start.y&&camera.zoom===start.zoom;
    };
    function preset(){
        // Fit the four more distant fields without losing the solar neighbourhood.
        if(stop==='sun')return solarView(portrait());
        if(stop==='center'&&portrait())return {x:anchor(band).x-.035,y:.51,zoom:1};
        return {x:.5,y:.5,zoom:1};
    }
    function resize(){
        if(!open||model)return;
        tabNames();
        // Reframe when rotating a phone, leaving hand-zoomed maps untouched.
        if(plate&&w&&!tween&&flight==='idle'&&(camera.zoom===1||atSolarView()))camera=preset();
        w=canvas.clientWidth;h=canvas.clientHeight;
        dpr=Math.min(devicePixelRatio||1,constrained?1.5:2,Math.sqrt(4e6/(w*h)));
        const width=Math.round(w*dpr),height=Math.round(h*dpr);
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
        ctx.setTransform(dpr,0,0,dpr,0,0);
        ox=w*(portrait() ? .48:.53);
        oy=h*(portrait() ? .465:.46);
        measure=true;drawSoon();
    }
    function dimensions(){
        const aspect=plate.naturalWidth/plate.naturalHeight;
        const width=mapMode()?Math.min(w*1.13,h*1.29):
            stop==='edge'?w*(portrait()?1.68:1.07):
            Math.min(w*(portrait()?1.88:1.07),h*aspect*(portrait() ? .61:1.16));
        px=width*camera.zoom;
        py=px/aspect;
    }
    const project=p=>[ox+(p.x-camera.x)*px,oy+(p.y-camera.y)*py];
    function measureBoxes(){
        blocks=[...root.querySelectorAll('.heading,#mw-group,#mw-atlas,.tools,#mw-story,#mw-dock .row,#mw-bands,#mw-compare,aside'),$('back'),$('switch-scale').parentElement]
            .map(el=>el.getBoundingClientRect()).filter(r=>r.width);
        const tools=root.querySelector('.tools').getBoundingClientRect();
        labelBounds={
            top:(w<680?root.querySelector('.heading'):$('switch-scale').parentElement).getBoundingClientRect().bottom+6,
            bottom:(w<680?$('mw-dock'):$('mw-dock').querySelector('.row')).getBoundingClientRect().top-6,
            right:tools.left-7
        };
        for(const pin of marks.values()){
            pin.hidden=false;
            pin.size=[pin.offsetWidth,pin.offsetHeight];
        }
        measure=false;
    }
    // Reserve a row for each object in the initial solar view. Keep the
    // projected sky positions intact, even when B33 and M42 share a pixel.
    function solarLabels(){
        const offsets={};
        const [sx,sy]=project(sun);
        const objects=[...spots,{...sun,id:'solar'}];
        const left=new Set(['PillarsOfCreation','RingNebula','solar','CassiopeiaA','CrabNebula']);
        const points=objects.map(p=>({id:p.id,pos:project(p),size:marks.get(p.id).size}));
        for(const side of [-1,1]){
            const column=points.filter(p=>left.has(p.id)===(side<0)).sort((a,b)=>a.pos[1]-b.pos[1]);
            const height=column.reduce((h,p)=>h+p.size[1],0);
            const gap=cap((labelBounds.bottom-labelBounds.top-height)/(column.length-1),4,Math.min(24,h*.022));
            const span=height+gap*(column.length-1);
            let cursor=cap(sy+(side>0?-.03:.005)*px-span/2,labelBounds.top,Math.max(labelBounds.top,labelBounds.bottom-span));
            for(const {id,pos:[x,y],size:[width,height]} of column){
                const cy=cursor+height/2;
                let outside=Math.max(side*x,side*sx)+cap(px*.03,24,58);
                const near=points.filter(p=>Math.abs(p.pos[1]-cy)<height/2+9);
                for(const p of near.sort((a,b)=>side*(a.pos[0]-b.pos[0]))){
                    const u=side*p.pos[0];
                    if(u+12>outside&&u-12<outside+width)outside=u+16;
                }
                const edge=side<0?-(width+8):labelBounds.right-width;
                const dx=side*Math.max(1,Math.min(outside,edge)-side*x);
                offsets[id]=[dx,cy-y];
                cursor+=height+gap;
            }
        }
        return offsets;
    }
    // Put the labels around the actual coordinates. Leaders and rings are
    // drawn on the chart, so moving the text never moves the data point.
    function markers(){
        for(const spot of spots){
            const pin=marks.get(spot.id);
            const label=compactSpotName(spot);
            if(pin.firstChild.textContent!==label){
                pin.firstChild.textContent=label;
                measure=true;
            }
        }
        if(measure)measureBoxes();
        const occupied=blocks.slice(),visible=new Set();
        hits=[];
        function place(key,p,offsets,colour='#eaf7ff'){
            const [x,y]=project(p);
            if(x<4||y<4||x>w-4||y>h-4)return;
            const pin=marks.get(key),[width,height]=pin.size;
            const arm=pin.classList.contains('mw-arm');
            const selected=active?.id===key;
            if(pin.tagName==='BUTTON')hits.push({x,y,pin});
            let box;
            for(const [dx,dy] of offsets){
                const left=dx===0?cap(x-width/2,6,w-width-6):x+dx-(dx<0?width:0);
                const top=y+dy-height/2;
                const right=left+width,bottom=top+height;
                if(left<5||right>w-5||top<5||bottom>h-5)continue;
                if(occupied.some(b=>right>b.left-3&&left<b.right+3&&bottom>b.top-3&&top<b.bottom+3))continue;
                box={left,top,right,bottom};break;
            }
            if(!arm){
                ctx.save();
                ctx.strokeStyle=ctx.fillStyle=selected?'#ffdd96':colour;
                ctx.shadowColor='#000';ctx.shadowBlur=5;
                const r=key==='sgra'?10:selected?9:6;
                if(box){
                    const dx=cap(x,box.left,box.right)-x,dy=cap(y,box.top,box.bottom)-y;
                    const dist=Math.hypot(dx,dy);
                    ctx.globalAlpha=.7;ctx.beginPath();
                    ctx.moveTo(x+r*dx/dist,y+r*dy/dist);ctx.lineTo(x+dx,y+dy);ctx.stroke();
                }
                ctx.globalAlpha=1;
                ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();
                if(key!=='sgra'){
                    ctx.beginPath();ctx.arc(x,y,2.5,0,2*Math.PI);ctx.fill();
                }
                ctx.restore();
            }
            if(!box)return;
            visible.add(key);occupied.push(box);
            pin.hidden=false;
            pin.style.transform='translate('+Math.round(box.left)+'px,'+Math.round(box.top)+'px)';
            if(pin.tagName==='BUTTON')pin.setAttribute('aria-pressed',String(!!selected||key==='solar'&&stop==='sun'&&!active));
        }
        if(showLabels&&stop==='center')place('sgra',anchor(band),[[26,-25],[-26,-25],[26,25],[-26,25]]);
        if(mapMode()&&(showLabels||flight!=='idle')){
            const [x,y]=project(sun),[,end]=project(gc);
            ctx.save();ctx.strokeStyle='#ffe2a2';ctx.shadowColor='#1d0f06';ctx.shadowBlur=4;
            ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,end);
            ctx.setLineDash([4,4]);ctx.stroke();
            if(flight!=='idle'){
                const current=lerp(y,end,route);
                ctx.setLineDash([]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,current);ctx.stroke();
                ctx.shadowBlur=13;ctx.shadowColor='#ffbd55';ctx.fillStyle='#fff3ca';
                ctx.beginPath();ctx.arc(x,current,5,0,2*Math.PI);ctx.fill();
            }
            ctx.restore();
            if(showLabels){
                const nearby=stop==='sun'&&flight==='idle'&&!tween;
                const rows=nearby&&atSolarView()?solarLabels():{};
                place('solar',sun,[...(rows.solar?[rows.solar]:[]),[-23,-20],[25,18],[-15,0],[15,0]],'#ffcf74');
                if(nearby){
                    const offsets={
                        CassiopeiaA:[[17,22],[15,0],[12,-30],[12,43],[9,-25],[9,25]],
                        CosmicCliffs:[[-20,-23],[-16,-42],[15,-20]],
                        PillarsOfCreation:[[-22,-24],[-18,-44],[16,-20]],
                        RingNebula:[[20,22],[18,42],[-16,20]],
                        OrionNebula:[[19,19],[14,25],[0,31],[-18,19]],
                        CrabNebula:[[20,26],[18,0],[-18,22],[0,32],[-21,26],[-28,21]],
                        // B33 sits close to M42 in this projected map. Keep
                        // the two labels on opposite sides, with several
                        // alternate offsets for narrow portrait layouts.
                        HorseheadNebula:[[50,42],[52,-42],[-56,38],[-58,-36],[72,8],[-72,8]],
                        ButterflyNebula:[[34,-42],[-38,44],[58,-12],[-62,18],[0,-94],[0,94],[-70,-74],[62,74]],
                        Westerlund2:[[-42,38],[44,-42],[-66,6],[66,-8],[-70,94],[-70,-94],[62,-94],[62,94]],
                        OmegaCentauri:[[42,36],[-46,-38],[68,4],[-70,-6]]
                    };
                    const fallback=[[0,-40],[0,40],[16,-36],[-16,-36],[16,36],[-16,36],[13,64],[-13,64],[13,-64],[-13,-64],[0,72],[0,-72],[12,92],[-12,92]];
                    // Put a selected target first so its label and leader
                    // remain visible even when its neighbour has already
                    // occupied the best slot (notably B33/M42).
                    const ordered=active?[active,...spots.filter(spot=>spot!==active)]:spots;
                    for(const spot of ordered){
                        const row=rows[spot.id];
                        place(spot.id,spot,[...(row?[row]:[]),...offsets[spot.id],...fallback],'#92e3ff');
                    }
                }
                place('centerName',gc,[[30,-22],[-30,-22],[22,0],[-22,0]]);
                if(stop==='overview'&&flight==='idle'&&w>560){
                    place('perseus',{x:.30,y:.60},[[0,0]]);
                    place('carina',{x:.69,y:.615},[[0,0]]);
                    place('local',{x:.55,y:.74},[[0,0]]);
                }
            }
        }
        for(const [key,pin] of marks)pin.hidden=!visible.has(key);
    }
    function draw(){
        dimensions();
        ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
        const sharp=cache.get('detail');
        const zoomed=mapMode()&&px*dpr>1900;
        if(zoomed&&camera.zoom>1.65&&flight==='idle'&&!tween)detail();
        const image=zoomed&&sharp?.ready?sharp.image:plate;
        // Dim the diagram before revealing a different angular scale. Never
        // blend a simulated map into an observation or move its sky anchor.
        if(flight!=='idle'&&!reduced.matches&&cache.get('combo')?.ready){
            ctx.globalAlpha=1-.77*ease(cap((elapsed-flightDuration+440)/440,0,1));
        }else if(tween?.arrival){
            ctx.globalAlpha=.23+.77*tween.blend;
        }
        drawImageWithComparison(image);
        ctx.globalAlpha=1;
        markers();
        const scale=$('mw-scale');
        scale.hidden=!mapMode();
        if(mapMode()){
            const distance=[20000,10000,5000,2000,1000,500].find(d=>d*px/widthLy<=166)||500;
            scale.textContent='≈ '+ly(distance,'short');
            scale.style.width=distance*px/widthLy+'px';
        }
    }
    function drawSoon(){
        if(open&&!model&&!raf)raf=requestAnimationFrame(frame);
    }
    function frame(time){
        raf=0;
        if(!open||!plate||model)return;
        if(flight==='running')advance(time);
        else if(tween){
            const k=cap((time-tween.time)/tween.duration,0,1);
            if(tween.arrival)tween.blend=ease(k);
            camera=k===1?tween.to:mixView(tween.from,tween.to,ease(k));
            if(k===1)tween=null;
        }
        draw();
        if(flight==='running'&&elapsed>=flightDuration){choose('center');return}
        if(tween||flight==='running')drawSoon();
    }
    function pause(){
        if(flight!=='running')return;
        flight='paused';labels();
    }
    function stopMotion(){
        tween=null;
        if(flight==='idle')return;
        flight='idle';labels();
    }
    function reset(){
        stopMotion();camera=preset();drawSoon();
    }
    function trailData(){
        if(!open||root.dataset.state!=='ready'||modelJob&&!model)return null;
        if(model)return model.snapshot();
        return {id:'galaxy',params:{stop:active?.id||stop,band,compare:compareOn?compareBand:''},data:{stop,band,active:active?.id||'',showLabels,
            compareOn,compareBand,compareFraction,flight:flight==='running'?'paused':flight,
            route,elapsed,camera:{x:camera.x,y:camera.y,zoom:camera.zoom}}};
    }
    // Only commit a view after its own image has decoded. Failed and stale
    // requests must never apply a new caption to a previous telescope plate.
    async function choose(next,field='combo',point='',pullBack=false){
        cancelModel();
        const arrival=flight==='running'&&elapsed>=flightDuration&&next==='center'&&field==='combo'&&!reduced.matches;
        const ticket=++request;
        const restored=restoreCompare||(compareOn&&isStrip(field)?(field===compareBand?band:compareBand):'');
        restoreCompare='';
        stopMotion();
        clearTimeout(timer);
        retry=null;status.hidden=true;
        root.dataset.state='loading';
        const key=next==='center'?field:next==='edge'?'edge':'face';
        timer=setTimeout(()=>{
            $('mw-retry-image').hidden=true;
            status.firstElementChild.textContent=t('loading');
            status.hidden=false;
        },320);
        let image;
        try{image=await fetchPlate(key)}
        catch{
            if(ticket!==request)return false;
            clearTimeout(timer);
            root.dataset.state='error';
            retry=()=>{restoreCompare=restored;return choose(next,field,point,pullBack)};
            status.firstElementChild.textContent=t('failed');
            $('mw-retry-image').hidden=false;
            status.hidden=false;
            return false;
        }
        if(ticket!==request||!open){trimPlateCache();return false}
        clearTimeout(timer);
        status.hidden=true;
        const match=plate&&stop==='center'&&next==='center'&&isStrip(band)&&isStrip(field)&&field!==band;
        const animate=!reduced.matches&&(pullBack||plate===image&&stop!==next);
        compareRequest++;
        compareOn=Boolean(next==='center'&&isStrip(field)&&restored&&restored!==field);
        compareError=false;
        compareImage=null;
        compareBand=isStrip(field)?(restored&&restored!==field?restored:field==='hubble'?'spitzer':'hubble'):'';
        plate=image;stop=next;band=field;
        trimPlateCache();
        active=spots.find(p=>p.id===point)||null;
        if(!match){
            if(pullBack)camera={...sun,zoom:5};
            if(arrival&&!reduced.matches){
                camera={...anchor(field),zoom:1.18};
                tween={from:camera,to:preset(),time:performance.now(),duration:650,arrival:true,blend:0};
            }else if(animate)tween={from:camera,to:preset(),time:performance.now(),duration:pullBack?1450:800};
            else camera=preset();
        }
        root.dataset.state='ready';
        address(active?.id||stop,band,compareOn?compareBand:'');
        labels();
        if(compareOn)loadComparison();
        drawSoon();
        return true;
    }
    let departure;
    $('mw-fly').onclick=async()=>{
        if(flight==='running'){pause();return}
        if(flight==='idle'){
            if(!mapMode()||!plate||root.dataset.state!=='ready'){
                if(!await choose('overview'))return;
            }
            tween=null;
            elapsed=route=0;
            departure=camera;
            // The flight ends on this plate. Request it only on departure.
            fetchPlate('combo').catch(()=>{});
        }
        last=performance.now();flight='running';
        labels();drawSoon();
    };
    function advance(time){
        const previous=elapsed;
        elapsed+=cap(time-last,0,100);
        last=time;
        const k=cap(elapsed/flightDuration,0,1);
        route=ease(cap((k-.18)/.82,0,1));
        const start={...sun,zoom:3.65};
        if(!reduced.matches){
            if(k<.18)camera=mixView(departure,start,ease(k/.18));
            else camera={x:.5,y:lerp(sun.y,gc.y,route),zoom:1.47+2.18*(2*route-1)**2};
        }else camera={x:.5,y:.59,zoom:1.2};
        if(Math.floor(elapsed/125)!==Math.floor(previous/125)||k===1){
            $('mw-place').textContent=t('remaining',ly(centre.ly*(1-route)));
        }
        $('mw-progress').firstElementChild.style.transform='scaleX('+k+')';
    }
    const points=new Map();
    let tap;
    function pick(x,y){
        let best=null,limit=18;
        for(const hit of hits){
            const d=Math.hypot(x-hit.x,y-hit.y);
            if(d<limit){limit=d;best=hit.pin}
        }
        return best;
    }
    function panZoom(factor,x=ox,y=oy,dx=0,dy=0){
        if(!plate)return;
        stopMotion();dimensions();
        const zoom=cap(camera.zoom*factor,.64,mapMode()?12:6);
        const ratio=camera.zoom/zoom;
        camera={
            x:cap(camera.x+((x-ox)*(1-ratio)-dx)/px,.05,.95),
            y:cap(camera.y+((y-oy)*(1-ratio)-dy)/py,.05,.95),zoom
        };
        drawSoon();
    }
    canvas.onwheel=e=>{
        e.preventDefault();panZoom(Math.exp(-cap(e.deltaY*(e.deltaMode ? .05 : .0018),-.35,.35)),e.clientX,e.clientY);
    };
    let splitPointer;
    canvas.onpointerdown=e=>{
        if(e.button!==0||points.size>=2)return;
        if(!range.hidden&&!points.size&&Math.abs(e.clientX-w*compareFraction)<13){
            splitPointer=e.pointerId;canvas.setPointerCapture(e.pointerId);
            return;
        }
        tap=points.size?null:pick(e.clientX,e.clientY);
        canvas.setPointerCapture(e.pointerId);
        points.set(e.pointerId,e);
    };
    canvas.onpointermove=e=>{
        if(e.pointerId===splitPointer){positionSplit(e.clientX/w*100);return}
        const a=points.get(e.pointerId);
        if(!a){
            if(e.pointerType==='mouse')canvas.style.cursor=pick(e.clientX,e.clientY)?'pointer':'';
            return;
        }
        if(tap&&Math.hypot(e.clientX-a.clientX,e.clientY-a.clientY)<6)return;
        tap=null;
        points.set(e.pointerId,e);
        const other=[...points.values()].find(p=>p!==e);
        if(!other){
            panZoom(1,ox,oy,e.clientX-a.clientX,e.clientY-a.clientY);
        }else{
            const distance=p=>Math.max(2,Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY));
            panZoom(distance(e)/distance(a),(e.clientX+other.clientX)/2,(e.clientY+other.clientY)/2,
                (e.clientX-a.clientX)/2,(e.clientY-a.clientY)/2);
        }
    };
    canvas.onpointerup=e=>{
        if(e.pointerId===splitPointer){splitPointer=undefined;return}
        if(tap&&points.has(e.pointerId)&&pick(e.clientX,e.clientY)===tap)tap.click();
        tap=null;points.delete(e.pointerId);
    };
    canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.pointerId===splitPointer)splitPointer=undefined;tap=null;points.delete(e.pointerId)};
    $('mw-plus').onclick=()=>panZoom(1.36);
    $('mw-minus').onclick=()=>panZoom(1/1.36);
    $('mw-reset').onclick=reset;
    $('mw-labels').onclick=()=>{
        showLabels=!showLabels;labels();drawSoon();
    };
    $('mw-retry-image').onclick=()=>retry?.();
    root.querySelectorAll('[data-mw-stop]').forEach(el=>el.onclick=()=>choose(el.dataset.mwStop));
    root.querySelectorAll('[data-band]').forEach(el=>el.onclick=()=>choose('center',el.dataset.band));
    $('mw-compare-toggle').onclick=()=>{
        if(stop!=='center'||!isStrip(band))return;
        compareOn=!compareOn;
        if(compareOn)loadComparison();else{compareRequest++;compareImage=null}
        address(active?.id||stop,band,compareOn?compareBand:'');
        labels();drawSoon();
    };
    $('mw-compare-next').onclick=()=>{
        if(!compareOn)return;
        compareBand=nextCompareBand();compareImage=null;loadComparison();
        address(active?.id||stop,band,compareBand);
        labels();drawSoon();
    };
    range.oninput=e=>positionSplit(e.currentTarget.valueAsNumber);
    document.addEventListener('keydown',e=>{
        if(!open||modelJob||e.target===range||$('mw-notes').open||e.ctrlKey||e.metaKey||e.altKey)return;
        const shifts={ArrowRight:[-38,0],ArrowLeft:[38,0],ArrowDown:[0,-38],ArrowUp:[0,38]};
        if(Object.hasOwn(shifts,e.key))panZoom(1,ox,oy,...shifts[e.key]);
        else if(e.key==='='||e.key==='+')panZoom(1.33);
        else if(e.key==='-')panZoom(1/1.33);
        else if(e.key==='Escape')reset();
        else return;
        e.preventDefault();
    });
    window.addEventListener('resize',resize);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
    return {
        translate,
        trailData,
        show(view,field,fromLocal,comparison){
            cancelModel();
            const saved=trail?.read('galaxy');
            const data=saved?.model?null:saved;
            const query=new URLSearchParams(location.search);
            const map=!query.has('band')&&!query.has('compare');
            const direct=map&&query.get('mw3d')==='1';
            // Resume 3D only on an explicit trail transfer. A 2D link,
            // scale switch or fallback reload must not fetch the volume.
            const resume=map&&!fromLocal&&!query.has('mw3d')&&!history.state?.deepView&&
                history.state?.deepParent?.resume==='galaxy'&&saved?.model?.mw3d==='1';
            if(direct||resume){
                stopMotion();
                open=true;request++;compareRequest++;
                compareOn=false;compareImage=null;plate=null;
                hits=[];restoreCompare='';
                status.hidden=true;clearTimeout(timer);
                root.dataset.state='loading';
                for(const pin of marks.values())pin.hidden=true;
                const target=direct?view:(saved.active||saved.stop);
                stop=stops.includes(target)?target:'overview';
                active=spots.find(p=>p.id===target)||null;
                if(active)stop='sun';
                band='combo';
                translate();
                beginModel(direct?Object.fromEntries(query):saved.model);
                return;
            }
            if(data){
                const savedStop=stops.includes(data?.stop)?data.stop:'overview';
                const savedBand=fields.includes(data?.band)?data.band:'combo';
                const savedPoint=Object.hasOwn(nebulae,data?.active)?data.active:'';
                view=savedPoint||savedStop;
                field=savedStop==='center'?savedBand:'combo';
                comparison=data.compareOn&&isStrip(data.compareBand)?data.compareBand:'';
            }
            restoreCompare=isStrip(comparison)?comparison:'';
            compareOn=false;compareImage=null;
            hits=[];plate=null;
            root.dataset.state='loading';
            for(const pin of marks.values())pin.hidden=true;
            open=true;
            const id=Object.hasOwn(nebulae,view)?view:'';
            const next=id?'sun':stops.includes(view)?view:'overview';
            const requestedBand=next==='center'&&fields.includes(field)?field:'combo';
            translate();resize();
            choose(next,requestedBand,id,!data&&fromLocal&&next==='overview').then(ok=>{
                if(!ok||!data||root.dataset.state!=='ready')return;
                const d=data;
                const c=d.camera||{};
                if(Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.zoom)){
                    camera={x:cap(c.x,.05,.95),y:cap(c.y,.05,.95),zoom:cap(c.zoom,.64,mapMode()?12:6)};
                }
                showLabels=typeof d.showLabels==='boolean'?d.showLabels:true;
                compareFraction=cap(Number(d.compareFraction)||.5,.08,.92);
                if(d.flight==='paused'||d.flight==='running'){
                    route=cap(Number(d.route)||0,0,1);
                    elapsed=cap(Number(d.elapsed)||0,0,flightDuration);
                    flight='paused';
                    departure={...camera};
                    $('mw-progress').firstElementChild.style.transform='scaleX('+elapsed/flightDuration+')';
                }
                labels();drawSoon();
            });
        },
        suspend(){
            open=false;cancelModel();request++;compareRequest++;compareOn=false;compareImage=null;
            clearTimeout(timer);
            stopMotion();points.clear();
            cancelAnimationFrame(raf);raf=0;
            $('mw-notes').close();
            // A nearby-star map now owns the viewport. Release the hidden
            // backing store and let low-memory devices discard decoded images.
            canvas.width=canvas.height=1;
            plate=null;
            if(constrained){cache.clear();triedDetail=false}
        },
        help(){if(model){model.help();return}pause();$('mw-notes').showModal()}
    };
}
