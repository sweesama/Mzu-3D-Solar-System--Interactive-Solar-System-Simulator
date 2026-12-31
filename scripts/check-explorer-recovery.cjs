'use strict';

// Exercise both failures before startup and losses after a real first frame.
// This local-only test captures the site's events without installing a provider.
const assert = require('node:assert/strict');
const {run} = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const ctx = await browser.newContext({baseURL, locale:'en-US', viewport:{width:360,height:680}, hasTouch:true});
    await ctx.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === baseURL || !/^https?:$/.test(url.protocol) ? route.continue() : route.abort();
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(65000);
    await page.addInitScript(() => {
        const mode = new URLSearchParams(location.search).get('probe');
        window.records = [];
        window.outcomes = [];
        window.gtag = (type, name, data) => {
            if (type === 'event' && /^solar_(fault_|context_|recovery_|dependency_)/.test(name)) outcomes.push({name,...data});
            if (type === 'event' && name.startsWith('solar_scene_')) records.push({ name, ...data });
        };
        const old = HTMLCanvasElement.prototype.getContext;
        if (mode === 'default') URL.createObjectURL = () => { throw new Error('Restricted WebView'); };
        HTMLCanvasElement.prototype.getContext = function(type, attrs) {
            if (mode === 'default' && /webgl/.test(type) && (type === 'webgl2' || attrs)) return null;
            if (/webgl/.test(type) && (mode === 'blocked' || (mode === 'partial' && attrs?.antialias))) return null;
            return old.apply(this, arguments);
        };
        if (mode === 'early') {
            const original = Node.prototype.appendChild;
            Node.prototype.appendChild = function(node) {
                const result = original.call(this, node);
                if (this === document.body && node instanceof HTMLCanvasElement && node === renderer?.domElement) {
                    node.dispatchEvent(new Event('webglcontextlost', {cancelable:true}));
                }
                return result;
            };
        }
    });
    const failed = () => page.waitForSelector('#loading-screen.failed');
    const ready = async () => {
        await page.waitForSelector('#loading-screen.failed,#loading-screen[hidden]',{state:'attached'});
        assert.ok(await page.isHidden('#loading-screen'));
    };
    const visit = url => page.goto(url, {waitUntil:'domcontentloaded'});
    const events = () => page.evaluate(() => records);
    const outcomes = () => page.evaluate(() => window.outcomes.map(e=>e.name));
    for (const [lang,tag,button] of [
        ['pt','pt-BR','Abrir simulador 2D'], ['en','en','Open 2D sandbox'], ['zh','zh-CN','打开二维引力沙盒'],
        ['es','es','Abrir simulador 2D'], ['vi','vi','Mở mô phỏng 2D'], ['fr','fr','Ouvrir le bac à sable 2D']
    ]) {
        const path = (lang === 'pt' ? '/pt-br/' : '/') + '?focus=Neptune&lang='+lang+'&probe=blocked#view';
        await visit(path);
        await failed();
        assert.equal(await page.getAttribute('html','lang'),tag);
        assert.equal(await page.textContent('#loading-sandbox'), button);
        assert.equal(await page.getAttribute('#loading-retry','href'), baseURL+path);
        assert.equal(await page.evaluate(() => document.activeElement.id), 'loading-sandbox');
        const trace = await events();
        assert.deepEqual(trace.map(e=>e.name), ['solar_scene_start','solar_scene_error']);
        assert.equal(trace[1].reason,'webgl');
        assert.equal(trace[1].phase,'startup');
        assert.deepEqual(await outcomes(), ['solar_fault_webgl','solar_recovery_failed']);
        assert.ok(trace.every(e=>e.scene_kind==='solar' && !e.page_location.includes('?') && !e.page_referrer));
        if (lang === 'pt') {
            const reloaded = page.waitForEvent('domcontentloaded');
            await page.click('#loading-retry');
            await reloaded;
            await failed();
            assert.equal(page.url(),baseURL+path);
            await page.click('#loading-sandbox');
            await page.waitForSelector('#sandbox');
            assert.equal(await page.getAttribute('html','lang'),tag);
        }
    }
    console.log('All six recovery languages, same-fragment retry and the 2D exit passed');
    let attempts = 0;
    const script = '**/vendor/Lensflare.js*';
    await page.route(script, route => ++attempts === 1 ? route.abort('connectionreset') : route.continue());
    await visit('/fr/mars.html?quality=balanced&probe=partial');
    await ready();
    assert.equal(attempts,2);
    assert.deepEqual(await outcomes(),['solar_dependency_recovered']);
    await page.unroute(script);
    attempts = 0;
    await page.route(script,route=>{attempts++;return route.abort()});
    await visit('/?quality=low');
    await failed();
    assert.equal(attempts,2);
    assert.deepEqual(await outcomes(),['solar_fault_dependency_sun','solar_recovery_failed']);
    await page.unroute(script);
    console.log('Transient and persistent script failures retry just once');
    await visit('/?quality=low&probe=default');
    await ready();
    assert.ok(await page.evaluate(()=>!renderer.capabilities.isWebGL2 && SOLAR_QUALITY.compatibleContext));
    assert.ok(await page.evaluate(()=>kuiperBeltObject.geometry.attributes.position.count ===
        SolarQualityPolicy.RENDER_PROFILES.low.kuiperObjects));
    await visit('/fr/mars.html?quality=balanced&probe=partial');
    await ready();
    const compatible = (await events()).find(e=>e.name==='solar_scene_ready');
    assert.equal(compatible.graphics_mode,'compatible');
    assert.equal(compatible.quality,'balanced');
    await visit('/?quality=balanced&focus=Earth&lang=zh');
    await ready();
    await page.waitForFunction(()=>window.CURRENT_FOCUS==='Earth');
    await page.waitForFunction(()=>!isTransitioningCamera);
    // A genuine loss must not destroy the camera, the guide or the sky.
    await page.evaluate(async ()=>{
        await skyGalaxyObject.userData.loadDataMaps();
        window.beforeLoss = {camera, scene, canvas:renderer.domElement, cube:skyGalaxyObject.getObjectByName('milkyWayBand').material.uniforms.uCube.value};
    });
    const interrupt = () => page.evaluate(()=>{
        window.loss = renderer.getContext().getExtension('WEBGL_lose_context');
        if (!window.loss) throw Error('WEBGL_lose_context unavailable');
        loss.loseContext();
    });
    const restore = () => page.evaluate(()=>loss.restoreContext());
    await interrupt();
    await page.waitForFunction(()=>sceneStopped && animationFrameId===null);
    await restore();
    await page.waitForFunction(()=>window.outcomes.some(e=>e.name==='solar_context_restored') && skyGalaxyObject.userData.dataLoaded);
    assert.ok(await page.evaluate(()=> !sceneStopped && beforeLoss.camera===camera && beforeLoss.scene===scene &&
        beforeLoss.canvas===renderer.domElement && window.CURRENT_FOCUS==='Earth' && animationFrameId!==null &&
        renderer.properties.get(beforeLoss.cube).__webglTexture && renderer.info.render.calls>0 &&
        document.getElementById('loading-screen').hidden));
    assert.deepEqual(await outcomes(),['solar_fault_context_runtime','solar_context_restored']);
    assert.deepEqual((await events()).map(e=>e.name),['solar_scene_start','solar_scene_ready','solar_scene_error']);
    console.log('Restored WebGL with camera, data sky and frame loop intact');
    await page.evaluate(()=>document.querySelector('#sky-hub-open').click());
    await page.waitForSelector('dialog#deep-sky[open]');
    await page.evaluate(()=>{
        const ext = renderer.getContext().getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
        else renderer.domElement.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
    });
    await failed();
    const after = await page.evaluate(()=>{
        document.dispatchEvent(new Event('visibilitychange'));
        return { dialog:!!document.querySelector('dialog[open]'), focused:document.activeElement.id,
            loop:animationFrameId, message:document.getElementById('loading-title').textContent };
    });
    assert.deepEqual(after,{dialog:false,focused:'loading-retry',loop:null,message:'三维画面已中断'});
    const lost = (await events()).filter(e=>e.name==='solar_scene_error');
    assert.equal(lost.length,2);
    assert.deepEqual(await outcomes(),['solar_fault_context_runtime','solar_context_restored','solar_fault_context_runtime','solar_recovery_failed']);
    assert.equal(lost[0].reason,'context_lost');
    assert.equal(lost[0].phase,'runtime');
    await page.click('#loading-retry');
    await ready();
    assert.equal(await page.evaluate(()=>SOLAR_QUALITY.active),'low');
    assert.equal(new URL(page.url()).searchParams.get('focus'),'Earth');
    assert.equal(await page.evaluate(()=>localStorage.getItem(QUALITY_STORAGE_KEY)),null);
    console.log('Compatible renderer, modal interruption and one-link recovery passed');
    await visit('/?quality=low&probe=early');
    await failed();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    assert.ok(await page.evaluate(()=>sceneStopped && !skyGalaxyObject && animationFrameId === null));
    assert.deepEqual((await events()).map(e=>[e.name,e.phase]),[['solar_scene_start',undefined],['solar_scene_error','startup']]);
    assert.deepEqual(await outcomes(),['solar_fault_context_startup','solar_recovery_failed']);
    await visit('/?quality=low');
    await ready();
    await page.evaluate(()=>{
        renderer.render=()=>{throw new Error('injected renderer failure')};
    });
    await failed();
    assert.ok(await page.evaluate(()=>sceneStopped && animationFrameId===null));
    assert.deepEqual(await outcomes(),['solar_fault_render','solar_recovery_failed']);
    assert.deepEqual(errors,[]);
    console.log('Interrupted startup reported once with no false ready');
    await ctx.close();
});
