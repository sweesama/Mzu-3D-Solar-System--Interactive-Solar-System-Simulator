import {locate,scale} from './m31-model.js?v=2026123023';
import {clamp} from './camera.js?v=2026122721';

// Values in solar masses per Myr include the published asymmetric errors.
// No values are inferred in missing cells. Each grid ID keeps its position.
export async function read(signal){
    const url=new URL('./phast.bin?v=2026123023',import.meta.url);
    const r=await fetch(url,{signal,cache:'no-cache'});
    if(!r.ok)throw Error('PHAST '+r.status);
    const data=await r.arrayBuffer();
    if(data.byteLength!==6167*16)throw Error('Incomplete PHAST data');
    if(globalThis.crypto?.subtle){
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
        if(Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('')!=='72860b485f0846ef90903696ba8f28e9d36676c1ab15b96a86728a64e0d4641e')throw Error('PHAST version');
    }
    const v=new DataView(data),rows=[],cells=new Map();
    for(let n=0;n<data.byteLength;n+=16){
        const i=v.getUint8(n+2),j=v.getUint8(n+3);
        const row={id:v.getUint16(n,true),i,j,at:locate(i+.5,j+.5),rate:v.getFloat32(n+4,true),
            high:v.getFloat32(n+8,true),low:v.getFloat32(n+12,true)};
        rows.push(row);cells.set(j*111+i,row);
    }
    // This is an analytical chart. Its colours are not telescope colours.
    const chart=document.createElement('canvas');chart.width=111;chart.height=118;
    const ctx=chart.getContext('2d');
    const palette=[[17,35,65],[35,93,137],[64,172,197],[248,206,135],[255,252,229]];
    for(const row of rows){
        const u=clamp(Math.asinh(row.rate/10)/Math.asinh(86.06),0,1)*4;
        const a=Math.min(3,Math.floor(u));
        const rgb=palette[a].map((v,k)=>Math.round(v+(palette[a+1][k]-v)*(u-a)));
        ctx.fillStyle='rgb('+rgb.join(',')+')';ctx.fillRect(row.i,row.j,1,1);
    }
    let inverse;
    return {
        rows,
        pick(x,y){
            if(!inverse)return;
            const p=inverse.transformPoint({x,y});
            if(p.x>=0&&p.x<111&&p.y>=0&&p.y<118)return cells.get(Math.floor(p.y)*111+Math.floor(p.x));
        },
        plane(w,h,ctx,current){
            // With the sightline normal to the midplane, every grid corner
            // projects by the same affine map as the model's focal plane.
            const compact=w<800;
            const span=compact?48:43;
            const target=[-5.7,-4.8,0],k=Math.min(w,h)/span;
            const ox=w*(compact?.5:.44),oy=h*(compact?.425:.477);
            const pos=(i,j)=>{
                const [x,y]=locate(i,j);
                return [ox-(x-target[0])*k,oy-(y-target[1])*k];
            };
            const [x,y]=pos(0,0),[a,b]=pos(1,0),[c,d]=pos(0,1);
            const matrix=new DOMMatrix([a-x,b-y,c-x,d-y,x,y]);
            inverse=matrix.inverse();
            ctx.save();ctx.transform(a-x,b-y,c-x,d-y,x,y);
            ctx.imageSmoothingEnabled=false;ctx.globalAlpha=.94;
            ctx.drawImage(chart,0,0);ctx.restore();
            const [xx,yy]=pos(current.i+.5,current.j+.5);
            ctx.beginPath();ctx.arc(xx,yy,9,0,2*Math.PI);
            ctx.strokeStyle='#04080c';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#ffdd9e';ctx.lineWidth=2;ctx.stroke();
            return {span:span/scale,target:target.map(v=>v/scale),az:-90,el:-90,angle:24,exposure:.49,
                offset:[2*ox/w-1,1-2*oy/h],viewportWidth:w,viewportHeight:h};
        }
    };
}