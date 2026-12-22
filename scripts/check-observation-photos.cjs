'use strict';

// Static guard for the local, opt-in deep-sky observation viewer. This keeps
// the official IDs, local asset names and attribution links together
// without starting WebGL or issuing any network request.
const assert = require('node:assert/strict');
const fs = require('node:fs');

const experience = fs.readFileSync('experience.js', 'utf8');
const styles = fs.readFileSync('style.css', 'utf8');
const ids = [
    ['GalacticCenter', 'opo0928e'],
    ['AndromedaGalaxy', 'heic1502a'],
    ['TriangulumGalaxy', 'eso1424a'],
    ['OrionNebula', 'opo9424a'],
    ['Pleiades', 'opo0036a'],
    ['CarinaNebula', 'carina-wide-eso1208dc'],
    ['CosmicCliffs', 'carinanebula3'],
    ['PillarsOfCreation', 'weic2218d', 'textures/nurseries'],
    ['RingNebula', 'weic2320b', 'textures/nurseries'],
    ['LMC', 'lmc-schmidt-1986-6000p'],
    ['SMC', 'eso1008b'],
    ['Coalsack', 'eso1539a'],
    ['HorseheadNebula', 'heic1307a'],
    ['ButterflyNebula', 'heic0910h'],
    ['Westerlund2', 'heic1509a'],
    ['OmegaCentauri', 'eso1119b']
];

assert.match(experience, /const OBSERVATION_PHOTOS = Object\.freeze/);
assert.match(experience, /const OBSERVATION_LABELS = Object\.freeze/);
assert.match(experience, /details\.addEventListener\('toggle'/);
assert.match(experience, /image\.src = observation\.image/);
assert.match(experience, /textures\/observations\//);
assert.match(experience, /creativecommons\.org\/licenses\/by\/4\.0/);
assert.match(experience, /info-observation-photo/);

for (const [id, imageId, folder = 'textures/observations'] of ids) {
    const file = fs.readFileSync(`${folder}/${imageId}.jpg`);
    assert.equal(file.readUInt16BE(0), 0xffd8, `${id} must have a local JPEG`);
    assert.match(experience, new RegExp(`${id}: \\{`), `${id} metadata missing`);
    assert.match(experience, new RegExp(`${folder}/${imageId}\\.jpg`), `${id} local image missing`);
    assert.match(experience, /source: 'https:\/\/(?:esahubble|esawebb|www\.eso)\./, `${id} official source missing`);
}

const crab = experience.slice(experience.indexOf('    CrabNebula: {'), experience.indexOf('    Coalsack: {'));
assert.ok(crab.includes("image: 'textures/crab3d_xray.jpg'"));
assert.equal(fs.readFileSync('textures/crab3d_xray.jpg').readUInt16BE(0),0xffd8);
assert.ok(crab.includes('https://chandra.harvard.edu/photo/2020/crab3d/more.html'));
assert.ok(crab.includes('NASA/CXC/SAO'));
assert.ok(crab.includes('https://chandra.si.edu/photo/image_use.html'));

const casa = experience.slice(experience.indexOf('    CassiopeiaA: {'), experience.indexOf('    CrabNebula: {'));
assert.ok(casa.includes("image: 'textures/casa.jpg'"));
assert.equal(fs.readFileSync('textures/casa.jpg').readUInt16BE(0),0xffd8);
assert.ok(casa.includes('https://www.chandra.harvard.edu/photo/2019/firstlight/index.html'));
assert.ok(casa.includes('NASA/CXC/RIKEN/T. Sato et al.'));
assert.ok(casa.includes('https://chandra.si.edu/photo/image_use.html'));
assert.ok(casa.includes("dimensions: '864 × 645 px'"));
assert.ok(casa.includes('Original official orientation'));

const cliffs = experience.slice(experience.indexOf('    CosmicCliffs: {'), experience.indexOf('    LMC: {'));
assert.ok(cliffs.includes("image: 'textures/observations/carinanebula3.jpg'"));
assert.ok(cliffs.includes('https://esawebb.org/images/carinanebula3/'));
assert.ok(cliffs.includes('NGC 3324'));
assert.ok(cliffs.includes('7.29 × 4.23′'));

const pillars = experience.slice(experience.indexOf('    PillarsOfCreation: {'), experience.indexOf('    RingNebula: {'));
assert.ok(pillars.includes("image: 'textures/nurseries/weic2218d.jpg'"));
assert.ok(pillars.includes('≈ 3.57′ × 3.36′'));
assert.ok(pillars.includes('鹰状星云'));
assert.ok(pillars.includes('right side is cropped'));

const ring = experience.slice(experience.indexOf('    RingNebula: {'), experience.indexOf('    LMC: {'));
assert.ok(ring.includes("image: 'textures/nurseries/weic2320b.jpg'"));
assert.ok(ring.includes('2.14′ × 2.17′'));
assert.ok(ring.includes('planetary nebula'));
assert.ok(ring.includes('https://esawebb.org/images/weic2320b/'));

for (const selector of [
    '.info-observation', '.info-observation-body', '.info-observation-image',
    '.info-observation-meta', '.info-observation-credit', '.info-observation-source'
]) assert.match(styles, new RegExp(selector.replace('.', '\\.'), 'i'), `${selector} style missing`);

// The viewer must not put a literal src on the generated image before the
// disclosure is opened. The only assignment is inside the toggle loader.
assert.doesNotMatch(experience, /image\.setAttribute\(['"]src['"]/);
console.log(`Observation viewer metadata passed for ${ids.length + 2} official targets`);
