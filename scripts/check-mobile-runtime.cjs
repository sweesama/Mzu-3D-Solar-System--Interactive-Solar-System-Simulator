'use strict';

// Mobile runtime smoke test. This deliberately checks state transitions and
// input delivery instead of asserting a particular frame rate. It is useful
// for changes to the homepage scene loop and its mobile overlays.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

const waitForRender = async (page, previous) => {
    await page.waitForFunction(last => Number(window.__sceneRenders || 0) > last, previous);
};

const settledRenderCount = async page => {
    await page.waitForTimeout(120);
    const first = await page.evaluate(() => Number(window.__sceneRenders || 0));
    await page.waitForTimeout(120);
    const second = await page.evaluate(() => Number(window.__sceneRenders || 0));
    return { first, second };
};

run(async (browser, baseURL) => {
    const errors = [];
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
        hasTouch: true,
        isMobile: true
    });

    // Make the visibility transition deterministic without opening another
    // tab. The application only reads these two document properties and the
    // visibilitychange event.
    await context.addInitScript(() => {
        let hidden = false;
        try {
            Object.defineProperty(Document.prototype, 'hidden', {
                configurable: true,
                get: () => hidden
            });
            Object.defineProperty(Document.prototype, 'visibilityState', {
                configurable: true,
                get: () => hidden ? 'hidden' : 'visible'
            });
        } catch (_) {
            // The browser may expose non-configurable properties. The rest of
            // the smoke test remains useful on such engines.
        }
        window.__setMobileVisibility = value => {
            hidden = Boolean(value);
            document.dispatchEvent(new Event('visibilitychange'));
        };
    });

    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL || !/^https?:$/.test(url.protocol)) return route.continue();
        return route.abort();
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === baseURL && response.status() >= 400 && !url.pathname.endsWith('/favicon.ico')) {
            errors.push(`${response.status()} ${url.pathname}`);
        }
    });

    await page.goto('/?quality=auto', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#loading-screen[hidden]', { state: 'attached' });
    await page.waitForFunction(() => window.THREE && document.querySelector('canvas'));

    // Capture actual scene renders and the camera position. This gives us a
    // stable way to verify pause/resume and input handling without a FPS gate.
    await page.evaluate(() => {
        window.__sceneRenders = 0;
        window.__lastCameraPosition = null;
        const render = renderer.render.bind(renderer);
        renderer.render = (world, view, ...rest) => {
            if (world === scene && view === camera) {
                window.__sceneRenders++;
                window.__lastCameraPosition = view.position.toArray();
            }
            return render(world, view, ...rest);
        };
        const canvas = renderer.domElement;
        canvas.dataset.sceneTest = 'main';
        window.__mobilePointerEvents = [];
        for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel']) {
            canvas.addEventListener(type, () => window.__mobilePointerEvents.push(type), { passive: true });
        }
    });
    await page.waitForFunction(() => Number(window.__sceneRenders) > 0);

    // Opening the deep-space dialog should hand ownership away from the scene.
    await page.locator('#sky-hub-open').click();
    await page.waitForFunction(() => document.querySelector('#deep-sky')?.open === true);
    const deepSky = await settledRenderCount(page);
    assert.equal(deepSky.first, deepSky.second, 'scene kept rendering behind deep-space dialog');
    await page.locator('#deep-close').click();
    await waitForRender(page, deepSky.second);

    // A hidden mobile tab must stop the scene, and returning to it must resume.
    const beforeHidden = await page.evaluate(() => Number(window.__sceneRenders));
    await page.evaluate(() => window.__setMobileVisibility(true));
    const hidden = await settledRenderCount(page);
    assert.equal(hidden.first, hidden.second, 'scene kept rendering while document was hidden');
    await page.evaluate(() => window.__setMobileVisibility(false));
    await waitForRender(page, hidden.second);
    assert.ok((await page.evaluate(() => Number(window.__sceneRenders))) > beforeHidden,
        'scene did not resume after visibility returned');

    // The mobile guide is a real overlay, then returns control to the canvas.
    await page.locator('#panel-open').click();
    await page.waitForFunction(() => document.body.classList.contains('guide-open') &&
        !document.querySelector('#experience-panel').hidden);
    assert.ok(await page.locator('#experience-panel').isVisible());
    await page.locator('#panel-close').click();
    await page.waitForFunction(() => document.querySelector('#experience-panel').hidden &&
        !document.body.classList.contains('guide-open'));

    // Let the clock enter the 30 Hz phone path. The animation still runs.
    await page.evaluate(() => { lastInteraction = performance.now() - 13000; });
    await page.waitForFunction(() => idlePhone(performance.now()));
    const idle = await settledRenderCount(page);
    await waitForRender(page, idle.second);
    const box = await page.locator('[data-scene-test]').boundingBox();
    assert.ok(box, 'scene canvas is missing');
    const cameraBeforeGesture = await page.evaluate(() => window.__lastCameraPosition?.slice());
    await page.mouse.move(box.x + box.width * 0.42, box.y + box.height * 0.48);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.58, box.y + box.height * 0.56, { steps: 2 });
    await page.mouse.up();
    await page.waitForFunction(() => !idlePhone(performance.now()));
    await waitForRender(page, await page.evaluate(() => window.__sceneRenders));
    const cameraAfterDrag = await page.evaluate(() => window.__lastCameraPosition?.slice());
    assert.notDeepEqual(cameraAfterDrag, cameraBeforeGesture, 'touch-style drag did not move the scene');

    const cameraBeforeZoom = await page.evaluate(() => camera.position.distanceTo(controls.target));
    await page.mouse.wheel(0, -160);
    await waitForRender(page, await page.evaluate(() => Number(window.__sceneRenders)));
    const cameraAfterZoom = await page.evaluate(() => camera.position.distanceTo(controls.target));
    assert.notDeepEqual(cameraAfterZoom, cameraBeforeZoom, 'zoom input did not change the camera');
    const pointerEvents = await page.evaluate(() => window.__mobilePointerEvents);
    assert.ok(pointerEvents.includes('pointerdown') && pointerEvents.includes('pointermove') &&
        pointerEvents.includes('pointerup') && pointerEvents.includes('wheel'),
        'mobile drag or zoom events did not reach the scene canvas');

    // Chromium can also send genuine multi-contact touch input.
    if (browser.browserType().name() === 'chromium') {
        const cdp = await context.newCDPSession(page);
        const touch = (type, spread) => cdp.send('Input.dispatchTouchEvent', {
            type, touchPoints: spread ? [-1,1].map((sign,id) => ({ id, x:195+sign*spread, y:420 })) : []
        });
        const beforePinch = await page.evaluate(() => camera.position.distanceTo(controls.target));
        await touch('touchStart', 36);
        await touch('touchMove', 55);
        await touch('touchMove', 80);
        await touch('touchEnd', 0);
        await page.waitForFunction(distance => camera.position.distanceTo(controls.target) < distance * .9, beforePinch);
        await cdp.detach();
    }

    // Repeat the gesture after a phone orientation change and make sure the
    // fixed controls do not create a horizontal page overflow.
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => innerWidth === 844 && innerHeight === 390);
    const landscape = await page.locator('[data-scene-test]').boundingBox();
    assert.ok(landscape, 'landscape scene canvas is missing');
    await page.mouse.move(landscape.x + landscape.width * 0.5, landscape.y + landscape.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(landscape.x + landscape.width * 0.62, landscape.y + landscape.height * 0.45, { steps: 2 });
    await page.mouse.up();
    await waitForRender(page, await page.evaluate(() => window.__sceneRenders));
    await page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true,
        'landscape mobile layout overflowed horizontally');

    assert.deepEqual(errors, []);
    await context.close();
    console.log('Passed mobile runtime pause/resume, guide overlay, idle wake, gestures and orientation checks');
});
