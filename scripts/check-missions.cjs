'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {run,switchLanguage} = require('./browser-test-server.cjs');

run(async(browser,baseURL)=>{
    const ctx = await browser.newContext({baseURL,locale:'pt-BR',timezoneId:'Asia/Shanghai',
        viewport:{width:320,height:568},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    await ctx.route('**/*',route=>{
        const url = new URL(route.request().url());
        if (url.origin!==baseURL) return route.abort();
        if (url.pathname==='/' && url.searchParams.has('date')) return route.fulfill({contentType:'text/html',body:'Calendar target'});
        return route.continue();
    });
    page.setDefaultTimeout(60000);
    const fits = async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+page.url());
    const shot = name => page.screenshot({path:path.join('.playwright-mcp','overnight-'+name+'.jpg'),quality:85,scale:'css'});
    // Day boundary is local to the visitor, independent of the UTC sky date.
    await page.clock.setFixedTime(new Date('2026-12-19T16:01:00Z'));
    await page.goto('/passport.html#daily');
    await fits();
    assert.equal(await page.locator('.medal-grid a').count(),10);
    assert.equal(await page.locator('.whatif-grid a').count(),4);
    assert.equal(await page.locator('.whatif-grid a.complete').count(),0);
    assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().whatifs),0);
    assert.match(await page.textContent('#daily-title'),/salto/);
    await switchLanguage(page,'es');
    assert.match(await page.textContent('#daily-title'),/gravedad/);
    await switchLanguage(page,'zh');
    await page.tap('#daily-start');
    await page.waitForURL(/experiments\.html.*#jump/,{waitUntil:'domcontentloaded'});
    assert.equal(await page.getAttribute('html','lang'),'zh-CN');
    await fits();
    assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().done),false);
    await page.tap('#run');
    await page.tap('.daily-award');
    await page.waitForURL(/passport\.html.*#daily/,{waitUntil:'domcontentloaded'});
    assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().run),1);
    assert.equal(await page.locator('.mission-week .checked').count(),1);
    await page.reload();
    await page.waitForSelector('.mission-week .checked');
    await page.setViewportSize({width:390,height:844});
    await page.locator('#daily').evaluate(el=>el.scrollIntoView());
    await shot('daily');
    await page.clock.setFixedTime(new Date('2026-12-20T16:01:00Z'));
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    assert.match(await page.textContent('#daily-title'),/月/);
    assert.ok(await page.evaluate(()=>OrbitProgress.record('note','moon')));
    assert.ok(!await page.evaluate(()=>OrbitProgress.record('note','moon')));
    await page.clock.setFixedTime(new Date('2026-12-21T16:01:00Z'));
    await page.goto('/today.html?lang=zh&date=2028-01-12#events');
    await fits();
    await page.locator('#event-list a[data-event-date]').first().tap();
    await page.waitForURL(/\/\?date=/);
    await page.goto('/passport.html#daily');
    assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().run),3);
    assert.equal(await page.locator('.medal-grid a.earned').count(),2);
    assert.equal(await page.locator('.whatif-grid a.complete').count(),0);
    await page.locator('#badges').evaluate(el=>el.scrollIntoView());
    await shot('badges');
    await page.setViewportSize({width:1366,height:768});
    await page.locator('#badges').evaluate(el=>el.scrollIntoView());
    await shot('desktop-badges');
    await page.setViewportSize({width:320,height:568});
    for(const slug of ['cosmic-journey','today','gravity-sandbox']){
        await page.goto('/'+slug+'.html?lang=pt');
        await fits();
        await switchLanguage(page,'es');
        await fits();
    }
    // On day 18 the original sequence continues with a playable orbital challenge.
    await page.clock.setFixedTime(new Date('2027-01-05T16:01:00Z'));
    await page.goto('/passport.html?lang=zh#daily');
    assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().task),'whatif:sun');
    await page.tap('#daily-start');
    await page.waitForURL(/what-if\.html.*#sun/);
    await page.selectOption('#speed','4');
    await page.tap('#play');
    await page.waitForFunction(()=>OrbitProgress.snapshot().done);
    await page.tap('#challenge-link');
    await page.waitForSelector('.whatif-grid a.complete[data-whatif-id="sun"]');
    assert.equal(await page.locator('.whatif-grid a.complete').count(),1);
    for (const mode of ['sessionStorage','memory']) {
        const restricted = await ctx.newPage();
        restricted.on('pageerror',e=>errors.push(e.message));
        await restricted.addInitScript(mode=>{
            Object.defineProperty(window,'localStorage',{get(){throw new Error('Unavailable');}});
            if(mode==='memory') Object.defineProperty(window,'sessionStorage',{get(){throw new Error('Unavailable');}});
        },mode);
        await restricted.goto('/passport.html?lang=en#daily');
        assert.equal(await restricted.evaluate(()=>OrbitProgress.snapshot().mode),mode);
        assert.ok(await restricted.evaluate(()=>OrbitProgress.record('lab','light') || OrbitProgress.snapshot().labs===1));
        assert.ok(await restricted.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await restricted.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Passed',browser.browserType().name(),'320px layouts, language switches, original missions and day 18, task links, streak, badges and storage fallback');
    await ctx.close();
});
