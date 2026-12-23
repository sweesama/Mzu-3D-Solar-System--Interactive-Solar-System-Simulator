'use strict';

const {run,switchLanguage} = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

run(async (browser,baseURL) => {
    const ctx = await browser.newContext({baseURL,locale:'zh-CN',isMobile:true,hasTouch:true,
        viewport:{width:320,height:655},deviceScaleFactor:2});
    const errors=[];
    await ctx.route('**/*', route=>{
        if(new URL(route.request().url()).origin===baseURL) return route.continue();
        errors.push(route.request().url());
        return route.abort();
    });
    await ctx.addInitScript(()=>{
        window.events=[];
        window.gtag=(...args)=>window.events.push(args);
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
            writeText(url) {window.copied=url;}
        }});
    });
    const p=await ctx.newPage();
    p.setDefaultTimeout(30000);
    p.on('pageerror',error=>errors.push(error.message));
    p.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    const set = (id,num)=>p.locator(id).evaluate((el,n)=>{
        el.value=n;
        for (const event of ['input','change']) el.dispatchEvent(new Event(event,{bubbles:true}));
    },num);
    const fits=async()=>{
        const info=await p.evaluate(()=>{
            const rect=id=>document.getElementById(id).getBoundingClientRect();
            return {w:document.documentElement.scrollWidth-innerWidth,
                overlap:rect('count').right>rect('share').left && rect('count').top<rect('share').bottom,
                clipped:rect('speed').right>rect('orbits').right+1, active:document.querySelectorAll('#scenarios [aria-current]').length};
        });
        assert.ok(info.w<=1 && !info.overlap && !info.clipped && info.active===1,p.url()+' '+JSON.stringify(info));
    };
    const snapshot=()=>p.evaluate(()=>['question','value','reading-a','reading-b','headline','elapsed','play-label']
        .map(id=>document.getElementById(id).textContent).concat(document.getElementById('speed').value,document.getElementById('compare').checked));
    await p.goto('/what-if.html');
    assert.equal(await p.getAttribute('html','lang'),'zh-CN');
    assert.deepEqual(await p.evaluate(()=>OrbitProgress.whatifs),['sun','moons','jupiter','mass']);
    await set('#clock',1200);
    assert.match(await p.textContent('#elapsed'),/499/);
    await set('#parameter',30);
    await set('#clock',10000);
    assert.match(await p.textContent('#elapsed'),/^30 天/);
    assert.match(await p.textContent('#reading-a'),/^0\.132 /);
    await p.click('#reset');
    await p.selectOption('#speed','4');
    await p.click('#play');
    await p.waitForFunction(()=>document.getElementById('clock').valueAsNumber>0);
    await p.click('#play');
    await set('#clock',9990);
    await p.click('#play');
    await p.waitForFunction(()=>document.getElementById('clock').value==='10000' && !document.getElementById('play').classList.contains('running'));
    assert.deepEqual(await p.evaluate(()=>events.map(e=>e[1]).filter(v=>v==='what_if_start'||v==='what_if_complete')),
        ['what_if_start','what_if_complete']);
    assert.equal(await p.evaluate(()=>OrbitProgress.snapshot().whatifs),0,'Scrubbing to the final frame must not earn a challenge');
    await p.click('#play');
    await p.waitForFunction(()=>document.getElementById('clock').valueAsNumber<10000);
    await p.click('#play');
    await p.click('#play');
    await p.waitForFunction(()=>OrbitProgress.snapshot().whatifs===1);
    assert.ok(await p.evaluate(()=>OrbitProgress.snapshot().whatifIds.includes('sun')));
    for(const [language,width] of [['pt',320],['es',375],['vi',320],['fr',320],['en',768],['zh',1380]]) {
        await p.setViewportSize({width,height:850});
        await switchLanguage(p,language);
        for(const [key,v] of [['moons',550000],['jupiter',120],['mass',300],['sun',365]]){
            await p.locator('#scenarios [href="#'+key+'"]').click();
            await set('#parameter',v);
            assert.equal(await p.inputValue('#parameter'),String(v));
            if(key==='moons') {
                assert.equal(await p.getAttribute('#parameter','min'),'550000');
                assert.equal((await p.textContent('#reading-b')).replace(/\D/g,''),'550000');
            }
            await set('#clock',8300);
            await fits();
            assert.ok(!(await snapshot()).join(' ').match(/undefined|NaN|Infinity/));
            if(key==='mass') {
                await set('#parameter',100);
                assert.equal(await p.textContent('#headline'),await p.evaluate(()=>WhatIfText('circular',SiteLanguage.read())));
                await set('#parameter',25);
                assert.equal(await p.textContent('#headline'),await p.evaluate(()=>WhatIfText('unbound',SiteLanguage.read())));
            }
        }
    }
    await p.goto('/what-if.html?lang=es&p=705000&t=3571&utm_medium=social#moons');
    await p.uncheck('#compare');
    await p.selectOption('#speed','2');
    await p.click('#share');
    const link=await p.evaluate(()=>window.copied);
    assert.ok(!link.includes('utm_medium'));
    assert.equal(new URL(link).hash,'#moons');
    const original=await snapshot();
    await p.goto('/what-if.html?lang=zh#mass');
    await p.goto(link);
    assert.deepEqual(await snapshot(),original);
    assert.equal(await p.isVisible('#baseline'),false);
    await p.locator('#related [href="#mass"]').click();
    assert.equal(await p.inputValue('#parameter'),'50');
    assert.equal(await p.inputValue('#clock'),'0');
    await p.goBack();
    assert.deepEqual(await snapshot(),original);
    assert.equal(await p.evaluate(()=>OrbitProgress.snapshot().whatifs),1);
    const [download]=await Promise.all([p.waitForEvent('download'),p.click('#poster')]);
    assert.equal(download.suggestedFilename(),'what-if-moons.png');
    const buffer=await fs.readFile(await download.path());
    assert.equal(buffer.readUInt32BE(16),1080);
    assert.equal(buffer.readUInt32BE(20),1350);
    await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:null});});
    await p.click('#share');
    assert.equal(await p.inputValue('#copy-field'),link);
    await p.goto('/what-if.html?p=500000&t=Infinity&speed=0#moons');
    assert.equal(await p.inputValue('#parameter'),'600000');
    assert.equal(await p.inputValue('#speed'),'1');
    assert.equal(await p.inputValue('#clock'),'0');
    await p.goto('/what-if.html?p=NaN#unknown');
    assert.equal(await p.locator('#scenarios a[aria-current]').getAttribute('href'),'#sun');
    for (const key of ['moons','jupiter','mass']) {
        await p.goto('/what-if.html#'+key);
        await p.selectOption('#speed','4');
        await p.click('#play');
        await p.waitForFunction(()=>document.getElementById('clock').value==='10000' && !document.getElementById('play').classList.contains('running'));
    }
    assert.match(await p.innerText('#challenge-link'),/4 \/ 4/);
    assert.equal(await p.getAttribute('#challenge-link','href'),'passport.html#badges');
    assert.equal(await p.evaluate(()=>OrbitProgress.snapshot().whatifs),4);
    assert.deepEqual(await p.evaluate(()=>OrbitProgress.snapshot().whatifIds),['sun','moons','jupiter','mass']);
    assert.deepEqual(errors,[]);
    console.log('Passed four scenarios, timeline, six languages, share round-trip, PNG, fallback and invalid input checks');
    await ctx.close();
});
