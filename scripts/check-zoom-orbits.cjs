'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
    const moduleURL = pathToFileURL(path.join(__dirname, '..', 'zoom-orbits.js')).href;
    const { AU_KM, LY_AU, solarSnapshot } = await import(moduleURL);
    const names = ['Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
    const jd = 2451545.0;
    const snapshot = solarSnapshot(jd);

    assert.deepEqual(Object.keys(snapshot), names, 'snapshot must contain the requested bodies in order');
    assert.ok(Math.abs(AU_KM - 149597870.7) < 1e-6, 'AU constant');
    assert.ok(Math.abs(LY_AU - 63241.0771) < 0.01, 'light-year conversion');

    const norm = p => Math.hypot(p[0], p[1], p[2]);
    const finitePoint = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
    const ranges = {
        Mercury: [0.30, 0.48],
        Venus: [0.65, 0.80],
        Earth: [0.97, 1.04],
        Mars: [1.35, 1.70],
        Jupiter: [4.80, 5.50],
        Saturn: [8.50, 10.60],
        Uranus: [17.0, 21.0],
        Neptune: [28.0, 32.0]
    };

    for (const name of names) {
        const body = snapshot[name];
        assert.ok(finitePoint(body.p), `${name} position must be a finite 3-vector`);
        if (name === 'Sun') {
            assert.deepEqual(body.orbit, [[0, 0, 0]], 'Sun has a degenerate central orbit');
            continue;
        }
        assert.ok(Array.isArray(body.orbit) && body.orbit.length === 129, `${name} orbit sample count`);
        body.orbit.forEach(point => assert.ok(finitePoint(point), `${name} orbit point must be finite`));
        const first = body.orbit[0], last = body.orbit[body.orbit.length - 1];
        assert.ok(Math.hypot(first[0] - last[0], first[1] - last[1], first[2] - last[2]) < 1e-12, `${name} orbit closes`);
    }

    assert.deepEqual(snapshot.Sun.p, [0, 0, 0]);
    assert.deepEqual(snapshot.Sun.orbit, [[0, 0, 0]]);
    for (const [name, [min, max]] of Object.entries(ranges)) {
        const distance = norm(snapshot[name].p);
        assert.ok(distance > min && distance < max, `${name} heliocentric distance ${distance}`);
    }

    const earth = snapshot.Earth.p;
    const moon = snapshot.Moon.p;
    const moonDistance = Math.hypot(moon[0] - earth[0], moon[1] - earth[1], moon[2] - earth[2]);
    assert.ok(moonDistance > 0.0022 && moonDistance < 0.0028, `Moon–Earth distance ${moonDistance}`);
    const moonOrbitDistances = snapshot.Moon.orbit.map(point => Math.hypot(point[0] - earth[0], point[1] - earth[1], point[2] - earth[2]));
    assert.ok(Math.min(...moonOrbitDistances) > 0.0022 && Math.max(...moonOrbitDistances) < 0.0028, 'Moon orbit remains around Earth');

    // The J2000 ecliptic plane has been transformed into the Galactic frame,
    // so the Earth ellipse should be genuinely 3-D rather than an XY-only ring.
    const zValues = snapshot.Earth.orbit.map(point => point[2]);
    assert.ok(Math.max(...zValues) - Math.min(...zValues) > 0.5, 'ecliptic-to-Galactic plane transformation');
    assert.ok(Math.abs(norm(snapshot.Earth.p) - 1) < 0.03, 'Earth remains approximately 1 AU from the Sun');

    const later = solarSnapshot(jd + 100);
    assert.ok(Math.hypot(...later.Earth.p.map((value, i) => value - earth[i])) > 0.1, 'snapshot changes with Julian date');
    console.log('Passed zoom-orbits snapshot, Galactic transform, planetary ranges and lunar offset checks');
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
