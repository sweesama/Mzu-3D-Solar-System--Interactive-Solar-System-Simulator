'use strict';
// Smoke-test public pages without recording synthetic visits or sending data
// to analytics providers. Times include the runner's own network and WebGL.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const baseURL = 'https://www.3dsolarsystem.net/';
async function inspect(browser, path) {
    const ctx = await browser.newContext({baseURL, locale:'pt-BR', isMobile:true, hasTouch:true,
        viewport:{ width:375, height:812 }, deviceScaleFactor:2, serviceWorkers:'block'});
    try {
        const errors = [];
        const page = await ctx.newPage();
        const started = Date.now();
        await ctx.route('**/*', r => {
            const u=new URL(r.request().url());
            if (!/^https?:$/.test(u.protocol) || u.origin===new URL(baseURL).origin) return r.continue();
            return r.abort();
        });
        page.on('response', res => { if (res.status()>=400) errors.push([res.url(),res.status()]); });
        page.on('pageerror', e=>errors.push(e.message));
        page.setDefaultTimeout(90000);
        await page.goto(path,{waitUntil:'domcontentloaded'});
        const explorer=await page.locator('#loading-screen').count();
        const current = new URL(path,baseURL);
        const expected = current.searchParams.get('lang') || current.pathname.match(/^\/(vi|fr|es)\//)?.[1] || 'pt-BR';
        const next = expected === 'vi' ? 'fr' : expected === 'fr' ? 'vi' : 'es';
        if (explorer) await page.waitForSelector('#loading-screen[hidden],#loading-screen.failed',{state:'attached'});
        await page.waitForSelector('#site-language-panel [aria-pressed="true"]',{state:'attached'});
        const stats=await page.evaluate(()=>{
            const assets=performance.getEntriesByType('resource');
            const round=Math.round;
            return {
                lang:document.documentElement.lang, title:document.title,
                serverMs:round(performance.getEntriesByType('navigation')[0].responseStart),
                firstPaintMs:round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),
                elapsedMs:round(performance.now()), overflow:document.documentElement.scrollWidth>innerWidth+1,
                failed:!!document.querySelector('.failed#loading-screen'),
                bytes:assets.reduce((n,r)=>n+r.transferSize,0),
                largest:assets.sort((a,b)=>b.transferSize-a.transferSize).slice(0,4).map(a=>[new URL(a.name).pathname,a.transferSize])
            };
        });
        console.log(path,Date.now()-started,JSON.stringify(stats),errors);
        assert.deepEqual(errors,[]);
        assert.ok(!stats.failed && !stats.overflow);
        assert.equal(stats.lang,expected);
        assert.equal(await page.locator('#site-language-panel [data-language]').count(),6);
        await page.locator('button[aria-controls="site-language-panel"]').click();
        await page.locator('#site-language-panel [data-language="'+next+'"]').click();
        await page.waitForFunction(lang=>document.documentElement.lang===lang,next);
        assert.equal(await page.getAttribute('html','lang'),next);
        assert.deepEqual(errors,[]);
    } finally { await ctx.close(); }
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
    try { for(const path of process.argv.slice(2)) await inspect(browser,path); }
    finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
