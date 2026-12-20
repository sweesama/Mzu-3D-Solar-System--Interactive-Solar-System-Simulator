(function (root) {
    'use strict';

    const LANDMARKS_PER_WORLD = 5;
    const worlds = Object.freeze([
        Object.freeze({ id: 'moon', key: 'mzu-moon-discoveries-v1', ids: Object.freeze(['crater', 'boulder', 'earth', 'station', 'shadow']) }),
        Object.freeze({ id: 'mars', key: 'mzu-mars-discoveries-v1', ids: Object.freeze(['strata', 'boulder', 'dunes', 'station', 'crater']) }),
        Object.freeze({ id: 'venus', key: 'mzu-venus-discoveries-v1', ids: Object.freeze(['slabs', 'boulder', 'channel', 'lander', 'dome']) }),
        Object.freeze({ id: 'mercury', key: 'mzu-mercury-discoveries-v1', ids: Object.freeze(['crater', 'boulder', 'beacon', 'hollows', 'scarp']) }),
        Object.freeze({ id: 'jupiter', key: 'mzu-jupiter-descent-v1', ids: Object.freeze(['veil', 'crystal', 'storm', 'lightning', 'abyss']) }),
        Object.freeze({ id: 'saturn', key: 'mzu-saturn-rings-v1', ids: Object.freeze(['approach', 'ice', 'division', 'moonlet', 'propeller']) }),
        Object.freeze({ id: 'uranus', key: 'mzu-uranus-rings-v1', ids: Object.freeze(['approach', 'epsilon', 'gap', 'shepherd', 'tilt']) }),
        Object.freeze({ id: 'neptune', key: 'mzu-neptune-storm-v1', ids: Object.freeze(['approach', 'cirrus', 'stormwall', 'shear', 'vortex']) })
    ]);
    const LAST_KEY = 'mzu-last-expedition-v1';
    function storageOrDefault(storage) {
        if (storage) return storage;
        try { return root.localStorage; } catch (error) { return null; }
    }
    function readProgress(world, storage) {
        const target = typeof world === 'string' ? worlds.find(item => item.id === world || item.key === world) : world;
        const store = storageOrDefault(storage);
        if (!target || !store) return 0;
        try {
            const value = JSON.parse(store.getItem(target.key));
            if (!Array.isArray(value)) return 0;
            const allowed = new Set(target.ids || []);
            return Math.min(LANDMARKS_PER_WORLD, new Set(value.filter(item => allowed.has(item))).size);
        } catch (error) { return 0; }
    }
    function snapshot(storage) {
        const entries = worlds.map(world => Object.freeze({ id: world.id, key: world.key, count: readProgress(world, storage) }));
        const total = entries.reduce((sum, entry) => sum + entry.count, 0);
        return Object.freeze({ worlds: Object.freeze(entries), total, totalLandmarks: worlds.length * LANDMARKS_PER_WORLD, completed: entries.filter(entry => entry.count >= LANDMARKS_PER_WORLD).length, worldCount: worlds.length });
    }
    function last(storage) {
        const store = storageOrDefault(storage);
        if (!store) return null;
        try { const value = JSON.parse(store.getItem(LAST_KEY)); return value && typeof value === 'object' ? value : null; } catch (error) { return null; }
    }
    root.SpacePassport = Object.freeze({ version: 1, landmarksPerWorld: LANDMARKS_PER_WORLD, worlds, lastKey: LAST_KEY, readProgress, snapshot, last });
}(typeof globalThis !== 'undefined' ? globalThis : this));
