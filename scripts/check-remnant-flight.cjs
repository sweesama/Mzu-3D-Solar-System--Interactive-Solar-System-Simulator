'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gunzipSync}=require('node:zlib');
const {run,switchLanguage}=require('./browser-test-server.cjs');
const raw=gunzipSync(fs.readFileSync(path.resolve(__dirname,'../models/remnants/G292.bin')));
const end=raw.indexOf(10),meta=JSON.parse(raw.subarray(0,end)),body=raw.subarray(end+1);
assert.equal(meta.vertices,61134);assert.equal(meta.indices,122304*3);
assert.equal(meta.vertices*10+meta.indices*2,body.length);
for(let i=meta.vertices*10;i<body.length;i+=2)assert(body.readUInt16LE(i)<meta.vertices);
const oxygen=gunzipSync(fs.readFileSync(path.resolve(__dirname,'../models/remnants/E0102.bin')));
const start=oxygen.indexOf(10),info=JSON.parse(oxygen.subarray(0,start)),field=oxygen.subarray(start+1);
assert.deepEqual(info.dims,[256,256,112]);
assert.equal(field.length,256*256*112);
assert.equal(info.kind,'oxygen');
assert(Math.abs(info.systemic-5009.555)<.002);
assert(Math.abs(info.secondary-4961.591)<.002);
assert(info.pcZ>.156&&info.pcZ<.158&&info.pcXY>.06&&info.pcXY<.061);
const occupancy=Array.from({length:112},(_,z)=>field.subarray(z*65536,(z+1)*65536).some(v=>v));
for(const i of [53,54,55,56,57,91,92,93,94,95,96])assert(!occupancy[i],'contaminated channel '+i);
assert(occupancy[36]&&occupancy[80]);
const headers=fs.readFileSync(path.resolve(__dirname,'../models/remnants/MUSE-headers.bin'));
assert.equal(headers.length,135360);
assert(headers.includes('297.D-5058(A)')&&headers.includes('1E0102 (DATA)'));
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
    const p=await browser.newPage({baseURL,locale:'zh-CN',viewport:{width:1024,height:690},hasTouch:true});
    p.setDefaultTimeout(50000);
    const errors=[],assets=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(r.url().includes('/models/remnants/'))assets.push(new URL(r.url()).pathname)});
    await p.goto('/?deep=1&lang=zh',{waitUntil:'domcontentloaded'});
    const link=p.locator('[data-remnant=G292]');
    await link.scrollIntoViewIfNeeded();
    assert(!assets.some(name=>name.endsWith('.bin')));
    assert.equal(await p.locator('[data-cloud]').count(),3);
    await link.click();
    const ready=()=>p.waitForSelector('body[data-state=ready]',{state:'attached'});
    await ready();
    assert.equal(assets.filter(a=>a.endsWith('.bin')).length,1);
    assert(!assets.some(name=>name.endsWith('.jpg')));
    const eye=async()=> (await p.getAttribute('#space','data-eye')).split(',').map(Number);
    const initial=await eye();
    assert(Math.hypot(...initial)>2);
    const outside=await signature(p);
    const compare=async label=>{
        const image=await signature(p);
        const diff=image.reduce((sum,v,i)=>sum+Math.abs(v-outside[i]),0)/image.length;
        assert(Math.max(...image)-Math.min(...image)>18&&diff>4,'flat or unchanged '+label);
    };
    await p.click('#halve');await compare('cut');
    assert.equal(await p.inputValue('#section'),'50');
    assert.equal(new URL(p.url()).searchParams.get('cut'),'50');
    await p.reload();await ready();
    assert.equal(await p.textContent('#depth'),'50%');
    await p.locator('#section').press('ArrowLeft');
    assert.equal(await p.textContent('#depth'),'49%');
    await p.click('#reset');
    assert.equal(await p.inputValue('#section'),'0');
    async function drag(){
        await p.mouse.move(510,330);await p.mouse.down();
        await p.mouse.move(680,380,{steps:5});await p.mouse.up();
        await p.waitForTimeout(250);
    }
    await drag();
    const moved=await eye();
    assert.notDeepEqual(moved,initial);
    assert(Math.abs(Math.hypot(...moved)-Math.hypot(...initial))<.0001);
    await compare('orbit');
    await p.click('#stops button:nth-child(3)');
    const inside=await eye();assert(Math.hypot(...inside)<.2);
    await compare('inside');await drag();assert.deepEqual(await eye(),inside);
    await p.click('#play');await p.click('#play');
    await p.waitForFunction(()=>document.querySelector('#progress').valueAsNumber>502);
    await p.click('#photo');
    await p.waitForFunction(()=>document.querySelector('#observation').naturalWidth>500);
    assert.match(await p.textContent('#model-credit'),/Orlando/);
    assert.match(await p.textContent('#credit'),/S.Park/);
    assert.equal(await p.locator('#eso-terms').isVisible(),false);
    assert.equal(await p.getAttribute('#play','data-action'),'resume');
    await p.keyboard.press('Escape');
    await p.setViewportSize({width:390,height:844});await p.tap('#reset');
    await p.tap('#halve');assert.equal(await p.inputValue('#section'),'50');
    await p.tap('#forward');await p.waitForSelector('#play[data-action="rejoin"]');
    assert.notDeepEqual(await eye(),initial);
    for(const lang of ['en','pt','es','zh']){
        await switchLanguage(p,lang);
        for(const [width,height] of [[320,568],[390,844],[568,320],[800,600],[1070,720]]){
            await p.setViewportSize({width,height});
            assert.equal(await p.evaluate(()=>{
                const rect=q=>document.querySelector(q).getBoundingClientRect();
                const pairs=[['#back','#remnant-nav'],['#remnant-nav','.actions'],['#slice','#remnant-nav'],['#back','#slice'],['#slice','.actions'],['#slice','.thrust'],['#title','#locator'],['#locator','footer'],['#title','#slice']];
                return pairs.every(([left,right])=>{
                    const a=rect(left),b=rect(right);
                    return a.left>=0&&a.top>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&
                        (a.left>=b.right||a.right<=b.left||a.bottom<=b.top||a.top>=b.bottom);
                });
            }),true,lang+' at '+width);
        }
    }
    await p.setViewportSize({width:840,height:610});
    await p.click('a[data-target="E0102"]');await ready();
    assert.equal(await p.textContent('#title'),'E0102');
    assert(Math.hypot(...await eye())>2);
    const signal=async()=>p.evaluate(async data=>{
        const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();
        const c=document.createElement('canvas');c.width=c.height=64;
        const ctx=c.getContext('2d');ctx.drawImage(im,0,0,64,64);
        const rgba=ctx.getImageData(0,0,64,64).data;
        let blue=0,red=0;
        for(let i=0;i<rgba.length;i+=4){
            if(rgba[i+2]-rgba[i]>28)blue++;
            if(rgba[i]-rgba[i+2]>28)red++;
        }
        return {blue,red};
    },(await p.screenshot({clip:{x:256,y:140,width:328,height:328}})).toString('base64'));
    const full=await signal();
    assert(full.blue>80&&full.red>30,JSON.stringify(full));
    await p.click('#halve');
    const cut=await signal();
    assert(cut.blue<full.blue*.25&&cut.red>30,JSON.stringify({full,cut}));
    console.log('E0102 image samples',full,cut);
    await p.click('#reset');await p.click('#play');
    await p.waitForFunction(()=>document.querySelector('#progress').valueAsNumber>4);
    await p.click('#play');await p.click('#stops button:nth-child(3)');
    const center=await eye();
    assert(Math.hypot(...center)<.1);
    await drag();assert.deepEqual(await eye(),center);
    await p.setViewportSize({width:390,height:844});
    await p.tap('#forward');await p.waitForFunction(v=>document.querySelector('#space').dataset.eye!==v,center.map(n=>n.toFixed(5)).join(','));
    await p.tap('#photo');await p.waitForFunction(()=>document.querySelector('#observation').naturalWidth===864);
    assert.match(await p.textContent('#model-credit'),/ESO.*297.D-5058/);
    assert.equal(await p.locator('#terms').isVisible(),true);
    await p.tap('#close');await p.tap('#stops button:last-child');
    assert((await eye())[2]<-2);
    await p.reload();await ready();assert.equal(await p.inputValue('#progress'),'1000');
    await p.tap('[data-target=G292]');await ready();assert.equal(await p.textContent('#title'),'G292.0+1.8');
    assert.deepEqual(errors,[]);
    console.log('G292 indices, gallery, rendered orbit, cut, internal flight, touch, URL, X-ray credits and four locales passed');
});
