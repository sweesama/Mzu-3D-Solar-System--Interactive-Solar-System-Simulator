'use strict';
// Run separately from the 2D plate test. Use a real local origin, Chromium
// and the existing user controls. The hooks observe GL and inject failures,
// without faking renderer state, frame clocks, image bytes on success or URLs.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {run,switchLanguage}=require('./browser-test-server.cjs');
const mapURL='/nearby-stars.html?view=galaxy&lang=en&from=gallery';
const direct=mapURL+'&mw3d=1';
const valid=['gallery','roundtrip','nearby','language','touch','link','trail','plates','dust','orbit','flight','help','cycle','ram','save'];
const failures=['webgl','float','gzip','module','css','worker','binary','short','corrupt','upload','shader',
    'probe','draw','after','fence','loss','cancel','leave'];
const cases=[...valid,...failures];
const select=process.argv.length>2?process.argv.slice(2):cases;
for(const k of select)assert(cases.includes(k),k);

function before(key){
    const set=(o,k,value)=>Object.defineProperty(o,k,{configurable:true,value});
    set(navigator,'deviceMemory',key==='ram'?2:8);
    set(navigator,'connection',{saveData:key==='save',effectiveType:'4g'});
    const state=window.testDisk={draws:0,points:0,frames:[],injected:false,counts:{}};
    const once=k=>{
        if(state.injected||key!==k)return false;
        state.injected=true;
        return true;
    };
    if(key==='webgl'){
        const ctx=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...rest){
            if(type==='webgl2'){state.injected=true;return null}
            return ctx.call(this,type,...rest);
        };
    }
    if(key==='gzip')set(window,'DecompressionStream',undefined);
    const gl=WebGL2RenderingContext.prototype;
    const patch=(key,f)=>{
        const original=gl[key];
        gl[key]=function(...args){return f(this,args,()=>original.apply(this,args))};
    };
    for(const resource of ['Texture','Program','Shader','Buffer','Framebuffer','VertexArray','Sync']){
        state.counts[resource]=0;
        patch(resource==='Sync'?'fenceSync':'create'+resource,(_,a,next)=>{
            const r=next();if(r)state.counts[resource]++;return r;
        });
        patch('delete'+resource,(_,a,next)=>{if(a[0])state.counts[resource]--;return next()});
    }
    patch('clientWaitSync',(g,a,next)=>once('fence')?g.WAIT_FAILED:next());
    patch('getExtension',(_,a,next)=>a[0]==='EXT_color_buffer_float'&&once('float')?null:next());
    patch('texImage3D',(_,a,next)=>{
        if(a[3]===64&&once('upload'))throw Error('Injected galaxy field upload failure');
        return next();
    });
    patch('shaderSource',(_,a,next)=>{
        if(a[1].includes('vec4 nearT')&&once('shader'))a[1]+='\n#error injected_test\n';
        return next();
    });
    patch('drawArrays',(g,a,next)=>{
        if(a[0]===g.POINTS){
            if(once('probe'))return; // legal draw sequence, missing one layer
            state.points=a[2];
            state.draws++;
        }
        const live=g.canvas.id==='disk-canvas'&&a[0]===g.TRIANGLES&&!g.getParameter(g.FRAMEBUFFER_BINDING);
        if(live&&(once('draw')||state.frames.length>0&&once('after')))g.enable(0xffffffff);
        const result=next();
        if(live){
            const w=g.drawingBufferWidth,h=g.drawingBufferHeight;
            const data={w,h,points:state.points};
            if(['dust','gallery','link'].includes(key)){
                const height=Math.max(1,Math.floor(h*.58)),rgba=new Uint8Array(w*height*4);
                g.readPixels(0,Math.floor((h-height)/2),w,height,g.RGBA,g.UNSIGNED_BYTE,rgba);
                let sum=0,bright=0,max=0;
                for(let i=0;i<rgba.length;i+=4){
                    const y=(rgba[i]+2*rgba[i+1]+rgba[i+2])/4;
                    sum+=y;if(y>115)bright++;max=Math.max(max,y);
                }
                Object.assign(data,{mean:sum/(w*height),bright,max});
            }
            state.frames.push(data);
        }
        return result;
    });
}

async function inspect(p){
    return p.evaluate(()=>({
        query:Object.fromEntries(new URLSearchParams(location.search)),
        root:{...document.querySelector('#milky')?.dataset},
        disk:{...document.getElementById('disk')?.dataset},
        frame:testDisk.frames.at(-1),frames:testDisk.frames.length,
        counts:testDisk.counts,injected:testDisk.injected,draws:testDisk.draws
    }));
}
async function layout(p){
    const bad=await p.evaluate(()=>{
        const hits=[];
        const disk=document.getElementById('disk');
        const selector='header :is(button,a),'+(disk?'#disk':'#milky')+' :is(button,a):not(dialog *)';
        for(const el of document.querySelectorAll(selector)){
            const r=el.getBoundingClientRect();
            if(!r.width||getComputedStyle(el).visibility==='hidden')continue;
            const elAt=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
            if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!el.contains(elAt)||
                el.scrollWidth>el.clientWidth+2)hits.push(el.id||el.textContent);
        }
        return hits;
    });
    assert.deepEqual(bad,[],'Controls must be visible and reachable in '+JSON.stringify(p.viewportSize()));
}

async function exercise(browser,baseURL,key){
    const touch=key==='touch',small=touch||key==='language';
    const context=await browser.newContext({baseURL,locale:'en-US',reducedMotion:['orbit','flight'].includes(key)?'no-preference':'reduce',
        serviceWorkers:'block',viewport:small?{width:390,height:844}:{width:920,height:540},
        isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?3:1});
    const p=await context.newPage();
    p.setDefaultTimeout(45000);
    const loads=[],issues=[];
    let unlock;
    const held=new Promise(resolve=>{unlock=resolve});
    p.on('pageerror',e=>issues.push(e.message));
    await p.addInitScript(before,key);
    let injected=false;
    await context.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==baseURL)return route.abort();
        const name=url.pathname;
        loads.push(name);
        if(!name.startsWith('/models/galaxy/'))return route.continue();
        const file=name.split('/').pop();
        const blocker={module:'view.js',worker:'sample.js',binary:'density.bin',css:'view.css'};
        if(!injected&&blocker[key]===file){
            injected=true;
            return route.fulfill({status:404});
        }
        if(!injected&&file==='density.bin'){
            if(key==='short'||key==='corrupt'){
                injected=true;
                const src=fs.readFileSync(path.join(__dirname,'../models/galaxy/density.bin'));
                const field=zlib.gunzipSync(src);
                if(key==='corrupt')field[45201]^=17;
                return route.fulfill({body:zlib.gzipSync(key==='short'?field.subarray(2):field),contentType:'application/octet-stream'});
            }
            if(key==='leave'||key==='cancel'){
                injected=true;
                await held;
                if(p.isClosed())return;
            }
        }
        return route.continue();
    });
    const data=()=>loads.filter(name=>name.startsWith('/models/galaxy/'));
    const count=()=>data().filter(name=>name.endsWith('/density.bin')).length;
    const route=url=>p.goto(url,{waitUntil:'domcontentloaded'});
    const click=s=>touch?p.locator(s).tap():p.locator(s).click();
    const map=()=>p.locator('#milky[data-state=ready]:not([data-volume]) #mw-chart').waitFor();
    const step=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(null)))));
    const still=async(n=0)=>{
        await p.waitForFunction(n=>document.querySelector('#milky[data-volume=ready] #disk[data-frame=still]')&&
            testDisk.frames.length>n,n);
        const state=await inspect(p);
        assert(state.frame.w>1&&state.frame.h>1&&state.frame.points>0);
        return state;
    };
    const next=async selector=>{
        const n=(await inspect(p)).frames;
        await click(selector);
        return still(n);
    };
    const place=async id=>{
        await click('#disk-places');
        const r=await next('#disk-list [data-dest="'+id+'"]');
        assert.equal(r.disk.focus,id);
        return r;
    };
    const gone=async()=>{
        await p.locator('#disk').waitFor({state:'detached'});
        assert.equal(await p.locator('link[href*="/models/galaxy/view.css"]').count(),0);
        const r=await inspect(p);
        assert.equal(r.root.volume,undefined);
        assert(!Object.keys(r.query).some(k=>/^m(w3d|az|el|pc|dust|pins)$/.test(k)));
        return r;
    };
    const enter=async()=>{
        await map();
        assert.deepEqual(data(),[],'No model request before selection');
        await click('#mw-enter3d');
        const r=await still();
        assert.equal(count(),1);
        return r;
    };
    try{
        if(key==='gallery'){
            await route('/?lang=zh&quality=balanced');
            await p.locator('#loading-screen').waitFor({state:'hidden',timeout:125000});
            await p.locator('#sky-hub-guide:visible,#sky-hub-open:visible').first().click();
            await click('#deep-sky .deep-galaxy-card');
            await p.waitForURL('**/nearby-stars.html*');
            const r=await enter();
            assert.equal(r.disk.quality,'full');
            assert.equal(r.disk.focus,'overview');
            assert.equal(r.frame.points,349400);
            assert(r.frame.mean>4&&r.frame.bright>300,'missing galaxy image');
            const pose=await next('#disk-pins button[data-pin=PillarsOfCreation]');
            assert.equal(pose.query.stop,'PillarsOfCreation');
            assert.match(await p.locator('#disk-plane').innerText(),/\+86/);
            await next('[data-viewpoint=side]');
            // A vertical path has zero bounding-box width even with a visible stroke.
            const guide=await p.locator('.disk-drop').evaluate(path=>({
                visibility:getComputedStyle(path).visibility,stroke:getComputedStyle(path).stroke,
                length:path.getTotalLength(),end:path.getPointAtLength(path.getTotalLength()).y,
                foot:document.querySelector('.disk-foot').cy.baseVal.value
            }));
            assert.equal(guide.visibility,'visible');
            assert.notEqual(guide.stroke,'none');
            assert(guide.length>7&&Math.abs(guide.end-guide.foot)<.001);
            await p.locator('.disk-foot').waitFor();
            const url=p.url();
            await click('#disk-photo');
            await p.waitForURL('**/pillars-of-creation.html*');
            await p.locator('#waiting').waitFor({state:'hidden'});
            await p.locator('body[data-scene=ready][data-flat=true][data-band="0"] #flat-space').waitFor();
            assert.match(await p.locator('.catalog').innerText(),/M16.*JWST/);
            assert(!loads.some(f=>/pillars.*\.bin|nebula\.bin|webb-peaks\.bin/.test(f)),'Photo route fetched a volume');
            await click('#home');
            await p.waitForURL(url);
            assert.equal((await still()).disk.focus,'PillarsOfCreation');
        }else if(key==='roundtrip'){
            // Keep one live tab from the localized homepage through both
            // 3D landmarks. Language changes must not replace the camera.
            await route('/zh-cn/?quality=balanced&date=2026-06-21T08:24Z');
            await p.locator('#loading-screen').waitFor({state:'hidden',timeout:125000});
            await click('#sky-hub-guide:visible,#sky-hub-open:visible');
            const home=await p.evaluate(()=>window.navigation?.currentEntry.index);
            await click('#deep-sky .deep-galaxy-card');
            await enter();
            for(const [id,language] of [['PillarsOfCreation','pt'],['RingNebula','fr']]){
                await place(id);
                const pose=await next('[data-viewpoint=side]');
                const index=await p.evaluate(()=>window.navigation?.currentEntry.index);
                await click('#disk-photo');
                const photo=p.locator('body[data-scene=ready][data-flat=true] #flat-space');
                await photo.waitFor();
                await switchLanguage(p,language);
                if(id==='PillarsOfCreation'){
                    await p.reload({waitUntil:'domcontentloaded'});
                    await photo.waitFor();
                }
                await click('a#home');
                const result=await still();
                assert.equal(result.disk.focus,id);
                assert.deepEqual(result.query,{...pose.query,lang:language});
                assert.equal(await p.evaluate(()=>SiteLanguage.read()),language);
                assert.equal(await p.evaluate(()=>window.navigation?.currentEntry.index),index);
            }
            // Toggle between scales and use browser history before the
            // in-app return. The gallery must keep the original home entry.
            const last=p.url();
            await click('#switch-scale');
            await p.locator('body[data-view=nearby] #chart').waitFor();
            await p.goBack();
            await p.waitForURL(last);
            assert.equal((await still()).disk.focus,'RingNebula');
            await p.goForward();
            await p.locator('body[data-view=nearby] #chart').waitFor();
            await click('a#back');
            await p.locator('#deep-sky[open] .deep-galaxy-card').waitFor({timeout:125000});
            assert.equal(await p.evaluate(()=>SiteLanguage.read()),'fr');
            assert.equal(await p.evaluate(()=>window.navigation?.currentEntry.index),home);
            assert.equal(new URL(p.url()).searchParams.get('date'),'2026-06-21T08:24Z');
            await click('#deep-close');
            await route(mapURL);
            await map();
            assert.equal(await p.evaluate(()=>SiteLanguage.read()),'en','explicit new links still win');
        }else if(key==='nearby'){
            await route('/nearby-stars.html?from=gallery&lang=zh');
            await p.locator('body[data-scene=ready][data-view=nearby] #chart').waitFor();
            const origin=await p.getAttribute('body','data-origin');
            const target=await p.getAttribute('body','data-target');
            await click('#switch-scale');
            await enter();
            await place('sun');
            const prev=p.url();
            await click('#disk-go');
            await p.locator('body[data-view=nearby] #chart').waitFor();
            await gone();
            assert.equal(await p.getAttribute('body','data-origin'),origin);
            assert.equal(await p.getAttribute('body','data-target'),target);
            await p.goBack();
            await p.waitForURL(prev);
            assert.equal((await still()).disk.focus,'sun');
            await p.goForward();
            await p.locator('body[data-view=nearby] #chart').waitFor();
            const n=count();
            await click('#switch-scale');
            await map();
            assert.equal(count(),n,'Switching scale must not silently re-open 3D');
        }else if(key==='language'){
            await route(mapURL+'&stop=sun');
            await map();
            await p.setViewportSize({width:320,height:568});
            for(const l of ['zh','pt','es','vi','fr','en']){
                await switchLanguage(p,l);await step();await layout(p);
                assert.equal(await p.locator('#mw-markers .mw-nebula:visible').count(),10);
            }
            await enter();
            const flyNames=new Set();
            for(const l of ['zh','pt','es','vi','fr','en']){
                await switchLanguage(p,l);await step();await layout(p);
                flyNames.add(await p.locator('#disk-fly').innerText());
            }
            assert.equal(flyNames.size,6);
            await place('PillarsOfCreation');
            const headline=new Set();
            for(const l of ['zh','pt','es','vi','fr','en']){
                await switchLanguage(p,l);await step();await layout(p);
                assert.equal(await p.locator('#disk-list button').count(),13);
                assert.equal(await p.locator('#disk-photo').getAttribute('href'),
                    'pillars-of-creation.html?from=galaxy&lang='+l);
                const words=await p.locator('#disk').innerText();
                assert(!/undefined|null/.test(words));
                headline.add(await p.locator('#disk-key').innerText());
                assert.equal((await inspect(p)).disk.focus,'PillarsOfCreation');
            }
            assert.equal(headline.size,6);
            assert.equal(count(),1);
        }else if(key==='touch'){
            await route(direct);
            const r=await still();
            assert.equal(r.disk.quality,'compact');
            assert.equal(r.frame.points,144000);
            assert(r.frame.w*r.frame.h<575000);
            for(const k of ['center','sun','PillarsOfCreation'])
                await p.locator('#disk-pins button[data-pin='+k+']').waitFor();
            await layout(p);
            const input=await context.newCDPSession(p);
            const send=(type,...xy)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:xy.map(([x,y],id)=>({x,y,id}))});
            await send('touchStart',[70,350]);await send('touchMove',[112,387]);await send('touchEnd');
            await p.waitForFunction(()=>new URL(location.href).searchParams.get('maz')!=='318.00');
            await still(r.frames);
            await send('touchStart',[74,315],[205,380]);
            await send('touchMove',[47,295],[260,420]);await send('touchEnd');
            await p.waitForFunction(()=>Number(new URL(location.href).searchParams.get('mpc'))<22000);
            await place('PillarsOfCreation');
            await p.setViewportSize({width:568,height:320});
            await step();await layout(p);
            await click('#disk-exit');await map();await gone();
        }else if(key==='link'){
            await route(direct+'&stop=OmegaCentauri&maz=151.25&mel=-12.2&mpc=15060&mdust=0&mpins=0');
            const r=await still();
            assert.equal(r.disk.focus,'OmegaCentauri');
            assert.equal(r.query.mel,'-12.2');
            assert.equal(r.query.maz,'151.25');
            assert.equal(r.query.mpc,'15060');
            assert.equal(await p.locator('#disk-dust').getAttribute('aria-pressed'),'false');
            assert(!await p.locator('#disk-pins').isVisible());
            assert(r.frame.mean>4&&r.frame.max>120);
            assert(!loads.some(f=>/gaia-face|gaia-detail|opo0928/.test(f)));
            await route(direct+'&stop=notHere&maz=NaN&mpc=9e99&mel=97&mpins=false');
            const v=await still();
            assert.equal(v.disk.focus,'overview');
            assert.equal(v.query.stop,undefined);assert.equal(v.query.mpins,undefined);
            assert.equal(v.query.maz,'318.00');assert.equal(v.query.mpc,'22500');assert.equal(v.query.mel,'24');
        }else if(key==='trail'){
            await route(direct);
            await still();
            await place('CrabNebula');
            await next('[data-viewpoint=top]');
            await next('#disk-dust');
            const r=await next('#disk-labels');
            await route('/passport.html?lang=en#deep-log');
            await click('#deep-log [data-resume=galaxy]');
            await p.waitForURL('**/nearby-stars.html*');
            const a=await still();
            assert.equal(a.disk.focus,'CrabNebula');
            for(const k of ['mpc','maz','mel','mpins','mdust'])assert.equal(a.query[k],r.query[k]);
            await click('#disk-exit');
            await map();
            const n=count();
            await p.reload();await map();assert.equal(count(),n);
        }else if(key==='plates'){
            await route(direct+'&stop=center&band=hubble&compare=spitzer');
            await map();
            await p.locator('#milky[data-band=hubble][data-compare=spitzer] #mw-grip').waitFor();
            assert.deepEqual(data(),[]);
            await click('button[data-mw-stop=overview]');
            await enter();
            await place('center');await click('#disk-go');
            await p.locator('#milky[data-stop=center][data-band=combo] #mw-image-source').waitFor();
            await map();await gone();
            await click('button[data-band=hubble]');await map();
            await click('#mw-compare-toggle');
            await p.locator('#milky[data-compare=spitzer] #mw-grip').waitFor();
            await click('#mw-compare-next');
            await p.locator('#milky[data-compare=chandra] #mw-grip').waitFor();
        }else if(key==='dust'){
            await route(direct+'&stop=edge');
            const a=await still(),b=await next('#disk-dust'),c=await next('#disk-dust');
            assert.equal(a.query.mel,'0');
            assert.equal(b.query.mdust,'0');assert.equal(c.query.mdust,undefined);
            assert(b.frame.mean>a.frame.mean*1.08&&b.frame.bright>a.frame.bright);
            assert.deepEqual(a.frame,c.frame);
            console.log('Edge-on aperture',JSON.stringify({dust:a.frame,unobscured:b.frame}));
        }else if(key==='flight'){
            await route(direct);
            const a=await still();
            await click('#disk-fly');
            await p.waitForSelector('#disk[data-flight=running][data-leg=inbound]');
            await click('#disk-fly');
            await p.waitForSelector('#disk[data-flight=paused]');
            const frozen=await still(a.frames);
            await step();await step();
            assert.equal((await inspect(p)).frames,frozen.frames,'Paused camera is still drawing');
            assert.equal(frozen.query.stop,'center');
            await click('#disk-fly');
            await p.waitForSelector('#disk[data-flight=idle][data-frame=still] #disk-go:visible');
            const end=await still(frozen.frames);
            assert.equal(end.query.mel,'35');
            assert.equal(end.query.mpc,'3100');
            assert.equal(count(),1,'Flight reloaded the volume');
            await click('#disk-go');await gone();
            await p.waitForSelector('#milky[data-state=ready][data-stop=center]');
            await p.emulateMedia({reducedMotion:'reduce'});
            await route(direct);
            const start=await still(),skip=await next('#disk-fly');
            assert.equal(skip.disk.flight,'idle');
            assert.equal(skip.query.mpc,end.query.mpc);
            assert.equal(skip.frames,start.frames+1,'Reduced motion should skip the journey');
        }else if(key==='orbit'||key==='help'){
            await route(direct);
            const a=await still();
            assert.equal(await p.locator('#disk-orbit').getAttribute('aria-pressed'),'false');
            if(key==='orbit'){
                await click('#disk-orbit');
                await p.waitForFunction(()=>testDisk.frames.length>4);
                const b=await inspect(p);
                assert.equal(b.disk.frame,'motion');
                assert(b.frame.points<a.frame.points);
                await click('#disk-orbit');
                await p.waitForFunction(()=>new URL(location.href).searchParams.get('maz')!=='318.00');
                await still(b.frames);
                await click('[data-viewpoint=top]');
                await p.waitForFunction(()=>document.getElementById('disk-angle').innerText.endsWith('+90°'));
                await still();
            }else{
                await click('#help');await p.locator('#disk-about[open]').waitFor();
                await p.keyboard.press('Escape');await p.locator('#disk-about').waitFor({state:'hidden'});
                await p.focus('#disk-canvas');
                await p.keyboard.press('ArrowRight');await p.keyboard.press('=');
                await p.waitForFunction(()=>new URL(location.href).searchParams.get('maz')==='325.00');
                const b=await still(a.frames);
                assert(+b.query.mpc<22500);
                await p.mouse.move(380,140);await p.mouse.down();
                await p.mouse.move(457,180,{steps:5});await p.mouse.up();
                await p.waitForFunction(()=>new URL(location.href).searchParams.get('maz')!=='325.00');
                await p.mouse.wheel(0,240);
                await p.waitForFunction(n=>+new URL(location.href).searchParams.get('mpc')>n,+b.query.mpc);
                await p.keyboard.press('Escape');await map();await gone();
            }
        }else if(key==='cycle'){
            await route(mapURL);
            for(let i=0;i<3;i++){
                await map();await click('#mw-enter3d');await still();
                const before=await inspect(p);
                assert(before.counts.Program===3&&before.counts.Texture===6);
                await click('#disk-exit');await map();
                const r=await gone();
                assert(Object.values(r.counts).every(n=>n===0),JSON.stringify(r.counts));
                assert.equal(await p.locator('#mw-enter3d:focus').count(),1);
            }
        }else if(key==='ram'||key==='save'){
            await route(mapURL);const r=await enter();
            assert.equal(r.disk.quality,'compact');
            assert.equal(r.frame.points,144000);
        }else{
            await route(key==='cancel'||key==='leave'?mapURL:direct);
            if(key==='cancel'||key==='leave'){
                await map();
                await Promise.all([p.waitForRequest('**/models/galaxy/density.bin*'),click('#mw-enter3d')]);
                await click(key==='cancel'?'#mw-model-message button':'#switch-scale');
                if(key==='cancel')await map();
                else await p.locator('body[data-view=nearby] #chart').waitFor();
                unlock();
                await step();await gone();
                assert(injected);
                assert(!await p.locator('#mw-model-message').isVisible());
            }else{
                if(key==='loss'||key==='after'||key==='fence'){
                    await still();
                    if(key==='fence')await click('#disk-orbit');
                    else if(key==='after')await click('#disk-labels');
                    else await p.locator('#disk-canvas').evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
                }
                await p.locator('#milky:not([data-volume]) #mw-model-message').waitFor();
                await map();
                const r=await gone();
                assert(injected||r.injected||key==='loss'||key==='gzip','The fault must actually be injected');
                if(['webgl','float','gzip','module'].includes(key))assert.equal(count(),0);
                assert(await p.locator('#mw-enter3d').isVisible());
                await click('#mw-model-message button');
                if(['binary','loss','probe'].includes(key)){
                    await click('#mw-enter3d');
                    assert.equal((await still()).disk.quality,'full');
                }
            }
        }
        assert.deepEqual(issues,[],'Uncaught page errors');
        console.log('Galaxy passed',key,count(),'field requests');
    }catch(e){
        console.error('Galaxy failed',key,issues,data(),await inspect(p).catch(()=>null));
        throw e;
    }finally{
        unlock();await context.close();
    }
}
run(async(browser,baseURL)=>{
    const failed=[];
    for(const key of select){
        try{await exercise(browser,baseURL,key)}
        catch(e){failed.push(key);console.error(e)}
    }
    if(failed.length)assert.fail('Galaxy 3D checks failed: '+failed.join(', '));
});
