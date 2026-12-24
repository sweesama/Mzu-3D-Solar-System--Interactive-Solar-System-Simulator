'use strict';
// Reproduce the daily discovery -> passport -> walk handoff, including when
// the original WebGL document was evicted and has to be rebuilt.
const {run}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');
run(async (browser,baseURL)=>{
    const c=await browser.newContext({baseURL,locale:'zh-CN',timezoneId:'Asia/Shanghai',viewport:{width:390,height:844},reducedMotion:'reduce'});
    await c.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    const p=await c.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(75000);
    await p.clock.setFixedTime(new Date('2026-12-25T07:00:00Z'));
    // Expose the live walker to place one test waypoint, just as in check-expeditions.
    await p.route('**/mercury.js*',async route=>{
        const response=await route.fetch();
        const source=await response.text();
        assert.equal(source.split('ready = true;').length,2);
        await route.fulfill({response,body:source.replace('ready = true;',`
            window.walkTest = () => {
                walker = MercuryTerrain.createWalker(surface, {x:-31,z:-25});
                yaw=1.12;
                discoveryUI.select(0);
            };
            ready = true;`)});
    });
    await p.goto('/mercury-expedition.html?quality=low&lang=zh',{waitUntil:'domcontentloaded'});
    await p.click('#begin-button');
    await p.locator('#moon-canvas').focus();
    await p.keyboard.down('w');await p.waitForTimeout(850);await p.keyboard.up('w');
    const state=()=>p.evaluate(()=>{
        const a=document.querySelector('.passport-link');
        a.addEventListener('click',event=>event.preventDefault(),{once:true});
        a.click();
        return history.state.walkView;
    });
    const moved=await state();
    assert(moved && moved.z < 6,'movement should have changed the landing position');
    await p.click('.passport-link');
    const inPassport=async()=>{
        await p.waitForURL('**/passport.html*');
        await p.waitForSelector('#passport-back');
        assert.equal(await p.locator('#passport-solar').isVisible(),true);
        assert.equal(new URL(await p.locator('#passport-back').evaluate(a=>a.href)).pathname,'/mercury-expedition.html');
    };
    await inPassport();
    await p.click('#passport-back');
    await p.waitForSelector('#field-card:visible');
    const back=await state();
    assert(Math.abs(moved.z-back.z)<1,'movement on departing should be limited to inertia');
    assert(back.z<6);
    // Put the walker within the real crater's discovery radius. Use the
    // normal UI and mission logic to open the journal and award.
    await p.click('[data-station="1"]');
    await p.evaluate(()=>window.walkTest());
    await p.click('#discover-button:enabled');
    await p.waitForSelector('#discovery-dialog[open] .daily-award');
    // Allow time to read the note. The old transient toast expired at 6.5s.
    await p.waitForTimeout(6800);
    // Software WebGL + modal backdrop can starve Playwright's animation-frame
    // stability polling. Test the actual pointer target in the scrolled dialog.
    const point=await p.locator('#discovery-dialog[open] .daily-award').evaluate(link=>{
        link.scrollIntoView({block:'center',behavior:'instant'});
        const rect=link.getBoundingClientRect();
        const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
        if (!link.contains(document.elementFromPoint(x,y))) throw Error('Passport action is obscured');
        return {x,y};
    });
    await p.mouse.click(point.x,point.y);
    await inPassport();
    assert.equal(await p.textContent('#total-found'),'1 / 40');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.click('#passport-back');
    await p.waitForSelector('#field-card:visible');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#field-card:visible');
    const after=await state();
    assert.equal(after.x,-31);assert.equal(after.z,-25);
    assert.equal(after.yaw,1.12);
    assert.equal(await p.getAttribute('[data-station="1"]','aria-pressed'),'true');
    assert.equal(await p.textContent('#discovery-count'),'1 / 5');
    assert.equal(await p.isVisible('#arrival-card'),false);
    await p.click('.passport-link');await inPassport();
    await p.click('#resume-button');await p.waitForSelector('#field-card:visible');
    assert.equal((await state()).x,-31);
    assert.deepEqual(errors,[]);
    console.log('Passed Mercury walking, daily award, passport back, reload, route, position, orientation and resume.');
    await c.close();
});