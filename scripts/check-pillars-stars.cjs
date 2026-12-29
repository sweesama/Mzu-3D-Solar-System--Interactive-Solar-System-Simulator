'use strict';
// Desktop HD path. Compare the actual point framebuffer while moving and
// after release, before extinction. These synchronous reads are NOT timings.
const {run}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');

function inspect(){
    const seen=window.starSamples=[];
    let sample;
    const proto=WebGL2RenderingContext.prototype;
    const raw=proto.drawArrays;
    proto.drawArrays=function(...args){
        const result=raw.apply(this,args);
        if(args[0]!==this.POINTS||!this.getParameter(this.FRAMEBUFFER_BINDING))return result;
        const w=this.drawingBufferWidth,h=this.drawingBufferHeight;
        const a=new Uint8Array(w*h*4);
        this.readPixels(0,0,w,h,this.RGBA,this.UNSIGNED_BYTE,a);
        let light=0;
        for(let i=0;i<a.length;i+=4)light+=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
        sample={w,h,count:args[2],light:light/(w*h),error:this.getError()};
        return result;
    };
    document.addEventListener('DOMContentLoaded',()=>{
        const setup=CloudRenderer.setup;
        CloudRenderer.setup=(...args)=>{
            const draw=setup(...args);
            return Object.assign(input=>{
                sample=null;
                draw(input);
                seen.push({kind:draw.lighting,pose:{...input.state},moving:input.moving,sample});
            },draw);
        };
    });
}
async function frame(page,after,moving){
    return page.evaluate(({after,moving})=>new Promise((ok,no)=>{
        const end=performance.now()+90000;
        function check(){
            const i=starSamples.findIndex((s,j)=>j>=after&&s.moving===moving);
            if(i>=0)return ok({...starSamples[i],next:i+1});
            if(performance.now()>end||document.body.dataset.render==='photo'){
                return no(Error('No HD frame. Check WebGL 2 and desktop eligibility.'));
            }
            requestAnimationFrame(check);
        }
        check();
    }),{after,moving});
}

run(async(browser,baseURL)=>{
    for(const [width,height,deviceScaleFactor] of [[1280,800,1],[1024,580,2]]){
        const ctx=await browser.newContext({baseURL,viewport:{width,height},deviceScaleFactor,
            locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:'block'});
        try{
            const page=await ctx.newPage();
            page.setDefaultTimeout(90000);
            const requests=[],errors=[];
            await ctx.route('**/*',route=>{
                const u=new URL(route.request().url());
                if(u.origin!==baseURL)return route.abort();
                if(u.pathname.startsWith('/models/pillars/'))requests.push(u.pathname.split('/').pop());
                return route.continue();
            });
            page.on('pageerror',e=>errors.push(e.message));
            await page.addInitScript(inspect);
            await page.goto('/pillars-of-creation.html?lang=zh&from=gallery');
            const photo='body[data-scene=ready][data-flat=true] #flat-space';
            await page.waitForSelector(photo);
            assert.deepEqual(requests,[]);
            await page.click('#photo-toggle');
            const ratios=[];
            async function compare(motion){
                const still=await frame(page,motion.next,false);
                assert.deepEqual(motion.pose,still.pose);
                for(const row of [motion,still]){
                    assert.equal(row.kind,'depth');
                    assert(row.sample&&row.sample.count>11701&&row.sample.light>.05);
                    assert.equal(row.sample.error,0);
                }
                const a=motion.sample,b=still.sample;
                assert(a.w<b.w&&a.h<b.h&&a.count===b.count);
                // Allow isolated clipping, point collisions and driver differences.
                // The original fixed minimum width more than doubled the mean.
                const ratio=a.light/b.light;
                assert(ratio>.68&&ratio<1.32,JSON.stringify({a,b,ratio,pose:still.pose}));
                ratios.push(+ratio.toFixed(3));
                return still;
            }
            let rest=await compare(await frame(page,0,true));
            await page.mouse.move(width*.79,height*.23);
            await page.mouse.down();
            for(const [x,y] of [[.67,.45],[.61,.52],[.56,.64],[.50,.69]]){
                await page.mouse.move(width*x,height*y);
                rest=await frame(page,rest.next,true);
            }
            await page.mouse.up();
            assert(rest.pose.pitch>1.3);
            rest=await compare(rest);
            await page.mouse.down();
            await page.mouse.move(width*.29,height*.48);
            const moving=await frame(page,rest.next,true);
            await page.mouse.up();
            await compare(moving);
            await page.click('#photo-toggle');
            await page.waitForSelector(photo);
            assert.deepEqual(requests.sort(),['depth.js','nebula.bin','webb-peaks.bin']);
            assert.deepEqual(errors,[]);
            console.log('Star sampling passed',width,height,deviceScaleFactor,ratios);
        }finally{
            await ctx.close();
        }
    }
});
