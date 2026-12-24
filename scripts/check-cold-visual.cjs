'use strict';

// Optional GPU regression check against the last release before compact
// WebGL2 loops. Set VISUAL_REF to compare to a different local git revision.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { run } = require('./browser-test-server.cjs');

const ref = process.env.VISUAL_REF || '567798b6b409797625e7370b1be6815892b232f4';
const original = execFileSync('git', ['show', ref + ':sky-galaxy.js'], { encoding: 'utf8' });

async function checkSky({ baseline, data }) {
    const sky = skyGalaxyObject;
    if (data) {
        await sky.userData.loadDataMaps();
        if (!sky.userData.dataLoaded) throw new Error('Observational maps did not load');
    }
    const cube = window.skyTarget;
    const band = sky.getObjectByName('milkyWayBand');
    if (cube.width !== 1536 || cube.texture !== band.material.uniforms.uCube.value) {
        throw new Error('Missing full-resolution sky');
    }
    // Use the isolated localhost cache to compare every pixel across page
    // loads without sending large buffers through the browser automation API.
    const cache = await caches.open('reference');
    const gl = renderer.getContext();
    const results = [];
    for (let face = 0; face < 6; face++) {
        const name = (data ? '/observed' : '/procedural') + face;
        const pixels = new Uint8Array(cube.width * cube.height * 4);
        renderer.setRenderTarget(cube, face, 0);
        gl.readPixels(0, 0, cube.width, cube.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        renderer.setRenderTarget(null);
        if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL error at ' + name);
        if (baseline) {
            await cache.put(name, new Response(pixels));
            continue;
        }
        const before = new Uint8Array(await (await cache.match(name)).arrayBuffer());
        if (before.length !== pixels.length) throw new Error('Size changed at ' + name);
        let total = 0, max = 0, changed = 0, lit = 0;
        for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 0) lit++;
            let delta = 0;
            for (let j = i; j < i + 4; j++) {
                const d = Math.abs(pixels[j] - before[j]);
                total += d;
                delta = Math.max(delta, d);
            }
            if (delta) changed++;
            max = Math.max(max, delta);
        }
        results.push({ name, lit, changed, max, mean: total / pixels.length });
    }
    return results;
}

run(async (browser, baseURL) => {
    const page = await browser.newPage({ baseURL, viewport: { width: 1024, height: 768 } });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => {
        if (/WebGLProgram:|GL_INVALID|context lost|shader error/i.test(msg.text())) errors.push(msg.text());
    });
    await page.route('**/*', route => {
        if (new URL(route.request().url()).origin !== baseURL) return route.abort();
        return route.continue();
    });
    await page.addInitScript(() => {
        window['ga-disable-G-783407FTTB'] = true;
        document.addEventListener('DOMContentLoaded', () => {
            THREE.WebGLCubeRenderTarget = class extends THREE.WebGLCubeRenderTarget {
                constructor(...args) { super(...args); window.skyTarget = this; }
            };
        }, { capture: true });
    });
    const reference = /\/sky-galaxy\.js(\?|$)/;
    await page.route(reference, route => route.fulfill({ contentType: 'application/javascript', body: original }));
    for (const baseline of [true, false]) {
        if (!baseline) await page.unroute(reference);
        await page.goto('/?quality=high&lang=en', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#loading-screen[hidden]', { state: 'attached' });
        for (const data of [false, true]) {
            const metrics = await page.evaluate(checkSky, { baseline, data });
            assert.deepEqual(errors, []);
            if (baseline) continue;
            console.table(metrics);
            assert.equal(metrics.length, 6);
            for (const row of metrics) {
                assert(row.lit > 100, row.name + ' rendered blank');
                assert(row.mean < 0.1 && row.max <= 8, row.name + ' exceeded GPU rounding tolerance');
            }
        }
    }
});
