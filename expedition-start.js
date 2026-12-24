(function () {
    'use strict';

    // Run before the external libraries. An unavailable engine cannot display
    // its own error, and a slow connection should still leave a way out.
    const overlay = document.getElementById('loading-overlay');
    const label = document.getElementById('loading-label');
    const options = document.createElement('div');
    options.className = 'loading-options';
    const world = location.pathname.match(/(?:^|\/)(moon|mercury|venus|mars|jupiter|saturn|uranus|neptune)(?:-expedition)?\.html$/)?.[1] || 'moon';
    const initialLanguage = window.SiteLanguage?.read() || 'en';
    // The existing expedition_start/discovery/complete events measure progress.
    // Add the landing and explicit return without counting background tabs as exits.
    const report = action => window.SiteAnalytics?.behaviorOnce?.('expedition-'+world+'-'+action,
        'expedition',action,{world,language:window.SiteLanguage?.read() || initialLanguage});
    report('open');
    document.getElementById('return-orbit')?.addEventListener('click',()=>report('exit'));
    options.innerHTML = '<a href=""><span class="lang-en">Retry</span><span class="lang-zh">重新加载</span></a>' +
        '<a href="gravity-sandbox.html"><span class="lang-en">Open 2D sandbox</span><span class="lang-zh">打开二维引力沙盒</span></a>';
    label.after(options);
    const zh = initialLanguage === 'zh';
    const heading = overlay.querySelector('.eyebrow');
    const prefix = { en: 'EXPEDITION', zh: '探索', pt: 'EXPEDIÇÃO', es: 'EXPEDICIÓN', vi:'THÁM HIỂM', fr:'EXPÉDITION' };
    const title = heading?.textContent;
    function updateOverlay(language) {
        if (heading) heading.textContent = title.replace('EXPEDITION', prefix[language]);
        const messages = ['Retry', 'Open 2D sandbox'];
        options.querySelectorAll('.lang-en').forEach((el,index) => {
            el.textContent = SiteLanguage.t(messages[index],language);
        });
    }
    updateOverlay(initialLanguage);
    const route = document.getElementById('field-card');
    if (route) {
        const toggle=document.createElement('button');
        toggle.type='button';
        toggle.id='route-toggle';
        toggle.setAttribute('aria-controls','station-description route-instruction');
        const labelToggle=()=>{
            const open=route.classList.contains('reading-route');
            toggle.setAttribute('aria-expanded',String(open));
            toggle.setAttribute('aria-label',open
              ?SiteLanguage.phrase(['Collapse route','收起路线说明','Recolher rota','Cerrar ruta','Thu gọn lộ trình','Réduire le parcours'])
              :SiteLanguage.phrase(['Route details','展开路线说明','Detalhes da rota','Detalles de la ruta','Chi tiết lộ trình','Détails du parcours']));
        };
        toggle.onclick=()=>{route.classList.toggle('reading-route');labelToggle()};
        route.append(toggle);
        labelToggle();
        window.addEventListener('site-language-change',labelToggle);
    }
    // Releasing a look gesture must not release a different finger on the
    // direction pad. Stop only on real focus loss or a mouse leaving the page.
    let suspended = false;
    window.ExpeditionInput = {
        get suspended() { return suspended; },
        bind(clearMovement, pressed) {
            const pause = () => { suspended = true; clearMovement(); };
            const resume = () => { suspended = false; };
            window.addEventListener('blur', pause);
            window.addEventListener('pagehide', pause);
            window.addEventListener('focus', resume);
            window.addEventListener('pageshow', resume);
            document.documentElement.addEventListener('pointerleave', event => {
                if (event.pointerType === 'mouse') clearMovement();
            });
            // Touch pad controls also work when focused from a keyboard.
            const hold = (button, action) => {
                button.addEventListener('keydown', event => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    pressed.add(action);
                });
                button.addEventListener('keyup', event => {
                    if (event.key === 'Enter' || event.key === ' ') pressed.delete(action);
                });
                button.addEventListener('blur', () => pressed.delete(action));
            };
            for (const button of document.querySelectorAll('[data-move]')) hold(button, button.dataset.move);
            if (['jupiter','saturn','uranus','neptune'].includes(world)) hold(document.getElementById('jump-button'), 'burn');
        }
    };

    // Save on departure, never in the animation loop. The browser's history
    // entry is per-tab. A deliberate resume from the passport may also use
    // the last local view when the original document has been discarded.
    const checkpointKey = 'mzu-expedition-view-v2-' + world;
    let snapshot;
    function saveView() {
        const view = snapshot?.();
        if (!view) return;
        try { history.replaceState({ ...history.state, walkView: view }, ''); } catch {}
        try { localStorage.setItem(checkpointKey, JSON.stringify(view)); } catch {}
    }
    function restoreView() {
        if (history.state?.walkView) return history.state.walkView;
        const ref = document.referrer && new URL(document.referrer);
        const returning = ref && ref.origin === location.origin && ref.pathname === '/passport.html';
        if (!returning && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return null;
        try { return JSON.parse(localStorage.getItem(checkpointKey)); } catch { return null; }
    }
    window.ExpeditionResume = {
        mount({ terrain, stations, discoveries, current, restore }) {
            snapshot = () => {
                const {walker,yaw,pitch,stationIndex,exploring} = current();
                if (!exploring || !walker) return null;
                return {world, x:walker.x, y:walker.y, z:walker.z, yaw:yaw % (2*Math.PI),
                    pitch, stationIndex, discovery:discoveries.selected};
            };
            const v = restoreView();
            if (!v || v.world !== world || ![v.x,v.y,v.z,v.yaw,v.pitch].every(Number.isFinite) ||
                Math.hypot(v.x,v.z) > (terrain.DRIFT_RADIUS ?? terrain.WALK_RADIUS) + 0.001 ||
                Math.abs(v.yaw)>2*Math.PI || Math.abs(v.pitch)>Math.PI/2 ||
                !Number.isInteger(v.stationIndex) || !stations[v.stationIndex]) return;
            if (Number.isFinite(terrain.MAX_ALTITUDE)) {
                v.y=Math.max(terrain.MIN_ALTITUDE, Math.min(terrain.MAX_ALTITUDE,v.y));
            }
            restore(v);
            document.querySelectorAll('[data-station]').forEach(button => {
                const active = Number(button.dataset.station) === v.stationIndex;
                button.classList.toggle('selected',active);
                button.setAttribute('aria-pressed',String(active));
            });
            discoveries.select(Number.isInteger(v.discovery) && v.discovery >= 0 &&
                v.discovery < discoveries.count ? v.discovery : v.stationIndex);
        }
    };
    window.addEventListener('pagehide',saveView);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)saveView()});
    document.addEventListener('click',event=>{
        const link=event.target.closest?.('a[href]');
        if (!link || new URL(link.href).pathname !== '/passport.html') return;
        saveView();
        // A restored browser tab can still contain the completed note.
        // Close it on return, without advancing to a different waypoint.
        if (link.matches('.daily-award') && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            window.addEventListener('pageshow', ({persisted}) => {
                if (!persisted) return;
                link.remove();
                document.getElementById('discovery-dialog')?.close();
            }, {once:true});
        }
    },true);
    window.addEventListener('site-language-change', event => updateOverlay(event.detail));
    if (['pt','es','vi','fr'].includes(initialLanguage)) {
        for (const el of overlay.querySelectorAll('[data-i18n]')) el.textContent = SiteLanguage.t(el.textContent);
    }
    if (zh) {
        document.documentElement.lang = 'zh-CN';
        label.textContent = '正在准备探索场景…';
        overlay.querySelector('[data-i18n="return"]').textContent = '返回太阳系';
    }

    // Only allow known same-origin entries. Never accept a redirect URL
    // from query parameters, arbitrary storage or an external referrer.
    function returnRoute() {
        const key = 'mzu:expedition-origin';
        let trip;
        try {
            const raw = sessionStorage.getItem(key);
            sessionStorage.removeItem(key);
            if (raw) trip = JSON.parse(raw);
        } catch { /* Storage is optional. */ }
        const ref = document.referrer && new URL(document.referrer);
        const own = ref && ref.origin === location.origin;
        const index = window.navigation?.currentEntry?.index;
        const fresh = trip?.to === location.pathname && Date.now()-trip.at < 120000 &&
            (trip.index == null || index == null || index === trip.index+1) && (!ref || (own && ref.pathname === trip.from));
        // Reloading to apply a quality setting must not lose the way back.
        const saved = history.state?.expeditionOrigin;
        if (!fresh) trip = saved?.to === location.pathname ? saved : null;
        if (!trip && own && ref.pathname !== location.pathname) {
            trip = {from:ref.pathname, to:location.pathname, hash:ref.hash, voyage:ref.searchParams.get('voyage')};
        }
        if (!trip) return;
        const path = trip.from;
        const planet = /^\/(?:zh-cn\/|vi\/|fr\/|es\/|pt-br\/)?(?:(mercury|venus|earth|mars|jupiter|saturn|uranus|neptune|index)\.html)?$/.exec(path);
        const article = /^\/distance\/(?:moon|mercury|venus|mars|jupiter|saturn|uranus|neptune)\/$/.test(path);
        const lab = path === '/experiments.html' || path === '/what-if.html';
        if (!planet && !lab && !article && path !== '/passport.html') return;
        const voyage = planet && ['short','1','full'].includes(trip.voyage);
        const target = new URL(path,location.origin);
        if (voyage) target.searchParams.set('voyage', trip.voyage === 'full' ? 'full' : '1');
        else if (planet && /^[\w -]{1,45}$/.test(trip.focus || '')) target.searchParams.set('focus',trip.focus);
        if (lab && /^#[a-z]+$/.test(trip.hash)) target.hash = trip.hash;
        if (fresh || !saved) {
            try { history.replaceState({...history.state,expeditionOrigin:trip},''); } catch { /* Optional. */ }
        }
        const labels = voyage ? ['Back to Voyage','返回旅程','Voltar à viagem','Volver al viaje','Về hành trình','Retour au voyage']
            : lab ? ['Back to experiment','返回实验','Voltar ao teste','Volver al ensayo','Về thí nghiệm','Retour au labo']
            : article ? ['Distances','返回距离页','Distâncias','Distancias','Khoảng cách','Distances']
            : path === '/passport.html' ? ['Passport','返回护照','Passaporte','Pasaporte','Hộ chiếu','Passeport']
            : ['Back to view','返回原视角','Voltar à vista','Volver a la vista','Về góc nhìn','Retour à la vue'];
        const header = document.getElementById('return-orbit');
        const loading = overlay.querySelector('a[data-i18n="return"]');
        function refresh() {
            const language = window.SiteLanguage?.read() || initialLanguage;
            target.searchParams.set('lang',language);
            const text = window.SiteLanguage?.phrase(labels,language) || labels[0];
            for (const link of [header,loading]) {
                if (!link) continue;
                link.href = target.href;
                link.translate = false;
                (link.querySelector('[data-i18n="return"]') || link).textContent = text;
            }
            if (header?.firstElementChild) header.firstElementChild.textContent = '←';
        }
        function goBack(event) {
            if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            if (history.length < 2 || window.navigation?.canGoBack === false) return;
            if (trip.index != null && index != null ? index !== trip.index+1 : !(own && ref.pathname === path)) return;
            event.preventDefault();
            history.back();
        }
        header?.addEventListener('click',goBack);
        loading?.addEventListener('click',goBack);
        refresh();
        document.addEventListener('DOMContentLoaded', refresh, {once:true});
        window.addEventListener('site-language-change',refresh);
    }
    returnRoute();

    setTimeout(() => {
        if (!overlay.hidden) overlay.classList.add('slow');
    }, 15000);
    document.addEventListener('DOMContentLoaded', () => {
        if (overlay.dataset.state) return;
        overlay.dataset.state = 'failed';
        label.dataset.i18n = 'loadingFailed';
        const currentLanguage = window.SiteLanguage?.read() || initialLanguage;
        label.textContent = currentLanguage === 'zh' ? '探索场景未能加载，请检查网络后重试。'
            : (window.WorldLocales?.translate('This expedition could not load. Check your connection and retry.', currentLanguage, world)
                || 'This expedition could not load. Check your connection and retry.');
    }, { once: true });
}());
