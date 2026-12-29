'use strict';
// Additional opt-in orbital-camera regression. No remote imagery or analytics.
const assert=require('node:assert/strict');
const {run}=require('./browser-test-server.cjs');
const cases=['sunglint','no-readback','no-fence','wait-failure','pending-close'];
const keys=process.argv.length>2?process.argv.slice(2):cases;
for(const k of keys)assert(cases.includes(k),k);

function install(){
    const set=(name,value)=>Object.defineProperty(navigator,name,{configurable:true,value});
    set('deviceMemory',8);
    set('hardwareConcurrency',6);
    set('connection',{effectiveType:'4g',saveData:false});
    const live=new Set();
    const s=window.seaTest={mode:'',created:0,freed:0,peak:0,injected:0};
    const gl=WebGL2RenderingContext.prototype;
    const create=gl.fenceSync,wait=gl.clientWaitSync,del=gl.deleteSync;
    gl.fenceSync=function(...args){
        if(!s.mode||!document.querySelector('#orbit-station[open]'))return create.apply(this,args);
        if(s.mode==='no-fence'){s.injected++;return null}
        const x=create.apply(this,args);
        if(x){s.created++;live.add(x);s.peak=Math.max(s.peak,live.size)}
        return x;
    };
    gl.clientWaitSync=function(x,...args){
        if(live.has(x)){
            if(s.mode==='wait-failure'){s.injected++;return this.WAIT_FAILED}
            if(s.mode==='pending-close'){s.injected++;return this.TIMEOUT_EXPIRED}
        }
        return wait.call(this,x,...args);
    };
    gl.deleteSync=function(x){if(live.delete(x))s.freed++;return del.call(this,x)};
    const canvas=CanvasRenderingContext2D.prototype,get=canvas.getImageData;
    canvas.getImageData=function(...args){
        if(s.mode==='no-readback'&&!this.canvas.isConnected&&
            this.canvas.width===1024&&this.canvas.height===512){
            s.injected++;
            throw new DOMException('Blocked map read','SecurityError');
        }
        return get.apply(this,args);
    };
}
function state(){
    const globe=findCelestialObject('Earth').mesh;
    return {
        selected:trackedObject?.name,held:observingEarth,pose:camera.matrixWorld.toArray(),
        projection:camera.projectionMatrix.toArray(),optics:globe.getObjectByName('EarthOptics')?.visible,
        error:renderer.getContext().getError(),memory:{...renderer.info.memory},programs:renderer.info.programs.length
    };
}
run(async(browser,baseURL)=>{
    const ctx=await browser.newContext({baseURL,viewport:{width:1064,height:610},deviceScaleFactor:1,
        reducedMotion:'reduce',locale:'en-US',serviceWorkers:'block'});
    const page=await ctx.newPage();
    page.setDefaultTimeout(95000);
    const errors=[],assets=[];
    page.on('pageerror',e=>errors.push(e.message));
    await ctx.route('**/*',route=>{
        const u=new URL(route.request().url());
        if(u.origin!==baseURL)return route.abort();
        if(u.pathname.startsWith('/models/earth/'))assets.push(u.pathname.split('/').pop());
        return route.continue();
    });
    await page.addInitScript(install);
    const one=s=>page.locator(s);
    const settle=()=>one('#orbit-station[data-quality=settled]').waitFor();
    const press=key=>page.keyboard.press(key);
    try{
        await page.goto('/earth.html?lang=en&date=2026-06-21T08:24Z&quality=balanced',{waitUntil:'domcontentloaded'});
        await one('#loading-screen').waitFor({state:'hidden'});
        await one('#earth-lookout').waitFor();
        await page.waitForFunction(()=>earthFocus?.mesh.getObjectByName('EarthOptics')?.visible&&!isTransitioningCamera);
        assert.deepEqual([...assets].sort(),['optics.js','orbit.js']);
        for(const name of keys){
            const before=await page.evaluate(state);
            assert(before.optics&&before.selected==='Earth'&&!before.held&&!before.error);
            await page.evaluate(mode=>Object.assign(seaTest,{mode,created:0,freed:0,peak:0,injected:0}),name);
            await one('#earth-lookout').click();
            await settle();
            const count=assets.length;
            await press('5');
            await one('[data-shot=glint][aria-pressed=true]').waitFor();
            await page.waitForFunction(()=>document.getElementById('orbit-altitude').textContent.includes('188 km'));
            assert.equal(await one('[data-shot=glint]').textContent(),'Sunglint');
            const position=one('#orbit-position');
            const start=await position.inputValue();
            assert(['283','285','286.5','290'].includes(start));
            if(name==='no-readback')assert.equal(start,'285');
            const failure=name==='no-fence'||name==='wait-failure';
            if(name==='sunglint'){
                // Check the uniforms on real lens draws, including intermediate
                // frames, before the browser can coalesce input and release.
                await page.evaluate(()=>{
                    const original=renderer.render;
                    seaTest.frames=[];
                    renderer.render=function(scene,...rest){
                        const u=scene.getObjectByName('EarthOrbitLens')?.material.uniforms;
                        if(u)seaTest.frames.push({height:this.domElement.height,scale:u.cloudScale.value,
                            aspect:u.across.value.length()/u.above.value.length()});
                        return original.call(this,scene,...rest);
                    };
                    window.endLensProbe=()=>{renderer.render=original;delete window.endLensProbe};
                });
                await press('ArrowRight');
                await page.waitForFunction(start=>document.getElementById('orbit-position').value!==start,start);
                await settle();
                const frames=await page.evaluate(()=>{endLensProbe();return seaTest.frames});
                const last=frames.at(-1);
                assert.equal(last.scale,1);
                assert(frames.some(f=>f.height<last.height),'Missing lower resolution motion frame');
                for(const f of frames){
                    assert.equal(Math.floor(f.scale*last.height),f.height,'Cloud distance changed during motion');
                    assert(Math.abs(f.aspect-last.aspect)<1.e-6,'Projection changed during motion');
                }
                await one('#orbit-reset').click();
                await page.waitForFunction(start=>document.getElementById('orbit-position').value===start,start);
                await press('4');
                await one('[data-shot=night][aria-pressed=true]').waitFor();
                await one('[data-shot=glint]').click();
                await page.waitForFunction(start=>document.getElementById('orbit-position').value===start,start);
                await one('#orbit-fly').click();
                await page.waitForFunction(()=>seaTest.freed>=2);
                await one('#orbit-fly').click();
                await settle();
            }else if(failure||name==='pending-close'){
                await one('#orbit-fly').click();
                await page.waitForFunction(()=>seaTest.injected>0);
            }
            if(failure)await one('#earth-actions>small:not(:empty)').waitFor();
            else await press('Escape');
            await one('#orbit-station').waitFor({state:'detached'});
            await page.waitForFunction(()=>!observingEarth&&animationFrameId!==null);
            await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
            const after=await page.evaluate(state),s=await page.evaluate(()=>({...seaTest}));
            assert.deepEqual(after,before,name+' must restore the original view');
            assert(await one('#earth-lookout').isEnabled());
            if(name!=='sunglint')assert(s.injected,name);
            if(!failure)assert.equal(await one('#earth-actions>small:not(:empty)').count(),0);
            if(name==='sunglint'||name==='pending-close'||name==='wait-failure')assert(s.created>0);
            assert(s.peak<=1&&s.freed===s.created);
            assert.equal(assets.length,count,'Unexpected additional asset after switching view');
            assert.deepEqual(errors,[]);
            console.log('Earth camera passed',name,s.created,s.freed,s.injected);
        }
    }finally{await ctx.close()}
});
