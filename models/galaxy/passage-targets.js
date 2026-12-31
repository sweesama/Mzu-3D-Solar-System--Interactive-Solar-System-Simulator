// Local deep-sky markers use the wheel camera's Galactic frame. No model or
// observation is fetched until an explicit selection. All URLs are first party.
import {project,lyPerKpc} from './camera.js?v=2026122721';
import {sunX} from './passage-stars.js?v=2026123020';

import {outward} from './edge.js?v=2026123101';
const routes={
    Hyades:'star-cluster',Pleiades:'star-cluster',
    OrionNebula:'orion-nebula',RingNebula:'ring-nebula',
    PillarsOfCreation:'pillars-of-creation',CrabNebula:'crab-nebula',
    CosmicCliffs:'cosmic-cliffs',CassiopeiaA:'cassiopeia-a'
};
const local=values=>SiteLanguage.phrase(values);
const directory=()=>local(['Nebulae & clusters','星云与星团','Nebulosas e aglomerados','Nebulosas y cúmulos','Tinh vân và cụm sao','Nébuleuses et amas']);
const enterLabel=()=>local(['Fly to','飞向','Voar até','Volar a','Bay đến','Voler vers']);
const openLabel=()=>local(['Open directly','直接打开','Abrir diretamente','Abrir directamente','Mở trực tiếp','Ouvrir directement']);
function element(tag,cls,root){
    const node=document.createElement(tag);
    node.className=cls;
    root.append(node);
    return node;
}
function catalogue(lang){
    const list=[];
    for(const [id,slug] of Object.entries(routes)){
        // The centre of the Hyades comes from the bundled Gaia cluster fit.
        const item=id==='Hyades'?{ra:66.70864584,dec:16.0807978,ly:47.19066*3.26156}
            :window.SkyCatalog?.findSkyTarget(id);
        if(!item)continue;
        const name=id==='Hyades'?local(['Hyades','毕星团','Híades','Híades','Hyades','Hyades']):
            lang==='zh'?item.zh:SiteLanguage.t(item.en).replace(/ \((?:M\d+|Cas A|NGC 3324)\)$/,'');
        const at=NearbyScene.position(item.ra,item.dec,item.ly).map((v,i)=>v/lyPerKpc+(i?0:sunX));
        const query=new URLSearchParams({lang,from:'galaxy',arrive:1});
        const cluster=slug==='star-cluster';
        if(cluster)query.set('target',id);
        list.push({id,name,at,ly:item.ly,url:'/'+slug+'.html?'+query,
            image:'/'+(cluster?'models/clusters/':'textures/deep-sky/')+id+'.webp'});
    }
    return list;
}

export function destinations({dialog,lang,w,signal,flyTo}){
    const list=catalogue(lang);
    const pins=element('div','mw-objects',dialog);
    const tools=dialog.querySelector('.mw-tools');
    const toggle=element('button','mw-index',tools);
    tools.prepend(toggle);
    toggle.type='button';
    toggle.title=directory();
    toggle.setAttribute('aria-label',directory());
    toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3c0 5-2 7-7 7 5 0 7 2 7 7 0-5 2-7 7-7-5 0-7-2-7-7ZM18 13v8m-4-4h8M19 3v4m-2-2h4"/></svg>';
    element('span','',toggle).textContent=directory();
    const panel=element('div','mw-directory',dialog);
    panel.id='mw-directory';
    toggle.setAttribute('aria-controls',panel.id);
    element('div','mw-index-title',panel).textContent=directory();
    function show(open){
        panel.hidden=!open;
        toggle.setAttribute('aria-expanded',String(open));
    }
    show(false);
    toggle.onclick=()=>show(panel.hidden);
    dialog.addEventListener('pointerdown',e=>{
        if(!panel.hidden&&!toggle.contains(e.target)&&!panel.contains(e.target))show(false);
    },{capture:true,signal});
    panel.addEventListener('wheel',e=>e.stopPropagation(),{passive:true,signal});
    dialog.addEventListener('keydown',e=>{
        if(!panel.hidden&&e.key==='Escape'){
            e.stopImmediatePropagation();e.preventDefault();show(false);toggle.focus();
        }
    },{capture:true,signal});
    const meter=document.createElement('canvas').getContext('2d');
    if(meter)meter.font='500 13px system-ui,sans-serif';
    const number=new Intl.NumberFormat(lang,{maximumFractionDigits:0});
    for(const item of list){
        const {name,id,at,ly,url}=item;
        const link=element('a','',panel);
        element('span','',link).textContent=name;
        element('small','',link).textContent=number.format(ly)+' '+w.ly;
        const pin=item.pin=element('a','mw-object',pins);
        pin.textContent=name;
        pin.hidden=true;
        item.width=Math.ceil(meter?.measureText(name).width||100)+34;
        for(const a of [pin,link]){
            a.href=url;
            a.dataset.object=id;
            a.setAttribute('aria-label',enterLabel()+' '+name);
            a.onclick=e=>{
                if(e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
                e.preventDefault();
                if(!panel.hidden){show(false);toggle.focus({preventScroll:true})}
                flyTo({id,at,local:item});
            };
        }
    }
    draw.find=id=>list.find(entry=>entry.id===id);
    draw.reopen=id=>{
        const item=draw.find(id);
        if(item)flyTo({id,at:item.at,local:item});
    };
    return draw;
    function draw(view,span,enabled,inside){
        toggle.hidden=!inside;
        if(!inside)show(false);
        const hide=!inside||!enabled||span<115||span>96000;
        if(hide){pins.hidden=true;return}
        pins.hidden=false;
        const width=innerWidth,height=innerHeight;
        const occupied=[];
        const screen=at=>{
            const p=project(at,view);
            return p&&[(1+p[0])*width/2,(1-p[1])*height/2];
        };
        for(const at of [[sunX,0,0],[0,0,0]]){
            const p=screen(at);
            if(p)occupied.push([p[0]-16,p[0]+(at[0]?69:124),p[1]]);
        }
        for(const {pin,at,width:size,ly} of list){
            const p=span>=.47*ly&&span<=ly*10&&screen(at);
            if(!p){pin.hidden=true;continue}
            const [x,y]=p,flip=x+size>width-12;
            const l=flip?x-size+10:x-10,r=l+size;
            const clear=l>8&&r<width-8&&y>91&&y<height-(width<760?166:118)&&
                !occupied.some(([a,b,c])=>Math.abs(y-c)<43&&l<b+10&&r>a-10);
            pin.hidden=!clear;
            if(!clear)continue;
            occupied.push([l,r,y]);
            pin.classList.toggle('mw-flip',flip);
            pin.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) translate('+(flip?'calc(-100% + 10px)':'-10px')+',-50%)';
        }
    };
}

// Reuse only known first-party renderers. No iframe URL comes from a query or event.
const peers={M33:'TriangulumGalaxy',M31:'AndromedaGalaxy'};
const neighbors={TriangulumGalaxy:'M33',LMC:'LMC',SMC:'SMC'};
const clouds=['Orion','Rosette','Homunculus','G292','E0102'];
export function sceneFor(key,lang){
    const id=Object.hasOwn(peers,key)?peers[key]:key;
    if(!id)return;
    const query=new URLSearchParams({lang,from:'galaxy',arrive:'1'});
    let file,image,name=id;
    if(Object.hasOwn(neighbors,id)){
        name=neighbors[id];file='nearby-galaxies';
        query.set('target',name);query.set('from','group');query.set('quality','balanced');
    }else if(clouds.includes(id)){
        file='nebula-flight';query.set('target',id);
        if(id==='E0102')query.set('from','group');
        image='/models/'+(clouds.indexOf(id)>2?'remnants':'cloud-flight')+'/'+id+'.webp';
    }else if(Object.hasOwn(routes,id)){
        file=routes[id];
        if(file==='star-cluster'){
            query.set('target',id);image='/models/clusters/'+id+'.webp';
        }
    }else if(id==='AndromedaGalaxy'){
        name='M31';file='local-group';query.set('target',id);query.set('photo','wide');
        image='/textures/deep-sky/AndromedaWide.webp';
    }else return;
    return {name,id,url:'/'+file+'.html?'+query,image:image||'/textures/deep-sky/'+id+'.webp'};
}

function settled(doc){
    return doc.body.dataset.arrival==='ready'&&
        !['error','unsupported','loading'].includes(doc.body.dataset.scene);
}

// Keep the outer camera and its exact DOM mounted. Stop the progress monitor
// on first paint; only a fallback needs to listen for a later successful retry.
export function visit({dialog,ride,signal,schedule,back,next,source='galaxy'}){
    const {name,url,image,id,mapped}=ride.local;
    const started=performance.now();
    const analytics=window.SiteAnalytics||(window.frameElement?.hasAttribute('data-deep-host')?window.parent.SiteAnalytics:null);
    const track=(name,fields={})=>analytics?.track(name,{
        source,target_id:id,language:SiteLanguage.read(),...fields
    });
    track('deep_enter');
    const shell=element('div','mw-arrival',dialog);
    const preview=element('img','mw-portrait',shell);
    preview.alt='';preview.hidden=!!mapped;
    if(!mapped){preview.src=image;preview.onerror=()=>preview.hidden=true}
    const status=element('div','mw-journey',shell);
    const text=element('span','',status);
    text.setAttribute('role','status');
    text.textContent=enterLabel()+' '+name;
    const caption=element('small','',status);
    caption.textContent=local(['Catalogue position · 3D model','星表定位 · 三维模型','Posição do catálogo · Modelo 3D','Posición de catálogo · Modelo 3D','Vị trí danh mục · Mô hình 3D','Position du catalogue · Modèle 3D']);
    const direct=element('a','',status);
    direct.href=url;direct.textContent=openLabel()+' ↗';direct.hidden=true;
    const frame=document.createElement('iframe');
    frame.id='scale-viewport';
    frame.title=name;
    frame.inert=true;
    frame.setAttribute('data-deep-host','');
    frame.dataset.returnLabel=back;
    if(dialog.dataset.parentGalaxy)frame.dataset.parentGalaxy=dialog.dataset.parentGalaxy;
    frame.setAttribute('data-hold-arrival','');
    frame.src=url;
    const ctl=new AbortController();
    const listen=(root,type,fn)=>root.addEventListener(type,fn,{signal:ctl.signal,capture:true,passive:false});
    let ready=false,shown=false,failed=false,reported=false,retry;
    const bar=dialog.querySelector('.mw-chrome');
    const exit=dialog.querySelector('.mw-back');
    const label=exit.lastChild,old=label.textContent;
    label.textContent=back;
    exit.focus({preventScroll:true});
    const timer=setTimeout(()=>{direct.hidden=false},6500);
    const poll=setInterval(check,80);
    const neighbor=url.startsWith('/nearby-galaxies.html?');
    let limit=setTimeout(fail,24000),received=0,decoding=false;
    function clear(){
        clearInterval(poll);clearTimeout(limit);clearTimeout(timer);
        retry?.disconnect();
    }
    function fail(){
        if(ready||ctl.signal.aborted)return;
        failed=true;clear();frame.remove();track('deep_arrival_error');
        text.textContent=name;direct.hidden=false;
    }
    function report(){
        if(reported||!shown||ride.reverse||ctl.signal.aborted)return;
        if(settled(frame.contentDocument)){
            retry?.disconnect();reported=true;
            track('deep_arrival_ready',{load_ms:Math.round(performance.now()-started)});
        }else if(!retry){
            track('deep_arrival_fallback');
            retry=new MutationObserver(report);
            retry.observe(frame.contentDocument.body,{attributes:true,attributeFilter:['data-scene','data-arrival']});
        }
    }
    function check(){
        if(ready||failed||ctl.signal.aborted||ride.reverse)return;
        const doc=frame.contentDocument;
        if(!doc?.body||doc.URL==='about:blank')return;
        const {state,arrival}=doc.body.dataset;
        if(neighbor&&Number(doc.body.dataset.received)>received){
            received=Number(doc.body.dataset.received);
            clearTimeout(limit);limit=setTimeout(fail,24000);
            const percent=doc.querySelector('#progress b')?.textContent;
            if(percent)caption.textContent=local(['3D model','三维模型','Modelo 3D','Modelo 3D','Mô hình 3D','Modèle 3D'])+' '+percent;
        }
        if(neighbor&&doc.body.dataset.decoding&&!decoding){
            decoding=true;clearTimeout(limit);limit=setTimeout(fail,49000);
        }
        if(state==='error'||state==='unsupported'||(doc.body.dataset.scene==='error'&&arrival!=='fallback')){fail();return}
        if(arrival!=='ready'&&arrival!=='fallback')return;
        ready=true;clear();direct.hidden=true;
        const atEdge=outward();
        const inspecting=()=>doc.body.hasAttribute('data-photo')||doc.body.hasAttribute('data-comparing')||doc.body.hasAttribute('data-clean')||
             doc.querySelector('dialog[open], [aria-expanded="true"]');
        listen(doc,'wheel',e=>{
            if(atEdge(e,doc.body.dataset.outer==='1'&&!inspecting()&&e.target.tagName==='CANVAS')){
                e.preventDefault();e.stopImmediatePropagation();ride.reverseNow();
            }
        });
        listen(doc,'deep-hop',e=>next(e.detail?.target));
        listen(doc,'deep-exit',()=>ride.reverseNow());
        listen(doc,'click',e=>{
            if(e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
            const peer=e.target.closest?.('#cluster-nav button[data-cluster]');
            if(peer){
                e.preventDefault();e.stopImmediatePropagation();next(peer.dataset.cluster);return;
            }
            const a=e.target.closest?.('a[href]');
            // The SMC viewer owns its E0102 subview. Its button and sources
            // link must get the click before any top-level navigation.
            if(!a||a.hasAttribute('data-child-flight'))return;
            if(a.matches('#home,#back')){
                e.preventDefault();e.stopImmediatePropagation();ride.reverseNow();
            }else if(a.id==='flight-next'&&['/star-cluster.html','/nebula-flight.html'].includes(a.pathname)){
                e.preventDefault();e.stopImmediatePropagation();next(new URL(a.href).searchParams.get('target'));
            }else if(a.target!=='_blank'&&a.origin===location.origin&&a.pathname!==doc.location.pathname){
                e.preventDefault();e.stopImmediatePropagation();location.assign(a.href);
            }
        });
        listen(doc,'keydown',e=>{
            if(e.key!=='Escape'||inspecting())return;
            e.stopImmediatePropagation();e.preventDefault();ride.reverseNow();
        });
        schedule();
    }
    let stopped=false;
    function retreat(){
        if(stopped)return;
        stopped=true;
        clear();
        frame.inert=true;
        shell.classList.add('mw-leaving');
        try{
            frame.contentDocument?.dispatchEvent(new Event('deep-save'));
            frame.contentWindow?.DeepTrail?.save();
        }catch{}
        if(shown)track('deep_return');
        else if(!failed)track('deep_arrival_cancel');
    }
    function dispose(){
        if(ctl.signal.aborted)return;
        retreat();ctl.abort();
        shell.remove();bar.inert=false;label.textContent=old;
    }
    signal.addEventListener('abort',dispose,{once:true,signal:ctl.signal});
    ride.finish=dispose;ride.retreat=retreat;
    ride.paint=(k,p)=>{
        if(!mapped){
            const x=p?(p[0]+1)*50:50,y=p?(1-p[1])*50:50;
            preview.style.transform='translate3d('+x+'vw,'+y+'vh,0) translate(-50%,-50%) scale('+(.03+.97*k*k)+')';
            preview.style.opacity=String(p?Math.min(1,k*2):0);
        }
        if(stopped||k<1||!ready||shown)return;
        shown=true;
        shell.classList.add('mw-landed');
        frame.removeAttribute('data-hold-arrival');
        frame.inert=false;bar.inert=true;
        frame.focus({preventScroll:true});
        report();
    };
    shell.append(frame);
}
