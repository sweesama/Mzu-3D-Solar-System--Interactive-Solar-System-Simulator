'use strict';
// Exercise both index widths on a real WebGL context. No FPS thresholds:
// this suite also runs on a software renderer.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const page = await browser.newPage({ baseURL, viewport:{width:390,height:844},
        deviceScaleFactor:1, isMobile:true, hasTouch:true });
    page.setDefaultTimeout(90000);
    const errors = [], maps = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL && /^https?:/.test(url.protocol)) return route.abort();
        if (url.pathname.startsWith('/textures/')) maps.push(url.pathname);
        return route.continue();
    });
    await page.goto('/?quality=high', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => document.querySelector('#loading-screen').hidden &&
        skyGalaxyObject.getObjectByName('brightStarCatalog') && kuiperBeltObject);

    const coverage = await page.evaluate(() => {
        const layers = skyGalaxyObject.children.filter(o => o.isPoints && o.geometry.attributes.aMag);
        const eye = camera.clone(), point = new THREE.Vector3(), clip = new THREE.Matrix4();
        let checked = 0, visible = 0, submitted = 0;
        for (let i = 0; i < 16; i++) {
            const [w,h] = i % 2 ? [844,390] : [390,844];
            eye.zoom = i % 3 === 0 ? 0.46 : 1;
            eye.setViewOffset(w,h,(i%3 - 1)*w/5,(i%4 - 1)*h/6,w,h);
            eye.rotation.set((i%5-2)*.62, i*.43, i*.21);
            eye.updateMatrixWorld();
            scene.onBeforeRender(renderer, scene, eye);
            for (const layer of layers) {
                const g = layer.geometry, pos = g.attributes.position;
                const ids = g.index.array.subarray(0,g.drawRange.count);
                const kept = new Set(ids);
                if (kept.size !== ids.length) throw Error('Repeated star');
                submitted += kept.size;
                clip.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(layer.matrixWorld);
                for (let j=0; j<pos.count; j++) {
                    point.fromBufferAttribute(pos,j).applyMatrix4(clip);
                    checked++;
                    if (Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z)) <= 1) {
                        visible++;
                        if (!kept.has(j)) throw Error('Missing star at '+i+' / '+j);
                    }
                }
            }
        }
        scene.onBeforeRender(renderer,scene,camera);
        return {checked, visible, submitted};
    });
    console.log('Sky coverage',coverage);
    assert.equal(coverage.checked, 16 * (100000 + 9096));
    assert(coverage.visible > 0 && coverage.submitted < coverage.checked * .6);

    const orbits = await page.evaluate(() => {
        const rocks = celestialObjects.filter(o=>o.mesh.userData.simulated);
        const expected = new THREE.Vector3(), actual = new THREE.Vector3();
        const prior = scaleMode;
        let maxError=0;
        for (const mode of ['artistic','distance','true','size']) {
            scaleMode = mode;
            applyScaleMode();
            scene.updateMatrixWorld();
            scene.onBeforeRender(renderer,scene,camera);
            for (const o of rocks) {
                const e = o.eccentricity;
                const mean = o.meanAnomaly % (2*Math.PI);
                const E = e > .0001 ? solveEccentricAnomaly(mean,e) : mean;
                const r = o.orbitRadius * (e > .0001 ? 1-e*Math.cos(E) : 1);
                const nu = e > .0001 ? 2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),
                    Math.sqrt(1-e)*Math.cos(E/2)) : E;
                expected.set(r*Math.cos(nu),0,-r*Math.sin(nu)).applyQuaternion(o.pivot.quaternion);
                expected.y += o.baseY * o.orbitRadius / o.baseOrbitRadius;
                actual.setFromMatrixPosition(o.mesh.matrixWorld);
                maxError = Math.max(maxError,actual.distanceTo(expected));
            }
        }
        scaleMode = prior;
        applyScaleMode();
        return {count:rocks.length, maxError};
    });
    console.log('Orbit comparison',orbits);
    assert.equal(orbits.count,3000);
    assert(orbits.maxError < 1e-8);
    const inspect = async name => {
        await page.evaluate(body=>focusCelestialObject(body,{duration:20,source:'cosmos-search'}),name);
        await page.waitForFunction(body => !isTransitioningCamera && trackedObject===findCelestialObject(body).mesh &&
            trackedObject.material.userData.fullMap, name);
    };
    await page.evaluate(()=>{
        // Count actual surface promotions on rendered frames, including those
        // restored from the GPU memory policy without a new HTTP request.
        const render=renderer.render;
        const counts=window.earthLayers=[];
        renderer.render=function(...args){
            const result=render.apply(this,args);
            const n=Array.from(detailedImages).filter(e=>e.body.name==='Earth' &&
                e.texture.image===e.large).length;
            if(n!==counts.at(-1)) counts.push(n);
            return result;
        };
    });
    await inspect('Earth');
    await page.waitForFunction(()=>window.earthLayers.at(-1)===3);
    assert.deepEqual(await page.evaluate(()=>window.earthLayers),[0,1,2,3]);
    await inspect('Neptune');
    // Advance only the resource retention timers. Keep the focus intact.
    const memory = await page.evaluate(() => {
        const earth = findCelestialObject('Earth').mesh;
        const old = surfaceLevels.find(item=>item.mesh===earth);
        old.lastNear = -Infinity;
        const sizes = () => Array.from(detailedImages).filter(e=>e.body.name==='Earth')
            .map(e=>e.texture.image.width);
        const before=sizes();
        for (const entry of detailedImages) entry.lastNear = -Infinity;
        updateSurfaceLevels(camera, renderer.domElement.height * camera.projectionMatrix.elements[5]);
        return {before,after:sizes(),freed:old.full===null,focused:trackedObject.material.map.image.width};
    });
    console.log('Earth texture widths',memory);
    assert(memory.freed && memory.focused>=2048);
    assert(memory.before.every((w,i)=>w>memory.after[i]));
    await page.waitForFunction(()=>window.earthLayers.at(-1)===0);
    const requests=maps.filter(url=>url.includes('earth')).length;
    await inspect('Earth');
    await page.waitForFunction(()=>Array.from(detailedImages).filter(e=>e.body.name==='Earth')
        .every(e=>e.texture.image===e.large) && trackedObject.geometry.parameters.widthSegments===96);
    assert.deepEqual(await page.evaluate(()=>window.earthLayers.slice(-4)),[0,1,2,3]);
    assert.equal(maps.filter(url=>url.includes('earth')).length,requests);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Passed mobile sky, belt, detail release and return visit');
});