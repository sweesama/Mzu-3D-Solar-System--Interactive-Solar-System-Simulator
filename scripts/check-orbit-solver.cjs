'use strict';

// Regression test for the elliptical-orbit solver used by main.js.  The
// source is extracted so this test exercises the implementation in the page,
// without loading WebGL or starting a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('main.js', 'utf8');
const match = source.match(/function solveEccentricAnomaly[\s\S]*?(?=\n        function updateOrbitalPosition)/);
assert.ok(match, 'main.js must contain solveEccentricAnomaly');
const solve = vm.runInNewContext(`(() => { ${match[0]}\n return solveEccentricAnomaly; })()`, { Math, Number });
assert.equal(typeof solve, 'function');

const TAU = Math.PI * 2;
function wrapSigned(angle) {
    return ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
}

// Independent bracketed reference, deliberately separate from the page's
// safeguarded Newton iteration.
function referenceEccentricAnomaly(meanAnomaly, e) {
    const M = wrapSigned(meanAnomaly);
    let lo = -Math.PI;
    let hi = Math.PI;
    for (let i = 0; i < 100; i++) {
        const E = (lo + hi) / 2;
        if (E - e * Math.sin(E) < M) lo = E;
        else hi = E;
    }
    return (lo + hi) / 2;
}

function trueAnomaly(E, e) {
    return 2 * Math.atan2(
        Math.sqrt(1 + e) * Math.sin(E / 2),
        Math.sqrt(1 - e) * Math.cos(E / 2)
    );
}

const cases = [
    ['Earth', 0.0167],
    ['Mercury', 0.2056],
    ['Nereid', 0.7512],
    ['Halley-type visual', 0.80],
    ['Halley-type true', 0.9671],
    ['Long-period visual', 0.89],
    ['Long-period true', 0.965],
    ['Short-period visual', 0.34],
    ['Short-period true', 0.641]
];
const results = [];
for (const [name, e] of cases) {
    let maximum = 0;
    for (let i = 0; i <= 36000; i++) {
        const M = i * TAU / 36000;
        const actual = trueAnomaly(solve(M, e), e);
        const expected = trueAnomaly(referenceEccentricAnomaly(M, e), e);
        const error = Math.abs(wrapSigned(actual - expected));
        maximum = Math.max(maximum, error);
    }
    assert.ok(maximum < 1e-8, `${name} true-anomaly error ${maximum}`);
    results.push({ name, eccentricity: e, maxErrorRadians: maximum });
}

for (const e of [0, 0.2, 0.9671]) {
    assert.ok(Math.abs(solve(0, e)) < 1e-12);
    assert.ok(Math.abs(solve(TAU, e)) < 1e-12);
    assert.ok(Math.abs(solve(-TAU, e)) < 1e-12);
}

console.table(results);
console.log(`Orbit solver passed ${results.length} eccentricity cases`);
