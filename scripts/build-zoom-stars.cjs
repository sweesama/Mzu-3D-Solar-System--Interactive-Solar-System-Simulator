'use strict';

// Build the distance-bearing stellar bridge used by the continuous zoom view.
// The raw HYG CSV is deliberately kept outside the git project. Pass its path
// as argv[2], or use the adjacent Phase 6 research copy by default.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(
    process.argv[2] || path.join(__dirname, '..', '..', '深空探索-第六阶段', 'hygdata_v41.csv')
);
const outputPath = path.resolve(__dirname, '..', 'textures', 'zoom-stars.bin');

if (!fs.existsSync(sourcePath)) {
    throw new Error(`HYG source not found: ${sourcePath}`);
}

const parseCsvLine = line => {
    const values = [];
    let value = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
            if (quoted && line[i + 1] === '"') {
                value += '"';
                i += 1;
            } else {
                quoted = !quoted;
            }
        } else if (ch === ',' && !quoted) {
            values.push(value);
            value = '';
        } else {
            value += ch;
        }
    }
    values.push(value);
    return values;
};

const rows = fs.readFileSync(sourcePath, 'utf8')
    .split(/\r?\n/)
    .filter(line => line.length > 0);
const headers = parseCsvLine(rows.shift()).map(value => value.trim());
const column = name => {
    const index = headers.indexOf(name);
    assert.notEqual(index, -1, `Missing HYG column: ${name}`);
    return index;
};
const c = Object.fromEntries([
    'id', 'hip', 'gl', 'proper', 'ra', 'dec', 'dist', 'mag', 'absmag', 'spect', 'ci'
].map(name => [name, column(name)]));

const PC_TO_LY = 3.26156;
const MIN_LY = 30;
const MAX_LY = 4000;
const MIN_APPARENT_MAG = 4.5;
const matrix = [
    [-0.0548755604, -0.8734370902, -0.4838350155],
    [ 0.4941094279, -0.4448296300,  0.7469822445],
    [-0.8676661490, -0.1980763734,  0.4559837762]
];

// Keep the same heliocentric Galactic frame as NearbyScene.position().
function position(raDeg, decDeg, ly) {
    const degree = Math.PI / 180;
    const ra = raDeg * degree;
    const dec = decDeg * degree;
    const x = ly * Math.cos(dec) * Math.cos(ra);
    const y = ly * Math.cos(dec) * Math.sin(ra);
    const z = ly * Math.sin(dec);
    return [
        matrix[0][0] * x + matrix[0][1] * y + matrix[0][2] * z,
        matrix[1][0] * x + matrix[1][1] * y + matrix[1][2] * z,
        matrix[2][0] * x + matrix[2][1] * y + matrix[2][2] * z
    ];
}

// Stable, small hash used only to make equal-score choices reproducible.
function hash01(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
        hash ^= value.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) / 4294967296;
}

const shells = [
    { min: 30, max: 60, target: 1300 },
    { min: 60, max: 120, target: 2100 },
    { min: 120, max: 240, target: 2600 },
    { min: 240, max: 480, target: 2400 },
    { min: 480, max: 960, target: 1700 },
    { min: 960, max: 1920, target: 1100 },
    { min: 1920, max: 4000, target: 700 }
];

function shellFor(ly) {
    return shells.findIndex(shell => ly > shell.min && ly <= shell.max);
}

const qualityScore = candidate => {
    let score = -candidate.mag * 0.22;
    if (candidate.hip) score += 1.4;
    if (candidate.gl) score += 0.25;
    if (candidate.spectral) score += 0.15;
    if (candidate.hasAbsoluteMagnitude) score += 0.1;
    return score + hash01(candidate.key) * 0.03;
};

const candidates = [];
let malformed = 0;
let rejected = 0;
for (const line of rows) {
    const row = parseCsvLine(line);
    if (row.length !== headers.length) {
        malformed += 1;
        continue;
    }
    const id = row[c.id].trim();
    const proper = row[c.proper].trim();
    if (!id || id === '0' || proper.toLowerCase() === 'sol' || proper.toLowerCase() === 'sun') {
        rejected += 1;
        continue;
    }
    const distPc = Number(row[c.dist]);
    const apparentMag = Number(row[c.mag]);
    const raHours = Number(row[c.ra]);
    const decDeg = Number(row[c.dec]);
    const ly = distPc * PC_TO_LY;
    if (!Number.isFinite(distPc) || !Number.isFinite(ly) || ly <= MIN_LY || ly > MAX_LY ||
        !Number.isFinite(apparentMag) || apparentMag < MIN_APPARENT_MAG ||
        !Number.isFinite(raHours) || !Number.isFinite(decDeg)) {
        rejected += 1;
        continue;
    }
    const shell = shellFor(ly);
    if (shell < 0) {
        rejected += 1;
        continue;
    }
    const hipText = row[c.hip].trim();
    const hipValue = /^\d+$/.test(hipText) && Number(hipText) > 0 ? Number(hipText) : null;
    const spectral = row[c.spect].trim();
    const gl = row[c.gl].trim();
    const absMag = Number(row[c.absmag]);
    const xyz = position(raHours * 15, decDeg, ly);
    const radius = Math.hypot(xyz[0], xyz[1], xyz[2]);
    const galacticLongitude = (Math.atan2(xyz[1], xyz[0]) * 180 / Math.PI + 360) % 360;
    const galacticLatitude = Math.asin(xyz[2] / radius) * 180 / Math.PI;
    const key = hipValue ? `hip:${hipValue}` : `hyg:${id}`;
    const candidate = {
        key,
        id,
        hip: hipValue,
        gl,
        shell,
        ly,
        mag: apparentMag,
        bv: row[c.ci].trim() ? Number(row[c.ci]) : null,
        spectral,
        hasAbsoluteMagnitude: Number.isFinite(absMag),
        xyz,
        galacticLongitude,
        galacticLatitude
    };
    candidate.score = qualityScore(candidate);
    candidates.push(candidate);
}

// One representative per HIP avoids drawing binary/component duplicates twice.
const unique = new Map();
for (const candidate of candidates) {
    const previous = unique.get(candidate.key);
    if (!previous || candidate.score > previous.score ||
        (candidate.score === previous.score && candidate.id < previous.id)) {
        unique.set(candidate.key, candidate);
    }
}

function compareQuality(a, b) {
    if (a.score !== b.score) return b.score - a.score;
    return a.key.localeCompare(b.key, 'en');
}

// Each shell first receives one star per occupied 15° latitude × 15° longitude
// cell. The remainder goes to the highest-quality stars. This keeps the bridge
// from collapsing into only the densest Milky Way band while retaining density.
function pickShell(items, target, shell) {
    if (items.length <= target) return items.slice().sort(compareQuality);
    const cells = new Map();
    for (const item of items) {
        const lon = Math.floor(item.galacticLongitude / 15);
        const lat = Math.floor((item.galacticLatitude + 90) / 15);
        const cell = `${lon}:${lat}`;
        const list = cells.get(cell) || [];
        list.push(item);
        cells.set(cell, list);
    }
    const coverage = [];
    const covered = new Set();
    for (const [cell, list] of cells) {
        list.sort(compareQuality);
        coverage.push(list[0]);
        covered.add(list[0].key);
    }
    // Also reserve a few radial-depth samples. Without this, a brightness-
    // ranked outer shell can stop well short of its advertised far edge.
    const radialBands = 4;
    for (let band = 0; band < radialBands; band += 1) {
        const lo = shell.min + (shell.max - shell.min) * band / radialBands;
        const hi = shell.min + (shell.max - shell.min) * (band + 1) / radialBands;
        const radial = items.filter(item => item.ly > lo && item.ly <= hi).sort(compareQuality);
        if (radial.length && !covered.has(radial[0].key)) {
            coverage.push(radial[0]);
            covered.add(radial[0].key);
        }
    }
    if (coverage.length >= target) return coverage.sort(compareQuality).slice(0, target);
    const remainder = items.filter(item => !covered.has(item.key)).sort(compareQuality);
    return coverage.concat(remainder.slice(0, target - coverage.length)).sort(compareQuality);
}

const selected = [];
const byShell = [];
for (let shell = 0; shell < shells.length; shell += 1) {
    const items = [...unique.values()].filter(item => item.shell === shell);
    const picked = pickShell(items, shells[shell].target, shells[shell]);
    byShell.push(picked.length);
    selected.push(...picked);
}

assert.ok(selected.length <= 12000, `Too many zoom stars: ${selected.length}`);
assert.ok(selected.length > 0, 'No zoom stars selected');

const output = Buffer.allocUnsafe(selected.length * 16);
for (let i = 0; i < selected.length; i += 1) {
    const item = selected[i];
    const offset = i * 16;
    output.writeFloatLE(item.xyz[0], offset);
    output.writeFloatLE(item.xyz[1], offset + 4);
    output.writeFloatLE(item.xyz[2], offset + 8);
    output.writeFloatLE(item.mag, offset + 12);
}
// Keep the scale map format and build one compact GPU stream for the
// fly-through. Each 10-byte record is LE xyz (signed shorts), shell (u8),
// B-V index (u8, 255 = absent) and apparent millimagnitudes (u16).
// A power of two per radial shell preserves close-star accuracy.
const foreground = Buffer.alloc(selected.length * 10);
let maxRelativeError = 0, measured = 0, clipped = 0;
for (const [i, star] of selected.entries()) {
    const offset = i * 10;
    const scale = 64 * (2 ** star.shell);
    assert(star.ly <= scale && star.mag >= 0 && star.mag < 65.535);
    const residual = star.xyz.map((x,k) => {
        const value = Math.round(x * 32767 / scale);
        foreground.writeInt16LE(value, offset + 2*k);
        return x - value*scale/32767;
    });
    maxRelativeError = Math.max(maxRelativeError, Math.hypot(...residual)/star.ly);
    const valid = Number.isFinite(star.bv);
    const index = valid ? Math.round((star.bv + 0.5)*100) : 255;
    if (valid) {
        measured++;
        if (index < 0 || index > 254) clipped++;
    }
    foreground.writeUInt8(star.shell, offset+6);
    foreground.writeUInt8(valid ? Math.min(254,Math.max(0,index)) : 255, offset+7);
    foreground.writeUInt16LE(Math.round(star.mag*1000), offset+8);
}
assert(maxRelativeError < 0.00006);
const compactPath = path.resolve(__dirname, '..', 'models', 'galaxy', 'foreground.bin');
fs.writeFileSync(outputPath, output);
const zipped = require('node:zlib').gzipSync(foreground, { level: 9 });
fs.writeFileSync(compactPath, zipped);

console.log(JSON.stringify({
    source: sourcePath,
    output: outputPath,
    compressedBytes: zipped.length, compactBytes: foreground.length, measured, clipped, maxRelativeError,
    records: selected.length,
    bytes: output.length,
    shellRecords: byShell,
    candidates: candidates.length,
    unique: unique.size,
    malformed,
    rejected
}, null, 2));
