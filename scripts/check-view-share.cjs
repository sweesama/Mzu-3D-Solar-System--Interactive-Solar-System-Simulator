'use strict';

// Regression for the nearby-galaxies public camera link. The browser is kept
// offline except for the local test server, and the share API is stubbed so a
// run never opens a native sheet or sends a link outside the test process.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 960, height: 720 },
        hasTouch: true
    });
    const errors = [];
    await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        return route.continue();
    });
    await context.addInitScript(() => {
        window.sharedLink = '';
        window.events = [];
        window.gtag = (method, event, data) => {
            if (method === 'event') window.events.push({ event, data });
        };
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async value => { window.sharedLink = String(value); } }
        });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        if (response.status() >= 400) errors.push(response.url());
    });
    const ready = () => page.waitForSelector('body[data-scene=ready]', { state: 'attached' });
    const sharedURL = async () => new URL(await page.evaluate(() => window.sharedLink));
    const pose = () => page.locator('#sky').getAttribute('data-pose');

    // A private trail is intentionally seeded. A public link must win over it,
    // and the shared visit must not overwrite the local record.
    await page.goto('/nearby-galaxies.html?target=LMC&lang=zh&share=1&mode=3d&step=1.25&yaw=22.5&pitch=-7&zoom=-.4&utm_source=site_share', {
        waitUntil: 'domcontentloaded'
    });
    await page.evaluate(() => localStorage.setItem('mzu-deep-trail-v1', JSON.stringify({
        visits: [{ id: 'LMC', at: Date.now(), data: { step: 3.8, yaw: -90, pitch: 30, zoom: -1.2 }, params: {} }]
    })));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(await page.locator('body').getAttribute('data-shared'), '1');
    const explicitPose = (await pose()).split('/').map(Number);
    assert(Math.abs(explicitPose[0] - 1.25) < .03, `explicit step lost: ${explicitPose}`);
    assert(Math.abs(explicitPose[1] - 22.5) < .03, `explicit yaw lost: ${explicitPose}`);
    const privateBefore = await page.evaluate(() => localStorage.getItem('mzu-deep-trail-v1'));
    await page.click('#share-flight');
    const modelShare = await sharedURL();
    assert.equal(modelShare.pathname, '/nearby-galaxies.html');
    assert.equal(modelShare.searchParams.get('target'), 'LMC');
    assert.equal(modelShare.searchParams.get('quality'), 'balanced');
    assert.equal(modelShare.searchParams.get('mode'), '3d');
    assert.equal(modelShare.searchParams.get('step'), '1.25');
    assert.equal(modelShare.searchParams.get('utm_source'), 'site_share');
    assert.equal(modelShare.searchParams.get('utm_campaign'), 'nearby_galaxies');
    assert.equal(await page.evaluate(() => localStorage.getItem('mzu-deep-trail-v1')), privateBefore);

    // A fresh tab follows the link, keeps the explicit camera, and records the
    // anonymous shared entry without needing the originating tab's storage.
    const second = await context.newPage();
    second.setDefaultTimeout(90000);
    const secondErrors = [];
    second.on('pageerror', error => secondErrors.push(error.message));
    await second.goto(modelShare.href, { waitUntil: 'domcontentloaded' });
    await second.waitForSelector('body[data-scene=ready]', { state: 'attached' });
    assert.equal(await second.locator('body').getAttribute('data-shared'), '1');
    assert(Math.abs(Number((await second.locator('#sky').getAttribute('data-pose')).split('/')[0]) - 1.25) < .03);
    assert((await second.evaluate(() => window.events)).some(event => event.event === 'neighbor_shared_visit'));
    await second.keyboard.press('ArrowRight');
    await second.keyboard.press('ArrowLeft');
    assert.equal((await second.evaluate(() => window.events)).filter(event => event.event === 'neighbor_shared_use').length,1);
    await second.close();

    // Observation links restore plate, normalized pan and scale on a mobile
    // viewport. The same link is deliberately rendered without the HD model.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/nearby-galaxies.html?target=M33&lang=zh&share=1&mode=photo&plate=1&photo_scale=2.5&photo_x=.4&photo_y=-.3&utm_source=site_share', {
        waitUntil: 'domcontentloaded'
    });
    await ready();
    await page.waitForSelector('body[data-photo] #plate', { state: 'attached' });
    assert.equal(await page.locator('[data-plate="1"]').getAttribute('aria-pressed'), 'true');
    const transform = await page.locator('#plate').getAttribute('style');
    assert.match(transform || '', /scale\(2\.5\)/);
    await page.click('#share-flight');
    const photoShare = await sharedURL();
    assert.equal(photoShare.searchParams.get('mode'), 'photo');
    assert.equal(photoShare.searchParams.get('plate'), '1');
    assert.equal(photoShare.searchParams.get('photo_scale'), '2.5');
    assert.equal(photoShare.searchParams.get('utm_content'), 'm33_photo');
    await page.setViewportSize({ width: 320, height: 568 });
    const shareBox = await page.locator('#share-flight').boundingBox();
    assert(shareBox && shareBox.x >= 0 && shareBox.x + shareBox.width <= 320 && shareBox.y >= 0 && shareBox.y + shareBox.height <= 568,
        'share control must remain reachable on a narrow touch viewport: '+JSON.stringify(shareBox));

    // All six localized packs expose the public-share labels. This is a static
    // check in the same run so a missing translation cannot hide the control.
    const localeKeys = await page.evaluate(async () => {
        const codes = ['en', 'zh', 'pt', 'es', 'fr', 'vi'];
        const result = {};
        for (const code of codes) {
            const pack = (await import('/models/neighbors/locales/' + code + '.js?share-check=1')).default;
            result[code] = ['share', 'copied', 'shareFailed'].every(key => typeof pack[key] === 'string' && pack[key]);
        }
        return result;
    });
    assert.deepEqual(localeKeys, { en: true, zh: true, pt: true, es: true, fr: true, vi: true });
    assert.deepEqual([...errors, ...secondErrors], []);
    console.log('Nearby view share passed: explicit camera priority, private trail isolation, 3D/photo restore, relay event and six locales');
    await context.close();
});
