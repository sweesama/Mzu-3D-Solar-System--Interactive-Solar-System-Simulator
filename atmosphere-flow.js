// Periodic noise for the two atmospheric flights. Pack independent low,
// medium and fine frequencies into one mipmapped map for oblique views.
window.CloudFlow = (() => {
    'use strict';
    function texture(seed) {
        let state = seed;
        const random = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) >>> 24;
        const size = 256;
        const bytes = new Uint8Array(size * size * 4);
        for (const [channel, count] of [8, 16, 48, 112].entries()) {
            const knots = Uint8Array.from({length: count * count}, random);
            for (let row = 0; row < size; row++) {
                const y = row * count / size;
                const a = Math.floor(y) * count, b = (a + count) % knots.length;
                let v = y - Math.floor(y);
                v *= v * (3 - 2 * v);
                for (let col = 0; col < size; col++) {
                    const x = col * count / size, i = Math.floor(x), j = (i + 1) % count;
                    let u = x - i;
                    u *= u * (3 - 2 * u);
                    const top = knots[a+i] + (knots[a+j] - knots[a+i]) * u;
                    const bottom = knots[b+i] + (knots[b+j] - knots[b+i]) * u;
                    bytes[(row * size + col) * 4 + channel] = top + (bottom - top) * v;
                }
            }
        }
        const map = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
        map.wrapS = map.wrapT = THREE.RepeatWrapping;
        map.magFilter = THREE.LinearFilter;
        map.minFilter = THREE.LinearMipmapLinearFilter;
        map.generateMipmaps = true;
        map.needsUpdate = true;
        return map;
    }

    // Deform the wind field in Cartesian coordinates so no seam passes
    // through the vortex. All layers share its centre in navigation space.
    const glsl = `
        uniform sampler2D flowMap;
        uniform vec2 stormCenter;
        uniform float stormRadius, flowTime;
        vec2 rotateFlow(vec2 p, float angle) {
            float s = sin(angle), c = cos(angle);
            return mat2(c, s, -s, c) * p;
        }
        vec3 wisps(vec2 p) {
            vec4 eddies = texture2D(flowMap, p);
            p += (eddies.rg - 0.5) * 0.092 + (eddies.ba - 0.5) * 0.012;
            vec4 billows = texture2D(flowMap, p * vec2(1.3, 3.2) + 0.32);
            p.y += (billows.r - 0.5) * 0.033;
            vec4 shear = texture2D(flowMap, p * vec2(2.8, 11.0));
            float ridge = dot(shear, vec4(0.40, 0.31, 0.19, 0.10));
            return vec3(dot(billows, vec4(0.36,0.32,0.22,0.10)), ridge, eddies.r);
        }
    `;
    return Object.freeze({texture, glsl});
})();
