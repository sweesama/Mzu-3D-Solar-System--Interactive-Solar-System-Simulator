'use strict';
// Exercise real input and the production shaders, including the failure
// paths. The comparison must not reload either plate or leave residual
// camera tilt on one side of the divider.
const assert=require('node:assert/strict');
const {run,switchLanguage}=require('./browser-test-server.cjs');

// Capture the registered canvases at the drawImage boundary. Check the
// actual stellar peaks after the crop and resampling at five positions,
// including the corners where rotation and scale errors are most visible.
async function observePlates(page){
    await page.addInitScript(()=>{
        window.plates=[];
        const draw=CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
            const result=draw.call(this,image,...args);
            if(image instanceof Image&&image.src.includes('/textures/nurseries/'))window.plates.push(this.canvas);
            return result;
        };
    });
}

async function checkAlignment(page,first){
    const stars=first==='weic2320b'?
        [[.066749,.371345],[.837256,.970732],[.971769,.637087],[.191212,.873705],[.114146,.105213]]:
        first==='weic2218d'?
        [[.0904,.3321],[.9811,.6011],[.3695,.2852],[.9409,.7768],[.6068,.0953]]:
        first==='heic0601a'?
        [[.1501533,.1892336],[.8560633,.1584049],[.4850159,.5397877],[.1862951,.8255742],[.8640431,.8640881]]:
        [[.1464450,.2040370],[.8557479,.1783526],[.4658787,.5267981],[.1757349,.8294217],[.8502168,.8416726]];
    const checks=await page.evaluate(coords=>window.plates.map(plate=>{
        const ctx=plate.getContext('2d');
        return coords.map(([u,v])=>{
            const x=u*plate.width,y=v*plate.height;
            const left=Math.floor(x)-6,top=Math.floor(y)-6;
            const data=ctx.getImageData(left,top,13,13).data;
            let peak=-1,offset,background=0;
            for(let i=0;i<169;i++){
                const brightness=(data[4*i]+data[4*i+1]+data[4*i+2])/3;
                const r=Math.hypot(left+i%13+.5-x,top+Math.floor(i/13)+.5-y);
                if(r<4&&brightness>peak){peak=brightness;offset=r}
                if(i%13===0||i%13===12||i<13||i>=156)background+=brightness/48;
            }
            return [Number(offset.toFixed(2)),Math.round(peak-background)];
        });
    }),stars);
    assert.equal(checks.length,2);
    for(const results of checks){
        assert.ok(results.every(([offset,contrast])=>offset<2.2&&contrast>10),first+' offsets and contrasts '+JSON.stringify(results));
    }
}

async function checkControls(page,tag){
    const bad=await page.evaluate(()=>{
        const controls=[...document.querySelectorAll('a#home,button,#divider span')]
            .filter(node=>node.checkVisibility({visibilityProperty:true}));
        const rects=controls.map(node=>node.getBoundingClientRect());
        const result=[];
        controls.forEach((node,i)=>{
            const a=rects[i], name=node.id||node.textContent;
            if(a.x<-.5||a.y<-.5||a.right>innerWidth+.5||a.bottom>innerHeight+.5||
                node.scrollWidth>node.clientWidth+1)result.push([name,'clipped']);
            for(let j=0;j<i;j++){
                const b=rects[j];
                if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&
                   Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
                    result.push([name,'overlaps',controls[j].id||controls[j].textContent]);
            }
        });
        const heading=document.querySelector('.identity').getBoundingClientRect();
        const bands=document.querySelector('#bands').getBoundingClientRect();
        const notes=document.querySelector('.notes').getBoundingClientRect();
        if(heading.right>bands.left&&heading.top<bands.bottom&&heading.bottom>bands.top)
            result.push('heading overlaps controls');
        if(heading.bottom>notes.top)result.push('notes overlap heading');
        return result;
    });
    assert.deepEqual(bad,[],tag+' '+JSON.stringify(bad));
}

run(async(browser,baseURL)=>{
    const failures=[];
    for(const [name,first,other] of [
        ['orion-nebula','heic0601a','eso1006a'],
        ['cosmic-cliffs','weic2205a','carinanebula3'],
        ['pillars-of-creation','weic2218d','weic2218a'],
        ['ring-nebula','weic2320b','weic2320c']
    ]){
        const pillars=first==='weic2218d',ring=first==='weic2320b';
        const images=[];let models=0;
        const page=await browser.newPage({baseURL,viewport:{width:1040,height:710},locale:'zh-CN',
            hasTouch:true,reducedMotion:'reduce'});
        page.setDefaultTimeout(60000);
        page.on('pageerror',error=>failures.push(error.message));
        page.on('console',msg=>{
            if(msg.type()==='error'||/GL_INVALID|shader error/i.test(msg.text()))failures.push(msg.text().slice(0,260));
        });
        page.on('response',res=>{if(res.status()>=400)failures.push(res.url())});
        await page.route('**/*',route=>{
            const url=new URL(route.request().url());
            if(url.origin!==baseURL)return route.abort();
            if(url.pathname.endsWith('/pillars-volume.bin'))models++;
            else if(url.pathname.includes('/textures/nurseries/'))images.push(url.pathname.split('/').pop());
            return route.continue();
        });
        await observePlates(page);
        await page.goto('/'+name+'.html?from=gallery&lang=zh');
        await page.locator('body[data-scene="ready"] #space').waitFor();
        assert.equal(await page.getAttribute('body','data-render'),'volume');
        assert.deepEqual(images,[first+'.jpg']);
        assert.equal(new URL(await page.getAttribute('#home','href'),page.url()).searchParams.get('deep'),'1');
        await checkControls(page,name+' desktop');
        if(pillars||ring){
            assert.equal(models,0);
            assert.equal(await page.getAttribute('body','data-flat'),'true');
            await page.tap('#photo-toggle');
            await page.waitForSelector('body[data-flat=false] #flight');
            assert.equal(models,pillars?1:0);
        }
        await page.keyboard.press('2');
        await page.waitForSelector('[data-stop="1"][aria-pressed="true"]');
        if(!pillars&&!ring){
            const pivot=page.locator('#pivot');
            await pivot.click();
            assert.equal(await pivot.getAttribute('aria-pressed'),'true');
            await page.keyboard.press('ArrowLeft');
            await page.click('#photo-toggle');
            assert.ok(await pivot.isHidden(),'Pivot should be unavailable on photographs');
            await page.click('#photo-toggle');
            assert.equal(await pivot.getAttribute('aria-pressed'),'false');
        }
        await page.click('#plus');
        await page.click('#minus');
        await page.click('#flight');
        await page.waitForFunction(()=>document.body.dataset.flight==='running');
        await page.click('#flight');
        assert.equal(await page.getAttribute('body','data-flight'),'paused');
        await page.click('#flight');
        await page.mouse.move(500,334);
        await page.mouse.down();await page.mouse.move(570,362);await page.mouse.up();
        assert.equal(await page.getAttribute('body','data-flight'),'idle');
        await page.click('#reset');
        await page.click('#photo-toggle');
        assert.equal(await page.getAttribute('body','data-flat'),'true');
        await page.click('#photo-toggle');
        assert.equal(await page.getAttribute('body','data-flat'),'false');
        assert.deepEqual(images,[first+'.jpg']);
        await page.click('[data-band="2"]');
        await page.locator('#divider').waitFor();
        await checkAlignment(page,first);
        assert.equal(await page.getAttribute('body','data-flat'),'true');
        assert.ok(await page.locator('#flight').isHidden());
        await page.locator('#divider span').dragTo(page.locator('#space'),{targetPosition:{x:750,y:350}});
        assert.ok(Number(await page.locator('#divider').getAttribute('aria-valuenow'))>65);
        await page.locator('#divider').press('Home');
        assert.equal(await page.locator('#divider').getAttribute('aria-valuenow'),'5');
        await page.keyboard.press('Escape');
        await page.locator('button[data-band="1"]').tap();
        await page.locator('body[data-band="1"] #space').waitFor();
        await page.locator('button[data-band="0"]').tap();
        await page.locator('button[data-band="1"]').tap();
        assert.deepEqual(images,[first+'.jpg',other+'.jpg']);
        await page.locator('#sources').click();
        assert.equal(await page.locator('#credits a').count(),pillars||ring?5:3);
        await page.keyboard.press('Escape');
        await page.locator('button[data-band="2"]').tap();
        await page.locator('#reset').tap();
        for(const [width,height] of [[320,640],[390,844],[667,375],[844,390],[1024,720]]){
            await page.setViewportSize({width,height});
            for(const lang of ['en','pt','es','zh']){
                await switchLanguage(page,lang);
                await checkControls(page,[name,width,lang].join(' '));
            }
        }
        if(!pillars&&!ring){
            await page.click('#photo-toggle');
            for(const [width,height] of [[320,568],[568,320],[390,844]]){
                await page.setViewportSize({width,height});
                for(const lang of ['en','pt','es','zh']){
                    await switchLanguage(page,lang);
                    await checkControls(page,[name,'3D',width,lang].join(' '));
                }
            }
        }
        if(pillars||ring){
            // Both start on a plate. Only an explicit resume should reload
            // their orbit renderer, and it must stay paused until Play.
            await page.click('#photo-toggle');
            await page.waitForSelector('body[data-flat=false] #flight');
            await page.click('#flight');
            await page.waitForSelector('body[data-flight=running] #flight');
            await page.click('#flight');
            await page.waitForSelector('body[data-flight=paused] #flight');
            await page.goto('/passport.html?lang=zh#deep-log');
            const id=pillars?'PillarsOfCreation':'RingNebula';
            await page.click('#deep-log [data-resume="'+id+'"]');
            await page.waitForSelector('body[data-flat=false][data-flight=paused] #flight');
            assert.equal(new URL(await page.getAttribute('#home','href'),page.url()).pathname,'/passport.html');
            await page.click('#flight');
            await page.waitForSelector('body[data-flight=running] #flight');
        }
        await page.close();
        console.log(name,'3D, tour, registration controls, four languages and responsive layout passed');
    }
    const fallback=await browser.newPage({baseURL,viewport:{width:375,height:812}});
    fallback.on('pageerror',e=>failures.push(e.message));
    await fallback.addInitScript(()=>{
        const native=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(kind,...rest){
            return kind==='webgl2'?null:native.call(this,kind,...rest);
        };
    });
    await fallback.route('**/eso1006a.jpg',route=>route.abort());
    await fallback.goto('/orion-nebula.html?lang=en');
    await fallback.waitForSelector('body[data-render="photo"] #flat-space');
    await fallback.click('[data-band="2"]');
    await fallback.locator('#notice').waitFor();
    assert.equal(await fallback.getAttribute('body','data-band'),'0');
    await fallback.unroute('**/eso1006a.jpg');
    await fallback.click('[data-band="2"]');
    await fallback.locator('#divider').waitFor();
    await fallback.route('**/weic2205a.jpg',route=>route.abort());
    await fallback.goto('/cosmic-cliffs.html?lang=zh');
    await fallback.locator('#retry').waitFor();
    assert.ok(await fallback.locator('#home').isVisible());
    await fallback.unroute('**/weic2205a.jpg');
    await fallback.locator('#retry').click();
    await fallback.waitForSelector('body[data-render="photo"] #flat-space');
    await fallback.goto('/pillars-of-creation.html?from=galaxy&lang=zh');
    await fallback.waitForSelector('body[data-render=photo] #flat-space');
    await fallback.click('button[data-band="2"]');
    await fallback.waitForSelector('#divider');
    assert.equal(new URL(await fallback.getAttribute('#home','href'),fallback.url()).searchParams.get('stop'),'PillarsOfCreation');
    assert(await fallback.isHidden('#photo-toggle'));
    await fallback.close();

    const noWorker=await browser.newPage({baseURL,viewport:{width:390,height:844}});
    noWorker.on('pageerror',e=>failures.push(e.message));
    await noWorker.addInitScript(()=>{
        window.Worker=class { constructor(){ throw new DOMException('Worker blocked','SecurityError') } };
    });
    await noWorker.goto('/orion-nebula.html?lang=zh');
    await noWorker.waitForSelector('body[data-render="photo"] #flat-space');
    await noWorker.waitForFunction(()=>{
        const surface=document.querySelector('#flat-space');
        return surface.width>300&&surface.getContext('2d').getImageData(surface.width/2,surface.height/2,1,1).data[0]>30;
    });
    await noWorker.close();
    assert.deepEqual(failures,[]);
    console.log('2D fallback, interrupted downloads and retry passed');
});
