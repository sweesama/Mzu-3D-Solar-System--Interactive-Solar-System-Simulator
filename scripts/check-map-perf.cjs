'use strict';

// Decode small synthetic images to exercise the real cache without WebGL.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.resolve(__dirname,'../galaxy-view.js'),'utf8');
function create(deviceMemory,saveData){
    let release;
    const delayed=new Promise(resolve=>{release=resolve});
    let failures=0;
    class Image {
        decode(){
            if(this.src==='slow')return delayed;
            if(this.src==='broken'&&!failures++)return Promise.reject(new Error('offline'));
            return Promise.resolve();
        }
    }
    const snippet=source.slice(source.indexOf('    const cache=new Map();'),source.indexOf('    const marks=new Map();'))+
        source.slice(source.indexOf('    function fetchPlate('),source.indexOf('    function detail()'));
    const api=vm.runInNewContext(snippet+`
        let plate;
        ({cache,fetchPlate,show(image){plate=image;trimPlateCache()}});
    `,{navigator:{deviceMemory,connection:{saveData}},Image,pathFor:x=>x});
    return {...api,release};
}
(async()=>{
    for(const [ram,save,limit] of [[2,false,2],[8,true,2],[8,false,4]]){
        const {cache,fetchPlate,release,show}=create(ram,save);
        const slow=fetchPlate('slow');
        assert.equal(slow,fetchPlate('slow'));
        for(const band of ['face','edge','hubble','chandra','spitzer','core']) {
            const image=await fetchPlate(band);
            show(image);
            assert.equal(await fetchPlate(band),image);
            assert.equal(fetchPlate('slow'),slow);
        }
        release();
        await slow;
        assert.ok(cache.has('core'),'late completion evicted the active image');
        assert.ok(cache.size<=limit);
        await assert.rejects(fetchPlate('broken'));
        assert.ok(!cache.has('broken'));
        const detail=await fetchPlate('detail');
        for(const band of ['broken','edge','core','face','combo'])show(await fetchPlate(band));
        assert.equal(cache.size,limit);
        assert.equal(await fetchPlate('detail'),detail);
        if(limit===4){
            await fetchPlate('core');
            show(await fetchPlate('edge'));
            assert.ok(cache.has('core')&&!cache.has('face'),'evict least recently viewed first');
        }
    }
    console.log('Passed map cache limits, current plate, LRU, retry and pending request checks');
})().catch(e=>{console.error(e);process.exitCode=1});
