(function(root) {
    'use strict';
    // Persist identifiers only. Destinations and labels always come from this catalogue.
    const catalogue = {
        'planet:mercury':['Mercury','水星','Mercúrio','Mercurio'],
        'planet:venus':['Venus','金星','Vênus','Venus'],
        'planet:earth':['Earth','地球','Terra','Tierra'],
        'planet:mars':['Mars','火星','Marte','Marte'],
        'planet:jupiter':['Jupiter','木星','Júpiter','Júpiter'],
        'planet:saturn':['Saturn','土星','Saturno','Saturno'],
        'planet:uranus':['Uranus','天王星','Urano','Urano'],
        'planet:neptune':['Neptune','海王星','Netuno','Neptuno'],
        'lab:jump':['Jump on other worlds','星球跳跃','Saltos em outros mundos','Saltos en otros mundos'],
        'lab:light':['Light speed','光速旅行','Velocidade da luz','Velocidad de la luz'],
        'lab:mass':['Solar mass','太阳质量','Massa solar','Masa solar'],
        'lab:eclipse':['Eclipses','日食与月食','Eclipses','Eclipses'],
        'lab:seasons':['Seasons','四季成因','Estações do ano','Estaciones del año'],
        'lab:volume':['Planet volumes','行星体积','Volume dos planetas','Volumen de los planetas'],
        'whatif:sun':['A vanishing Sun','太阳消失','O desaparecimento do Sol','La desaparición del Sol'],
        'whatif:moons':['Two moons','双月地球','Duas luas','Dos lunas'],
        'whatif:mass':['Changing the Sun’s mass','改变太阳质量','Mudança na massa do Sol','Cambiar la masa del Sol'],
        'whatif:jupiter':['Two stars','双恒星','Duas estrelas','Dos estrellas']
    };
    const copy = {
        planet:['Planet','行星','Planeta','Planeta'],
        lab:['Science lab','科学实验','Laboratório','Laboratorio'],
        whatif:['What if?','假如……','E se…?','¿Y si…?'],
        title:['My collection','我的收藏','Minha coleção','Mi colección'],
        saved:['Favorites','收藏','Favoritos','Favoritos'],
        recent:['Recently viewed','最近访问','Recentes','Recientes'],
        clear:['Clear history','清除最近记录','Limpar histórico','Borrar historial'],
        save:['Save to favorites','加入收藏','Adicionar aos favoritos','Añadir a favoritos'],
        remove:['Remove from favorites','取消收藏','Remover dos favoritos','Quitar de favoritos'],
        private:['Storage unavailable. Saved on this page only.','存储不可用，收藏仅在本页有效。','Armazenamento indisponível. Salvo apenas nesta página.','Almacenamiento no disponible. Solo se guarda en esta página.'],
        hint:['Use the bookmark on a planet or experiment to save it here.','点行星资料或实验上的书签，就能在这里找到它。','Use o marcador em um planeta ou experimento para salvá-lo aqui.','Usa el marcador de un planeta o experimento para guardarlo aquí.'],
        empty:['Planets and experiments you open will appear here.','最近打开的行星和实验会出现在这里。','Os planetas e experimentos recentes aparecerão aqui.','Los planetas y experimentos recientes aparecerán aquí.'],
        browse:['Explore the lab →','去实验室看看 →','Explorar o laboratório →','Explorar el laboratorio →'],
        manage:['Open my collection','查看我的收藏','Abrir minha coleção','Abrir mi colección']
    };
    const followUp={
        'planet:earth':'whatif:moons', 'planet:jupiter':'whatif:jupiter', 'planet:venus':'lab:seasons',
        'planet:mercury':'lab:mass', 'planet:mars':'lab:jump', 'planet:saturn':'lab:volume',
        'planet:uranus':'lab:seasons', 'planet:neptune':'lab:light',
        'lab:jump':'whatif:moons','lab:light':'whatif:sun','lab:mass':'whatif:mass',
        'lab:eclipse':'whatif:moons','lab:seasons':'whatif:sun','lab:volume':'whatif:jupiter'
    };
    const ids=Object.freeze(Object.keys(catalogue));
    const key='mzu-favorites-v1', recentKey='mzu-recent-v1';
    const local=new Map();
    const text=id=>root.SiteLanguage.phrase(copy[id] || catalogue[id]);
    const $=id=>document.getElementById(id);
    const known=id=>typeof id==='string' && Object.hasOwn(catalogue,id);
    let current;
    function read(name) {
        if(local.has(name)) return local.get(name);
        try {
            const values=JSON.parse(localStorage.getItem(name));
            if(Array.isArray(values)) return [...new Set(values.filter(known))].slice(0,name===key?ids.length:6);
        } catch { /* Storage may be disabled or unreadable. */ }
        return [];
    }
    function write(name,values) {
        try { localStorage.setItem(name,JSON.stringify(values)); local.delete(name); }
        catch { local.set(name,values); }
    }
    function url(id) {
        const [kind,slug]=id.split(':');
        if(kind==='planet') return './?focus='+catalogue[id][0];
        return (kind==='lab'?'experiments':'what-if')+'.html#'+slug;
    }
    const icon='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    function bookmark(button,id,values) {
        button.hidden=!known(id);
        if(button.hidden) return;
        const on=values.includes(id);
        button.setAttribute('aria-pressed',String(on));
        button.title=text(on?'remove':'save')+' · '+text(id);
        button.setAttribute('aria-label',button.title);
        if(!button.firstElementChild) button.innerHTML=icon;
        button.onclick=()=>{
            const saved=read(key);
            const removing=saved.includes(id);
            write(key,removing?saved.filter(item=>item!==id):[id,...saved]);
            const note=$('library-note');
            if(note) note.hidden=removing && !local.has(key);
            refresh();
            if(!button.isConnected) $('library-title')?.focus({preventScroll:true});
        };
    }
    function make(parent,tag,label) {
        const item=document.createElement(tag);
        if(label) item.textContent=label;
        parent.append(item);
        return item;
    }
    function renderList(box,items,saved) {
        const list=make(box,'ul');
        for(const id of items) {
            const row=make(list,'li');
            const link=make(row,'a');
            link.href=url(id);
            make(link,'small',text(id.split(':')[0]));
            make(link,'strong',text(id));
            const button=make(row,'button');
            button.className='library-mark';
            button.type='button';
            bookmark(button,id,saved);
        }
    }
    function refresh() {
        const saved=read(key);
        const related=$('related-experiment');
        if(related) {
            const dest=followUp[current];
            const row=related.closest('.related-lab');
            if(row) row.hidden=!dest;
            if(dest) {
                related.href=url(dest);
                related.textContent=text(dest.split(':')[0])+' · '+text(dest)+' ↗';
            }
        }
        const button=$('save-favorite');
        if(button) bookmark(button,current,saved);
        const note=$('library-note');
        if(note && !note.hidden) {
            if(local.has(key)) note.removeAttribute('href');
            else note.href='passport.html#library';
            note.hidden=!local.has(key) && !saved.includes(current);
            note.textContent=local.has(key)?text('private'):text('manage')+' →';
        }
        const section=$('library');
        if(!section) return;
        const recent=read(recentKey);
        section.replaceChildren();
        const title=make(section,'h2',text('title'));
        title.id='library-title'; title.tabIndex=-1;
        if(local.has(key)) make(section,'p',text('private'));
        for(const [label,entries] of [['saved',saved],['recent',recent]]) {
            const box=make(section,'div');
            const header=make(box,'div');
            make(header,'h3',text(label)+' · '+entries.length);
            if(label==='recent' && entries.length) {
                const clear=make(header,'button',text('clear'));
                clear.type='button';
                clear.onclick=()=>{write(recentKey,[]);refresh();$('library-title').focus({preventScroll:true});};
            }
            if(entries.length) renderList(box,entries,saved);
            else {
                make(box,'p',text(label==='saved'?'hint':'empty'));
                if(label==='saved') make(box,'a',text('browse')).href='experiments.html';
            }
        }
    }
    function visit(id,remember=true) {
        current=known(id)?id:null;
        if($('library-note')) $('library-note').hidden=true;
        if(current && remember && !document.body.classList.contains('embed-mode')) {
            const recent=read(recentKey);
            if(recent[0]!==id) write(recentKey,[id,...recent.filter(v=>v!==id)].slice(0,6));
        }
        refresh();
    }
    // Keep the scene on its own history entry. Only the next same-tab
    // destination gets a short-lived return address, never camera or audio data.
    const transitKey = 'mzu:expedition-origin';
    function rememberExcursion(readView) {
        root.addEventListener('click', event => {
            if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const a = event.target.closest?.('a[href]');
            if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
            const target = new URL(a.href);
            const deep = !!a.closest('#deep-sky');
            if (target.origin !== location.origin || (!deep && !/^\/(moon|(?:mercury|venus|mars|jupiter|saturn|uranus|neptune)-expedition)\.html$/.test(target.pathname))) return;
            const view = readView(a);
            const from = location.pathname;
            const trip = {from, hash:location.hash, to:target.pathname, at:Date.now(),
                voyage:view?.voyage?.route, focus:view?.focus, index:root.navigation?.currentEntry?.index};
            try {
                history.replaceState({...history.state, expeditionView:{from, hash:location.hash, view}}, '');
            } catch { /* The Back button can still use the in-memory page. */ }
            if (deep) return;
            try {
                sessionStorage.setItem(transitKey, JSON.stringify(trip));
            } catch { /* Referrer and history still work without storage. */ }
        });
    }
    function takeExcursion() {
        const saved = history.state?.expeditionView;
        if (!saved || saved.from !== location.pathname || saved.hash !== location.hash) return null;
        const state = {...history.state};
        delete state.expeditionView;
        try { history.replaceState(state, ''); } catch { /* Read-only history. */ }
        return saved.view;
    }
    root.addEventListener('pageshow', e => {
        if (e.persisted && history.state?.expeditionView) takeExcursion();
    });
    root.ExplorerLibrary=Object.freeze({ids,visit,refresh,rememberExcursion,takeExcursion});
    root.addEventListener('storage',e=>{if(!e.key || [key,recentKey].includes(e.key)) refresh();});
    root.addEventListener('pageshow',e=>{if(e.persisted) refresh();});
    const button=$('save-favorite');
    if(button) {
        const note=make(button.closest('.intro')?.querySelector('div') || button.parentElement,'a');
        note.id='library-note';note.hidden=true;note.href='passport.html#library';
        note.setAttribute('aria-live','polite');
        note.translate=false;
    }
    refresh();
})(window);
