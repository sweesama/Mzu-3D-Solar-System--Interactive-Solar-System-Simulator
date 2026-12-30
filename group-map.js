// Positions are in heliocentric light-years rotated into Galactic axes,
// then translated to the centre of the Milky Way. No orbital integration.
const $=id=>document.getElementById(id);
const tau=Math.PI*2;
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
const ease=t=>t*t*(3-2*t);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
export const objects={MilkyWay:{p:[0,0,0],icon:'galactic-center/gaia-face.webp'}};
const m31='AndromedaGalaxy';
const m33='TriangulumGalaxy';
const spirals=new Set([m31,m33]);
const duration=7800;
const radius=SkyCatalog.findSkyTarget('GalacticCenter').ly;
for(const id of [m31,'LMC','SMC',m33]){
    const {ra,dec,ly}=SkyCatalog.findSkyTarget(id);
    const p=NearbyScene.position(ra,dec,ly);
    p[0]-=radius;
    objects[id]={p,ly,icon:id===m31?'observations/heic1112f.jpg':'deep-sky/'+id+'.webp'};
}
export const paths={
    AndromedaGalaxy:['MilkyWay',m31],
    TriangulumGalaxy:['MilkyWay',m33],
    LMC:['MilkyWay','LMC'],
    SMC:['MilkyWay','SMC'],
    pair:['LMC','SMC'],
    m31m33:[m31,m33]
};

export function gesture(el,move,pick,pin){
    const points=new Map();
    let tap;
    el.onpointerdown=e=>{
        const control=e.target.closest('button,a');
        if((control&&control!==pin)||e.button!==0||points.size===2)return;
        tap=!points.size&&pick?e:null;
        el.setPointerCapture(e.pointerId);
        points.set(e.pointerId,e);
    };
    el.onpointermove=e=>{
        const old=points.get(e.pointerId);
        if(!old)return;
        if(tap&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<5)return;
        tap=null;
        const other=[...points.values()].find(pt=>pt!==old);
        points.set(e.pointerId,e);
        const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY;
        if(!other)move(dx,dy,1,e.clientX,e.clientY);
        else{
            const dist=p=>Math.max(3,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
            move(dx/2,dy/2,dist(e)/dist(old),(e.clientX+other.clientX)/2,(e.clientY+other.clientY)/2);
        }
    };
    el.onpointerup=e=>{
        if(tap&&tap.pointerId===e.pointerId)pick(e.clientX,e.clientY,tap.target);
        points.delete(e.pointerId);tap=null;
    };
    el.onpointercancel=el.onlostpointercapture=e=>{points.delete(e.pointerId);tap=null};
    el.onwheel=e=>{
        if(e.ctrlKey||e.metaKey)return;
        e.preventDefault();
        move(0,0,Math.exp(-clamp(e.deltaY*(e.deltaMode ? .06 : .0017),-.32,.32)),e.clientX,e.clientY);
    };
}

// Faint, fixed background stipple conveys no additional catalogue positions.
function backdrop(ctx,w,h){
    const g=ctx.createRadialGradient(.49*w,.48*h,0,.49*w,.48*h,.72*Math.max(w,h));
    g.addColorStop(0,'#091322');g.addColorStop(.65,'#030812');g.addColorStop(1,'#01040a');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    let seed=1345;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<w*h/440;i++){
        const x=random()*w,y=random()*h,r=random()**6;
        ctx.fillStyle='rgba(188,211,249,'+(.16+r*.55)+')';
        ctx.fillRect(x,y,.65+r,.65+r);
    }
}
// A soft edge makes the observed fields readable as icons. They always
// face the viewer and do not represent a galaxy's physical extent or tilt.
function thumbnail(image,id){
    const canvas=document.createElement('canvas');
    const n=id===m31?640:448;
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d');
    const factor=n/Math.min(image.naturalWidth,image.naturalHeight);
    const w=image.naturalWidth*factor,h=image.naturalHeight*factor;
    ctx.drawImage(image,(n-w)/2,(n-h)/2,w,h);
    ctx.globalCompositeOperation='destination-in';
    const g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n*.5);
    g.addColorStop(id==='MilkyWay' ? .57:.39,'white');g.addColorStop(1,'transparent');
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    return canvas;
}

export function createMap({choose,progress,arrive,step,visit}){
    const canvas=$('chart'),ctx=canvas.getContext('2d',{alpha:false});
    const icons={},background=document.createElement('canvas');
    const markers=[...document.querySelectorAll('.pin')];
    const plane=$('plane');
    let w,h,cx,cy,frame,view,route,from,to,anim,screen={},hits=[],bounds=[],grid=true;
    let approach=null;
    let flying=false,elapsed=0,last=0,travel=0,dirty=true;
    const small=()=>w<=640&&h>w;
    const adjacent=()=>!paths[route].some(id=>spirals.has(id));
    function queue(){if(!frame&&!document.hidden)frame=requestAnimationFrame(render)}
    function boundsChanged(){dirty=true;queue()}
    function preset(){
        const clouds=adjacent(),mobile=small();
        const yaw=clouds?(mobile?-.40:-.80):(mobile ? .68:1.135);
        const pitch=clouds?(mobile?-.80:-1.04):(mobile ? .95:.56);
        // Frame both spiral galaxies. Moving between routes changes the
        // camera target, never the relative position of either galaxy.
        const far=mix(objects[m31].p,objects[m33].p,route===m33 ? .4:.15);
        const focus=clouds?mix([0,0,0],mix(objects.LMC.p,objects.SMC.p,.5),.54):mix(objects.MilkyWay.p,far,.5);
        const scale=clouds?
            (mobile?Math.min(w*.53/94000,h*.25/64000):Math.min(w*.5/124000,h*.33/67000)):
            (mobile?Math.min(w*.59/1000000,h*(h<680 ? .24:.31)/1365000):Math.min(w*.50/1300000,h*(h<355 ? .61:.70)/1000000));
        return {focus,scale,yaw,pitch,zoom:1};
    }
    function resize(){
        w=canvas.clientWidth;h=canvas.clientHeight;
        const dpr=Math.min(2,devicePixelRatio||1);
        canvas.width=Math.round(dpr*w);canvas.height=Math.round(dpr*h);
        ctx.setTransform(dpr,0,0,dpr,0,0);
        background.width=w;background.height=h;
        backdrop(background.getContext('2d'),w,h);
        cx=w*(small() ? .45:.515);cy=h*(small() ? (h<680 ? .464:.495):.47);
        if(route){anim=null;view=preset()}
        boundsChanged();
    }
    function reset(){
        anim=null;view=preset();queue();
    }
    let departure,arrival;
    function setRoute(name,reverse){
        const prev=route;
        route=name;
        [departure,arrival]=reverse?paths[name].slice().reverse():paths[name];
        from=objects[departure].p;to=objects[arrival].p;
        elapsed=travel=0;flying=false;anim=null;
        const goal=preset();
        if(prev&&prev!==name&&(paths[prev].some(id=>spirals.has(id))||!adjacent())&&!reduced.matches)
            anim={before:view,goal,time:performance.now()};
        else view=goal;
        boundsChanged();
    }
    function move(dx,dy,factor){
        if(flying||approach)return;
        anim=null;
        view.zoom=clamp(view.zoom*factor,.48,6);
        view.yaw+=dx*.006;
        view.pitch=clamp(view.pitch+dy*.006,-1.555,1.555);
        queue();
    }
    function render(now){
        frame=0;
        if(!view)return;
        if(anim){
            const {before,goal,time}=anim;
            const k=ease(clamp((now-time)/900,0,1));
            const scale=before.scale*before.zoom*(goal.scale/(before.scale*before.zoom))**k;
            // Use a logarithmic field-of-view interpolation for the long jump.
            const t=before.scale*before.zoom===goal.scale?1-k:(1/scale-1/goal.scale)/(1/(before.scale*before.zoom)-1/goal.scale);
            view={scale,zoom:1,focus:mix(goal.focus,before.focus,t),
                yaw:before.yaw+(goal.yaw-before.yaw)*k,pitch:before.pitch+(goal.pitch-before.pitch)*k};
            if(k===1){view=goal;anim=null}
        }
        if(flying){
            elapsed+=Math.max(0,now-last);last=now;
            travel=ease(clamp(elapsed/duration,0,1));
            progress(travel);
        }
        const {yaw,pitch}=view;
        const cs=Math.cos(yaw),sn=Math.sin(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
        let focus=view.focus,scale=view.scale*view.zoom;
        if(elapsed>0&&!reduced.matches){
            const follow=ease(clamp(travel*3,0,1));
            focus=mix(focus,mix(from,to,travel),follow);
            scale*=1+.68*Math.sin(Math.PI*travel)+3.6*travel**7;
        }
        // Marker clicks use a short approach from the current view. Leave the
        // route player's preset, scrubber and the user orbit untouched.
        const k=approach?.k||0;
        if(approach){
            focus=mix(focus,objects[approach.id].p,1-(1-k)**2);
            scale*=1+1.45*k;
        }
        const project=p=>{
            const x=p[0]-focus[0],y=p[1]-focus[1],z=p[2]-focus[2];
            const q=-x*sn+y*cs;
            return [cx+(w/2-cx)*k+(x*cs+y*sn)*scale,cy+(h/2-cy)*k-(q*sp+z*cp)*scale,z*sp-q*cp];
        };
        ctx.drawImage(background,0,0,w,h);
        const ids=Object.keys(objects);
        screen=Object.fromEntries(ids.map(id=>[id,project(objects[id].p)]));
        function line(a,b,colour,width=1){
            ctx.strokeStyle=colour;ctx.lineWidth=width;
            ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
        }
        const gap=adjacent()?50000:500000;
        $('scale').textContent=grid?step(gap):'';
        if(grid){
            ctx.save();
            const opacity=clamp(gap*scale/120,.28,1);
            const count=adjacent()?8:11;
            ctx.globalAlpha=opacity*(1-k);
            for(let i=-count;i<=count;i++){
                const tint=i===0?'#7298be55':'#6690bd24';
                line(project([i*gap,-count*gap,0]),project([i*gap,count*gap,0]),tint);
                line(project([-count*gap,i*gap,0]),project([count*gap,i*gap,0]),tint);
            }
            ctx.setLineDash([3,5]);
            for(const id of ids){
                if(id==='MilkyWay'||adjacent()===spirals.has(id))continue;
                const [x,y]=objects[id].p;
                const foot=project([x,y,0]);
                line(foot,screen[id],'#b1d7ff75');
                ctx.beginPath();ctx.ellipse(foot[0],foot[1],5,Math.max(1,5*Math.abs(sp)),0,0,tau);
                ctx.fillStyle='#b3d8ff85';ctx.fill();
            }
            ctx.restore();
        }
        const a=project(from),b=project(to);
        const ship=project(mix(from,to,travel));
        const heading=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const extent=Math.hypot(b[0]-a[0],b[1]-a[1]);
        ctx.save();
        ctx.globalAlpha=1-k;
        ctx.setLineDash([5,5]);line(ship,b,'#ffda96cd',1.4);ctx.setLineDash([]);
        if(elapsed){
            ctx.shadowColor='#f9a542';ctx.shadowBlur=8;
            line(a,ship,'#ffe4ab',1.9);
        }
        // The arrow follows the projected segment, including reversed trips.
        if(extent>72){
            const point=elapsed?ship:mix(a,b,.5);
            ctx.translate(point[0],point[1]);ctx.rotate(heading);
            ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-6,-5);ctx.lineTo(-3,0);ctx.lineTo(-6,5);ctx.closePath();
            ctx.fillStyle='#ffe2a6';ctx.fill();
        }
        ctx.restore();
        if(dirty){
            const credits=$('map-credits').getBoundingClientRect();
            $('trip').style.setProperty('--clearance',Math.ceil(h-credits.top+11)+'px');
            bounds=['back','zoom-journey','mw-link','help','lang-toggle','map-tools','trip','map-credits'].map(id=>$(id).getBoundingClientRect());
            bounds.push(document.querySelector('.heading').getBoundingClientRect(),$('routes').getBoundingClientRect(),document.querySelector('aside').getBoundingClientRect());
            for(const el of markers){el.hidden=false;el.size=[el.offsetWidth,el.offsetHeight]}
            dirty=false;
        }
        const occupied=bounds.slice(),shown=new Set();
        const near=adjacent(),collapsed=!near&&view.zoom<2.45;
        const basis=Math.min(w,h);
        const base=clamp(basis*(h<355 ? .21:.255),64,225)*clamp((scale/preset().scale)**.42,.6,1.6);
        const gapOnScreen=Math.hypot(screen[m31][0]-screen[m33][0],screen[m31][1]-screen[m33][1]);
        const spiralSize=Math.min(base,Math.max(19,gapOnScreen*.86));
        const sizes={
            MilkyWay:base*(near ? .91:1),
            AndromedaGalaxy:spiralSize*1.40,
            TriangulumGalaxy:spiralSize*1.12,
            LMC:collapsed?6:base*.79,
            SMC:collapsed?5:base*.68
        };
        if(elapsed&&!reduced.matches){
            const approach=ease(clamp((travel-.83)/.17,0,1));
            sizes[arrival]+=(Math.max(sizes[arrival],basis*.83)-sizes[arrival])*approach;
        }
        if(approach)sizes[approach.id]+=(basis*(approach.id===m31?1.38/Math.max(1,1.54/Math.max(1,w/h)):.83)-sizes[approach.id])*k;
        hits=[];
        const visible=ids.filter(id=>!near||!spirals.has(id)||anim);
        for(const id of visible.sort((a,b)=>screen[a][2]-screen[b][2])){
            const [x,y]=screen[id],d=sizes[id];
            if(x<-d||x>w+d||y<-d||y>h+d)continue;
            ctx.save();
            ctx.globalAlpha=approach?.id===id?1:1-k;
            if(icons[id]&&d>10){
                ctx.globalCompositeOperation='lighter';
                if(approach?.id===id&&id===m31){
                    ctx.translate(x,y);
                    ctx.rotate(((w/h<1.2?1:.48)-.86)*k);
                    ctx.drawImage(icons[id],-d/2,-d/2,d,d);
                }else ctx.drawImage(icons[id],x-d/2,y-d/2,d,d);
            }else{
                ctx.fillStyle='#e0f2ff';ctx.shadowColor='#9ccfff';ctx.shadowBlur=10;
                ctx.beginPath();ctx.arc(x,y,d>10?5:d*.5,0,tau);ctx.fill();
            }
            if(!approach&&arrival===id&&d>10){
                ctx.lineWidth=1.65;ctx.strokeStyle='#ffda91';
                for(let i=0;i<4;i++){
                    ctx.beginPath();ctx.arc(x,y,d*.42,i*tau/4-.125,i*tau/4+.125);ctx.stroke();
                }
            }
            ctx.restore();
            hits.push({id,x,y,r:Math.max(14,d*.34)});
            occupied.push({left:x-d*.29,right:x+d*.29,top:y-d*.29,bottom:y+d*.29});
        }
        function label(id,x,y,size,below){
            if(x<4||x>w-4||y<4||y>h-4)return;
            const el=$('marker-'+id),[width,height]=el.size;
            const gap=size*.43+height/2+5;
            const side=size*.43+width/2+8;
            const v=below?1:-1;
            const positions=[[0,v*gap],[0,-v*gap],[-side,0],[side,0],[0,v*(gap+height+5)],[0,-v*(gap+height+5)],[-side,v*gap],[side,-v*gap],
                [-side,-v*gap],[side,v*gap],[-side,-gap*.65],[side,-gap*.65],[-side,gap*.65],[side,gap*.65]];
            // Try the preferred locations first. If a long translation won't
            // fit, look at the nearest gaps beside the occupied rectangles.
            function* candidates(){
                yield* positions;
                const xs=[x],ys=[y];
                for(const r of occupied){
                    if(r.width===0)continue;
                    xs.push(r.left-5-width/2,r.right+5+width/2);
                    ys.push(r.top-5-height/2,r.bottom+5+height/2);
                }
                const alternatives=[];
                for(const X of xs)for(const Y of ys){
                    const dx=X-x,dy=Y-y,d=dx*dx+dy*dy;
                    if(d<Math.max(165,size*1.35)**2)alternatives.push([dx,dy,d]);
                }
                yield* alternatives.sort((a,b)=>a[2]-b[2]);
            }
            for(const [dx,dy] of candidates()){
                const left=clamp(x+dx-width/2,5,w-width-5),top=y+dy-height/2;
                const right=left+width,bottom=top+height;
                if(top<4||bottom>h-4||occupied.some(r=>r.width!==0&&left<r.right+3&&right>r.left-3&&bottom>r.top-3&&top<r.bottom+3))continue;
                occupied.push({left,top,right,bottom});
                shown.add(el);el.hidden=false;
                el.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
                el.classList.toggle('selected',id===arrival);
                const end=[clamp(x,left,right),clamp(y,top,bottom)];
                const len=Math.hypot(x-end[0],y-end[1]);
                if(len>size*.44+10||id==='clouds')line(mix([x,y],end,(id==='clouds'?4:size*.4)/len),end,'#aec9e3a8');
                return;
            }
        }
        if(!approach&&!anim&&(!elapsed||reduced.matches)){
            if(!near){
                label(m31,...screen[m31].slice(0,2),sizes.AndromedaGalaxy,false);
                label(m33,...screen[m33].slice(0,2),sizes.TriangulumGalaxy,true);
            }
            label('MilkyWay',...screen.MilkyWay.slice(0,2),sizes.MilkyWay,!collapsed);
            if(collapsed){
                const center=mix(screen.LMC,screen.SMC,.5);
                label('clouds',center[0],center[1],sizes.MilkyWay,true);
            }else{
                label('LMC',...screen.LMC.slice(0,2),sizes.LMC,false);
                label('SMC',...screen.SMC.slice(0,2),sizes.SMC,true);
            }
        }
        for(const el of markers)el.hidden=!shown.has(el);
        if(elapsed){
            ctx.save();ctx.translate(ship[0],ship[1]);ctx.rotate(heading);
            ctx.shadowColor='#ffbd42';ctx.shadowBlur=10;
            ctx.fillStyle='#fff6d4';ctx.strokeStyle='#19150c';ctx.lineWidth=1;
            ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-8,-6);ctx.lineTo(-5,0);ctx.lineTo(-8,6);ctx.closePath();
            ctx.stroke();ctx.fill();ctx.restore();
        }
        if(flying&&travel===1){flying=false;arrive()}
        if(anim||flying)queue();
    }
    function loadIcon(id){
        if(id in icons)return;
        icons[id]=null;
        const img=new Image();
        img.onload=()=>{icons[id]=thumbnail(img,id);queue()};
        img.onerror=()=>{delete icons[id]};
        img.src='textures/'+objects[id].icon;
    }
    function select(id){
        if(approach)return;
        if(visit&&id!=='MilkyWay'&&id!=='clouds'&&!anim&&!elapsed&&!flying){visit(id);return}
        if(id==='MilkyWay')return $('mw-link').click();
        choose(id==='clouds'?'LMC':id);
    }
    gesture(canvas,move,(x,y)=>{
        const hit=hits.map(h=>({...h,d:Math.hypot(x-h.x,y-h.y)}))
            .filter(h=>h.d<=h.r).sort((a,b)=>a.d-b.d)[0];
        if(hit)select(hit.id);
    });
    for(const el of markers)if(el.tagName==='BUTTON')el.onclick=()=>select(el.id.slice(7));
    $('zoom-in').onclick=()=>move(0,0,1.35);
    $('zoom-out').onclick=()=>move(0,0,1/1.35);
    $('reset-map').onclick=()=>{if(flying||elapsed)choose(route,departure===paths[route][1]);else reset()};
    plane.onclick=()=>{grid=!grid;plane.setAttribute('aria-pressed',String(grid));queue()};
    const keys={ArrowRight:[-29,0,1],ArrowLeft:[29,0,1],ArrowDown:[0,26,1],ArrowUp:[0,-26,1],
        '+':[0,0,1.25],'=':[0,0,1.25],'-':[0,0,.8]};
    document.addEventListener('keydown',e=>{
        if(approach||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.tagName==='INPUT'&&e.key!=='Escape')return;
        if(Object.hasOwn(keys,e.key)){move(...keys[e.key]);e.preventDefault()}
        if(e.key==='Escape')$('reset-map').click();
    });
    addEventListener('resize',resize);
    if(window.ResizeObserver)new ResizeObserver(boundsChanged).observe($('map-credits'));
    for(const id of ['MilkyWay','LMC','SMC'])loadIcon(id);
    resize();
    return {
        approach(id,k){approach=id?{id,k}:null;queue()},
        show(name,reverse){
            if(paths[name].some(id=>spirals.has(id)))for(const id of spirals)loadIcon(id);
            setRoute(name,reverse);
        },
        // Preserve the user's rotation and magnification. Recalculate
        // the absolute framing for the current viewport on return.
        snapshot(){
            if(!view)return null;
            return {yaw:view.yaw,pitch:view.pitch,zoom:view.zoom,grid};
        },
        restore(saved){
            if(!view || !saved || ![saved.yaw,saved.pitch,saved.zoom].every(Number.isFinite))return;
            anim=null;
            view.yaw=saved.yaw%(Math.PI*2);
            view.pitch=clamp(saved.pitch,-1.555,1.555);
            view.zoom=clamp(saved.zoom,.48,6);
            grid=saved.grid!==false;
            plane.setAttribute('aria-pressed',String(grid));
            boundsChanged();
        },
        boundsChanged,
        start(){
            if(!elapsed)reset();
            last=performance.now();flying=true;boundsChanged();
        },
        pause(){flying=false},
        seek(value){
            flying=false;anim=null;
            travel=clamp(value,0,1);
            // Invert smoothstep so resuming a distance scrub never jumps.
            elapsed=duration*(.5-Math.sin(Math.asin(1-2*travel)/3));
            progress(travel);boundsChanged();
        },
        cancel(){flying=false;travel=elapsed=0;boundsChanged()}
    };
}
