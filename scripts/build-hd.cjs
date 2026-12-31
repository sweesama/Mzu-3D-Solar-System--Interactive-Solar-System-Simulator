'use strict';
const { gzipSync, gunzipSync } = require('node:zlib');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const hash = data=>createHash('sha256').update(data).digest('hex');
const size = 1024 * 1024;
const sources = ['models/neighbors/m33-high.bin', 'textures/observations/eso1119b-hd.jpg'];

// Build from the public, already verified originals. Keep their URLs valid
// for existing clients, direct links and browsers without gzip decoding.
module.exports = function buildHD(loader, read, write) {
    const catalog = {};
    const published = new Set();
    for (const name of sources) {
        const source = read(name);
        const gzip = name.endsWith('.bin');
        const packed = gzip ? gzipSync(source, {level:6}) : source;
        if (gzip) {
            packed[9] = 255; // Neutral OS marker, also for Windows preview builds.
            assert(gunzipSync(packed).equals(source));
            assert(packed.length < source.length * 0.6, 'review M33 compression');
        }
        const parts = [];
        for (let offset = 0; offset < packed.length; offset += size) {
            const bytes = packed.subarray(offset, offset+size);
            const id = hash(bytes).slice(0,24);
            if (!published.has(id)) write('models/hd/'+id+'.bin', bytes);
            published.add(id);
            parts.push(id);
        }
        catalog['/'+name] = {gzip, size, parts, length:packed.length,
            original:source.length, sha256:hash(source)};
    }
    const marker = '/* HD_PARTS */ null';
    const code = loader.toString('utf8');
    assert.equal(code.split(marker).length, 2, 'missing HD catalog slot');
    write('hd-transfer.js', Buffer.from(code.replace(marker, JSON.stringify(catalog))));
    return catalog;
};
