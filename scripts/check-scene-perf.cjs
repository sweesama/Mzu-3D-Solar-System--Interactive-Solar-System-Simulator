'use strict';

// Static guard for the animation hot path. This deliberately avoids WebGL so
// it can run in CI and on a machine without a GPU.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');

assert.match(main, /const _cometWorldPosition = new THREE\.Vector3\(\)/);
assert.match(main, /obj\.mesh\.getWorldPosition\(_cometWorldPosition\)/);
assert.doesNotMatch(main, /const cometWorldPosition = new THREE\.Vector3\(\)/);
assert.doesNotMatch(main, /const targetPos = new THREE\.Vector3\(\)/);
assert.match(main, /hoverPointerFrame = requestAnimationFrame/);
assert.match(main, /_sunOcclusionFrame % 2 === 0/);
assert.match(main, /_sunOcclusionObjects = scene\.children\.filter/);
assert.match(main, /_sunOcclusionSceneSize = -1/);
assert.doesNotMatch(main, /const objectsToTest = scene\.children\.filter/);
assert.match(main, /cancelAnimationFrame\(hoverPointerFrame\)/);
assert.match(main, /document\.addEventListener\('visibilitychange',[\s\S]+?hoverPointerFrame = 0/);

const startup = fs.readFileSync(path.join(root, 'explorer-start.js'), 'utf8');
assert.match(startup, /while \(document\.hidden\)/);

console.log('Passed animation allocation, hover coalescing and sun-occlusion sampling guards');
