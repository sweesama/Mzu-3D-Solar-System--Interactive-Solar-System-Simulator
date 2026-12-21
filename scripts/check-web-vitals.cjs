'use strict';

// Exercise the vendored web-vitals build and the site's privacy wrapper in
// isolated VM contexts. No provider request is made and no real page is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const analyticsSource = fs.readFileSync(path.join(root, 'analytics.js'), 'utf8');
const vitalsSource = fs.readFileSync(path.join(root, 'vendor', 'web-vitals-6.2.3.js'), 'utf8');

function makeContext(hostname = 'www.3dsolarsystem.net', withObserver = true) {
    const scripts = [];
    const listeners = new Map();
    class FakePerformanceObserver {
        static supportedEntryTypes = ['layout-shift', 'event', 'first-input',
            'largest-contentful-paint', 'paint', 'resource', 'long-animation-frame'];
        constructor(callback) { this.callback = callback; this.options = null; }
        observe(options) { this.options = options; }
        disconnect() {}
        takeRecords() { return []; }
    }
    class FakePerformanceEventTiming {}
    Object.defineProperty(FakePerformanceEventTiming.prototype, 'interactionId', { value: 1 });
    const document = {
        readyState: 'complete',
        visibilityState: 'visible',
        prerendering: false,
        wasDiscarded: false,
        head: {
            appendChild(script) {
                scripts.push(script);
                // The test has already evaluated the real library in this VM.
                if (String(script.src).includes('/vendor/web-vitals-6.2.3.js')) script.onload?.();
            }
        },
        createElement(tag) {
            return { tagName: String(tag).toUpperCase(), async: false, src: '', onload: null, fetchPriority: '' };
        },
        addEventListener(type, listener) { listeners.set(type, listener); }
    };
    const context = {
        console,
        document,
        location: { protocol: 'https:', hostname, origin: 'https://' + hostname, pathname: '/', search: '' },
        performance: { now: () => 100, interactionCount: 0, getEntriesByType: () => [] },
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        requestAnimationFrame: callback => setTimeout(() => callback(100), 0),
        cancelAnimationFrame: clearTimeout,
        queueMicrotask,
        addEventListener(type, listener) { listeners.set('window:' + type, listener); },
        removeEventListener() {},
        PerformanceEventTiming: FakePerformanceEventTiming,
        URL,
        Date,
        Math,
        Set,
        Map,
        WeakMap,
        Object,
        Array,
        Number,
        String,
        Boolean,
        JSON
    };
    if (withObserver) context.PerformanceObserver = FakePerformanceObserver;
    context.globalThis = context;
    vm.createContext(context);
    return { context, scripts, listeners };
}

function loadVitals(context) {
    vm.runInContext(vitalsSource, context, { filename: 'web-vitals-6.2.3.js' });
    assert.ok(context.webVitals, 'vendored library should expose webVitals');
    for (const key of ['onINP', 'onLCP', 'onCLS']) {
        assert.equal(typeof context.webVitals[key], 'function', key + ' API missing');
    }
}

function loadAnalytics(context) {
    vm.runInContext(analyticsSource, context, { filename: 'analytics.js' });
    assert.ok(context.SiteAnalytics);
    return context.SiteAnalytics;
}

// The real vendored API must load and tolerate a browser with the supported
// PerformanceObserver entry types available.
{
    const { context } = makeContext();
    loadVitals(context);
    for (const key of ['onINP', 'onLCP', 'onCLS']) context.webVitals[key](() => {});
}

// Production integration. Load the real library in the same VM before the
// analytics script's low-priority script callback, then capture the callbacks
// that analytics registers with the real API.
{
    const { context, scripts } = makeContext();
    loadVitals(context);
    const registered = {};
    for (const key of ['onINP', 'onLCP', 'onCLS']) {
        const actual = context.webVitals[key];
        context.webVitals[key] = (callback, options) => {
            registered[key] = { callback, options };
            return actual.call(context.webVitals, callback, options);
        };
    }
    const tracker = loadAnalytics(context);
    assert.equal(scripts.filter(script => String(script.src).includes('googletagmanager')).length, 1);
    assert.equal(scripts.filter(script => String(script.src).includes('web-vitals-6.2.3')).length, 1);
    assert.deepEqual(Object.keys(registered).sort(), ['onCLS', 'onINP', 'onLCP']);
    assert.equal(registered.onINP.options.generateTarget({
        closest(selector) { return selector.includes('#local-sky') ? {} : null; }
    }), 'sky');

    registered.onCLS.callback({ name: 'CLS', rating: 'needs-improvement', value: 0.1245 });
    registered.onINP.callback({
        name: 'INP', rating: 'poor', value: 246.4,
        attribution: { interactionTarget: 'controls', inputDelay: 4.4, processingDuration: 12.5, presentationDelay: 7.7 }
    });
    registered.onLCP.callback({ name: 'LCP', rating: 'good', value: 1840 });
    const events = context.dataLayer.filter(entry => entry[0] === 'event' && entry[1] === 'solar_web_vital')
        .map(entry => entry[2]);
    assert.equal(events.length, 3);
    const cls = events.find(event => event.metric === 'CLS');
    assert.equal(cls.value, 125, 'CLS is stored in thousandths for GA4');
    assert.equal(cls.rating, 'needs-improvement');
    const inp = events.find(event => event.metric === 'INP');
    assert.deepEqual({ ...inp }, {
        metric: 'INP', rating: 'poor', value: 246,
        region: 'controls', input_ms: 4, handler_ms: 13, paint_ms: 8
    });
    const lcp = events.find(event => event.metric === 'LCP');
    assert.deepEqual({ ...lcp }, { metric: 'LCP', rating: 'good', value: 1840 });
    for (const event of events) {
        const serialized = JSON.stringify(event);
        assert.doesNotMatch(serialized, /https?:|#local-sky|secret|Beijing|share/i);
    }
    // Existing analytics privacy filtering remains strict for arbitrary calls
    // too. URL, selector, query, system and text values cannot pass through.
    tracker.track('privacy_probe', {
        url: 'https://private.invalid/?sys=secret', selector: '#secret', query: 'Beijing',
        system_name: 'secret', text: 'share-content', allowed: 'control', count: 2
    });
    const probe = context.dataLayer.find(entry => entry[1] === 'privacy_probe')[2];
    assert.deepEqual({ ...probe }, { allowed: 'control', count: 2 });
}

// Missing PerformanceObserver must be a safe no-op for vitals and still allow
// the normal GA install on production pages.
{
    const { context, scripts } = makeContext('www.3dsolarsystem.net', false);
    loadAnalytics(context);
    assert.equal(scripts.length, 1);
    assert.match(scripts[0].src, /googletagmanager/);
    assert.ok(!scripts.some(script => String(script.src).includes('web-vitals')));
}

// Local development and test hosts must not inject either provider or the
// optional web-vitals bundle.
for (const hostname of ['localhost', '127.0.0.1', '::1', '[::1]', '0.0.0.0', 'preview.local']) {
    const { context, scripts } = makeContext(hostname);
    loadAnalytics(context);
    assert.equal(scripts.length, 0, hostname + ' should not inject analytics');
    assert.equal(context.gtag, undefined, hostname + ' should not expose gtag');
}

console.log('Passed real web-vitals API, metric privacy, CLS units, missing observer and localhost guards');
