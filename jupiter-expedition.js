(function (root) {
    // Stations carry an altitude (y): quick travel repositions the probe in 3D space.
    const stations = Object.freeze([
        Object.freeze({ x: 0, z: 6, y: 260, yaw: 0.89, pitch: -0.74 }),
        Object.freeze({ x: 60, z: 80, y: 150, yaw: 0.6, pitch: -0.05 }),
        Object.freeze({ x: -124, z: -44, y: 80, yaw: -1.9, pitch: -0.15 })
    ]);
    const discoveries = Object.freeze([
        Object.freeze({ id: 'veil', x: -18, z: -14, radius: 26, node: 1, markerHeight: 190, y: 190 }),
        Object.freeze({ id: 'crystal', x: 62, z: 84, radius: 8, node: 5, markerHeight: 30, y: 60 }),
        Object.freeze({ id: 'storm', x: -124, z: -44, radius: 26, node: 3, markerHeight: 10, y: 45 }),
        Object.freeze({ id: 'lightning', x: -95, z: 120, radius: 22, node: 7, markerHeight: -55, y: -60 }),
        Object.freeze({ id: 'abyss', x: 0, z: -160, radius: 30, node: 8, markerHeight: -140, y: -150 })
    ]);
    const nodes = Object.freeze([
        { x: 0, z: 6 }, { x: -14, z: -10 }, { x: -60, z: -20 }, { x: -124, z: -44 },
        { x: -30, z: 60 }, { x: 60, z: 80 }, { x: 30, z: 20 }, { x: -95, z: 120 },
        { x: 0, z: -160 }
    ].map(Object.freeze));
    const edges = Object.freeze([[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [0, 6], [6, 5], [4, 7], [1, 8]].map(Object.freeze));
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
        return !!(body && target && body.grounded && Math.hypot(body.x - target.x, body.z - target.z) <= target.radius && Math.abs(body.y - target.y) <= 42);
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
    root.JupiterExpedition = Object.freeze({ STORAGE_KEY: 'mzu-jupiter-descent-v1', stations, discoveries, nodes, edges, isOnRoute, canDiscover, parseProgress, recordDiscovery, guidance });
}(typeof globalThis !== 'undefined' ? globalThis : this));
