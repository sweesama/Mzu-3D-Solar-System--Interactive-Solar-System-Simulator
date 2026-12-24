'use strict';

// Exercise the production Three r128 Lensflare. Record the two framebuffer
// copies and three draws without needing a browser or a physical GPU.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const context = vm.createContext({});
for (const filename of ['three.min.js', 'Lensflare.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../vendor', filename), 'utf8'), context, { filename });
}
const { THREE } = context;
const flare = new THREE.Lensflare();
flare.addElement(new THREE.LensflareElement(new THREE.Texture(), 700, 0));
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
const close = (a, b) => assert(Math.abs(a - b) < 1e-8, a + ' != ' + b);

function check([x, y, w, h], cx, cy, visible = true) {
    const copies = [], draws = [];
    flare.matrixWorld.makeTranslation(cx * 2 / w - 1, cy * 2 / h - 1, -1);
    flare.onBeforeRender({
        getCurrentViewport: v => v.set(x, y, w, h),
        copyFramebufferToTexture: p => copies.push([p.x, p.y]),
        renderBufferDirect(camera, scene, geometry, material) {
            const p = material.uniforms.screenPosition.value;
            const s = material.uniforms.scale.value;
            draws.push({ x: x + (p.x + 1) * w / 2, y: y + (p.y + 1) * h / 2,
                width: s.x * w, height: s.y * h });
        }
    }, null, camera);
    if (!visible) {
        assert.equal(copies.length + draws.length, 0);
        return;
    }
    assert.equal(copies.length, 2);
    assert.deepEqual(copies[0], copies[1]);
    assert(copies[0].every(Number.isInteger));
    assert.equal(draws.length, 3);
    for (const mask of draws.slice(0, 2)) {
        close(mask.width, 16);
        close(mask.height, 16);
        close(mask.x - 8, copies[0][0]);
        close(mask.y - 8, copies[0][1]);
    }
    // Snap only the save/mask/restore rectangle, never the visible glare.
    close(draws[2].x, x + cx);
    close(draws[2].y, y + cy);
    return copies[0];
}

for (const viewport of [[0,0,1366,768], [0,0,1535,823], [13,7,801,600], [32,25,1920,1080]]) {
    const [, , w, h] = viewport;
    const stable = check(viewport, 401, 298);
    for (const epsilon of [-1e-10, 1e-10]) {
        assert.deepEqual(check(viewport, 401 + epsilon, 298 - epsilon), stable);
    }
    check(viewport, w * 0.43, h * 0.617);
    check(viewport, w / 2, h / 2);
    check(viewport, 8, h - 8);
    check(viewport, w - 8, 8);
    check(viewport, 7, 32, false);
    check(viewport, w - 7, 32, false);
    check(viewport, 32, 7, false);
    check(viewport, 32, h - 7, false);
}
console.log('Passed solar flare alignment, subpixel motion and clipping');
