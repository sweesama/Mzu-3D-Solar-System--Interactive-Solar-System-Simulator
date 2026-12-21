// Geometric horizon, airless; explanatory model for 1900–2100.
// Orbital elements: https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Coordinate system: https://aa.usno.navy.mil/faq/alt_az and /faq/GAST
(function(root,factory) {
    root.SkyHorizon=factory(root.SkyEphemeris);
})(globalThis,function(eph) {
    'use strict';
    const deg=Math.PI/180, obliquity=23.43928*deg;
    const minute=60000, step=15*minute;
    const names=['Mercury','Venus','Mars','Jupiter','Saturn'];
    function parseDate(value) {
        if(!/^\d{4}-\d\d-\d\d$/.test(value)) return null;
        const [y,m,d]=value.split('-').map(Number);
        if(y<1900 || y>2100) return null;
        const noon=Date.UTC(y,m-1,d,12);
        return new Date(noon).toISOString().slice(0,10)===value?noon:null;
    }
    function zoneClock(zone) {
        const format=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
        return instant=>{
            const v={};
            for(const part of format.formatToParts(instant)) if(part.type!=='literal') v[part.type]=Number(part.value);
            return Date.UTC(v.year,v.month-1,v.day,v.hour,v.minute,v.second);
        };
    }
    function dateInZone(zone,now=Date.now()) {
        return new Date(zoneClock(zone)(now)).toISOString().slice(0,10);
    }
    function utcForLocal(local,clock) {
        // Only convert noon endpoints. Step in UTC between them, so DST
        // transitions have 23 or 25 hours and no nonexistent local times.
        let guess=local;
        for(let i=0;i<4;i++) {
            const dt=local-clock(guess);
            if(!dt) return guess;
            guess+=dt;
        }
        return NaN;
    }
    function altAz(name,utc,city) {
        const jd=eph.julianDate(new Date(utc));
        const earth=eph.heliocentric('Earth',jd);
        const body=name==='Sun'?{x:0,y:0,z:0}:eph.heliocentric(name,jd);
        const x=body.x-earth.x, y=body.y-earth.y, z=body.z-earth.z;
        const ey=y*Math.cos(obliquity)-z*Math.sin(obliquity);
        const ez=y*Math.sin(obliquity)+z*Math.cos(obliquity);
        const ra0=Math.atan2(ey,x), dec0=Math.atan2(ez,Math.hypot(x,ey));
        // J2000 equatorial coordinates to the mean equator of date (IAU 1976).
        const t=(jd-2451545)/36525, s=t*deg/3600;
        const a=ra0+(2306.2181+0.30188*t+0.017998*t*t)*s;
        const b=(2004.3109-0.42665*t-0.041833*t*t)*s;
        const c=(2306.2181+1.09468*t+0.018203*t*t)*s;
        const north0=Math.sin(dec0), side=Math.cos(dec0)*Math.cos(a);
        const ra=c+Math.atan2(Math.cos(dec0)*Math.sin(a),side*Math.cos(b)-north0*Math.sin(b));
        const dec=Math.asin(side*Math.sin(b)+north0*Math.cos(b));
        const hour=((280.46061837+360.98564736629*(jd-2451545)+city.lon)%360)*deg-ra;
        const lat=city.lat*deg;
        const east=-Math.cos(dec)*Math.sin(hour);
        const north=Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(hour);
        const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour);
        return {alt:Math.atan2(up,Math.hypot(east,north))/deg,az:(Math.atan2(east,north)/deg+360)%360};
    }
    function plan(date,city) {
        const noon=parseDate(date);
        if(noon===null) return null;
        const clock=zoneClock(city.tz);
        const start=utcForLocal(noon,clock), end=utcForLocal(noon+86400000,clock);
        if(!Number.isFinite(start) || !Number.isFinite(end) || start>=end) return null;
        const samples=[];
        for(let utc=start;utc<end;utc+=step) {
            const sun=altAz('Sun',utc,city).alt;
            if(sun<=-6) samples.push(utc);
        }
        if(!samples.length) return {samples,rows:[]};
        const rows=names.map(name=>{
            let peak=null,best=null;
            for(const utc of samples){
                const {alt,az}=altAz(name,utc,city);
                if(!peak || alt>peak.alt) peak={utc,alt,az};
                if(alt>=10 && (!best || alt>best.alt) &&
                    eph.planetElongation(name,eph.julianDate(new Date(utc))).sep>=15) best={utc,alt,az};
            }
            const status=best?'visible':peak.alt<0?'below':peak.alt<10?'low':'glare';
            return {name,best,peak,status};
        });
        return {samples,rows};
    }
    return Object.freeze({altAz,dateInZone,plan,parseDate});
});
