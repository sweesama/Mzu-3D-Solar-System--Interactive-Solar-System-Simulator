'use strict';

// Synthetic, tileable albedo fields for fictional sandbox bodies. Evaluate
// noise on a unit sphere so longitude wraps naturally and poles converge.
// Only the bake script runs this code. The renderer applies its colour ramp.
module.exports = function terrain({name,seed,width,height}) {
    function random() {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        return seed/4294967296;
    }
    const lut=Float32Array.from({length:65536},()=>2*random()-1);
    const hash=(x,y,z)=>lut[(Math.imul(x,4999)^Math.imul(y,1789)^Math.imul(z,911))&65535];
    const mix=(a,b,k)=>a+(b-a)*k;
    const smooth=t=>t*t*(3-2*t);
    function noise(x,y,z) {
        const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z);
        const u=smooth(x-i), v=smooth(y-j), w=smooth(z-k);
        const row=(b,c)=>mix(hash(i,b,c),hash(i+1,b,c),u);
        return mix(mix(row(j,k),row(j+1,k),v),mix(row(j,k+1),row(j+1,k+1),v),w);
    }
    function fractal(x,y,z,frequency,levels) {
        let n=0, weight=.65;
        for(let i=0;i<levels;i++){
            n+=weight*noise(x*frequency+21,y*frequency+37,z*frequency+15);
            frequency*=2.07;
            weight*=.61;
        }
        return n;
    }
    // The distance between the nearest two cells traces branching cracks.
    function seam(x,y,z) {
        let nearest=Infinity, second=Infinity;
        for (let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++)
            for (let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++)
                for (let k=Math.floor(z)-1;k<=Math.floor(z)+1;k++) {
                    const a=x-i-.5-.41*hash(i,j,k);
                    const b=y-j-.5-.41*hash(j,k,i+97);
                    const c=z-k-.5-.41*hash(k,i,j+3);
                    const d=a*a+b*b+c*c;
                    if(d<nearest) { second=nearest;nearest=d; }
                    else if(d<second) second=d;
                }
        return Math.sqrt(second)-Math.sqrt(nearest);
    }
    const pits=Array.from({length:name==='comet'?145:52},()=>{
        const y=2*random()-1, r=Math.sqrt(1-y*y), a=random()*2*Math.PI;
        const size=.016+Math.pow(random(),4)*(name==='comet' ? .24 : .14);
        return {x:r*Math.cos(a),y,z:r*Math.sin(a),size};
    });
    function basin(x,y,z) {
        let h=0;
        for(const p of pits) {
            const q=x*p.x+y*p.y+z*p.z;
            if(q<1-.95*p.size*p.size) continue;
            const d=Math.sqrt(Math.max(0,2-2*q))/p.size;
            const rim=Math.exp(-50*(d-.95)**2);
            h+=.34*rim-.56*Math.max(0,1-d*d);
        }
        return h;
    }
    const canvas=document.createElement('canvas');
    canvas.width=width; canvas.height=height;
    const ctx=canvas.getContext('2d');
    const pixels=ctx.createImageData(width,height);
    for(let j=0;j<height;j++) {
        const lat=((j+.5)/height-.5)*Math.PI, y=Math.sin(lat), r=Math.cos(lat);
        for(let i=0;i<width;i++) {
            const angle=(i+.5)*2*Math.PI/width;
            const x=r*Math.cos(angle), z=r*Math.sin(angle);
            const rough=fractal(x,y,z,22,4);
            const w=fractal(x,y,z,3.6,5);
            const a=x+.14*w, b=y+.08*fractal(x,z,y,5,5), c=z+.09*w;
            const terrain=fractal(a,b,c,5,6);
            let h;
            if(name==='ice') {
                const d=seam(4*a,4*b,4*c);
                h=.45*terrain+.16*rough-.84*Math.exp(-d*33)+.21*Math.exp(-450*(d-.07)**2);
            } else if(name==='sulfur') {
                const flow=Math.abs(fractal(a,b,c,8,4));
                h=.4*w+.27*terrain+.18*rough+.3*Math.tanh(9*(flow-.24))+basin(x,y,z);
            } else if(name==='violet') {
                const ridge=Math.abs(fractal(a+.22*terrain,b,c,6,5));
                h=.8*w+.42*terrain+.24*rough+.44*Math.exp(-11*ridge);
            } else {
                h=.72*terrain+.4*rough+basin(x,y,z)+.12*noise(x*125,y*125,z*125);
            }
            const k=4*(j*width+i);
            pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=128+109*h;
            pixels.data[k+3]=255;
        }
    }
    ctx.putImageData(pixels,0,0);
    return canvas.toDataURL('image/webp',.9).split(',')[1];
};
