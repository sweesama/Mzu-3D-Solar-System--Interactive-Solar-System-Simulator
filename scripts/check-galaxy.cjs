'use strict';

// Browser coverage for the fourth-stage Milky Way scale.  The route is kept
// separate from check-nearby-stars.cjs so a change to the galaxy renderer can
// be diagnosed without hiding a failure in the local-star map.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

const languages = ['en', 'zh', 'pt', 'es'];
const stops = ['overview', 'sun', 'edge', 'center'];
const bands = ['combo', 'hubble', 'spitzer', 'chandra', 'core'];

async function assertLayout(page, label) {
    // The map reprojects its markers on the next animation frame after a viewport resize.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const result = await page.evaluate(() => {
        const controls = [...document.querySelectorAll(
            'header a,header button,#milky button,#mw-visit,#mw-group,#milky .mw-credit'
        )].filter(node => node.checkVisibility?.({ visibilityProperty: true }) ?? true);
        const bad = [];
        for (const node of controls) {
            const rect = node.getBoundingClientRect();
            if (rect.left < -1 || rect.top < -1 || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1)
                bad.push([node.id || node.textContent.trim(), 'outside']);
        }
        return {
            bad,
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight
        };
    });
    assert.deepEqual(result.bad, [], `${label} controls must stay inside the viewport`);
    assert.ok(result.scrollWidth <= page.viewportSize().width + 1, `${label} horizontal overflow`);
    assert.ok(result.scrollHeight <= page.viewportSize().height + 1, `${label} vertical overflow`);
}

async function waitNearby(page, label) {
    await page.waitForSelector('body[data-scene="ready"] #chart');
    assert.equal(await page.locator('#chart').evaluate(node => node.tagName), 'CANVAS', `${label} nearby chart must be a canvas`);
}

async function switchToGalaxy(page, label) {
    await page.locator('#switch-scale').click();
    await page.waitForSelector('body[data-view="galaxy"] #mw-chart');
    await page.waitForSelector('#milky[data-state="ready"] #mw-chart');
    assert.equal(await page.locator('#mw-chart').evaluate(node => node.tagName), 'CANVAS', `${label} galaxy chart must be a canvas`);
    assert.equal(await page.locator('#milky').getAttribute('data-stop'), 'overview', `${label} starts at overview`);
}

async function exerciseGalaxy(page, label) {
    await switchToGalaxy(page, label);
    for (const stop of stops) {
        const button = page.locator(`button[data-mw-stop="${stop}"]`);
        assert.equal(await button.count(), 1, `${label} missing ${stop} stop`);
        await button.click();
        await page.waitForFunction(expected => document.getElementById('milky')?.dataset.stop === expected, stop);
    }

    for (const band of bands) {
        const button = page.locator(`button[data-band="${band}"]`);
        assert.equal(await button.count(), 1, `${label} missing ${band} band`);
        await button.click();
        await page.waitForFunction(expected => document.getElementById('milky')?.dataset.band === expected, band);
    }

    // Panning and zooming in one registered field must survive a change
    // of wavelength, including the screen position of the Sgr A* label.
    await page.locator('button[data-band="hubble"]').click();
    await page.waitForSelector('#milky[data-state="ready"][data-band="hubble"]');
    await page.locator('#mw-plus').click();
    const sgr = page.locator('[data-point="sgra"]');
    await sgr.waitFor();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    const position = await sgr.boundingBox();
    for (const id of ['spitzer','chandra']) {
        await page.locator('[data-band="'+id+'"]:is(button)').click();
        await page.waitForSelector('#milky[data-state="ready"][data-band="'+id+'"]');
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
        assert.deepEqual(await sgr.boundingBox(), position, 'band switch moved Sgr A*');
    }

    const labels = page.locator('#mw-labels');
    assert.equal(await labels.count(), 1, `${label} labels control missing`);
    const beforeLabels = await labels.getAttribute('aria-pressed');
    await labels.click();
    if (beforeLabels !== null)
        assert.notEqual(await labels.getAttribute('aria-pressed'), beforeLabels, `${label} labels control did not toggle`);

    await labels.click();
    assert.equal(await labels.getAttribute('aria-pressed'), beforeLabels);
    await page.locator('#mw-plus').click();
    await page.locator('#mw-reset').click();
    await page.locator('#help').click();
    await page.waitForSelector('#mw-notes[open]');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#mw-notes', { state: 'hidden' });

    // The tour is deliberately exercised with a pause and resume before its
    // completion assertion.  A complete tour should finish at the centre.
    await page.locator('button[data-mw-stop="overview"]').click();
    await page.waitForFunction(() => document.getElementById('milky')?.dataset.stop === 'overview');
    const fly = page.locator('#mw-fly');
    await fly.click();
    await page.waitForFunction(() => document.getElementById('milky')?.dataset.flight === 'running');
    await fly.click();
    await page.waitForFunction(() => document.getElementById('milky')?.dataset.flight === 'paused');
    await fly.click();
    await page.waitForFunction(() => document.getElementById('milky')?.dataset.flight === 'running');
    await page.waitForFunction(() => document.getElementById('milky')?.dataset.flight === 'idle', null, { timeout: 18000 });
    await page.waitForSelector('#milky[data-state=ready][data-stop=center]');
    assert.equal(await page.locator('#milky').getAttribute('data-stop'), 'center', `${label} flight should finish at center`);
}

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 1280, height: 800 },
        hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    const errors = [];
    const galaxyAssets = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL && /\/textures\/galactic-center\//i.test(url.pathname))
            galaxyAssets.push(url.pathname);
        return route.continue();
    });

    await page.goto('/nearby-stars.html?lang=zh&from=gallery', { waitUntil: 'domcontentloaded' });
    await waitNearby(page, 'nearby entry');
    const origin = await page.getAttribute('body', 'data-origin');
    const target = await page.getAttribute('body', 'data-target');
    assert.deepEqual(galaxyAssets, [], 'galaxy texture assets must not preload in nearby view');
    await exerciseGalaxy(page, 'desktop');
    await page.locator('#switch-scale').click();
    await waitNearby(page, 'nearby return');
    assert.equal(await page.getAttribute('body', 'data-origin'), origin, 'scale return changed origin');
    assert.equal(await page.getAttribute('body', 'data-target'), target, 'scale return changed target');

    for (const language of languages) {
        await switchLanguage(page, language);
        await page.waitForFunction(expected => document.documentElement.lang.toLowerCase().startsWith(expected === 'zh' ? 'zh' : expected), language);
        await switchToGalaxy(page, `${language} language`);
        await page.setViewportSize({ width: 390, height: 844 });
        await assertLayout(page, `${language} portrait`);
        await page.emulateMedia({ reducedMotion:'reduce' });
        await page.locator('[data-mw-stop=sun]').click();
        for (const [width,height] of [[390,844],[320,568]]) {
            await page.setViewportSize({width,height});
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            await page.waitForFunction(() => [...document.querySelectorAll('.mw-nebula')].filter(el => !el.hidden).length === 10, null, { timeout:5000 });
            await assertLayout(page, language+' Sun '+width);
        }
        await page.locator('[data-mw-stop=center]').click();
        await page.waitForSelector('#milky[data-stop=center] #mw-image-source');
        assert.match(await page.getAttribute('#mw-image-source','href'), /esahubble.org\/images\/opo0928b/);
        await assertLayout(page, language+' centre');
        await page.setViewportSize({ width: 844, height: 390 });
        await assertLayout(page, `${language} landscape`);
        await page.locator('#switch-scale').click();
        await waitNearby(page, `${language} return`);
    }

    await page.goto('/nearby-stars.html?view=galaxy&stop=center&lang=zh&from=sky&focus=GalacticCenter', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body[data-view="galaxy"] #mw-chart');
    await page.waitForSelector('#milky[data-state="ready"] #mw-chart');
    assert.equal(await page.locator('#milky').getAttribute('data-stop'), 'center', 'direct galaxy entry lost center stop');
    const directBack = new URL(await page.locator('#back').getAttribute('href'), page.url());
    assert.equal(directBack.searchParams.get('focus'), 'GalacticCenter', 'direct galaxy entry lost focus on return');
    await page.locator('#switch-scale').click();
    await waitNearby(page, 'direct galaxy return');

    // Deep links, selected targets, history navigation, and failed requests.
    const map = '/nearby-stars.html?view=galaxy&from=gallery&lang=zh';
    await page.emulateMedia({ reducedMotion:'reduce' });
    await page.setViewportSize({width:390,height:844});
    // The previous nearby view schedules its sky fetch on the first animation frame.
    // Unload it before counting requests made by a direct galaxy navigation.
    await page.goto('about:blank');
    const requests = [];
    page.on('request', req => requests.push(new URL(req.url()).pathname));
    await page.goto(map, { waitUntil:'domcontentloaded' });
    await page.waitForSelector('#milky[data-state="ready"] [data-point=solar]');
    assert.deepEqual(requests.filter(path => /bsc5_stars|galaxy_stars|gaia-detail|opo0928/.test(path)), []);
    await page.locator('[data-point=solar]').tap();
    await page.waitForSelector('#milky[data-stop=sun] .mw-nebula');
    assert.equal(await page.locator('.mw-nebula:visible').count(), 10);
    for (const [id,path] of Object.entries({
        OrionNebula:'orion-nebula',CassiopeiaA:'cassiopeia-a',CrabNebula:'crab-nebula',CosmicCliffs:'cosmic-cliffs',RingNebula:'ring-nebula',PillarsOfCreation:'pillars-of-creation'
    })) {
        await page.locator('button[data-point="'+id+'"]').tap();
        await page.waitForSelector('#milky[data-point="'+id+'"] #mw-visit');
        assert.equal(new URL(page.url()).searchParams.get('stop'), id);
        assert.equal(await page.locator('#mw-visit').getAttribute('href'),path+'.html?from=galaxy&lang=zh');
    }
    for (const id of ['HorseheadNebula','ButterflyNebula','Westerlund2','OmegaCentauri']) {
        await page.locator('button[data-point="'+id+'"]').tap();
        await page.waitForSelector('#milky[data-point="'+id+'"] #mw-visit');
        const visit=new URL(await page.locator('#mw-visit').getAttribute('href'),page.url());
        assert.equal(visit.pathname,'/observatory.html');
        assert.equal(visit.searchParams.get('target'),id);
        assert.equal(visit.searchParams.get('from'),'galaxy');
        assert.equal(visit.searchParams.get('lang'),'zh');
        assert.match(await page.locator('#mw-visit').innerText(),/观测/);
    }
    await page.locator('#switch-scale').click();
    await waitNearby(page, 'history');
    await page.goBack();
    await page.waitForSelector('body[data-view=galaxy] #milky[data-state=ready][data-point=OmegaCentauri] #mw-visit');
    await page.goForward();
    await waitNearby(page, 'history forward');

    // The three published single-instrument plates share one field. The
    // comparison slider must load a second plate without moving the map.
    await page.goto('/nearby-stars.html?view=galaxy&stop=center&lang=zh', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#milky[data-state="ready"][data-stop="center"]');
    await page.locator('[data-band="hubble"]').click();
    await page.waitForSelector('#milky[data-state="ready"][data-band="hubble"]');
    const compare=page.locator('#mw-compare');
    await compare.waitFor();
    assert.equal(await compare.isVisible(),true,'comparison controls visible for a shared field');
    await page.locator('#mw-compare-toggle').click();
    await page.waitForFunction(() => document.querySelector('#mw-compare-toggle')?.getAttribute('aria-pressed')==='true');
    await page.waitForFunction(() => document.querySelector('#mw-compare-next')?.textContent.includes('斯皮策'));
    assert.equal(new URL(page.url()).searchParams.get('compare'),'spitzer');
    const grip=await page.locator('#mw-grip').boundingBox();
    assert.ok(grip);
    await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
    await page.mouse.down();
    await page.mouse.move(page.viewportSize().width*.64,grip.y+grip.height/2,{steps:5});
    await page.mouse.up();
    assert.ok(Math.abs(Number(await page.inputValue('#mw-compare-range'))-64)<=1);
    await page.locator('#mw-compare-range').fill('35');
    assert.equal(await page.locator('#mw-compare-range').inputValue(),'35');
    await page.locator('#mw-compare-range').press('ArrowRight');
    assert.equal(await page.inputValue('#mw-compare-range'),'36');
    assert.match(await page.innerText('#mw-place'),/斯皮策.*哈勃/);
    await page.locator('#mw-compare-next').click();
    await page.waitForFunction(() => document.querySelector('#mw-compare-next')?.textContent.includes('钱德拉'));
    assert.equal(new URL(page.url()).searchParams.get('compare'),'chandra');
    await page.locator('#mw-compare-toggle').click();
    assert.equal(await page.locator('#mw-compare-toggle').getAttribute('aria-pressed'),'false');
    assert.equal(new URL(page.url()).searchParams.has('compare'),false);

    // A group target supplied by the scale journey is validated and carried
    // into the Local Group route, while the reverse flag remains explicit.
    await page.goto('/nearby-stars.html?view=galaxy&stop=center&band=spitzer&compare=chandra&lang=zh&groupTarget=TriangulumGalaxy&groupReverse=1', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#milky[data-state="ready"][data-stop="center"]');
    await page.waitForFunction(() => document.querySelector('#mw-compare-toggle')?.getAttribute('aria-pressed')==='true');
    const groupURL = new URL(await page.locator('#mw-group').getAttribute('href'), page.url());
    assert.equal(groupURL.pathname,'/local-group.html');
    assert.equal(groupURL.searchParams.get('target'),'TriangulumGalaxy');
    assert.equal(groupURL.searchParams.get('reverse'),'1');
    assert.equal(groupURL.searchParams.get('band'),'spitzer');
    assert.equal(groupURL.searchParams.get('compare'),'chandra');
    await page.click('#mw-group');
    await page.waitForSelector('body[data-target=TriangulumGalaxy][data-end=MilkyWay]');
    await page.click('#back');
    await page.waitForSelector('#milky[data-band=spitzer][data-compare=chandra] #mw-grip');
    await page.click('[data-band=core]');
    await page.waitForSelector('#milky[data-band=core]');
    assert(await page.isHidden('#mw-grip'));
    assert(await page.isHidden('#mw-compare'));
    assert(!new URL(page.url()).searchParams.has('compare'));

    assert.deepEqual(errors, [], 'errors before the failure tests');
    const isolated = await browser.newPage({ baseURL, reducedMotion:'reduce' });
    isolated.setDefaultTimeout(15000);
    await isolated.route('**/opo0928d.jpg',r=>r.abort(),{times:1});
    await isolated.goto('/nearby-stars.html?view=galaxy&stop=center&band=hubble&compare=spitzer&lang=zh');
    await isolated.waitForSelector('#mw-compare-toggle:has-text("重试")');
    assert(!new URL(isolated.url()).searchParams.has('compare'));
    assert(await isolated.isHidden('#mw-grip'));
    await isolated.click('#mw-compare-toggle');
    await isolated.waitForSelector('#milky[data-compare=spitzer] #mw-grip');
    const edge = '**/gaia-edge.webp';
    await isolated.route(edge, route => route.abort(), { times:1 });
    await isolated.goto(map, { waitUntil:'domcontentloaded' });
    await isolated.waitForSelector('#milky[data-state=ready] #mw-chart');
    await isolated.locator('[data-mw-stop=edge]').click();
    await isolated.waitForSelector('#milky[data-state=error] #mw-retry-image');
    assert.equal(await isolated.getAttribute('#milky','data-stop'), 'overview');
    await isolated.locator('#mw-retry-image').click();
    await isolated.waitForSelector('#milky[data-state=ready][data-stop=edge]');
    let release;
    const pending = new Promise(resolve => {release=resolve});
    await isolated.route('**/opo0928b.jpg', async route => { await pending; await route.continue(); });
    const loading = isolated.waitForRequest('**/opo0928b.jpg');
    await isolated.locator('[data-mw-stop=center]').click();
    await loading;
    await isolated.locator('[data-mw-stop=overview]').click();
    await isolated.waitForSelector('#milky[data-state=ready][data-stop=overview]');
    const done = isolated.waitForEvent('requestfinished', r=>r.url().endsWith('opo0928b.jpg'));
    release();
    await done;
    await isolated.waitForTimeout(200);
    assert.equal(await isolated.getAttribute('#milky','data-stop'), 'overview', 'stale image changed the view');
    await isolated.close();

    assert.deepEqual(errors, [], `galaxy browser errors: ${errors.join(' | ')}`);
    await context.close();
    console.log('Galaxy browser checks passed: scale switching, stops, bands, flight, direct entry, language and responsive layout');
});
