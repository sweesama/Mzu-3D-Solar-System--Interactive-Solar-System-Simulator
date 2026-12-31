'use strict';
// Verify the actual modal camera and its fallback, without a device, GA or remote assets.
const {run}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');
run(async(browser,baseURL)=>{
    const context=await browser.newContext({baseURL,reducedMotion:'reduce',locale:'zh-CN',viewport:{width:390,height:844}});
    const p=await context.newPage();
    const errors=[],downloads=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(90000);
    await context.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!==baseURL&&/^https?:/.test(url.protocol))return route.abort();
        if(/neighbors\/.+\.bin$/.test(url.pathname))downloads.push(url.pathname);
        return route.continue();
    });
    for(const [dir,tag] of [['','en'],['zh-cn/','zh-CN'],['pt-br/','pt-BR'],['es/','es'],['vi/','vi'],['fr/','fr']]){
        await p.goto('/'+dir+'magellanic-clouds-guide.html');
        assert.equal(await p.getAttribute('html','lang'),tag);
        assert.equal(await p.locator('.mg-lang nav a[hreflang]').count(),6);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(downloads,[]);
    await p.evaluate(()=>{
        window.outcome=[];
        window.SiteAnalytics={track:(name,params)=>outcome.push([name,params.target_id])};
    });
    const events=()=>p.evaluate(()=>outcome);
    const here=p.url();
    const link=p.locator('a[data-flight=SMC]');
    await link.scrollIntoViewIfNeeded();
    const y=await p.evaluate(()=>scrollY);
    await p.route('**/smc-balanced.bin*',route=>route.abort(),{times:1});
    await link.click();
    const target=id=>p.frameLocator('.mw-portal[data-approach='+id+'] .mw-landed iframe');
    const smc=target('SMC');
    await smc.locator('body[data-arrival=fallback]').waitFor();
    assert.deepEqual(await events(),[['deep_enter','SMC'],['deep_arrival_fallback','SMC']]);
    await smc.locator('#retry').click();
    await smc.locator('body[data-target=SMC][data-arrival=ready]').waitFor();
    await p.waitForFunction(()=>outcome.length===3);
    assert.deepEqual((await events())[2],['deep_arrival_ready','SMC']);
    assert.equal(await smc.locator('html').getAttribute('lang'),'fr');
    await smc.locator('[data-stop="2"]').click();
    await smc.locator('#sky[data-pose^="2.000/"]').waitFor();
    const pose=await smc.locator('#sky').getAttribute('data-pose');
    await smc.locator('#remnant').click();
    const child=smc.frameLocator('.mw-portal[data-approach=E0102] .mw-landed iframe');
    await child.locator('body[data-state=ready][data-arrival=ready]').waitFor({state:'attached'});
    assert.equal(p.url(),here);
    await child.locator('#back').click();
    await smc.locator('.mw-portal').waitFor({state:'detached'});
    assert.equal(await smc.locator('#sky').getAttribute('data-pose'),pose);
    assert.equal((await events()).filter(([n,id])=>n==='deep_arrival_ready'&&id==='E0102').length,1);
    await smc.locator('button[data-target=LMC]').click();
    const lmc=target('LMC');
    await lmc.locator('body[data-target=LMC][data-arrival=ready]').waitFor();
    assert.equal(p.frames().length,2);
    assert.equal(context.pages().length,1);
    assert.equal(await p.locator('.mw-portal iframe').count(),1);
    const firstStayed=await lmc.locator('#sky').evaluate(sky=>{
        const wheel=()=>sky.dispatchEvent(new WheelEvent('wheel',{deltaY:104,bubbles:true,cancelable:true}));
        wheel();
        const stayed=!window.frameElement.inert;
        wheel();
        return stayed;
    });
    assert(firstStayed);
    await p.locator('.mw-portal').waitFor({state:'detached'});
    assert.equal(p.url(),here);
    assert(Math.abs(await p.evaluate(()=>scrollY)-y)<3);
    assert.equal((await events()).filter(([n])=>n==='deep_arrival_ready').length,3);
    // Browsers that expose transferable canvases may still reject worker
    // WebGL. Make sure the replacement canvas renders and responds without
    // having to download the 3D model again.
    const before=downloads.length;
    await p.addInitScript(()=>{
        if(HTMLCanvasElement.prototype.transferControlToOffscreen){
            HTMLCanvasElement.prototype.transferControlToOffscreen=()=>{throw Error('Canvas transfer blocked')};
        }
    });
    await p.goto('/nearby-galaxies.html?target=SMC&lang=fr');
    await p.waitForSelector('body[data-graphics=local][data-target=SMC][data-arrival=ready]');
    assert.equal(downloads.length,before+1);
    await p.locator('[data-stop="2"]').click();
    await p.locator('#sky[data-pose^="2.000/"]').waitFor();
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('Passed six static guide editions, SMC retry, LMC handoff, arrival counts, wheel return and local canvas fallback.');
});
