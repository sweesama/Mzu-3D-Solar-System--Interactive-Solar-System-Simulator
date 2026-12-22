'use strict';
const assert=require('node:assert/strict');
const {run,switchLanguage}=require('./browser-test-server.cjs');
require('../sky-catalog.js');
const {findSkyTarget}=global.SkyCatalog;
const names=['AndromedaGalaxy','TriangulumGalaxy','LMC','SMC','pair','m31m33'];
const pairs=[
    ['heic1112f','heic1502a'],['eso1424a','weic2407a'],
    ['lmc-schmidt-1986-6000p','weic2212a'],['eso1008b','weic2301a']
];
// Independent of the viewer's Galactic rotation. Use the angular separation
// in ICRS and the cosine rule to catch an origin or units error.
function distance(a,b){
    const A=findSkyTarget(a),B=findSkyTarget(b),rad=Math.PI/180;
    const ra=a==='GalacticCenter'?266.405:A.ra,dec=a==='GalacticCenter'?-28.936:A.dec;
    const dot=Math.sin(dec*rad)*Math.sin(B.dec*rad)+Math.cos(dec*rad)*Math.cos(B.dec*rad)*Math.cos((ra-B.ra)*rad);
    return Math.sqrt(A.ly**2+B.ly**2-2*A.ly*B.ly*dot);
}
function nextFrame(p){
    return p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
run(async(browser,baseURL)=>{
    const page=await browser.newPage({baseURL,locale:'zh-CN',hasTouch:true,viewport:{width:1250,height:800}});
    const errors=[],requests=[];
    page.setDefaultTimeout(25000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>requests.push(new URL(r.url()).pathname));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
    await page.goto('/nearby-stars.html?view=galaxy&from=gallery&lang=zh&stop=edge');
    await page.waitForSelector('#milky[data-state=ready][data-stop=edge] #mw-group');
    assert(!requests.some(u=>/group-map|local-group|heic1112f/.test(u)));
    await page.locator('#mw-group').click();
    const ready=page.locator('body[data-scene=ready] #routes');
    await ready.waitFor();
    const urlOf=async id=>new URL(await page.getAttribute(id,'href'),page.url());
    assert.equal((await urlOf('#back')).searchParams.get('stop'),'edge');
    assert(!requests.some(u=>/weic2212a|weic2301a|heic1502a|eso1424a|weic2407a/.test(u)));
    assert.equal(await page.locator('h1').innerText(),'本星系群');
    assert.equal(await page.locator('[data-route]').count(),6);
    assert.ok(await page.locator('#marker-TriangulumGalaxy').count());
    await page.locator('#help').click();
    await page.waitForSelector('#notes[open]');
    await page.keyboard.press('Escape');
    // A map rotation changes projection, never physical separation.
    const data=()=>page.locator('body').getAttribute('data-distance');
    const x=await data();
    const position=()=>page.locator('#marker-AndromedaGalaxy').evaluate(el=>el.style.transform);
    const start=await position();
    await page.mouse.move(540,340);await page.mouse.down();await page.mouse.move(590,360,{steps:4});await page.mouse.up();
    await nextFrame(page);
    assert.notEqual(await position(),start);
    assert.equal(await data(),x);
    await page.tap('#zoom-in');await page.tap('#reset-map');
    await page.tap('#plane');
    assert.equal(await page.getAttribute('#plane','aria-pressed'),'false');
    await page.tap('#plane');
    const photo=async id=>{
        const img=page.locator('#viewer[data-state=ready] #photo-frame > img');
        await img.waitFor();
        assert.ok((await img.getAttribute('src')).endsWith('/'+id+'.jpg'));
        assert.ok((await urlOf('#credit')).pathname.endsWith('/'+id+'/'));
        assert(await img.evaluate(el=>el.naturalWidth>600));
    };
    for(const [i,name] of names.entries()){
        await page.tap('[data-route='+name+']');
        const expected=name==='pair'?distance('LMC','SMC'):name==='m31m33'?distance('AndromedaGalaxy','TriangulumGalaxy'):distance('GalacticCenter',name);
        assert(Math.abs(Number(await data())-expected)<4,name+' inconsistent centre distance');
        assert.equal(new URL(page.url()).searchParams.get('target'),name);
        if(i>=pairs.length)continue;
        await page.tap('#observe');
        await photo(pairs[i][0]);
        await page.tap('#photo-in');
        assert.equal(await page.getAttribute('#photo-frame','data-zoom'),'1.50');
        if(name==='TriangulumGalaxy'){
            const offset=await page.locator('#field-pin').evaluate(el=>{
                const r=el.getBoundingClientRect(),img=document.querySelector('#photo-frame > img').getBoundingClientRect();
                return [(r.x+r.width/2-img.x)/img.width,(r.y+r.height/2-img.y)/img.height];
            });
            assert.ok(Math.abs(offset[0]-.4041)<.002&&Math.abs(offset[1]-.6575)<.002,'NGC 604 position after zoom');
            await page.tap('#field-pin');
        }else{
            assert(await page.isVisible('#field-pin'));
            await page.tap('#detail');
        }
        await photo(pairs[i][1]);
        assert(await page.isHidden('#field-pin'));
        assert.equal(await page.getAttribute('#photo-frame','data-zoom'),'1.00');
        await page.tap('#close-view');
    }
    await page.tap('[data-route=pair]');
    await page.tap('#fly');
    await page.waitForSelector('body[data-flight=running]');
    await page.tap('#fly');
    await page.waitForSelector('body[data-flight=paused]');
    await page.tap('#fly');
    await photo('eso1008b');
    await page.keyboard.press('Escape');
    await page.locator('#viewer').waitFor({state:'hidden'});
    await page.emulateMedia({reducedMotion:'reduce'});
    for(const lang of ['en','pt','es','zh']){
        await switchLanguage(page,lang);
        assert.equal((await urlOf('#back')).searchParams.get('lang'),lang);
        for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
            await page.setViewportSize({width,height});
            for(const name of names){
                await page.evaluate(name=>document.querySelector('[data-route='+name+']').click(),name);
                await nextFrame(page);
                const failed=await page.evaluate(()=>{
                    const controls=[...document.querySelectorAll('main header a,main header button,#routes button,#map-tools button,#trip button,#map-credits,.pin')].filter(e=>e.offsetWidth);
                    const bad=[];
                    const names=['AndromedaGalaxy','TriangulumGalaxy','m31m33'].includes(document.body.dataset.target)?
                        ['MilkyWay','AndromedaGalaxy','TriangulumGalaxy','clouds']:['MilkyWay','LMC','SMC'];
                    for(const id of names)if(document.getElementById('marker-'+id).hidden)bad.push('missing '+id);
                    for(const el of controls){
                        const r=el.getBoundingClientRect();
                        if(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5)bad.push(el.id||el.textContent);
                        const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
                        if(!el.contains(top))bad.push('obscured '+el.id);
                    }
                    return bad;
                });
                assert.deepEqual(failed,[],[lang,width,name].join(' '));
            }
        }
    }
    await page.goto('/local-group.html?lang=es&target=LMC&from=sky');
    await ready.waitFor();
    await page.tap('[data-route=SMC]');
    await page.reload();
    await ready.waitFor();
    assert.equal((await urlOf('#back')).searchParams.get('focus'),'LMC');
    assert.equal(await page.getAttribute('body','data-target'),'SMC');
    // Retry is deliberate. A late image completion must not replace a new plate.
    await page.route('**/weic2301a.jpg',route=>route.abort(),{times:1});
    await page.tap('#observe');await photo('eso1008b');
    await page.tap('#detail');await page.waitForSelector('#viewer[data-state=failed] #retry');
    await page.tap('#retry');await photo('weic2301a');
    await page.tap('#close-view');
    await page.goto('/local-group.html?target=__proto__&from=sky');
    await ready.waitFor();
    assert.equal(await page.getAttribute('body','data-target'),'AndromedaGalaxy');
    assert.equal((await urlOf('#back')).searchParams.get('deep'),'1');
    assert.deepEqual(errors,[]);
    console.log('Local Group passed: centres, 6 routes, 8 images, flight, camera, links, languages, mobile and retry');
});
