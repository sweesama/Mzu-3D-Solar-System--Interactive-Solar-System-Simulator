'use strict';

// Browser regression for runtime-only quality relief. The initial scene is
// deliberately kept at the high profile; the test then drives the same
// applyRuntimeQuality() hook used by the automatic frame monitor.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

const nextFrame = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
const settleScene = async page => { await nextFrame(page); await nextFrame(page); };
const snapshot = page => page.evaluate(() => {
    const bright = skyGalaxyObject.getObjectByName('brightStarCatalog');
    const faint = skyGalaxyObject.children.find(object => object.isPoints &&
        object !== bright && object.geometry.attributes.aMag);
    const range = object => Math.min(object.geometry.drawRange.count,
        object.geometry.attributes.position.count);
    return {
        quality: window.SOLAR_QUALITY.active,
        runtimeBudget: runtimeAsteroidBudget,
        faintCount: faint.geometry.attributes.position.count,
        faintRange: range(faint),
        brightCount: bright.geometry.attributes.position.count,
        brightRange: range(bright),
        asteroidObjects: celestialObjects.filter(object => object.isAsteroid && object.mesh.userData.simulated).length,
        runtimeAsteroids: celestialObjects.filter(object => object.isAsteroid && object.mesh.userData.simulated &&
            isRuntimeAsteroidVisible(object)).length,
        drawnInstances: beltGroups.reduce((sum, group) => sum + group.instances.count, 0),
        tracked: trackedObject?.userData?.displayName || null,
        cameraPosition: camera.position.toArray(),
        controlTarget: controls.target.toArray()
    };
});

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 1024, height: 768 },
        deviceScaleFactor: 1
    });
    context.setDefaultTimeout(120000);
    await context.addInitScript(() => {
        const force = (object, key, value) => {
            try { Object.defineProperty(object, key, { configurable: true, get: () => value }); } catch (_) {}
        };
        force(Navigator.prototype, 'deviceMemory', 8);
        force(Navigator.prototype, 'hardwareConcurrency', 8);
        force(navigator, 'deviceMemory', 8);
        force(navigator, 'hardwareConcurrency', 8);
    });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL || !/^https?:$/.test(url.protocol)) return route.continue();
        return route.abort();
    });

    const errors = [];
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === baseURL && response.status() >= 400 && !url.pathname.endsWith('/favicon.ico')) {
            errors.push(`${response.status()} ${url.pathname}`);
        }
    });

    await page.goto('/?quality=auto', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#loading-screen[hidden]', { state: 'attached' });
    await page.waitForFunction(() => window.THREE && skyGalaxyObject &&
        skyGalaxyObject.getObjectByName('brightStarCatalog') && skyGalaxyObject.userData.faintReady);
    await page.evaluate(() => skyGalaxyObject.userData.faintReady);
    await settleScene(page);

    const initial = await snapshot(page);
    assert.equal(initial.quality, 'high', 'automatic test scene must start at high quality');
    assert.equal(initial.faintCount, 100000);
    assert.equal(initial.faintRange, initial.faintCount, 'default faint-star draw range changed');
    assert.equal(initial.brightCount, 9096);
    assert.equal(initial.brightRange, initial.brightCount, 'default bright-star draw range changed');
    assert.equal(initial.asteroidObjects, 3000);
    assert.equal(initial.runtimeAsteroids, initial.asteroidObjects);

    await page.evaluate(() => applyRuntimeQuality({ level: 1, active: 'balanced', cap: 1.5, measuredFps: 20 }));
    await settleScene(page);
    const balanced = await snapshot(page);
    assert.equal(balanced.quality, 'balanced');
    assert.equal(balanced.faintRange, 65000, 'balanced relief did not cap faint stars');
    assert.equal(balanced.brightCount, initial.brightCount);
    assert.equal(balanced.brightRange, initial.brightRange, 'runtime relief hid catalog stars');
    assert.equal(balanced.runtimeAsteroids, 1800, 'balanced relief did not use a stable asteroid prefix');
    assert.ok(balanced.drawnInstances <= initial.drawnInstances,
        'balanced relief increased rendered asteroid instances');
    assert.equal(balanced.asteroidObjects, initial.asteroidObjects,
        'runtime relief removed queryable asteroid objects');

    const hiddenFocus = await page.evaluate(() => {
        const target = findCelestialObject('Asteroid 2980');
        return { found: Boolean(target?.mesh), visible: target ? isRuntimeAsteroidVisible(target) : null };
    });
    assert.deepEqual(hiddenFocus, { found: true, visible: false });
    await page.evaluate(() => focusCelestialObject('Asteroid 2980', { duration: 20, source: 'cosmos-search' }));
    await page.waitForFunction(() => trackedObject === findCelestialObject('Asteroid 2980')?.mesh);
    await settleScene(page);
    const tracked = await snapshot(page);
    assert.equal(tracked.tracked, 'Asteroid 2980');
    assert.equal(await page.evaluate(() => isRuntimeAsteroidVisible(findCelestialObject('Asteroid 2980'))), true);

    // Return to the exact initial camera before comparing draw counts; the
    // focused view naturally has a different frustum-visible asteroid count.
    await page.evaluate(({ position, target }) => {
        releaseTracking();
        camera.position.fromArray(position);
        controls.target.fromArray(target);
        controls.update();
    }, { position: initial.cameraPosition, target: initial.controlTarget });
    await settleScene(page);
    await page.evaluate(() => {
        applyRuntimeQuality({ level: 0, active: 'high', cap: 2, measuredFps: 58, recovering: true });
    });
    await settleScene(page);
    const recovered = await snapshot(page);
    assert.equal(recovered.quality, 'high');
    assert.equal(recovered.faintRange, recovered.faintCount);
    assert.equal(recovered.brightRange, recovered.brightCount);
    assert.equal(recovered.runtimeAsteroids, recovered.asteroidObjects);
    assert.equal(recovered.asteroidObjects, initial.asteroidObjects);
    assert.equal(recovered.drawnInstances, initial.drawnInstances);
    assert.deepEqual(errors, []);

    // Mobile sky cells use a different, indexed path. For a stationary
    // camera each change must keep exactly the in-budget points of every
    // visible cell, even without a camera move to invalidate its cache.
    await page.setViewportSize({width:390,height:844});
    await page.goto('/?quality=auto', {waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden]', {state:'attached'});
    await page.waitForFunction(()=>!!skyGalaxyObject.getObjectByName('brightStarCatalog'));
    const mobile = await page.evaluate(() => {
        const bright = skyGalaxyObject.getObjectByName('brightStarCatalog');
        const faint = skyGalaxyObject.children.find(o => o.isPoints && o !== bright && o.geometry.attributes.aMag);
        const indices = ({geometry}) => geometry.index.array.slice(0, geometry.drawRange.count);
        const same = (a, b) => a.length === b.length && a.every((n, i) => n === b[i]);
        renderer.render(scene, camera);
        const initial = indices(faint), stars = indices(bright);
        return [[1,'balanced',65000,1800],[2,'low',30000,700],[0,'high',100000,3000]].map(([level,active,max,rocks]) => {
            applyRuntimeQuality({level, active, cap:[2,1.5,1][level], measuredFps:level ? 20 : 60, recovering:!level});
            renderer.render(scene, camera);
            const expected = initial.filter(id=>id < max);
            const drawn = beltGroups.reduce((sum, group) => sum + group.instances.count, 0);
            return stars.length > 0 && expected.length > 0 && same(indices(bright), stars) &&
                same(indices(faint), expected) && drawn > 0 && drawn <= rocks;
        });
    });
    assert.deepEqual(mobile, [true,true,true]);
    assert.deepEqual(errors, []);
    await context.close();
    console.log('Passed runtime star budget, stable asteroid relief, search/tracking exception and recovery checks');
});
