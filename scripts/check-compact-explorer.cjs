'use strict';
// Verify reachability at the centre of each touch target, including icon-only
// variants in the smallest supported toolbar.
const {run,switchLanguage}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
run(async (browser,baseURL)=>{
    const page=await browser.newPage({baseURL,isMobile:true,hasTouch:true,reducedMotion:'reduce',
        viewport:{width:320,height:568},locale:'ja-JP'});
    page.setDefaultTimeout(70000);
    const issues=[];
    page.on('pageerror',error=>issues.push(error.message));
    const capture=async name=>{
        if(process.env.CAPTURE_DIR)await page.screenshot({path:path.resolve(process.env.CAPTURE_DIR,name+'.jpg'),quality:90});
    };
    async function check(label,selectors,centre=false){
        const result=await page.evaluate(({selectors,centre})=>{
            const errors=[];
            const visible=node=>node.getBoundingClientRect().height>0;
            if(centre&&document.elementFromPoint(innerWidth/2,innerHeight/2)?.tagName!=='CANVAS')
                errors.push('scene obstructed');
            for(const selector of selectors){
                const element=document.querySelector(selector);
                if(!element||!visible(element)){errors.push(selector+' missing');continue}
                const r=element.getBoundingClientRect();
                const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
                if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!element.contains(hit))
                    errors.push(selector+' obscured or clipped');
                // Decorative orbit artwork extends beyond some cards by
                // design. Only the text and controls need to fit inside them.
                const nodes=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
                const range=document.createRange();
                while(nodes.nextNode()){
                    const label=nodes.currentNode.parentElement;
                    if(label.matches('#music-button>span,#settings-name,#clean-name')&&getComputedStyle(label).clipPath==='inset(50%)'){
                        const icon=element.querySelector('svg')?.getBoundingClientRect();
                        if(!label.textContent.trim()||!icon||icon.width<14||icon.height<14||
                            icon.left<r.left||icon.right>r.right||icon.top<r.top||icon.bottom>r.bottom)
                            errors.push(selector+' missing icon or accessible label');
                        continue;
                    }
                    range.selectNodeContents(nodes.currentNode);
                    for(const box of range.getClientRects()){
                        if(!box.width||!box.height)continue;
                        if(box.left<r.left-1||box.right>r.right+1||box.top<r.top-1||box.bottom>r.bottom+1)
                            errors.push(selector+' clipped label '+nodes.currentNode.textContent);
                    }
                }
                if(r.width<34||r.height<34)errors.push(selector+' small '+Math.round(r.width)+'x'+Math.round(r.height));
            }
            return errors;
        },{selectors,centre});
        if(result.length)issues.push([label,result]);
        await capture(label);
    }
    await page.goto('/?quality=low',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    for(const [lang,tag] of [['en','en'],['pt','pt-BR'],['es','es'],['vi','vi'],['fr','fr'],['zh','zh-CN']]){
        if(lang!=='en')await switchLanguage(page,lang);
        assert.equal(await page.locator('html').getAttribute('lang'),tag);
        for(const [width,height] of [[320,568],[568,320]]){
            const key=lang+'-'+width;
            await page.setViewportSize({width,height});
            await page.waitForTimeout(300);
            await check('home-'+key,['#quick-search-open','#sky-hub-open','#lang-toggle','#music-button','#settings-toggle','#starmap-toggle','#panel-open','#sandbox-quick','#clean-view-toggle'],true);
            assert.equal(new URL(await page.locator('#sandbox-quick').getAttribute('href'),baseURL).pathname,'/gravity-sandbox.html');
            const on=await page.locator('#starmap-toggle').getAttribute('aria-pressed');
            if(lang==='pt'||lang==='es'){
                assert.match(await page.innerText('#starmap-toggle'),/Mapa estelar/);
                assert.equal(on,'false');
            }
            await page.tap('#sky-hub-open');
            await page.waitForSelector('#deep-sky[open]');
            await check('gallery-'+key,['#deep-close','#deep-map','.deep-journey-card','.deep-nearby-card','.deep-galaxy-card','.deep-local-card']);
            assert.equal(new URL(await page.locator('.deep-journey-card').getAttribute('href'),baseURL).searchParams.get('lang'),lang);
            await page.tap('#deep-close');
        }
    }
    assert.deepEqual(issues,[]);
    console.log('Passed six languages, browser fallback, 320x568 and 568x320 explorer and gallery touch targets');
});
