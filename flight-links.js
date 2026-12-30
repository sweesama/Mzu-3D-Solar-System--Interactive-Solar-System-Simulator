// Share only the public scene. Never carry a visitor's query, referrer or other UTM values forward.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const order=['Hyades','Pleiades','Orion','Rosette','Homunculus','G292','E0102'];
const names={"Hyades":["Hyades","毕星团","Híades","Híades"],"Pleiades":["Pleiades","昴星团","Plêiades","Pléyades"],"Orion":["Orion molecular clouds","猎户座分子云","Nuvens moleculares de Órion","Nubes moleculares de Orión"],"Rosette":["Rosette molecular cloud","玫瑰分子云","Nuvem molecular da Roseta","Nube molecular de la Roseta"],"Homunculus":["Homunculus Nebula","小人星云","Nebulosa do Homúnculo","Nebulosa del Homúnculo"],"G292":["G292","G292","G292","G292"],"E0102":["E0102","E0102","E0102","E0102"]};
const lang=()=>SiteLanguage.read();
const local=words=>SiteLanguage.phrase(words,lang());
const params=new URLSearchParams(location.search);
const origin=params.get('from');
const source=['atlas','gallery','group','galaxy','next'].includes(origin)?origin:'direct';
const share=$('share-flight'),next=$('flight-next'),back=$('back');
let current='guide',timer;
const mark=(event,extra={})=>window.SiteAnalytics?.track('deep_'+event,{target_id:current,source,language:lang(),...extra});
const seen=new Set();
function once(step){
    const key=current+'-'+step;
    if(seen.has(key))return;
    seen.add(key);
    mark(step);
}
function routeContext(query){
    if(params.get('via')==='galaxy'){
        query.set('via','galaxy');
        const stop=params.get('stop');
        if(stop&&/^[A-Za-z0-9]{1,24}$/.test(stop))query.set('stop',stop);
    }
    return query;
}
function refresh(id){
    if(!order.includes(id))return;
    current=id;
    once('start');
    const query=routeContext(new URLSearchParams({lang:lang()}));
    if(params.get('via')==='galaxy')query.set('from','galaxy');
    const atlas='deep-space.html?'+query+'#'+id;
    if(source==='atlas'||source==='next'){
        back.href=atlas;
        back.title=local(['Seven stops','七站路线','Sete paradas','Siete paradas']);
        back.setAttribute('aria-label',back.title);
        const label=back.querySelector('span');
        if(label)label.textContent=back.title;
    }else if(source==='group'){
        const address=new URLSearchParams({target:params.get('pair')==='1'?'pair':'SMC',lang:lang(),photo:params.get('photo')==='detail'?'detail':'wide'});
        back.href='local-group.html?'+address;
        back.setAttribute('aria-label',local(['Small Magellanic Cloud','小麦哲伦云','Pequena Nuvem de Magalhães','Pequeña Nube de Magallanes']));
        const label=back.querySelector('span');
        if(label)label.textContent=local(['Local Group','本星系群','Grupo Local','Grupo Local']);
    }
    if(!next)return;
    const dest=order[order.indexOf(id)+1];
    const name=dest?local(['Next','下一站','Próxima','Siguiente'])+' · '+local(names[dest]):local(['Seven stops','七站路线','Sete paradas','Siete paradas']);
    next.title=name;
    next.setAttribute('aria-label',name);
    next.href=dest?(order.indexOf(dest)<2?'star-cluster':'nebula-flight')+'.html?'+
        routeContext(new URLSearchParams({target:dest,lang:lang(),from:'next'})):atlas;
    next.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(dest?'M4 12h16m-7-7 7 7-7 7':'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1')+'"/></svg>';
    next.hidden=false;
    // A disabled analytics client returns false, which must never cancel the link.
    next.onclick=()=>{mark('next',{destination:dest||'guide'})};
}
function shareURL(){
    const address=new URL(current==='guide'?'/deep-space.html':location.pathname,location.origin);
    const p=address.searchParams;
    p.set('lang',lang());
    if(current!=='guide'){
        p.set('target',current);
        const rail=$('progress');
        if(rail?.valueAsNumber>0&&rail.max>0)p.set('at',Math.round(rail.valueAsNumber/Number(rail.max)*1000)/10);
        if(['G292','E0102'].includes(current)&&$('section').valueAsNumber>0)p.set('cut',$('section').value);
    }
    p.set('utm_source','site_share');
    p.set('utm_medium','referral');
    p.set('utm_campaign','deep_space');
    p.set('utm_content',current.toLowerCase());
    return address.href;
}
function toast(text){
    let status=$('flight-feedback');
    if(!status){
        status=document.createElement('div');
        status.id='flight-feedback';
        status.setAttribute('role','status');
        document.body.append(status);
    }
    clearTimeout(timer);
    status.hidden=false;
    status.textContent=text;
    timer=setTimeout(()=>status.hidden=true,2600);
}
async function send(){
    const url=shareURL();
    if(navigator.share){
        try{
            await navigator.share({title:document.title,url});
            mark('share',{method:'native'});
            return;
        }catch(error){if(error.name==='AbortError')return}
    }
    try{
        await navigator.clipboard.writeText(url);
        toast(local(['Link copied','链接已复制','Link copiado','Enlace copiado']));
        mark('share',{method:'copy'});
    }catch{
        window.prompt(local(['Copy link','复制链接','Copiar link','Copiar enlace']),url);
    }
}
if(share){
    function label(){
        share.title=local(['Share this stop','分享这一站','Compartilhar esta parada','Compartir esta parada']);
        if(!next)share.title=local(['Share route','分享路线','Compartilhar rota','Compartir ruta']);
        share.setAttribute('aria-label',share.title);
    }
    label();
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    share.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 11H4v10h16V11h-1"/></svg>';
    share.hidden=false;
    share.addEventListener('click',send);
}
back?.addEventListener('click',()=>mark('return'));
if(params.get('utm_source')==='site_share')window.SiteAnalytics?.track('deep_shared_visit',{target_id:order.includes(params.get('target'))?params.get('target'):'guide',language:lang()});
if(document.body.hasAttribute('data-cluster')){
    const record=()=>{
        if(!order.includes(current))return;
        const {state,progress}=document.body.dataset;
        if(state==='error')once('error');
        if(state!=='ready')return;
        once('ready');
        if(+progress>=400&&+progress<=600)once('inside');
        if(+progress===1000)once('end');
    };
    new MutationObserver(record).observe(document.body,{attributes:true,attributeFilter:['data-state','data-progress']});
    document.addEventListener('click',e=>{
        if(e.target.closest('#about'))once('reference');
        if(e.target.closest('#play,#forward,#reverse,#stops button,#space'))once('interact');
    });
    $('progress').addEventListener('input',()=>once('interact'));
}
// A short manual-route preview, independently interruptible from guided playback.
// Never autoplay on a shared pose, history restoration or a request for less motion.
let cancelPreview;
function arrive(saved,paint){
    if(params.get('arrive')!=='1')return;
    document.body.dataset.arrival='ready';
    if(saved||['at','cut','resume'].some(k=>params.has(k))||
       matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const control=new AbortController();
    let frame,start;
    function stop(){
        control.abort();
        cancelAnimationFrame(frame);
        cancelPreview=null;
    }
    cancelPreview=stop;
    for(const type of ['pointerdown','wheel','keydown','pagehide','visibilitychange'])
        window.addEventListener(type,stop,{capture:true,passive:true,signal:control.signal});
    function tick(now){
        if(window.frameElement?.hasAttribute('data-hold-arrival')){
            frame=requestAnimationFrame(tick);return;
        }
        start??=now;
        const f=Math.min(1,(now-start)/2050);
        if(f===1)stop();
        else frame=requestAnimationFrame(tick);
        paint(.25*f*f*(3-2*f),f<1);
    }
    frame=requestAnimationFrame(tick);
}
window.FlightLinks={refresh,once,mark,arrive,stopArrival:()=>cancelPreview?.()};
})();
