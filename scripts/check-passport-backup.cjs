'use strict';

// Headless regression for the passport backup surface. It exercises the real
// passport page, rather than a mocked DOM: export filtering, preview, conflict
// selection, safe apply/undo, and the two hard import limits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let browserRun = null;
try { browserRun = require('./browser-test-server.cjs').run; } catch { /* Use the dependency-free core check below. */ }

function coreCheck() {
    const source = fs.readFileSync(path.join(__dirname, '..', 'passport-backup.js'), 'utf8');
    const store = initial => {
        const values = new Map(Object.entries(initial || {}));
        return { getItem(key) { return values.has(key) ? values.get(key) : null; }, setItem(key, value) { values.set(key, String(value)); }, removeItem(key) { values.delete(key); }, raw(key) { return values.get(key) ?? null; } };
    };
    const context = { console, Date, JSON, Set, Map, Object, Array, Number, String, Math, Blob, Event, URL, setTimeout, clearTimeout,
        localStorage: store({}), ExplorerLibrary: { ids: ['planet:earth', 'planet:mars', 'lab:jump', 'whatif:sun'] }, dispatchEvent() {} };
    context.globalThis = context;
    for (const file of ['passport-state.js', 'orbit-progress.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file });
    vm.runInNewContext(source, context, { filename: 'passport-backup.js' });
    const api = context.PassportBackup;
    const current = store({
        'mzu-moon-discoveries-v1': JSON.stringify(['crater']),
        'mzu-mars-discoveries-v1': JSON.stringify(['strata']),
        'mzu-passport-activities-v1': JSON.stringify({ days: [21000], activities: ['note:moon'] }),
        'mzu-favorites-v1': JSON.stringify(['planet:earth']),
        'mzu-last-expedition-v1': JSON.stringify({ private: 'must stay local' }),
        'mzu-deep-trail-v1': JSON.stringify({ disabled: false, visits: [{ id: 'G292', at: 100, data: { progress: .25, section: .2, pose: { eye: [0, 0, 1], yaw: 0, pitch: 0 } }, params: {}, pinned: false }] })
    });
    const payload = api.createPayload(current);
    const exported = JSON.stringify(payload);
    assert.equal(payload.version, 1);
    assert.equal(payload.deepTrail.visits[0].id, 'G292');
    assert.equal(exported.includes('must stay local'), false);
    assert.equal(/https?:\/\//i.test(exported), false);
    const incoming = { ...payload,
        expeditions: { ...payload.expeditions, 'mzu-mars-discoveries-v1': ['strata', 'dunes'] },
        activities: { days: [21000, 21001], activities: ['note:moon', 'lab:jump'] },
        favorites: ['planet:earth', 'planet:mars'],
        deepTrail: { disabled: false, visits: [
            { id: 'G292', at: 200, data: { progress: .8, section: .5, pose: { eye: [0, 0, 2], yaw: .2, pitch: .1 } }, params: {}, pinned: false },
            { id: 'M33', at: 150, data: { step: 2, yaw: 1, pitch: .1, zoom: 1.2, quality: 'balanced' }, params: { quality: 'balanced' }, pinned: true }
        ] }
    };
    const valid = api.validate(incoming, { allowedFavoriteIds: new Set(['planet:earth', 'planet:mars', 'lab:jump']) });
    assert.equal(valid.ok, true);
    const merged = api.applyMerge(incoming, current, { allowedFavoriteIds: new Set(['planet:earth', 'planet:mars', 'lab:jump']), conflict: 'backup' });
    assert.equal(merged.ok, true);
    assert.deepEqual(JSON.parse(current.raw('mzu-mars-discoveries-v1')), ['strata', 'dunes']);
    assert.equal(JSON.parse(current.raw('mzu-deep-trail-v1')).visits.some(visit => visit.id === 'M33'), true);
    assert.equal(JSON.parse(current.raw('mzu-deep-trail-v1')).visits.find(visit => visit.id === 'G292').data.progress, .8);
    assert.equal(api.restore(merged.previous, current, { allowedFavoriteIds: new Set(['planet:earth', 'planet:mars', 'lab:jump']) }).ok, true);
    assert.deepEqual(JSON.parse(current.raw('mzu-mars-discoveries-v1')), ['strata']);
    assert.equal(JSON.parse(current.raw('mzu-deep-trail-v1')).visits.some(visit => visit.id === 'M33'), false);
    assert.equal(api.validate({ ...payload, secret: 'reject me' }).ok, false);
    assert.equal(api.validate({ ...payload, deepTrail: { disabled: false, visits: [{ id: 'G292', at: 1, data: { url: 'reject me' }, params: {}, pinned: false }] } }).ok, false);
    assert.equal(api.maxBytes, 256 * 1024);
    console.log('Passed core passport backup export filtering, deep-space merge, conflict choice, safe undo and schema/size guards (Playwright unavailable)');
}

const run = browserRun || (() => coreCheck());

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
    });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === baseURL ? route.continue() : route.abort();
    });
    const now = Date.now();
    await context.addInitScript(seed => {
        localStorage.setItem('mzu-moon-discoveries-v1', JSON.stringify(['crater']));
        localStorage.setItem('mzu-mars-discoveries-v1', JSON.stringify(['strata']));
        localStorage.setItem('mzu-passport-activities-v1', JSON.stringify({ days: [21000], activities: ['note:moon'] }));
        localStorage.setItem('mzu-favorites-v1', JSON.stringify(['planet:earth']));
        localStorage.setItem('mzu-last-expedition-v1', JSON.stringify({ key: 'mzu-moon-discoveries-v1', at: 'must stay private' }));
        localStorage.setItem('mzu-deep-trail-v1', JSON.stringify({ disabled: false, visits: [{
            id: 'G292', at: seed, data: { progress: .25, section: .2, free: false, pose: { eye: [0, 0, 1], yaw: 0, pitch: 0 } }, params: {}, pinned: false
        }] }));
    }, now);
    const page = await context.newPage();
    page.on('dialog', dialog => dialog.accept());
    page.setDefaultTimeout(90000);
    await page.goto('/passport.html?lang=en', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#passport-backup[data-backup-mounted="true"]');

    const exported = await page.evaluate(() => {
        const payload = window.PassportBackup.createPayload();
        return { payload, json: JSON.stringify(payload) };
    });
    assert.deepEqual(Object.keys(exported.payload).sort(), ['activities', 'deepTrail', 'expeditions', 'exportedAt', 'favorites', 'schema', 'version']);
    assert.equal(exported.payload.version, 1);
    assert.equal(exported.payload.deepTrail.visits[0].id, 'G292');
    assert.equal(exported.json.includes('must stay private'), false, 'private recent-expedition data must stay local');
    assert.equal(/https?:\/\//i.test(exported.json), false, 'URLs must never enter a passport backup');

    const imported = await page.evaluate(() => {
        const backup = window.PassportBackup.createPayload();
        backup.expeditions['mzu-mars-discoveries-v1'] = ['strata', 'dunes'];
        backup.activities.days = [21000, 21001];
        backup.activities.activities = ['note:moon', 'lab:jump'];
        backup.favorites = ['planet:earth', 'planet:mars'];
        backup.deepTrail.visits = [
            { id: 'G292', at: Date.now() + 1000, data: { progress: .8, section: .5, free: false, pose: { eye: [0, 0, 2], yaw: .2, pitch: .1 } }, params: {}, pinned: false },
            { id: 'M33', at: Date.now(), data: { step: 2, yaw: 1, pitch: .1, zoom: 1.2, quality: 'balanced' }, params: { quality: 'balanced' }, pinned: true }
        ];
        return JSON.stringify(backup);
    });
    await page.setInputFiles('#passport-backup-file', { name: 'portable-passport.json', mimeType: 'application/json', buffer: Buffer.from(imported) });
    await page.waitForFunction(() => !document.querySelector('#passport-backup-preview').hidden && document.querySelector('#passport-backup-preview').textContent.includes('deep-space footprints'));
    assert.equal(await page.locator('#passport-backup-conflict').isVisible(), true);
    await page.selectOption('#passport-backup-conflict', 'backup');
    assert.doesNotMatch(await page.textContent('#passport-backup-preview'), /[{}]/, 'all conflict totals have been formatted');
    await page.click('#passport-backup-apply');
    await page.waitForFunction(() => document.querySelector('#passport-backup-preview').textContent.includes('Backup applied'));
    const afterImport = await page.evaluate(() => ({
        mars: JSON.parse(localStorage.getItem('mzu-mars-discoveries-v1')),
        activities: JSON.parse(localStorage.getItem('mzu-passport-activities-v1')),
        favorites: JSON.parse(localStorage.getItem('mzu-favorites-v1')),
        trail: JSON.parse(localStorage.getItem('mzu-deep-trail-v1'))
    }));
    assert(afterImport.mars.includes('dunes'));
    assert(afterImport.activities.days.includes(21001));
    assert(afterImport.favorites.includes('planet:mars'));
    assert(afterImport.trail.visits.some(visit => visit.id === 'M33'));
    assert.equal(afterImport.trail.visits.find(visit => visit.id === 'G292').data.progress, .8);

    await page.click('#passport-backup-undo');
    await page.waitForFunction(() => document.querySelector('#passport-backup-preview').textContent.includes('undone safely'));
    const afterUndo = await page.evaluate(() => ({
        mars: JSON.parse(localStorage.getItem('mzu-mars-discoveries-v1')),
        trail: JSON.parse(localStorage.getItem('mzu-deep-trail-v1'))
    }));
    assert.deepEqual(afterUndo.mars, ['strata']);
    assert.equal(afterUndo.trail.visits.some(visit => visit.id === 'M33'), false);
    assert.equal(afterUndo.trail.visits.find(visit => visit.id === 'G292').data.progress, .25);

    const current = await page.evaluate(() => {
        const trail=JSON.parse(localStorage.getItem('mzu-deep-trail-v1'));
        trail.visits.push(
            {id:'galaxy',at:500,data:{active:'',model:{mw3d:'1',maz:'1.5',mel:'-2',mpc:'5400'}},params:{stop:'sun'}},
            {id:'nearby',at:501,data:{names:['Ignored star','标签'],target:'sun',camera:{center:null,yaw:1}},params:{}},
            {id:'PillarsOfCreation',at:502,data:{tour:null,state:{x:1,y:2,zoom:1}},params:{}}
        );
        localStorage.setItem('mzu-deep-trail-v1',JSON.stringify(trail));
        return window.PassportBackup.createPayload().deepTrail.visits;
    });
    assert.equal(current.find(v=>v.id==='galaxy').data.model.mpc,'5400');
    assert.equal(current.find(v=>v.id==='nearby').data.camera.yaw,1);
    assert.equal(current.find(v=>v.id==='PillarsOfCreation').data.state.zoom,1);
    assert(!JSON.stringify(current).includes('Ignored star'));
    await page.setInputFiles('#passport-backup-file',{name:'again.json',mimeType:'application/json',buffer:Buffer.from(imported)});
    await page.click('#passport-backup-apply');
    await page.evaluate(()=>localStorage.setItem('mzu-mars-discoveries-v1','["dunes"]'));
    await page.click('#passport-backup-undo');
    assert.equal(await page.evaluate(()=>localStorage.getItem('mzu-mars-discoveries-v1')),'["dunes"]');
    await page.setInputFiles('#passport-backup-file', { name: 'not-a-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ schema: '3d-solar-system-passport', version: 2, secret: 'nope' })) });
    await page.waitForFunction(() => document.querySelector('#passport-backup-preview').textContent.includes('not a valid'));
    await page.setInputFiles('#passport-backup-file', { name: 'too-large.json', mimeType: 'application/json', buffer: Buffer.alloc(256 * 1024 + 1, 32) });
    await page.waitForFunction(() => document.querySelector('#passport-backup-preview').textContent.includes('too large'));
    await context.close();
    console.log('Passed headless passport backup export filtering, deep-space import preview, conflict choice, safe undo and size/schema guards');
});
