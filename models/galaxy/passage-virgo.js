// Cantiello et al. (2024), ApJ 966, 145, doi:10.3847/1538-4357/ad3453.
// Selected columns and objects, rounded directions, CC BY 4.0.
// See README.md for selection, units, bridge landmarks and image credits.
import {viewBasis,project,lyPerKpc,clamp} from './camera.js?v=2026122721';
import {ramp,sunX} from './passage-stars.js?v=2026123020';

import {outward} from './edge.js?v=2026123101';
const mpc=1000*lyPerKpc;
const survey=[
[187.44485,8.00049,17.44,9.3,-5,"M49",0.85],
[187.70594,12.39112,16.72,9.6,-4,"M87",0.67],
[190.91653,11.5527,16.1,9.8,-5,"M60",0.76],
[188.51243,7.69931,18.78,10,-2],
[185.72879,15.82228,16.97,10.1,4],
[186.54898,12.94624,18.97,10.1,-5,"M86",1.11],
[189.20773,13.16298,17.47,10.2,2],
[186.2656,12.88698,17.57,10.3,-4,"M84",0.72],
[186.9402,13.00887,16.76,10.5,1],
[189.43139,11.81821,20.56,10.6,3],
[188.91588,12.55636,16.82,10.8,-5],
[190.50943,11.64695,15.84,10.8,-5],
[193.23323,11.23098,16.82,10.8,-2],
[187.12329,17.08502,17.08,10.9,2],
[183.97661,13.14946,18.5,11,3],
[188.86025,14.49635,19.06,11,3],
[187.45362,13.42944,17.01,11.1,-5],
[190.98577,13.12671,16.48,11.1,6],
[185.99101,16.69334,15.74,11.2,-2],
[186.86049,11.10768,16.65,11.2,-1],
[187.50917,13.63653,17.4,11.3,-2],
[187.01615,9.80371,14.63,11.4,-2],
[187.25016,13.97847,15.24,11.4,-2],
[187.26255,13.1838,17.45,11.5,-1],
[189.98315,10.17615,17.11,11.5,-1],
[193.0729,11.31386,15.81,11.5,-2],
[185.89702,16.72234,16.52,11.6,-1],
[191.93985,13.76281,17.54,11.6,5],
[184.93867,12.79826,15.94,11.8,-3],
[186.23097,11.7042,16.59,11.8,-1],
[186.44467,12.6619,17.34,11.8,3],
[186.91872,13.07898,17.14,11.8,-2],
[189.22242,7.24658,17.46,11.8,-2],
[189.23494,14.21734,19.53,11.8,6],
[191.13326,11.1905,15.01,11.9,-5],
[189.11243,11.43923,16.96,12,-5],
[185.38654,14.60614,15.23,12.1,5],
[186.71087,9.58426,16.59,12.1,-2],
[186.73511,15.0473,18.2,12.1,1],
[188.02597,11.17639,16.63,12.1,-2],
[190.30539,10.15565,17.16,12.1,-2],
[190.69762,11.44251,17.17,12.1,-3],
[187.36679,8.7498,16.19,12.2,0],
[187.57257,12.32856,17.46,12.2,-5],
[190.71822,13.25736,20.41,12.2,4],
[192.06301,10.98328,16.92,12.2,-2],
[192.77824,10.9121,17.81,12.2,-4],
[186.79863,9.42077,15.69,12.3,1],
[186.80558,12.73476,16,12.3,-1],
[189.37733,9.5551,17.14,12.3,-2],
[184.87738,14.87765,14.02,12.4,-3],
[186.34239,10.01679,16.27,12.4,2],
[186.63439,12.61071,16.31,12.4,2],
[186.76059,15.46147,16.56,12.4,0],
[184.29761,15.32404,18.81,12.5,4],
[187.18045,11.75503,15.77,12.5,-2],
[188.71189,15.55164,17.4,12.5,6],
[188.87743,12.22075,14.66,12.5,-2],
[185.32435,11.51066,17.46,12.6,6],
[185.42665,14.59495,15.06,12.6,5],
[185.63056,15.53791,16.08,12.6,2],
[185.77572,5.25035,15.56,12.6,-1],
[185.9125,7.054,19.92,12.6,-3],
[186.52977,13.112,16.35,12.6,3],
[187.47312,14.06858,16.38,12.6,-2],
[188.56616,13.07531,16.96,12.6,0],
[189.45162,5.36852,17.6,12.6,2],
[190.38645,7.31488,17.63,12.6,-2],
[185.6606,11.8009,17.19,12.7,2],
[186.30141,14.76217,17.7,12.7,-3],
[186.31144,15.60742,16.37,12.7,-3],
[186.35609,16.46995,18.22,12.7,1],
[187.88558,11.62475,15.46,12.7,-1],
[188.41547,9.17503,15.41,12.7,6],
[188.52532,11.32125,17.29,12.7,-2],
[190.23981,11.91217,15.64,12.7,1],
[185.52357,9.04366,16.15,12.8,3],
[186.42367,12.81052,18.88,12.8,-5],
[187.71771,16.75884,14.62,12.8,-5],
[185.41801,11.50316,18.73,12.9,8],
[186.69681,8.88459,14.39,12.9,6],
[187.23984,13.24193,16.97,12.9,-5],
[187.49615,12.34872,17.61,12.9,-3],
[187.71406,8.36001,16.06,12.9,0],
[188.90813,12.26399,17.07,12.9,-5],
[189.96631,15.29778,15.25,12.9,4],
[186.00631,12.20477,15.16,13,3],
[186.49648,15.67046,17.81,13,7],
[186.52981,16.18097,17.03,13,0],
[187.40757,7.82337,16.54,13,2],
[185.51718,12.7875,18.5,13.1,-2],
[186.66869,8.4357,16.02,13.1,-1],
[187.66934,9.01567,15.34,13.1,-1],
[191.12249,13.49856,16.65,13.1,0],
[188.04374,13.41936,17.12,13.2,1],
[187.74071,12.27098,17.03,13.3,-5],
[185.41154,15.74511,16.12,13.4,0],
[186.86408,12.29028,17.46,13.4,-2],
[187.33873,8.15662,14.45,13.4,-3],
[187.57658,13.57765,16.8,13.4,-2],
[188.27071,16.26552,16.59,13.4,-3],
[186.02094,11.21807,18.1,13.6,-2],
[186.92182,12.31589,16.33,13.6,-2],
[187.54305,10.77949,18.27,13.6,-5],
[188.05923,10.25146,15.72,13.6,-5],
[191.81376,10.20363,15.68,13.6,-4],
[184.71203,7.86198,17.05,13.7,-3],
[188.17001,12.77108,15.1,13.7,-5],
[189.95006,12.97395,15.75,13.8,-1],
[187.03587,12.09329,16.65,13.9,-4],
[190.31554,11.38725,13.85,13.9,-5],
[182.76137,12.10399,16.85,14,-5],
[186.7265,11.66394,16.63,14,-5],
[185.68036,8.19826,19.16,14.1,-5],
[190.22133,10.47561,16.48,14.1,10],
[186.49134,10.05378,16.03,14.2,-4],
[186.97847,8.0904,15.01,14.2,-4],
[190.53614,11.75427,15.18,14.2,-5],
[183.80235,14.43288,17.28,14.3,-2],
[186.82059,16.02446,16.27,14.3,-3],
[187.06196,11.78988,14.6,14.3,-4],
[187.63321,12.49016,17.38,14.3,-5],
[187.83415,14.11515,15.91,14.3,-5],
[185.58138,14.76077,16.08,14.4,-3],
[187.96388,12.65699,15.74,14.4,-5],
[190.24399,11.1845,14.77,14.4,-5],
[187.1738,12.91589,16.31,14.5,-2],
[188.09743,11.26296,15.37,14.5,-5],
[188.46508,13.32246,16.36,14.5,-4],
[189.22859,12.52013,16.52,14.5,-3],
[190.08201,15.93528,16.81,14.5,-3],
[186.6961,12.45397,16.37,14.6,-5],
[187.98304,12.17416,14.78,14.6,10],
[191.33508,13.69267,16.79,14.6,-4],
[182.78234,14.2748,14.82,14.7,-4],
[184.14045,13.0316,15.93,14.7,-4],
[185.67127,7.95038,19.89,14.7,-2],
[188.30838,12.85782,15.7,14.7,-4],
[188.30597,9.39733,17.49,14.8,-3],
[188.33246,12.85346,15.57,14.8,-4],
[189.76954,14.73107,14.22,14.8,-2],
[186.88144,9.59564,13.78,14.9,10],
[190.46655,9.40295,14.21,14.9,-3],
[187.37605,7.99286,15.59,15,-5],
[188.40709,7.87106,15.9,15,-4],
[188.54806,12.04897,14.43,15,-5],
[186.76284,12.56078,18.66,15.1,-5],
[187.05131,10.29765,14.32,15.1,-3],
[187.11691,12.82369,16.4,15.1,-5],
[190.7419,10.68196,15.97,15.1,-5],
[184.33188,11.94346,19.18,15.2,-5],
[187.69128,11.3432,16.48,15.2,-5],
[187.81555,12.33177,15.27,15.2,-5],
[188.13919,15.4154,15.58,15.2,-5],
[188.90522,12.38205,15.7,15.2,-5],
[191.83598,12.16643,15.5,15.2,-4],
[190.05579,12.87477,15.59,15.3,4],
[191.0501,12.94184,16.75,15.3,-4],
[188.02347,11.81766,19.93,15.4,10],
[188.09827,11.89337,14.05,15.4,10],
[188.01141,11.89008,16.51,15.5,-5],
[188.60436,12.90356,16.33,15.5,-5],
[189.52828,10.08239,15.97,15.5,-3],
[186.63836,12.74298,19.58,15.6,-5],
[187.34798,12.4508,17.23,15.7,-5],
[188.39436,11.26195,19.36,15.7,-3],
[188.5281,12.74157,19.8,15.7,-5],
[190.04688,9.89612,15.8,15.7,-5],
[186.92545,12.08965,15.2,15.8,-4],
[187.0985,13.19576,18.52,15.8,-5],
[187.96671,12.48181,19.13,15.8,-5],
[188.03993,15.30092,16.84,15.8,-5],
[190.31395,11.29848,16.07,15.8,-5],
[187.31189,12.97825,16.36,15.9,-5],
[188.30797,10.92858,16.43,15.9,-5],
[189.10325,10.38468,16.33,16,-5],
[187.41351,12.54824,17.63,16.1,-5],
[187.83095,12.73804,20.95,16.1,-4],
[188.05101,12.06153,17.63,16.1,-4],
[188.60853,11.91705,16.14,16.1,-5],
[187.02721,12.89814,17.32,16.3,-5],
[188.38186,9.45921,16.89,16.3,-5],
[186.78507,13.33574,17.45,16.4,-5],
[187.07809,11.70026,16.74,16.4,-5],
[187.54533,12.19543,17,16.4,-5],
[187.88896,12.06381,17.46,16.5,-4],
[188.00315,12.62032,16.25,16.5,-5],
[187.7043,13.22384,17.16,16.7,0],
[187.05348,10.52603,18.37,16.8,-5],
[188.03881,12.83894,20.28,16.8,-5],
[186.88338,11.61518,18.74,17,-3],
[187.83152,12.61152,19.72,17,-4],
[187.98498,11.97269,16.25,17,-5],
[188.4528,12.78004,19.84,17.3,-5],
[187.18713,12.80953,15.67,17.6,-5],
[186.59421,12.78639,16.45,17.7,-5],
[187.00185,11.94989,19.09,17.8,-5],
[187.71078,12.73659,16.97,17.8,-5],
[187.9704,12.26641,19.13,17.8,null],
[187.09736,11.57969,19.28,17.9,-5],
[187.79848,13.11435,15.43,18,-5],
[187.80288,13.12427,17.05,18,-5]
];
const landmarks=[
["NGC 253",11.89292,-25.29222,3.94],
["NGC 891",35.63667,42.34667,9.77],
["IC 342",56.70375,68.09583,3.28],
["NGC 2403",114.21417,65.59944,3.18],
["M81",148.88958,69.06667,3.63],
["M82",148.97458,69.6825,3.53],
["NGC 3115",151.30833,-7.71861,9.68],
["M66",170.0625,12.99139,10.28],
["M106",184.73958,47.30389,7.83],
["M104",189.99625,-11.62306,9.3],
["M94",192.72292,41.11944,4.66],
["NGC 4945",196.35875,-49.47111,3.8],
["NGC 5128",201.37042,-43.01667,3.75],
["M51",202.46958,47.23444,8.4],
["M83",204.25042,-29.86778,4.92],
["M101",210.80333,54.35056,7.38]
];

function galaxy(ra,dec,distance,mag,type,id,err){
    const at=NearbyScene.position(ra,dec,distance*1000);
    at[0]+=sunX;
    return {id,at,distance,err,mag,type};
}
const members=survey.map(row=>galaxy(...row));
const near=landmarks.map(([id,ra,dec,d])=>galaxy(ra,dec,d,10,2,id));
const centre=members.find(g=>g.id==='M87');
const mix=(a,b,k)=>a+(b-a)*k;
const point=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k));

// Roll the camera, not the catalogue. The same axes are used by the
// projected galaxies and the Milky Way volume. Trackball angles survive.
function frame(view,roll){
    const basis=viewBasis(view,view.viewportWidth,view.viewportHeight);
    const {right,above}=basis,c=Math.cos(roll),s=Math.sin(roll);
    basis.right=right.map((x,i)=>x*c+above[i]*s);
    basis.above=above.map((x,i)=>x*c-right[i]*s);
    return basis;
}
function pose(base,u){
    const {viewportWidth:width,viewportHeight:height}=base;
    const turn=ramp(0,.655,u),roll=1.545*turn;
    const mid=point(base.target,centre.at,.49);
    const end={...base,az:base.az-18,el:clamp(base.el-55,-89.5,89.5),target:mid};
    const axes=frame(end,1.545);
    // Fit both anchors, with headroom for labels, at the final orientation.
    // An unchanging drag offset always gives a monotonic zoom.
    let radius=14300;
    for(const pos of [base.target,centre.at]){
        const v=pos.map((x,i)=>x-mid[i]),dot=vec=>vec[0]*v[0]+vec[1]*v[1]+vec[2]*v[2];
        radius=Math.max(radius,Math.max(Math.abs(dot(axes.right))/(.70*axes.extent[0]),
            Math.abs(dot(axes.above))/(.50*axes.extent[1]))-dot(axes.forward));
    }
    const last=2*radius*Math.tan(base.angle*Math.PI/360);
    const span=base.span*Math.pow(last/base.span,u);
    const target=point(base.target,mid,ramp(0,.68,u)*Math.pow(span/last,1.45));
    // Look up the sightline while the Sun is still close to the centre,
    // then open the side view. Virgo enters in the distance instead of
    // suddenly appearing on the final wheel notch.
    const arc=ramp(.055,.64,u)*(1-ramp(.66,1,u));
    const view={span,target,az:base.az-18*turn,el:clamp(mix(base.el,end.el,turn)-32*arc,-89.5,89.5),angle:base.angle,
        offset:[0,mix(base.offset[1],.046,turn)],viewportWidth:width,viewportHeight:height,
        progress:u,localLabels:1-ramp(.015,.18,u),symbols:1-.83*ramp(.01,.94,u)};
    view.basis=frame(view,roll);
    // Symbols grow relative to the ruler. Keep their centres fixed.
    const scale=base.model.span*Math.pow(span/base.span,.23)/span;
    view.model={...view,span:span*scale,target:target.map(x=>x*scale),
        basis:{...view.basis,eye:view.basis.eye.map(x=>x*scale)}};
    return view;
}

// These small light profiles encode approximate relative brightness.
// Their flattening and position angles are illustrative, not telescope data.
function profile(tint){
    const chip=document.createElement('canvas');chip.width=chip.height=96;
    const g=chip.getContext('2d',{willReadFrequently:true});
    const h=g.createRadialGradient(48,48,0,48,48,48);
    for(const [n,c] of [[0,'#ffffff'],[.038,'#fff9ed'],[.105,tint+'e6'],[.22,tint+'76'],[.40,tint+'2a'],[.7,tint+'0b'],[1,tint+'00']])h.addColorStop(n,c);
    g.fillStyle=h;g.fillRect(0,0,96,96);
    return chip;
}
function screen(at,view){
    const p=project(at,view.basis);
    return p&&[(1+p[0])*view.viewportWidth/2,(1-p[1])*view.viewportHeight/2,p[2]];
}

export function createVirgo({dialog,canvas,marks,lang,w,signal,flyTo}){
    const ctx=marks.getContext('2d'),watch=gallery(dialog,lang,w,signal);
    const gold=profile('#ffd6a0'),blue=profile('#a5cdff'),white=profile('#ffebd2');
    const on=(el,key,fn)=>el.addEventListener(key,fn,{signal});
    const tag=document.createElement('button');
    tag.type='button';tag.className='mw-pin vg-pin';tag.hidden=true;
    tag.innerHTML='<span>'+w.virgo+'</span><small>M87 · '+watch.distance+'</small>';
    dialog.insertBefore(tag,dialog.querySelector('.mw-chrome'));
    const visit=()=>flyTo({id:'M87',at:centre.at,viewer:watch.viewer,observe:watch.open});
    on(tag,'click',visit);
    on(watch.button,'click',()=>hit?visit():watch.open());
    let hit=null,down=null;
    const inside=e=>hit&&Math.hypot(e.clientX-hit[0],e.clientY-hit[1])<hit[2];
    on(canvas,'pointerdown',e=>{down=e.button===0&&inside(e)?[e.clientX,e.clientY,e.pointerId]:null});
    on(canvas,'pointermove',e=>{
        if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)down=null;
        if(inside(e)&&!e.buttons)canvas.classList.add('mw-hand');
    });
    on(canvas,'pointercancel',()=>{down=null});
    on(canvas,'pointerup',e=>{
        if(down&&down[2]===e.pointerId&&inside(e))visit();
        down=null;
    });
    function draw(view,labels){
        const {progress:u,viewportWidth:width,viewportHeight:height}=view;
        hit=null;
        if(!u){
            if(!tag.hidden)canvas.classList.remove('mw-hand');
            tag.hidden=true;watch.button.hidden=true;down=null;
            return;
        }
        watch.button.hidden=u<.08||!!view.cosmic;
        const side=Math.min(width,height),home=screen([0,0,0],view);
        const core=screen(centre.at,view),dim=1-.80*ramp(.28,.92,view.cosmic||0),strength=ramp(0,.18,u)*dim;
        const inFrame=(x,y,pad)=>x>=pad&&x<=width-pad&&y>=pad&&y<=height-pad;
        const clusterFade=ramp(.28,.60,u)*dim;
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        function glow(x,y,image,size,h,angle,a){
            ctx.globalAlpha=a;
            ctx.save();ctx.translate(x,y);ctx.rotate(angle);
            ctx.drawImage(image,-size/2,-h/2,size,h);ctx.restore();
        }
        if(core&&inFrame(core[0],core[1],-side*.32)){
            const [x,y,z]=core,scale=clamp(side*3150/z,42,side*.25);
            hit=!view.cosmic&&clusterFade>.15?[x,y,clamp(scale*.64,28,side*.14)]:null;
            glow(x,y,blue,scale*3.3,scale*2.9,-.28,.33*clusterFade);
        }
        const names=[];
        for(const g of near){
            const p=screen(g.at,view);
            if(!p||!inFrame(p[0],p[1],-80))continue;
            const [x,y,z]=p;
            const size=side*clamp(330/z,.025,.097);
            const a=strength*ramp(150,1800,z)*(.95-.35*ramp(.65,1,u));
            glow(x,y,blue,size*1.8,size*1.1,.2,.32*a);
            glow(x,y,white,size,size*.46,g.at[1],a);
            if(['M81','M101','M51','M104','M83','NGC 253','NGC 5128','M106'].includes(g.id))
                names.push([g.id,x,y,size*.37,a]);
        }
        ctx.globalCompositeOperation='source-over';
        if(clusterFade>0)for(const g of members){
            const p=screen(g.at,view);
            if(!p||!inFrame(p[0],p[1],-50))continue;
            const [x,y,z]=p;
            const f=clamp((18.4-g.mag)/9,.08,1),size=clamp(side*410/z,13,36)*(.18+f*f*.92);
            const a=clusterFade*(.34+.58*f)*ramp(0,2500,z);
            const shape=g.type>=0?.41:.78+.14*Math.cos(g.at[2]);
            glow(x,y,g.type>=0?blue:g.id?gold:white,size,size*shape,g.at[0],a);
            if(g.id)glow(x,y,white,size*.48,size*.36,.3,a*.80);
        }
        ctx.globalCompositeOperation='source-over';
        const taken=[];
        tag.hidden=true;
        const margin=width<821?165:120;
        if(hit&&labels&&inFrame(hit[0],hit[1],42)&&hit[1]>=75){
            const [x,y,r]=hit,above=y>(height-margin+74)*.5;
            const left=clamp(x-97,12,width-206);
            const top=clamp(y+(above?-r-58:r+10),74,height-margin-48);
            tag.hidden=false;tag.style.opacity=clusterFade;
            tag.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
            const tail=above?top+48:top;
            ctx.globalAlpha=clusterFade;ctx.lineWidth=1;ctx.strokeStyle='#ffdba986';
            ctx.beginPath();ctx.moveTo(x,y+(above?-1:1)*r*.68);ctx.lineTo(left+97,tail);ctx.stroke();
            taken.push([left,top,194,48],[x-r,y-r,2*r,2*r]);
        }
        if(labels){
            ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='500 13px system-ui,sans-serif';
            if(home)names.unshift([w.group,home[0],home[1],clamp(side*.052,27,62),ramp(.14,.24,u)]);
            for(const [id,x,y,dy,a] of names){
                if(a<=0||!inFrame(x,y,6))continue;
                const local=id===w.group,sz=ctx.measureText(id).width+18;
                const yy=y+(y>height*.59?-1:1)*(dy+15);
                const xx=clamp(x,sz/2+7,width-sz/2-7);
                if(yy<83||yy>height-margin||taken.some(([l,t,b,h])=>xx+sz/2>l&&xx-sz/2<l+b&&yy+17>t&&yy-17<t+h))continue;
                taken.push([xx-sz/2,yy-16,sz,32]);
                ctx.globalAlpha=a;ctx.fillStyle=local?'#ffdbac':'#c9daf5';
                ctx.fillText(id,xx,yy);
            }
        }
        ctx.restore();
    }
    return {pose,draw,frame,observing:()=>watch.viewer.open};
}

const copy={
    en:['Observations','Wide field','M87 jet','Distance estimates','202 galaxies selected by distance and measurement quality. Membership is uncertain.','Image unavailable','Back to the map','million ly','Source','Zoom in','Zoom out','Reset view','Scroll to zoom · drag to inspect','M87 is a giant elliptical galaxy. The blue-white jet in the Hubble view is plasma leaving the central black hole. The close view is an enlarged observation, not a 3D reconstruction.'],
    zh:['查看观测图','星系团广角','M87 喷流','距离估计','依据距离和测量质量选取了 202 个星系，部分可能不属于星系团。','暂时无法加载影像','返回星图','万光年','影像来源','放大','缩小','重置视图','滚轮缩放 · 拖动查看细节','M87 是一座巨大的椭圆星系。哈勃图像中的蓝白色喷流，是从中心黑洞附近向外运动的等离子体。这是观测图像的放大查看，不是三维重建。'],
    fr:['Observations','Grand champ','Jet de M87','Distances estimées','202 galaxies sélectionnées selon la distance et la qualité des mesures. Leur appartenance à l’amas reste incertaine.','Image indisponible','Retour à la carte','M a.l.','Source','Agrandir','Réduire','Réinitialiser','Faites défiler pour zoomer · faites glisser pour inspecter','M87 est une grande galaxie elliptique. Le jet bleu-blanc vu par Hubble est du plasma qui s’échappe près du trou noir central. Cette vue rapprochée agrandit une observation, ce n’est pas une reconstruction 3D.'],
    pt:['Observações','Campo amplo','Jato de M87','Distâncias estimadas','202 galáxias selecionadas por distância e qualidade da medição. Nem todas podem pertencer ao aglomerado.','Imagem indisponível','Voltar ao mapa','milhões de a.l.','Fonte','Ampliar','Reduzir','Restaurar vista','Role para ampliar · arraste para explorar','M87 é uma galáxia elíptica gigante. O jato azul-branco visto pelo Hubble é plasma que sai das proximidades do buraco negro central. A vista aproximada amplia uma observação, não é uma reconstrução 3D.'],
    es:['Observaciones','Campo amplio','Chorro de M87','Distancias estimadas','202 galaxias elegidas por distancia y calidad de medición. Algunas podrían no pertenecer al cúmulo.','Imagen no disponible','Volver al mapa','millones de a. l.','Fuente','Ampliar','Reducir','Restablecer vista','Desplaza para ampliar · arrastra para explorar','M87 es una galaxia elíptica gigante. El chorro azul y blanco de Hubble es plasma que sale cerca del agujero negro central. Esta vista cercana amplía una observación, no es una reconstrucción 3D.'],
    vi:['Ảnh quan sát','Góc rộng','Tia vật chất M87','Khoảng cách ước tính','202 thiên hà được chọn theo khoảng cách và chất lượng phép đo. Một số có thể không thuộc cụm.','Không tải được ảnh','Trở lại bản đồ','triệu năm ánh sáng','Nguồn ảnh','Phóng to','Thu nhỏ','Đặt lại chế độ xem','Cuộn để phóng to · kéo để xem chi tiết','M87 là một thiên hà elip khổng lồ. Tia xanh-trắng trong ảnh Hubble là plasma thoát ra gần lỗ đen trung tâm. Chế độ xem gần chỉ phóng đại ảnh quan sát, không phải tái dựng 3D.']
};

function gallery(dialog,lang,w,signal){
    const [title,wide,jet,distance,about,unavailable,back,unit,credit,zoomIn,zoomOut,reset,panHint,note]=copy[lang]||copy.en;
    const format=new Intl.NumberFormat(lang,{maximumFractionDigits:lang==='zh'?0:1});
    const show=d=>format.format(d*mpc/(lang==='zh'?1e4:1e6));
    // Both plates are observation assets already present in the site. ESO's
    // public image terms and ESA/Hubble's usage page require a clear, visible
    // full credit. Keep the source link and CC BY 4.0 link beside each plate.
    const plates=[
        ['eso0919c','ESO/Digitized Sky Survey 2','https://www.eso.org/public/images/eso0919c/'],
        ['heic2411b','NASA, ESA, A. Lessing (Stanford University), E. Baltz (Stanford University), M. Shara (AMNH), J. DePasquale (STScI)','https://esahubble.org/images/heic2411b/']
    ];
    const atEdge=outward();
    const button=document.createElement('button'),viewer=document.createElement('dialog');
    button.type='button';button.hidden=true;button.textContent=title;button.className='vg-show';
    dialog.querySelector('.mw-tools').append(button);
    viewer.className='mw-observation vg-view';viewer.setAttribute('aria-labelledby','vg-name');
    const lines=['M87','M49','M60','M84','M86'].map(id=>{
        const g=members.find(m=>m.id===id);
        return '<div><dt>'+id+'</dt><dd>'+show(g.distance)+' ± '+show(g.err)+'</dd></div>';
    }).join('');
    viewer.innerHTML=`<button type="button" class="mw-dismiss" aria-label="${back}" autofocus>×</button>
      <div class="vg-art"><div class="mw-plate vg-stage" tabindex="0" role="group" aria-label="${panHint}"></div>
        <div class="vg-zoombar" role="group" aria-label="${title}">
          <button type="button" data-vg-zoom-out aria-label="${zoomOut}">−</button>
          <output data-vg-scale aria-live="polite">100%</output>
          <button type="button" data-vg-zoom-in aria-label="${zoomIn}">+</button>
          <button type="button" data-vg-reset>${reset}</button>
        </div>
        <p class="vg-hint">${panHint}</p>
        <small><a class="vg-credit" target="_blank" rel="noopener" title="${credit}"></a>
        · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0 ↗</a></small></div>
      <section><h2 id="vg-name">${w.virgo}</h2>
        <div class="vg-tabs" role="tablist" aria-label="${title}"><button type="button" role="tab">${wide}</button><button type="button" role="tab">${jet}</button></div>
        <div class="mw-ID">${distance} · ${unit}</div>
        <dl>${lines}</dl>
        <p class="vg-note">${note}</p>
        <p>${about}</p>
        <a href="https://doi.org/10.3847/1538-4357/ad3453" target="_blank" rel="noopener">NGVS · Cantiello et al. (2024) ↗</a>
        <a class="vg-license" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0 ↗</a>
      </section>`;
    dialog.append(viewer);
    const zone=viewer.querySelector('.mw-plate'),source=viewer.querySelector('.vg-credit');
    const scaleLabel=viewer.querySelector('[data-vg-scale]');
    const tabs=Array.from(viewer.querySelectorAll('.vg-tabs button'));
    const strip=viewer.querySelector('.vg-tabs');
    zone.before(strip);
    const images=[];
    let image=null,zoom=1,panX=0,panY=0,drag=null;
    const pointers=new Map();let pinch=null;
    function clampPan(){
        const width=zone.clientWidth||1,height=zone.clientHeight||1;
        const ratio=image?.naturalWidth/(image?.naturalHeight||1)||width/height;
        const maxX=Math.max(0,Math.min(width,height*ratio)*zoom-width)/2;
        const maxY=Math.max(0,Math.min(height,width/ratio)*zoom-height)/2;
        panX=Math.max(-maxX,Math.min(maxX,panX));panY=Math.max(-maxY,Math.min(maxY,panY));
    }
    function paintZoom(){
        clampPan();
        if(image)image.style.transform='translate3d('+panX.toFixed(1)+'px,'+panY.toFixed(1)+'px,0) scale('+zoom.toFixed(3)+')';
        scaleLabel.textContent=Math.round(zoom*100)+'%';
        scaleLabel.setAttribute('aria-label',Math.round(zoom*100)+'%');
    }
    function resetZoom(){zoom=1;panX=panY=0;paintZoom()}
    function zoomTo(next,x,y){
        const rect=zone.getBoundingClientRect(),cx=(x??rect.left+rect.width/2)-rect.left-rect.width/2,cy=(y??rect.top+rect.height/2)-rect.top-rect.height/2;
        const value=Math.max(1,Math.min(6,next)),localX=(cx-panX)/zoom,localY=(cy-panY)/zoom;
        zoom=value;panX=cx-localX*zoom;panY=cy-localY*zoom;paintZoom();
    }
    function tab(i){
        const [file,by,url]=plates[i];
        source.textContent=by;source.href=url;
        tabs.forEach((btn,n)=>{
            btn.setAttribute('aria-pressed',String(n===i));
            btn.setAttribute('aria-selected',String(n===i));
            btn.tabIndex=n===i?0:-1;
        });
        let next=images[i];
        if(!next){
            next=images[i]=new Image();
            next.className='vg-image';next.draggable=false;
            next.alt=i?jet:w.virgo+' · '+wide;
            next.onload=()=>paintZoom();
            next.onerror=()=>{
                images[i]=null;
                if(zone.contains(next))zone.textContent=unavailable;
            };
            next.src=new URL('../../textures/observations/'+file+'.jpg',import.meta.url).href;
        }
        image=next;resetZoom();zone.replaceChildren(next);zone.dataset.plate=String(i);
        requestAnimationFrame(paintZoom);
    }
    function midpoint(a,b){return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}}
    function distanceBetween(a,b){return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
    zone.addEventListener('wheel',e=>{
        if(e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
        e.preventDefault();
        // Once the observation is at its native scale, one more outward
        // wheel gesture leaves the close view and lets passage.js retrace
        // the camera to the Virgo map.
        if(atEdge(e,zoom<=1.01)){viewer.close();return}
        zoomTo(zoom*Math.exp(-e.deltaY*(e.deltaMode===1?.04:e.deltaMode===2?.6:.0018)),e.clientX,e.clientY);
    },{passive:false,signal});
    zone.addEventListener('dblclick',e=>zoomTo(zoom<1.9?2.6:1,e.clientX,e.clientY),{signal});
    zone.addEventListener('pointerdown',e=>{
        if(e.button!==0)return;
        zone.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,e);
        if(pointers.size===2){
            const [a,b]=[...pointers.values()];
            pinch={distance:distanceBetween(a,b),zoom,center:midpoint(a,b)};drag=null;
        }else drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX,panY};
        zone.classList.add('is-dragging');
    },{signal});
    zone.addEventListener('pointermove',e=>{
        if(!pointers.has(e.pointerId))return;
        pointers.set(e.pointerId,e);
        if(pointers.size===2&&pinch){
            const [a,b]=[...pointers.values()],center=midpoint(a,b);
            zoomTo(pinch.zoom*distanceBetween(a,b)/Math.max(1,pinch.distance),center.x,center.y);
        }else if(drag&&drag.id===e.pointerId){
            panX=drag.panX+e.clientX-drag.x;panY=drag.panY+e.clientY-drag.y;paintZoom();
        }
    },{signal});
    const pointerEnd=e=>{
        pointers.delete(e.pointerId);
        if(pointers.size<2)pinch=null;
        if(!pointers.size){drag=null;zone.classList.remove('is-dragging')}
    };
    zone.addEventListener('pointerup',pointerEnd,{signal});
    zone.addEventListener('pointercancel',pointerEnd,{signal});
    zone.addEventListener('keydown',e=>{
        if(e.key==='+'||e.key==='='){e.preventDefault();zoomTo(zoom*1.35);return}
        if(e.key==='-'||e.key==='_'){e.preventDefault();zoomTo(zoom/1.35);return}
        if(e.key==='0'){e.preventDefault();resetZoom();return}
        const step=24;
        if(e.key==='ArrowLeft'){panX-=step;paintZoom()}
        else if(e.key==='ArrowRight'){panX+=step;paintZoom()}
        else if(e.key==='ArrowUp'){panY-=step;paintZoom()}
        else if(e.key==='ArrowDown'){panY+=step;paintZoom()}
    },{signal});
    viewer.querySelector('[data-vg-zoom-in]').addEventListener('click',()=>zoomTo(zoom*1.35),{signal});
    viewer.querySelector('[data-vg-zoom-out]').addEventListener('click',()=>zoomTo(zoom/1.35),{signal});
    viewer.querySelector('[data-vg-reset]').addEventListener('click',resetZoom,{signal});
    function open(){
        if(signal.aborted||viewer.open||dialog.querySelector('dialog[open]'))return;
        tab(0);viewer.showModal();viewer.scrollTop=0;
        requestAnimationFrame(paintZoom);
    }
    strip.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        const i=e.key==='Home'?0:e.key==='End'?1:1-tabs.indexOf(e.target);
        if(tabs[i]){tab(i);tabs[i].focus()}
    },{signal});
    tabs.forEach((b,i)=>b.addEventListener('click',()=>tab(i),{signal}));

    viewer.querySelector('.mw-dismiss').addEventListener('click',()=>viewer.close(),{signal});
    viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()},{signal});
    viewer.addEventListener('cancel',e=>e.stopPropagation(),{signal});
    signal.addEventListener('abort',()=>{if(viewer.open)viewer.close()},{once:true});
    return {viewer,open,button,distance:show(centre.distance)+' '+unit};
}
