// Cached, orthographic hemispheres. The symbol lighting is illustrative.
// Rays land on the sphere before we sample the equirectangular textures.
const textures={
    Earth:'overview/2k_earth_daymap.webp',cloud:'overview/2k_earth_clouds.webp',night:'overview/2k_earth_nightmap.webp',
    Moon:'previews/2k_moon.webp',Mercury:'overview/2k_mercury.webp',Venus:'overview/2k_venus_atmosphere.webp',
    Mars:'overview/2k_mars.webp',Jupiter:'overview/2k_jupiter.webp',Saturn:'overview/2k_saturn.webp',
    Uranus:'overview/2k_uranus.webp',Neptune:'overview/2k_neptune.webp',
    disc:'galactic-center/gaia-face.webp',AndromedaGalaxy:'observations/heic1112f.jpg',
    TriangulumGalaxy:'deep-sky/TriangulumGalaxy.webp',LMC:'deep-sky/LMC.webp',SMC:'deep-sky/SMC.webp'
};
function surface(n,h=n){
    const tile=document.createElement('canvas');
    tile.width=n;tile.height=h;
    return tile;
}
function pixels(image,n){
    const temp=surface(n,n/2),ctx=temp.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,n,n/2);
    return ctx.getImageData(0,0,n,n/2).data;
}
function hemisphere(name,image,extra){
    const earth=name==='Earth',n=earth?832:name==='Moon'?160:96;
    const size=earth?1536:256;
    const source=pixels(image,size);
    const cloud=extra.cloud&&pixels(extra.cloud,size);
    const night=extra.night&&pixels(extra.night,size);
    const tile=surface(n),ctx=tile.getContext('2d');
    const output=ctx.createImageData(n,n),data=output.data;
    const turn=earth ? .569:.53;
    for(let i=0;i<n*n;i++){
        const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
        const r2=x*x+y*y;
        if(r2>=1)continue;
        const z=Math.sqrt(1-r2);
        const lon=Math.atan2(x,z)/(2*Math.PI);
        const u=Math.floor(size*(turn+lon));
        const v=Math.floor(size*(.25+Math.asin(y)/(2*Math.PI)));
        const at=(v*size+u)*4;
        const angle=.61*z-.73*x-.31*y;
        const sun=Math.sqrt(Math.max(0,angle));
        const dim=earth ? .035:.17;
        const edge=earth?Math.pow(1-z,2.9)*(.15+.85*sun):0;
        const clouds=cloud?Math.min(.94,cloud[at]/200):0;
        for(let k=0;k<3;k++){
            const lit=(source[at+k]*(1-clouds)+clouds*249)*(dim+1.13*sun);
            const lights=night?night[at+k]*Math.min(1,Math.max(0,-angle*6))*.84:0;
            data[i*4+k]=lit+lights+edge*(k===0?70:k===1?190:330)+(earth&&k===2?6+10*sun:0);
        }
        data[i*4+3]=255*Math.min(1,z*24);
    }
    ctx.putImageData(output,0,0);
    return tile;
}
function icon(name,image){
    const n=name==='disc'?1280:512;
    const tile=surface(n),ctx=tile.getContext('2d');
    const factor=n/Math.min(image.naturalWidth,image.naturalHeight);
    const w=image.naturalWidth*factor,h=image.naturalHeight*factor;
    ctx.drawImage(image,(n-w)/2,(n-h)/2,w,h);
    ctx.globalCompositeOperation='destination-in';
    const g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
    g.addColorStop(name==='disc' ? .77:.52,'white');g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    return tile;
}

export function images(redraw,report){
    const loaded=new Map(),failed=new Set();
    function raw(key){
        const image=new Image();
        image.src='textures/'+textures[key];
        return image.decode().then(()=>image);
    }
    function use(key){
        if(loaded.has(key))return loaded.get(key);
        loaded.set(key,null);
        const layers=key==='Earth'?['cloud','night']:[];
        Promise.all([raw(key),...layers.map(k=>raw(k).catch(()=>null))]).then(([image,cloud,night])=>{
            const tile=['disc','LMC','SMC','AndromedaGalaxy','TriangulumGalaxy'].includes(key)?
                icon(key,image):hemisphere(key,image,{cloud,night});
            loaded.set(key,tile);redraw();
        }).catch(()=>{failed.add(key);report(failed.size)});
        return null;
    }
    return {use,retry(){
        for(const key of failed){loaded.delete(key);use(key)}
        failed.clear();report(0);
    }};
}

const sprites=new Map();
export function star(ctx,x,y,r,tint){
    if(!sprites.has(tint)){
        const tile=surface(128),c=tile.getContext('2d');
        const g=c.createRadialGradient(64,64,0,64,64,64);
        for(const [k,a] of [[0,'#ffffff'],[.048,'#fffbee'],[.08,tint],[.105,tint+'94'],[.18,tint+'4f'],[.4,tint+'19'],[1,tint+'00']])g.addColorStop(k,a);
        c.fillStyle=g;c.fillRect(0,0,128,128);
        sprites.set(tint,tile);
    }
    ctx.drawImage(sprites.get(tint),x-10*r,y-10*r,r*20,r*20);
}
export function sphere(ctx,image,id,x,y,r,colour){
    ctx.save();
    ctx.translate(x,y);
    if(id==='Earth'&&r>8){
        const edge=ctx.createRadialGradient(0,0,r*.97,0,0,r*1.17);
        edge.addColorStop(0,'#499dffb0');edge.addColorStop(.19,'#3384f440');edge.addColorStop(.6,'#286bce0c');edge.addColorStop(1,'#338aff00');
        ctx.fillStyle=edge;ctx.fillRect(-r*1.18,-r*1.18,r*2.36,r*2.36);
    }
    if(id==='Saturn'){
        ctx.strokeStyle='#f7dc9aaf';ctx.lineWidth=r*.52;
        ctx.beginPath();ctx.ellipse(0,0,r*1.72,r*.53,-.42,0,Math.PI*2);ctx.stroke();
    }
    if(image)ctx.drawImage(image,-r,-r,2*r,2*r);
    else{
        const g=ctx.createRadialGradient(-.38*r,-.35*r,0,0,0,r);
        g.addColorStop(0,'#ffffff');g.addColorStop(.34,colour);g.addColorStop(1,'#141b28');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
}
