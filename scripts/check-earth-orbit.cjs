'use strict';
// Additional Earth-specific browser checks. This script uses the repo's
// loopback server. It rejects off-origin requests before the network.
const assert = require('node:assert/strict');
const {run,switchLanguage} = require('./browser-test-server.cjs');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const tests = ['entry','direct','languages','touch','low','save','ram','webgl1','module','globe-shader',
    'station-module','data','integrity','camera-shader','upload','draw','draw-after','table','cancel','lost'];
const data = ['day.webp','coverage.webp','cities.bin','puffs.bin','relief.bin'];
const select = process.argv.length > 2 ? process.argv.slice(2) : tests;
for (const key of select) assert(tests.includes(key),key);

function prepare(name) {
    const set = (o,k,value) => Object.defineProperty(o,k,{configurable:true,value});
    set(navigator,'deviceMemory',name==='ram'?2:8);
    set(navigator,'hardwareConcurrency',6);
    set(navigator,'connection',{effectiveType:'4g',saveData:name==='save'});
    if (name==='webgl1') {
        const getContext=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...rest) {
            return type==='webgl2'?null:getContext.call(this,type,...rest);
        };
    }
    const state=window.testEarth={injected:false,draws:0,lenses:0};
    const proto=WebGL2RenderingContext.prototype;
    const patch=(key,f)=>{
        const real=proto[key];
        proto[key]=function(...args) {return f(this,args,()=>real.apply(this,args));};
    };
    const inject=test=>{
        if(state.injected||name!==test)return false;
        state.injected=true;
        return true;
    };
    patch('shaderSource',(_,args,next)=>{
        if (args[1].includes('vec3 alongRay(')) {
            const lens=args[1].includes('#define ORBITAL 1');
            if (inject(lens?'camera-shader':'globe-shader')) args[1]+='\n#error Earth failure test\n';
        }
        return next();
    });
    patch('texImage2D',(_,args,next)=>{
        if(args[3]===128&&args[4]===32&&args[2]===0x881a&&inject('table'))throw Error('Injected lookup upload');
        return next();
    });
    patch('texImage3D',(_,args,next)=>{
        if(args[3]===64&&args[4]===64&&args[5]===64) {
            state.lenses++;
            if(inject('upload'))throw Error('Injected volume upload');
        }
        return next();
    });
    patch('drawElements',(g,a,next)=>{
        if (state.lenses && a[1]===6 && document.querySelector('#orbit-station[open]')) {
            state.draws++;
            if (inject('draw') || (state.draws===2&&inject('draw-after'))) {
                // Deliberately produce one GL_INVALID_ENUM at the draw, without
                // changing the application's status checks.
                g.enable(0xffffffff);
            }
        }
        return next();
    });
}
const watch=async p=>p.evaluate(()=>{
    const e=findCelestialObject('Earth').mesh;
    const target=e.getObjectByName('EarthOptics');
    return {
        track:trackedObject?.name,advanced:!!target?.visible,
        source:e.material.visible,weather:e.userData.earthCloudsMesh.material.visible,
        original:e.children.find(m=>m.material?.uniforms?.glowColor).material.visible,
        frozen:observingEarth,context:renderer.getContext().getError(),
        camera:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),
        memory:{...renderer.info.memory},programs:renderer.info.programs.length,
        render:renderer.info.render.frame,probe:{...testEarth}
    };
});
async function check(browser,baseURL,key){
    const small=key==='touch';
    const ctx=await browser.newContext({baseURL,viewport:small?{width:390,height:844}:{width:1216,height:696},
        hasTouch:small,deviceScaleFactor:1,reducedMotion:'reduce',locale:'en-US',serviceWorkers:'block'});
    const p=await ctx.newPage();
    p.setDefaultTimeout(110000);
    const errors=[],loads=[];
    const release={};
    const lock=new Promise(ok=>{release.open=ok});
    p.on('pageerror',error=>errors.push(error.message));
    await p.addInitScript(prepare,key);
    await ctx.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if (url.origin!==baseURL) return route.abort();
        if (!url.pathname.startsWith('/models/earth/')) return route.continue();
        const name=url.pathname.split('/').pop();
        loads.push(name);
        if ((key==='module' && name==='orbit.js') || (key==='station-module' && name==='station.js') ||
            (key==='data' && name==='cities.bin')) return route.fulfill({status:404});
        if (key==='integrity' && name==='puffs.bin') {
            const bytes=readFileSync(join(__dirname,'../models/earth/puffs.bin'));
            bytes[1026]^=1;
            return route.fulfill({body:bytes,contentType:'application/octet-stream'});
        }
        if (key==='cancel' && name==='relief.bin') {
            await lock;
            if (p.isClosed())return;
        }
        return route.continue();
    });
    const entry=key==='entry';
    const quality=key==='low'?'low':'balanced';
    const query='?quality='+quality+'&lang=en&date=2026-06-21T08:24Z';
    const choose=async name=>{
        const input=p.locator('#cosmos-search-input');
        await input.fill(name);
        await p.locator('#cosmos-match-0').waitFor();
        assert.match(await p.locator('#cosmos-match-0').innerText(),new RegExp(name,'i'));
        await input.press('Enter');
        await p.waitForFunction(k=>trackedObject?.name===k&&!isTransitioningCamera,name);
    };
    const open=p.locator('#earth-lookout'),windowView=p.locator('#orbit-station');
    const ready=p.locator('#orbit-station[data-state=ready][data-quality=settled]');
    const fail=p.locator('#earth-actions>small:not(:empty)');
    const original=s=>{
        assert(!s.advanced&&s.source&&s.original&&s.weather&&!s.frozen);
    };
    const active=s=>{
        assert(s.advanced&&!s.source&&!s.original&&!s.weather&&!s.frozen);
        assert.equal(s.context,0);
    };
    try {
        await p.goto((entry?'/':'/earth.html')+query,{waitUntil:'domcontentloaded'});
        await p.locator('#loading-screen').waitFor({state:'hidden'});
        if(entry) {
            assert.deepEqual(loads,[],'Earth was fetched on the overview');
            await choose('Earth');
        }
        await p.waitForFunction(()=>trackedObject?.name==='Earth'&&!isTransitioningCamera);
        if (small||['low','save','ram','webgl1'].includes(key)) {
            await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
            assert.deepEqual(loads,[]);
            original(await watch(p));
            assert.equal(await open.count(),0);
        } else if (['module','globe-shader','table'].includes(key)) {
            await p.waitForFunction(()=>earthFocus?.failed);
            const status=await watch(p);
            original(status);
            if(key!=='module')assert(status.probe.injected);
            assert.equal(await open.count(),0);
        } else {
            await open.waitFor();
            await p.waitForFunction(()=>!!earthFocus.mesh.getObjectByName('EarthOptics')?.visible);
            const loaded=[...loads].sort();
            assert.deepEqual(loaded,['optics.js','orbit.js']);
            const link=await p.locator('#info-solar-actions a').getAttribute('href');
            assert(link.toLowerCase().includes('moon'));
            if (key==='entry') {
                await p.locator('#earth-atmosphere').press('Enter');
                await p.waitForFunction(()=>earthFocus.mesh.material.visible);
                original(await watch(p));
                await p.locator('#earth-atmosphere').press('Enter');
                await p.waitForFunction(()=>!earthFocus.mesh.material.visible);
                active(await watch(p));
                await choose('Mars');
                const retired=await watch(p);
                assert.equal(retired.track,'Mars');
                original(retired);
                await open.waitFor({state:'hidden'});
                assert.deepEqual([...loads].sort(),loaded);
            } else if(key==='languages') {
                const names=new Set();
                for(const lang of ['zh','pt','es','vi','fr','en']) {
                    await switchLanguage(p,lang);
                    await p.waitForFunction(()=>document.querySelector('#earth-lookout span')?.textContent===SiteLanguage.phrase(
                        ['View from orbit','从轨道看地球','Ver da órbita','Ver desde la órbita','Nhìn từ quỹ đạo','Vue depuis l’orbite']));
                    names.add(await open.textContent());
                    assert(await open.isVisible());
                    assert((await p.locator('#info-solar-actions a').getAttribute('href')).includes('moon'));
                }
                assert.equal(names.size,6);
                assert.deepEqual([...loads].sort(),loaded);
            } else {
                const before=await watch(p);
                active(before);
                if(key==='cancel') {
                    const blocked=p.waitForRequest('**/relief.bin*');
                    await open.click();
                    await blocked;
                    await p.keyboard.press('Escape');
                    await windowView.waitFor({state:'detached'});
                    release.open();
                    await p.waitForFunction(()=>!observingEarth&&animationFrameId!==null);
                    active(await watch(p));
                    assert.equal(await fail.count(),0);
                } else {
                    await open.click();
                    if(key==='direct'||key==='lost') {
                        await ready.waitFor();
                        const midway=await watch(p);
                        assert(midway.frozen&&midway.probe.draws>0&&midway.probe.lenses===1);
                        assert.deepEqual(loads.filter(x=>data.includes(x)).sort(),[...data].sort());
                        if(key==='lost') {
                            await p.evaluate(()=>renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
                            await p.locator('#loading-screen.failed #loading-retry').waitFor();
                            await windowView.waitFor({state:'detached'});
                            assert(await p.locator('#loading-sandbox').isVisible());
                        } else {
                            for(const id of ['evening','clouds','sunrise','night']) {
                                const n=(await watch(p)).render;
                                await p.locator('[data-shot='+id+']').click();
                                await p.waitForFunction(n=>renderer.info.render.frame>n,n);
                                assert.equal((await watch(p)).context,0);
                            }
                            await p.keyboard.press('h');
                            await p.locator('#orbit-station[data-clean=true]').waitFor();
                            await p.keyboard.press('Escape');
                            await p.locator('#orbit-station[data-clean=false]').waitFor();
                            await p.locator('#orbit-fly').click();
                            await p.locator('#orbit-station[data-quality=motion]').waitFor();
                            await p.locator('#orbit-fly').click();
                            await ready.waitFor();
                            await p.keyboard.press('Escape');
                            await windowView.waitFor({state:'detached'});
                            await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
                            const after=await watch(p);
                            active(after);
                            assert.deepEqual(after.camera,before.camera);
                            assert.deepEqual(after.projection,before.projection);
                            assert.equal(after.memory.textures,before.memory.textures);
                            assert.equal(after.memory.geometries,before.memory.geometries);
                            assert.equal(after.programs,before.programs);
                            assert.equal(await p.locator('#info-solar-actions a').getAttribute('href'),link);
                        }
                    } else {
                        if(key==='draw-after') {
                            await ready.waitFor();
                            await p.locator('[data-shot=night]').click();
                        }
                        await fail.waitFor();
                        await windowView.waitFor({state:'detached'});
                        await p.waitForFunction(()=>!observingEarth&&animationFrameId!==null);
                        const recovered=await watch(p);
                        active(recovered);
                        if (['upload','camera-shader','draw','draw-after'].includes(key))assert(recovered.probe.injected);
                        assert(await open.isEnabled());
                    }
                }
            }
        }
        assert.deepEqual(errors,[],key+' had uncaught page errors');
        console.log('Earth passed',key,loads.length,'Earth module/data requests');
    } catch(e) {
        console.error('Earth failed',key,loads,errors);
        throw e;
    } finally {
        release.open();
        await ctx.close();
    }
}
run(async(browser,baseURL)=>{
    const failed=[];
    for(const key of select) {
        try {await check(browser,baseURL,key);}
        catch(e){failed.push(key);console.error(e);}
    }
    if(failed.length)assert.fail('Earth orbit checks failed: '+failed.join(', '));
});
