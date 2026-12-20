(function (root) {
    'use strict';

    const MAX_PLANETS = 40;
    const SPEEDS = [0.5, 1, 2];
    const KINDS = ['rocky', 'giant', 'comet', 'star'];
    const SUN_MASS = root.GravitySandbox.SUN_MASS;

    // v2: count, speed index, selected kind, switches, zoom; then five doubles
    // and a kind/RGB word per body. Include the moving primary, even in binaries.
    const HEADER = 12;
    const STRIDE = 44;
    const FIELDS = ['x', 'y', 'vx', 'vy', 'm'];

    function encode({ bodies, speedIndex, selectedKind, running, trailsOn, autoOrbit, viewRadius }) {
        const bytes = new Uint8Array(HEADER + STRIDE * bodies.length);
        const view = new DataView(bytes.buffer);
        bytes[0] = bodies.length;
        bytes[1] = speedIndex;
        bytes[2] = KINDS.indexOf(selectedKind);
        bytes[3] = (running ? 1 : 0) | (trailsOn ? 2 : 0) | (autoOrbit ? 4 : 0);
        view.setFloat64(4, viewRadius);
        bodies.forEach((body, i) => {
            const offset = HEADER + STRIDE * i;
            FIELDS.forEach((key, j) => view.setFloat64(offset + j * 8, body[key]));
            const kind = i === 0 || body.isStar ? 'star' : body.ringed ? 'giant' : body.isComet ? 'comet' : 'rocky';
            const rgb = parseInt(body.color.slice(1), 16);
            view.setUint32(offset + 40, (KINDS.indexOf(kind) << 24) | rgb);
        });
        const base64 = btoa(String.fromCharCode(...bytes));
        return 'v2.' + base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function readSnapshot(raw) {
        if (!/^v2\.[\w-]+$/.test(raw)) return null;
        const binary = atob(raw.slice(3).replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
        const [count, speedIndex, selected, flags] = bytes;
        if (!count || count > MAX_PLANETS + 1 || bytes.length !== HEADER + STRIDE * count) return null;
        if (speedIndex >= SPEEDS.length || !KINDS[selected] || flags > 7) return null;
        const view = new DataView(bytes.buffer);
        const viewRadius = view.getFloat64(4);
        if (!(viewRadius >= 150 && viewRadius <= 760)) return null;
        const bodies = [];
        for (let i = 0; i < count; i++) {
            const offset = HEADER + STRIDE * i;
            const kind = KINDS[bytes[offset + 40]];
            if (!kind || (i === 0 && kind !== 'star')) return null;
            const rgb = view.getUint32(offset + 40) & 0xffffff;
            const body = {
                isStar: kind === 'star', ringed: kind === 'giant', isComet: kind === 'comet',
                color: '#' + rgb.toString(16).padStart(6, '0')
            };
            FIELDS.forEach((key, j) => { body[key] = view.getFloat64(offset + j * 8); });
            bodies.push(body);
        }
        return {
            bodies, speedIndex, selectedKind: KINDS[selected], viewRadius,
            running: Boolean(flags & 1), trailsOn: Boolean(flags & 2), autoOrbit: Boolean(flags & 4)
        };
    }

    // Original links stored only positions and velocities relative to the Sun.
    function readLegacy(raw) {
        const parts = raw.split(';');
        if (parts.length !== 2) return null;
        const bodies = [{ x: 0, y: 0, vx: 0, vy: 0, m: Number(parts[0]) * SUN_MASS }];
        for (const row of parts[1] ? parts[1].split('|') : []) {
            const [kind, ...numbers] = row.split(',');
            if (!/^[sgcr]$/.test(kind) || numbers.length !== 5 || numbers.includes('')) return null;
            const [x, y, vx, vy, m] = numbers.map(Number);
            bodies.push({
                x, y, vx, vy, m, isStar: kind === 's', ringed: kind === 'g', isComet: kind === 'c',
                color: { s: '#9ed0ff', g: '#e6c28b', c: '#8de2ff' }[kind]
            });
        }
        return { bodies, speedIndex: 1, selectedKind: 'rocky', viewRadius: 310, running: true, trailsOn: true, autoOrbit: false };
    }

    function decode(raw) {
        if (!raw || raw.length > 4096) return null;
        let state;
        try {
            state = raw.startsWith('v2.') ? readSnapshot(raw) : readLegacy(raw);
        } catch {
            return null;
        }
        if (!state || state.bodies.length > MAX_PLANETS + 1) return null;
        const factor = state.bodies[0].m / SUN_MASS;
        if (factor < 0.25 || factor > 3) return null;
        // Reject broken links as a whole, rather than silently dropping an orbit.
        for (const body of state.bodies) {
            if (!FIELDS.every(key => Number.isFinite(body[key]) && Math.abs(body[key]) <= 1e12)) return null;
            if (body.m <= 0 || body.m > 100000) return null;
        }
        return state;
    }

    root.GravitySandboxState = Object.freeze({ MAX_PLANETS, SPEEDS, encode, decode });
}(globalThis));
