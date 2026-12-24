// Shared photo-scanned ground for the walking expeditions (Moon, Mars, Venus, Mercury).
// Source: ambientCG "Ground054" (CC0). The colour map is desaturated so each world tints it;
// the normal and roughness maps give the soil real pits and grain under the sun.
(function (root) {
    let maps = null;
    function load(url, srgb) {
        const texture = new THREE.TextureLoader().load(url);
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        if (srgb) texture.encoding = THREE.sRGBEncoding;
        return texture;
    }
    function upgrade(material, repeats, tint, anisotropy, options = {}) {
        if (!maps) maps = { color: load('textures/regolith_color.jpg', true), normal: load('textures/regolith_normal.jpg'), rough: load('textures/regolith_roughness.jpg') };
        for (const texture of Object.values(maps)) {
            texture.repeat.set(repeats, repeats);
            texture.anisotropy = anisotropy || 1;
        }
        material.map = maps.color;
        material.normalMap = maps.normal;
        // The scan already carries fine grain. Keep the normal response subtle
        // so close ground remains detailed without becoming noisy at the horizon.
        const normalScale = Number(options.normalScale);
        material.normalScale = new THREE.Vector2(
            Number.isFinite(normalScale) ? normalScale : 0.82,
            Number.isFinite(normalScale) ? normalScale : 0.82
        );
        material.roughnessMap = maps.rough;
        material.bumpMap = null;
        material.color = new THREE.Color(tint);
        material.roughness = Number.isFinite(Number(options.roughness)) ? Number(options.roughness) : 1;
        material.needsUpdate = true;
    }
    // Budget scanned geometry by instances, not draw calls. Keep the total
    // population constant and leave hand-placed rocks to each expedition.
    function rockGroups(total, models, quality) {
        const groups = [];
        const scans = models?.length ? Math.min(total, quality === 'high' ? 96 : quality === 'balanced' ? 48 : 0) : 0;
        function partition(amount, variants, source) {
            for (let i = 0; i < variants; i++) {
                const count = Math.floor(amount / variants) + (i < amount % variants ? 1 : 0);
                if (count) groups.push({ model: source ? source[i] : null, proceduralGroup: i, count });
            }
        }
        if (scans) partition(scans, models.length, models);
        partition(total - scans, 4);
        return groups;
    }
    root.ExpeditionGround = Object.freeze({ upgrade, rockGroups });
}(typeof globalThis !== 'undefined' ? globalThis : this));
