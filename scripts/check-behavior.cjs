'use strict';

// Dependency-free regression for the small, allow-listed behavior funnel.
// This intentionally uses a fake gtag sink: the production module remains
// responsible for deciding whether GA4 should load and for honoring opt-out.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const events = [];
const context = { gtag: (...args) => events.push(args), module: {exports: {}}, console };
context.globalThis = context;
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'analytics.js'), 'utf8'), context, {
    filename: 'analytics.js'
});
const analytics = context.module.exports;

assert.equal(typeof analytics.behavior, 'function');
assert.equal(typeof analytics.behaviorOnce, 'function');
assert.equal(typeof analytics.trackBehavior, 'function');
assert.equal(typeof analytics.trackBehaviorOnce, 'function');

assert.equal(analytics.behavior('voyage', 'select', {
    stop_index: 2,
    language: 'en',
    source: 'recorded',
    voice_name: 'Do not send this',
    query: 'Do not send this either',
    answer_text: 'No free text',
    hash: 'No hash'
}), true);
const selected = events.at(-1);
assert.deepEqual(selected.slice(0, 2), ['event', 'voyage_use']);
assert.deepEqual({...selected[2]}, {
    stop_index: 2,
    language: 'en',
    source: 'recorded',
    funnel: 'voyage',
    action: 'select'
});

const beforeDuplicate = events.length;
assert.equal(analytics.behaviorOnce('journey-stop-2', 'voyage', 'listen_start', {
    stop_index: 2,
    source: 'device',
    language: 'en'
}), true);
assert.equal(analytics.behaviorOnce('journey-stop-2', 'voyage', 'listen_start', {
    stop_index: 2,
    source: 'device',
    language: 'en'
}), false);
assert.equal(events.length, beforeDuplicate + 1, 'once helper must suppress same-session duplicates');

assert.equal(analytics.trackBehavior('experiment', 'print', {activity: 'gravity'}), true);
assert.equal(analytics.trackBehaviorOnce('experiment-print', 'experiment', 'print', {activity: 'gravity'}), true);
assert.equal(analytics.behavior('experiment', 'adjust', {activity: 'not-a-site-activity'}), true);
assert.equal(events.at(-1)[2].activity, undefined, 'unknown activity must be discarded');
assert.equal(analytics.behavior('voyage', 'unknown_action'), false);
assert(analytics.behavior('voyage','route',{route:'short'}));
assert.equal(events.at(-1)[2].route,'short');
assert(analytics.behavior('voyage','explore',{route:'full',stop_index:8}));
assert.equal(events.at(-1)[2].route,'full');
assert.equal(events.at(-1)[2].stop_index,8);
assert(analytics.behavior('voyage','explore',{route:'private_info'}));
assert.equal(events.at(-1)[2].route,undefined);
assert.equal(analytics.behavior('unknown_funnel', 'open'), false);
assert.equal(analytics.behavior('constructor','open'),false);
assert(analytics.behavior('expedition','open',{world:'moon'}));
assert.equal(events.at(-1)[2].world,'moon');
assert(analytics.behavior('expedition','exit',{world:'private_info'}));
assert.equal(events.at(-1)[2].world,undefined);
assert.equal(analytics.behaviorOnce('bad key with spaces', 'voyage', 'open'), false);

// The classroom must record a share only after a successful clipboard write,
// and prediction/observation text must not be treated as an adjustment.
const classroom = fs.readFileSync(path.join(__dirname, '..', 'classroom.js'), 'utf8');
const copySuccess = classroom.indexOf('await navigator.clipboard.writeText(value);');
const shareTrack = classroom.indexOf("trackExperiment('share');", copySuccess);
assert.ok(copySuccess >= 0 && shareTrack > copySuccess, 'classroom share must follow clipboard success');
assert.equal(classroom.includes("$('flow-copy').addEventListener('click',()=>track('share'))"), false);
assert.ok(classroom.includes("event.target.closest('#class-controls,#flow-mass-model,.presets')"));

console.log('Passed behavior funnel privacy, allow-list, once semantics and classroom share/adjustment guards');
