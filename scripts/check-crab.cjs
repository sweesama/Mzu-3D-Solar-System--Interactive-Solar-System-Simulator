'use strict';

const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

const casa = process.argv.includes('--casa');
const source = casa ? '/cassiopeia-a.html' : '/crab-nebula.html';
const model = casa ? '/models/cassiopeia-a.bin' : '/models/crab-nebula.glb';
const plate = casa ? '/textures/casa.jpg' : '/textures/crab3d_xray.jpg';
const stops = casa ? ['overview', 'shell', 'interior', 'plume'] : ['overview', 'pulsar', 'ring', 'jet'];
const languageTags = { en: 'en', zh: 'zh-CN', pt: 'pt-BR', es: 'es' };

function installLocalGuards(context, baseURL, { failModel = false, failImages = false } = {}) {
    context.route('**/*', route => {
        const url = new URL(route.request().url());
        // Keep inline/data/blob assets usable while preventing accidental network access.
        if (/^https?:$/.test(url.protocol) && url.origin !== baseURL) {
            return route.abort();
        }
        if (failModel && url.pathname.endsWith(model)) return route.abort();
        if (failImages && /\.(?:avif|gif|jpe?g|png|webp)$/i.test(url.pathname)) return route.abort();
        return route.continue();
    });
}

async function waitForScene(page, state = 'ready') {
    await page.waitForSelector('#space');
    await page.waitForFunction(expected => document.body.dataset.scene === expected, state, { timeout: 60000 });
}

async function checkDelayedGalaxyReturn(browser, baseURL) {
    const expectedStop = casa ? 'CassiopeiaA' : 'CrabNebula';
    const delayedContext = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 390, height: 844 }
    });
    let releaseScript, scriptSeenResolve;
    const scriptReleased = new Promise(resolve => { releaseScript = resolve; });
    const scriptSeen = new Promise(resolve => { scriptSeenResolve = resolve; });
    await delayedContext.route('**/nebula-viewer.js*', async route => {
        scriptSeenResolve();
        await scriptReleased;
        await route.continue();
    });
    const delayedPage = await delayedContext.newPage();
    await delayedPage.goto(source + '?from=galaxy&lang=zh', { waitUntil: 'commit' });
    await scriptSeen;

    const home = delayedPage.locator('#home');
    // The HTML fallback is intentionally not exposed while the common script
    // is still pending; a tap here must not go to the solar-system home page.
    assert.equal(await home.getAttribute('hidden'), '', 'galaxy return is hidden while viewer script is delayed');
    assert.equal(await home.getAttribute('href'), './', 'fallback home href remains inaccessible while delayed');

    releaseScript();
    await delayedPage.waitForFunction(stop => {
        const link = document.querySelector('#home');
        if (!link || link.hidden || link.textContent.trim() !== '银河系地图') return false;
        const url = new URL(link.href);
        return url.pathname.endsWith('/nearby-stars.html') &&
            url.searchParams.get('from') === 'gallery' &&
            url.searchParams.get('view') === 'galaxy' &&
            url.searchParams.get('stop') === stop &&
            url.searchParams.get('lang') === 'zh';
    }, expectedStop);

    assert.equal(await home.getAttribute('hidden'), null, 'galaxy return is revealed after the viewer binds');
    assert.equal((await home.textContent()).trim(), '银河系地图');
    const returnURL = new URL(await home.getAttribute('href'), delayedPage.url());
    assert.equal(returnURL.pathname, '/nearby-stars.html');
    assert.equal(returnURL.searchParams.get('from'), 'gallery');
    assert.equal(returnURL.searchParams.get('view'), 'galaxy');
    assert.equal(returnURL.searchParams.get('stop'), expectedStop);
    assert.equal(returnURL.searchParams.get('lang'), 'zh');
    await delayedContext.close();
}

// The default WebGL drawing buffer can be discarded after presentation.
// Read the composited pixels so this also works after rendering goes idle.
async function assertCanvasRendering(page, label) {
    const {width,height} = page.viewportSize();
    const pixels = await page.screenshot({clip: {
        x: Math.floor(width/2)-96, y: Math.floor(height/2)-96, width:192, height:192
    }});
    const sample = await page.evaluate(async data => {
        const canvas = document.querySelector('#space');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        const image = await createImageBitmap(new Blob([new Uint8Array(data)],{type:'image/png'}));
        const reader = document.createElement('canvas');
        reader.width = reader.height = 96;
        const ctx = reader.getContext('2d');
        ctx.drawImage(image,0,0,96,96);
        image.close();
        const rgba = ctx.getImageData(0,0,96,96).data;
        let colored = 0;
        for(let i=0;i<rgba.length;i+=4) {
            if(rgba[i+2]>48 && rgba[i+2]>rgba[i]*1.06) colored++;
        }
        return {colored,error:gl.getError()};
    },Array.from(pixels));
    assert.equal(sample.error,0,label + ' WebGL error');
    assert.ok(sample.colored > 150, label + ' appears blank');
}

async function checkSceneControls(page) {
    assert.equal(await page.locator('[data-stop]').count(), 4);
    for (const stop of stops) {
        await page.locator(`[data-stop="${stop}"]`).click();
        await page.waitForFunction(id => document.querySelector(`[data-stop="${id}"]`)?.getAttribute('aria-pressed') === 'true', stop);
        assert.equal(await page.locator('[data-stop][aria-pressed="true"]').count(), 1);
        assert.ok((await page.textContent('#focus-title'))?.trim());
    }

    const spin = page.locator('#spin');
    const spinBefore = await spin.getAttribute('aria-pressed');
    await spin.click();
    assert.notEqual(await spin.getAttribute('aria-pressed'), spinBefore);

    const observation = page.locator('#observation');
    assert.ok(await observation.isHidden(), 'comparison view must stay closed until requested');
    await page.locator('#photo-toggle').click();
    await observation.waitFor({state:'visible'});
    assert.equal(await page.locator('#photo-toggle').getAttribute('aria-pressed'),'true');
    await page.waitForFunction(() => document.querySelector('#observation')?.complete && document.querySelector('#observation')?.naturalWidth > 0);
    assert.ok(await observation.getAttribute('src'));
    const original=await observation.boundingBox();
    await page.locator('#plus').click();
    const magnified=await observation.boundingBox();
    assert.ok(magnified.width>original.width*1.3,'Photo did not zoom');
    await page.mouse.move(600,320);
    await page.mouse.down();
    await page.mouse.move(654,350);
    await page.mouse.up();
    assert.ok((await observation.boundingBox()).x>magnified.x+40,'Photo did not pan');
    await page.keyboard.press('Home');
    assert.deepEqual(await observation.boundingBox(),original,'Registered framing was lost');
    assert.ok(await page.locator('#spin').isHidden(),'Photo cannot orbit');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#photo-toggle').getAttribute('aria-pressed'), 'false');
    assert.ok(await observation.isHidden());
    assert.equal(await page.locator('#space').isVisible(), true);

    await page.locator('#sources').click();
    await page.waitForSelector('dialog#credits[open]');
    assert.ok((await page.locator('dialog#credits').innerText()).trim());
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog#credits', { state: 'hidden' });
    const homeHref = await page.locator('#home').getAttribute('href');
    assert.equal(new URL(homeHref, page.url()).pathname, '/');
}

run(async (browser, baseURL) => {
    const failures = [];
    const context = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 1366, height: 768 }
    });
    installLocalGuards(context, baseURL);
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', response => {
        if (response.status() >= 400) failures.push(`HTTP ${response.status()} ${response.url()}`);
    });
    let modelRequests = 0, plates = 0;
    page.on('request', request => {
        if (new URL(request.url()).pathname.endsWith(model)) modelRequests++;
        if (new URL(request.url()).pathname.endsWith(plate)) plates++;
    });
    await page.goto(source+'?lang=zh', { waitUntil: 'domcontentloaded' });
    await waitForScene(page);
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
    assert.equal(await page.locator('#space').evaluate(node => node.tagName), 'CANVAS');
    const webgl2 = await page.locator('#space').evaluate(el=>!!el.getContext('webgl2'));
    assert.equal(await page.locator('body').getAttribute('data-render'), webgl2 ? 'volume' : 'surface');
    await assertCanvasRendering(page, 'desktop overview');
    await checkSceneControls(page);
    assert.equal(modelRequests, 1, 'the model should load once');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'desktop overflow');

    assert.equal(plates, 1, 'Use one request for the emission data and the comparison');
    const flight = page.locator('#flight');
    assert.ok(await flight.isVisible(),await page.evaluate(()=>JSON.stringify(document.body.dataset)) + failures.join(' '));
    await flight.click();
    await page.waitForFunction(() => document.body.dataset.flight === 'running');
    await flight.click();
    await page.waitForFunction(() => document.body.dataset.flight === 'paused');
    await page.locator('[data-stop="overview"]').click();
    await page.waitForFunction(() => document.body.dataset.flight === 'idle');
    await assertCanvasRendering(page, 'desktop return');

    for (const language of ['en', 'pt', 'es', 'zh']) {
        await switchLanguage(page, language);
        assert.equal(await page.locator('html').getAttribute('lang'), languageTags[language]);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForScene(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'mobile overflow');
    assert.ok(await page.locator('#space').boundingBox());
    await page.setViewportSize({ width: 320, height: 640 });
    for (const language of ['en', 'pt', 'es', 'zh']) {
        await switchLanguage(page, language);
        const clipped = await page.evaluate(() => {
            const bounds = sel => document.querySelector(sel).getBoundingClientRect();
            const controls = document.querySelectorAll('header a, header button, nav button, #flight, .zoom button');
            return [...controls].filter(el => {
                const box = el.getBoundingClientRect();
                return box.left < 0 || box.right > innerWidth || el.scrollWidth > el.clientWidth + 1;
            }).map(el => el.id || el.textContent).concat(
                bounds('#reset').right > bounds('#flight').left ? ['overlap'] : []);
        });
        assert.deepEqual(clipped, [], language + ' narrow-screen controls: ' + clipped);
    }
    await page.click('#photo-toggle');
    for(const language of ['en','pt','es','zh']){
        await switchLanguage(page, language);
        assert.ok(await page.evaluate(() => document.querySelector('#reset').getBoundingClientRect().bottom <
            document.querySelector('#photo-view p').getBoundingClientRect().top),language+' photo caption overlaps controls');
    }
    await context.close();
    await checkDelayedGalaxyReturn(browser, baseURL);

    const failedModelContext = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 390, height: 844 }
    });
    installLocalGuards(failedModelContext, baseURL, { failModel: true });
    const failedModelPage = await failedModelContext.newPage();
    const failedModelErrors = [];
    failedModelPage.on('pageerror', error => failedModelErrors.push(error.message));
    await failedModelPage.goto(source+'?lang=en', { waitUntil: 'domcontentloaded' });
    await waitForScene(failedModelPage, 'error');
    assert.ok(await failedModelPage.locator('#home').count());
    assert.deepEqual(failedModelErrors, []);
    await failedModelContext.close();

    const failedImageContext = await browser.newContext({
        baseURL,
        locale: 'en-US',
        viewport: { width: 390, height: 844 }
    });
    installLocalGuards(failedImageContext, baseURL, { failImages: true });
    const failedImagePage = await failedImageContext.newPage();
    const failedImageErrors = [];
    failedImagePage.on('pageerror', error => failedImageErrors.push(error.message));
    await failedImagePage.goto(source+'?lang=en', { waitUntil: 'domcontentloaded' });
    await waitForScene(failedImagePage);
    assert.equal(await failedImagePage.locator('body').getAttribute('data-render'), 'surface');
    await failedImagePage.locator('#photo-toggle').click();
    await failedImagePage.locator('#observation').evaluate(image => {
        if (image.complete) return;
        return new Promise(resolve => image.addEventListener('error', resolve, { once: true }));
    });
    assert.ok(await failedImagePage.locator('#observation').count());
    assert.equal(await failedImagePage.locator('#observation').evaluate(image => image.naturalWidth), 0);
    assert.equal(await failedImagePage.locator('body').getAttribute('data-scene'), 'ready');
    assert.equal(await failedImagePage.locator('#space').isVisible(), true);
    assert.deepEqual(failedImageErrors, []);
    await failedImageContext.close();

    assert.deepEqual(failures, []);
    console.log('Passed ' + source + ' local preview, four-language controls, 3D volume, responsive layout and failure fallbacks');
});
