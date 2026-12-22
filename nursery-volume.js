// Fractional emissivity on a regular 3D grid. The geometry represents a
// plausible cavity, bar and foreground dust, not measured line-of-sight
// positions. No pixel brightness is treated as a distance measurement.
'use strict';
const clamp=x=>Math.min(1,Math.max(0,x));
const square=x=>x*x;
const profile=x=>1/square(1+x*x);
const bell=(u,v)=>Math.exp(-u*u-v*v);
const {sin,cos}=Math;

// Trace the lip of the cavity in the Webb composite. Irregular folds
// surround this projected contour at multiple depths.
const lip=[.22,.23,.27,.29,.31,.38,.29,.41,.45,.45,.43,.415,.38,
    .35,.38,.414,.398,.424,.447,.426,.406,.39,.38,.35,.33,.33,.32,.27,.207];
function cliff(u,v) {
    const x=u*(lip.length-1), i=Math.floor(x);
    const ridge=lip[i]+(lip[i+1]-lip[i])*(x-i);
    const e=v-ridge;
    const d=sin(23*u+cos(v*17))*.011+sin(54*u+v*21)*.004;
    const towers=bell((u-.192)/.034,(v-.307)/.13)+bell((u-.446)/.049,(v-.39)/.17);
    const wall=clamp(.5+e*21+towers*.61);
    return {
        front:.071+d+.046*towers+.026*sin(u*15+v*3)-.064*clamp(e*2.7),
        back:-.104+.042*cos(u*6+v*8)+d,
        middle:-.01+.026*sin(18*u+7*v)+d,
        a:.035+wall*(.32+.56*profile(e*12)), b:1-wall*.81,
        c:.17+wall*.3, spread:.008+clamp(Math.abs(e)*2.4)*.011
    };
}
function orion(u,v) {
    // A concave ionisation front behind the Trapezium, a dense dust lane
    // in front, and a smaller, adjacent cavity around M43.
    const r=Math.hypot((u-.444)/.305,(v-.449)/.28);
    const m43=bell((u-.321)/.079,(v-.206)/.072);
    const lane=bell((u-.269+.021*sin(16*v))/.042,(v-.287)/.198)+
        bell((u-.264)/.147,(v-.389+.28*(u-.264))/.038);
    const bar=bell((u-.401)/.111,(v-.503-.59*(u-.401))/.019);
    const arc=profile((r-1)*6);
    return {
        front:.102+.048*clamp(lane)+.022*sin(15*v-u*11),
        back:.016-.127*Math.exp(-r*r*1.38)-.056*m43+.021*cos(u*21-v*8),
        middle:-.034+.026*sin(u*12+v*12)+.058*bar,
        a:.038+.72*lane+.41*arc, b:.71-.35*arc+.25*m43,
        c:.22+.63*bar, spread:.010+.009*clamp(r)
    };
}

self.onmessage=({data:{cliffs,small}})=>{
    const width=small?242:360;
    const height=cliffs?Math.round(width*.58):width;
    const depth=small?64:96;
    const stride=width*height, density=new Uint8Array(stride*depth);
    const column=new Float32Array(depth);
    const shape=cliffs?cliff:orion;
    const wave=new Float32Array(8192);
    for(let i=0;i<wave.length;i++)wave[i]=sin(i*Math.PI/4096);
    const osc=x=>wave[(x|0)&8191];
    for(let y=0;y<height;y++){
        const v=(y+.5)/height;
        for(let x=0;x<width;x++){
            const u=(x+.5)/width;
            const {front,back,middle,a,b,c,spread}=shape(u,v);
            const X=u*1304,Y=v*1304*(cliffs?.58:1);
            let sum=0;
            for(let k=0;k<depth;k++){
                const z=((k+.5)/depth-.5)*.46, Z=z*1304;
                const l=osc(X*27-Y*14+Z*29);
                const m=osc(X*45+Y*38-Z*27+l*2320);
                const f=osc(Y*134-X*73+Z*105+m*2480);
                const w=osc(X*211+Y*183+Z*73+f*1960);
                const s=z+.012*l+.007*m+.003*f+.0013*w;
                const gas=a*profile((s-front)/spread)+b*profile((s-back)/.022)
                    +c*profile((s-middle)/.014);
                const t=gas*(.92+.23*l+.24*m+.17*f+.18*w)+.00008;
                column[k]=t;sum+=t;
            }
            // Quantise the cumulative mass so the sum stays exactly 255
            // down every line of sight, preserving the registered front.
            let mass=0, prev=0;
            for(let k=0;k<depth;k++){
                mass+=column[k];
                const total=Math.round(255*mass/sum);
                density[k*stride+y*width+x]=total-prev;
                prev=total;
            }
        }
    }
    self.postMessage({density,width,height,depth},[density.buffer]);
};
