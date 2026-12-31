// Expand the offline model in a worker. Positions are in model units,
// z is synthetic for every point. Bright objects retain stable identities
// and stay in the high-priority prefix at both motion budgets.
const {floor,round,min,max,sqrt}=Math;
const sq=t=>t*t,mix=(a,b,t)=>a+t*(b-a),smooth=t=>t*t*(3-2*t),clip=x=>min(1,max(0,x));
let seed=493101;
function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
function fog(bytes){
    // Tileable isotropic value noise. The renderer uses four phase offsets.
    const field=new Float32Array(64**3);
    let gain=1;
    for(const n of [4,9,19,38]){
        const g=new Float32Array(n**3);
        for(let k=0;k<g.length;k++)g[k]=random()+random()+random()-1.5;
        const base=Array.from({length:64},(_,k)=>floor(k*n/64));
        const next=base.map(v=>(v+1)%n);
        const w=base.map((v,k)=>smooth(k*n/64-v));
        // Separable trilinear interpolation. Expand each lattice row once
        // instead of recomputing the same x/y weights on all 64 z slices.
        // Preserve intermediate precision so the final fog bytes are stable.
        const rows=new Float64Array(n*n*64),slices=new Float64Array(n*4096);
        for(let row=0;row<n*n;row++)for(let x=0;x<64;x++){
            const a=row*n;
            rows[row*64+x]=mix(g[a+base[x]],g[a+next[x]],w[x]);
        }
        for(let z=0;z<n;z++)for(let y=0;y<64;y++){
            const a=(z*n+base[y])*64,b=(z*n+next[y])*64,t=w[y],d=(z*64+y)*64;
            for(let x=0;x<64;x++)slices[d+x]=mix(rows[a+x],rows[b+x],t);
        }
        for(let z=0;z<64;z++){
            const a=base[z]*4096,b=next[z]*4096,t=w[z],d=z*4096;
            for(let x=0;x<4096;x++)field[d+x]+=gain*mix(slices[a+x],slices[b+x],t);
        }
        gain*=.74;
    }
    let sum=0,variance=0;
    for(let i=0;i<field.length;i++)sum+=field[i];
    const avg=sum/field.length;
    for(let i=0;i<field.length;i++)variance+=sq(field[i]-avg);
    const std=sqrt(variance/field.length);
    for(let i=0;i<field.length;i++)bytes[i]=Math.round(255*clip(.5+.18*(field[i]-avg)/std));
}

// Bright, young associations are illustrative. Reuse a small part of
// the synthetic field, leaving every measured source untouched. Coordinates
// in this frame stay fixed under camera changes, LOD and quality switches.
function associations(x,y,series){
    const mag=Math.hypot(x,y),fx=-x/mag,fy=-y/mag;
    const cloud=series===2,smc=series===3;
    const groups=smc?
      [[-.31,.18,.09,.036],[-.17,-.21,.14,.052],[.08,.11,-.08,.041],[.25,-.12,.06,.033]]:
      cloud?
      [[.09,.025,.018,.019],[.18,-.136,.064,.064],[-.21,.18,-.043,.079],[.49,.22,.042,.106]]:
      [[-.045,-.087,.023,.047],[.14,.084,.039,.053],[.32,-.12,-.041,.069],[-.24,.092,.036,.056]];
    const bell=()=>random()+random()+random()-1.5;
    return i=>{
        // Keep the SMC's two star-forming anchors near the high-priority
        // prefix so they stay visible across motion and compact LODs.
        const [u,v,h,r]=groups[smc?(i%3===0?0:i%3===1?1:(i>>1)&3):
            cloud&&i%2?0:(i>>1)&3];
        const size=r*(.29+3.4*random()**3);
        const a=u+bell()*size,b=v+bell()*size,z=h+bell()*size*.82;
        return [x+a*fx+b*fy,y+a*fy-b*fx,z,.70+.26*random(),.59+.40*random()**2.6];
    };
}

// The file header gives the decoded byte length, even on hosts that
// compress the response or omit Content-Length.
function layout(v,series,high){
    if(v.getUint32(0)!==0x4e534b59||v.getUint32(4)!==0x30303031)throw Error('Unknown data format');
    const size=v.getUint32(8,true),illustration=v.getUint32(12,true),observed=v.getUint32(16,true);
    const start=64+size*size*4,all=illustration+observed;
    if(size!==(high?1536:768)||all<1||all>750000||v.getUint32(20,true)!==series)throw Error('Incomplete region');
    return {size,illustration,observed,start,all,bytes:start+all*8};
}
async function download(response,series,high){
    if(!response.body?.getReader)return response.arrayBuffer();
    const reader=response.body.getReader();
    let dst=new Uint8Array(64),offset=0,last=0;
    while(true){
        const {done,value}=await reader.read();
        if(done)break;
        let from=0;
        if(offset<64){
            from=min(value.length,64-offset);
            dst.set(value.subarray(0,from),offset);
            offset+=from;
            if(offset<64)continue;
            const header=dst;
            dst=new Uint8Array(layout(new DataView(header.buffer),series,high).bytes);
            dst.set(header);
        }
        if(offset+value.length-from>dst.length)throw Error('Oversized model');
        dst.set(value.subarray(from),offset);
        offset+=value.length-from;
        const now=performance.now();
        if(now-last>=350&&offset<dst.length){
            self.postMessage({received:offset,total:dst.length});
            last=now;
        }
    }
    if(offset!==dst.length||offset===64)throw Error('Incomplete region');
    return dst.buffer;
}
function decode(buffer,series,high,compact){
    const v=new DataView(buffer);
    const {size,illustration,observed,start,all,bytes:expected}=layout(v,series,high);
    if(buffer.byteLength!==expected)throw Error('Incomplete region');
    const cells=new Uint8Array(size*size*4+64**3);
    cells.set(new Uint8Array(buffer,64,size*size*4));
    fog(cells.subarray(size*size*4));
    const wanted=compact?min(152000,all):all;
    // The atlas stores a single byte each for colour and brightness.
    // Convert the 256 possible values once, not once for each star.
    const red=t=>1.-.64*smooth(clip((t-.54)/.54));
    const green=t=>.45+.49*smooth(clip((t-.08)/.47))-.22*smooth(clip((t-.62)/.39));
    const blue=t=>.169+.831*smooth(clip((t-.07)/.54));
    const levels=new Float64Array(256),r=new Float64Array(256),g=new Float64Array(256),b=new Float64Array(256);
    for(let i=0;i<256;i++){
        // Dim the HST field to keep its footprint from resembling an arm.
        levels[i]=255*(.003+.21*(i/255)**3.4);
        r[i]=red(i/255);g[i]=green(i/255);b[i]=blue(i/255);
    }
    const focus=[v.getFloat32(24,true),v.getFloat32(28,true)];
    const sample=associations(focus[0],focus[1],series);
    const members=Array.from({length:min(illustration,1024)},(_,i)=>sample(i));
    // Count brightness first. Write directly into the final GPU order,
    // so compact devices do not materialize hundreds of thousands of
    // points that would immediately be discarded.
    const bytes=new Uint8Array(buffer,start);
    const buckets=new Uint32Array(256);
    for(const star of members)buckets[round(255*star[4])]++;
    for(let j=members.length*8+7;j<bytes.length;j+=8)buckets[bytes[j]]++;
    let total=0;
    for(let k=255;k>=0;k--){
        const length=buckets[k];buckets[k]=total;total+=length;
    }
    const stars=new ArrayBuffer(wanted*16),pos=new Float32Array(stars),tint=new Uint8Array(stars);
    for(const [x,y,z,t,m] of members){
        const level=round(255*m),index=buckets[level]++;
        if(index>=wanted)continue;
        const q=4*index,j=16*index+12;
        pos[q]=x;pos[q+1]=y;pos[q+2]=z;
        tint[j]=round(255*.83*red(t));
        tint[j+1]=round(255*.83*green(t));
        tint[j+2]=round(255*.83*blue(t));
        tint[j+3]=level;
    }
    for(let i=members.length;i<all;i++){
        const t=bytes[i*8+6],level=bytes[i*8+7],index=buckets[level]++;
        if(index>=wanted)continue;
        const k=start+i*8,q=4*index,j=16*index+12;
        pos[q]=v.getInt16(k,true)/1600;
        pos[q+1]=v.getInt16(k+2,true)/1600;
        pos[q+2]=v.getInt16(k+4,true)/4800;
        const power=i>=illustration?levels[level]:255*(i>=214000?.18:.89);
        tint[j]=round(power*r[t]);
        tint[j+1]=round(power*g[t]);
        tint[j+2]=round(power*b[t]);
        tint[j+3]=level;
    }
    return {cells,stars,observed,illustration,size,focus,unit:v.getFloat32(32,true)};
}
self.onmessage=async({data})=>{
    try{
        const {url,series,high,compact}=data;
        let b;
        if(high){
            // HD is the only payload large enough to suffer a long radio
            // quiet interval. The shared transfer helper retries individual
            // chunks and keeps the worker's cancellation semantics intact.
            const {fetchHD}=await import('../../hd-transfer.js?v=2026123120');
            b=await fetchHD(url,{progress:(received,total)=>self.postMessage({received,total})});
        }else{
            const r=await fetch(url);
            if(!r.ok)throw Error('Model HTTP '+r.status);
            b=await download(r,series,high);
        }
        self.postMessage({decoding:true});
        const reply=decode(b,series,high,compact);
        self.postMessage({...reply,bytes:b.byteLength},[reply.cells.buffer,reply.stars]);
    }catch(e){self.postMessage({error:e.message})}
};
