// Reproduce the independent-direction, group-distance display sample.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
// R. B. Tully et al. 2023, ApJ 944, 94, CC BY 4.0.
// See models/galaxy/README.md for publisher URLs, transformations and limitations.
const path=require('node:path');
const expected=["a42eba650c70ccb9e2624c4d8287ca54a637ce018870eb289f648325b20191ed","c490c9435b1c1235233fcd6357bbdfccac005ff0e110b3ad9ebb8efcfdf6948c"];
const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const read=i=>{
 const bytes=fs.readFileSync(process.argv[i]);
 assert.equal(sha(bytes),expected[i-2],'Unexpected publisher file for Table '+i);
 return bytes.toString('utf8').split(/\r?\n/).filter(r=>/^\s*\d+$/.test(r.slice(0,7)));
};
const t2=read(2),t3=read(3),map=new Map(),pgc=new Set(),sample=[];
assert.equal(t2.length,55877);assert.equal(t3.length,38053);
for(const r of t3){
 const id=+r.slice(0,7),d=10**((+r.slice(8,14)-25)/5),v=+r.slice(28,33),sig=+r.slice(22,27);
 assert(!map.has(id));map.set(id,{id,d,v,sig,n:0})
}
let unmatched=0;const selected=new Set();
for(const r of t2){
 const id=+r.slice(0,7),group=+r.slice(8,15),g=map.get(group);
 if(!g){unmatched++;continue}
 if(g.d<22||g.d>180||g.v<1000||g.v>16000||g.sig<=0||g.sig>.6)continue;
 const ra=+r.slice(137,145),dec=+r.slice(146,154);
 if(pgc.has(id))throw Error('duplicate PGC '+id);
 assert(ra>=0&&ra<360&&dec>=-90&&dec<=90);
 pgc.add(id);selected.add(group);g.n++;
 sample.push({id,group,ra,dec});
}
const markers=[44715,12429,43296,31478].map(group=>{
 const g=map.get(group),p=sample.find(p=>p.id===group&&p.group===group);
 assert(p);return {...g,ra:p.ra,dec:p.dec}
});
const buf=Buffer.alloc(sample.length*9);let i=0;
for(const {ra,dec,group} of sample){
 const g=map.get(group);
 for(const n of [ra/360*65535,(dec+90)/180*65535,g.d*100,g.v]){buf.writeUInt16LE(Math.round(n),i);i+=2}
 buf[i++]=Math.min(g.n,255);
}

assert.equal(unmatched,13);
assert.equal(selected.size,13340);
assert.equal(sample.length,20918);
assert.equal(sha(buf),'cc0d065c03e280f0143744e65033c3843c78c697a40cc929414f94f3179a5a99');
const file=path.resolve(__dirname,'../models/galaxy/cf4.bin');
if(process.argv[4]==='--write')fs.writeFileSync(file,buf);
assert.deepEqual(fs.readFileSync(file),buf);
console.log({galaxies:sample.length,groups:selected.size,unmatched,markers,sha256:sha(buf)});
const web=require('./cf4-web.cjs')(sample,buf);
const webPath=path.resolve(__dirname,'../models/galaxy/cf4-web.bin');
if(process.argv[4]==='--write')fs.writeFileSync(webPath,web);
assert.deepEqual(fs.readFileSync(webPath),web);
console.log({webBytes:web.length,webSha:sha(web)});
