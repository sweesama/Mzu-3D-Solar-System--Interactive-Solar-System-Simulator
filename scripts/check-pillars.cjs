'use strict';
// Run separately from the shared nursery tests. A capability flag alone does
// not prove that an orbit was requested, the right field was uploaded or that
// the user can see it. All fault injection is local to a fresh test context.
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const {run,switchLanguage}=require('./browser-test-server.cjs');
const url='/pillars-of-creation.html?from=galaxy&lang=zh';
const full='pillars-volume.bin',compact='volume-240.bin',light='light.bin';

function observe(scenario){
    const log=window.volumeTest={textures:[],deleted:0,programs:0,disposed:0,frames:0,aborts:0,requests:0};
    if(scenario==='resume'||scenario==='close')document.addEventListener('DOMContentLoaded',()=>{
        const setup=CloudRenderer.setup;
        CloudRenderer.setup=(...args)=>{
            const draw=setup(...args);
            return Object.assign(settings=>{
                draw(settings);
                if(!settings.moving)log.camera={...settings.state};
            },draw);
        };
    });
    const patch=(proto,key,hook)=>{
        const base=proto[key];
        proto[key]=function(...args){return hook(this,base,args)};
    };
    const gl=WebGL2RenderingContext.prototype;
    if(scenario==='no-webgl')patch(HTMLCanvasElement.prototype,'getContext',(el,fn,args)=>
        args[0]==='webgl2'?null:fn.apply(el,args));
    if(scenario==='private-return')Object.defineProperty(window,'navigation',{value:undefined});
    if(scenario==='no-gzip')window.DecompressionStream=undefined;
    if(typeof scenario==='number')patch(gl,'getParameter',(g,fn,args)=>
        args[0]===g.MAX_3D_TEXTURE_SIZE?scenario:fn.apply(g,args));
    patch(window,'fetch',(w,fn,args)=>{
        if(String(args[0]).endsWith('.bin')||String(args[0]).includes('.bin?')){
            log.requests++;
            args[1].signal.addEventListener('abort',()=>{
                if(String(args[0]).includes('volume'))log.aborts++;
                else log.lightAborted=true;
            });
        }
        return fn.apply(w,args);
    });
    patch(gl,'texImage3D',(g,fn,args)=>{
        log.textures.push(args.slice(3,6));
        if(scenario==='light-upload'&&args[3]===88)throw Error('Injected upload failure');
        return fn.apply(g,args);
    });
    for(const [method,key] of [['deleteTexture','deleted'],['createProgram','programs'],['deleteProgram','disposed']]){
        patch(gl,method,(g,fn,args)=>{log[key]++;return fn.apply(g,args)});
    }
    if(scenario==='shader')patch(gl,'shaderSource',(g,fn,args)=>{
        if(args[1].includes('uniform sampler3D lightField'))args[1]+='\n#error test optional lighting failure\n';
        return fn.apply(g,args);
    });
    patch(gl,'drawArrays',(g,fn,args)=>{
        if(scenario==='frame'&&!log.failed){log.failed=true;throw Error('Injected draw failure')}
        if(scenario==='gl-error'&&!log.failed){
            log.failed=true;
            return fn.call(g,g.TRIANGLES,0,-1);
        }
        const result=fn.apply(g,args);
        log.lastWidth=g.drawingBufferWidth;
        const first=log.frames++===0;
        if(first||(scenario==='close'&&log.lastWidth===innerWidth)){
            // Check pixel variation, including a dense part of the model
            // and a patch of the sky, on the first frame and close-up.
            const w=g.drawingBufferWidth,h=g.drawingBufferHeight;
            if(first)log.firstWidth=w;
            const pixels=new Uint8Array(w*h*4);
            g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,pixels);
            log.error=g.getError();
            let warm=0,dark=0;
            for(let i=0;i<pixels.length;i+=4){
                if(pixels[i]>90&&pixels[i]>pixels[i+2]*1.18)warm++;
                if(pixels[i]<35)dark++;
            }
            const visible=warm/(w*h)>.006&&dark/(w*h)>.17;
            if(first)log.content=visible;
            else log.detail=visible;
        }
        return result;
    });
}

run(async(browser,baseURL)=>{
    for(const scenario of ['no-webgl','no-gzip',239,240,256,327,328,'503','bad-size','oversize','bad-gzip',
        'no-light','slow-light','light-upload','shader','frame','gl-error','cancel','band','escape',
        'lost','lost-then-compare','cycles','resume','close','hidden-resume','band-resume','localized-return','private-return']){
        const ctx=await browser.newContext({baseURL,viewport:{width:820,height:520},hasTouch:true,
            locale:'zh-CN',reducedMotion:'reduce',serviceWorkers:'block'});
        const p=await ctx.newPage();
        p.setDefaultTimeout(60000);
        const errors=[],files=[];
        p.on('pageerror',e=>errors.push(e.message));
        await p.addInitScript(observe,scenario);
        let once=true,release,delayMiri=false;
        const hold=new Promise(resolve=>release=resolve);
        const cancelling=['cancel','band','escape'].includes(scenario);
        await ctx.route('**/*',async route=>{
            const target=new URL(route.request().url());
            if(target.origin!==baseURL)return route.abort();
            const name=target.pathname.split('/').pop();
            if(delayMiri&&name==='weic2218a.jpg')await hold;
            if(name.endsWith('.bin'))files.push(name);
            if(name===light&&scenario==='no-light')return route.fulfill({status:404});
            if(name===light&&scenario==='slow-light')await hold;
            if(name===full&&once){
                once=false;
                if(scenario==='503')return route.fulfill({status:503});
                if(scenario==='bad-size')return route.fulfill({body:gzipSync('wrong')});
                if(scenario==='oversize')return route.fulfill({body:gzipSync(Buffer.alloc(176*328*200+1))});
                if(scenario==='bad-gzip')return route.fulfill({body:'broken'});
                if(cancelling)await hold;
            }
            return route.continue();
        });
        const plate=()=>p.locator('body[data-scene=ready][data-flat=true] #flat-space').waitFor();
        const volume=async(kind='integrated')=>{
            await p.waitForFunction(k=>document.body.dataset.flat==='false'&&document.body.dataset.lighting===k&&
                document.querySelector('#flat-space').hidden&&volumeTest.frames>0,kind);
            const log=await p.evaluate(()=>volumeTest);
            assert.equal(log.error,0);
            assert(log.content,'No illuminated model in frame');
            return log;
        };
        const toggle=()=>p.tap('#photo-toggle');
        const returning=scenario==='localized-return'||scenario==='private-return';
        if(returning){
            await p.goto('/nearby-stars.html?lang=zh&view=galaxy&stop=PillarsOfCreation&from=gallery');
            const link=p.locator('#mw-visit[href*="pillars-of-creation"]');
            if(scenario==='private-return')await link.evaluate(a=>a.referrerPolicy='no-referrer');
            await link.click();
        }else await p.goto(url);
        await plate();
        assert.deepEqual(files,[]);
        assert.equal(await p.evaluate(()=>volumeTest.programs),0);
        if(returning){
            if(scenario==='private-return'){
                assert(await p.evaluate(()=>!window.navigation&&!document.referrer&&history.state?.deepParent?.from==='/nearby-stars.html'));
            }
            await switchLanguage(p,'pt');await p.reload();await plate();
            await p.locator('#home').press('Enter');
            await p.waitForURL(u=>u.pathname==='/nearby-stars.html');
            await p.locator('#mw-visit[href*="pillars-of-creation"]').waitFor();
            assert.equal(new URL(p.url()).searchParams.get('stop'),'PillarsOfCreation');
            assert.equal(await p.evaluate(()=>SiteLanguage.read()),'pt');
            assert.deepEqual(files,[]);
        }else if(['no-webgl','no-gzip',239].includes(scenario)){
            assert(await p.isHidden('#photo-toggle'));
            await p.tap('[data-band="2"]');
            await p.locator('#divider').waitFor();
            if(scenario==='no-webgl'){
                await p.setViewportSize({width:320,height:568});
                await p.waitForFunction(()=>{
                    const line=getComputedStyle(document.querySelector('#divider'),'::before');
                    const top=parseFloat(line.top),end=innerHeight-parseFloat(line.bottom);
                    return top>=document.querySelector('#bands').getBoundingClientRect().bottom-1&&
                        end<=document.querySelector('.notes').getBoundingClientRect().top+1&&end>top+42;
                });
            }
            assert.deepEqual(files,[]);
        }else if(cancelling){
            const start=p.waitForRequest(r=>r.url().includes(full));
            await toggle();await start;
            if(scenario==='band')await p.tap('[data-band="1"]');
            else if(scenario==='escape')await p.keyboard.press('Escape');
            else await toggle();
            await p.waitForFunction(()=>volumeTest.aborts===1);
            release();
            await plate();
            if(scenario==='band')await p.locator('body[data-band="1"] #flat-space').waitFor();
            assert.equal(await p.getAttribute('#photo-toggle','aria-busy'),null);
            assert.deepEqual(await p.evaluate(()=>volumeTest.textures),[]);
            await toggle();await volume();
        }else if(['503','bad-size','oversize','bad-gzip','frame','gl-error'].includes(scenario)){
            await toggle();await p.locator('#notice').waitFor();await plate();
            assert.equal(await p.getAttribute('body','data-lighting'),null);
            await toggle();await volume();
        }else if(scenario.startsWith?.('lost')){
            await toggle();await volume();
            await p.evaluate(()=>{
                window.loss=document.querySelector('#space').getContext('webgl2').getExtension('WEBGL_lose_context');
                loss.loseContext();
            });
            await plate();
            assert(await p.isHidden('#photo-toggle'));
            if(scenario==='lost-then-compare'){
                await p.tap('[data-band="2"]');
                await p.locator('#divider').waitFor();
            }
            await p.evaluate(()=>loss.restoreContext());
            await p.locator('#photo-toggle').waitFor();
            if(scenario==='lost'){
                const state=await volume();assert(state.frames>=2);
            }else{
                await plate();assert(await p.isVisible('#divider'));
                assert.equal(files.filter(x=>x===full).length,1);
            }
        }else if(scenario==='close'){
            await toggle();await volume();
            await p.keyboard.press('2');
            await p.waitForFunction(()=>volumeTest.camera?.zoom===2.10);
            // This ordinary left-pillar drag used to put the eye deep
            // inside a foreground cloud. Avoid a blank settled frame.
            await p.mouse.move(385,265);await p.mouse.down();
            await p.mouse.move(539,140,{steps:5});await p.mouse.up();
            await p.waitForFunction(()=>Math.abs(volumeTest.camera?.yaw-.349)<.01);
            const log=await p.evaluate(()=>volumeTest);
            assert(Math.abs(log.camera.pitch+.584)<.01);
            assert.equal(log.camera.zoom,2.10);
            assert.equal(log.error,0);
            assert(log.detail,'Close orbit lost the pillar');
        }else if(scenario==='resume'){
            await toggle();await volume();
            await p.tap('[data-stop="2"]');
            await p.waitForFunction(()=>volumeTest.camera?.zoom===2.52);
            await p.keyboard.press('ArrowLeft');
            await p.waitForFunction(()=>Math.abs(volumeTest.camera?.yaw-.33)<.0001);
            const saved=await p.evaluate(()=>history.state?.deepView?.data);
            assert.equal(saved?.stop,2);
            assert(Math.abs(saved.state.yaw-.33)<.0001);
            await p.reload();await volume();
            await p.waitForFunction(()=>Math.abs(volumeTest.camera?.yaw-.33)<.0001);
            await toggle();await plate();
            assert(await p.evaluate(()=>history.state?.deepView?.data?.flat));
            const n=files.length;
            await p.reload();await plate();
            assert.equal(await p.getAttribute('#photo-toggle','aria-busy'),null);
            assert.equal(files.length,n);
        }else if(scenario==='hidden-resume'||scenario==='band-resume'){
            if(scenario==='band-resume'){
                await p.tap('[data-band="1"]');
                await p.locator('body[data-band="1"] #flat-space').waitFor();
            }
            await toggle();await volume();
            await p.waitForFunction(()=>history.state?.deepView?.data?.flat===false);
            if(scenario==='hidden-resume'){
                // Simulate a background reload without modifying the saved history.
                await p.addInitScript(()=>Object.defineProperty(document,'hidden',{value:true,configurable:true}));
                await p.reload();await plate();
                assert.equal(await p.evaluate(()=>volumeTest.requests),0);
                await p.evaluate(()=>{
                    delete document.hidden;
                    document.dispatchEvent(new Event('visibilitychange'));
                });
                await volume();
                assert.equal(files.length,4);
            }else{
                // An explicit request for the same MIRI plate supersedes a saved orbit.
                delayMiri=true;
                await Promise.all([p.waitForRequest(r=>r.url().includes('weic2218a.jpg')),
                    p.reload({waitUntil:'domcontentloaded'})]);
                await plate();
                await p.tap('[data-band="1"]');release();
                await p.locator('body[data-band="1"] #flat-space').waitFor();
                assert.equal(await p.evaluate(()=>volumeTest.requests),0);
                assert.equal(files.length,2);
            }
        }else if(scenario==='cycles'){
            // The accessible name must follow the visible action across breakpoints.
            const action=p.locator('#photo-toggle');
            for(const width of [360,820]){
                await p.setViewportSize({width,height:520});
                const name=(await action.innerText()).trim();
                assert(name);
                assert.equal(await p.getByRole('button',{name,exact:true}).and(action).count(),1);
            }
            for(let i=0;i<5;i++){
                await toggle();await volume();await toggle();await plate();
                const log=await p.evaluate(()=>volumeTest);
                assert.equal(log.textures.length,log.deleted);
                assert.equal(log.disposed,log.programs);
            }
            assert.equal(files.filter(x=>x===full).length,1);
        }else{
            const fallback=['no-light','slow-light','light-upload','shader'].includes(scenario);
            await toggle();const log=await volume(fallback?'original':'integrated');
            const low=typeof scenario==='number'&&scenario<328;
            assert.deepEqual(files.sort(),[low?compact:full,light].sort());
            assert.deepEqual(log.textures[0],low?[128,240,144]:[176,328,200]);
            assert.equal(log.textures.length-log.deleted,fallback?2:3);
            if(low)assert(log.textures.flat().every(n=>n<=scenario));
            if(scenario==='shader'||scenario==='light-upload')assert.equal(log.disposed,1);
            if(scenario==='slow-light')assert(log.lightAborted);
            if(!fallback){
                await p.waitForFunction(()=>volumeTest.frames>=2&&volumeTest.lastWidth===innerWidth);
                assert(log.firstWidth<820);
            }
        }
        release();
        assert.deepEqual(errors,[]);
        await ctx.close();
        console.log('Pillars passed',scenario);
    }
});
