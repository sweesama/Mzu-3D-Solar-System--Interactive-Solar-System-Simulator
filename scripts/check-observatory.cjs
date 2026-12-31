'use strict';
// Browser regression for the paired telescope fields and on-demand HD plates.
const assert=require('node:assert/strict');
const {run,switchLanguage}=require('./browser-test-server.cjs');
const fs=require('node:fs');
const path=require('node:path');
const previews=path.join(__dirname,'../textures/deep-sky');
const total=fs.readdirSync(previews).filter(n=>n.endsWith('.webp'))
    .reduce((bytes,n)=>bytes+fs.statSync(path.join(previews,n)).size,0);
assert.ok(total<400*1024,'all gallery previews must fit in 400 KiB');
const fields=[
    ['HorseheadNebula','heic1307a','weic2411a',2704],
    ['ButterflyNebula','heic0910h','heic2011b',3432],
    ['Westerlund2','heic1509a','heic1509b',4000],
    ['OmegaCentauri','eso1119b','heic2409a',4000]
];
run(async(browser,baseURL)=>{
    const page=await browser.newPage({baseURL,locale:'en',hasTouch:true,viewport:{width:1220,height:800},reducedMotion:'reduce'});
    page.setDefaultTimeout(45000);
    const errors=[],assets=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url().includes('/observations/'))assets.push(new URL(r.url()).pathname)});
    const open=async (id,params='')=>{
        await page.goto('/observatory.html?lang=en&target='+id+params);
        await page.waitForSelector('body[data-scene=ready]');
    };
    const ready=async plate=>{
        await page.waitForSelector('body[data-scene=ready][data-plate="'+plate+'"]');
        const src=await page.locator('#viewport img').getAttribute('src');
        assert.equal(src,'textures/observations/'+plate+'.jpg');
        assert.ok((await page.getAttribute('#source','href')).endsWith('/'+plate+'/'));
        assert.equal(await page.locator('#details button').count(),3);
        assert.equal(await page.locator('#pins button').count(),3);
    };
    const zoomed=()=>page.locator('#viewport img').evaluate(img=>new DOMMatrix(getComputedStyle(img).transform).a>1);
    for(const [id,plate,other,size] of fields){
        assets.length=0;
        await open(id,'&from=galaxy');
        await ready(plate);
        assert.deepEqual(assets,['/textures/observations/'+plate+'.jpg']);
        assert.ok((await page.getAttribute('#back','href')).includes('stop='+id));
        await page.click('#pins button');
        assert.ok(await zoomed());
        const before=await page.locator('#viewport img').evaluate(el=>el.width);
        await page.click('#hd');
        await page.waitForFunction(w=>document.querySelector('#viewport img').naturalWidth===w,size);
        assert.equal(await page.getAttribute('#hd','data-loading'),'false');
        assert.equal(await page.getAttribute('body','data-scene'),'ready');
        assert.ok(Math.abs(await page.locator('#viewport img').evaluate(el=>el.width)-before)<=1,'HD framing drift');
        assert.ok(await zoomed());
        await page.keyboard.press('0');
        assert.equal(await zoomed(),false);
        await page.click('#bands button:nth-child(2)');
        await ready(other);
        assert.equal(await page.locator('#hd').isVisible(),false);
        await page.click('#details button:last-child');
        await page.reload();
        await ready(other);
        assert.ok(await zoomed());
        await page.click('#expand');
        assert.equal(await page.locator('aside').isVisible(),false);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('aside').isVisible(),true);
        await page.click('#about');
        assert.equal(await page.locator('#sources a').count(),2);
        await page.keyboard.press('Escape');
    }
    await open('Westerlund2','&from=sky');
    for(const [width,height,lang] of [[320,568,'pt'],[390,844,'zh'],[667,375,'es'],[820,1180,'en']]){
        await page.setViewportSize({width,height});
        await switchLanguage(page,lang);
        assert.equal(new URL(await page.getAttribute('#back','href'),page.url()).searchParams.get('lang'),lang);
        const failures=await page.evaluate(()=>{
            const failures=[];
            if(document.documentElement.scrollWidth>innerWidth)failures.push('width');
            for(const selector of ['#back','#options','#hd','.controls','#bands','#name','#details','#targets']){
                const el=document.querySelector(selector),r=el.getBoundingClientRect();
                if(r.left<-.5||r.right>innerWidth+.5)failures.push(selector);
            }
            if(document.querySelector('#back').getBoundingClientRect().right>document.querySelector('#options').getBoundingClientRect().left)failures.push('top collision');
            if(document.querySelector('#hd').getBoundingClientRect().right>document.querySelector('.controls').getBoundingClientRect().left)failures.push('toolbar collision');
            return failures;
        });
        assert.deepEqual(failures,[],lang);
    }
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'no-preference'});
    if(browser.browserType().name()==='chromium'){
        const session=await page.context().newCDPSession(page);
        const pinch=(type,d)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:190-d,y:200,id:1},{x:190+d,y:200,id:2}]:[]});
        await pinch('touchStart',48);
        await pinch('touchMove',80);
        await pinch('touchMove',110);
        await pinch('touchEnd',0);
        await session.detach();
        assert.ok(await zoomed(),'pinch zoom');
    }
    // A slow primary HD transfer must be cancelled when the user selects the
    // other plate. It may finish later, but it must never replace the current
    // observation or leave an obsolete loading state behind.
    let unblock;
    const gate=new Promise(resolve=>{unblock=resolve});
    const primary=r=>r.url().endsWith('heic1509a-hd.jpg');
    const started=page.waitForRequest(primary);
    const cancelled=page.waitForEvent('requestfailed',primary);
    await page.route('**/heic1509a-hd.jpg',async route=>{await gate;await route.continue()});
    await page.tap('#hd');
    await started;
    await page.waitForFunction(()=>document.querySelector('#hd').dataset.loading==='true');
    await page.tap('#bands button:nth-child(2)');
    await ready('heic1509b');
    assert.equal(await page.getAttribute('#hd','data-loading'),'false');
    unblock();
    await cancelled;
    await ready('heic1509b');
    await page.unroute('**/heic1509a-hd.jpg');
    await page.route('**/heic1307a-hd.jpg',r=>r.abort());
    await open('HorseheadNebula');
    await page.tap('#hd');
    await page.waitForFunction(()=>document.getElementById('hd').textContent.includes('Retry'));
    await ready('heic1307a');
    await page.route('**/weic2411a.jpg',r=>r.abort());
    await page.tap('#bands button:nth-child(2)');
    await page.waitForSelector('#error');
    await page.unroute('**/weic2411a.jpg');
    await page.tap('#retry');
    await ready('weic2411a');
    // The 7.2 MB Omega Centauri plate keeps the low-resolution observation
    // visible while loading. Clicking again cancels the transfer and restores
    // a retryable button without navigating or clearing the current view.
    await open('OmegaCentauri');
    await page.route('**/eso1119b-hd.jpg',async route=>{await new Promise(resolve=>setTimeout(resolve,1600));await route.continue()});
    await page.tap('#hd');
    await page.waitForFunction(()=>document.querySelector('#hd').dataset.loading==='true');
    assert.equal(await page.locator('#viewport img').count(),1);
    await page.tap('#hd');
    await page.waitForFunction(()=>document.querySelector('#hd').dataset.loading==='false');
    assert.equal(await page.getAttribute('body','data-scene'),'ready');
    assert.ok((await page.locator('#viewport img').getAttribute('src')).endsWith('eso1119b.jpg'));
    await page.unroute('**/eso1119b-hd.jpg');
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Passed 8 telescope views, 4 on-demand HD plates, deep links, gestures, retries, languages and layouts.');
});
