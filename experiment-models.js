// Standalone numerical models, shared by the interactive lab and Node tests.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.ExperimentModels = api;
})(globalThis, () => {
    'use strict';
    const radians = Math.PI / 180;
    // Volumetric mean radius (km), equatorial gravity (m/s²), nominal orbit (AU).
    // JPL Planetary Physical Parameters and Approximate Positions, rounded.
    const bodies = {
        Mercury: [2439.4, 3.70, .3871, '水星', 'mercury.jpg'],
        Venus: [6051.8, 8.87, .7233, '金星', 'venus_atmosphere.jpg'],
        Earth: [6371, 9.8, 1, '地球', 'earth_daymap.jpg'],
        Moon: [1737.4, 1.62, null, '月球', 'moon.webp'],
        Mars: [3389.5, 3.71, 1.5237, '火星', 'mars.jpg'],
        Jupiter: [69911, 24.79, 5.2025, '木星', 'jupiter.jpg'],
        Saturn: [58232, 10.44, 9.5415, '土星', 'saturn.jpg'],
        Uranus: [25362, 8.87, 19.188, '天王星', 'uranus.jpg'],
        Neptune: [24622, 11.15, 30.0695, '海王星', 'neptune.jpg']
    };
    function jump(earthHeight, name) {
        const g = bodies[name][1];
        const v = Math.sqrt(2 * bodies.Earth[1] * earthHeight);
        return { height: v * v / (2*g), duration: 2*v/g,
            at: t => Math.max(0, v * t - .5 * g * t * t) };
    }
    function light(name) {
        const km = bodies[name][2] * 149597870.7;
        return { km, seconds: km / 299792.458 };
    }
    function volume(a, b) {
        const ratio = bodies[a][0] / bodies[b][0];
        return { ratio, volumes: ratio ** 3 };
    }
    // A planet starts at 1 AU with its original circular velocity. The new
    // specific energy in units of GM_sun/AU is 1/2 - mass. Integrate using
    // kick-drift-kick in years and AU, with a fixed step independent of FPS.
    function massChange(mass) {
        const period = mass > .5 ? mass / (2 * mass - 1) ** 1.5 : Infinity;
        const span = Math.min(2, period), dt = span / 2400;
        const mu = 4 * Math.PI * Math.PI * mass;
        const points = [[1, 0]];
        let x = 1, y = 0, vx = 0, vy = 2 * Math.PI;
        function kick() {
            const k = -.5 * dt * mu / (x * x + y * y) ** 1.5;
            vx += x * k;
            vy += y * k;
        }
        for (let i = 1; i <= 2400; i++) {
            kick();
            x += vx * dt;
            y += vy * dt;
            kick();
            if (i % 4 === 0) points.push([x, y]);
        }
        return { period, span, points };
    }
    // Schematic cross sections. The umbra narrows linearly, the penumbra
    // expands. Classify the receiver by its intersection with each cone.
    function eclipse(kind, offset, angle = 0) {
        const solar = kind === 'solar';
        const source = { x: 74, y: 160, r: 55 };
        const earth = { x: solar ? 530 : 374, y: 160, r: 42 };
        const moon = { x: solar ? 394 : 510, y: 160 + offset, r: 18 };
        const caster = solar ? moon : earth;
        const target = solar ? earth : moon;
        const k = (target.x - caster.x) / (caster.x - source.x);
        const umbra = caster.r - (source.r - caster.r) * k;
        const penumbra = caster.r + (source.r + caster.r) * k;
        const center = caster.y + k * (caster.y - source.y);
        const miss = Math.abs(target.y - center);
        const state = miss >= penumbra + target.r ? 'clear' :
            solar ? (miss < umbra + target.r ? 'solar' : 'partialSun') :
            miss + target.r <= umbra ? 'lunar' : miss < umbra + target.r ? 'partialMoon' : 'penumbral';
        // Project the source disk onto the caster plane from the chosen point
        // on the receiver cross-section. Local and global coverage may differ.
        const observerY = target.y - target.r * Math.sin(angle * radians);
        const fraction = (target.x - caster.x) / (target.x - source.x);
        const sunSize = source.r * fraction;
        const shift = (caster.y - (observerY + fraction*(source.y-observerY))) / sunSize;
        const size = caster.r / sunSize;
        const view = Math.abs(shift) + 1 <= size ? 'covered' : Math.abs(shift) < size + 1 ? 'part' : 'visible';
        return { earth, moon, source, caster, target, umbra, penumbra, center, state, observerY, shift, size, view };
    }
    // Circular year with 0° at the March equinox. Geometric daylight, no
    // refraction, terrain or finite solar disk. Latitude is bounded to ±89°.
    function season(tilt, longitude, latitude) {
        const dec = Math.asin(Math.sin(tilt*radians) * Math.sin(longitude*radians));
        const c = -Math.tan(latitude*radians) * Math.tan(dec);
        return { declination: dec/radians, daylight: 24 * Math.acos(Math.max(-1, Math.min(c, 1))) / Math.PI };
    }
    return { bodies, jump, light, volume, massChange, eclipse, season };
});
