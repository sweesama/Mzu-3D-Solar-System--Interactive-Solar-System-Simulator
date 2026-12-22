'use strict';
// Phase 14. Verify both ends of a route, projected pointings and HD
// replacements separately from the base atlas layout regression.
const assert=require('node:assert/strict');
const {run}=require('./browser-test-server.cjs');
const routes={
    AndromedaGalaxy:['MilkyWay','AndromedaGalaxy'],
    TriangulumGalaxy:['MilkyWay','TriangulumGalaxy'],
    LMC:['MilkyWay','LMC'],SMC:['MilkyWay','SMC'],
    pair:['LMC','SMC'],m31m33:['AndromedaGalaxy','TriangulumGalaxy']
};
const images=[
    ['AndromedaGalaxy',.4484,.4171,'heic1112f','heic1502a'],
    ['TriangulumGalaxy',.4041,.6575,'eso1424a','weic2407a'],
    ['LMC',.2874,.4840,'lmc-schmidt-1986-6000p','weic2212a'],
    ['SMC',.4953,.5015,'eso1008b','weic2301a']
];
run(async(browser,baseURL)=>{
    const p=await browser.newPage({baseURL,locale:'zh-CN',hasTouch:true,viewport:{width:1200,height:780}});
    const errors=[],requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>requests.push(r.url()));
    p.setDefaultTimeout(18000);
    const params=()=>new URL(p.url()).searchParams;
    const open=async photo=>{
        await p.waitForSelector('#viewer[data-state=ready] #photo-frame > img[src$="/'+photo+'.jpg"]');
    };
    const check=async (start,end)=>{
        assert.equal(await p.getAttribute('body','data-start'),start);
        assert.equal(await p.getAttribute('body','data-end'),end);
    };
    const seek=async progress=>{
        await p.locator('#flight-seek').evaluate((el,v)=>{
            el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
        },progress);
        await p.waitForSelector('body[data-flight=paused]');
        assert.equal(await p.innerText('#percent'),Math.round(progress/10)+'%');
    };
    await p.goto('/local-group.html?target=m31m33&lang=zh');
    await p.waitForSelector('body[data-scene=ready]');
    for(const [name,[start,end]] of Object.entries(routes)){
        await p.click('[data-route='+name+']');
        await check(start,end);
        const d=await p.getAttribute('body','data-distance');
        await p.click('#swap-route');
        await check(end,start);
        assert.equal(await p.getAttribute('body','data-distance'),d);
        assert.equal(params().get('reverse'),'1');
    }
    await p.reload();
    await p.waitForSelector('body[data-scene=ready]');
    await check('TriangulumGalaxy','AndromedaGalaxy');
    await p.click('#fly');await seek(410);
    const partial=await p.innerText('#distance');
    await p.waitForTimeout(180);
    assert.equal(await p.innerText('#distance'),partial);
    await p.click('#fly');await p.waitForTimeout(300);
    assert(Number(await p.inputValue('#flight-seek'))>410);
    await seek(1000);
    await p.click('#fly');await open('heic1112f');
    await p.click('#onward');await check('AndromedaGalaxy','TriangulumGalaxy');
    await p.waitForSelector('body[data-flight=running]');
    await p.click('#swap-route');await p.waitForSelector('body[data-flight=idle]');
    assert(!requests.some(url=>url.endsWith('-hd.jpg')));
    for(const [id,x,y,wide,detail] of images){
        await p.click('[data-route='+id+']');
        await p.click('#observe');await open(wide);
        const point=await p.evaluate(()=>{
            const pin=document.querySelector('#field-pin').getBoundingClientRect();
            const image=document.querySelector('#photo-frame > img').getBoundingClientRect();
            return [(pin.x+pin.width/2-image.x)/image.width,(pin.y+pin.height/2-image.y)/image.height];
        });
        assert.ok(Math.abs(point[0]-x)<.001&&Math.abs(point[1]-y)<.001,'wrong sky orientation '+id);
        assert.equal(await p.isVisible('#footprint'),id!=='LMC');
        if(id==='LMC'||id==='SMC')assert(await p.isHidden('#photo-hd'));
        else{
            await p.click('#photo-hd');await open(wide+'-hd');
            assert.equal(await p.locator('#photo-frame > img').evaluate(el=>el.naturalWidth),4000);
        }
        await p.tap('#field-pin');await open(detail);
        assert.equal(params().get('photo'),'detail');
        await p.click('#inspect');
        const finder=p.locator('#finder');
        assert.ok((await finder.boundingBox()).width>60,'finder image must be visible');
        const previous=await p.getAttribute('#photo-frame > img','style');
        await finder.tap({position:{x:9,y:10}});
        assert.notEqual(await p.getAttribute('#photo-frame > img','style'),previous);
        if(id==='TriangulumGalaxy'){
            await p.route('**/weic2407a-hd.jpg',r=>r.abort(),{times:1});
            await p.click('#photo-hd');await p.waitForSelector('#photo-hd:not(:disabled)');
            await open(detail);
            assert.equal(await p.getAttribute('#photo-frame','data-zoom'),'3.60');
        }
        await p.click('#photo-hd');await open(detail+'-hd');
        assert.equal(await p.getAttribute('#photo-frame','data-zoom'),'3.60');
        await p.click('#clean');assert(await p.isHidden('.photo-caption'));
        await p.click('#clean');await p.click('#close-view');
        await p.waitForFunction(()=>!new URL(location.href).searchParams.has('photo'));
    }
    await p.setViewportSize({width:390,height:844});
    await p.goto('/local-group.html?lang=zh&target=m31m33&reverse=1&photo=detail');
    await open('heic1502a');
    assert(await p.isVisible('#finder'));
    await p.click('#photo-reset');
    assert.equal(await p.getAttribute('#photo-frame','data-zoom'),'1.00');
    await p.click('#wide');await open('heic1112f');
    if(browser.browserType().name()==='chromium'){
        const session=await p.context().newCDPSession(p);
        const r=await p.locator('#field-pin').boundingBox();
        const x=r.x+r.width/2,y=r.y+r.height/2;
        const move=(type,d)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y,id:1},{x:x+85+d,y,id:2}]:[]});
        await move('touchStart',2);await move('touchMove',30);await move('touchMove',58);await move('touchEnd',0);
        assert.ok(Number(await p.getAttribute('#photo-frame','data-zoom'))>1.25,'pinch from the locator');
        await open('heic1112f');
    }
    await p.click('#close-view');
    await p.click('#zoom-journey');
    await p.waitForSelector('body.zoom-mode[data-scene=ready]');
    await p.click('.cosmic-home');
    await p.waitForSelector('body[data-target=m31m33]');
    await check('TriangulumGalaxy','AndromedaGalaxy');
    await p.click('[data-route=LMC]');await p.click('#swap-route');
    await p.click('#fly');await seek(1000);await p.click('#fly');
    await p.waitForSelector('#milky[data-state=ready] #mw-group');
    await p.click('#mw-group');await p.waitForSelector('body[data-target=LMC]');
    await check('LMC','MilkyWay');
    assert.deepEqual(errors,[]);
    console.log('Verified 12 directions, scrub, arrival, onward flight, 4 projected centres, 6 HD plates, fallback, inset, pinch and return links');
});
