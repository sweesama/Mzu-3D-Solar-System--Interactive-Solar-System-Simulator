// Build a view-independent emission volume once. X and Y label the rays
// from the overview camera. Z is distance along its optical axis, in GLB
// coordinates. A voxel always denotes the same point in 3D during a flight.
'use strict';
// A small seamless turbulence tile provides fine variation between voxels.
// This is display detail only. The large-scale structure comes from the GLB.
function turbulence(rand) {
    const n=64, result=new Uint8Array(n*n*n*4), values=new Float32Array(n*n*n);
    const grid=new Float32Array(n*n*n);
    for(let channel=0;channel<4;channel++){
        values.fill(0);
        for(let m=4;m<=n;m*=2) {
            for(let a=0;a<m*m*m;a++)grid[a]=rand()*2-1;
            const weight=Math.pow(4/m,channel===3?.34:.57);
            const cell=m/n;
            let k=0;
            for(let z=0;z<n;z++){
                const z0=(z*cell)|0,z1=(z0+1)%m, fz=z*cell-z0;
                for(let y=0;y<n;y++){
                    const y0=(y*cell)|0,y1=(y0+1)%m,fy=y*cell-y0;
                    const a=(z0*m+y0)*m,b=(z0*m+y1)*m,c=(z1*m+y0)*m,d=(z1*m+y1)*m;
                    for(let x=0;x<n;x++){
                        const l=(x*cell)|0,r=(l+1)%m,fx=x*cell-l;
                        const low=(grid[a+l]*(1-fx)+grid[a+r]*fx)*(1-fy)+(grid[b+l]*(1-fx)+grid[b+r]*fx)*fy;
                        const high=(grid[c+l]*(1-fx)+grid[c+r]*fx)*(1-fy)+(grid[d+l]*(1-fx)+grid[d+r]*fx)*fy;
                        values[k++]+=weight*(low*(1-fz)+high*fz);
                    }
                }
            }
        }
        for(let i=0;i<values.length;i++)result[i*4+channel]=Math.max(0,Math.min(255,127.5+values[i]*70));
    }
    return result;
}

self.onmessage = ({data}) => {
    const {xyz, indices, image, size, layers, eye, span, offset, halfZ} = data;
    const plane = size*size, cells = plane*layers;
    const field = new Float32Array(cells);
    let seed=1952;
    function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
    const dx=size/span, dz=layers/(2*halfZ);
    // Scatter area samples from the NASA mesh, preserving narrow jet ridges
    // even where a triangle spans more than one voxel.
    for(let i=0;i<indices.length;i+=3) {
        const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2];
        const x=xyz[a],y=xyz[a+1],z=xyz[a+2];
        const ux=xyz[b]-x,uy=xyz[b+1]-y,uz=xyz[b+2]-z;
        const vx=xyz[c]-x,vy=xyz[c+1]-y,vz=xyz[c+2]-z;
        const area=.5*Math.sqrt((uy*vz-uz*vy)**2+(uz*vx-ux*vz)**2+(ux*vy-uy*vx)**2);
        const count=Math.max(1,Math.ceil(area*dx*dx*4));
        const mass=area*dx*dx/count;
        for(let j=0;j<count;j++){
            const u=Math.sqrt((j+rand())/count),v=rand()*u;
            const pz=z+(u-v)*uz+v*vz;
            const scale=dx/(1-pz/eye);
            const ix=Math.floor((x+(u-v)*ux+v*vx)*scale+.5*size);
            const iy=Math.floor((y+(u-v)*uy+v*vy)*scale+.5*size-offset*dx);
            const iz=Math.floor(pz*dz+.5*layers);
            field[ix+iy*size+iz*plane]+=mass;
        }
    }
    // Spread the thin shell over a finite depth. Each line is filtered in
    // place. The GLB is well inside the empty border on every side.
    for(const step of [1,size,plane]) {
        for(let i=step*2;i<step*3;i++){
            let a=field[i-2*step], b=field[i-step], c=field[i], d=field[i+step];
            const end=i+cells-4*step;
            for(let j=i;j<end;j+=step){
                const e=field[j+2*step];
                field[j]=(a+4*(b+d)+6*c+e)/16;
                a=b;b=c;c=d;d=e;
            }
        }
    }
    // Two scales of smoothly varying structure break up the inferred outer
    // wind. The axis follows the jets of the original model.
    const wave=new Float32Array(8192);
    for(let i=0;i<wave.length;i++)wave[i]=Math.sin(i*Math.PI/4096);
    const density=new Uint8Array(cells), sum=new Float32Array(plane);
    const sin=x=>wave[(x|0)&8191];
    for(let k=0;k<layers;k++){
        const z=(k+.5-layers*.5)/dz, scale=(1-z/eye)/dx;
        const envelope=Math.min(1,(halfZ-Math.abs(z))*.042);
        const origin=k*plane;
        for(let j=0;j<size;j++){
            const y=(j+.5-size*.5+offset*dx)*scale;
            const v=j*size;
            const b=sin(67*y+40*z), c=sin(45*y-76*z);
            for(let i=0;i<size;i++){
                const x=(i+.5-.5*size)*scale;
                const id=v+i, at=origin+id;
                const shaft=.547*x+.583*y-.601*z;
                const r2=x*x+y*y+z*z;
                const rho=Math.sqrt(Math.max(0,r2-shaft*shaft));
                const a=sin(57*x+37*z+940*b);
                const w=sin(23*x-34*y+41*z+1750*a);
                const fine=sin(141*x+232*y+117*z+1830*w+900*c);
                const turb=(.95+.43*a+.35*b+.27*c+.38*fine+.43*w+.26*rand());
                const wind=.00035+(.006+Math.min(1,Math.max(0,(r2-3900)/10000))*.061)*
                    turb*turb*envelope;
                // Reconstruct a finite equatorial disk and inner wisps,
                // preserving the hollow centre when seen down the jet axis.
                const h=shaft+2.8*w+1.1*fine;
                const radial=rho+2.2*a+1.7*c+.8*fine;
                const disk=1/(1+h*h*.03);
                const filaments=1/(1+(radial-24)**2*.34)+.78/(1+(radial-51)**2*.17)
                    +.45/(1+(radial-39)**2*.8);
                const rim=field[at];
                let weight=wind+(rim*3.4+disk*filaments*1.2)*(.93+.31*turb+.16*fine);
                weight*=envelope;
                field[at]=weight;
                sum[id]+=weight;
            }
        }
    }
    // The source is a display composite. Its luminance only constrains the
    // relative column brightness. It cannot measure a unique depth or flux.
    for(let i=0;i<plane;i++){
        const base=sum[i];
        const measured=image[i]/255;
        const support=Math.min(1,base*.052);
        const light=measured*.972+.05*support*Math.min(1,measured*7);
        sum[i]=light*dz/Math.max(.00001,base);
    }
    for(let i=0;i<cells;i++){
        const value=field[i]*sum[i%plane];
        // Square root encoding preserves dim emission in a single byte.
        density[i]=Math.min(255,Math.round(620*Math.sqrt(value)));
    }
    const detail=turbulence(rand);
    self.postMessage({density,detail},[density.buffer,detail.buffer]);
};
