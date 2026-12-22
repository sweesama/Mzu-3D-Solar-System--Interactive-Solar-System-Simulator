'use strict';
// Run from the project root. Exercise the same scene graph, not a copy of
// the orientation math. Solstice times in UT from https://aa.usno.navy.mil/data/Earth_Seasons
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');
run(async (browser, baseURL) => {
    const page = await browser.newPage({baseURL, viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors = [], images = [], nurseryImages = [];
    let models = 0;
    page.setDefaultTimeout(60000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
        if (m.type() === 'error' || /GL_INVALID|shader error/i.test(m.text())) errors.push(m.text().slice(0,500));
    });
    page.on('response', res => { if (res.status() >= 400) errors.push(res.url()); });
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.pathname.endsWith('/models/crab-nebula.glb') || url.pathname.endsWith('/models/cassiopeia-a.bin')) models++;
        if (url.pathname.includes('/textures/observations/') || url.pathname.endsWith('/textures/crab3d_xray.jpg') || url.pathname.endsWith('/textures/casa.jpg')) images.push(url.pathname);
        if (url.pathname.includes('/textures/nurseries/')) nurseryImages.push(url.pathname);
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
    assert.deepEqual(nurseryImages,[],'No nursery images before opt-in');
    const viewer = page.locator('#info-observation-photo');
    const targets = await page.evaluate(()=>SkyCatalog.DEEP_SKY.map(o=>o.id));
    assert.equal(targets.length,18);
    for (const id of targets) {
        await page.evaluate(name=>focusSkyObject(name,{duration:0}),id);
        assert.equal(await viewer.getAttribute('data-target'),id);
        assert.equal(await viewer.locator('img').getAttribute('src'),null);
        await viewer.evaluate(node=>{node.open=true;});
        await page.waitForFunction(()=>document.querySelector('#info-observation-photo img')?.naturalWidth>0);
        const isCrab = id==='CrabNebula';
        const isCasa = id==='CassiopeiaA';
        const isOrion = id==='OrionNebula';
        const isCliffs = id==='CosmicCliffs';
        const isPillars = id==='PillarsOfCreation';
        const isRing = id==='RingNebula';
        const observationCta = {
            HorseheadNebula: 'horsehead-observatory',
            ButterflyNebula: 'butterfly-observatory',
            Westerlund2: 'westerlund2-observatory',
            OmegaCentauri: 'omega-centauri-observatory'
        }[id];
        assert.equal(await page.locator('#crab-explore').count(), isCrab ? 1 : 0);
        assert.equal(await page.locator('#casa-explore').count(), isCasa ? 1 : 0);
        assert.equal(await page.locator('#orion-explore').count(), isOrion ? 1 : 0);
        assert.equal(await page.locator('#cliffs-explore').count(), isCliffs ? 1 : 0);
        assert.equal(await page.locator('#pillars-explore').count(), isPillars ? 1 : 0);
        assert.equal(await page.locator('#ring-explore').count(), isRing ? 1 : 0);
        assert.equal(await page.locator('#horsehead-observatory').count(), observationCta === 'horsehead-observatory' ? 1 : 0);
        assert.equal(await page.locator('#butterfly-observatory').count(), observationCta === 'butterfly-observatory' ? 1 : 0);
        assert.equal(await page.locator('#westerlund2-observatory').count(), observationCta === 'westerlund2-observatory' ? 1 : 0);
        assert.equal(await page.locator('#omega-centauri-observatory').count(), observationCta === 'omega-centauri-observatory' ? 1 : 0);
        if (observationCta) {
            assert.equal(await page.locator('#' + observationCta).getAttribute('href'), `observatory.html?target=${id}&from=sky&lang=zh`);
        }
        assert.ok(await viewer.locator((isCrab || isCasa) ? 'a[href*="chandra.si.edu/photo/image_use.html"]' : 'a[href*="creativecommons.org"]').count());
    }
    assert.equal(new Set(images).size,16);
    assert.deepEqual(new Set(nurseryImages), new Set(['/textures/nurseries/weic2218d.jpg','/textures/nurseries/weic2320b.jpg']), 'only selected nursery observations may load from the nursery folder');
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
    const search = page.locator('#cosmos-search-input');
    if (!await search.isVisible()) await page.locator('#quick-search-open').click();
    for (const term of ['蟹状星云', 'M1']) {
        await search.fill(term);
        assert.match(await page.locator('#cosmos-match-0 strong').innerText(),/蟹状星云/);
    }
    await search.press('Enter');
    const enter = page.locator('#crab-explore');
    await enter.waitFor();
    for (const lang of ['pt','es','en','zh']) {
        await switchLanguage(page,lang);
        assert.match(await enter.innerText(),{pt:/Caranguejo/,es:/Cangrejo/,en:/Crab/,zh:/蟹状星云/}[lang]);
        await page.waitForFunction(lang => document.querySelector('#info-sky-era').textContent.includes(
            {pt:'a.C.',es:'a. C.',en:'BCE',zh:'公元前'}[lang]), lang);
        assert.equal(await enter.getAttribute('href'),'crab-nebula.html?lang='+lang);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    if (!await search.isVisible()) await page.locator('#quick-search-open').click();
    await search.fill('Cas A');
    assert.match(await page.locator('#cosmos-match-0 strong').innerText(),/Cassiopeia|Casiopea|仙后座/);
    await search.press('Enter');
    const casaEnter = page.locator('#casa-explore');
    await casaEnter.waitFor();
    for (const lang of ['pt','es','en','zh']) {
        await switchLanguage(page,lang);
        assert.match(await casaEnter.innerText(),{pt:/Cassiopeia/,es:/Casiopea/,en:/Cassiopeia/,zh:/仙后座 A/}[lang]);
        assert.equal(await casaEnter.getAttribute('href'),'cassiopeia-a.html?lang='+lang);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    if (!await search.isVisible()) await page.locator('#quick-search-open').click();
    await search.fill('M42');
    assert.match(await page.locator('#cosmos-match-0 strong').innerText(),/Orion|Órion|Orión|猎户座/);
    await search.press('Enter');
    const orionEnter = page.locator('#orion-explore');
    await orionEnter.waitFor();
    for (const lang of ['pt','es','en','zh']) {
        await switchLanguage(page,lang);
        assert.match(await orionEnter.innerText(),/Orion|Órion|Orión|猎户座/);
        assert.equal(await orionEnter.getAttribute('href'),'orion-nebula.html?lang='+lang);
    }
    if (!await search.isVisible()) await page.locator('#quick-search-open').click();
    await search.fill('NGC 3324');
    assert.match(await page.locator('#cosmos-match-0 strong').innerText(),/Cosmic|NGC 3324|宇宙悬崖|Carina|penhascos|acantilados/i);
    await search.press('Enter');
    const cliffsEnter = page.locator('#cliffs-explore');
    await cliffsEnter.waitFor();
    for (const lang of ['pt','es','en','zh']) {
        await switchLanguage(page,lang);
        assert.match(await cliffsEnter.innerText(),/Cosmic|NGC 3324|宇宙悬崖|Carina|penhascos|acantilados/i);
        assert.equal(await cliffsEnter.getAttribute('href'),'cosmic-cliffs.html?lang='+lang);
    }
    assert.equal(models,0,'The solar system never preloads the nebula model');
    await page.evaluate(()=>focusSkyObject('CassiopeiaA',{duration:0}));
    await casaEnter.click();
    await page.waitForSelector('body[data-scene="ready"] #space');
    assert.equal(new URL(page.url()).pathname,'/cassiopeia-a.html');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
    assert.equal(models,1);
    await page.locator('#home').click();
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    assert.equal(new URL(page.url()).pathname,'/');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
    await page.goto('/zh-cn/?focus=CrabNebula&quality=low',{waitUntil:'domcontentloaded'});
    await enter.waitFor();
    assert.equal(models,1);
    assert.deepEqual(errors,[]);
    console.log('Passed Sun and ice giant modes and all eighteen local observation images, M1/Cas A/M42/NGC 3324 search, six nursery links and return with four languages');
});
