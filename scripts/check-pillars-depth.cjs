'use strict';
// Additional checks for the desktop-only path. Use a loopback-only Chromium
// environment. Existing compact, standard and photograph tests are separate.
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const {run}=require('./browser-test-server.cjs');
const url='/pillars-of-creation.html?from=gallery&lang=zh';
const heavy=['depth.js','nebula.bin','webb-peaks.bin'];
const standard=['pillars-volume.bin','light.bin'];
function instrument(scenario){
    const info=window.depthCheck={uploads:[],allocated:{},freed:{},draws:0,points:0,frames:[],injected:false};
    const proto=WebGL2RenderingContext.prototype;
    const patch=(name,call)=>{
        const original=proto[name];
        proto[name]=function(...args){return call(this,args,()=>original.apply(this,args))};
    };
    function inject(name){
        if(info.injected||scenario!==name)return false;
        info.injected=true;
        return true;
    }
    if(scenario==='save-data')Object.defineProperty(navigator,'connection',{value:{saveData:true}});
    if(scenario==='slow-network')Object.defineProperty(navigator,'connection',{value:{effectiveType:'3g'}});
    if(scenario==='two-cores')Object.defineProperty(navigator,'hardwareConcurrency',{value:2});
    if(scenario==='low-memory')Object.defineProperty(navigator,'deviceMemory',{value:4});
    for(const type of ['Buffer','Texture','Program','Shader','Framebuffer','Renderbuffer','VertexArray']){
        info.allocated[type]=info.freed[type]=0;
        patch('create'+type,(_,a,fn)=>{const result=fn();if(result)info.allocated[type]++;return result});
        patch('delete'+type,(_,a,fn)=>{if(a[0])info.freed[type]++;return fn()});
    }
    patch('texImage3D',(gl,a,fn)=>{
        info.uploads.push(a.slice(3,6));
        if(a[3]===112&&inject('upload'))throw Error('Injected region upload failure');
        return fn();
    });
    patch('shaderSource',(_,a,fn)=>{
        if(a[1].includes('sampler2D cluster')&&inject('shader'))a[1]+='\n#error test HD shader\n';
        if(a[1].includes('gl_PointCoord')&&inject('stars'))a[1]+='\n#error test HD stars\n';
        return fn();
    });
    patch('checkFramebufferStatus',(gl,a,fn)=>inject('framebuffer')?gl.FRAMEBUFFER_INCOMPLETE_ATTACHMENT:fn());
    patch('drawArrays',(g,a,fn)=>{
        if(a[0]===g.POINTS){
            info.points++;
            if(inject('star-frame'))throw Error('Injected star draw failure');
        }else if(a[0]===g.TRIANGLES&&info.points>0){
            if(inject('frame')||(info.draws>0&&inject('settled')))throw Error('Injected volume draw failure');
            if(inject('gl-error'))a[2]=-1;
            info.draws++;
        }
        return fn();
    });
    document.addEventListener('DOMContentLoaded',()=>{
        const setup=CloudRenderer.setup;
        CloudRenderer.setup=(gl,model)=>{
            const draw=setup(gl,model);
            return Object.assign(s=>{
                draw(s);
                const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
                if(!info.first&&draw.lighting==='depth'){
                    const px=new Uint8Array(width*height*4);
                    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,px);
                    let warm=0,cool=0,dark=0;
                    for(let i=0;i<px.length;i+=4){
                        if(px[i]>90&&px[i]>px[i+2]*1.1)warm++;
                        if(px[i+2]>88&&px[i+2]>px[i]*1.28)cool++;
                        if(px[i+1]<34)dark++;
                    }
                    const n=width*height;
                    info.first={warm:warm/n,cool:cool/n,dark:dark/n,error:gl.getError()};
                }
                info.frames.push({kind:draw.lighting,moving:s.moving,width,height,state:{...s.state}});
            },draw);
        };
    });
}

run(async(browser,baseURL)=>{
    const tests=['desktop','touch','save-data','low-memory','two-cores','slow-network','module-error','binary-503','bad-gzip','wrong-header',
        'short-stars','oversize-stars','shader','stars','upload','framebuffer','star-frame','frame','settled','gl-error',
        'pending-module','cancel','band','escape','lost-pending','lost','lost-compare','all-failed'];
    for(const scenario of tests){
        const ctx=await browser.newContext({baseURL,viewport:{width:1024,height:580},deviceScaleFactor:1,
            reducedMotion:'reduce',locale:'zh-CN',hasTouch:scenario==='touch',serviceWorkers:'block'});
        const p=await ctx.newPage();
        p.setDefaultTimeout(90000);
        const errors=[],files=[],external=[];
        p.on('pageerror',e=>errors.push(e.message));
        await p.addInitScript(instrument,scenario);
        const pending=['pending-module','cancel','escape','band','lost-pending'].includes(scenario);
        let unlock,signal;
        const release=new Promise(resolve=>unlock=resolve);
        const started=new Promise(resolve=>signal=resolve);
        await ctx.route('**/*',async route=>{
            const u=new URL(route.request().url());
            if(u.origin!==baseURL){external.push(u.hostname);return route.abort()}
            const file=u.pathname.split('/').pop();
            if([...heavy,...standard].includes(file))files.push(file);
            if(pending&&file===(scenario==='pending-module'?'depth.js':'nebula.bin')){
                signal();await release;
                if(p.isClosed())return;
            }
            if(file==='depth.js'&&scenario==='module-error')return route.fulfill({status:404});
            if(file==='nebula.bin'){
                if(['binary-503','all-failed'].includes(scenario))return route.fulfill({status:503});
                if(scenario==='bad-gzip')return route.fulfill({body:'truncated'});
                if(scenario==='wrong-header')return route.fulfill({body:gzipSync(Buffer.alloc(40632336))});
            }
            if(file==='webb-peaks.bin'){
                if(scenario==='short-stars')return route.fulfill({body:gzipSync('x')});
                if(scenario==='oversize-stars')return route.fulfill({body:gzipSync(Buffer.alloc(93609))});
            }
            if(file===standard[0]&&scenario==='all-failed')return route.fulfill({status:503});
            return route.continue();
        });
        const plates=()=>p.waitForSelector('body[data-scene=ready][data-flat=true] #flat-space');
        const volume=async(kind,after=0)=>{
            await p.waitForFunction(([kind,after])=>{
                const last=depthCheck.frames.at(-1);
                return depthCheck.frames.length>after&&last?.kind===kind&&!last.moving&&
                    document.body.dataset.lighting===kind&&document.body.dataset.flat==='false'&&
                    document.querySelector('#flat-space').hidden;
            },[kind,after]);
            return p.evaluate(()=>depthCheck);
        };
        try{
            await p.goto(url);
            await plates();
            assert.deepEqual(files,[]);
            assert.equal((await p.evaluate(()=>depthCheck.allocated.Program)),0);
            const low=['touch','save-data','low-memory','slow-network','two-cores'].includes(scenario);
            if(!low){
                assert(await p.evaluate(()=>CloudObject.supportsDetail(document.querySelector('#space').getContext('webgl2').getParameter(WebGL2RenderingContext.MAX_3D_TEXTURE_SIZE))),
                    'This test needs a fine pointer, at least four logical cores and a desktop memory profile');
            }
            await p.click('#photo-toggle');
            if(pending){
                let deadline;
                try{
                    await Promise.race([started,new Promise((_,reject)=>deadline=setTimeout(()=>reject(Error('Missing pending request')),12000))]);
                }finally{clearTimeout(deadline)}
                if(scenario==='lost-pending'){
                    await p.evaluate(()=>{
                        window.lose=document.querySelector('#space').getContext('webgl2').getExtension('WEBGL_lose_context');
                        lose.loseContext();
                    });
                    await p.waitForSelector('body[data-render=photo][data-flat=true] #flat-space');
                    await p.evaluate(()=>lose.restoreContext());
                    await p.waitForSelector('body[data-render=volume][data-flat=true] #photo-toggle');
                }else if(scenario==='band')await p.click('[data-band="2"]');
                else if(scenario==='escape')await p.keyboard.press('Escape');
                else await p.click('#photo-toggle');
                unlock();
                if(scenario==='band')await p.waitForSelector('#divider');
                await plates();
                await p.waitForLoadState('networkidle');
                assert.equal(await p.evaluate(()=>depthCheck.frames.length),0);
                assert(!files.some(f=>standard.includes(f)));
                if(scenario==='pending-module')assert.deepEqual(files,['depth.js']);
                assert.equal(await p.getAttribute('#photo-toggle','aria-busy'),null);
                if(scenario==='lost-pending'){
                    await p.click('#photo-toggle');await volume('depth');
                    await p.click('#photo-toggle');await plates();
                }
            }else if(scenario==='all-failed'){
                await p.waitForSelector('#notice[data-t=modelFailure]');
                await plates();
                assert(files.includes('nebula.bin')&&files.includes(standard[0]));
            }else if(scenario==='desktop'||scenario.startsWith('lost')){
                const first=await volume('depth');
                assert.deepEqual([...files].sort(),[...heavy].sort());
                assert.deepEqual(first.uploads,[[160,256,208],[64,64,64],[112,128,96]]);
                assert(first.first.warm>.006&&first.first.cool>.025&&first.first.dark>.13);
                assert.equal(first.first.error,0);
                assert.equal(first.points,first.draws);
                assert(first.frames[0].moving&&first.frames[0].width<first.frames.at(-1).width);
                if(scenario==='desktop'){
                    await p.keyboard.press('ArrowRight');
                    const turned=await volume('depth',first.frames.length);
                    assert.notEqual(first.frames.at(-1).state.yaw,turned.frames.at(-1).state.yaw);
                    await p.locator('#depth-quality').press('Enter');
                    const normal=await volume('integrated',turned.frames.length);
                    assert.deepEqual(normal.frames.at(-1).state,turned.frames.at(-1).state);
                    await p.locator('#depth-quality').press('Enter');
                    const hd=await volume('depth',normal.frames.length);
                    assert.deepEqual(hd.frames.at(-1).state,normal.frames.at(-1).state);
                    assert.equal(await p.getAttribute('#depth-quality','aria-pressed'),'true');
                    await p.click('[data-band="2"]');await p.waitForSelector('#divider');
                    await plates();
                }else{
                    await p.evaluate(()=>{
                        window.lose=document.querySelector('#space').getContext('webgl2').getExtension('WEBGL_lose_context');
                        lose.loseContext();
                    });
                    await p.waitForSelector('body[data-render=photo][data-flat=true] #flat-space');
                    if(scenario==='lost-compare'){
                        await p.click('[data-band="2"]');await p.waitForSelector('#divider');
                    }
                    await p.evaluate(()=>lose.restoreContext());
                    if(scenario==='lost')await volume('depth',first.frames.length);
                    else{
                        await p.waitForSelector('body[data-render=volume][data-flat=true] #divider');
                        assert.equal(await p.evaluate(()=>depthCheck.frames.length),first.frames.length);
                        assert.equal(files.length,3);
                    }
                }
            }else{
                const result=await volume('integrated');
                if(low)assert.deepEqual([...files].sort(),[...standard].sort());
                else{
                    assert(files.includes('depth.js')&&files.includes(standard[0]));
                    if(tests.indexOf(scenario)>=tests.indexOf('shader'))assert(result.injected);
                }
                await p.click('#photo-toggle');await plates();
            }
            if(!scenario.startsWith('lost')){
                const result=await p.evaluate(()=>depthCheck);
                assert.deepEqual(result.allocated,result.freed,'Leaked GL handle in '+scenario);
            }
            assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
            console.log('M16 desktop passed',scenario);
        }catch(error){
            console.error('Failure in',scenario,files,errors,external);
            throw error;
        }finally{
            unlock();
            await ctx.close();
        }
    }
});
