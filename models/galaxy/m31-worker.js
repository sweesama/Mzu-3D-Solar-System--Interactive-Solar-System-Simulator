// An authored volume in disk coordinates. 1 unit = 1.5 kpc.
// The PHAST measurement layer stays independent of this illustration.
import {sampleDisk} from './stars.js?v=2026123023';

const side=1024,scale=1.5;
const {sin,cos,sqrt,exp,log,abs,floor,min,max}=Math;
const sq=t=>t*t;
const clip=x=>min(1,max(0,x));
const smooth=t=>t*t*(3-2*t);
const bell=x=>abs(x)>3.5?0:exp(-x*x);
const mix=(a,b,t)=>a+(b-a)*t;
let state=0x5ea31b9;
function random(){
    state^=state<<13;state^=state>>>17;state^=state<<5;
    return (state>>>0)/4294967296;
}
const lattice=Float32Array.from({length:256*256},()=>random()+random()+random()-1.5);
function noise(x,y){
    const a=floor(x),b=floor(y),u=smooth(x-a),v=smooth(y-b);
    const i=a&255,j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256;
    return mix(mix(lattice[i+k],lattice[j+k],u),mix(lattice[i+l],lattice[j+l],u),v);
}
function fog(bytes){
    // Tileable isotropic value noise. The renderer uses four phase offsets.
    const field=new Float32Array(64**3);
    let gain=1;
    for(const n of [4,9,19,38]){
        const g=Float32Array.from({length:n**3},()=>random()+random()+random()-1.5);
        const base=Array.from({length:64},(_,k)=>floor(k*n/64));
        const next=base.map(v=>(v+1)%n);
        const w=base.map((v,k)=>smooth(k*n/64-v));
        let i=0;
        for(let z=0;z<64;z++)for(let y=0;y<64;y++){
            const a=base[z]*n*n+base[y]*n,b=base[z]*n*n+next[y]*n;
            const c=next[z]*n*n+base[y]*n,d=next[z]*n*n+next[y]*n;
            for(let x=0;x<64;x++){
                const j=base[x],k=next[x],u=w[x];
                const low=mix(mix(g[a+j],g[a+k],u),mix(g[b+j],g[b+k],u),w[y]);
                const high=mix(mix(g[c+j],g[c+k],u),mix(g[d+j],g[d+k],u),w[y]);
                field[i++]+=gain*mix(low,high,w[z]);
            }
        }
        gain*=.74;
    }
    const avg=field.reduce((a,b)=>a+b,0)/field.length;
    const std=sqrt(field.reduce((a,b)=>a+sq(b-avg),0)/field.length);
    for(let i=0;i<field.length;i++)bytes[4*side*side+i]=Math.round(255*clip(.5+.18*(field[i]-avg)/std));
}
function atlas(bytes){
    let k=0;
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
        const x=((i+.5)/side-.5)*38.4*scale,y=((j+.5)/side-.5)*38.4*scale;
        const r=sqrt(x*x+y*y);
        if(r>27.1){k+=4;continue}
        const a=Math.atan2(y,x),cs=x/r,sn=y/r;
        const n=noise(x*.44,y*.44),f=noise(x*1.39,y*1.39),h=noise(x*6.7,y*6.7);
        const o=noise(x*.21+36,y*.21);
        const warp=.37*n+.16*f+.053*h+.14*sin(a*5+.4*r);
        // Two broken, offset ridges and a pair of tight logarithmic arms.
        // Radii and pitch follow Kirk et al. (2015), Table 3, i=77 deg.
        // Azimuthal phase, widths, clumpiness and displacements are illustrative.
        const d=r+.64*cs-.49*sn-10.3+warp+.25*o;
        const e=r+.34*cs+.57*sn-15.5+warp-.56*o;
        const branch=r*(log(max(.15,r)/6.6)/.1566-a-.75)/Math.PI;
        const arm=(branch/r-Math.round(branch/r))*Math.PI*r*.1566+warp;
        const split=bell((d-.92-.44*n)/.31)*bell((a+2.76)/.54);
        const az=clip(.67+.57*o+.34*n+.16*sin(a*7));
        const arc=bell(d/.81)*(.46+.79*az)+.57*split;
        const rim=bell(e/.93)*(.23+.74*az);
        const s=bell(arm/.59)*(.23+.57*az)*smooth(clip((r-2.3)/3.2));
        const body=arc+.70*rim+.82*s;
        const gate=smooth(clip((26.7-r)/6.9)),inner=smooth(clip((r-1.1)/4));
        // Long thin fibres in tangent coordinates advected with the lanes.
        const sweep=noise(x*.98+cs*4.6*warp,y*.98+sn*4.6*warp);
        const ridge=noise(x*1.64+cs*(r*3.6+1.4*n),y*1.64+sn*(r*3.6+1.4*n));
        const dustPeak=bell((d+.55)/.25)+.76*bell((e+.33)/.28)+.36*bell((arm+.38)/.208);
        const lace=bell((ridge+.37*sweep-.25*h)/.18);
        const stream=clip(.52+.36*f+.31*o+.24*n);
        const shadow=(.33*body+.88*dustPeak+.28*lace*body+.023)*exp(.81*sweep+.7*ridge+.33*h);
        const old=max(.01,(.29+.08*o+.043*f+.31*body)*(.93+.17*n-.23*lace));
        const forming=(.009+.37*body+.09*lace*body)*exp(.60*n+.84*f+.61*sweep+.52*h+.62*ridge);
        const stars=forming*(.24+.98*stream)*(1-.43*clip(shadow));
        const ion=body*sq(max(0,h+.36*f+.18*ridge-.39))*stream;
        const dust=shadow*(.21+.85*inner)+.39*bell((r-1.39+.33*sn+.55*warp)/.29)+.083*bell((arm+.21)/.145)*bell(r/5);
        bytes[k++]=Math.round(119*sqrt(clip(old*gate/1.45)));
        bytes[k++]=Math.round(119*sqrt(clip(stars*inner*gate/2.71)));
        bytes[k++]=Math.round(119*sqrt(clip(dust*gate/3.15)));
        bytes[k++]=Math.round(119*sqrt(clip(ion*gate*inner/2.38)));
    }
}
self.onmessage=({data:count})=>{
    const bytes=new Uint8Array(4*side*side+64**3);
    atlas(bytes);fog(bytes);
    const stars=sampleDisk(bytes,count,true),field=bytes.buffer;
    self.postMessage({field,stars},[field,stars]);
};