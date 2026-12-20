'use strict';

// Downsample the project's local equirectangular textures for small sandbox
// spheres. The solver and the main explorer do not depend on this build step.
const fs = require('node:fs');
const path = require('node:path');
const { run } = require('./browser-test-server.cjs');
const sources = {
    sun: '2k_sun.jpg', stone: '2k_mercury.jpg', ocean: '2k_earth_daymap.jpg',
    rust: '2k_mars.jpg', sulfur: 'moon_io.webp', violet: 'moon_ganymede.jpg',
    ice: 'moon_europa.webp', rose: '2k_venus_atmosphere.jpg', comet: 'moon_phobos.jpg',
    bands: '2k_jupiter.jpg', amber: '2k_saturn.jpg'
};

run(async (browser, baseURL) => {
    const dir = path.join(__dirname, '..', 'textures', 'sandbox');
    fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage();
    await page.goto(baseURL + '/textures/2k_saturn_ring_alpha.png');
    for (const [name, source] of Object.entries(sources)) {
        const encoded = await page.evaluate(async ({ name, source }) => {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            async function draw(file) {
                const img = new Image();
                img.src = '/textures/' + file;
                await img.decode();
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            }
            await draw(source);
            if (name === 'ocean') {
                ctx.globalCompositeOperation = 'screen';
                ctx.globalAlpha = 0.76;
                await draw('2k_earth_clouds.jpg');
            }
            return canvas.toDataURL('image/webp', 0.89).split(',')[1];
        }, { name, source });
        const data = Buffer.from(encoded, 'base64');
        fs.writeFileSync(path.join(dir, name + '.webp'), data);
        console.log(name, data.length);
    }
});
