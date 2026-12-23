// From the project root, with playwright-core and Chrome available:
// node scripts/check-explorer.cjs
// Set BROWSER_CHANNEL=chromium to use a Playwright-installed Chromium build.
'use strict';
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

async function verify(browser, baseURL) {
  const context = await browser.newContext({ baseURL, locale:'en-US', viewport:{width:390,height:844}, hasTouch:true, isMobile:true });
  const failures = [];
  // Do not stub scripts or assets. Only same-origin traffic is allowed.
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (!['http:','https:'].includes(url.protocol) || url.origin === baseURL) return route.continue();
    // The optional audio metadata warm-up is covered by check-music.cjs.
    // Block it here even on fast networks, without allowing remote scripts.
    if (route.request().resourceType()==='media' &&
        url.href==='https://archive.org/download/MoonlightSonata_755/Beethoven-MoonlightSonata.mp3') return route.abort();
    failures.push('Remote request: '+url.origin);
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(120000);
  await page.addInitScript(()=>{ window.localEvents=[]; window.gtag=(...args)=>window.localEvents.push(args); });
  page.on('pageerror', error => failures.push(error.message));
  page.on('response', response => { if (response.status() >= 400) failures.push(response.url()); });
  async function goto(url) {
    await page.goto(url, {waitUntil:'domcontentloaded'});
    await page.waitForSelector('#loading-screen[hidden], #loading-screen.failed', {state:'attached',timeout:90000});
    assert.ok(await page.locator('#loading-screen').isHidden(), url + ' startup failed');
  }
  // Follow the real article link, including its temporary language override.
  await page.goto('/distance/mars/?lang=zh');
  await page.waitForFunction(() => document.querySelector('#dist-km').innerText.includes('千米'));
  const articleDistance = await page.innerText('#dist-km');
  await page.tap('.orbit-now');
  await page.waitForSelector('#loading-screen[hidden]',{state:'attached'});
  await page.waitForSelector('#info-earth-distance:visible');
  assert.equal(await page.evaluate(() => window.CURRENT_FOCUS), 'Mars');
  assert.equal(await page.evaluate(() => SolarTimeline.mode()),'now');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
  assert.equal(await page.innerText('#info-earth-distance'),'距地球约 ' + articleDistance);
  await switchLanguage(page);
  assert.match(await page.textContent('#info-earth-distance'), /^Distance from Earth ≈ .+ million km$/);
  await page.tap('#calendar-status');
  await page.tap('#calendar-off');
  assert.ok(await page.isHidden('#info-earth-distance'));
  assert.deepEqual(failures,[]);
  console.log('Passed distance page to current Mars, temporary language, units and calendar exit');

  await goto('/?date=2026-11-11&focus=Asteroid+2981&lang=zh&quality=low');
  assert.match(await page.textContent('#info-title'), /模拟小行星 2981/);
  assert.ok(await page.locator('#info-radius-metric').isHidden());
  assert.ok(await page.locator('#simulation-note').isVisible());
  assert.ok(await page.locator('#info-earth-distance').isHidden());
  const selected = await page.evaluate(() => {
    const rock = findCelestialObject('Asteroid 2981');
    return [rock.mesh.userData.simulated, celestialObjects.filter(b=>b.mesh.userData.simulated).length, buildCurrentViewUrl().searchParams.get('focus')];
  });
  assert.deepEqual(selected, [true,701,'Asteroid 2981']);
  const sources = () => page.evaluate(() => localEvents.filter(e => e[1] === 'solar_object_focus').map(e => e[2].interaction_source));
  assert.deepEqual(await sources(),['url-focus']);
  await page.tap('#quick-search-open');
  await page.fill('#cosmos-search-input','火星');
  await page.press('#cosmos-search-input','Enter');
  await page.waitForFunction(() => window.CURRENT_FOCUS === 'Mars' && !isTransitioningCamera);
  for (const field of ['radius-metric','radius-relative','orbit-au','orbit-scene','eccentricity']) {
    const item = page.locator('#info-' + field);
    assert.ok(await item.evaluate(el => !el.hidden && !!el.textContent), 'Missing Mars data after viewing a simulated asteroid: '+field);
    // The compact layout omits artistic scene units. Physical fields must remain visible.
    if (field !== 'orbit-scene') assert.ok(await item.isVisible(),field);
  }
  assert.ok(await page.locator('#simulation-note').isHidden());
  assert.ok(await page.isVisible('#info-earth-distance'));
  const distanceAtDate = await page.textContent('#info-earth-distance');
  assert.equal(distanceAtDate, await page.evaluate(() => '距地球约 ' + SkyEphemeris.formatKm(
    SkyEphemeris.motion('Mars',SkyEphemeris.julianDate(new Date('2026-11-11T00:00:00Z'))).distKm,'Mars',true)));
  assert.match((await sources()).at(-1), /search/);
  await page.tap('#settings-toggle');
  assert(await page.isVisible('#settings-popover #time-select'));
  await page.selectOption('#scale-select','true');
  assert.deepEqual(await page.evaluate(() => localEvents.filter(e=>['solar_scale_change','solar_settings_open'].includes(e[1]))
    .map(e=>[e[1],e[2].layout,e[2].mode||''])),[['solar_settings_open','compact',''],['solar_scale_change','compact','true']]);
  await page.tap('#settings-toggle');
  await page.waitForFunction(() => !isTransitioningCamera);
  const dateTest = await page.evaluate(() => {
    const pos = name => findCelestialObject(name).mesh.getWorldPosition(new THREE.Vector3());
    return [celestialObjects.filter(o=>o.calendarOrbit).length, pos('Mars').distanceTo(pos('Earth'))/AU_SCENE,
      controls.target.distanceTo(pos('Mars')), document.getElementById('time-select').disabled];
  });
  assert.equal(dateTest[0],8);
  assert.ok(Math.abs(dateTest[1]-1.34940128) < .000001);
  assert.ok(dateTest[2]<1e-5 && dateTest[3]);
  assert.equal(await page.textContent('#info-earth-distance'),distanceAtDate,'Scale must not change physical distance');
  await page.tap('#focus-back');
  assert.match(await page.textContent('#info-title'), /2981/);
  await page.tap('#focus-release');
  assert.equal(await page.evaluate(() => trackedObject),null);
  await page.tap('#focus-overview');
  assert.ok(!await page.evaluate(() => buildCurrentViewUrl().searchParams.has('focus')));
  await page.tap('#calendar-status');
  await page.fill('#calendar-input','2024-02-29T12:00');
  await page.dispatchEvent('#calendar-input','change');
  const instant = () => page.evaluate(() => SolarTimeline.time());
  const leap = Date.parse('2024-02-29T12:00:00Z');
  assert.equal(await instant(), leap);
  await page.tap('#calendar-reverse');
  await page.waitForFunction(t => SolarTimeline.time() < t,leap);
  await page.tap('#calendar-pause');
  const then = await instant();
  await page.tap('#calendar-forward');
  await page.waitForFunction(t => SolarTimeline.time() > t,then);
  await page.tap('#calendar-pause');
  const shared = await page.evaluate(() => buildCurrentViewUrl().toString());
  assert.equal(Date.parse(new URL(shared).searchParams.get('date')),Math.trunc(await instant()));
  await page.tap('#calendar-now');
  await page.waitForFunction(() => Math.abs(SolarTimeline.time() - Date.now()) < 2000);
  await page.tap('#calendar-off');
  assert.equal(await instant(), null);
  assert.ok(!await page.evaluate(() => buildCurrentViewUrl().searchParams.has('date')));
  console.log('Passed mobile search, simulated belt link, camera history, true distances and calendar');

  await page.tap('#panel-open');
  await page.tap('#journey-open');
  if ((await page.textContent('#journey-play')) === '暂停') await page.tap('#journey-play');
  for (const title of ['地球','火星','小行星带','木星','土星']) {
    if (title !== '地球') await page.tap('#journey-next');
    assert.equal(await page.textContent('#journey-title'), title);
  }
  await page.setViewportSize({width:844,height:390});
  assert.ok(await page.isVisible('#journey-exit'));
  await page.selectOption('#journey-speed','4');
  await page.tap('#journey-play');
  await page.waitForFunction(() => document.querySelector('#journey-play').textContent==='重播');
  await page.tap('#journey-exit');
  assert.deepEqual(await page.evaluate(() => [scaleMode,SolarTimeline.mode(),controls.enabled]),['true','off',true]);
  await page.setViewportSize({width:1366,height:768});
  await switchLanguage(page);
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert(await page.isHidden('#time-select'));
  await page.click('#settings-toggle');
  await page.selectOption('#time-select','7');
  assert.deepEqual(await page.evaluate(()=>localEvents.filter(e=>e[1]==='solar_speed_change')
    .map(e=>[e[2].layout,e[2].mode])),[['wide','7']]);
  await page.selectOption('#time-select','artistic');
  await page.keyboard.press('Escape');
  assert(await page.isHidden('#time-select'));
  await page.locator('#faq-title').click();
  assert.equal(await page.locator('.faq-item').count(),9);
  await page.locator('.faq-item summary').nth(2).click();
  await switchLanguage(page);
  assert.ok(await page.locator('.faq-item').nth(2).evaluate(d => d.open && d.innerText.includes('行星日历')));
  await page.evaluate(() => {
    focusCelestialObject('Asteroid 2981', {duration:0});
    focusCelestialObject('Mars', {duration:0});
  });
  assert.ok(await page.isVisible('#info-orbit-scene'));
  assert.deepEqual(failures,[]);
  console.log('Passed five-stop voyage, playback, orientation change and bilingual FAQ');

  await page.setViewportSize({width:320,height:568});
  await page.goto('/experiments.html?lang=zh');
  for (const [i, name] of ['jump','light','mass','eclipse','seasons','volume'].entries()) {
    await page.locator('nav a').nth(i).click();
    await page.waitForSelector('nav a[href="#'+name+'"][aria-current]');
    await page.click('#run');
    if (!['eclipse','volume'].includes(name)) await page.click('#run');
    await page.click('#reset');
    await switchLanguage(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth));
    assert.equal(await page.locator('#readout strong').count(),2);
  }
  await page.locator('nav a[href="#eclipse"]').click();
  await page.waitForSelector('nav a[href="#eclipse"][aria-current]');
  assert.match(await page.textContent('#readout'),/太阳被完全遮挡/);
  await page.fill('#lab-angle','65');
  assert.equal(await page.textContent('#value-angle'),'65°');
  assert.match(await page.textContent('#readout'),/太阳被部分遮挡/);
  await page.selectOption('#lab-kind','lunar');
  await page.press('#lab-offset','End');
  assert.match(await page.textContent('#readout'), /没有食/);
  await page.click('#run');
  assert.match(await page.textContent('#readout'), /月全食/);
  assert.deepEqual(failures,[]);
  console.log('Passed all six labs on a narrow display with external requests blocked');

  // A low-profile device can still open a named asteroid even if its GLB fails.
  await page.route('**/models/bennu.glb', route => route.abort());
  await goto('/?quality=low&focus=Asteroid+Bennu&lang=en&date=2026-02-30');
  assert.match(await page.textContent('#info-title'), /Bennu/);
  assert.equal(await page.evaluate(() => SolarTimeline.active()),false);
  assert.ok(await page.locator('#info-asset-note').isVisible());
  assert.equal(await page.evaluate(() => findCelestialObject('Bennu').mesh.userData.radiusMetric),.245);
  assert.deepEqual(failures,[]);
  console.log('Passed named asteroid fallback on low quality and invalid calendar date');

  // A visitor who entered an expedition but found nothing yet still gets a
  // consistent return path from the home page, and the click is measurable.
  await goto('/?lang=en');
  await page.evaluate(() => {
    localStorage.removeItem('mzu-mars-discoveries-v1');
    localStorage.setItem('mzu-last-expedition-v1', JSON.stringify({
      key:'mzu-mars-discoveries-v1', at:Date.now(), foundCount:0, language:'en'
    }));
    window.dispatchEvent(new Event('storage'));
  });
  await page.waitForFunction(() => !document.querySelector('#resume-discovery').hidden);
  assert.equal(await page.getAttribute('#resume-discovery','href'),'mars-expedition.html');
  await page.click('#panel-open');
  await page.waitForFunction(() => !document.querySelector('#experience-panel').hidden &&
    !document.querySelector('#resume-discovery').hidden);
  const resumeHref = await page.getAttribute('#resume-discovery','href');
  await page.evaluate(() => document.querySelector('#resume-discovery')
    .addEventListener('click', event => event.preventDefault(), { once:true }));
  await page.click('#resume-discovery');
  assert.equal(await page.evaluate(() => localEvents.filter(event => event[1] === 'expedition_resume_click')
    .at(-1)?.[2]?.expedition_id),'mars');
  await page.goto(resumeHref,{waitUntil:'domcontentloaded'});
  await page.waitForURL('**/mars-expedition.html*',{ waitUntil:'domcontentloaded' });
  await goto('/?lang=en');

  // This visit uses the English URL override with a saved Chinese preference.
  await page.evaluate(() => {
    localStorage.setItem('mzu-mars-discoveries-v1', JSON.stringify(['dunes']));
    window.dispatchEvent(new Event('storage'));
  });
  assert.equal(await page.textContent('#passport-count'),'1/40');
  await page.click('#panel-open');
  await page.waitForFunction(() => !document.querySelector('#experience-panel').hidden &&
    !document.querySelector('#resume-discovery').hidden);
  await Promise.all([
    page.waitForURL('**/mars-expedition.html*',{ waitUntil:'domcontentloaded' }),
    page.click('#resume-discovery')
  ]);
  assert.equal(new URL(page.url()).searchParams.get('lang'),'en');
  assert.equal(await page.evaluate(() => localStorage.getItem('mzu-solar-lang')),'zh');

  // Capture the OS payload locally. No native share or clipboard operations.
  await page.goto('/passport.html?lang=zh');
  await page.evaluate(() => {
    const mars = SpacePassport.worlds.find(w => w.id === 'mars');
    localStorage.setItem(mars.key, JSON.stringify(mars.ids));
    window.dispatchEvent(new Event('storage'));
    Object.defineProperty(navigator,'share',{value:async data => { window.payload = data; }});
    Object.defineProperty(navigator,'canShare',{value:() => Boolean(window.allowFiles)});
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t => { window.copied = t; }}});
  });
  await page.selectOption('#postcard-select','mzu-mars-discoveries-v1');
  await page.waitForSelector('#share-postcard:enabled');
  assert.equal(await page.textContent('#total-found'),'5 / 40');
  await page.click('#share-postcard');
  const invitation = await page.evaluate(() => window.payload.url);
  assert.equal(invitation, baseURL+'/passport.html?world=mars&lang=zh#postcard-section');
  await page.click('#copy-passport-link');
  assert.equal(await page.evaluate(() => window.copied),invitation);
  await page.evaluate(() => { window.allowFiles = true; });
  await page.click('#share-postcard');
  assert.deepEqual(await page.evaluate(() => [payload.files[0].name,payload.files[0].type]),['mzu-mars-postcard.png','image/png']);
  await page.evaluate(() => localStorage.removeItem('mzu-mars-discoveries-v1'));
  await page.goto(invitation);
  assert.equal(await page.inputValue('#postcard-select'),'mzu-mars-discoveries-v1');
  assert.equal(await page.textContent('#total-found'),'0 / 40');
  assert.ok(await page.isDisabled('#share-postcard'));
  assert.deepEqual(failures,[]);
  console.log('Passed language on resume, simulated share and private progress checks');

  // Verify both navigation and 2D fallbacks with persistence denied.
  await page.addInitScript(() => {
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Unavailable','SecurityError');}});
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return /webgl/.test(type) ? null : original.call(this,type,...args);
    };
  });
  await page.goto('/?lang=zh');
  await page.waitForSelector('#loading-screen.failed');
  assert.ok(await page.isVisible('#loading-sandbox'));
  await page.click('#loading-sandbox');
  await page.waitForSelector('#sandbox');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN','Failure screen dropped the temporary language');
  await page.goto('/passport.html?lang=zh');
  await page.waitForSelector('#language-button');
  await switchLanguage(page);
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.deepEqual(failures,[]);
  console.log('Passed blocked-storage and WebGL fallback checks');
  await context.close();
}

run(verify);
