// A small, dependency-free solar-system snapshot for the continuous zoom view.
//
// The planetary coefficients are the same JPL approximate J2000 ecliptic
// elements already used by sky-ephemeris.js (the 3000 BC–3000 AD set).  The
// output is rotated through J2000 equatorial coordinates with the same ICRS →
// Galactic matrix as NearbyScene.position in nearby-scene.js.  Therefore every
// vector is heliocentric, in AU, in the Galactic frame: X points to the
// Galactic centre, Y to Galactic longitude 90°, and Z to Galactic north.
//
// The Moon is intentionally an approximate Keplerian Earth-orbit.  Its
// distance, inclination, node and perigee precession are sufficient for a
// continuous visual zoom, but this is not a lunar numerical ephemeris.

const DEG = Math.PI / 180;
const J2000 = 2451545.0;
const OBLIQUITY_J2000 = 23.439291111 * DEG;
const ORBIT_SAMPLES = 128;

export const AU_KM = 149597870.7;
export const LY_AU = (299792.458 * 365.25 * 86400) / AU_KM;

// a0, adot, e0, edot, I0, Idot, L0, Ldot, varpi0, varpidot, node0, nodedot.
// Angles are degrees; rates are degrees per Julian century. The outer-planet
// b/c/s/f terms are the same long-period correction used by sky-ephemeris.js.
const ELEMENTS = {
    Mercury: {
        el: [0.38709843, 0, 0.20563661, 0.00002123, 7.00559432, -0.00590158, 252.25166724, 149472.67486623, 77.45771895, 0.15940013, 48.33961819, -0.12214182]
    },
    Venus: {
        el: [0.72332102, -0.00000026, 0.00676399, -0.00005107, 3.39777545, 0.00043494, 181.97970850, 58517.81560260, 131.76755713, 0.05679648, 76.67261496, -0.27274174]
    },
    Earth: {
        el: [1.00000018, -0.00000003, 0.01673163, -0.00003661, -0.00054346, -0.01337178, 100.46691572, 35999.37306329, 102.93005885, 0.31795260, -5.11260389, -0.24123856]
    },
    Mars: {
        el: [1.52371243, 0.00000097, 0.09336511, 0.00009149, 1.85181869, -0.00724757, -4.56813164, 19140.29934243, -23.91744784, 0.45223625, 49.71320984, -0.26852431]
    },
    Jupiter: {
        el: [5.20248019, -0.00002864, 0.04853590, 0.00018026, 1.29861416, -0.00322699, 34.33479152, 3034.90371757, 14.27495244, 0.18199196, 100.29282654, 0.13024619],
        extra: [-0.00012452, 0.06064060, -0.35635438, 38.35125000]
    },
    Saturn: {
        el: [9.54149883, -0.00003065, 0.05550825, -0.00032044, 2.49424102, 0.00451969, 50.07571329, 1222.11494724, 92.86136063, 0.54179478, 113.63998702, -0.25015002],
        extra: [0.00025899, -0.13434469, 0.87320147, 38.35125000]
    },
    Uranus: {
        el: [19.18797948, -0.00020455, 0.04685740, -0.00001550, 0.77298127, -0.00180155, 314.20276625, 428.49512595, 172.43404441, 0.09266985, 73.96250215, 0.05739699],
        extra: [0.00058331, -0.97731848, 0.17689245, 7.67025000]
    },
    Neptune: {
        el: [30.06952752, 0.00006447, 0.00895439, 0.00000818, 1.77005520, 0.00022400, 304.22289287, 218.46515314, 46.68158724, 0.01009938, 131.78635853, -0.00606302],
        extra: [-0.00041348, 0.68346318, -0.10162547, 7.67025000]
    }
};

const PLANETS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];

// The matrix is copied from NearbyScene.position. Its input is ICRS/J2000
// equatorial Cartesian coordinates and its output is Galactic Cartesian.
const GALACTIC_FROM_ICRS = [
    [-0.0548755604, -0.8734370902, -0.4838350155],
    [ 0.4941094279, -0.4448296300,  0.7469822445],
    [-0.8676661490, -0.1980763734,  0.4559837762]
];

function eclipticToGalactic(vector) {
    const [x, y, z] = vector;
    // J2000 ecliptic x is the ICRS x axis. Rotate the ecliptic y/z pair into
    // the equatorial frame before applying NearbyScene's Galactic matrix.
    const eqY = y * Math.cos(OBLIQUITY_J2000) - z * Math.sin(OBLIQUITY_J2000);
    const eqZ = y * Math.sin(OBLIQUITY_J2000) + z * Math.cos(OBLIQUITY_J2000);
    const m = GALACTIC_FROM_ICRS;
    return [
        m[0][0] * x + m[0][1] * eqY + m[0][2] * eqZ,
        m[1][0] * x + m[1][1] * eqY + m[1][2] * eqZ,
        m[2][0] * x + m[2][1] * eqY + m[2][2] * eqZ
    ];
}

function normalizeRadians(angle) {
    const tau = Math.PI * 2;
    return ((angle + Math.PI) % tau + tau) % tau - Math.PI;
}

function solveKepler(meanAnomaly, eccentricity) {
    let eccentricAnomaly = meanAnomaly;
    for (let i = 0; i < 12; i++) {
        const delta = (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly) /
            (1 - eccentricity * Math.cos(eccentricAnomaly));
        eccentricAnomaly -= delta;
        if (Math.abs(delta) < 1e-13) break;
    }
    return eccentricAnomaly;
}

function elementsAt(name, jd) {
    const spec = ELEMENTS[name];
    const t = (jd - J2000) / 36525;
    const [a0, adot, e0, edot, i0, idot, l0, ldot, p0, pdot, n0, ndot] = spec.el;
    const a = a0 + adot * t;
    const e = e0 + edot * t;
    const inclination = (i0 + idot * t) * DEG;
    const longitude = l0 + ldot * t;
    const perihelion = p0 + pdot * t;
    const node = n0 + ndot * t;
    let meanLongitude = longitude - perihelion;
    if (spec.extra) {
        const [b, c, s, f] = spec.extra;
        meanLongitude += b * t * t + c * Math.cos(f * t * DEG) + s * Math.sin(f * t * DEG);
    }
    const meanAnomaly = normalizeRadians(meanLongitude * DEG);
    return {
        a,
        e,
        inclination,
        node: node * DEG,
        argument: (perihelion - node) * DEG,
        eccentricAnomaly: solveKepler(meanAnomaly, e)
    };
}

function orbitalPoint(state, eccentricAnomaly) {
    const {a, e, inclination, node, argument} = state;
    const x = a * (Math.cos(eccentricAnomaly) - e);
    const y = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(eccentricAnomaly);
    const cw = Math.cos(argument), sw = Math.sin(argument);
    const co = Math.cos(node), so = Math.sin(node);
    const ci = Math.cos(inclination), si = Math.sin(inclination);
    const ecliptic = [
        (cw * co - sw * so * ci) * x + (-sw * co - cw * so * ci) * y,
        (cw * so + sw * co * ci) * x + (-sw * so + cw * co * ci) * y,
        sw * si * x + cw * si * y
    ];
    return eclipticToGalactic(ecliptic);
}

function samplePlanetOrbit(state) {
    const orbit = [];
    for (let i = 0; i <= ORBIT_SAMPLES; i++) {
        orbit.push(orbitalPoint(state, Math.PI * 2 * i / ORBIT_SAMPLES));
    }
    return orbit;
}

// Mean lunar elements sufficient for the requested Earth–Moon offset. The
// rates are per day and are derived from the same Meeus chapter 47 model used
// by sky-ephemeris.js; they are deliberately not presented as Horizons data.
const MOON = {
    a: 384400 / AU_KM,
    e: 0.0549,
    inclination: 5.145 * DEG,
    node: 125.04452 * DEG,
    nodeRate: -0.0529538083 * DEG,
    perigeeLongitude: 83.3532465 * DEG,
    perigeeRate: 0.11140353 * DEG,
    meanAnomaly: 134.9633964 * DEG,
    meanMotion: 13.0649929509 * DEG
};

function moonElementsAt(jd) {
    const days = jd - J2000;
    const node = MOON.node + MOON.nodeRate * days;
    const argument = MOON.perigeeLongitude + MOON.perigeeRate * days - node;
    const meanAnomaly = normalizeRadians(MOON.meanAnomaly + MOON.meanMotion * days);
    return {
        a: MOON.a,
        e: MOON.e,
        inclination: MOON.inclination,
        node,
        argument,
        eccentricAnomaly: solveKepler(meanAnomaly, MOON.e)
    };
}

function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sampleMoonOrbit(earth, state) {
    const orbit = [];
    for (let i = 0; i <= ORBIT_SAMPLES; i++) {
        orbit.push(add(earth, orbitalPoint(state, Math.PI * 2 * i / ORBIT_SAMPLES)));
    }
    return orbit;
}

function assertJulianDate(jd) {
    if (typeof jd !== 'number' || !Number.isFinite(jd)) {
        throw new TypeError('solarSnapshot(jd) expects a finite Julian date number');
    }
}

export function solarSnapshot(jd) {
    assertJulianDate(jd);
    const result = {Sun: {p: [0, 0, 0], orbit: [[0, 0, 0]]}};
    for (const name of PLANETS) {
        const state = elementsAt(name, jd);
        result[name] = {
            p: orbitalPoint(state, state.eccentricAnomaly),
            orbit: samplePlanetOrbit(state)
        };
    }

    const moonState = moonElementsAt(jd);
    const earth = result.Earth.p;
    const moonOffset = orbitalPoint(moonState, moonState.eccentricAnomaly);
    result.Moon = {
        p: add(earth, moonOffset),
        orbit: sampleMoonOrbit(earth, moonState)
    };
    const ordered = {};
    for (const name of ['Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']) {
        ordered[name] = result[name];
    }
    return ordered;
}
