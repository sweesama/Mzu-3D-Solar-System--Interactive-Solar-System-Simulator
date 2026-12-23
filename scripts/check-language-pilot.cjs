'use strict';
const {run, switchLanguage} = require('./browser-test-server.cjs');
const {start} = require('./preview-languages.cjs');
const assert = require('node:assert/strict');
const path=require('node:path');
run(async(browser,production)=>{
    const server=await start();
    const {baseURL}=server;
    const errors=[];
    try {
        const page=await browser.newPage({baseURL,locale:'vi-VN',hasTouch:true,viewport:{width:390,height:844}});
        page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
        page.setDefaultTimeout(15000);
        await page.route('**/*',r=>[baseURL,production].includes(new URL(r.request().url()).origin)||!r.request().url().startsWith('http')?r.continue():r.abort());
        const verify=async (lang,stage,width=390,height=844)=>{
            await page.setViewportSize({width,height});
            await page.waitForTimeout(240);
            const state=await page.evaluate(()=>({
                lang:document.documentElement.lang,width:document.documentElement.scrollWidth,
                text:document.body.innerText.replace(/\s+/g,' '),title:document.title
            }));
            assert.equal(state.lang,lang);
            if (stage==='explorer') {
                assert.doesNotMatch(state.text,/Music: Off|Passage à l’anglais|Đã chuyển sang tiếng Anh/);
                if(width < 800) {
                    const right=await page.locator('#scene-controls').boundingBox();
                    const left=await page.locator('#sky-hub-open').boundingBox();
                    assert(left.x+left.width<=right.x+1, 'deep space overlaps settings at '+width);
                }
            }
            console.log(stage,lang,width,state.width);
            if(process.env.CAPTURE_DIR) await page.screenshot({path:path.resolve(process.env.CAPTURE_DIR,stage+'-'+lang+'-'+width+'.jpg'),quality:92});
            if(state.width>width+1)errors.push('overflow '+stage+lang+' '+state.width);
            if(/undefined|\[object Object\]|NaN|[\u3400-\u9fff]/.test(state.text))errors.push('unexpected copy '+stage+' '+lang);
        };
        await page.goto(production+'/gravity-sandbox.html?lang=fr');
        assert.equal(await page.getAttribute('html','lang'),'en');
        assert.equal(await page.locator('#site-language-panel [data-language]').count(),4);
        await page.goto('/gravity-sandbox.html');
        await verify('vi','sandbox');
        for(const lang of ['vi','fr']){
            if(lang!=='vi')await switchLanguage(page,lang);
            await verify(lang,'sandbox',320,568);
            await verify(lang,'sandbox',1280,720);
            await page.click('[data-preset="empty"]');
            await page.click('#sandbox-try');
            await page.click('[data-ratio="1.5"]');
            await verify(lang,'experiment');
            await page.click('#sandbox-trial-launch');
            assert.doesNotMatch(await page.textContent('#sandbox-status'),/launched at|orbiting|[\u3400-\u9fff]/);
            await page.click('#sandbox-undo');
            await page.click('#sandbox-trial-cancel');
            await page.click('#sandbox-share-card-open');
            await verify(lang,'sharing');
            await page.goto('/gravity-sandbox.html');
        }
        assert.equal(await page.getAttribute('html','lang'),'fr');
        await page.goto('/gravity-sandbox.html?lang=vi');
        assert.equal(await page.getAttribute('html','lang'),'vi');
        await page.goto('/gravity-sandbox.html');
        assert.equal(await page.getAttribute('html','lang'),'fr');
        await switchLanguage(page,'es');
        await switchLanguage(page,'vi');
        await verify('vi','return');
        if(!process.env.PILOT_LAB_ONLY){
            for(const url of ['/star-cluster.html?target=Hyades','/']){
                const name=url==='/'?'explorer':'clusters';
                await page.goto(url,{waitUntil:'domcontentloaded'});
                await page.waitForSelector('#site-language-panel',{state:'attached'});
                if(name==='explorer')await page.waitForTimeout(3500);
                await verify('vi',name);
                await switchLanguage(page,'fr');
                await verify('fr',name,1280,720);
                await verify('fr',name,320,568);
                await switchLanguage(page,'vi');
                if(name==='explorer'){
                    await page.setViewportSize({width:390,height:844});
                    await page.click('#sky-hub-open');
                    await page.waitForSelector('#deep-sky[open]');
                    await verify('vi','deep');
                    await page.click('#deep-close');
                    await page.click('#sandbox-quick');
                    await page.waitForSelector('#sandbox-try');
                    await verify('vi','from-home');
                }
            }
        }
        assert.deepEqual(errors,[]);
        console.log('Verified local pilot with',server.count,'pairs and unchanged public picker');
    } finally { server.stop(); }
});
