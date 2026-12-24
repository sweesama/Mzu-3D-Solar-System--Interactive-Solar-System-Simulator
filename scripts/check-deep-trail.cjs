'use strict';

// Browser regression for the personal deep-space trail. The trail is local to
// this browser and must never override an explicit clean URL or leak into a
// public share link.
const { run } = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
    });
    const failures = [];
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) {
            return route.abort();
        }
        return route.continue();
    });
    await context.addInitScript(() => {
        window.sharedLink = '';
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async url => { window.sharedLink = String(url); } }
        });
    });

    const page = await context.newPage();
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
        if (response.status() >= 400) failures.push(response.url());
    });
    page.setDefaultTimeout(90000);

    const ready = () => page.waitForSelector('body[data-state=ready]', { state: 'attached' });
    const rail = async value => page.locator('#progress').evaluate((input, next) => {
        input.value = String(next);
        for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
    }, value);
    const value = selector => page.locator(selector).inputValue();
    const noRunning = async () => assert.notEqual(
        await page.locator('body').getAttribute('data-flight'),
        'running',
        'a restored deep-space trail must be paused'
    );

    // A cluster trail survives returning to the atlas and can be resumed from
    // the atlas card. An explicit URL remains authoritative over that trail.
    await page.goto('/deep-space.html?lang=zh', { waitUntil: 'domcontentloaded' });
    await page.click('[data-stop="Hyades"]');
    await page.waitForURL('**/star-cluster.html?*target=Hyades*');
    await ready();
    await rail(430);
    await page.click('#back');
    await page.waitForURL('**/deep-space.html*');
    await page.waitForSelector('#trail-resume:not([hidden])');
    await page.click('#trail-resume');
    await page.waitForURL('**/star-cluster.html?*target=Hyades*');
    await ready();
    assert.equal(new URL(page.url()).searchParams.get('target'), 'Hyades');
    assert.equal(await value('#progress'), '430');
    await noRunning();

    await page.goto('/star-cluster.html?target=Hyades&at=20&lang=zh', { waitUntil: 'domcontentloaded' });
    await ready();
    assert.equal(await value('#progress'), '200', 'an explicit rail position must override the trail');

    // A remnant trail includes both the flight rail and the cut plane. The
    // passport entry is the deliberate personal-history surface for resuming.
    await page.goto('/deep-space.html?lang=zh', { waitUntil: 'domcontentloaded' });
    await page.click('[data-stop="G292"]');
    await page.waitForURL('**/nebula-flight.html?*target=G292*');
    await ready();
    await rail(500);
    await page.click('#halve');
    assert.equal(await value('#section'), '50');
    await page.goto('/passport.html?lang=zh#deep-log', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#deep-log [data-resume="G292"]');
    await page.click('#deep-log [data-resume="G292"]');
    await page.waitForURL('**/nebula-flight.html?*target=G292*');
    await ready();
    assert.equal(new URL(page.url()).searchParams.get('target'), 'G292');
    assert.equal(await value('#progress'), '500');
    assert.equal(await value('#section'), '50');
    assert.equal(await page.locator('#play').getAttribute('data-action'), 'resume');

    // Return to the personal log and undo an individual removal, including its pin.
    assert.equal(new URL(await page.locator('#back').evaluate(a=>a.href)).pathname,'/passport.html');
    await page.click('#back');
    await page.waitForURL('**/passport.html*');
    await page.click('#trail-pin-G292');
    await page.click('#trail-pin-G292 + .trail-action');
    assert.equal(await page.locator('#trail-pin-G292').count(),0);
    await page.click('#trail-undo');
    assert.equal(await page.locator('#trail-pin-G292').getAttribute('aria-pressed'),'true');

    // Malformed query data may be displayed as a safe starting state, but it
    // must never become a stored trail or enter the public share URL.
    await page.evaluate(() => localStorage.removeItem('mzu-deep-trail-v1'));
    await page.goto('/nebula-flight.html?target=G292&at=%3Cscript%3Ebad%3C%2Fscript%3E&cut=javascript%3A1&lang=zh', {
        waitUntil: 'domcontentloaded'
    });
    await ready();
    const stored = await page.evaluate(() => localStorage.getItem('mzu-deep-trail-v1') || '');
    assert(!/<script|javascript:|%3c|%3e/i.test(stored), 'malicious query leaked into the deep trail');
    await page.click('#share-flight');
    const shared = new URL(await page.evaluate(() => window.sharedLink));
    assert.equal(shared.searchParams.get('target'), 'G292');
    assert(!/<script|javascript:|%3c|%3e/i.test(shared.toString()), 'malicious query leaked into share');

    assert.deepEqual(failures, []);
    console.log('Passed deep trail resume, explicit URL precedence, G292 cut restore and query privacy');
    await context.close();
});
