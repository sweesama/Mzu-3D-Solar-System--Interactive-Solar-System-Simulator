'use strict';

// Local acceptance check for the measured open-cluster flight. It exercises
// both clusters, the WebGL canvas, guided/free movement, links, language
// switching and a narrow touch layout.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {run,switchLanguage}=require('./browser-test-server.cjs');

const asset=JSON.parse(fs.readFileSync('models/clusters/pleiades-hyades.json','utf8'));
assert.equal(asset.schema,'3dss.cluster-stars.v1');assert.equal(asset.clusters.length,2);
for(const id of ['Pleiades','Hyades']){
  const data=asset.clusters.find(cluster=>cluster.name===id);
  assert.equal(data?.stars.length,id==='Pleiades'?529:193);
  assert.ok(data.stars.every(star=>star.membershipProbability>=.70&&star.withinTidalRadius&&star.parallaxMas>0));
  assert.ok(data.stars.every(star=>/^[0-9]+$/.test(star.gaiaSourceId)&&Number.isFinite(star.positionPc.x)&&Number.isFinite(star.positionPc.y)&&Number.isFinite(star.positionPc.z)),id+' contains invalid positions');
}

function localOnly(context,baseURL,failures){context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==baseURL){failures.push('external request '+url.href);return route.abort()}return route.continue()})}
async function frameStats(page){const png=await page.screenshot({clip:{x:0,y:0,width:Math.min(500,(await page.locator('#space').boundingBox()).width),height:Math.min(500,(await page.locator('#space').boundingBox()).height)}});return page.evaluate(async bytes=>{const image=await createImageBitmap(new Blob([new Uint8Array(bytes)],{type:'image/png'}));const c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d');x.drawImage(image,0,0,24,24);const a=x.getImageData(0,0,24,24).data;image.close();const v=[];for(let i=0;i<a.length;i+=4)v.push((a[i]+a[i+1]+a[i+2])/3);return {nonBlack:v.filter(n=>n>10).length/v.length,spread:Math.max(...v)-Math.min(...v)}},Array.from(png))}

run(async(browser,baseURL)=>{
  const failures=[];const context=await browser.newContext({baseURL,locale:'zh-CN',viewport:{width:1024,height:700},hasTouch:true});localOnly(context,baseURL,failures);const page=await context.newPage();page.setDefaultTimeout(60000);page.on('pageerror',e=>failures.push(e.message));page.on('console',m=>{if(m.type()==='error')failures.push(m.text())});
  await page.goto('/star-cluster.html?target=Pleiades&lang=zh&from=gallery',{waitUntil:'domcontentloaded'});await page.waitForSelector('body[data-state="ready"]');await page.waitForFunction(()=>document.querySelector('#space').width>100);assert.equal(await page.getAttribute('body','data-cluster'),'Pleiades');assert.ok((await frameStats(page)).nonBlack>.02,'Pleiades canvas is blank');assert.ok((await page.locator('#back').getAttribute('href')).includes('deep=1'));
  await page.click('#play');await page.waitForFunction(()=>Number(document.body.dataset.progress)>5);const moving=await page.locator('#progress').inputValue();assert.ok(+moving>5);await page.click('#play');assert.equal(await page.getAttribute('body','data-flight'),'paused');await page.click('#reset');assert.equal(await page.locator('#progress').inputValue(),'0');
  await page.click('#cluster-nav [data-cluster="Hyades"]');await page.waitForFunction(()=>document.body.dataset.cluster==='Hyades'&&document.body.dataset.state==='ready');assert.ok((await frameStats(page)).spread>12,'Hyades canvas lacks contrast');
  await page.goto('/star-cluster.html?target=Hyades&lang=en&from=galaxy&stop=sun',{waitUntil:'domcontentloaded'});await page.waitForSelector('body[data-state="ready"]');assert.match(await page.locator('#back').getAttribute('href'),/nearby-stars\.html\?view=galaxy&stop=sun/);await page.goto('/star-cluster.html?target=Hyades&lang=en&from=atlas',{waitUntil:'domcontentloaded'});await page.waitForSelector('body[data-state="ready"]');assert.match(await page.locator('#back').getAttribute('href'),/deep-space\.html\?lang=en#Hyades/);assert.ok(await page.locator('#flight-next').isVisible());
  for(const l of ['pt','es','en','zh']){await switchLanguage(page,l);assert.equal((await page.locator('html').getAttribute('lang')).split('-')[0],l);assert.equal((await page.locator('#back').getAttribute('href')).includes('lang='+l),true)}
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(80);assert.ok((await page.locator('body').evaluate(el=>el.scrollWidth))<=391,'mobile overflow');await page.tap('#forward');await page.waitForTimeout(100);assert.equal(await page.getAttribute('body','data-flight'),'free');await page.tap('#reset');assert.equal(await page.locator('#progress').inputValue(),'0');assert.deepEqual(failures,[],'runtime failures');await context.close();console.log('Star-cluster data, guided/free flight, links, four languages and mobile layout passed.');
});
