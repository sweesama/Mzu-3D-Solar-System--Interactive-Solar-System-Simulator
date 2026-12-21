'use strict';
// Offline preparation. Download the original GLB from
// https://science.nasa.gov/3d-resources/cassiopeia-a-supernova/
// NASA / T. Delaney. Run from the project root with the GLB path as argument.
// Convert the triangle surface to occupied cells of a 256^3 cube. Store
// only nonempty cells as unsigned bytes X,Y,Z and a square-root area weight.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const file = fs.readFileSync(process.argv[2]);
assert.equal(file.toString('ascii',0,4),'glTF');
const length = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20,20+length));
const primitive = gltf.meshes[0].primitives[0];
const compressed = primitive.extensions.KHR_draco_mesh_compression;
const view = gltf.bufferViews[compressed.bufferView];
const start = 28+length+(view.byteOffset||0);
const data = new Int8Array(file.buffer,file.byteOffset+start,view.byteLength);
const decoder = fs.readFileSync('vendor/draco/draco_decoder.js','utf8');
const init = vm.runInNewContext(decoder+';DracoDecoderModule',
    {console,process,require,__dirname,setTimeout,clearTimeout});

init().then(d=>{
    const reader=new d.Decoder(), buffer=new d.DecoderBuffer(), mesh=new d.Mesh();
    buffer.Init(data,data.length);
    const status=reader.DecodeBufferToMesh(buffer,mesh);
    if(!status.ok())throw Error(status.error_msg());
    const positions=new d.DracoFloat32Array();
    reader.GetAttributeFloatForAllPoints(mesh,reader.GetAttributeByUniqueId(mesh,compressed.attributes.POSITION),positions);
    assert.equal(positions.size(),1677130*3);
    const p=new Float32Array(positions.size());
    // Orient the longer pair of ejecta plumes NE/SW in the reference view.
    // The registration is approximate. The model does not contain an ephemeris.
    for(let i=0;i<p.length;i+=3) {
        p[i]=128-positions.GetValue(i)*12.8;
        p[i+1]=128+positions.GetValue(i+1)*12.8;
        p[i+2]=128-positions.GetValue(i+2)*12.8;
    }
    const face=new d.DracoInt32Array(), field=new Float32Array(256**3);
    let seed=1680;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<mesh.num_faces();i++){
        reader.GetFaceFromMesh(mesh,i,face);
        const a=face.GetValue(0)*3,b=face.GetValue(1)*3,c=face.GetValue(2)*3;
        const x=p[a],y=p[a+1],z=p[a+2];
        const ux=p[b]-x,uy=p[b+1]-y,uz=p[b+2]-z;
        const vx=p[c]-x,vy=p[c+1]-y,vz=p[c+2]-z;
        const area=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
        const count=Math.max(1,Math.ceil(area*6));
        for(let j=0;j<count;j++){
            const u=Math.sqrt((j+random())/count),v=random()*u;
            const ix=Math.floor(x+(u-v)*ux+v*vx);
            const iy=Math.floor(y+(u-v)*uy+v*vy);
            const iz=Math.floor(z+(u-v)*uz+v*vz);
            field[ix+(iy<<8)+(iz<<16)]+=area/count;
        }
    }
    let cells=0;
    for(const mass of field)if(mass>0)cells++;
    const output=Buffer.alloc(4*cells);
    let offset=0;
    for(let i=0;i<field.length;i++){
        if(!field[i])continue;
        output.writeUIntLE(i,offset,3);
        output[offset+3]=Math.max(1,Math.min(255,Math.round(96*Math.sqrt(field[i]))));
        offset+=4;
    }
    console.log({faces:mesh.num_faces(),cells,bytes:output.length});
    fs.writeFileSync('models/cassiopeia-a.bin',output);
    for(const obj of [face,positions,reader,buffer,mesh])d.destroy(obj);
});
