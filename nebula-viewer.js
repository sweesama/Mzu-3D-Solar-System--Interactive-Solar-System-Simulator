// Shared remnant viewer. The explorer does not fetch these assets on startup.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const body = document.body;
const casa = body.dataset.target === 'CassiopeiaA';
const runtime = window.SiteAnalytics?.monitor?.('nebula_view');
const platePath = casa ? 'textures/casa.jpg' : 'textures/crab3d_xray.jpg';
const words = {
    home: ['Solar System','太阳系','Sistema Solar','Sistema Solar'],
    galaxy: ['Milky Way map','银河系地图','Mapa da Via Láctea','Mapa de la Vía Láctea'],
    name: ['Crab Nebula','蟹状星云','Nebulosa do Caranguejo','Nebulosa del Cangrejo'],
    where: ['Taurus  ·  About 6,500 light-years away','金牛座　·　距地球约 6,500 光年','Touro  ·  A cerca de 6.500 anos-luz','Tauro  ·  A unos 6500 años luz'],
    sources: ['About this view','模型与资料来源','Sobre esta visão','Acerca de esta vista'],
    photo: ['X-ray image','观测图','Raios X','Rayos X'],
    scene: ['3D view','三维视图','Ver em 3D','Ver en 3D'],
    image: ['Chandra X-ray observation','钱德拉 X 射线观测图','Observação em raios X do Chandra','Observación en rayos X de Chandra'],
    original: ['View original','查看原图','Ver original','Ver original'],
    model: ['3D model','三维模型','Modelo 3D','Modelo 3D'],
    drag: ['Drag to orbit · Scroll or pinch to zoom','拖动旋转 · 滚轮或双指缩放','Arraste para girar · Use a roda ou dois dedos para ampliar','Arrastra para girar · Usa la rueda o dos dedos para ampliar'],
    plus: ['Zoom in','放大','Ampliar','Acercar'],
    minus: ['Zoom out','缩小','Reduzir','Alejar'],
    reset: ['Reset view','恢复全景','Restaurar vista','Restablecer vista'],
    close: ['Close','关闭','Fechar','Cerrar'],
    spin: ['Auto-rotate','自动环绕','Giro automático','Giro automático'],
    stops: ['Viewpoints','观察位置','Pontos de vista','Puntos de vista'],
    start: ['Fly through','飞入星云','Sobrevoar','Recorrer'],
    pause: ['Pause flight','暂停穿行','Pausar','Pausar'],
    resume: ['Resume flight','继续穿行','Continuar','Continuar'],
    tag: ['3D reconstruction  ·  X-rays','三维重建　·　X 射线','Reconstrução 3D  ·  Raios X','Reconstrucción 3D  ·  Rayos X'],
    overview: ['Overview','全景','Visão geral','Vista general'],
    pulsar: ['Pulsar','脉冲星','Pulsar','Púlsar'],
    ring: ['Rings','环状盘','Anéis','Anillos'],
    jet: ['Jets','喷流','Jatos','Chorros'],
    overviewTitle: ['Inside a supernova remnant','超新星遗迹的中心','No coração de uma supernova','En el corazón de una supernova'],
    overviewText: ['A spinning neutron star powers the glowing rings and jets left in the wake of a stellar explosion seen in 1054.','公元 1054 年，人们目睹了一颗恒星的爆发。它留下的中子星至今仍在为周围的发光环和喷流供能。','Em 1054, observadores viram uma estrela explodir. A estrela de nêutrons que restou alimenta os anéis e jatos.','En 1054 se observó la explosión de una estrella. La estrella de neutrones que quedó alimenta los anillos y los chorros.'],
    pulsarTitle: ['The central pulsar','中央脉冲星','O pulsar central','El púlsar central'],
    pulsarText: ['We detect about 30 pulses per second from this neutron star. Its marker is enlarged and steady here.','这颗中子星每秒发出约 30 次脉冲。图中用放大的常亮光点标出它的位置。','Detectamos cerca de 30 pulsos por segundo. O ponto luminoso fixo amplia a posição da estrela de nêutrons.','Detectamos unos 30 pulsos por segundo. El punto luminoso fijo marca la posición de la estrella de neutrones a mayor escala.'],
    ringTitle: ['A disk of energetic particles','高能粒子形成的环状盘','Um disco de partículas energéticas','Un disco de partículas energéticas'],
    ringText: ['Seen along the jets, the rings of energetic particles wrap around the pulsar’s equator.','沿喷流方向俯视，可以看到高能粒子在脉冲星赤道附近形成的环状结构。','Na direção dos jatos, vemos anéis de partículas energéticas ao redor do equador do pulsar.','En la dirección de los chorros se ven anillos de partículas alrededor del ecuador del púlsar.'],
    jetTitle: ['Opposing jets','向两极延伸的喷流','Jatos opostos','Chorros opuestos'],
    jetText: ['Two streams of particles emerge from opposite poles. Turn the view to trace their bends.','两股粒子流从相反的方向喷出。转动视角，沿着弯曲的喷流寻找它们的起点。','Duas correntes de partículas partem de polos opostos. Gire a cena para seguir as curvas dos jatos.','Dos flujos de partículas salen de polos opuestos. Gira la vista para seguir sus curvas.'],
    flyTitle: ['Across the inner nebula','穿过星云的中心区域','Travessia da região central','Travesía de la región central'],
    flyText: ['Follow the disk past the pulsar and out toward a jet. Drag to take control.','从环状盘靠近脉冲星，再沿喷流离开。拖动画面即可接管视角。','Passe pelo disco e pelo pulsar em direção ao jato. Arraste para assumir o controle.','Cruza el disco y pasa junto al púlsar hacia un chorro. Arrastra para tomar el control.'],
    about: ['Chandra traces the hot inner structure in X-rays. The wider optical and infrared filaments lie outside this model.','这里展示的是钱德拉望远镜在 X 射线波段探测到的星云内区。范围更广的可见光和红外细丝没有纳入模型。','O modelo mostra a região interna observada pelo Chandra em raios X. Os filamentos externos em luz visível e infravermelha ficam de fora.','El modelo muestra la región interior observada por Chandra en rayos X. Los filamentos externos visibles e infrarrojos quedan fuera.'],
    limits: ['The overview is calibrated to Chandra’s X-ray image on supported devices. Other angles use the NASA model and inferred depth. Fine wisps are illustrative. Blue represents X-rays. The pulsar marker, stars and flight speed are illustrative.','设备支持时，全景按钱德拉观测图校准颜色和亮度。转动后的视角依据 NASA 模型和推算的深度生成，局部细丝为示意。蓝色代表 X 射线，脉冲星标记、背景星点与飞行速度用于示意。','Em dispositivos compatíveis, a visão geral é calibrada com a imagem do Chandra. Outros ângulos usam o modelo da NASA e profundidades estimadas. Os filamentos finos são ilustrativos. O azul representa raios X. O marcador do pulsar, as estrelas e a velocidade do voo são ilustrativos.','En equipos compatibles, la vista general se calibra con la imagen de Chandra. Otros ángulos usan el modelo de la NASA y profundidades estimadas. Los filamentos finos son ilustrativos. El azul representa los rayos X. La marca del púlsar, las estrellas y la velocidad de vuelo son ilustrativas.'],
    help: ['Arrow keys rotate. + and − zoom. 1–4 select views. Esc returns to the overview.','方向键旋转，+ 和 − 缩放，1 至 4 切换位置，Esc 返回全景。','Setas para girar. + e − ajustam o zoom. 1–4 trocam a vista. Esc volta à visão geral.','Flechas para girar. + y − ajustan el zoom. 1–4 cambian la vista. Esc vuelve a la vista general.'],
    loading: ['Loading the 3D model…','正在加载三维模型…','Carregando o modelo 3D…','Cargando el modelo 3D…'],
    error: ['3D view unavailable. Try the X-ray image.','三维视图暂时无法加载，可以切换到观测图。','Vista 3D indisponível. Veja a imagem em raios X.','Vista 3D no disponible. Prueba la imagen en rayos X.'],
    retry: ['Retry','重试','Tentar de novo','Reintentar'],
    photoError: ['Image unavailable. Try again later.','暂时无法加载观测图，请稍后再试。','Imagem indisponível. Tente mais tarde.','Imagen no disponible. Inténtalo más tarde.']
};
if(casa) Object.assign(words,window.CassiopeiaLabels);
const viewerId = body.dataset.target || 'CrabNebula';
const query = new URLSearchParams(location.search);
const fromGallery = query.get('from') === 'gallery';
const fromGalaxy = query.get('from') === 'galaxy';
// A gallery hand-off may explicitly request a short approach. Positioning,
// photo and resume URLs remain authoritative and never get overridden.
const arrivalRequested=query.get('arrive')==='1';
const arrivalPositioned=['stop','focus','at','view','photo','x','y','yaw','pitch','zoom']
    .some(key=>query.has(key));
body.dataset.arrival='pending';
const returnHref = lang => {
    if(!fromGalaxy)return './?deep=1&group=models&lang='+lang;
    const params = new URLSearchParams({from:'gallery',view:'galaxy',stop:viewerId,lang});
    return './nearby-stars.html?' + params.toString();
};
if(fromGalaxy){
    words.home=words.galaxy;
    $('home').href=returnHref(SiteLanguage.read());
}else if(fromGallery){
    words.home=['Deep space','深空探索','Galeria','Galería'];
    $('home').href=returnHref(SiteLanguage.read());
}
let stop = 'overview', photo = false, photoRequested = false;
const t = key => SiteLanguage.phrase(words[key]);
function renderLabels() {
    const flight = body.dataset.flight;
    const focus = flight === 'idle' ? stop : 'fly';
    $('focus-title').textContent = t(focus+'Title');
    $('focus-text').textContent = t(focus+'Text');
    $('flight').querySelector('span').textContent = t(flight==='running'?'pause':flight==='paused'?'resume':'start');
    $('photo-toggle').querySelector('span').textContent = t(photo?'scene':'photo');
    $('photo-toggle').setAttribute('aria-pressed',String(photo));
    $('message').textContent = body.dataset.scene==='ready' ? '' : t(body.dataset.scene);
    document.querySelectorAll('[data-stop]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stop===stop && flight==='idle')));
}
SiteLanguage.bind('lang-toggle',lang=>{
    if(fromGalaxy||fromGallery)$('home').href=returnHref(lang);
    // Avoid exposing the fallback destination while the 3D libraries are loading.
    $('home').hidden=false;
    document.title = t('name') + (casa?' · Cas A':' · M1');
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));
    document.querySelectorAll('[data-label]').forEach(el=>{
        const label=t(el.dataset.label);
        el.setAttribute('aria-label',label);
        if(el.tagName==='BUTTON') el.title=label;
        if(el.tagName==='IMG') el.alt=label;
    });
    renderLabels();
});

// Treat the NASA surface as the support for an optically thin, illustrative
// emission layer. Sample in proportion to face area, not vertex density.
function sampleSurface(mesh, count, random) {
    const geometry = mesh.geometry, positions = geometry.getAttribute('position'), ids = geometry.index.array;
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone(), p = a.clone();
    const cdf = new Float64Array(ids.length / 3);
    let area = 0;
    function basis(i) {
        a.fromBufferAttribute(positions,ids[i]);
        b.fromBufferAttribute(positions,ids[i+1]).sub(a);
        c.fromBufferAttribute(positions,ids[i+2]).sub(a);
    }
    for(let i=0; i<ids.length; i+=3) {
        basis(i);
        area += p.crossVectors(b,c).length();
        cdf[i/3] = area;
    }
    const normals = new Float32Array(count*3), normal = new THREE.Vector3();
    const coords = new Float32Array(count*3), params = new Float32Array(count*3);
    let face = 0;
    for(let n=0;n<count;n++) {
        const pick = area * (n + random()) / count;
        while(face < cdf.length-1 && cdf[face] <= pick) face++;
        basis(face*3);
        const u=Math.sqrt(random()), v=random();
        p.copy(a).addScaledVector(b,u*(1-v)).addScaledVector(c,u*v).applyMatrix4(mesh.matrixWorld);
        const type = random(), inner = Math.exp(-p.length()/54);
        const radius = (type < .085 ? 11 : type < .56 ? 3.6 : 1.4) * (.6 + random()*.8);
        const scatter = radius * .92;
        // A dispersed outer layer softens the edge of the original solid mesh.
        p.x += scatter * (random()+random()-1);
        p.y += scatter * (random()+random()-1);
        p.z += scatter * (random()+random()-1);
        normal.crossVectors(b,c).transformDirection(mesh.matrixWorld).toArray(normals,n*3);
        p.toArray(coords,n*3);
        params[n*3] = radius;
        params[n*3+1] = (.34 + random()*.96) * (.60 + inner*1.25);
        params[n*3+2] = inner;
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(coords,3));
    g.setAttribute('normal',new THREE.BufferAttribute(normals,3));
    g.setAttribute('cloud',new THREE.BufferAttribute(params,3));
    return g;
}
// Projected pixel coordinates of the pulsar and approximate model scale
// in the local 864 px Chandra plate. This registers the initial view only.
const view = casa ? {eye:444,span:470,offset:0,halfZ:152,spacing:1.76} : {eye:555, span:400, offset:34, halfZ:128};
const registration = casa ? {x:433,y:322,scale:2.55} : {x:448, y:480, scale:1.25};
// Use the native display RGB values of the Chandra composite. They are
// false colours, not physical flux measurements. Texture coordinates are
// computed from each 3D sample's position, independent of the camera.
async function readEmission() {
    const plate=$('observation');
    if(!plate.getAttribute('src'))plate.src=platePath;
    try {
        await plate.decode();
        const emission=new THREE.Texture(plate);
        emission.generateMipmaps=casa;
        emission.minFilter=casa?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;
        emission.magFilter=THREE.LinearFilter;
        emission.needsUpdate=true;
        return emission;
    } catch {return null}
}
async function buildVolume(mesh,low) {
    const size=low?224:320, layers=low?128:176;
    const emission=await readEmission();
    if(!emission)return null;
    const xyz=casa?mesh.slice():mesh.geometry.attributes.position.clone().applyMatrix4(mesh.matrixWorld).array;
    const indices=casa?new Uint8Array():mesh.geometry.index.array.slice();
    const worker=new Worker('nebula-volume.js?v=2026122120');
    const {density,detail}=await new Promise((resolve,reject)=>{
        worker.onmessage=e=>resolve(e.data);
        worker.onerror=e=>reject(Error(e.message));
        worker.postMessage({...view,casa,xyz,indices,size,layers},[xyz.buffer,indices.buffer]);
    }).finally(()=>worker.terminate());
    const volume=new THREE.DataTexture3D(density,size,size,layers);
    volume.format=THREE.RedFormat;
    volume.magFilter=volume.minFilter=THREE.LinearFilter;
    volume.unpackAlignment=1;
    volume.needsUpdate=true;
    const noise=new THREE.DataTexture3D(detail,64,64,64);
    noise.format=THREE.RGBAFormat;
    noise.wrapS=noise.wrapT=noise.wrapR=THREE.RepeatWrapping;
    noise.magFilter=noise.minFilter=THREE.LinearFilter;
    noise.needsUpdate=true;
    const {naturalWidth:w,naturalHeight:h}=emission.image;
    const uniforms={
        detail:{value:noise}, volume:{value:volume}, emission:{value:emission},
        plateLevel:{value:0},
        // Depth relief is deliberately zero at the registered observation
        // angle. It only becomes visible after the camera leaves that view,
        // where the extra structure is an explicitly labelled reconstruction.
        depthCue:{value:0},
        steps:{value:layers}, layers:{value:layers}, alignment:{value:1},
        plateUV:{value:new THREE.Vector4(registration.x/w,1-registration.y/h,registration.scale/w,registration.scale/h)},
        viewSize:{value:new THREE.Vector4(view.eye,view.span,view.offset,view.halfZ)}
    };
    const material=new THREE.ShaderMaterial({
        defines:casa?{CAS_A:1}:{},
        side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,uniforms,
        vertexShader:`
            varying vec3 surface;
            void main(){
                surface=(modelMatrix*vec4(position,1.)).xyz;
                gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
            }`,
        fragmentShader:`
            precision highp sampler3D;
            varying vec3 surface;
            uniform sampler3D volume,detail;
            uniform sampler2D emission;
            uniform vec4 viewSize,plateUV;
            uniform float steps,layers,alignment,plateLevel,depthCue;
            void main(){
                vec3 eye=cameraPosition;
                vec3 dir=normalize(surface-eye);
                vec3 lower=vec3(-250.,-210.,-viewSize.w);
                vec3 upper=vec3(250.,295.,viewSize.w);
                vec3 t1=(lower-eye)/dir,t2=(upper-eye)/dir;
                vec3 nearT=min(t1,t2),farT=max(t1,t2);
                float start=max(.1,max(nearT.x,max(nearT.y,nearT.z)));
                float end=min(farT.x,min(farT.y,farT.z));
                float dt=(end-start)/steps;
                vec3 hash=fract(gl_FragCoord.xyx*.1031);
                hash+=dot(hash,hash.yzx+33.33);
                float grain=fract((hash.x+hash.y)*hash.z);
                vec3 d=dir*dt;
                float zScale=layers/(2.*viewSize.w);
                // In the reference direction use the centres of the depth
                // samples. Jitter suppresses banding on oblique traversals.
                vec3 pos=eye+dir*start+d*mix(.5,grain,(1.-alignment)*.53);
                float warp=mix(3.9,0.,alignment);
                vec3 spectrum=vec3(0.);
                vec3 axis=normalize(vec3(.547,.583,-.601));
                float column=0.;
                // Weight the luminous near folds against the diffuse
                // background only in reconstructed views. Integrate in
                // world units so the moving sample budget does not change
                // brightness or apparent depth.
                float cellLength=dt*zScale;
                for(int i=0;i<200;i++){
                    if(float(i)>=steps)break;
                    vec4 fine=vec4(0.);
                    if(alignment<.9999)fine=texture(detail,pos*.024)-.5;
                    #ifdef CAS_A
                    vec3 q=pos+fine.xyz*warp*.52;
                    #else
                    vec3 q=pos+fine.xyz*warp;
                    #endif
                    vec2 onRay=q.xy/(1.-q.z/viewSize.x);
                    vec3 tex=vec3((onRay-vec2(0.,viewSize.z))/viewSize.y,q.z/(2.*viewSize.w))+.5;
                    float w=texture(volume,tex).r;
                    if(w<=0.){pos+=d;continue;}
                    float mass=w*cellLength;
                    float front=1./(1.+.56*(column+.5*mass));
                    column+=mass;
                    w*=mix(1.,.35+.81*front,depthCue);
                    vec2 uv=plateUV.xy+onRay*plateUV.zw;
                    #ifndef CAS_A
                    vec3 rgb=texture(emission,uv).rgb;
                    if(depthCue>0.){
                        // Follow the reconstructed flow around the axis.
                        // Compress variation along the jet and along the
                        // disk tangent. The noise is anchored in 3D.
                        float axial=dot(axis,pos);
                        vec3 ortho=pos-axis*axial;
                        float radius=length(ortho);
                        float jet=1.-smoothstep(10.,32.,radius);
                        float disk=1.-smoothstep(8.,35.,abs(axial));
                        vec3 threadPos=pos-.80*jet*axial*axis;
                        threadPos=mix(threadPos,vec3(radius*.84,axial*1.4,ortho.x*.22),
                                      disk*(1.-jet));
                        vec4 fibers=texture(detail,threadPos*.032+fine.xyz*.08)-.5;
                        float edge=abs(fibers.x+.32*fine.g+.20*fibers.w);
                        float curl=1./(1.+edge*edge*340.);
                        w*=mix(1.,.72+1.21*curl+.87*fibers.z,depthCue*(.29+.46*max(jet,disk)));
                    }
                    #else
                        vec3 rgb=textureLod(emission,uv,plateLevel*alignment).rgb;
                        vec2 edge=min(uv,1.-uv);
                        float margin=min(edge.x,edge.y);
                        // Outside the frame the sampler would repeat the last
                        // pixel. Fade the field stars when leaving the front.
                        float vignette=smoothstep(0.,.055,margin);
                        vignette*=1.-smoothstep(.415,.545,length((uv-.5)*vec2(1.18,1.)));
                        rgb*=vignette;
                        if(alignment<.9999&&w>0.){
                            // Resolve thin, irregular strands on the shell in
                            // object space, so they persist during a flyby.
                            // Filaments stay coherent along folds in the shell.
                            // Broad emission is kept separate from the fine
                            // structure actually resolved in the composite.
                            vec4 threads=texture(detail,pos*.052+fine.xyz*.21)-.5;
                            float crest=abs(fine.r+threads.g*.30+.18*fine.b);
                            float strand=.31+3.96/(1.+crest*crest*510.);
                            float knot=clamp(.71+threads.a*1.86+fine.b*1.34,0.,1.85);
                            float ridge=abs(length(pos)-106.+fine.b*19.+threads.r*4.);
                            float shell=1./(1.+ridge*ridge*.24);
                            w*=mix(.19+strand*knot+.73*shell,1.,alignment);
                            vec3 coarse=textureLod(emission,uv,2.15).rgb*vignette;
                            vec3 residual=rgb-coarse;
                            rgb+=depthCue*clamp(.68*residual,-.37*rgb,.27*rgb);
                        }
                    #endif
                    float contrast=max(0.,1.+fine.a*(1.-alignment)*2.25);
                    spectrum+=w*contrast*rgb;
                    pos+=d;
                }
                spectrum*=dt*zScale*mix(1.,abs(dir.z),alignment);
                #ifdef CAS_A
                vec3 lit=max(spectrum-.044,0.)*.99;
                lit=mix(vec3(dot(lit,vec3(.27,.54,.19))),lit,1.21);
                vec3 peak=max(lit-.56,0.);
                lit=min(lit,vec3(.56))+peak/(1.+peak*2.28);
                gl_FragColor=vec4(mix(lit,spectrum,alignment),1.);
                #else
                float energy=dot(spectrum,vec3(.23,.51,.26));
                float exposure=mix(.50,1.0,alignment);
                // Equatorial wisps. Evaluate the thin layers at the actual
                // ray-plane intersection so they survive a close fly-through.
                float face=dot(dir,axis);
                float sheet=0.;
                if(abs(face)>.035){
                    float center=-dot(eye,axis)/face;
                    if(center>0. && center<end){
                        vec3 at=eye+dir*center;
                        float radius=length(at);
                        if(radius<80.){
                            vec4 folds=texture(detail,at*.019)-.5;
                            vec4 streaks=texture(detail,at*.045+folds.xyz*.15)-.5;
                            float bend=folds.g*2.8+streaks.a*.9;
                            float r=radius+bend;
                            float knots=clamp(.38+folds.a*.97+streaks.g*1.2,0.,1.);
                            float fil=1./(1.+pow(abs(r-15.2+streaks.r*.72)*1.95,2.))+
                                .67/(1.+pow(abs(r-23.7+folds.b*6.)*1.45,2.))+
                                .54/(1.+pow(abs(r-37.1-folds.r*8.)*1.21,2.))+
                                .51/(1.+pow(abs(r-54.+folds.a*10.)*1.5,2.));
                            // Suppress razor-thin rings against the diffuse wind.
                            sheet=fil*knots*smoothstep(.035,.2,abs(face))*(1.08+folds.r*.58);
                        }
                    }
                }

                float l=max(0.,energy*exposure+sheet*mix(.365,.064,alignment)-.004);
                l=min(l,.62)+.39*(1.-exp(-max(0.,l-.62)*2.7));
                vec3 color=vec3(.937*smoothstep(.38,1.02,l), .23*l+.77*smoothstep(.03,1.04,l),1.-exp(-4.3*pow(l,1.28)));
                // Dense regions may overlap on an oblique ray. Retain
                // highlight detail while leaving the reference RGB intact.
                vec3 peak=max(spectrum-.68,0.);
                spectrum=min(spectrum,vec3(.68))+peak/(1.+peak*2.6*(1.-alignment));
                gl_FragColor=vec4(mix(color,spectrum,alignment),1.);
                #endif
            }`
    });
    const gas=new THREE.Mesh(new THREE.BoxGeometry(500,505,view.halfZ*2),material);
    gas.position.y=42.5;
    scene.add(gas);
    return uniforms;
}

function buildParticles(mesh,low,random){
    const geometry=sampleSurface(mesh,low?68000:142000,random);
    const uniforms={scale:{value:1},gain:{value:low?2.1:1.1}};
    const gas=new THREE.Points(geometry,new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms,
        blending:THREE.CustomBlending,blendSrc:THREE.OneMinusDstColorFactor,blendDst:THREE.OneFactor,
        vertexShader:`
            attribute vec3 cloud;
            uniform float scale;
            uniform float gain;
            varying vec3 glow;
            varying vec2 stretch;
            void main(){
                vec4 pos=modelViewMatrix*vec4(position,1.);
                gl_Position=projectionMatrix*pos;
                float px=scale*cloud.x/max(-pos.z,0.1);
                // Keep fine detail when flying through the surface. Stretch along
                // the projected tangent and limit overdraw near the eye.
                float fine=1.-smoothstep(1.4,3.6,cloud.x);
                gl_PointSize=clamp(px,1.45,mix(28.,5.,fine));
                float fog=smoothstep(0.0,14.0,-pos.z);
                vec3 n=normalMatrix*normal;
                float rim=1.-abs(dot(n,normalize(pos.xyz)));
                stretch=n.xy*(.4+rim*1.5)*smoothstep(1.8,10.,px);
                float energy=cloud.y*gain*fog*(.79+1.94*rim*rim);
                energy*=1.+fine*smoothstep(6.,22.,px)*1.6;
                float strength=cloud.x>6.8 ? .019 : cloud.x>2.0 ? .031 : .093;
                vec3 color=mix(vec3(.065,.34,1.),vec3(.64,.83,1.),cloud.z*cloud.z*cloud.z);
                glow=color*energy*strength*min(1.,px*px/2.56);
            }`,
        fragmentShader:`
            varying vec3 glow;
            varying vec2 stretch;
            void main(){
                vec2 d=gl_PointCoord-.5;
                float depth=dot(d,stretch);
                float k=max(0.,1.-4.*(dot(d,d)+depth*depth));
                gl_FragColor=vec4(glow*k*k*k,1.);
            }`
    }));
    scene.add(gas);
    return uniforms;
}
// WebGL 1 or failed photo. Keep every measured cell in view with a
// simplified warm/cool palette and no dependencies on the source plate.
function buildShellPoints(samples){
    const positions=new Float32Array(samples.length/4*3);
    const weights=new Float32Array(samples.length/4);
    for(let i=0,j=0;i<samples.length;i+=4){
        for(let k=0;k<3;k++)positions[j++]=(samples[i+k]-127.5)*view.spacing;
        weights[i/4]=samples[i+3]/96;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('weight',new THREE.BufferAttribute(weights,1));
    const uniforms={scale:{value:1}};
    const material=new THREE.ShaderMaterial({
        uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        vertexShader:`
            attribute float weight;
            uniform float scale;
            varying vec3 light;
            void main(){
                vec4 mv=modelViewMatrix*vec4(position,1.);
                gl_Position=projectionMatrix*mv;
                gl_PointSize=clamp(scale*4.9/max(1.,-mv.z),1.5,42.);
                float edge=smoothstep(78.,115.,length(position));
                light=mix(vec3(1.,.55,.26),vec3(.18,.46,1.),edge)*(.065+weight*.32);
            }`,
        fragmentShader:`varying vec3 light;
            void main(){
                vec2 r=gl_PointCoord-.5;
                gl_FragColor=vec4(light*exp(-dot(r,r)*19.),1.);
            }`
    });
    scene.add(new THREE.Points(geometry,material));
    return uniforms;
}

async function buildNebula(model,low) {
    let seed=1952;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    let mesh=model;
    if(!casa){
        model.updateMatrixWorld(true);
        model.traverse(obj=>{if(obj.isMesh)mesh=obj});
    }
    let uniforms;
    if(renderer.capabilities.isWebGL2){
        try{uniforms=await buildVolume(mesh,low)}catch(err){console.warn(err)}
    }
    if(!uniforms) {
        if(!casa)view.eye=350;
        camera.position.copy(pose('overview')[0]);
        controls.update();
        uniforms=casa?buildShellPoints(mesh):buildParticles(mesh,low,random);
    }
    body.dataset.render=uniforms.steps?'volume':'surface';
    if(uniforms.steps)renderer.setClearColor(0x000000);
    const extras={value:1};
    uniforms.extras=extras;
    if(!casa) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        // In the reference view the plate already contains the pulsar. Fade in
        // its enlarged, non-flashing marker only after leaving that viewpoint.
        const core=new THREE.Sprite(new THREE.ShaderMaterial({
            uniforms:{extras},
            transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
            vertexShader:`varying vec2 v;
                void main(){v=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
                    float size=clamp(-p.z*.22,3.,26.);
                    p.xy+=position.xy*size;gl_Position=projectionMatrix*p;}`,
            fragmentShader:`varying vec2 v; uniform float extras;
                void main(){float r=length(v)*2.;
                    vec3 c=vec3(.27,.68,1.)*(1.05*exp(-4.*r)+1.55*exp(-19.*r));
                    c+=vec3(.24,.52,.94)*exp(-abs(v.x*v.y)*1900.)*exp(-r*5.);
                    c+=vec3(1.)*(1.-smoothstep(.024,.076,r));
                    gl_FragColor=vec4(c*(1.-smoothstep(.77,1.,r))*extras,1.);}`
        }));
        scene.add(core);
    }
    const background=new THREE.BufferGeometry();
    const pts=[],stars=[];
    for(let i=0;i<4800;i++){
        const z=random()*2-1, ang=random()*Math.PI*2, r=Math.sqrt(1-z*z);
        pts.push(2400*r*Math.cos(ang),2400*r*Math.sin(ang),2400*z);
        const flux=.07+.93*Math.pow(random(),6);
        stars.push(flux);
    }
    background.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    background.setAttribute('star',new THREE.Float32BufferAttribute(stars,1));
    const dpr={value:renderer.getPixelRatio()};
    skyDprUniform=dpr;
    const sky=new THREE.Points(background,new THREE.ShaderMaterial({
        depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
        uniforms:{dpr,extras},
        vertexShader:`attribute float star; varying float v; uniform float dpr;
            void main(){v=star;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
                gl_PointSize=dpr*(1.8+star*3.);}`,
        fragmentShader:`varying float v; uniform float extras;
            void main(){float k=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(.74,.86,1.)*v*k*k*extras,1.);}`
    }));
    scene.add(sky);
    return uniforms;
}

let camera,renderer,controls,scene,cloud,transition,path,look,spin=false,flightT=0,queued=false,previous=0;
let updatingCamera=false, pendingFrame=0, settling=0, interacting=false, animating=false;
let lowDevice=false, skyDprUniform=null;
let motionQuality=1, fastFrames=0, slowFrames=0;
let deepTrailRead=false;
const clamp=(value,lo,hi)=>Math.min(hi,Math.max(lo,value));
const vectorData=value=>value&&Number.isFinite(value.x)&&Number.isFinite(value.y)&&Number.isFinite(value.z)
    ?[value.x,value.y,value.z]:null;
const validVector=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite)
    ?new THREE.Vector3(...value):null;
function trailData(){
    if(!camera||!controls||body.dataset.scene!=='ready')return null;
    return {
        id:viewerId,
        data:{
            stop,photo,flight:body.dataset.flight==='running'?'paused':body.dataset.flight,
            flightT:clamp(Number(flightT)||0,0,1),camera:vectorData(camera.position),target:vectorData(controls.target),
            flightStart:vectorData(path?.points?.[0]),flightLookStart:vectorData(look?.points?.[0]),
            plate:{scale:plateView.scale,x:plateView.x,y:plateView.y}
        }
    };
}
window.DeepTrail?.watch?.(trailData);
function setRenderPixelRatio(next) {
    if(Math.abs(renderer.getPixelRatio()-next)<=.001)return;
    renderer.setPixelRatio(next);
    // Point-size and surface-particle uniforms use drawing-buffer pixels.
    // Keep them in step when the adaptive budget changes the DPR.
    if(skyDprUniform)skyDprUniform.value=renderer.getPixelRatio();
    if(cloud?.scale)cloud.scale.value=renderer.domElement.height*.5*camera.projectionMatrix.elements[5];
}
function adjustSampling(moving,dt) {
    if(moving && animating){
        slowFrames=dt>.067 ? slowFrames+1 : 0;
        fastFrames=dt<.029 ? fastFrames+1 : 0;
        if(slowFrames>=3){motionQuality=Math.max(0,motionQuality-1);slowFrames=0}
        if(fastFrames>=14){motionQuality=Math.min(3,motionQuality+1);fastFrames=0}
    } else {
        fastFrames=slowFrames=0;
    }
    animating=moving;
    const budget=moving?[380,560,760,960][motionQuality]:1390;
    const cap=moving?(lowDevice?1.15:1.23):1.65;
    const ratio=Math.min(devicePixelRatio,cap,budget/Math.sqrt(innerWidth*innerHeight));
    setRenderPixelRatio(ratio);
    cloud.steps.value=moving?[58,78,94,116][motionQuality]:cloud.layers.value;
    // Move from the measured line of sight into the illustrative view as
    // the observer leaves the reference position. The field remains 3D.
    const {x,y,z}=camera.position;
    const separation=Math.hypot(x,y,z-view.eye)/view.eye;
    cloud.alignment.value=1-THREE.MathUtils.smoothstep(separation,0,.73);
    // Fade the depth-only lighting in slowly. The first few degrees of
    // rotation still read as the registered observation, while a true
    // interior view gains enough front-to-back separation to reveal the
    // inferred filaments.
    if(cloud.depthCue) cloud.depthCue.value=THREE.MathUtils.smoothstep(separation,.08,.58);
    cloud.extras.value=THREE.MathUtils.smoothstep(separation,0,.45);
    if(casa)cloud.extras.value=.27+.73*cloud.extras.value;
}
function interaction(){
    interacting=true;
    clearTimeout(settling);
    settling=setTimeout(()=>{interacting=false;redraw()},160);
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let arrivalCancelled=!arrivalRequested||arrivalPositioned;
let arrivalStarted=false,arrivalFinished=false,arrivalTimer=0;
const inFrame=window.parent!==window;
const arrivalInputTypes=['pointerdown','wheel','touchstart','keydown','click'];
function finishArrivalWatch(){
    if(arrivalFinished)return;
    arrivalFinished=true;
    clearTimeout(arrivalTimer);arrivalTimer=0;
    for(const type of arrivalInputTypes)document.removeEventListener(type,cancelArrivalInput,true);
}
function cancelArrivalInput(){
    if(!arrivalRequested||arrivalCancelled||arrivalFinished)return;
    arrivalCancelled=true;
    finishArrivalWatch();
    if(transition?.arrival){
        transition=null;
        manual();
        redraw();
    }
}
if(arrivalRequested&&!arrivalPositioned){
    for(const type of arrivalInputTypes)document.addEventListener(type,cancelArrivalInput,{capture:true,passive:true});
}
function arrivalAllowed(){
    return arrivalRequested&&!arrivalPositioned&&!arrivalCancelled&&!arrivalStarted&&!document.hidden;
}
function markArrival(value){
    if(body.dataset.arrival==='pending')body.dataset.arrival=value;
}
function holdArrivalFrame(now){
    if(!transition?.arrival)return false;
    const held=inFrame&&window.frameElement?.hasAttribute('data-hold-arrival');
    if(held){
        transition.holdSince??=now;
        if(now-transition.holdSince<=1250)return true;
    }
    if(transition.holdSince){
        if('elapsed' in transition)transition.elapsed=0;
        else transition.start=now;
        transition.holdSince=0;
    }
    return false;
}
function pose(id) {
    const views=casa?{
        overview:[vec(0,0,view.eye),vec()],
        shell:[vec(195,88,252),vec(-9,3,6)],
        interior:[vec(-14,13,4),vec(23,7,-98)],
        plume:[vec(-107,18,212),vec(-87,35,0)]
    }:{
        overview:[vec(0,0,view.eye),vec()],
        pulsar:[vec(10,7,139),vec()],
        ring:[vec(198,229,-185),vec(-5,0,1)],
        jet:[vec(-128,109,103),vec(11,37,-39)]
    };
    return views[id];
}
function setSpin(active) {
    spin=active;
    $('spin').setAttribute('aria-pressed',String(active));
    redraw();
}
function flightState(state) {
    body.dataset.flight=state;
    if(state!=='running')runtime?.pause();
    $('track').hidden=state==='idle';
    renderLabels();
}
function manual() {
    transition=null;
    setSpin(false);
    if(body.dataset.flight!=='idle') flightState('idle');
}
function go(id) {
    manual();
    stop=id;
    renderLabels();
    const [to,target]=pose(id);
    const old=camera.position.clone().sub(controls.target),next=to.clone().sub(target);
    previous=performance.now();
    transition={elapsed:0,aim:controls.target.clone(),target,initial:old.length(),end:next.length(),
        direction:old.normalize(),rotation:new THREE.Quaternion().setFromUnitVectors(old,next.normalize())};
    redraw();
}
function createFlightPath(start=camera.position.clone(),startLook=controls.target.clone()){
    const points=casa
        ?[start.clone(),vec(48,-24,165),vec(37,-37,93),vec(12,-30,41),vec(-14,13,4),vec(-65,26,-51),vec(-169,56,14),vec(-107,18,212)]
        :[start.clone(),vec(67,-35,148),vec(36,-20,62),vec(16,-7,25),vec(8,5,6),vec(4,13,-9),vec(-19,38,-43),vec(-35,81,-94),vec(-43,130,-160)];
    const looks=casa
        ?[startLook.clone(),vec(-12,-9,18),vec(-28,23,-21),vec(-61,35,-42),vec(-96,32,-64),vec(-146,42,-18),vec(-129,29,42),vec(-87,35,0)]
        :[startLook.clone(),vec(-7,-2,2),vec(-6,-2,1),vec(0,0,0),vec(0,0,0),vec(1,0,0),vec(26,35,-34),vec(41,72,-71),vec(32,52,-59)];
    path=new THREE.CatmullRomCurve3(points);look=new THREE.CatmullRomCurve3(looks);
}
function fly() {
    if(body.dataset.flight==='running'){flightState('paused');redraw();return}
    setSpin(false);
    transition=null;
    if(body.dataset.flight!=='paused'){
        flightT=0;
        createFlightPath();
        $('track').firstElementChild.style.transform='scaleX(0)';
    }
    previous=performance.now();
    flightState('running');
    redraw();
}
function beginArrival(){
    if(!arrivalAllowed()||body.dataset.scene!=='ready'||!camera||!controls)return;
    arrivalStarted=true;
    const [eye,target]=pose('overview');
    if(reduce.matches){
        // The explicit request still opens the 3-D model; only the dolly is
        // removed for users who asked for reduced motion.
        manual();
        stop='overview';
        camera.position.copy(eye);
        controls.target.copy(target);
        controls.update();
        renderLabels();redraw();
        finishArrivalWatch();
        return;
    }
    manual();
    const start=eye.clone().sub(target);
    const portrait=innerHeight>innerWidth;
    start.multiplyScalar(portrait?1.18:1.28);
    start.applyAxisAngle(new THREE.Vector3(0,1,0),portrait?.085:.13);
    start.applyAxisAngle(new THREE.Vector3(1,0,0),portrait?-.025:-.045);
    camera.position.copy(target).add(start);
    controls.target.copy(target);
    controls.update();
    stop='overview';
    renderLabels();
    go('overview');
    if(transition){transition.arrival=true;transition.duration=1.6}
}
function requestArrival(){
    if(!arrivalAllowed()||body.dataset.scene!=='ready')return;
    clearTimeout(arrivalTimer);
    arrivalTimer=setTimeout(()=>{
        arrivalTimer=0;
        beginArrival();
    },inFrame?200:0);
}
function zoom(factor) {
    manual();
    const offset=camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance));
    camera.position.copy(controls.target).add(offset);
    controls.update();
    redraw();
}
function redraw() {
    if(queued || photo || document.hidden || body.dataset.scene!=='ready')return;
    queued=true;
    pendingFrame=requestAnimationFrame(frame);
}
function frame(now) {
    queued=false;
    if(photo || document.hidden || body.dataset.scene!=='ready'){runtime?.pause();return}
    const dt=Math.max(0,Math.min(.65,(now-previous)/1000||.016));
    previous=now;
    const holdingArrival=holdArrivalFrame(now);
    if(transition&&!holdingArrival){
        const t=transition;
        t.elapsed+=dt;
        const u=reduce.matches?1:THREE.MathUtils.smoothstep(t.elapsed,0,t.duration||1.15);
        controls.target.lerpVectors(t.aim,t.target,u);
        camera.position.copy(t.direction).applyQuaternion(new THREE.Quaternion().slerp(t.rotation,u))
            .multiplyScalar(t.initial*Math.pow(t.end/t.initial,u)).add(controls.target);
        if(u===1){
            const wasArrival=t.arrival;
            transition=null;
            if(wasArrival)finishArrivalWatch();
        }
    }else if(body.dataset.flight==='running'){
        flightT=Math.min(1,flightT+dt/19);
        camera.position.copy(path.getPoint(flightT));
        controls.target.copy(look.getPoint(flightT));
        $('track').firstElementChild.style.transform='scaleX('+flightT+')';
        if(flightT===1){stop=casa?'plume':'jet';flightState('idle')}
    }else if(spin){
        camera.position.sub(controls.target).applyAxisAngle(camera.up,Math.min(.1,dt)*.15).add(controls.target);
    }
    updatingCamera=true;
    controls.update();
    updatingCamera=false;
    const moving=!!transition||spin||body.dataset.flight==='running';
    if(cloud.steps)adjustSampling(moving||interacting,dt);
    renderer.render(scene,camera);
    markArrival('ready');
    if(window.frameElement?.hasAttribute('data-deep-host')){
        const edge=!photo&&camera.position.distanceTo(controls.target)>=Math.min(view.eye*1.38,controls.maxDistance-.1)?'1':'0';
        if(document.body.dataset.outer!==edge)document.body.dataset.outer=edge;
    }
    if(moving){runtime?.frame(now);redraw()}
    else runtime?.pause();
}
function resize() {
    if(!renderer||!cloud||body.dataset.scene!=='ready')return;
    const w=innerWidth,h=innerHeight;
    renderer.setSize(w,h,false);
    const portrait=w<=780&&w<=h;
    const top=portrait?document.querySelector('.identity').getBoundingClientRect().bottom+4:56;
    const bottom=portrait?$('dock').getBoundingClientRect().top-8:h-8;
    let span=Math.min(w,Math.max(h*.28,bottom-top));
    let cx=portrait?w*.519:w*(w<1000 ? .57 : .56);
    let cy=portrait?(top+bottom)*.5+span*.077:h*.545;
    if(casa){
        span*=portrait?1.04:1.06;
        cx=portrait?w*.5:w*.57;
        cy=portrait?(top+bottom)*.5:h*.475;
    }
    // Match the original plate to the overview, including the offset of
    // the pulsar in the Chandra frame. The photo never follows the 3D camera.
    if(cloud.steps) {
        const img=$('observation');
        const lens=2*view.eye*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*registration.scale;
        // CSS images are rasterized on device pixel boundaries. Match those
        // bounds in the camera projection as subpixel offsets lose fine wisps.
        const snap=n=>Math.round(n*devicePixelRatio)/devicePixelRatio;
        const pixel=snap(img.naturalWidth*span/lens)/img.naturalWidth;
        const left=snap(cx-registration.x*pixel), top=snap(cy-registration.y*pixel);
        img.style.width=(img.naturalWidth*pixel)+'px';
        const plateHeight=snap(img.naturalHeight*pixel);
        img.style.height=plateHeight+'px';
        // Match the independently rasterized vertical dimension. At half
        // size and below the browser samples a lower resolution image.
        cloud.plateUV.value.y=1-registration.y*pixel/plateHeight;
        cloud.plateUV.value.w=registration.scale*pixel/plateHeight;
        cloud.plateLevel.value=Math.max(0,Math.floor(-Math.log2(pixel*devicePixelRatio)));
        img.style.left=left+'px';
        img.style.top=top+'px';
        cx=left+registration.x*pixel;
        cy=top+registration.y*pixel;
        span=pixel*lens;
    }
    if(photo){
        plateView.originX=cx;plateView.originY=cy;
        movePlate();
        return;
    }
    camera.aspect=w/h;
    camera.zoom=span/h;
    camera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h);
    if(cloud.scale)cloud.scale.value=renderer.domElement.height*.5*camera.projectionMatrix.elements[5];
    redraw();
}
function status(state) {
    body.dataset.scene=state;
    $('waiting').hidden=state==='ready';
    $('retry').hidden=state!=='error';
    if(state==='error')markArrival('fallback');
    renderLabels();
}
// Inspect the registered photograph independently of OrbitControls. At 1x
// leave the original CSS pixel alignment untouched for direct comparison.
const plateView={scale:1,x:0,y:0,originX:0,originY:0};
const touches=new Map();
const viewport=$('photo-view'), plate=$('observation');
plate.draggable=false;
function movePlate(factor=1,x=plateView.originX,y=plateView.originY,dx=0,dy=0){
    const v=plateView;
    const next=Math.max(1,Math.min(6,v.scale*factor));
    const ratio=next/v.scale;
    v.scale=next;
    if(next===1){
        v.x=v.y=0;
        plate.style.transform='';
        viewport.classList.remove('magnified');
        return;
    }
    // Keep the point under the cursor/fingers stationary on zoom. Permit
    // panning until a plate edge reaches the centre, never beyond it.
    const left=plate.offsetLeft,top=plate.offsetTop;
    const bound=(n,start,size,centre)=>Math.max(centre-start-size*next,Math.min(centre-start,n));
    v.x=bound(v.x*ratio+(x-left)*(1-ratio)+dx,left,plate.offsetWidth,innerWidth*.5);
    v.y=bound(v.y*ratio+(y-top)*(1-ratio)+dy,top,plate.offsetHeight,innerHeight*.5);
    viewport.classList.add('magnified');
    plate.style.transform='translate('+v.x+'px,'+v.y+'px) scale('+next+')';
}
viewport.addEventListener('wheel',e=>{
    e.preventDefault();
    movePlate(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.0024),e.clientX,e.clientY);
},{passive:false});
viewport.ondblclick=e=>{
    if(!e.target.closest('a'))movePlate(plateView.scale===1?2.5:0,e.clientX,e.clientY);
};
viewport.onpointerdown=e=>{
    if(e.button!==0||touches.size>=2||e.target.closest('a'))return;
    viewport.setPointerCapture(e.pointerId);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
};
viewport.onpointermove=e=>{
    const point=touches.get(e.pointerId);
    if(!point)return;
    const dx=e.clientX-point.x,dy=e.clientY-point.y;
    if(touches.size===2){
        const other=[...touches.values()].find(p=>p!==point);
        const distance=(x,y)=>Math.max(1,Math.hypot(x-other.x,y-other.y));
        movePlate(distance(e.clientX,e.clientY)/distance(point.x,point.y),
            (point.x+other.x)/2,(point.y+other.y)/2,dx/2,dy/2);
    }else movePlate(1,point.x,point.y,dx,dy);
    point.x=e.clientX;point.y=e.clientY;
};
viewport.onlostpointercapture=viewport.onpointerup=viewport.onpointercancel=e=>touches.delete(e.pointerId);
// A fast swipe on the photograph can suppress Chrome's next synthetic
// click, even though the following button receives a full touch sequence.
// Handle a single deliberate tap once. Leave keyboard and mouse clicks alone.
for(const button of [$('plus'),$('minus'),$('reset'),$('photo-toggle')]){
    let tap;
    button.addEventListener('touchstart',e=>{
        tap=photo&&e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    button.addEventListener('touchcancel',()=>{tap=null});
    button.addEventListener('touchend',e=>{
        const start=tap;
        tap=null;
        if(!start||!photo||!e.cancelable||e.touches.length)return;
        const end=e.changedTouches[0];
        if(start.identifier!==end.identifier||Math.hypot(end.clientX-start.clientX,end.clientY-start.clientY)>10)return;
        if(!button.contains(document.elementFromPoint(end.clientX,end.clientY)))return;
        e.preventDefault();
        button.click();
    },{passive:false});
}
function showPhoto(enabled) {
    touches.clear();
    photo=enabled;body.dataset.photo=String(enabled);
    $('photo-view').hidden=!enabled;
    $('space').setAttribute('aria-hidden',String(enabled));
    $('space').tabIndex=enabled?-1:0;
    if(enabled && body.dataset.flight==='running')flightState('paused');
    resize();
    renderLabels();
}
function restoreTrailOnce(){
    if(deepTrailRead||body.dataset.scene!=='ready'||!camera||!controls)return;
    deepTrailRead=true;
    const saved=window.DeepTrail?.read?.(viewerId);
    if(saved&&arrivalRequested){
        // A resumed camera is a deliberate user state, never a fresh arrival.
        arrivalCancelled=true;
        finishArrivalWatch();
    }
    const data=saved?.data||saved;
    if(!data||typeof data!=='object')return;
    const allowed=casa?['overview','shell','interior','plume']:['overview','pulsar','ring','jet'];
    const nextStop=allowed.includes(data.stop)?data.stop:'overview';
    const eye=validVector(data.camera),target=validVector(data.target);
    if(!eye||!target)return;
    for(const key of ['x','y','z'])target[key]=clamp(target[key],-1e4,1e4);
    const offset=eye.clone().sub(target);
    if(!offset.length()||!Number.isFinite(offset.length()))return;
    offset.setLength(THREE.MathUtils.clamp(offset.length(),controls.minDistance,controls.maxDistance));
    stop=nextStop;
    transition=null;
    camera.position.copy(target).add(offset);
    controls.target.copy(target);
    controls.update();
    spin=false;
    $('spin').setAttribute('aria-pressed','false');
    // Keep only the user-chosen entry point in the trail. The remaining
    // route is deterministic for this model and is rebuilt locally.
    const start=validVector(data.flightStart)||validVector(data.flightPath?.[0]);
    const startLook=validVector(data.flightLookStart)||validVector(data.flightLook?.[0]);
    const canResume=!!start&&!!startLook&&Number.isFinite(Number(data.flightT));
    if(canResume){
        createFlightPath(start,startLook);
        flightT=clamp(Number(data.flightT)||0,0,1);
        flightState(data.flight==='paused'?'paused':'idle');
        $('track').firstElementChild.style.transform='scaleX('+flightT+')';
    }else{path=look=null;flightT=0;flightState('idle')}
    const view=data.plate;
    const plateScale=Number(view?.scale),plateX=Number(view?.x),plateY=Number(view?.y);
    const applyPhoto=()=>{
        if(data.photo!==true)return;
        plateView.scale=Number.isFinite(plateScale)?THREE.MathUtils.clamp(plateScale,1,6):1;
        plateView.x=Number.isFinite(plateX)?THREE.MathUtils.clamp(plateX,-innerWidth*3,innerWidth*3):0;
        plateView.y=Number.isFinite(plateY)?THREE.MathUtils.clamp(plateY,-innerHeight*3,innerHeight*3):0;
        showPhoto(true);
        movePlate();
    };
    if(data.photo===true){
        const image=$('observation');
        if(image.naturalWidth)applyPhoto();
        else{
            image.addEventListener('load',applyPhoto,{once:true});
            if(!image.getAttribute('src'))image.src=platePath;
        }
    }
    resize();redraw();
}
$('photo-toggle').onclick=()=>{
    $('notice').hidden=true;
    if(photo||photoRequested){photoRequested=false;showPhoto(false);return}
    const image=$('observation');
    if(image.naturalWidth){showPhoto(true);return}
    photoRequested=true;
    image.onload=()=>{if(photoRequested)showPhoto(true);photoRequested=false};
    image.onerror=()=>{
        photoRequested=false;
        $('notice').hidden=false;
        setTimeout(()=>$('notice').hidden=true,3900);
    };
    if(!image.getAttribute('src')||image.complete)image.src=platePath;
};
$('sources').onclick=()=>{
    if(body.dataset.flight==='running'){flightState('paused');redraw()}
    $('credits').showModal();
};
$('retry').onclick=()=>location.reload();

document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && (photo || photoRequested) && !$('credits').open){
        photoRequested=false;
        showPhoto(false);
        e.preventDefault();
    }else if(photo&&!document.querySelector('dialog[open]')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
        if(e.key==='+'||e.key==='=')movePlate(1.35);
        else if(e.key==='-')movePlate(1/1.35);
        else if(e.key==='Home')movePlate(0);
        else if(e.key.startsWith('Arrow'))movePlate(1,0,0,
            48*((e.key==='ArrowLeft')-(e.key==='ArrowRight')),
            48*((e.key==='ArrowUp')-(e.key==='ArrowDown')));
        else return;
        e.preventDefault();
    }
});

function init(){
    lowDevice=innerWidth<800||navigator.connection?.saveData||navigator.deviceMemory<=4;
    const low=lowDevice;
    const canvas=$('space');
    renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
    renderer.setClearColor(0x02040b);
    renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.35:1.7));
    scene=new THREE.Scene();
    camera=new THREE.PerspectiveCamera(44,1,.1,4600);
    const [eye,target]=pose('overview');
    camera.position.copy(eye);
    controls=new THREE.OrbitControls(camera,canvas);
    controls.target.copy(target);
    controls.enablePan=false;
    controls.rotateSpeed=.62;
    controls.minDistance=4;
    controls.maxDistance=850;
    controls.update();
    controls.addEventListener('start',()=>{manual();interaction()});
    controls.addEventListener('end',interaction);
    controls.addEventListener('change',()=>{
        if(updatingCamera)return;
        interaction();
        redraw();
    });
    if(casa){
        fetch('models/cassiopeia-a.bin').then(async response=>{
            if(!response.ok)throw Error('Cas A model unavailable');
            const samples=new Uint8Array(await response.arrayBuffer());
            if(samples.length!==694752)throw Error('Incomplete Cas A model');
            cloud=await buildNebula(samples,low);
            status('ready');
            resize();
            restoreTrailOnce();
            requestArrival();
        }).catch(err=>{console.warn(err);status('error')});
    }else{
        const draco=new THREE.DRACOLoader();
        draco.setDecoderPath('vendor/draco/').setWorkerLimit(1);
        const loader=new THREE.GLTFLoader().setDRACOLoader(draco);
        loader.load('models/crab-nebula.glb',async gltf=>{
            try {
                cloud=await buildNebula(gltf.scene,low);
                status('ready');
                resize();
                restoreTrailOnce();
                requestArrival();
            } catch(err){console.warn(err);status('error')}
            finally{draco.dispose()}
        },undefined,()=>{draco.dispose();status('error')});
    }
    document.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>go(b.dataset.stop));
    $('flight').onclick=fly;
    $('spin').onclick=()=>{const next=!spin;manual();setSpin(next)};
    $('reset').onclick=()=>photo?movePlate(0):go('overview');
    $('plus').onclick=()=>photo?movePlate(1/.74):zoom(.74);
    $('minus').onclick=()=>photo?movePlate(.74):zoom(1/.74);
    window.addEventListener('resize',resize);
    if(window.ResizeObserver) {
        const observer=new ResizeObserver(resize);
        observer.observe($('dock'));
        observer.observe(document.querySelector('.identity'));
    }
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden){
            cancelAnimationFrame(pendingFrame);
            queued=false;
            if(body.dataset.flight==='running')flightState('paused');
        }else{
            redraw();
            if(arrivalAllowed())requestArrival();
        }
    });
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status('error')});
    canvas.addEventListener('webglcontextrestored',()=>{if(cloud){status('ready');resize();requestArrival()}});
    document.addEventListener('keydown',e=>{
        if(e.defaultPrevented||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
        if(photo||body.dataset.scene!=='ready')return;
        if(e.key==='Escape')go('overview');
        else if(/^[1-4]$/.test(e.key))go(document.querySelectorAll('[data-stop]')[Number(e.key)-1].dataset.stop);
        else if(e.key==='+'||e.key==='=')zoom(.8);
        else if(e.key==='-')zoom(1.25);
        else if(e.key.startsWith('Arrow')){
            manual();
            const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
            if(e.key==='ArrowUp'||e.key==='ArrowDown')s.phi+=e.key==='ArrowUp'?-.12:.12;
            else s.theta+=e.key==='ArrowLeft'?-.12:.12;
            camera.position.setFromSpherical(s.makeSafe()).add(controls.target);
            controls.update();
        }else return;
        e.preventDefault();
    });
}
try{init()}catch(error){console.warn(error);status('error')}
})();
