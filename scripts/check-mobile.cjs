'use strict';
// Emulate touch, device scale and hardware hints. This does not benchmark a physical phone.
const {run, switchLanguage} = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');
run(async(browser,baseURL)=>{
    const webkit = browser.browserType().name()==='webkit';
    const ctx = await browser.newContext({baseURL,locale:'pt-BR',isMobile:true,hasTouch:true,
        viewport:webkit?{width:375,height:812}:{width:360,height:740},deviceScaleFactor:webkit?3:2});
    const page = await ctx.newPage();
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{ if(r.status()>=400) errors.push(r.url()); });
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    if (!webkit) await page.addInitScript(()=>{
        Object.defineProperty(navigator,'deviceMemory',{value:2});
        Object.defineProperty(navigator,'hardwareConcurrency',{value:2});
        Object.defineProperty(navigator.connection,'saveData',{value:true});
    });
    await page.goto('/',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden],#loading-screen.failed',{state:'attached'});
    if (await page.isVisible('#loading-screen.failed')) {
        const hasGL = await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl'));
        console.log('Fallback',await page.innerText('#loading-screen'));
        assert.ok(webkit && !hasGL,'Unexpected renderer failure');
        assert.ok((await page.innerText('#loading-screen')).length>35);
    } else {
        const state=await page.evaluate(()=>({
            quality:activeQuality, ratio:renderer.getPixelRatio(),save:saveDataEnabled,
            clear:document.elementFromPoint(innerWidth/2,innerHeight/2)===renderer.domElement
        }));
        console.log(browser.browserType().name(),state);
        if(!webkit){
            assert.equal(state.quality,'low');
            assert.ok(state.ratio<=1.25 && state.save);
        }
        assert.ok(state.clear,'Mobile center should be interactive');
        await page.tap('#panel-open');
        await page.waitForSelector('#experience-panel');
        await switchLanguage(page,'es');
        await page.tap('[data-tab="today"]');
        assert.match(await page.innerText('a[href="passport.html#daily"]'),/diaria/i);
        await page.tap('a[href="today.html"]');
        await page.waitForSelector('#planet-grid .planet-card');
        assert.equal(await page.getAttribute('html','lang'),'es');
    }
    assert.deepEqual(errors,[]);
    console.log('Passed mobile smoke test',browser.browserType().name());
    await ctx.close();
});
