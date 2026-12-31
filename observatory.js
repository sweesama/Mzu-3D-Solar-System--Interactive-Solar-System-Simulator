import {targets} from './observatory-data.js?v=2026122215';

const $=id=>document.getElementById(id);
const words={
    gallery:['Deep space','深空探索','Espaço profundo','Espacio profundo'],
    galaxy:['Milky Way','银河系地图','Via Láctea','Vía Láctea'],
    sky:['Star map','星图','Mapa estelar','Mapa estelar'],
    source:['Images and sources','观测资料与来源','Imagens e fontes','Imágenes y fuentes'],
    in:['Zoom in','放大','Ampliar','Ampliar'],
    out:['Zoom out','缩小','Reduzir','Reducir'],
    reset:['Full image','完整观测图','Imagem inteira','Imagen completa'],
    expand:['Image only','只看观测图','Só a imagem','Solo imagen'],
    leave:['Show guide','显示导览','Mostrar guia','Mostrar guía'],
    markers:['Show points of interest','显示观测点','Mostrar pontos de interesse','Mostrar puntos de interés'],
    close:['Close','关闭','Fechar','Cerrar'],
    ly:['light-years','光年','anos-luz','años luz'],
    other:['Observation gallery','观测图集','Galeria de observações','Galería de observaciones'],
    failed:['Image unavailable','观测图暂时无法加载','Imagem indisponível','Imagen no disponible','Không thể tải ảnh','Image indisponible'],
    retry:['Retry','重试','Tentar novamente','Reintentar','Thử lại','Réessayer'],
    hd:['Load high resolution','加载高清图','Carregar em alta resolução','Cargar en alta resolución','Tải ảnh độ phân giải cao','Charger la haute résolution'],
    loading:['Loading HD','正在加载高清图','Carregando HD','Cargando HD','Đang tải HD','Chargement HD'],
    cancel:['Cancel HD','取消加载','Cancelar HD','Cancelar HD','Hủy tải HD','Annuler HD'],
    help:['Select a number to explore a detail. Drag to pan, pinch or scroll to zoom. Use +, − and the arrow keys, or 0 for the full image.',
        '点选编号查看局部。拖动平移，双指或滚轮缩放。也可以用加减键和方向键操作，按 0 恢复全景。',
        'Selecione um número para ver os detalhes. Arraste para mover e use a pinça ou a roda para ampliar. Use +, − e as setas ou 0 para ver a imagem inteira.',
        'Elige un número para ver un detalle. Arrastra para mover y usa dos dedos o la rueda para ampliar. Usa +, − y las flechas o 0 para ver la imagen completa.'],
    colour:['Each image has its own field and orientation. Colours represent the filters used for these observations and can include light invisible to the eye.',
        '各幅观测图的视场和朝向可能不同。颜色由观测滤镜的数据映射而来，部分波段肉眼不可见。',
        'Cada imagem tem campo e orientação próprios. As cores representam os filtros usados e podem incluir luz invisível aos olhos.',
        'Cada imagen tiene su propio campo y orientación. Los colores representan los filtros usados y pueden incluir luz invisible al ojo.']
};
const text=value=>SiteLanguage.phrase(value);
const t=key=>text(words[key]);
const tag=(kind,value='')=>{const node=document.createElement(kind);node.textContent=value;return node};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const query=new URLSearchParams(location.search);
const from=['sky','galaxy','atlas'].includes(query.get('from'))?query.get('from'):'gallery';
const id=Object.hasOwn(targets,query.get('target'))?query.get('target'):'HorseheadNebula';
const target=targets[id];
const viewport=$('viewport');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let band=query.get('view')==='2'?1:0;
let plate=target.plates[band],detail=Number(query.get('detail'))-1;
if(!Number.isInteger(detail)||!plate.details[detail])detail=-1;
let width,height,iw,ih,dx,dy,zoom=1,fx=.5,fy=.5;
let image,frame,request=0,hdState='idle',hdProgress=0,hdAbort=null,currentObjectUrl='',showPins=true;
const touches=new Map();
// The photo may decode before the asynchronous language pack arrives.
let format,formatTag;
let deepTrailRead=false;

function trailData(){
    if(!image||document.body.dataset.scene!=='ready')return null;
    return {
        id,
        data:{
            band, detail, zoom, fx, fy, showPins,
            expanded:document.body.classList.contains('expanded')
        }
    };
}
window.DeepTrail?.watch?.(trailData);
function readTrail(){
    if(deepTrailRead)return null;
    deepTrailRead=true;
    const saved=window.DeepTrail?.read?.(id);
    return saved?.data||saved||null;
}
function validTrail(raw){
    if(!raw||typeof raw!=='object')return null;
    const nextBand=Number(raw.band);
    const nextDetail=Number(raw.detail);
    const nextZoom=Number(raw.zoom),nextFx=Number(raw.fx),nextFy=Number(raw.fy);
    if(!Number.isInteger(nextBand)||!target.plates[nextBand])return null;
    if(!Number.isInteger(nextDetail)||nextDetail<-1||nextDetail>=0&&!target.plates[nextBand].details[nextDetail])return null;
    if(!Number.isFinite(nextZoom)||!Number.isFinite(nextFx)||!Number.isFinite(nextFy))return null;
    return {
        band:nextBand, detail:nextDetail, zoom:clamp(nextZoom,1,8),
        fx:clamp(nextFx,0,1), fy:clamp(nextFy,0,1), showPins:raw.showPins!==false,
        expanded:raw.expanded===true
    };
}
function restoreTrail(raw){
    const next=validTrail(raw);
    if(!next)return;
    // The public URL owns the plate and hotspot, even during a quick reload.
    if(next.band!==band||next.detail!==detail)return;
    if(detail===-1){zoom=next.zoom;fx=next.fx;fy=next.fy}
    showPins=next.showPins;
    if(next.expanded!==document.body.classList.contains('expanded'))expand();
    draw();buttons();
}
function label(button,title){button.title=title;button.setAttribute('aria-label',title)}
function save(){
    const url=new URL(location.href);
    url.searchParams.set('target',id);
    if(band)url.searchParams.set('view','2');else url.searchParams.delete('view');
    if(detail>=0)url.searchParams.set('detail',String(detail+1));else url.searchParams.delete('detail');
    if(url.href!==location.href)history.replaceState(history.state,'',url);
}
function buttons(){
    $('minus').disabled=zoom<=1;
    $('plus').disabled=zoom>=8;
    const tag=SiteLanguage.tag();
    if(formatTag!==tag){
        format=new Intl.NumberFormat(tag,{maximumFractionDigits:1});
        formatTag=tag;
    }
    $('factor').value=format.format(zoom)+'×';
    $('markers').setAttribute('aria-pressed',String(showPins));
    for(const [i,button] of [...$('details').children].entries())button.setAttribute('aria-pressed',String(i===detail));
}
function draw(){
    if(!image||!iw||!ih)return;
    const w=iw*zoom,h=ih*zoom;
    const offset=(size,limit,f)=>size>limit?clamp(limit/2-f*size,limit-size,0):(limit-size)/2;
    dx=offset(w,width,fx);dy=offset(h,height,fy);
    fx=(width/2-dx)/w;fy=(height/2-dy)/h;
    image.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')';
    $('pins').hidden=!showPins||detail!==-1||zoom>1.04;
    for(const [i,button] of [...$('pins').children].entries()){
        const [x,y]=plate.details[i];
        button.style.left=(dx+x*w)+'px';button.style.top=(dy+y*h)+'px';
    }
    buttons();
}
function resize(){
    if(!image)return;
    width=viewport.clientWidth;height=viewport.clientHeight;
    const ratio=Math.min(width/image.naturalWidth,height/image.naturalHeight);
    iw=image.naturalWidth*ratio;ih=image.naturalHeight*ratio;
    image.style.width=iw+'px';image.style.height=ih+'px';
    draw();
}
function stop(){cancelAnimationFrame(frame);frame=0}
function focus(index,animate=true){
    stop();
    detail=index;save();
    const [x,y,z]=plate.details[index]||[.5,.5,1];
    const x0=fx,y0=fy,z0=zoom,start=performance.now();
    function step(now){
        const u=animate&&!reduced.matches?clamp((now-start)/510,0,1):1;
        const k=u*u*(3-2*u);
        zoom=z0+(z-z0)*k;fx=x0+(x-x0)*k;fy=y0+(y-y0)*k;
        draw();
        if(u<1)frame=requestAnimationFrame(step);
    }
    step(start);
    if(index>=0&&window.matchMedia('(orientation:portrait)').matches)viewport.scrollIntoView({block:'nearest'});
}
function change(scale,x=width/2,y=height/2,panX=0,panY=0){
    if(!image)return;
    stop();
    if(detail!==-1){detail=-1;save()}
    // Keep the sky position under the pointer or pinch midpoint stationary.
    const z=clamp(zoom*scale,1,8);
    fx=(x-dx)/(iw*zoom)+(width/2-x-panX)/(iw*z);
    fy=(y-dy)/(ih*zoom)+(height/2-y-panY)/(ih*z);
    zoom=z;draw();
}
function hdButton(){
    const button=$('hd');
    button.hidden=band!==0;
    const size=new Intl.NumberFormat(SiteLanguage.tag()).format(target.mb)+' MB';
    const pct=hdProgress>0?` ${Math.round(hdProgress*100)}%`:'';
    const loading=hdState==='loading';
    // Keep the compact toolbar language-neutral while the accessible label
    // carries the full localized loading/cancel message.
    button.textContent=hdState==='full'?'HD ✓':loading?(pct.trim()||'HD')+' ×':hdState==='error'?t('retry')+' HD':t('hd')+' · '+size;
    button.disabled=!image||hdState==='full';
    button.dataset.loading=String(loading);
    if(loading){
        button.setAttribute('aria-live','polite');
        button.setAttribute('aria-busy','true');
        label(button,t('cancel')+' · '+t('loading')+pct);
    }else{
        button.removeAttribute('aria-live');
        button.removeAttribute('aria-busy');
        label(button,hdState==='idle'?t('hd')+' · '+size:button.textContent);
    }
}
function cancelHD(){
    if(hdState!=='loading')return;
    hdAbort?.abort();
    hdAbort=null;hdProgress=0;hdState='idle';hdButton();
}
function releaseCurrentImage(){
    image?.remove();image=null;
    if(currentObjectUrl){URL.revokeObjectURL(currentObjectUrl);currentObjectUrl=''}
}
async function load(high=false){
    const token=++request;
    if(!high){
        cancelHD();
        stop();touches.clear();viewport.classList.remove('dragging');
        releaseCurrentImage();zoom=1;fx=fy=.5;
        document.body.dataset.scene='loading';
        $('error').hidden=true;$('pins').hidden=true;
    }
    const controller=high?new AbortController():null;
    if(high){hdAbort=controller;hdProgress=0;hdState='loading'}else hdState='idle';
    hdButton();
    const next=new Image();
    next.draggable=false;
    let objectUrl='';
    try{
        if(high){
            const {fetchHD}=await import('./hd-transfer.js?v=2026123120');
            const source=new URL('textures/observations/'+plate.id+'-hd.jpg',location.href).href;
            const bytes=await fetchHD(source,{signal:controller.signal,progress:(received,total)=>{
                if(token!==request)return;
                hdProgress=total>0?Math.max(0,Math.min(1,received/total)):0;hdButton();
            }});
            if(token!==request||controller.signal.aborted)return;
            objectUrl=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}));
            next.src=objectUrl;
        }else{
            next.src='textures/observations/'+plate.id+'.jpg';
        }
        await next.decode();
        if(token!==request||controller?.signal.aborted){if(objectUrl)URL.revokeObjectURL(objectUrl);return}
        next.alt=text(target.name)+' · '+plate.camera;
        const oldUrl=currentObjectUrl;
        if(image)image.replaceWith(next);else viewport.prepend(next);
        image=next;currentObjectUrl=objectUrl;objectUrl='';
        if(oldUrl)URL.revokeObjectURL(oldUrl);
        if(high)hdState='full';
        resize();
        if(!high)focus(detail,false);
        hdProgress=0;hdButton();document.body.dataset.scene='ready';
        if(!deepTrailRead)restoreTrail(readTrail());
    }catch(error){
        if(objectUrl)URL.revokeObjectURL(objectUrl);
        if(token!==request)return;
        if(high&& (controller.signal.aborted||error?.name==='AbortError')){hdProgress=0;hdState='idle';hdButton();return}
        if(high){hdProgress=0;hdState='error';hdButton()}
        else{document.body.dataset.scene='error';$('error').hidden=false}
    }finally{
        if(hdAbort===controller)hdAbort=null;
    }
}
function render(){
    const name=text(target.name),lang=SiteLanguage.read();
    document.title=name+' · '+plate.camera;
    document.body.dataset.target=id;
    document.body.dataset.plate=plate.id;
    for(const el of document.querySelectorAll('[data-word]'))el.textContent=t(el.dataset.word);
    for(const el of document.querySelectorAll('[data-label]'))label(el,t(el.dataset.label));
    $('back').lastElementChild.textContent=t(from==='atlas'?'gallery':from);
    $('back').href=from==='atlas'?'deep-space.html?lang='+lang+'#observations':
        from==='galaxy'?'nearby-stars.html?view=galaxy&stop='+id+'&lang='+lang:
        './?lang='+lang+(from==='sky'?'&focus='+id:'&deep=1&group=photos');
    $('map').textContent=t('galaxy')+' ↗';
    $('map').href='nearby-stars.html?view=galaxy&from=gallery&stop='+id+'&lang='+lang;
    $('locate').textContent=t('sky')+' ↗';
    $('locate').href='./?focus='+id+'&lang='+lang;
    $('code').textContent=target.code;
    $('name').textContent=name;
    $('where').textContent=text(target.type)+' · ≈ '+new Intl.NumberFormat(SiteLanguage.tag()).format(target.ly)+' '+t('ly');
    $('camera').textContent=plate.camera;
    $('note').textContent=text(plate.caption);
    label(viewport,name+' · '+plate.camera);
    const source=$('source');
    source.href=plate.url;source.textContent=plate.field+'  ·  '+plate.credit+' ↗';
    $('bands').replaceChildren();$('sources').replaceChildren();
    target.plates.forEach((p,i)=>{
        const button=tag('button',p.label);
        button.setAttribute('aria-pressed',String(i===band));
        button.onclick=()=>{
            if(band===i)return;
            band=i;plate=p;detail=-1;save();render();load();
            $('bands').children[i].focus({preventScroll:true});
        };
        $('bands').append(button);
        const group=tag('div'),link=tag('a',p.camera+' · '+p.id+' ↗');
        link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';
        group.append(link,tag('p',p.field+' · '+p.credit));
        $('sources').append(group);
    });
    $('details').replaceChildren();$('pins').replaceChildren();
    plate.details.forEach(([x,y,z,title],i)=>{
        for(const container of ['details','pins']){
            const b=tag('button'),index=String(i+1).padStart(2,'0');
            b.append(tag('span',index));
            if(container==='details')b.append(text(title));
            else label(b,text(title));
            b.onclick=e=>{
                // Pointer taps on a pin are resolved on release. Native
                // keyboard and assistive activation still use click.
                if(!image||(container==='pins'&&e.detail>0))return;
                if(container==='pins')$('details').children[i].focus({preventScroll:true});
                focus(detail===i?-1:i);
            };
            $(container).append(b);
        }
    });
    $('targets').replaceChildren();
    for(const [key,item] of Object.entries(targets)){
        const link=tag('a'),thumb=tag('img');
        link.href='observatory.html?'+new URLSearchParams({target:key,from,lang});
        if(key===id)link.setAttribute('aria-current','page');
        thumb.src='textures/deep-sky/'+key+'.webp?v=2026122501';thumb.alt=link.title=text(item.name);
        link.append(thumb);$('targets').append(link);
    }
    if(image)image.alt=name+' · '+plate.camera;
    hdButton();draw();
}
function expand(){
    const wide=document.body.classList.toggle('expanded');
    const b=$('expand');
    b.dataset.label=wide?'leave':'expand';
    b.setAttribute('aria-pressed',String(wide));
    b.querySelector('use').setAttribute('href',wide?'#cross':'#fit');
    label(b,t(b.dataset.label));
    if(wide)window.scrollTo(0,0);
    resize();
}
$('expand').onclick=expand;
$('about').onclick=()=>$('credits').showModal();
$('retry').onclick=()=>load();
$('hd').onclick=()=>hdState==='loading'?cancelHD():load(true);
$('minus').onclick=()=>change(1/1.5);
$('plus').onclick=()=>change(1.5);
$('reset').onclick=()=>focus(-1);
$('markers').onclick=()=>{
    if(detail!==-1||zoom>1.04){showPins=true;focus(-1)}
    else{showPins=!showPins;draw()}
};
viewport.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    const rect=viewport.getBoundingClientRect();
    change(Math.exp(clamp(-e.deltaY*(e.deltaMode ? .1 : .0025),-.7,.7)),e.clientX-rect.left,e.clientY-rect.top);
},{passive:false});
const midpoint=(a,b)=>[(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2];
const gap=(a,b)=>Math.max(4,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
let tap,lastTap;
viewport.onpointerdown=e=>{
    // A pinch may begin directly on a numbered marker.
    if(e.button!==0||touches.size>=2||!image)return;
    stop();viewport.setPointerCapture(e.pointerId);
    tap=touches.size?null:e;
    touches.set(e.pointerId,e);viewport.classList.add('dragging');
};
viewport.onpointermove=e=>{
    const old=touches.get(e.pointerId);
    if(!old)return;
    if(tap&&gap(tap,e)<5)return;
    tap=null;lastTap=null;
    const other=[...touches.values()].find(p=>p!==old);
    touches.set(e.pointerId,e);
    if(other){
        const [x,y]=midpoint(old,other),[nx,ny]=midpoint(e,other);
        const r=viewport.getBoundingClientRect();
        change(gap(e,other)/gap(old,other),x-r.left,y-r.top,nx-x,ny-y);
    }else change(1,0,0,e.clientX-old.clientX,e.clientY-old.clientY);
};
function release(e){
    if(!touches.delete(e.pointerId))return;
    if(!touches.size)viewport.classList.remove('dragging');
    if(e.type==='pointerup'&&tap){
        const pin=tap.target.closest('#pins button');
        if(pin){
            lastTap=null;pin.click();
        }else if(lastTap&&e.timeStamp-lastTap.timeStamp<350&&gap(lastTap,e)<30){
            const r=viewport.getBoundingClientRect();
            if(zoom>1.04)focus(-1);
            else change(2.5,e.clientX-r.left,e.clientY-r.top);
            lastTap=null;
        }else lastTap=e;
    }
    tap=null;
}
viewport.onpointerup=viewport.onpointercancel=viewport.onlostpointercapture=release;
document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||!image)return;
    if(e.key==='Escape'&&document.body.classList.contains('expanded'))expand();
    else if(e.key==='+'||e.key==='=')change(1.5);
    else if(e.key==='-')change(1/1.5);
    else if(e.key==='0'||e.key==='Escape')focus(-1);
    else if(['1','2','3'].includes(e.key))focus(Number(e.key)-1);
    else if(e.key==='ArrowLeft')change(1,0,0,60,0);
    else if(e.key==='ArrowRight')change(1,0,0,-60,0);
    else if(e.key==='ArrowUp')change(1,0,0,0,60);
    else if(e.key==='ArrowDown')change(1,0,0,0,-60);
    else return;
    e.preventDefault();
});
new ResizeObserver(resize).observe(viewport);
SiteLanguage.bind('lang-toggle',render);
load();
