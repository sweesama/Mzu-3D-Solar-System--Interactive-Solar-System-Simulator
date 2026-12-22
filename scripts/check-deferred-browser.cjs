'use strict';
const assert = require('node:assert/strict');
const {run}=require('./browser-test-server.cjs');
run(async(browser,baseURL)=>{
    const ctx=await browser.newContext({baseURL,locale:'en-US',viewport:{width:375,height:812},isMobile:true,hasTouch:true});
    const p=await ctx.newPage(), errors=[], requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(90000);
    let release;
    const waitForRelease=new Promise(resolve=>{release=resolve;});
    await ctx.route('**/*',async r=>{
        const url=new URL(r.request().url());
        if(url.origin!==baseURL) return r.abort();
        if(/(bennu|itokawa)\.glb|galaxy_(dust|stars)\.png/.test(url.pathname)) requests.push(url.pathname);
        if(url.pathname.endsWith('/itokawa.glb')) await waitForRelease;
        return r.continue();
    });
    await p.goto('/?quality=low',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    assert.deepEqual(requests,[]);
    assert.equal(await p.evaluate(()=>!!THREE.GLTFLoader),false);
    const search=async name=>{
        await p.tap('#quick-search-open');
        await p.fill('#cosmos-search-input',name);
        await p.waitForSelector('#cosmos-match-0');
        assert.match(await p.innerText('#cosmos-match-0'),new RegExp(name,'i'));
        await p.keyboard.press('Enter');
    };
    await search('Bennu');
    await p.waitForFunction(()=>window.CURRENT_FOCUS==='Asteroid Bennu');
    assert.deepEqual(requests,['/models/bennu.glb']);
    const pending=p.waitForRequest('**/itokawa.glb');
    await search('Itokawa');
    await pending;
    await search('Earth');
    await p.waitForFunction(()=>window.CURRENT_FOCUS==='Earth');
    release();
    await p.waitForFunction(()=>!!findCelestialObject('Itokawa'));
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(()=>window.CURRENT_FOCUS),'Earth','Deferred results should respect newer selections');
    await search('Itokawa');
    await p.waitForFunction(()=>window.CURRENT_FOCUS==='Asteroid Itokawa');
    for(const moon of ['Nix','Hydra']){
        const loaded=p.waitForResponse(r=>r.url().endsWith('/'+moon.toLowerCase()+'_shape.json'));
        await p.evaluate(name=>focusCelestialObject(name,{duration:20}),moon);
        await loaded;
        await p.waitForFunction(name=>findCelestialObject(name).mesh.geometry.type==='BufferGeometry',moon);
    }
    await p.tap('#starmap-toggle');
    await p.waitForFunction(()=>skyGalaxyObject.userData.dataLoaded);
    await p.tap('#starmap-toggle');
    await p.tap('#starmap-toggle');
    assert.deepEqual(requests.sort(),['/models/bennu.glb','/models/itokawa.glb','/textures/galaxy_dust.png','/textures/galaxy_stars.png']);
    assert.deepEqual(errors,[]);
    console.log('Passed optional asset deferral, cached models, superseded requests and first star map activation');
    await ctx.close();
});
