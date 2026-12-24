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

// Equal elapsed time must correspond to equal swept areas, not equal angles.
const position = require('node:vm').runInNewContext(source+'\nplanetPosition');
for(const [mass,speed] of [[1,1],[2,1],[1,1.3],[2,2],[1,2.5],[3,.5],[.5,1.001]]) {
    const [x0,y0]=position(mass,speed,0);
    assert(Math.abs(x0-1)<1e-7 && Math.abs(y0)<1e-7);
    for(const year of [.02,.1,.2,.4,.7,1]){
        const [x,y]=position(mass,speed,year);
        const r=Math.hypot(x,y),p=speed*speed/mass;
        assert(Math.abs(r+x*(p-1)-p)<1e-6,'focus at Sun');
        const dt=.00001,[x1,y1]=position(mass,speed,year+dt),[x2,y2]=position(mass,speed,year-dt);
        const areaRate=(x*(y1-y2)-y*(x1-x2))/(4*dt);
        assert(Math.abs(areaRate-Math.PI*speed)<.003,'angular momentum');
    }
}
const [x,y]=position(1,1,.25);
assert(Math.abs(x)<1e-6&&Math.abs(y-1)<1e-6);
console.log('Passed orbital animation position, time and angular momentum');
