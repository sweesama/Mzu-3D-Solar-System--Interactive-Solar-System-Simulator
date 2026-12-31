// A modal camera for the atlas, the scale journey and secondary destinations.
// Parent views stay mounted; the only history change is the visit itself.
import {sceneFor,visit} from './passage-targets.js?v=2026123102';
import {flyM31} from './m31-entry.js?v=2026123102';
import {ramp} from './passage-stars.js?v=2026123020';
import {crossing} from './crossing.js?v=2026123101';

let active,styles;
function sheet(){
    if(styles)return styles;
    return styles=new Promise((resolve,reject)=>{
        const link=document.createElement('link');
        link.rel='stylesheet';link.href=new URL('./passage.css?v=2026123101',import.meta.url);
        link.onload=resolve;
        link.onerror=()=>{styles=null;link.remove();reject(Error('Flight styles unavailable'))};
        document.head.append(link);
    });
}

export async function openPortal(key,{lang=SiteLanguage.read(),origin,onMove,onEnd,source='atlas'}={}){
    const local=sceneFor(key,lang);
    if(!local)return false;
    const parent=active;
    if(parent&&!document.querySelector('.m31-view[open]'))return true;
    const original=location.href;
    await sheet();
    if(active!==parent||location.href!==original){onEnd?.();return true}
    const dialog=document.createElement('dialog');
    const title=SiteLanguage.phrase(['Return','返回','Voltar','Volver','Quay lại','Retour'],lang);
    dialog.className='mw-flight mw-portal';
    dialog.translate=false;
    dialog.innerHTML='<div class="mw-chrome"><div class="mw-bar"><button type="button" class="mw-back" autofocus><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button></div></div>';
    const back=dialog.querySelector('.mw-back');
    back.append(document.createTextNode(title));
    const trigger=document.activeElement;
    const ctl=new AbortController(),{signal}=ctl;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const ride={local,id:local.id,k:0,start:performance.now()};
    let raf,root,entry=false,cancelCrossing;
    const handle=(node,type,fn)=>node.addEventListener(type,fn,{signal});
    function close(){
        if(signal.aborted)return;
        cancelAnimationFrame(raf);cancelCrossing?.();ride.finish?.();
        ctl.abort();dialog.close();dialog.remove();
        active=parent;onEnd?.();
        if(trigger?.isConnected)trigger.focus({preventScroll:true});
    }
    function reverse(){
        if(signal.aborted||ride.reverse)return;
        ride.reverse=true;ride.retreat?.();cancelCrossing?.();
        if(entry&&history.state?.portal===ride.id)history.back();
        ride.start=performance.now();ride.initial=ride.k;
        schedule();
    }
    function schedule(){
        if(!signal.aborted&&!raf)raf=requestAnimationFrame(draw);
    }
    function draw(now){
        raf=0;
        const u=reduced.matches?1:ramp(0,ride.reverse?520:ride.via?1400:1050,now-ride.start);
        const k=ride.k=ride.reverse?ride.initial*(1-u):u;
        if(ride.reverse&&u===1){close();return}
        const p=!origin||ride.via?[0,0]:[(origin[0]*2/innerWidth-1)*(1-k),(1-origin[1]*2/innerHeight)*(1-k)];
        dialog.style.setProperty('--approach',String(k));
        if(!ride.via)onMove?.(k);
        ride.paint?.(k,p);
        if(k===1&&root){root.classList.add('m31-landed');root=null}
        if(u<1)schedule();
    }
    function next(key){
        const item=sceneFor(key,lang);
        if(signal.aborted||ride.reverse||!item||item.id===ride.id||item.id==='AndromedaGalaxy')return;
        const old=ride.id;
        ride.finish();cancelCrossing?.();
        ride.id=item.id;ride.local=item;ride.k=0;ride.via=old;ride.start=performance.now();
        if(entry)history.replaceState({...history.state,portal:item.id},'',location.href);
        mount();
        cancelCrossing=crossing(dialog,old,item.id,lang);
    }
    function mount(){
        dialog.setAttribute('aria-label',ride.local.name);
        dialog.dataset.approach=ride.id;
        visit({dialog,ride,signal,source,schedule,back:title,next});
        schedule();
    }
    handle(dialog,'cancel',e=>{e.preventDefault();e.stopPropagation();reverse()});
    handle(dialog,'keydown',e=>{
        e.stopPropagation();
        if(e.key==='Escape'){e.preventDefault();reverse()}
    });
    handle(back,'click',reverse);
    handle(window,'pagehide',close);
    ride.reverseNow=reverse;
    const m31=document.querySelector('.m31-view[open]');
    if(m31)dialog.dataset.parentGalaxy='M31';
    (m31||document.body).append(dialog);
    dialog.showModal();
    active=dialog;
    if(local.id==='AndromedaGalaxy'){
        // The native M31 renderer owns its own Back entry.
        const originalPhoto=()=>{
            if(signal.aborted||ride.reverse)return;
            close();location.assign(local.url);
        };
        flyM31(dialog,lang,{signal,source,reference:true,active:()=>!signal.aborted&&!ride.reverse,
            ready:node=>{root=node;schedule()},exit:photo=>photo?originalPhoto():reverse()
        }).catch(originalPhoto);
        schedule();
    }else{
        try{history.pushState({...history.state,portal:local.id},'',location.href);entry=true}catch{}
        handle(window,'popstate',()=>{entry=false;reverse()});
        mount();
        const from=new URLSearchParams(location.search).get('target');
        if(location.pathname==='/nearby-galaxies.html')cancelCrossing=crossing(dialog,from,local.id,lang);
    }
    return true;
}
