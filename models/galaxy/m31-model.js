import {viewBasis,clamp} from './camera.js?v=2026122721';
const rad=Math.PI/180;
export const scale=1.5; // kpc per unit of the volume renderer
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((n,i)=>mix(n,b[i],t));

// Follow one reversible track. No time-dependent drift or texture rotation.
// Axes run along the NE major axis and towards the near NW minor axis.
export function camera(step,yaw,pitch,focus,w,h){
    const ratio=w/h,fit=Math.max(1,1.54/Math.max(1,ratio));
    const [x,y]=focus,az=Math.atan2(-y,-x)/rad;
    const along=t=>[x*t,y*t,0];
    const face=ratio<1.2?1:.48;
    const heading=az-9;
    const distance=3.84*.5/Math.tan(24*rad)*Math.cos(3.1*rad);
    // At the in-disk stop the projected camera position, not just the
    // target reticle, coincides with the selected region's midplane XY.
    const look=[x+distance*Math.cos(heading*rad),y+distance*Math.sin(heading*rad),0];
    const center=[0,0,0];
    // span (kpc), azimuth, elevation, camera roll, gaze point, exposure
    const route=[
        [36*fit,-90,-13,face,center,1.37],
        [58,-68,-78,0,center,1.23],
        [13.6,az-54,-39,.06,along(1),1.24],
        [3.84,heading,-3.1,0,look,1.27],
        [3.25,az+24,-24,0,center,.9]
    ];
    const i=Math.min(3,Math.floor(step/8)),f=step/8-i,u=f*f*(3-2*f);
    const a=route[i],b=route[i+1],get=k=>mix(a[k],b[k],u);
    const target=blend(a[4],b[4],u).map(v=>v/scale);
    const span=a[0]*Math.pow(b[0]/a[0],u)/scale;
    // Follow the same warp as the star sampler at outer survey positions.
    const r=Math.hypot(x,y)/scale,t=clamp((r-8.5)/9.5,0,1);
    const warp=.54*t*t*(3-2*t)*(y+.31*x)/Math.max(1,Math.hypot(x,y));
    target[2]=warp*(i===0?0:i===1?u:i===2?1:1-u);
    const pose={span,az:get(1)+yaw,el:clamp(get(2)+pitch,-89.85,89.85),target,
        viewportWidth:w,viewportHeight:h,exposure:get(5),angle:mix([11,27,48,48,34][i],[27,48,48,34][i],u),offset:[0,.028]};
    const basis=viewBasis(pose,w,h);
    const {right,above}=basis,roll=get(3),c=Math.cos(roll),s=Math.sin(roll);
    basis.right=right.map((v,k)=>v*c+above[k]*s);
    basis.above=above.map((v,k)=>v*c-right[k]*s);
    pose.basis=basis;
    return pose;
}

// Small-field tangent approximation to the PHAST sky grid. See README.
export function locate(i,j){
    const east=(9.8775494+i*1.060347/110-10.6847)*rad*785*Math.cos(41.26875*rad);
    const north=(40.4272275+j*.8530184/117-41.26875)*rad*785;
    const sin=Math.sin(38*rad),cos=Math.cos(38*rad);
    return [east*sin+north*cos,(north*sin-east*cos)/Math.cos(77*rad)];
}
export function population(signal,count){
    const worker=new Worker(new URL('./m31-worker.js?v=2026123023',import.meta.url),{type:'module'});
    let stop;
    return new Promise((resolve,reject)=>{
        stop=()=>reject(signal.reason);
        signal.addEventListener('abort',stop,{once:true});
        worker.onerror=e=>{e.preventDefault();reject(Error('M31 worker unavailable'))};
        worker.onmessageerror=()=>reject(Error('Could not sample M31'));
        worker.onmessage=({data:{field,stars}})=>{
            if(field.byteLength!==4456448||stars.byteLength!==16*count)return reject(Error('M31 data incomplete'));
            resolve({cells:new Uint8Array(field),stars});
        };
        worker.postMessage(count);
    }).finally(()=>{worker.terminate();signal.removeEventListener('abort',stop)});
}