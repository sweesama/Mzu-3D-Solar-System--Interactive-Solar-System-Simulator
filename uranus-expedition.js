(function (root) {
    // Ring-plane cruise: stations carry altitude y above the ring sheet (y = 0).
    const stations = Object.freeze([
        Object.freeze({ x: 0, z: 100, y: 130, yaw: 0.5, pitch: -0.05 }),    // 01 approach, high view of the thin rings facing Uranus
        Object.freeze({ x: 40, z: -410, y: 10, yaw: 0.35, pitch: -0.02 }),  // 02 inside the ε ring — the brightest band
        Object.freeze({ x: -50, z: -140, y: 6, yaw: -1.7, pitch: 0.02 })    // 03 in the dark gap between narrow rings
    ]);
    const discoveries = Object.freeze([
        Object.freeze({ id: 'approach', x: 0, z: 100, radius: 30, node: 1, markerHeight: 126, y: 126 }),
        Object.freeze({ id: 'epsilon', x: 40, z: -410, radius: 12, node: 4, markerHeight: 8, y: 9 }),
        Object.freeze({ id: 'gap', x: -50, z: -140, radius: 30, node: 7, markerHeight: 7, y: 6 }),
        Object.freeze({ id: 'shepherd', x: -160, z: 240, radius: 26, node: 3, markerHeight: 12, y: 10 }),
        Object.freeze({ id: 'tilt', x: 150, z: 60, radius: 24, node: 6, markerHeight: 16, y: 14 })
    ]);
    const nodes = Object.freeze([
        { x: 0, z: 100 }, { x: -30, z: 140 }, { x: -100, z: 190 }, { x: -160, z: 240 },
        { x: 40, z: -410 }, { x: 20, z: -250 }, { x: 150, z: 60 }, { x: -50, z: -140 }
    ].map(Object.freeze));
    const edges = Object.freeze([[0, 1], [1, 2], [2, 3], [0, 5], [5, 4], [0, 6], [5, 7]].map(Object.freeze));
    function segmentDistance(x, z, a, b) {
        const dx = b.x - a.x, dz = b.z - a.z;
        const length = dx * dx + dz * dz;
        const t = length ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
        return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    }
    function isOnRoute(position, margin = 1.5) {
        if (stations.some(s => Math.hypot(position.x - s.x, position.z - s.z) < 6 + margin)) return true;
        return edges.some(([from, to]) => segmentDistance(position.x, position.z, nodes[from], nodes[to]) <= margin);
    }
    function canDiscover(body, index) {
        const target = discoveries[index];
        return !!(body && target && Math.hypot(body.x - target.x, body.z - target.z) <= target.radius && Math.abs(body.y - target.y) <= 40);
    }
    function parseProgress(raw) {
        try {
            const list = JSON.parse(raw);
            return Array.isArray(list) ? discoveries.map(item => item.id).filter(id => list.includes(id)) : [];
        } catch (error) { return []; }
    }
    function recordDiscovery(found, body, index) {
        const target = discoveries[index];
        if (!target || found.includes(target.id) || !canDiscover(body, index)) return found;
        return found.concat(target.id);
    }
    function guidance(position, index) {
        // Flight has no ground obstacles. A direct bearing avoids turns back
        // toward distant graph nodes when the probe only needs to change layer.
        const target = discoveries[index];
        return {
            x: target.x, z: target.z, path: [position],
            distance: Math.hypot(target.x - position.x, target.z - position.z)
        };
    }
    root.UranusExpedition = Object.freeze({ STORAGE_KEY: 'mzu-uranus-rings-v1', stations, discoveries, nodes, edges, isOnRoute, canDiscover, parseProgress, recordDiscovery, guidance });
}(typeof globalThis !== 'undefined' ? globalThis : this));
