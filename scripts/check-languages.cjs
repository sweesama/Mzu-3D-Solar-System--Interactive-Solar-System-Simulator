'use strict';

// Local, network-isolated acceptance test for the long-form auxiliary pages.
// Run from the repository root with `node scripts/check-languages.cjs`.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { run, switchLanguage } = require('./browser-test-server.cjs');

const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
const paths = [...sitemap.matchAll(/<loc>https:\/\/www\.3dsolarsystem\.net\/([^<]*)<\/loc>/g)]
    .map(match => '/' + match[1]);
const excluded = new Set([
    '/', '/sources.html', '/deep-space.html', '/classroom.html', '/gravity-sandbox.html', '/experiments.html', '/passport.html', '/today.html', '/cosmic-journey.html', '/what-if.html', '/magellanic-clouds-guide.html',
    '/mercury.html', '/venus.html', '/earth.html', '/mars.html',
    '/jupiter.html', '/saturn.html', '/uranus.html', '/neptune.html',
    '/moon.html', '/mars-expedition.html', '/venus-expedition.html',
    '/mercury-expedition.html', '/jupiter-expedition.html',
    '/saturn-expedition.html', '/uranus-expedition.html', '/neptune-expedition.html'
]);
const auxiliary = paths.filter(path => !/^\/(es|pt-br|zh-cn|vi|fr)\//.test(path) && !excluded.has(path));
assert.equal(auxiliary.length, 18, 'sitemap auxiliary-page count changed');

// The Magellanic field guide is intentionally a set of crawlable static
// editions. It does not use the client-side language switcher that the older
// auxiliary articles use, so validate its six canonical files directly.
const magellanicEditions = [
    ['', 'en', 'magellanic-clouds-guide.html'],
    ['zh-cn/', 'zh-CN', 'zh-cn/magellanic-clouds-guide.html'],
    ['pt-br/', 'pt-BR', 'pt-br/magellanic-clouds-guide.html'],
    ['es/', 'es', 'es/magellanic-clouds-guide.html'],
    ['vi/', 'vi', 'vi/magellanic-clouds-guide.html'],
    ['fr/', 'fr', 'fr/magellanic-clouds-guide.html']
];
for (const [prefix, lang, file] of magellanicEditions) {
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, new RegExp('<html lang="' + lang + '"'), file + ' language');
    assert.match(html, new RegExp('<link rel="canonical" href="https://www\\.3dsolarsystem\\.net/' + file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'), file + ' canonical');
    for (const [, targetLang, targetFile] of magellanicEditions) {
        assert.ok(html.includes('hreflang="' + targetLang + '"') && html.includes('https://www.3dsolarsystem.net/' + targetFile), file + ' missing hreflang ' + targetLang);
    }
    assert.ok(html.includes('Magellanic') || html.includes('麦哲伦') || html.includes('Magalhães') || html.includes('Magallanes') || html.includes('Magellan'), file + ' has no field-guide content');
    assert.ok(html.includes('nearby-galaxies.html?target=LMC'), file + ' missing LMC route');
    assert.ok(html.includes('nearby-galaxies.html?target=SMC'), file + ' missing SMC route');
    assert.ok(html.includes('local-group.html?target=pair'), file + ' missing pair route');
}

const dynamicIds = [
    'sky-clock', 'distance-body', 'visible-list', 'faint-list',
    'moon-name', 'moon-facts', 'phase-body', 'moon-caption',
    'giants-now', 'dist-km', 'dist-mi', 'dist-au', 'dist-light',
    'dist-motion', 'dist-next', 'pair-stage', 'pair-readout'
];

async function verify(browser, baseURL) {
    const context = await browser.newContext({
        baseURL,
        locale: 'zh-CN',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true
    });
    const errors = [];
    const pageErrors = [];

    // Keep the test local. The embed preview is fulfilled with a tiny local
    // document so it cannot start the full WebGL explorer during this check.
    await context.route('**/*', route => {
        const requestURL = new URL(route.request().url());
        if (requestURL.pathname === '/' && requestURL.searchParams.get('embed') === '1') {
            return route.fulfill({
                status: 200,
                contentType: 'text/html; charset=utf-8',
                body: '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Embedded explorer</title></head><body><main>Embedded explorer preview</main></body></html>'
            });
        }
        if (requestURL.origin !== baseURL) {
            errors.push('external request blocked: ' + requestURL.href);
            return route.abort();
        }
        return route.continue();
    });

    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error') pageErrors.push(message.text());
    });
    page.on('response', response => {
        if (response.status() >= 400) errors.push('HTTP ' + response.status() + ': ' + response.url());
    });

    async function open(path, language) {
        await page.goto(path + (path.includes('?') ? '&' : '?') + 'lang=' + language, {
            waitUntil: 'domcontentloaded', timeout: 60000
        });
        await page.locator('#site-lang-toggle').waitFor({ state: 'visible', timeout: 10000 });
        await page.waitForTimeout(80);
    }

    async function checkEmbed(language) {
        const preview = await page.getAttribute('#embed-preview','src');
        assert.equal(preview, './?embed=1&lang=' + language);
        const frame = await page.textContent('#example-frame');
        assert.ok(frame.includes('?embed=1&amp;lang=' + language + '"'), 'embed code language');
        assert.ok(frame.includes('.net/?lang=' + language + '"'), 'credit link language');
        assert.ok((await page.textContent('#example-link')).includes('.net/?lang=' + language + '"'));
        assert.equal(await page.getAttribute('#embed-preview','title'),
            language === 'zh' ? '互动三维太阳系' : 'Interactive 3D Solar System');
    }

    async function pageStats() {
        return page.evaluate(ids => {
            const textNodes = [];
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode())) {
                if (node.parentElement.closest('script,style,pre,code,textarea,noscript,[data-language-control]')) continue;
                const value = node.nodeValue.replace(/\s+/g, ' ').trim();
                if (value) textNodes.push(value);
            }
            const technicalWords = new Set(['en', 'utc', 'au', 'nasa', 'jpl', 'html', 'png', 'webgl', 'km', 'kg', 'yr', 'kpa', 'bar', 'mm', 'cm']);
            const technical = value => {
                const words = [...value.matchAll(/[A-Za-z]{2,}/g)].map(match => match[0].toLowerCase());
                return words.length > 0 && words.every(word => technicalWords.has(word));
            };
            const residual = new Set();
            for (const value of textNodes) {
                if (!/[A-Za-z]{2,}/.test(value) || /[\u3400-\u9fff]/.test(value)) continue;
                if (!technical(value)) residual.add(value);
            }
            for (const element of document.querySelectorAll('[title],[aria-label],[placeholder],[data-label]')) {
                if (element.closest('[data-language-control]')) continue;
                for (const attribute of ['title', 'aria-label', 'placeholder', 'data-label']) {
                    const value = element.getAttribute(attribute) || '';
                    if (/[A-Za-z]{2,}/.test(value) && !/[\u3400-\u9fff]/.test(value) && !technical(value)) residual.add(value);
                }
            }
            const dynamic = {};
            for (const id of ids) {
                const element = document.getElementById(id);
                if (!element) continue;
                dynamic[id] = {
                    text: element.innerText.trim().replace(/\s+/g, ' '),
                    count: element.children.length
                };
            }
            const cjk = textNodes.filter(value => /[\u3400-\u9fff]/.test(value));
            return {
                lang: document.documentElement.lang,
                width: document.documentElement.scrollWidth,
                cjkCount: cjk.length,
                longestCjk: cjk.reduce((max, value) => Math.max(max, value.length), 0),
                residual: [...residual],
                dynamic,
                h1: document.querySelector('h1')?.innerText.trim() || '',
                title: document.title
            };
        }, dynamicIds);
    }

    // First verify that a deliberate choice persists across pages, while an
    // explicit query parameter overrides only the current visit.
    await page.goto('/space-explorer-guide.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#site-lang-toggle').waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.evaluate(() => navigator.language), 'zh-CN');
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', 'First visit should follow browser preferences');
    assert.equal(await page.evaluate(() => localStorage.getItem('mzu-solar-lang')), null);
    const secondTab = await context.newPage();
    await secondTab.goto('/distance/mars/', {waitUntil:'domcontentloaded'});
    await switchLanguage(page);
    await secondTab.waitForFunction(() => document.documentElement.lang === 'en');
    await secondTab.close();
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'Manual choice must beat browser language');
    await switchLanguage(page);
    await page.waitForTimeout(100);
    await page.waitForFunction(() => document.documentElement.lang === 'zh-CN');
    await page.goto('/planet-sizes-and-distances.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#site-lang-toggle').waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', 'language preference did not persist');
    await page.goto('/planet-sizes-and-distances.html?lang=en', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#site-lang-toggle').waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'lang query did not override current visit');
    await page.goto('/embed.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.locator('#site-lang-toggle').waitFor({ state: 'visible', timeout: 10000 });
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', 'lang query unexpectedly replaced preference');

    await checkEmbed('zh');

    for (const path of auxiliary) {
        await open(path, 'en');
        const english = await pageStats();
        if (path === '/embed.html') await checkEmbed('en');
        assert.equal(english.lang, 'en', path + ' did not start in English');
        assert.ok(english.width <= 391, path + ' overflows at 390px in English (' + english.width + ')');

        await switchLanguage(page);
        await page.waitForTimeout(50);
        await page.waitForFunction(() => document.documentElement.lang === 'zh-CN');
        const chinese = await pageStats();
        if (path === '/embed.html') await checkEmbed('zh');
        assert.equal(chinese.lang, 'zh-CN', path + ' did not switch to Chinese');
        assert.ok(chinese.width <= 391, path + ' overflows at 390px in Chinese (' + chinese.width + ')');
        assert.ok(chinese.cjkCount > 0, path + ' has no Chinese visible content');
        assert.ok(chinese.longestCjk >= 12, path + ' has no translated long-form content');
        assert.deepEqual(chinese.residual, [], path + ' has visible untranslated English: ' + chinese.residual.join(' | '));

        if (path === '/distance/') {
            const links = await page.locator('#distance-body a.muted').evaluateAll(anchors =>
                anchors.filter(a => new URL(a.href).searchParams.get('date') === 'now')
                    .map(a => new URL(a.href).searchParams.get('focus')));
            assert.deepEqual(links, ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune']);
        }
        if (/^\/distance\/[a-z]+\/$/.test(path)) {
            const name = await page.locator('body').getAttribute('data-body');
            const link = page.locator('.orbit-now');
            const canFocus = !['Sun','Moon','Pluto'].includes(name);
            assert.equal(await link.count(), canFocus ? 1 : 0, path);
            if (canFocus) {
                assert.equal(await link.getAttribute('href'), '/?focus=' + name + '&date=now');
                assert.match(await link.innerText(), /当前位置/);
            }
        }
        await switchLanguage(page);
        await page.waitForTimeout(50);
        await page.waitForFunction(() => document.documentElement.lang === 'en');
        const restored = await pageStats();
        if (path === '/embed.html') await checkEmbed('en');
        assert.equal(restored.cjkCount, english.cjkCount, path + ' left Chinese text after restoring English');
        assert.equal(restored.h1, english.h1, path + ' did not restore its English heading');
        assert.ok(restored.width <= 391, path + ' overflows at 390px after English restore');

        for (const [id, value] of Object.entries(chinese.dynamic)) {
            assert.ok(value.text && !/^(?:Computing|Choose two planets|Distances appear here|The drawing appears|…)+/i.test(value.text),
                path + ' dynamic output #' + id + ' is still a placeholder');
        }
        console.log('PASS', path);
    }

    const privatePage = await context.newPage();
    await privatePage.addInitScript(() => {
        Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Disabled','SecurityError');}});
    });
    await privatePage.goto('/space-explorer-guide.html');
    assert.equal(await privatePage.getAttribute('html','lang'),'zh-CN');
    await switchLanguage(privatePage);
    await privatePage.reload();
    assert.equal(await privatePage.getAttribute('html','lang'),'en');
    await privatePage.locator('a[href*="gravity-sandbox.html"]').first().click();
    await privatePage.waitForSelector('#sandbox');
    assert.equal(await privatePage.getAttribute('html','lang'),'en');
    await privatePage.close();

    if (errors.length || pageErrors.length) {
        throw new Error(JSON.stringify({ errors, pageErrors }, null, 2));
    }
    await context.close();
    console.log('Passed 18 auxiliary pages, bilingual switching, six static Magellanic editions, responsive width, dynamic output and preference/query checks');
}

run(verify);
