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

    function install(root) {
        if (!shouldLoad(root && root.location)) return false;
        const script = root.document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID;
        root.document.head.appendChild(script);
        root.dataLayer = root.dataLayer || [];
        function gtag() { root.dataLayer.push(arguments); }
        root.gtag = gtag;
        gtag('js', new Date());
        // Keep shared systems and user-supplied names out of the analytics page URL.
        if (root.location.pathname === '/gravity-sandbox.html' && /[?&]sys=/.test(root.location.search)) {
            gtag('config', MEASUREMENT_ID, { page_location: root.location.origin + root.location.pathname });
        } else {
            gtag('config', MEASUREMENT_ID);
        }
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

    return { MEASUREMENT_ID, shouldLoad, install, track, trackOnce };
}));
