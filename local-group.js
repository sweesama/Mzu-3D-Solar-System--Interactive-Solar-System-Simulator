import {words} from './group-words.js?v=2026122206';
import {clamp,objects,paths,gesture,createMap} from './group-map.js?v=2026122206';

const $=id=>document.getElementById(id);
const languages=['en','zh','pt','es'];
const t=(id,n)=>words[id][languages.indexOf(SiteLanguage.read())].replace('{0}',()=>n);
const params=new URLSearchParams(location.search);
const original=params.get('target');
let target=Object.hasOwn(paths,original)?original:'AndromedaGalaxy';
const dest=()=>paths[target][1];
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
let total=0,formatter,flight='idle',lastTravel=0,revision=0,field=0;
function ly(n,key='ly'){
    const unit=n>=1000000?10000:1000;
    const rounded=Math.round(n/unit)*unit;
    if(SiteLanguage.read()==='zh'&&rounded>=10000)return (rounded/10000)+' 万光年';
    return t(key,formatter.format(rounded));
}
const map=createMap({
    choose,
    progress(fraction){
        lastTravel=fraction;
        $('distance').textContent=t('left',ly(total*(1-fraction)));
        $('meter').firstElementChild.style.transform='scaleX('+fraction+')';
    },
    arrive(){openImages()},
    step:gap=>t('step',ly(gap,'short'))
});

function links(){
    const lang=SiteLanguage.read();
    const back=$('back');
    ZoomNavigation.update('group','andromeda',target);
    const mw=new URLSearchParams({view:'galaxy',from:'gallery',lang});
    const stop=params.get('stop');
    if(from==='galaxy'&&stop)mw.set('stop',stop);
    const milky='nearby-stars.html?'+mw;
    $('mw-link').href=milky;$('marker-MilkyWay').href=milky;
    const sky=from==='sky'&&Object.hasOwn(images,skyId);
    back.href=fromZoom?ZoomNavigation.backHref():
        sky?'./?focus='+skyId+'&lang='+lang:from==='galaxy'?milky:'./?deep=1&lang='+lang;
    const label=fromZoom?ZoomNavigation.label():t(sky?'sky':from==='galaxy'?'MilkyWay':'gallery');
    back.setAttribute('aria-label',label);back.lastElementChild.textContent=label;
    // The map has two visual scales. Always credit the current image markers.
    const c=$('map-credits');
    c.replaceChildren(link(overviewURL,'ESA/Gaia/DPAC, Stefan Payne-Wardenaar'),
        link(source(images.LMC[0]),'ESO'),link(source(images.SMC[0]),images.SMC[0][3]));
    if(target==='AndromedaGalaxy'||target==='TriangulumGalaxy'){
        c.append(link(source(images.AndromedaGalaxy[0]),images.AndromedaGalaxy[0][3]),
            link(source(images.TriangulumGalaxy[0]),'ESO · M33'));
    }
}
function status(){
    const moving=flight!=='idle';
    body.dataset.flight=flight;
    const start=['es','pt'].includes(SiteLanguage.read())?t('MilkyWay'):t('origin');
    $('direction').textContent=target==='pair'?t('between'):start+' → '+t(dest());
    $('distance').textContent=moving?t('left',ly(total*(1-lastTravel))):t('distance',ly(total));
    $('story').textContent=moving?t('flight'):target==='pair'?t('pairInfo'):t('fromSun',ly(objects[dest()].ly));
    $('meter').hidden=!moving;
    $('fly').lastElementChild.textContent=t(!moving?'fly':flight==='running'?'pause':'resume');
    $('fly').querySelector('use').setAttribute('href',flight==='running'?'#pause':'#ship');
    $('observe').title=t(dest())+' · '+t('see');
    $('observe').setAttribute('aria-label',$('observe').title);
    map.boundsChanged();
}
function choose(name){
    flight='idle';lastTravel=0;
    target=name;
    const [a,b]=paths[name];
    total=NearbyScene.separation(objects[a].p,objects[b].p);
    body.dataset.target=name;
    body.dataset.distance=String(Math.round(total));
    document.querySelectorAll('[data-route]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.route===name)));
    const url=new URL(location.href);
    url.searchParams.set('target',name);
    // Retain the original sky target when sharing a different route.
    if(from==='sky'&&Object.hasOwn(images,original)&&!url.searchParams.has('focus'))url.searchParams.set('focus',original);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
    map.show(name);links();status();
}
function pause(){
    if(flight!=='running')return;
    flight='paused';map.pause();status();
}
$('fly').onclick=()=>{
    if(flight==='running'){pause();return}
    flight='running';map.start();status();
};
$('help').onclick=()=>{pause();$('notes').showModal()};
for(const b of document.querySelectorAll('[data-route]'))b.onclick=()=>choose(b.dataset.route);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else map.boundsChanged()});

let image=null,zoom=1,panX=0,panY=0;
const locator=$('ngc604');
// Centre of the Webb NIRCam pointing, projected onto the unrotated ESO
// plate. These fractions are specific to eso1424a (see credits.md).
const ngc604={x:.404093,y:.657466};
function locate604(width,height){
    if(dest()!=='TriangulumGalaxy'||field!==0)return;
    const x=frame.clientWidth/2+panX+width*(ngc604.x-.5);
    const y=frame.clientHeight/2+panY+height*(ngc604.y-.5);
    locator.hidden=x<15||x>frame.clientWidth-15||y<15||y>frame.clientHeight-15;
    locator.style.left=x+'px';
    locator.style.top=y+'px';
    locator.classList.toggle('left',x>frame.clientWidth-164);
    locator.classList.toggle('magnified',zoom>2);
}
function fit(){
    if(!image)return;
    const w=frame.clientWidth,h=frame.clientHeight;
    const scale=Math.min(w/image.naturalWidth,h/image.naturalHeight)*zoom;
    const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
    const mx=Math.max(0,(width-w)/2),my=Math.max(0,(height-h)/2);
    panX=clamp(panX,-mx,mx);panY=clamp(panY,-my,my);
    image.style.width=width+'px';
    image.style.transform='translate('+(panX-width/2)+'px,'+(panY-height/2)+'px)';
    frame.dataset.zoom=zoom.toFixed(2);
    locate604(width,height);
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
function resetImage(){zoom=1;panX=panY=0;fit()}
function caption(){
    const plate=images[dest()][field];
    $('field').textContent=t(dest()+(field?'Detail':''));
    $('instrument').textContent=plate[2];
    const isM33=dest()==='TriangulumGalaxy';
    $('detail').textContent=isM33?'NGC 604':t('detail');
    $('photo-note').hidden=!isM33||field!==1;
    $('photo-note').textContent=isM33&&field===1?t('note604'):'';
    if(image)image.alt=$('field').textContent;
    $('credit').textContent=plate[3]+' ↗';$('credit').href=source(plate);
}
async function showPlate(index){
    const ticket=++revision;
    field=index;
    if(document.activeElement===locator)$('detail').focus({preventScroll:true});
    locator.hidden=true;
    image?.remove();image=null;
    viewer.dataset.state='loading';viewer.dataset.field=String(field);
    $('wide').setAttribute('aria-pressed',String(field===0));
    $('detail').setAttribute('aria-pressed',String(field===1));
    caption();
    const message=$('photo-status');
    message.hidden=false;message.firstElementChild.textContent=t('loading');$('retry').hidden=true;
    const next=new Image();
    next.src='textures/observations/'+images[dest()][field][0]+'.jpg';
    next.alt=$('field').textContent;next.draggable=false;
    try{await next.decode()}
    catch{
        if(ticket!==revision)return;
        viewer.dataset.state='failed';
        message.firstElementChild.textContent=t('failed');$('retry').hidden=false;
        return;
    }
    if(ticket!==revision)return;
    image=next;
    frame.prepend(image);message.hidden=true;
    resetImage();viewer.dataset.state='ready';
}
function openImages(){
    map.cancel();flight='idle';status();
    viewer.showModal();
    showPlate(0);
}
$('observe').onclick=openImages;
$('wide').onclick=()=>showPlate(0);
$('detail').onclick=locator.onclick=()=>showPlate(1);
$('retry').onclick=()=>showPlate(field);
$('close-view').onclick=()=>viewer.close();
viewer.onclose=()=>{revision++;locator.hidden=true;image?.remove();image=null;map.boundsChanged()};
gesture($('photo-frame'),pan);
$('photo-in').onclick=()=>pan(0,0,1.5);
$('photo-out').onclick=()=>pan(0,0,1/1.5);
$('photo-reset').onclick=resetImage;
viewer.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='+'||e.key==='=')pan(0,0,1.5);
    if(e.key==='-')pan(0,0,1/1.5);
};
addEventListener('resize',fit);
SiteLanguage.bind('lang-toggle',()=>{
    document.title=t('group')+' · 3D Solar System';
    formatter=new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:0});
    document.querySelectorAll('[data-text]').forEach(el=>el.textContent=t(el.dataset.text));
    document.querySelectorAll('[data-label]').forEach(el=>{
        el.setAttribute('aria-label',t(el.dataset.label));
        if(el.tagName==='BUTTON')el.title=t(el.dataset.label);
    });
    links();status();
    if(viewer.open){caption();fit()}
});
choose(target);
body.dataset.scene='ready';
