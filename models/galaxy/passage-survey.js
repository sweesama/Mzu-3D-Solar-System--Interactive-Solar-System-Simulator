// Cosmicflows-4 (Tully et al. 2023), Tables 2 and 3, CC BY 4.0.
// Derived sample and packing described in README.md. Distances in Mpc,
// projected in the same Galactic kpc frame as Virgo and the Local Group.
import {clamp,project} from './camera.js?v=2026122721';
import {ramp,sunX} from './passage-stars.js?v=2026123020';

export async function catalog(signal,retry){
    const url=new URL('./cf4.bin?v=2026123022',import.meta.url);
    const response=await fetch(url,{signal,cache:retry?'reload':'default'});
    if(!response.ok)throw Error('CF4 '+response.status);
    const buffer=await response.arrayBuffer();
    if(buffer.byteLength!==20918*9)throw Error('Incomplete CF4');
    if(globalThis.crypto?.subtle){
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
        const hex=Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
        if(hex!=='cc0d065c03e280f0143744e65033c3843c78c697a40cc929414f94f3179a5a99')throw Error('Invalid CF4');
    }
    return new DataView(buffer);
}

// Each optional strip joins two catalogue rows, never two screen neighbours.
async function connections(signal,retry){
    const res=await fetch(new URL('./cf4-web.bin?v=2026123024',import.meta.url),{signal,cache:retry?'reload':'default'});
    if(!res.ok)throw Error('CF4 web '+res.status);
    const bytes=await res.arrayBuffer(),data=new DataView(bytes);
    if(bytes.byteLength!==35592||data.getUint16(0,true)!==3381||data.getUint16(2,true)!==5516)throw Error('Incomplete web');
    if(globalThis.crypto?.subtle){
        const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        const hex=Array.from(hash,n=>n.toString(16).padStart(2,'0')).join('');
        if(hex!=='f571f4a91a5cc948a29968fffae7c0c0ff9537377b7a46e82ca33c744f5157e7')throw Error('Invalid web');
    }
    return data;
}

const vertex=`#version 300 es
layout(location=0) in vec3 direction;
layout(location=1) in vec3 props;
layout(location=2) in vec3 other;
layout(location=3) in vec3 otherProps;
uniform vec2 resolution;
uniform float strength;
out float transverse;
uniform vec3 eye,forward,right,above;
uniform vec2 extent,offset;
uniform float scale,mode,opacity,span,layer;
out vec3 color;
void main(){
    float radius=mix(props.x,props.y,mode);
    vec3 v=direction*radius-eye;
    float z=dot(v,forward);
    vec2 ndc=vec2(dot(v,right),dot(v,above))/(max(z,.001)*extent)+offset;
    gl_Position=vec4(ndc,z>0.?0.:2.,1.);
    float travel=z/span;
    float visible=(1.-smoothstep(.71,1.75,radius/span))*smoothstep(.06,.27,travel);
    visible*=1.-layer*smoothstep(16.,20.,abs(dot(direction,forward)*radius));
    float near=1.-smoothstep(.25,1.56,travel);
    float group=clamp(log2(props.z)*.16,0.,1.);
    float brightness=(.40+.43*near)*opacity*visible;
    color=mix(vec3(.51,.72,1.),vec3(1.,.83,.59),group)*brightness*(1.-.66*group);
    gl_PointSize=scale*(6.5+7.*near+1.8*group);
    transverse=0.;
    if(strength>0.){
        vec3 end=other*mix(otherProps.x,otherProps.y,mode);
        float z2=dot(end-eye,forward);
        // Nothing behind the camera can be joined to an object in front.
        if(min(z,z2)<span*.06){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec2 dest=vec2(dot(end-eye,right),dot(end-eye,above))/(z2*extent)+offset;
        vec2 diff=(dest-ndc)*resolution;
        vec2 normal=vec2(-diff.y,diff.x)/max(length(diff),.01);
        transverse=(gl_VertexID%2==0?-1.:1.);
        bool second=gl_VertexID>1;
        gl_Position.xy=(second?dest:ndc)+transverse*normal*scale*8./resolution;
        if(second){
            visible=(1.-smoothstep(.71,1.75,length(end)/span))*smoothstep(.06,.27,z2/span);
            visible*=1.-layer*smoothstep(16.,20.,abs(dot(end,forward)));
        }
        color=vec3(.24,.59,.86)*visible*opacity*strength*(.78+.22*near);
    }
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 color;
in float transverse;
uniform float strength;
out vec4 pixel;
void main(){
    if(strength>0.){
        float d=transverse*transverse;
        pixel=vec4(color*(.64*exp(-57.*d)+.21*exp(-5.*d)),1.);
        return;
    }
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p);
    float light=exp(-295.*r)+.22*exp(-61.*r)+.061*exp(-16.*r);
    pixel=vec4(color*light,1.);
}`;

function points(gl,data,signal){
    const count=data.byteLength/9;
    const program=gl.createProgram(),vao=gl.createVertexArray(),buffer=gl.createBuffer();
    const stars=new Float32Array(count*6),web=[];
    function dispose(){
        for(const part of web){gl.deleteBuffer(part.buffer);gl.deleteVertexArray(part.vao)}
        gl.deleteProgram(program);gl.deleteVertexArray(vao);gl.deleteBuffer(buffer);
    }
    try{
        for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
            const s=gl.createShader(type);
            gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s);
        }
        gl.linkProgram(program);

        for(let i=0;i<count;i++){
            const j=i*9,k=i*6;
            const ra=data.getUint16(j,true)*360/65535,dec=data.getUint16(j+2,true)*180/65535-90;
            stars.set(NearbyScene.position(ra,dec),k);
            stars[k+3]=data.getUint16(j+4,true)*.01;
            stars[k+4]=data.getUint16(j+6,true)/74.6;
            stars[k+5]=data.getUint8(j+8);
        }
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,stars,gl.STATIC_DRAW);
        for(let i=0;i<2;i++){
            gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i);gl.enableVertexAttribArray(i);
        }
        if(gl.getError()!==gl.NO_ERROR)throw Error('CF4 buffer unavailable');
    }catch(e){dispose();throw e}
    finally{gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)}
    signal.addEventListener('abort',dispose,{once:true});
    const u={};
    for(const k of 'eye forward right above extent offset scale mode opacity span layer resolution strength'.split(' '))u[k]=gl.getUniformLocation(program,k);
    function install(edges){
        let at=4;
        try{
            for(const index of [0,1]){
                const n=edges.getUint16(index*2,true),strip=new Float32Array(n*12);
                for(let i=0;i<2*n;i++,at+=2){
                    const k=edges.getUint16(at,true)*6;
                    if(k>=stars.length)throw Error('Unknown CF4 row');
                    strip.set(stars.subarray(k,k+6),6*i);
                }
                const part={n,vao:gl.createVertexArray(),buffer:gl.createBuffer()};
                web.push(part);
                gl.bindVertexArray(part.vao);gl.bindBuffer(gl.ARRAY_BUFFER,part.buffer);
                gl.bufferData(gl.ARRAY_BUFFER,strip,gl.STATIC_DRAW);
                for(let i=0;i<4;i++){
                    gl.vertexAttribPointer(i,3,gl.FLOAT,false,48,12*i);
                    gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);
                }
                if(gl.getError()!==gl.NO_ERROR)throw Error('CF4 web allocation');
            }
        }catch(e){
            for(const part of web.splice(0)){gl.deleteBuffer(part.buffer);gl.deleteVertexArray(part.vao)}
            throw e;
        }finally{gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)}
    }
    function paint(v,mode,layer,clear,amount){
        const b=v.basis,[x,y,z]=b.eye;
        const a=ramp(0,.26,v.cosmic);
        if(clear){
            gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
            gl.clearColor(.008,.016,.034,1);gl.clear(gl.COLOR_BUFFER_BIT);
        }
        gl.useProgram(program);gl.bindVertexArray(vao);
        gl.uniform3f(u.eye,(x-sunX)/1000,y/1000,z/1000);
        gl.uniform3fv(u.forward,b.forward);gl.uniform3fv(u.right,b.right);gl.uniform3fv(u.above,b.above);
        gl.uniform2fv(u.extent,b.extent);gl.uniform2fv(u.offset,b.offset);
        gl.uniform1f(u.span,v.span*.001);
        gl.uniform1f(u.scale,Math.max(.72,Math.min(gl.drawingBufferWidth,gl.drawingBufferHeight)/720));
        gl.uniform1f(u.layer,layer);gl.uniform1f(u.mode,mode);gl.uniform1f(u.opacity,a);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
        gl.uniform1f(u.strength,0);
        gl.drawArrays(gl.POINTS,0,count);
        // Fade via the original points between the two independently built forests.
        const alpha=amount*(1-ramp(.01,.42,Math.min(mode,1-mode)));
        if(alpha>0&&web.length){
            const part=web[mode<.5?0:1];
            gl.uniform1f(u.strength,alpha);
            gl.uniform2f(u.resolution,gl.drawingBufferWidth,gl.drawingBufferHeight);
            gl.bindVertexArray(part.vao);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,part.n);
        }
        gl.disable(gl.BLEND);gl.bindVertexArray(null);
    }
    return {paint,install};
}

function extend(base,u,yaw,pitch,frame){
    const turn=ramp(.04,.97,u);
    const span=base.span*Math.pow(234000/base.span,u);
    const target=base.target.map(x=>x*(1-turn));
    const view={...base,span,target,cosmic:u,offset:[0,.046*(1-turn)],
        az:base.az+(yaw-278-base.az)*turn,
        el:clamp(base.el+(pitch-7-base.el)*turn,-89.5,89.5)};
    view.basis=frame(view,1.545-.76*turn);
    const scale=base.model.span*Math.pow(span/base.span,.45)/span;
    if(u<.43)view.model={...view,span:span*scale,target:target.map(x=>x*scale),
        basis:{...view.basis,eye:view.basis.eye.map(x=>x*scale)},exposure:1.25*(1-ramp(0,.43,u))};
    return view;
}

// Positions of selected group primaries, rounded like the packed sample.
// A drawn line is only a label leader, never an inferred connection.
function landmarks(ctx,w,names){
    const rows=[[w.group,0,0,0,0],[w.virgo,187.70594,12.39112,16.72,0],
        [names[0],195.0336,27.977,95.10,7193],[names[1],49.9511,41.5115,68.71,5208],
        [names[2],192.2055,-41.3111,40.31,3690],[names[3],159.1782,-27.5279,54.28,4029]]
        .map(([name,ra,dec,d,v])=>({name,dir:NearbyScene.position(ra,dec),d,alt:v?v/74.6:d}));
    return (view,mode,layer)=>{
        const {viewportWidth:width,viewportHeight:height}=view,taken=[];
        ctx.save();ctx.globalCompositeOperation='source-over';
        ctx.font='500 13px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';
        for(const {name,dir,d,alt} of rows){
            const r=d+(alt-d)*mode,at=dir.map(n=>n*r*1000);at[0]+=sunX;
            const p=project(at,view.basis);
            if(!p)continue;
            const x=(1+p[0])*width/2,y=(1-p[1])*height/2;
            const cross=Math.abs(dir.reduce((a,n,i)=>a+n*view.basis.forward[i],0)*r);
            const alpha=(1-layer*ramp(16,20,cross))*ramp(.01,.16,view.cosmic)*(1-ramp(.72,1.04,r*1000/view.span))*ramp(.14,.35,p[2]/view.span);
            const top=width<621?118:72,bottom=height-(width<821?158:122);
            if(alpha<.01||x<20||x>width-20||y<top||y>bottom)continue;
            const size=ctx.measureText(name).width;
            ctx.globalAlpha=alpha;ctx.strokeStyle=d?'#bcdfffaa':'#ffda9c';ctx.lineWidth=1;
            ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.stroke();
            const outer=x<width/2?-1:1,up=y<height/2?-1:1;
            const side=d?outer:-1,dy=d?up:1;
            for(const [a,b] of [[side,dy],[-side,dy],[side,-dy],[-side,-dy]]){
                const edge=x+a*26,left=edge+(a===1?6:-6-size),cy=y+b*22;
                if(left<14||left+size>width-14||cy<top||cy>bottom)continue;
                if(taken.some(t=>Math.abs(cy-t.cy)<25&&left<t.right+18&&left+size>t.left-18))continue;
                taken.push({left,right:left+size,cy});
                ctx.beginPath();ctx.moveTo(x+a*5,y+b*5);ctx.lineTo(edge,cy);ctx.stroke();
                ctx.lineWidth=4;ctx.strokeStyle='#02050ad6';ctx.lineJoin='round';
                ctx.strokeText(name,left,cy);ctx.fillStyle=d?'#e1edff':'#ffda9c';ctx.fillText(name,left,cy);break;
            }
        }
        ctx.restore();
    };
}

const webs={
    zh:['宇宙网','星系群近邻连线 · 推算示意','各选一个星系代表所属群，用最小生成树连接彼此相距不超过 5 Mpc 的近邻，保留至少 8 个群的结构。两种距离分别计算。连线用于辨认可能的纤维结构，不能证明存在真实物质桥。','连线加载失败，点击重试'],
    en:['Cosmic web','Inferred links between galaxy groups','One galaxy represents each group. A minimum spanning forest joins neighbours within 5 Mpc, keeping structures of at least 8 groups. Each distance mode is computed separately. Links suggest possible filaments but do not establish physical bridges.','Links unavailable. Press to retry.'],
    es:['Red cósmica','Enlaces estimados entre grupos','Una galaxia representa a cada grupo. Un bosque de expansión mínima enlaza vecinos hasta 5 Mpc. Se conservan conjuntos de al menos 8 grupos por cada método de distancia. Los enlaces sugieren posibles filamentos y no demuestran que existan puentes físicos.','No se pudo cargar la red. Pulsa para reintentar.'],
    pt:['Teia cósmica','Ligações estimadas entre grupos','Uma galáxia representa cada grupo. Uma floresta geradora mínima une vizinhos até 5 Mpc. Mantemos conjuntos de pelo menos 8 grupos para cada método de distância. As ligações sugerem possíveis filamentos e não comprovam pontes físicas.','Falha ao carregar. Toque para tentar novamente.'],
    fr:['Toile cosmique','Liens estimés entre groupes','Une galaxie représente chaque groupe. Une forêt couvrante minimale relie les voisins à moins de 5 Mpc. Pour chaque estimation des distances, on conserve les ensembles d’au moins 8 groupes. Ces liens suggèrent des filaments sans prouver de liaison physique.','Chargement impossible. Appuyez pour réessayer.'],
    vi:['Mạng vũ trụ','Liên kết ước tính giữa các nhóm','Mỗi nhóm có một thiên hà đại diện. Rừng khung nhỏ nhất nối các nhóm cách nhau tối đa 5 Mpc. Mỗi cách ước tính khoảng cách giữ lại các cụm từ 8 nhóm. Các đường nối chỉ gợi ý cấu trúc dạng sợi, chưa chứng minh có cầu vật chất.','Không tải được. Nhấn để thử lại.']
};
const layers={
    zh:['薄层','薄层只显示以我们为中心、厚 40 Mpc 的一片空间，边缘逐渐淡出。拖动可改变切面方向。'],
    en:['Slice','The slice spans 40 Mpc through our position. Its edges fade out. Drag to rotate the cutting plane.'],
    es:['Corte','El corte tiene un espesor de 40 Mpc y pasa por nuestra posición. Los bordes se difuminan. Arrastra para girar el plano.'],
    pt:['Corte','O corte tem 40 Mpc de espessura e passa pela nossa posição. As bordas se dissipam. Arraste para girar o plano.'],
    fr:['Coupe','La coupe passe par notre position et mesure 40 Mpc d’épaisseur. Ses bords s’estompent. Faites glisser pour orienter le plan.'],
    vi:['Lát cắt','Lát cắt dày 40 Mpc, đi qua vị trí của chúng ta và mờ dần ở hai mép. Kéo để xoay mặt cắt.']
};
const strings={
 zh:['测距','红移估距','读图与来源','关闭','后发座星系团','英仙座星系团','半人马座星系团','长蛇座星系团',
 '每个光点代表一个星系。偏金色的点属于样本成员较多的星系群。光点的颜色和大小只用于读图。',
 '默认采用星系群的标定距离。切换后，沿同一视线用星系群相对宇宙微波背景的速度估距。星系群自身也在运动，两种位置会有偏差。',
 '选取测距为 22–180 Mpc 的部分星系。银河系的遮挡和巡天覆盖都会留下空隙。图中的疏密不能直接当作宇宙的物质密度。近处两个地标保持原位。'],
 en:['Distances','Redshift','Map key & data','Close','Coma Cluster','Perseus Cluster','Centaurus Cluster','Hydra Cluster',
 'One dot per galaxy. Warmer colors indicate groups with more members in this sample. Sizes and colors are symbolic.',
 'The default uses calibrated group distances. The other view estimates distances from group velocities in the cosmic microwave background frame. Groups also move locally, so the two estimates differ.',
 'Selected galaxies at 22–180 Mpc. Dust in the Milky Way and survey coverage leave gaps. Point density does not directly trace mass. The two nearby landmarks stay fixed.'],
 es:['Distancias','Corrimiento al rojo','Leyenda y datos','Cerrar','Cúmulo de Coma','Cúmulo de Perseo','Cúmulo de Centauro','Cúmulo de Hidra',
 'Cada punto representa una galaxia. Los tonos cálidos indican grupos con más miembros en la muestra. Los tamaños y colores son simbólicos.',
 'Se usan distancias calibradas de los grupos. La otra vista estima las distancias a partir de las velocidades respecto al fondo cósmico de microondas. El movimiento propio de los grupos introduce diferencias.',
 'Selección de galaxias entre 22 y 180 Mpc. El polvo de la Vía Láctea y la cobertura del estudio dejan huecos. La densidad de puntos no mide directamente la masa. Las dos referencias cercanas permanecen fijas.'],
 pt:['Distâncias','Desvio para o vermelho','Legenda e dados','Fechar','Aglomerado de Coma','Aglomerado de Perseu','Aglomerado de Centauro','Aglomerado de Hidra',
 'Cada ponto representa uma galáxia. Tons quentes indicam grupos com mais membros na amostra. As cores e os tamanhos são simbólicos.',
 'A vista inicial usa distâncias calibradas dos grupos. A outra estima distâncias pelas velocidades em relação à radiação cósmica de fundo. Os movimentos locais dos grupos geram diferenças.',
 'Amostra entre 22 e 180 Mpc. A poeira da Via Láctea e a cobertura do levantamento deixam lacunas. A densidade de pontos não mede diretamente a massa. As duas referências próximas permanecem fixas.'],
 fr:['Distances','Décalage vers le rouge','Légende et données','Fermer','Amas de Coma','Amas de Persée','Amas du Centaure','Amas de l’Hydre',
 'Chaque point représente une galaxie. Les teintes chaudes indiquent les groupes les plus représentés dans cet échantillon. Tailles et couleurs sont symboliques.',
 'La vue initiale utilise les distances étalonnées des groupes. L’autre les estime à partir des vitesses par rapport au fond diffus cosmologique. Les mouvements propres des groupes expliquent une partie des écarts.',
 'Sélection entre 22 et 180 Mpc. La poussière de la Voie lactée et la couverture du relevé laissent des lacunes. La densité des points ne mesure pas directement la masse. Les deux repères proches restent fixes.'],
 vi:['Khoảng cách','Dịch đỏ','Chú giải và dữ liệu','Đóng','Cụm Coma','Cụm Perseus','Cụm Centaurus','Cụm Hydra',
 'Mỗi chấm là một thiên hà. Màu ấm hơn chỉ các nhóm có nhiều thành viên hơn trong mẫu. Kích thước và màu sắc chỉ mang tính minh họa.',
 'Mặc định dùng khoảng cách đã hiệu chuẩn của từng nhóm. Chế độ dịch đỏ ước tính khoảng cách từ vận tốc của nhóm so với nền vi sóng vũ trụ. Chuyển động riêng của nhóm tạo ra chênh lệch.',
 'Mẫu chọn trong khoảng 22–180 Mpc. Bụi trong Ngân Hà và phạm vi khảo sát để lại những vùng trống. Mật độ điểm không trực tiếp phản ánh mật độ vật chất. Hai mốc gần nhất giữ nguyên vị trí.']
};

export function createSurvey({gl,marks,dialog,lang,w,signal,schedule,reduced,frame},data){
    const text=strings[lang]||strings.en,[slice,hint]=layers[lang]||layers.en;
    const [title,key,explanation,error]=webs[lang]||webs.en;
    const plot=points(gl,data,signal),label=landmarks(marks.getContext('2d'),w,text.slice(4,8));
    const tools=dialog.querySelector('.mw-tools');
    const panel=document.createElement('dialog');
    panel.className='mw-observation cf-panel';
    panel.setAttribute('aria-label',text[2]);
    panel.innerHTML=`<section>
      <button class="mw-dismiss" type="button" aria-label="${text[3]}" autofocus>×</button>
      <div class="mw-ID">COSMICFLOWS-4</div>
      <h2>${w.distribution}</h2>
      <p><b>${w.count}</b> · ${text[8]}</p>
      <p>${text[9]}</p>
      <p class="mw-ID">D ≈ V<sub>CMB</sub> / (74.6 km s⁻¹ Mpc⁻¹)</p>
      <p><b>${slice}</b> · ${hint}</p>
      <p><b>${title}</b> · ${explanation}</p>
      <p>${text[10]}</p>
      <footer><a href="https://iopscience.iop.org/article/10.3847/1538-4357/ac94d8" rel="noopener" target="_blank">Tully et al. (2023) · ApJ 944, 94 ↗</a>
       <a href="https://arxiv.org/abs/1311.1211" rel="noopener" target="_blank">GAMA · Alpaslan et al. (2014) ↗</a>
       <small>CF4 · T2 + T3 → 3D · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small></footer>
    </section>`;
    dialog.append(panel);
    tools.insertAdjacentHTML('beforeend',`<div class="cf-modes" role="group" aria-label="${w.distribution}">
      <button type="button" aria-pressed="true">${text[0]}</button>
      <button type="button" aria-pressed="false">${text[1]}</button></div>
      <button type="button" class="cf-web" aria-pressed="false" aria-label="${title} · ${key}" title="${key}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7l5 4 7-6M4 17l6-5 8 4M12 13l2 6"/><circle cx="4" cy="6" r="1.6"/><circle cx="3" cy="18" r="1.4"/><circle cx="15" cy="20" r="1.5"/><circle cx="18" cy="4" r="1.6"/><circle cx="11" cy="11" r="2.4"/><circle cx="20" cy="17" r="1.4"/></svg>
      <span>${title}</span></button>
      <button type="button" class="cf-slice" aria-pressed="false" aria-label="${slice} · 40 Mpc" title="${hint}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 12 10-5 10 5-10 5zM3 16l9 4.5 9-4.5M3 8l9-4.5L21 8"/></svg>
      <span>${slice}</span></button>
      <button type="button" class="cf-about" aria-label="${text[2]}" title="${text[2]}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.7"/></svg><span>${text[2]}</span></button>`);
    const on=(el,key,fn)=>el.addEventListener(key,fn,{signal});
    on(tools.querySelector('.cf-about'),'click',()=>panel.showModal());
    on(panel.querySelector('button'),'click',()=>panel.close());
    on(panel,'cancel',e=>e.stopPropagation());
    on(panel,'click',e=>{if(e.target===panel)panel.close()});
    signal.addEventListener('abort',()=>panel.close(),{once:true});
    let mode=0,start=0,from=0,to=0;
    let layer=0,depth=0,source=0,since=0;
    const web=tools.querySelector('.cf-web');
    let prepared=false,enabled=false,amount=0,stamp=0,initial=0,retries=0;
    const caption=dialog.querySelector('.mw-caption');
    function describe(){
        if(dialog.dataset.region!=='survey')return;
        const note=enabled?key:web.dataset.failed?error:w.how;
        if(caption.textContent!==note)caption.textContent=note;
    }
    on(web,'click',async()=>{
        if(web.hasAttribute('aria-busy'))return;
        delete web.dataset.failed;
        if(!prepared){
            web.setAttribute('aria-busy','true');
            try{
                const links=await connections(signal,retries);
                if(signal.aborted)return;
                plot.install(links);prepared=true;
            }catch{
                if(signal.aborted)return;
                retries++;web.dataset.failed='true';web.title=error;describe();return;
            }finally{web.removeAttribute('aria-busy')}
        }
        web.title=key;enabled=!enabled;initial=amount;stamp=performance.now();
        web.setAttribute('aria-pressed',String(enabled));
        describe();schedule();
    });
    const cut=tools.querySelector('.cf-slice');
    on(cut,'click',()=>{
        depth=1-depth;source=layer;since=performance.now();
        cut.setAttribute('aria-pressed',String(!!depth));
        schedule();
    });
    const buttons=tools.querySelectorAll('.cf-modes button');
    buttons.forEach((el,i)=>on(el,'click',()=>{
        if(to===i)return;
        start=performance.now();from=mode;to=i;
        buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
        schedule();
    }));
    return {
        pose:(base,u,y,p)=>extend(base,u,y,p,frame),
        paint(view,now,clear){
            const f=reduced.matches?1:ramp(0,690,now-start);
            mode=f===1?to:from+(to-from)*f;
            const k=reduced.matches?1:ramp(0,450,now-since);
            layer=k===1?depth:source+(depth-source)*k;
            const step=reduced.matches?1:ramp(0,380,now-stamp);
            amount=step===1?+enabled:initial+(+enabled-initial)*step;
            plot.paint(view,mode,layer,clear,amount);
            return mode!==to||layer!==depth||amount!==+enabled;
        },
        describe,
        draw:view=>label(view,mode,layer),
        observing:()=>panel.open
    };
}