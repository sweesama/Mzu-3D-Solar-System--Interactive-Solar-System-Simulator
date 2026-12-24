// High-detail specimen ice for the four atmospheric and ring expeditions.
// The distant fields intentionally keep their small procedural geometry. This
// module is reserved for the one discovery object that the player can approach
// at close range.
(function (root) {
    'use strict';
    if (!root.THREE) return;

    const palettes = Object.freeze({
        jupiter: { base: [0.27, 0.255, 0.24], crack: [0.16, 0.055, 0.018], scale: 3.7, roughness: 0.68 },
        saturn: { base: [0.23, 0.27, 0.30], crack: [0.075, 0.12, 0.16], scale: 4.2, roughness: 0.6 },
        uranus: { base: [0.105, 0.19, 0.21], crack: [0.018, 0.045, 0.055], scale: 4.8, roughness: 0.78 },
        neptune: { base: [0.17, 0.28, 0.43], crack: [0.018, 0.065, 0.13], scale: 4.4, roughness: 0.56 }
    });

    function random(seed) {
        let state = seed | 0;
        return () => {
            state = Math.imul(state ^ state >>> 15, 1 | state) + 0x6D2B79F5 | 0;
            let value = Math.imul(state ^ state >>> 7, 61 | state) ^ state;
            return ((value ^ value >>> 14) >>> 0) / 4294967296;
        };
    }

    function materialFor(world, palette) {
        const material = new root.THREE.MeshStandardMaterial({
            color: 0xffffff,
            vertexColors: true,
            roughness: palette.roughness,
            metalness: world === 'jupiter' ? 0.02 : 0.04,
            flatShading: false
        });
        material.onBeforeCompile = shader => {
            shader.vertexShader = 'varying vec3 vExpeditionIcePosition;\n' + shader.vertexShader
                .replace('#include <begin_vertex>', '#include <begin_vertex>\n    vExpeditionIcePosition = transformed;');
            shader.fragmentShader = `varying vec3 vExpeditionIcePosition;
            float expeditionIceHash(vec3 p) {
                return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
            }
            float expeditionIceNoise(vec3 p) {
                vec3 i = floor(p), f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                float n000 = expeditionIceHash(i + vec3(0.0, 0.0, 0.0));
                float n100 = expeditionIceHash(i + vec3(1.0, 0.0, 0.0));
                float n010 = expeditionIceHash(i + vec3(0.0, 1.0, 0.0));
                float n110 = expeditionIceHash(i + vec3(1.0, 1.0, 0.0));
                float n001 = expeditionIceHash(i + vec3(0.0, 0.0, 1.0));
                float n101 = expeditionIceHash(i + vec3(1.0, 0.0, 1.0));
                float n011 = expeditionIceHash(i + vec3(0.0, 1.0, 1.0));
                float n111 = expeditionIceHash(i + vec3(1.0, 1.0, 1.0));
                float nx00 = mix(n000, n100, f.x), nx10 = mix(n010, n110, f.x);
                float nx01 = mix(n001, n101, f.x), nx11 = mix(n011, n111, f.x);
                return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
            }
` + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
                vec3 icePoint = vExpeditionIcePosition * ${palette.scale.toFixed(2)};
                float seamX = abs(fract(icePoint.x + icePoint.y * 0.31 + expeditionIceNoise(icePoint * 0.58)) - 0.5);
                float seamY = abs(fract(icePoint.z - icePoint.x * 0.23 + expeditionIceNoise(icePoint.yzx * 0.63)) - 0.5);
                float seamZ = abs(fract(icePoint.y + icePoint.z * 0.27 + expeditionIceNoise(icePoint.zxy * 0.51)) - 0.5);
                float seam = min(seamX, min(seamY, seamZ));
                float crack = (1.0 - smoothstep(0.0, 0.027, seam));
                crack *= smoothstep(0.28, 0.78, expeditionIceNoise(vExpeditionIcePosition * 3.4 + 4.0));
                crack *= 0.46 + 0.54 * smoothstep(0.18, 0.9, abs(dot(normalize(vNormal), vec3(0.2, 0.9, 0.3))));
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${palette.crack.join(',')}), crack * 0.62);
                diffuseColor.rgb *= 0.90 + 0.10 * expeditionIceNoise(vExpeditionIcePosition * 5.7 - 2.0);
            `);
        };
        material.customProgramCacheKey = () => world;
        return material;
    }

    function createFeatured({ world = 'saturn', seed = 77 } = {}) {
        const palette = palettes[world] || palettes.saturn;
        const geometry = new root.THREE.IcosahedronGeometry(1, 7);
        const position = geometry.attributes.position;
        const colors = new Float32Array(position.count * 3);
        const phase = random(seed + world.length * 97)() * Math.PI;
        // Adjacent triangles duplicate vertices in IcosahedronGeometry.
        // Deform coincident corners identically so there are no open seams.
        for (let i = 0; i < position.count; i++) {
            const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
            const length = Math.max(0.001, Math.hypot(x, y, z));
            const nx = x / length, ny = y / length, nz = z / length;
            const low = 0.96 + 0.086 * Math.cos(3*nx + 4*ny - 2*nz + phase)
                + 0.051 * Math.sin(7*ny + 5*nz + phase) + 0.027 * Math.cos(16*nx - 9*nz);
            const facet = 1 + 0.033 * Math.sin((nx * 4.7 + ny * 2.1 + nz * 3.3) * Math.PI);
            let sx = x * low, sy = y * low, sz = z * low;
            if (world === 'jupiter') {
                const bevel = 1.08 / (Math.abs(nx)*0.86 + Math.abs(ny) + Math.abs(nz)*0.9);
                sx *= bevel; sy *= bevel*1.32; sz *= bevel*0.83;
            } else if (world === 'saturn') {
                sx *= 1.10; sy *= 0.82 + 0.10 * Math.abs(nz); sz *= 0.92;
            } else if (world === 'uranus') {
                sx *= 1.18 + 0.18 * ny; sy = sy * 0.62 + sx * 0.19; sz *= 1.08;
            } else {
                sx *= 0.74 + 0.24 * Math.abs(ny); sy *= 1.13; sz *= 0.88 + 0.16 * Math.abs(nx);
            }
            position.setXYZ(i, sx * facet, sy * facet, sz * facet);
            const shade = 0.78 + 0.22 * (0.5 + 0.5 * ny) + Math.sin(17*ny + 21*nx + phase) * 0.043;
            colors[i * 3] = palette.base[0] * shade;
            colors[i * 3 + 1] = palette.base[1] * shade;
            colors[i * 3 + 2] = palette.base[2] * shade;
        }
        geometry.setAttribute('color', new root.THREE.BufferAttribute(colors, 3));
        geometry.computeVertexNormals();
        const mesh = new root.THREE.Mesh(geometry, materialFor(world, palette));
        mesh.name = `expedition-${world}-specimen`;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.expeditionIce = { world, detail: 7, cracks: true };
        return mesh;
    }

    root.ExpeditionIce = Object.freeze({ createFeatured });
}(typeof globalThis !== 'undefined' ? globalThis : this));
