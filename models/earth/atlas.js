// A spherical, daylight atlas. Geographic north is +Y and east longitude is atan2(-Z,X).
// The camera, time and rendering context stay with the simulator. No external tile calls.
const slots=8;
const source='https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function ramp(a,b,x){
    const t=clamp((x-a)/(b-a),0,1);
    return t*t*(3-2*t);
}
// WebGL 2, same context as the Earth. On r128 renderer.compile synchronously
// queries the linker. Poll a single independent program without blocking the
// live scene. All bindings still go through Three's WebGLState cache.
const programs=new WeakMap();
const vertex=`#version 300 es
out vec2 screen;
void main(){
    screen=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
    gl_Position=vec4(screen,0.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 screen;
out vec4 colour;
uniform vec3 eye,right,up;
uniform vec4 proj;
uniform float opacity,blend,details;
uniform sampler2D background,base;
uniform sampler2D patches[${slots}];
uniform vec4 cell[${slots}], edge[${slots}];

vec3 photograph(vec2 uv,vec3 n){
    vec2 grid=uv*vec2(16.,8.);
    vec2 tile=floor(grid), f=fract(grid);
    // Differentiate the sphere, not wrapped longitude. Retain north/south
    // detail at high latitudes without aliasing around the antimeridian.
    float h=max(length(n.xz),.002);
    // This cylindrical source repeats polar samples along each parallel.
    // Bound east/west filtering so the mip chain does not also erase
    // north/south relief as the meridians converge.
    vec3 du=vec3(n.z,0.,-n.x)/(6.2831853*h*max(h,.40));
    vec3 dv=vec3(n.x*n.y/h,-h,n.z*n.y/h)/3.14159265;
    vec3 dx=dFdx(n),dy=dFdy(n);
    vec2 gx=vec2(dot(du,dx),dot(dv,dx));
    vec2 gy=vec2(dot(du,dy),dot(dv,dy));
    vec3 low=vec3(0.);
    if(blend<1.)low=textureGrad(background,vec2(uv.x,1.-uv.y),gx*vec2(1,-1),gy*vec2(1,-1)).rgb;
    if(blend>0.)low=mix(low,textureGrad(base,uv,gx,gy).rgb,blend);
    if(details<=0.)return low;
    int id=-1;
    for(int i=0;i<${slots};i++)if(all(equal(tile,cell[i].xy)))id=i;
    if(id<0)return low;
    vec4 d=vec4(f,1.-f);
    vec4 w=mix(smoothstep(vec4(.0),vec4(.055),d),vec4(1.),edge[id]);
    float a=details*cell[id].z*min(min(w.x,w.y),min(w.z,w.w));
    vec2 st=(f*1350.+5.)/1360.;
    vec2 scale=vec2(21600.,10800.)/1360.;
    vec3 high=low;
    // Constant sampler indices are required in WebGL 2.
    ${Array.from({length:slots},(_,i)=>'if(id=='+i+')high=textureGrad(patches['+i+'],st,gx*scale,gy*scale).rgb;').join('\n    ')}
    // Recover local contrast from the co-registered lower resolution sample.
    // The limit protects coastlines, ice and fine islands from ringing.
    vec3 local=clamp(high-low,vec3(-.09),vec3(.09));
    high+=.16*blend*local;
    return mix(low,high,a);
}
void main(){
    vec2 s=(screen+proj.zw)/proj.xy;
    vec3 ray=normalize(s.x*right+s.y*up-normalize(eye));
    float along=-dot(eye,ray);
    float k=1.-dot(eye,eye)+along*along;
    vec3 n=normalize(eye+ray*(along-sqrt(max(k,0.))));
    float latitude=atan(n.y,max(.0000001,length(n.xz)));
    vec2 uv=vec2(fract(.5+atan(-n.z,n.x)/6.28318530718),
        clamp(.5-latitude/3.14159265359,.000001,.999999));
    vec3 c=photograph(uv,n);
    float sky=1.-sqrt(clamp(k,0.,1.));
    c+=.33*c*(1.-c)*smoothstep(.04,.39,max(c.r,c.g));
    c=mix(c,vec3(.41,.65,.94),.33*sky*sky);
    colour=vec4(c,opacity*smoothstep(0.,.12,k));
}`;

export function prepare(renderer){
    const gl=renderer.getContext();
    if(programs.has(gl))return programs.get(gl);
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    const program=gl.createProgram();
    for(const [stage,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(stage);
        gl.shaderSource(shader,src);gl.compileShader(shader);
        gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    const pass={program,ready(){
        if(pass.u)return true;
        if(parallel&&!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))return false;
        if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
            const message=gl.getProgramInfoLog(program);
            programs.delete(gl);gl.deleteProgram(program);
            throw Error('Geographic layer: '+message);
        }
        const names='eye right up proj opacity blend details background base patches cell edge'.split(' ');
        pass.u=Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(program,k)]));
        return true;
    }};
    programs.set(gl,pass);
    return pass;
}

function surface(T,renderer,day,wake,failed){
    const gl=renderer.getContext(),pass=prepare(renderer),state=renderer.state;
    const style=new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide});
    const anis=gl.getExtension('EXT_texture_filter_anisotropic');
    const eye=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
    const cells=new Float32Array(slots*4),edges=new Float32Array(slots*4);
    const units=Int32Array.from({length:slots},(_,i)=>i+2);
    const bind=(unit,handle)=>{
        state.activeTexture(gl.TEXTURE0+unit);
        state.bindTexture(gl.TEXTURE_2D,handle);
    };
    function release(entry){
        if(entry.handle)gl.deleteTexture(entry.handle);
        entry.image?.close();
    }

    const resident=new Map(),pending=new Map(),missed=new Set(),decoded=[];
    const slow=navigator.connection?.saveData||/2g|3g/.test(navigator.connection?.effectiveType||'');
    let closed=false,wanted=[],lastUpload=-Infinity,strip=null,slicing=false;
    function next(){
        if(closed)return;
        for(const key of wanted){
            if(pending.size>=(slow?1:2)||decoded.length>=2)return;
            if(pending.has(key)||missed.has(key)||resident.has(key)||key===strip?.key||decoded.some(d=>d.key===key))continue;
            const ctrl=new AbortController();
            const timeout=setTimeout(()=>ctrl.abort(),15000);
            pending.set(key,ctrl);
            fetch(new URL('./bm09-1/'+key+'.webp',import.meta.url),{signal:ctrl.signal,cache:'force-cache'})
                .then(response=>{if(!response.ok)throw Error('Atlas image');return response.blob()})
                .then(blob=>createImageBitmap(blob,{colorSpaceConversion:'none'}))
                .then(image=>{
                    if(closed||pending.get(key)!==ctrl||!wanted.includes(key)){image.close();return}
                    if(image.width!==(key==='base'?4096:1360)||image.height!==(key==='base'?2048:1360)){
                        image.close();throw Error('Atlas grid');
                    }
                    decoded.push({key,image,y:0});wake();
                }).catch(()=>{
                    if(closed||pending.get(key)!==ctrl)return;
                    missed.add(key);failed(key);
                }).finally(()=>{
                    clearTimeout(timeout);
                    if(pending.get(key)===ctrl)pending.delete(key);
                    next();
                });
        }
    }
    function request(list){
        wanted=['base',...list];
        for(const [k,c] of pending)if(!wanted.includes(k)){pending.delete(k);c.abort()}
        for(let i=decoded.length-1;i>=0;i--)if(!wanted.includes(decoded[i].key))decoded.splice(i,1)[0].image.close();
        // Keep the visible set, evict older areas first.
        for(const k of wanted)if(resident.has(k)){
            const item=resident.get(k);resident.delete(k);resident.set(k,item);
        }
        next();
    }
    function allocate(item){
        const {key,image}=item,unit=gl.TEXTURE_2D;
        item.handle=gl.createTexture();
        if(!item.handle)throw Error('Earth imagery storage unavailable');
        bind(1,item.handle);
        gl.texStorage2D(unit,1+Math.floor(Math.log2(image.width)),gl.RGBA8,image.width,image.height);
        gl.texParameteri(unit,gl.TEXTURE_WRAP_S,key==='base'?gl.REPEAT:gl.CLAMP_TO_EDGE);
        gl.texParameteri(unit,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(unit,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        if(anis)gl.texParameterf(unit,anis.TEXTURE_MAX_ANISOTROPY_EXT,2);
    }
    function promote(item,now){
        const {key,image}=item;
        if(key!=='base'&&resident.size-(resident.has('base')?1:0)>=slots){
            const oldest=[...resident.keys()].find(k=>!wanted.includes(k)&&k!=='base');
            release(resident.get(oldest));resident.delete(oldest);
        }
        gl.generateMipmap(gl.TEXTURE_2D);
        item.start=now;image.close();item.image=null;
        resident.set(key,item);next();
    }
    function slice(){
        if(!strip||slicing||strip.part)return;
        const target=strip;
        slicing=true;
        createImageBitmap(target.image,0,target.y,4096,256,{colorSpaceConversion:'none'}).then(part=>{
            if(closed||target!==strip)part.close();
            else target.part=part;
        }).catch(()=>{
            if(!closed&&target===strip){release(strip);strip=null;missed.add('base');failed('base')}
        }).finally(()=>{slicing=false;wake()});
    }
    function upload(now){
        if(now-lastUpload<13)return;
        const item=decoded[0];
        if(item?.key==='base'){
            strip=decoded.shift();allocate(strip);slice();next();
        }else if(strip?.part){
            bind(1,strip.handle);
            gl.texSubImage2D(gl.TEXTURE_2D,0,0,strip.y,gl.RGBA,gl.UNSIGNED_BYTE,strip.part);
            strip.part.close();strip.part=null;strip.y+=256;
            if(strip.y===2048){promote(strip,now);strip=null}
            else slice();
        }else if(item){
            allocate(item);
            gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,item.image);
            decoded.shift();promote(item,now);
        }else return;
        lastUpload=now;
    }
    function draw(view,orientation,height,now,opacity,opaque){
        upload(now);
        let moving=decoded.length>0||!!strip?.part;
        const amount=entry=>{
            if(!entry)return 0;
            const fraction=ramp(0,210,now-entry.start);
            if(fraction<1)moving=true;
            return fraction;
        };
        const base=resident.get('base');
        const fallback=renderer.properties.get(day).__webglTexture;
        if(!fallback)throw Error('Earth texture unavailable');
        if(opacity<=0)return moving;
        const {program,u}=pass;
        state.useProgram(program);
        style.transparent=!opaque;
        state.setMaterial(style,false);
        bind(0,fallback);bind(1,base?.handle||fallback);
        gl.uniform1i(u.background,0);gl.uniform1i(u.base,1);
        gl.uniform1iv(u.patches,units);
        gl.uniform1f(u.blend,amount(base));
        gl.uniform1f(u.details,1-ramp(.30,.65,height));
        gl.uniform1f(u.opacity,opacity);
        cells.fill(-1);
        let i=0;
        const weight=(a,b)=>a<0||a>7?1:amount(resident.get(a+'-'+((b+16)%16)));
        for(const [key,entry] of resident){
            if(key==='base')continue;
            const [y,x]=key.split('-').map(Number);
            const j=i*4;
            cells[j]=x;cells[j+1]=y;cells[j+2]=amount(entry);
            edges[j]=weight(y,x-1);edges[j+1]=weight(y-1,x);
            edges[j+2]=weight(y,x+1);edges[j+3]=weight(y+1,x);
            bind(i+2,entry.handle);i++;
        }
        for(;i<slots;i++)bind(i+2,fallback);
        gl.uniform4fv(u.cell,cells);gl.uniform4fv(u.edge,edges);
        eye.set(0,0,1+height).applyQuaternion(orientation);
        right.set(1,0,0).applyQuaternion(orientation);
        up.set(0,1,0).applyQuaternion(orientation);
        const p=view.projectionMatrix.elements;
        gl.uniform4f(u.proj,p[0],p[5],p[8],p[9]);
        gl.uniform3f(u.eye,eye.x,eye.y,eye.z);
        gl.uniform3f(u.up,up.x,up.y,up.z);
        gl.uniform3f(u.right,right.x,right.y,right.z);
        // No vertex attributes, new context, readback or framebuffer switch.
        gl.drawArrays(gl.TRIANGLES,0,3);
        state.buffers.depth.setMask(true);
        return moving;
    }
    function dispose(){
        closed=true;
        for(const ctrl of pending.values())ctrl.abort();
        for(const d of decoded)release(d);
        if(strip){strip.part?.close();release(strip)}
        for(const entry of resident.values())release(entry);
        style.dispose();
        if(!gl.isContextLost()){
            for(let i=0;i<slots+2;i++)bind(i,null);
            state.activeTexture(gl.TEXTURE0);
            state.useProgram(null);
            state.buffers.depth.setMask(true);
            state.buffers.depth.setTest(true);
            state.setBlending(T.NoBlending);
        }
    }
    return {draw,request,dispose,ready:pass.ready};
}

function instrument(){
    const text=values=>SiteLanguage.phrase(values);
    const hud=document.createElement('div');
    hud.id='earth-atlas';hud.translate=false;
    hud.innerHTML=`<style>
    body.earth-browse> :not(canvas):not(#earth-atlas){visibility:hidden!important;pointer-events:none!important}
    body.earth-browse>canvas{cursor:grab!important}
    body.earth-browse>canvas.panning{cursor:grabbing!important}
    #earth-atlas{position:fixed;inset:0;z-index:10050;pointer-events:none;color:#f6faff;font:500 13px/1.5 system-ui,sans-serif;
        --pad:clamp(18px,3.1vw,56px);text-shadow:0 1px 4px #000a;user-select:none;
        background:linear-gradient(180deg,rgba(2,9,18,.52),transparent 16%,transparent 78%,rgba(2,9,18,.76))}
    #earth-atlas button,#earth-atlas a{pointer-events:auto;cursor:pointer;color:inherit;text-decoration:none;text-shadow:inherit}
    #earth-atlas button{display:flex;align-items:center;gap:8px;padding:10px 14px;border:1px solid #dcecff47;
        border-radius:22px;background:#05142680;font:inherit}
    #earth-atlas button:hover{background:#15364fcc;border-color:#fff8}
    #earth-atlas button:focus-visible,#earth-atlas a:focus-visible{outline:2px solid #ffdc99;outline-offset:4px}
    @media(prefers-reduced-motion:no-preference){
        #earth-atlas{animation:atlas-arrival .32s ease-out both}
        @keyframes atlas-arrival{from{opacity:0}to{opacity:1}}
    }
    #earth-atlas nav{display:flex;align-items:center;gap:10px;position:absolute;left:var(--pad);top:26px}
    #earth-atlas button:nth-child(2){border-color:transparent;background:none}
    #earth-atlas button:nth-child(2):hover,#earth-atlas a:hover{color:#ffe0a0}
    #earth-atlas .meridian{position:absolute;top:26px;right:var(--pad);border-radius:50%;padding:0;width:49px;height:49px;justify-content:center}
    #earth-atlas .meridian i{position:relative;display:block;width:10px;height:30px;transform-origin:center}
    #earth-atlas .meridian i::before,#earth-atlas .meridian i::after{content:"";position:absolute;left:0;border:5px solid transparent}
    #earth-atlas .meridian i::before{top:0;border-top:0;border-bottom:14px solid #ffe0a0}
    #earth-atlas .meridian i::after{bottom:0;border-bottom:0;border-top:14px solid #e6f6ff99}
    #earth-atlas .atlas-return{width:13px;height:1.5px;background:currentColor;position:relative}
    #earth-atlas .atlas-return::before{content:"";width:7px;height:7px;position:absolute;border:solid currentColor;border-width:0 0 1.5px 1.5px;transform:translateY(-50%) rotate(45deg);top:50%}
    #earth-atlas .measure{position:absolute;left:var(--pad);bottom:30px;font-variant-numeric:tabular-nums}
    #earth-atlas .measure strong{font-weight:500;letter-spacing:.03em;font-size:clamp(18px,1.55vw,26px)}
    #earth-atlas .scale-line{height:6px;border:1px solid #ebf6ff;border-top:0;display:inline-block;vertical-align:middle;margin-right:10px;box-shadow:0 2px 2px #00102044}
    #earth-atlas .credit{position:absolute;bottom:30px;right:var(--pad);text-align:right;font-size:12px;color:#e1ebf6}
    #earth-atlas .hint{position:absolute;top:37px;left:50%;transform:translateX(-50%);color:#eef7ff;white-space:nowrap}
    #earth-atlas .credit a{display:block}
    #earth-atlas .aim{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:6px;height:6px;border-radius:50%;border:1px solid #fffe;box-shadow:0 0 3px #00192e87}
    #earth-atlas .aim::before,#earth-atlas .aim::after{content:"";position:absolute;inset:50% auto auto 50%;height:1px;width:5px;box-shadow:-8px 0 #fffd,8px 0 #fffd;transform:translate(-50%,-50%)}
    #earth-atlas .aim::after{transform:translate(-50%,-50%) rotate(90deg)}
    @media(max-width:1040px){#earth-atlas .hint{top:85px}}
    @media(max-width:600px){#earth-atlas .credit{bottom:12px;font-size:10px}#earth-atlas .measure{bottom:60px}#earth-atlas .hint{white-space:normal;width:85%;text-align:center}}
    </style>
    <nav><button type="button"><i class="atlas-return" aria-hidden="true"></i><span></span></button><button type="button"></button></nav>
    <div class="hint"></div>
    <button class="meridian" type="button"><i aria-hidden="true"></i></button>
    <i class="aim" aria-hidden="true"></i>
    <div class="measure"><strong dir="ltr"></strong><div><i class="scale-line"></i><span></span></div></div>
    <div class="credit"><div></div><a href="${source}" target="_blank" rel="noopener noreferrer">NASA Earth Observatory ↗</a></div>`;
    const el=s=>hud.querySelector(s);
    const [back,overview,north]=hud.querySelectorAll('button');
    el('nav span').textContent=text(['Earth','地球全景','Terra','Tierra','Trái Đất','Terre']);
    overview.textContent=text(['Solar System','太阳系','Sistema Solar','Sistema Solar','Hệ Mặt Trời','Système solaire']);
    north.title=text(['North up','指北朝上','Norte para cima','Norte arriba','Hướng bắc lên trên','Nord en haut']);
    north.setAttribute('aria-label',north.title);
    const aim=el('.aim'),hint=el('.hint'),credit=el('.credit div'),scale=el('.scale-line'),mark=el('.measure span'),pos=el('strong'),arrow=el('.meridian i');
    hint.textContent=text(['Drag to explore · Scroll to zoom','拖动地球探索 · 滚轮缩放','Arraste para explorar · Role para ampliar','Arrastra para explorar · Usa la rueda para acercarte','Kéo để khám phá · Cuộn để thu phóng','Glissez pour explorer · Molette pour zoomer']);
    const tag=text(['Relief composite · Sep 2004','地形晕渲合成图 · 2004 年 9 月','Relevo sombreado · set. 2004','Relieve sombreado · sept. 2004','Ảnh ghép địa hình · 09/2004','Relief ombré · sept. 2004']);
    credit.textContent=tag;
    const failed=()=>{hint.textContent=text(['Reduced detail · Check connection','部分影像未载入，已保留底图','Detalhe reduzido · Verifique a conexão','Detalle reducido · Revisa la conexión','Độ chi tiết thấp · Kiểm tra kết nối','Détail réduit · Vérifiez la connexion']);hint.hidden=false};
    const fmt=(v,p,m)=>Math.abs(v).toFixed(1)+'°'+(v<0?m:p);
    function update(lat,lon,angle,kmPerPixel,shift){
        const km=[1,2,5,10,20,50,100,200,500,1000,2000,5000].filter(k=>k<kmPerPixel*149).pop()||1;
        const label=fmt(lat,'N','S')+'　'+fmt(lon,'E','W');
        if(pos.textContent!==label)pos.textContent=label;
        if(mark.textContent!==km+' km')mark.textContent=km+' km';
        scale.style.width=Math.round(km/kmPerPixel)+'px';
        arrow.style.transform='rotate('+angle+'rad)';
        aim.style.transform='translate(calc(-50% + '+shift[0]+'px),calc(-50% + '+shift[1]+'px))';
    }
    return {hud,update,back,overview,north,failed,credit:el('.credit')};
}

export function browse({T,scene,camera,renderer,mesh,intent,restore}){
    const V=T.Vector3,Q=T.Quaternion,canvas=renderer.domElement;
    const globe=mesh.getWorldQuaternion(new Q()),origin=mesh.getWorldPosition(new V());
    const radius=mesh.matrixWorld.getMaxScaleOnAxis()*mesh.geometry.parameters.radius;
    const initial=globe.clone().invert().multiply(camera.quaternion);
    const orientation=initial.clone(),view=camera.clone(),p0=camera.projectionMatrix.elements.slice();
    const start=Math.max(.205,camera.position.distanceTo(origin)/radius-1);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minHeight=.178,limit=Math.log(start/minHeight);
    let zoom=0,goal=clamp(intent.steps*.218,.001,limit),height=start;
    let raf=0,last=0,stopped=false,drag=null,spin=null,anchor=null,closedByOverview=false;
    let listTimer=0,hideTimer=0,requested=false,returning=null;
    let readyAt=null,firstCell=false,settled=false,lastSurvey=-Infinity;
    const events=new AbortController(),ui=instrument();
    const layer=surface(T,renderer,mesh.material.map,wake,ui.failed);
    const previous=document.activeElement;
    const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal,capture:true,passive:false});
    const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
    function wake(){if(!raf&&!stopped)raf=requestAnimationFrame(frame)}
    function close(){
        if(stopped)return;
        stopped=true;
        cancelAnimationFrame(raf);clearTimeout(listTimer);clearTimeout(hideTimer);
        events.abort();layer.dispose();
        canvas.classList.remove('panning');
        document.body.classList.remove('earth-browse');
        ui.hud.remove();
        restore();
        if(closedByOverview)document.getElementById('focus-overview')?.click();
        else if(previous?.isConnected)previous.focus({preventScroll:true});
    }
    // The camera only changes radius, orientation and optical centre. Hold the
    // same surface normal under the cursor through each change in projection.
    function hit(x,y){
        const p=view.projectionMatrix.elements;
        const a=(2*x/innerWidth-1+p[8])/p[0], b=(1-2*y/innerHeight+p[9])/p[5];
        const d=1+height,disc=1-(a*a+b*b)*(d*d-1);
        if(disc<0)return null;
        const t=(d-Math.sqrt(disc))/(1+a*a+b*b);
        return new V(a*t,b*t,d-t).normalize();
    }
    function coord(n){
        return [Math.asin(clamp(n.y,-1,1))*180/Math.PI,Math.atan2(-n.z,n.x)*180/Math.PI];
    }
    function focus(x,y){
        if(x==null||y==null){anchor=null;return}
        const n=hit(x,y);
        anchor=n?{x,y,n}:null;
    }
    function setGoal(next,x,y){
        spin=null;
        clearTimeout(listTimer);settled=false;
        goal=clamp(next,0,limit);
        returning=goal===0?{from:orientation.clone(),at:Math.max(1e-6,zoom)}:null;
        focus(x,y);wake();
    }
    function northAngle(){
        const north=new V(0,1,0).applyQuaternion(orientation.clone().invert());
        return Math.atan2(north.x,north.y);
    }
    function align(){
        anchor=null;
        spin=orientation.clone().multiply(new Q().setFromAxisAngle(new V(0,0,1),-northAngle()));
        wake();
    }
    function sample(centerOnly=false){
        if(stopped||height>.65||goal===0)return;
        if(centerOnly){
            const [a,b]=coord(new V(0,0,1).applyQuaternion(orientation));
            layer.request([clamp(Math.floor((90-a)/22.5),0,7)+'-'+(Math.floor((180+b)/22.5)%16)]);
            return;
        }
        const order=new Map();
        for(let j=-5;j<=5;j++)for(let i=-8;i<=8;i++){
            const n=hit((.5+i/16)*innerWidth,(.5+j/10)*innerHeight);
            if(!n)continue;
            const [lat,lon]=coord(n.applyQuaternion(orientation));
            const key=clamp(Math.floor((90-lat)/22.5),0,7)+'-'+(Math.floor((180+lon)/22.5)%16);
            const rank=i*i+j*j;
            order.set(key,Math.min(order.get(key)??Infinity,rank));
        }
        const keys=[...order.keys()].sort((a,b)=>order.get(a)-order.get(b));
        layer.request(keys.slice(0,slots));
    }
    function search(){
        clearTimeout(listTimer);
        listTimer=setTimeout(sample,145);
    }
    function frame(now){
        raf=0;
        if(stopped)return;
        try{
            const dt=last?clamp(now-last,1,56):16;
            last=now;
            const moving=goal!==zoom;
            const k=reduced?1:1-Math.exp(-dt/(returning?108:77));
            if(moving){
                zoom+=(goal-zoom)*k;
                if(Math.abs(goal-zoom)<.0006)zoom=goal;
            }
            if(!zoom&&!goal){close();return}
            if(!requested&&start*Math.exp(-goal)<1.21){requested=true;layer.request([])}
            height=start*Math.exp(-zoom);
            const f=ramp(0,Math.min(.88,limit),zoom);
            const w=innerWidth,h=innerHeight;
            view.clearViewOffset();
            view.zoom=camera.zoom+(1-camera.zoom)*f;
            view.aspect=w/h;
            view.setViewOffset(w,h,p0[8]*w*.5*(1-f),-p0[9]*h*.5*(1-f),w,h);
            const p=view.projectionMatrix.elements;
            if(returning)orientation.slerpQuaternions(initial,returning.from,ramp(0,returning.at,zoom));
            else if(spin){
                orientation.slerp(spin,k);
                if(orientation.angleTo(spin)<.0005){orientation.copy(spin);spin=null}
            }else if(moving&&anchor?.n){
                const n=hit(anchor.x,anchor.y);
                if(n){orientation.multiply(new Q().setFromUnitVectors(n,anchor.n)).normalize();anchor.n=n}
                else anchor=null;
            }
            view.quaternion.copy(globe).multiply(orientation);
            view.position.set(0,0,radius*(1+height)).applyQuaternion(view.quaternion).add(origin);
            view.near=Math.min(camera.near,radius*height*.25);
            view.updateProjectionMatrix();
            view.updateMatrixWorld();
            if(readyAt===null&&layer.ready())readyAt=now;
            const live=readyAt!==null;
            const fade=live?(reduced?1:ramp(0,245,now-readyAt)):0;
            const alpha=fade*ramp(0,Math.min(.68,limit),zoom)*(1-ramp(.405,1.19,height));
            ui.credit.hidden=alpha<.01;
            const tangent=((1+Math.abs(p[8]))/p[0])**2+((1+Math.abs(p[9]))/p[5])**2;
            const covers=alpha>=1&&(1-height*(2+height)*tangent)>.125*(1+tangent);
            if(!covers)renderer.render(scene,view);
            // Request one central tile during approach. Select the full field
            // once the target scale is close, without waiting for the last
            // fractional step of inertia, or fetching rings on every tick.
            if(!firstCell&&height<.505&&zoom<=goal){
                firstCell=true;sample(true);
            }
            const steady=height<=.65&&goal>0&&Math.abs(goal-zoom)<.095&&!spin&&!drag;
            if(steady&&!settled)search();
            settled=steady;
            const busy=live&&layer.draw(view,orientation,height,now,alpha,covers);
            const [lat,lon]=coord(new V(0,0,1).applyQuaternion(orientation));
            ui.update(lat,lon,northAngle(),2*6371*height/(h*p[5]),[-p[8]*w/2,p[9]*h/2]);
            if(zoom!==goal||busy||spin||fade<1)wake();
        }catch(e){console.warn('Earth atlas draw',e);close()}
    }
    try{
        document.body.append(ui.hud);document.body.classList.add('earth-browse');
        hideTimer=setTimeout(()=>{ui.hud.querySelector('.hint').hidden=true},4500);
        ui.back.onclick=()=>setGoal(0);
        ui.overview.onclick=()=>{closedByOverview=true;setGoal(0)};
        ui.north.onclick=align;
        on(window,'wheel',e=>{
            if(e.ctrlKey||e.metaKey||!e.deltaY)return;
            stop(e);
            const units=e.deltaMode===1?32:e.deltaMode===2?240:1;
            setGoal(goal-clamp(e.deltaY*units*.00218,-.76,.76),e.clientX,e.clientY);
        });
        on(window,'keydown',e=>{
            if(e.ctrlKey||e.altKey||e.metaKey||e.key==='Tab')return;
            if(e.key==='Enter'||e.key===' '){e.stopImmediatePropagation();if(!ui.hud.contains(e.target))e.preventDefault();return}
            stop(e);
            if(e.key==='Escape'||e.key==='Home')setGoal(0);
            if(e.key==='+'||e.key==='=')setGoal(goal+.22);
            if(e.key==='-')setGoal(goal-.22);
            if(e.key==='n'||e.key==='N')align();
            if(e.key.startsWith('Arrow')){
                const dx=+(e.key==='ArrowRight')-+(e.key==='ArrowLeft');
                const dy=+(e.key==='ArrowDown')-+(e.key==='ArrowUp');
                spin=orientation.clone().multiply(new Q().setFromAxisAngle(new V(dy,dx,0),.12*height));
                anchor=null;wake();
            }
        });
        on(canvas,'pointerdown',e=>{
            stop(e);
            if(e.button!==0||drag||returning)return;
            spin=anchor=null;lastSurvey=performance.now();clearTimeout(listTimer);
            drag={id:e.pointerId,x:e.clientX,y:e.clientY};
            canvas.classList.add('panning');
            canvas.setPointerCapture(e.pointerId);
        });
        on(canvas,'pointermove',e=>{
            e.stopImmediatePropagation();
            if(drag?.id!==e.pointerId)return;
            const a=hit(drag.x,drag.y),b=hit(e.clientX,e.clientY);
            if(a&&b)orientation.multiply(new Q().setFromUnitVectors(b,a)).normalize();
            else{
                const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
                const axis=new V(-dy,-dx,0);
                const angle=axis.length()*2*height/(innerHeight*view.projectionMatrix.elements[5]);
                if(angle)orientation.multiply(new Q().setFromAxisAngle(axis.normalize(),angle)).normalize();
            }
            drag.x=e.clientX;drag.y=e.clientY;
            if(height<.45&&performance.now()-lastSurvey>600){
                lastSurvey=performance.now();sample(true);
            }
            search();wake();
        });
        const release=e=>{
            e.stopImmediatePropagation();
            if(drag?.id===e.pointerId){drag=null;search();canvas.classList.remove('panning')}
        };
        for(const key of ['pointerup','pointercancel','lostpointercapture'])on(canvas,key,release);
        on(window,'resize',()=>{
            anchor=null;renderer.setSize(innerWidth,innerHeight);search();wake();
        });
        on(window,'popstate',close);
        on(window,'pagehide',close);
        on(canvas,'webglcontextlost',close);
        focus(intent.x,intent.y);
        wake();
    }catch(e){close();throw e}
}
