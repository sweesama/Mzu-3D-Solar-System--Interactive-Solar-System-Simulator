// Sample simulated stellar populations. The coordinates are for illustration.
export function sampleDisk(bytes,count,andromeda=false){
    const random=(()=>{
        let a=andromeda?0x31415926:0x79785b2c;
        return ()=>{a^=a<<13;a^=a>>>17;a^=a<<5;return (a>>>0)/4294967296};
    })();
    const tau=2*Math.PI;
    const square=x=>x*x;
    const gauss=()=>Math.sqrt(-2*Math.log(Math.max(1.e-9,random())))*Math.cos(tau*random());
    const clamp=x=>Math.min(1,Math.max(0,x));
    const smooth=x=>clamp(x)**2*(3-2*clamp(x));
    const cdf=new Float64Array(1024*1024);
    let sum=0;
    for(let i=0;i<cdf.length;i++){
        const y=bytes[4*i+1]/119,h=bytes[4*i+3]/119,d=bytes[4*i]/119;
        // Prefer associations with recent star formation. Residual stars
        // remain broadly distributed through the thin and thick disks.
        sum+=.137*d*d+2.08*y*y+1.42*y**4+4.05*h*h;
        cdf[i]=sum;
    }
    // Bracket the original inverse CDF lookup with a small, temporary
    // directory. Keep the same random sequence and exact selection.
    const bins=16384, first=new Uint32Array(bins+1);
    for(let i=0,j=0;i<bins;i++){
        const threshold=(i/bins)*sum;
        while(j<cdf.length-1&&cdf[j]<=threshold)j++;
        first[i]=j;
    }
    first[bins]=cdf.length-1;
    function choose(){
        const value=random(),n=value*sum;
        const bin=Math.floor(value*bins);
        let l=first[bin],r=first[bin+1];
        while(l<r){
            const j=(l+r)>>>1;
            if(n<cdf[j])r=j;
            else l=j+1;
        }
        return l;
    }
    const data=new ArrayBuffer(count*16),pos=new Float32Array(data),colour=new Uint8Array(data);
    let nest;
    for(let i=0;i<count;i++){
        const group=i%100;
        const member=group<37;
        let x,y,z,young=false,old=false;
        if(member){
            // OB associations and their brighter knots occupy much less
            // volume than the stellar disc. No association is identified.
            if(group===0){
                const key=choose();
                const radius=.012+.151*square(random());
                nest={x:(((key%1024)+random())/1024-.5)*38.4,
                    y:(((key>>>10)+random())/1024-.5)*38.4,
                    z:.054*gauss(),radius};
            }
            const blur=nest.radius*(.53+random());
            x=nest.x+blur*gauss();y=nest.y+blur*gauss();
            z=nest.z+blur*.62*gauss();
            young=true;
        }else if(group<71){
            const key=choose();
            x=(((key%1024)+random())/1024-.5)*38.4;
            y=(((key>>>10)+random())/1024-.5)*38.4;
            young=bytes[4*key+1]*2>bytes[4*key];
            z=gauss()*(young ? .092 : .214);
        }else if(andromeda&&group<81){
            const amp=.24+random()*1.45;
            x=gauss()*amp;y=gauss()*amp;z=gauss()*amp*.70;old=true;
        }else if(group<78){
            const a=gauss()*2.69,b=gauss()*.523;
            x=-.898794*a-.438371*b;
            y=.438371*a-.898794*b;
            z=.29*gauss();old=true;
        }else if(group<81){
            const amp=.28+random()*1.1;
            x=gauss()*amp;y=gauss()*amp;z=gauss()*amp*.64;old=true;
        }else{
            const angle=tau*random();
            let radius;
            do{radius=-3.76*Math.log(Math.max(.0001,random()*random()));}while(radius>16.95);
            x=radius*Math.cos(angle);y=radius*Math.sin(angle);
            z=gauss()*(group<93 ? .307 : group<98 ? .84 : 5.6);
            old=group>=93;
        }
        if(!old){
            const r=Math.hypot(x,y);
            z+=.54*smooth((r-8.5)/9.5)*(y+.31*x)/Math.max(r,1.)+
               .032*Math.sin(.68*x+.23*y)*Math.sin(x-1.35*y)+.026*Math.sin(2.1*x-.36*y);
        }
        const o=i*4,j=i*16+12;
        pos[o]=x;pos[o+1]=y;pos[o+2]=z;
        const temp=.5*(random()+random())+(young ? .316 : old ? -.139 : 0.);
        const r=1.-.64*smooth((temp-.54)/.54);
        const g=.45+.49*smooth((temp-.08)/.47)-.22*smooth((temp-.62)/.39);
        const b=.169+.831*smooth((temp-.07)/.54);
        colour[j]=Math.round(255*r);
        colour[j+1]=Math.round(255*g);
        colour[j+2]=Math.round(255*b);
        colour[j+3]=Math.floor(256*Math.pow(random(),member ? .926 : young ? 1.48 : old ? 2.86 : 2.67));
    }
    // A stable order lets interaction draw the higher-flux population
    // with the same colours and positions as the settled view.
    const sorted=new Uint32Array(count*4),bits=new Uint32Array(data);
    const ranges=new Uint32Array(256);
    for(let j=15;j<colour.length;j+=16)ranges[colour[j]]++;
    let prefix=0;
    for(let i=255;i>=0;i--){
        const n=ranges[i];
        ranges[i]=prefix;
        prefix+=n*4;
    }
    for(let i=0;i<count;i++){
        const key=colour[i*16+15],start=ranges[key];
        ranges[key]+=4;
        sorted[start]=bits[i*4];sorted[start+1]=bits[i*4+1];
        sorted[start+2]=bits[i*4+2];sorted[start+3]=bits[i*4+3];
    }
    return sorted.buffer;
}
