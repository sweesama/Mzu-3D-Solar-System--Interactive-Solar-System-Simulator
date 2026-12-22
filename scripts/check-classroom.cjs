'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { run, switchLanguage } = require('./browser-test-server.cjs');
const html = fs.readFileSync('classroom.html','utf8');
assert.match(html, /canonical" href="https:\/\/www\.3dsolarsystem\.net\/classroom\.html/);
assert.equal((html.match(/class="lesson-card"/g) || []).length, 3);
for (const key of ['jump','light','seasons','eclipse']) {
    assert.match(html, new RegExp('href="experiments\\.html#' + key + '"'), key + ' experiment link missing');
}
assert.equal((html.match(/href="experiments\.html#/g) || []).length, 4);
assert.match(html, /href="deep-space\.html"/);
assert.match(html, /Use Earth as the reference, then choose the Moon and Mars/);
assert.match(html, /以地球为参照，再选择月球和火星/);
run(async (browser, baseURL) => {
    const ctx = await browser.newContext({ baseURL, locale:'pt-BR', viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
    const page = await ctx.newPage();
    page.setDefaultTimeout(30000);
    await page.goto('/classroom.html?lang=pt',{waitUntil:'domcontentloaded'});
    assert.equal(await page.getAttribute('html','lang'),'pt-BR');
    assert.equal(await page.locator('.lesson-card').count(),3);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.tap('#projector');
    assert.equal(await page.getAttribute('#projector','aria-pressed'),'true');
    assert.ok(await page.locator('body.projector').count());
    await page.tap('#projector');
    await page.tap('#show-answers');
    assert.equal(await page.getAttribute('#show-answers','aria-expanded'),'true');
    assert.match(await page.textContent('#show-answers'),/Ocultar/);
    assert.equal(await page.locator('.answer-hint:not([hidden])').count(),4);
    assert.match(await page.textContent('.scale-note'),/enlarges bodies|visibilidade|visibilidad/i);
    assert.ok(await page.locator('a[href="deep-space.html"]').count() === 1);
    await switchLanguage(page,'es');
    assert.equal(await page.getAttribute('html','lang'),'es');
    assert.match(await page.textContent('#page-title'),/clase|Solar System/i);
    assert.match(await page.textContent('#show-answers'),/Ocultar/);
    assert.match(await page.textContent('#gravity'),/Luna|Marte/i);
    assert.match(await page.textContent('.scale-note'),/escala|animación/i);
    await switchLanguage(page,'zh');
    assert.match(await page.textContent('.scale-note'),/放大天体|可见性/);
    await switchLanguage(page,'en');
    assert.match(await page.textContent('.scale-note'),/enlarges bodies/);
    await page.setViewportSize({ width:320, height:568 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.emulateMedia({media:'print'});
    assert.ok(await page.locator('.lesson-list').evaluate(el=>getComputedStyle(el).display==='none'));
    assert.ok(await page.locator('.worksheet-scale-note').evaluate(el=>getComputedStyle(el).display!=='none'));
    assert.ok(await page.locator('.scale-note').evaluate(el=>getComputedStyle(el).display==='none'));
    const lab = await ctx.newPage();
    for (const [key, title] of [['jump','How high could you jump?'],['light','When would sunlight arrive?'],['seasons','Why does daylight change?']]) {
        await lab.goto('/experiments.html?lang=en#'+key,{waitUntil:'domcontentloaded'});
        await lab.waitForSelector('#question');
        assert.equal(await lab.textContent('#question'),title,key+' lab title changed');
        assert.ok((await lab.textContent('#controls')).trim().length>0,key+' lab controls missing');
    }
    await lab.close();
    await ctx.close();
    console.log('Passed classroom lessons, projector mode, teacher hints, languages and print layout');
});
