// Shared photo-scanned ground for the walking expeditions (Moon, Mars, Venus, Mercury).
// Source: ambientCG "Ground054" (CC0). The colour map is desaturated so each world tints it;
// the normal and roughness maps give the soil real pits and grain under the sun.
(function (root) {
    function neutralMap(r, g, b) {
        const map = new THREE.DataTexture(new Uint8Array([r,g,b,255]), 1, 1, THREE.RGBAFormat);
        map.needsUpdate = true;
        return map;
    }
    function upgrade(material, repeats, tint, anisotropy, options = {}) {
        // Keep the expedition's generated sRGB soil while the scans download.
        // Neutral maps keep the shader variant stable even on a failed request.
        material.normalMap = neutralMap(128, 128, 255);
        material.roughnessMap = neutralMap(255, 255, 255);
        material.bumpMap = null;
        const loader = new THREE.TextureLoader();
        function load(slot, url) {
            loader.load(url, texture => {
                texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
                texture.repeat.set(repeats, repeats);
                texture.anisotropy = anisotropy || 1;
                if (slot === 'map') texture.encoding = THREE.sRGBEncoding;
                const previous = material[slot];
                material[slot] = texture;
                // The generated colour map is a private clone. The original
                // texture is still in use by the rocks and is left untouched.
                previous.dispose();
            });
        }
        load('map', 'textures/regolith_color.jpg');
        load('normalMap', 'textures/regolith_normal.jpg');
        load('roughnessMap', 'textures/regolith_roughness.jpg');
        // The scan already carries fine grain. Keep the normal response subtle
        // so close ground remains detailed without becoming noisy at the horizon.
        const normalScale = Number(options.normalScale);
        material.normalScale = new THREE.Vector2(
            Number.isFinite(normalScale) ? normalScale : 0.82,
            Number.isFinite(normalScale) ? normalScale : 0.82
        );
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
