'use strict';

const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const context = await browser.newContext({
        baseURL,
        locale: 'en-US',
        timezoneId: 'Asia/Shanghai',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    await page.addInitScript(() => {
        window.__copiedShare = '';
        window.gtag = function (...args) {
            const list = JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]');
            list.push(args.map(value => value && typeof value === 'object' ? Object.assign({}, value) : value));
            localStorage.setItem('mzu-test-analytics', JSON.stringify(list));
        };
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async value => { window.__copiedShare = String(value); } }
        });
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === baseURL ? route.continue() : route.abort();
    });
    await page.clock.setFixedTime(new Date('2026-12-20T00:01:00+08:00'));
    await page.goto('/passport.html?lang=en#daily');
    await page.evaluate(() => {
        localStorage.removeItem('mzu-test-analytics');
        localStorage.removeItem('mzu-passport-activities-v1');
        localStorage.removeItem('mzu-analytics-badge-baseline-v1');
    });
    await page.reload();
    await page.click('#daily-start');
    await page.waitForURL(/experiments\.html.*#jump/);
    await page.click('#run');
    await page.waitForTimeout(100);
    const missionEvents = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    const names = missionEvents.filter(item => item[0] === 'event').map(item => item[1]);
    assert.equal(names.filter(name => name === 'daily_mission_entry').length, 1);
    assert.equal(names.filter(name => name === 'daily_mission_start').length, 1);
    assert.equal(names.filter(name => name === 'daily_mission_complete').length, 1);
    assert.equal(names.filter(name => name === 'badge_unlocked').length, 0, 'initial archive must establish a baseline');
    assert.equal(await page.evaluate(() => OrbitProgress.snapshot().done), true);

    await page.goto('/today.html?lang=en&date=2026-12-20#events');
    await page.locator('#event-list a[data-event-date]').first().click();
    await page.waitForTimeout(80);
    await page.goto('/cosmic-journey.html?lang=en');
    await page.locator('[data-stop-id="andromeda"]').click();
    await page.waitForTimeout(80);
    const afterJourney = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    const afterNames = afterJourney.filter(item => item[0] === 'event').map(item => item[1]);
    assert.ok(afterNames.includes('calendar_event_open'));
    assert.ok(afterNames.includes('cosmic_journey_view'));
    assert.ok(afterNames.includes('cosmic_journey_start'));
    assert.ok(afterNames.includes('cosmic_journey_complete'));

    await page.goto('/gravity-sandbox.html?lang=en');
    await page.waitForSelector('#sandbox-hud');
    // The first successful launch is distinct from preset selection and
    // from repeat launches, even when the sender reopens a shared URL.
    const launchEvents = () => page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]')
        .filter(event=>event[1]==='sandbox_first_launch'));
    assert.equal((await launchEvents()).length,0);
    const box = await page.locator('#sandbox').boundingBox();
    for (const pos of [.32,.68]) {
        await page.mouse.move(box.x+box.width*pos,box.y+box.height*.45);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*pos,box.y+box.height*.57,{steps:4});
        await page.mouse.up();
    }
    const [first,...extra] = await launchEvents();
    assert.equal(first[2].body_kind,'rocky');
    assert.equal(extra.length,0);
    assert.deepEqual(Object.keys(first[2]).sort(),['assisted','body_kind','layout']);
    await page.click('#sandbox-share');
    await page.waitForTimeout(100);
    const afterNormalShare = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    const normalShare = afterNormalShare.find(item => item[1] === 'sandbox_share');
    assert.ok(normalShare, 'normal share success must be measured');
    assert.equal(normalShare[2].method, 'clipboard');
    const shared = () => page.evaluate(() => OrbitProgress.snapshot().activities.includes('sandbox:share'));
    assert.equal(await shared(),true,'copying a link earns the sender badge');
    // Exercise the card and recipient separately from the first sender.
    const freshPassport=()=>page.evaluate(()=>localStorage.removeItem(OrbitProgress.key));
    await freshPassport();
    await page.click('#sandbox-share-card-open');
    const afterCardOpen = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    assert.ok(afterCardOpen.some(item => item[1] === 'sandbox_share_card_open'));
    assert.equal(await page.evaluate(() => OrbitProgress.snapshot().activities.includes('sandbox:share')), false,
        'opening the share card is not a usable shared-system completion');
    await page.click('#sandbox-share-card-copy');
    const copiedShare = await page.evaluate(() => window.__copiedShare);
    assert.match(copiedShare, /[?&]sys=v2\./, 'card copy must create a share link');
    const afterCardCopy = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    assert.ok(afterCardCopy.some(item => item[1] === 'sandbox_share_card_success'));
    assert.equal(await shared(),true,'card copy earns the sender badge');
    assert.ok(!afterCardCopy.some(item => item[1] === 'sandbox_shared_view'));
    await freshPassport();
    const sharedHref = await page.inputValue('#sandbox-share-card-url');
    await page.goto(sharedHref);
    await page.waitForSelector('#sandbox-shared-banner:not([hidden])');
    const afterSharedOpen = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    assert.ok(afterSharedOpen.some(item => item[1] === 'sandbox_shared_view'));
    assert.equal(await shared(),false,'viewing a system does not earn the sender badge');
    await page.click('#sandbox-shared-remix');
    const afterRemix = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    assert.ok(afterRemix.some(item => item[1] === 'sandbox_shared_remix'));
    await page.goto('/passport.html?lang=en#daily');
    const finalEvents = await page.evaluate(() => JSON.parse(localStorage.getItem('mzu-test-analytics') || '[]'));
    for (const args of finalEvents) {
        const params = args[0] === 'event' ? args[2] : null;
        if (!params || typeof params !== 'object') continue;
        for (const key of Object.keys(params)) {
            assert.doesNotMatch(key, /^(?:url|href|name|title|date|query|search|snapshot|system|sys|text)$/i);
        }
    }
    console.log('Passed engagement events, mission funnel, journey completion, calendar open, normal/card share success, valid recipient remix and analytics privacy checks');
    await context.close();
});
