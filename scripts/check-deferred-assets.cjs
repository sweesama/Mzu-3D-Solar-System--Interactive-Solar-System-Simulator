'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const galaxy = fs.readFileSync(path.join(root, 'sky-galaxy.js'), 'utf8');

// The ordinary scene must not await optional GLB assets or request the real
// galaxy maps before the user asks for them.
assert.doesNotMatch(main, /await\s+createFeaturedAsteroidModels\s*\(/);
assert.match(main, /findFeaturedAsteroid\(pageParameters\.get\('focus'\)\)/);
assert.match(main, /await\s+ensureFeaturedAsteroid\(requestedFeaturedAsteroid\.name\)/);
assert.match(main, /dataMaps:\s*false/);
assert.match(main, /ensureFeaturedAsteroid:\s*name\s*=>\s*ensureFeaturedAsteroid\(name\)/);

// SkyGalaxy keeps a single promise for demand-triggered map loading and only
// starts it automatically for callers that did not opt into deferral.
assert.match(galaxy, /const\s+loadDataMaps\s*=\s*\(\)\s*=>/);
assert.match(galaxy, /if\s*\(o\.dataMaps\s*!==\s*false\)\s*loadDataMaps\(\)/);
assert.match(galaxy, /group\.userData\.loadDataMaps\s*=\s*loadDataMaps/);
assert.match(galaxy, /if\s*\(dataMapPromise\)\s*return\s+dataMapPromise/);

// Exercise the same controller used in the render loop. Clock gaps, hidden
// tabs and deliberately paced phones must not look like slow hardware.
require('../quality-policy.js');
const quality = globalThis.SolarQualityPolicy;
const simulate=(base='high',preference='auto')=>{
    const monitor=quality.createFrameMonitor(base,preference);
    let now=1000;
    const updates=[];
    monitor.sample(now);
    function run(interval,frames,idle=false) {
        for(let i=0;i<frames;i++){
            const change=monitor.sample(now+=interval,idle);
            if(change)updates.push(change);
        }
    }
    return {monitor,run,updates};
};
const test=simulate();
test.run(50,80); // one slow 4s window
test.run(16,250); // recovered without a visible change
test.run(5000,3);
test.monitor.sample(NaN);
test.run(33,500,true);
test.monitor.reset();
assert.equal(test.monitor.pendingFrames,0);
assert.deepEqual(test.updates,[]);
test.run(50,161);
test.run(80,50);
assert.deepEqual(test.updates.map(c=>[c.active,c.cap,c.measuredFps]),[['balanced',1.5,20],['low',1,13]]);
test.run(16,750);
assert.equal(test.updates.at(-1).recovering,true);
assert.equal(test.updates.at(-1).active,'balanced');
test.run(16,750);
assert.equal(test.updates.length,3,'avoid rapid oscillation after a recovery');
test.run(16,1250);
assert.equal(test.updates.at(-1).active,'high');
assert.equal(test.updates.at(-1).cap,2);
for(const preset of ['low','balanced','high']){
    const manual=simulate(preset,preset);
    manual.run(80,500);
    assert.deepEqual(manual.updates,[]);
}
const low=simulate('low');
low.run(100,120);
assert.deepEqual(low.updates.map(c=>c.cap),[1]);
low.run(16,800);
assert.equal(low.updates.at(-1).cap,1.25);
console.log('Passed deferred models and galaxy maps, automatic quality, recovery, idle and manual overrides');
