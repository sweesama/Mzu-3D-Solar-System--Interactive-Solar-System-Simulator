// A tab owns its exact return view. The optional local log only holds the
// latest visit per destination. Never store full URLs, referrers or page text.
(() => {
    'use strict';
    const paths = {
        nearby:'nearby-stars', galaxy:'nearby-stars', group:'local-group', cosmic:'cosmic-journey',
        M31:'local-group',LMC:'nearby-galaxies',SMC:'nearby-galaxies',M33:'nearby-galaxies',
        Hyades:'star-cluster', Pleiades:'star-cluster',
        Orion:'nebula-flight', Rosette:'nebula-flight', Homunculus:'nebula-flight',
        G292:'nebula-flight', E0102:'nebula-flight',
        CrabNebula:'crab-nebula', CassiopeiaA:'cassiopeia-a', OrionNebula:'orion-nebula',
        RingNebula:'ring-nebula', CosmicCliffs:'cosmic-cliffs', PillarsOfCreation:'pillars-of-creation',
        HorseheadNebula:'observatory', Westerlund2:'observatory', ButterflyNebula:'observatory', OmegaCentauri:'observatory'
    };
    const known = id => typeof id === 'string' && Object.hasOwn(paths,id);
    const logKey = 'mzu-deep-trail-v1', transferKey = 'mzu-deep-hop';
    const path = location.pathname;
    const scene = id => known(id) && path === '/'+paths[id]+'.html';
    const isViewer = Object.keys(paths).some(scene);
    function load() {
        try {
            const saved = JSON.parse(localStorage.getItem(logKey));
            const ids = new Set();
            const visits = Array.isArray(saved?.visits) ? saved.visits.filter(v => {
                if (!known(v?.id) || ids.has(v.id) || !Number.isFinite(v.at) ||
                    !v.data || typeof v.data !== 'object' || Array.isArray(v.data)) return false;
                ids.add(v.id);
                return true;
            }) : [];
            return {visits, disabled:saved?.disabled === true};
        } catch { return {visits:[],disabled:false}; }
    }
    function write(log) {
        try {
            if (!log.disabled && !log.visits.length) localStorage.removeItem(logKey);
            else localStorage.setItem(logKey,JSON.stringify(log));
            return true;
        } catch { return false; }
    }
    const groups=['AndromedaGalaxy','TriangulumGalaxy','LMC','SMC','pair','m31m33'];
    const filters={
        M33:{quality:['balanced','high']},
        group:{target:groups,photo:['wide','detail'],reverse:['1']},
        galaxy:{stop:/^[A-Za-z0-9]{1,32}$/,band:['combo','hubble','chandra','spitzer','core'],compare:['hubble','chandra','spitzer']},
        cosmic:{stop:['earth','moon','sun','neptune','heliopause','proxima','center','andromeda','triangulum'],
            view:['zoom'], labels:['off'], calendar:['off'], yaw:[-3.142,3.142], tilt:[-1.35,1.35], jd:[1721425.5,2817152.5]},
        observatory:{view:['2'],detail:[1,99]}
    };
    // Only keep the parameters needed to construct this specific viewer.
    function fields(id, input) {
        const rules=filters[id] || filters[paths[id]] || {};
        const out={};
        for (const [key,rule] of Object.entries(rules)) {
            const value=input?.[key];
            if (typeof value !== 'string') continue;
            if (rule instanceof RegExp ? rule.test(value) : typeof rule[0]==='number' ?
                value.trim() && +value>=rule[0] && +value<=rule[1] : rule.includes(value)) out[key]=value;
        }
        return out;
    }
    function link(visit,from) {
        const {id,data}=visit;
        if (!known(id)) return '';
        const p=new URLSearchParams(fields(id,visit.params));
        p.set('lang',SiteLanguage.read());
        if (['star-cluster','nebula-flight','observatory','nearby-galaxies'].includes(paths[id])) p.set('target',id);
        if (id==='M31') {p.set('target','AndromedaGalaxy');p.set('model','M31');}
        if (id==='galaxy') p.set('view','galaxy');
        if (id==='cosmic' && Number.isFinite(data.progress)) p.set('progress',data.progress);
        if (paths[id]==='star-cluster'||paths[id]==='nebula-flight') {
            if (data.progress>0 && data.progress<=1) p.set('at',Math.round(data.progress*1000)/10);
            if (data.section>0 && data.section<=1) p.set('cut',Math.round(data.section*100));
        }
        p.set('from',from);
        return '/'+paths[id]+'.html?'+p;
    }

    function replace(value) {
        try { history.replaceState({...history.state,...value},''); } catch { /* Read-only history. */ }
    }
    const index=()=>window.navigation?.currentEntry?.index;
    function takeTransfer() {
        try {
            const hop=JSON.parse(sessionStorage.getItem(transferKey));
            if (!hop || hop.to!==path) return;
            sessionStorage.removeItem(transferKey);
            if (Date.now()-hop.time>120000 || hop.time>Date.now()+1000) return;
            if (hop.index!=null && index()!=null && index()!==hop.index+1) return;
            if (document.referrer) {
                const ref=new URL(document.referrer);
                if (ref.origin!==location.origin || ref.pathname!==hop.from) return;
            }
            return hop;
        } catch { /* Private tabs can still use their history entry. */ }
    }
    const arrival=takeTransfer();
    if (arrival) replace({deepParent:arrival});
    // A resume link can come from several places. Keep the ordinary href
    // meaningful for a new tab, while Back in this tab restores the exact page.
    const source=history.state?.deepParent;
    if(isViewer && known(source?.resume) && ['/passport.html','/deep-space.html'].includes(source.from)){
        const passport=source.from==='/passport.html';
        const names=passport?['Passport','探索护照','Passaporte','Pasaporte','Hộ chiếu','Passeport']:
            ['Deep space','深空探索','Espaço profundo','Espacio profundo','Không gian sâu','Ciel profond'];
        const install=()=>{
            const a=document.querySelector('a#back,a#home,a.cosmic-home');
            if(!a)return;
            function sync(){
                const label=SiteLanguage.phrase(names);
                const href=source.from+'?lang='+SiteLanguage.read()+(passport?'#deep-log':'#trail-strip');
                const span=a.querySelector('.return-label,.back-label,#back,span:last-of-type');
                if(span && span.textContent!==label)span.textContent=label;
                if(a.getAttribute('href')!==href)a.setAttribute('href',href);
                if(a.getAttribute('aria-label')!==label)a.setAttribute('aria-label',label);
                if(a.title!==label)a.title=label;
            }
            // Viewers replace their own return labels when changing scales or languages.
            new MutationObserver(sync).observe(a,{attributes:true,attributeFilter:['href','aria-label'],childList:true,subtree:true});
            window.addEventListener('site-language-change',sync);
            sync();
        };
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});
        else install();
    }
    // The M31 camera lives inside another viewer. It does not own a URL or
    // a pagehide listener, and must never overwrite the outer map snapshot.
    function recordM31(data){
        const log=load();
        if(log.disabled)return;
        const pinned=log.visits.some(v=>v.id==='M31'&&v.pinned);
        log.visits=[{id:'M31',at:Date.now(),data,params:{},pinned},...log.visits.filter(v=>v.id!=='M31')];
        write(log);
    }
    function read(id) {
        if (!scene(id)) return null;
        const entry=history.state?.deepView;
        if (entry?.id===id) {
            if(paths[id]==='nebula-flight'){
                const params=new URLSearchParams(location.search);
                if(Math.round(entry.data?.progress*1000)!==Math.round(Number(params.get('at'))*10) ||
                   Math.round(entry.data?.section*100)!==Number(params.get('cut')))return null;
            }
            return entry.data;
        }
        if (arrival?.resume===id || (paths[id]==='nearby-galaxies' && window.frameElement?.hasAttribute('data-deep-host') && !new URLSearchParams(location.search).has('view'))) return load().visits.find(v=>v.id===id)?.data || null;
        return null;
    }
    let capture, dirty=false, timer, last='', readyAt=0, activeId;
    function save() {
        if (!capture) return;
        const shot=capture();
        if (!scene(shot?.id) || !shot.data) return;
        const {id,data}=shot;
        const params=fields(id,shot.params || Object.fromEntries(new URLSearchParams(location.search)));
        const signature=JSON.stringify([id,data,params]);
        if (signature.length>8192) return;
        if (signature!==last && id===activeId) dirty=true;
        if (signature!==last || history.state?.deepView?.id!==id) {
            replace({deepView:{id,data}});
            last=signature;
        }
        if (!dirty) return;
        dirty=false;
        const log=load();
        if (log.disabled) return;
        const old=log.visits.find(v=>v.id===id);
        const current={id,at:Date.now(),data,params,pinned:old?.pinned===true};
        log.visits=[current,...log.visits.filter(v=>v.id!==id)];
        if (write(log)) activeId=id;
    }
    // Clearing history in another tab must not be undone by a stale pagehide.
    window.addEventListener('storage',e=>{
        if (!e.key||e.key===logKey) {activeId=null;dirty=false;readyAt=0;}
    });
    function edit(event) {
        if (!readyAt) readyAt=performance.now();
        if (document.querySelector('.mw-portal[open],.m31-view[open]')) return;
        if (event.target.closest?.('a[href],#lang-toggle,#site-language-panel,#share-flight')) return;
        if (event.type==='keydown' && ['Tab','Shift','Control','Meta','Alt','Escape'].includes(event.key)) return;
        dirty=true;
        if (!timer) timer=setTimeout(()=>{timer=0;save()},850);
    }
    function flush() {
        clearTimeout(timer);
        timer=0;
        if (!capture) return;
        // Capture late playback frames, even when there was just one play click.
        if (readyAt && performance.now()-readyAt>=1200 && !activeId && window===top) {
            const shot=capture();
            if (shot && !load().visits.some(v=>v.id===shot.id)) dirty=true;
        }
        save();
    }
    function watch(reader) {
        if (!isViewer || capture) return;
        capture=reader;
        if(!document.hidden)readyAt=performance.now();
        for (const ev of ['pointerup','keydown','input','wheel','click']) {
            document.addEventListener(ev,edit,{capture:true,passive:true});
        }
        window.addEventListener('pagehide',flush);
        document.addEventListener('visibilitychange',()=>{
            if(document.hidden){flush();readyAt=0}
            else readyAt=performance.now();
        });
    }

    const solar = pathname => /^\/(?:zh-cn\/|vi\/|fr\/|es\/|pt-br\/)?(?:(?:mercury|venus|earth|mars|jupiter|saturn|uranus|neptune|index)\.html)?$/.test(pathname);
    const routes=new Set([...Object.values(paths),'deep-space','passport'].map(p=>'/'+p+'.html'));
    function route(e) {
        if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const a=e.target.closest?.('a[href]');
        if (!a || a.download || (a.target && a.target!=='_self')) return;
        const to=new URL(a.href,location.href);
        if (to.origin!==location.origin || !(routes.has(to.pathname)||solar(to.pathname))) return;
        flush();
        // ZoomNavigation has already handled same-language history returns.
        // Its fallback href carries the new language and exact camera state.
        if(window.ZoomNavigation?.fromZoom&&a.id==='back'&&to.pathname==='/cosmic-journey.html')return;
        const parent=history.state?.deepParent;
        const steps=path==='/nearby-stars.html' ? history.state?.mapSteps||0 : 0;
        const distance=steps+1;
        if (parent && a.matches('#back,#home,.cosmic-home,#mw-link') && window.navigation?.canGoBack!==false &&
            Number.isSafeInteger(steps) && steps>=0 && history.length>distance &&
            (parent.index==null||index()==null||parent.index+distance===index()) &&
            (parent.from===to.pathname ||
             (solar(parent.from) && solar(to.pathname) && to.searchParams.has('deep')))) {
            // Preserve the exact map / solar history entry even after a
            // language switch. Only this tab's explicit return consumes it.
            const lang=window.SiteLanguage?.read();
            if(parent.lang && lang && parent.lang!==lang){
                try {
                    sessionStorage.setItem('mzu-deep-return-lang',JSON.stringify({
                        path:parent.from,index:parent.index,lang,time:Date.now()
                    }));
                } catch { return; } // Fall back to the viewer's localized href.
            }
            e.preventDefault();
            history.go(-distance);
            return;
        }
        if (path===to.pathname && location.search===to.search) return;
        const hop={from:path,to:to.pathname,index:index(),time:Date.now(),lang:window.SiteLanguage?.read()};
        if (known(a.dataset.resume)) hop.resume=a.dataset.resume;
        try { sessionStorage.setItem(transferKey,JSON.stringify(hop)); } catch { /* use standard href */ }
    }
    window.addEventListener('click',route);
    window.DeepTrail=Object.freeze({watch,save,read,load,write,link,known,recordM31});
})();
