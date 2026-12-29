// The main viewer owns the mesh, its three images, the Sun and the Moon.
// Only the analytic proxy, its small density table and these controls are ours.
import {gauss, upload, makeColumns, vertexShader, earthFragment} from './optics.js?v=2026122904';

export function setup({T, renderer, mesh, night, clouds, atmosphere, sun, occluders,
    brightness, camera, coverSolarScene, catalog, openTerrain, terrainName}) {
    const gl = renderer.getContext();
    if (!renderer.capabilities.isWebGL2 || gl.isContextLost()) throw Error('Earth context unavailable');
    const table = makeColumns(T);
    const V = T.Vector3;
    const center = new V(), offset = new V(), moonPosition = new V();
    const axis = new V(), eye = new V(), solar = new V(), star = new V();
    const moon = new T.Vector4(0,0,0,0), depthLaw = new V();
    const inverse = new T.Quaternion();
    const params = {
        columns: table, nodes: Float32Array.from(gauss(6).flat()),
        star, eye, axis, solar, occult: moon, depthLaw, weather: 0, angularRadius: 1, exposure: 1,
        dayMap: mesh.material.map, nightMap: night, weatherMap: clouds.material.map
    };
    const uniforms = Object.fromEntries(Object.entries(params).map(([k, value]) => [k, {value}]));
    const model = new T.ShaderMaterial({
        uniforms, vertexShader, fragmentShader:earthFragment(), side: T.BackSide,
        transparent: true, depthWrite: true, premultipliedAlpha: true
    });
    // Circumscribe the whole atmospheric shell, including between vertices.
    // Sorting just before the other transparent items lets the sky draw first.
    const hull = new T.SphereGeometry(1.036,40,28);
    const shell = new T.Mesh(hull,model);
    shell.name = 'EarthOptics';
    shell.raycast = () => {};
    shell.renderOrder = -2;
    shell.frustumCulled = false;

    let active = false, removed = false, selected = false, loading = false;
    let preferOptics = true, station = null, controls;
    function enable(on) {
        if (active === on) return;
        active = on;
        mesh.material.visible = clouds.material.visible = atmosphere.material.visible = !on;
        shell.visible = on;
    }
    function dispose() {
        if (removed) return;
        removed = true;
        station?.close();
        controls?.remove();
        enable(false);
        mesh.remove(shell);
        table.dispose();
        hull.dispose();
        model.dispose();
    }
    function firstFrame() {
        shell.onAfterRender = () => {};
        if (gl.getError() !== gl.NO_ERROR) {
            // Never keep the original surface hidden after a bad first draw.
            enable(false);
            queueMicrotask(dispose);
        }
    }
    try {
        const trial = new T.Scene();
        trial.add(shell);
        renderer.compile(trial,camera);
        const props = renderer.properties.get(model);
        const program = props.currentProgram?.program || props.program?.program;
        if (!program || !gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Earth optical shader link');
        trial.remove(shell);
        upload(renderer,table);
        shell.visible = false;
        shell.onAfterRender = firstFrame;
        mesh.add(shell);
        controls = actions(() => {
            preferOptics = !preferOptics;
            controls.refresh(preferOptics);
        }, openStation, renderer.capabilities.maxTextureSize >= 4096 &&
            typeof DecompressionStream === 'function' && typeof HTMLDialogElement !== 'undefined');
    } catch (error) {
        dispose();
        throw error;
    }

    async function openStation() {
        if (!selected || station || loading || removed) return;
        loading = true;
        controls.busy(true);
        try {
            const module = await import('./station.js?v=2026122913');
            if (removed || !selected || !coverSolarScene(true)) return;
            const restore = () => {
                station = null;
                coverSolarScene(false);
            };
            try {
                station = module.open({T, renderer, mesh, model, catalog:catalog(), openTerrain, terrainName, restore, failed:controls.failed});
            } catch (error) {
                restore();
                throw error;
            }
        } catch (error) {
            if (!removed && selected) controls.failed();
            console.warn('Earth orbit view unavailable', error);
        } finally {
            loading = false;
            controls.busy(false);
        }
    }

    function update(view, wanted, stable) {
        if (removed) return;
        selected = wanted && view.isPerspectiveCamera && !mesh.userData.surfaceFallback;
        controls.show(selected && stable, preferOptics);
        if (!selected) {
            enable(false);
            return;
        }
        center.setFromMatrixPosition(mesh.matrixWorld);
        const r = mesh.matrixWorld.getMaxScaleOnAxis()*mesh.geometry.parameters.radius;
        offset.setFromMatrixPosition(view.matrixWorld).sub(center).divideScalar(r);
        mesh.getWorldQuaternion(inverse).invert();
        eye.copy(offset).applyQuaternion(inverse);
        view.getWorldDirection(axis).applyQuaternion(inverse);
        solar.setFromMatrixPosition(sun.matrixWorld).sub(center).applyQuaternion(inverse).divideScalar(r);
        star.copy(solar).normalize();
        uniforms.angularRadius.value = sun.geometry.parameters.radius*sun.matrixWorld.getMaxScaleOnAxis()/r;
        const sat = occluders[0];
        if (sat) {
            moonPosition.setFromMatrixPosition(sat.matrixWorld).sub(center).applyQuaternion(inverse).divideScalar(r);
            moon.set(moonPosition.x,moonPosition.y,moonPosition.z,sat.geometry.parameters.radius*sat.matrixWorld.getMaxScaleOnAxis()/r);
        } else moon.w = 0;
        const projection = view.projectionMatrix.elements;
        depthLaw.set(-projection[10],projection[14],r);
        uniforms.weather.value = clouds.rotation.y/(2*Math.PI);
        uniforms.exposure.value = 1.52*brightness.value;
        uniforms.dayMap.value = mesh.material.map;
        uniforms.weatherMap.value = clouds.material.map;
        const d2 = offset.lengthSq();
        enable(preferOptics && d2 >= 1.021 && d2 <= 44*44);
    }
    return {update, dispose};
}

function actions(toggle, open, capable) {
    const target = document.getElementById('info-solar-actions');
    const panel = document.createElement('div');
    panel.id = 'earth-actions';
    panel.translate = false;
    panel.hidden = true;
    const sky = document.createElement('button');
    sky.type = 'button';
    sky.id = 'earth-atmosphere';
    sky.className = 'info-mini-btn';
    sky.addEventListener('click',toggle);
    const launch = document.createElement('button');
    launch.type = 'button';
    launch.id = 'earth-lookout';
    launch.className = 'info-expedition-cta';
    const label = document.createElement('span'), hint = document.createElement('small');
    launch.append(label,hint);
    launch.addEventListener('click',open);
    const error = document.createElement('small');
    error.setAttribute('role','status');
    const css = document.createElement('style');
    css.textContent = `
        #earth-actions:not([hidden]){display:flex;align-items:stretch;gap:6px;flex-wrap:wrap;margin-top:10px}
        #earth-lookout{flex:2 0 140px;background:linear-gradient(115deg,#173957,#0a2137);border-color:#4386ba;color:#d1eeff;
            text-align:left;display:block;cursor:pointer;line-height:1.3}
        #earth-lookout small{color:#9cbbd8}
        #earth-atmosphere{max-width:45%;white-space:normal;line-height:1.3;flex:1 0 84px;margin:0;height:auto;cursor:pointer}
        #earth-atmosphere[aria-pressed=true]{border-color:#357fa9;color:#bfebff;background:#173552}
        #earth-actions>small:empty{display:none}
        #earth-actions>small{color:#ffeead}
    `;
    panel.append(css);
    if (capable) panel.append(launch);
    const scroll=document.createElement('small');
    scroll.style.cssText='color:#aac9e1;flex-basis:100%;font-size:12px;line-height:1.5';
    panel.append(sky,scroll,error);
    target.before(panel);
    let lang;
    function refresh(on) {
        lang = document.documentElement.lang;
        const t = values => SiteLanguage.phrase(values);
        scroll.textContent = t(['Scroll over Earth for a closer look','在地球上滚动鼠标，放大任意区域','Role sobre a Terra para ampliar','Usa la rueda sobre la Tierra para acercarte','Cuộn trên Trái Đất để phóng to','Zoomez sur la Terre avec la molette']);
        label.textContent = t(['View from orbit','从轨道看地球','Ver da órbita','Ver desde la órbita','Nhìn từ quỹ đạo','Vue depuis l’orbite']);
        hint.textContent = t(['Clouds & lights · 6.3 MB','云海与夜光 · 6.3 MB','Nuvens e luzes · 6,3 MB',
            'Nubes y luces · 6,3 MB','Mây và ánh đèn · 6,3 MB','Nuages et lumières · 6,3 Mo']);
        sky.textContent = t(['Scattering','大气散射','Dispersão','Dispersión','Tán xạ','Diffusion']);
        sky.setAttribute('aria-pressed',String(on));
    }
    return {
        refresh,
        show(visible,on) {
            if (panel.hidden === visible) panel.hidden = !visible;
            if (visible && lang !== document.documentElement.lang) refresh(on);
        },
        remove() { panel.remove(); },
        busy(wait) {
            launch.disabled = wait;
            launch.setAttribute('aria-busy',String(wait));
            if (wait) error.textContent = '';
        },
        failed() {
            error.textContent = SiteLanguage.phrase(['View unavailable. Try again.','轨道视角暂不可用，请重试。',
                'Vista indisponível. Tente novamente.','Vista no disponible. Vuelve a intentarlo.',
                'Chưa mở được chế độ xem. Hãy thử lại.','Vue indisponible. Réessayez.']);
        }
    };
}
