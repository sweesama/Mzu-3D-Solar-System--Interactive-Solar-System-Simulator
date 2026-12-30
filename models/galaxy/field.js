const length=4456448;
const digest='9eb2b9853b9fb7f8511964fe3e0a136e703cf8120d0d2c8ad65ac3cbc777aec5';

export async function unpack(url,signal,length,expected){
    const response=await fetch(url,{signal});
    if(!response.ok||!response.body)throw Error('Galaxy data '+response.status);
    const input=response.body.pipeThrough(new DecompressionStream('gzip')).getReader();
    const bytes=new Uint8Array(length);
    let at=0;
    try{
        for(;;){
            const {value,done}=await input.read();
            if(done)break;
            if(value.length>length-at)throw Error('Galaxy field exceeds budget');
            bytes.set(value,at);
            at+=value.length;
        }
    }finally{
        input.releaseLock();
    }
    if(at!==length)throw Error('Incomplete Galaxy field');
    if(expected&&crypto.subtle){
        const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        if(Array.from(sum,b=>b.toString(16).padStart(2,'0')).join('')!==expected)
            throw Error('Wrong Galaxy field version');
    }
    return bytes.buffer;
}

export async function population(signal,count){
    if(!window.DecompressionStream)throw Error('Galaxy gzip unsupported');
    if(signal.aborted)throw signal.reason;
    const worker=new Worker(new URL('./sample.js?v=2026123019',import.meta.url),{type:'module'});
    let cancel,active=true;
    try{
        return await new Promise((resolve,reject)=>{
            cancel=()=>reject(signal.reason);
            signal.addEventListener('abort',cancel,{once:true});
            worker.onerror=e=>{e.preventDefault();reject(Error('Galaxy sampling failed'))};
            worker.onmessageerror=()=>reject(Error('Galaxy buffers unavailable'));
            worker.onmessage=({data})=>{
                if(data?.field?.byteLength!==length||data?.stars?.byteLength!==count*16){
                    reject(Error('Galaxy population size mismatch'));return;
                }
                resolve({cells:new Uint8Array(data.field),stars:data.stars});
            };
            // Overlap module loading with the field download and validation.
            const url=new URL('./density.bin?v=2026122723',import.meta.url);
            unpack(url,signal,length,digest).then(field=>{
                if(active&&!signal.aborted)worker.postMessage({field,count},[field]);
            }).catch(reject);
        });
    }finally{
        active=false;
        signal.removeEventListener('abort',cancel);
        worker.terminate();
    }
}
