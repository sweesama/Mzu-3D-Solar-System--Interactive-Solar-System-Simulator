// Source metadata are from the ESA/Hubble, ESA/Webb and ESO image pages
// linked in local-group.js. Coordinates are RA (h m s), Dec (d m s),
// width and height (arcmin), then the clockwise angle of north from up.
// The published angles are rounded. The boxes are guides, not pixel masks.
const frames={
    AndromedaGalaxy:[
        [0,43,.56,41,15,34.71,361.93,234.08,-1.9],     // heic1112f
        [0,44,36.99,41,35,33.81,57.98,18.54,123.5]    // heic1502a
    ],
    TriangulumGalaxy:[
        [1,33,52.12,30,40,26.17,68.01,57.04,-90],     // eso1424a
        [1,34,33.94,30,46,57.12,2.16,1.76,65.3]       // weic2407a
    ],
    LMC:[
        [5,29,9.86,-69,10,41.17,242.21,264.71,.3],    // lmc-schmidt-1986-6000p
        [5,38,47.61,-69,5,42.96]                       // weic2212a, centre only
    ],
    SMC:[
        [0,59,17.90,-72,10,47.98,222.57,231.42,-178.1], // eso1008b
        [0,59,4.32,-72,10,25.70,4.11,5.96,5.4]         // weic2301a
    ]
};
const rad=Math.PI/180;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function basis([h,m,s,d,am,as,width,height,angle]){
    const ra=15*rad*(h+m/60+s/3600);
    const dec=rad*(d+Math.sign(d)*(am/60+as/3600));
    const c=Math.cos(ra),r=Math.sin(ra),u=Math.sin(dec),v=Math.cos(dec);
    const centre=[v*c,v*r,u];
    if(angle===undefined)return {centre};
    const north=[-u*c,-u*r,v],east=[-r,c,0];
    const a=Math.cos(rad*angle),b=Math.sin(rad*angle);
    // On a north-up plate east points left. Image y increases downwards.
    const x=north.map((n,i)=>b*n-a*east[i]);
    const y=north.map((n,i)=>-a*n-b*east[i]);
    return {centre,x,y,w:2*Math.tan(width*rad/120),h:2*Math.tan(height*rad/120)};
}
export function fieldPosition(id){
    const [wide,detail]=frames[id].map(basis);
    function project(p){
        const z=dot(p,wide.centre);
        return [.5+dot(p,wide.x)/(z*wide.w),.5+dot(p,wide.y)/(z*wide.h)];
    }
    const corners=detail.x?[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>project(
        detail.centre.map((n,i)=>n+(u-.5)*detail.w*detail.x[i]+(v-.5)*detail.h*detail.y[i])
    )):[];
    return {centre:project(detail.centre),corners};
}
