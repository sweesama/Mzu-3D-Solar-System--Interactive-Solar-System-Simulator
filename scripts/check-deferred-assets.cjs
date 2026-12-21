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

// A paused/resumed tab must not be treated as a genuine 0-FPS sample.
assert.match(main, /!Number\.isFinite\(frameTimestamp\)/);
const vm = require('node:vm');
const sample = {document:{hidden:false},qualityPreference:'auto',activeQuality:'high',runtimeReliefLevel:0,
    performanceSampleStartedAt:0,performanceSampleFrames:0,adjustments:[]};
sample.applyRuntimePerformanceRelief=rate=>sample.adjustments.push(rate);
vm.runInNewContext(main.match(/function monitorRuntimePerformance\(frameTimestamp\) \{[\s\S]+?\n        \}/)[0],sample);
for(const t of [1000,9000,NaN,9100]) sample.monitorRuntimePerformance(t);
sample.document.hidden=true;
sample.monitorRuntimePerformance(25000);
sample.document.hidden=false;
sample.monitorRuntimePerformance(26100);
assert.deepEqual(sample.adjustments,[]);
for(let i=1;i<=160;i++) sample.monitorRuntimePerformance(26100+i*50);
assert.deepEqual(sample.adjustments,[20]);

console.log('Passed deferred GLB/galaxy-map and FPS-guard checks');
