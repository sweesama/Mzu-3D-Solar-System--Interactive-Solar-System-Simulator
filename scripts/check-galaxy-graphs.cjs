// Offline invariants for the optional CF4 overlay. Check both sets against
// actual, packed galaxy positions, independent of the build-time spatial grid.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const dir=path.resolve(__dirname,'../models/galaxy');
function read(name,hash){
    const bytes=fs.readFileSync(path.join(dir,name));
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),hash,name);
    return bytes;
}
const sample=read('cf4.bin','cc0d065c03e280f0143744e65033c3843c78c697a40cc929414f94f3179a5a99');
const graph=read('cf4-web.bin','f571f4a91a5cc948a29968fffae7c0c0ff9537377b7a46e82ca33c744f5157e7');
const chart=read('phast.bin','72860b485f0846ef90903696ba8f28e9d36676c1ab15b96a86728a64e0d4641e');
assert.equal(sample.length,20918*9);
assert.equal(chart.length,6167*16);
function row(i,mode){
    const off=i*9;
    assert(off+9<=sample.length);
    const get=k=>sample.readUInt16LE(off+k);
    return {ra:get(0)*Math.PI*2/65535,dec:(get(2)/65535-.5)*Math.PI,
        r:mode?get(6)/74.6:get(4)/100};
}
let pos=4;
for(const mode of [0,1]){
    const n=graph.readUInt16LE(mode*2);
    const adjacent=new Map();
    for(let j=0;j<n;j++,pos+=4){
        const i=graph.readUInt16LE(pos),k=graph.readUInt16LE(pos+2);
        const a=row(i,mode),b=row(k,mode);
        const cos=Math.sin(a.dec)*Math.sin(b.dec)+Math.cos(a.dec)*Math.cos(b.dec)*Math.cos(a.ra-b.ra);
        assert(i!==k&&a.r*a.r+b.r*b.r-2*a.r*b.r*cos<=25.000001,'Invalid CF4 edge');
        for(const [u,v] of [[i,k],[k,i]]){
            if(!adjacent.has(u))adjacent.set(u,[]);
            adjacent.get(u).push(v);
        }
    }
    const visited=new Set();
    let parts=0;
    for(const id of adjacent.keys()){
        if(visited.has(id))continue;
        const stack=[id],before=visited.size;
        while(stack.length){
            const i=stack.pop();
            if(visited.has(i))continue;
            visited.add(i);
            for(const k of adjacent.get(i))stack.push(k);
        }
        assert(visited.size-before>=8,'Short component');
        parts++;
    }
    assert.equal(n,visited.size-parts,'Cycle or duplicate in forest');
    assert.equal(parts,[104,151][mode]);
}
assert.equal(pos,graph.length);
console.log('Verified CF4 graphs, 3D separations, component sizes and PHAST integrity.');