'use strict';

// Browser-free regression for stage-12 scale flight; rendering is never entered.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.join(__dirname, '..');
const mix = (a, b, t) => a.map((value, i) => value + (b[i] - value) * t);
globalThis.NearbyScene = {
    mix,
    position: (ra, dec, distance) => [distance * Math.cos(ra || 0), distance * Math.sin(ra || 0), distance * Math.sin(dec || 0)]
};
globalThis.NearbyCatalog = { stars: [] };
globalThis.SkyCatalog = {
    STARS: [],
    findSkyTarget(id) {
        const ly = id === 'GalacticCenter' ? 26670 : id === 'AndromedaGalaxy' ? 2.54e6 : id === 'TriangulumGalaxy' ? 2.73e6 : 1;
        return { id, ly, ra: 0, dec: 0 };
    }
};
globalThis.SiteLanguage = { read: () => 'en', tag: () => 'en' };

function finite(value, message) {
    assert.equal(Number.isFinite(value), true, message);
}

(async () => {
    const atlasURL = pathToFileURL(path.join(root, 'zoom-atlas.js')).href + '?flight-continuity';
    const orbit = await import(pathToFileURL(path.join(root, 'zoom-orbits.js')).href);
    const { spanAt, positionAt, travelAt, progressAt, interpolateFlight } = await import(atlasURL);
    const { LY_AU } = orbit;
    const samples = 12000;
    const points = Array.from({ length: samples + 1 }, (_, i) => i / samples);

    let previousSpan = spanAt(0);
    let previousTravel = travelAt(0);
    finite(previousSpan, 'Earth span must be finite');
    assert.equal(previousTravel, 0, 'normalized travel must start at zero');
    assert.equal(travelAt(1), 1, 'normalized travel must end at one');
    for (const progress of points.slice(1)) {
        const span = spanAt(progress);
        const travel = travelAt(progress);
        finite(span, `span at ${progress} must be finite`);
        finite(travel, `travel at ${progress} must be finite`);
        assert.ok(span > previousSpan, `forward span must increase at ${progress}`);
        assert.ok(travel > previousTravel, `normalized travel must increase at ${progress}`);
        assert.ok(Math.abs(positionAt(span) - progress) < 2e-12, `span inverse drift at ${progress}`);
        assert.ok(Math.abs(progressAt(travel) - progress) < 2e-12, `travel inverse drift at ${progress}`);
        previousSpan = span;
        previousTravel = travel;
    }

    previousSpan = spanAt(1);
    for (const progress of points.slice(0, -1).reverse()) {
        const span = spanAt(progress);
        assert.ok(span < previousSpan, `reverse span must decrease at ${progress}`);
        previousSpan = span;
    }
    for (const progress of [0, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7, 1]) {
        const span = spanAt(progress);
        finite(span, 'route stop span must be finite');
        assert.ok(Math.abs(positionAt(span) - progress) < 2e-12, 'route stop must round-trip');
    }

    assert.ok(spanAt(0) < .0017);
    assert.ok(spanAt(4 / 7) > 193 && spanAt(4 / 7) < 4200);
    assert.ok(spanAt(5 / 7) / LY_AU > 9 && spanAt(5 / 7) / LY_AU < 26);
    assert.ok(spanAt(6 / 7) / LY_AU > 25500 && spanAt(6 / 7) / LY_AU < 325000);
    assert.ok(spanAt(1) / LY_AU > 2.9e6);

    const ease = t => t * t * (3 - 2 * t);
    for (const [start, end] of [[0, 1], [1, 0], [1 / 7, 6 / 7], [6 / 7, 1 / 7]]) {
        let previous = start;
        for (let i = 0; i <= 1000; i++) {
            const t = i / 1000;
            const progress = interpolateFlight(start, end, t);
            const expectedTravel = travelAt(start) + (travelAt(end) - travelAt(start)) * ease(t);
            finite(progress, 'flight interpolation must remain finite');
            assert.ok(Math.abs(travelAt(progress) - expectedTravel) < 2e-12, 'flight rate must be eased in normalized distance');
            if (i) assert.ok(end > start ? progress > previous : progress < previous, 'flight must stay monotone in both directions');
            previous = progress;
        }
    }
    assert.equal(progressAt(-1), 0, 'progressAt must clamp below zero');
    assert.equal(progressAt(2), 1, 'progressAt must clamp above one');
    console.log(`Passed scale-flight continuity: 8 route stops, ${samples + 1} forward/reverse samples, inverse mapping and eased rates.`);
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
