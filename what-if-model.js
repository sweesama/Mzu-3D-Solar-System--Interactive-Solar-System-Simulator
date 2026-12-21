(function (root, factory) {
    'use strict';
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.WhatIfModel = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // Two-dimensional teaching models. Distance is AU and time is days. Mass is
    // solar masses. The integrator is a fixed-step velocity-Verlet scheme so a
    // canvas can replay a result bit-for-bit without depending on frame rate.
    const DAY = 365.25;
    const AU_KM = 149597870.7;
    const MU_SUN = 4 * Math.PI * Math.PI / (DAY * DAY);
    const LIGHT_MINUTES = 8.316746;
    const LIGHT_DELAY_DAYS = LIGHT_MINUTES / (24 * 60);
    const MOON_A_DISTANCE = 384400 / AU_KM;
    // The lower 450,000–550,000 km band contains close resonant encounters in
    // this deliberately equal-mass two-moon teaching setup. Keep the public
    // slider in the stable 550,000–895,000 km range instead of drawing an
    // unphysical escape caused by a near collision.
    const MOON_B_MIN_DISTANCE = 550000 / AU_KM;
    const MOON_B_MAX_DISTANCE = 895000 / AU_KM;
    const MOON_B_STEP = 5000 / AU_KM;
    const TWO_PI = Math.PI * 2;
    const EPS_DISTANCE = 1e-12;
    const EPS_MU = 1e-30;
    const MAX_PRECOMPUTED_STEPS = 100000;

    const SCENARIOS = Object.freeze({
        'sun-vanishes': Object.freeze({
            title: 'If the Sun vanished',
            parameter: 'delayScale', min: .5, max: 1.5, defaultValue: 1, parameterStep: .05,
            durationDays: 365, stepDays: .25,
            projection: Object.freeze({ center: [0, 0], scale: 185, trailScale: 1 }),
            teaching: 'A hypothetical experiment. The Sun disappears at the origin; Earth follows its existing tangent velocity after the change reaches Earth. Light and gravity are represented as the same teaching delay of about 8.3 minutes.',
            sourceNote: 'The 8.3-minute value is the light-travel time from the Sun to Earth. This model does not predict a real physical way to remove the Sun.'
        }),
        'two-moons': Object.freeze({
            title: 'Earth with two moons',
            parameter: 'moonBDistance', min: MOON_B_MIN_DISTANCE, max: MOON_B_MAX_DISTANCE, defaultValue: MOON_A_DISTANCE * 1.55,
            parameterUnit: 'AU', parameterDisplayUnit: 'km', parameterStep: MOON_B_STEP,
            durationDays: 120, stepDays: .005,
            projection: Object.freeze({ center: [0, 0], scale: 52000, trailScale: 1 }),
            teaching: 'A hypothetical Earth-centred system with two equal-mass moons. The second moon starts on the opposite side with the circular speed for its chosen orbital radius. Mutual gravity is included, so the orbits can drift and exchange energy.',
            sourceNote: 'The reference Moon distance is about 384,400 km. The second-moon slider starts at 550,000 km because the equal-mass 450,000–550,000 km band has close encounters within 90 days. This is an illustrative restricted system, not a long-term stability forecast.'
        }),
        'jupiter-star': Object.freeze({
            title: 'If Jupiter were replaced by a star',
            parameter: 'starMass', min: .08, max: .12, defaultValue: .08, parameterStep: .001,
            durationDays: 365 * 3, stepDays: .5,
            projection: Object.freeze({ center: [0, 0], scale: 155, trailScale: 1 }),
            teaching: 'A hypothetical replacement, with a low-mass red dwarf placed where Jupiter orbits. Jupiter cannot simply ignite by being heated; the scenario changes its mass and nature by assumption.',
            sourceNote: 'The minimum hydrogen-burning mass is commonly placed near 0.075–0.08 solar masses, but this visualization uses a rounded adjustable teaching range.'
        }),
        'sun-mass': Object.freeze({
            title: 'Change the Sun’s mass',
            parameter: 'sunMass', min: .25, max: 3, defaultValue: 1, parameterStep: .05,
            durationDays: 365 * 2, stepDays: .25,
            projection: Object.freeze({ center: [0, 0], scale: 185, trailScale: 1 }),
            teaching: 'Earth keeps its original circular speed while the Sun’s mass changes. Lower mass makes the orbit wider or unbound; higher mass makes the orbit smaller and faster.',
            sourceNote: 'The escape-speed threshold is v_escape = sqrt(2GM/r). At one AU, Earth’s circular speed becomes escape speed when the central mass is about 0.5 solar masses.'
        })
    });

    function finite(value, fallback) { return Number.isFinite(Number(value)) ? Number(value) : fallback; }
    function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
    function timeValue(value, duration) {
        const number = Number(value);
        if (Number.isNaN(number)) return 0;
        if (number === Infinity) return duration;
        if (number === -Infinity) return 0;
        return clamp(number, 0, duration);
    }
    function copy(value) { return JSON.parse(JSON.stringify(value)); }
    function vec(x = 0, y = 0) { return { x, y }; }

    function circularSpeed(mu, radius) { return Math.sqrt(Math.max(0, mu / Math.max(EPS_DISTANCE, radius))); }
    function body(id, mass, x, y, vx, vy, color) {
        return { id, mass, position: vec(x, y), velocity: vec(vx, vy), color };
    }
    function cloneBodies(bodies) {
        return bodies.map(item => ({ ...item, position: { ...item.position }, velocity: { ...item.velocity } }));
    }
    function makeInitial(id, parameter, includeSecondMoon = true) {
        if (id === 'sun-vanishes' || id === 'sun-mass') {
            const mass = id === 'sun-mass' ? parameter : 1;
            // The mass experiment deliberately keeps Earth's original circular
            // speed, so the low-mass case can cross the escape threshold.
            const speed = circularSpeed(MU_SUN * (id === 'sun-mass' ? 1 : mass), 1);
            return [body('sun', mass, 0, 0, 0, 0, '#ffcc5c'), body('earth', 3.003e-6, 1, 0, 0, speed, '#58a6ff')];
        }
        if (id === 'two-moons') {
            const earthMass = 3.003e-6;
            const moonMass = 3.694e-8;
            const radius = MOON_A_DISTANCE;
            const speed = circularSpeed(MU_SUN * earthMass, radius);
            const second = parameter;
            const secondSpeed = circularSpeed(MU_SUN * earthMass, second);
            const result = [
                body('earth', earthMass, 0, 0, 0, 0, '#4fa7ff'),
                body('moon-a', moonMass, radius, 0, 0, speed, '#e7e9ee')
            ];
            if (includeSecondMoon) result.push(body('moon-b', moonMass, -second, 0, 0, -secondSpeed, '#d4d7df'));
            return result;
        }
        if (id === 'jupiter-star') {
            const starMass = parameter;
            const jupiterRadius = 5.2025;
            const earthSpeed = circularSpeed(MU_SUN, 1);
            const starSpeed = circularSpeed(MU_SUN, jupiterRadius);
            return [
                body('sun', 1, 0, 0, 0, 0, '#ffcc5c'),
                body('earth', 3.003e-6, 1, 0, 0, earthSpeed, '#58a6ff'),
                body('jupiter-star', starMass, jupiterRadius, 0, 0, starSpeed, '#e58b54')
            ];
        }
        throw new RangeError('Unknown What If scenario: ' + id);
    }

    function acceleration(bodies, index, mode) {
        const current = bodies[index];
        if (mode === 'sun-mass' && current.id === 'sun') return vec();
        const out = vec();
        for (let i = 0; i < bodies.length; i++) {
            if (i === index) continue;
            const other = bodies[i];
            const dx = other.position.x - current.position.x;
            const dy = other.position.y - current.position.y;
            const r2 = Math.max(EPS_DISTANCE, dx * dx + dy * dy);
            const inv = 1 / Math.sqrt(r2 * r2 * r2);
            const mu = MU_SUN * other.mass;
            out.x += dx * mu * inv;
            out.y += dy * mu * inv;
        }
        return out;
    }

    function integrate(initial, id, duration, dt, maxFrames) {
        const count = Math.min(MAX_PRECOMPUTED_STEPS, Math.max(1, Math.ceil(duration / dt)));
        const frameLimit = maxFrames !== null && Number.isFinite(Number(maxFrames)) ? Math.max(2, Math.min(count + 1, Math.floor(Number(maxFrames)))) : count + 1;
        const points = [];
        const bodies = cloneBodies(initial);
        function frame(time) {
            return { time, bodies: bodies.map(item => ({ id: item.id, mass: item.mass, color: item.color, position: { ...item.position }, velocity: { ...item.velocity } })) };
        }
        points.push(frame(0));
        let sampleIndex = 1;
        let nextTarget = frameLimit < count + 1 ? Math.round(sampleIndex * count / (frameLimit - 1)) : null;
        let time = 0;
        let first = bodies.map((_, index) => acceleration(bodies, index, id));
        for (let step = 0; step < count; step++) {
            const h = Math.min(dt, duration - time);
            if (h <= 0) break;
            for (let index = 0; index < bodies.length; index++) {
                bodies[index].position.x += bodies[index].velocity.x * h + .5 * first[index].x * h * h;
                bodies[index].position.y += bodies[index].velocity.y * h + .5 * first[index].y * h * h;
            }
            const second = bodies.map((_, index) => acceleration(bodies, index, id));
            for (let index = 0; index < bodies.length; index++) {
                bodies[index].velocity.x += .5 * (first[index].x + second[index].x) * h;
                bodies[index].velocity.y += .5 * (first[index].y + second[index].y) * h;
            }
            first = second;
            time = Math.min(duration, time + h);
            const index = step + 1;
            if (frameLimit === count + 1 || index === count || index >= nextTarget) {
                points.push(frame(time));
                if (frameLimit < count + 1) {
                    while (sampleIndex < frameLimit - 1 && nextTarget <= index) {
                        sampleIndex += 1;
                        nextTarget = Math.round(sampleIndex * count / (frameLimit - 1));
                    }
                }
            }
        }
        if (points.length) points[points.length - 1].time = duration;
        return points;
    }

    // The Sun-vanishing scene has an exact two-piece solution. Before the
    // signal arrives, Earth is on its original circular orbit. At the exact
    // arrival time its position and tangent velocity are captured, after which
    // it follows a straight line. This avoids hiding an 8.3-minute transition
    // inside a quarter-day numerical step.
    function sunVanishFrame(time, delayScale, original = false) {
        const delay = LIGHT_DELAY_DAYS * delayScale;
        const meanMotion = Math.sqrt(MU_SUN);
        const angle = meanMotion * time;
        const eventAngle = meanMotion * delay;
        const eventPosition = { x: Math.cos(eventAngle), y: Math.sin(eventAngle) };
        const eventVelocity = { x: -meanMotion * Math.sin(eventAngle), y: meanMotion * Math.cos(eventAngle) };
        let position;
        if (original || time <= delay) position = { x: Math.cos(angle), y: Math.sin(angle) };
        else position = { x: eventPosition.x + eventVelocity.x * (time - delay), y: eventPosition.y + eventVelocity.y * (time - delay) };
        const active = original || time < delay;
        const acceleration = active ? { x: -MU_SUN * position.x, y: -MU_SUN * position.y } : { x: 0, y: 0 };
        return {
            time,
            bodies: [
                { id: 'sun', mass: 1, color: '#ffcc5c', position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 }, active: original, sourceVisible: original || time === 0, gravityActive: active },
                { id: 'earth', mass: 3.003e-6, color: '#58a6ff', position, velocity: active ? { x: -meanMotion * Math.sin(angle), y: meanMotion * Math.cos(angle) } : eventVelocity, acceleration, gravityActive: active }
            ]
        };
    }
    function integrateSunVanish(duration, dt, delayScale, maxFrames) {
        const count = Math.min(MAX_PRECOMPUTED_STEPS, Math.max(1, Math.ceil(duration / dt)));
        const frameLimit = maxFrames !== null && Number.isFinite(Number(maxFrames)) ? Math.max(2, Math.min(count + 1, Math.floor(Number(maxFrames)))) : count + 1;
        const step = duration / count;
        const points = [];
        for (let output = 0; output < frameLimit; output++) {
            const index = frameLimit === count + 1 ? output : Math.round(output * count / (frameLimit - 1));
            points.push(sunVanishFrame(index === count ? duration : Math.min(duration, index * step), delayScale));
        }
        return points;
    }

    function interpolate(a, b, ratio) {
        return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
    }
    function interpolateFrame(points, time) {
        if (time <= points[0].time) return copy(points[0]);
        if (time >= points[points.length - 1].time) return copy(points[points.length - 1]);
        let low = 0, high = points.length - 1;
        while (low + 1 < high) {
            const middle = (low + high) >> 1;
            if (points[middle].time <= time) low = middle; else high = middle;
        }
        const a = points[low], b = points[high];
        const ratio = (time - a.time) / Math.max(EPS_DISTANCE, b.time - a.time);
        return { time, bodies: a.bodies.map((item, index) => ({
            id: item.id, mass: item.mass, color: item.color,
            position: interpolate(item.position, b.bodies[index].position, ratio),
            velocity: interpolate(item.velocity, b.bodies[index].velocity, ratio)
        })) };
    }

    function orbitMetrics(frame, centralId = 'sun', bodyId = 'earth') {
        const central = frame.bodies.find(item => item.id === centralId);
        const target = frame.bodies.find(item => item.id === bodyId);
        if (!central || !target) return { radius: null, speed: null, energy: null, eccentricity: null, bound: null, escapeSpeed: null };
        const r = Math.hypot(target.position.x - central.position.x, target.position.y - central.position.y);
        const velocity = Math.hypot(target.velocity.x - central.velocity.x, target.velocity.y - central.velocity.y);
        const mu = Math.max(0, MU_SUN * finite(central.mass, 0));
        const radius = Math.max(EPS_DISTANCE, r);
        const energy = velocity * velocity / 2 - (central.gravityActive === false ? 0 : mu / radius);
        const angular = (target.position.x - central.position.x) * (target.velocity.y - central.velocity.y) - (target.position.y - central.position.y) * (target.velocity.x - central.velocity.x);
        const hasGravity = mu > EPS_MU && central.gravityActive !== false;
        const eccentricity = hasGravity ? Math.sqrt(Math.max(0, 1 + 2 * energy * angular * angular / (mu * mu))) : null;
        return { radius: r, speed: velocity, energy, eccentricity, bound: hasGravity && energy < 0, escapeSpeed: hasGravity ? Math.sqrt(2 * mu / radius) : 0, gravityActive: hasGravity, centralAcceleration: hasGravity ? mu / (radius * radius) : 0 };
    }

    function create(id = 'sun-mass', options = {}) {
        if (!SCENARIOS[id]) throw new RangeError('Unknown What If scenario: ' + id);
        options = options && typeof options === 'object' ? options : {};
        const definition = SCENARIOS[id];
        const value = clamp(finite(options.parameter, definition.defaultValue), definition.min, definition.max);
        const durationDays = clamp(finite(options.durationDays, definition.durationDays), .01, Math.max(definition.durationDays * 4, 365));
        const requestedStepDays = clamp(finite(options.stepDays, definition.stepDays), .001, 2);
        const stepDays = id === 'two-moons'
            ? Math.min(.005, Math.max(requestedStepDays, durationDays / MAX_PRECOMPUTED_STEPS))
            : Math.max(requestedStepDays, durationDays / MAX_PRECOMPUTED_STEPS);
        const maxFrames = options.maxFrames != null && Number.isFinite(Number(options.maxFrames))
            ? Math.max(2, Math.min(MAX_PRECOMPUTED_STEPS + 1, Math.floor(Number(options.maxFrames))))
            : null;
        const initial = makeInitial(id, value);
        const referenceInitial = id === 'sun-vanishes' ? makeInitial('sun-mass', 1) :
            id === 'two-moons' ? makeInitial(id, definition.defaultValue, false) :
            id === 'jupiter-star' ? makeInitial(id, 0.0009543) : makeInitial(id, 1);
        const points = id === 'sun-vanishes' ? integrateSunVanish(durationDays, stepDays, value, maxFrames) : integrate(initial, id, durationDays, stepDays, maxFrames);
        const reference = id === 'sun-vanishes' ? null : integrate(referenceInitial, id, durationDays, stepDays, maxFrames);
        let time = 0;
        let playing = false;
        const currentState = at => id === 'sun-vanishes' ? sunVanishFrame(timeValue(at, durationDays), value) : interpolateFrame(points, timeValue(at, durationDays));
        const api = {
            id,
            definition: copy(definition),
            parameter: value,
            durationDays,
            stepDays,
            maxFrames,
            signalDelayDays: id === 'sun-vanishes' ? LIGHT_DELAY_DAYS * value : 0,
            get time() { return time; },
            get playing() { return playing; },
            state(at = time) { return currentState(at); },
            reference(at = time) {
                const when = timeValue(at, durationDays);
                return reference ? interpolateFrame(reference, when) : sunVanishFrame(when, value, true);
            },
            trajectory(bodyId, options = {}) {
                options = options && typeof options === 'object' ? options : {};
                const source = options.reference && reference ? reference : points;
                const limit = Number.isFinite(Number(options.maxPoints)) ? Math.max(2, Math.floor(Number(options.maxPoints))) : source.length;
                const frames = limit >= source.length ? source : Array.from({ length: limit }, (_, index) => source[Math.round(index * (source.length - 1) / (limit - 1))]);
                return frames.map(frame => {
                    const { time } = frame;
                    if (options.reference && !reference) frame = sunVanishFrame(time, value, true);
                    const item = frame.bodies.find(b => b.id === bodyId);
                    return item && { time, x: item.position.x, y: item.position.y };
                }).filter(Boolean);
            },
            project(at = time, projection = {}) {
                const state = currentState(at);
                const preset = { ...definition.projection, ...projection };
                const width = Math.max(1, finite(preset.width, 800));
                const height = Math.max(1, finite(preset.height, 500));
                const center = preset.center || [0, 0];
                const scaleValue = finite(preset.scale, 185);
                return { width, height, points: state.bodies.map(item => ({ id: item.id, x: width / 2 + (item.position.x - center[0]) * scaleValue, y: height / 2 - (item.position.y - center[1]) * scaleValue, color: item.color })) };
            },
            metrics(at = time) {
                const state = currentState(at);
                if (id === 'two-moons') return { moonA: orbitMetrics(state, 'earth', 'moon-a'), moonB: orbitMetrics(state, 'earth', 'moon-b') };
                return orbitMetrics(state, 'sun', 'earth');
            },
            setTime(at) { time = timeValue(at, durationDays); return api.state(); },
            step(delta = stepDays) { time = clamp(time + Math.max(0, finite(delta, stepDays)), 0, durationDays); return api.state(); },
            play() { playing = true; return api.state(); },
            pause() { playing = false; return api.state(); },
            reset() { time = 0; playing = false; return api.state(); },
            setParameter(next) {
                const freshOptions = { parameter: next, durationDays, stepDays };
                if (maxFrames !== null) freshOptions.maxFrames = maxFrames;
                const fresh = create(id, freshOptions);
                fresh.setTime(time);
                return fresh;
            },
            toJSON() { return { id, parameter: value, durationDays, stepDays, maxFrames, time }; }
        };
        return Object.freeze(api);
    }

    return Object.freeze({ AU_KM, DAY, LIGHT_MINUTES, LIGHT_DELAY_DAYS, MU_SUN, SCENARIOS, create, orbitMetrics });
}));
