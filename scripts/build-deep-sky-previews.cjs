'use strict';

// Build the lightweight cards used by the deep-space gallery. The source
// plates stay untouched in their existing folders. Chrome does the decode and
// WebP encode so this script needs no image-processing package.
//
// Run from the repository root with the Playwright dependency used by the
// browser checks, for example
//   $env:NODE_PATH='...\\node_modules'; node scripts/build-deep-sky-previews.cjs

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'textures', 'deep-sky');
const targets = [
    ['AndromedaWide', 'textures/observations/heic1112f.jpg', 552, .61],
    ['GalacticCenter', 'textures/observations/opo0928e.jpg', 480],
    ['AndromedaGalaxy', 'textures/observations/heic1502a.jpg', 480],
    ['TriangulumGalaxy', 'textures/observations/eso1424a.jpg', 480],
    ['OrionNebula', 'textures/nurseries/heic0601a.jpg', 640],
    ['Pleiades', 'textures/observations/opo0036a.jpg', 480],
    ['PillarsOfCreation', 'textures/nurseries/weic2218d.jpg', 340, .60],
    ['RingNebula', 'textures/nurseries/weic2320b.jpg', 380, .72],
    ['CosmicCliffs', 'textures/nurseries/weic2205a.jpg', 640],
    ['CarinaNebula', 'textures/observations/carina-wide-eso1208dc.jpg', 480],
    ['LMC', 'textures/observations/lmc-schmidt-1986-6000p.jpg', 412, .71],
    ['SMC', 'textures/observations/eso1008b.jpg', 412, .71],
    ['HorseheadNebula', 'textures/observations/heic1307a.jpg', 368, .74],
    ['ButterflyNebula', 'textures/observations/heic0910h.jpg', 368, .74],
    ['Westerlund2', 'textures/observations/heic1509a.jpg', 380, .74],
    ['OmegaCentauri', 'textures/observations/eso1119b.jpg', 312, .64],
    ['Coalsack', 'textures/observations/eso1539a.jpg', 414, .66],
    ['CrabNebula', 'textures/crab3d_xray.jpg', 650],
    ['CassiopeiaA', 'textures/casa.jpg', 650]
];

const encode = async (page, source, longestEdge, quality) => page.evaluate(async ({ dataUrl, longestEdge, quality }) => {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const scale = longestEdge / Math.max(image.naturalWidth, image.naturalHeight);
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: false });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    return {
        width,
        height,
        dataUrl: canvas.toDataURL('image/webp', quality)
    };
}, {
    dataUrl: `data:image/jpeg;base64,${source.toString('base64')}`,
    longestEdge, quality
});

(async () => {
    fs.mkdirSync(outputDir, { recursive: true });
    const browser = await chromium.launch({
        channel: 'chrome',
        headless: true,
        args: ['--disable-background-networking', '--no-first-run', '--no-default-browser-check']
    });
    try {
        const page = await browser.newPage();
        const selected = process.argv.slice(2);
        for (const id of selected) assert.ok(targets.some(t=>t[0]===id), 'Unknown gallery target '+id);
        let total = 0;
        for (const [id, relativeSource, longestEdge, quality=.78] of targets) {
            if (selected.length && !selected.includes(id)) {
                total += fs.statSync(path.join(outputDir, id + '.webp')).size;
                continue;
            }
            const sourcePath = path.join(root, relativeSource);
            assert.ok(fs.existsSync(sourcePath), `Missing source plate for ${id}: ${relativeSource}`);
            const result = await encode(page, fs.readFileSync(sourcePath), longestEdge, quality);
            assert.match(result.dataUrl, /^data:image\/webp;base64,/i, `${id} was not encoded as WebP`);
            const outputPath = path.join(outputDir, `${id}.webp`);
            const bytes = Buffer.from(result.dataUrl.slice(result.dataUrl.indexOf(',') + 1), 'base64');
            fs.writeFileSync(outputPath, bytes);
            total += bytes.length;
            console.log(`${id}\t${result.width}x${result.height}\t${(bytes.length / 1024).toFixed(1)} KB`);
        }
        console.log(`Total\t${(total / 1024).toFixed(1)} KB\t${targets.length} previews`);
        assert.ok(total < 400 * 1024, `Preview set is ${(total / 1024).toFixed(1)} KB, over the 400 KB budget`);
    } finally {
        await browser.close();
    }
})().catch(error => {
    console.error(error.stack || error);
    process.exitCode = 1;
});
