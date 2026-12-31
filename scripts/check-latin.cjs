'use strict';

// Verify language selection on first paint, live updates, article copy,
// accessibility labels, hidden panels and the narrow mobile viewport.
const {run, switchLanguage} = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const urls = [...fs.readFileSync('sitemap.xml','utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(m => new URL(m[1]).pathname);
const staticEditionPaths = new Set(['/magellanic-clouds-guide.html']);
assert.equal(urls.filter(path=>!/^\/(es|pt-br|zh-cn|vi|fr)\//.test(path) && !staticEditionPaths.has(path)).length,44);
assert.ok(urls.includes('/sources.html'));
assert.ok(urls.includes('/classroom.html'));
assert.ok(urls.includes('/what-if.html'));
const extended = process.env.EXTENDED === '1';
if (extended) urls.push(...['cassiopeia-a','cosmic-cliffs','crab-nebula','local-group','nearby-stars','nebula-flight','observatory','orion-nebula','pillars-of-creation','ring-nebula','star-cluster'].map(id=>'/'+id+'.html'),'/nearby-stars.html?view=galaxy','/nearby-stars.html?view=zoom');

function inspect() {
    const leftovers = new Set();
    const skip = 'script,style,pre,code,textarea,noscript,.lang-zh,[translate=no],[data-language-control]';
    const record = str => {
        const value = str.replace(/\s+/g,' ').trim();
        // Ignore original publication titles used as source citations.
        const source = document.documentElement.lang === 'fr' ? value.replace(/\bdistance\b/gi,'') : value;
        const copy = source.replace(/Explanatory Supplement to the Astronomical Almanac|NASA[’'s ]*Moon Fact Sheet/g,'');
        if (document.documentElement.lang==='fr' && !/(?<!\p{L})(the|your|from|this|is|are|how|which|of|open|sun|earth|by|and|with|was|that|more|can|next|orbit|speed|you|stars?|light|select|back|using|years?|view|for|to|undefined|NaN)(?!\p{L})|[\u3400-\u9fff]|\[object Object\]/iu.test(copy)) return;
        if (/\b(?:undefined|NaN)\b|\[object Object\]|[\u3400-\u9fff]|(?<!\p{L})(the|with|without|across|which|from|your|you|does|can|our|of|through|sunlight|open|days|years|what|how|this|where|about|not|are|into|and|using|between|closest|each|only|instead|click|drag|learn|about|worlds|saved|their|for|earth|next|select|distance|search|speed|orbit|moon|light|north)(?!\p{L})/iu.test(copy)) {
            leftovers.add(value.slice(0,155));
        }
    };
    for (const cell of document.querySelectorAll('td[data-label],th[data-label]')) record(cell.dataset.label);
    const walker = document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) if (!node.parentElement.closest(skip)) record(node.data);
    for (const attr of ['aria-label','title','placeholder','alt']) {
        for (const el of document.querySelectorAll('['+attr+']')) if (!el.closest(skip)) record(el.getAttribute(attr));
    }
    return {
        lang: document.documentElement.lang,
        overflow: document.documentElement.scrollWidth - innerWidth,
        title: document.title,
        leftovers: [...leftovers]
    };
}

run(async (browser,baseURL) => {
    const ctx = await browser.newContext({baseURL,locale:extended?'vi-VN':'pt-BR',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[];
    await ctx.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        if (url.pathname==='/' && url.searchParams.get('embed')==='1') return route.fulfill({contentType:'text/html',body:'<html></html>'});
        return route.continue();
    });
    const page=await ctx.newPage();
    page.setDefaultTimeout(90000);
    page.on('pageerror', e => errors.push([page.url(),e.message]));
    page.on('response', r => { if (r.status()>=400) errors.push([r.status(),r.url()]); });
    await page.addInitScript(()=>window===window.top && localStorage.removeItem('mzu-solar-lang'));
    const pages=urls.filter(path => !staticEditionPaths.has(path) &&
        (process.env.CHECK_ONLY ? new RegExp(process.env.CHECK_ONLY).test(path) : !/^\/(es|pt-br|zh-cn|vi|fr)\//.test(path)));
    for (const path of pages) {
        console.log('Checking',path);
        await page.goto(path+(path.includes('?')?'&':'?')+'quality=low',{waitUntil:'domcontentloaded',timeout:90000});
        await page.waitForSelector('#site-language-panel [aria-pressed="true"]',{state:'attached',timeout:90000});
        if (await page.locator('#loading-screen').count()) await page.waitForSelector('#loading-screen',{state:'hidden',timeout:90000});
        for (const lang of (extended ? ['vi','fr'] : ['pt-BR','es'])) {
            if (lang==='es' || lang==='fr') await switchLanguage(page,lang);
            await page.waitForTimeout(150);
            const info=await page.evaluate(inspect);
            assert.equal(info.lang,lang,path);
            if (info.overflow>1 || info.leftovers.length) errors.push([path,info]);
            if (path==='/distance/sun/') {
                assert.match(await page.textContent('#dist-au'), lang==='vi'?/\d,\d+ AU/:/\d,\d+ UA/, lang+' decimal separator');
            }
            if (path==='/embed.html') assert.match(await page.getAttribute('#embed-preview','src'),new RegExp('lang='+lang.slice(0,2)));
        }
    }
    await ctx.close();
    if (process.env.CHECK_REPORT) fs.writeFileSync(process.env.CHECK_REPORT,JSON.stringify(errors,null,2));
    if (errors.length) throw new Error(errors.length+' issues. First issue: '+JSON.stringify(errors[0]).slice(0,800));
    console.log('Verified',extended?'Vietnamese and French':'Portuguese and Spanish','across',pages.length,'pages');
});
