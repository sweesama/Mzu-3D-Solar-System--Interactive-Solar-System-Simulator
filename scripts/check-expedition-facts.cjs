'use strict';

// Focused regression checks for the science wording corrected in the first
// realism pass. This is intentionally static: it does not require WebGL or a
// browser and can run alongside the expedition page checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = ['mercury.js', 'moon.js', 'neptune.js', 'jupiter.js'].map(read).join('\n');
const worldLocale = read('locales/worlds.js');
const outerLocale = read('locales/outer.js');

const changed = [
    'It can appear far from the Sun, sometimes on the opposite side of the sky.',
    'Stars are physically present, but glare from the Sun and bright ground can make all but the brightest hard to see',
    'Stars are physically present, but direct sunlight and bright ground can hide all but the brightest',
    'Neptune’s strong internal heat may help power its extreme weather',
    'Voyager 2 images taken about 18 hours apart showed the dark spot had nearly completed one turn',
    'ammonium hydrosulfide haze',
    '硫氢化铵霾'
];
for (const text of changed) assert.ok(source.includes(text), `missing corrected source text: ${text}`);

const stale = [
    'can wander up to about 46° from the Sun',
    'stars share the sky with the Sun',
    'ammonium-sulfide haze',
    '硫化铵霾',
    'dark spot spun once about every 18 days',
    '真正的暗斑大约每 18 天自转一圈'
];
for (const text of stale) {
    assert.equal(source.includes(text), false, `stale source claim remains: ${text}`);
    assert.equal(worldLocale.includes(text), false, `stale world translation key remains: ${text}`);
    assert.equal(outerLocale.includes(text), false, `stale outer translation key remains: ${text}`);
}

const localeKeys = [
    'It can appear far from the Sun, sometimes on the opposite side of the sky.',
    'Stars are physically present, but glare from the Sun and bright ground can make all but the brightest hard to see with eyes or cameras.',
    'No air to scatter light: the sky stays black at noon and shadows are razor-sharp. Stars are physically present, but direct sunlight and bright ground can hide all but the brightest from eyes or cameras.',
    'Neptune’s strong internal heat may help power its extreme weather; the energy balance is still being studied.',
    'An anticyclone in miniature — Voyager 2 images taken about 18 hours apart showed the dark spot had nearly completed one turn with Neptune’s atmosphere.',
    'ammonium hydrosulfide haze'
];
for (const key of localeKeys) {
    assert.ok(worldLocale.includes(key) || outerLocale.includes(key), `missing PT/ES locale key: ${key}`);
}

assert.match(source, /direct sunlight, bright ground and camera exposure control what is visible/);
assert.match(source, /强大的内部热量可能为极端天气提供能量/);
assert.match(source, /完整自转周期/);

console.log(`Checked ${changed.length} corrected claims, ${stale.length} stale claims, and ${localeKeys.length} locale keys.`);
