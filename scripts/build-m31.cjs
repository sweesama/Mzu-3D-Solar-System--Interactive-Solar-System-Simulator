// Wainer et al. (2026), PHAST II, ApJ 1006, 195, Table 1. CC BY 4.0.
// https://content.cld.iop.org/journals/0004-637X/1006/2/195/revision1/apjae6db9t1_mrt.txt
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const input=fs.readFileSync(process.argv[2]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(input),'1ce8e865b77dfd2f1a0451f55ea2c3b5bc337e274de908e056b767ae40dd28c5');
const rows=input.toString().trim().split(/\r?\n/).slice(98);
assert.equal(rows.length,6167);
const bytes=Buffer.alloc(16*rows.length),ids=new Set(),pixels=new Set();
const a=9.8775494,b=40.4272275,dx=1.060347/110,dy=.8530184/117;
const coords=[],rad=Math.PI/180;
let total=0,zero=0,err=0;
for(const [n,row] of rows.entries()){
    const [id,ra,dec,left,,,top]=row.trim().split(/\s+/).map(Number);
    const i=Math.round((left-a)/dx),j=Math.round((dec-b)/dy);
    assert(i>=0&&i<111&&j>=0&&j<118);
    const [sfr,plus,minus]=row.slice(742,771).trim().split(/\s+/).map(Number);
    assert(sfr>=0&&plus>=0&&minus>=0&&sfr<.001);
    const values=row.trim().split(/\s+/).map(Number);
    for(let k=0;k<4;k++){
        err=Math.max(err,Math.abs(values[1+k*2]-(a+(i+1-k%2)*dx)),Math.abs(values[2+k*2]-(b+(j+(k>>1))*dy)));
    }
    ids.add(id);pixels.add(j*111+i);
    bytes.writeUInt16LE(id,n*16);bytes[n*16+2]=i;bytes[n*16+3]=j;
    [sfr,plus,minus].forEach((v,k)=>bytes.writeFloatLE(v*1e6,n*16+4+4*k));
    total+=sfr;if(sfr===0)zero++;
    const u=((ra+left)/2-10.6847)*rad*785*Math.cos(41.26875*rad),v=((dec+top)/2-41.26875)*rad*785;
    const x=u*Math.sin(38*rad)+v*Math.cos(38*rad),y=(v*Math.sin(38*rad)-u*Math.cos(38*rad))/Math.cos(77*rad);
    coords.push({id,x,y,r:Math.hypot(x,y),sfr});
}
assert(err<.0000003);assert.equal(ids.size,rows.length);assert.equal(pixels.size,rows.length);
const dest=path.resolve(__dirname,'../models/galaxy/phast.bin');
if(process.argv[3]==='--write')fs.writeFileSync(dest,bytes);
assert.deepEqual(bytes,fs.readFileSync(dest));
console.log({sha256:sha(bytes),count:ids.size,total,zero,err,brightest:coords.sort((a,b)=>b.sfr-a.sfr)[0],
    extents:['x','y','r'].map(k=>[Math.min(...coords.map(p=>p[k])),Math.max(...coords.map(p=>p[k]))])});