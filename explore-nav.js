// The site mark always opens the Solar System. The arrow retraces the
// visitor's own route, with a normal same-site link when history is unavailable.
(() => {
    'use strict';
    const doc=document;
    if (window !== top || doc.documentElement.dataset.explore==='solar') return;
    const $=s=>doc.querySelector(s);
    const lang=()=>window.SiteLanguage?.read()||'en';
    const phrase=a=>window.SiteLanguage?.phrase(a)||a[0];
    const homeNames=['Solar System','太阳系','Sistema Solar','Sistema Solar','Hệ Mặt Trời','Système solaire'];
    const previousNames=['Back','返回','Voltar','Volver','Quay lại','Retour'];
    const backIcon='<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m6-6-6 6 6 6"/></svg>';
    const mark='<img src="/favicon_io/android-chrome-192x192.png" width="23" height="23" alt="">';
    const formatHome=()=>'/'+({zh:'zh-cn/',fr:'fr/',vi:'vi/',es:'es/',pt:'pt-br/'}[lang()]||'');
    const path=location.pathname;
    const nav=window.navigation;
    const sameSite=url=>url && url.origin===location.origin && url.pathname!==path &&
        /^\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+\.html)?$/i.test(url.pathname);
    function previous(){
        const index=nav?.currentEntry?.index;
        // Selecting a place can add history entries inside a map. Skip
        // those while keeping browser Back/Forward on the map intact.
        if(index!=null && index>=0 && nav.entries){
            const entries=nav.entries();
            for(let i=index-1;i>=0;i--){
                const entry=entries[i];
                if(!entry?.url)break;
                const url=new URL(entry.url);
                if(url.origin!==location.origin)break;
                if(sameSite(url))return {path:url.pathname,key:entry.key};
            }
        }
        if(!doc.referrer)return null;
        const ref=new URL(doc.referrer);
        return sameSite(ref)?{path:ref.pathname,back:history.length>1 && nav?.canGoBack!==false}:null;
    }
    function follow(e){
        if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        const prev=previous();
        const link=e.currentTarget;
        if(!prev || new URL(link.href).pathname!==prev.path)return;
        if(prev.key){
            e.preventDefault();
            window.DeepTrail?.save();
            const target=link.href;
            nav.traverseTo(prev.key).committed.catch(err=>{
                if(err.name!=='AbortError')location.assign(target);
            });
        }else if(prev.back){
            e.preventDefault();
            history.back();
        }
    }
    function setLabel(a,name){
        a.setAttribute('aria-label',name);
        a.title=name;
    }
    function install(){
        const brand=$('.passport-brand,.expedition-header .brand,.sandbox-home,header .brand,header a.home');
        const back=$('a#back,a#home.brand-link,a.cosmic-home');
        const passport=$('.passport-header');
        const parent=previous();
        let refresh;
        if(passport){
            const a=$('#passport-back');
            const link=$('#passport-solar');
            if(!a||!link)return;
            a.hidden=!parent;
            a.addEventListener('click',follow);
            refresh=()=>{
                link.href=brand.href=formatHome();
                setLabel(brand,phrase(homeNames));
                if(!parent)return;
                a.href=parent.path+'?lang='+lang();
                a.querySelector('span').textContent=phrase(previousNames);
                setLabel(a,phrase(previousNames));
                // A return from a discovery should go to the existing walk,
                // even if the large Resume button is used instead of the arrow.
                if(/^\/(moon|\w+-expedition)\.html$/.test(parent.path)){
                    doc.querySelectorAll('#resume-button,.card-link').forEach(el=>{
                        if(new URL(el.href).pathname===parent.path)el.addEventListener('click',follow);
                    });
                }
            };
        }else if(back){
            // Preserve the viewer's own localized return destination (including
            // seven-stop routes and map context), independent from the site mark.
            const nav=doc.createElement('div');
            nav.className='explore-nav';
            const solar=doc.createElement('a');
            solar.className='explore-solar';
            solar.translate=false;
            solar.innerHTML=mark+'<span>3D Solar System</span>';
            back.before(nav);
            nav.append(back,solar);
            if(!back.querySelector('svg'))back.insertAdjacentHTML('afterbegin',backIcon);
            refresh=()=>{
                solar.href=formatHome();
                setLabel(solar,phrase(homeNames));
            };
        }else if(brand){
            if($('.expedition-header')){
                refresh=()=>{brand.href=formatHome();brand.title=phrase(homeNames)};
            }else{
                if(!parent)return;
                const holder=doc.createElement('div');
                holder.className='explore-pair';
                const link=doc.createElement('a');
                link.className='explore-previous';
                link.innerHTML=backIcon;
                link.addEventListener('click',follow);
                brand.before(holder);
                holder.append(link,brand);
                refresh=()=>{
                    link.href=parent.path+'?lang='+lang();
                    setLabel(link,phrase(previousNames));
                };
            }
        }
        if(!refresh)return;
        refresh();
        window.addEventListener('site-language-change',()=>queueMicrotask(refresh));
        window.addEventListener('pageshow',refresh);
    }
    if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',install,{once:true});
    else install();
})();
