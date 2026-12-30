// The optional extragalactic leg uses the same space as group-map.js.
// Positions are 3D. The four enlarged markers are images as seen from Earth.
import {viewBasis,project,lyPerKpc,clamp} from './camera.js?v=2026122721';
import {ramp,sunX} from './passage-stars.js?v=2026123020';

import {m31Button,flyM31} from './m31-entry.js?v=2026123024';
const text={
    en:['Large Magellanic Cloud','Small Magellanic Cloud','Andromeda Galaxy','Triangulum Galaxy','Distance from the Sun','Explore route','Image source','Back to the Local Group','Image unavailable'],
    zh:['大麦哲伦云','小麦哲伦云','仙女座星系','三角座星系','距太阳','探索航线','影像来源','返回本星系群','暂时无法加载影像'],
    pt:['Grande Nuvem de Magalhães','Pequena Nuvem de Magalhães','Galáxia de Andrômeda','Galáxia do Triângulo','Distância do Sol','Explorar rota','Fonte da imagem','Voltar ao Grupo Local','Imagem indisponível'],
    es:['Gran Nube de Magallanes','Pequeña Nube de Magallanes','Galaxia de Andrómeda','Galaxia del Triángulo','Distancia al Sol','Explorar ruta','Fuente de la imagen','Volver al Grupo Local','Imagen no disponible'],
    fr:['Grand Nuage de Magellan','Petit Nuage de Magellan','Galaxie d’Andromède','Galaxie du Triangle','Distance au Soleil','Explorer le trajet','Source de l’image','Retour au Groupe local','Image indisponible'],
    vi:['Đám Mây Magellan Lớn','Đám Mây Magellan Nhỏ','Thiên hà Tiên Nữ','Thiên hà Tam Giác','Khoảng cách từ Mặt Trời','Khám phá hành trình','Nguồn ảnh','Về Nhóm Địa Phương','Không tải được ảnh']
};
const fields=[
    ['LMC','LMC','lmc-schmidt-1986-6000p','ESO'],
    ['SMC','SMC','eso1008b','ESO/Digitized Sky Survey 2 · Davide De Martin'],
    ['AndromedaGalaxy','M31','heic1112f','ESA/Hubble & Digitized Sky Survey 2 · Davide De Martin (ESA/Hubble)'],
    ['TriangulumGalaxy','M33','eso1424a','ESO']
];
const asset=path=>new URL('../../textures/'+path,import.meta.url).href;
// The restrained sky texture is decorative, like the group map backdrop.
// It is generated once with no extra network or per-frame sampling.
function backdrop(){
    const sky=document.createElement('canvas');
    sky.width=1600;sky.height=960;
    const g=sky.getContext('2d');
    const wash=g.createRadialGradient(845,427,0,845,427,840);
    wash.addColorStop(0,'#4688da17');wash.addColorStop(1,'#22448c09');
    g.fillStyle=wash;g.fillRect(0,0,1600,960);
    g.fillStyle='#abc5e2';
    let seed=962;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<4720;i++){
        const x=rand()*1600,y=rand()*960,t=rand()**6;
        g.globalAlpha=.17+.54*t;
        g.fillRect(x,y,.64+t,.64+t);
    }
    return sky;
}
function stamp(image){
    // Preserve the aspect ratio. Only the overview has a feathered edge.
    const glyph=document.createElement('canvas');
    const x=glyph.width=image.naturalWidth,y=glyph.height=image.naturalHeight;
    // A small, one-off mask. Prefer software raster here to avoid a
    // first-use GPU pipeline stall while the WebGL flight is moving.
    const ctx=glyph.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    ctx.globalCompositeOperation='destination-in';
    ctx.scale(x,y);
    const mask=ctx.createRadialGradient(.5,.5,.19,.5,.5,.5);
    mask.addColorStop(0,'white');mask.addColorStop(.53,'#ffffffa8');mask.addColorStop(1,'transparent');
    ctx.fillStyle=mask;ctx.fillRect(0,0,1,1);
    return glyph;
}

export function createGroup({dialog,canvas,marks,lang,w,signal,schedule,reduced,flyTo,go}){
    const words=text[lang]||text.en,ctx=marks.getContext('2d'),format=new Intl.NumberFormat(lang);
    const galaxies=fields.map(([id,code,plate,credit],i)=>{
        const {ra,dec,ly}=SkyCatalog.findSkyTarget(id);
        const at=NearbyScene.position(ra,dec,ly).map((x,k)=>x/lyPerKpc+(k?0:sunX));
        const file=id==='AndromedaGalaxy'?'AndromedaWide':id;
        return {id,code,plate,credit,at,ly,name:words[i],thumb:asset('deep-sky/'+file+'.webp'),i};
    });
    const [lmc,smc,m31,m33]=galaxies,sky=backdrop();
    const milky={name:w.galaxy,at:[0,0,0],id:'MilkyWay',i:4};
    const all=[milky,...galaxies];
    const clouds=NearbyScene.mix(lmc.at,smc.at,.5),spirals=NearbyScene.mix(m31.at,m33.at,.5);
    const pins=document.createElement('div'),viewer=document.createElement('dialog');
    pins.className='mw-pins';pins.hidden=true;
    viewer.className='mw-observation';viewer.setAttribute('aria-labelledby','mw-object-title');
    viewer.innerHTML=`<div class="mw-plate"></div>
        <button type="button" class="mw-dismiss" aria-label="${words[7]}" autofocus>×</button>
        <section><div class="mw-ID"></div><h2 id="mw-object-title"></h2><div class="mw-distance"></div>
        <div class="mw-more"><a class="mw-route" target="_blank" rel="noopener">${words[5]} ↗</a>
        <a class="mw-source" target="_blank" rel="noopener">${words[6]} ↗</a></div>
        <small></small></section>`;
    dialog.insertBefore(pins,dialog.querySelector('.mw-chrome'));
    dialog.append(viewer);
    const part=s=>viewer.querySelector(s);
    const on=(element,key,fn)=>element.addEventListener(key,fn,{signal});
    const model=m31Button(viewer,()=>lang);
    part('.mw-more').prepend(model);
    let down,shown=[],watching=null;
    function visit(item){
        if(item===milky){go(34);return}
        // Keep the Local Group camera alive for the return flight.
        if(item.id==='TriangulumGalaxy'||item.id==='LMC'){
            const target=item.id==='LMC'?'LMC':'M33';
            const url='/nearby-galaxies.html?'+new URLSearchParams({target,quality:'balanced',lang,from:'group'});
            const local={name:item.name,id:item.id,at:item.at,url,image:'/textures/deep-sky/'+item.id+'.webp'};
            flyTo({id:item.id,at:item.at,local});
            return;
        }
        flyTo({id:item.id,at:item.at,viewer,observe:()=>observe(item),
            model:item===m31?route=>flyM31(dialog,lang,route):null});
    }
    function observe(item){
        if(viewer.open||signal.aborted||!item.preview)return;
        watching=item;
        model.hidden=item!==m31;viewer.classList.toggle('m31-host',item===m31);
        const preview=item.preview;
        preview.alt=item.name;
        const plate=part('.mw-plate');
        plate.replaceChildren(preview);
        part('h2').textContent=item.name;
        part('.mw-ID').textContent=item.code;
        part('.mw-distance').textContent=words[4]+' · '+format.format(item.ly)+' '+w.ly;
        part('.mw-route').href='local-group.html?lang='+encodeURIComponent(lang)+'&target='+item.id;
        part('.mw-source').href='https://'+(item===m31?'esahubble.org':'www.eso.org')+'/images/'+item.plate+'/';
        part('small').textContent=item.credit;
        viewer.showModal();
        const image=new Image();
        image.alt=item.name;
        image.src=asset('observations/'+item.plate+'.jpg');
        image.decode().then(()=>{
            if(watching===item&&viewer.open&&plate.contains(preview))plate.replaceChildren(image);
        }).catch(()=>{
            if(watching===item&&plate.contains(preview)&&preview.complete&&!preview.naturalWidth)
                plate.textContent=words[8];
        });
    }
    on(viewer,'close',()=>{
        if(viewer.open)return;
        watching=null;
        part('.mw-plate').replaceChildren();
    });
    on(part('button'),'click',()=>viewer.close());
    on(viewer,'click',e=>{if(e.target===viewer)viewer.close()});
    on(viewer,'cancel',e=>e.stopPropagation());
    signal.addEventListener('abort',()=>{watching=null;if(viewer.open)viewer.close()},{once:true});
    for(const item of all){
        const label=document.createElement('button');
        label.className='mw-pin';const title=document.createElement('span');
        title.textContent=item.name;label.append(title);
        item.title=title;label.setAttribute('aria-label',item.name);
        label.dataset.galaxy=item.id;
        label.type='button';on(label,'click',()=>visit(item));
        if(item!==milky){
            const detail=document.createElement('small');
            detail.textContent=format.format(item.ly)+' '+w.ly;
            label.append(detail);
        }
        item.label=label;
        pins.append(label);
    }
    function load(item){
        if(item.requested||signal.aborted)return;
        item.requested=true;
        const image=new Image();
        item.preview=image;
        image.src=item.thumb;
        image.decode().then(()=>{
            if(signal.aborted)return;
            item.glyph=stamp(image);item.ready=performance.now();schedule();
        }).catch(()=>{ /* The clickable named marker remains usable. */ });
    }
    function pick(x,y){
        let best,score=1;
        for(const {item,p,r} of shown){
            if(item===milky&&(!item.visible||r<8))continue;
            const d=Math.hypot(x-p[0],y-p[1])/Math.max(14,r);
            if(d<score){score=d;best=item}
        }
        return best;
    }
    on(canvas,'pointerdown',e=>{if(e.button===0&&shown.length)down=[e.clientX,e.clientY,e.pointerId]});
    on(canvas,'pointermove',e=>{
        if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)down=null;
        canvas.classList.toggle('mw-hand',!e.buttons&&!!pick(e.clientX,e.clientY));
    });
    on(canvas,'pointercancel',()=>{down=null});
    on(canvas,'pointerup',e=>{
        if(down&&down[2]===e.pointerId){
            const item=pick(e.clientX,e.clientY);
            if(item)visit(item);
        }
        down=null;
    });

    function pose(step,yaw,pitch,width,height){
        const k=step*14/16,ratio=width/height;
        const aspect=1-ramp(1.05,1.58,ratio);
        const start=102500*(1+.24*aspect),end=2260000*(1+.62*aspect);
        // Derive the fit once from the final orientation, not the current
        // projection. At any fixed orbit the scale stays strictly increasing.
        const final={target:spirals.map(x=>x*.355),az:-179+yaw,el:clamp(25+pitch,-89.5,89.5),
            span:end/lyPerKpc,angle:59};
        const b=viewBasis(final,width,height);
        let minD=0;
        for(const item of all){
            const p=item.at.map((v,i)=>v-final.target[i]);
            const dot=v=>v[0]*p[0]+v[1]*p[1]+v[2]*p[2];
            const side=Math.abs(dot(b.right))/(.78*b.extent[0]);
            const vertical=Math.abs(dot(b.above))/(.53*b.extent[1]);
            minD=Math.max(minD,Math.max(side,vertical)-dot(b.forward));
        }
        const fit=Math.max(1,2*Math.tan(59*Math.PI/360)*minD*lyPerKpc/end);
        const base=start*Math.pow(end/start,k/14);
        const span=base*Math.pow(fit,ramp(5,14,k));
        const turn=ramp(2,12,k);
        const az=-40-139*turn+9*ramp(0,2,k)*(1-ramp(2,5,k))+yaw;
        const el=clamp(28-16*ramp(0,4.6,k)+13*ramp(6,14,k)+pitch,-89.5,89.5);
        // Keep the Milky Way in frame. Move the pivot towards the two
        // distant spirals in proportion to the current viewing scale.
        const local=.40*ramp(0,5,k)*(1-ramp(5,12,k));
        const distant=.355*ramp(6,13,k)*Math.pow(base/end,1.18);
        const target=clouds.map((x,i)=>x*local+spirals[i]*distant);
        const view={span:span/lyPerKpc,az,el,target,offset:[0,.035+.064*ramp(6,13,k)],
            angle:59,viewportWidth:width,viewportHeight:height};
        // Move the *model camera* along its ray to keep the disc legible.
        // The centres, label anchors and ruler use the unmodified view.
        const scale=1/Math.sqrt(1+ramp(0,5,k)*Math.pow(view.span*lyPerKpc/1110000,2));
        view.model={...view,span:view.span*scale,target:target.map(x=>x*scale)};
        return view;
    }
    function draw(pose,step,labels,fade){
        const {viewportWidth:width,viewportHeight:height}=pose;
        if(step<=0){
            if(shown.length||!pins.hidden){pins.hidden=true;shown=[];down=null;canvas.classList.remove('mw-hand')}
            return;
        }
        load(lmc);load(smc);
        if(step>=8){load(m31);load(m33)}
        const basis=pose.basis||viewBasis(pose,width,height);
        const side=Math.min(width,height),now=performance.now();
        ctx.globalAlpha=fade*(.45+.47*ramp(2,12,step));
        ctx.globalCompositeOperation='lighter';
        const zoom=1+(pose.visit?.k||0)*.16;
        ctx.drawImage(sky,width*(1-zoom)/2,height*(1-zoom)/2,width*zoom,height*zoom);
        pins.hidden=!labels;
        shown=[];
        let fading=false;
        for(const item of all){
            item.visible=false;
            if(item.i>=2&&item.i<4&&step<8)continue;
            const ndc=project(item.at,basis);
            if(!ndc||Math.abs(ndc[0])>1.5||Math.abs(ndc[1])>1.5)continue;
            const p=[(.5+.5*ndc[0])*width,(.5-.5*ndc[1])*height];
            const depth=ndc[2]*lyPerKpc;
            const size=item===milky?side*93000/(depth*pose.model.span/pose.span):
                item.i<2?side*clamp(45500/depth,.062,.229)*(item===lmc?1:.82):
                side*clamp(545000/depth,.272,.358)*(item===m31?1.28:.48);
            const factor=pose.symbols??1;
            const r=size*(item===m31?.265:.4)*factor;
            // Retire the enlarged Clouds once they can obscure the disc.
            // The original Local Group view stays exactly as before.
            const detail=item.i<2&&pose.progress?1-ramp(.015,.26,pose.progress):1;
            const k=pose.visit?.k||0,chosen=item.id===pose.visit?.id;
            const alpha=chosen?fade*(detail+(1-detail)*k):fade*ramp(0,46000,depth)*detail*(1-k);
            if(!alpha)continue;
            if(item!==milky){
                const k=item.glyph?(reduced.matches?1:ramp(0,245,now-item.ready)):0;
                if(k>0){
                    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha*k;
                    const goal=side*(item===m31?2.20/Math.max(1,1.54/Math.max(1,pose.viewportWidth/pose.viewportHeight)):.82);
                    const width=chosen?size*factor*(1-k)+goal*k:size*factor;
                    const height=width*item.glyph.height/item.glyph.width;
                    if(chosen&&item===m31){
                        // Roll the overview marker toward the model camera's framing.
                        ctx.save();ctx.translate(p[0],p[1]);
                        ctx.rotate(((pose.viewportWidth/pose.viewportHeight<1.2?1:.48)-.86)*k);
                        ctx.drawImage(item.glyph,-width/2,-height/2,width,height);ctx.restore();
                    }else ctx.drawImage(item.glyph,p[0]-width/2,p[1]-height/2,width,height);
                }
                if(k<1){
                    ctx.globalAlpha=alpha*(1-k);ctx.fillStyle='#ffe3bb';
                    ctx.beginPath();ctx.arc(p[0],p[1],2,0,Math.PI*2);ctx.fill();
                    if(item.glyph)fading=true;
                }
            }
            const labelAlpha=alpha*(pose.localLabels??1);
            if(labelAlpha>.08)shown.push({item,p,r,alpha:labelAlpha});
        }
        ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
        if(labels)place(shown,width,height);
        for(const item of all)item.label.hidden=!item.visible;
        if(fading)schedule();
        return fading;
    }
    function place(rows,width,height){
        // Text is independent of image size. Keep names away from both
        // the two toolbars and neighbouring galaxies as they cross.
        ctx.font='500 14px system-ui, sans-serif';
        const taken=[];
        for(const row of rows){
            const {item,p,alpha}=row;
            const [x,y]=p;
            if(x<0||x>width||y<0||y>height)continue;
            const gap=Math.max(20,Math.min(110,row.r)+6);
            const full=Math.max(ctx.measureText(item.name).width+24,item===milky?0:95);
            const dirs=[[-1,0],[-1,1],[1,-1],[-1,1],[1,-1]][item.i];
            const opts=[dirs,[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
            const line=item===milky?34:46;
            const options=item===milky||full<110?opts:opts.concat(opts);
            for(let index=0;index<options.length;index++){
                const [dx,dy]=options[index];
                const compact=index>=opts.length;
                const size=compact?102:full;
                const left=clamp(x+(dx===0?-size/2:dx>0?gap:-gap-size),12,width-size-12);
                const floor=height-(width<=820?155:116);
                const top=clamp(y+(dy===0?-line/2:dy>0?gap:-gap-line),77,floor-line);
                const right=left+size,bottom=top+line;
                if(left<11||right>width-11||top<76||bottom>floor+1)continue;
                if(Math.hypot(clamp(x,left,right)-x,clamp(y,top,bottom)-y)<gap-1)continue;
                if(taken.some(b=>top<b.bottom+3&&bottom>b.top-3&&left<b.right+4&&right>b.left-4))continue;
                if(rows.some(o=>o!==row&&Math.hypot(clamp(o.p[0],left,right)-o.p[0],clamp(o.p[1],top,bottom)-o.p[1])<Math.min(o.r,60)))continue;
                const label=item.label;
                const name=compact?item.code:item.name;
                if(item.title.textContent!==name)item.title.textContent=name;
                label.style.transform='translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
                label.style.width=Math.ceil(size)+'px';label.style.opacity=alpha;
                item.visible=true;
                taken.push({left,right,top,bottom});
                const a=clamp(x,left+3,right-3),b=clamp(y,top+5,bottom-5);
                const d=Math.hypot(a-x,b-y),l=Math.min(gap-6,Math.max(9,row.r*.61));
                ctx.strokeStyle='#c4d7ef77';ctx.lineWidth=1;ctx.globalAlpha=alpha;
                ctx.beginPath();ctx.moveTo(x+l*(a-x)/d,y+l*(b-y)/d);ctx.lineTo(a,b);ctx.stroke();
                break;
            }
        }
        ctx.globalAlpha=1;
    }
    return {pose,draw,observing:()=>viewer.open};
}