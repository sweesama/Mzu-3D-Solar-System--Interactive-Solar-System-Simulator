'use strict';

// Browser-level checks for the local-neighbourhood route.  This intentionally
// discovers the catalogue ids from the page so a refreshed nearby-star list
// does not make the test depend on one particular data release.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

const languages = [
    ['en', /^Nearby stars/i],
    ['zh', /近邻恒星/],
    ['pt', /estrelas próximas/i],
    ['es', /estrellas cercanas/i]
];

function idFromBody(page, name) {
    return page.getAttribute('body', `data-${name}`);
}

async function assertReady(page, label) {
    await page.waitForSelector('body[data-scene="ready"] #chart');
    const state = await page.evaluate(() => ({
        origin: document.body.dataset.origin,
        target: document.body.dataset.target,
        flight: document.body.dataset.flight,
        chart: document.querySelector('#chart')?.getAttribute('aria-label') || '',
        title: document.querySelector('h1')?.textContent || ''
    }));
    assert.ok(state.origin, `${label} must expose an origin id`);
    assert.ok(state.target, `${label} must expose a target id`);
    assert.equal(state.origin, 'Sun', `${label} should start from the Sun`);
    assert.equal(state.flight, 'idle', `${label} should start idle`);
    assert.ok(state.chart, `${label} chart should have an accessible label`);
    return state;
}

async function assertLayout(page, label) {
    const result = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll('header button, header a, #range button, .tools button, #journey button, aside')]
            .filter(node => node.checkVisibility?.({ visibilityProperty: true }) ?? true);
        const bad = [];
        for (const node of nodes) {
            const rect = node.getBoundingClientRect();
            if (rect.left < -1 || rect.top < -1 || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1)
                bad.push([node.id || node.textContent.trim(), 'outside']);
        }
        return { bad, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight };
    });
    assert.deepEqual(result.bad, [], `${label} controls must stay inside the viewport`);
    assert.ok(result.scrollWidth <= page.viewportSize().width + 1, `${label} must not overflow horizontally`);
    assert.ok(result.scrollHeight <= page.viewportSize().height + 1, `${label} must not overflow vertically`);
}

async function openSearch(page, query) {
    await page.locator('#find').click();
    await page.locator('#library[open]').waitFor();
    await page.locator('#query').fill(query);
    await page.waitForFunction(() => document.querySelectorAll('#results button[data-id]').length > 0);
    return page.locator('#results button[data-id]').first();
}

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 1280, height: 800 },
        hasTouch: true,
        reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/nearby-stars.html?lang=en', { waitUntil: 'domcontentloaded' });
    const initial = await assertReady(page, 'desktop');
    assert.equal(initial.target, await idFromBody(page, 'target'));
    assert.ok(await page.locator('#back').getAttribute('href').then(href => href.includes('?deep=1')),
        'gallery entry should return to the deep-space gallery');
    await assertLayout(page, 'desktop');

    // The radius controls must be live and must leave the scene in a usable state.
    const ranges = page.locator('#range button');
    assert.ok(await ranges.count() >= 2, 'nearby scene should expose at least two ranges');
    for (let i = 0; i < await ranges.count(); i++) {
        await ranges.nth(i).click();
        await page.waitForFunction(() => document.querySelectorAll('#range button[aria-pressed="true"], #range button.active').length > 0);
    }
    assert.equal(await idFromBody(page, 'origin'), 'Sun');
    assert.equal(await page.getAttribute('body', 'data-flight'), 'idle');

    // A browser gesture and recenter should affect the view only, never the route.
    await page.locator('#chart').dragTo(page.locator('#chart'), { targetPosition: { x: 710, y: 420 } });
    await page.locator('#recenter').click();
    assert.equal(await idFromBody(page, 'origin'), 'Sun', 'recenter changed the origin');
    assert.equal(await idFromBody(page, 'target'), initial.target, 'recenter changed the target');

    // Resolve the old catalogue id through the search dialog.  The test does
    // not assume the new nearby catalog's id, only that Sirius is discoverable.
    const sirius = await openSearch(page, 'Sirius');
    const siriusId = await sirius.getAttribute('data-id');
    assert.ok(siriusId, 'Sirius search result needs a data-id');
    await page.locator('#query').press('Enter');
    await page.waitForSelector('#library', { state: 'hidden' });
    await page.waitForFunction(id => document.body.dataset.target === id, siriusId);
    assert.equal(await idFromBody(page, 'origin'), 'Sun');

    // Start, pause and resume.  The implementation is expected to make a
    // complete trip in 5–7 seconds, so this test gives it a little margin.
    await page.locator('#fly').click();
    await page.waitForFunction(() => document.body.dataset.flight === 'running');
    await page.locator('#fly').click();
    await page.waitForFunction(() => document.body.dataset.flight === 'paused');
    const pausedTarget = await idFromBody(page, 'target');
    await page.locator('#fly').click();
    await page.waitForFunction(() => document.body.dataset.flight === 'running');
    await page.waitForFunction(() => document.body.dataset.flight === 'idle', null, { timeout: 12000 });
    assert.equal(await idFromBody(page, 'origin'), pausedTarget, 'arrival should make the destination the origin');
    assert.equal(await idFromBody(page, 'target'), 'Sun', 'arrival should expose the return target');
    assert.equal(await page.locator('#home').isHidden(), false, 'home control should be available after takeoff');

    // Home is an immediate route reset, while recenter is only a camera reset.
    await page.locator('#fly').click();
    await page.waitForFunction(() => document.body.dataset.flight === 'running');
    await page.locator('#home').click();
    await page.waitForFunction(() => document.body.dataset.flight === 'idle' && document.body.dataset.origin === 'Sun');
    assert.equal(await idFromBody(page, 'target'), initial.target, 'home should restore the initial nearby target');
    assert.equal(await page.locator('#error').isHidden(), true, 'home should not show an error');

    // Exercise the localized page and its query-preserving links at narrow sizes.
    for (const [language, title] of languages) {
        await switchLanguage(page, language);
        await page.waitForFunction(expected => document.documentElement.lang.toLowerCase().startsWith(expected === 'zh' ? 'zh' : expected), language);
        assert.match(await page.locator('h1').innerText(), title, `${language} title did not update`);
        await page.setViewportSize({ width: 390, height: 844 });
        await assertLayout(page, `${language} narrow`);
        await page.setViewportSize({ width: 844, height: 390 });
        await assertLayout(page, `${language} landscape`);
    }

    await page.goto('/nearby-stars.html?from=sky&focus=Sirius&lang=zh', { waitUntil: 'domcontentloaded' });
    const skyState = await assertReady(page, 'sky entry');
    assert.equal(await page.getAttribute('body', 'data-origin'), 'Sun');
    assert.notEqual(skyState.target, initial.target, 'sky focus should select Sirius instead of the default target');
    assert.equal(new URL(await page.locator('#back').getAttribute('href'), page.url()).searchParams.get('focus'), 'Sirius');

    await page.goto('/nearby-stars.html?from=gallery&lang=zh', { waitUntil: 'domcontentloaded' });
    await assertReady(page, 'gallery entry');
    const galleryBack = new URL(await page.locator('#back').getAttribute('href'), page.url());
    assert.equal(galleryBack.searchParams.get('deep'), '1', 'gallery entry must return to deep-space gallery');
    // Find the rendered text on a small touch screen, then tap the labels
    // even when the two physical markers are only a few pixels apart.
    await page.setViewportSize({width:390,height:844});
    await page.addInitScript(()=>{
        const prototype=CanvasRenderingContext2D.prototype;
        const write=prototype.fillText;
        const clear=prototype.fillRect;
        window.chartLabels={};
        prototype.fillRect=function(x,y,w,h){
            if(this.canvas.id==='chart'&&w===innerWidth&&h===innerHeight)window.chartLabels={};
            return clear.call(this,x,y,w,h);
        };
        prototype.fillText=function(text,x,y,...rest){
            if(this.canvas.id==='chart')window.chartLabels[text]=[x+this.measureText(text).width/2,y];
            return write.call(this,text,x,y,...rest);
        };
    });
    await page.reload();
    const tapName=async label=>{
        await page.waitForFunction(label=>window.chartLabels[label],label);
        await page.touchscreen.tap(...await page.evaluate(label=>window.chartLabels[label],label));
    };
    await tapName('南门二 AB');
    assert.equal(await idFromBody(page,'target'),'AlphaCentauriA');
    await page.waitForTimeout(120);
    await tapName('比邻星');
    assert.equal(await idFromBody(page,'target'),'ProximaCentauri');
    await page.locator('#fly').tap();
    await page.waitForSelector('body[data-origin="ProximaCentauri"] #chart',{timeout:15000});
    assert.equal(await page.locator('#target').innerText(),'比邻星');
    await tapName('南门二 AB');
    await page.waitForFunction(()=>document.getElementById('distance').textContent.includes('70'));
    assert.match(await page.locator('#distance').innerText(), /0\.19 光年/);
    await page.locator('#home').tap();
    await page.locator('#help').click();
    assert.ok(await page.locator('#refs a').count()>=5);
    await page.keyboard.press('Escape');
    await page.setViewportSize({width:320,height:568});
    for(const [language] of languages){
        await switchLanguage(page,language);
        await page.locator('#fly').tap();
        await page.locator('#fly').tap();
        await assertLayout(page,language+' smallest screen during flight');
        await page.locator('#home').tap();
    }
    assertNoErrors(errors);
    await context.close();
    console.log('Nearby stars browser checks passed: route state, ranges, search, flight, return links, four languages and responsive layouts');
});

function assertNoErrors(errors) {
    assert.deepEqual(errors, [], `nearby-stars runtime errors: ${errors.join(' | ')}`);
}
