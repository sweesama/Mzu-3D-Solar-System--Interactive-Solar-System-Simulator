// Local-only checks for startup performance, layout, and progressive moon maps.
'use strict';
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
  for (const profile of ['low','balanced','high','auto','saveData']) {
    const context = await browser.newContext({ baseURL, locale:'en-US', viewport:{width:1366,height:768} });
    context.setDefaultTimeout(120000);
    const errors = [], resources = [];
    await context.route('**/*',async route => {
      const url = new URL(route.request().url());
      if (!/^https?:$/.test(url.protocol) || url.origin === baseURL) return route.continue();
      // Fast connections may prime audio metadata after the scene opens.
      // Block that transfer and still flag any network work during startup.
      if (route.request().resourceType()==='media' && url.origin==='https://archive.org' &&
          await route.request().frame().evaluate(src => {
            const audio = document.getElementById('background-music');
            return document.getElementById('loading-screen').hidden && !navigator.connection?.saveData &&
              audio.preload==='metadata' && audio.paused && audio.querySelector('source').src===src;
          }, url.href)) return route.abort();
      errors.push('Remote request '+url.origin);
      return route.abort();
    });
    const page = await context.newPage();
    await page.addInitScript(saveData => {
      if (saveData) Object.defineProperty(navigator.connection, 'saveData',{ value:true });
      // Three r128 stores the face dimensions on the target, not on its texture.
      document.addEventListener('DOMContentLoaded', () => {
        const Cube = THREE.WebGLCubeRenderTarget;
        window.cubeTargets = [];
        THREE.WebGLCubeRenderTarget = class extends Cube {
          constructor(...args) {
            super(...args);
            window.cubeTargets.push(this);
          }
        };
      }, {once:true});
      // Limit software rendering while exercising the resource selection rules.
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => setTimeout(() => raf(cb),140);
    }, profile === 'saveData');
    page.on('response',response => {
      if (response.status() >= 400) errors.push(response.url());
      const asset = new URL(response.url()).pathname;
      if (/^\/(models|textures)\//.test(asset)) resources.push(asset);
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/?quality='+(profile==='saveData'?'high':profile),{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden],#loading-screen.failed',{state:'attached'});
    assert.ok(await page.isHidden('#loading-screen'), 'Explorer startup failed: '+errors.join(', '));
    const measure = () => page.evaluate(() => {
      const panel = document.querySelector('#experience-panel').getBoundingClientRect();
      const tiles = Array.from(document.querySelectorAll('.expedition-tile'), a => a.getBoundingClientRect());
      const visible = tiles.filter(rect => rect.height && rect.top >= panel.top && rect.bottom <= Math.min(innerHeight,panel.bottom));
      const bytes = performance.getEntriesByType('resource').filter(r=>/\/(textures|models)\//.test(r.name))
          .reduce((sum,r) => sum + r.decodedBodySize,0);
      return { tiles:visible.length, bytes };
    });
    const overview = await measure();
    console.log(profile, 'overview', overview);
    assert.deepEqual(resources.filter(url=>/_shape\.json$/.test(url)),[],'Small moon shapes should wait for inspection');
    assert.ok(overview.bytes < 1000000, 'Keep the startup model/texture payload under 1 MB');
    const maps = new Set(resources.filter(url=>url.startsWith('/textures/overview/')));
    assert.equal(maps.size,15,'Preview all planet maps on startup');
    assert.equal(resources.filter(url=>url.startsWith('/textures/overview/')).length,15,'No duplicate overview downloads');
    assert.equal(resources.filter(url=>url==='/textures/bsc5_stars.bin').length,1);
    await page.waitForFunction(()=>skyGalaxyObject.getObjectByName('brightStarCatalog'));
    const sky = await page.evaluate(() => {
      const bright = skyGalaxyObject.getObjectByName('brightStarCatalog');
      const faint = skyGalaxyObject.children.find(o=>o.isPoints && o!==bright && o.geometry.attributes.aMag);
      const cube = skyGalaxyObject.getObjectByName('milkyWayBand').material.uniforms.uCube.value;
      return {bright:bright.geometry.attributes.position.count, faint:faint.geometry.attributes.position.count,
        expected:Math.round(renderProfile.stars * 2.5), size:window.cubeTargets.find(target=>target.texture===cube)?.width, quality:activeQuality,
        rocks:celestialObjects.filter(o=>o.isAsteroid && o.mesh.userData.simulated).length, expectedRocks:renderProfile.asteroids};
    });
    assert.equal(sky.bright,9096);
    assert.equal(sky.faint,sky.expected);
    assert.equal(sky.rocks,sky.expectedRocks);
    assert.equal(sky.size,({low:768,balanced:1024,high:1536})[sky.quality]);
    if (profile === 'low') {
      const matches = await page.evaluate(async () => {
        // Compare the transferred arrays with the no-worker path using the same seed.
        const data = await SkyGalaxy.prepareFaintStars(512, 9500);
        if (!data) return false;
        const reference = SkyGalaxy.create({faintStars:512, radius:9500, dataMaps:false, catalog:Promise.resolve(null)});
        const attrs = reference.children.find(o=>o.isPoints).geometry.attributes;
        return [['position','positions'],['aMag','mags'],['aColor','colors']].every(([attr,key]) =>
          attrs[attr].array.every((v,i)=>v===data[key][i]));
      });
      assert.ok(matches,'Worker and fallback should produce the same sky');
    }
    const dwarfMaps = await page.evaluate(() => ['Ceres','Eris','Haumea','Makemake'].map(name => {
      const image = findCelestialObject(name).mesh.material.map.image;
      return [image.naturalWidth, image.naturalHeight, new URL(image.src).search];
    }));
    for (const map of dwarfMaps) assert.deepEqual(map,[512,256,'?v=512'],'Expected a fresh 512px dwarf preview');
    assert.deepEqual(resources.filter(url=>/^\/textures\/(?:2k_(?:earth|mars|venus|mercury|jupiter|saturn\.|uranus|neptune|makemake|ceres|haumea|eris)|pluto_)/.test(url)),[]);
    const batches = await page.evaluate(()=>scene.children.filter(o=>o.name==='Belt batch').map(o=>o.count));
    assert.ok(batches.length && batches.length<=10 && batches.some(Boolean),'Belt should render using shared instance buffers');
    assert.equal(overview.tiles,8,'All eight expeditions should be reachable without scrolling at 1366x768');
    assert.deepEqual(resources.filter(url=>/\/(moon_|2k_moon|previews\/)/.test(url)),[]);
    if (profile === 'low') {
      await page.evaluate(() => {
        localStorage.setItem('mzu-mars-discoveries-v1',JSON.stringify(['dunes','station']));
        window.dispatchEvent(new Event('storage'));
      });
      assert.equal(await page.textContent('#passport-count'),'2/40');
      assert.equal(await page.getAttribute('#resume-discovery','href'),'mars-expedition.html');
      const returning = await measure();
      console.log('1366x768 returning visitor', returning.tiles);
      assert.equal(returning.tiles,8,'Returning visitor cannot see all expeditions');
      // System language and font metrics can hide the last row on short laptops.
      // Include long labels and the returning visitor's extra resume link.
      for (const language of ['fr','vi','pt','es','zh','en']) {
        await switchLanguage(page,language);
        for (const [width,height] of [[1366,768],[1366,826],[1440,861],[1440,900]]) {
          await page.setViewportSize({width,height});
          await page.waitForFunction(()=>!document.querySelector('#experience-panel').hidden);
          const visible = (await measure()).tiles;
          assert.equal(visible,8,`${language} returning visitor cannot see all expeditions at ${width}×${height}`);
        }
      }
      await page.setViewportSize({width:390,height:844});
      await page.waitForSelector('#panel-open');
      const usable = await page.evaluate(() => {
        const center = Math.floor(innerWidth/2);
        let n=0;
        for(let y=0;y<innerHeight;y++) if(document.elementFromPoint(center,y)?.tagName==='CANVAS') n++;
        return n;
      });
      console.log('390x844 central canvas height',usable);
      assert.ok(usable >= 630,'Mobile interface covers too much of the initial view');
      await page.mouse.move(190,410);
      await page.mouse.wheel(0,-190);
      await page.waitForSelector('#focus-overview');
      await page.click('#focus-overview');
    }
    await page.evaluate(()=>focusCelestialObject('Titan',{duration:50,source:'cosmos-search'}));
    const previewOnly = profile==='saveData' || await page.evaluate(()=>lowDetailMode);
    await page.waitForFunction(preview => {
      const mat = findCelestialObject('Titan').mesh.material;
      return preview ? mat.map?.image?.src?.includes('/previews/') : mat.userData.fullMap;
    },previewOnly);
    const titan = resources.filter(path=>path.includes('titan'));
    assert.ok(titan.some(url=>url.includes('/previews/')));
    assert.equal(titan.filter(url=>!url.includes('/previews/')).length,previewOnly?0:1);
    assert.deepEqual(errors,[]);
    await page.evaluate(()=>focusCelestialObject('Earth',{duration:50,source:'cosmos-search'}));
    await page.waitForFunction(()=>!isTransitioningCamera);
    if(profile==='saveData') assert.ok(!resources.includes('/textures/2k_earth_daymap.jpg'));
    else await page.waitForFunction(()=>findCelestialObject('Earth').mesh.material.userData.fullMap);
    assert.deepEqual(errors,[]);
    console.log('Passed',profile,'Titan',titan,'belt groups',batches.length);
    await context.close();
  }
});
