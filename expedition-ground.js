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
    // A box minimum ignores the tilt of both the scan and the hillside.
    // Fit a buried base to a bounded sample of the transformed surface once,
    // before instancing. On steep slopes never raise the original placement.
    function settleRock(object, geometry, height) {
        const p = geometry.attributes.position;
        const {x, z} = object.position, v = new THREE.Vector3();
        const stride = Math.max(1, Math.floor(p.count / 128));
        const support = [];
        for (let i = 0; i < p.count; i += stride) {
            v.fromBufferAttribute(p, i).multiply(object.scale).applyQuaternion(object.quaternion);
            support.push(height(x + v.x, z + v.z) - v.y);
        }
        support.sort((a,b) => b-a);
        object.position.y = Math.min(object.position.y, support[Math.floor(support.length * 0.31)]);
    }
    // Keep the scan's roughness variation, but prevent low values from
    // producing a mirror-like glare on dry ground in grazing light.
    function drySoil(shader) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.74, 1.0, roughnessFactor);');
    }
    // IcosahedronGeometry duplicates vertices at face and UV seams. Blend
    // coincident normals once per shared geometry, retaining a little of each
    // face's slope. Positions, UVs, silhouettes and instancing stay intact.
    function weatherRock(geometry) {
        geometry.computeVertexNormals();
        const { position, normal } = geometry.attributes;
        const sums = new Map(), adjacent = [];
        const v = new THREE.Vector3();
        for (let i = 0; i < position.count; i++) {
            v.fromBufferAttribute(position, i).multiplyScalar(100000).round();
            const key = v.x + ',' + v.y + ',' + v.z;
            if (!sums.has(key)) sums.set(key, new THREE.Vector3());
            adjacent[i] = sums.get(key).add(v.fromBufferAttribute(normal, i));
        }
        sums.forEach(sum => sum.normalize());
        for (let i = 0; i < normal.count; i++) {
            v.fromBufferAttribute(normal, i).lerp(adjacent[i], 0.86).normalize();
            normal.setXYZ(i, v.x, v.y, v.z);
        }
        return geometry;
    }
    // Keep grain fixed to the rock, including in the rotating specimen viewer.
    function finishRock(material, dust) {
        if (Array.isArray(material)) { material.forEach(item => finishRock(item,dust)); return; }
        if (!material?.isMeshStandardMaterial) return;
        // The same pale scans occur on all four worlds. Tint them once in
        // linear space so they sit in the local regolith in direct sunlight.
        if (dust) material.color.multiply(new THREE.Color(...dust));
        material.roughness = Math.max(0.84, material.roughness);
        material.metalness = Math.min(0.08, material.metalness);
        material.onBeforeCompile = shader => {
            drySoil(shader);
            const varying = 'varying vec4 vRock;\n';
            shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>',
                '#include <project_vertex>\nvRock = vec4(position, -mvPosition.z);');
            shader.fragmentShader = varying + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
                // Soft mineral veins and coarse inclusions. No high-frequency
                // sampling on distant instances or extra texture requests.
                if (vRock.w < 26.0) {
                    vec3 p = vRock.xyz * 22.0;
                    float fold = sin(p.x + 1.6*sin(p.z) + p.y*0.65);
                    float vein = smoothstep(0.87,1.0,sin(1.8*p.y + 0.73*p.z + fold));
                    float grains = sin(p.z*4.7 + p.x*2.5)*sin(p.y*5.1 + 2.0*fold);
                    float nearRock = 1.0-smoothstep(3.0,26.0,vRock.w);
                    diffuseColor.rgb *= 1.0 + nearRock * (0.105*vein + 0.05*fold + 0.055*grains*nearRock);
                }`);
        };
        material.needsUpdate = true;
    }
    // Small local maps for instrument blankets and solar cells. Use the same
    // relief for albedo and bump, with mipmaps to keep thin seams stable.
    function instrumentFinish(material, type, columns) {
        const canvas = document.createElement('canvas');
        canvas.width = columns * 32;
        canvas.height = 128;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const foil = type === 'foil';
        const height = foil ? 64 : 32;
        ctx.fillStyle = foil ? '#423c32' : '#cecabe';
        ctx.fillRect(0, 0, canvas.width, 128);
        for (let y = 0; y < 128; y += height) {
            for (let x = 0; x < canvas.width; x += 32) {
                if (!foil) {
                    ctx.fillStyle = '#405582';
                    ctx.fillRect(x + 1, y + 1, 30, 30);
                    ctx.fillStyle = '#7987ad';
                    for (let j = 6; j < 30; j += 5) ctx.fillRect(x + 2, y + j, 28, 1);
                    continue;
                }
                const band = ctx.createLinearGradient(x, y, x + 28, y + 15);
                band.addColorStop(0, '#fffdf4');
                band.addColorStop(.23, '#998f84');
                band.addColorStop(.64, '#efe7db');
                band.addColorStop(1, '#b7a998');
                ctx.fillStyle = band;
                ctx.fillRect(x + 1, y + 1, 30, height - 2);
                // Shallow folds in the blanket stop short of the stitched edge.
                for (let i = 1; i <= 18; ++i) {
                    const a = i * 71 + x + y;
                    ctx.fillStyle = i % 2 ? 'rgba(60,36,10,.22)' : 'rgba(255,251,232,.38)';
                    ctx.beginPath();
                    ctx.moveTo(x + 2, y + 32 + Math.sin(a) * 29);
                    ctx.lineTo(x + 30, y + 32 + Math.cos(a) * 29);
                    ctx.lineTo(x + 17, y + 31 + Math.sin(a + 1) * 21);
                    ctx.fill();
                }
                ctx.fillStyle = '#fff4d7';
                for (const dx of [3, 26]) for (const dy of [3, 58]) ctx.fillRect(x + dx, y + dy, 3, 3);
            }
        }
        material.map = new THREE.CanvasTexture(canvas);
        material.bumpMap = material.map;
        material.bumpScale = foil ? 0.006 : 0.001;
        material.color.set(foil ? 0xe7ad58 : 0xe6eaf7);
        material.metalness = foil ? 0.5 : 0.34;
    }
    // Use a small, static ground-conforming mesh. This keeps ambient contact
    // under the vehicle even when the sun shadow map is at mobile resolution.
    function contactShadow(scene, x, z, radius, height) {
        const geometry = new THREE.PlaneGeometry(2 * radius, 2 * radius, 12, 12);
        geometry.rotateX(-Math.PI / 2);
        const p = geometry.attributes.position;
        for (let i = 0; i < p.count; ++i) {
            p.setY(i, height(x + p.getX(i), z + p.getZ(i)) + 0.007);
        }
        const material = new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
            vertexShader: `varying vec2 vUv;
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
                }`,
            fragmentShader: `varying vec2 vUv;
                void main() {
                    float shade = 1. - smoothstep(0.0, 0.5, length(vUv - 0.5));
                    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.54 * shade);
                }`
        });
        const shadow = new THREE.Mesh(geometry, material);
        shadow.position.set(x, 0, z);
        scene.add(shadow);
    }
    root.ExpeditionGround = Object.freeze({ instrumentFinish, contactShadow, finishRock, weatherRock, settleRock, drySoil, upgrade, rockGroups });
}(typeof globalThis !== 'undefined' ? globalThis : this));
