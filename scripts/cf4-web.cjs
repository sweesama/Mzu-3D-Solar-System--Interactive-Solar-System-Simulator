// Group-level proximity graph derived from the packed CF4 sample. No network access.
// Use the member nearest the mean sightline to anchor each edge to a visible point.
const assert=require('node:assert/strict');
function representatives(sample,buf){
    const members=new Map();
    sample.forEach(({group},i)=>{
        const ra=buf.readUInt16LE(i*9)*2*Math.PI/65535;
        const dec=(buf.readUInt16LE(i*9+2)/65535-.5)*Math.PI;
        const dir=[Math.cos(ra)*Math.cos(dec),Math.sin(ra)*Math.cos(dec),Math.sin(dec)];
        if(!members.has(group))members.set(group,[]);
        members.get(group).push({dir,i});
    });
    return Array.from(members.values(),items=>{
        const center=[0,0,0];
        for(const {dir} of items)for(let j=0;j<3;j++)center[j]+=dir[j];
        const score=({dir})=>center.reduce((a,v,j)=>a+v*dir[j],0);
        return items.reduce((a,b)=>score(a)>=score(b)?a:b);
    });
}
// Kruskal on all pairs no farther apart than limit. Searching 27 neighbouring
// cells is exact here because the grid spacing equals the linking length.
function forest(nodes,buf,mode,limit,minNodes){
    const cells=new Map(),edges=[];
    const root=new Map(),sizes=new Map();
    function find(u){
        if(root.get(u)!==u)root.set(u,find(root.get(u)));
        return root.get(u);
    }
    for(const {dir,i} of nodes){
        const radius=mode?buf.readUInt16LE(i*9+6)/74.6:buf.readUInt16LE(i*9+4)/100;
        const p=dir.map(x=>x*radius),[a,b,c]=p.map(x=>Math.floor(x/limit));
        for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++)for(let z=c-1;z<=c+1;z++){
            const near=cells.get([x,y,z].join());
            if(!near)continue;
            for(const [j,q] of near){
                const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
                if(d<=limit**2)edges.push({i,j,d});
            }
        }
        const key=[a,b,c].join();
        if(!cells.has(key))cells.set(key,[]);
        cells.get(key).push([i,p]);root.set(i,i);sizes.set(i,1);
    }
    const tree=[];
    for(const e of edges.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j)){
        let a=find(e.i),b=find(e.j);
        if(a===b)continue;
        if(sizes.get(a)<sizes.get(b))[a,b]=[b,a];
        root.set(b,a);sizes.set(a,sizes.get(a)+sizes.get(b));tree.push(e);
    }
    const kept=tree.filter(e=>sizes.get(find(e.i))>=minNodes);
    const counts=[...new Set(kept.map(e=>find(e.i)))].map(i=>sizes.get(i));
    assert.equal(counts.reduce((a,b)=>a+b-1,0),kept.length);
    console.log({mode,limit,components:counts.length,largest:Math.max(...counts),edges:kept.length});
    return kept;
}
module.exports=function packWeb(sample,buf){
    const nodes=representatives(sample,buf);assert.equal(nodes.length,13340);
    const sets=[0,1].map(mode=>forest(nodes,buf,mode,5,8));
    const out=Buffer.alloc(4+4*(sets[0].length+sets[1].length));
    let offset=4;
    sets.forEach((set,mode)=>{
        out.writeUInt16LE(set.length,mode*2);
        for(const {i,j} of set){
            assert(i!==j&&sample[i].group!==sample[j].group);
            out.writeUInt16LE(i,offset);out.writeUInt16LE(j,offset+2);offset+=4;
        }
    });
    return out;
};