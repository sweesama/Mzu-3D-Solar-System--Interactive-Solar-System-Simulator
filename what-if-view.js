(function (root) {
    'use strict';
    const TAU = 2 * Math.PI;
    const colors = { earth:'#81d8ff', 'moon-a':'#ffca83', 'moon-b':'#a7cbff', sun:'#ffba59', 'jupiter-star':'#ff835d' };
    const names = { earth:'earth', 'moon-a':'a', 'moon-b':'b', sun:'star', 'jupiter-star':'red' };
    const sprites = new Map();
    const createCanvas = (w,h=w) => Object.assign(document.createElement('canvas'),{width:w,height:h});
    function random(seed) {
        return () => (seed = seed * 16807 % 2147483647) / 2147483647;
    }
    function circle(ctx,x,y,r,fill) {
        ctx.beginPath();
        ctx.arc(x,y,r,0,TAU);
        ctx.fillStyle = fill;
        ctx.fill();
    }
    function glow(ctx,x,y,r,color) {
        const g = ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,color.slice(0,7)+'00');
        ctx.fillStyle = g;
        ctx.fillRect(x-r,y-r,r*2,r*2);
    }

    // Sample the site's equirectangular maps on an orthographic globe.
    function surface(img,turn,star) {
        const source = createCanvas(768,384).getContext('2d');
        source.drawImage(img,0,0,768,384);
        const pixels = source.getImageData(0,0,768,384).data;
        const c = createCanvas(256), ctx=c.getContext('2d'), disk=ctx.createImageData(256,256);
        for(let i=0;i<65536;i++){
            const x=(i%256-127.5)/128, y=(Math.floor(i/256)-127.5)/128;
            if (x*x+y*y>=1) continue;
            const z=Math.sqrt(1-x*x-y*y);
            const u=Math.floor(768*(turn+Math.atan2(x,z)/TAU))%768;
            const v=Math.floor(384*(.5+Math.asin(y)/Math.PI));
            const k=(v*768+u)*4;
            if(star) {
                // A self-luminous surface with limb darkening, not a sunlit hemisphere.
                const intensity=(.58+.56*z)*(.35*pixels[k]+.65*pixels[k+1]);
                const red=star==='jupiter-star';
                disk.data[i*4]=100+intensity;
                disk.data[i*4+1]=intensity*(red?.52:1.06);
                disk.data[i*4+2]=Math.max(0,intensity-120)*(red?.43:1.1);
                disk.data[i*4+3]=255;
                continue;
            }
            const brightness=.19+Math.max(0,1.04*z-.58*x-.44*y);
            for(let channel=0;channel<3;channel++){
                disk.data[i*4+channel]=pixels[k+channel]*brightness+(channel===2?40:12)*(1-z);
            }
            disk.data[4*i+3]=255;
        }
        ctx.putImageData(disk,0,0);
        return c;
    }
    function loadMap(name, file, redraw) {
        if (sprites.has(name)) return;
        sprites.set(name,null);
        const image = new Image();
        image.onload = () => {
            try {
                sprites.set(name,surface(image,.55,name==='sun'?name:null));
                if(name==='sun') sprites.set('jupiter-star',surface(image,.74,'jupiter-star'));
                if(name==='moon-a') sprites.set('moon-b',surface(image,.84));
            } catch { /* Keep a shaded disc when canvas readback is disabled. */ }
            redraw();
        };
        image.src = 'textures/'+file+'.webp';
    }
    function backdrop(ctx,w,h) {
        ctx.fillStyle='#030813';
        ctx.fillRect(0,0,w,h);
        glow(ctx,w*.28,h*.63,w*.76,'#122b4e88');
        glow(ctx,w*.74,h*.02,w*.5,'#33255147');
        const rand = random(1601);
        for (let i=0;i<w*h/355;i++) {
            const x = rand()*w, y=rand()*h;
            const radius=.22+Math.pow(rand(),8)*1.04;
            if (radius>1.17) glow(ctx,x,y,6,'#8ab8ff6b');
            ctx.globalAlpha=.18+rand()*.65;
            circle(ctx,x,y,radius,i%9===0?'#ffdbb2':'#d7e7ff');
        }
        ctx.globalAlpha=1;
    }
    function disc(ctx,id,x,y,r) {
        const col=colors[id], star=id==='sun'||id==='jupiter-star';
        const image = sprites.get(id);
        glow(ctx,x,y,r*(star?3.75:2.1),col+(star?'64':'5a'));
        glow(ctx,x,y,r*1.55,col+'a9');
        if (image) {
            ctx.drawImage(image,x-r,y-r,r*2,r*2);
        } else {
            const g=ctx.createRadialGradient(x-r*.42,y-r*.45,0,x,y,r);
            g.addColorStop(0,'#fff');
            g.addColorStop(.58,col);
            g.addColorStop(1,'#192437');
            circle(ctx,x,y,r,g);
        }
    }
    function buildScene(sim,key,redraw) {
        loadMap('earth','overview/2k_earth_daymap',redraw);
        if(key==='moons') loadMap('moon-a','previews/2k_moon',redraw);
        else loadMap('sun','sandbox/sun',redraw);
        const angle = {sun:-1.13,moons:.22,jupiter:.73,mass:.65}[key];
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const rotate = (point,origin) => {
            const x = point.x-(origin?.x || 0), y=point.y-(origin?.y || 0);
            return {x:x*ca-y*sa,y:-(x*sa+y*ca)};
        };
        const center = key==='moons' ? 'earth' : null;
        const paths = [];
        for(const reference of [true,false]){
            const frame = reference ? sim.reference(0) : sim.state(0);
            const opts={reference,maxPoints:900};
            const origin = center ? sim.trajectory(center,opts) : null;
            for(const {id} of frame.bodies){
                if(id===center || (id==='sun' && key!=='jupiter')) continue;
                const route = sim.trajectory(id,opts);
                const points = route.map((p,i)=>({ ...rotate(p,origin?.[i]), time:p.time }));
                paths.push({id,reference,points});
            }
        }
        const bounds = {left:0,right:0,top:0,bottom:0};
        for(const {points} of paths) for(const p of points) {
            bounds.left=Math.min(bounds.left,p.x);
            bounds.right=Math.max(bounds.right,p.x);
            bounds.top=Math.min(bounds.top,p.y);
            bounds.bottom=Math.max(bounds.bottom,p.y);
        }
        // A full circle remains visible in the disappearing-Sun comparison.
        if(key==='sun'){
            bounds.top=Math.min(-1,bounds.top);
            bounds.bottom=Math.max(1,bounds.bottom);
            bounds.left=Math.min(-1,bounds.left);
            bounds.right=Math.max(1,bounds.right);
        }
        return {paths,bounds,rotate,center};
    }

    // Fixed aspect and one physical scale on both axes, including during scrubbing.
    function render(ctx,w,h,state,sky) {
        const {scene,sim,key,t,time,compare} = state;
        const {bounds,rotate,center,paths}=scene;
        if (sky) ctx.drawImage(sky,0,0,w,h);
        else backdrop(ctx,w,h);
        const compact=w<480;
        const padX=compact?32:54, padY=compact?56:70;
        const scale = Math.min((w-2*padX)/(bounds.right-bounds.left),(h-2*padY)/(bounds.bottom-bounds.top));
        const cx=w/2-scale*(bounds.left+bounds.right)/2;
        const cy=h/2-scale*(bounds.top+bounds.bottom)/2+5;
        const project = p=>({x:cx+p.x*scale,y:cy+p.y*scale});
        function positions(frame){
            const origin = frame.bodies.find(b=>b.id===center)?.position;
            return Object.fromEntries(frame.bodies.map(b=>[b.id,project(rotate(b.position,origin))]));
        }
        const points=positions(sim.state(time));
        const original=positions(sim.reference(time));
        const sunGone = key==='sun' && time>0;
        ctx.save();
        ctx.lineCap='round';
        if (compare && key==='sun'){
            ctx.setLineDash([5,6]);
            ctx.strokeStyle='#9ac2d784';
            ctx.beginPath();
            ctx.arc(cx,cy,scale,0,TAU);
            ctx.stroke();
        }
        for(const path of paths) {
            const {id,reference}=path;
            if(reference && (!compare || key==='sun')) continue;
            const color=id==='moon-b'?'#7acbff':id==='jupiter-star'?'#ff8b70':'#ffca80';
            const line = (trace)=>{
                ctx.beginPath();
                ctx.setLineDash(reference?[4,6]:[]);
                ctx.strokeStyle=reference?'#a6cced85':color+(trace?'ff':'6b');
                ctx.lineWidth=trace ? 2 : reference ? 1.15 : 1.5;
                for(let i=0;i<path.points.length;i++){
                    const sample=path.points[i];
                    if(trace && sample.time>time) break;
                    const x=cx+sample.x*scale,y=cy+sample.y*scale;
                    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
                }
                if(trace) ctx.lineTo(points[id].x,points[id].y);
                ctx.stroke();
            };
            line(false);
            if(!reference) line(true);
        }
        ctx.setLineDash([]);
        if (key==='sun') {
            const line=paths.find(p=>!p.reference).points;
            const end=project(line.at(-1)), start=project(line[0]);
            ctx.save();
            ctx.translate(end.x,end.y);
            ctx.rotate(Math.atan2(end.y-start.y,end.x-start.x)+Math.PI/2);
            ctx.fillStyle='#ffd693';
            ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(-5,5);ctx.fill();
            ctx.restore();
            if(time>0 && time<sim.signalDelayDays){
                ctx.strokeStyle='#ffebaeaa';
                ctx.beginPath();ctx.arc(cx,cy,scale*time/sim.signalDelayDays,0,TAU);ctx.stroke();
            }
        }
        if(compare) for(const [id,p] of Object.entries(original)){
            if(!points[id] || Math.hypot(points[id].x-p.x,points[id].y-p.y)<9) continue;
            circle(ctx,p.x,p.y,5,'#071724');
            ctx.strokeStyle='#b9e4ff'; ctx.lineWidth=1.6; ctx.stroke();
        }
        // Preserve a visible gap at periapsis even with exaggerated radii.
        const periapsis=key==='mass'?scale/Math.max(1,2*sim.parameter-1):scale;
        const bodies=Object.entries(points).map(([id,p])=>{
            const star=id==='sun' || id==='jupiter-star';
            const size = Math.min(w,h);
            let r = id==='sun' && sunGone ? 4 : star ? size*(key==='jupiter'?(id==='sun'?.045:.032):.073)
                : id==='earth' ? size*(key==='moons'?.072:key==='jupiter'?.025:.041) : size*.029;
            if(key==='mass'||key==='jupiter'||key==='sun') r=Math.min(r,Math.max(star?6:4,periapsis*(star?.43:.27)));
            if(id==='sun' && sunGone){
                ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.strokeStyle='#f9bb70';ctx.stroke();
            } else disc(ctx,id,p.x,p.y,r);
            return {id,r,...p,label:id==='sun' && sunGone ? t('old') : t(names[id])};
        });
        // Place labels in free space rather than across close conjunctions.
        const occupied=bodies.map(b=>({x:b.x-b.r-2,y:b.y-b.r-2,w:2*b.r+4,h:2*b.r+4}));
        const fontSize=compact?11:w>940?19:13;
        ctx.font='600 '+fontSize+'px system-ui, sans-serif';
        ctx.textAlign='center';ctx.textBaseline='middle';
        for(const b of bodies){
            const width=ctx.measureText(b.label).width+10;
            const dy=b.r+fontSize*.8+6, dx=b.r+width/2+4;
            for(const [ox,oy] of [[0,dy],[0,-dy],[dx,0],[-dx,0],[dx,dy],[-dx,-dy],[dx,-dy],[-dx,dy]]){
                const x=Math.max(5+width/2,Math.min(w-5-width/2,b.x+ox)), y=b.y+oy;
                const box={x:x-width/2,y:y-fontSize*.7,w:width,h:fontSize*1.4};
                if(y<44 || y>h-31 || occupied.some(o=>o.x<box.x+box.w && o.x+o.w>box.x && o.y<box.y+box.h && o.y+o.h>box.y)) continue;
                occupied.push(box);
                ctx.strokeStyle='#050b17ed';ctx.lineWidth=4;ctx.lineJoin='round';
                ctx.strokeText(b.label,x,y);
                ctx.fillStyle=colors[b.id];ctx.fillText(b.label,x,y);
                break;
            }
        }
        ctx.restore();
    }
    function display(canvas) {
        const ctx=canvas.getContext('2d');
        let sky, w, h;
        return state=>{
            const rect=canvas.getBoundingClientRect();
            const ratio=Math.min(window.devicePixelRatio || 1,2);
            const width=Math.round(rect.width*ratio),height=Math.round(rect.height*ratio);
            if(!width || !height) return;
            if(!sky || width!==canvas.width || height!==canvas.height){
                canvas.width=width;canvas.height=height;
                w=rect.width;h=rect.height;
                ctx.setTransform(ratio,0,0,ratio,0,0);
                sky=createCanvas(width,height);
                const bg=sky.getContext('2d');
                bg.scale(ratio,ratio);
                backdrop(bg,w,h);
            }
            render(ctx,w,h,state,sky);
        };
    }
    function poster(state,elapsed,parameter,title,headline) {
        const {t,key}=state;
        const canvas=createCanvas(1080,1350),ctx=canvas.getContext('2d');
        ctx.fillStyle='#0b1421';ctx.fillRect(0,0,1080,1350);
        function wrap(text,y,step) {
            const words=text.match(/[\u3400-\u9fff]|[^\s\u3400-\u9fff]+\s*|\s+/gu) || [];
            let line='';
            for(const word of words){
                if(ctx.measureText(line+word).width>952 && line){
                    ctx.fillText(line.trim(),64,y); y+=step; line='';
                }
                line+=word;
            }
            ctx.fillText(line.trim(),64,y);
        }
        ctx.fillStyle='#ffa95b';ctx.font='600 26px system-ui';ctx.fillText(t('series')+'    /    '+t('brand'),64,68);
        ctx.fillStyle='#fff';ctx.font='bold 55px system-ui';wrap(title,152,64);
        ctx.save();ctx.translate(0,266);render(ctx,1080,610,state);ctx.restore();
        ctx.fillStyle='#b4d8ff';ctx.font='500 25px system-ui';ctx.fillText(elapsed+'    /    '+t('p'+key)+'   '+parameter,64,932,952);
        ctx.fillStyle='#ffcd81';ctx.font='600 40px system-ui';wrap(headline,1018,52);
        ctx.fillStyle='#f9fbff';ctx.font='600 38px system-ui';ctx.fillText('3dsolarsystem.net/what-if.html#'+key,64,1187);
        ctx.fillStyle='#aec0d5';ctx.font='22px system-ui';ctx.fillText(t('scale'),64,1256);
        ctx.font='19px system-ui';ctx.fillText(t('maps')+' · CC BY 4.0 · solarsystemscope.com/textures · creativecommons.org/licenses/by/4.0',64,1300,953);
        return canvas;
    }
    root.WhatIfView=Object.freeze({buildScene,display,poster});
})(window);
