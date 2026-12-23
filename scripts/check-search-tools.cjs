'use strict';
const {run,switchLanguage}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');

run(async(browser,baseURL)=>{
    const p=await browser.newPage({baseURL,locale:'en-US',viewport:{width:390,height:844}});
    const errors=[];
    p.setDefaultTimeout(8000);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('response',r=>{if(r.url().startsWith(baseURL)&&r.status()>=400)errors.push(r.url())});
    await p.addInitScript(()=>{
        window.events=[];
        window.gtag=(method,event,data)=>events.push({event,data});
    });
    const layout=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),
        'horizontal overflow on '+p.url()+' at '+p.viewportSize().width);
    await p.goto('/size-comparison/');
    const comparisons=()=>p.evaluate(()=>events.filter(e=>e.event==='planet_compare'));
    const preset=pair=>p.locator('[data-pair="'+pair+'"]');
    assert.equal((await comparisons()).length,0);
    assert.equal(await preset('Jupiter,Saturn').getAttribute('aria-pressed'),'true');
    await preset('Earth,Jupiter').click();
    assert.equal(await preset('Earth,Jupiter').getAttribute('aria-pressed'),'true');
    assert.match(await p.innerText('#pair-readout'),/11\.21/);
    for(const width of [320,390,768,1280]){
        await p.setViewportSize({width,height:844});
        await layout();
        const [earth,jupiter]=await p.locator('#pair-stage .disc').evaluateAll(els=>
            els.map(el=>el.getBoundingClientRect().toJSON()));
        assert(earth.right<jupiter.left && Math.abs(earth.bottom-jupiter.bottom)<1);
        assert(Math.abs(earth.width/jupiter.width-12756/142984)<0.001);
        const tracks=await p.locator('.scale-track').evaluateAll(els=>els.map(el=>el.offsetWidth));
        assert.equal(new Set(tracks).size,1);
    }
    await p.setViewportSize({width:320,height:780});
    for(const planet of await p.locator('#size-a option').evaluateAll(list=>list.map(o=>o.value))){
        await p.selectOption('#size-a',planet);
        await p.locator('#pair-stage .disc').first().evaluate(async el=>{
            const img=new Image();
            img.src=getComputedStyle(el).backgroundImage.split('"')[1];
            await img.decode();
        });
    }
    await preset('Earth,Venus').click();
    for(const lang of ['zh','vi','fr','es','pt','en']){
        await switchLanguage(p,lang);
        await layout();
        assert.equal(await p.inputValue('#size-a'),'Earth');
        if(lang!=='en')assert(!/Planet size comparison|Compare any two|Pick two planets/.test(await p.innerText('main')));
    }
    const actions=await comparisons();
    assert.equal(actions.length,1);
    assert.equal(actions[0].data.first_planet,'Earth');
    assert.equal(actions[0].data.second_planet,'Jupiter');

    await p.route('**/sky-ephemeris.js*',async route=>{
        const res=await route.fetch();
        const src=(await res.text()).replace('function nextClosest(name, jd) {',
            '$& window.approachCalls=(window.approachCalls||0)+1;');
        await route.fulfill({response:res,body:src});
    });
    await p.goto('/distance/venus/');
    await p.waitForSelector('#venus-range');
    const initial=await p.innerText('#sky-clock');
    await p.waitForFunction(clock=>document.getElementById('sky-clock').innerText!==clock,initial);
    assert.equal(await p.evaluate(()=>window.approachCalls),1);
    const [pos,actual]=await p.evaluate(()=>{
        const sky=window.SkyEphemeris;
        const km=sky.motion('Venus',sky.julianDate(new Date())).distKm;
        return [parseFloat(document.querySelector('#venus-range').style.getPropertyValue('--position')),
            (km-38200000)/(261000000-38200000)*100];
    });
    assert(Math.abs(pos-Math.max(0,Math.min(actual,100)))<0.01);
    for(const lang of ['zh','vi','fr','es','pt','en']){
        await switchLanguage(p,lang);
        await layout();
        await p.waitForFunction(l=>document.querySelector('#venus-range').dataset.lang===l,lang);
        assert.match(await p.innerText('#dist-km'),/\d/);
        assert(await p.locator('#dist-km').evaluate(el=>el.getBoundingClientRect().bottom<innerHeight));
    }
    assert.equal(await p.evaluate(()=>window.approachCalls),1);
    assert.deepEqual(errors,[]);
    console.log('Passed six languages, all eight textures, diameter ratios, presets, event deduplication, Venus range and approach caching');
});
