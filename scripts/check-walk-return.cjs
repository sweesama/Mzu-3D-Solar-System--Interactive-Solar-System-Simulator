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
    // Split scene readiness, actual pointer delivery, and the resulting UI
    // change. On a software GPU the first frame and the click can otherwise
    // consume one combined Playwright action deadline.
    const started=Date.now();
    const stage=message=>console.log('[Mercury] '+message+' '+(Date.now()-started)+'ms');
    async function clickTarget(selector) {
        const target=p.locator(selector);
        await target.waitFor({state:'visible'});
        const point=await target.evaluate(el=>{
            el.scrollIntoView({block:'center',behavior:'instant'});
            const rect=el.getBoundingClientRect();
            const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
            if (el.matches(':disabled') || !el.contains(document.elementFromPoint(x,y)))
                throw Error('Unavailable pointer target: '+el.id+' '+el.className);
            return {x,y};
        });
        stage('pointer ready '+selector);
        await p.mouse.click(point.x,point.y);
        stage('pointer sent '+selector);
    }
    await p.clock.setFixedTime(new Date('2026-12-25T07:00:00Z'));
    // This test runs on a software GPU. Keep the real initial render and
    // scene, but don't queue a backlog of redundant terrain draws behind
    // the journal. Physics, picking, dialog timers and navigation run at
    // their normal cadence. No test hook is shipped with the site.
    const paceSoftwareGPU = () => {
        const gl=renderer.getContext();
        const draw=renderer.render.bind(renderer);
        let sync, submitted=0;
        function mark(){
            sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
            if(!sync)throw Error('Mercury frame fence unavailable');
            gl.flush();
        }
        mark(); // First render was submitted before the ready flag.
        renderer.render=(...args)=>{
            if(isDialogOpen())return;
            const result=gl.clientWaitSync(sync,0,0);
            if(result===gl.WAIT_FAILED)throw Error('Mercury frame failed');
            if(result===gl.TIMEOUT_EXPIRED)return;
            gl.deleteSync(sync);
            draw(...args);
            submitted++;
            mark();
        };
        window.walkDraws=()=>submitted;
    };
    // Expose the live walker to place one test waypoint, just as in check-expeditions.
    await p.route('**/mercury.js*',async route=>{
        const response=await route.fetch();
        const source=await response.text();
        assert.equal(source.split('ready = true;').length,2);
        await route.fulfill({response,body:source.replace('ready = true;',`
            (${paceSoftwareGPU.toString()})();
            window.walkTest = () => {
                walker = MercuryTerrain.createWalker(surface, {x:-31,z:-25});
                yaw=1.12;
                discoveryUI.select(0);
            };
            ready = true;`)});
    });
    await p.goto('/mercury-expedition.html?quality=low&lang=zh',{waitUntil:'domcontentloaded'});
    stage('document ready');
    await clickTarget('#begin-button:enabled');
    await p.waitForSelector('#field-card:visible');
    assert.equal(await p.isVisible('#arrival-card'),false);
    assert.equal(await p.evaluate(()=>document.activeElement?.id),'moon-canvas');
    await p.waitForFunction(()=>window.walkDraws()>0);
    stage('walk ready');
    await p.keyboard.down('w');await p.waitForTimeout(850);await p.keyboard.up('w');
    const state=()=>p.evaluate(()=>{
        const a=document.querySelector('.passport-link');
        a.addEventListener('click',event=>event.preventDefault(),{once:true});
        a.click();
        return history.state.walkView;
    });
    const moved=await state();
    assert(moved && moved.z < 6,'movement should have changed the landing position');
    // Mercury writes the camera into the current history entry immediately
    // before navigating. Check the destination explicitly instead of waiting
    // on the first navigation (which may be the history update).
    await clickTarget('.passport-link');
    const inPassport=async()=>{
        await p.waitForURL('**/passport.html*',{waitUntil:'domcontentloaded'});
        await p.waitForSelector('#passport-back');
        assert.equal(await p.locator('#passport-solar').isVisible(),true);
        assert.equal(new URL(await p.locator('#passport-back').evaluate(a=>a.href)).pathname,'/mercury-expedition.html');
        stage('passport ready');
    };
    const inField=async()=>{
        await p.waitForURL('**/mercury-expedition.html*',{waitUntil:'domcontentloaded'});
        await p.waitForSelector('#field-card:visible');
        stage('returned to Mercury');
    };
    await inPassport();
    await clickTarget('#passport-back');
    await inField();
    const back=await state();
    assert(Math.abs(moved.z-back.z)<1,'movement on departing should be limited to inertia');
    assert(back.z<6);
    // Put the walker within the real crater's discovery radius. Use the
    // normal UI and mission logic to open the journal and award.
    await clickTarget('[data-station="1"]');
    await p.waitForSelector('[data-station="1"][aria-pressed="true"]');
    await p.evaluate(()=>window.walkTest());
    await clickTarget('#discover-button:enabled');
    await p.waitForSelector('#discovery-dialog[open] .daily-award');
    // Allow time to read the note. The old transient toast expired at 6.5s.
    await p.waitForTimeout(6800);
    // Software WebGL + modal backdrop can starve Playwright's animation-frame
    // stability polling. Test the actual pointer target in the scrolled dialog.
    await clickTarget('#discovery-dialog[open] .daily-award');
    await inPassport();
    assert.equal(await p.textContent('#total-found'),'1 / 40');
    await p.reload({waitUntil:'domcontentloaded'});
    await clickTarget('#passport-back');
    await inField();
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#field-card:visible');
    const after=await state();
    assert.equal(after.x,-31);assert.equal(after.z,-25);
    assert.equal(after.yaw,1.12);
    assert.equal(await p.getAttribute('[data-station="1"]','aria-pressed'),'true');
    assert.equal(await p.textContent('#discovery-count'),'1 / 5');
    assert.equal(await p.isVisible('#arrival-card'),false);
    await clickTarget('.passport-link');await inPassport();
    await clickTarget('#resume-button');await inField();
    assert.equal((await state()).x,-31);
    assert.deepEqual(errors,[]);
    console.log('Passed Mercury walking, daily award, passport back, reload, route, position, orientation and resume.');
    await c.close();
});
