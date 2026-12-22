'use strict';
const assert = require('node:assert/strict');
require('../nearby-catalog.js');
const catalog = globalThis.NearbyCatalog;

assert.equal(catalog.epoch, 'J2000.0');
assert.ok(catalog.radiusLy >= 30 && catalog.radiusLy <= 33);
assert.ok(catalog.stars.length >= 100, `expected at least 100 nearby entries, got ${catalog.stars.length}`);
assert.ok(catalog.sources.hyg41.url.includes('HYG-Database'));
assert.match(catalog.sources.hyg41.license, /CC BY-SA 4\.0/);
assert.ok(catalog.sources.alphaCenOrbit.url.includes('2104.10086'));
assert.ok(catalog.sources.gaiaDr3.url.includes('Proxima+Centauri'));

const required = ['ProximaCentauri','AlphaCentauriA','AlphaCentauriB','BarnardsStar','Wolf359',
    'SiriusAB','Vega','Fomalhaut','EpsilonEridani','Altair'];
for (const id of required) assert.ok(catalog.byId[id], `missing ${id}`);

const ids = new Set();
for (const star of catalog.stars) {
    assert.ok(!ids.has(star.id), `duplicate id ${star.id}`);
    ids.add(star.id);
    assert.equal(catalog.byId[star.id], star);
    assert.ok(Number.isFinite(star.ra) && star.ra >= 0 && star.ra < 360, `${star.id} RA`);
    assert.ok(Number.isFinite(star.dec) && star.dec >= -90 && star.dec <= 90, `${star.id} Dec`);
    assert.ok(Number.isFinite(star.ly) && star.ly > 0 && star.ly <= catalog.radiusLy, `${star.id} distance`);
    assert.ok(Number.isFinite(star.pc) && Math.abs(star.pc * 3.26156 - star.ly) < .02, `${star.id} parsec conversion`);
    assert.ok(star.spectral && star.hygId !== null, `${star.id} provenance`);
}

assert.equal(catalog.byId.AlphaCentauriA.source, 'alphaCenOrbit');
assert.equal(catalog.byId.AlphaCentauriB.source, 'alphaCenOrbit');
assert.ok(Math.abs(catalog.byId.AlphaCentauriA.ly - 4.344) < .001);
assert.ok(Math.abs(catalog.byId.AlphaCentauriB.ly - 4.344) < .001);
assert.ok(catalog.byId.SiriusAB.components.length === 2);
assert.ok(catalog.byId.SixtyOneCygniAB.components.length === 2);
console.log(`Nearby catalogue passed: ${catalog.stars.length} J2000 entries within ${catalog.radiusLy} ly`);

// All nearby cards in the main explorer must resolve, including the second
// component of Alpha Centauri. Direction vectors use the existing ICRS matrix.
require('../sky-catalog.js');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const scope={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../nearby-scene.js'),'utf8'),scope);
const {position,separation}=scope.window.NearbyScene;
const xyz=s=>position(s.ra,s.dec,s.ly);
for(const star of SkyCatalog.STARS.filter(s=>s.ly<=30)){
    const other=catalog.stars.find(row=>row.skyId===star.id);
    assert.equal(other?.hip,star.hip,'Missing or incorrect match for '+star.id);
    assert.ok(Math.abs(other.ly-star.ly)<.065,star.id+' distance mismatch between pages');
}
const centre=position(266.405,-28.936);
assert.ok(centre[0]>.99999&&Math.abs(centre[1])<.001&&Math.abs(centre[2])<.001);
for(const star of catalog.stars){
    assert.ok(Math.abs(Math.hypot(...xyz(star))-star.ly)<1e-7,star.id+' norm');
    assert.ok(catalog.sources[star.source]);
}
const nearest=catalog.byId.ProximaCentauri;
assert.equal(catalog.stars[0],nearest);
const pair=separation(xyz(nearest),xyz(catalog.byId.AlphaCentauriA));
assert.ok(pair>.18&&pair<.21,'Proxima to Alpha Cen AB');
console.log('Verified explorer cross-links and the Galactic coordinate projection');
