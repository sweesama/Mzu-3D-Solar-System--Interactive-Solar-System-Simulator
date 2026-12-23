'use strict';

// Serve the local checkout at the canonical origin *inside Playwright only*.
// Intercept every request. No test events or page views reach the provider.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, local) => {
    const origin = 'https://www.3dsolarsystem.net';
    const ctx = await browser.newContext({ baseURL:origin, locale:'en-US', viewport:{width:390,height:844},
        isMobile:true, hasTouch:true, serviceWorkers:'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(75000);
    const errors = [], tags = [], vitals = [];
    page.on('pageerror', err => errors.push(err.message));
    await ctx.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (!/^https?:$/.test(url.protocol)) return route.continue();
        if (url.hostname === 'www.googletagmanager.com') {
            tags.push(url.pathname);
            return route.fulfill({ contentType:'application/javascript', body:'/* provider stub */' });
        }
        if (url.origin !== origin) return route.abort();
        const response = await route.fetch({ url:local + url.pathname + url.search, maxRetries:2 });
        if (url.pathname === '/analytics.js') {
            const body = (await response.text()).replace('Math.random() < 0.25', 'true');
            return route.fulfill({ response, body });
        }
        if (url.pathname.includes('web-vitals')) vitals.push(url.pathname);
        return route.fulfill({ response });
    });
    const visit = async url => page.goto(url,{waitUntil:'domcontentloaded'});
    const summaries = async () => page.evaluate(() =>
        dataLayer.filter(e => e[1]==='solar_runtime').map(e => e[2]));
    const finish = async () => {
        await page.evaluate(() => {
            dispatchEvent(new Event('pagehide'));
            dispatchEvent(new Event('pagehide'));
        });
        return summaries();
    };
    await visit('/?quality=low&probe=secret');
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    const ready = await page.evaluate(() => dataLayer.filter(e=>e[1]==='solar_scene_ready').map(e=>e[2]));
    assert.equal(ready.length,1);
    assert(ready[0].load_ms>0 && ready[0].quality==='low');
    assert(!JSON.stringify(ready).includes('secret'));
    await page.waitForFunction(()=>dataLayer.some(e=>e[1]==='solar_runtime'));
    const solar = await finish();
    assert.equal(solar.length,1);
    assert.equal(solar[0].scene_kind,'solar');
    assert.equal(solar[0].quality,'low');
    assert(solar[0].active_ms>=10000 && solar[0].frame_count>0);
    assert(!JSON.stringify(solar).includes('secret'));
    console.log('Solar window', solar[0].active_ms, 'ms,', solar[0].frame_count,'intervals');

    await visit('/gravity-sandbox.html?probe=secret');
    await page.locator('[data-preset="harmonic"]').click();
    await page.waitForTimeout(2400);
    await page.locator('#sandbox-view').click();
    await page.waitForSelector('#sandbox-3d:visible');
    await page.waitForTimeout(2400);
    await page.locator('#sandbox-pause').click();
    const sandbox = await finish();
    assert.deepEqual(sandbox.map(e=>e.scene_kind).sort(), ['sandbox_2d','sandbox_3d']);
    assert(!JSON.stringify(sandbox).includes('secret'));
    console.log('Sandbox 2D and 3D reported separately');

    await visit('/moon.html?quality=low');
    await page.click('#begin-button');
    await page.waitForTimeout(3200);
    assert.deepEqual((await finish()).map(e=>e.scene_kind),['expedition']);

    await visit('/star-cluster.html?target=Hyades');
    await page.waitForSelector('body[data-state=ready]',{state:'attached'});
    await page.click('#play');
    await page.waitForTimeout(2800);
    assert.deepEqual((await finish()).map(e=>e.scene_kind),['cluster']);
    // All four remaining deep-sky animation paths are on-demand. Static
    // images must not generate a continuous sample while we wait for input.
    for (const [url,ready,play,kind] of [
        ['/nebula-flight.html?target=Orion','body[data-state=ready]','#play','nebula_flight'],
        ['/cosmic-journey.html?view=zoom','body[data-scene=ready]','#z-play','journey'],
        ['/crab-nebula.html','body[data-scene=ready]','#flight','nebula_view'],
        ['/orion-nebula.html','body[data-scene=ready]','#flight','nursery']
    ]) {
        await visit(url);
        await page.waitForSelector(ready,{state:'attached'});
        await page.click(play);
        await page.waitForTimeout(3200);
        assert.deepEqual((await finish()).map(e=>e.scene_kind),[kind],url);
        console.log('Passed',kind);
    }
    // A queued animation callback can predate the synchronous WebGL submission.
    // Reproduce that timestamp without making the test depend on GPU speed.
    // A separate 620 ms freeze after startup must still affect the rating.
    await page.addInitScript(()=>{
        if (!location.search.includes('startupGap')) return;
        const raf = window.requestAnimationFrame.bind(window);
        let frame = 0;
        window.requestAnimationFrame = cb => {
            if (cb.name !== 'animate') return raf(cb);
            return raf(()=>{
                const ready = window.dataLayer.find(e=>e[1]==='solar_scene_ready')[2].load_ms;
                const offset = frame===0 ? -1291 : frame*16 + (frame>=20 ? 620 : 0);
                frame++;
                cb(ready+offset);
                if (frame===100) window.completedFrameTest=true;
            });
        };
    });
    await visit('/?quality=low&startupGap');
    await page.waitForFunction(()=>window.completedFrameTest);
    const [gap]=await finish();
    assert.equal(gap.max_ms,636,'startup blocking must not inflate the later stall');
    assert.equal(gap.rating,'poor');
    assert(gap.active_ms>=2204 && gap.active_ms<2400);
    console.log('Passed stale startup callback and actual post-startup freeze');
    assert.equal(tags.length,9);
    assert.equal(vitals.length,9);

    await page.addInitScript(()=>{window['ga-disable-G-783407FTTB']=true;});
    await visit('/?quality=low');
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    assert.equal(await page.evaluate(()=>window.SiteAnalytics.monitor('solar')===null && !window.gtag),true);
    assert.equal(tags.length,9);
    assert.equal(vitals.length,9);
    assert.deepEqual(errors,[]);
    console.log('Passed intercepted production-origin metrics, deduplication, quality, privacy and opt-out');
    await ctx.close();
});
