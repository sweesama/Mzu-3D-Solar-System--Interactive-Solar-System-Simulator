// Automated acceptance checks for Gravity Sandbox.
// Run from the project root with playwright-core and Chrome available.
//   node scripts/check-sandbox.cjs
'use strict';

const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

function hudCount(text) {
  const match = String(text || '').match(/^(\d+)\s+(?:body|bodies|个天体)/);
  return match ? Number(match[1]) : NaN;
}

async function openSandbox(context, baseURL, query, failures) {
  const page = await context.newPage();
  page.setDefaultTimeout(90000);
  if (failures) monitorPage(page, failures);
  await page.goto('/gravity-sandbox.html' + (query || ''), { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('load');
  await page.waitForSelector('#sandbox-hud');
  await page.waitForFunction(() => window.GravitySandbox && window.GravitySandboxState);
  return page;
}

async function exerciseResumePrompt(browser, baseURL) {
  const monitored = await monitoredContext(browser, baseURL, {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true
  });
  const { context, failures } = monitored;
  const first = await openSandbox(context, baseURL, '', failures);
  assert.ok(await first.locator('#sandbox-resume').isHidden(), 'no resume cue without a named save');
  await first.click('#sandbox-saves summary');
  await first.fill('#sandbox-save-name', 'Private resume test');
  await first.click('#sandbox-save-new');
  await waitToast(first);
  await first.close();

  // A new visit starts at the top, unlike a reload at the save form.
  const page = await openSandbox(context, baseURL, '', failures);
  assert.ok(await page.locator('#sandbox-resume').isVisible(), 'default entry offers the latest named save');
  assert.doesNotMatch(await page.textContent('#sandbox-resume'), /Private resume test/, 'resume cue never exposes the save name');
  const canvasBox = await page.locator('#sandbox').boundingBox();
  const resumeBox = await page.locator('#sandbox-resume').boundingBox();
  assert.ok(canvasBox && resumeBox &&
    resumeBox.y >= 0 && resumeBox.y + resumeBox.height <= canvasBox.y + 1 && resumeBox.y < page.viewportSize().height,
    'mobile resume cue should be immediately visible above the canvas');

  // A different tab may create a draft while this page still offers the old save.
  const second = await openSandbox(context, baseURL, '', failures);
  await second.click('[data-preset="binary"]');
  await second.waitForFunction(() => localStorage.getItem('mzu-gravity-draft') !== null);
  // Commit the final, still-moving snapshot on pagehide before capturing the
  // reference. Closing the tab alone can race Chromium's last storage event.
  await second.goto('about:blank');
  await second.close();
  const otherDraft = await page.evaluate(() => localStorage.getItem('mzu-gravity-draft'));
  await page.click('#sandbox-resume');
  await waitToast(page);
  assert.match(await page.textContent('#sandbox-toast'), /draft/i);
  assert.equal(await page.evaluate(() => localStorage.getItem('mzu-gravity-draft')), otherDraft);
  await page.evaluate(() => localStorage.removeItem('mzu-gravity-draft'));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('#sandbox-resume');
  // A real user operation dismisses the cue before it can replace their work.
  await page.click('#sandbox-pause');
  await page.waitForFunction(() => localStorage.getItem('mzu-gravity-draft') !== null);
  assert.ok(await page.locator('#sandbox-resume').isHidden(), 'new operation dismisses the cue');

  // A pending draft takes priority over a named save on a fresh default entry.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');
  assert.ok(await page.locator('#sandbox-resume').isHidden(), 'draft recovery suppresses resume cue');
  await page.evaluate(() => localStorage.removeItem('mzu-gravity-draft'));

  // Pure language selection is not an experiment URL and may still offer resume.
  for (const [lang, label] of [['en', 'Continue last saved system'], ['zh', '继续上次保存的星系'], ['pt', 'Continuar o último sistema salvo'], ['es', 'Continuar el último sistema guardado'], ['vi', 'Tiếp tục hệ sao đã lưu gần đây'], ['fr', 'Reprendre le dernier système enregistré']]) {
    await page.goto('/gravity-sandbox.html?lang=' + lang, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#sandbox-hud');
    assert.ok(await page.locator('#sandbox-resume').isVisible(), lang + ' resume cue');
    assert.match(await page.textContent('#sandbox-resume'), new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await page.click('#sandbox-resume');
    await waitToast(page);
    assert.match(await page.textContent('#sandbox-toast'), /saved|salvo|guardado|đã|enregistré|载入|已载入/i, lang + ' load feedback');
  }

  // Share/experiment parameters are explicit destinations, so never show it.
  const sharedQuery = await page.evaluate(() => {
    const records = JSON.parse(localStorage.getItem('mzu-gravity-systems'));
    return '?sys=' + encodeURIComponent(records[0].snapshot);
  });
  await page.goto('/gravity-sandbox.html' + sharedQuery, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');
  assert.ok(await page.locator('#sandbox-resume').isHidden(), 'shared URL suppresses resume cue');
  await page.goto('/gravity-sandbox.html#sandbox-saves', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');
  assert.ok(await page.locator('#sandbox-resume').isHidden(), 'explicit saves hash suppresses resume cue');

  // The saved record can disappear between rendering and clicking without
  // replacing the current system or throwing a page error.
  await page.goto('/gravity-sandbox.html?lang=en', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');
  assert.ok(await page.locator('#sandbox-resume').isVisible(), 'resume cue returns on a clean default entry');
  await page.evaluate(() => localStorage.removeItem('mzu-gravity-systems'));
  await page.click('#sandbox-resume');
  await waitToast(page);
  assert.match(await page.textContent('#sandbox-toast'), /no longer|不可用|disponível|disponible|khả dụng|disponible/i);
  assert.ok(await page.locator('#sandbox-resume').isHidden(), 'stale cue closes safely');

  await page.close();
  assert.deepEqual(failures, []);
  await context.close();
}

async function monitoredContext(browser, baseURL, options) {
  const context = await browser.newContext(Object.assign({ baseURL, locale: 'en-US', acceptDownloads: true }, options || {}));
  const sameOrigin = new URL(baseURL).origin;
  const failures = [];
  await context.route('**/*', route => {
    const requestURL = new URL(route.request().url());
    if (requestURL.origin === sameOrigin || requestURL.protocol === 'data:' || requestURL.protocol === 'blob:') return route.continue();
    failures.push('remote request blocked: ' + requestURL.href);
    return route.abort();
  });
  return { context, failures };
}

function monitorPage(page, failures) {
  page.on('pageerror', error => failures.push('pageerror: ' + error.message));
  page.on('response', response => {
    if (response.status() >= 400) failures.push('HTTP ' + response.status() + ': ' + response.url());
  });
}

async function waitToast(page) {
  await page.waitForFunction(() => {
    const node = document.querySelector('#sandbox-toast');
    return node && node.classList.contains('visible') && node.textContent.trim();
  });
}

async function exerciseNormalSandbox(browser, baseURL) {
  const monitored = await monitoredContext(browser, baseURL, {
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true
  });
  const { context, failures } = monitored;
  const page = await openSandbox(context, baseURL, '?lang=en', failures);
  page.on('dialog', dialog => dialog.accept());

  // Start with a known empty browser profile so draft recovery does not affect
  // the assertions below.
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');

  assert.equal(hudCount(await page.textContent('#sandbox-hud')), 4, 'starter preset');
  assert.equal(await page.locator('#sandbox-view').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#sandbox-tilt').inputValue(), '0.72');
  assert.equal(await page.locator('[data-preset]').count(),5,'one control per experiment');
  const estimates=await page.evaluate(()=>{
    const sim=window.GravitySandbox, v=sim.circularSpeed(100);
    return [[0,v],[0,-v],[v,0],[v*.6,v*.8],[0,v*1.7]].map(([x,y])=>sim.nearCircular(100,0,x,y,sim.SUN_MASS));
  });
  assert.deepEqual(estimates,[true,true,false,false,false]);
  const questions=new Set();

  // Every starter preset has a deterministic body count.
  for (const [preset, count] of [['demo', 4], ['binary', 5], ['slingshot', 5], ['harmonic', 7], ['empty', 1]]) {
    await page.click(`[data-preset="${preset}"]`);
    await page.waitForFunction(expected => {
      const text = document.querySelector('#sandbox-hud')?.textContent || '';
      return Number(text.match(/^(\d+)/)?.[1]) === expected;
    }, count);
    assert.equal(hudCount(await page.textContent('#sandbox-hud')), count, preset + ' preset');
    const question=await page.innerText('#sandbox-observation');
    assert(question.length>10);
    if(preset==='slingshot')assert.match(question,/comets/);
    questions.add(question);
  }
  assert.equal(questions.size,5);
  await page.click('[data-preset="demo"]');

  // Controls should update the real running model, while a drag adds a body.
  await page.click('#sandbox-pause');
  assert.match(await page.textContent('#sandbox-pause'), /Play|播放/);
  await page.click('#sandbox-speed');
  assert.match(await page.textContent('#sandbox-speed'), /2|速度/);
  await page.click('#sandbox-trails');
  assert.equal(await page.locator('#sandbox-trails').getAttribute('aria-pressed'), 'false');
  await page.locator('#sandbox-sun-mass').fill('2');
  await page.locator('#sandbox-sun-mass').dispatchEvent('input');
  assert.match(await page.textContent('#sandbox-hud'), /2(?:\.0+)?×/);
  const box = await page.locator('#sandbox').boundingBox();
  assert.ok(box && box.width > 200 && box.height > 150, '2D canvas is laid out');
  await page.mouse.move(box.x + box.width * 0.78, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.64, box.y + box.height * 0.42, { steps: 3 });
  assert.match(await page.innerText('#sandbox-observation'),/Circular speed estimate/);
  await page.mouse.up();
  await page.waitForFunction(() => /^5\s/.test(document.querySelector('#sandbox-hud')?.textContent || ''));
  assert.equal(hudCount(await page.textContent('#sandbox-hud')), 5, 'drag launches a body');

  // Require the real WebGL path in this context. The next context exercises
  // the lightweight fallback separately.
  await page.click('#sandbox-view');
  await page.waitForFunction(() => document.querySelector('#sandbox-view')?.getAttribute('aria-pressed') === 'true');
  await page.locator('#sandbox-tilt').fill('0.9');
  await page.locator('#sandbox-tilt').dispatchEvent('input');
  assert.equal(await page.locator('#sandbox-tilt').inputValue(), '0.9');
  await page.waitForSelector('#sandbox-3d:visible');
  assert.ok(await page.evaluate(() => Boolean(window.THREE) && document.querySelector('#sandbox-3d').width>1));
  assert.ok(await page.evaluate(() => {
    const box = id => document.getElementById(id).getBoundingClientRect();
    const gl = box('sandbox-3d'), flat = box('sandbox');
    return Math.abs(gl.top-flat.top)<1 && Math.abs(gl.bottom-flat.bottom)<1 && box('sandbox-hud').top >= flat.bottom-0.5;
  }), 'Mobile controls must not cover the canvas or shift the tilted view');

  // Native sharing is not available in headless Chrome. Stub only clipboard
  // permission so the actual share handler and encoded snapshot are exercised.
  await page.evaluate(() => {
    window.__sandboxShared = '';
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async value => { window.__sandboxShared = String(value); } }
    });
  });
  await page.click('#sandbox-share');
  await page.waitForFunction(() => window.__sandboxShared && window.__sandboxShared.includes('sys=v2.'));
  const sharedURL = await page.evaluate(() => window.__sandboxShared);
  const shared = new URL(sharedURL);
  assert.equal(shared.pathname, '/gravity-sandbox.html');
  assert.equal(shared.searchParams.get('view'), '25');
  assert.equal(shared.searchParams.get('tilt'), '0.9');
  const sharedPage = await openSandbox(context, baseURL, shared.search, failures);
  assert.ok(await sharedPage.locator('#sandbox-shared-banner').isVisible(), 'shared snapshot banner');
  assert.equal(hudCount(await sharedPage.textContent('#sandbox-hud')), 5, 'shared body count');
  await sharedPage.close();

  // Named multi-save workflow, update confirmation, deletion, and export.
  await page.click('#sandbox-saves summary');
  await page.fill('#sandbox-save-name', 'First test system');
  await page.click('#sandbox-save-new');
  await waitToast(page);
  await page.click('[data-preset="binary"]');
  await page.fill('#sandbox-save-name', 'Second test system');
  await page.click('#sandbox-save-new');
  await waitToast(page);
  assert.equal(await page.locator('#sandbox-save-list option').count(), 3, 'two named systems plus placeholder');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).length), 2);

  const recordsBeforeUpdate = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')));
  await page.selectOption('#sandbox-save-list', recordsBeforeUpdate[0].id);
  await page.fill('#sandbox-save-name', 'Updated test system');
  await page.click('#sandbox-save');
  await waitToast(page);
  const recordsAfterUpdate = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')));
  assert.equal(recordsAfterUpdate.length, 2);
  assert.ok(recordsAfterUpdate.some(record => record.name === 'Updated test system'));
  await page.click('#sandbox-save-delete');
  await waitToast(page);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).length), 1);

  const downloadPromise = page.waitForEvent('download');
  await page.click('#sandbox-save-export');
  const download = await downloadPromise;
  assert.match(download.suggestedFilename(), /gravity-sandbox-systems\.json$/);
  const exported = JSON.parse(require('node:fs').readFileSync(await download.path(), 'utf8'));
  assert.equal(exported.format, 'mzu-gravity-systems');
  assert.ok(Array.isArray(exported.saves) && exported.saves.length >= 1);

  // Import is additive and resolves duplicate IDs instead of overwriting a
  // named local save.
  const importRecord = exported.saves[0];
  await page.setInputFiles('#sandbox-save-file', {
    name: 'systems.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ format: 'mzu-gravity-systems', version: 1, saves: [importRecord] }))
  });
  await waitToast(page);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).length), 2, 'import adds a duplicate-ID record safely');
  assert.equal(await page.locator('#sandbox-save-list option').count(), 3);

  // The chosen view is also saved. Loading the selected record restores 2.5D.
  const recordsForLoad = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')));
  const perspectiveRecord = recordsForLoad.find(record => record.viewMode);
  if (perspectiveRecord) {
    await page.selectOption('#sandbox-save-list', perspectiveRecord.id);
    await page.click('#sandbox-save-load');
    await waitToast(page);
    assert.equal(await page.locator('#sandbox-view').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#sandbox-tilt').inputValue(), perspectiveRecord.tilt.toString());
  }

  // Two records with the same bodies but different camera states must restore
  // both the view mode and the precise saved tilt.
  await page.locator('#sandbox-tilt').fill('0.6');
  await page.locator('#sandbox-tilt').dispatchEvent('input');
  await page.fill('#sandbox-save-name', 'Tilted test system');
  await page.click('#sandbox-save-new');
  await waitToast(page);
  const tiltedId = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).find(record => record.name === 'Tilted test system').id);
  await page.click('#sandbox-view');
  await page.waitForFunction(() => document.querySelector('#sandbox-view')?.getAttribute('aria-pressed') === 'false');
  await page.fill('#sandbox-save-name', 'Flat test system');
  await page.click('#sandbox-save-new');
  await waitToast(page);
  const flatId = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).find(record => record.name === 'Flat test system').id);
  await page.selectOption('#sandbox-save-list', tiltedId);
  await page.click('#sandbox-save-load');
  await waitToast(page);
  assert.equal(await page.locator('#sandbox-view').getAttribute('aria-pressed'), 'true', 'loading a tilted save restores 2.5D');
  assert.equal(await page.locator('#sandbox-tilt').inputValue(), '0.6');
  await page.waitForSelector('#sandbox-3d:visible');
  await page.selectOption('#sandbox-save-list', flatId);
  await page.click('#sandbox-save-load');
  await waitToast(page);
  assert.equal(await page.locator('#sandbox-view').getAttribute('aria-pressed'), 'false', 'loading a flat save restores 2D');
  assert.ok(await page.locator('#sandbox-3d').isHidden(), 'Flat save still covered by the 3D canvas');

  // Fill the documented twelve-record quota and verify the next save is
  // rejected without changing the stored list.
  let recordCount = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).length);
  for (let i = recordCount; i < 12; i++) {
    await page.fill('#sandbox-save-name', 'Quota system ' + i);
    await page.click('#sandbox-save-new');
    await waitToast(page);
  }
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).length), 12);
  await page.waitForFunction(() => /12|容量|full/i.test(document.querySelector('#sandbox-save-note')?.textContent || ''));
  await page.fill('#sandbox-save-name', 'Quota overflow');
  await page.click('#sandbox-save-new');
  await waitToast(page);
  assert.match(await page.textContent('#sandbox-toast'), /full|容量|满/);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-gravity-systems')).length), 12);

  // The previous single-save key remains readable for old local builds.
  const legacySnapshot = await page.evaluate(() => {
    const records = JSON.parse(localStorage.getItem('mzu-gravity-systems'));
    localStorage.removeItem('mzu-gravity-systems');
    localStorage.removeItem('mzu-gravity-draft');
    localStorage.setItem('mzu-gravity-system', records[0].snapshot);
    return records[0].snapshot;
  });
  assert.match(legacySnapshot, /^v2\./);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');
  await page.click('#sandbox-saves summary');
  await page.waitForFunction(() => !document.querySelector('#sandbox-load')?.hidden);
  await page.click('#sandbox-load');
  await waitToast(page);
  assert.match(await page.textContent('#sandbox-toast'), /Older local save|旧版本|载入/i);

  // Mobile layout remains inside the viewport after the new save controls.
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile sandbox has no horizontal overflow');
  await page.close();
  assert.deepEqual(failures, []);
  await context.close();
}

async function exerciseBlockedStorageAndWebGL(browser, baseURL) {
  const monitored = await monitoredContext(browser, baseURL, {
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    isMobile: true
  });
  const { context, failures } = monitored;
  await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Unavailable', 'SecurityError'); } });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /^(webgl|webgl2|experimental-webgl)$/i.test(type) ? null : original.call(this, type, ...args);
    };
  });
  const page = await openSandbox(context, baseURL, '?lang=zh', failures);
  page.on('dialog', dialog => dialog.accept());
  await page.click('#sandbox-saves summary');
  await page.waitForFunction(() => /存储不可用|浏览器本机存储/.test(document.querySelector('#sandbox-save-note')?.textContent || ''));
  await page.click('#sandbox-save-new');
  await waitToast(page);
  assert.match(await page.textContent('#sandbox-toast'), /存储|导出|不可用/);
  await page.click('#sandbox-view');
  await page.waitForFunction(() => document.querySelector('#sandbox-view')?.getAttribute('aria-pressed') === 'true');
  await page.waitForFunction(() => /WebGL|画布|无法使用/.test(document.querySelector('#sandbox-toast').textContent));
  assert.ok(await page.locator('#sandbox-3d').isHidden(), 'WebGL-disabled fallback keeps 3D canvas hidden');
  assert.ok(await page.locator('#sandbox').isVisible(), '2D canvas remains available');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'blocked-storage mobile layout');
  await page.close();
  assert.deepEqual(failures, []);
  await context.close();
}

async function exercisePrecision(browser,baseURL) {
  const {context,failures} = await monitoredContext(browser,baseURL,{viewport:{width:1366,height:768}});
  await context.addInitScript(() => {
    Object.defineProperty(navigator,'share',{value:async ({url})=>{window.shared=url;}});
  });
  const page = await openSandbox(context,baseURL,'',failures);
  await switchLanguage(page);
  await page.click('#sandbox-pause');
  const link = () => page.evaluate(() => {
    window.shared = null;
    document.querySelector('#sandbox-share').click();
    return window.shared;
  });
  async function check() {
    const before = await link();
    assert.match(before, /\?sys=v2\./);
    await page.goto(before);
    assert.equal(await link(),before,'Paused snapshots must round-trip byte for byte');
  }
  for (const name of ['demo','binary','slingshot','harmonic','empty']) {
    await page.click('[data-preset="'+name+'"]');
    if (name==='binary') assert.match(await page.textContent('#sandbox-hud'),/0\.675×/);
    await check();
  }
  for (const op of ['speed','zoom-in','assist','trails']) await page.click('#sandbox-'+op);
  await page.locator('#sandbox-sun-mass').fill('0.25');
  await page.locator('#sandbox').scrollIntoViewIfNeeded();
  const box = await page.locator('#sandbox').boundingBox();
  for (let i=0;i<40;i++) {
    const a = i*Math.PI/20;
    await page.mouse.click(box.x+box.width/2+165*Math.cos(a),box.y+box.height/2+165*Math.sin(a));
  }
  assert.match(await page.textContent('#sandbox-hud'),/41 .*0\.25×/);
  await check();
  const full = await link();
  await page.goto(full.slice(0,-4));
  assert.match(await page.textContent('#sandbox-status'),/无效/);
  assert.deepEqual(failures,[]);
  await context.close();
}

async function exerciseDraftAndQuota(browser,baseURL) {
  const {context,failures} = await monitoredContext(browser,baseURL,{viewport:{width:390,height:844}});
  const page = await openSandbox(context,baseURL,'?lang=en',failures);
  await page.click('[data-preset="harmonic"]');
  await page.click('#sandbox-pause');
  await page.waitForFunction(()=>localStorage.getItem('mzu-gravity-draft')!==null);
  await page.reload();
  assert.equal(hudCount(await page.textContent('#sandbox-hud')),7);
  assert.equal(await page.textContent('#sandbox-pause'),'Play');
  await page.click('#sandbox-saves summary');
  await page.fill('#sandbox-save-name','Local record');
  await page.click('#sandbox-save-new');
  assert.equal(await page.evaluate(()=>localStorage.getItem('mzu-gravity-draft')),null);
  await page.addInitScript(()=>{
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key,value) {
      if (value.length > (this.getItem(key)?.length || 0)) throw new DOMException('Quota','QuotaExceededError');
      return original.call(this,key,value);
    };
  });
  await page.reload();
  await page.click('#sandbox-saves summary');
  assert.equal(await page.locator('#sandbox-save-list option').count(),2);
  await page.selectOption('#sandbox-save-list',{index:1});
  await page.click('#sandbox-save-load');
  assert.equal(hudCount(await page.textContent('#sandbox-hud')),7);
  await page.click('[data-preset="demo"]');
  await page.click('#sandbox-save-new');
  assert.match(await page.textContent('#sandbox-toast'),/unavailable/);
  const [file] = await Promise.all([page.waitForEvent('download'),page.click('#sandbox-save-export')]);
  const data = JSON.parse(require('node:fs').readFileSync(await file.path(),'utf8'));
  assert.equal(data.saves.length,2,'Quota fallback must back up both the named and unsaved systems');
  assert.ok(data.saves.some(s=>s.name==='Local record'));
  page.on('dialog',d=>d.accept());
  await page.click('#sandbox-save-delete');
  assert.equal(await page.locator('#sandbox-save-list option').count(),1);
  assert.deepEqual(failures,[]);
  await context.close();
}

run(async (browser, baseURL) => {
  await exerciseResumePrompt(browser, baseURL);
  console.log('Passed named-save resume cue, six-language labels and safe exclusions');
  await exercisePrecision(browser,baseURL);
  await exerciseDraftAndQuota(browser,baseURL);
  console.log('Passed draft recovery, quota limits, all five snapshot presets and 40-body sharing');
  await exerciseNormalSandbox(browser, baseURL);
  console.log('Passed sandbox presets, physics controls, drag launch, 2.5D view, sharing, saves and import/export');
  await exerciseBlockedStorageAndWebGL(browser, baseURL);
  console.log('Passed blocked-storage and WebGL fallback checks on mobile');
});
