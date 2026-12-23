(function (root) {
    // Play units: canvas pixels and seconds. G and the Sun's mass are chosen so
    // orbits fit the view. They are not the SI gravitational constant or a solar mass.
    const G = 100;
    const SUN_MASS = 20000;
    const SOFTENING = 8;
    const DT = 1 / 120;

    // Acceleration on A from B is G * M_B * r / (r^2 + ε^2)^(3/2), the
    // Plummer-softened inverse-square law. ε keeps the force finite at overlap.
    function accelerations(bodies) {
        const ax = new Array(bodies.length).fill(0);
        const ay = new Array(bodies.length).fill(0);
        for (let i = 0; i < bodies.length; i++) {
            for (let j = i + 1; j < bodies.length; j++) {
                const dx = bodies[j].x - bodies[i].x;
                const dy = bodies[j].y - bodies[i].y;
                const softened = dx * dx + dy * dy + SOFTENING * SOFTENING;
                const inv = 1 / Math.sqrt(softened);
                const scale = G * inv * inv * inv;
                const pullI = scale * bodies[j].m;
                const pullJ = scale * bodies[i].m;
                ax[i] += pullI * dx;
                ay[i] += pullI * dy;
                ax[j] -= pullJ * dx;
                ay[j] -= pullJ * dy;
            }
        }
        return { ax: ax, ay: ay };
    }

    // Velocity Verlet with a fixed step. Callers should pass DT.
    function step(bodies, dt) {
        const before = accelerations(bodies);
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            body.x += body.vx * dt + 0.5 * before.ax[i] * dt * dt;
            body.y += body.vy * dt + 0.5 * before.ay[i] * dt * dt;
        }
        const after = accelerations(bodies);
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            body.vx += 0.5 * (before.ax[i] + after.ax[i]) * dt;
            body.vy += 0.5 * (before.ay[i] + after.ay[i]) * dt;
        }
        return bodies;
    }

    // Speed for a circular orbit at `distance` around a fixed mass `centralMass`.
    function circularSpeed(distance, centralMass) {
        return Math.sqrt(G * (centralMass == null ? SUN_MASS : centralMass) / distance);
    }

    // Speeds for the same softened Plummer potential used by accelerations.
    // circularSpeed remains the original unsoftened helper for saved systems
    // and older callers. New previews should use these two helpers instead.
    function circularOrbitSpeed(distance, centralMass, bodyMass) {
        const radius = Number(distance);
        const mass = Number(centralMass == null ? SUN_MASS : centralMass) + Number(bodyMass || 0);
        if (!(radius > 0) || !(mass > 0)) return 0;
        return Math.sqrt(G * mass * radius * radius /
            Math.pow(radius * radius + SOFTENING * SOFTENING, 1.5));
    }

    function escapeSpeed(distance, centralMass, bodyMass) {
        const radius = Number(distance);
        const mass = Number(centralMass == null ? SUN_MASS : centralMass) + Number(bodyMass || 0);
        if (!(radius > 0) || !(mass > 0)) return 0;
        return Math.sqrt(2 * G * mass /
            Math.sqrt(radius * radius + SOFTENING * SOFTENING));
    }

    // Instantaneous, primary-relative estimate for launch previews. An orbit
    // near circular requires low radial velocity as well as the right speed.
    function nearCircular(dx, dy, vx, vy, mass) {
        const r = Math.hypot(dx,dy);
        if (!(r > 0) || !(mass > 0)) return false;
        const scale = r * circularSpeed(r,mass);
        const radial = (dx*vx + dy*vy) / scale;
        const tangent = (dx*vy - dy*vx) / scale;
        return Math.hypot(tangent*tangent - 1, tangent*radial) < .14;
    }

    // Predict a newly launched body without changing the live simulation.
    // Returned points are relative to the primary star at each sample.
    // This matters for binary presets, where the primary itself moves.
    function predictOrbit(bodies, origin, vx, vy, mass, options) {
        const source = Array.isArray(bodies) ? bodies : [];
        const start = origin || {};
        const candidateMass = Number(mass);
        const candidate = Number.isFinite(candidateMass) && candidateMass > 0 ? candidateMass : 0;
        const sourceCount = source.length;
        const count = sourceCount + 1;
        const last = count - 1;
        const x = new Float64Array(count);
        const y = new Float64Array(count);
        const velX = new Float64Array(count);
        const velY = new Float64Array(count);
        const masses = new Float64Array(count);
        let ax = new Float64Array(count);
        let ay = new Float64Array(count);
        let nextAx = new Float64Array(count);
        let nextAy = new Float64Array(count);

        let primary = -1;
        let primaryMass = -Infinity;
        for (let i = 0; i < sourceCount; i++) {
            const body = source[i] || {};
            const bodyMass = Number(body.m);
            x[i] = Number.isFinite(Number(body.x)) ? Number(body.x) : 0;
            y[i] = Number.isFinite(Number(body.y)) ? Number(body.y) : 0;
            velX[i] = Number.isFinite(Number(body.vx)) ? Number(body.vx) : 0;
            velY[i] = Number.isFinite(Number(body.vy)) ? Number(body.vy) : 0;
            masses[i] = Number.isFinite(bodyMass) && bodyMass > 0 ? bodyMass : 0;
            if (body.sun === true && primary < 0) primary = i;
            if (primary < 0 && masses[i] > primaryMass) {
                primary = i;
                primaryMass = masses[i];
            }
        }
        x[last] = Number.isFinite(Number(start.x)) ? Number(start.x) : 0;
        y[last] = Number.isFinite(Number(start.y)) ? Number(start.y) : 0;
        velX[last] = Number.isFinite(Number(vx)) ? Number(vx) : 0;
        velY[last] = Number.isFinite(Number(vy)) ? Number(vy) : 0;
        masses[last] = candidate;
        if (primary < 0) primary = last;

        const calculateAccelerations = (targetX, targetY) => {
            targetX.fill(0);
            targetY.fill(0);
            for (let i = 0; i < count; i++) {
                for (let j = i + 1; j < count; j++) {
                    const dx = x[j] - x[i];
                    const dy = y[j] - y[i];
                    const softened = dx * dx + dy * dy + SOFTENING * SOFTENING;
                    const inverse = 1 / Math.sqrt(softened);
                    const scale = G * inverse * inverse * inverse;
                    const pullI = scale * masses[j];
                    const pullJ = scale * masses[i];
                    targetX[i] += pullI * dx;
                    targetY[i] += pullI * dy;
                    targetX[j] -= pullJ * dx;
                    targetY[j] -= pullJ * dy;
                }
            }
        };

        const initialDx = x[last] - x[primary];
        const initialDy = y[last] - y[primary];
        const initialVx = velX[last] - velX[primary];
        const initialVy = velY[last] - velY[primary];
        const radius = Math.hypot(initialDx, initialDy);
        const primaryTotalMass = masses[primary] + candidate;
        const effectiveRadius = Math.sqrt(radius * radius + SOFTENING * SOFTENING);
        const energy = radius > 0 && primaryTotalMass > 0
            ? 0.5 * (initialVx * initialVx + initialVy * initialVy) -
                G * primaryTotalMass / effectiveRadius
            : Infinity;
        const circularSpeedAtStart = circularOrbitSpeed(radius, masses[primary], candidate);
        const scale = radius * Math.max(circularSpeedAtStart, Number.EPSILON);
        const radial = scale ? (initialDx * initialVx + initialDy * initialVy) / scale : Infinity;
        const tangent = scale ? (initialDx * initialVy - initialDy * initialVx) / scale : 0;
        const nearCircularOrbit = radius > 0 &&
            Math.hypot(tangent * tangent - 1, tangent * radial) < .14;

        const settings = options || {};
        const duration = Number.isFinite(Number(settings.duration)) && Number(settings.duration) > 0
            ? Number(settings.duration) : DT * 330;
        const sampleEvery = Number.isFinite(Number(settings.sampleEvery)) && Number(settings.sampleEvery) > 0
            ? Math.max(1, Math.round(Number(settings.sampleEvery) / DT)) : 2;
        const maxSteps = Math.max(1, Math.ceil(duration / DT));
        const points = [{ x: initialDx, y: initialDy, t: 0 }];
        let plunges = radius < SOFTENING * 3;
        calculateAccelerations(ax, ay);
        for (let stepIndex = 1; stepIndex <= maxSteps; stepIndex++) {
            // Velocity Verlet, matching the live integrator and avoiding
            // allocations in the inner prediction loop.
            for (let i = 0; i < count; i++) {
                x[i] += velX[i] * DT + .5 * ax[i] * DT * DT;
                y[i] += velY[i] * DT + .5 * ay[i] * DT * DT;
            }
            calculateAccelerations(nextAx, nextAy);
            for (let i = 0; i < count; i++) {
                velX[i] += .5 * (ax[i] + nextAx[i]) * DT;
                velY[i] += .5 * (ay[i] + nextAy[i]) * DT;
            }
            const swapX = ax; ax = nextAx; nextAx = swapX;
            const swapY = ay; ay = nextAy; nextAy = swapY;
            const relativeX = x[last] - x[primary];
            const relativeY = y[last] - y[primary];
            if (Math.hypot(relativeX, relativeY) < SOFTENING * 3) plunges = true;
            if (stepIndex % sampleEvery === 0 || stepIndex === maxSteps) {
                points.push({ x: relativeX, y: relativeY, t: stepIndex * DT });
            }
        }
        const actualDuration = points[points.length - 1].t;
        let kind = 'elliptical';
        if (plunges) kind = 'plunge';
        else if (energy >= 0) kind = 'escape';
        else if (nearCircularOrbit) kind = 'circular';
        return {
            pts: points,
            kind: kind,
            speed: Math.hypot(initialVx, initialVy),
            duration: actualDuration,
            sampleEvery: sampleEvery * DT,
            primaryIndex: primary
        };
    }

    // Sun plus three light planets on approximate circles. Planet-planet pulls
    // and the Sun's own motion mean the paths are not exact circles.
    function createDemo() {
        const sun = { x: 0, y: 0, vx: 0, vy: 0, m: SUN_MASS };
        const specs = [
            { dist: 90, mass: 6, angle: 0.4 },
            { dist: 150, mass: 12, angle: 2.2 },
            { dist: 220, mass: 20, angle: 4.0 }
        ];
        const planets = specs.map(function (spec) {
            const speed = circularSpeed(spec.dist, SUN_MASS);
            return {
                x: Math.cos(spec.angle) * spec.dist,
                y: Math.sin(spec.angle) * spec.dist,
                vx: -Math.sin(spec.angle) * speed,
                vy: Math.cos(spec.angle) * speed,
                m: spec.mass
            };
        });
        return [sun].concat(planets);
    }

    root.GravitySandbox = Object.freeze({
        G: G,
        SUN_MASS: SUN_MASS,
        SOFTENING: SOFTENING,
        DT: DT,
        accelerations: accelerations,
        step: step,
        circularSpeed: circularSpeed,
        circularOrbitSpeed: circularOrbitSpeed,
        escapeSpeed: escapeSpeed,
        nearCircular: nearCircular,
        predictOrbit: predictOrbit,
        createDemo: createDemo
    });
}(typeof globalThis !== 'undefined' ? globalThis : this));
