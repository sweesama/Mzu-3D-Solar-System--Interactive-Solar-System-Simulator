'use strict';
const assert = require('node:assert/strict');
const {run,switchLanguage} = require('./browser-test-server.cjs');
const {editions,pages} = require('./generate-language-pages.cjs');
const fs = require('node:fs');

run(async (browser,baseURL)=>{
    const errors=[];
    // Test all 50 initial documents without starting renderers. A crawler and
    // an English-speaking browser should see the linked page in the same language.
    const ctx=await browser.newContext({baseURL,javaScriptEnabled:false,locale:'en-US'});
    const view=await ctx.newPage();
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    view.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    for(const {dir,tag} of editions){
        for(const key of pages){
            const file=dir+'/'+key+'.html';
            const path='/'+dir+'/'+(key==='index'?'':key+'.html');
            const html=fs.readFileSync(file,'utf8');
            const rsp=await view.goto(path,{waitUntil:'domcontentloaded'});
            assert.equal(rsp.status(),200);
            assert.equal(await view.getAttribute('html','lang'),tag);
            assert.equal(await view.getAttribute('link[rel=canonical]','href'),'https://www.3dsolarsystem.net'+path);
            assert.equal(await view.locator('link[hreflang]').count(),editions.length+2);
            const heading=await view.textContent('h1');
            assert.ok(heading && heading!==await view.getAttribute('h1','data-en'),file);
            assert.ok(!html.includes('undefined'),file);
            if(key!=='classroom'){
                assert.equal(await view.getAttribute('a[href$="classroom.html"]','href'),'/'+dir+'/classroom.html');
                if(key==='index') assert.equal(await view.getAttribute('a[href$="?focus=Saturn"]','href'),'/'+dir+'/?focus=Saturn');
                const faq=JSON.parse(await view.textContent('#faq-structured-data'));
                assert.deepEqual(faq.mainEntity.map(q=>q.name),await view.locator('.faq-item h3').allTextContents());
            }
        }
    }
    await ctx.close();
    console.log('Passed 50 static editions, canonical URLs, alternates and FAQ content');
    const app=await browser.newContext({baseURL,locale:'en-US',viewport:{width:375,height:812},hasTouch:true,isMobile:true});
    const p=await app.newPage();
    p.setDefaultTimeout(90000);
    await app.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    const goto=async path=>{
        await p.goto(path,{waitUntil:'domcontentloaded'});
        if(await p.locator('#loading-screen').count()) await p.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    };
    for (const {dir,lang,tag} of editions){
        await goto('/'+dir+'/classroom.html');
        assert.equal(await p.getAttribute('html','lang'),tag);
        const initial=await p.textContent('h1');
        await switchLanguage(p,'en');
        assert.equal(await p.textContent('h1'),await p.getAttribute('h1','data-en'));
        const destination=await p.locator('.brand').evaluate(a=>{
            let href;
            document.addEventListener('click',event=>{event.preventDefault(); href=a.href;},{once:true});
            a.click();
            return href;
        });
        assert.equal(new URL(destination).searchParams.get('lang'),'en','Return from '+dir+' should keep the manual language');
        await switchLanguage(p,lang);
        assert.equal(await p.textContent('h1'),initial);
        await p.tap('#teaching > summary');
        await p.tap('.teaching-links a[href="#worksheet"]');
        assert.ok(await p.isVisible('#worksheet'));
        assert.ok(p.url().endsWith('#worksheet'));
    }
    // A language URL wins over the saved preference, which is unchanged until a manual choice.
    await goto('/pt-br/earth.html?quality=low');
    assert.equal(await p.getAttribute('html','lang'),'pt-BR');
    assert.equal(await p.evaluate(()=>localStorage.getItem('mzu-solar-lang')),editions.at(-1).lang);
    assert.equal(await p.evaluate(()=>window.CURRENT_FOCUS),'Earth');
    await switchLanguage(p,'en');
    assert.equal(await p.textContent('h1'),'Explore Earth in 3D');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    assert.equal(await p.getAttribute('html','lang'),'en');
    await goto('/zh-cn/?quality=low');
    assert.equal(await p.getAttribute('html','lang'),'zh-CN');
    await p.tap('#panel-open');
    await p.tap('[data-tab="labs"]');
    await p.tap('.guide-destination a[href*="classroom.html"]');
    await p.waitForSelector('#mass-diagram');
    await p.tap('#teaching > summary');
    await p.waitForSelector('.lesson-card');
    assert.equal(new URL(p.url()).pathname,'/zh-cn/classroom.html');
    assert.equal(await p.getAttribute('html','lang'),'zh-CN');
    await p.locator('a.lesson-link').first().tap();
    await p.waitForSelector('#run');
    assert.equal(await p.getAttribute('html','lang'),'zh-CN');
    assert.ok(p.url().includes('experiments.html')&&p.url().endsWith('#jump'));
    assert.deepEqual(errors,[]);
    await app.close();
    console.log('Passed browser preference, language changes, reload, translated 3D pages and classroom lab links');
});
