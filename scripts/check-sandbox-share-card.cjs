'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
  const context = await browser.newContext({
    baseURL, locale: 'pt-BR', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
  });
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.origin === baseURL ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__copied = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async value => { window.__copied = String(value); } }
    });
  });
  await page.goto('/gravity-sandbox.html?lang=pt', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-hud');
  await page.click('#sandbox-share-card-open');
  assert.ok(await page.locator('#sandbox-share-card').isVisible());
  const originalPreview = await page.locator('#sandbox-share-preview').getAttribute('src');
  assert.match(originalPreview, /^data:image\/png/);
  const originalSystem = await page.evaluate(() => new URL(document.querySelector('#sandbox-share-card-url').value).searchParams.get('sys'));
  await page.fill('#sandbox-share-title', 'Anel de Aurora');
  await page.waitForFunction(() => {
    const url = new URL(document.querySelector('#sandbox-share-card-url').value);
    return new URLSearchParams(url.hash.slice(1)).get('name') === 'Anel de Aurora';
  });
  const href = await page.inputValue('#sandbox-share-card-url');
  assert.match(href, /sys=v2./);
  assert.equal(new URL(href).searchParams.get('name'), null);
  assert.equal(new URLSearchParams(new URL(href).hash.slice(1)).get('name'), 'Anel de Aurora');
  assert.equal(new URL(href).searchParams.get('sys'), originalSystem, 'editing the title must not rebuild the simulation snapshot');
  assert.equal(await page.locator('#sandbox-share-preview').getAttribute('src'), originalPreview, 'editing the title must not change the preview');
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.click('#sandbox-share-card-download')
  ]);
  assert.match(download.suggestedFilename(), /^mzu-gravity-anel-de-aurora\.png$/);
  await download.saveAs('.playwright-mcp/overnight-share.png');
  const downloadedPath = await download.path();
  if (downloadedPath) {
    const png = await fs.readFile(downloadedPath);
    assert.equal(png.readUInt32BE(16), 1200, 'share card PNG width');
    assert.equal(png.readUInt32BE(20), 675, 'share card PNG height');
  }
  assert.ok(!await page.evaluate(()=>OrbitProgress.snapshot().activities.includes('sandbox:share')), 'PNG download is not a share action');
  await page.click('#sandbox-share-card-copy');
  assert.equal(await page.evaluate(() => new URLSearchParams(new URL(window.__copied).hash.slice(1)).get('name')), 'Anel de Aurora');
  const activitiesAfterCopy = await page.evaluate(() => window.OrbitProgress?.snapshot?.().activities || []);
  assert.ok(activitiesAfterCopy.includes('sandbox:share'));
  await page.click('#lang-toggle');
  await page.click('#site-language-panel [data-language="es"]');
  assert.equal(await page.inputValue('#sandbox-share-title'), 'Anel de Aurora', 'creation title stays authored text after translation');
  await page.goto(href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#sandbox-shared-banner:not([hidden])');
  assert.match(await page.textContent('#sandbox-shared-label'), /Anel de Aurora/);
  await page.evaluate(() => localStorage.setItem('mzu-gravity-draft', 'keep-existing-draft'));
  await page.click('#sandbox-shared-remix');
  assert.ok(await page.locator('#sandbox-shared-banner').isHidden());
  assert.match(await page.textContent('#sandbox-status'), /copia compartida/i);
  await page.click('#lang-toggle');
  await page.click('#site-language-panel [data-language="pt"]');
  assert.ok(await page.locator('#sandbox-shared-banner').isHidden(), 'dismissed remix banner must stay hidden after language switch');
  assert.equal(await page.evaluate(() => localStorage.getItem('mzu-gravity-draft')), 'keep-existing-draft', 'viewing/remixing a link must not overwrite a local draft');
  await context.close();
  console.log('Passed named share card, copied link, PNG card and recipient remix flow');
});
