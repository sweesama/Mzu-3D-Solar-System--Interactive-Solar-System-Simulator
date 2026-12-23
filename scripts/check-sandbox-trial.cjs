'use strict';
const assert = require('node:assert/strict');
const {run, switchLanguage} = require('./browser-test-server.cjs');

run(async (browser,baseURL) => {
    for (const [width,height] of [[1360,820],[390,844],[320,568]]) {
        const page = await browser.newPage({baseURL, locale:'en', hasTouch:true, viewport:{width,height}});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.setDefaultTimeout(8000);
        await page.route('**/*', r => new URL(r.request().url()).origin === baseURL || !r.request().url().startsWith('http') ? r.continue() : r.abort());
        // Count integrator calls without changing the frozen module exports.
        await page.addInitScript(() => {
            let api;
            window.steps = 0;
            Object.defineProperty(window, 'GravitySandbox', {
                get() {return api;},
                set(original) {
                    api = {...original, step(...args) {window.steps++; return original.step(...args);}};
                }
            });
        });
        await page.goto('/gravity-sandbox.html?lang=en');
        const count = async () => parseInt(await page.textContent('#sandbox-hud'),10);
        const action = selector => width < 900 ? page.tap(selector) : page.click(selector);
        const expectLabel = label => page.waitForFunction(word => document.querySelector('#sandbox-trial-readout').textContent.includes(word), label);
        await action('[data-preset="empty"]');
        assert.equal(await count(),1);
        await action('#sandbox-try');
        await expectLabel('Near circular');
        assert.match(await page.textContent('#sandbox-observation'), /half a simulated second/);
        await action('[data-ratio="0.7"]');
        await expectLabel('Elliptical');
        await action('[data-ratio="1.5"]');
        await expectLabel('Escape');
        assert.equal(await count(),1);
        await action('#sandbox-trial-launch');
        assert.equal(await count(),2);
        await action('#sandbox-keep');
        assert.equal(await page.isVisible('#sandbox-keep'),false);
        assert.match(await page.inputValue('#sandbox-save-name'),/150%/);
        await action('#sandbox-undo');
        assert.equal(await count(),1);
        await expectLabel('Escape');
        assert.equal(await page.getAttribute('[data-ratio="1.5"]','aria-pressed'),'true');
        await action('[data-ratio="1"]');
        await expectLabel('Near circular');
        await page.keyboard.press('Escape');
        assert.equal(await page.isVisible('#sandbox-trial'),false);
        assert.doesNotMatch(await page.textContent('#sandbox-observation'), /half a simulated second/);
        assert.equal(await page.isDisabled('#sandbox-undo'),true);
        await action('[data-preset="binary"]');
        const before = await count();

        await page.waitForFunction(() => window.steps > 0);
        const box = await page.locator('#sandbox').boundingBox();
        await page.mouse.move(box.x + box.width*.65, box.y + box.height*.48);
        await page.mouse.down();
        const atStart = await page.evaluate(() => window.steps);
        await page.mouse.move(box.x + box.width*.65, box.y + box.height*.35, {steps:5});
        await page.waitForTimeout(120);
        assert.equal(await page.evaluate(() => window.steps), atStart, 'system drifted during drag');
        await page.keyboard.press('Escape');
        await page.mouse.up();
        assert.equal(await count(),before);
        await page.waitForFunction(n => window.steps>n, atStart);
        await action('#sandbox-pause');
        await action('#sandbox-try');
        await action('#sandbox-trial-launch');
        assert.equal(await count(),before+1);
        assert.equal(await page.getAttribute('#sandbox-pause','aria-pressed'),'true');
        await action('#sandbox-keep');
        assert.equal(await page.locator('#sandbox-save-list option').count(),3);
        assert.match(await page.inputValue('#sandbox-save-name'),/100%/);
        await action('#sandbox-reset');
        assert.equal(await page.isDisabled('#sandbox-undo'),true);
        await switchLanguage(page,'zh');
        assert.match(await page.textContent('#sandbox-try'),/轨道实验/);
        await action('#sandbox-try');
        await expectLabel('估计');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
        await action('#sandbox-trial-cancel');
        assert.deepEqual(errors,[]);
        await page.close();
        console.log('Passed guided launch, undo, cancel, freeze, pause and reset at',width);
    }
});
