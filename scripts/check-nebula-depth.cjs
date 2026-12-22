'use strict';

// Browser regression for the six current nebula viewers. It deliberately
// checks the rendered canvas instead of private camera variables. A view can
// have a plausible UI state while still drawing a black, frozen, or flattened
// scene after entering the model.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

const scenes = [
    { page: 'orion-nebula', stop: '1', depth: 'Orion Nebula' },
    { page: 'cosmic-cliffs', stop: '1', depth: 'Cosmic Cliffs' },
    { page: 'pillars-of-creation', stop: '1', depth: 'Pillars of Creation' },
    { page: 'ring-nebula', stop: '1', depth: 'Ring Nebula' },
    { page: 'crab-nebula', stop: 'pulsar', depth: 'Crab Nebula' },
    { page: 'cassiopeia-a', stop: 'interior', depth: 'Cassiopeia A' }
];

async function localOnly(context, baseURL, failures) {
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) {
            failures.push('external request ' + url.origin);
            return route.abort();
        }
        return route.continue();
    });
}

async function waitReady(page) {
    await page.waitForSelector('#space');
    await page.waitForFunction(() => document.body.dataset.scene === 'ready', null, { timeout: 60000 });
    await page.waitForFunction(() => {
        const canvas = document.querySelector('#space');
        return canvas && canvas.width > 64 && canvas.height > 64;
    });
}

// Reduce a small centre crop to a luminance signature. The crop avoids the
// fixed navigation chrome while retaining the central emission structure.
async function signature(page) {
    const box = await page.locator('#space').boundingBox();
    assert.ok(box && box.width > 64 && box.height > 64, 'nebula canvas has no usable drawing area');
    const side = Math.min(220, Math.floor(box.width), Math.floor(box.height));
    const clip = {
        x: box.x + (box.width - side) / 2,
        y: box.y + (box.height - side) / 2,
        width: side,
        height: side
    };
    const png = await page.screenshot({ clip });
    return page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }));
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 48;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(bitmap, 0, 0, 48, 48);
        bitmap.close();
        const rgba = ctx.getImageData(0, 0, 48, 48).data;
        const values = [];
        let nonBlack = 0, saturated = 0, sum = 0, sum2 = 0;
        for (let i = 0; i < rgba.length; i += 4) {
            const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
            const luma = (r + g + b) / 3;
            values.push(luma);
            sum += luma;
            sum2 += luma * luma;
            if (Math.max(r, g, b) > 14) nonBlack++;
            if (r > 248 && g > 248 && b > 248) saturated++;
        }
        const n = values.length;
        return {
            values,
            nonBlack: nonBlack / n,
            saturated: saturated / n,
            deviation: Math.sqrt(Math.max(0, sum2 / n - (sum / n) ** 2))
        };
    }, Array.from(png));
}

function difference(a, b) {
    let total = 0, changed = 0;
    for (let i = 0; i < a.values.length; i++) {
        const delta = Math.abs(a.values[i] - b.values[i]);
        total += delta;
        if (delta > 7) changed++;
    }
    return { mean: total / a.values.length, changed: changed / a.values.length };
}

async function enterModel(page, scene) {
    // M16 and M57 begin in a registered photo view. Toggle the 3D volume
    // before selecting an interior viewpoint. Orion and the Cosmic Cliffs
    // already begin in the volume renderer.
    if (['pillars-of-creation', 'ring-nebula'].includes(scene.page)) {
        await page.locator('#photo-toggle').click();
        await page.waitForFunction(() => document.body.dataset.flat === 'false');
    }
    assert.equal(await page.getAttribute('body', 'data-render'), 'volume', scene.depth + ' did not use the volume renderer');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function closeUp(page, scene) {
    await page.locator(`[data-stop="${scene.stop}"]`).click();
    await page.waitForFunction(id => document.querySelector(`[data-stop="${id}"]`)?.getAttribute('aria-pressed') === 'true', scene.stop);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

run(async (browser, baseURL) => {
    const failures = [];
    for (const scene of scenes) {
        const context = await browser.newContext({
            baseURL,
            locale: 'en-US',
            viewport: { width: 1040, height: 710 },
            reducedMotion: 'reduce'
        });
        await localOnly(context, baseURL, failures);
        const page = await context.newPage();
        page.setDefaultTimeout(60000);
        page.on('pageerror', error => failures.push(scene.page + ' pageerror: ' + error.message));
        page.on('console', message => {
            if (message.type() === 'error' || /GL_INVALID|shader error/i.test(message.text())) {
                failures.push(scene.page + ' console: ' + message.text().slice(0, 260));
            }
        });
        await page.goto('/' + scene.page + '.html?lang=en', { waitUntil: 'domcontentloaded' });
        await waitReady(page);
        await enterModel(page, scene);
        const overview = await signature(page);
        assert.ok(overview.nonBlack > .04, scene.depth + ' overview is blank');
        assert.ok(overview.deviation > 2, scene.depth + ' overview has no visible structure');
        assert.ok(overview.saturated < .72, scene.depth + ' overview is almost entirely clipped white');

        await closeUp(page, scene);
        const interior = await signature(page);
        assert.ok(interior.nonBlack > .04, scene.depth + ' interior view is blank');
        assert.ok(interior.deviation > 2, scene.depth + ' interior view has no visible structure');
        assert.ok(interior.saturated < .72, scene.depth + ' interior view is almost entirely clipped white');
        const stopDelta = difference(overview, interior);
        assert.ok(stopDelta.changed > .045 && stopDelta.mean > 2.2,
            scene.depth + ' viewpoint did not produce a distinct rendered depth view ' + JSON.stringify(stopDelta));

        // A free drag exercises the actual orbit/tilt path between registered
        // stops. This catches a frozen camera or a layer that only changes its
        // labels while the pixels remain identical.
        if(await page.locator('#pivot').isVisible())await page.locator('#pivot').click();
        const box = await page.locator('#space').boundingBox();
        await page.mouse.move(box.x + box.width * .48, box.y + box.height * .48);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * .67, box.y + box.height * .57, { steps: 4 });
        await page.mouse.up();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        // The release debounce is 160–170 ms; compare settled, full-detail frames.
        await page.waitForTimeout(260);
        const orbit = await signature(page);
        assert.ok(orbit.nonBlack > .04 && orbit.deviation > 2, scene.depth + ' orbit view lost visible structure');
        const orbitDelta = difference(interior, orbit);
        assert.ok(orbitDelta.changed > .018 && orbitDelta.mean > 1.1,
            scene.depth + ' orbit drag did not change rendered depth ' + JSON.stringify(orbitDelta));
        await page.click('#photo-toggle');
        await page.click('#photo-toggle');
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const restored = difference(orbit, await signature(page));
        assert.ok(restored.mean < 2, scene.depth+' lost its orbit on photo return '+JSON.stringify(restored));
        assert.deepEqual(failures.filter(item => item.startsWith(scene.page)), [], scene.depth + ' runtime errors');
        console.log(scene.depth + ' depth, interior and orbit views passed', { stopDelta, orbitDelta });
        await context.close();
    }
    assert.deepEqual(failures, [], 'nebula runtime failures');
    console.log('Passed six nebula viewers with non-blank volume detail, distinct interior viewpoints and free-orbit depth');
});
