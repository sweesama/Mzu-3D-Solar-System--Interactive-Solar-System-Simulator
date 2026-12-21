'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'pt-BR',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
    });
    const failures = [];
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) {
            failures.push('external request ' + url.href);
            return route.abort();
        }
        return route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
        if (response.status() >= 400) failures.push(response.url());
    });
    await context.addInitScript(() => {
        localStorage.removeItem('mzu-passport-activities-v1');
    });

    await page.goto('/cosmic-journey.html?lang=pt&stop=proxima', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#cosmic-canvas');
    assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
    assert.equal(await page.locator('.cosmic-stop').count(), 8);
    assert.match(await page.textContent('#cosmic-title'), /Viagem/);
    assert.equal(await page.locator('.cosmic-stop[aria-current="step"]').getAttribute('data-stop-id'), 'proxima');
    assert.ok(await page.locator('#cosmic-canvas').boundingBox());
    assert.ok(await page.locator('#cosmic-distance').count());
    assert.equal(await page.locator('#cosmic-distance').count(), 1);
    assert.equal(await page.locator('#cosmic-distance-sun').count(), 0);
    assert.equal(await page.locator('#cosmic-distance-label').textContent(), 'Distância aproximada da Terra');
    assert.equal(await page.locator('a[data-cosmic="sourceVoyager"]').getAttribute('href'), 'https://science.nasa.gov/mission/voyager/fast-facts/');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile overflow');
    assert.equal(await page.locator('#cosmic-speed').getAttribute('aria-label'), 'Velocidade de reprodução');
    assert.equal(await page.locator('.cosmic-top nav').getAttribute('aria-label'), 'Navegação da página');
    await page.screenshot({ path: path.join(process.cwd(), '.playwright-mcp/cosmic-mobile-pt.png'), fullPage: true });

    await page.click('#lang-toggle');
    await page.click('#site-language-panel [data-language="es"]');
    assert.equal(await page.locator('html').getAttribute('lang'), 'es');
    assert.match(await page.textContent('#cosmic-title'), /Viaje/);
    assert.match(await page.textContent('#cosmic-distance'), /años luz/);
    assert.equal(await page.locator('#cosmic-distance-label').textContent(), 'Distancia aproximada desde la Tierra');
    await page.locator('[data-stop-id="neptune"]').click();
    assert.equal(await page.locator('#cosmic-distance-label').textContent(), 'Distancia aproximada desde el Sol');

    await page.evaluate(() => CosmicJourney.setProgress(1));
    assert.ok(await page.evaluate(() => OrbitProgress.snapshot().activities.includes('voyage:beyond')));
    assert.match(await page.textContent('#cosmic-stage-status'), /completado/);
    await page.click('#cosmic-play');
    await page.waitForFunction(()=>CosmicJourney.getProgress()>0 && CosmicJourney.getProgress()<0.5);
    await page.click('#cosmic-play');
    assert.equal(await page.textContent('#cosmic-play'),'Reproducir viaje');
    for (const id of ['earth','moon','sun','neptune','heliopause','center','andromeda']) {
        await page.locator('[data-stop-id="'+id+'"]').click();
        await page.waitForFunction(stop=>document.querySelector('.cosmic-stop[aria-current="step"]').dataset.stopId===stop,id);
    }
    await page.goto('/cosmic-journey.html?lang=zh&stop=andromeda', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#cosmic-canvas');
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
    assert.match(await page.textContent('#cosmic-title'), /宇宙/);
    assert.equal(await page.locator('.cosmic-stop[aria-current="step"]').getAttribute('data-stop-id'), 'andromeda');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Chinese mobile overflow');
    assert.equal(await page.locator('#cosmic-distance-label').textContent(), '距地球（近似）');
    assert.ok(!await page.evaluate(() => OrbitProgress.snapshot().activities.includes('voyage:beyond')), 'a shared link is a preview');
    await page.evaluate(() => CosmicJourney.setProgress(Number('NaN')));
    assert.equal(await page.evaluate(() => CosmicJourney.getProgress()), 1, 'NaN does not reset completed progress');
    await page.locator('[data-stop-id="heliopause"]').click();
    assert.equal(await page.locator('#cosmic-distance-label').textContent(), '距太阳（近似）');
    await page.goto('/cosmic-journey.html?lang=zh&progress=NaN', { waitUntil: 'domcontentloaded' });
    assert.equal(await page.evaluate(() => CosmicJourney.getProgress()), 0, 'NaN query falls back to the starting point');
    await page.screenshot({path:path.join(process.cwd(), '.playwright-mcp/overnight-earth.jpg'),quality:88,scale:'css'});
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('[data-stop-id="andromeda"]').click();
    await page.screenshot({ path: path.join(process.cwd(), '.playwright-mcp/cosmic-desktop-zh.png'), fullPage: true });
    assert.deepEqual(failures, []);
    console.log('Passed cosmic journey deep links, four-language switching, responsive canvas and completion progress');
    await context.close();
});
