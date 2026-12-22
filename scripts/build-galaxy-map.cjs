'use strict';
// Re-encode ESA's full-resolution, unlabelled face-on map for the web.
// Retain every pixel position so that catalogue overlays stay registered.
// Input https://media.esa.int/legacy/web/images/esa_multimedia/images/2025/01/the_best_milky_way_map_by_gaia/26530986-1-eng-GB/The_best_Milky_Way_map_by_Gaia.jpg
const fs=require('node:fs'),path=require('node:path');
const {run}=require('./browser-test-server.cjs');
if(!process.argv[2])throw Error('Pass the original 5000 x 5000 ESA face-on JPEG');
const source=fs.readFileSync(process.argv[2]);
run(async(browser,baseURL)=>{
    const page=await browser.newPage({baseURL});
    await page.route('**/esa-original.jpg',route=>route.fulfill({body:source,contentType:'image/jpeg'}));
    await page.goto('/site-language.js');
    const webp=await page.evaluate(async()=>{
        const image=new Image();
        image.src='/esa-original.jpg';
        await image.decode();
        if(image.naturalWidth!==5000||image.naturalHeight!==5000)throw Error('Unexpected ESA image dimensions');
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=5000;
        canvas.getContext('2d',{alpha:false}).drawImage(image,0,0);
        return canvas.toDataURL('image/webp',.82);
    });
    if(!webp.startsWith('data:image/webp;base64,'))throw Error('WebP encoding failed');
    const data=Buffer.from(webp.split(',')[1],'base64');
    fs.writeFileSync(path.join(__dirname,'../textures/galactic-center/gaia-detail.webp'),data);
    console.log('ESA 5000 x 5000',data.length,'bytes');
});
