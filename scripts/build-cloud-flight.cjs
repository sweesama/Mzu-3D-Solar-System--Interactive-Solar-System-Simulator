'use strict';
// node scripts/build-cloud-flight.cjs <source-directory>
// See models/cloud-flight/credits.md for the three upstream inputs.
// No ML checkpoints, pickle objects or Python code from the archives are loaded.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib');
const input=process.argv[2];
assert(input,'Pass the source directory with homunculus.stl and/or Orion, Rosette');
const root=path.resolve(__dirname,'../models/cloud-flight');
fs.mkdirSync(root,{recursive:true});
const read=file=>fs.readFileSync(path.join(input,file));
const exists=file=>fs.existsSync(path.join(input,file));
function save(id,meta,bytes){
    const header=Buffer.from(JSON.stringify(meta)+'\n');
    const blob=gzipSync(Buffer.concat([header,bytes]),{level:9});
    fs.writeFileSync(path.join(root,id+'.bin'),blob);
    console.log(id,meta,blob.length,'bytes');
}
function homunculus(){
    // Voxelise the measured/modelled surface. Never fill the solid STL:
    // the scientific product constrains a shell, not a uniform interior.
    const src=read('homunculus.stl');
    assert.equal(src.readUInt32LE(80),17101);
    assert.equal(src.length,84+50*17101);
    const dims=[256,148,132], [w,h,d]=dims, n=w*h*d;
    const field=new Float32Array(n);
    // Recenter the waist and use one scale on all three axes.
    const point=i=>[src.readFloatLE(i+8)*32+127.5,(src.readFloatLE(i)-.73)*32+73.5,src.readFloatLE(i+4)*32+65.5];
    const samples=new Uint8Array(n);
    function stamp(x,y,z){
        const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
        const u=x-i,v=y-j,t=z-k;
        assert(i>=0&&i<w-1&&j>=0&&j<h-1&&k>=0&&k<d-1);
        for(let c=0;c<2;c++)for(let b=0;b<2;b++)for(let a=0;a<2;a++){
            const address=i+a+w*(j+b+h*(k+c));
            field[address]=Math.max(field[address],(a?u:1-u)*(b?v:1-v)*(c?t:1-t));
        }
    }
    for(let offset=96;offset<src.length;offset+=50){
        const a=point(offset),b=point(offset+12),c=point(offset+24);
        const distance=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);
        const steps=Math.max(1,Math.ceil(2.45*Math.max(distance(a,b),distance(b,c),distance(a,c))));
        for(let i=0;i<=steps;i++)for(let j=0;j<=steps-i;j++){
            const u=i/steps,v=j/steps,t=1-u-v;
            stamp(t*a[0]+u*b[0]+v*c[0],t*a[1]+u*b[1]+v*c[1],t*a[2]+u*b[2]+v*c[2]);
        }
    }
    // A two-voxel display kernel prevents grazing rays missing thin surfaces.
    const temp=new Float32Array(n);
    for(const stride of [1,w,w*h]){
        for(let i=stride*2;i<n-stride*2;i++)temp[i]=(field[i-stride*2]+4*field[i-stride]+6*field[i]+4*field[i+stride]+field[i+stride*2])/16;
        field.set(temp);
    }
    for(let i=0;i<n;i++)samples[i]=Math.min(255,Math.round(645*field[i]));
    save('Homunculus',{dims,half:dims.map(x=>x/256),kind:'shell'},samples);
}
function dust(id,center,extent){
    const file=read(id+'/'+(id==='Orion'?'Orion':'Rose')+'_Dendrogram.fits');
    const header=file.toString('ascii',2880,5760);
    assert.match(header,/EXTNAME\s*= 'DATA\s*'/);
    assert.match(header,/BITPIX\s*=\s*-32 /);
    for(const i of [1,2,3])assert(header.includes('NAXIS'+i+'  =                  300 '));
    const axes=[...'xyz'].map((key,i)=>{
        const bounds=read(id+'/Density_Cart300grid/'+key+'_bounds_pred.pkl.npy');
        const h=bounds.readUInt16LE(8)+10;
        assert.equal(bounds.length,h+301*8);
        assert(bounds.toString('ascii',10,h).includes('<f8'));
        const first=bounds.readDoubleLE(h),step=(bounds.readDoubleLE(h+300*8)-first)/300;
        const index=p=>Math.min(300,Math.max(0,Math.round((p-first)/step)));
        const start=index(center[i]-extent[i]/2),end=index(center[i]+extent[i]/2);
        return {start,end,mid:first+(end+start)*step*.5,n:end-start,size:(end-start)*step,first,step};
    });
    const [x,y,z]=axes;
    // Right-handed display XYZ = (-Galactic X, Galactic Z, Galactic Y).
    // Preserve the different pc-per-cell values instead of stretching a cube.
    const dims=[x.n,z.n,y.n],scale=Math.max(x.size,y.size,z.size)*.5;
    const bytes=new Uint8Array(x.n*y.n*z.n);
    let max=-Infinity,peak,offset=0;
    const floor=-3.8,ceiling=-.7;
    for(let b=y.start;b<y.end;b++)for(let c=z.start;c<z.end;c++)for(let a=x.end-1;a>=x.start;a--){
        const value=file.readFloatBE(5760+4*((a*300+b)*300+c));
        if(Number.isFinite(value)){
            // FITS DATA contains log10(mag/pc). Zero is reserved for no data.
            bytes[offset]=1+Math.round(254*Math.min(1,Math.max(0,(value-floor)/(ceiling-floor))));
            if(value>max){max=value;peak=[a,b,c]}
        }
        offset++;
    }
    const coords=peak.map((v,i)=>axes[i].first+(v+.5)*axes[i].step);
    // Verify FITS axis order, bin centering, and logs against the independent
    // peak catalogue distributed with the reconstruction.
    const catalog=read(id+'/'+id+'_Dendrogram_Parameters.csv').toString().trim().split(/\r?\n/).slice(1)
        .map(row=>row.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(Number));
    assert(catalog.some(row=>Math.abs(row[4]-10**max)<1e-6&&coords.every((p,i)=>Math.abs(p-row[7+i])<1e-5)));
    save(id,{dims,half:[x,z,y].map(a=>a.size*.5/scale),kind:'dust',scale,
        center:axes.map(a=>a.mid),peak:coords,floor,ceiling},bytes);
}
if(exists('homunculus.stl'))homunculus();
if(exists('Orion'))dust('Orion',[-368,-205,-130],[158,128,108]);
if(exists('Rosette'))dust('Rosette',[-1146,-591,-49],[96,82,66]);
