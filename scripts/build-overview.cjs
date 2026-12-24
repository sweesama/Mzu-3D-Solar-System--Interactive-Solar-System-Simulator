'use strict';
// Derive small WebP assets from our checked-in originals. The original maps
// remain available to the renderer when a world is inspected up close.
const {run} = require('./browser-test-server.cjs');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname,'..','textures','overview');
const code = fs.readFileSync(path.join(__dirname,'..','main.js'),'utf8');
const maps = new Set([...code.matchAll(/'textures\/((?:2k_(?!moon)[\w]+|pluto_rgb_cyl_2k)\.(?:webp|jpg))'/g)].map(m=>m[1]));
run(async(browser,baseURL)=>{
    fs.mkdirSync(dir,{recursive:true});
    const page = await browser.newPage();
    await page.goto(baseURL+'/textures/2k_saturn_ring_alpha.png');
    // One small mip per surface for slow first visits. The order matches
    // startOverviewMaps, independent of the requested planet and language.
    if (process.argv.includes('--starter')) {
        const names = [...maps].map(name => name.replace(/\.\w+$/, '.webp')).sort();
        if (names.length !== 15) throw new Error('Check the starter texture layout');
        const encoded = await page.evaluate(async names => {
            const canvas = document.createElement('canvas');
            canvas.width = 512;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            for (const [i, name] of names.entries()) {
                const image = new Image();
                image.src = '/textures/overview/' + name;
                await image.decode();
                ctx.drawImage(image, i % 4 * 128, Math.floor(i / 4) * 64, 128, 64);
            }
            return canvas.toDataURL('image/webp', .8);
        }, names);
        if (!encoded.startsWith('data:image/webp;base64,')) throw new Error('WebP encoding failed');
        const data = Buffer.from(encoded.split(',')[1], 'base64');
        fs.writeFileSync(path.join(dir, '../system-starter.webp'), data);
        console.log('Built starter texture', data.length, 'bytes');
        return;
    }
    let bytes = 0;
    let built = 0;
    for (const file of maps) {
        if (process.argv.includes('--dwarfs') && !file.includes('_fictional')) continue;
        built++;
        const result = await page.evaluate(async name=>{
            const img=new Image();
            img.src='/textures/'+name;
            await img.decode();
            const c=document.createElement('canvas');
            // These four small worlds occupy only a few pixels in the
            // overview. Inspection still loads the original 2K surface.
            c.width=name.includes('_fictional') ? 512 : 1024;
            c.height=c.width / 2;
            const g=c.getContext('2d');
            g.imageSmoothingQuality='high';
            g.drawImage(img,0,0,c.width,c.height);
            return c.toDataURL('image/webp',.84).split(',')[1];
        },file);
        const data=Buffer.from(result,'base64');
        fs.writeFileSync(path.join(dir,file.replace(/\.\w+$/,'.webp')),data);
        bytes+=data.length;
    }
    console.log('Built',built,'overview maps,',bytes,'bytes');
});
