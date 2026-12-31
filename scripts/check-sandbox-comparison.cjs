'use strict';

// Headless regression for the transient same-start trajectory comparison.
// It deliberately uses the page's real GravitySandbox.predictOrbit method and
// does not alter the production analytics module or the share payload format.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
  for (const [width, height, mobile] of [[1360, 820, false], [390, 844, true], [320, 568, true]]) {
    const context = await browser.newContext({
      baseURL,
      locale: 'en-US',
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile
    });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === baseURL ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      let api;
      window.__comparisonPredicts = [];
      Object.defineProperty(window, 'GravitySandbox', {
        configurable: true,
        get() { return api; },
        set(original) {
          api = {
            ...original,
            predictOrbit(...args) {
              const bodies = (args[0] || []).map(body => [body.x, body.y, body.vx, body.vy, body.m]);
              window.__comparisonPredicts.push(bodies);
              return original.predictOrbit(...args);
            }
          };
        }
      });
    });
    await page.goto('/gravity-sandbox.html?lang=en&trial=1', { waitUntil:'domcontentloaded' });
    assert(await page.locator('#sandbox-trial').isVisible(),'a direct practice link opens the trial without firing');
    await page.goto('/gravity-sandbox.html?lang=en', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#sandbox-hud');
    const action = selector => mobile ? page.tap(selector) : page.click(selector);

    await action('[data-preset="empty"]');
    await page.evaluate(() => { window.__comparisonPredicts.length = 0; });
    await action('#sandbox-compare');
    assert.equal(await page.locator('#sandbox-comparison').isVisible(), true, 'comparison panel opens');
    assert.equal(await page.getAttribute('#sandbox-compare', 'aria-expanded'), 'true');
    await page.waitForFunction(() => window.__comparisonPredicts.length === 2);
    const sameInitialState = await page.evaluate(() =>
      JSON.stringify(window.__comparisonPredicts[0]) === JSON.stringify(window.__comparisonPredicts[1]));
    assert.equal(sameInitialState, true, 'both predictions receive identical initial bodies');
    assert.match(await page.textContent('#sandbox-comparison-reference-label'), /100%/);
    assert.match(await page.textContent('#sandbox-comparison-trial-label'), /150%/);

    await action('#sandbox-comparison-replay');
    assert.match(await page.textContent('#sandbox-comparison-replay'), /Continue|继续|Continuar|Tiếp tục|Continuer/);
    const pausedReadout = await page.textContent('#sandbox-comparison-readout');
    await page.waitForTimeout(180);
    assert.equal(await page.textContent('#sandbox-comparison-readout'), pausedReadout, 'pause keeps replay stable');
    await action('#sandbox-comparison-replay');
    await page.waitForFunction(() => /Replaying|正在回放|Reproduzindo|Reproduciendo|Đang phát lại|Lecture/.test(document.querySelector('#sandbox-comparison-readout').textContent));

    const predictionsBeforeRatio = await page.evaluate(() => window.__comparisonPredicts.length);
    await action('[data-comparison-ratio="0.7"]');
    await page.waitForFunction(count => window.__comparisonPredicts.length === count + 2, predictionsBeforeRatio);
    assert.match(await page.textContent('#sandbox-comparison-trial-label'), /70%/);
    assert.equal(await page.getAttribute('[data-comparison-ratio="0.7"]', 'aria-pressed'), 'true');

    await action('#sandbox-comparison-apply');
    assert.equal(await page.locator('#sandbox-comparison').isVisible(), false, 'applying closes the comparison');
    assert.match(await page.textContent('#sandbox-hud'), /^2\s/);
    await action('#sandbox-undo');
    assert.match(await page.textContent('#sandbox-hud'), /^1\s/);
    assert.equal(await page.isDisabled('#sandbox-undo'), true, 'undo restores the captured start');
    await page.keyboard.press('Escape');

    // The transient comparison must not add query state to named sharing.
    await action('#sandbox-share-card-open');
    assert.equal(await page.locator('#sandbox-share-card').isVisible(), true);
    assert.equal(await page.evaluate(() => new URL(document.querySelector('#sandbox-share-card-url').value).searchParams.has('comparison')), false);
    await page.click('#sandbox-share-card-close');

    for (const language of ['zh', 'pt', 'es', 'vi', 'fr']) {
      await switchLanguage(page, language);
      await action('#sandbox-compare');
      assert.ok((await page.textContent('#sandbox-comparison-hint')).trim().length > 12, `${language} comparison hint`);
      assert.ok((await page.textContent('#sandbox-comparison-apply')).trim().length > 2, `${language} apply label`);
      await action('#sandbox-comparison-cancel');
    }
    if (width <= 900) {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no horizontal overflow at ${width}px`);
    }
    assert.deepEqual(errors, [], `no page errors at ${width}x${height}`);
    await context.close();
    console.log(`Passed same-start comparison, replay, ratio retry, apply/undo, sharing and six-language layout at ${width}x${height}`);
  }
});
