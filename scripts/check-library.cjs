'use strict';
const {run,switchLanguage} = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');

run(async(browser,baseURL)=>{
    const ctx = await browser.newContext({baseURL,locale:'zh-CN',hasTouch:true,isMobile:true,viewport:{width:375,height:812}});
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    const page=await ctx.newPage();
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.url());});
    const goto=path=>page.goto(path,{waitUntil:'domcontentloaded'});
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mzu-favorites-v1')));
    const recent=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mzu-recent-v1')));
    const bookmark=async()=>{
        await page.tap('#save-favorite');
        assert.equal(await page.getAttribute('#save-favorite','aria-pressed'),'true');
        await page.waitForSelector('#library-note:visible');
    };
    await goto('/?quality=low');
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    await page.tap('#panel-open');
    await page.waitForTimeout(350);
    const backdrop=await page.evaluate(()=>({ rateLimited:Number.isFinite(lastBackdropFrame), sample:frameMonitor.pendingFrames }));
    assert.deepEqual(backdrop,{rateLimited:true,sample:0});
    const top=async()=>Math.round((await page.locator('.guide-tabs').boundingBox()).y);
    const start=await top();
    for(const [mode,count] of [['labs',5],['today',5],['mine',4]]) {
        await page.tap('[data-tab="'+mode+'"]');
        assert.equal(await page.locator('.guide-destination a:visible').count(),count,mode);
        if(mode==='labs'){
            const journey=page.locator('.guide-destination a[href*="cosmic-journey.html"]');
            assert.equal(await journey.count(),1);
            assert.equal(new URL(await journey.getAttribute('href'),baseURL).searchParams.get('from'),'solar');
        }
        assert.equal(await top(),start,'The navigation should stay in place');
        assert.ok(await page.locator('.guide-destination a:visible').last().evaluate(a=>a.getBoundingClientRect().bottom<innerHeight));
    }
    for (const [lang,label] of [['pt','Meu espaço'],['es','Mi espacio'],['en','My space'],['zh','我的']]) {
        await switchLanguage(page,lang);
        assert.equal(await page.innerText('[data-tab="mine"]'),label);
        assert.ok(await page.locator('#experience-panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    }
    await page.tap('#panel-close');
    await page.waitForFunction(()=>lastBackdropFrame===-Infinity);
    await page.tap('#quick-search-open');
    const input='#cosmos-search-input';
    await page.fill(input,'ma');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.getAttribute(input,'aria-activedescendant'),'cosmos-match-1');
    await page.fill(input,'Earth');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.activeElement.id==='info-title');
    assert.equal(await page.getAttribute(input,'aria-activedescendant'),null);
    assert.equal(await page.getAttribute('#related-experiment','href'),'what-if.html#moons');
    await bookmark();
    assert.deepEqual(await saved(),['planet:earth']);
    assert.deepEqual(await recent(),['planet:earth']);
    await page.locator('#info-panel .close-button').press('Enter');
    await page.waitForFunction(()=>document.activeElement.id==='quick-search-open');
    await page.setViewportSize({width:1280,height:810});
    await page.waitForSelector('.mission-links a[href="experiments.html"]',{state:'attached'});
    assert.equal(await page.locator('.guide-tabs').isVisible(),false);
    assert.equal(await page.locator(':is(.mission-links,.guide-deck) a[href="experiments.html"]').count(),1);
    await page.waitForFunction(()=>!isTransitioningCamera);
    const orbit=await page.evaluate(()=>{
        renderer.domElement.focus();
        const before=camera.position.clone();
        renderer.domElement.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',cancelable:true}));
        return camera.position.distanceTo(before);
    });
    assert.ok(orbit>0,'Arrow keys must rotate the 3D view');
    console.log('Passed mobile categories, language changes, search, focus return, desktop resize and keyboard orbit');

    await page.setViewportSize({width:320,height:720});
    await goto('/experiments.html?lang=pt#mass');
    await bookmark();
    assert.equal(await page.getAttribute('#related-experiment','href'),'what-if.html#mass');
    await page.tap('#related-experiment');
    await page.waitForSelector('#scenarios');
    assert.equal(await page.getAttribute('html','lang'),'pt-BR');
    await bookmark();
    assert.deepEqual(await saved(),['whatif:mass','lab:mass','planet:earth']);
    await page.tap('#library-note');
    await page.waitForSelector('#library-title');
    assert.equal(await page.getAttribute('html','lang'),'pt-BR');
    assert.equal(await page.locator('#library li').count(),6);
    assert.equal(await page.locator('#library > div').first().locator('li a').last().getAttribute('href'),'./?focus=Earth');
    await page.evaluate(()=>{
        for(const id of ['lab:jump','lab:mass','lab:light','lab:volume','lab:eclipse','lab:seasons','lab:light','unknown:bad']) ExplorerLibrary.visit(id);
    });
    assert.deepEqual(await recent(),['lab:light','lab:seasons','lab:eclipse','lab:volume','lab:mass','lab:jump']);
    await page.tap('#library > div > div button');
    assert.deepEqual(await recent(),[]);
    assert.equal((await saved()).length,3);
    await page.locator('#library .library-mark').first().tap();
    assert.deepEqual(await saved(),['lab:mass','planet:earth']);
    await page.evaluate(()=>localStorage.setItem('mzu-favorites-v1','["planet:earth","__proto__","invalid","planet:earth",{}]'));
    await page.reload();
    assert.equal(await page.locator('#library li').count(),1);
    // Export the actual file, then import through the UI over another local save.
    await page.evaluate(()=>{
        localStorage.setItem('mzu-moon-discoveries-v1',JSON.stringify(['earth']));
        localStorage.setItem('mzu-recent-v1',JSON.stringify(['lab:light']));
        OrbitProgress.record('whatif','jupiter');
    });
    assert.ok(await page.isHidden('#passport-backup-apply'));
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#passport-backup-export')]);
    const file=await download.path();
    const data=JSON.parse(require('node:fs').readFileSync(file,'utf8'));
    assert.ok(!JSON.stringify(data).includes('lab:light'));
    assert.deepEqual(data.favorites,['planet:earth']);
    await page.evaluate(()=>{
        localStorage.setItem('mzu-moon-discoveries-v1',JSON.stringify(['crater']));
        localStorage.setItem('mzu-favorites-v1',JSON.stringify(['lab:jump']));
        localStorage.removeItem(OrbitProgress.key);
    });
    await page.setInputFiles('#passport-backup-file',file);
    await page.waitForSelector('#passport-backup-apply:visible');
    await switchLanguage(page,'zh');
    await page.waitForFunction(()=>document.getElementById('passport-backup-preview').textContent.includes('收藏'));
    page.once('dialog',d=>d.accept());
    await Promise.all([page.waitForEvent('domcontentloaded',{timeout:15000}),page.click('#passport-backup-apply')]);
    assert.deepEqual(await saved(),['lab:jump','planet:earth']);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('mzu-moon-discoveries-v1')).sort()),['crater','earth']);
    assert.deepEqual(await page.evaluate(()=>OrbitProgress.snapshot().whatifIds),['jupiter']);
    assert.deepEqual(await recent(),['lab:light']);
    console.log('Passed passport file download, preview, language change, confirmation and merge after reload');
    await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked','SecurityError');}});});
    await goto('/experiments.html?lang=es#jump');
    await bookmark();
    assert.equal(await page.getAttribute('#library-note','href'),null);
    assert.match(await page.innerText('#library-note'),/Almacenamiento/);
    assert.deepEqual(errors,[]);
    console.log('Passed cross-page favorites, recent items, storage validation and fallback');
    await ctx.close();
});
