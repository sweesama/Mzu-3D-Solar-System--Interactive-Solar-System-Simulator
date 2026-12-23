'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const eph=fs.readFileSync('sky-ephemeris.js','utf8');
const local=fs.readFileSync('local-sky.js','utf8');
const page=fs.readFileSync('visible-tonight/index.html','utf8');
const context={console,Date,Math,JSON,Intl,Number,String,Array,Object,Set,Map,window:null,document:{readyState:'loading',addEventListener(){}}};
context.window=context;
vm.runInNewContext(eph,context,{filename:'sky-ephemeris.js'});
assert.ok(context.SkyEphemeris);
vm.runInNewContext(fs.readFileSync('sky-horizon.js','utf8'),context,{filename:'sky-horizon.js'});
const sky=context.SkyHorizon;
// Fixed NASA JPL Horizons topocentric reference (observer @399, AIRLESS, QUANTITIES=4).
// This is a regression sample, not a guaranteed error limit across the date range.
let largestError=0;
for (const [name,utc,lat,lon,az,alt] of [
    ['Jupiter','2026-12-21T05:30Z',40.7128,-74.0060,106.391272,37.846377],
    ['Mars','2026-06-21T11:30Z',-33.8688,151.2093,176.765889,-74.665067],
    ['Venus','2026-12-21T21:30Z',39.9042,116.4074,125.191433,17.839232],
    ['Saturn','2026-10-25T01:30Z',51.5074,-.1278,233.506288,26.904361]
]) {
    const pos=sky.altAz(name,Date.parse(utc),{lat,lon});
    const delta=Math.max(Math.abs(pos.az-az),Math.abs(pos.alt-alt));
    assert.ok(delta<0.5,name+' error '+delta);
    largestError=Math.max(largestError,delta);
}
console.log('Largest altitude or azimuth difference in 4 JPL samples (deg):',largestError.toFixed(4));
const ny={lat:40.7128,lon:-74.006,tz:'America/New_York'};
assert.equal(sky.dateInZone(ny.tz,Date.parse('2026-12-21T01:00Z')),'2026-12-20');
assert.equal(sky.plan('2026-02-31',ny),null);
for (const date of ['2026-03-07','2026-10-31']) {
    const {samples,rows}=sky.plan(date,ny);
    assert.ok(samples.length>30);
    assert.ok(samples.every((utc,i)=>!i||utc-samples[i-1]===900000));
    assert.ok(rows.some(row=>row.best));
    for(const {best} of rows) if(best) {
        assert.ok(best.alt>=10);
        assert.ok(sky.altAz('Sun',best.utc,ny).alt<=-6);
    }
}
const pole={lat:89,lon:15,tz:'Europe/Oslo'};
assert.equal(sky.plan('2026-06-21',pole).samples.length,0);
assert.equal(sky.plan('2026-12-21',pole).samples.length,96);
assert.match(local,/Asia\/Shanghai/);
assert.match(local,/America\/New_York/);
assert.match(local,/aux-language-change/);
assert.match(page,/US Naval Observatory|JPL/);
for(const name of ['Mercury','Venus','Mars','Jupiter','Saturn']) {
  const value=context.SkyEphemeris.planetElongation(name,context.SkyEphemeris.julianDate(new Date('2026-12-21T00:00:00Z')));
  assert.ok(value.sep>=0&&value.sep<=180,name);
}
console.log('Passed local-sky source, city, language and ephemeris checks');

const {run,switchLanguage}=require('./browser-test-server.cjs');
run(async (browser,baseURL)=>{
    const context=await browser.newContext({baseURL,locale:'zh-CN',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin===baseURL || !/^https?:$/.test(url.protocol)) return route.continue();
        return route.abort();
    });
    await page.goto('/visible-tonight/',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#local-sky-results .local-sky-card');
    assert.equal(await page.locator('#local-sky-results .local-sky-card').count(),5);
    assert.ok(await page.locator('#local-sky-city option').count()>=38);
    assert.doesNotMatch(await page.locator('#local-sky-results').innerText(),/NaN|undefined/);
    const initial=await page.textContent('#local-sky-note');
    await page.selectOption('#local-sky-city','sydney');
    await page.locator('#local-sky-date').fill('2026-06-21');
    await page.locator('#local-sky-date').dispatchEvent('change');
    const southern=await page.textContent('#local-sky-note');
    assert.notEqual(southern,initial);
    await switchLanguage(page,'pt');
    assert.match(await page.textContent('#local-sky-title'),/observa/i);
    assert.match(await page.locator('#local-sky-city option:checked').textContent(),/Sydney/);
    await switchLanguage(page,'vi');
    assert.match(await page.textContent('#local-sky-title'),/quan sát/);
    assert.match(await page.locator('#local-sky-city option:checked').textContent(),/Sydney/);
    await switchLanguage(page,'fr');
    assert.match(await page.textContent('#local-sky-title'),/observation/i);
    assert.equal(await page.locator('#local-sky-results .local-sky-card').count(),5);
    await switchLanguage(page,'es');
    assert.match(await page.textContent('#local-sky-title'),/observación/i);
    assert.ok(await page.locator('#local-sky-results .local-sky-card a').first().getAttribute('href'));
    await page.fill('#local-sky-city-search','No Such City');
    assert.equal(await page.locator('.local-sky-card').count(),0);
    assert.ok(await page.locator('#local-sky-city').isDisabled());
    await page.fill('#local-sky-city-search','Manila');
    assert.equal(await page.locator('#local-sky-city option').count(),1);
    assert.match(await page.locator('#local-sky-city option').first().textContent(),/Manila/i);
    await page.fill('#local-sky-city-search','');
    await page.selectOption('#local-sky-city','tromso');
    await page.fill('#local-sky-date','2026-06-21');
    await page.locator('#local-sky-date').dispatchEvent('change');
    assert.equal(await page.locator('#local-sky-results .local-sky-card').count(),0);
    assert.match(await page.textContent('#local-sky-note'),/noche|astronómica|No se encontró/i);
    await page.locator('.local-sky-custom summary').click();
    await page.fill('#local-sky-custom-name','<img src=x>');
    await page.click('#local-sky-custom-apply');
    assert.ok(await page.locator('#local-sky-custom-error').isVisible());
    await page.fill('#local-sky-lat','0');
    await page.fill('#local-sky-lon','0');
    await page.fill('#local-sky-tz','Etc/UTC');
    await page.click('#local-sky-custom-apply');
    assert.equal(await page.locator('#local-sky-city').inputValue(),'custom');
    assert.equal(await page.locator('#local-sky-results .local-sky-card').count(),5);
    assert.equal(await page.locator('#local-sky img').count(),0);
    assert.match(await page.textContent('#local-sky-note'),/<img src=x>/);
    await page.setViewportSize({width:320,height:690});
    assert.ok(await page.evaluate(()=>document.querySelector('#local-sky').getBoundingClientRect().right<=innerWidth && document.documentElement.scrollWidth<=innerWidth));
    await page.evaluate(()=>{const input=document.getElementById('local-sky-date');input.value='2026-02-31';input.dispatchEvent(new Event('change'));});
    assert.equal(await page.locator('#local-sky-results .local-sky-card').count(),0);
    assert.match(await page.textContent('#local-sky-note'),/válida|valid/i);
    assert.deepEqual(errors,[]);
    console.log('Passed local-sky city/date controls, southern-season estimate, language switches and five planet cards');
    await context.close();
});
