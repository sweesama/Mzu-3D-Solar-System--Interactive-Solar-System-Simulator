'use strict';
// Run from the project root. Exercise the same scene graph, not a copy of
// the orientation math. Solstice times in UT from https://aa.usno.navy.mil/data/Earth_Seasons
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');
run(async (browser, baseURL) => {
    const page = await browser.newPage({baseURL, viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors = [], images = [];
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || /GL_INVALID|shader error/i.test(m.text())) errors.push(m.text().slice(0,500));
    });
    page.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname.includes('/textures/observations/')) images.push(url.pathname);
        if (url.origin === baseURL || !/^https?:$/.test(url.protocol)) return route.continue();
        errors.push('Unexpected external request ' + url.origin);
        return route.abort();
    });
    await page.goto('/zh-cn/index.html?quality=low&lang=zh',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    const samples = await page.evaluate(() => {
        const pos = o => o.getWorldPosition(new THREE.Vector3());
        const axis = o => new THREE.Vector3(0,1,0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
        const radians = Math.PI/180;
        const body = name => celestialObjects.find(obj=>obj.mesh?.name===name);
        const earth = body('Earth'), moon = body('Moon');
        const up = new THREE.Vector3(0,1,0);
        const results = [];
        const dates = ['03-20T14:46','06-21T08:24','09-23T00:05','12-21T20:50'];
        const original = scaleMode;
        for (const mode of ['artistic','distance','size','true']) {
            scaleMode = mode;
            applyScaleMode();
            const latitudes = dates.map(date => {
                SolarTimeline.set(Date.parse('2026-'+date+'Z'));
                scene.updateMatrixWorld(true);
                return Math.asin(axis(earth.mesh).dot(pos(sun).sub(pos(earth.mesh)).normalize())) / radians;
            });
            updateSystemLights();
            const flux = lightSystems.find(s=>s.mesh.name==='Neptune').solarFlux;
            const lunarNormal = axis(moon.pivot);
            const inclination = lunarNormal.angleTo(up)/radians;
            const normalToOrbit = new THREE.Vector3(0,0,1).applyQuaternion(
                moon.orbitLine.getWorldQuaternion(new THREE.Quaternion()));
            const planeMismatch = Math.abs(normalToOrbit.dot(lunarNormal));
            const lunarHeight = Math.abs(pos(moon.mesh).sub(pos(earth.mesh)).normalize().dot(lunarNormal));
            const overlaps = [];
            for (const orbiter of celestialObjects.filter(o=>o.isMoon)) {
                const host = body(orbiter.parentObject.name);
                if (!host.ringMesh) continue;
                const outer = host.ringMesh.geometry.parameters.outerRadius * host.ringMesh.scale.x;
                const nearest = orbiter.orbitRadius * (1 - orbiter.eccentricity) - orbiter.radius * orbiter.mesh.scale.x;
                if (nearest <= outer) overlaps.push(orbiter.mesh.name);
            }
            SolarTimeline.clear();
            results.push({mode,latitudes,inclination,planeMismatch,lunarHeight,overlaps,flux,
                exit:earth.pivot.position.y, saturnRatio:body('Saturn').mesh.scale.y/body('Saturn').mesh.scale.x});
        }
        scaleMode = original;
        applyScaleMode();
        return results;
    });
    for (const data of samples) {
        data.latitudes.forEach((lat,i)=>assert.ok(Math.abs(lat-[0,23.44,0,-23.44][i])<0.3, JSON.stringify(data)));
        assert.ok(Math.abs(data.inclination-5.16)<1e-5 && data.planeMismatch>0.999999 && data.lunarHeight<1e-6);
        assert.deepEqual(data.overlaps,[],data.mode);
        assert.equal(data.exit,0);
        assert.ok(Math.abs(data.saturnRatio-54364/60268)<1e-6);
        assert.ok(data.flux>0.001 && data.flux<0.0013);
    }
    console.log('Four scales, lunar plane, ring clearances and seasonal latitudes',samples[0].latitudes);
    const focus = async name => {
        await page.evaluate(n=>focusCelestialObject(n,{duration:0,source:'cosmos-search'}),name);
        await page.waitForFunction(n=>window.CURRENT_FOCUS === n && !isTransitioningCamera,name);
    };
    const isUV = () => page.evaluate(()=>shaderUniforms.extremeUV.value);
    assert.ok(await isUV(), 'The overview defaults to simulated 304 Å');
    assert.ok(await page.evaluate(()=>skyGalaxyObject.userData.exposure > 0.99), 'Full galaxy in overview');
    const toggle = page.locator('#solar-band-toggle');
    await focus('Sun');
    assert.match(await page.innerText('#simulation-note'),/304/);
    await toggle.click();
    assert.equal(await isUV(),false);
    assert.match(await page.innerText('#simulation-note'),/可见光/);
    const colors = page.locator('#ice-color-toggle');
    for (const name of ['Neptune','Uranus']) {
        await focus(name);
        assert.equal(await isUV(),false);
        assert.match(await page.innerText('#simulation-note'),/自然色/);
        const ratio = await page.evaluate(n=>{
            const mesh = findCelestialObject(n).mesh;
            return camera.position.distanceTo(mesh.getWorldPosition(new THREE.Vector3())) / getWorldRadius(mesh,mesh.userData.radius);
        },name);
        assert.ok(Math.abs(ratio-2.5)<0.02, name+' disk close-up '+ratio);
        await colors.click();
        assert.ok(await page.evaluate(()=>shaderUniforms.enhancedIceColors.value));
        for (const lang of ['pt','es','en','zh']) {
            await switchLanguage(page,lang);
            assert.match(await colors.textContent(),{pt:/cores naturais/,es:/colores naturales/,en:/natural colors/,zh:/自然色/}[lang]);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        }
        await colors.click();
        assert.equal(await page.evaluate(()=>shaderUniforms.enhancedIceColors.value),false);
    }
    await focus('Earth');
    assert.ok(await colors.isHidden());
    await focus('Sun');
    assert.equal(await isUV(),false);
    await toggle.click();
    assert.ok(await isUV());
    await page.evaluate(()=>focusSkyObject('OrionNebula',{duration:0}));
    assert.ok(await isUV());
    assert.deepEqual(images,[],'No observation images before opt-in');
    const viewer = page.locator('#info-observation-photo');
    const targets = await page.evaluate(()=>SkyCatalog.DEEP_SKY.map(o=>o.id));
    assert.equal(targets.length,8);
    for (const id of targets) {
        await page.evaluate(name=>focusSkyObject(name,{duration:0}),id);
        assert.equal(await viewer.getAttribute('data-target'),id);
        assert.equal(await viewer.locator('img').getAttribute('src'),null);
        await viewer.evaluate(node=>{node.open=true;});
        await page.waitForFunction(()=>document.querySelector('#info-observation-photo img')?.naturalWidth>0);
        assert.ok(await viewer.locator('a[href*="creativecommons.org"]').count());
    }
    assert.equal(new Set(images).size,8);
    await viewer.locator('.observation-zoom').evaluate(button => button.click());
    const enlarged = page.locator('dialog.observation-preview[open]');
    await enlarged.waitFor();
    assert.equal(await enlarged.locator('img').getAttribute('src'),await viewer.locator('img').getAttribute('src'));
    assert.ok(await enlarged.locator('a[href*="creativecommons.org"]').count());
    await page.keyboard.press('Escape');
    await enlarged.waitFor({state:'detached'});
    assert.equal(await viewer.evaluate(el => el.open),true);
    for (const lang of ['pt','es','en','zh']) {
        await switchLanguage(page,lang);
        await page.waitForFunction(()=>document.querySelector('#info-observation-photo img')?.naturalWidth>0);
        assert.match(await viewer.locator('summary').textContent(),{pt:/telescópio/,es:/telescopio/,en:/Telescope/,zh:/观测/}[lang]);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);
    console.log('Passed Sun and ice giant modes and all eight local observation images with four-language switching');
});
