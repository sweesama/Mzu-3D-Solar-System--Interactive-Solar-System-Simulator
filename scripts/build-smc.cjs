'use strict';

// Small Magellanic Cloud balanced model.
//
// Observation-informed illustration. The two concentrations of young stars
// and the depth of the diffuse body are artistic priors in model coordinates.
// Ripepi et al. (2017) https://arxiv.org/abs/1707.04500
// NGC 346 https://www.eso.org/public/images/eso1008b/
// No source pixels or catalogue rows are copied into this file.

const fs=require('fs'),crypto=require('crypto');
const {sin,min,max,abs,exp,sqrt,hypot,round,floor}=Math;
const dest=require('path').resolve(__dirname,'../models/neighbors/smc-balanced.bin');
const clip=x=>max(0,min(1,x)),smooth=t=>{t=clip(t);return t*t*(3-2*t)};
const gauss=(x,s)=>exp(-x*x/(2*s*s));

// Model units use the same qualitative scale as the existing M33/LMC viewer.
// The origin is the SMC centre; the focus is just inside the NGC 346 side.
const focus=[-2.95,1.86], unit=.201;
const balanced=768, synthetic=230000;
let seed=20261231;
const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
const bell=()=>random()+random()+random()+random()-2;

// A repeatable multiscale gas distribution. Both samplers evaluate the same
// density field, so stellar concentrations remain aligned with the texture.
const cell=Float32Array.from({length:65536},()=>random()-.5);
function noise(x,y){
  const a=floor(x),b=floor(y),s=smooth(x-a),t=smooth(y-b);
  const sample=(i,j)=>cell[(i&255)+((j&255)<<8)];
  return (1-t)*((1-s)*sample(a,b)+s*sample(a+1,b))+
            t *((1-s)*sample(a,b+1)+s*sample(a+1,b+1));
}

// SMC body axes. Along-axis u carries the diffuse bar and the north-east wing,
// while v carries the shorter projected width. A shallow warp keeps the
// silhouette irregular without adding a false spiral.
function body(x,y){
  const u=.94*x+.34*y,v=-.34*x+.94*y;
  const warp=.22*sin(.53*u+.8*sin(.42*v))+.12*sin(1.31*v-.2*u);
  const bar=gauss(u+1.05,6.35)*gauss(v-.05+warp,2.65);
  const wing=.72*gauss(u-3.8,5.25)*gauss(v-1.7-warp,2.35);
  const tail=.23*gauss(u-10.8,7.2)*gauss(v-2.9,1.45);
  const south=.17*gauss(u+3.4,4.5)*gauss(v+3.1,2.9);
  return {u,v,bar,wing,tail,south,old:bar+wing+tail+south};
}
function knots(x,y){
  // NGC 346 is the brighter north-east star-forming complex. NGC 602 is a
  // smaller, more isolated knot on the eastern wing. Positions are model
  // anchors, not individual-star measurements.
  const n346=gauss(x+2.95,.72)*gauss(y-1.86,.54);
  const n602=gauss(x-1.10,.58)*gauss(y+1.82,.46);
  const wing=gauss(x-5.2,1.85)*gauss(y-1.15,.62);
  return {n346,n602,young:1.45*n346+.62*n602+.18*wing};
}
function fieldAt(x,y){
  const b=body(x,y),k=knots(x,y);
  const edge=smooth((18.5-hypot(x+1.2,y-.1))/5.3);
  const a=noise(x*.48+10,y*.52),c=noise(x*1.72,y*1.57+.65*a);
  const f=.57*a+.47*c+.25*noise(x*4+c,y*4)+.14*noise(x*9,y*9);
  const spine=b.v-.72*sin(.6*b.u)+.42*a;
  const ledge=gauss(spine,1.8)*gauss(b.u+2,6.7);
  const old=edge*( .024+.41*b.old+.094*ledge)*(.93+.59*f);
  const halo=gauss(x+2.95,1.44)*gauss(y-1.86,1.1);
  const clumps=ledge*(.017+1.19*max(0,f+.089)**2);
  const young=edge*(k.young*(.59+.92*f)+clumps+.34*halo);
  const dust=edge*(.012+(.106*b.bar+.032*halo)*max(.16,1+2.7*f));
  // A broken, thin ionised rim around the central association.
  const d=hypot(x+2.95,(y-1.86)*1.26);
  const rim=gauss(d-.58-.28*c,.12);
  const gas=edge*(.98*rim+.57*k.n346+.21*k.n602+.016*b.wing+.31*clumps)*max(.12,1+2.8*f);
  return [old,young,dust,gas];
}

function atlas(size){
  const planes=[1.12,2.24,3.15,1.72],out=Buffer.alloc(size*size*4);
  for(let y=0,o=0;y<size;y++)for(let x=0;x<size;x++){
    const wx=((x+.5)/size-.5)*38.4,wy=((y+.5)/size-.5)*38.4;
    const v=fieldAt(wx,wy);
    for(let a=0;a<4;a++)out[o++]=min(255,round(119*sqrt(v[a]/planes[a])));
  }
  return out;
}
function bend(x,y){
  const b=body(x,y);
  return .16*sin(.24*x+.5*y)+.07*sin(.63*y-1.1*x)+.025*b.wing;
}
function pack(out,i,x,y,z,t,a){
  out.writeInt16LE(round(x*1600),i*8);
  out.writeInt16LE(round(y*1600),i*8+2);
  out.writeInt16LE(round(z*4800),i*8+4);
  out[i*8+6]=round(255*clip(t));
  out[i*8+7]=round(255*clip(a));
}
function particles(n){
  const cdf=[],values=[];let total=0;
  const grid=512,span=38.4;
  for(let j=0;j<grid;j++)for(let i=0;i<grid;i++){
    const x=(i+.5)/grid*span-span/2,y=(j+.5)/grid*span-span/2;
    const v=fieldAt(x,y),w=.62*v[0]+2.15*v[1]+.7*v[3]+.024*smooth((18.9-hypot(x,y))/9);
    total+=max(0,w);values.push({x,y});cdf.push(total);
  }
  const out=Buffer.alloc(n*8);
  for(let i=0;i<n;i++){
    let lo=0,hi=cdf.length-1,t=random()*total;
    while(lo<hi){const m=(lo+hi)>>>1;if(cdf[m]<t)lo=m+1;else hi=m}
    const p=values[lo],x=p.x+(random()-.5)*span/grid,y=p.y+(random()-.5)*span/grid;
    const v=fieldAt(x,y),young=(v[1]*2.25+v[3])>random()*(v[0]+.04);
    const local=young?(.42+.22*random()):(.78+.20*random());
    // Broader depth in the field population and an oblique young wing.
    // The Cepheid extent is a motivation, not a fit or a distance scale.
    let z=bend(x,y)+bell()*(young?.39:1.36)*(1+.13*abs(x)/18)+
      (young?.053:.025)*x;
    z=max(-6.8,min(6.8,z));
    const temp=.5*(random()+random())+(young?.26:-.08);
    const mag=(i>214000?.47:1)*random()**(young?1.40:2.86);
    pack(out,i,x,y,z,temp,mag*local);
  }
  return out;
}
function sha256(b){return crypto.createHash('sha256').update(b).digest('hex')}

const side=balanced,header=Buffer.alloc(64);
header.write('NSKY0001');header.writeUInt32LE(side,8);
header.writeUInt32LE(synthetic,12);header.writeUInt32LE(0,16);
header.writeUInt32LE(3,20);header.writeFloatLE(focus[0],24);
header.writeFloatLE(focus[1],28);header.writeFloatLE(unit,32);
const file=Buffer.concat([header,atlas(side),particles(synthetic)]);
if(process.argv.includes('--check')){
  require('node:assert/strict')(file.equals(fs.readFileSync(dest)),'Stale SMC model');
}else fs.writeFileSync(dest,file);
const meta={model:'SMC',version:'balanced-analytic-20261231',bytes:file.length,
  sha256:sha256(file),header:{side,illustration:synthetic,observed:0,series:3,focus,unit},
  anchors:{NGC346:{x:-2.95,y:1.86,kind:'young association'},
    NGC602:{x:1.10,y:-1.82,kind:'young association'}},
  sources:[
    ['Ripepi et al. 2017','https://arxiv.org/abs/1707.04500','Cepheid 3-D geometry; used as a broad depth prior'],
    ['ESO 1008-B','https://www.eso.org/public/images/eso1008b/','SMC/NGC 346 observation reference and credit']
  ],
  limits:'Synthetic stars, dust and gas. No individual SMC star coordinates are redistributed. NGC 346 and NGC 602 are model anchors.'};

console.log(JSON.stringify(meta,null,2));
