'use strict';
// Chromium may suppress the click following a quick pan on a touch device.
// Replay real touch sequences and check the actual on-screen plate size.
const {run}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');
run(async(browser,baseURL)=>{
    if(browser.browserType().name()!=='chromium'){
        console.log('Touch replay requires Chromium CDP');
        return;
    }
    for(const scene of ['crab-nebula','cassiopeia-a']){
        const page=await browser.newPage({baseURL,locale:'zh-CN',viewport:{width:390,height:844},
            hasTouch:true,isMobile:true,reducedMotion:'reduce'});
        page.setDefaultTimeout(60000);
        const errors=[];
        page.on('pageerror',err=>errors.push(err.message));
        await page.goto('/'+scene+'.html?lang=zh');
        await page.waitForSelector('body[data-scene="ready"] #space');
        await page.tap('#photo-toggle');
        const image=page.locator('#observation');
        await image.waitFor();
        const cdp=await page.context().newCDPSession(page);
        const touch=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{
            type,touchPoints:points.map(([x,y],id)=>({x,y,id}))
        });
        const original=await image.boundingBox();
        const reset=await page.locator('#reset').boundingBox();
        for(let i=0;i<3;i++){
            await touch('touchStart',[160,370],[230,370]);
            await touch('touchMove',[125,365],[265,375]);
            await touch('touchMove',[110,360],[280,380]);
            await touch('touchEnd');
            const zoomed=await image.boundingBox();
            assert.ok(zoomed.width>original.width*1.8,'Pinch zoom failed');
            await touch('touchStart',[150,370]);
            await touch('touchMove',[205,387]);
            await touch('touchEnd');
            assert.ok((await image.boundingBox()).x>zoomed.x+25,'Photo did not pan');
            await page.tap('#reset');
            assert.deepEqual(await image.boundingBox(),original,'Lost reset after pan');
            await page.tap('#plus');
            const once=await image.boundingBox();
            assert.ok(Math.abs(once.width/original.width-1/.74)<.001,'Expected one zoom step');
            await touch('touchStart',[reset.x+18,reset.y+18]);
            await touch('touchMove',[reset.x+92,reset.y+20]);
            await touch('touchEnd');
            assert.deepEqual(await image.boundingBox(),once,'Sliding off the button triggered reset');
            await page.tap('#reset');
            assert.deepEqual(await image.boundingBox(),original);
        }
        await page.tap('#photo-toggle');
        await image.waitFor({state:'hidden'});
        assert.deepEqual(errors,[]);
        await page.close();
        console.log(scene,'pinch, pan, single activation, cancelled swipe and reset passed');
    }
});
