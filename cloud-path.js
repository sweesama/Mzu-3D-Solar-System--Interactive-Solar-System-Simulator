// World unit = one half of the longest side of the cropped data set.
// Display axes are (-X, Z, Y) in heliocentric Galactic Cartesian coordinates.
function position({center,scale},[x,y,z]){
    return [(center[0]-x)/scale,(z-center[2])/scale,(y-center[1])/scale];
}
export function pathFor(id,volume){
    if(id==='G292')return g292Path;
    if(id==='E0102')return [
        [0,.03,2.19,0,0],
        [-.48,.18,.81,.39,-.24],
        [.02,.03,.005,1.56,-.09],
        [.39,-.12,-.43,2.51,.2],
        [.92,-.21,-2.1,3.56,.075]
    ];
    // x,y,z plus unwrapped yaw and pitch in radians. Waypoints are camera
    // choices. The middle two dust stops use published catalogue peaks.
    if(id==='Homunculus')return [
        [-1.22,.76,1.94,.56,-.34],
        [-.56,.055,.125,1.23,-.15],
        [0,0,0,1.08,.09],
        [.54,-.04,-.085,4.39,.12],
        [1.37,-.54,-1.95,3.754,.185]
    ];
    const peak=position(volume,volume.peak);
    if(id==='Orion')return [
        [-.94,.61,2.15,.41,-.27],
        [-.58,.015,.54,.57,-.32],
        [...peak,1.69,.4],
        [...position(volume,[-389.98723,-196.162179,-122.441115]),4.65,-.34],
        [1.33,-.49,-1.97,3.735,.18]
    ];
    return [
        [-1.44,.54,1.91,.65,-.27],
        [-.36,-.04,.42,.87,-.16],
        [...peak,.38,.45],
        [...position(volume,[-1162.431949,-614.48863,-41.281486]),3.48,-.39],
        [1.58,-.74,-1.71,3.89,.26]
    ];
}
// Cubic Hermite interpolation, limiting the slope near a change of
// direction. This keeps stops exact and the camera inside each segment.
function slope(a,b,c){
    const u=b-a,v=c-b;
    return u*v<=0?0:2*u*v/(u+v);
}
export function poseAt(path,progress){
    const s=progress*(path.length-1),i=Math.min(path.length-2,Math.floor(s)),t=s-i;
    const point=path[i].map((a,j)=>{
        const b=path[i+1][j];
        const m=slope(path[Math.max(0,i-1)][j],a,b);
        const n=slope(a,b,path[Math.min(path.length-1,i+2)][j]);
        return a+(b-a)*t*t*(3-2*t)+t*(1-t)*(m*(1-t)-n*t);
    });
    return {eye:point.slice(0,3),yaw:point[3],pitch:point[4]};
}
export function axes({eye,yaw,pitch}){
    const s=Math.sin(yaw),c=Math.cos(yaw),v=Math.sin(pitch),h=Math.cos(pitch);
    return {eye,forward:[s*h,v,-c*h],right:[c,0,s],up:[-s*v,h,c*v]};
}
export function extinction({dims,half,field,floor,ceiling},eye){
    if(eye.some((p,i)=>Math.abs(p)>half[i]))return null;
    const xyz=eye.map((p,i)=>Math.min(dims[i]-1,Math.max(0,(p/half[i]+1)*dims[i]/2-.5)));
    const base=xyz.map(Math.floor),frac=xyz.map((p,i)=>p-base[i]);
    let value=0;
    for(let corner=0;corner<8;corner++){
        let weight=1,index=0;
        for(let j=2;j>=0;j--){
            const bit=(corner>>j)&1;
            index=index*dims[j]+base[j]+bit;
            weight*=bit?frac[j]:1-frac[j];
        }
        if(weight<1e-9)continue;
        if(!field[index])return null;
        value+=weight*(field[index]-1)/254;
    }
    return 10**(floor+value*(ceiling-floor));
}

// Top-down maximum projection of the same field, cached per target.
// The small locator keeps the camera visible even during free flight.
export function locator(canvas,volume,path){
    const {dims:[w,h,d],field,half}=volume.kind==='mesh'?meshProjection(volume):volume;
    const ctx=canvas.getContext('2d'),map=document.createElement('canvas');
    map.width=w;map.height=d;
    const c=map.getContext('2d'),im=c.createImageData(w,d);
    for(let z=0;z<d;z++)for(let x=0;x<w;x++){
        let m=0;
        for(let y=0;y<h;y++)m=Math.max(m,field[x+w*(y+h*z)]);
        const i=4*(z*w+x);
        im.data[i]=140;im.data[i+1]=194;im.data[i+2]=228;
        im.data[i+3]=Math.max(0,Math.min(180,(m-90)*1.65));
    }
    c.putImageData(im,0,0);
    const track=Array.from({length:81},(_,i)=>poseAt(path,i/80).eye);
    return ({eye,forward},section=0)=>{
        const scale=Math.min(124,137/Math.max(Math.abs(eye[0]),Math.abs(eye[2]),1));
        const xy=p=>[160+p[0]*scale,148+p[2]*scale];
        ctx.clearRect(0,0,320,296);
        const a=scale*half[0],b=scale*half[2];
        ctx.drawImage(map,160-a,148-b,a*2,b*2);
        ctx.lineWidth=2;ctx.strokeStyle='#c0d6f63a';ctx.strokeRect(160-a,148-b,2*a,2*b);
        if(section>0){
            const y=148+b*(1-2*section);
            ctx.fillStyle="#040811ba";ctx.fillRect(160-a,y,2*a,2*b*section);
            ctx.fillStyle="#ffd582";ctx.fillRect(160-a,y-1,2*a,3);
        }
        ctx.beginPath();
        for(const p of track)ctx.lineTo(...xy(p));
        ctx.setLineDash([6,6]);ctx.strokeStyle='#ffda96b0';ctx.stroke();ctx.setLineDash([]);
        const [x,y]=xy(eye),angle=Math.atan2(forward[2],forward[0]);
        ctx.fillStyle='#ffcb724d';ctx.beginPath();ctx.moveTo(x,y);
        ctx.arc(x,y,56,angle-.58,angle+.58);ctx.fill();
        ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fillStyle='#ffd899';
        ctx.fill();ctx.strokeStyle='#201308';ctx.stroke();
    };
}

// The positions are normalized mesh units. They carry no parsec scale.
const g292Path=[
    [0,.08,3.02,0,-.047],
    [-.62,.16,1.04,.48,-.16],
    [-.055,.04,.04,1.32,.10],
    [.34,-.12,-.53,2.52,.17],
    [1.1,-.35,-2.82,3.51,.09]
];

function meshProjection({vertices,field,half}){
    // XZ projection of actual vertices for the locator, independent of
    // camera orientation. The orange line represents the world-Z cut.
    const view=new DataView(field.buffer,field.byteOffset);
    const w=86,d=86,grid=new Uint8Array(w*d);
    for(let i=0;i<vertices;i++){
        const coord=k=>view.getInt16(i*10+k,true)/32767;
        const x=Math.round((1+coord(0)/half[0])*.5*(w-1));
        const z=Math.round((1+coord(4)/half[2])*.5*(d-1));
        const j=x+w*z;
        grid[j]=Math.min(245,grid[j]+75);
    }
    const projected=grid.slice();
    for(let i=w+1;i<grid.length-w-1;i++){
        projected[i]=Math.round((grid[i]*4+grid[i-1]+grid[i+1]+grid[i-w]+grid[i+w])/8);
    }
    return {half,dims:[w,1,d],field:projected};
}

// Rotate the camera as a rigid frame about the object when outside.
// In the interior, the eye remains fixed for a first-person look around.
export function orbit(pose,before){
    const after=axes(pose);
    const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
    pose.eye=pose.eye.map((_,i)=>['forward','right','up'].reduce(
        (sum,k)=>sum+dot(before.eye,before[k])*after[k][i],0));
}
