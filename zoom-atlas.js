// A single orthographic camera from Earth to the Local Group. Every position
// stays in heliocentric Galactic coordinates, using double-precision AU.
import {solarSnapshot,LY_AU as LY,AU_KM} from './zoom-orbits.js?v=2026122207';
import {images,sphere,star} from './zoom-surfaces.js?v=2026122207';
import {t} from './zoom-words.js?v=2026122321';
const $=id=>document.getElementById(id);
export const clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a));
const tween=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const tau=Math.PI*2;
const {sin,cos,hypot}=Math;
const mix=NearbyScene.mix;
const unit=a=>a.map(x=>x/hypot(...a));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const rotate=(a,b,v)=>a.map((x,i)=>x*cos(v)+b[i]*sin(v));
const skyPoint=s=>NearbyScene.position(s.ra,s.dec,s.ly*LY);
const target=id=>SkyCatalog.findSkyTarget(id);
const gc=[target('GalacticCenter').ly*LY,0,0];
const north=[0,0,1],origin=[0,0,0];
const galaxies=['AndromedaGalaxy','TriangulumGalaxy','LMC','SMC'].map(id=>({id,p:skyPoint(target(id))}));
const spiralMidpoint=mix(galaxies[0].p,galaxies[1].p,.5);
const nebulae=['OrionNebula','HorseheadNebula','Pleiades','CrabNebula','CassiopeiaA','CosmicCliffs','PillarsOfCreation','RingNebula','ButterflyNebula','Westerlund2','OmegaCentauri'].map(id=>({id,p:skyPoint(target(id))}));
const sizes=[24000/AU_KM,.0056,3.7,82,345,13.8*LY,145000*LY,4.4e6*LY];
const logs=sizes.map(v=>Math.log(v));
export function spanAt(value){
    const step=clamp(value)*7,i=Math.min(6,Math.floor(step));
    return Math.exp(logs[i]+(logs[i+1]-logs[i])*(step-i));
}
export function positionAt(span){
    const log=clamp(Math.log(span),logs[0],logs[7]);
    const i=logs.findIndex(x=>x>=log);
    return i<=0?0:(i-1+(log-logs[i-1])/(logs[i]-logs[i-1]))/7;
}
// Shared links and the eight evenly spaced stops use progress. The camera
// travels in log distance instead, so passing a stop never changes its speed.
const range=logs[7]-logs[0];
export const travelAt=p=>(Math.log(spanAt(p))-logs[0])/range;
export const progressAt=d=>d<=0?0:d>=1?1:positionAt(Math.exp(logs[0]+d*range));
export function interpolateFlight(a,b,t){
    if(t<=0)return a;
    if(t>=1)return b;
    const start=travelAt(a);
    return progressAt(start+(travelAt(b)-start)*tween(0,1,t));
}
const bodies={
 Sun:[696340,15,'#ffd18b'],Earth:[6371,9,'#538fea'],Moon:[1737,4,'#aeb5bf'],
 Mercury:[2440,4,'#bbb8b4'],Venus:[6052,7,'#f9deb2'],Mars:[3390,6,'#ec875a'],
 Jupiter:[69911,14,'#dbb596'],Saturn:[58232,11,'#f1d096'],Uranus:[25362,8,'#95dee2'],Neptune:[24622,8,'#5494e6']
};
const bodyKey=name=>['Earth','Moon','Sun','Neptune'].includes(name)?name.toLowerCase():name;
const guideStars=NearbyCatalog.stars.filter(s=>s.id!=='AlphaCentauriB'&&s.ly<=30).map(s=>({...s,p:skyPoint(s),tint:NearbyScene.color(s)}));
const nearest=guideStars.find(s=>s.id==='ProximaCentauri');
const farStars=SkyCatalog.STARS.filter(s=>s.ly>30&&s.mag<4.5&&Number.isFinite(s.ly)).map(s=>({...s,p:skyPoint(s),tint:s.temp>8000?'#9ecbff':s.temp<4200?'#ffbc80':'#ffe6c7'}));

const sources={
 disc:['https://www.esa.int/media/the-best-milky-way-map-by-gaia','ESA/Gaia/DPAC, Stefan Payne-Wardenaar'],
 AndromedaGalaxy:['https://esahubble.org/images/heic1112f/','ESA/Hubble & Digitized Sky Survey 2. Acknowledgment: Davide De Martin (ESA/Hubble)'],
 TriangulumGalaxy:['https://www.eso.org/public/images/eso1424a/','ESO'],
 LMC:['https://www.eso.org/public/images/lmc-schmidt-1986-6000p/','ESO'],
 SMC:['https://www.eso.org/public/images/eso1008b/','ESO/Digitized Sky Survey 2. Acknowledgements: Davide De Martin']
};
function camera(snapshot,span,yaw,pitch){
    const earth=snapshot.Earth.p;
    const blend=(a,b)=>tween(Math.log(a),Math.log(b),Math.log(span));
    // Move the origin only once a landmark fits on screen. Interpolating
    // distant world coordinates while still at Earth would fling it out of view.
    let focus=mix(earth,snapshot.Moon.p,.48*blend(.0023,.0055));
    focus=mix(focus,origin,blend(.6,3.7));
    focus=mix(focus,gc,blend(32000*LY,145000*LY));
    focus=mix(focus,spiralMidpoint,.5*blend(2.15e6*LY,4.4e6*LY));
    // Leave the face-on Galactic view gradually so M31 and M33 are
    // distinguishable without moving their centres or changing the scale.
    const group=blend(820000*LY,4.4e6*LY);
    yaw+=group*.30;pitch+=group*.65;
    const orbit=snapshot.Earth.orbit;
    const normal=unit(cross(orbit[0],orbit[1]));
    const view=unit(mix(normal,north,blend(350,7*LY)));
    const baseX=unit(cross([1,0,0],view)),baseY=cross(view,baseX);
    const right=rotate(baseX,view,yaw);
    const up=rotate(baseY,cross(right,baseY),pitch);
    return {focus,right,up,axis:cross(right,up)};
}

export function createAtlas(canvas,jd,destination='AndromedaGalaxy'){
    const ctx=canvas.getContext('2d',{alpha:false});
    const snapshot=solarSnapshot(jd);
    const params=new URLSearchParams(location.search);
    let yaw=clamp(Number(params.get('yaw'))||0,-Math.PI,Math.PI);
    let pitch=clamp(Number(params.get('tilt'))||0,-1.35,1.35);
    let labels=params.get('labels')!=='off';
    let w,h,dpr,cx,cy,span,scale,basis,scope,wide,compact,frame,progress=0;
    let field,background,extended,sky,prevSources='',formatter,lastLocale;
    let occupied=[],candidates=[],hits=[],guides=[];
    function schedule(){
        if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint()});
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const arrivals=new WeakMap();
    // A late image decode should not replace the visible star field in one frame.
    function reveal(asset){
        if(reduced.matches)return 1;
        const now=performance.now();
        if(!arrivals.has(asset))arrivals.set(asset,now);
        const k=tween(0,260,now-arrivals.get(asset));
        if(k<1)schedule();
        return k;
    }
    const tiles=images(schedule,errors=>$('zoom-warning').hidden=!errors);
    $('zoom-retry').onclick=tiles.retry;
    function loadBackdrop(){
        fetch('textures/bsc5_stars.bin').then(r=>r.ok?r.arrayBuffer():null).then(bytes=>{
            if(!bytes||bytes.byteLength%8)return;
            const v=new DataView(bytes);
            sky=[];
            for(let i=0;i<v.byteLength;i+=8){
                const p=NearbyScene.position(v.getUint16(i,true)*360/65535,v.getInt16(i+2,true)*90/32767);
                const mag=v.getInt16(i+4,true)/100;
                sky.push({p,a:clamp(.94-mag*.103,.18,.95),r:clamp(2.2-mag*.225,.7,2.1)});
            }
            field='';schedule();
        }).catch(()=>{});
    }
    function loadExtended(retry=true){
        if(extended||navigator.connection?.saveData)return;
        extended=[];
        fetch('textures/zoom-stars.bin').then(r=>r.ok?r.arrayBuffer():null).then(bytes=>{
            if(!bytes?.byteLength||bytes.byteLength%16)throw new Error('Invalid star sample');
            extended=new Float32Array(bytes);
            schedule();
        }).catch(()=>{
            // Keep the bright stars usable, and retry a transient failure once.
            if(retry)setTimeout(()=>{extended=null;loadExtended(false)},1200);
        });
    }
    function project(p){
        const a=basis.focus,x=(p[0]-a[0])*scale,y=(p[1]-a[1])*scale,z=(p[2]-a[2])*scale;
        const {right:r,up:u}=basis;
        return [cx+r[0]*x+r[1]*y+r[2]*z,cy-u[0]*x-u[1]*y-u[2]*z];
    }
    function inside([x,y],pad=0){return x>=-pad&&x<=w+pad&&y>=-pad&&y<=h+pad}
    function line(a,b,color,weight=1){
        ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
    }
    function disc(x,y,r,color){
        ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    }
    const mark=(key,p,size,order,action,colour='#e2edfc')=>{
        if(!inside(p))return;
        if(action!==null)hits.push({p,size:Math.max(16,size),action});
        if(labels)candidates.push({key,p,size,order,colour,action,alpha:tween(.12,.83,ctx.globalAlpha)});
    };
    function drawSky(){
        const key=[...basis.right,...basis.up].map(v=>v.toFixed(5)).join('/');
        if(key!==field){
            field=key;
            const c=background.getContext('2d');
            const g=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.75);
            g.addColorStop(0,'#08121f');g.addColorStop(.7,'#030711');g.addColorStop(1,'#010207');
            c.fillStyle=g;c.fillRect(0,0,w,h);
            const f=Math.max(w,h)*.66;
            c.fillStyle='#d3e5ff';
            if(sky)for(const {p,a,r} of sky){
                const z=-dot(p,basis.axis);
                if(z<.4)continue;
                const x=cx+dot(p,basis.right)*f/z,y=cy-dot(p,basis.up)*f/z;
                if(x<0||x>w||y<0||y>h)continue;
                c.globalAlpha=a*tween(.4,.56,z);c.fillRect(x-r/2,y-r/2,r,r);
            }
            c.globalAlpha=1;
        }
        ctx.fillStyle='#010308';ctx.fillRect(0,0,w,h);
        ctx.globalAlpha=1-.74*tween(.03,8,span/LY);
        ctx.drawImage(background,0,0,w,h);ctx.globalAlpha=1;
    }
    function ellipse(orbit,stroke){
        ctx.beginPath();
        for(const p of orbit)ctx.lineTo(...project(p));
        ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke();
    }
    function shell(r,colour){
        const [x,y]=project(origin),size=r*scale;
        if(size<4||size>Math.hypot(w,h))return;
        ctx.strokeStyle=colour;ctx.lineWidth=1;ctx.setLineDash([3,5]);
        ctx.beginPath();ctx.arc(x,y,size,0,tau);ctx.stroke();ctx.setLineDash([]);
    }
    function symbolRadius(id){
        const [km,minimum]=bodies[id];
        return Math.max(km/AU_KM*scale,minimum*clamp(Math.min(w,h)/550,.66,1.18));
    }
    // Match the live 3D view to the actual centre and apparent radius of the
    // Earth or Sun on this viewport. Both are in CSS pixels before DPR scaling.
    function anchor(){
        const body=progress===0?'Earth':'Sun';
        const [x,y]=project(snapshot[body].p);
        const radius=symbolRadius(body)*(body==='Sun'?.75:1);
        return {body,x:x/w,y:y/h,radius,outerRadius:hypot(...snapshot.Neptune.p)*scale};
    }
    // A fixed, schematic sample of the hypothetical reservoir. Even coverage
    // per decade keeps the shell readable in motion. The dots never identify
    // observed comets, encode a population density or change between frames.
    let cloud;
    function drawOort(){
        if(span<2300||span>10*LY)return;
        if(!cloud){
            let seed=7419;
            const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
            cloud=Array.from({length:compact?2000:3400},()=>{
                const r=2000*50**random(),z=2*random()-1,phi=tau*random();
                const d=r*Math.sqrt(1-z*z);
                return {p:[d*cos(phi),d*sin(phi),r*z],brightness:random()};
            });
        }
        const [x,y]=project(origin);
        const fade=tween(2300,7000,span)*(1-tween(4*LY,10*LY,span));
        ctx.save();
        const inner=2000*scale,outer=100000*scale;
        ctx.globalAlpha=fade;
        const rim=Math.min(outer,Math.max(inner*2,scope*.65));
        const haze=ctx.createRadialGradient(x,y,inner*.56,x,y,rim);
        haze.addColorStop(0,'#83b8ed00');haze.addColorStop(.27,'#8fb8eb15');haze.addColorStop(1,'#8fb8eb00');
        disc(x,y,rim,haze);
        ctx.fillStyle='#a7ccf1';
        for(const {p,brightness} of cloud){
            const [px,py]=project(p);
            if(px<0||py<0||px>w||py>h)continue;
            const radius2=(px-x)**2+(py-y)**2;
            ctx.globalAlpha=fade*(.19+.55*brightness)*radius2/(radius2+2200);
            const size=.65+brightness*.72;
            ctx.fillRect(px-size/2,py-size/2,size,size);
        }
        ctx.globalAlpha=fade;
        shell(2000,'#abcce077');
        shell(100000,'#abcce077');
        ctx.restore();
    }
    function drawSolar(){
        if(span>.0008&&span<.21)ellipse(snapshot.Moon.orbit,'#99b8df77');
        if(span>.025&&span<2200){
            for(const id of Object.keys(snapshot)){
                if(id==='Sun'||id==='Moon')continue;
                const orbit=snapshot[id].orbit;
                const d=hypot(...orbit[0])*scale;
                if(d<3||id!=='Earth'&&(span<.45||d>Math.hypot(w,h)*2))continue;
                ctx.globalAlpha=clamp((d-3)/14)*tween(.025,.095,span);
                ellipse(orbit,'#96b4d060');
            }
            ctx.globalAlpha=1;
        }
        if(span>28&&span<4400){
            const orbit=snapshot.Earth.orbit;
            const a=unit(orbit[0]),b=cross(unit(cross(orbit[0],orbit[1])),a);
            const points=[];
            for(let i=0;i<=120;i++)points.push(rotate(a,b,tau*i/120));
            ctx.globalAlpha=.75*tween(28,73,span)*(1-tween(600,2300,span));
            for(let i=0;i<12;i++)ellipse(points.map(p=>p.map(v=>v*(30+i*20/11))),'#9ec7ed29');
            ctx.globalAlpha=tween(65,185,span)*(1-tween(1350,4400,span));
            shell(120,'#c6dfefaa');
            ctx.globalAlpha=1;
            if(span>210&&span<1500){
                const [x,y]=project(origin);
                mark('heliopause',[x+120*scale*.835,y-120*scale*.55],1,2,4);
            }
        }
        drawOort();
        // The observer looks down -axis. Paint the nearer bodies last, e.g.
        // when the Moon crosses the Earth after the viewer rotates the map.
        const ordered=Object.keys(bodies).sort((a,b)=>
            dot(snapshot[a].p,basis.axis)-dot(snapshot[b].p,basis.axis));
        for(const id of ordered){
            const tint=bodies[id][2];
            const p=project(snapshot[id].p);
            const d=hypot(...snapshot[id].p)*scale;
            const moon=id==='Moon';
            const opacity=id==='Sun'?1:moon?tween(10,30,.00257*scale):tween(9,27,d);
            if(!opacity)continue;
            const size=symbolRadius(id);
            if(!inside(p,size*2))continue;
            const [x,y]=p;
            ctx.globalAlpha=opacity;
            if(id==='Sun'){
                const shrink=tween(Math.log(12),Math.log(12*LY),Math.log(span));
                const r=clamp(size*(1-.82*shrink),2.8,20);
                const ring=tween(18,85,span/LY)*(1-tween(160000,345000,span/LY));
                if(ring){
                    // Keep the origin visible even in a dense catalogue field.
                    ctx.globalAlpha=ring;
                    disc(x,y,8,'#070c17ab');
                    ctx.strokeStyle='#ffdc90d9';ctx.lineWidth=1.2;
                    ctx.beginPath();ctx.arc(x,y,8,0,tau);ctx.stroke();
                }
                ctx.globalAlpha=1-tween(270000,360000,span/LY);
                star(ctx,x,y,r,'#ffad4d');
                disc(x,y,r*.75,'#ffe7a4');
                if(ctx.globalAlpha>.15)mark('sun',p,Math.max(r,ring*8),0,2,'#ffdb8e');
            }else{
                sphere(ctx,tiles.use(id),id,x,y,size,tint);
                if(opacity>.45&&(id!=='Earth'||span>.0005))
                    mark(bodyKey(id),p,size,id==='Earth'||id==='Neptune'?1:4,moon?1:id==='Earth'?0:id==='Neptune'?3:null);
            }
        }
        // A partially faded planet must not dim all the labels after it.
        ctx.globalAlpha=1;
    }
    function reference(a,b,fade){
        if(!labels||fade<=0)return;
        const [x,y]=a,[u,v]=b;
        const d=hypot(x-u,y-v);
        if(d<28)return;
        const dx=(u-x)/d,dy=(v-y)/d;
        ctx.save();
        ctx.globalAlpha=fade*tween(28,78,d);
        ctx.setLineDash([3,5]);
        ctx.shadowColor='#15101b';ctx.shadowBlur=3;
        line([x+dx*12,y+dy*12],[u-dx*10,v-dy*10],'#ffdc91c7');
        ctx.restore();
    }
    function drawStars(){
        const extent=span/LY;
        if(extent<.25||extent>76000)return;
        if(extent>1&&extent<12500)loadExtended();
        const fade=1-tween(5000,37000,extent);
        if(nearest)reference(project(origin),project(nearest.p),tween(6,10,extent)*(1-tween(22,55,extent)));
        const pixels=scale*LY;
        if(extended?.length&&extent>10&&extent<12500){
            const {right:r,up:u,focus}=basis;
            const ox=cx-scale*dot(focus,r),oy=cy+scale*dot(focus,u);
            ctx.fillStyle='#c1dafe';
            const limit=extent*1.65,alpha=reveal(extended)*fade*tween(10,70,extent)*(1-tween(1500,12500,extent));
            for(let i=0;i<extended.length;i+=4){
                const x=extended[i],y=extended[i+1],z=extended[i+2];
                const d2=x*x+y*y+z*z;
                if(d2>limit*limit)continue;
                const px=ox+(r[0]*x+r[1]*y+r[2]*z)*pixels;
                const py=oy-(u[0]*x+u[1]*y+u[2]*z)*pixels;
                if(px<0||px>=w||py<0||py>=h)continue;
                const mag=extended[i+3];
                // The catalogue is denser near the observer. Dim the unresolved
                // sample before it collapses into a false bright core at the Sun.
                const dp=(px-ox)**2+(py-oy)**2;
                ctx.globalAlpha=alpha*clamp(1.1-.088*mag,.24,.7)*clamp(2-d2/(limit*limit)*2)*dp/(dp+1800);
                const size=mag<6?1.65:1.05;
                ctx.fillRect(px,py,size,size);
            }
            ctx.globalAlpha=1;
        }
        const selected=params.get('focus');
        for(const catalog of [farStars,guideStars]){
            for(const s of catalog){
                if(s.ly>extent*1.32)continue;
                const p=project(s.p);
                if(!inside(p,40))continue;
                const isNearest=s.id==='ProximaCentauri';
                const chosen=!!selected&&(s.id===selected||s.skyId===selected);
                const ratio=extent/s.ly;
                const opacity=fade*tween(.75,1.85,ratio)*(1-tween(chosen?15:4,chosen?90:18,ratio));
                if(opacity<.02)continue;
                const hero=isNearest||chosen;
                // Depth changes the marker alone. Positions remain on the same
                // orthographic projection as the ruler and the Galactic disc.
                const depth=clamp(dot(s.p,basis.axis)/span,-.6,.6);
                const size=hero?5:clamp(3.6-s.mag*.34,1,4.5)*(1-.5*tween(35,900,extent))*(1+.36*depth);
                ctx.globalAlpha=opacity;
                star(ctx,...p,size,s.tint);
                if(opacity>.4&&(hero||s.mag<2.3||s.ly<10)){
                    const name=s[SiteLanguage.read()]||SiteLanguage.t(s.en);
                    const action=catalog===guideStars?'nearby:'+s.id:null;
                    mark(name,p,size,chosen?0:isNearest?1:5,action,hero?'#ffdb8e':'#c7dafa');
                }
            }
        }
        ctx.globalAlpha=1;
        for(const s of nebulae){
            const p=project(s.p),dist=hypot(...s.p);
            if(!inside(p)||span<dist*.7)continue;
            const alpha=tween(.7,1.65,span/dist)*(1-tween(7,30,span/dist))*(1-tween(56000,76000,extent));
            if(alpha<.03)continue;
            ctx.globalAlpha=alpha;
            const chosen=s.id===selected;
            star(ctx,...p,4,chosen?'#ffdb8e':'#a6dcff');
            ctx.lineWidth=1;ctx.strokeStyle=chosen?'#ffdb8e':'#9ed8faaf';ctx.beginPath();ctx.arc(...p,7,0,tau);ctx.stroke();
            if(alpha>.4)mark(s.id,p,8,chosen?1:3,s.id==='Pleiades'?null:'nebula:'+s.id,chosen?'#ffdb8e':'#addefb');
        }
        ctx.globalAlpha=1;
    }
    function drawGalaxies(){
        const extent=span/LY;
        const ids=[];
        if(extent<(navigator.connection?.saveData?3800:950))return ids;
        const mw=tiles.use('disc');
        const [a,b]=project(gc),sun=project(origin);
        const edge=130462.4*LY*scale;
        const opacity=tween(Math.log(3800),Math.log(54000),Math.log(extent));
        // This disc lives in the X/Y plane. On the ESA plate +X points up
        // and +Y points left. Only rotate/foreshorten this planar map.
        if(mw&&opacity>0){
            ctx.save();ctx.globalAlpha=opacity*reveal(mw);
            const {right:r,up:u}=basis;
            const expand=tween(300000,2800000,extent);
            const size=Math.max(edge,Math.min(w,h)*.235*expand);
            ctx.translate(a,b);
            ctx.transform(-r[1],u[1],-r[0],u[0],0,0);
            ctx.globalCompositeOperation='lighter';
            ctx.drawImage(mw,-size/2,-size/2,size,size);
            ctx.restore();
            ids.push('disc');
        }
        const core=tween(24500,43000,extent)*(1-tween(250000,360000,extent));
        if(core>0){
            reference(sun,[a,b],core);
            ctx.globalAlpha=core;
            disc(a,b,4,'#634631');disc(a,b,2.5,'#fff5cf');
            if(core>.15)mark('gc',[a,b],6,1,'core');
            ctx.globalAlpha=1;
        }
        if(extent>=360000)mark('galaxy',[a,b],Math.min(75,edge*.4+19),1,6);
        if(extent>75000){
            const selected=galaxies.find(item=>item.id===destination);
            const spirals=galaxies.slice(0,2).map(item=>project(item.p));
            // Scale the two symbols down if rotation projects their centres
            // close together. Keep the positions tied to the measured vectors.
            const gap=hypot(spirals[0][0]-spirals[1][0],spirals[0][1]-spirals[1][1]);
            const icon=Math.min(w,h)*.28;
            reference([a,b],project(selected.p),tween(1700000,2600000,extent));
            for(const item of galaxies){
                const key=item.id,primary=item===selected;
                const spiral=key==='AndromedaGalaxy'||key==='TriangulumGalaxy';
                const amount=spiral?tween(1.4e6,2.5e6,extent):tween(155000,340000,extent);
                if(!amount)continue;
                const p=project(item.p);
                const d=spiral?Math.max(18,Math.min(icon,gap*1.7))*(key==='TriangulumGalaxy' ? .62:1)
                    :Math.max(5,Math.min(120,44000*LY*scale));
                if(!inside(p,d/2))continue;
                const image=d>10?tiles.use(key):null;
                const ready=image?tween(10,18,d)*reveal(image):0;
                if(ready<1){
                    ctx.globalAlpha=amount*(1-ready);
                    star(ctx,...p,2,'#aadcff');
                }
                ctx.globalAlpha=amount;
                if(image){
                    ctx.save();ctx.globalAlpha*=ready;ctx.globalCompositeOperation='lighter';
                    ctx.drawImage(image,p[0]-d/2,p[1]-d/2,d,d);ctx.restore();
                    ids.push(key);
                }
                if(amount>.25&&(spiral||extent<1.5e6)){
                    const name=spiral?(key==='AndromedaGalaxy'?'andromeda':'triangulum'):key;
                    mark(name,p,d*.37,primary?0:2,'group:'+key,primary?'#ffe2ac':'#d5e9ff');
                }
            }
        }
        ctx.globalAlpha=1;
        return ids;
    }
    function credit(ids){
        const next=ids.join('/');
        if(next===prevSources)return;
        prevSources=next;
        const el=$('zoom-credit');
        el.replaceChildren();
        for(const id of ids){
            const [url,name]=sources[id];
            const link=document.createElement('a');
            link.href=url;link.textContent=name+'\u00a0↗';link.target='_blank';link.rel='noopener noreferrer';
            el.append(link);
        }
        measure();
    }
    function annotations(){
        if(!labels)return;
        const boxes=occupied.slice();
        const font=compact?11:13;
        ctx.font='530 '+font+'px system-ui,"Microsoft YaHei",sans-serif';
        ctx.textBaseline='middle';ctx.textAlign='left';
        let count=0;
        const max=compact?5:11;
        for(const {key,p,size,order,colour,action,alpha} of candidates.sort((a,b)=>a.order-b.order)){
            if(count>=max)break;
            const title=t(key),width=ctx.measureText(title).width+16,height=font+12;
            const [x,y]=p,d=size+8,k=height/2;
            const shifts=[[d,-k],[-d-width,-k],[-width/2,d],[-width/2,-d-height],[d,-height-d],[-d-width,d],[d,d],[-d-width,-d-height]];
            for(const [dx,dy] of shifts){
                const left=x+dx,top=y+dy,right=left+width,bottom=top+height;
                if(left<6||right>w-6||top<6||bottom>h-6)continue;
                if(boxes.some(b=>b.left<right+4&&b.right>left-4&&b.top<bottom+3&&b.bottom>top-3))continue;
                if(candidates.some(c=>c!==undefined&&c.p!==p&&c.order<=order&&c.p[0]>left-3&&c.p[0]<right+3&&c.p[1]>top-3&&c.p[1]<bottom+3))continue;
                const rect={left,right,top,bottom};boxes.push(rect);
                if(action!==null)guides.push({rect,action});
                ctx.globalAlpha=alpha;
                if(order<5){
                    ctx.fillStyle='#040c1dcc';ctx.strokeStyle=order===0?'#f1cd806e':'#97b9dc4a';
                    ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(left,top,width,height,k);
                    ctx.fill();ctx.stroke();
                }
                ctx.shadowBlur=4;ctx.shadowColor='#000';ctx.fillStyle=colour;
                ctx.fillText(title,left+8,top+k-.5);ctx.shadowBlur=0;
                ctx.globalAlpha=1;
                count++;break;
            }
        }
    }
    function measure(){
        const rect=canvas.getBoundingClientRect();
        occupied=[...document.querySelectorAll('.cosmic-top,#zoom-tools,#zoom-scale,#zoom-status,#zoom-credit,#zoom-dock,.cosmic-canvas-caption,#zoom-warning')]
            .filter(el=>el.offsetHeight).map(el=>{
                const b=el.getBoundingClientRect();
                return {left:b.left-rect.left,right:b.right-rect.left,top:b.top-rect.top,bottom:b.bottom-rect.top};
            });
    }
    function ruler(){
        if(lastLocale!==SiteLanguage.tag()){
            lastLocale=SiteLanguage.tag();
            formatter=new Intl.NumberFormat(lastLocale,{maximumSignificantDigits:3});
        }
        // scope may be height-limited on a wide screen. The readout is
        // always the distance across the actual horizontal field of view.
        if(wide){
            const across=w/scale;
            const [factor,key]=across*AU_KM<10000000?[AU_KM,'km']:across<10000?[1,'au']:[1/LY,'ly'];
            const value=formatter.format(across*factor)+' '+t(key);
            const node=$('zoom-width').lastElementChild;
            if(node.textContent!==value)node.textContent=value;
        }
        const width=compact?64:104;
        const distance=width/scale;
        const [ratio,unit]=distance*AU_KM<10000000?[AU_KM,'km']:distance<10000?[1,'au']:[1/LY,'ly'];
        const n=distance*ratio;
        const base=10**Math.floor(Math.log10(n));
        const length=([1,2,5,10].find(x=>x*base>=n*.66)||10)*base;
        $('zoom-ruler').style.width=(length/ratio*scale).toFixed(2)+'px';
        $('zoom-scale').lastElementChild.textContent=formatter.format(length)+' '+t(unit);
    }
    function paint(){
        if(!w||!h)return;
        // Playback can paint synchronously in the same frame as a resource
        // finishes decoding. Don't paint a second time for the same scene.
        if(frame){cancelAnimationFrame(frame);frame=0}
        span=spanAt(progress);
        canvas.dataset.spanAu=String(span);
        canvas.dataset.orientation=yaw.toFixed(4)+','+pitch.toFixed(4);
        const far=tween(1800000,4400000,span/LY);
        const homeY=w<h ? .478:.455;
        const extraRoom=h<650 ? .063:.043;
        cy=h*(wide?homeY-extraRoom*far:.53);
        basis=camera(snapshot,span,yaw,pitch);
        scale=scope/span;
        candidates=[];hits=[];guides=[];
        drawSky();
        const ids=drawGalaxies();
        drawStars();
        if(span<360000*LY)drawSolar();
        ruler();credit(ids);annotations();
    }
    function resize(){
        const rect=canvas.getBoundingClientRect();
        w=rect.width;h=rect.height;
        if(!w||!h)return;
        const limited=navigator.deviceMemory<=2||navigator.connection?.saveData;
        dpr=Math.min(devicePixelRatio||1,limited?1.5:2,Math.sqrt(4e6/(w*h)));
        const width=Math.round(w*dpr),height=Math.round(h*dpr);
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
        ctx.setTransform(dpr,0,0,dpr,0,0);
        // ResizeObserver, a language change and a mode switch can all
        // report the same size. Reuse the sky rather than reallocating it.
        background??=document.createElement('canvas');
        if(background.width!==Math.ceil(w)||background.height!==Math.ceil(h)){
            background.width=Math.ceil(w);background.height=Math.ceil(h);
            field='';
        }
        wide=document.body.classList.contains('zoom-mode');
        compact=w<670||h<460;
        const portrait=w<h;
        cx=w*(wide&&!portrait ? .52:.49);
        scope=Math.min(w*.94,h*(wide ? .93:1.12));
        measure();paint();
    }
    function pick(x,y){
        const r=canvas.getBoundingClientRect();x-=r.left;y-=r.top;
        for(const {rect,action} of guides)
            if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)return action;
        let closest=null,limit=Infinity;
        for(let i=hits.length-1;i>=0;i--){
            const hit=hits[i];
            const d=hypot(hit.p[0]-x,hit.p[1]-y);
            if(d<=hit.size&&d<limit){limit=d;closest=hit.action}
        }
        return closest;
    }
    function turn(dx,dy){
        yaw=((yaw+dx*.006+3*Math.PI)%tau)-Math.PI;
        pitch=clamp(pitch+dy*.006,-1.35,1.35);
        schedule();
    }
    function save(url){
        if(yaw)url.searchParams.set('yaw',yaw.toFixed(5));else url.searchParams.delete('yaw');
        if(pitch)url.searchParams.set('tilt',pitch.toFixed(5));else url.searchParams.delete('tilt');
        if(!labels)url.searchParams.set('labels','off');else url.searchParams.delete('labels');
    }
    $('zoom-labels').setAttribute('aria-pressed',String(labels));
    loadBackdrop();
    return {resize,pick,turn,save,anchor,
        // Match the live orbit regardless of the atlas's current scale.
        orbitSpan(pixels){return hypot(...snapshot.Neptune.p)*scope/pixels},
        draw(p,layout=false,defer=false){progress=p;if(layout)measure();if(defer)schedule();else paint()},
        align(){
            if(!yaw&&!pitch)return null;
            const x=yaw,y=pitch;
            return t=>{
                const remaining=1-tween(0,1,t);
                yaw=x*remaining;pitch=y*remaining;
            };
        },
        reset(){yaw=pitch=0;schedule()},
        toggle(){labels=!labels;$('zoom-labels').setAttribute('aria-pressed',String(labels));schedule()}
    };
}
