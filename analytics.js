(function exposeSiteAnalytics(root, factory) {
    // The scale viewer runs inside the live simulator. The host owns page
    // navigation and web vitals, and can relay the atlas's usual events.
    if (root?.frameElement?.id === 'scale-viewport' && root.parent.SiteAnalytics) {
        root.SiteAnalytics = root.parent.SiteAnalytics;
        return;
    }
    const analytics = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = analytics;
    if (root) root.SiteAnalytics = analytics;
    if (root && root.document && root.location) analytics.install(root);
}(typeof globalThis !== 'undefined' ? globalThis : this, function createSiteAnalytics(runtimeRoot) {
    const MEASUREMENT_ID = 'G-783407FTTB';

    function shouldLoad(location) {
        if (!location) return false;
        const protocol = String(location.protocol || '').toLowerCase();
        const host = String(location.hostname || '').toLowerCase();
        if (protocol === 'file:') return false;
        if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]' || host === '0.0.0.0') return false;
        if (host.endsWith('.local')) return false;
        return true;
    }

    // Report only fixed interface categories and timings. Never serialize event
    // targets, DOM selectors, text, URLs, metric IDs, city names or input values.
    const regions = [
        ['search','#cosmos-search-input,#cosmos-search-results,#quick-search-open'],
        ['guide','#experience-panel,#panel-open'], ['planet','#info-panel,#view-nav'],
        ['settings','#scene-controls,#settings-popover'], ['calendar','#calendar'],
        ['sky','#local-sky'], ['sandbox','#sandbox-saves,.sandbox-controls'],
        ['lesson','.lesson-card,#worksheet'], ['language','#site-language-panel,[data-language-control]'],
        ['scene','canvas'], ['controls','button,input,select,a']
    ];
    function region(node) {
        return regions.find(([,selector])=>node?.closest?.(selector))?.[0] || 'other';
    }
    function reportMetric({ name, rating, value, attribution = {} }) {
        if (!['INP','CLS','LCP'].includes(name) || !Number.isFinite(value) || value < 0) return;
        const data = {
            metric:name, rating:['good','poor','needs-improvement'].includes(rating)?rating:'unknown',
            // Layout shifts have no time unit. Store thousandths for GA4.
            value:Math.round(name === 'CLS' ? value * 1000 : value)
        };
        if (name === 'INP') {
            const target = attribution.interactionTarget;
            data.region = regions.some(([key])=>key===target) ? target : 'other';
            data.input_ms = Math.round(attribution.inputDelay);
            data.handler_ms = Math.round(attribution.processingDuration);
            data.paint_ms = Math.round(attribution.presentationDelay);
        }
        track('solar_web_vital',data);
    }
    function observeVitals(root) {
        if (!root.PerformanceObserver || !root.document?.head) return;
        const lib = root.document.createElement('script');
        lib.async = true;
        lib.fetchPriority = 'low';
        lib.src = '/vendor/web-vitals-6.2.3.js';
        lib.onload = () => {
            for (const key of ['onINP','onLCP','onCLS']) {
                root.webVitals?.[key]?.(reportMetric,{generateTarget:region});
            }
        };
        root.document.head.appendChild(lib);
    }

    function optedOut(root) {
        return root['ga-disable-' + MEASUREMENT_ID] === true ||
            root.navigator?.globalPrivacyControl === true ||
            (root.navigator?.doNotTrack ?? root.doNotTrack) === '1';
    }

    // One random draw per production document, shared with the scale iframe.
    // The renderer supplies its existing timestamp. No second animation loop,
    // per-frame allocations, precision device details or persistent sample ID.
    const samples = new Map();
    let sampled;
    function monitor(scene) {
        const root = runtimeRoot;
        if (!['solar','sandbox_2d','sandbox_3d','expedition','cluster','journey',
            'nebula_flight','nebula_view','nursery'].includes(scene) ||
            !['3dsolarsystem.net','www.3dsolarsystem.net'].includes(root.location?.hostname) ||
            !root.document || typeof root.gtag !== 'function' || optedOut(root)) return null;
        if (!(sampled ??= Math.random() < 0.25)) return null;
        if (samples.has(scene)) {
            const sample = samples.get(scene);
            sample.pause();
            return sample;
        }

        let last, firstQuality, endQuality, elapsed = 0, count = 0, slow = 0, longest = 0;
        let hidden = root.document.visibilityState === 'hidden' || !!root.document.hidden;
        let queued = false, done = false;
        function pause() { last = undefined; }
        function flush() {
            if (done || elapsed < 2000) return;
            done = true;
            root.document.removeEventListener?.('visibilitychange', visibility);
            root.removeEventListener?.('pagehide', leave);
            if (optedOut(root)) return;
            const fps = count * 1000 / elapsed;
            const ratio = slow / count;
            const rating = fps < 25 || ratio >= .1 || longest >= 500 ? 'poor' :
                fps >= 50 && ratio < .02 && longest < 200 ? 'good' : 'needs-improvement';
            try {
                track('solar_runtime', {
                    scene_kind:scene, rating, quality:firstQuality || 'unknown', quality_end:endQuality || 'unknown',
                    frame_count:count, active_ms:Math.round(elapsed), max_ms:Math.round(longest),
                    measured_fps:Math.round(fps), slow_pct:Math.round(ratio * 1000) / 10
                });
            } catch { /* Analytics must not interrupt rendering or navigation. */ }
        }
        function leave() { pause(); flush(); }
        function visibility() {
            hidden = root.document.visibilityState === 'hidden' || !!root.document.hidden;
            pause();
            if (hidden) flush();
        }
        function frame(now, quality) {
            if (done || queued || hidden) return;
            if (!Number.isFinite(now)) { pause(); return; }
            const delta = now - last;
            last = now;
            if (!(delta > 0 && delta <= 2500)) return;
            if (quality === 'low' || quality === 'balanced' || quality === 'high') {
                firstQuality ??= quality;
                endQuality = quality;
            }
            elapsed += delta;
            count++;
            if (delta > 50) slow++;
            if (delta > longest) longest = delta;
            if (elapsed < 10000) return;
            queued = true;
            if (root.requestIdleCallback) root.requestIdleCallback(flush, {timeout:1500});
            else root.setTimeout(flush, 0);
        }
        const sample = { frame, pause };
        samples.set(scene, sample);
        root.document.addEventListener('visibilitychange', visibility);
        root.addEventListener('pagehide', leave);
        return sample;
    }

    function install(root) {
        if (!shouldLoad(root && root.location) || optedOut(root)) return false;
        const script = root.document.createElement('script');
        script.async = true;
        script.fetchPriority = 'low';
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
        const loadProvider = () => { if (!optedOut(root)) root.document.head.appendChild(script); };
        root.dataLayer = root.dataLayer || [];
        function gtag() {
            if (optedOut(root)) return;
            // Keep shared simulations, coordinates and referrer queries out
            // of performance reports, without losing page-view attribution.
            if (arguments[0] === 'event' && arguments[2] && root.location.href &&
                (arguments[1] === 'solar_runtime' || arguments[1] === 'solar_web_vital' ||
                arguments[1] === 'solar_scene_ready')) {
                arguments[2].page_location = root.location.origin + root.location.pathname;
                arguments[2].page_referrer = '';
            }
            root.dataLayer.push(arguments);
        }
        root.gtag = gtag;
        gtag('js', new Date());
        // Keep shared systems and user-supplied names out of the analytics page URL.
        if (root.location.pathname === '/gravity-sandbox.html' && /[?&]sys=/.test(root.location.search)) {
            gtag('config', MEASUREMENT_ID, { page_location: root.location.origin + root.location.pathname });
        } else {
            gtag('config', MEASUREMENT_ID);
        }
        // The nine additional deep-space pages prioritize their scene assets.
        // gtag queues events until the provider is ready.
        if (root.document.currentScript?.hasAttribute?.('data-late')) {
            const defer = () => {
                if (root.requestIdleCallback) root.requestIdleCallback(loadProvider, {timeout:3000});
                else root.setTimeout(loadProvider, 0);
            };
            if (root.document.readyState === 'complete') defer();
            else root.addEventListener('load', defer, {once:true});
        } else loadProvider();
        observeVitals(root);
        if (typeof root.document.addEventListener === 'function') {
            root.document.addEventListener('click', event => {
                const link = event.target?.closest?.('a[href]');
                if (!link || link.matches('.daily-award, [href^="#"]')) return;
                try {
                    const url = new URL(link.href, root.location.href);
                    // Static navigation links point to the passport's daily
                    // section. Do not mistake the passport's internal badge
                    // anchor (#daily) for a mission entry.
                    if (url.origin === root.location.origin && url.hash === '#daily' && /(?:^|\/)passport\.html$/i.test(url.pathname)) {
                        track('daily_mission_nav',{source:'site_navigation'});
                    }
                } catch { /* malformed links must not affect navigation */ }
            }, { passive:true });
        }
        return true;
    }

    function safeName(value) {
        const name = String(value || '').trim();
        return /^[a-z][a-z0-9_]{0,39}$/.test(name) ? name : '';
    }

    const memoryMarkers = new Set();

    function safeParams(params) {
        if (!params || typeof params !== 'object') return {};
        const result = {};
        for (const [key, value] of Object.entries(params)) {
            if (!safeName(key) || /(?:^|_)(url|href|name|title|date|query|search|snapshot|system|sys|text)$/i.test(key)) continue;
            if (typeof value === 'number' && Number.isFinite(value)) {
                result[key] = Math.max(-1000000, Math.min(1000000, value));
            } else if (typeof value === 'boolean') {
                result[key] = value;
            } else if (typeof value === 'string' && /^[a-zA-Z0-9_.:-]{1,80}$/.test(value)) {
                result[key] = value;
            }
        }
        return result;
    }

    function track(name, params = {}) {
        const eventName = safeName(name);
        if (!eventName || typeof runtimeRoot?.gtag !== 'function') return false;
        runtimeRoot.gtag('event', eventName, safeParams(params));
        return true;
    }

    function trackOnce(key, name, params = {}) {
        const marker = 'mzu-analytics:' + String(key || '').slice(0, 100);
        let storage;
        try { storage = runtimeRoot?.sessionStorage; } catch { storage = null; }
        if (memoryMarkers.has(marker)) return false;
        if (storage) {
            try {
                if (storage.getItem(marker)) return false;
                storage.setItem(marker, '1');
            } catch { /* A blocked session store must not stop the interaction. */ }
        }
        // Still suppress same-page duplicates when sessionStorage is blocked.
        memoryMarkers.add(marker);
        return track(name, params);
    }

    return { MEASUREMENT_ID, shouldLoad, install, track, trackOnce, monitor };
}));
