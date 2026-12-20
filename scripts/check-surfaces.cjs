'use strict';

// Render a real, paused, shareable system in both backends and verify that
// the fallback remains textured even when every skin request fails.
const assert = require('node:assert/strict');
const { run, switchLanguage } = require('./browser-test-server.cjs');
const fs = require('node:fs');

const expected = ['sun','stone','ocean','rust','sulfur','violet','ice','rose','blue','bands','amber','comet','dust'];
const file = '/gravity-sandbox.html';
const captures = process.env.SANDBOX_CAPTURES === '1';
if (captures) fs.mkdirSync('.playwright-mcp', { recursive:true });

run(async (browser, baseURL) => {
    const ctx = await browser.newContext({baseURL, locale:'zh-CN', viewport:{width:1440,height:960}});
    const page = await ctx.newPage();
    page.setDefaultTimeout(90000);
    const errors = [];
    let offline = false;
    const maps = new Set();
    await ctx.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== baseURL) return route.abort();
        if (url.pathname.startsWith('/textures/sandbox/')) {
            if (offline) return route.abort();
            maps.add(url.pathname);
        }
        return route.continue();
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    async function capture(name) {
        if (!captures) return;
        await page.evaluate(() => {
            const top = document.querySelector('.sandbox-canvas-shell').getBoundingClientRect().top;
            window.scrollBy({ top:top-134, behavior:'instant' });
        });
        await page.waitForTimeout(250);
        await page.screenshot({path:'.playwright-mcp/' + name + '.jpg', quality:96});
    }
    await page.goto(file);
    assert.equal(await page.getAttribute('html','lang'),'zh-CN');
    assert.equal(await page.getAttribute('#sandbox-save-name','placeholder'),'我的星系');
    await page.click('[data-preset="harmonic"]');
    await page.waitForTimeout(950);
    await page.click('#sandbox-pause');
    await capture('sandbox-ring-flat');
    await page.click('#sandbox-view');
    await page.waitForSelector('#sandbox-3d:visible');
    await capture('sandbox-ring-tilt');
    const snapshot = await page.evaluate(() => {
        const body = (x,y,m,color,attrs={}) => ({x,y,m,color,vx:0,vy:0,...attrs});
        const rocky = ['#d9d2c5','#78b8ff','#e58152','#ebd465','#a688ff','#5fd6cb','#f2a6c4'];
        const bodies = [
            body(0,0,20000,'#ffca4b',{isStar:true}),
            ...rocky.map((colour,i) => body((i-3)*65,-89,18,colour)),
            body(0,96,5500,'#9ed0ff',{isStar:true}),
            body(-112,0,85,'#e6c28b',{ringed:true}),
            body(112,0,60,'#ebd465',{ringed:true}),
            body(-92,81,1,'#8de2ff',{isComet:true}),
            body(92,81,1,'#f2a6c4',{isComet:true})
        ];
        return GravitySandboxState.encode({bodies,selectedKind:'rocky',speedIndex:1,running:false,trailsOn:false,autoOrbit:false,viewRadius:150});
    });
    const path = file+'?sys='+snapshot;
    if (captures) fs.writeFileSync('.playwright-mcp/sandbox-example.txt', path);
    await page.goto(path);
    await page.waitForFunction(keys => keys.every(name => SandboxSurfaces.get(name).map.width === 512), expected);
    assert.equal(maps.size, 11, 'all local maps loaded');
    async function checkTexture(width) {
        const stats = await page.evaluate(names => names.map(name => {
            const {map,disc} = SandboxSurfaces.get(name);
            const pixels = map.getContext('2d').getImageData(0,0,map.width,map.height).data;
            const colours = new Set(new Uint32Array(pixels.buffer));
            return [map.width,colours.size,!!disc];
        }), expected);
        stats.forEach(([w,n,visible],i) => {
            assert.equal(w,width,expected[i]);
            assert.ok(visible && n > 48,expected[i]+' did not draw a detailed disc');
        });
    }
    await page.waitForFunction(keys => keys.every(name => SandboxSurfaces.get(name).disc), expected);
    await checkTexture(512);
    await capture('sandbox-skins-2d');
    await page.click('#sandbox-view');
    await page.waitForSelector('#sandbox-3d:visible');
    await page.waitForFunction(keys => keys.every(name => SandboxSurfaces.get(name).texture?.image.width === 512),expected);
    assert.equal(await page.evaluate(() => {
        const c = document.querySelector('#sandbox-3d');
        return (c.getContext('webgl2') || c.getContext('webgl')).getError();
    }), 0);
    await capture('sandbox-skins-3d');
    await page.locator('#sandbox-sun-mass').fill('0.25');
    await page.waitForFunction(() => SandboxSurfaces.get('red').texture?.image.width === 512);
    await switchLanguage(page);
    assert.equal(await page.getAttribute('#sandbox-save-name','placeholder'),'My star system');
    offline = true;
    await page.goto(path);
    await page.waitForFunction(keys => keys.every(name => SandboxSurfaces.get(name).disc),expected);
    await checkTexture(128);
    await capture('sandbox-skins-fallback');
    assert.deepEqual(errors,[]);
    console.log('Passed local map loading, 13 surfaces in two views, low-mass star, missing maps and language switching');
    await ctx.close();
});
