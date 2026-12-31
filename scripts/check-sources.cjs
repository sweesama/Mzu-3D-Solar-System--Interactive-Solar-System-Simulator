'use strict';
// Keep all feedback on loopback. The analytics double records calls, never sends them.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

run(async (browser,baseURL) => {
    const page = await browser.newPage({baseURL,locale:'en-US', viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{ if (r.status() >= 400) errors.push(r.url()); });
    await page.route('**/*',route=>{
        const url = new URL(route.request().url());
        if(url.origin !== baseURL) return route.abort();
        return route.continue();
    });
    await page.addInitScript(() => {
        window.events = [];
        window.gtag = (...args) => events.push(args);
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
            writeText:async text=>{ if (window.denied) throw Error(); window.clip=text; }
        }});
    });
    const shot = async name => {
        if (process.env.SOURCE_SHOTS) await page.screenshot({path:process.env.SOURCE_SHOTS + name + '.jpg',quality:90});
    };
    const fits = async () => assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1));
    const names = {en:'Reading the sky',zh:'读懂星空',pt:'Como ler o céu',es:'Cómo leer el cielo',fr:'Lire le ciel',vi:'Đọc bầu trời'};
    await page.goto('/sources.html?from=home');
    await page.waitForSelector('#guide h1');
    for (const [lang,title] of Object.entries(names)) {
        if (lang !== 'en') await switchLanguage(page,lang);
        await page.waitForFunction(t=>document.querySelector('#guide h1').textContent===t,title);
        assert.equal(await page.locator('#guide article').count(),17);
        if (lang !== 'en') assert.doesNotMatch(await page.textContent('#local-clouds p'), /Surveys guide/);
        assert(await page.locator('#guide img').evaluate(img=>img.complete && img.naturalWidth>0));
        await fits();
        if(lang==='zh') await shot('guide-small');
        await page.click('#report-link');
        await page.waitForSelector('#feedback:not([hidden])');
        assert(!await page.isVisible('#guide'));
        if(lang!=='en') assert.notEqual(await page.textContent('#report-title'),'How was your visit?');
        await fits();
        if(lang==='zh') await shot('report-small');
        await page.click('#read-link');
    }
    await page.setViewportSize({width:1280,height:850});
    await switchLanguage(page,'zh');
    await shot('guide');
    await page.goto('/sources.html?from=sandbox&lang=zh#feedback');
    await page.waitForSelector('#feedback:not([hidden])');
    assert(await page.isDisabled('#send'));
    const privateText = 'private sample <b>text</b> & ?sys=secret';
    await page.fill('#notes',privateText);
    await page.check('[name=topic][value=science]');
    await page.click('#copy');
    assert.equal(await page.evaluate(()=>window.clip),'科学内容纠错\n\n'+privateText);
    await page.check('#context');
    await page.click('#copy');
    const copy = await page.evaluate(()=>window.clip);
    assert(copy.includes('/gravity-sandbox.html'));
    assert(!copy.includes('from=') && !copy.includes('Mozilla/'));
    await page.click('#send');
    assert(await page.isVisible('#queued'));
    await page.check('[name=topic][value=bug]');
    assert(await page.isDisabled('#send'));
    assert.deepEqual(await page.evaluate(()=>window.events),[['event','feedback_science',{section:'sandbox'}]]);
    assert(!page.url().includes('private'));
    assert.match(await page.getAttribute('#feedback a','href'),/^https:\/\/github.com\/sweesama\/[\w-]+\/issues\/new$/);
    await page.evaluate(()=>{ window.denied=true; });
    await page.click('#copy');
    assert(await page.isVisible('#manual'));
    assert((await page.inputValue('#report')).includes(privateText));
    await page.goto('/sources.html?from=bogus&lang=fr#feedback');
    await page.waitForFunction(()=>document.querySelector('#send').textContent==='Envoyer le sujet');
    await page.evaluate(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}));
    await page.check('[name=topic][value=speed]');
    await page.click('#send');
    assert(await page.isVisible('#off'));
    assert.deepEqual(await page.evaluate(()=>window.events),[]);
    await page.setViewportSize({width:320,height:568});
    await fits();
    await page.goto('/sources.html?lang=en#e0102');
    await page.waitForSelector('#e0102:target');
    await fits();
    assert.deepEqual(errors,[]);
    console.log('Passed sources in 6 languages, privacy, copy fallback, direct navigation and 320px layout');
});
