'use strict';

const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');

run(async (browser, baseURL) => {
    const ctx = await browser.newContext({
        baseURL, locale:'zh-CN', viewport:{width:390,height:844}, hasTouch:true, isMobile:true
    });
    const errors = [];
    const page = await ctx.newPage();
    page.setDefaultTimeout(90000);
    await ctx.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === baseURL || !/^https?:$/.test(url.protocol)) return route.continue();
        errors.push('Unexpected request to ' + url.origin);
        return route.abort();
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    await page.addInitScript(() => {
        // Each entry point starts with a new visitor. Exercise fallback from
        // an unsupported first preference to the next supported language.
        Object.defineProperty(navigator,'languages',{value:['ja-JP','zh-CN','en-US']});
        localStorage.removeItem('mzu-solar-lang');
    });
    for (const name of ['','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']) {
        const file = name ? name+'.html' : '';
        await page.goto('/'+file+'?quality=low',{waitUntil:'domcontentloaded'});
        await page.waitForSelector('#loading-screen[hidden],#loading-screen.failed',{state:'attached'});
        assert.ok(await page.isHidden('#loading-screen'), file + ' startup failed');
        assert.equal(await page.evaluate(()=>localStorage.getItem('mzu-solar-lang')),null);
        const summaries = await page.evaluate(async () => {
            const $ = id => document.getElementById(id);
            function summary() {
                return {
                    lang:document.documentElement.lang,
                    title:document.title,
                    heading:document.querySelector('h1').textContent,
                    placeholder:$('cosmos-search-input').placeholder,
                    embed:$('embed-button').textContent,
                    clean:$('clean-view-toggle').title,
                    settings:$('settings-toggle').textContent,
                    launch:$('journey-open').textContent,
                    overflow:document.documentElement.scrollWidth > innerWidth+1
                };
            }
            const initial = summary();
            const result = [initial];
            for (const code of ['en','pt','es','vi','fr','zh']) {
                const applied = new Promise(resolve => addEventListener('site-language-change', resolve, {once:true}));
                document.querySelector('[data-language="'+code+'"]').click();
                await applied;
                result.push(summary());
            }
            return result;
        });
        const [zh,en,pt,es,vi,fr,restored] = summaries;
        assert.equal(zh.lang,'zh-CN',file);
        assert.equal(en.lang,'en',file);
        assert.equal(pt.lang,'pt-BR',file);
        assert.equal(es.lang,'es',file);
        assert.equal(vi.lang,'vi',file);
        assert.equal(fr.lang,'fr',file);
        assert.deepEqual(zh,restored,file+' did not round-trip');
        assert.ok(!zh.overflow && !en.overflow && !pt.overflow && !es.overflow && !vi.overflow && !fr.overflow,file+' viewport overflow');
        for (const key of ['title','heading','placeholder','embed','clean','settings','launch']) {
            assert.match(zh[key],/[\u3400-\u9fff]/,file+' Chinese '+key);
            assert.doesNotMatch(en[key],/[\u3400-\u9fff]/,file+' English '+key);
            for (const other of [pt,es,vi,fr]) {
                assert.doesNotMatch(other[key],/[\u3400-\u9fff]/,file+' '+other.lang+' '+key);
                // The nautical journey button reads “Voyage” in both languages.
                if (other === fr && key === 'launch') assert.equal(other.launch,'Voyage');
                else assert.notEqual(other[key],en[key],file+' '+other.lang+' '+key);
            }
        }
        console.log('Passed',file || 'homepage',zh.heading,en.heading);
    }
    assert.deepEqual(errors,[]);
    await ctx.close();
});
