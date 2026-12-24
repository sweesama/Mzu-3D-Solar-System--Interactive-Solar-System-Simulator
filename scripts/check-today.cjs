'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { run, switchLanguage } = require('./browser-test-server.cjs');

// Match the old rounded Moon-distance regression, but not a locale-formatted
// thousands value such as Portuguese "357.384 km" or English "1,384 km".
const rounded384Km = /(?:^|[\s(])384(?:[.,]0+)?\s+km(?:$|[\s),])/i;
for (const [sample, expected] of [
    ['384 km', true],
    ['384.0 km', true],
    ['384,00 km', true],
    ['Moon · 384 km', true],
    ['357.384 km', false],
    ['1,384 km', false],
    ['384.5 km', false]
]) {
    assert.equal(rounded384Km.test(sample), expected, `rounded Moon-distance matcher: ${sample}`);
}

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'pt-BR',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push('HTTP ' + response.status() + ' ' + response.url()); });
    await page.goto('/today.html?lang=pt&date=2027-08-02', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('#site-language-panel', { state: 'attached' });
    await page.waitForSelector('#planet-grid .planet-card');
    assert.equal(await page.locator('#planet-grid .planet-card').count(), 10);
    assert.ok(await page.locator('#event-list .event-card').count() >= 5);
    assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
    assert.equal(await page.inputValue('#date-input'), '2027-08-02');
    assert.doesNotMatch(await page.locator('.planet-card').nth(1).innerText(), rounded384Km);
    assert.ok(await page.locator('.planet-actions a').first().getAttribute('href').then(href => href.includes('T')));
    assert.ok((await page.textContent('#moon-phase-card')).length > 10);
    const fraction = () => page.evaluate(()=>{
        const path = document.querySelector('.moon-disc path');
        let lit = 0;
        for(let i=0;i<100;i++) for(let j=0;j<100;j++) if(path.isPointInFill(new DOMPoint(i+.5,j+.5))) lit++;
        return lit / (2500*Math.PI);
    });
    assert.ok(await fraction()<0.02,'Nearly dark Moon on 2027-08-02');
    await page.fill('#date-input','2027-08-17');
    await page.dispatchEvent('#date-input','change');
    assert.ok(await fraction()>0.98,'Nearly full Moon on 2027-08-17');
    await page.fill('#date-input','2027-08-02');
    await page.dispatchEvent('#date-input','change');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.locator('.event-filter[data-filter="eclipse"]').click();
    assert.equal(await page.locator('#event-list .event-card').count(), 5);
    await page.locator('#date-next').click();
    assert.equal(await page.inputValue('#date-input'), '2027-08-03');
    assert.equal(await page.locator('#date-note').getAttribute('data-live'), 'false');
    await page.selectOption('#event-year', '2028');
    await page.locator('.event-filter[data-filter="eclipse"]').click();
    const eclipseDates2028 = await page.locator('#event-list .event-date small').allTextContents();
    assert.deepEqual(eclipseDates2028.map(value => value.slice(0, 10)), ['2028-01-12', '2028-01-26', '2028-07-06', '2028-07-22', '2028-12-31']);
    await page.locator('.event-filter[data-filter="opposition"]').click();
    const oppositionDates = await page.locator('#event-list .event-date small').allTextContents();
    assert.ok(oppositionDates.every(value => !/2028-(?:01-01|12-31)/.test(value)));
    await switchLanguage(page, 'es');
    assert.equal(await page.locator('html').getAttribute('lang'), 'es');
    assert.equal(await page.inputValue('#event-year'), '2028');
    assert.match(await page.locator('h1').textContent(), /Sistema Solar/);
    const spanishText = await page.locator('main').innerText();
    assert.doesNotMatch(spanishText, /Today’s Solar System|Where the planets are|Open the 3D explorer/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await switchLanguage(page, 'en');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.match(await page.locator('h1').textContent(), /Solar System/);
    await page.goto('/today.html?lang=en&date=2026-02-30', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#planet-grid .planet-card');
    assert.equal(await page.inputValue('#date-input'), await page.evaluate(() => new Date().toISOString().slice(0, 10)));
    await page.goto('/today.html?lang=en&date=1900-01-01', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#planet-grid .planet-card');
    assert.equal(await page.locator('#date-previous').isDisabled(), true);
    assert.equal(await page.inputValue('#date-input'), '1900-01-01');
    await page.goto('/today.html?lang=en&date=2099-12-31', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#planet-grid .planet-card');
    assert.equal(await page.locator('#date-next').isDisabled(), true);
    assert.equal(await page.inputValue('#date-input'), '2099-12-31');
    assert.equal(await page.inputValue('#event-year'),'2028');
    await page.clock.setFixedTime(new Date('2026-12-20T03:00:00Z'));
    await page.goto('/today.html?lang=zh');
    assert.equal(await page.inputValue('#event-year'),'2027');
    assert.doesNotMatch(await page.innerText('body'),/eclipse|opposition|solar system|calendar|moon phase|mission|January|February/i);
    assert.match(await page.innerText('#event-list'),/NASA 月食目录/);
    for (const lang of ['zh','en','es','pt','vi','fr']) {
        if(lang!=='zh') await switchLanguage(page,lang);
        for (const width of [390,320]) {
            await page.setViewportSize({width,height:844});
            assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.event-card')].every(card=>{
                const [date,body,links] = [...card.children].map(c=>c.getBoundingClientRect());
                return body.top>=Math.max(date.bottom,links.bottom)-1 && date.width>100 &&
                    links.left>=date.right && links.right<=innerWidth && card.scrollWidth<=card.clientWidth+1;
            })),lang+' event date must have room above the description at '+width);
        }
        await page.setViewportSize({width:390,height:844});
    }
    await switchLanguage(page,'zh');
    await page.locator('#events').evaluate(el=>el.scrollIntoView());
    await page.screenshot({ path:path.join(__dirname,'..','.playwright-mcp','overnight-calendar.jpg'),quality:89 });
    await page.screenshot({ path: path.join(__dirname, '..', '.playwright-mcp', 'today-mobile.png'), fullPage: true });
    assert.deepEqual(errors, []);
    console.log('Passed today snapshot, planet tracker, Moon phase, event filters, date navigation and six-language mobile switching');
    await context.close();
});
