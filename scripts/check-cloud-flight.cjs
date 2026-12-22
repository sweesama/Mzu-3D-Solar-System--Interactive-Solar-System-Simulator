'use strict';
// Guard the scientific data, camera motion, lazy loading and visible frames.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {run,switchLanguage}=require('./browser-test-server.cjs');
const targets=['Homunculus','Orion','Rosette'];
const peaks={Orion:[.1636357,.0729078],Rosette:[.0487395,.0329772]};
const data={};
for(const id of targets){
    const buffer=fs.readFileSync(path.resolve(__dirname,'../models/cloud-flight',id+'.bin'));
    assert(buffer.length<1700000);
    const raw=zlib.gunzipSync(buffer),offset=raw.indexOf(10);
    const info=JSON.parse(raw.subarray(0,offset));
    const field=raw.subarray(offset+1);
    assert.equal(info.dims.reduce((p,n)=>p*n,1),field.length);
    data[id]=info;
    if(id==='Homunculus'){
        const [w,h,d]=info.dims;
        const row=field.subarray(w*h*d/2+w*h/2,w*h*d/2+w*h/2+w);
        assert(row[w/2]<15&&row.some(x=>x>80),'shell must have a hollow interior');
    }
}

async function signature(page){
    const {width,height}=page.viewportSize();
    const crop=await page.screenshot({clip:{x:width/2-88,y:height/2-88,width:176,height:176}});
    return page.evaluate(async src=>{
        const img=new Image();
        img.src='data:image/png;base64,'+src;
        await img.decode();
        const c=document.createElement('canvas');
        c.width=c.height=32;
        const ctx=c.getContext('2d');
        ctx.drawImage(img,0,0,32,32);
        const rgba=ctx.getImageData(0,0,32,32).data;
        return Array.from({length:1024},(_,i)=>(rgba[4*i]+rgba[4*i+1]+rgba[4*i+2])/3);
    },crop.toString('base64'));
}
run(async(browser,baseURL)=>{
    const page=await browser.newPage({baseURL,locale:'zh-CN',viewport:{width:960,height:640},hasTouch:true});
    page.setDefaultTimeout(50000);
    const errors=[],assets=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url().includes('/models/cloud-flight/'))assets.push(new URL(r.url()).pathname)});
    const ready=()=>page.waitForSelector('body[data-state="ready"]',{state:'attached'});
    const eye=async()=>(await page.getAttribute('#space','data-eye')).split(',').map(Number);
    const stop=i=>page.locator('#stops button').nth(i).click();
    await page.goto('/nebula-flight.html?target=Homunculus&lang=zh');
    await ready();
    assert.deepEqual(assets,['/models/cloud-flight/Homunculus.bin']);
    for(const id of targets){
        if(id!==targets[0])await page.click('[data-id="'+id+'"]');
        await ready();
        assert((await eye()).some((v,i)=>Math.abs(v)>data[id].half[i]));
        const outside=await signature(page);
        await stop(2);
        assert((await eye()).every((v,i)=>Math.abs(v)<data[id].half[i]));
        assert.equal(new URL(page.url()).searchParams.get('at'),'50');
        const inside=await signature(page);
        for(const s of [inside,outside])assert(Math.max(...s)-Math.min(...s)>13,'flat '+id);
        assert(inside.reduce((n,v,i)=>n+Math.abs(v-outside[i]),0)/inside.length>6,'static '+id);
        if(peaks[id]){
            for(const [idx,expected] of peaks[id].entries()){
                if(idx)await stop(3);
                const value=parseFloat((await page.textContent('#readout')).replace('≈ ',''));
                assert(Math.abs(value/expected-1)<.02,id+' peak '+value);
            }
        }
        await page.click('#photo');
        await page.waitForFunction(()=>document.querySelector('#observation').naturalWidth>1500);
        await page.keyboard.press('Escape');
        await stop(4);
        assert((await eye()).some((v,i)=>Math.abs(v)>data[id].half[i]));
        console.log('Rendered survey and interior, checked reference',id);
    }
    await page.click('#reset');
    const initial=await eye();
    for(let i=0;i<2;i++){
        await page.click('#play');
        await page.waitForFunction(()=>document.querySelector('#progress').valueAsNumber>5);
        await page.click('#play');
        assert.notDeepEqual(await eye(),initial);
        await page.click('#reset');
    }
    await page.mouse.move(430,300);await page.mouse.wheel(0,-110);
    await page.waitForSelector('#play[data-action="rejoin"]');
    assert.notDeepEqual(await eye(),initial);
    await page.click('#play');
    assert.deepEqual(await eye(),initial);
    await page.keyboard.down('w');
    await page.waitForFunction(initial=>document.querySelector('#space').dataset.eye.split(',').some((x,i)=>Number(x)!==initial[i]),initial);
    await page.keyboard.up('w');
    await page.click('#reset');
    for(const lang of ['pt','es','en','zh']){
        await switchLanguage(page,lang);
        assert.equal(new URL(await page.locator('#back').evaluate(a=>a.href)).searchParams.get('lang'),lang);
        assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0],lang);
    }
    await page.setViewportSize({width:390,height:844});
    await page.tap('#forward');
    await page.waitForSelector('#play[data-action="rejoin"]');
    assert.notDeepEqual(await eye(),initial);
    await page.tap('#reset');
    const touch=await page.context().newCDPSession(page);
    const pinch=(type,dx)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:dx?[{x:185-dx,y:390,id:0},{x:185+dx,y:390,id:1}]:[]});
    await pinch('touchStart',28);await pinch('touchMove',80);await pinch('touchEnd',0);
    await page.waitForSelector('#play[data-action="rejoin"]');
    assert.notDeepEqual(await eye(),initial);
    await page.route('**/Orion.bin*',r=>r.fulfill({status:503,body:'Unavailable'}),{times:1});
    await page.tap('[data-id=Orion]');
    await page.waitForSelector('body[data-state=error]',{state:'attached'});
    await page.tap('#retry');await ready();
    await page.evaluate(()=>{
        document.querySelector('[data-id="Homunculus"]').click();
        document.querySelector('[data-id="Rosette"]').click();
    });
    await ready();
    assert.equal(await page.textContent('h1'),'玫瑰分子云');
    await stop(2);assert.match(await page.textContent('#readout'),/0\.04/);
    await page.reload();await ready();
    assert.equal(await page.inputValue('#progress'),'500');
    await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:get.call(this,type,...args);
        };
    });
    await page.reload();await page.waitForSelector('body[data-state=unsupported]',{state:'attached'});
    await page.tap('#photo');await page.waitForFunction(()=>document.querySelector('#observation').naturalWidth>1500);
    assert.deepEqual(errors,[]);
    console.log('Guidance, free flight, localization, touch, retry, rapid switches and photo fallback passed.');
});
