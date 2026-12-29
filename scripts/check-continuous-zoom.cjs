'use strict';
// Regression for the continuous scale, including intermediate positions.
// NODE_PATH must include playwright-core, as for the other browser checks.
const { run, switchLanguage } = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sample = fs.readFileSync(path.join(__dirname, '../textures/zoom-stars.bin'));
assert.equal(sample.length % 16, 0);
assert.ok(sample.length > 10000*16);
for(let i=0;i<sample.length;i+=16){
    const [x,y,z,mag]=[0,4,8,12].map(k=>sample.readFloatLE(i+k));
    const radius=Math.hypot(x,y,z);
    assert.ok(radius>=30 && radius<=4000 && Number.isFinite(mag),'invalid zoom sample');
}
const query = '?view=zoom&from=gallery&lang=zh&jd=2460310.5';
run(async(browser,baseURL)=>{
    const page=await browser.newPage({baseURL,hasTouch:true,locale:'zh-CN',viewport:{width:1280,height:800},reducedMotion:'reduce'});
    const errors=[],assets=new Set();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{
        const u=new URL(r.url());
        if(r.status()>=400)errors.push(r.status()+' '+u.pathname);
        assets.add(u.pathname);
    });
    page.setDefaultTimeout(15000);
    const open=async suffix=>{
        await page.goto('/cosmic-journey.html'+query+suffix);
        await page.waitForSelector('body.zoom-mode[data-scene=ready]');
    };
    const progress=()=>page.evaluate(()=>CosmicJourney.getProgress());
    const at=i=>page.evaluate(i=>CosmicJourney.setProgress(i/7),i);
    const get=key=>new URL(page.url()).searchParams.get(key);
    const view=page.locator('#cosmic-canvas');
    const button=i=>page.locator('#z-dots button').nth(i);
    await open('');
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('2k_earth_daymap')));
    assert.equal(await progress(),0);
    assert.ok(![...assets].some(id=>/gaia-face|heic1112f|TriangulumGalaxy|eso1424a|weic2407a|zoom-stars|cosmic-cliffs/.test(id)),'distant assets on Earth');
    const result=await page.evaluate(async()=>{
        const {positionAt,spanAt}=await import('./zoom-atlas.js?v=2026122215');
        let previous=0,error=0,maxRatio=1;
        for(let i=0;i<=3500;i++){
            const value=i/3500;
            const span=spanAt(value);
            if(span<=previous)return false;
            if(i)maxRatio=Math.max(maxRatio,span/previous);
            previous=span;
            error=Math.max(error,Math.abs(value-positionAt(span)));
        }
        return maxRatio<1.02&&error<1e-12;
    });
    assert.equal(result,true,'forward and inverse zoom must be continuous and monotone');
    await page.mouse.move(500,330);
    await page.mouse.wheel(0,145);
    await page.waitForFunction(()=>CosmicJourney.getProgress()>0);
    await page.mouse.wheel(0,-145);
    await page.waitForFunction(()=>CosmicJourney.getProgress()<1e-6);
    await page.click('#z-next');
    assert.ok(Math.abs(await progress()-1/7)<1e-6);
    await page.click('#z-prev');
    assert.equal(await progress(),0);
    await button(4).click();
    assert.equal(get('stop'),'heliopause');
    if(browser.browserType().name()==='chromium'){
        const session=await page.context().newCDPSession(page);
        const touch=(type,d)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:600-d,y:340,id:1},{x:600+d,y:340,id:2}]:[]});
        await touch('touchStart',120);
        await touch('touchMove',80);
        await touch('touchMove',48);
        await touch('touchEnd',0);
        assert.ok(await progress()>4/7,'pinching in should pull away');
        await session.detach();
    }
    await page.mouse.move(630,340);
    await page.mouse.down();
    await page.mouse.move(720,391,{steps:5});
    await page.mouse.up();
    await page.waitForFunction(()=>location.search.includes('yaw='));
    const orientation=await view.getAttribute('data-orientation');
    const current=await progress();
    await page.click('#zoom-labels');
    // A delayed history snapshot may still refer to the previous stop.
    await page.evaluate(()=>history.replaceState({...history.state,
        deepView:{id:'cosmic',data:{progress:4/7,direction:1,speed:'1'}}},'',location.href));
    await page.reload();
    await page.waitForSelector('body[data-scene=ready]');
    assert.ok(Math.abs(await progress()-current)<1e-6);
    assert.equal(await view.getAttribute('data-orientation'),orientation);
    assert.equal(await page.getAttribute('#zoom-labels','aria-pressed'),'false');
    await page.click('#zoom-labels');
    await page.click('#zoom-reset');
    assert.equal(get('yaw'),null);
    await page.click('#zoom-info');
    assert.match(await page.textContent('#zoom-date'),/2024/);
    await page.keyboard.press('Escape');
    await page.click('#zoom-mode');
    await page.waitForSelector('#cosmic-progress');
    await page.click('#open-zoom');
    await page.waitForSelector('#zoom-dock');
    assert.ok(Math.abs(await progress()-current)<1e-6,'switching modes moved the camera');
    await page.selectOption('#z-speed','16');
    await page.click('#z-play');
    await page.waitForFunction(n=>CosmicJourney.getProgress()>n+.03,current);
    await page.click('#z-play');
    const paused=await progress();
    await page.waitForTimeout(170);
    assert.equal(await progress(),paused);
    assert.ok(Math.abs(Number(get('progress'))-paused)<1e-6,'paused permalink');
    assert.equal(await page.inputValue('#cosmic-speed'),'16');
    // Reverse from a shared endpoint, change direction mid-flight and take
    // over with a slider. Never replay from Earth when choosing inward.
    await open('&stop=andromeda');
    await page.selectOption('#z-speed','4');
    await page.click('#z-reverse');
    await page.waitForFunction(()=>CosmicJourney.getProgress()<.92);
    assert.ok(await progress()>.65);
    await page.click('#z-reverse');
    const inbound=await progress();
    await page.waitForTimeout(140);
    assert.equal(await progress(),inbound);
    assert.ok(Math.abs(Number(get('progress'))-inbound)<1e-6);
    assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().activities.includes('voyage:beyond')),false);
    await at(5);
    await page.click('#z-play');
    await page.waitForFunction(()=>CosmicJourney.getProgress()>.73);
    const turn=await page.evaluate(()=>{
        document.getElementById('z-reverse').click();
        return CosmicJourney.getProgress();
    });
    await page.waitForFunction(p=>CosmicJourney.getProgress()<p-.02,turn);
    await page.locator('#z-scrub').evaluate(el=>{
        el.value='6250';
        el.dispatchEvent(new Event('input'));
        el.dispatchEvent(new Event('change'));
    });
    await page.waitForTimeout(180);
    assert.equal(await progress(),.625,'first scrub during flight takes effect');
    assert.equal(get('progress'),'0.625');
    await at(1);
    await page.selectOption('#z-speed','16');
    await page.click('#z-reverse');
    await page.waitForFunction(()=>CosmicJourney.getProgress()===0);
    assert.equal(get('stop'),'earth');
    assert.equal(await page.isDisabled('#z-reverse'),true);
    await page.click('#z-play');
    await page.waitForFunction(()=>CosmicJourney.getProgress()===1);
    assert.equal(get('stop'),'andromeda');
    assert.ok(await page.evaluate(()=>OrbitProgress.snapshot().activities.includes('voyage:beyond')));
    const ids=['earth','moon','sun','neptune','heliopause','proxima','galaxy','andromeda'];
    for(let i=0;i<=140;i++){
        await at(i*.05);
        if(i%20===0)assert.equal(await page.getAttribute('body','data-landmark'),ids[i/20]);
    }
    // The title stays "Star clusters and nebulae" as the Gaia layer
    // appears. Its explanatory text must still change in both directions.
    await at(5.6);
    assert.doesNotMatch(await page.textContent('#zoom-describe'),/Gaia/);
    await at(5.75);
    assert.match(await page.textContent('#zoom-describe'),/Gaia/);
    await at(5.6);
    assert.doesNotMatch(await page.textContent('#zoom-describe'),/Gaia/);
    await at(7);
    assert.ok(assets.has('/textures/zoom-stars.bin'));
    await page.waitForFunction(()=>document.querySelector('#zoom-credit').textContent.includes('Hubble'));
    assert.equal(await page.locator('#zoom-warning').isVisible(),false);
    assert.equal(await page.locator('#z-next').isDisabled(),true);
    await button(1).click();
    assert.equal(await page.locator('#z-next').isDisabled(),false);
    await page.keyboard.press('End');
    assert.equal(await progress(),1);
    await page.keyboard.press('Home');
    assert.equal(await progress(),0);
    for(const [lang,width,height] of [['en',1440,900],['pt',320,568],['es',360,740],['zh',390,844],['en',667,375]]){
        await page.setViewportSize({width,height});
        await switchLanguage(page,lang);
        for(let i=0;i<=7;i++){
            await at(i);
            const outside=await page.evaluate(()=>{
                const rect=id=>document.querySelector(id).getBoundingClientRect();
                const outside=[];
                for(const id of ['#zoom-title','#zoom-describe','#zoom-width','#z-reverse','#zoom-scale','#zoom-credit','#zoom-open','#zoom-player','#z-track','.cosmic-top','#zoom-tools','#z-hint']){
                    const r=rect(id);
                    if(r.width&&(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5))outside.push([id,r.x,r.y,r.width,r.height]);
                }
                if(rect('#zoom-player').right>rect('#zoom-open').left)outside.push('player occlusion');
                if(rect('#zoom-credit').bottom>rect('#zoom-player').top)outside.push('credits occlusion');
                return outside;
            });
            assert.deepEqual(outside,[],lang+' '+i+' clipped content '+JSON.stringify(outside));
        }
    }
    await page.setViewportSize({width:1100,height:740});
    await page.emulateMedia({reducedMotion:'no-preference'});
    await at(0);
    await button(7).click();
    await page.waitForFunction(()=>CosmicJourney.getProgress()>.04&&CosmicJourney.getProgress()<.95);
    await page.mouse.move(320,400);
    await page.mouse.wheel(0,-100);
    await page.waitForTimeout(250);
    const interrupted=await progress();
    await page.waitForTimeout(200);
    assert.ok(interrupted<1&&interrupted===await progress(),'wheel should interrupt flight');
    // Multiple wheel events inside a frame must not discard earlier input.
    await at(4);
    await view.evaluate(el=>{
        for(const deltaY of [120,60,-30])el.dispatchEvent(new WheelEvent('wheel',{deltaY}));
    });
    await page.waitForFunction(()=>Math.abs(+document.getElementById('cosmic-canvas').dataset.spanAu-345*Math.exp(150*.0034))<.001);
    const earth='**/textures/overview/2k_earth_daymap.webp';
    await page.route(earth,r=>r.abort());
    await open('');
    await page.waitForSelector('#zoom-warning');
    await page.unroute(earth);
    const received=page.waitForResponse(r=>r.url().includes('2k_earth_daymap')&&r.ok());
    await page.click('#zoom-retry');
    await received;
    await page.waitForSelector('#zoom-warning',{state:'hidden'});
    await page.waitForTimeout(270);
    assert.equal(await page.locator('#zoom-warning').isVisible(),false);
    // A deep link can enter full-screen mode after the guide's initial layout.
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width:390,height:844});
    await open('&stop=triangulum');
    await page.waitForSelector('body[data-landmark=triangulum] #zoom-credit a[href*="eso1424a"]');
    assert.equal(await progress(),1);
    await page.waitForFunction(()=>{
        const c=document.getElementById('cosmic-canvas');
        return Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.003;
    });
    await page.tap('#zoom-open');
    await page.waitForSelector('body[data-scene=ready][data-target=TriangulumGalaxy]');
    assert.equal(get('zfocus'),'TriangulumGalaxy');
    const again=new URL(await page.getAttribute('#zoom-journey','href'),page.url());
    assert.equal(again.searchParams.get('stop'),'triangulum');
    await switchLanguage(page,'pt');
    await page.tap('#back');
    await page.waitForSelector('body.zoom-mode[data-scene=ready][data-landmark=triangulum]');
    assert.equal(get('lang'),'pt');
    assert.equal(get('focus'),'TriangulumGalaxy');
    assert.equal(await progress(),1);
    // A nearby nursery deep-link must keep its measured position and return
    // to the corresponding Milky Way map marker.
    await page.goto('/cosmic-journey.html?view=zoom&lang=en&from=galaxy&focus=PillarsOfCreation&jd=2460310.5');
    await page.waitForSelector('body.zoom-mode[data-scene=ready]');
    assert.ok(await page.getAttribute('body','data-landmark'));
    await page.click('#zoom-open');
    await page.waitForSelector('body[data-view=galaxy] #milky[data-state=ready][data-point=PillarsOfCreation]');
    assert.equal(new URL(page.url()).searchParams.get('stop'),'PillarsOfCreation');
    await page.goto('/cosmic-journey.html?view=zoom&lang=en&from=galaxy&focus=RingNebula&jd=2460310.5');
    await page.waitForSelector('body.zoom-mode[data-scene=ready]');
    await page.click('#zoom-open');
    await page.waitForSelector('body[data-view=galaxy] #milky[data-state=ready][data-point=RingNebula]');
    assert.equal(new URL(page.url()).searchParams.get('stop'),'RingNebula');
    for (const id of ['HorseheadNebula','ButterflyNebula','Westerlund2','OmegaCentauri']) {
        await page.goto('/cosmic-journey.html?view=zoom&lang=en&from=galaxy&focus='+id+'&jd=2460310.5');
        await page.waitForSelector('body.zoom-mode[data-scene=ready]');
        assert.ok(await page.evaluate(() => CosmicJourney.getProgress()>0));
        await page.click('#zoom-open');
        await page.waitForSelector('body[data-view=galaxy] #milky[data-state=ready][data-point="'+id+'"]');
        const visit=new URL(await page.getAttribute('#mw-visit','href'),page.url());
        assert.equal(visit.pathname,'/observatory.html');
        assert.equal(visit.searchParams.get('target'),id);
        assert.equal(visit.searchParams.get('from'),'galaxy');
        assert.equal(visit.searchParams.get('lang'),'en');
    }
    await page.goto('/cosmic-journey.html'+query);
    await page.waitForSelector('body.zoom-mode[data-scene=ready]');
    await page.setViewportSize({width:1100,height:740});
    await page.emulateMedia({reducedMotion:'no-preference'});
    // Measure the real canvas label and use a touch event, so a wrong shared
    // stop action cannot silently redirect every selected star to Proxima.
    await page.addInitScript(()=>{
        const draw=CanvasRenderingContext2D.prototype.fillText;
        CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
            if(text==='Sirius A/B')window.siriusLabel={x:x+8,y};
            return draw.call(this,text,x,y,...rest);
        };
    });
    await page.goto('/cosmic-journey.html?view=zoom&lang=en&from=nearby&focus=SiriusAB&jd=2460310.5');
    await page.waitForFunction(()=>window.siriusLabel);
    assert.equal(await page.getAttribute('body','data-landmark'),'nearby');
    const label=await page.evaluate(()=>window.siriusLabel);
    await page.touchscreen.tap(label.x,label.y);
    await page.waitForSelector('body[data-view=nearby][data-target=SiriusAB]');
    await switchLanguage(page,'es');
    await page.click('#back');
    await page.waitForSelector('body.zoom-mode[data-scene=ready]');
    assert.equal(await page.getAttribute('html','lang'),'es');
    assert.equal(Number(get('jd')),2460310.5);
    assert.equal(get('focus'),'SiriusAB');
    assert.deepEqual(errors,[]);
    console.log('Continuous zoom passed. Eight stops, 141 views, drag, pinch, wheel, keyboard, pause, replay, fallback, 4 languages and responsive bounds.');
    await page.close();
});
