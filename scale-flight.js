// Loaded on demand. Keep the WebGL scene alive behind a single, same-origin
// atlas, with one top-level history entry for the entire visit.
const copy={
    en:['Cosmic scale journey','Opening the scale map…','Distances to scale · Small bodies enlarged','Return'],
    zh:['宇宙尺度之旅','正在打开尺度地图…','距离按比例显示 · 小天体适当放大','返回'],
    pt:['Viagem pela escala cósmica','Abrindo o mapa…','Distâncias em escala · Pequenos astros ampliados','Voltar'],
    es:['Viaje por la escala cósmica','Abriendo el mapa…','Distancias a escala · Astros pequeños ampliados','Volver']
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
let active;

export function enter(url,forward=false){
    // A fast Forward can arrive while the reverse camera move is still
    // running. Finish it before restoring the selected history entry.
    if(active?.closing)active.cleanup();
    if(active)return;
    const initialLang=SiteLanguage.read();
    const [title,loading,scale,back]=copy[initialLang]||copy.en.map(item=>SiteLanguage.t(item));
    const originalTitle=document.title;
    const dialog=document.createElement('dialog');
    dialog.id='scale-flight';
    dialog.translate=false;
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML='<div class="scale-status"><span role="status"></span><button type="button" autofocus>×</button></div>';
    const status=dialog.firstElementChild;
    const cancel=status.lastElementChild;
    cancel.setAttribute('aria-label',back);
    status.firstElementChild.textContent=loading;
    const frame=document.createElement('iframe');
    frame.id='scale-viewport';
    frame.title=title;
    frame.inert=true;
    const outward=url.searchParams.get('stop')==='heliopause'&&!url.searchParams.has('progress');
    let mounted=forward,closing=false,raf,timeout,flight,aim,portion=0,opacity=0;
    let language=initialLang;
    active={leave,cleanup,get closing(){return closing}};

    function cleanup(){
        closing=true;
        clearTimeout(timeout);
        cancelAnimationFrame(raf);
        flight?.restore();
        document.title=originalTitle;
        document.body.classList.remove('scale-away');
        dialog.close();
        dialog.remove();
        active=null;
    }
    function fallback(){
        if(closing)return;
        const route=mounted?location.href:url.href;
        cleanup();
        if(mounted)location.replace(route);
        else location.assign(route);
    }
    function requestReturn(){
        if(closing)return;
        if(mounted)history.back();
        else leave();
    }
    function leave(){
        if(closing)return;
        closing=true;
        clearTimeout(timeout);
        cancelAnimationFrame(raf);
        frame.atlas?.suspend();
        frame.inert=true;
        status.hidden=true;
        if(language!==initialLang){
            const home=new URL(location.href);
            home.searchParams.set('lang',language);
            history.replaceState(history.state,'',home);
            window.dispatchEvent(new Event('languagechange'));
        }
        // Retrace the atlas to an orbit that the live camera can match. A
        // cancelled departure or the distance guide only needs a short fade.
        const path=opacity===1&&flight&&!reduced.matches&&!document.hidden
            ?frame.atlas?.returnPath(flight.outerRadius):null;
        if((!portion&&!path)||reduced.matches||document.hidden){cleanup();return}
        const start=performance.now(),from=path?1:portion,alpha=opacity;
        const duration=path?.duration||0;
        let aligned=false;
        function step(now){
            const elapsed=Math.max(0,now-start);
            if(elapsed<duration){
                path.draw(elapsed/duration);
            }else{
                if(path&&!aligned){
                    path.draw(1);
                    aim=frame.atlas.anchor();
                    aligned=true;
                }
                const t=(elapsed-duration)/860;
                frame.style.opacity=String(alpha*(1-ease(t/.44)));
                flight?.draw(from*(1-ease((t-.14)/.86)),aim);
                if(t>=1){cleanup();return}
            }
            raf=requestAnimationFrame(step);
        }
        raf=requestAnimationFrame(step);
    }
    function sync(){
        if(closing||!mounted)return;
        const current=new URL(frame.contentWindow.location.href);
        if(current.origin!==location.origin||current.pathname!==url.pathname)return;
        language=frame.contentWindow.SiteLanguage.read();
        if(current.href!==location.href)history.replaceState(history.state,'',current);
        document.title=frame.contentDocument.title;
    }
    function arrive(){
        if(closing)return;
        opacity=1;
        frame.style.opacity='1';
        frame.inert=false;
        status.hidden=true;
        dialog.dataset.ready='';
        frame.contentWindow.focus();
    }
    function depart(){
        if(closing)return;
        if(!frame.atlas||frame.contentDocument?.body?.dataset.scene!=='ready'){fallback();return}
        clearTimeout(timeout);
        if(!mounted){
            history.pushState({scaleFlight:true},'',url);
            mounted=true;
        }
        sync();
        if(forward||reduced.matches||!flight){arrive();return}
        const startAt=outward?frame.atlas.approachStart(flight.outerRadius):1;
        if(outward)frame.atlas.approach(startAt);
        const duration=1000*(1-startAt);
        aim=frame.atlas.anchor();
        status.firstElementChild.textContent=scale;
        const start=performance.now();
        function step(now){
            const ms=now-start;
            if(portion<1){
                portion=ease(ms/1100);
                flight.draw(portion,aim);
            }
            opacity=ease((ms-830)/480);
            frame.style.opacity=String(opacity);
            status.style.opacity=String(1-ease((ms-700)/250));
            status.style.visibility=ms>=950?'hidden':'visible';
            if(duration&&ms>=1100){
                const part=ease((ms-1100)/duration);
                frame.atlas.approach(startAt+(1-startAt)*part);
            }
            if(ms<Math.max(1310,1100+duration))raf=requestAnimationFrame(step);
            else arrive();
        }
        raf=requestAnimationFrame(step);
    }
    dialog.addEventListener('cancel',event=>{event.preventDefault();requestReturn()});
    dialog.addEventListener('keydown',event=>event.stopPropagation());
    cancel.onclick=requestReturn;
    frame.addEventListener('scalereturn',requestReturn);
    frame.addEventListener('scalechange',sync);
    frame.addEventListener('load',depart,{once:true});
    frame.src=url.href;
    dialog.prepend(frame);
    document.body.append(dialog);
    dialog.showModal();
    flight=window.beginScaleFlight?.();
    document.body.classList.add('scale-away');
    timeout=setTimeout(fallback,18000);
}

window.addEventListener('popstate',event=>{
    if(event.state?.scaleFlight&&location.pathname==='/cosmic-journey.html'){
        enter(new URL(location.href),true);
    }else active?.leave();
});
