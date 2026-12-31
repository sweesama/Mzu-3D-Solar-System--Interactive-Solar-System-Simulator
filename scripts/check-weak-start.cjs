'use strict';
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

function gate() {
    let release;
    const promise = new Promise(resolve => { release = resolve; });
    return { promise, release };
}

async function check(browser, baseURL, scenario) {
    const slow = scenario !== 'retry';
    const earth = scenario === 'focus';
    const engine = gate(), overview = gate(), sheet = gate();
    const context = await browser.newContext({
        baseURL, locale: 'en-US', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
        isMobile: true, hasTouch: true, serviceWorkers: 'block'
    });
    const seen = [], errors = [];
    const count = path => seen.filter(p => p === path).length;
    const starter = '/textures/system-starter.webp';
    const mars = '/textures/overview/2k_mars.webp';
    const catalog = '/textures/bsc5_stars.bin';
    try {
        await context.route('**/*', async route => {
            const { origin, pathname } = new URL(route.request().url());
            if (origin !== baseURL) return route.abort();
            seen.push(pathname);
            if (slow) {
                if (pathname === '/vendor/three.min.js') await engine.promise;
                if (pathname.startsWith('/textures/overview/')) await overview.promise;
                if (earth && pathname === starter) await sheet.promise;
            } else if ([mars, catalog].includes(pathname) && count(pathname) === 1) {
                return route.abort('connectionreset');
            }
            await route.continue();
        });
        const page = await context.newPage();
        page.setDefaultTimeout(45000);
        page.on('pageerror', error => errors.push(error.message));
        await page.addInitScript(() => {
            window.layers = [];
            document.addEventListener('DOMContentLoaded', () => {
                const original = window.earthLayer;
                window.earthLayer = (...args) => {
                    const layer = original(...args);
                    window.layers.push(layer);
                    return layer;
                };
            }, { capture: true });
        });
        const entry = earth ? '/earth.html?' : '/?lang=fr&';
        await page.goto(entry + 'quality=balanced', { waitUntil: 'commit' });
        if (slow) {
            await page.waitForSelector('#loading-screen.starting');
            if (!earth) {
                const network = state => page.evaluate(online => {
                    Object.defineProperty(navigator, 'onLine', { configurable:true, value:online });
                    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
                }, state);
                await network(false);
                assert(await page.isVisible('#loading-actions'));
                assert.match(await page.textContent('#loading-help'), /Hors connexion/);
                await network(true);
                assert(!await page.isVisible('#loading-actions'));
            }
            if (!count(starter)) await page.waitForRequest(request => new URL(request.url()).pathname === starter);
            if (!earth) {
                await page.waitForSelector('#loading-sandbox', {timeout:9000});
                assert.equal(await page.textContent('#loading-sandbox'), 'Ouvrir le bac à sable 2D');
                assert(!await page.isVisible('#loading-retry'));
                assert(!await page.isVisible('#loading-guide'));
            }
            engine.release();
        }
        await page.waitForSelector('#loading-screen[hidden]', { state:'attached' });
        const checkEarth = async width => {
            await page.waitForFunction(size => {
                const mat = findCelestialObject('Earth').mesh.material;
                return mat.map.image.width === size && (size !== 2048 || mat.userData.fullMap) &&
                    layers.length === 2 && layers.every(layer => layer.image?.width === size);
            }, width);
        };
        if (slow) {
            await checkEarth(earth ? 2048 : 128);
            sheet.release();
            await page.waitForFunction(focus => planetData.every(body =>
                findCelestialObject(body.name).mesh.material.map.image.width ===
                (focus && body.name === 'Earth' ? 2048 : 128)), earth);
            overview.release();
        }
        await page.waitForFunction(() => planetData.every(body =>
            findCelestialObject(body.name).mesh.material.map.image.width >= 512) &&
            skyGalaxyObject.getObjectByName('brightStarCatalog'));
        await checkEarth(earth ? 2048 : 1024);
        const sizes = await page.evaluate(() => planetData.map(body =>
            findCelestialObject(body.name).mesh.material.map.image.width).sort((a,b) => a-b));
        assert.deepEqual(sizes, [...Array(4).fill(512), ...Array(8).fill(1024), earth ? 2048 : 1024]);
        assert.equal(count(starter), slow ? 1 : 0);
        assert.equal(count(mars), slow ? 1 : 2);
        assert.equal(count(catalog), slow ? 1 : 2);
        assert(!seen.some(path => path.startsWith('/textures/2k_mars.')));
        assert.deepEqual(errors, []);
        console.log(scenario, 'OK: 13 surfaces, both Earth layers and bright stars');
    } finally {
        engine.release();
        overview.release();
        sheet.release();
        await context.close();
    }
}

run(async (browser, baseURL) => {
    for (const scenario of ['slow','focus','retry']) await check(browser, baseURL, scenario);
});
