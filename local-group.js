import {words} from './group-words.js?v=2026122216';
import {fieldPosition} from './group-fields.js?v=2026122216';
import {clamp,objects,paths,gesture,createMap} from './group-map.js?v=2026123024';

import {m31Button,flyM31} from './models/galaxy/m31-entry.js?v=2026123102';
const $=id=>document.getElementById(id);
const t=(id,n)=>SiteLanguage.phrase(words[id]).replace('{0}',()=>n);
const params=new URLSearchParams(location.search);
const original=params.get('target');
let target=Object.hasOwn(paths,original)?original:'AndromedaGalaxy';
let reversed=params.get('reverse')==='1'&&Object.hasOwn(paths,original);
const origin=()=>paths[target][reversed?1:0];
const dest=()=>paths[target][reversed?0:1];
const returning=()=>dest()==='MilkyWay';
const from=params.get('from');
const {fromZoom}=ZoomNavigation;
const skyId=Object.hasOwn(objects,params.get('focus'))?params.get('focus'):original;
const overviewURL='https://www.esa.int/media/the-best-milky-way-map-by-gaia';
const catalogs=[
    ['https://arxiv.org/abs/1904.05721','GRAVITY Collaboration · 2019'],
    ['https://simbad.u-strasbg.fr/simbad/sim-id?Ident=M31','SIMBAD · M31'],
    ['https://simbad.u-strasbg.fr/simbad/sim-id?Ident=LMC','SIMBAD · LMC'],
    ['https://simbad.u-strasbg.fr/simbad/sim-id?Ident=SMC','SIMBAD · SMC'],
    ['https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=M33','SIMBAD · M33'],
    ['https://arxiv.org/abs/2304.00037','Breuval et al. · 2023 · M33'],
    ['https://svs.gsfc.nasa.gov/11293/','NASA · Swift'],
    [overviewURL,'ESA/Gaia/DPAC, Stefan Payne-Wardenaar'],
    ['https://creativecommons.org/licenses/by-sa/3.0/igo/','ESA/Gaia · CC BY-SA 3.0 IGO'],
    ['https://creativecommons.org/licenses/by/4.0/','ESO · ESA/Hubble · ESA/Webb · CC BY 4.0']
];
// The paired images intentionally do not share a camera or align pixels.
const images={
    AndromedaGalaxy:[
        ['heic1112f','esahubble.org','DSS2 · 361.93′ × 234.08′','ESA/Hubble & Digitized Sky Survey 2. Acknowledgment: Davide De Martin (ESA/Hubble)'],
        ['heic1502a','esahubble.org','Hubble ACS · 57.98′ × 18.54′','NASA, ESA, J. Dalcanton (University of Washington, USA), B. F. Williams (University of Washington, USA), L. C. Johnson (University of Washington, USA), the PHAT team, and R. Gendler']
    ],
    LMC:[
        ['lmc-schmidt-1986-6000p','www.eso.org/public','ESO Schmidt · 242.21′ × 264.71′','ESO'],
        ['weic2212a','esawebb.org','Webb NIRCam · 30 Doradus','NASA, ESA, CSA, and STScI']
    ],
    SMC:[
        ['eso1008b','www.eso.org/public','DSS2 · 222.57′ × 231.42′','ESO/Digitized Sky Survey 2. Acknowledgements: Davide De Martin'],
        ['weic2301a','esawebb.org','Webb NIRCam · 4.11′ × 5.96′','NASA, ESA, CSA, STScI, A. Pagan (STScI)']
    ],
    TriangulumGalaxy:[
        ['eso1424a','www.eso.org/public','ESO VST OmegaCAM · 68.01′ × 57.04′','ESO'],
        ['weic2407a','esawebb.org','Webb NIRCam · 2.16′ × 1.76′','NASA, ESA, CSA, STScI']
    ]
};
const source=([id,host])=>'https://'+host+'/images/'+id+'/';
function link(url,title){
    const a=document.createElement('a');
    a.href=url;a.textContent=title+' ↗';a.target='_blank';a.rel='noopener noreferrer';
    return a;
}
for(const item of catalogs)$('refs').append(link(...item));
for(const pair of Object.values(images))for(const image of pair)
    $('refs').append(link(source(image),image[0]+' · '+image[3]));
const body=document.body,viewer=$('viewer'),frame=$('photo-frame');
const trail=window.DeepTrail;
let total=0,flight='idle',lastTravel=0,revision=0,field=0;
let trailPhotoRestore=null;
// Map callbacks can run before the asynchronous language pack arrives.
let formatter,formatTag;
function ly(n,key='ly'){
    const unit=n>=1000000?10000:1000;
    const rounded=Math.round(n/unit)*unit;
    if(SiteLanguage.read()==='zh'&&rounded>=10000)return (rounded/10000)+' 万光年';
    const tag=SiteLanguage.tag();
    if(formatTag!==tag){
        formatter=new Intl.NumberFormat(tag,{maximumFractionDigits:0});
        formatTag=tag;
    }
    return t(key,formatter.format(rounded));
}
const map=createMap({
    choose,visit,
    progress(fraction){
        lastTravel=fraction;
        $('distance').textContent=t('left',ly(total*(1-fraction)));
        const percent=Math.round(fraction*100)+'%';
        $('flight-seek').value=Math.round(fraction*1000);
        $('flight-seek').style.setProperty('--progress',percent);
        $('percent').textContent=percent;
        $('flight-seek').setAttribute('aria-valuetext',percent);
    },
    arrive:openImages,
    step:gap=>t('step',ly(gap,'short'))
});
const restoreTravel=value=>clamp(Number(value)||0,0,1);

function links(){
    const lang=SiteLanguage.read();
    const back=$('back');
    const focus=target==='m31m33'?dest():target;
    ZoomNavigation.update('group','andromeda',focus);
    const zoom=new URL($('zoom-journey').href);
    if(target==='m31m33'||reversed)zoom.searchParams.set('groupTarget',target);
    if(reversed)zoom.searchParams.set('groupReverse','1');
    $('zoom-journey').href=zoom;
    const mw=new URLSearchParams({view:'galaxy',from:'gallery',lang,groupTarget:target});
    if(reversed)mw.set('groupReverse','1');
    const stop=params.get('stop');
    if(from==='galaxy'&&stop){
        mw.set('stop',stop);
        if(stop==='center')for(const key of ['band','compare']){
            if(params.has(key))mw.set(key,params.get(key));
        }
    }
    const milky='nearby-stars.html?'+mw;
    $('mw-link').href=milky;$('marker-MilkyWay').href=milky;
    const sky=from==='sky'&&Object.hasOwn(images,skyId);
    back.href=fromZoom?ZoomNavigation.backHref():
        sky?'./?focus='+skyId+'&lang='+lang:from==='galaxy'?milky:'./?deep=1&lang='+lang;
    $('mw-link').hidden=from==='galaxy';
    const label=fromZoom?ZoomNavigation.label():t(sky?'sky':from==='galaxy'?'MilkyWay':'gallery');
    back.setAttribute('aria-label',label);back.lastElementChild.textContent=label;
    // The map has two visual scales. Always credit the current image markers.
    const c=$('map-credits');
    c.replaceChildren(link(overviewURL,'ESA/Gaia/DPAC, Stefan Payne-Wardenaar'),
        link(source(images.LMC[0]),'ESO'),link(source(images.SMC[0]),images.SMC[0][3]));
    if(target==='AndromedaGalaxy'||target==='TriangulumGalaxy'||target==='m31m33'){
        c.append(link(source(images.AndromedaGalaxy[0]),images.AndromedaGalaxy[0][3]),
            link(source(images.TriangulumGalaxy[0]),'ESO · M33'));
    }
    // The information panel always lists the complete acknowledgements.
    const labels=['ESA/Gaia/DPAC','ESO','ESO/DSS2','ESA/Hubble · DSS2','ESO · M33'];
    for(const [i,credit] of [...c.children].entries()){
        credit.title=credit.textContent;
        credit.textContent=labels[i]+' ↗';
    }
}
function status(){
    const moving=flight!=='idle',language=SiteLanguage.read();
    body.dataset.flight=flight;
    const centre=['es','pt'].includes(language)?t('MilkyWay'):t('origin');
    const locationName=id=>id==='MilkyWay'?centre:t(id);
    $('direction').textContent=locationName(origin())+' → '+locationName(dest());
    $('distance').textContent=moving?t('left',ly(total*(1-lastTravel))):t('distance',ly(total));
    $('story').textContent=moving?t('flight'):target==='pair'?t('pairInfo'):target==='m31m33'?t('twoSpirals'):t('fromSun',ly(objects[target].ly));
    $('meter').hidden=!moving;
    $('fly').lastElementChild.textContent=t(!moving?'fly':flight==='running'?'pause':lastTravel>=1?'arrived':'resume');
    $('fly').querySelector('use').setAttribute('href',flight==='running'?'#pause':'#ship');
    const swap=$('swap-route');
    swap.title=t(moving?'cancelTrip':'reverse');
    swap.setAttribute('aria-label',swap.title);
    swap.querySelector('use').setAttribute('href',moving?'#stop':'#swap');
    const observe=$('observe');
    observe.lastElementChild.textContent=t(returning()?'MilkyWay':'see');
    observe.querySelector('use').setAttribute('href',returning()?'#disc':'#photo');
    observe.title=returning()?centre:t(dest())+' · '+t('see');
    observe.setAttribute('aria-label',observe.title);
    map.boundsChanged();
}
function address(){
    const url=new URL(location.href);
    url.searchParams.set('target',target);
    if(reversed)url.searchParams.set('reverse','1');else url.searchParams.delete('reverse');
    if(viewer.open)url.searchParams.set('photo',field?'detail':'wide');else url.searchParams.delete('photo');
    if(from==='sky'&&Object.hasOwn(images,original)&&!url.searchParams.has('focus'))url.searchParams.set('focus',original);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
}
function choose(name,reverse=false){
    flight='idle';lastTravel=0;
    target=name;reversed=reverse;
    total=NearbyScene.separation(objects[origin()].p,objects[dest()].p);
    body.dataset.target=name;
    body.dataset.start=origin();body.dataset.end=dest();
    body.dataset.distance=String(Math.round(total));
    document.querySelectorAll('[data-route]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.route===name)));
    address();map.show(name,reversed);links();status();
}
function pause(){
    if(flight!=='running')return;
    flight='paused';map.pause();status();
}
function depart(){
    if(flight==='running'){pause();return}
    if(!lastTravel){
        $('percent').textContent='0%';
        $('flight-seek').value=0;
        $('flight-seek').style.setProperty('--progress','0%');
    }
    flight='running';map.start();status();
}
$('fly').onclick=depart;
$('swap-route').onclick=()=>choose(target,flight==='idle'?!reversed:reversed);
$('flight-seek').oninput=e=>{
    pause();map.seek(e.target.valueAsNumber/1000);status();
};
$('help').onclick=()=>{pause();$('notes').showModal()};
for(const b of document.querySelectorAll('[data-route]'))b.onclick=()=>choose(b.dataset.route);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else map.boundsChanged()});

let image=null,zoom=1,panX=0,panY=0,geometry,hd='idle';
let frameWidth=0,frameHeight=0;
const locator=$('field-pin'),footprint=$('footprint'),finder=$('finder');
const hdSize={heic1112f:6.4,heic1502a:5.6,eso1424a:3.8,weic2407a:4.2,weic2212a:2.8,weic2301a:3.1};
const guides={
    AndromedaGalaxy:['disk','notePHAT',.68,.46,'m31m33',false],
    TriangulumGalaxy:['NGC 604','note604',.54,.48,'m31m33',true],
    LMC:['tarantula','noteDor',.57,.52,'pair',false],
    SMC:['NGC 346','note346',.58,.58,'pair',true]
};
const plate=()=>images[dest()][field];
function locate(width,height){
    if(field)return;
    const [u,v]=geometry.centre;
    const left=(frame.clientWidth-width)/2+panX,top=(frame.clientHeight-height)/2+panY;
    const x=left+u*width,y=top+v*height;
    locator.hidden=x<15||x>frame.clientWidth-15||y<15||y>frame.clientHeight-15;
    locator.style.left=x+'px';locator.style.top=y+'px';
    locator.classList.toggle('left',x>frame.clientWidth-144&&x>144);
    locator.classList.toggle('magnified',zoom>2);
    if(geometry.corners.length){
        footprint.removeAttribute('hidden');
        Object.assign(footprint.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    }
}
function fit(){
    if(!image||!viewer.open)return;
    const w=frame.clientWidth,h=frame.clientHeight;
    if(!w||!h)return;
    const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight)*zoom;
    const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    const mx=Math.max(0,(width-w)/2),my=Math.max(0,(height-h)/2);
    panX=clamp(panX,-mx,mx);panY=clamp(panY,-my,my);
    frameWidth=width;frameHeight=height;
    image.style.width=width+'px';
    image.style.transform='translate('+(panX-width/2)+'px,'+(panY-height/2)+'px)';
    frame.dataset.zoom=zoom.toFixed(2);
    $('photo-in').disabled=zoom>=8;
    $('photo-out').disabled=zoom<=1;
    $('inspect').textContent=t(zoom>1.03?'full':'inspect');
    // The rectangle shows the visible part of this exact image. Changing
    // from wide field to a different instrument always resets this inset.
    finder.hidden=mx+my<2||zoom<=1.03;
    if(!finder.hidden){
        const dx=Math.max(0,(mx-panX)/width),dy=Math.max(0,(my-panY)/height);
        const pct=n=>100*n+'%';
        Object.assign(finder.lastElementChild.style,{left:pct(dx),top:pct(dy),
            width:pct(Math.min(1,w/width)),height:pct(Math.min(1,h/height))});
    }
    locate(width,height);
}
function pan(dx,dy,factor,x,y){
    if(!image)return;
    const r=frame.getBoundingClientRect();
    const next=clamp(zoom*factor,1,8),k=next/zoom;
    const x0=(x??r.left+r.width/2)-r.left-r.width/2;
    const y0=(y??r.top+r.height/2)-r.top-r.height/2;
    panX=(panX+dx)*k+x0*(1-k);
    panY=(panY+dy)*k+y0*(1-k);
    zoom=next;fit();
}
function resetImage(){zoom=1;panX=panY=0;fit();trail?.save?.()}
function centreOn(x,y,level){
    if(!image)return;
    panX=(.5-x)*frameWidth*level/zoom;
    panY=(.5-y)*frameHeight*level/zoom;
    zoom=level;fit();
}
function navigateInset(e){
    const r=finder.getBoundingClientRect();
    centreOn((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,zoom);
}
finder.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    finder.setPointerCapture(e.pointerId);navigateInset(e);
};
finder.onpointermove=e=>{if(finder.hasPointerCapture(e.pointerId))navigateInset(e)};
finder.onclick=e=>{if(!e.detail)centreOn(.5,.5,zoom)};
$('inspect').onclick=()=>{
    if(!image)return;
    if(zoom>1.03){resetImage();return}
    const [x,y]=field?guides[dest()].slice(2,4):geometry.centre;
    centreOn(x,y,field?3.6:2.6);
};
const model=m31Button(viewer,()=>SiteLanguage.read());
$('photo-actions').prepend(model);
const portals=()=>import('./models/galaxy/portals.js?v=2026123102');
for(const link of [$('neighbor-3d'),$('oxygen-flight')]){
    link.addEventListener('click',event=>{
        if(event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        trail?.save?.();
        const href=link.href,id=new URL(href).searchParams.get('target');
        portals().then(({openPortal})=>openPortal(id,{lang:SiteLanguage.read(),source:'group'}))
            .catch(()=>location.assign(href));
    });
}
function caption(){
    const p=plate(),id=dest(),[name,note,,,next,reverse]=guides[id];
    const label=words[name]?t(name):name;
    $('field').textContent=t(id+(field?'Detail':''));
    $('instrument').textContent=p[2];
    $('detail').textContent=label;
    locator.firstElementChild.textContent=label+' ↗';
    locator.setAttribute('aria-label',t('pinpoint',label));
    $('photo-note').textContent=field?t(note):id==='LMC'?t('lmcField'):t('outline',label);
    if(image)image.alt=$('field').textContent;
    model.hidden=id!=='AndromedaGalaxy';
    const neighbor=$('neighbor-3d');
    neighbor.hidden=!['TriangulumGalaxy','LMC','SMC'].includes(id);
    if(!neighbor.hidden){
        const visit=new URLSearchParams({target:id==='TriangulumGalaxy'?'M33':id,lang:SiteLanguage.read(),
            from:'atlas',source:id,route:target,photo:field?'detail':'wide'});
        neighbor.href='nearby-galaxies.html?'+visit;
        neighbor.textContent=SiteLanguage.phrase(['Explore in 3D','进入三维探索','Explorar em 3D',
            'Explorar en 3D','Khám phá 3D','Explorer en 3D']);
    }
    const oxygen=$('oxygen-flight');
    oxygen.hidden=id!=='SMC';
    if(!oxygen.hidden){
        const query=new URLSearchParams({target:'E0102',lang:SiteLanguage.read(),from:'group',photo:field?'detail':'wide'});
        if(target==='pair')query.set('pair','1');
        if(reversed)query.set('reverse','1');
        oxygen.href='nebula-flight.html?'+query;
        oxygen.textContent=SiteLanguage.phrase(['Fly inside E0102','飞入 E0102 遗迹','Voe por E0102','Vuela por E0102','Bay vào tàn tích E0102','Explorer le rémanent E0102'])+' →';
    }
    $('credit').textContent=p[3]+' ↗';$('credit').href=source(p);
    $('onward').lastElementChild.textContent=t('continueTo',t(paths[next][reverse?0:1]));
    $('inspect').disabled=!image;
    $('inspect').textContent=t(zoom>1.03?'full':'inspect');
    $('clean').title=t(viewer.classList.contains('clean')?'restore':'clean');
    $('clean').setAttribute('aria-label',$('clean').title);
    const size=hdSize[p[0]],button=$('photo-hd');
    button.hidden=!size;
    if(size){
        button.disabled=!image||hd==='loading'||hd==='ready';
        button.textContent=hd==='error'?t('retry')+' HD':hd==='loading'?'HD …':hd==='ready'?'HD ✓':
            'HD · '+new Intl.NumberFormat(SiteLanguage.tag()).format(size)+' MB';
    }
}
async function showPlate(index,high=false){
    const ticket=++revision;
    const message=$('photo-status');
    if(high){
        if(!image||!hdSize[plate()[0]])return;
        hd='loading';
    }else{
        field=index;hd='idle';address();
        if(document.activeElement===locator)$('detail').focus({preventScroll:true});
        locator.hidden=finder.hidden=true;footprint.setAttribute('hidden','');
        image?.remove();image=null;
        viewer.dataset.state='loading';viewer.dataset.field=String(field);
        $('wide').setAttribute('aria-pressed',String(field===0));
        $('detail').setAttribute('aria-pressed',String(field===1));
        message.hidden=false;message.firstElementChild.textContent=t('loading');$('retry').hidden=true;
    }
    caption();
    const next=new Image();
    next.src='textures/observations/'+plate()[0]+(high?'-hd':'')+'.jpg';
    next.alt=$('field').textContent;next.draggable=false;
    try{await next.decode()}
    catch{
        if(ticket!==revision||!viewer.open)return;
        if(high){hd='error';caption();return}
        viewer.dataset.state='failed';
        message.firstElementChild.textContent=t('failed');$('retry').hidden=false;
        return;
    }
    if(ticket!==revision||!viewer.open)return;
    image?.remove();
    image=next;frame.prepend(image);message.hidden=true;
    if(high){hd='ready';fit()}
    else{
        finder.firstElementChild.src=image.src;
        resetImage();
        // A very wide PHAT mosaic is only a thin strip on a portrait phone.
        // Start at the dust lanes, with the full extent shown in the finder.
        if(field&&dest()==='AndromedaGalaxy'&&frame.clientHeight>frame.clientWidth*.78){
            centreOn(.54,.5,Math.min(3.6,frame.clientHeight/frameHeight));
        }
        if(trailPhotoRestore&&trailPhotoRestore.field===field){
            zoom=clamp(Number(trailPhotoRestore.zoom)||1,1,8);
            panX=Number(trailPhotoRestore.panX)||0;
            panY=Number(trailPhotoRestore.panY)||0;
            fit();
            trailPhotoRestore=null;
        }
    }
    caption();viewer.dataset.state='ready';
}
// A marker is a direct visit. The route tabs still select the longer,
// reversible flight, and explicit photo links still open their exact plate.
function visit(id){
    if(body.dataset.visit||viewer.open||flight!=='idle'||!Object.hasOwn(images,id))return;
    const start=performance.now(),motion=matchMedia('(prefers-reduced-motion: reduce)');
    const ctl=new AbortController(),{signal}=ctl;
    const trigger=document.activeElement;
    const ready=()=>!signal.aborted;
    let root,frameId,arrived=false,original=id!=='AndromedaGalaxy';
    body.dataset.visit=id;
    function finish(){
        if(signal.aborted)return;
        ctl.abort();cancelAnimationFrame(frameId);delete body.dataset.visit;map.approach(null);
        requestAnimationFrame(()=>{if(!viewer.open&&trigger?.isConnected)trigger.focus({preventScroll:true})});
    }
    function plate(){
        const prev={target,reversed,view:map.snapshot()};
        finish();
        choose(id);openImages();
        viewer.addEventListener('close',()=>{
            if(!viewer.open&&target===id&&flight==='idle'){
                choose(prev.target,prev.reversed);map.restore(prev.view);
            }
        },{once:true});
    }
    function land(){
        if(!arrived||!ready())return;
        if(original)plate();
        else if(root)root.classList.add('m31-landed');
    }
    function tick(now){
        const u=motion.matches?1:clamp((now-start)/1150,0,1);
        map.approach(id,u*u*(3-2*u));
        if(u<1)frameId=requestAnimationFrame(tick);
        else{arrived=true;land()}
    }
    window.addEventListener('pagehide',finish,{signal});
    document.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&!document.querySelector('.m31-view[open],.mw-portal[open]'))finish();
    },{signal});
    if(original){
        portals().then(({openPortal})=>ready()&&openPortal(id,{
            lang:SiteLanguage.read(),source:'group',onMove:k=>map.approach(id,k),onEnd:finish
        })).catch(()=>{if(ready())plate()});
        return;
    }
    flyM31(body,SiteLanguage.read(),{
        active:ready,signal,
        ready:node=>{root=node;land()},
        exit:show=>show?plate():finish()
    }).catch(()=>{original=true;land()});
    frameId=requestAnimationFrame(tick);
}
function openImages(index=0){
    map.cancel();flight='idle';lastTravel=0;status();
    if(returning()){location.assign($('mw-link').href);return}
    geometry=fieldPosition(dest());
    footprint.firstElementChild.setAttribute('points',geometry.corners.map(p=>p.map(n=>n*1000).join(',')).join(' '));
    viewer.showModal();
    showPlate(index);
}
$('observe').onclick=()=>openImages();
$('wide').onclick=()=>{if(field!==0)showPlate(0)};
$('detail').onclick=locator.onclick=()=>{if(field!==1)showPlate(1)};
$('photo-hd').onclick=()=>showPlate(field,true);
$('retry').onclick=()=>showPlate(field);
$('clean').onclick=()=>{
    const clean=viewer.classList.toggle('clean');
    $('clean').setAttribute('aria-pressed',String(clean));
    caption();fit();
};
$('close-view').onclick=()=>viewer.close();
$('onward').onclick=()=>{
    const [next,reverse]=guides[dest()].slice(4);
    viewer.close();choose(next,reverse);depart();
};
viewer.onclose=()=>{
    if(viewer.open)return;
    revision++;locator.hidden=finder.hidden=true;footprint.setAttribute('hidden','');image?.remove();image=null;
    finder.firstElementChild.removeAttribute('src');
    viewer.classList.remove('clean');$('clean').setAttribute('aria-pressed','false');
    address();map.boundsChanged();
};
gesture(frame,pan,(_x,_y,el)=>{
    if(locator.contains(el)&&!locator.hidden)locator.click();
},locator);
$('photo-in').onclick=()=>pan(0,0,1.5);
$('photo-out').onclick=()=>pan(0,0,1/1.5);
$('photo-reset').onclick=resetImage;
viewer.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='+'||e.key==='=')pan(0,0,1.5);
    else if(e.key==='-')pan(0,0,1/1.5);
    else if(e.key==='0')resetImage();
    else if(e.key==='ArrowLeft')pan(60,0,1);
    else if(e.key==='ArrowRight')pan(-60,0,1);
    else if(e.key==='ArrowUp')pan(0,60,1);
    else if(e.key==='ArrowDown')pan(0,-60,1);
    else return;
    e.preventDefault();
};
new ResizeObserver(fit).observe(frame);
SiteLanguage.bind('lang-toggle',()=>{
    document.title=t('group')+' · 3D Solar System';
    document.querySelectorAll('[data-text]').forEach(el=>el.textContent=t(el.dataset.text));
    document.querySelectorAll('[data-label]').forEach(el=>{
        el.setAttribute('aria-label',t(el.dataset.label));
        if(el.tagName==='BUTTON')el.title=t(el.dataset.label);
    });
    links();status();
    if(viewer.open){caption();fit()}
});
function trailData(){
    if(body.dataset.scene!=='ready')return null;
    return {id:'group',data:{target,reversed,flight:flight==='running'?'paused':flight,
        lastTravel,field,viewerOpen:viewer.open,zoom,panX,panY,map:map.snapshot()}};
}
const saved=trail?.read('group');
if(saved && Object.hasOwn(paths,saved.target)){
    choose(saved.target,!!saved.reversed);
    map.restore(saved.map);
    if(saved.viewerOpen&&!returning()){
        const index=saved.field===1?1:0;
        trailPhotoRestore={field:index,zoom:saved.zoom,panX:saved.panX,panY:saved.panY};
        openImages(index);
    }else if(saved.flight==='paused'){
        map.seek(restoreTravel(saved.lastTravel));
        flight='paused';
        status();
    }
}else{
    choose(target,reversed);
    const initial=params.get('photo');
    if(!returning()&&(initial==='detail'||initial==='wide'))openImages(initial==='detail'?1:0);
}
body.dataset.scene='ready';
trail?.watch(trailData);
if(!viewer.open&&params.get('model')==='M31'&&target==='AndromedaGalaxy')visit(target);
