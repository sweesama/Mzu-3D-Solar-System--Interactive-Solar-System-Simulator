'use strict';

const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

function count(text) {
    return Number(String(text || '').match(/^\s*(\d+)/)?.[1] || NaN);
}
function errorsFor(page) {
    const errors = [];
    page.on('pageerror', error => errors.push('pageerror: ' + error.message));
    page.on('response', response => {
        if (response.status() >= 400) errors.push('HTTP ' + response.status() + ': ' + response.url());
    });
    return errors;
}
async function open(page, path = '/gravity-sandbox.html?lang=en') {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#sandbox-hud');
    await page.waitForFunction(() => window.GravitySandbox && window.GravitySandboxState);
}
async function hud(page) {
    return count(await page.textContent('#sandbox-hud'));
}
async function clear(page) {
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#sandbox-hud');
}
async function dragLaunch(page) {
    const box = await page.locator('#sandbox').boundingBox();
    assert.ok(box && box.width > 220 && box.height > 160, 'canvas is usable');
    await page.mouse.move(box.x + box.width * .78, box.y + box.height * .50);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .64, box.y + box.height * .40, { steps: 4 });
    await page.mouse.up();
    await page.waitForFunction(() => Number(document.querySelector('#sandbox-hud')?.textContent.match(/^\s*(\d+)/)?.[1]) === 5);
}

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        serviceWorkers: 'block'
    });
    const failures = [];
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL || !/^https?:$/.test(url.protocol)) return route.continue();
        failures.push('remote request: ' + url.href);
        return route.abort();
    });
    const page = await context.newPage();
    const errors = errorsFor(page);
    page.setDefaultTimeout(12000);

    await open(page);
    await clear(page);
    assert.equal(await hud(page), 4, 'fresh page starts with the starter system');
    await page.waitForFunction(() => !document.querySelector('#sandbox-quick-launch')?.hidden);
    assert.equal(await page.locator('#sandbox-try').isVisible(), true, 'trial entry remains available');
    assert.equal(await page.locator('#sandbox-undo').isDisabled(), true, 'undo starts disabled');

    await page.click('#sandbox-quick-launch');
    await page.waitForFunction(() => Number(document.querySelector('#sandbox-hud')?.textContent.match(/^\s*(\d+)/)?.[1]) === 5);
    assert.equal(await page.locator('#sandbox-quick-launch').isHidden(), true, 'quick action closes after launch');
    assert.equal(await page.locator('#sandbox-undo').isEnabled(), true, 'quick launch creates an undo checkpoint');
    assert.match(await page.textContent('#sandbox-status'), /circular|圆轨道/i, 'quick launch explains its assisted speed');

    await page.click('#sandbox-undo');
    await page.waitForFunction(() => Number(document.querySelector('#sandbox-hud')?.textContent.match(/^\s*(\d+)/)?.[1]) === 4);
    await page.waitForFunction(() => !document.querySelector('#sandbox-quick-launch')?.hidden);
    assert.equal(await page.locator('#sandbox-undo').isDisabled(), true, 'undo restores the clean starter');
    await dragLaunch(page);
    assert.equal(await page.locator('#sandbox-quick-launch').isHidden(), true, 'free drag takes over after launch');
    assert.equal(await page.locator('#sandbox-undo').isEnabled(), true, 'free drag creates its own undo checkpoint');
    assert.doesNotMatch(await page.textContent('#sandbox-status'), /circular|圆轨道/i, 'free drag keeps its own speed feedback');

    await clear(page);
    await page.click('[data-preset="binary"]');
    await page.waitForFunction(() => Number(document.querySelector('#sandbox-hud')?.textContent.match(/^\s*(\d+)/)?.[1]) === 5);
    assert.equal(await page.locator('#sandbox-quick-launch').isHidden(), true, 'preset selection suppresses quick launch');
    assert.equal(await page.locator('#sandbox-trial').isHidden(), true, 'preset selection leaves trial closed');

    await page.evaluate(() => {
        window.__quickShared = '';
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async value => { window.__quickShared = String(value); } }
        });
    });
    await page.click('#sandbox-share');
    await page.waitForFunction(() => window.__quickShared.includes('sys=v2.'));
    const sharedURL = await page.evaluate(() => window.__quickShared);
    assert.equal(new URL(sharedURL).pathname, '/gravity-sandbox.html', 'share keeps the sandbox route');
    const shared = await context.newPage();
    const sharedErrors = errorsFor(shared);
    await shared.goto(sharedURL, { waitUntil: 'domcontentloaded' });
    await shared.waitForSelector('#sandbox-hud');
    await shared.waitForFunction(() => window.GravitySandbox && window.GravitySandboxState);
    assert.equal(await hud(shared), 5, 'shared system keeps its body count');
    assert.equal(await shared.locator('#sandbox-shared-banner').isVisible(), true, 'shared mode is explicit');
    assert.equal(await shared.locator('#sandbox-quick-launch').isHidden(), true, 'shared mode never offers quick launch');
    await shared.close();
    assert.deepEqual(sharedErrors, []);

    await clear(page);
    await page.click('[data-preset="binary"]');
    await page.waitForFunction(() => localStorage.getItem('mzu-gravity-draft') !== null);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#sandbox-hud');
    assert.equal(await hud(page), 5, 'draft returns the edited preset');
    assert.equal(await page.locator('#sandbox-quick-launch').isHidden(), true, 'draft recovery suppresses quick launch');

    await page.evaluate(() => localStorage.clear());
    await open(page, '/gravity-sandbox.html?lang=en&trial=1');
    await page.waitForSelector('#sandbox-trial:not([hidden])');
    assert.equal(await page.locator('#sandbox-quick-launch').isHidden(), true, 'trial mode owns the practice row');
    assert.equal(await page.locator('#sandbox-trial-launch').isVisible(), true);
    await page.click('#sandbox-trial-cancel');
    assert.equal(await page.locator('#sandbox-trial').isHidden(), true, 'trial cancel closes only the trial panel');

    assert.deepEqual(errors, [], errors.join('\n'));
    assert.deepEqual(failures, [], failures.join('\n'));
    console.log('Passed quick launch, undo, free drag, preset, share, draft and trial isolation');
    await context.close();
});
