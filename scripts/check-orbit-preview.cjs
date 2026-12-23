'use strict';

const assert = require('node:assert/strict');
require('../gravity-sandbox.js');
const sandbox = globalThis.GravitySandbox;

assert.ok(sandbox && typeof sandbox.predictOrbit === 'function', 'orbit preview API missing');
assert.equal(typeof sandbox.circularOrbitSpeed, 'function');
assert.equal(typeof sandbox.escapeSpeed, 'function');

const source = sandbox.createDemo().map((body, index) => ({
    ...body,
    sun: index === 0
}));
const before = JSON.stringify(source);
const radius = 150;
const circular = sandbox.circularOrbitSpeed(radius, sandbox.SUN_MASS, 5);
const result = sandbox.predictOrbit(source, { x: radius, y: 0 }, 0, circular, 5);

assert.equal(result.kind, 'circular');
assert.ok(result.duration >= 2.75, 'preview should retain the full prediction window');
assert.ok(result.pts.length > 100, 'preview should contain enough drawing samples');
assert.equal(result.pts[0].t, 0);
assert.equal(result.pts.at(-1).t, result.duration);
assert.ok(result.pts.every((point, index, points) =>
    Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.t) &&
    (index === 0 || point.t > points[index - 1].t)));
assert.equal(JSON.stringify(source), before, 'prediction must not mutate the live bodies');

const escape = sandbox.predictOrbit(
    source,
    { x: radius, y: 0 },
    0,
    sandbox.escapeSpeed(radius, sandbox.SUN_MASS, 5) * 1.01,
    5
);
assert.equal(escape.kind, 'escape');

const plunge = sandbox.predictOrbit(source, { x: 10, y: 0 }, 0, 0, 5);
assert.equal(plunge.kind, 'plunge');
assert.ok(plunge.duration >= 2.75);

// The explicit sun marker wins over a more massive companion. The first
// sample proves that points are relative to that moving primary, not origin.
const binary = [
    { x: 0, y: 0, vx: 0, vy: 0, m: 20000, sun: true },
    { x: 20, y: 0, vx: 0, vy: 20, m: 50000 }
];
const binaryBefore = JSON.stringify(binary);
const binaryResult = sandbox.predictOrbit(binary, { x: 150, y: 0 }, 0,
    sandbox.circularOrbitSpeed(150, 20000), 5);
assert.equal(binaryResult.primaryIndex, 0);
assert.deepEqual(binaryResult.pts[0], { x: 150, y: 0, t: 0 });
assert.equal(JSON.stringify(binary), binaryBefore);

console.log('Passed softened orbit preview, escape/plunge classification, moving primary, time markers and immutability');
