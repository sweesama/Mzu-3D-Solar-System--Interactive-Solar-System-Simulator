(function (root) {
    'use strict';

    // Keys depend only on fields already persisted in v2 links. The appearance
    // survives a reload without adding random seeds to the physics state.
    const rocky = {
        '#d9d2c5': 'stone', '#78b8ff': 'ocean', '#e58152': 'rust',
        '#ebd465': 'sulfur', '#a688ff': 'violet', '#5fd6cb': 'ice', '#f2a6c4': 'rose'
    };
    function key(body) {
        if (body.sun) {
            const mass = body.m / root.GravitySandbox.SUN_MASS;
            return mass < 0.55 ? 'red' : mass > 1.8 ? 'blue' : 'sun';
        }
        if (body.isStar) return 'blue';
        if (body.isComet) return body.color === '#f2a6c4' ? 'dust' : 'comet';
        if (body.ringed) return body.color === '#ebd465' || body.m < 70 ? 'amber' : 'bands';
        return rocky[body.color] || 'stone';
    }

    // Shadow, midtone, highlight. Boost large features for small projected
    // diameters. These are fictional systems, not true-colour planet maps.
    const ramps = {
        sun:   ['#b21d03','#ff8e0d','#fff9ab'],
        red:   ['#780a03','#f74b12','#ffcf72'],
        blue:  ['#1c47bc','#63baff','#f2ffff'],
        stone: ['#3d3840','#b29e8c','#fff8e4'],
        ocean: ['#05174e','#1270bd','#eafcff'],
        rust:  ['#61241c','#dc6431','#ffd79c'],
        sulfur:['#58330a','#ebaa2b','#fff9ae'],
        violet:['#341452','#9b66d6','#fee7ff'],
        ice:   ['#034567','#24c4c8','#e3ffff'],
        rose:  ['#612748','#da7098','#ffe7d5'],
        comet: ['#1a2e52','#86bbda','#e5ffff'],
        dust:  ['#4d254c','#d694ab','#fff1eb'],
        bands: ['#733623','#db9660','#fff6d8'],
        amber: ['#795035','#e6ba67','#fff9de']
    };
    const sources = { red:'sun', blue:'sun', dust:'comet' };
    const cache = new Map();
    const images = new Map();
    let revision = 0;

    function canvas(width, height) {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        return c;
    }

    // A low-cost, repeatable relief pattern is visible during loading and
    // remains usable offline. Smooth waves form strata, fine noise forms grain.
    function fallback(name) {
        const c = canvas(128, 64);
        const ctx = c.getContext('2d');
        const pixels = ctx.createImageData(128, 64);
        const gas = name === 'bands' || name === 'amber';
        let seed = name.charCodeAt(0) * 31 + name.charCodeAt(1);
        const phase = seed / 37;
        for (let y = 0; y < 64; y++) {
            for (let x = 0; x < 128; x++) {
                seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
                const u = x * Math.PI / 64;
                const v = y * 0.22 + phase;
                const wave = Math.sin(5*u + Math.sin(2*v)) + Math.sin(v + 3*u);
                const noise = seed / 4294967296 - 0.5;
                const relief = gas ? Math.sin(4*v + 0.28*wave) + 0.5*Math.sin(11*v) + 0.35*noise
                    : 0.52*wave + 0.5*Math.sin(12*u + 3*v + wave*2) + noise;
                const i = 4 * (128*y + x);
                pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = 128 + 68*relief;
                pixels.data[i+3] = 255;
            }
        }
        ctx.putImageData(pixels, 0, 0);
        return c;
    }

    function colourMap(name, source) {
        const c = canvas(source.width, source.height);
        const ctx = c.getContext('2d');
        ctx.drawImage(source, 0, 0);
        const image = ctx.getImageData(0, 0, c.width, c.height);
        const p = image.data;
        const luma = new Uint8Array(p.length / 4);
        const hist = new Uint32Array(256);
        for (let i = 0; i < luma.length; i++) {
            const j = i * 4;
            luma[i] = (p[j] + 2*p[j+1] + p[j+2]) >> 2;
            hist[luma[i]]++;
        }
        function percentile(fraction) {
            let remaining = luma.length * fraction;
            for (let i = 0; i < 256; i++) if ((remaining -= hist[i]) <= 0) return i;
            return 255;
        }
        const lo = percentile(0.025), hi = percentile(0.975);
        const colours = ramps[name].map(hex => hex.match(/[a-f0-9]{2}/gi).map(x => parseInt(x, 16)));
        const natural = name === 'ocean' && source.width > 128;
        for (let i = 0; i < luma.length; i++) {
            const f = Math.min(2, Math.max(0, 2 * (luma[i] - lo) / Math.max(1, hi - lo)));
            const band = f < 1 ? 0 : 1;
            for (let k = 0; k < 3; k++) {
                const j = 4*i + k;
                const shade = colours[band][k] + (f-band)*(colours[band+1][k]-colours[band][k]);
                p[j] = natural ? shade * 0.28 + p[j] * 0.95 : shade;
            }
        }
        ctx.putImageData(image, 0, 0);
        return c;
    }

    // Project the visible hemisphere once per material, never per frame.
    // The moving illumination and the rings are composited separately.
    function project(map) {
        const size = 160;
        const disc = canvas(size, size);
        const ctx = disc.getContext('2d');
        const source = map.getContext('2d').getImageData(0,0,map.width,map.height).data;
        const image = ctx.createImageData(size,size);
        for (let j = 0; j < size; j++) {
            const y = (2*j+1)/size - 1;
            const v = Math.floor((0.5 + Math.asin(y)/Math.PI) * map.height);
            for (let i = 0; i < size; i++) {
                const x = (2*i+1)/size - 1;
                const z2 = 1 - x*x - y*y;
                if (z2 <= 0) continue;
                const z = Math.sqrt(z2);
                const u = Math.floor((0.55 + Math.atan2(x,z)/(Math.PI*2)) * map.width);
                const src = 4*(v*map.width+u), dest = 4*(j*size+i);
                for (let k = 0; k < 3; k++) {
                    image.data[dest+k] = source[src+k] * (0.52 + 0.54*z) + 58 * (1-z)**4;
                }
                image.data[dest+3] = Math.min(255, z2*size*70);
            }
        }
        ctx.putImageData(image,0,0);
        return disc;
    }

    function get(name) {
        if (cache.has(name)) return cache.get(name);
        const src = sources[name] || name;
        const skin = { name, tint: ramps[name][1], map:null, disc:null, texture:null };
        function update(source) {
            revision++;
            skin.map = colourMap(name, source);
            skin.disc = null;
            if (skin.texture) {
                skin.texture.image = skin.map;
                skin.texture.needsUpdate = true;
            }
        }
        update(fallback(name));
        cache.set(name, skin);
        if (!images.has(src)) {
            const image = new Image();
            image.src = 'textures/sandbox/' + src + '.webp?v=2026122322';
            images.set(src, image.decode().then(() => image, () => null));
        }
        images.get(src).then(image => { if (image) update(image); });
        return skin;
    }

    function texture(skin) {
        if (!skin.texture) {
            const THREE = root.THREE;
            skin.texture = new THREE.CanvasTexture(skin.map);
            skin.texture.encoding = THREE.sRGBEncoding;
            skin.texture.wrapS = THREE.RepeatWrapping;
        }
        return skin.texture;
    }

    // Radius in planet radii. Use one opacity profile for both projected
    // ellipses and WebGL ring UVs, including a clear division at 1.99 R.
    const belts = [
        [1.24,1.50,'#c8ad8d',0.32], [1.51,1.62,'#fedbaa',0.6],
        [1.63,1.83,'#e6c89f',0.82], [1.84,1.95,'#fff2cf',0.94],
        [2.02,2.17,'#c7ab8d',0.68], [2.18,2.27,'#ffedce',0.76]
    ];
    const ringMap = canvas(512, 2);
    const belt = ringMap.getContext('2d');
    const rings = canvas(512, 256);
    const arc = rings.getContext('2d');
    arc.translate(256, 128);
    arc.scale(110, 44);
    for (const [a,b,colour,alpha] of belts) {
        belt.fillStyle = arc.strokeStyle = colour;
        belt.globalAlpha = arc.globalAlpha = alpha;
        belt.fillRect((a-1.24)*512/1.03, 0, (b-a)*512/1.03, 2);
        arc.lineWidth = b-a;
        arc.beginPath();
        arc.arc(0,0,(a+b)/2,0,2*Math.PI);
        arc.stroke();
    }

    // The tail points away from the primary, independently of the velocity
    // trail. The sprite pivot sits on the nucleus at the left-hand edge.
    const tail = canvas(256,64);
    const plume = tail.getContext('2d');
    // Smoothly feather both edges and offset the broader dust fan from
    // the narrow ion stream. The brightness decays along the tail.
    const pixels = plume.createImageData(tail.width,tail.height);
    for (let x = 0; x < tail.width; x++) {
        const t = x / (tail.width-1);
        for (let y = 0; y < tail.height; y++) {
            const v = y - 31.5;
            const ion = Math.exp(-((v / (2.8+3*t))**2));
            const dust = Math.exp(-(((v+14*t*t) / (5+13*t))**2));
            const i = (y*tail.width+x)*4;
            pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = 255;
            pixels.data[i+3] = (129*ion + 104*dust) * (1-t)**1.6;
        }
    }
    plume.putImageData(pixels,0,0);
    function draw(ctx, body, sun, r, tilt, pulse) {
        const skin = get(key(body));
        const light = Math.atan2((sun.y-body.y)*tilt, sun.x-body.x);
        const spin = skin.name === 'amber' ? 0.29 : -0.36;
        ctx.save();
        ctx.imageSmoothingQuality = 'high';
        ctx.translate(body.x, body.y);
        ctx.scale(r, r/tilt);
        if (body.isStar || body.isComet) {
            const outer = body.isStar ? 3.8 + 0.14*pulse : 3;
            const glow = ctx.createRadialGradient(0,0,0,0,0,outer);
            glow.addColorStop(0, skin.tint);
            glow.addColorStop(1/outer, skin.tint+'a6');
            glow.addColorStop(0.55, skin.tint+'2b');
            glow.addColorStop(1, skin.tint+'00');
            ctx.fillStyle = glow;
            ctx.fillRect(-outer,-outer,2*outer,2*outer);
        }
        if (body.isComet) {
            ctx.save();
            ctx.rotate(light+Math.PI);
            ctx.globalAlpha = 0.72;
            ctx.drawImage(tail,0,-1.5,12,3);
            ctx.restore();
            ctx.scale(1.07,0.82);
        }
        const span = 256 / 110;
        ctx.rotate(spin);
        if (body.ringed) ctx.drawImage(rings,0,0,512,128,-span,-span/2,span*2,span/2);
        if (!skin.disc) skin.disc = project(skin.map);
        ctx.drawImage(skin.disc,-1,-1,2,2);
        if (!body.isStar) {
            ctx.save();
            ctx.rotate(light-spin);
            const shade = ctx.createLinearGradient(-1,0,1,0);
            shade.addColorStop(0,'rgba(4,8,22,0.84)');
            shade.addColorStop(0.27,'rgba(5,10,27,0.69)');
            shade.addColorStop(0.58,'rgba(4,8,18,0.08)');
            shade.addColorStop(1,'rgba(255,250,222,0.13)');
            ctx.fillStyle = shade;
            ctx.beginPath();
            ctx.arc(0,0,1,0,Math.PI*2);
            ctx.fill();
            ctx.restore();
        }
        if (body.ringed) ctx.drawImage(rings,0,128,512,128,-span,0,span*2,span/2);
        ctx.restore();
    }

    root.SandboxSurfaces = Object.freeze({ key, get, texture, draw, ringMap, tail, get revision() { return revision; } });
}(globalThis));
