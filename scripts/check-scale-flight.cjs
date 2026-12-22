'use strict';

// Regression coverage for the opt-in hand-off from the solar-system scene to
// the continuous cosmic-scale view.  The hand-off is intentionally lazy, so
// this check also protects the home page's initial resource budget.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

const INITIAL_DATE = Date.parse('2024-01-01T00:00:00Z');
const INITIAL_JD = 2460310.5;

function assertNoErrors(errors, label) {
    assert.deepEqual(errors, [], `${label} page errors: ${errors.join(' | ')}`);
}

async function waitForHome(page) {
    await page.waitForSelector('#loading-screen[hidden]', { state: 'attached' });
    await page.waitForFunction(() =>
        typeof window.SolarTimeline?.set === 'function' &&
        document.querySelector('canvas') &&
        document.querySelector('#scale-launch')
    );
}

function queryValue(url, key) {
    return new URL(url).searchParams.get(key);
}

async function assertFlightRoute(page, from) {
    const url = new URL(page.url());
    assert.equal(url.pathname, '/cosmic-journey.html', `${from} route should expose a shareable journey URL`);
    assert.equal(url.searchParams.get('view'), 'zoom');
    assert.equal(url.searchParams.get('from'), from);
    assert.equal(url.searchParams.get('lang'), 'zh');
    assert.ok(url.searchParams.has('jd'), `${from} route should keep the simulation date`);
    if (from === 'solar') assert.equal(url.searchParams.get('stop'), 'heliopause');
}

async function waitForFlight(page) {
    await page.waitForSelector('#scale-flight[data-ready]', { state: 'attached' });
    await page.waitForSelector('#scale-viewport');
    await page.waitForFunction(() => {
        const frame = document.querySelector('#scale-viewport');
        return frame?.contentDocument?.body?.matches('.zoom-mode[data-scene="ready"]');
    });
    return page.frames().find(frame => frame !== page.mainFrame() && frame.url().includes('cosmic-journey.html'));
}

run(async (browser, baseURL) => {
    const desktop = await browser.newPage({
        baseURL,
        hasTouch: true,
        locale: 'zh-CN',
        viewport: { width: 1366, height: 820 },
        reducedMotion: 'reduce'
    });
    desktop.setDefaultTimeout(65000);
    const errors = [];
    const requests = [];
    desktop.on('pageerror', error => errors.push(error.message));
    desktop.on('request', request => requests.push(new URL(request.url()).pathname));

    await desktop.goto('/zh-cn/?quality=low', { waitUntil: 'domcontentloaded' });
    await waitForHome(desktop);
    assert.equal(await desktop.locator('#scale-flight').count(), 0, 'flight dialog must be lazy');
    assert.equal(requests.some(path => /(?:cosmic-journey|zoom-atlas|scale-flight\.js)/i.test(path)), false,
        'home must not preload the journey bundle');

    // The locale picker must continue to work before the opt-in module is mounted.
    await switchLanguage(desktop, 'en');
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'en');
    await switchLanguage(desktop, 'zh');
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'zh-CN');

    await desktop.evaluate(date => {
        window.CURRENT_FOCUS = 'Mars';
        window.SolarTimeline.set(date, 'pause');
    }, INITIAL_DATE);
    await desktop.waitForTimeout(250);
    const homeMarker = await desktop.evaluate(() => ({
        focus: window.CURRENT_FOCUS,
        time: Number(window.SolarTimeline.time())
    }));

    await desktop.evaluate(() => { window.homeSentinel = 'same-document'; });
    await desktop.locator('#scale-launch').click();
    const journey = await waitForFlight(desktop);
    assert.equal(await desktop.evaluate(() => window.homeSentinel), 'same-document', 'flight should open without reloading the homepage document');
    await assertFlightRoute(desktop, 'solar');
    assert.equal(queryValue(desktop.url(), 'jd'), String(INITIAL_JD));

    assert.ok(journey, 'journey iframe should be same-origin and addressable');
    assert.equal(await journey.locator('#z-dots button').count(), 8, 'journey must keep all eight route stops');
    assert.ok(await journey.locator('#z-dots').innerText().then(text => /银河|Andromeda|仙女座/i.test(text)),
        'journey route should still reach the galaxy stop');
    assert.equal(await journey.locator('body.zoom-mode[data-scene="ready"]').count(), 1);
    await journey.locator('#z-next').click();
    await desktop.waitForURL(/stop=proxima/);
    await journey.locator('#z-dots button').nth(6).click();
    await desktop.waitForURL(/stop=center/);
    assert.equal(await journey.locator('body').getAttribute('data-landmark'), 'galaxy');

    assert.equal(queryValue(desktop.url(), 'focus'), 'Mars');
    // A shared map can be opened without a referrer. Its return link should
    // lead to the same atlas and still know how to get back to Mars.
    const map = new URL(await journey.locator('#zoom-open').getAttribute('href'), desktop.url());
    const tab = await browser.newPage({baseURL});
    await tab.goto(map.href);
    const returnLink = await tab.locator('#back[href*="cosmic-journey"]').getAttribute('href');
    const back = new URL(returnLink, tab.url());
    assert.equal(back.searchParams.get('from'), 'solar');
    assert.equal(back.searchParams.get('focus'), 'Mars');
    assert.equal(Number(back.searchParams.get('jd')), INITIAL_JD);
    await tab.close();
    await switchLanguage(journey, 'es');
    await desktop.waitForURL(/lang=es/);
    await journey.locator('.cosmic-home').click();
    await desktop.waitForFunction(() => !document.querySelector('#scale-flight')?.open);
    assert.match(desktop.url(), /\/zh-cn\/?(?:\?|$)/);
    const restored = await desktop.evaluate(() => ({
        focus: window.CURRENT_FOCUS,
        time: Number(window.SolarTimeline.time())
    }));
    assert.equal(restored.focus, homeMarker.focus);
    assert.equal(await desktop.locator('html').getAttribute('lang'), 'es');
    assert.equal(await desktop.evaluate(() => window.homeSentinel), 'same-document');
    assert.ok(Math.abs(restored.time - homeMarker.time) < 1000, 'return should restore the solar-system date');
    // Use the real camera and leave through the map link, which should
    // navigate the top-level tab and never trap a second site inside the frame.
    await desktop.emulateMedia({ reducedMotion:'no-preference' });
    await desktop.locator('#scale-launch').click();
    const animated = await waitForFlight(desktop);
    assert.equal(await animated.evaluate(() => document.querySelector('#cosmic-canvas').getContext('2d').globalAlpha), 1);
    const alignment = await animated.evaluate(() => frameElement.atlas.approachStart(220));
    await animated.locator('#z-dots button').nth(6).click();
    await desktop.waitForURL(/stop=center/);
    assert.equal(await animated.evaluate(() => frameElement.atlas.approachStart(220)), alignment,
        'matching the home orbit must be independent of atlas scale');
    // Rotate away from the default plane. Return must retrace the atlas in
    // reverse, align the orbit and restore the live scene without navigation.
    await desktop.mouse.move(630, 340);
    await desktop.mouse.down();
    await desktop.mouse.move(710, 390, {steps:3});
    await desktop.mouse.up();
    await desktop.waitForURL(/yaw=0\.48000/);
    const rotated = desktop.url();
    await animated.evaluate(() => {
        const canvas = document.getElementById('cosmic-canvas');
        const samples = parent.returnSamples = [];
        const capture = () => samples.push([Number(canvas.dataset.spanAu), canvas.dataset.orientation]);
        capture();
        new MutationObserver(capture).observe(canvas, {attributes:true, attributeFilter:['data-span-au']});
    });
    await animated.locator('.cosmic-home').click();
    await desktop.waitForSelector('#scale-flight', {state:'detached'});
    const samples = await desktop.evaluate(() => window.returnSamples);
    assert.ok(samples.length > 3 && samples[0][0] > 1e9 && samples.at(-1)[0] <= 346, 'retrace to solar orbits');
    assert.ok(samples.every(([span],i) => !i || span <= samples[i-1][0]), 'monotonic return flight');
    assert.equal(samples.at(-1)[1], '0.0000,0.0000');
    assert.equal(await desktop.evaluate(() => window.homeSentinel), 'same-document');
    assert.equal(await desktop.evaluate(() => window.CURRENT_FOCUS), homeMarker.focus);
    assert.ok(Math.abs(await desktop.evaluate(() => Number(SolarTimeline.time())) - homeMarker.time) < 1000);
    await desktop.goForward();
    const resumed = await waitForFlight(desktop);
    assert.equal(desktop.url(), rotated, 'return animation must not overwrite the shared view');
    await resumed.locator('#zoom-open').click();
    await desktop.waitForURL(/nearby-stars\.html.*view=galaxy/);
    assert.equal(queryValue(desktop.url(), 'zfrom'), 'solar');
    assert.equal(queryValue(desktop.url(), 'lang'), 'es');
    assertNoErrors(errors, 'desktop');
    await desktop.close();

    // A second context covers the mobile gallery route and browser history.
    const mobile = await browser.newPage({
        baseURL,
        hasTouch: true,
        locale: 'zh-CN',
        viewport: { width: 390, height: 844 },
        reducedMotion: 'reduce'
    });
    mobile.setDefaultTimeout(65000);
    const mobileErrors = [];
    mobile.on('pageerror', error => mobileErrors.push(error.message));
    await mobile.goto('/zh-cn/?quality=low', { waitUntil: 'domcontentloaded' });
    await waitForHome(mobile);
    await mobile.evaluate(date => window.SolarTimeline.set(date, 'pause'), INITIAL_DATE);
    await mobile.locator('#sky-hub-open').click();
    await mobile.waitForSelector('#deep-sky[open]');
    await mobile.locator('#deep-sky .deep-journey-card').click();
    const galleryJourney = await waitForFlight(mobile);
    await assertFlightRoute(mobile, 'gallery');
    assert.equal(queryValue(mobile.url(), 'jd'), String(INITIAL_JD));
    assert.ok(galleryJourney);
    assert.equal(await galleryJourney.locator('#z-dots button').first().getAttribute('aria-current'), 'step',
        'gallery hand-off should begin at Earth');

    await mobile.goBack();
    await mobile.waitForSelector('#scale-flight', { state:'detached' });
    await mobile.waitForSelector('#deep-sky[open]');
    assert.match(mobile.url(), /\/zh-cn\/?/);
    await mobile.goForward();
    await waitForFlight(mobile);
    await mobile.keyboard.press('Escape');
    await mobile.waitForSelector('#scale-flight', { state:'detached' });
    await mobile.waitForSelector('#deep-sky[open]');
    assert.match(mobile.url(), /\/zh-cn\/?/);
    await mobile.locator('#deep-close').click();
    await mobile.evaluate(() => {
        camera.position.setLength(controls.maxDistance * .995);
        controls.update();
    });
    assert.equal(await mobile.locator('#scale-edge').isVisible(), false);
    await mobile.mouse.move(210, 365);
    await mobile.mouse.wheel(0, 120);
    await mobile.waitForSelector('#scale-edge');
    await mobile.mouse.wheel(0, -120);
    await mobile.mouse.wheel(0, -120);
    await mobile.waitForSelector('#scale-edge', { state:'hidden' });
    assertNoErrors(mobileErrors, 'mobile');
    await mobile.close();
    console.log('Passed in-place scale flight, language, date, independent map link and Back/Forward checks.');
});
