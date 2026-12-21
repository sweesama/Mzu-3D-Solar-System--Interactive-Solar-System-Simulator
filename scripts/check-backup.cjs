'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('passport-backup.js', 'utf8');
const storage = initial => {
    const values = new Map(Object.entries(initial || {}));
    return {
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); },
        raw(key) { return values.get(key) ?? null; }
    };
};
function load(store, ids = ['planet:earth', 'lab:jump', 'whatif:sun']) {
    const context = {
        console, Date, JSON, Set, Map, Object, Array, Number, String, Math,
        Blob, Event, URL, setTimeout, clearTimeout,
        localStorage: store,
        ExplorerLibrary: { ids },
        dispatchEvent() {}
    };
    context.globalThis = context;
    for(const file of ['passport-state.js','orbit-progress.js']) {
        vm.runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'..',file),'utf8'),context,{filename:file});
    }
    vm.runInNewContext(source, context, { filename: 'passport-backup.js' });
    return context.PassportBackup;
}

const seed = {
    'mzu-moon-discoveries-v1': JSON.stringify(['crater']),
    'mzu-passport-activities-v1': JSON.stringify({ days: [21000], activities: ['note:moon'] }),
    'mzu-favorites-v1': JSON.stringify(['planet:earth']),
    'mzu-last-expedition-v1': JSON.stringify({ key: 'mzu-moon-discoveries-v1', at: 'private-recent-record' })
};
const store = storage(seed);
const api = load(store);
const payload = api.createPayload(store);
assert.equal(payload.schema, '3d-solar-system-passport');
assert.equal(payload.version, 1);
assert.deepEqual(Array.from(payload.expeditions['mzu-moon-discoveries-v1']), ['crater']);
assert.deepEqual(Array.from(payload.activities.days), [21000]);
assert.deepEqual(Array.from(payload.activities.activities), ['note:moon']);
assert.deepEqual(Array.from(payload.favorites), ['planet:earth']);
assert.equal(Object.hasOwn(payload, 'last'), false, 'recent expedition records stay local');
assert.equal(Object.hasOwn(payload, 'mzu-last-expedition-v1'), false, 'recent storage key is excluded');

const valid = api.validate({
    schema: api.schema,
    version: api.version,
    exportedAt: new Date().toISOString(),
    expeditions: { 'mzu-moon-discoveries-v1': ['crater', 'earth'] },
    activities: { days: [21001], activities: ['lab:jump'] },
    favorites: ['lab:jump']
}, { allowedFavoriteIds: new Set(['planet:earth', 'lab:jump']) });
assert.equal(valid.ok, true);
assert.equal(api.validate(valid.value).ok,true,'The import preview must remain valid when confirmed');
assert.deepEqual(Array.from(valid.value.expeditions['mzu-moon-discoveries-v1']), ['crater', 'earth']);
const whatIfOnly = api.validate({
    schema: api.schema,
    version: api.version,
    expeditions: {},
    activities: { days: [], activities: ['whatif:sun', 'whatif:moons', 'whatif:jupiter', 'whatif:mass'] },
    favorites: []
}, { allowedFavoriteIds: new Set() });
assert.equal(whatIfOnly.ok, true, 'what-if activities can be imported without mission dates');
assert.deepEqual(Array.from(whatIfOnly.value.activities.activities), ['whatif:sun', 'whatif:moons', 'whatif:jupiter', 'whatif:mass']);

for (const invalid of [
    { schema: api.schema, version: api.version, expeditions: {}, activities: { days: [], activities: [] }, favorites: ['unknown:id'] },
    { schema: api.schema, version: api.version, expeditions: { 'mzu-moon-discoveries-v1': ['not-a-landmark'] }, activities: { days: [], activities: [] }, favorites: [] },
    { schema: api.schema, version: api.version, expeditions: {}, activities: { days: ['today'], activities: [] }, favorites: [] },
    { schema: api.schema, version: api.version, expeditions: {}, activities: { days: [], activities: ['not-an-activity'] }, favorites: [] },
    { schema: 'other', version: 1, expeditions: {}, activities: { days: [], activities: [] }, favorites: [] }
]) {
    assert.equal(api.validate(invalid, { allowedFavoriteIds: new Set(['planet:earth']) }).ok, false);
}

const merge = api.applyMerge({
    schema: api.schema,
    version: api.version,
    expeditions: Object.assign({}, payload.expeditions, { 'mzu-moon-discoveries-v1': ['crater', 'earth'] }),
    activities: { days: [21000, 21001], activities: ['note:moon', 'lab:jump'] },
    favorites: ['planet:earth', 'lab:jump']
}, store, { allowedFavoriteIds: new Set(['planet:earth', 'lab:jump']) });
assert.equal(merge.ok, true);
assert.deepEqual(JSON.parse(store.raw('mzu-moon-discoveries-v1')).sort(), ['crater', 'earth']);
assert.deepEqual(JSON.parse(store.raw('mzu-passport-activities-v1')).days, [21000, 21001]);
assert.deepEqual(JSON.parse(store.raw('mzu-favorites-v1')).sort(), ['lab:jump', 'planet:earth']);
assert.ok(merge.additions >= 2);
assert.deepEqual({ ...merge.breakdown }, { expeditions: 1, discoveries: 1, days: 1, activities: 1, favorites: 1 });

const failing = storage({
    'mzu-moon-discoveries-v1': JSON.stringify(['crater']),
    'mzu-passport-activities-v1': JSON.stringify({ days: [], activities: [] }),
    'mzu-favorites-v1': JSON.stringify([])
});
const before = ['mzu-moon-discoveries-v1', 'mzu-passport-activities-v1', 'mzu-favorites-v1'].map(key => [key, failing.raw(key)]);
let failedOnce = false;
const originalSet = failing.setItem;
failing.setItem = function (key, value) {
    if (!failedOnce && key === 'mzu-passport-activities-v1') {
        failedOnce = true;
        throw new Error('quota');
    }
    return originalSet.call(this, key, value);
};
const result = api.applyMerge({
    schema: api.schema, version: api.version,
    expeditions: { 'mzu-moon-discoveries-v1': ['crater', 'earth'] },
    activities: { days: [22000], activities: ['lab:jump'] },
    favorites: []
}, failing, { allowedFavoriteIds: new Set() });
assert.equal(result.ok, false);
assert.deepEqual(before.map(([key]) => [key, failing.raw(key)]), before);
console.log('Passed passport backup schema validation, recent-record exclusion, non-destructive merge, favorite checks and rollback');
