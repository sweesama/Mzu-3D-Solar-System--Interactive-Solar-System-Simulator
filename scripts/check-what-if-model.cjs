'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = { console, Math, Number, JSON, Set, Object, Array, Infinity, globalThis: {} };
vm.runInNewContext(fs.readFileSync(require.resolve('../what-if-model.js'), 'utf8'), context);
const model = context.globalThis.WhatIfModel;

assert.deepEqual(Object.keys(model.SCENARIOS).sort(), ['jupiter-star','sun-mass','sun-vanishes','two-moons']);
assert.ok(model.LIGHT_MINUTES > 8.2 && model.LIGHT_MINUTES < 8.4);
assert.ok(model.LIGHT_DELAY_DAYS > 0 && model.LIGHT_DELAY_DAYS < .01);

for (const id of Object.keys(model.SCENARIOS)) {
    const sim = model.create(id, { durationDays: id === 'two-moons' ? 20 : 40, stepDays: .25 });
    assert.equal(sim.id, id);
    assert.equal(sim.state(0).bodies.length, id === 'two-moons' ? 3 : id === 'jupiter-star' ? 3 : 2);
    assert.equal(sim.reference(0).bodies.length, id === 'two-moons' ? 2 : sim.state(0).bodies.length);
    assert.ok(sim.trajectory(sim.state(0).bodies[0].id).length > 10);
    assert.ok(sim.project(0, { width: 600, height: 360 }).points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)));
    assert.equal(sim.reset().time, 0);
    sim.setTime(sim.durationDays / 2);
    assert.ok(sim.time > 0 && sim.time < sim.durationDays);
    assert.equal(sim.pause().time, sim.time);
    assert.equal(sim.toJSON().id, id);
    const adjusted = sim.setParameter(sim.definition.defaultValue);
    assert.equal(adjusted.toJSON().id, id);
    assert.equal(adjusted.maxFrames, sim.maxFrames);
    assert.ok(adjusted.state().bodies.every(body => Number.isFinite(body.position.x) && Number.isFinite(body.velocity.y)));
    assert.equal(sim.state(NaN).time, 0);
    assert.equal(sim.state(Infinity).time, sim.durationDays);
    sim.setTime(Infinity);
    assert.equal(sim.time, sim.durationDays);
    sim.step(-100);
    assert.equal(sim.time, sim.durationDays);
    assert.equal(sim.trajectory('does-not-exist').length, 0);
}

const bounded = model.create('jupiter-star', { durationDays: 1e99, stepDays: 1e-99 });
assert.ok(bounded.durationDays <= model.SCENARIOS['jupiter-star'].durationDays * 4);
assert.ok(bounded.stepDays * 100000 >= bounded.durationDays - 1e-9);
assert.ok(bounded.trajectory('earth').length <= 100001);
const sampled = model.create('two-moons', { durationDays: 90, stepDays: .005, maxFrames: 1801 });
assert.equal(sampled.maxFrames, 1801);
assert.equal(sampled.trajectory('moon-a', {reference:true}).length,1801);
const full = model.create('two-moons', {durationDays:90});
for (const day of [1.233, 17.92, 47.1, 70.53, 90]) {
    for (const id of ['moonA','moonB']) {
        assert.ok(Math.abs(full.metrics(day)[id].radius-sampled.metrics(day)[id].radius)*model.AU_KM < 10);
    }
}
assert.ok(sampled.trajectory('moon-a').length <= 1801);
const sampledTrajectory = sampled.trajectory('moon-a', { maxPoints: 900 });
assert.equal(sampledTrajectory.length, 900);
assert.equal(sampledTrajectory[0].time, 0);
assert.equal(sampledTrajectory.at(-1).time, sampled.durationDays);
const defaultFrames = model.create('two-moons', { durationDays: 2, stepDays: .005 });
assert.ok(defaultFrames.trajectory('moon-a').length > 400);

const vanish = model.create('sun-vanishes', { durationDays: 30, stepDays: .01 });
const before = vanish.state(model.LIGHT_DELAY_DAYS / 2).bodies.find(body => body.id === 'earth');
const after = vanish.state(model.LIGHT_DELAY_DAYS * 2).bodies.find(body => body.id === 'earth');
const delay = vanish.signalDelayDays;
const justBefore = vanish.state(delay - 1e-8).bodies.find(body => body.id === 'earth');
const exact = vanish.state(delay).bodies.find(body => body.id === 'earth');
const justAfter = vanish.state(delay + 1e-8).bodies.find(body => body.id === 'earth');
const meanMotion = Math.sqrt(model.MU_SUN);
assert.deepEqual(vanish.reference(delay / 2).bodies[1].position,before.position);
assert.ok(Math.abs(exact.position.x - Math.cos(meanMotion * delay)) < 1e-12);
assert.ok(Math.abs(exact.position.y - Math.sin(meanMotion * delay)) < 1e-12);
assert.ok(justBefore.gravityActive && !justAfter.gravityActive);
assert.ok(Math.hypot(justBefore.acceleration.x, justBefore.acceleration.y) > 0);
assert.equal(justAfter.acceleration.x, 0);
assert.equal(justAfter.acceleration.y, 0);
assert.equal(vanish.state(0).bodies.find(body => body.id === 'sun').active, false);
const sunMarker = vanish.state(delay * 2).bodies.find(body => body.id === 'sun').position;
assert.equal(sunMarker.x, 0);
assert.equal(sunMarker.y, 0);
assert.ok(Math.hypot(before.velocity.x, before.velocity.y) > 0);
assert.ok(Math.hypot(after.velocity.x, after.velocity.y) > 0);
assert.ok(Math.hypot(after.position.x - before.position.x, after.position.y - before.position.y) > 0);
assert.equal(vanish.signalDelayDays, model.LIGHT_DELAY_DAYS);
assert.equal(vanish.metrics(delay / 2).gravityActive, true);
assert.equal(vanish.metrics(delay * 2).gravityActive, false);
assert.equal(vanish.metrics(delay * 2).centralAcceleration, 0);
assert.ok(Number.isFinite(vanish.metrics(delay * 2).energy));
const vanishReferenceEarth = vanish.reference(delay * 2).bodies.find(body => body.id === 'earth');
assert.ok(Math.abs(vanishReferenceEarth.position.x - Math.cos(meanMotion * delay * 2)) < 1e-6);

const two = model.create('two-moons', { parameter: .003, durationDays: 80, stepDays: .1 });
assert.ok(two.toJSON().parameter * model.AU_KM >= 550000);
assert.equal(two.state(0).bodies.filter(body => body.id.startsWith('moon-')).length, 2);
assert.notEqual(two.state(0).bodies.find(body => body.id === 'moon-a').position.x, two.state(0).bodies.find(body => body.id === 'moon-b').position.x);
assert.ok(two.metrics(10).moonA.radius > 0);
assert.equal(two.reference(0).bodies.some(body => body.id === 'moon-b'), false);
for (const frame of two.trajectory('moon-a')) assert.ok(Number.isFinite(frame.x) && Number.isFinite(frame.y));

// The requested 5,000-km sweep is checked over the stable range exposed to
// the UI. Every 90-day replay must stay finite and avoid a close encounter.
const clampedTwo = model.create('two-moons', { parameter: 450000 / model.AU_KM, durationDays: 90 });
assert.ok(Math.abs(clampedTwo.toJSON().parameter * model.AU_KM - 550000) < 1);
for (let km = 550000; km <= 895000; km += 5000) {
    const candidate = model.create('two-moons', { parameter: km / model.AU_KM, durationDays: 90 });
    let minimumMoonDistance = Infinity;
    let maximumMoonRadius = 0;
    for (let day = 0; day <= 90; day += 1) {
        const bodies = candidate.state(day).bodies;
        const moonA = bodies.find(body => body.id === 'moon-a');
        const moonB = bodies.find(body => body.id === 'moon-b');
        minimumMoonDistance = Math.min(minimumMoonDistance, Math.hypot(moonA.position.x - moonB.position.x, moonA.position.y - moonB.position.y) * model.AU_KM);
        maximumMoonRadius = Math.max(maximumMoonRadius, ...bodies.slice(1).map(body => Math.hypot(body.position.x, body.position.y) * model.AU_KM));
    }
    assert.ok(minimumMoonDistance > 100000, 'close two-moon encounter at '+km+' km');
    assert.ok(maximumMoonRadius < 1200000, 'two-moon escape at '+km+' km');
}

const massLow = model.create('sun-mass', { parameter: .25, durationDays: 100, stepDays: .1 });
const massHigh = model.create('sun-mass', { parameter: 3, durationDays: 100, stepDays: .1 });
assert.equal(massLow.toJSON().parameter, .25);
assert.equal(massHigh.toJSON().parameter, 3);
assert.equal(massLow.metrics(0).bound, false);
assert.equal(massHigh.metrics(0).bound, true);
assert.ok(massLow.metrics(0).speed > massLow.metrics(0).escapeSpeed);

const star = model.create('jupiter-star', { parameter: .08, durationDays: 80, stepDays: .25 });
assert.equal(star.toJSON().parameter, .08);
assert.ok(star.state(0).bodies.find(body => body.id === 'jupiter-star').mass >= .079);
assert.ok(star.definition.teaching.includes('hypothetical'));

console.log('Passed four What If models, deterministic replay, reference tracks, projection, delay and orbit metrics');
