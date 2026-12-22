// All world coordinates are heliocentric light-years in the Galactic frame.
// Use the same ICRS rotation as build_galaxy_maps.cjs. The distant BSC5
// layer carries directions only and never participates in picking or ranges.
(() => {
'use strict';
const tau=Math.PI*2, degree=tau/360;
const {cos,sin,hypot}=Math;
const cap=(v,min,max)=>Math.min(max,Math.max(min,v));
function position(ra,dec,ly=1){
    const d=dec*degree,a=ra*degree;
    const x=ly*cos(d)*cos(a),y=ly*cos(d)*sin(a),z=ly*sin(d);
    return [
        -.0548755604*x-.8734370902*y-.4838350155*z,
         .4941094279*x-.4448296300*y+.7469822445*z,
        -.8676661490*x-.1980763734*y+.4559837762*z
    ];
}
const separation=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const tone={O:'#9fb9ff',B:'#aacaff',A:'#bfdfff',F:'#eaf3ff',G:'#ffe3ae',K:'#ffbd81',M:'#ff8960',L:'#dc6949',T:'#ae715a',D:'#e2eeff',Y:'#ab795b'};
const color=star=>star.id==='Sun'?'#ffcb74':tone[star.spectral?.toUpperCase().replace(/^S?D([OBAFGKM])/,'$1')[0]]||'#d6e2ef';
const glyphs=new Map();
// Cache the light profile of each class. These are deliberately enlarged
// point symbols. Only catalogue positions and separations are to scale.
function glyph(tint){
    if(glyphs.has(tint))return glyphs.get(tint);
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=224;
    const ctx=sprite.getContext('2d');
    ctx.translate(112,112);
    const g=ctx.createRadialGradient(0,0,0,0,0,112);
    for(const [r,c] of [[0,'#ffffff'],[.04,'#ffffff'],[.065,tint],[.075,tint+'b9'],[.13,tint+'5f'],[.23,tint+'30'],[.48,tint+'11'],[1,tint+'00']])g.addColorStop(r,c);
    ctx.fillStyle=g;ctx.fillRect(-112,-112,224,224);
    for(let i=0;i<4;i++){
        const ray=ctx.createLinearGradient(0,0,70,0);
        ray.addColorStop(0,'#ffffffaa');ray.addColorStop(.36,tint+'3a');ray.addColorStop(1,tint+'00');
        ctx.fillStyle=ray;ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(79,0);ctx.lineTo(0,2);ctx.fill();
        ctx.rotate(tau/4);
    }
    glyphs.set(tint,sprite);
    return sprite;
}
function create(canvas,redraw){
    const ctx=canvas.getContext('2d',{alpha:false});
    let w=0,h=0,small=false,background=[],hits=[],spheres=[];
    // Observed sky for orientation only. The map still works offline if
    // this optional backdrop is missing.
    function loadStars(){
        fetch('textures/bsc5_stars.bin').then(r=>r.ok?r.arrayBuffer():null).then(data=>{
            if(!data||data.byteLength%8)return;
            const table=new DataView(data);
            const stars=[];
            for(let i=0;i<data.byteLength;i+=8){
                const p=position(table.getUint16(i,true)*360/65535,table.getInt16(i+2,true)*90/32767);
                const mag=table.getInt16(i+4,true)/100;
                const t=table.getUint8(i+6);
                stars.push({p,size:cap(1.9-mag*.185,.5,1.6),alpha:cap(.8-mag*.083,.12,.7),
                    tint:t<64?'#ffd7b0':t<100?'#eef4ff':'#aeceff'});
            }
            background=stars;
            redraw();
        }).catch(()=>{});
    }
    // Reproject the faint-star flux from the existing Gaia DR3 sky map.
    // The sky is a far-field orientation aid, not a second distance catalogue.
    const strip=document.createElement('canvas');
    const skyCtx=strip.getContext('2d',{alpha:false});
    let flux,skyImage,key='';
    const map=new Image();
    let loaded=false;
    function loadSky(){
        loadStars();
        map.src='textures/galaxy_stars.png';
        map.decode().then(()=>{
            strip.width=map.naturalWidth;strip.height=map.naturalHeight;
            skyCtx.drawImage(map,0,0);
            const data=skyCtx.getImageData(0,0,strip.width,strip.height).data;
            flux=new Uint8Array(data.length/4);
            for(let i=0;i<flux.length;i++){
                const intensity=10**(data[i*4+1]*4.5/255-5);
                flux[i]=Math.min(62,850*intensity);
            }
            redraw();
        }).catch(()=>{});
    }
    function galaxy(yaw,pitch,cx,cy,field){
        if(!flux)return;
        const next=[yaw,pitch,w,h].join('/');
        if(next!==key){
            key=next;
            const ratio=Math.min(1,480/Math.max(w,h));
            const width=Math.round(w*ratio),height=Math.round(h*ratio);
            if(strip.width!==width||strip.height!==height||!skyImage){
                strip.width=width;strip.height=height;
                skyImage=skyCtx.createImageData(width,height);
            }
            const out=skyImage.data;
            const widthSky=map.naturalWidth,heightSky=map.naturalHeight;
            const scale=widthSky/tau,offset=(yaw+tau/4)*scale;
            const cp=cos(pitch),sp=sin(pitch);
            let i=0;
            for(let j=0;j<height;j++){
                const up=(cy-(j+.5)/ratio)/field;
                const z=up*cp-sp,forward=cp+up*sp;
                for(let k=0;k<width;k++){
                    const right=((k+.5)/ratio-cx)/field;
                    const lon=Math.floor(offset-Math.atan2(right,forward)*scale)&(widthSky-1);
                    const lat=Math.floor(heightSky*.5-Math.atan2(z,Math.sqrt(right*right+forward*forward))*scale);
                    const power=flux[lat*widthSky+lon]||0;
                    out[i++]=power*.95;out[i++]=power*.96;out[i++]=power*1.08;out[i++]=255;
                }
            }
            skyCtx.putImageData(skyImage,0,0);
        }
        ctx.globalCompositeOperation='lighter';
        ctx.drawImage(strip,0,0,w,h);
        ctx.globalCompositeOperation='source-over';
    }
    function resize(){
        const dpr=Math.min(2,devicePixelRatio,Math.sqrt(5e6/(innerWidth*innerHeight)));
        w=innerWidth;h=innerHeight;small=w<640||h<530;
        canvas.width=Math.round(w*dpr);
        canvas.height=Math.round(h*dpr);
        ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    }
    resize();
    const circle=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,tau)};
    const stroke=(x,y,x2,y2,color,width=1)=>{
        ctx.strokeStyle=color;ctx.lineWidth=width;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
    };
    function draw({camera,origin,target,visible,range,progress,grid,hover,name,format,blocked}){
        if(!loaded){loaded=true;loadSky()}
        const {yaw,pitch,zoom,center}=camera;
        const portrait=w<640&&w<h;
        const cx=w*(portrait?.464:.5), cy=h*(portrait?.504:.485);
        const focal=Math.max(w*.83,h*1.16);
        const pixels=zoom*Math.min(w*(portrait?.58:.425),h*.548)/range;
        const eye=focal/pixels;
        const c=cos(yaw),s=sin(yaw),cp=cos(pitch),sp=sin(pitch);
        function project(x,y,z){
            const a=x-center[0],b=y-center[1],d=z-center[2];
            const along=b*c-a*s,depth=eye+along*cp-d*sp;
            if(depth<=eye*.1)return null;
            const k=focal/depth;
            return {x:cx+(a*c+b*s)*k,y:cy-(along*sp+d*cp)*k,k:k/pixels};
        }
        // A fixed Galactic north. The camera sweeps around its aim point,
        // applying perspective to both the radial grid and the measured stars.
        const sky=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.74);
        sky.addColorStop(0,'#0c1c33');sky.addColorStop(.48,'#070f20');sky.addColorStop(1,'#02040c');
        ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
        const field=Math.min(w,h)*.56;
        galaxy(yaw,pitch,cx,cy,field);
        for(const star of background){
            const [a,b,d]=star.p;
            const along=b*c-a*s,dep=along*cp-d*sp;
            if(dep<=0)continue;
            const x=cx+(a*c+b*s)*field/dep,y=cy-(along*sp+d*cp)*field/dep;
            if(x<0||x>w||y<0||y>h)continue;
            ctx.fillStyle=star.tint;ctx.globalAlpha=star.alpha;
            ctx.fillRect(x,y,star.size,star.size);
        }
        ctx.globalAlpha=1;
        const ringValues=[];
        if(grid){
            const interval=range/5;
            const steps=152;
            ctx.lineWidth=.9;
            for(let i=1;i<=5;i++){
                const radius=interval*i;
                ctx.beginPath();let valid=false;
                for(let j=0;j<=steps;j++){
                    const t=tau*j/steps;
                    const p=project(radius*cos(t),radius*sin(t),0);
                    if(p&&Math.abs(p.x)<w*8&&Math.abs(p.y)<h*8){
                        if(valid)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
                        valid=true;
                    }else valid=false;
                }
                ctx.strokeStyle=i===5?'#779fd571':'#7195c74d';ctx.stroke();
                const p=project(radius*c,radius*s,0);
                if(p&&i%2===1)ringValues.push({...p,radius});
            }
            for(let j=0;j<144;j++){
                const dx=cos(tau*j/144),dy=sin(tau*j/144);
                const from=j%18===0?0:j%6===0?.964:.986;
                const a=project(range*dx*from,range*dy*from,0), b=project(range*dx,range*dy,0);
                if(a&&b)stroke(a.x,a.y,b.x,b.y,from===0?'#7894be28':'#8bb4e269');
            }
        }
        const markers=[];
        for(const star of visible){
            const [x,y,z]=star.p,p=project(x,y,z);
            if(!p||p.x<-40||p.x>w+40||p.y<-40||p.y>h+40)continue;
            const sun=star.id==='Sun',active=star===target||star===origin;
            const tint=star.tint;
            if(grid&&!sun&&(active||star.bright||range<30||star.ly<16)&&Math.abs(z)>.08){
                const base=project(x,y,0);
                if(base){
                    const fade=active?'9c':star.ly<=10?'51':'34';
                    ctx.setLineDash([2,4]);stroke(p.x,p.y,base.x,base.y,tint+fade);ctx.setLineDash([]);
                    circle(base.x,base.y,active?2.4:1.7);ctx.strokeStyle=tint+(active?'b4':'55');ctx.stroke();
                }
            }
            const prominence=star.bright?1.27:1;
            const size=(sun?7.4:active?5.3:range<=10?3.25:range<=20?2.35:1.8)*cap(p.k**.52,.72,1.7)*(active||sun?1:prominence)*(small?.8:1);
            markers.push({...p,size,star,active,sun});
        }
        const from=project(...origin.p),to=project(...target.p);
        const travel=mix(origin.p,target.p,progress);
        const here=project(...travel);
        if(from&&to&&origin!==target){
            ctx.setLineDash([5,5]);
            stroke(from.x,from.y,to.x,to.y,'#ffda91cc',1.35);
            ctx.setLineDash([]);
            if(progress>0&&here)stroke(from.x,from.y,here.x,here.y,'#ffdb98',1.65);
        }
        // The brighter landmarks take priority over overlapping catalogue labels.
        markers.sort((a,b)=>a.k-b.k);
        ctx.globalCompositeOperation='lighter';
        for(const m of markers){
            const r=m.size*13.6;
            ctx.drawImage(glyph(m.star.tint),m.x-r,m.y-r,r*2,r*2);
        }
        if(progress>0&&here){
            ctx.drawImage(glyph('#fff0ba'),here.x-40,here.y-40,80,80);
        }
        ctx.globalCompositeOperation='source-over';
        for(const m of markers){
            if(m.star!==target&&m.star!==hover)continue;
            ctx.lineWidth=1.45;
            ctx.strokeStyle=m.star===target?'#ffd185':'#c4e1ff';
            const r=small?15:19;
            for(let k=0;k<4;k++){
                ctx.beginPath();ctx.arc(m.x,m.y,r,tau*(k/4+.046),tau*(k/4+.204));ctx.stroke();
            }
        }
        // Track the occupied rectangles so labels never obscure other stars,
        // interface controls, or an already placed, higher priority label.
        const used=blocked.slice();
        // Keep an existing label still under the mouse as its ring lights up.
        const keepLabel=hover&&hits.some(hit=>hit.star===hover);
        hits=[];spheres=[];
        for(const m of markers){
            const r=m.star===target?(small?17:21):m.size+3;
            used.push([m.x-r,m.y-r,m.x+r,m.y+r]);
        }
        const fits=([x,y,a,b])=>x>6&&a<w-6&&y>6&&b<h-6&&
            !used.some(t=>x<t[2]+3&&y<t[3]+3&&a>t[0]-3&&b>t[1]-3);
        const rank=m=>m.star===target?1000:m.star===origin?980:m.sun?960:m.star===hover&&!keepLabel?900:
            (m.star.bright?300:0)-m.star.ly;
        markers.sort((a,b)=>rank(b)-rank(a));
        ctx.textAlign='left';ctx.textBaseline='middle';
        function ink(text,x,y,tint){
            ctx.shadowColor='#000611';ctx.shadowBlur=5;
            ctx.lineWidth=3;ctx.strokeStyle='#040b18b5';ctx.lineJoin='round';
            ctx.strokeText(text,x,y);ctx.shadowBlur=0;
            ctx.fillStyle=tint;ctx.fillText(text,x,y);
        }
        for(const m of markers){
            const {star,x,y,size,active,sun}=m;
            spheres.push({x,y,star});
            const priority=active||sun||hover===star&&!keepLabel;
            if(!priority&&hits.length>=(small?9:19))continue;
            const fontSize=priority?(small?14:16):(small?11.5:13);
            ctx.font=(priority?630:490)+' '+fontSize+'px system-ui,sans-serif';
            const label=name(star),width=ctx.measureText(label).width,height=fontSize+5;
            const gap=star===target||star===hover&&!keepLabel?(small?22:26):size+7;
            const directions=[[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[-1,1],[1,1]];
            if(star===origin&&from&&to&&from.x<to.x)directions.reverse();
            const slots=priority||star.bright?[0,20,44,70]:[0];
            let placed=false;
            for(const extra of slots){
                for(const [dx,dy] of directions){
                    const px=x+dx*(gap+extra)-width*(1-dx)/2;
                    const py=y+dy*(gap+extra+height/2);
                    const box=[px-2,py-height/2,px+width+2,py+height/2];
                    if(!fits(box))continue;
                    if(extra>0){
                        const ax=px+width*(1-dx)/2;
                        const len=Math.max(hypot(ax-x,py-y),1);
                        stroke(x+(ax-x)*gap/len,y+(py-y)*gap/len,ax,py,star.tint+'8f');
                    }
                    ink(label,px,py,star===target?'#ffdf9f':priority?'#fff8ed':'#d1dced');
                    used.push(box);hits.push({star,box});placed=true;break;
                }
                if(placed)break;
            }
        }
        if(from&&to&&hypot(from.x-to.x,from.y-to.y)>86&&origin!==target){
            const label=format(separation(origin.p,target.p));
            ctx.font='550 '+(small?11:13)+'px system-ui,sans-serif';
            const width=ctx.measureText(label).width;
            const x=(from.x+to.x-width)/2;
            for(const dy of [-17,17,-32,32]){
                const y=(from.y+to.y)/2+dy;
                const box=[x-4,y-9,x+width+4,y+9];
                if(fits(box)){ink(label,x,y,'#ffe1a9');used.push(box);break}
            }
        }
        ctx.font='11px system-ui,sans-serif';
        for(const p of ringValues){
            const label=format(p.radius);
            const width=ctx.measureText(label).width;
            const box=[p.x-width/2-2,p.y+4,p.x+width/2+2,p.y+21];
            if(fits(box)){ink(label,p.x-width/2,p.y+12,'#9eb5d2');used.push(box)}
        }
    }
    function pick(x,y,touch=false){
        const label=hits.find(({box:b})=>x>=b[0]-2&&x<=b[2]+2&&y>=b[1]-3&&y<=b[3]+3);
        if(label)return label.star;
        let nearest=null,best=touch?21:12;
        for(const m of spheres){
            const dist=hypot(x-m.x,y-m.y);
            if(dist<best){best=dist;nearest=m.star}
        }
        return nearest;
    }
    return {draw,pick,resize};
}
window.NearbyScene={create,position,color,separation,mix};
})();
