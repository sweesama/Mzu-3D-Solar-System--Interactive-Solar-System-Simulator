'use strict';
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require.resolve('../classroom-orbit.js'),'utf8');
const orbit = require('node:vm').runInNewContext(source+'\nclassroomOrbit');
const close = (a,b) => assert(Math.abs(a-b) < 1e-9, a+' vs '+b);
for(const m of [.5,1,1.5,2,2.5,3]) {
    const circle=orbit(m,Math.sqrt(m));
    close(circle.near,1); close(circle.far,1);
    for(const [x,y] of circle.points) close(Math.hypot(x,y),1);
    for(let i=50;i<=250;i+=5) {
        const v=i/100;
        const path=orbit(m,v);
        close(path.points[0][0],1);
        close(path.points[0][1],0);
        // Compare to the energy integral with mu=m and r0=1.
        const energy=v*v/2-m;
        assert.equal(path.open,energy>=0);
        if (path.open) assert.equal(path.far,Infinity);
        else close(path.near+path.far,-m/energy);
        for (const point of path.points) {
            if (!point) continue;
            const [x,y]=point, r=Math.hypot(x,y);
            assert(Number.isFinite(r) && r<=8);
            assert(path.near<=r+1e-9 && path.far>=r-1e-9);
        }
    }
}
close(orbit(2,1).near,1/3);
assert(orbit(2,2).open);
assert(!orbit(2,1.99).open);
console.log('Passed classroom orbit energy, circular limits, apsides and escape threshold');
