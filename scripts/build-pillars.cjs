'use strict';
// Convert the NASA/STScI base-free positions mesh to a compact distance field.
// Usage: node scripts/build-pillars.cjs "path/to/Pillars of Creation (positions).stl"
// See textures/observations/credits.md for source, authors and limitations.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const stl=fs.readFileSync(process.argv[2]);
const triangles=stl.readUInt32LE(80);
assert.equal(triangles,737170,'Expected the STScI positions mesh');
assert.equal(stl.length,84+triangles*50);
const W=176,H=328,D=200,S=W*H,N=S*D;
const voxels=new Uint8Array(N);
// Uniform scale and translation only. Preserve the relative locations of
// the four parts. The field cuts across their lower tails below the frame.
const f=offset=>stl.readFloatLE(offset)*1.74;
// X scan converter, two cells per model unit. Use a common crop and
// leave room around the columns for the fading edge of the gas.
for(let i=96;i<stl.length;i+=50){
    const ax=f(i),ay=f(i+4),az=f(i+8);
    const bx=f(i+12)-ax,by=f(i+16)-ay,bz=f(i+20)-az;
    const cx=f(i+24)-ax,cy=f(i+28)-ay,cz=f(i+32)-az;
    const det=by*cz-bz*cy;
    if(Math.abs(det)<1e-10)continue;
    const y0=Math.max(0,Math.ceil((ay+30+Math.min(0,by,cy)+82)*2-.5));
    const y1=Math.min(H-1,Math.floor((ay+30+Math.max(0,by,cy)+82)*2-.5));
    const z0=Math.max(12,Math.ceil((az+25+Math.min(0,bz,cz)-12)*2-.5));
    const z1=Math.min(D-1,Math.floor((az+25+Math.max(0,bz,cz)-12)*2-.5));
    for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){
        const dy=(y+.5)*.5-82-ay-30,dz=(z+.5)*.5+12-az-25;
        const u=(dy*cz-dz*cy)/det,v=(dz*by-dy*bz)/det;
        if(u<0||v<0||u+v>1)continue;
        const x=Math.ceil((ax+bx*u+cx*v+42)*2-.5);
        assert(x>0&&x<W-1,'mesh exceeded grid');
        voxels[z*S+y*W+x]^=1;
    }
}
let filled=0;
for(let i=0;i<N;i+=W){
    let inside=0;
    for(let x=0;x<W;x++){
        inside^=voxels[i+x];
        voxels[i+x]=inside;filled+=inside;
    }
    assert.equal(inside,0,'open scan line at '+i);
}
assert(filled>150000&&filled<2000000,'unexpected occupied volume');
// Separable truncated Euclidean distance transform. Work on both sides
// of the boundary so rays can sample the interior as well as the shell.
const field=new Uint8Array(N);
const dist=new Uint16Array(N);
const row=new Uint16Array(H);
function sweep(start,step,count){
    for(let j=0;j<count;j++)row[j]=dist[start+j*step];
    for(let j=0;j<count;j++){
        let d=row[j];
        for(let k=1;k*k<d;k++){
            if(k<=j)d=Math.min(d,row[j-k]+k*k);
            if(j+k<count)d=Math.min(d,row[j+k]+k*k);
        }
        dist[start+j*step]=d;
    }
}
for(const target of [0,1]){
    for(let i=0;i<N;i++)dist[i]=voxels[i]===target?0:256;
    for(let i=0;i<N;i+=W)sweep(i,1,W);
    for(let z=0;z<D;z++)for(let x=0;x<W;x++)sweep(z*S+x,W,H);
    for(let i=0;i<S;i++)sweep(i,S,D);
    for(let i=0;i<N;i++){
        if(!dist[i])continue;
        field[i]=Math.round(128+(target?1:-1)*8*(Math.sqrt(dist[i])-.5));
    }
}
const file=gzipSync(field,{level:9});
fs.writeFileSync(path.resolve(__dirname,'../textures/nurseries/pillars-volume.bin'),file);
console.log({triangles,filled,bytes:file.length});