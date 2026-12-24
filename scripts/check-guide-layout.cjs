'use strict';

const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const page = await browser.newPage({
        baseURL,
        locale: 'en-US',
        viewport: { width: 1366, height: 768 }
    });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/?quality=low', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#loading-screen[hidden]', { state: 'attached' });
    await page.waitForSelector('#experience-panel:not([hidden])');

    const visibleTiles = () => page.evaluate(() => {
        const panel = document.querySelector('#experience-panel').getBoundingClientRect();
        return [...document.querySelectorAll('.expedition-tile')].filter(tile => {
            const rect = tile.getBoundingClientRect();
            return rect.height && rect.top >= panel.top && rect.bottom <= Math.min(innerHeight, panel.bottom);
        }).length;
    });
    assert.equal(await visibleTiles(), 8, 'desktop guide keeps all expeditions reachable');

    for (const language of ['en', 'fr', 'vi', 'pt', 'es', 'zh']) {
        await switchLanguage(page, language);
        assert.equal(await visibleTiles(), 8, language + ' guide clips expedition tiles');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), language + ' guide overflows horizontally');
    }

    await page.setViewportSize({ width: 390, height: 844 });
    // The CSS breakpoint is applied before the media query's change handler.
    // Wait for the drawer to finish closing before reopening it on mobile.
    await page.waitForSelector('#experience-panel[hidden]', { state:'attached' });
    await page.click('#panel-open');
    await page.waitForSelector('#guide-tab-labs:visible');
    assert.equal(await page.locator('.guide-tab').count(), 4, 'mobile guide has four categories');
    assert.ok(await page.locator('#guide-group-labs .guide-group-head strong').textContent(), 'category heading is visible');
    await page.locator('#guide-tab-labs').click();
    assert.equal(await page.getAttribute('#experience-panel', 'data-section'), 'labs');
    await page.locator('#guide-tab-labs').press('ArrowRight');
    assert.equal(await page.getAttribute('#experience-panel', 'data-section'), 'today', 'arrow navigation advances category');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile guide overflows horizontally');

    assert.deepEqual(errors, []);
    console.log('Guide layout passed six languages, desktop reachability, mobile tabs and keyboard navigation');
    await page.close();
});
