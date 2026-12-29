'use strict';
// Derived fields for the M16 viewer only. Run after build-pillars.cjs or use
// the checked-in full field. Use --check to verify the decoded bytes in situ.
// See textures/observations/credits.md. All lengths are in model units.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {gunzipSync,gzipSync}=require('node:zlib');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'models/pillars');
const check=process.argv.includes('--check');
const sha=data=>createHash('sha256').update(data).digest('hex');
const sdf=gunzipSync(fs.readFileSync(path.join(root,'textures/nurseries/pillars-volume.bin')));
const W=176,H=328,D=200,S=W*H;
assert.equal(sdf.length,W*H*D);
assert.equal(sha(sdf),'88223a09e27143b15bcccc6175c030225cb131a419326f21f74c6541d8c6fa2c',
    'Check the positions mesh, bounds and distance units before changing this input');

// Reproduce the repeat-wrapped noise in cloud-renderer.js.
const noise=new Uint8Array(64**3);
let seed=6179;
for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    noise[i]=seed>>>24;
}
const sun=[.5,-.36,.79],len=Math.hypot(...sun);
const [sx,sy,sz]=sun.map(n=>n/len);
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
function smooth(a,b,n){
    const t=clamp((n-a)/(b-a));
    return t*t*(3-2*t);
}
// Trilinear filtering of the R8 noise table, matching GL_REPEAT at texel centres.
function grain(x,y,z){
    x-=.5;y-=.5;z-=.5;
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
    const ax=i&63,bx=(i+1)&63,ay=(j&63)*64,by=(j+1&63)*64,az=(k&63)*4096,bz=(k+1&63)*4096;
    const u=x-i,v=y-j,w=z-k;
    return (((1-u)*noise[ax+ay+az]+u*noise[bx+ay+az])*(1-v)*(1-w)
          +((1-u)*noise[ax+by+az]+u*noise[bx+by+az])*v*(1-w)
          +((1-u)*noise[ax+ay+bz]+u*noise[bx+ay+bz])*(1-v)*w
          +((1-u)*noise[ax+by+bz]+u*noise[bx+by+bz])*v*w)/255-.5;
}
function curl(x,y,z){
    const a=grain(x,y,z),b=grain(y*2.31+a,z*2.31+a,x*2.31+a);
    const c=grain(z*5.27+b*1.7,x*5.27+b*1.7,y*5.27+b*1.7);
    return a+.59*b+.33*c+.18*grain(x*12.8+c,y*12.8+c,z*12.8+c);
}
// Keep this illustrative density in sync with CloudObject.lightShader.
// The CPU evaluates it once per full-grid centre to reuse it along light rays.
function density(x,y,z,d){
    if(d>4.25)return 0;
    const broad=grain(x*.115+12.8,y*.126+12.8,z*.071+12.8);
    const h=curl(x*.44+broad,y*.409+broad,z*.247+broad);
    const projection=.751*(x*sx+y*sy+z*sz);
    const a=x-projection*sx,b=y-projection*sy,c=z-projection*sz;
    const wind=grain(.95*a+h*.85+broad,.95*b-h*.58+broad,.95*c+h*.32+broad);
    const shift=wind*1.17+h*.48;
    const wisp=grain(a*2.23+shift,b*2.23+shift,c*2.23+shift);
    const drift=wisp+h*2.4;
    const g=grain(x*2.83+drift,y*2.64+drift,z*1.71+drift);
    const fine=g+.66*grain(y*6.34+g,z*3.8+g,x*6.1+g);
    const t=wind+.27*wisp+.21*fine;
    const strand=1/(1+191*t*t);
    const s=d+1.07*h-.74*wind+.38*fine+.57*broad;
    const bed=smooth(18,24,z)*smooth(16,46,z+15*h+10*broad);
    const body=.47*(1-smooth(-2,.35,s))+.76*Math.exp(-Math.max(s,0)*2.65);
    const outer=Math.exp(-Math.max(s,0)*.87)*(1-smooth(2.8,4.25,d));
    const knots=Math.max(.11,1.01+.83*h+1.20*wind+.47*wisp+.68*fine);
    return bed*(body*knots+.022*outer*(.28+2.8*strand));
}

// Texture coordinates in texels, offset so that an integer names a centre.
function sample(a,x,y,z,w=W,h=H,d=D){
    x=clamp(x,0,w-1);y=clamp(y,0,h-1);z=clamp(z,0,d-1);
    const i=Math.min(w-2,Math.floor(x)),j=Math.min(h-2,Math.floor(y)),k=Math.min(d-2,Math.floor(z));
    const plane=w*h;
    const p=i+j*w+k*plane,q=p+plane;
    const u=x-i,v=y-j,t=z-k;
    return ((1-u)*a[p]+u*a[p+1])*(1-v)*(1-t)+((1-u)*a[p+w]+u*a[p+w+1])*v*(1-t)
        +((1-u)*a[q]+u*a[q+1])*(1-v)*t+((1-u)*a[q+w]+u*a[q+w+1])*v*t;
}
function extinction(){
    const rho=new Float32Array(sdf.length);
    for(let i=0;i<sdf.length;i++){
        if(sdf[i]>196)continue;
        const x=i%W,y=Math.floor(i/W)%H,z=Math.floor(i/S);
        rho[i]=density(-42+.5*(x+.5),-82+.5*(y+.5),12+.5*(z+.5),(sdf[i]-128)/16);
    }
    return rho;
}
// Same model-space length everywhere. Integrate from texel centres to the
// illuminated boundary. Store exp(-tau/2), not an unbounded optical depth.
function bake(rho,[w,h,d]){
    const light=Buffer.alloc(w*h*d);
    for(let i=0;i<light.length;i++){
        const x=(i%w+.5)*W/w,y=(Math.floor(i/w)%h+.5)*H/h,z=(Math.floor(i/(w*h))+.5)*D/d;
        const end=Math.min((W-x)/sx,-y/sy,(D-z)/sz);
        let tau=0;
        for(let r=.5;r<end&&tau<12.5;r++){
            tau+=.5*sample(rho,x+sx*r-.5,y+sy*r-.5,z+sz*r-.5);
        }
        light[i]=Math.round(255*Math.exp(-tau*.5));
    }
    return light;
}

// Same bounds, signed distances and transfer function. Only the texel
// spacing changes. Rescaling the R8 values would make thin tails disappear.
function resize([w,h,d]){
    const compact=Buffer.alloc(w*h*d);
    for(let i=0;i<compact.length;i++){
        const x=i%w,y=Math.floor(i/w)%h,z=Math.floor(i/(w*h));
        compact[i]=Math.round(sample(sdf,(x+.5)*W/w-.5,(y+.5)*H/h-.5,(z+.5)*D/d-.5));
    }
    return compact;
}
function save(file,data){
    const target=path.join(output,file);
    let bytes;
    if(check){
        bytes=fs.readFileSync(target);
        assert.equal(sha(gunzipSync(bytes)),sha(data),file+' differs from the rebuild');
    }else{
        fs.mkdirSync(output,{recursive:true});
        bytes=gzipSync(data,{level:9});
        fs.writeFileSync(target,bytes);
    }
    console.log(file,{gzip:bytes.length,decoded:data.length,sha256:sha(data)});
}
save('volume-240.bin',resize([128,240,144]));
save('light.bin',bake(extinction(),[88,164,100]));
