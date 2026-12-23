'use strict';

// Exercise the low-frequency runtime monitor in an isolated VM. This test
// never opens a page or contacts GA4. The fake clock also makes the frame
// window deterministic, so a change in laptop load cannot affect the result.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const analyticsSource = fs.readFileSync(path.join(root, 'analytics.js'), 'utf8');
const QUALITY = new Set(['auto', 'high', 'balanced', 'low']);
const SCENES = new Set([
    'solar', 'sandbox_2d', 'sandbox_3d', 'expedition', 'cluster',
    'nebula_view', 'nebula_flight', 'nursery', 'journey'
]);

function makeContext({
    hostname = 'www.3dsolarsystem.net',
    random = 0.1,
    doNotTrack = '',
    globalPrivacyControl = false,
    disabled = false
} = {}) {
    const listeners = new Map();
    const scheduled = [];
    const scripts = [];
    let hidden = false;
    const dataLayer = [];
    const math = Object.create(Math);
    math.random = () => random;
    const document = {
        readyState: 'complete',
        get hidden() { return hidden; },
        get visibilityState() { return hidden ? 'hidden' : 'visible'; },
        head: { appendChild(script) { scripts.push(script); } },
        createElement(tag) {
            return { tagName: String(tag).toUpperCase(), async: false, src: '', onload: null, fetchPriority: '' };
        },
        addEventListener(type, fn) {
            const list = listeners.get('document:' + type) || [];
            list.push(fn); listeners.set('document:' + type, list);
        },
        dispatchEvent(event) {
            for (const fn of listeners.get('document:' + event.type) || []) fn(event);
        }
    };
    const context = {
        console,
        document,
        navigator: { doNotTrack, globalPrivacyControl },
        location: { protocol: 'https:', hostname, origin: 'https://' + hostname, pathname: '/', search: '', href: 'https://' + hostname + '/' },
        dataLayer,
        Math: math,
        Set, Map, WeakMap, Object, Array, Number, String, Boolean, JSON, Date, URL,
        queueMicrotask(fn) { scheduled.push(fn); },
        setTimeout(fn) { scheduled.push(fn); return scheduled.length; },
        clearTimeout() {},
        requestIdleCallback(fn) { scheduled.push(() => fn({ didTimeout: false, timeRemaining: () => 50 })); },
        cancelIdleCallback() {},
        addEventListener(type, fn) {
            const list = listeners.get('window:' + type) || [];
            list.push(fn); listeners.set('window:' + type, list);
        },
        removeEventListener(type, fn) {
            const list = listeners.get('window:' + type) || [];
            listeners.set('window:' + type, list.filter(item => item !== fn));
        },
        performance: { now: () => 0 },
        globalThis: null
    };
    context.globalThis = context;
    if (disabled) context['ga-disable-G-783407FTTB'] = true;
    vm.createContext(context);
    const api = () => {
        vm.runInContext(analyticsSource, context, { filename: 'analytics.js' });
        assert.ok(context.SiteAnalytics, 'SiteAnalytics should be exposed');
        return context.SiteAnalytics;
    };
    const dispatch = (target, type) => {
        for (const fn of listeners.get(target + ':' + type) || []) fn({ type });
    };
    return {
        context, dataLayer, scripts, scheduled, api,
        setHidden(value) {
            hidden = Boolean(value);
            document.dispatchEvent({ type: 'visibilitychange' });
        },
        pagehide() { dispatch('window', 'pagehide'); },
        flush() {
            // A monitor may defer one aggregate event to idle time. Run only
            // the work already queued so a bad implementation cannot loop.
            for (let i = 0; i < 20 && scheduled.length; i++) scheduled.shift()();
        },
        events(name = 'solar_runtime') {
            return dataLayer.filter(item => item[0] === 'event' && item[1] === name).map(item => item[2]);
        }
    };
}

function assertRuntimeEvent(event, scene) {
    assert.equal(event.scene_kind, scene);
    assert.ok(QUALITY.has(event.quality) || event.quality === 'unknown', 'quality must be a fixed quality name or unknown');
    for (const key of ['measured_fps', 'slow_pct', 'max_ms', 'active_ms', 'frame_count']) {
        assert.equal(typeof event[key], 'number', key + ' should be numeric');
        assert.ok(Number.isFinite(event[key]), key + ' should be finite');
    }
    assert.ok(['good', 'needs-improvement', 'poor'].includes(event.rating));
    assert.ok(event.frame_count > 0);
    assert.ok(event.active_ms >= 2000);
    // The GA wrapper may add the fixed canonical page location for attribution.
    // It must never add a query, referrer or user-provided URL to the runtime
    // payload itself.
    if (event.page_location !== undefined) {
        assert.match(event.page_location, /^https:\/\/(?:www\.)?3dsolarsystem\.net\/$/);
        assert.equal(event.page_referrer, '');
    }
    const safeEvent = { ...event };
    delete safeEvent.page_location;
    delete safeEvent.page_referrer;
    assert.doesNotMatch(JSON.stringify(safeEvent), /https?:|#|query|search|secret|system|text|title/i);
}

// Verify the full scene allowlist and the time boundaries with a deterministic
// clock. Ignore the initial fragment and tab gap when resuming this sample.
for (const scene of SCENES) {
    const test = makeContext();
    const monitor = test.api().monitor(scene);
    monitor.frame(0);
    monitor.frame(1000);
    test.setHidden(true);
    assert.equal(test.events().length, 0);
    monitor.frame(2000);
    test.setHidden(false);
    monitor.frame(3000);
    monitor.frame(6000);
    for (let i = 1; i <= 20; i++) monitor.frame(6000 + i * 50);
    test.pagehide();
    test.flush();
    const [event] = test.events();
    assertRuntimeEvent(event, scene);
    assert.equal(event.active_ms, 2000);
    assert.equal(event.frame_count, 21);
    assert.equal(event.max_ms, 1000);
    assert.equal(event.slow_pct, 4.8);
    assert.equal(event.rating, 'poor');
}

// A sampled production page records one aggregate after roughly ten seconds,
// never one GA call per rendered frame. Reusing the same scene returns the
// same monitor, which prevents duplicate page-level samples.
{
    const test = makeContext();
    const tracker = test.api();
    assert.equal(test.scripts.filter(s => String(s.src).includes('googletagmanager')).length, 1);
    const monitor = tracker.monitor('solar');
    assert.ok(monitor);
    assert.equal(tracker.monitor('solar'), monitor);
    assert.equal(tracker.monitor('not-a-scene'), null);
    monitor.frame(0, 'balanced');
    for (let t = 16; t <= 11200; t += 16) monitor.frame(t, 'balanced');
    assert.equal(test.events().length, 0, 'events must be deferred until the runtime window closes');
    test.flush();
    const [event] = test.events();
    assert.ok(event, 'ten seconds of valid frames should produce one runtime event');
    assertRuntimeEvent(event, 'solar');
    assert.equal(test.events().length, 1);
    assert.equal(event.slow_pct, 0);
}

// Long stalls are discarded and pause/resume does not turn a background gap
// into an enormous frame. The one 80 ms frame is retained as a slow sample.
{
    const test = makeContext();
    const monitor = test.api().monitor('sandbox_3d');
    monitor.frame(0, 'high');
    let now = 0;
    for (let i = 0; i < 200; i++) {
        now += i === 20 ? 80 : 16;
        monitor.frame(now, 'high');
    }
    monitor.pause();
    monitor.frame(now + 8000, 'high');
    monitor.frame(now + 8016, 'high');
    // Continue beyond the aggregate threshold after the deliberate pause.
    for (let i = 0; i < 500; i++) {
        now += 16;
        monitor.frame(now, 'high');
    }
    test.flush();
    const event = test.events()[0];
    assertRuntimeEvent(event, 'sandbox_3d');
    assert.ok(event.slow_pct > 0, 'a retained 80 ms interval should be marked slow');
    assert.ok(event.max_ms >= 80 && event.max_ms < 2500);
    assert.ok(event.active_ms < 12000, 'paused and long-gap time must not inflate active time');
}

// A hidden tab is not an active sample. Returning to the page resumes from a
// fresh timestamp, and pagehide settles a sufficiently long sample once.
{
    const test = makeContext();
    const monitor = test.api().monitor('expedition');
    monitor.frame(0, 'low');
    for (let t = 16; t <= 2200; t += 16) monitor.frame(t, 'low');
    test.setHidden(true);
    monitor.frame(7000, 'low');
    monitor.frame(7016, 'low');
    test.setHidden(false);
    monitor.frame(9000, 'low');
    monitor.frame(9016, 'low');
    test.pagehide();
    test.flush();
    const [event] = test.events();
    assertRuntimeEvent(event, 'expedition');
    assert.ok(event.active_ms < 4000, 'hidden interval must not be counted');
    assert.equal(test.events().length, 1, 'pagehide must not duplicate a scheduled flush');
}

// Privacy and sampling gates are hard stops before a monitor is created.
for (const options of [
    { hostname: 'example.invalid' },
    { hostname: 'preview.3dsolarsystem.net' },
    { random: 0.25 },
    { doNotTrack: '1' },
    { globalPrivacyControl: true },
    { disabled: true },
    { hostname: 'localhost' }
]) {
    const test = makeContext(options);
    const tracker = test.api();
    assert.equal(tracker.monitor('solar'), null, JSON.stringify(options) + ' should not monitor');
    assert.equal(test.events().length, 0);
}

// Turning the GA opt-out flag on after a sample has started must suppress the
// deferred aggregate too. A late preference change must not leak a queued
// runtime payload.
{
    const test = makeContext();
    const monitor = test.api().monitor('nebula_view');
    monitor.frame(0, 'balanced');
    for (let t = 16; t <= 3200; t += 16) monitor.frame(t, 'balanced');
    test.context['ga-disable-G-783407FTTB'] = true;
    for (let t = 3216; t <= 10000; t += 16) monitor.frame(t, 'balanced');
    test.flush();
    assert.equal(test.events().length, 0, 'late GA opt-out must suppress a queued event');
}

// The apex domain is an allowed production host, while an unsafe quality value
// must never be written to GA4.
{
    const test = makeContext({ hostname: '3dsolarsystem.net' });
    const monitor = test.api().monitor('journey');
    assert.ok(monitor);
    monitor.frame(0, 'untrusted-input');
    for (let t = 16; t <= 10000; t += 16) monitor.frame(t, 'untrusted-input');
    test.flush();
    const [event] = test.events();
    assertRuntimeEvent(event, 'journey');
    assert.equal(event.quality, 'unknown', 'an invalid quality must fall back to unknown');
}

console.log('Passed runtime sampling, frame aggregation, pause/visibility handling, privacy gates and metric filtering');
