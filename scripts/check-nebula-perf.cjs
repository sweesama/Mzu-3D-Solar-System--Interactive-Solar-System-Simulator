'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const viewer=read('nebula-viewer.js');
const nursery=read('nursery-viewer.js');

// Exercise sampling with high-DPR touch input and a synthetic 3D scene.
// The last frame must return to full detail even on the slowest tier.
const parameters=Object.fromEntries(['steps','layers','scale','alignment','extras'].map(k=>[k,{value:128}]));
let dpr=1;
const context={
    innerWidth:360,innerHeight:740,devicePixelRatio:3,
    renderer:{getPixelRatio:()=>dpr,setPixelRatio:n=>{dpr=n;context.renderer.domElement.height=Math.round(n*740)},domElement:{}},
    cloud:parameters,camera:{position:{x:0,y:0,z:10},projectionMatrix:{elements:{5:2}}},
    view:{eye:10},THREE:{MathUtils:{smoothstep:()=>0}},casa:false,animating:false,stars:{}
};
vm.runInNewContext(viewer.slice(viewer.indexOf('let lowDevice='),viewer.indexOf('function interaction()'))+
    'lowDevice=true;skyDprUniform=stars;',context);
for(let i=0;i<50;i++)context.adjustSampling(true,.016);
assert.equal(dpr,1.15);
assert.equal(context.stars.value,dpr);
for(let i=0;i<12;i++)context.adjustSampling(true,.1);
assert.ok(dpr<1);
assert.equal(context.stars.value,dpr);
assert.equal(parameters.scale.value,context.renderer.domElement.height);
assert.ok(parameters.steps.value<parameters.layers.value);
context.adjustSampling(false,.02);
assert.equal(parameters.steps.value,parameters.layers.value);
assert.equal(dpr,1.65);
assert.equal(context.stars.value,dpr);

const budget=nursery.slice(nursery.indexOf('    const budget=orbital'),nursery.indexOf('    const w=Math.round(innerWidth*scale)'));
function sample(fast){
    return vm.runInNewContext(budget+'\nscale;',{
        orbital:true,flat:true,small:true,fast,quality:1,engine3d:true,devicePixelRatio:3,innerWidth:320,innerHeight:568
    });
}
assert.equal(sample(true),1.35);
assert.equal(sample(false),2);
console.log('Passed point sizing, adaptive samples and full-resolution settled photos');
