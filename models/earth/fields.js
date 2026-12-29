import {upload} from './optics.js?v=2026122904';

// Optional optical data. The ordinary orbit reuses all three existing textures.
const sources={
    'day.webp': 'X3DnZvpGkkurwrl5Kl4yiJQMF0vJdshNWdvJnhpYTho=',
    'coverage.webp': '83jwKer+qHqyyiBfVauAjVNOtnX3g5ke6ZzzhiOKtfA=',
    'puffs.bin': 'EXq9CbpZEaZURs0GZnpswJP1TK2+6fnqMjqc4SorDP4=',
    'relief.bin': 'JdUyxhIg6rpcFOFtS0+doHh+QraqUNLsiCBP6jofers=',
    'cities.bin': 'Cn3ECp7oIQl/iAeVm0XMMurOOey8to6TQyy4WVgRIh8='
};
export async function readDetail(T,signal,renderer){
    const owned=[];
    const url=name=>new URL(name+'?v=2026122704',import.meta.url);
    const texture=t=>{
        owned.push(t);
        t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;
        t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;
        t.encoding=T.LinearEncoding;
        t.generateMipmaps=true;
        t.needsUpdate=true;
        return t;
    };
    const get=async name=>{
        const response=await fetch(url(name),{signal,integrity:'sha256-'+sources[name]});
        if(!response.ok)throw Error('Earth field '+response.status);
        return response;
    };
    const picture=async(name,mono=false)=>{
        const image=new Image();
        const response=await get(name);
        const blob=await response.blob();
        const href=URL.createObjectURL(blob);
        try{
            image.src=href;await image.decode();
        }finally{URL.revokeObjectURL(href)}
        if(signal.aborted)throw signal.reason;
        if(image.naturalWidth!==4096||image.naturalHeight!==2048)throw Error('Wrong orbit grid size');
        const t=texture(new T.Texture(image));
        if(mono){t.format=T.RedFormat;t.internalFormat='R8'}
        return t;
    };
    const noise=async()=>{
        const r=await get('puffs.bin');
        const bytes=new Uint8Array(await r.arrayBuffer());
        if(bytes.length!==64**3)throw Error('Incomplete orbit weather');
        if(signal.aborted)throw signal.reason;
        const t=new T.DataTexture3D(bytes,64,64,64);
        owned.push(t);
        t.format=T.RedFormat;t.internalFormat='R8';
        t.type=T.UnsignedByteType;
        t.magFilter=t.minFilter=T.LinearFilter;
        t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;
        t.unpackAlignment=1;
        t.needsUpdate=true;
        return t;
    };
    const unpack=async(name,size)=>{
        const r=await get(name);
        const bytes=new Uint8Array(size);
        const reader=r.body.pipeThrough(new DecompressionStream('gzip')).getReader();
        let i=0;
        try{
            for(;;){
                const {value,done}=await reader.read();
                if(done)break;
                if(value.length>bytes.length-i){
                    await reader.cancel();
                    throw Error('Orbit data overflow');
                }
                bytes.set(value,i);
                i+=value.length;
            }
        }finally{reader.releaseLock()}
        if(i!==bytes.length)throw Error('Orbit field incomplete');
        if(signal.aborted)throw signal.reason;
        return bytes;
    };
    const data=(bytes,width,height,mono=false)=>{
        const t=texture(new T.DataTexture(bytes,width,height,mono?T.RedFormat:T.RGBFormat,T.UnsignedByteType));
        t.internalFormat=mono?'R8':'RGB8';
        t.unpackAlignment=1;
        return t;
    };
    const relief=async()=>data(await unpack('relief.bin',4096*2048*3),4096,2048);
    const lights=async()=>{
        const size=1350*675*3;
        const store=await unpack('cities.bin',size+2816*2816);
        const index=data(store.subarray(0,size),1350,675);
        const tiles=data(store.subarray(size),2816,2816,true);
        tiles.generateMipmaps=false;tiles.minFilter=T.LinearFilter;
        return {index,tiles};
    };
    const dispose=()=>{while(owned.length)owned.pop().dispose()};
    try{
        const maps=await Promise.allSettled([picture('day.webp'),picture('coverage.webp',true),relief(),noise(),lights()]);
        if(signal.aborted)throw signal.reason;
        for(const m of maps)if(m.status==='rejected')throw m.reason;
        for(const field of owned)upload(renderer,field);
        return {day:maps[0].value,weather:maps[1].value,relief:maps[2].value,noise:maps[3].value,...maps[4].value,dispose};
    }catch(e){dispose();throw e}
}
