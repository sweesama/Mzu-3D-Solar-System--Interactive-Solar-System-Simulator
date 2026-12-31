'use strict';
// Request-level regression tests. Keep the tests on loopback even when
// simulating a failed request or a visitor changing languages on a slow link.
const {run, switchLanguage} = require('./browser-test-server.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const zlib = require('node:zlib');
const read = name => fs.readFileSync(name,'utf8');

// All generated packs are async. The normal HTML must never eagerly include one.
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
const routes = new Set([...urls,...fs.readdirSync('.').filter(f=>f.endsWith('.html')).map(f=>'/'+f)]);
const families=new Set();
let staticEditions=0;
for(const url of routes){
    const file=url.slice(1)+(url.endsWith('/')?'index.html':'');
    const html=read(file);
    if (html.includes('data-static-locale="')) {
        assert.match(html, /<link rel="canonical" href="https:\/\/www\.3dsolarsystem\.net\//, file);
        assert.match(html, /<script[^>]+src="[^"']*site-language\.js\?v=/, file);
        staticEditions++;
        continue;
    }
    const family=html.match(/data-locale-pack="(\w+)"/)?.[1];
    assert.ok(family,file);
    families.add(family);
    assert.doesNotMatch(html,/src="\/?locales\/(?:vi-|fr-|(?:explorer|tools|articles|outer|worlds)\.js)/,file);
}
for(const family of families) {
    const keys=[];
    for(const lang of ['vi','fr']){
        const js=read('locales/'+lang+'-'+family+'.js');
        const ctx={SiteLanguage:{pack(code,entries){
            assert.equal(code,lang);
            keys.push(Object.keys(entries));
        },extend(){}}};
        vm.runInNewContext(js,ctx);
        assert.ok(zlib.gzipSync(js).length < 80000,family+' locale size budget');
    }
    assert.equal(keys.length,2);
    assert.deepEqual(keys[0],keys[1],family);
}
console.log('Checked static loading and pack parity for',families.size,'page families and',staticEditions,'static editions');

run(async(browser,baseURL)=>{
    const ctx=await browser.newContext({baseURL,locale:'en-US',viewport:{width:390,height:844}});
    const errors=[],requests=[];
    const p=await ctx.newPage();
    p.setDefaultTimeout(20000);
    p.on('pageerror',error=>errors.push(error.message));
    let delay,fail;
    await ctx.route('**/*',async r=>{
        const u=new URL(r.request().url());
        if (u.origin!==baseURL) return r.abort();
        if (u.pathname.startsWith('/locales/')) {
            requests.push(u.pathname.slice(9));
            if (u.pathname===fail) return r.abort();
            if (delay?.path===u.pathname) await delay.wait;
        }
        return r.continue();
    });
    const wait = async code=>{
        await p.waitForFunction(lang=>document.documentElement.lang.split('-')[0]===lang &&
            !!document.querySelector('#site-language-panel [aria-pressed="true"]') &&
            !document.querySelector('button[aria-controls="site-language-panel"][aria-busy]'),code);
    };
    const pick=async code=>{
        if (!await p.locator('#site-language-panel').isVisible()) await p.locator('[aria-controls="site-language-panel"]').click();
        await p.locator('[data-language="'+code+'"]').click();
    };
    const key=()=>p.evaluate(()=>localStorage.getItem('mzu-solar-lang'));
    await p.goto('/gravity-sandbox.html');
    await wait('en');
    assert.deepEqual(requests,[]);
    await switchLanguage(p,'zh');
    assert.deepEqual(requests,[]);
    await switchLanguage(p,'es');
    await switchLanguage(p,'pt');
    assert.deepEqual(requests,['tools.js']);
    let release;
    delay={path:'/locales/vi-tools.js',wait:new Promise(resolve=>{release=resolve})};
    await pick('vi');
    await p.waitForSelector('[aria-controls="site-language-panel"][aria-busy="true"]');
    assert.equal(await key(),'pt','pending preference should not be saved');
    // A different language should load without waiting for the delayed file.
    await pick('fr');
    await wait('fr');
    assert.equal(await key(),'fr');
    await switchLanguage(p,'en');
    release();
    await p.waitForFunction(()=>SiteLanguage.ready('vi'));
    assert.equal(await key(),'en');
    assert.equal(await p.getAttribute('html','lang'),'en');
    await switchLanguage(p,'vi');
    assert.equal(requests.filter(x=>x==='vi-tools.js').length,1);
    assert.deepEqual(requests,['tools.js','vi-tools.js','fr-tools.js']);
    requests.length=0;
    await p.reload();
    await wait('vi');
    fail='/locales/fr-tools.js';
    await pick('fr');
    await p.waitForSelector('#site-language-panel[open]');
    assert.equal(await key(),'vi');
    assert.equal(await p.getAttribute('html','lang'),'vi');
    fail=null;
    await pick('fr');
    await wait('fr');
    assert.equal(await key(),'fr');
    await switchLanguage(p,'vi');
    await switchLanguage(p,'fr');
    assert.deepEqual(requests,['vi-tools.js','fr-tools.js','fr-tools.js']);
    requests.length=0;
    await p.goto('/distance/moon/?lang=vi');
    await wait('vi');
    assert.equal(await key(),'fr');
    assert.deepEqual(requests,['vi-articles.js']);
    assert.match(await p.innerText('h1'),/Mặt Trăng/i);
    requests.length=0;
    await p.goto('/fr/classroom.html');
    await wait('fr');
    assert.deepEqual(requests,['fr-classroom.js']);
    await switchLanguage(p,'zh');
    await switchLanguage(p,'en');
    assert.deepEqual(requests,['fr-classroom.js']);
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log('Passed cold loads, request coalescing, slow response, failed switch, retry, storage and nested URLs');
});
