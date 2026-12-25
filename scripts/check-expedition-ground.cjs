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
run('lunar-terrain.js');
run('mars-terrain.js');
run('mercury-terrain.js');
run('venus-terrain.js');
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

// The distant landform ring must be a continuation of the walkable grid. Keep
// this test small so it runs in CI without a renderer while still exercising
// the same topology and four world-specific height paths used in the browser.
function makeGround(Terrain, world, segments = 8, elevation = null) {
    const geometry = new THREE.PlaneGeometry(960, 960, segments, segments);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    const colors = new Float32Array(positions.count * 3);
    for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i), z = positions.getZ(i);
        positions.setY(i, Terrain.height(x, z));
        const value = 0.63 + (Terrain.noise(x * 0.04, z * 0.04) * 0.2);
        colors.set([value, value * 0.94, value * 0.86], i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const ground = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({vertexColors:true}));
    return {
        base: geometry,
        far: ExpeditionGround.horizon(ground, Terrain, world, elevation)
    };
}

const terrainByWorld = {
    moon: sandbox.LunarTerrain,
    mars: sandbox.MarsTerrain,
    mercury: sandbox.MercuryTerrain,
    venus: sandbox.VenusTerrain
};
const built = {};
for (const [world, Terrain] of Object.entries(terrainByWorld)) {
    built[world] = makeGround(Terrain, world);
    const {base, far} = built[world];
    const segments = base.parameters.widthSegments;
    const edge = segments * 4;
    const position = far.geometry.attributes.position;
    const uv = far.geometry.attributes.uv;
    const color = far.geometry.attributes.color;
    const normal = far.geometry.attributes.normal;
    assert.ok(position && uv && color && normal, `${world} horizon attributes`);
    assert.ok(position.count <= edge * 101, `${world} horizon vertex budget`);

    // Row zero is copied from the near grid. This catches a visible seam in
    // position, texture coordinates, baked colour, or the lighting normal.
    const side = segments + 1;
    const boundary = new Array(edge);
    for (let k = 0; k < segments; k++) {
        boundary[k] = k;
        boundary[k + segments] = segments + k * side;
        boundary[k + segments * 2] = side * side - 1 - k;
        boundary[k + segments * 3] = (segments - k) * side;
    }
    for (let i = 0; i < edge; i++) {
        const source = boundary[i];
        assert.equal(position.getX(i), base.attributes.position.getX(source), `${world} edge x`);
        assert.equal(position.getY(i), base.attributes.position.getY(source), `${world} edge y`);
        assert.equal(position.getZ(i), base.attributes.position.getZ(source), `${world} edge z`);
        assert.equal(uv.getX(i), base.attributes.uv.getX(source), `${world} edge u`);
        assert.equal(uv.getY(i), base.attributes.uv.getY(source), `${world} edge v`);
        for (const channel of ['getX', 'getY', 'getZ']) {
            assert.equal(color[channel](i), base.attributes.color[channel](source), `${world} edge color`);
        }
        assert.equal(normal.getX(i), base.attributes.normal.getX(source), `${world} edge normal x`);
        assert.equal(normal.getY(i), base.attributes.normal.getY(source), `${world} edge normal y`);
        assert.equal(normal.getZ(i), base.attributes.normal.getZ(source), `${world} edge normal z`);
    }

    // Every spoke cell is represented exactly twice, with upward-facing
    // winding. Exact connectivity also catches an accidental hole or seam.
    const indices = far.geometry.index.array;
    assert.equal(indices.length % 6, 0, `${world} index alignment`);
    const rows = indices.length / (edge * 6);
    assert.ok(rows > 0 && rows <= 100, `${world} horizon ring budget`);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ab = new THREE.Vector3(), cross = new THREE.Vector3();
    for (let i = 0; i < edge; i++) {
        for (let row = 1; row <= rows; row++) {
            const k = row * edge + i;
            const next = row * edge + (i + 1) % edge;
            const offset = (i * rows + row - 1) * 6;
            assert.deepEqual(Array.from(indices.slice(offset, offset + 6)),
                [k - edge, next - edge, k, next - edge, next, k], `${world} cell topology`);
            a.fromBufferAttribute(position, indices[offset]);
            b.fromBufferAttribute(position, indices[offset + 1]);
            c.fromBufferAttribute(position, indices[offset + 2]);
            cross.subVectors(b, a).cross(ab.subVectors(c, a));
            assert.ok(cross.y > 1e-5, `${world} upward winding`);
            a.fromBufferAttribute(position, indices[offset+3]);
            b.fromBufferAttribute(position, indices[offset+4]);
            cross.subVectors(b, a).cross(ab.subVectors(c, a));
            assert.ok(cross.y > 1e-5, `${world} second triangle winding`);
        }
    }
    for (const attribute of [position, uv, color, normal]) {
        for (let i = 0; i < attribute.array.length; i++) {
            assert.ok(Number.isFinite(attribute.array[i]), `${world} finite attribute`);
        }
    }
}

// Separate seeds and world profiles should produce visibly distinct distant
// silhouettes. This prevents a future refactor from silently sharing one ridge
// function across all four destinations.
const silhouettes = Object.values(built).map(({far}) => {
    const p = far.geometry.attributes.position;
    let sum = 0;
    for (let i = 0; i < p.count; i += 11) sum += p.getY(i);
    return sum;
});
for (let i = 0; i < silhouettes.length; i++) {
    for (let j = i + 1; j < silhouettes.length; j++) {
        assert.ok(Math.abs(silhouettes[i] - silhouettes[j]) > 1, 'world horizons must differ');
    }
}

// Mars can use the optional MOLA-derived callback. Verify that it is called
// and that the callback changes the remote profile while null still works.
let marsCalls = 0;
const marsElevation = (x, z) => { marsCalls++; return 42 + x * 0.002 - z * 0.001; };
const marsWithDem = makeGround(sandbox.MarsTerrain, 'mars', 8, marsElevation).far.geometry.attributes.position;
const marsWithoutDem = built.mars.far.geometry.attributes.position;
assert.ok(marsCalls > 0, 'Mars elevation callback should be sampled');
let marsDifference = 0;
for (let i = 0; i < marsWithDem.count; i++) marsDifference = Math.max(marsDifference,
    Math.abs(marsWithDem.getY(i) - marsWithoutDem.getY(i)));
assert.ok(marsDifference > 35, 'Mars elevation callback should affect the horizon');

// The mobile geometry uses the same chipped surface and one batch of
// contact shadows. All four corners must lie on the local slope.
const chips = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0),new THREE.MeshStandardMaterial(),128);
ExpeditionGround.weatherRock(chips.geometry, 14);
const stations = [{x:0, z:6}, {x:-8, z:35}];
ExpeditionGround.scatterGravel(chips, slope, stations, [[2,3,4]], sandbox.LunarTerrain.random(517), false);
assert.equal(chips.children.length,1);
const shadows = chips.children[0].geometry;
assert.equal(shadows.index.count, chips.count*6);
const points = shadows.attributes.position;
for (let i=0; i<points.count; ++i) {
    assert.ok(Math.abs(points.getY(i)-slope(points.getX(i),points.getZ(i))-.001) < .0001);
}
assert.ok(chips.instanceMatrix.array.every(Number.isFinite));
assert.ok(chips.geometry.attributes.normal.array.every(Number.isFinite));
console.log('Passed terrain seams, elevations, texture delivery and rock budgets.');
