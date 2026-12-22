'use strict';
// node scripts/build-g292.cjs path/to/3dmodels_testprint_g292.obj
// Chandra printable G292.0+1.8 surface. See models/remnants/credits.md.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');

const src=fs.readFileSync(process.argv[2]);
assert.equal(createHash('sha256').update(src).digest('hex'),'3b9d128254e148cfc50ec339f01526d929eb73173344c68b9b200792f81d37fc');
const verts=[],indices=[];
const min=[Infinity,Infinity,Infinity],max=min.map(()=>-Infinity);
for(const line of src.toString().split(/\r?\n/)){
    if(line.startsWith('v ')){
        const p=line.slice(2).split(/\s+/).map(Number);
        assert(p.length===3&&p.every(Number.isFinite));
        verts.push(p);
        p.forEach((v,i)=>{min[i]=Math.min(min[i],v);max[i]=Math.max(max[i],v)});
    }
    if(line.startsWith('f ')){
        const tri=line.slice(2).split(/\s+/).map(i=>Number(i.split('/')[0])-1);
        assert.equal(tri.length,3);
        indices.push(...tri);
    }
}
assert.equal(verts.length,61134);
assert.equal(indices.length,122304*3);
assert(indices.every(i=>Number.isInteger(i)&&i>=0&&i<verts.length));
const mid=min.map((v,i)=>(v+max[i])/2);
const radius=Math.max(...max.map((v,i)=>v-mid[i]));
const half=max.map((v,i)=>(v-mid[i])/radius);
const normals=verts.map(()=>[0,0,0]);
const adjacent=verts.map(()=>new Set());
for(let i=0;i<indices.length;i+=3){
    const tri=indices.slice(i,i+3),[a,b,c]=tri.map(index=>verts[index]);
    const [x,y,z]=b.map((v,k)=>v-a[k]),[s,t,u]=c.map((v,k)=>v-a[k]);
    const cross=[y*u-z*t,z*s-x*u,x*t-y*s];
    for(const j of tri){
        cross.forEach((v,k)=>normals[j][k]+=v);
        for(const k of tri)if(k!==j)adjacent[j].add(k);
    }
}
for(const n of normals){
    const len=Math.hypot(...n)||1;
    for(let i=0;i<3;i++)n[i]/=len;
}
// Ten-byte vertices: xyz signed normalized 16, normal signed normalized 8,
// and a measure of variation among adjacent normals to light real creases.
const bytes=Buffer.alloc(10*verts.length+indices.length*2);
let offset=0;
for(const [index,p] of verts.entries()){
    p.forEach((v,i)=>{bytes.writeInt16LE(Math.round(32767*(v-mid[i])/radius),offset);offset+=2});
    const n=normals[index];
    for(const v of n)bytes.writeInt8(Math.round(127*v),offset++);
    let variation=0;
    for(const j of adjacent[index]){
        const m=normals[j];
        variation+=1-(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]);
    }
    bytes[offset++]=Math.round(255*Math.sqrt(Math.max(0,Math.min(1,variation/(adjacent[index].size||1)))));
}
for(const i of indices){bytes.writeUInt16LE(i,offset);offset+=2}
const meta={kind:'mesh',vertices:verts.length,indices:indices.length,half};
const out=gzipSync(Buffer.concat([Buffer.from(JSON.stringify(meta)+'\n'),bytes]),{level:9});
const folder=path.resolve(__dirname,'../models/remnants');
fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(path.join(folder,'G292.bin'),out);
console.log(meta,out.length,'bytes');
