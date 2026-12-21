'use strict';
// DPR 1. Compare the rendered 3D overview to the unmodified plate as the
// browser displays it. This checks registration and display fidelity only.
// It cannot establish the accuracy of inferred depth or X-ray flux.
const assert=require('node:assert/strict');
const {run}=require('./browser-test-server.cjs');

async function compare(page) {
    await page.waitForSelector('body[data-render="volume"][data-scene="ready"] #space');
    assert.ok(await page.locator('#observation').isHidden());
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const render=await page.screenshot();
    await page.locator('#photo-toggle').click();
    await page.locator('#observation').waitFor();
    const plate=await page.screenshot();
    const stats=await page.evaluate(async ([a,b])=>{
        const rect=document.querySelector('#observation').getBoundingClientRect();
        const read=async b64=>{
            const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
            const img=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
            const canvas=document.createElement('canvas');
            canvas.width=img.width;
            canvas.height=img.height;
            const ctx=canvas.getContext('2d');
            ctx.drawImage(img,0,0);
            img.close();
            return ctx.getImageData(0,0,canvas.width,canvas.height).data;
        };
        const view=await read(a), ref=await read(b);
        // Only include the nebula region of the 864 x 864 source. Avoid
        // UI overlays and black sky, which would lower the mean artificially.
        const errors=[];
        let total=0, delta=0,edge=0,actual=0;
        for(let y=1;y<innerHeight;y++)for(let x=1;x<innerWidth;x++) {
            const u=(x+.5-rect.x)*864/rect.width;
            const v=(y+.5-rect.y)*864/rect.height;
            const i=4*(x+y*innerWidth);
            if(u<210||u>=686||v<205||v>=670||ref[i+2]<48)continue;
            let point=0;
            for(let c=0;c<3;c++){
                point+=Math.abs(view[i+c]-ref[i+c]);
                edge+=Math.abs(ref[i+c]-ref[i+c-4]);
                actual+=Math.abs(view[i+c]-view[i+c-4]);
                delta+=view[i+c]-ref[i+c];
            }
            total+=point;
            errors.push(point/3);
        }
        errors.sort((x,y)=>x-y);
        const n=errors.length;
        return {width:innerWidth,pixels:n,mae:total/(n*3),bias:delta/(n*3),p95:errors[Math.floor(n*.95)],edgeRatio:actual/edge};
    },[render.toString('base64'),plate.toString('base64')]);
    console.log(stats);
    return stats;
}

run(async (browser, baseURL) => {
    const page=await browser.newPage({baseURL,locale:'zh-CN',deviceScaleFactor:1});
    page.setDefaultTimeout(60000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',msg=>{
        if(msg.type()==='error'||/GL_INVALID|shader error/i.test(msg.text()))errors.push(msg.text().slice(0,300));
    });
    for(const [width,height] of [[1366,768],[390,844]]){
        await page.setViewportSize({width,height});
        await page.goto('/crab-nebula.html?lang=zh',{waitUntil:'domcontentloaded'});
        const stats=await compare(page);
        assert.ok(stats.pixels>width*70,'Reference mask is empty or too small');
        assert.ok(stats.mae<3 && stats.p95<8,'Recheck registration, colours and exposure');
        assert.ok(stats.edgeRatio>.85 && stats.edgeRatio<1.18,'Lost detail or oversharpening');
    }
    assert.deepEqual(errors,[]);
});
