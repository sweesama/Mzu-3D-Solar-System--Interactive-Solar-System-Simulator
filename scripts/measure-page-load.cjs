'use strict';
// Measure compressed response bodies, excluding headers. Use a clean mobile context
// per route and block third-party requests so these checks do not count as visits.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const baseURL = 'https://www.3dsolarsystem.net';
const defaults = ['/?quality=low','/vi/?quality=low','/fr/classroom.html','/gravity-sandbox.html','/distance/','/distance/?lang=fr','/today.html?lang=vi','/deep-space.html'];
async function measure(browser, path) {
    const ctx = await browser.newContext({baseURL,locale:'en-US',isMobile:true,hasTouch:true,
        viewport:{width:375,height:812},deviceScaleFactor:2,serviceWorkers:'block'});
    try {
        const errors=[];
        await ctx.route('**/*',route=>{
            const u=new URL(route.request().url());
            return u.origin===baseURL || !/^https?:$/.test(u.protocol) ? route.continue() : route.abort();
        });
        const page=await ctx.newPage();
        page.on('pageerror',e=>errors.push(e.message));
        page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()]);});
        page.setDefaultTimeout(90000);
        await page.goto(path,{waitUntil:'domcontentloaded'});
        await page.waitForSelector('#site-language-panel [aria-pressed="true"]',{state:'attached'});
        await page.waitForFunction(()=>!document.querySelector('button[aria-controls="site-language-panel"][aria-busy]'));
        if(await page.locator('#loading-screen').count()) await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
        await page.waitForTimeout(300);
        const result=await page.evaluate(()=>{
            const nav=performance.getEntriesByType('navigation')[0];
            const resources=performance.getEntriesByType('resource');
            const scripts=resources.filter(r=>new URL(r.name).pathname.endsWith('.js'));
            const locales=scripts.filter(r=>/^\/(?:locales\/|site-language\.js)/.test(new URL(r.name).pathname));
            const sum=items=>items.reduce((total,item)=>total+item.encodedBodySize,0);
            // With request interception the speculative scanner can produce
            // multiple entries for one URL. Count each distinct language file once.
            const unique = new Map();
            for(const item of locales) unique.set(item.name,Math.max(unique.get(item.name)||0,item.encodedBodySize));
            return {
                lang:document.documentElement.lang,
                html:nav.encodedBodySize,assets:sum(resources),js:sum(scripts),i18n:[...unique.values()].reduce((a,b)=>a+b,0),
                domMs:Math.round(nav.domContentLoadedEventEnd),
                scripts:scripts.map(r=>[new URL(r.name).pathname,r.encodedBodySize,r.initiatorType])
            };
        });
        return {path,...result,errors};
    } finally {await ctx.close();}
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
    const results=[];
    try {
        const paths=process.argv.slice(2);
        for (const path of paths.length?paths:defaults) {
            const row=await measure(browser,path);
            results.push(row);
            const {scripts,...summary}=row;
            console.log(summary.path,summary.lang,'bytes',summary.assets,'JS',summary.js,'language',summary.i18n,'DCL ms',summary.domMs,summary.errors);
            if(process.env.CHECK_REPORT)fs.writeFileSync(process.env.CHECK_REPORT,JSON.stringify(results,null,2));
        }
        if (results.some(r=>r.errors.length)) process.exitCode=1;
    } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
