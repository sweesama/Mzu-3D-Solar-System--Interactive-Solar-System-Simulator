'use strict';

// Exercise the same materials as the browser with delayed, out-of-order
// texture delivery. No remote files, WebGL context or test dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sandbox = {};
function run(file) {
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), sandbox, {filename:file});
}
run('vendor/three.min.js');
run('expedition-ground.js');
const {THREE, ExpeditionGround} = sandbox;
// Coincident faces should light continuously, even across UV seams.
const shape = new THREE.IcosahedronGeometry(1, 1);
shape.scale(1.2, 0.7, 1);
const before = shape.attributes.uv.array.slice();
ExpeditionGround.weatherRock(shape);
assert.deepEqual(shape.attributes.uv.array, before);
const seen = new Map();
const {position,normal} = shape.attributes;
for (let i=0;i<position.count;i++) {
    const key = new THREE.Vector3().fromBufferAttribute(position,i).toArray().join();
    const n = new THREE.Vector3().fromBufferAttribute(normal,i);
    assert.ok(Math.abs(n.length()-1) < 1e-5);
    if (seen.has(key)) assert.ok(n.dot(seen.get(key)) > 0.95);
    seen.set(key,n);
}
assert.ok(seen.size<position.count);
// A tilted rock on a slope must have substantial contact, not a single tip.
const tilted = new THREE.Object3D();
tilted.position.set(4, 5, 3);
tilted.rotation.set(0.38, 1.4, 0.29);
const slope = (x,z) => 0.45*x + 0.2*z;
ExpeditionGround.settleRock(tilted,shape,slope);
tilted.updateMatrix();
let below = 0;
for(let i=0; i<position.count; i++) {
    const point = new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(tilted.matrix);
    if (point.y <= slope(point.x,point.z)) below++;
}
assert.ok(below > position.count*0.18 && below < position.count*0.5);
const deliveries = new Map();
THREE.TextureLoader.prototype.load = function (url, done) {
    const empty = new THREE.Texture();
    deliveries.set(url, () => {
        empty.image = {width: 512, height: 512};
        done(empty);
    });
    return empty;
};
const original = new THREE.DataTexture(new Uint8Array([125,120,111,255]), 1, 1);
original.encoding = THREE.sRGBEncoding;
const clone = original.clone();
let disposed = 0;
clone.addEventListener('dispose', () => disposed++);
original.addEventListener('dispose', () => assert.fail('Disposed the rock texture'));
const ground = new THREE.MeshStandardMaterial({map:clone, bumpMap:clone});
ExpeditionGround.upgrade(ground, 176, 0xd0cdc6, 4);
assert.equal(deliveries.size, 3);
assert.equal(ground.map, clone);
assert.equal(ground.bumpMap, null);
assert.deepEqual([...ground.normalMap.image.data], [128,128,255,255]);
assert.equal(ground.roughnessMap.image.data[1], 255);
deliveries.get('textures/regolith_roughness.jpg')();
assert.equal(ground.roughnessMap.image.width, 512);
assert.equal(ground.map, clone);
assert.equal(disposed, 0);
deliveries.get('textures/regolith_color.jpg')();
assert.equal(disposed, 1);
assert.equal(ground.map.image.width, 512);
assert.equal(ground.map.encoding, THREE.sRGBEncoding);
assert.equal(ground.map.repeat.x, 176);
assert.equal(ground.map.anisotropy, 4);
assert.equal(ground.normalMap.image.width, 1);
deliveries.get('textures/regolith_normal.jpg')();
assert.equal(ground.normalMap.image.width, 512);

const sum = groups => groups.reduce((total, g) => total + g.count, 0);
for (const [quality, limit] of Object.entries({low:0, balanced:48, high:96})) {
    for (const n of [0, 1, 2, 5]) {
        for (const total of [0, 1, 45, 48, 96, 1501]) {
            const groups = ExpeditionGround.rockGroups(total, Array(n).fill({}), quality);
            assert.equal(sum(groups), total);
            assert.equal(sum(groups.filter(g => g.model)), n ? Math.min(total, limit) : 0);
        }
    }
}
console.log('Passed delayed surface textures and rock budgets on all three quality levels.');
