'use strict';

// M33 HD is intentionally tested as a warm upgrade. A stalled or failed HD
// request must leave the balanced model usable, expose a retry, and never
// replace the model with an empty canvas.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL, locale: 'en-US', viewport: { width: 1280, height: 720 },
        serviceWorkers: 'block'
    });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let holdResolve, startedResolve;
    const held = new Promise(resolve => { holdResolve = resolve; });
    const started = new Promise(resolve => { startedResolve = resolve; });
    let highRequests = 0;
    await context.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        if (url.pathname === '/models/neighbors/m33-high.bin') {
            highRequests += 1;
            if (highRequests === 1) {
                startedResolve();
                await held;
                return route.continue().catch(()=>{});
            }
            if (highRequests === 2) return route.abort('connectionreset');
        }
        return route.continue();
    });

    try {
        await page.goto('/nearby-galaxies.html?target=M33&quality=balanced&lang=en', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('body[data-scene="ready"][data-quality="balanced"]');
        const balancedBytes = await page.locator('body').getAttribute('data-bytes');

        await page.locator('button[data-quality="high"]').click();
        await page.waitForSelector('body[data-scene="switching"]');
        await Promise.race([started,page.waitForTimeout(10000)]);
        assert.equal(highRequests,1);
        await page.waitForSelector('#retry:not([hidden])');
        assert.equal(await page.locator('#retry').textContent(), 'Cancel');
        await page.locator('#retry').click();
        await page.waitForSelector('body[data-scene="ready"][data-quality="balanced"]');
        assert.equal(await page.locator('body').getAttribute('data-bytes'), balancedBytes);
        holdResolve();

        // A failed retry preserves the already-rendered balanced scene and
        // turns the same action into a real high-quality retry.
        await page.locator('button[data-quality="high"]').click();
        await page.waitForSelector('#progress.recoverable #retry');
        await page.waitForSelector('body[data-scene="ready"][data-quality="balanced"]');
        assert.equal(await page.locator('#retry').textContent(), 'Retry');
        assert.equal(await page.locator('#retry').isVisible(), true);
        await page.locator('#retry').click();
        await page.waitForSelector('body[data-scene="ready"][data-quality="high"]');
        assert.equal(await page.locator('body').getAttribute('data-bytes'),'15181248');
        assert.equal(highRequests,3,'HD should complete on the next explicit retry');
        assert.deepEqual(errors, []);
        console.log('M33 weak-link upgrade keeps balanced view, supports cancel and retries HD');
    } finally {
        holdResolve();
        await context.close();
    }
});
