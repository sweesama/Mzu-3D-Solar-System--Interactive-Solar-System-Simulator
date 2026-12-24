'use strict';
// Classroom-only browser check. It exercises the no-account activity board
// without sending the prediction or evidence fields to a remote service.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const context = await browser.newContext({ baseURL, locale:'en-US', viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(30000);
    await page.goto('/classroom.html', { waitUntil:'domcontentloaded' });
    await page.waitForSelector('#classroom-flow');
    assert.deepEqual(await page.locator('[data-flow-activity]').evaluateAll(nodes => nodes.map(node => node.dataset.flowActivity)), ['gravity','light','seasons','mass']);
    assert.deepEqual(await page.evaluate(() => Object.keys(window.ClassroomFlow.activities)), ['gravity','light','seasons','mass']);
    assert.equal(await page.locator('#worksheet-mass').count(),1);
    await page.focus('[data-flow-activity="gravity"]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('[data-flow-activity="light"]').getAttribute('aria-selected'),'true');

    await page.click('[data-flow-activity="light"]');
    await page.selectOption('#flow-prediction','neptune');
    await page.selectOption('#flow-observation','neptune');
    await page.fill('#flow-evidence','The pulse takes longer to reach the farther planet.');
    await page.click('#flow-record');
    assert.match(await page.textContent('#flow-status'), /Prediction saved/i);
    assert.equal(new URL(page.url()).hash,'');

    const local = await page.evaluate(() => JSON.parse(localStorage.getItem('solar-classroom-board-v2')));
    assert.equal(local.activities.light.prediction,'neptune');
    assert.equal(local.activities.light.evidence,'The pulse takes longer to reach the farther planet.');

    await page.click('[data-flow-activity="mass"]');
    assert.equal(await page.locator('#flow-mass-model').isHidden(),false);
    await page.click('#flow-mass-check');
    assert.match(await page.textContent('#flow-model-status'), /1\.414/);
    await page.locator('#flow-mass-speed').evaluate((node) => { node.value='1.414'; node.dispatchEvent(new Event('input',{bubbles:true})); });
    await page.click('#flow-mass-check');
    assert.match(await page.textContent('#flow-model-status'), /required speed is 1\.414/i);
    const shared = await page.evaluate(() => window.ClassroomFlow.shareUrl());
    const sharedUrl = new URL(shared);
    assert.match(sharedUrl.search, /^\?lang=en$/);
    assert.match(sharedUrl.hash, /^#classroom=activity=mass&mass=2\.00&speed=1\.41$/);
    assert(!shared.includes('evidence') && !shared.includes('prediction') && !shared.includes('Team'));

    const reloaded = await context.newPage();
    await reloaded.goto(shared, { waitUntil:'domcontentloaded' });
    await reloaded.waitForSelector('#classroom-flow');
    assert.equal(await reloaded.locator('[data-flow-activity="mass"]').getAttribute('aria-selected'),'true');
    assert.equal(await reloaded.inputValue('#flow-mass-factor'),'2');
    assert.equal(await reloaded.inputValue('#flow-mass-speed'),'1.41');
    await reloaded.close();

    await page.click('[data-flow-activity="light"]');
    assert.equal(await page.locator('#flow-experiment').getAttribute('href'),'/experiments.html#light');

    await page.click('#flow-verify');
    assert.match(await page.textContent('#flow-status'), /agrees with this model/i);
    await page.selectOption('#flow-observation','earth');
    await page.click('#flow-verify');
    assert.match(await page.textContent('#flow-status'), /does not match this model/i);
    await page.click('#flow-reveal');
    assert.match(await page.textContent('#flow-status'), /Model answer: Neptune/i);

    await page.click('#flow-clear');
    assert.equal(new URL(page.url()).hash,'');
    assert.equal(await page.inputValue('#flow-prediction'),'');
    assert.equal(await page.locator('[data-flow-activity="gravity"]').getAttribute('aria-selected'),'true');
    assert.equal(await page.evaluate(() => localStorage.getItem('solar-classroom-board-v2')),null);
    assert.deepEqual(errors,[]);
    for (const width of [320,390,768,1180]) {
        await page.setViewportSize({width,height:860});
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'horizontal overflow at '+width);
    }
    const french = await context.newPage();
    await french.goto('/classroom.html?lang=fr', { waitUntil:'domcontentloaded' });
    await french.waitForSelector('#classroom-flow');
    await french.waitForFunction(() => document.documentElement.lang.startsWith('fr'));
    assert.match(await french.title(), /Le Système solaire en classe/);
    assert.equal(await french.locator('#flow-mass-speed-label').textContent(), 'Vitesse de la planète');
    await french.click('[data-flow-activity="mass"]');
    assert.equal(await french.locator('#flow-mass-factor-label').textContent(),'Masse du Soleil');
    assert.equal(await french.locator('#flow-experiment').getAttribute('href'),'/experiments.html#mass');
    await french.close();
    console.log('Passed classroom activity board, local share state, independent check and responsive layout');
    await context.close();
});
