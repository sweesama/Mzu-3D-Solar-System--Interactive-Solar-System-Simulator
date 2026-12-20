'use strict';
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');
run(async (browser,baseURL)=>{
    const page=await browser.newPage({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(90000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>new URL(r.request().url()).origin===baseURL?r.continue():r.abort());
    await page.goto('/?quality=low&lang=en',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
    const metrics=await page.evaluate(()=>{
        const stats = [], names = [];
        const original = selectObject;
        selectObject = (_,data)=>names.push(data.displayName);
        let matching=0;
        let checks=0;
        function sample(x,y){
            const event={target:renderer.domElement,pointerType:'touch',clientX:x,clientY:y};
            onPointerDown(event);
            const start=performance.now();
            const len=names.length;
            onPointerUp(event);
            stats.push(performance.now()-start);
            return names.length!==len ? names.at(-1) : null;
        }
        try {
            for(const name of ['Sun','Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune','Moon','Titan']){
                const mesh=name==='Sun'?sun:findCelestialObject(name).mesh;
                const point=mesh.getWorldPosition(new THREE.Vector3()).project(camera);
                if(Math.abs(point.x)>1 || Math.abs(point.y)>1 || point.z>1) continue;
                const hit=sample((point.x+1)*innerWidth/2,(1-point.y)*innerHeight/2);
                if(name==='Sun' && hit!=='Sun') throw new Error('Missed Sun: '+hit);
                if(hit===name) matching++;
                checks++;
            }
            for(let i=0;i<24;i++) sample(innerWidth*(i%6+.5)/6,innerHeight*(Math.floor(i/6)+.5)/4);
        } finally { selectObject=original; }
        stats.sort((a,b)=>a-b);
        return {directHits:matching,checks,msMedian:stats[Math.floor(stats.length/2)],msMax:stats.at(-1),bodies:celestialObjects.length};
    });
    console.log('Picking only, ms per handler:',metrics);
    assert.ok(metrics.directHits>=Math.ceil(metrics.checks*.75));
    await page.evaluate(()=>focusCelestialObject('Earth',{duration:20,source:'cosmos-search'}));
    await page.waitForFunction(()=>!isTransitioningCamera);
    assert.equal(await page.evaluate(()=>{
        const old=selectObject;
        let picked;
        try {
            selectObject=(_,d)=>{picked=d.displayName;};
            const e={target:renderer.domElement,pointerType:'touch',clientX:innerWidth*.5,clientY:innerHeight*.5};
            onPointerDown(e);
            onPointerUp(e);
        } finally { selectObject=old; }
        return picked;
    }),'Earth');
    const relief = await page.evaluate(()=>{
        const batches = scene.children.filter(mesh=>mesh.name==='Belt batch');
        let disposed = 0;
        batches.forEach(mesh=>mesh.addEventListener('dispose',()=>disposed++));
        const removed = removeProceduralAsteroids(500);
        return {removed, disposed, before:batches.length,
            kept:beltGroups.reduce((sum,group)=>sum+group.members.length,0),
            capacity:scene.children.filter(mesh=>mesh.name==='Belt batch').reduce((n,mesh)=>n+mesh.instanceMatrix.count,0)};
    });
    assert.equal(relief.removed,200);
    assert.equal(relief.disposed,relief.before);
    assert.equal(relief.kept,500);
    assert.equal(relief.capacity,500);
    assert.deepEqual(errors,[]);
    await page.close();
});
