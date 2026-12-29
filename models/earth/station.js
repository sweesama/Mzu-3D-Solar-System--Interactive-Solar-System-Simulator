import {readDetail} from './fields.js?v=2026122904';
import {orbitalCamera} from './lens.js?v=2026122913';
import {label as t} from './labels.js?v=2026122716';
import {radiusKm} from './optics.js?v=2026122904';

const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
const rad = Math.PI/180;
const wrap = x => x < 0 || x > 360 ? ((x%360)+360)%360 : x;

// Look toward a dark, populated part of the Earth in the scene as it was
// paused. Picking the camera never changes Earth's spin or moves the lights.
function nightSide(T, sun) {
    const sites = [[119,32],[138,36],[78,25],[10,49],[-76,40],[-97,31],[-48,-22],[31,30],[106,14]];
    const east = new T.Vector3().crossVectors(sun,new T.Vector3(0,1,0)).normalize();
    const normal = new T.Vector3().crossVectors(sun,east);
    const n = new T.Vector3();
    let best = Infinity, view;
    for (const [lon, lat] of sites) {
        n.set(Math.cos(lon*rad)*Math.cos(lat*rad),Math.sin(lat*rad),-Math.sin(lon*rad)*Math.cos(lat*rad));
        const arc = Math.acos(clamp(n.dot(sun),-1,1))/rad;
        const score = Math.abs(arc-112) + Math.max(0,106-arc)*4;
        if (score < best) {
            best = score;
            view = {plane:Math.atan2(n.dot(normal),n.dot(east))/rad,arc:arc+11,
                altitude:1330,bearing:180,down:14,fov:45};
        }
    }
    return view;
}

// Keep a gap in a cloud bank visible even if the paused planet has
// rotated into a different season. Only the camera moves. The coverage
// image is already decoded. Sample it once at ~78 km resolution.
function cloudView(T, sun, drift, image, main) {
    const width=512, height=256;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if (!ctx) return main;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,width,height);
    const map=ctx.getImageData(0,0,width,height).data;
    const east=new T.Vector3().crossVectors(sun,new T.Vector3(0,1,0)).normalize();
    const sample=new T.Vector3();
    function quality({plane,arc,bearing}) {
        const across=east.clone().applyAxisAngle(sun,plane*rad);
        const c=Math.cos(arc*rad),s=Math.sin(arc*rad);
        const up=sun.clone().multiplyScalar(c).addScaledVector(across,s);
        const dir=across.multiplyScalar(c).addScaledVector(sun,-s).applyAxisAngle(up,bearing*rad);
        const right=new T.Vector3().crossVectors(dir,up);
        let light=0, dense=0, clear=0;
        for (const y of [3,4.5,6,8.5,12]) for (let i=-4;i<=4;i++) {
            sample.copy(up).addScaledVector(dir,y*rad).addScaledVector(right,i*(.7+y*.14)*rad).normalize();
            const u=Math.atan2(sample.z,-sample.x)/(2*Math.PI)-drift;
            const v=.5-Math.asin(sample.y)/Math.PI;
            const col=Math.floor((u-Math.floor(u))*width);
            const row=clamp(Math.floor(v*height),0,height-1);
            const mask=map[4*(row*width+col)];
            if (mask<28) clear++;
            else if (mask<99) light++;
            else dense++;
        }
        return Math.min(dense,15)*2+Math.min(light,16)+Math.min(clear,13)*1.3;
    }
    let best=main, score=quality(main);
    if (score>=42) return main;
    for (let turn=0;turn<12;turn++) {
        for (const arc of [53,63,43]) {
            const pose={...main,arc,plane:turn*30+12};
            const merit=quality(pose);
            if (merit>score) { score=merit; best=pose; }
        }
    }
    return best;
}

// Select a camera with a mix of banks and openings near the solar
// reflection. Project a small grid of rays onto the sphere. A reflection
// is likely when the local normal bisects the solar and viewing directions.
// Read only the existing water flags and an ephemeral lower-resolution
// coverage map. Never translate any of the actual data to obtain a view.
function seaView(T,sun,drift,image,relief,main) {
    const width=1024, height=512;
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if (!ctx) return main;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,width,height);
    const clouds=ctx.getImageData(0,0,width,height).data;
    const water=relief.data, w=relief.width, h=relief.height;
    const vertical=new T.Vector3(0,1,0);
    const east=new T.Vector3().crossVectors(sun,vertical).normalize();
    const ray=new T.Vector3(), n=new T.Vector3(), half=new T.Vector3();
    const e=1+main.altitude/radiusKm;
    const pitch=Math.acos(1/e)+main.down*rad;
    const slope=Math.tan(main.fov*rad*.5);
    const fraction=x=>x-Math.floor(x);
    function score({plane,arc,bearing}) {
        const across=east.clone().applyAxisAngle(sun,plane*rad);
        const c=Math.cos(arc*rad),s=Math.sin(arc*rad);
        const up=sun.clone().multiplyScalar(c).addScaledVector(across,s);
        const dir=across.multiplyScalar(c).addScaledVector(sun,-s).applyAxisAngle(up,bearing*rad);
        const axis=dir.multiplyScalar(Math.cos(pitch)).addScaledVector(up,-Math.sin(pitch));
        const right=new T.Vector3().crossVectors(axis,up).normalize();
        const above=new T.Vector3().crossVectors(right,axis);
        let wet=0, clear=0, dense=0, broken=0, beam=0, weight=0;
        for (let j=-6;j<=2;j++) for (let i=-6;i<=6;i++) {
            ray.copy(axis).addScaledVector(right,slope*i*.215).addScaledVector(above,slope*j*.132).normalize();
            const t=-e*ray.dot(up);
            const root=t*t+1-e*e;
            if (root<=0) continue;
            n.copy(up).multiplyScalar(e).addScaledVector(ray,t-Math.sqrt(root));
            const u=Math.atan2(n.z,-n.x)/(2*Math.PI);
            const v=clamp(.5+Math.asin(clamp(n.y,-1,1))/Math.PI,0,1);
            const wx=Math.floor(fraction(u)*w), wy=Math.min(h-1,Math.floor(v*h));
            const wetCell=(water[(wy*w+wx)*3+2]>>4)/15;
            const col=Math.floor(fraction(u-drift)*width);
            const row=Math.min(height-1,Math.floor((1-v)*height));
            const mask=clouds[4*(row*width+col)]/255;
            const shine=Math.max(0,n.dot(half.copy(sun).sub(ray).normalize()))**480;
            weight+=shine;
            beam+=shine*wetCell*Math.max(0,1-mask*2.15);
            wet+=wetCell;
            if (mask<.103) clear++;
            else if (mask>.365) dense++;
            else broken++;
        }
        return 25*beam/Math.max(.01,weight)+.21*Math.min(wet,105)+
               Math.min(31,dense)*.74+Math.min(51,broken)*.47+Math.min(35,clear)*.34;
    }
    let best=main, value=score(main);
    for (let turn=0;turn<24;turn++) {
        for (const arc of [283,286.5,290]) {
            const pose={...main,plane:turn*15+12,arc};
            const merit=score(pose);
            if (merit>value) { value=merit; best=pose; }
        }
    }
    return best;
}

function markup(names) {
    const buttons = names.map(name =>
        '<button type="button" data-shot="'+name+'">'+t(name)+'</button>').join('');
    return `
        <div class="orbit-look" aria-hidden="true"></div>
        <div class="orbit-loading" role="status">${t('loading')}</div>
        <div class="orbit-head">
            <div><strong id="orbit-title">${t('title')}</strong><span>${t('note')}</span></div>
            <div class="orbit-line">
                <button type="button" id="orbit-terrain" aria-haspopup="dialog"></button>
                <details>
                    <summary>${t('explain')}</summary>
                    <div class="orbit-credits">
                        <b>${t('title')}</b>
                        <p>${t('about')}</p>
                        <p>${t('help')}<br>1 – 5 · ${t('reset')} (Home) · ${t('clean')} (H)</p>
                        <b>${t('source')} · ${t('changed')}</b>
                        <p><a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer">Solar System Scope</a>
                        · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a><br>
                        <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/" target="_blank" rel="noopener noreferrer">NASA Earth Observatory · Black Marble 2016</a> · Suomi NPP/VIIRS<br>
                        Yale Bright Star Catalogue · BSC5</p>
                    </div>
                </details>
                <button type="button" id="orbit-clean" class="orbit-symbol" title="${t('clean')} (H)" aria-label="${t('clean')}">⛶</button>
                <button type="button" id="orbit-back" autofocus>${t('back')} ×</button>
            </div>
        </div>
        <div class="orbit-foot">
            <div class="orbit-hud">
                <span id="orbit-altitude"></span><span id="orbit-field"></span>
                <span class="orbit-help">${t('help')}</span>
            </div>
            <div class="orbit-controls">
                <div class="orbit-track">
                    <label for="orbit-position">${t('orbit')}</label>
                    <input type="range" id="orbit-position" min="0" max="360" step=".01">
                    <output for="orbit-position"></output>
                </div>
                <div class="orbit-line">
                    ${buttons}
                    <button type="button" id="orbit-fly" aria-pressed="false">${t('fly')}</button>
                    <button type="button" id="orbit-out" class="orbit-symbol" aria-label="${t('zoomOut')}">−</button>
                    <button type="button" id="orbit-in" class="orbit-symbol" aria-label="${t('zoomIn')}">+</button>
                    <button type="button" id="orbit-reset" class="orbit-symbol" title="${t('reset')} (Home)" aria-label="${t('reset')}">↺</button>
                </div>
            </div>
        </div>`;
}

export function open({T,renderer,mesh,model,catalog,restore,failed,openTerrain,terrainName}) {
    const canvas = renderer.domElement;
    const presets = {
        evening:{arc:274,altitude:2620,bearing:-52,plane:-14,down:10,fov:50},
        clouds:{arc:56,altitude:410,bearing:61,plane:12,down:12,fov:52},
        sunrise:{arc:109.56,altitude:410,bearing:180,plane:0,down:.5,fov:11.5},
        night:nightSide(T,model.uniforms.star.value),
        glint:{arc:285,altitude:188,bearing:7,plane:12,down:10,fov:38}
    };
    const rates={evening:.68,clouds:.25,sunrise:-.115,night:.68,glint:.14};
    const names = Object.keys(presets);
    const dialog = document.createElement('dialog');
    dialog.id = 'orbit-station';
    dialog.dataset.state = 'loading';
    dialog.translate = false;
    dialog.setAttribute('aria-labelledby','orbit-title');
    dialog.innerHTML = markup(names);
    const one = selector => dialog.querySelector(selector);
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('./station.css?v=2026122912',import.meta.url).href;
    const styled = new Promise((ok,fail) => {
        style.onload = ok;
        style.onerror = () => fail(Error('Orbit controls unavailable'));
    });
    const look = one('.orbit-look'), about = one('details');
    const position = one('#orbit-position');
    const fly = one('#orbit-fly');
    const buttons = [...dialog.querySelectorAll('button[data-shot]')];
    let choice = names[0], pose = {...presets[choice]};
    let suspended = false, loaded = false, closed = false, playing = false, clean = false;
    let layers, lens, next = 0, previous = 0, idle = 0, timeout = 0, preview = false;
    const gl=renderer.getContext();
    let dirty=false, pending=null, began=0, fast=0, motionPixels=370000;
    function forget() {
        if (pending) gl.deleteSync(pending);
        pending=null;
    }
    // Resolve each motion fence on a separate animation tick. Cap the
    // backlog at one frame even while a pointer sends several updates.
    // Only change pixel count, preserving cloud shape and light sampling.
    function available() {
        if (!pending) return true;
        const state=gl.clientWaitSync(pending,0,0);
        const elapsed=performance.now()-began;
        if (state===gl.WAIT_FAILED || elapsed>12000) throw Error('Earth motion frame unavailable');
        if (state===gl.TIMEOUT_EXPIRED) return false;
        forget();
        if (elapsed>94) motionPixels=Math.max(176000,motionPixels*(elapsed>164 ? .51 : .74));
        fast=elapsed<37 ? fast+1 : 0;
        if (fast>=22) {
            motionPixels=Math.min(740000,motionPixels*1.25);
            fast=0;
        }
        return true;
    }
    const controller = new AbortController();
    const {signal} = controller;
    const pointers = new Map();
    const on = (node,key,handler) => node.addEventListener(key,handler,{signal});

    function close() {
        if (closed) return;
        closed = true;
        controller.abort();
        clearTimeout(timeout);
        clearTimeout(idle);
        cancelAnimationFrame(next);
        forget();
        canvas.classList.remove('earth-orbit-screen');
        dialog.close();
        dialog.remove();
        style.remove();
        try {
            lens?.dispose();
            layers?.dispose();
        } finally {
            restore();
            document.getElementById('earth-lookout')?.focus({preventScroll:true});
        }
    }
    function fail(error) {
        if (closed) return;
        console.warn('Restoring the Earth view',error);
        close();
        failed();
    }

    function queue() {
        if (!next && !document.hidden) next = requestAnimationFrame(draw);
    }
    function request(moving = false) {
        if (closed || suspended || !loaded) return;
        dirty=true;
        preview = moving;
        clearTimeout(idle);
        if (moving && !playing) idle = setTimeout(() => request(false),180);
        queue();
    }
    function draw(now) {
        next = 0;
        if (closed || suspended || document.hidden) return;
        try {
            if (!available()) { queue(); return; }
            if (!dirty) return;
            dirty=false;
            if (playing) {
                const dt = previous ? Math.min(.115,(now-previous)/1000) : 0;
                const speed = rates[choice];
                pose.arc = wrap(pose.arc+dt*speed);
                previous = now;
            }
            const low = preview || playing;
            if (low) began=performance.now();
            const pixels = innerWidth*innerHeight;
            const settledRatio = Math.min(devicePixelRatio || 1,1.75,Math.sqrt(2100000/pixels));
            const ratio = low ? Math.min(settledRatio,Math.sqrt(motionPixels/pixels)) : settledRatio;
            if (canvas.width !== Math.floor(innerWidth*ratio) || canvas.height !== Math.floor(innerHeight*ratio)) {
                renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio);
            }
            lens.show(pose,low,ratio/settledRatio);
            if (closed) return;
            if (low) {
                pending=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
                if (!pending) throw Error('Earth motion fence unavailable');
                gl.flush();
                queue();
            }
            dialog.dataset.state = 'ready';
            dialog.dataset.quality = low ? 'motion' : 'settled';
            one('.orbit-loading').hidden = true;
            position.value = pose.arc;
            one('output').textContent = pose.arc.toFixed(2)+'°';
            one('#orbit-altitude').textContent = t('altitude')+' '+pose.altitude+' km';
            one('#orbit-field').textContent = t('lens')+' '+pose.fov.toFixed(1)+'°';
            if (playing) request(true);
        } catch (error) { fail(error); }
    }
    function play(on) {
        if (!loaded || playing === on) return;
        previous = 0;
        playing = on;
        fly.textContent = t(on?'pause':'fly');
        fly.setAttribute('aria-pressed',String(on));
        request(on);
    }
    function choose(name) {
        if (!loaded) return;
        play(false);
        choice = name;
        pose = {...presets[name]};
        for (const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.shot === name));
        request();
    }
    function move(dx,dy,zoom=1) {
        if (!loaded) return;
        play(false);
        const gain = clamp(pose.altitude/radiusKm*1.16+.034,.09,.68);
        pose.arc = wrap(pose.arc-dx*gain*pose.fov/innerHeight);
        pose.down = clamp(pose.down+dy*pose.fov/innerHeight,-20,37);
        pose.fov = clamp(pose.fov*zoom,4.2,72);
        request(true);
    }
    function hide(on) {
        if (!loaded) return;
        about.open = false;
        clean = on;
        dialog.dataset.clean = String(on);
        if (on) dialog.focus();
        else one('#orbit-clean').focus();
    }
    function distance() {
        const [a,b] = pointers.values();
        return Math.max(4,Math.hypot(a.x-b.x,a.y-b.y));
    }

    const terrain=one('#orbit-terrain');
    terrain.textContent=terrainName()+'  ↗';
    terrain.disabled=true;
    terrain.onclick=()=>{
        if(!loaded||closed||suspended)return;
        suspended=true;
        about.open=false;
        pointers.clear();
        clearTimeout(idle);
        cancelAnimationFrame(next);
        next=previous=0;
        forget();
        // Reuse the orbit's decoded high-resolution day map.
        const origin={...lens.departure(),map:layers.day.image};
        openTerrain(terrain,()=>{
            suspended=false;
            if(closed)return;
            previous=0;
            request(playing);
        },origin);
    };
    one('#orbit-back').onclick = close;
    one('#orbit-clean').onclick = () => hide(true);
    one('#orbit-reset').onclick = () => choose(choice);
    one('#orbit-in').onclick = () => move(0,0,.78);
    one('#orbit-out').onclick = () => move(0,0,1/.78);
    fly.onclick = () => play(!playing);
    for (const b of buttons) b.onclick = () => choose(b.dataset.shot);
    position.oninput = () => {
        play(false);
        pose.arc = Number(position.value);
        request(true);
    };
    look.onpointerdown = e => {
        if (clean) { hide(false); return; }
        if (!loaded || e.button!==0 || pointers.size>=2) return;
        about.open = false;
        look.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    };
    look.onpointermove = e => {
        const last = pointers.get(e.pointerId);
        if (!last) return;
        const before = pointers.size === 2 ? distance() : 0;
        pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if (before) move(0,0,before/distance());
        else move(e.clientX-last.x,e.clientY-last.y);
    };
    look.onpointerup = look.onpointercancel = look.onlostpointercapture = e => pointers.delete(e.pointerId);
    look.addEventListener('wheel',e => {
        e.preventDefault();
        move(0,0,Math.exp(clamp(e.deltaY,-300,300)*.0016));
    },{passive:false});
    dialog.onkeydown = e => {
        e.stopPropagation();
        if (e.key === 'Escape') {
            e.preventDefault();
            if (about.open) about.open = false;
            else if (clean) hide(false);
            else close();
            return;
        }
        if (!loaded || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target === position && /^Arrow|Home|End|Page/.test(e.key)) return;
        if (/^[1-5]$/.test(e.key)) choose(names[Number(e.key)-1]);
        else if (e.key.toLowerCase() === 'h') hide(!clean);
        else if (e.key === 'Home') choose(choice);
        else if (e.key === 'ArrowLeft') move(38,0);
        else if (e.key === 'ArrowRight') move(-38,0);
        else if (e.key === 'ArrowUp') move(0,-25);
        else if (e.key === 'ArrowDown') move(0,25);
        else if (['+','='].includes(e.key)) move(0,0,.78);
        else if (e.key === '-') move(0,0,1/.78);
        else return;
        e.preventDefault();
    };
    dialog.oncancel = e => { e.preventDefault(); close(); };
    on(dialog,'close',close);
    on(window,'resize',() => request(true));
    on(window,'pagehide',close);
    // An orbit-first visit registers this listener before the optional
    // terrain module. Neither Back out of terrain nor Forward into it
    // should tear down the orbit camera beneath that history entry.
    on(window,'popstate',event=>{
        if(!suspended&&!event.state?.solarAlpsView)close();
    });
    on(document,'visibilitychange',() => {
        cancelAnimationFrame(next);
        previous = next = fast = 0;
        forget();
        pointers.clear();
        if (!document.hidden) request();
    });
    async function start() {
        document.head.append(style);
        document.body.append(dialog);
        dialog.showModal();
        timeout = setTimeout(() => fail(Error('Earth orbit load timeout')),35000);
        await styled;
        if (closed) return;
        layers = await readDetail(T,signal,renderer);
        if (closed) { layers.dispose(); return; }
        try {
            const {star,weather}=model.uniforms;
            presets.clouds=cloudView(T,star.value,weather.value,layers.weather.image,presets.clouds);
            presets.glint=seaView(T,star.value,weather.value,layers.weather.image,layers.relief.image,presets.glint);
        } catch {
            // A browser that blocks canvas readback keeps the fixed camera.
        }
        lens = orbitalCamera(T,renderer,mesh,model,catalog,layers);
        canvas.classList.add('earth-orbit-screen');
        clearTimeout(timeout);
        loaded = true;terrain.disabled=false;
        choose(choice);
    }
    start().catch(fail);
    return {close};
}
