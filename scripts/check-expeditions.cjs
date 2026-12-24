// Run with Node, playwright-core and Chrome. See readme.md.
// Only the test browser receives a handle to the engine. Movement, collisions,
// discovery ranges, dialogs, events and persistence use the production code.
'use strict';
const { run, switchLanguage } = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const names = ['mercury','venus','jupiter','saturn','uranus','neptune','moon','mars'];

function instrument(world) {
  const src = fs.readFileSync(path.join(__dirname,'..',world+'.js'),'utf8');
  const model = (world === 'moon' ? 'Lunar' : world[0].toUpperCase()+world.slice(1)) + 'Expedition';
  const movement = src.match(/\w+\.updateWalker\([^\n]+?\);/);
  assert.ok(movement && src.split('ready = true;').length === 2,'Unknown engine: '+world);
  const step = movement[0].replace(/\{ forward, right, yaw, [^}]+ \}/,'input');
  assert.match(step, /\binput\b/);
  return src.replace('ready = true;', 'window.routeTest = { ui: discoveryUI, body: () => walker, model: '+model+
    ', step(input,dt){ '+step+' } }; ready = true;');
}

async function explore() {
  const {ui,body,model,step} = window.routeTest;
  const $ = id => document.getElementById(id);
  const results = [];
  for (const [index,target] of model.discoveries.entries()) {
    const flying = Number.isFinite(target.y);
    let frames = 0;
    while (!model.canDiscover(body(),index)) {
      const b = body();
      const distance = Math.hypot(target.x-b.x,target.z-b.z);
      const aim = model.guidance(b,index);
      if (++frames > 18000) throw new Error('Unreachable: '+JSON.stringify({target,body:b,aim}));
      step({
        yaw: Math.atan2(b.x-aim.x,b.z-aim.z),
        forward: distance > 2 ? 1 : 0, right: 0, fast: distance > 18,
        jump: flying && b.y + b.vy * .4 < target.y,
        down: flying && b.y + b.vy * .4 > target.y + 2, pull: 1
      },1/60);
    }
    ui.update(0);
    if ($('discover-button').disabled) throw new Error('Discovery disabled at '+target.id);
    $('discover-button').click();
    const saved = JSON.parse(localStorage.getItem(model.STORAGE_KEY));
    if (!$('discovery-dialog').open || !saved?.includes(target.id) || saved.length !== index+1 ||
        !$('discovery-title').textContent || !$('discovery-label').textContent.includes((index+1)+' / 5')) {
      throw new Error('Discovery did not register: '+target.id);
    }
    results.push(target.id);
    $('continue-route').click();
  }
  // Reopen an already discovered entry. This must not award it a second time.
  ui.select(0);
  $('discover-button').click();
  if (!$('discovery-dialog').open) throw new Error('Journal review failed');
  const note = () => ['discovery-title','discovery-description','discovery-detail'].map(id => $(id).textContent);
  const original = note();
  if (!original.every(s => /[\u3400-\u9fff]/.test(s))) throw new Error('Untranslated discovery dialog: '+original);
  document.querySelector('[data-language="en"]').click();
  if (document.documentElement.lang !== 'en' || note().some(s=> !s || /[\u3400-\u9fff]/.test(s))) {
    throw new Error('Open discovery did not switch to English: '+note());
  }
  const english = note();
  for (const lang of ['pt','es','vi','fr']) {
    const applied = new Promise(resolve => addEventListener('site-language-change', resolve, {once:true}));
    document.querySelector('[data-language="'+lang+'"]').click();
    await applied;
    if (note().some((s,i)=> !s || /[\u3400-\u9fff]/.test(s) || (i && s === english[i]))) {
      throw new Error('Untranslated journal in '+lang+': '+note());
    }
  }
  document.querySelector('[data-language="zh"]').click();
  if (!original.every((s,i)=>note()[i] === s) || !$('discovery-dialog').open) throw new Error('Journal language restore failed: '+JSON.stringify({original,restored:note(),open:$('discovery-dialog').open}));
  $('continue-route').click();
  return {results,events:window.recordedEvents.filter(e=>e[0]==='event' && e[1].startsWith('expedition_'))};
}

run(async (browser,baseURL) => {
  const context = await browser.newContext({baseURL,locale:'en-US',viewport:{width:390,height:750},isMobile:true,hasTouch:true});
  context.setDefaultTimeout(90000);
  const failures = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (/^https?:$/.test(url.protocol) && url.origin !== baseURL) {
      failures.push('External request: '+url.origin);
      return route.abort();
    }
    return route.continue();
  });
  await context.addInitScript(() => {
    window.recordedEvents = [];
    window.gtag = (...args) => window.recordedEvents.push(args);
  });
  context.on('page', page => page.on('pageerror',e => failures.push(e.message)));
  context.on('response', r => { if (r.status() >= 400) failures.push(r.url()); });
  // Switch language once, then follow ordinary links without language queries.
  const start = await context.newPage();
  await start.goto('/?quality=low');
  await start.waitForSelector('#loading-screen[hidden]',{state:'attached'});
  await switchLanguage(start);
  assert.equal(await start.locator('html').getAttribute('lang'),'zh-CN');
  await start.close();
  for (const world of names) {
    const page = await context.newPage();
    const body = instrument(world);
    page.on('console', e=>{ if(e.type()==='error') console.warn(world,e.text().slice(0,180)); });
    await page.route('**/'+world+'.js*', route => route.fulfill({body, contentType:'application/javascript'}));
    const url = '/'+world+(world==='moon'?'':'-expedition')+'.html?quality=low';
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#begin-button:enabled');
    const back = new URL(await page.getAttribute('#return-orbit','href'), page.url());
    assert.equal(back.pathname,'/');
    assert.equal(back.searchParams.get('focus'),world[0].toUpperCase()+world.slice(1));
    assert.equal(back.searchParams.get('quality'),'low');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN',world+' lost saved language');
    assert.equal(await page.evaluate(()=>window.recordedEvents.some(e=>e[1]==='expedition_start')),false);
    assert.deepEqual(await page.evaluate(() => Array.from(document.querySelectorAll('[data-zh-label]'))
      .filter(el => el.getAttribute('aria-label') !== el.dataset.zhLabel).map(el=>el.id)), [], world+' accessibility labels');
    await page.tap('#begin-button');
    const {results,events} = await page.evaluate(explore);
    assert.equal(results.length,5);
    const opens=events.filter(e=>e[1]==='expedition_use'&&e[2].action==='open'&&e[2].world===world);
    assert.equal(opens.length,1,world+' entrance should be counted once');
    assert.equal(events.filter(e=>e[1]==='expedition_start').length,1);
    assert.equal(events.filter(e=>e[1]==='expedition_complete').length,1);
    const found = events.filter(e=>e[1]==='expedition_discovery');
    assert.deepEqual(found.map(e=>e[2].discovery_id),results);
    assert.deepEqual(found.map(e=>e[2].found_count),[1,2,3,4,5]);
    console.log('Passed '+world+': '+results.join(', '));
    await page.close();
  }
  const page = await context.newPage();
  const exported = new Set();
  await page.goto('/passport.html');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-CN');
  assert.equal(await page.textContent('#total-found'),'40 / 40');
  assert.equal(await page.evaluate(()=>OrbitProgress.snapshot().activities.filter(id=>id.startsWith('note:')).length),8);
  assert.equal(await page.locator('.medal-grid a.earned').count() >= 3,true);
  assert.equal(await page.textContent('#worlds-complete'),'8 / 8');
  assert.equal(await page.locator('#postcard-select option').count(),8);
  for (let index=0;index<8;index++) {
    await page.selectOption('#postcard-select',{index});
    await page.waitForSelector('#download-postcard:enabled');
    const [file] = await Promise.all([page.waitForEvent('download'),page.click('#download-postcard')]);
    const png = fs.readFileSync(await file.path());
    exported.add(file.suggestedFilename());
    assert.match(file.suggestedFilename(),/^mzu-[a-z]+-postcard\.png$/);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,750]);
  }
  assert.equal(exported.size, 8);
  console.log('Passed 40/40, eight postcard downloads');
  page.on('console',e=>{ if(e.type()==='error') console.warn(e.text().slice(0,220)); });
  await page.goto('/?quality=low&lang=zh',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#loading-screen[hidden],#loading-screen.failed',{state:'attached'});
  assert.ok(await page.isHidden('#loading-screen'), 'Return to explorer failed. '+failures.join(', '));
  assert.equal(await page.textContent('#passport-count'),'40/40');
  assert.equal(await page.getAttribute('#resume-discovery','href'),'passport.html');
  assert.deepEqual(failures,[]);
  console.log('Passed 40/40, eight postcard downloads and homepage summary');
  await context.close();
});
