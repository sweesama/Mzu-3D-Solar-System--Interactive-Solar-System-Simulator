'use strict';
// Optional desktop path. Use the same local Chromium setup as check-pillars-depth.cjs.
const assert=require('node:assert/strict');
const {run}=require('./browser-test-server.cjs');

function watch(){
    window.passes=[];
    document.addEventListener('DOMContentLoaded',()=>{
        const setup=CloudRenderer.setup;
        CloudRenderer.setup=(...args)=>{
            const draw=setup(...args);
            return Object.assign(settings=>{
                draw(settings);
                const {state,moving}=settings;
                passes.push({pose:{...state},moving,tier:draw.lighting});
            },draw);
        };
    });
}

run(async(browser,baseURL)=>{
    const context=await browser.newContext({baseURL,viewport:{width:1024,height:608},
        locale:'zh-CN',reducedMotion:'no-preference',serviceWorkers:'block'});
    try{
        const page=await context.newPage(),outside=[],errors=[],volumes=[];
        page.setDefaultTimeout(90000);
        await page.addInitScript(watch);
        await context.route('**/*',route=>{
            const u=new URL(route.request().url());
            if(u.origin!==baseURL){outside.push(u.host);return route.abort()}
            if(u.pathname.startsWith('/models/pillars/'))volumes.push(u.pathname);
            return route.continue();
        });
        page.on('pageerror',error=>errors.push(error.message));
        const count=()=>page.evaluate(()=>passes.length);
        const frame=(after,moving=false)=>page.evaluate(({after,moving})=>new Promise((ok,fail)=>{
            const deadline=performance.now()+90000;
            function check(){
                const last=passes.at(-1);
                if(passes.length>after&&last.moving===moving&&last.tier==='depth')return ok(last.pose);
                if(performance.now()>deadline)return fail(Error('Missing flyover frame'));
                requestAnimationFrame(check);
            }
            check();
        }),{after,moving});
        const take=async (id,moving=false)=>{
            const before=await count();
            await page.click(id);
            return frame(before,moving);
        };
        const matches=(a,b)=>{
            for(const key in a)assert(Math.abs(a[key]-b[key])<1e-5,'Camera changed at '+key);
        };
        await page.goto('/pillars-of-creation.html?from=gallery&lang=zh');
        await page.waitForSelector('body[data-flat=true] #flat-space');
        assert(await page.isHidden('#flyover'));assert.deepEqual(volumes,[]);
        const initial=await take('#photo-toggle');
        assert.equal(volumes.length,3);
        assert.equal(await page.getAttribute('#flyover','aria-label'),'飞越柱顶');
        await page.focus('#flyover');
        await page.keyboard.press('Enter');
        await frame(7,true);
        const paused=await take('#flyover');
        assert.equal(await page.getAttribute('body','data-pass'),'paused');
        await page.reload();
        matches(paused,await frame(0));
        assert.equal(await page.getAttribute('body','data-pass'),'paused');
        await take('#flyover',true);
        const k=await count();
        await page.mouse.move(506,288);await page.mouse.down();
        await page.mouse.move(597,347,{steps:6});await page.mouse.up();
        const turned=await frame(k);
        assert(turned.yaw>paused.yaw);
        assert.equal(await page.getAttribute('body','data-flight'),'idle');
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForSelector('#flyover[aria-label="下个视角"]');
        matches(initial,await take('#reset'));
        const start=await count(),samples=[];
        for(let i=0;i<4;i++)samples.push(await take('#flyover'));
        assert.equal(await count(),start+4);
        assert(samples[1].pitch>1&&samples[3].yaw>2.8);
        assert.equal(await page.getAttribute('body','data-flight'),'idle');
        matches(samples[2],await take('#flyover'));
        await page.click('#depth-quality');
        await page.waitForSelector('body[data-lighting=integrated] #space');
        assert(await page.isHidden('#flyover'));
        matches(samples[2],await take('#depth-quality'));
        await page.click('[data-band="2"]');
        await page.waitForSelector('body[data-flat=true] #divider');
        assert(await page.isHidden('#flyover'));
        assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
        console.log('HD flyover, pause, restore, drag, four fixed views, reverse, HD switch and Webb comparison OK');
    }finally{await context.close()}
});
