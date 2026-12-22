'use strict';
// Independent reconstruction of the [O III] emission in 1E 0102.2-7219.
// Inputs, coordinate conventions, assumptions and attribution in models/remnants/credits.md.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const source=process.argv[2];
assert(source,'Pass ESO MUSE-DEEP ADP.2017-06-19T13:08:47.981 or its first 119 MiB');
const src=Buffer.alloc(119*1024*1024);
const file=fs.openSync(source,'r');
const length=fs.readSync(file,src,0,src.length,0);
fs.closeSync(file);
assert.equal(length,src.length);

function header(at){
    const cards={};
    while(at+80<=src.length){
        const line=src.toString('ascii',at,at+80);
        at+=80;
        const name=line.slice(0,8).trim();
        if(name==='END')return {cards,end:Math.ceil(at/2880)*2880};
        if(line[8]!=='=')continue;
        const val=line.slice(10).split('/')[0].trim();
        cards[name]=val.startsWith("'")?val.split("'")[1].trim():Number(val);
    }
    throw Error('Missing FITS END');
}
const main=header(0),{cards:c,end}=header(main.end);
assert.equal(main.cards.PROG_ID,'297.D-5058(A)');
assert.equal(main.cards.OBJECT,'1E0102');
assert.equal(main.cards.SPECSYS,'BARYCENT');
assert.equal(c.EXTNAME,'DATA');
assert.deepEqual([c.BITPIX,c.NAXIS1,c.NAXIS2,c.NAXIS3],[-32,323,326,3681]);
assert.deepEqual([c.CTYPE3,c.CUNIT3,c.CRPIX3,c.CD3_3],['AWAV','Angstrom',1,1.25]);
assert.equal(c.CRVAL3,4749.8232421875);
assert(Math.abs(c.CD2_2*3600-.2)<1e-6&&c.CD1_1===-c.CD2_2);
const count=288,plane=c.NAXIS1*c.NAXIS2;
assert(end+count*plane*4<=src.length);
const lambda=i=>c.CRVAL3+i*c.CD3_3;
const pixel=(x,y,i)=>src.readFloatBE(end+4*(x+c.NAXIS1*y+plane*i));
const median=a=>{a.sort((a,b)=>a-b);return a[a.length>>1]};
const cx=Math.round(c.CRPIX1-1),cy=Math.round(c.CRPIX2-1);
const background=new Float64Array(count);
// Robust sky spectrum outside the remnant. Estimate the local velocity
// origin from both narrow foreground/background peaks, not from the CCO.
for(let i=118;i<count;i++){
    const a=[];
    for(let y=14;y<c.NAXIS2-14;y+=2)for(let x=14;x<c.NAXIS1-14;x+=2){
        if(Math.hypot(x-cx,y-cy)<124)continue;
        const f=pixel(x,y,i);
        if(Number.isFinite(f))a.push(f);
    }
    assert(a.length>2000);background[i]=median(a);
}
function centroid(k){
    const base=(background[k-5]+background[k+5])*.5;
    let flux=0,sum=0;
    for(let i=k-3;i<=k+3;i++){
        const value=Math.max(0,background[i]-base);
        sum+=lambda(i)*value;flux+=value;
    }
    assert(flux>500);
    return sum/flux;
}
const systemic=centroid(208),secondary=centroid(169);
const ratio=5006.84/4958.91;
assert(Math.abs(systemic-secondary*ratio)<.3);
assert(systemic>5009&&systemic<5010);
const w=256,h=256,d=112,first=152;
const dims=[w,h,d],slice=w*h;
const field=new Float32Array(slice*d);
const residual=new Float64Array(count);
const continuum=(x,y,k)=>{
    const values=[];
    for(let i=k;i<k+10;i++){
        const v=pixel(x,y,i)-background[i];
        if(Number.isFinite(v))values.push(v);
    }
    return values.length>=7?median(values):NaN;
};
const contaminated=l=>Math.abs(l-systemic)<3.3||Math.abs(l-secondary)<3.3;
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=x+cx-w/2,b=y+cy-h/2;
    const blue=continuum(a,b,120),red=continuum(a,b,278);
    if(!Number.isFinite(blue+red)||Math.max(blue,red)>520)continue;
    // Continuum from two sidebands. Estimate contamination from the weaker
    // 4959 line at the same velocity using an optically thin ratio of 2.98.
    for(let i=count-1;i>=first;i--){
        const l=lambda(i),continuum=blue+(red-blue)*(i-124.5)/158;
        const signal=pixel(a,b,i)-background[i]-continuum;
        const twin=(l*ratio-c.CRVAL3)/c.CD3_3,j=Math.floor(twin),t=twin-j;
        const contamination=j+1<count?Math.max(0,residual[j]*(1-t)+residual[j+1]*t)/2.98:0;
        residual[i]=Number.isFinite(signal)&&!contaminated(l)?signal-contamination:0;
        // Near (+Z) is blue-shifted. North is up and east is left.
        if(i<first+d)field[x+w*y+slice*(first+d-1-i)]=residual[i];
    }
}
// Smooth only within each image plane. Do not bridge masked wavelengths.
const tmp=new Float32Array(field.length);
for(const stride of [1,w]){
    for(let i=stride;i<field.length-stride;i++){
        if(stride===1?(i%w===0||i%w===w-1):(i%slice<w||i%slice>=slice-w))continue;
        tmp[i]=(field[i-stride]+2*field[i]+field[i+stride])*.25;
    }
    field.set(tmp);tmp.fill(0);
}
const floor=115,cap=6800;
const bytes=Buffer.alloc(field.length);
const occupancy=new Array(d).fill(0);
let peak=0;
for(let i=0;i<field.length;i++){
    if(field[i]<=floor)continue;
    bytes[i]=Math.round(1+254*Math.min(1,Math.log(field[i]/floor)/Math.log(cap/floor)));
    occupancy[Math.floor(i/slice)]++;
    peak=Math.max(peak,field[i]);
}
const masked=occupancy.flatMap((_,z)=>contaminated(lambda(first+d-1-z))?[z]:[]);
assert(masked.every(i=>occupancy[i]===0));
assert(peak>3000&&peak<30000);
for(const side of [occupancy.slice(0,d/2),occupancy.slice(d/2)]){
    const total=side.reduce((a,b)=>a+b);
    assert(total>3000&&total<slice*d/5);
}
// Sky size from a 62 kpc distance. Approximate ballistic depth from
// Doppler velocity times 2050 years. The radial origin is not a distance.
const pcXY=62000*c.CD2_2*Math.PI/180;
const pcZ=299792.458*c.CD3_3/systemic*2050*31557600/3.08567758149e13;
const size=[w*pcXY,h*pcXY,d*pcZ];
const scale=Math.max(...size)/2;
const meta={kind:'oxygen',dims,half:size.map(v=>v/(2*scale)),scale,masked,
    first,systemic,secondary,pcZ,pcXY,floor,cap,zero:(first+d-.5-(systemic-c.CRVAL3)/c.CD3_3)*pcZ};
const dest=path.resolve(__dirname,'../models/remnants');
fs.mkdirSync(dest,{recursive:true});
const packed=gzipSync(Buffer.concat([Buffer.from(JSON.stringify(meta)+'\n'),bytes]),{level:9});
fs.writeFileSync(path.join(dest,'E0102.bin'),packed);
fs.writeFileSync(path.join(dest,'MUSE-headers.bin'),src.subarray(0,end));
console.log(meta,peak,'peak',packed.length,'bytes',occupancy.filter((_,i)=>i%8===0));
