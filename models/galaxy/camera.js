// Distances are kpc. +X points towards l=0, +Y towards l=90, +Z towards
// Galactic north. In plan, screen right is -Y and screen up is +X.
const rad=Math.PI/180;
export function viewBasis({az=0,el=90,span=40,target=[0,0,0],offset=[0,0],scale=1,angle=51},w,h){
    const s=Math.sin(az*rad),c=Math.cos(az*rad);
    const u=Math.sin(el*rad),v=Math.cos(el*rad);
    const right=[s,-c,0],above=[u*c,u*s,v],forward=[v*c,v*s,-u];
    const half=Math.tan(angle*rad*.5);
    const distance=span*.5/half;
    const eye=target.map((x,i)=>x-distance*forward[i]);
    const side=Math.min(w,h)*scale;
    const extent=[w*half/side,h*half/side];
    return {right,above,forward,eye,extent,offset};
}
export function project(point,view){
    const delta=point.map((x,i)=>x-view.eye[i]);
    const dot=q=>q[0]*delta[0]+q[1]*delta[1]+q[2]*delta[2];
    const z=dot(view.forward);
    if(z<1.e-5)return null;
    return [dot(view.right)/z/view.extent[0]+view.offset[0],dot(view.above)/z/view.extent[1]+view.offset[1],z];
}

export const lyPerKpc=3261.56;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const wrap=angle=>((angle%360)+360)%360;

// The centre belongs to the aligned face-on diagram. As in the original
// plate, it differs slightly from the measured sightline to Sagittarius A*.
export function landmarks(places,centre){
    const result=new Map([
        ['overview',{id:'overview',at:[0,0,0]}],
        ['edge',{id:'edge',at:[0,0,0]}],
        ['sun',{id:'sun',at:[-centre.ly/lyPerKpc,0,0],ly:0}],
        ['center',{id:'center',at:[0,0,0],ly:centre.ly}]
    ]);
    for(const {entry:e} of places){
        const [x,y,z]=NearbyScene.position(e.ra,e.dec,e.ly);
        result.set(e.id,{id:e.id,ly:e.ly,height:z,spot:true,
            at:[(x-centre.ly)/lyPerKpc,y/lyPerKpc,z/lyPerKpc]});
    }
    return result;
}

export function preset(focus,axis='angle'){
    const all=focus.id==='overview'||focus.id==='edge';
    const target=focus.at;
    const span=focus.spot?4.6:focus.id==='sun'?8.2:8.9;
    if(axis==='top')return {az:0,el:90,span:all?39:span,target};
    // Looking along +Y separates the Sun and centre in an edge-on view.
    if(axis==='side')return {az:90,el:0,span:all?29:focus.spot?Math.max(1,Math.abs(target[2])*3.2):span,target};
    if(all)return {az:318,el:24,span:22.5,target};
    return {az:focus.spot?23:322,el:focus.id==='center'?36:23,span,target};
}

export function restore(focus,query){
    const pose=preset(focus,focus.id==='edge'?'side':'angle');
    const read=(value,low,high,fallback)=>{
        if(typeof value!=='string'||!/^-?\d{1,5}(?:\.\d{1,3})?$/.test(value))return fallback;
        const n=Number(value);
        return n>=low&&n<=high?n:fallback;
    };
    pose.az=wrap(read(query.maz,0,360,pose.az));
    pose.el=read(query.mel,-90,90,pose.el);
    pose.span=read(query.mpc,1000,60000,pose.span*1000)/1000;
    return pose;
}

// Explicit route allowlist. No observer name, free text, referrer or URL.
export function parameters(pose,dust,pins){
    const q={mw3d:'1',maz:String(wrap(+pose.az.toFixed(2)).toFixed(2)),
        mel:String(+pose.el.toFixed(2)),mpc:String(Math.round(1000*pose.span))};
    if(!dust)q.mdust='0';
    if(!pins)q.mpins='0';
    return q;
}
