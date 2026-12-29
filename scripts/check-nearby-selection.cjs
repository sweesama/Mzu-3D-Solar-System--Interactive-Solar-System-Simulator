'use strict';
// In reduced motion a completed selection should have a single label layout.
// Measure it at pointer-up and after two paints, then tap the displayed label.
// No timing threshold or synthetic change to the site's internal state.
const assert=require('node:assert/strict');
const {run}=require('./browser-test-server.cjs');
run(async (browser,baseURL)=>{
    const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},
        hasTouch:true,reducedMotion:'reduce',locale:'zh-CN'});
    try{
        const page=await ctx.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(()=>{
            const p=CanvasRenderingContext2D.prototype,fill=p.fillText,clear=p.fillRect;
            window.labels={};
            p.fillRect=function(x,y,w,h){
                if(this.canvas.id==='chart'&&w===innerWidth&&h===innerHeight)window.labels={};
                return clear.call(this,x,y,w,h);
            };
            p.fillText=function(text,x,y,...rest){
                if(this.canvas.id==='chart')window.labels[text]=[x+this.measureText(text).width/2,y];
                return fill.call(this,text,x,y,...rest);
            };
            document.addEventListener('pointerup',e=>{
                if(e.target.id==='chart'&&document.body.dataset.target==='AlphaCentauriA')
                    window.atSelection=window.labels['比邻星'];
            });
        });
        await page.goto('/nearby-stars.html?from=gallery&lang=zh');
        await page.locator('body[data-scene=ready][data-target=ProximaCentauri] #chart').waitFor();
        await page.waitForFunction(()=>window.labels['南门二 AB']&&window.labels['比邻星']);
        await page.touchscreen.tap(...await page.evaluate(()=>window.labels['南门二 AB']));
        assert.equal(await page.getAttribute('body','data-target'),'AlphaCentauriA');
        const {atSelection,settled}=await page.evaluate(()=>new Promise(resolve=>
            requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({
                atSelection:window.atSelection,settled:window.labels['比邻星']
            })))));
        assert(atSelection&&settled);
        await page.touchscreen.tap(...atSelection);
        assert.equal(await page.getAttribute('body','data-target'),'ProximaCentauri');
        assert.deepEqual(atSelection,settled);
        assert.deepEqual(errors,[]);
        console.log('Nearby selection and touch geometry agree',atSelection,settled);
    }finally{await ctx.close()}
});
