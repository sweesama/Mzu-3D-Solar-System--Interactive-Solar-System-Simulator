// Standalone preview. The explorer does not fetch these assets on startup.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const body = document.body;
const words = {
    home: ['Solar System','太阳系','Sistema Solar','Sistema Solar'],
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
    limits: ['Depth is inferred. Blue light, particle density, background stars and flight speed are illustrative. The photo has its own fixed viewing angle.','三维深度来自科学推断。蓝色辉光、粒子疏密、背景星点与穿行速度用于示意。观测图保留望远镜的固定视角。','A profundidade é estimada. Cor azul, densidade de partículas, estrelas de fundo e velocidade são ilustrativas. A imagem tem ângulo fixo.','La profundidad es estimada. El color azul, la densidad de partículas, las estrellas de fondo y la velocidad son ilustrativos. La imagen tiene un ángulo fijo.'],
    help: ['Arrow keys rotate. + and − zoom. 1–4 select views. Esc returns to the overview.','方向键旋转，+ 和 − 缩放，1 至 4 切换位置，Esc 返回全景。','Setas para girar. + e − ajustam o zoom. 1–4 trocam a vista. Esc volta à visão geral.','Flechas para girar. + y − ajustan el zoom. 1–4 cambian la vista. Esc vuelve a la vista general.'],
    loading: ['Loading the 3D model…','正在加载三维模型…','Carregando o modelo 3D…','Cargando el modelo 3D…'],
    error: ['3D view unavailable. Try the X-ray image.','三维视图暂时无法加载，可以切换到观测图。','Vista 3D indisponível. Veja a imagem em raios X.','Vista 3D no disponible. Prueba la imagen en rayos X.'],
    retry: ['Retry','重试','Tentar de novo','Reintentar'],
    photoError: ['Image unavailable. Try again later.','暂时无法加载观测图，请稍后再试。','Imagem indisponível. Tente mais tarde.','Imagen no disponible. Inténtalo más tarde.']
};
let locale = 0, stop = 'overview', photo = false, photoRequested = false;
const t = key => words[key][locale];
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
    locale = ['en','zh','pt','es'].indexOf(lang);
    document.title = t('name') + ' · M1';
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
function buildNebula(model,low) {
    let seed=1952;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    model.updateMatrixWorld(true);
    let mesh;
    model.traverse(obj=>{if(obj.isMesh)mesh=obj});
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
    mesh.geometry.dispose();
    mesh.material.dispose();
    scene.add(gas);
    // The pulsar is a size-exaggerated marker at the model origin. Keep it
    // steady at all refresh rates instead of flashing at the physical rate.
    const core=new THREE.Sprite(new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        vertexShader:`varying vec2 v;
            void main(){v=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
                float size=clamp(-p.z*.32,4.,52.);
                p.xy+=position.xy*size;gl_Position=projectionMatrix*p;}`,
        fragmentShader:`varying vec2 v;
            void main(){float r=length(v)*2.;
                vec3 c=vec3(.27,.68,1.)*(.52*exp(-4.*r)+1.55*exp(-19.*r));
                c+=vec3(.24,.52,.94)*exp(-abs(v.x*v.y)*1900.)*exp(-r*5.);
                c+=vec3(1.)*(1.-smoothstep(.024,.076,r));
                gl_FragColor=vec4(c*(1.-smoothstep(.77,1.,r)),1.);}`
    }));
    scene.add(core);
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
    const sky=new THREE.Points(background,new THREE.ShaderMaterial({
        depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
        uniforms:{dpr:{value:renderer.getPixelRatio()}},
        vertexShader:`attribute float star; varying float v; uniform float dpr;
            void main(){v=star;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
                gl_PointSize=dpr*(1.8+star*3.);}`,
        fragmentShader:`varying float v;
            void main(){float k=max(0.,1.-2.*length(gl_PointCoord-.5));gl_FragColor=vec4(vec3(.74,.86,1.)*v*k*k,1.);}`
    }));
    scene.add(sky);
    return uniforms;
}

let camera,renderer,controls,scene,cloud,transition,path,look,spin=false,flightT=0,queued=false,previous=0;
let pendingFrame=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function pose(id) {
    const views={
        overview:[vec(0,0,350),vec(-6,1,-4)],
        pulsar:[vec(-11,9,59),vec()],
        ring:[vec(133,144,-151),vec(-5,0,1)],
        jet:[vec(-86,93,91),vec(28,53,-57)]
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
function fly() {
    if(body.dataset.flight==='running'){flightState('paused');return}
    setSpin(false);
    transition=null;
    if(body.dataset.flight!=='paused'){
        flightT=0;
        path=new THREE.CatmullRomCurve3([camera.position.clone(),vec(67,-35,148),vec(36,-20,62),vec(16,-7,25),
            vec(8,5,6),vec(4,13,-9),vec(-19,38,-43),vec(-35,81,-94),vec(-43,130,-160)]);
        look=new THREE.CatmullRomCurve3([controls.target.clone(),vec(-7,-2,2),vec(-6,-2,1),vec(0,0,0),
            vec(0,0,0),vec(1,0,0),vec(26,35,-34),vec(41,72,-71),vec(32,52,-59)]);
        $('track').firstElementChild.style.transform='scaleX(0)';
    }
    previous=performance.now();
    flightState('running');
    redraw();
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
    if(photo || document.hidden || body.dataset.scene!=='ready')return;
    const dt=Math.max(0,Math.min(.65,(now-previous)/1000||.016));
    previous=now;
    if(transition){
        const t=transition;
        t.elapsed+=dt;
        const u=reduce.matches?1:THREE.MathUtils.smoothstep(t.elapsed,0,1.15);
        controls.target.lerpVectors(t.aim,t.target,u);
        camera.position.copy(t.direction).applyQuaternion(new THREE.Quaternion().slerp(t.rotation,u))
            .multiplyScalar(t.initial*Math.pow(t.end/t.initial,u)).add(controls.target);
        if(u===1)transition=null;
    }else if(body.dataset.flight==='running'){
        flightT=Math.min(1,flightT+dt/19);
        camera.position.copy(path.getPoint(flightT));
        controls.target.copy(look.getPoint(flightT));
        $('track').firstElementChild.style.transform='scaleX('+flightT+')';
        if(flightT===1){stop='jet';flightState('idle')}
    }else if(spin){
        camera.position.sub(controls.target).applyAxisAngle(camera.up,Math.min(.1,dt)*.15).add(controls.target);
    }
    controls.update();
    renderer.render(scene,camera);
    if(transition||spin||body.dataset.flight==='running')redraw();
}
function resize() {
    if(!renderer||!cloud||photo||body.dataset.scene!=='ready')return;
    const w=innerWidth,h=innerHeight;
    renderer.setSize(w,h,false);
    const portrait=w<=780&&w<=h;
    const top=portrait?document.querySelector('.identity').getBoundingClientRect().bottom+4:56;
    const bottom=portrait?$('dock').getBoundingClientRect().top-8:h-8;
    const span=Math.min(w,Math.max(h*.28,bottom-top));
    const cx=portrait?w*.55:w*(w<1000 ? .57 : .56);
    const cy=portrait?(top+bottom)*.5:h*.47;
    camera.aspect=w/h;
    camera.zoom=span/h;
    camera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h);
    cloud.scale.value=renderer.domElement.height*.5*camera.projectionMatrix.elements[5];
    redraw();
}
function status(state) {
    body.dataset.scene=state;
    $('waiting').hidden=state==='ready';
    $('retry').hidden=state!=='error';
    renderLabels();
}
function showPhoto(enabled) {
    photo=enabled;body.dataset.photo=String(enabled);
    $('photo-view').hidden=!enabled;
    $('space').setAttribute('aria-hidden',String(enabled));
    $('space').tabIndex=enabled?-1:0;
    if(enabled && body.dataset.flight==='running')flightState('paused');
    if(!enabled)resize();
    renderLabels();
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
    image.src='textures/crab3d_xray.jpg';
};
$('sources').onclick=()=>{
    if(body.dataset.flight==='running')flightState('paused');
    $('credits').showModal();
};
$('retry').onclick=()=>location.reload();

function init(){
    const low=innerWidth<800||navigator.connection?.saveData||navigator.deviceMemory<=4;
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
    controls.addEventListener('start',manual);
    controls.addEventListener('change',redraw);
    const draco=new THREE.DRACOLoader();
    draco.setDecoderPath('vendor/draco/').setWorkerLimit(1);
    const loader=new THREE.GLTFLoader().setDRACOLoader(draco);
    loader.load('models/crab-nebula.glb',gltf=>{
        try {
            cloud=buildNebula(gltf.scene,low);
            status('ready');
            resize();
        } catch(err){console.warn(err);status('error')}
        finally{draco.dispose()}
    },undefined,()=>{draco.dispose();status('error')});
    document.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>go(b.dataset.stop));
    $('flight').onclick=fly;
    $('spin').onclick=()=>{const next=!spin;manual();setSpin(next)};
    $('reset').onclick=()=>go('overview');
    $('plus').onclick=()=>zoom(.74);
    $('minus').onclick=()=>zoom(1/.74);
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
        }else redraw();
    });
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status('error')});
    canvas.addEventListener('webglcontextrestored',()=>{if(cloud){status('ready');resize()}});
    document.addEventListener('keydown',e=>{
        if(document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
        if(e.key==='Escape'&&photo){showPhoto(false);return}
        if(photo||body.dataset.scene!=='ready')return;
        if(e.key==='Escape')go('overview');
        else if(/^[1-4]$/.test(e.key))go(['overview','pulsar','ring','jet'][Number(e.key)-1]);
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
