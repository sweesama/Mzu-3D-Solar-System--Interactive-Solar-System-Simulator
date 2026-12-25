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
    // Continue the exact edge of the walking grid. Each spoke begins at an
    // existing boundary vertex, then spreads out towards the horizon. Spend
    // most of the radial samples on the first ridge, not the distant plain.
    function horizon(ground, terrain, world, elevation) {
        const base = ground.geometry, n = base.parameters.widthSegments;
        const side = n + 1, edge = n * 4, radius = base.parameters.width / 2;
        const rows = n <= 192 ? 60 : n <= 288 ? 78 : 96;
        const count = (rows + 1) * edge;
        const pos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
        const uv = new THREE.BufferAttribute(new Float32Array(count * 2), 2);
        const albedo = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
        const indices = count <= 65535 ? new Uint16Array(rows * edge * 6) : new Uint32Array(rows * edge * 6);
        const { position, normal, color } = base.attributes;
        const boundary = new Uint32Array(edge);
        for (let k = 0; k < n; ++k) {
            boundary[k] = k;
            boundary[k+n] = n + k * side;
            boundary[k+2*n] = side * side - 1 - k;
            boundary[k+3*n] = (n-k) * side;
        }
        const smooth = THREE.MathUtils.smoothstep, noise = terrain.noise;
        const venus = world === 'venus', mars = world === 'mars', mercury = world === 'mercury';
        const seed = { moon:13, mercury:53, mars:91, venus:124 }[world];
        const bell = x => Math.exp(-x*x);
        const crest = (x,z) => 1 - Math.abs(noise(x,z)*2-1);
        let cursor = 0;
        for (let i = 0; i < edge; ++i) {
            const b = boundary[i], bx = position.getX(b), bz = position.getZ(b);
            const start = Math.hypot(bx,bz);
            pos.copyAt(i,position,b);
            uv.copyAt(i,base.attributes.uv,b);
            albedo.copyAt(i,color,b);
            for (let j = 1; j <= rows; ++j) {
                const t = j / rows;
                const distance = (3200 - start) * (0.22*t + 0.78*t*t*t);
                const r = start + distance, x = bx * (r/start), z = bz * (r/start);
                const k = j * edge + i, next = j * edge + (i+1)%edge;
                const blend = smooth(distance,0,venus ? 155 : 270);
                const apron = distance < 130 ? terrain.height(x,z) * (1 - smooth(distance,0,130)) : 0;
                // Warp the noise domain to avoid grid-aligned spurs. These
                // are static landforms, including under Venus's moving sky.
                const broad = noise(x*.0021+seed,z*.0025-7);
                const warp = noise(x*.0048,z*.0041+seed)-.5;
                const u = x*.81+z*.59+warp*80, v = z*.81-x*.59+broad*65;
                const ribs = crest(u*.008+seed,v*.005);
                const broken = crest(v*.020+seed,u*.025);
                const grit = noise(u*.052,v*.058+seed)-.5;
                let h;
                if (mars && elevation) {
                    // Keep Jezero's MOLA profile and the existing vertical
                    // exaggeration. Only sub-grid surface shading is inferred.
                    h = elevation(x,z) + (broad-.5)*4;
                } else if (venus) {
                    const shield = bell(Math.hypot(x+1500,z+1150)/950) * 300;
                    const corona = bell((Math.hypot(x-1800,z-500)-620)/220) * 95;
                    h = shield*(.75+broad*.4) + corona*(.69+.23*ribs) +
                        (broad*39 + 9*ribs + 4*broken + 1.7*grit) * bell((r-775)/380);
                } else {
                    const wall = bell((r-1100 + 270*warp + 150*(broad-.5))/395);
                    const spur = bell((r-1760+440*warp)/540);
                    if (mercury) {
                        // Broken scarps with subdued benches below the crest.
                        const block = .70*broad + .22*ribs + .08*broken;
                        const bench = smooth(block,.32,.54)*17 + smooth(block,.52,.78)*15;
                        h = wall*(22 + 101*block + bench + 6*grit) + spur*(54+190*broad+26*ribs);
                    } else {
                        const face = wall*(.42 + broad*.88);
                        h = face*(94 + 43*ribs + 15*broken + 6*grit)
                            + spur*(45 + 161*broad + 26*ribs) + 7*warp;
                    }
                }
                pos.setXYZ(k,x,apron + h*blend,z);
                uv.setXY(k,.5+x/(2*radius),.5-z/(2*radius));
                const value = (.81 + .18*broad + .20*warp + .14*(broken-.5) + grit*.11);
                const fade = 1 - blend;
                albedo.setXYZ(k,fade*color.getX(b)+blend*value,
                    fade*color.getY(b)+blend*value*(venus ? .84:mars ? .90:mercury ? .94:.975),
                    fade*color.getZ(b)+blend*value*(venus ? .64:mars ? .78:mercury ? .88:.93));
                indices[cursor++] = k-edge; indices[cursor++] = next-edge; indices[cursor++] = k;
                indices[cursor++] = next-edge; indices[cursor++] = next; indices[cursor++] = k;
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position',pos);
        geometry.setAttribute('color',albedo);
        geometry.setAttribute('uv',uv);
        geometry.setIndex(new THREE.BufferAttribute(indices,1));
        geometry.computeVertexNormals();
        const normals = geometry.attributes.normal;
        for (let i = 0; i < edge; ++i) normals.copyAt(i,normal,boundary[i]);
        // Darken steep faces and recessed gullies using neighbouring heights.
        // This is baked once, independent of the moving shadow-map camera.
        for (let k=edge; k<count-edge; ++k) {
            const i=k%edge;
            const across=pos.getY(i===0?k+edge-1:k-1)+pos.getY(i===edge-1?k-edge+1:k+1);
            const hollow = Math.max(0,across-2*pos.getY(k)) / (1+Math.abs(pos.getY(k+edge))*0.012);
            const slope = 1 - Math.max(0,normals.getY(k));
            const shade = 1 - smooth(k,edge,edge*8) * Math.min(.44,.072*hollow+.68*slope);
            albedo.setXYZ(k,albedo.getX(k)*shade,albedo.getY(k)*shade,albedo.getZ(k)*shade);
        }
        const far = new THREE.Mesh(geometry, ground.material);
        far.receiveShadow = true;
        return far;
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
        object.position.y = Math.min(object.position.y, support[Math.floor(support.length * 0.36)]);
    }
    // Both materials use the same continuous noise, anchored to geometry.
    const mineralNoise = `
        float stoneHash(vec2 p) {
            vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
            q += dot(q,q.yzx+33.33);
            return fract((q.x+q.y)*q.z);
        }
        float stoneNoise(vec2 p) {
            vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
            return mix(mix(stoneHash(i),stoneHash(i+vec2(1,0)),f.x),
                       mix(stoneHash(i+vec2(0,1)),stoneHash(i+1.0),f.x),f.y);
        }
        // Surface-gradient bump mapping. Heights are in scene units.
        vec3 reliefNormal(vec3 n, vec3 p, float height) {
            vec3 dx=dFdx(p), dy=dFdy(p);
            vec3 rx=cross(dy,n), ry=cross(n,dx);
            float area=dot(dx,rx);
            vec3 grad=dFdx(height)*rx + dFdy(height)*ry;
            // Fade the perturbation at grazing angles, where division by
            // the projected area would amplify a one-pixel height change.
            float areaLimit = max(length(cross(dx,dy))*0.42,1e-9);
            float inv = clamp(area/areaLimit,-1.0,1.0)/max(abs(area),areaLimit);
            return normalize(n-grad*inv);
        }
    `;
    // Reuse the same scan at two scales. The patch mask, warp and rotated
    // coordinates are shared by colour, normals and roughness. In particular
    // the second normal must rotate back to the first tangent basis.
    function surfaceDetail(material, quality, accents) {
        material.customProgramCacheKey = () => quality + accents;
        material.onBeforeCompile = shader => {
            drySoil(shader);
            const varying = 'varying vec3 vGroundPosition;\n';
            shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
                '#include <begin_vertex>\nvGroundPosition = position;');
            shader.fragmentShader = varying + mineralNoise + shader.fragmentShader
                .replace('#include <map_fragment>', `
                    vec2 soil = vGroundPosition.xz;
                    float pixelSpan = max(length(dFdx(vGroundPosition)),length(dFdy(vGroundPosition)));
                    float detailFade = 1.0-smoothstep(0.05,0.38,pixelSpan);
                    float broad = stoneNoise(soil*0.038)-0.5;
                    float fine = (stoneNoise(soil*1.8)-0.5)*detailFade;
                    float drift = stoneNoise(soil*0.21+vec2(2.7,-0.3))-0.5;
                    float patchMix = 0.12+0.76*smoothstep(-0.26,0.25,drift+0.6*broad+0.16*fine);
                    mat2 turn = mat2(0.6,0.8,-0.8,0.6);
                    vec2 uvA = vUv+0.075*vec2(drift,broad);
                    vec2 uvB = turn*(vUv*1.92)+0.21*vec2(broad,drift);
                    vec4 scanA = mapTexelToLinear(texture2D(map,uvA));
                    vec4 scanB = mapTexelToLinear(texture2D(map,uvB));
                    diffuseColor *= mix(scanA,scanB,patchMix);
                `)
                .replace('#include <roughnessmap_fragment>', `
                    float roughnessFactor = roughness * mix(texture2D(roughnessMap,uvA).g,
                        texture2D(roughnessMap,uvB).g,patchMix);
                `)
                .replace('#include <normal_fragment_maps>', `
                    vec3 mapA = texture2D(normalMap,uvA).xyz*2.0-1.0;
                    vec3 mapB = texture2D(normalMap,uvB).xyz*2.0-1.0;
                    mapB.xy = mapB.xy * turn;
                    vec3 mapN = mix(mapA,mapB,patchMix);
                    mapN.xy *= normalScale * 1.26 * detailFade;
                    normal = perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);
                    normal = reliefNormal(normal,-vViewPosition,relief);
                `)
                .replace('#include <color_fragment>', `#include <color_fragment>
                    float relief = 0.0;
                    ${accents}
                    // Raised grains and small hollows fade before they alias.
                    float closeUp = 1.0-smoothstep(0.009,0.045,pixelSpan);
                    if (closeUp > 0.0) {
                        vec2 grains = soil*vec2(15.0,19.0) + 2.1*fine;
                        float grit = stoneNoise(grains);
                        float chips = smoothstep(0.62,0.89,grit) - smoothstep(0.66,0.96,1.0-grit);
                        ${quality === 'low' ? '' : `
                        float sandNoise = stoneNoise(turn*soil*72.0);
                        chips += (sandNoise-0.5)*(1.0-smoothstep(0.002,0.012,pixelSpan));`}
                        diffuseColor.rgb *= 1.0+closeUp*(0.26+0.19*drift)*chips;
                        relief += closeUp*chips*0.0023;
                    }
                    // The long slopes need metre-scale detail. Project through
                    // height as well as xz so it follows the steep faces.
                    float farField = smoothstep(120.0,620.0,length(soil));
                    if (farField > 0.0) {
                        vec2 slope = soil+vGroundPosition.y*vec2(0.42,0.61);
                        float fold = stoneNoise(slope*0.048+0.6*broad);
                        float band = abs(stoneNoise(turn*slope*vec2(0.11,0.053)+0.42*fold)-0.5);
                        float rubble = (stoneNoise(slope*0.36+fold)-0.5)*(1.0-smoothstep(0.7,3.2,pixelSpan));
                        float ledge = (fold-0.5)+0.8*(band-0.18)+0.36*rubble;
                        diffuseColor.rgb *= 1.0+farField*(0.47*ledge+0.25*rubble);
                        relief += farField*((fold-0.5)*1.42+(band-0.18)*0.74);
                    }
                `);
        };
    }
    // Keep the scan's roughness variation, but prevent low values from
    // producing a mirror-like glare on dry ground in grazing light.
    function drySoil(shader) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.74, 1.0, roughnessFactor);');
    }
    // Keep the instance budget fixed. Loose debris is denser around rock
    // exposures and along the walking routes than in the open plain.
    function scatterGravel(mesh, height, stations, rocks, rand, slabs) {
        const transform = new THREE.Object3D(), tint = new THREE.Color();
        const outcrops = rocks.filter(([, , radius]) => radius >= 1.8);
        let cx, cz, spread;
        // The sun's shadow map covers hundreds of metres and cannot resolve
        // most of these chips. Bake their ground contact into one extra draw.
        const footprints = new THREE.BufferGeometry();
        const p = new THREE.BufferAttribute(new Float32Array(mesh.count*12),3);
        const uv = new THREE.BufferAttribute(new Float32Array(mesh.count*8),2);
        const indices = new Uint16Array(mesh.count*6);
        for (let i = 0; i < mesh.count; i++) {
            if (i % 8 === 0) {
                const sample = rand();
                if (sample < .21) {
                    const base = stations[Math.floor(rand()*stations.length)];
                    cx = base.x + (rand()-.5)*21;
                    cz = base.z + (rand()-.5)*21;
                    spread = 1.9;
                } else if (sample < .36 && outcrops.length) {
                    const [x,z,r] = outcrops[Math.floor(rand()*outcrops.length)];
                    const angle = rand()*2*Math.PI, d = r*(1.0+1.8*rand());
                    cx = x+Math.cos(angle)*d;
                    cz = z+Math.sin(angle)*d;
                    spread = 1.3;
                } else if (sample < .50) {
                    cx = (rand()-.5)*190;
                    cz = (rand()-.5)*134;
                    spread = 4;
                } else {
                    spread = 0;
                }
            }
            const angle = rand()*Math.PI*2, d = spread*rand();
            const x = spread ? cx + Math.cos(angle)*d : (rand()-.5)*530;
            const z = spread ? cz + Math.sin(angle)*d : (rand()-.5)*530;
            const r = spread ? 0.014+0.095*Math.pow(rand(),2.4) : 0.03+rand()*0.17;
            transform.position.set(x, height(x,z)-r*0.035, z);
            transform.scale.set(r*(1.05+rand()*0.94), r*(slabs ? 0.52 : 0.62+rand()*0.46), r);
            transform.rotation.set((rand()-.5)*.42,rand()*Math.PI*2,(rand()-.5)*.33);
            transform.updateMatrix();
            mesh.setMatrixAt(i,transform.matrix);
            mesh.setColorAt(i,tint.setScalar(0.44+rand()*0.49));
            const center = transform.position, a = transform.rotation.y;
            const c = Math.cos(a), s = Math.sin(a);
            const start = i*4;
            for (let corner=0; corner<4; ++corner) {
                const u = corner & 1, v = corner >> 1;
                const dx = (u-.5)*transform.scale.x*3.3, dz = (v-.5)*r*3.3;
                const px = center.x+c*dx+s*dz, pz = center.z-s*dx+c*dz;
                p.setXYZ(start+corner,px,height(px,pz)+.001,pz);
                uv.setXY(start+corner,u,v);
            }
            indices.set([start,start+2,start+1,start+1,start+2,start+3],i*6);
        }
        footprints.setAttribute('position',p);
        footprints.setAttribute('uv',uv);
        footprints.setIndex(new THREE.BufferAttribute(indices,1));
        mesh.add(new THREE.Mesh(footprints,contactMaterial()));
    }

    // Only chip the generated meshes. Work in local space so duplicated
    // vertices on opposite sides of a texture seam stay together.
    function fracture(geometry, seed) {
        const p = geometry.attributes.position;
        const ax = Math.sin(seed*2.54), az = Math.cos(seed*2.54);
        for (let i=0; i<p.count; ++i) {
            const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
            const u = ax*x + az*z, v = ax*z - az*x;
            const shoulder = Math.max(0,u+0.28*y+0.08*v-0.44);
            const edge = Math.max(0,y-0.19*v+0.13*u-0.37);
            const joint = Math.max(0,0.08-Math.abs(v+0.42*y+0.11))*Math.max(0,y+.36);
            const taper = 1.0-0.54*joint;
            p.setXYZ(i,(x-ax*shoulder*.54)*taper,y-0.43*edge-0.55*joint,(z-az*shoulder*.54)*taper);
        }
    }
    // IcosahedronGeometry duplicates vertices at face and UV seams. Blend
    // coincident normals once per shared geometry, retaining a little of each
    // face's slope. UVs and instancing stay intact.
    function weatherRock(geometry, seed) {
        if (Number.isFinite(seed)) fracture(geometry, seed);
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
            shader.fragmentShader = varying + mineralNoise + shader.fragmentShader
                .replace('#include <color_fragment>', `#include <color_fragment>
                    // The rock's local coordinates move with the specimen.
                    // Cross the projections so a vein can turn a corner without
                    // breaking at a UV seam or stretching across the top.
                    vec3 rp = vRock.xyz;
                    float span = max(length(dFdx(rp)),length(dFdy(rp)));
                    float nearby = (1.0-smoothstep(9.0,36.0,vRock.w))*(1.0-smoothstep(0.012,0.054,span));
                    float wear = 0.0;
                    if (nearby > 0.0) {
                        vec2 front = rp.xy+vec2(0.54,-0.29)*rp.z;
                        vec2 top = rp.zx+vec2(0.73,0.43)*rp.y;
                        float bedding = stoneNoise(front*vec2(5.0,10.0)+stoneNoise(top*5.4));
                        float grain = stoneNoise(top*24.0+0.48*bedding);
                        float seam = abs(stoneNoise(front*vec2(3.7,7.2)+0.33*grain)-0.46);
                        float cleft = 1.0-smoothstep(0.0,0.051+span*2.5,seam);
                        float seams = cleft*(1.0-smoothstep(0.003,0.015,span))*smoothstep(0.31,0.69,bedding);
                        float fine = (stoneNoise(front*86.0+grain*0.6)-0.5)*(1.0-smoothstep(0.002,0.012,span));
                        float pits = (stoneNoise(top*179.0+fine)-0.5)*(1.0-smoothstep(0.001,0.006,span));
                        float slope = (bedding-0.5)*0.43 + (grain-0.5)*0.37;
                        diffuseColor.rgb *= 1.0 + nearby*(slope-0.42*seams+0.42*fine+0.41*pits);
                        wear = nearby*(0.015*slope+0.0020*fine+0.00075*pits-0.0026*seams);
                    }
                `)
                .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
                    // Height is expressed in object units. Normalize the scale
                    // for small chips, scanned boulders and the sample viewer.
                    float projected = max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
                    float scale = clamp(projected/max(0.000001,span),0.02,11.0);
                    normal = reliefNormal(normal,-vViewPosition,wear*scale);
                `);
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
        const shadow = new THREE.Mesh(geometry, contactMaterial());
        shadow.position.set(x, 0, z);
        scene.add(shadow);
    }
    function contactMaterial() {
        return new THREE.ShaderMaterial({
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
    }
    root.ExpeditionGround = Object.freeze({ instrumentFinish, contactShadow, finishRock, weatherRock, settleRock, drySoil, upgrade, rockGroups, scatterGravel, surfaceDetail, horizon });
}(typeof globalThis !== 'undefined' ? globalThis : this));
