// Shared orthographic rendering for the lab and local expedition postcards.
// Pixels come from the same equirectangular maps as the orbital explorer.
window.PlanetDisc = (() => {
    'use strict';
    const cache = new Map();

    function project(image, angle) {
        const source = document.createElement('canvas');
        source.width = 1024; source.height = 512;
        const context = source.getContext('2d');
        context.drawImage(image, 0, 0, 1024, 512);
        let pixels;
        try { pixels = context.getImageData(0,0,1024,512).data; }
        catch { return null; }
        const disk = document.createElement('canvas');
        disk.width = disk.height = 480;
        const target = disk.getContext('2d');
        const output = target.createImageData(480,480);
        const cos = Math.cos(angle), sin = Math.sin(angle);
        for (let row = 0; row < 480; row++) {
            const y = (row - 239.5) / 240;
            for (let col = 0; col < 480; col++) {
                const x = (col - 239.5) / 240;
                if (x*x + y*y >= 1) continue;
                const z = Math.sqrt(1 - x*x - y*y);
                const u = Math.floor(1024 * (.56 + Math.atan2(cos*x + sin*y,z)/(2*Math.PI)));
                const v = Math.min(511,Math.floor(512 * (.5 + Math.asin(cos*y - sin*x)/Math.PI)));
                const at = (v*1024 + u)*4;
                const i = (row*480 + col)*4;
                const light = .2 + 1.05 * Math.sqrt(Math.max(0, .68*z - .65*x - .33*y));
                for (let c = 0; c < 3; c++) output.data[i+c] = pixels[at+c] * light;
                output.data[i+3] = 255 * Math.min(1,120*z*z);
            }
        }
        target.putImageData(output, 0, 0);
        return disk;
    }

    function get(id, redraw, angle = 0) {
        const texture = window.ExperimentModels?.bodies[id]?.[4];
        if (!texture) return null;
        const key = id + ':' + angle;
        if (cache.has(key)) return cache.get(key);
        const image = new Image();
        // undefined means loading. null selects the illustration fallback.
        cache.set(key, undefined);
        const timer = setTimeout(() => finish(null), 6000);
        function finish(result) {
            clearTimeout(timer);
            image.onerror = image.onload = null;
            cache.set(key, result);
            redraw();
        }
        image.onerror = () => finish(null);
        image.onload = () => {
            let disk = null;
            try { disk = project(image, angle); } catch { /* Safe fallback without canvas readback. */ }
            finish(disk);
        };
        image.src = 'textures/2k_' + texture;
        return undefined;
    }

    return { get };
})();
