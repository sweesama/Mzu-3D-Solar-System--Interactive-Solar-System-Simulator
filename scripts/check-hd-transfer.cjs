'use strict';
// Verify the release bytes and the real browser downloader, without a network.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const build=require('./build-hd.cjs');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name));
const output=new Map();
const catalog=build(read('hd-transfer.js'),read,(name,bytes)=>output.set('/'+name,bytes));
const moduleURL='https://local.test/hd-transfer.js';
const code=output.get('/hd-transfer.js').toString().replaceAll('import.meta.url',JSON.stringify(moduleURL));
async function test(){
    const {fetchHD}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
    for(const [src,spec] of Object.entries(catalog)){
        const attempts=new Map(),progress=[];
        const broken='/models/hd/'+spec.parts[1]+'.bin';
        let active=0, peak=0;
        global.fetch=async(url,{signal})=>{
            assert(!signal.aborted);
            const name=new URL(url).pathname;
            assert(output.has(name),name);
            const b=output.get(name);
            assert(b.length<=1024*1024);
            const number=(attempts.get(name)||0)+1;
            attempts.set(name,number);
            peak=Math.max(++active,peak);
            await new Promise(resolve=>setTimeout(resolve,5));
            active--;
            // Truncate just one part halfway, like a dropped connection.
            return new Response(name===broken&&number===1?b.subarray(0,b.length/2):b);
        };
        const actual=await fetchHD(src,{progress:(done,total)=>{assert.equal(total,spec.length);progress.push(done)}});
        assert(read(src).equals(Buffer.from(actual)),src);
        assert.equal(progress.at(-1),spec.length);
        assert(progress.every((v,i)=>v>0&&(!i||v>=progress[i-1])));
        assert.equal(peak,2);
        assert.equal(attempts.size,spec.parts.length);
        for(const [name,count] of attempts)assert.equal(count,name===broken?2:1);
        console.log(src,spec.length,'transferred bytes,',actual.byteLength,'original bytes,',attempts.size,'parts, only the interrupted part retried');
    }
    const src=Object.keys(catalog)[0];
    let aborted=0;
    global.fetch=(url,{signal})=>new Promise((resolve,reject)=>{
        signal.addEventListener('abort',()=>{aborted++;reject(signal.reason)},{once:true});
    });
    const c=new AbortController();
    const pending=fetchHD(src,{signal:c.signal});
    c.abort();
    await assert.rejects(pending,{name:'AbortError'});
    assert.equal(aborted,2);
    const original=global.DecompressionStream;
    global.DecompressionStream=undefined;
    global.fetch=async url=>{assert.equal(new URL(url).pathname,src);return new Response(read(src))};
    assert(read(src).equals(Buffer.from(await fetchHD(src))));
    global.DecompressionStream=original;
    console.log('Cancellation stops both requests and older browsers keep full resolution');
}
test().catch(err=>{console.error(err.message,err.stack?.split('\n').slice(1).map(x=>x.slice(0,120)));process.exitCode=1});
