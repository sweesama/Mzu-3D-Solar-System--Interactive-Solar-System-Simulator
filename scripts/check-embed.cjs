'use strict';
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

run(async (browser, origin) => {
    const context = await browser.newContext({baseURL:origin, locale:'en-US', viewport:{width:390,height:844}, serviceWorkers:'block'});
    const page = await context.newPage();
    page.setDefaultTimeout(55000);
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const external = 'https://school.invalid', widget = 'https://widget.invalid';
    let checkLabels = false;
    await context.route('**/*',async route => {
        const url = new URL(route.request().url());
        if (checkLabels && route.request().resourceType() === 'document') return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
        if (url.origin === external) return route.fulfill({contentType:'text/html',body:'<!doctype html><iframe width="370" height="530" src="'+widget+'/?embed=1&amp;lang=en&amp;focus=Mars"></iframe>'});
        if (url.origin === widget) return route.fulfill({response:await route.fetch({url:origin+url.pathname+url.search})});
        return url.origin === origin ? route.continue() : route.abort();
    });
    await page.addInitScript(() => {
        window.events = [];
        window.gtag = (...args)=>events.push(args);
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{ window.copied = text; }}});
        if (window.parent !== window) {
            for (const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){ throw new DOMException('blocked','SecurityError'); }});
        }
    });
    await page.goto('/embed.html?lang=en',{waitUntil:'domcontentloaded'});
    await page.selectOption('#embed-target','Saturn');
    await page.selectOption('#embed-ratio','4/3');
    await page.locator('#embed-preview').scrollIntoViewIfNeeded();
    const waitReady = async frame => frame.waitForFunction(()=>window.events?.some(e=>e[1]==='solar_scene_ready'));
    const frame = await (await page.locator('#embed-preview').elementHandle()).contentFrame();
    await waitReady(frame);
    assert.equal(await frame.evaluate(()=>window.CURRENT_FOCUS),'Saturn');
    assert.equal(await frame.evaluate(()=>events.filter(e=>e[1].startsWith('solar_embed_')).length),0);
    checkLabels = true;
    const labels = {en:'Starting view',zh:'初始视角',fr:'Vue de départ',vi:'Góc nhìn ban đầu',es:'Vista inicial',pt:'Vista inicial'};
    for(const lang of ['en','fr','vi','es','pt','zh']){
        if (lang!=='en') await switchLanguage(page,lang);
        await page.waitForFunction(lang=>document.querySelector('#example-link').textContent.includes('lang='+lang),lang);
        assert.equal(await page.textContent('#target-label'),labels[lang]);
        assert.equal(await page.getAttribute('#embed-preview','src'),'./?embed=1&lang='+lang+'&focus=Saturn');
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        const code = await page.textContent('#example-frame');
        assert.ok(code.includes('aspect-ratio:4/3') && code.includes('lang='+lang+'&amp;focus=Saturn'));
    }
    for(const id of ['example-frame','example-link']){
        await page.click('[data-code="'+id+'"]');
        assert.equal(await page.evaluate(()=>window.copied),await page.textContent('#'+id));
    }
    assert.deepEqual(await page.evaluate(()=>events.filter(e=>e[1].startsWith('embed_')).map(e=>e[1])),['embed_code_copy','embed_link_copy']);
    checkLabels = false;
    await page.goto(external+'/a-private-path',{waitUntil:'load'});
    const remote = page.frames().find(f=>f.url().startsWith(widget));
    assert(remote,page.frames().map(f=>f.url()).join(' '));
    await remote.waitForFunction(()=>window.dataLayer?.some(e=>e[1]==='solar_scene_ready')).catch(async e => {
        console.error(errors,remote.url(),await remote.evaluate(()=>window.dataLayer?.map(e=>e[1])));
        throw e;
    });
    await remote.waitForFunction(()=>window.CURRENT_FOCUS==='Mars');
    assert.deepEqual(await remote.evaluate(()=>dataLayer.find(e=>e[0]==='config')[2]),{page_location:widget+'/',page_referrer:''});
    const use = async () => remote.evaluate(()=>dataLayer.filter(e=>e[0]==='event' && e[1].startsWith('solar_embed_')));
    assert.deepEqual((await use()).map(e=>e[1]),['solar_embed_loaded']);
    const spot = await remote.waitForFunction(()=>{
        for(let y = 200; y < innerHeight-80; y+=15) for(let x = 70; x < innerWidth-20; x+=15) {
            const canvas = document.elementFromPoint(x,y);
            if(canvas?.tagName==='CANVAS' && canvas.parentElement===document.body) return {x,y};
        }
    });
    await remote.locator('body > canvas').first().click({position:await spot.jsonValue(),clickCount:2});
    await remote.waitForFunction(()=>dataLayer.some(e=>e[1]==='solar_embed_engaged'));
    assert.deepEqual((await use()).map(e=>e[1]),['solar_embed_loaded','solar_embed_engaged']);
    assert.doesNotMatch(JSON.stringify(await use()),/private|embed-test|focus|Mars/);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('Embed passed • six languages, copy, resize, preview isolation, external use, storage denied');
});
