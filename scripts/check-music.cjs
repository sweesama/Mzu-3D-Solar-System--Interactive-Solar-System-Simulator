'use strict';
const {run,switchLanguage}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');
run(async(browser,baseURL)=>{
    const p=await browser.newPage({baseURL,locale:'en-US',viewport:{width:390,height:844},hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    await p.addInitScript(()=>{
        window.requests=[];
        window.mediaPaused=true;
        HTMLMediaElement.prototype.play=function(){
            window.mediaPaused=false;
            return new Promise((resolve,reject)=>window.requests.push({resolve,reject}));
        };
        HTMLMediaElement.prototype.pause=function(){
            window.mediaPaused=true;
            this.dispatchEvent(new Event('pause'));
        };
        HTMLMediaElement.prototype.load=function(){};
        Object.defineProperty(HTMLMediaElement.prototype,'paused',{get:()=>window.mediaPaused});
        Object.defineProperty(HTMLMediaElement.prototype,'readyState',{get:()=>4});
    });
    p.setDefaultTimeout(90000);
    await p.goto('/?quality=low',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    const btn=p.locator('#music-button');
    const verify=async state=>{
        assert.equal(await btn.getAttribute('data-state'),state);
        assert.equal(await btn.getAttribute('aria-pressed'),String(['on','waiting'].includes(state)));
        assert(await btn.isVisible());
        assert(await btn.getAttribute('aria-label'));
    };
    await verify('off');
    assert.equal(await p.evaluate(()=>requests.length),0);
    assert.equal(await p.locator('#settings-popover #music-button').count(),0);
    await btn.tap();
    await verify('waiting');
    await btn.tap();
    await p.evaluate(()=>requests[0].resolve());
    await verify('off');
    await btn.tap();
    await p.evaluate(()=>requests[1].reject(new DOMException('Blocked','NotAllowedError')));
    await verify('error');
    await btn.tap();
    await p.evaluate(()=>requests[2].resolve());
    await verify('on');
    await p.evaluate(()=>document.querySelector('audio').dispatchEvent(new Event('waiting')));
    await verify('waiting');
    await p.evaluate(()=>document.querySelector('audio').dispatchEvent(new Event('playing')));
    await verify('on');
    for(const lang of ['pt','es','zh','en']){
        if(lang!=='en'||(await p.getAttribute('html','lang'))!=='en')await switchLanguage(p,lang);
        await verify('on');
        const label=await btn.textContent();
        assert.match(label,{pt:/Música: sim/,es:/Música: sí/,zh:/音乐：开/,en:/Music: On/}[lang]);
        for(const width of [320,366,390,451,768,1025,1210,1440]){
            await p.setViewportSize({width,height:width<600?700:780});
            await p.waitForTimeout(85);
            const missed=await p.evaluate(()=>{
                const list=['music-button','lang-toggle','settings-toggle','sky-hub-open','quick-search-open','clean-view-toggle','starmap-toggle'];
                return list.filter(id=>{
                    const element=document.getElementById(id),b=element.getBoundingClientRect();
                    return b.width>0&&(b.left<0||b.right>innerWidth+1||!element.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)));
                });
            });
            assert.deepEqual(missed,[],lang+' '+width+' '+missed);
        }
    }
    await p.evaluate(()=>document.querySelector('audio').pause());
    await verify('off');
    await btn.press('Space');
    await verify('waiting');
    await p.evaluate(()=>requests.at(-1).resolve());
    await verify('on');
    await btn.press('Enter');
    await verify('off');
    // Start two fresh visits with deterministic network signals. The same
    // external audio URL is blocked in both to avoid depending on its CDN.
    await p.addInitScript(()=>{
        localStorage.removeItem('mzu-last-music');
        Object.defineProperty(navigator,'connection',{value:{
            saveData:location.search.includes('save=1'),effectiveType:'4g',downlink:10,type:'wifi'
        }});
    });
    for(const save of [0,1]){
        await p.goto('/?quality=low&save='+save,{waitUntil:'domcontentloaded'});
        await p.waitForSelector('#loading-screen[hidden]',{state:'attached'});
        await p.waitForTimeout(5100);
        assert.equal(await p.locator('audio').getAttribute('preload'),save?'none':'metadata');
        assert.equal(await p.evaluate(()=>requests.length),0);
        await verify('off');
    }
    assert.deepEqual(errors,[]);
    console.log('Music button: no autoplay, interrupted start, denial, retry, buffering, external pause, 4 locales and 8 viewport widths passed');
});
