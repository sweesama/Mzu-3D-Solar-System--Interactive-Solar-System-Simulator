'use strict';

// Browser-level coverage for the opt-in deep-space gallery and its star-map
// hand-off.  Keep this separate from the production bundle: the gallery is
// deliberately deferred, so this test also guards against accidental startup
// requests for its preview or observation assets.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

const GUIDED_IDS = ['HorseheadNebula','Westerlund2','ButterflyNebula','OmegaCentauri'];
const EXPECTED_IDS = [
    ...GUIDED_IDS,
    'CrabNebula', 'CassiopeiaA', 'GalacticCenter', 'AndromedaGalaxy', 'TriangulumGalaxy',
    'OrionNebula', 'Pleiades', 'CarinaNebula', 'CosmicCliffs', 'PillarsOfCreation', 'RingNebula', 'LMC', 'SMC', 'Coalsack'
];
const THREE_D_PATHS = {
    CrabNebula: '/crab-nebula.html',
    CassiopeiaA: '/cassiopeia-a.html',
    OrionNebula: '/orion-nebula.html',
    CosmicCliffs: '/cosmic-cliffs.html',
    PillarsOfCreation: '/pillars-of-creation.html',
    RingNebula: '/ring-nebula.html'
};
const LOCAL_GROUP_IDS = ['LMC', 'SMC', 'AndromedaGalaxy', 'TriangulumGalaxy'];
const DEEP_ASSET = /(?:^|\/)textures\/(?:deep-sky\/|observations\/|nurseries\/)|(?:^|\/)textures\/(?:casa|crab3d_xray)\.jpg$|(?:^|\/)models\/(?:cassiopeia-a\.bin|orion-nebula\.bin|cosmic-cliffs\.bin)$/i;

function assertNoRuntimeErrors(errors, label) {
    assert.deepEqual(errors, [], `${label} page errors: ${errors.join(' | ')}`);
}

async function waitForReady(page) {
    await page.waitForSelector('#loading-screen[hidden]', { state: 'attached' });
    await page.waitForFunction(() =>
        window.SkyCatalog?.DEEP_SKY?.length >= 18 &&
        window.SKY_EXPLORER &&
        typeof window.focusSkyObject === 'function'
    );
}

async function openGallery(page) {
    const button = page.locator('#sky-hub-guide:visible, #sky-hub-open:visible').first();
    await button.click();
    await page.waitForSelector('#deep-sky[open]', { state: 'attached' });
    await page.waitForFunction(() => document.querySelectorAll('#deep-sky [data-id]').length === 18);
}

async function closeGallery(page) {
    if (await page.locator('#deep-sky[open]').count()) {
        await page.locator('#deep-close').click();
        await page.waitForFunction(() => !document.getElementById('deep-sky').open);
    }
}

async function waitForImage(page, selector) {
    await page.waitForFunction(sel => {
        const image = document.querySelector(sel);
        return !!image && image.complete && image.naturalWidth > 0;
    }, selector);
}

async function inspectDetails(page, expectedId) {
    await page.waitForSelector('#deep-sky .deep-full');
    await waitForImage(page, '#deep-sky .deep-full');
    const details = await page.locator('#deep-sky').evaluate(dialog => {
        const image = dialog.querySelector('.deep-full');
        const source = dialog.querySelector('.deep-credit a[href^="http"]');
        const fly = dialog.querySelector('.deep-fly');
        return {
            image: image?.getAttribute('src') || '',
            naturalWidth: image?.naturalWidth || 0,
            source: source?.getAttribute('href') || '',
            sourceTarget: source?.getAttribute('target') || '',
            fly: fly?.getAttribute('href') || '',
            local: dialog.querySelector('.deep-local-link')?.getAttribute('href') || ''
        };
    });
    assert.match(details.image, /^textures\//, `${expectedId} observation image must be local`);
    assert.ok(details.naturalWidth > 0, `${expectedId} observation image did not decode`);
    assert.match(details.source, /^https?:\/\//, `${expectedId} official source missing`);
    assert.equal(details.sourceTarget, '_blank', `${expectedId} source should open separately`);
    if (THREE_D_PATHS[expectedId]) {
        const url = new URL(details.fly, page.url());
        assert.equal(url.pathname, THREE_D_PATHS[expectedId], `${expectedId} 3D path changed`);
        assert.equal(url.searchParams.get('lang'), 'en', `${expectedId} 3D link lost language`);
        assert.equal(url.searchParams.get('from'), 'gallery', `${expectedId} 3D link lost gallery context`);
    }
    if (LOCAL_GROUP_IDS.includes(expectedId)) {
        const url = new URL(details.local, page.url());
        assert.equal(url.pathname, '/local-group.html', `${expectedId} Local Group route changed`);
        assert.equal(url.searchParams.get('from'), 'gallery', `${expectedId} Local Group link lost gallery context`);
        assert.equal(url.searchParams.get('target'), expectedId, `${expectedId} Local Group target missing`);
        assert.equal(url.searchParams.get('lang'), 'en', `${expectedId} Local Group link lost language`);
    }
    return details;
}

async function pickDeepSkyTarget(page, id, pointerType = 'mouse') {
    // Aim the camera without assigning a search result. Click the projected
    // marker with the browser, then check the source of the resulting focus.
    await page.evaluate(targetId => {
        flyCameraToSkyItem(window.SkyCatalog.findSkyTarget(targetId), 0);
        const focus = window.focusSkyObject;
        window.focusSkyObject = (target, options) => {
            window.testFocusSource = options?.source;
            return focus(target, options);
        };
    }, id);
    await page.waitForFunction(() => !isTransitioningCamera &&
        skyGalaxyObject?.getObjectByName('deepSkyTargetMarkers')?.visible);
    const point = await page.evaluate(targetId => {
        const markers = skyGalaxyObject.getObjectByName('deepSkyTargetMarkers');
        const index = window.SkyCatalog.DEEP_SKY.findIndex(entry => entry.id === targetId);
        const world = new THREE.Vector3().fromBufferAttribute(markers.geometry.getAttribute('position'), index);
        markers.localToWorld(world);
        const ndc = world.project(camera);
        const x = (ndc.x + 1) * innerWidth / 2;
        const y = (1 - ndc.y) * innerHeight / 2;
        const el = document.elementFromPoint(x,y);
        if (el !== renderer.domElement) throw new Error('Obscured marker at ' + [x, y] + ' by ' + (el?.id || el?.tagName));
        return { x, y };
    }, id);
    if (pointerType === 'touch') await page.touchscreen.tap(point.x, point.y);
    else await page.mouse.click(point.x, point.y);
    const picked = await page.evaluate(() => ({focus:window.CURRENT_FOCUS,source:window.testFocusSource}));
    assert.equal(picked.source, 'canvas-deepsky-pick', JSON.stringify({point, picked}));
    return {...point,...picked};
}

run(async (browser, baseURL) => {
    const mark = message => console.log(`[deep-sky] ${message}`);
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 1160, height: 750 }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    const errors = [];
    const deepRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        if (/\/nearby-[^/]+\.(?:js|css)$/.test(url.pathname)) errors.push('Unexpected nearby map request '+url.pathname);
        if (DEEP_ASSET.test(url.pathname)) deepRequests.push(url.pathname);
        return route.continue();
    });

    await page.goto('/?lang=en&quality=low', { waitUntil: 'domcontentloaded' });
    await waitForReady(page);
    mark('desktop ready');

    const catalogIds = await page.evaluate(() => window.SkyCatalog.DEEP_SKY.map(item => item.id));
    assert.deepEqual(new Set(catalogIds), new Set(EXPECTED_IDS), 'the gallery and star map must share all eighteen deep-sky entries');
    assert.deepEqual(deepRequests, [], 'deep-sky assets must not preload at startup');

    await openGallery(page);
    mark('gallery open');
    const nearbyLink = page.locator('#deep-sky .deep-nearby-card');
    assert.equal(await nearbyLink.count(), 1, 'nearby-star map card missing');
    const nearbyUrl = new URL(await nearbyLink.getAttribute('href'), page.url());
    assert.equal(nearbyUrl.pathname, '/nearby-stars.html');
    assert.equal(nearbyUrl.searchParams.get('lang'), 'en');
    assert.equal(nearbyUrl.searchParams.get('from'), 'gallery');
    const galaxyLink = page.locator('#deep-sky .deep-galaxy-card');
    assert.equal(await galaxyLink.count(), 1, 'Milky Way map card missing');
    const galaxyUrl = new URL(await galaxyLink.getAttribute('href'), page.url());
    assert.equal(galaxyUrl.pathname, '/nearby-stars.html');
    assert.equal(galaxyUrl.searchParams.get('view'), 'galaxy');
    assert.equal(galaxyUrl.searchParams.get('lang'), 'en');
    assert.equal(galaxyUrl.searchParams.get('from'), 'gallery');
    const journeyLink = page.locator('#deep-sky .deep-journey-card');
    assert.equal(await journeyLink.count(), 1, 'cosmic journey launch missing');
    const journeyUrl = new URL(await journeyLink.getAttribute('href'), page.url());
    assert.equal(journeyUrl.pathname, '/cosmic-journey.html');
    assert.equal(journeyUrl.searchParams.get('view'), 'zoom');
    assert.equal(journeyUrl.searchParams.get('from'), 'gallery');
    assert.equal(journeyUrl.searchParams.get('lang'), 'en');
    const solarJourney = page.locator('.beyond-links a[href*="cosmic-journey.html"]');
    assert.equal(await solarJourney.count(), 1, 'homepage cosmic journey link missing');
    const solarJourneyUrl = new URL(await solarJourney.getAttribute('href'), page.url());
    assert.equal(solarJourneyUrl.pathname, '/cosmic-journey.html');
    assert.equal(solarJourneyUrl.searchParams.get('view'), 'zoom');
    assert.equal(solarJourneyUrl.searchParams.get('from'), 'solar');
    assert.equal(solarJourneyUrl.searchParams.get('lang'), 'en');
    const preservedSolarHref = await page.evaluate(() => {
        const link = document.querySelector('.beyond-links a[href*="cosmic-journey.html"]');
        const timeline = window.SolarTimeline;
        const wasActive = timeline?.active?.() === true;
        const oldTime = wasActive ? timeline.time() : null;
        const oldFocus = window.CURRENT_FOCUS;
        window.CURRENT_FOCUS = 'Earth';
        timeline?.set?.(Date.parse('2024-01-01T00:00:00Z'), 'pause');
        link.addEventListener('click', event => event.preventDefault(), { once: true });
        link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        const href = link.getAttribute('href');
        if (wasActive) timeline?.set?.(oldTime);
        else timeline?.clear?.();
        window.CURRENT_FOCUS = oldFocus;
        return href;
    });
    const preservedSolarUrl = new URL(preservedSolarHref, page.url());
    assert.equal(preservedSolarUrl.searchParams.get('focus'), 'Earth', 'homepage journey lost the focused planet');
    assert.equal(Number(preservedSolarUrl.searchParams.get('jd')), 2460310.5, 'homepage journey lost the validated JD');
    const localLink = page.locator('#deep-sky .deep-local-card');
    assert.equal(await localLink.count(), 1, 'Local Group map card missing');
    const localUrl = new URL(await localLink.getAttribute('href'), page.url());
    assert.equal(localUrl.pathname, '/local-group.html');
    assert.equal(localUrl.searchParams.get('from'), 'gallery');
    assert.equal(localUrl.searchParams.get('lang'), 'en');
    assert.equal(localUrl.searchParams.has('target'), false, 'Local Group card should open its overview');
    const previewInfo = await page.locator('#deep-sky img.deep-preview').evaluateAll(images => images.map(image => image.getAttribute('src')));
    assert.equal(previewInfo.length, EXPECTED_IDS.length, 'gallery should preview eighteen targets');
    const previews = previewInfo.map(src => new URL(src, page.url()));
    assert.deepEqual(new Set(previews.map(url => url.pathname.split('/').pop().replace(/\.webp$/i, ''))), new Set(EXPECTED_IDS));
    assert.ok(previews.every(url => url.searchParams.has('v')), 'revised sky plates must bypass stale previews');
    const orion = page.locator('.deep-feature[data-id="OrionNebula"] img');
    await orion.evaluate(async image => image.decode());
    assert.equal(await orion.evaluate(img => img.naturalWidth), 640, 'M42 should use the complete field');
    assert.deepEqual(deepRequests.filter(path => /\/textures\/nurseries\//i.test(path)), [],
        'page-specific nursery observations must not preload in the gallery');
    for (let index = 0; index < previewInfo.length; index++) {
        await page.locator('#deep-sky img.deep-preview').nth(index).evaluate(image => image.scrollIntoView({ block: 'center' }));
        await page.waitForFunction(i => {
            const image = document.querySelectorAll('#deep-sky img.deep-preview')[i];
            return !!image && image.complete && image.naturalWidth > 0;
        }, index);
    }

    assert.deepEqual(deepRequests.filter(path => path.includes('/textures/observations/')), [], 'opening the gallery only needs previews');
    const tileTops=await page.locator('.deep-plate').evaluateAll(cards=>cards.map(c=>c.getBoundingClientRect().top));
    assert.equal(new Set(tileTops).size,1,'all four guided targets fit in one desktop row');
    for(const id of GUIDED_IDS){
        const href=await page.locator('.deep-plate[data-id="'+id+'"]').getAttribute('href');
        const url=new URL(href,page.url());
        assert.equal(url.pathname,'/observatory.html');
        assert.equal(url.searchParams.get('target'),id);
        assert.equal(url.searchParams.get('from'),'gallery');
        assert.equal(url.searchParams.get('lang'),'en');
    }
    for (const id of EXPECTED_IDS.filter(targetId => !THREE_D_PATHS[targetId] && !GUIDED_IDS.includes(targetId))) {
        mark(`observation ${id}`);
        await page.locator(`#deep-sky .deep-tile[data-id="${id}"]`).click();
        await inspectDetails(page, id);
        if(id==='GalacticCenter'){
            const centerLink=page.locator('#deep-sky .deep-galaxy-link');
            assert.equal(await centerLink.count(),1,'Galactic Center map link missing');
            const centerUrl=new URL(await centerLink.getAttribute('href'),page.url());
            assert.equal(centerUrl.searchParams.get('view'),'galaxy');
            assert.equal(centerUrl.searchParams.get('stop'),'center');
            assert.equal(centerUrl.searchParams.get('from'),'gallery');
        }
        await page.locator('#deep-back').click();
        await page.waitForFunction(() => !!document.querySelector('#deep-sky .deep-tile'));
    }

    // Featured 3D targets are intentionally not duplicate photo tiles;
    // open them from the credit index so their full observation and 3D links
    // are covered as well.
    for (const id of [...Object.keys(THREE_D_PATHS),...GUIDED_IDS]) {
        mark(`featured observation ${id}`);
        await page.locator('#deep-sky .deep-link').filter({ hasText: 'Image credits' }).click();
        await page.waitForSelector('#deep-sky .deep-source .deep-link');
        assert.equal(await page.locator('.deep-source .deep-credit a').filter({hasText:'Cover image'}).count(),5);
        assert.equal(await page.locator('.deep-credit a[href="https://esahubble.org/images/heic1112f/"]').count(),1);
        const name = await page.evaluate(targetId => {
            const item = window.SkyCatalog.findSkyTarget(targetId);
            return item.en.replace(/\s*\([^)]*\)$/, '');
        }, id);
        await page.locator('#deep-sky .deep-source .deep-link').filter({ hasText: name }).click();
        await inspectDetails(page, id);
        await page.locator('#deep-back').click();
        await page.waitForFunction(() => !!document.querySelector('#deep-sky .deep-feature'));
    }

    assert.ok(deepRequests.some(path => path.endsWith('/textures/deep-sky/CrabNebula.webp')));
    assert.ok(deepRequests.some(path => path.endsWith('/textures/deep-sky/CassiopeiaA.webp')));
    assert.ok(deepRequests.some(path => path.endsWith('/textures/crab3d_xray.jpg')));
    assert.ok(deepRequests.some(path => path.endsWith('/textures/casa.jpg')));

    // Dynamic gallery text and controls should remain coherent in every
    // supported locale; English was already exercised above with the 3D URLs.
    const titlePatterns = { zh: /深空/, pt: /Espaço/, es: /Espacio/ };
    for (const language of Object.keys(titlePatterns)) {
        mark(`language ${language}`);
        await closeGallery(page);
        await switchLanguage(page, language);
        await page.waitForFunction(expected => document.documentElement.lang.toLowerCase().startsWith(expected === 'zh' ? 'zh' : expected), language);
        await openGallery(page);
        assert.match(await page.locator('#deep-title').innerText(), titlePatterns[language], `${language} gallery title missing`);
        assert.equal(await page.locator('#deep-sky [data-id]').count(), EXPECTED_IDS.length, `${language} gallery lost a target`);
        assert.match(await page.locator('#deep-sky .deep-nearby-card').innerText(), language === 'zh' ? /太阳附近恒星|近邻恒星/ : language === 'pt' ? /Estrelas próximas/ : /Estrellas cercanas/);
        assert.match(await page.locator('#deep-sky .deep-galaxy-card').innerText(), language === 'zh' ? /银河系地图/ : language === 'pt' ? /Via Láctea/ : language === 'es' ? /Vía Láctea/ : /Milky Way/);
        assert.match(await page.locator('#deep-sky .deep-local-card').innerText(), language === 'zh' ? /本星系群/ : /Grupo Local|Local Group/);
        assert.match(await page.locator('#deep-sky [data-id=TriangulumGalaxy]').innerText(), {zh:/三角座/,es:/Triángulo/,pt:/Triângulo/,en:/Triangulum/}[language]);
        assert.match(await page.locator('#deep-sky [data-id=PillarsOfCreation]').innerText(), {zh:/创生之柱/,es:/Pilares de la Creación/,pt:/Pilares da Criação/}[language]);
        assert.match(await page.locator('#deep-sky [data-id=RingNebula]').innerText(), {zh:/环状星云/,es:/Nebulosa del Anillo/,pt:/Nebulosa do Anel/}[language]);
        assert.match(await page.locator('#deep-sky .deep-journey-card').innerText(), language === 'zh' ? /地球.*仙女座/ : language === 'pt' ? /Terra.*Andrômeda/ : language === 'es' ? /Tierra.*Andrómeda/ : /Earth.*Andromeda/);
        const localizedSolarUrl = new URL(await page.locator('.beyond-links a[href*="cosmic-journey.html"]').getAttribute('href'), page.url());
        assert.equal(localizedSolarUrl.searchParams.get('lang'), language, `${language} homepage journey link lost language`);
    }
    await closeGallery(page);

    // Toggle the public star-map control, then send a browser click
    // with the exact projected position of a blue deep-sky marker. This tests
    // the actual pick path (including priority over nearby star picking).
    await page.locator('#starmap-toggle').click();
    mark('star map enabled');
    await page.waitForFunction(() => window.SKY_EXPLORER.isStarMapEnabled() && skyGalaxyObject?.userData?.getConstellationMode?.() !== 'off');
    for (const id of LOCAL_GROUP_IDS) {
        await page.evaluate(targetId => window.focusSkyObject(targetId, { source: 'deep-sky-check' }), id);
        await page.waitForFunction(expected => window.CURRENT_FOCUS === expected && !!document.querySelector('#info-sky-actions .info-local-group-cta'), id);
        const infoUrl = new URL(await page.locator('#info-sky-actions .info-local-group-cta').getAttribute('href'), page.url());
        assert.equal(infoUrl.pathname, '/local-group.html', `${id} sky info Local Group route changed`);
        assert.equal(infoUrl.searchParams.get('from'), 'sky', `${id} sky info link lost sky context`);
        assert.equal(infoUrl.searchParams.get('target'), id, `${id} sky info target missing`);
        assert.equal(infoUrl.searchParams.get('lang'), 'es', `${id} sky info link lost language`);
    }
    await page.locator('#info-panel .close-button').click();
    const desktopPick = await pickDeepSkyTarget(page, 'AndromedaGalaxy');
    mark(`desktop pick ${desktopPick.focus}`);
    assert.equal(desktopPick.focus, 'AndromedaGalaxy', 'desktop star-map pick did not focus Andromeda');
    assert.ok(desktopPick.x >= 0 && desktopPick.x <= 1160 && desktopPick.y >= 0 && desktopPick.y <= 750);
    assertNoRuntimeErrors(errors, 'desktop');
    await context.close();

    // A smaller touch context covers the mobile dialog layout and the wider
    // touch tolerance used by deep-sky marker picking.
    const mobileContext = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
    });
    const mobile = await mobileContext.newPage();
    mobile.setDefaultTimeout(90000);
    const mobileErrors = [];
    const mobileRequests = [];
    mobile.on('pageerror', error => mobileErrors.push(error.message));
    await mobileContext.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        if (DEEP_ASSET.test(url.pathname)) mobileRequests.push(url.pathname);
        return route.continue();
    });
    await mobile.goto('/?lang=zh&quality=low', { waitUntil: 'domcontentloaded' });
    await waitForReady(mobile);
    mark('mobile ready');
    assert.deepEqual(mobileRequests, [], 'mobile startup must not preload deep-sky assets');
    await openGallery(mobile);
    mark('mobile gallery open');
    assert.equal(await mobile.locator('#deep-sky [data-id]').count(), EXPECTED_IDS.length, 'mobile gallery should preview eighteen targets');
    assert.equal(await mobile.locator('#deep-sky .deep-journey-card').count(), 1, 'mobile cosmic journey launch missing');
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'mobile gallery overflows horizontally');
    await mobile.locator('#deep-sky [data-id="CrabNebula"] .deep-locate').click();
    await mobile.waitForFunction(() => !document.getElementById('deep-sky').open && window.SKY_EXPLORER.isStarMapEnabled());
    await mobile.waitForFunction(() => window.CURRENT_FOCUS === 'CrabNebula');
    const mobilePick = await pickDeepSkyTarget(mobile, 'CrabNebula', 'touch');
    mark(`mobile pick ${mobilePick.focus}`);
    assert.equal(mobilePick.focus, 'CrabNebula', 'mobile touch pick did not focus Crab Nebula');
    assertNoRuntimeErrors(mobileErrors, 'mobile');
    await mobileContext.close();

    console.log(`Deep-sky browser checks passed: ${EXPECTED_IDS.length} targets, desktop + mobile, en/zh/pt/es, gallery assets deferred, observation sources and star-map picks covered`);
});
