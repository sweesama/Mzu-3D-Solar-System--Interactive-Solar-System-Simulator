const planetTour = [
    {
        name: 'Mercury', zh: '水星',
        fact: 'Mercury is the smallest major planet and completes one orbit in about 88 Earth days.',
        factZh: '水星是八大行星中最小的一颗，大约每 88 个地球日就能绕太阳公转一圈。'
    },
    {
        name: 'Venus', zh: '金星',
        fact: 'Venus is close to Earth in size, but its dense atmosphere creates extreme surface temperatures.',
        factZh: '金星大小与地球相近，但浓密的二氧化碳大气产生了极端的温室高温。'
    },
    {
        name: 'Earth', zh: '地球',
        fact: 'Earth is the only world currently known to have stable liquid surface oceans and life.',
        factZh: '地球是目前已知唯一拥有稳定地表液态海洋与生命的世界。'
    },
    {
        name: 'Mars', zh: '火星',
        fact: 'Iron minerals in Martian soil give the cold, dusty planet its familiar red appearance.',
        factZh: '火星土壤中的氧化铁矿物赋予了这颗寒冷多尘的行星标志性的红色外观。'
    },
    {
        name: 'Jupiter', zh: '木星',
        fact: 'Jupiter is the largest planet and has more mass than all the other planets combined.',
        factZh: '木星是太阳系最大的行星，质量超过其余所有行星的总和。'
    },
    {
        name: 'Saturn', zh: '土星',
        fact: 'Saturn’s broad rings are made mostly of ice particles, with rock and dust mixed in.',
        factZh: '土星壮阔的光环主要由无数水冰颗粒组成，夹杂着少量岩石与尘埃。'
    },
    {
        name: 'Uranus', zh: '天王星',
        fact: 'Uranus rotates on an axis tilted roughly sideways relative to its orbit.',
        factZh: '天王星的自转轴倾角接近 98°，几乎是“躺着”绕太阳公转。'
    },
    {
        name: 'Neptune', zh: '海王星',
        fact: 'Neptune is the farthest major planet and has exceptionally fast atmospheric winds.',
        factZh: '海王星是距离太阳最远的大行星，拥有太阳系最狂暴的超声速风暴。'
    }
];

const compactExplorer = window.matchMedia('(max-width: 1024px)');
let currentTourStep = -1;
let toastTimer = null;
let lastInspected = null;

window.UI_LANG = SiteLanguage.read();
const isZh = () => window.UI_LANG === 'zh';

const SOLAR_TYPE_ZH = {
    Star: '恒星', Planet: '行星', 'Dwarf Planet': '矮行星', Moon: '卫星',
    Asteroid: '小行星', Comet: '彗星'
};

const SKY_CHIP_LABELS = {
    ProximaCentauri: { en: 'Proxima Centauri', zh: '比邻星', pt: 'Próxima Centauri', es: 'Próxima Centauri' },
    Sirius: { en: 'Sirius', zh: '天狼星', pt: 'Sírius', es: 'Sirio' },
    Betelgeuse: { en: 'Betelgeuse', zh: '参宿四', pt: 'Betelgeuse', es: 'Betelgeuse' },
    BigDipper: { en: 'Big Dipper', zh: '北斗七星', pt: 'Grande Carro', es: 'El Carro' },
    Ori: { en: 'Orion', zh: '猎户座', pt: 'Órion', es: 'Orión' },
    Polaris: { en: 'Polaris', zh: '北极星', pt: 'Estrela Polar', es: 'Estrella Polar' },
    GalacticCenter: { en: 'Galactic Center', zh: '银河系中心', pt: 'Centro galáctico', es: 'Centro galáctico' },
    AndromedaGalaxy: { en: 'Andromeda (M31)', zh: '仙女座星系', pt: 'Andrômeda (M31)', es: 'Andrómeda (M31)' },
    TriangulumGalaxy: { en: 'Triangulum (M33)', zh: '三角座星系（M33）', pt: 'Triângulo (M33)', es: 'Triángulo (M33)' }
};

const LOCAL_GROUP_TARGETS = new Set(['LMC', 'SMC', 'AndromedaGalaxy', 'TriangulumGalaxy']);
const LOCAL_GROUP_CTA_LABELS = Object.freeze({
    en: 'Explore in the Local Group',
    zh: '在本星系群中探索',
    pt: 'Explorar no Grupo Local',
    es: 'Explorar en el Grupo Local'
});

const EXPEDITION_LABELS = {
    'moon.html': { en: ['Walk on the Moon', 'Surface walk'], zh: ['漫步月球', '地表行走'] },
    'mars-expedition.html': { en: ['Walk on Mars', 'Surface walk'], zh: ['漫步火星', '地表行走'] },
    'venus-expedition.html': { en: ['Walk on Venus', 'Surface walk'], zh: ['漫步金星', '地表行走'] },
    'mercury-expedition.html': { en: ['Walk on Mercury', 'Surface walk'], zh: ['漫步水星', '地表行走'] },
    'jupiter-expedition.html': { en: ['Descend into Jupiter', 'Cloud descent'], zh: ['潜入木星云层', '大气下降'] },
    'saturn-expedition.html': { en: ['Fly Saturn’s rings', 'Ring cruise'], zh: ['穿越土星光环', '光环巡航'] },
    'uranus-expedition.html': { en: ['Fly Uranus’s rings', 'Dark-ring flight'], zh: ['飞越天王星暗环', '暗环飞行'] },
    'neptune-expedition.html': { en: ['Fly Neptune’s storms', 'Storm flight'], zh: ['飞入海王星风暴', '风暴层飞行'] }
};

// 点中对应行星/月球时，在右下角详情卡直接提供第一人称实景探索直达入口
const BODY_EXPEDITIONS = {
    Moon: { href: 'moon.html', en: ['Walk on the Moon', 'First-person lunar surface walk'], zh: ['漫步月球表面', '进入第一人称登月探索'] },
    Earth: { href: 'moon.html', en: ['Walk on Earth’s Moon', 'First-person lunar surface walk'], zh: ['前往月球漫步', '进入第一人称登月探索'] },
    Mars: { href: 'mars-expedition.html', en: ['Walk on Mars', 'First-person Jezero crater walk'], zh: ['漫步火星地表', '进入第一人称火星探索'] },
    Venus: { href: 'venus-expedition.html', en: ['Walk on Venus', 'Volcanic plain under thick clouds'], zh: ['漫步金星地表', '进入 465°C 金星火山平原'] },
    Mercury: { href: 'mercury-expedition.html', en: ['Walk on Mercury', 'Cratered plain beside a huge Sun'], zh: ['漫步水星地表', '进入第一人称水星探索'] },
    Jupiter: { href: 'jupiter-expedition.html', en: ['Descend into Jupiter', 'Drop through ammonia clouds'], zh: ['潜入木星云层', '进入第一人称大气下降'] },
    Saturn: { href: 'saturn-expedition.html', en: ['Fly Saturn’s rings', 'Cruise alongside Cassini'], zh: ['穿越土星光环', '与卡西尼号同游冰环'] },
    Uranus: { href: 'uranus-expedition.html', en: ['Fly Uranus’s rings', 'Drift through dark tilted rings'], zh: ['飞越天王星暗环', '与旅行者2号同行侧立暗环'] },
    Neptune: { href: 'neptune-expedition.html', en: ['Fly Neptune’s storms', 'Soar over the Great Dark Spot'], zh: ['飞入海王星风暴', '穿越超声速蓝色风暴层'] }
};

function trackExperienceEvent(eventName, parameters = {}) {
    if (typeof window.gtag === 'function') window.gtag('event', eventName, parameters);
}

function showToast(message) {
    const toast = document.getElementById('action-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}

function updateQualityUi() {
    const qualitySelect = document.getElementById('quality-select');
    const qualityStatus = document.getElementById('quality-status');
    const state = window.SOLAR_QUALITY;
    if (!qualitySelect || !qualityStatus || !state) return;

    qualitySelect.value = state.preference;
    const zhNames = { high: '高', balanced: '均衡', low: '低' };
    if (isZh()) {
        const activeZh = zhNames[state.active] || state.active;
        if (state.preference === 'auto') {
            qualityStatus.textContent = state.runtimeReliefLevel ? `自动（已优化为${activeZh}）` : `自动（当前：${activeZh}）`;
        } else {
            qualityStatus.textContent = `已选：${activeZh}`;
        }
    } else {
        const activeLabel = state.active.charAt(0).toUpperCase() + state.active.slice(1);
        if (state.preference === 'auto') {
            qualityStatus.textContent = state.runtimeReliefLevel
                ? `${activeLabel}, adjusted for smoothness`
                : `Auto selected ${activeLabel}`;
        } else {
            qualityStatus.textContent = `${activeLabel} selected`;
        }
    }
}

function changeQualityPreference(preference) {
    const normalized = ['auto', 'high', 'balanced', 'low'].includes(preference) ? preference : 'auto';
    let stored = false;
    try {
        window.localStorage.setItem(QUALITY_STORAGE_KEY, normalized);
        stored = true;
    } catch (error) {
        stored = false;
    }

    const url = buildCurrentViewUrl();
    if (stored || normalized === 'auto') url.searchParams.delete('quality');
    else url.searchParams.set('quality', normalized);
    trackExperienceEvent('solar_quality_change', { quality_preference: normalized });
    window.location.replace(url.toString());
}

// 把开尔文色温转换成 CSS 发光色彩（用于恒星与太阳对比圆盘）
function kelvinToCssRgb(kelvin) {
    const t = Math.max(2000, Math.min(40000, kelvin || 5772)) / 100;
    const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
    const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    const clampByte = v => Math.round(Math.min(255, Math.max(0, v)) * 0.78 + 255 * 0.22);
    return `rgb(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)})`;
}

function lightDuration(au) {
    if (!Number.isFinite(au) || au <= 0) return '';
    const seconds = au * KM_PER_AU / 299792.458;
    const zh = isZh();
    if (seconds < 1) return `${Math.round(seconds * 1000)} ${zh ? '毫秒' : 'ms'}`;
    if (seconds < 60) return `${Number(seconds.toFixed(2))} ${zh ? '秒' : 'sec'}`;
    if (seconds >= 172800) return `${(seconds / 86400).toFixed(1)} ${zh ? '天' : 'days'}`;
    const hours = seconds >= 3600;
    const total = Math.round(hours ? seconds / 60 : seconds);
    const units = hours ? (zh ? ['小时', '分'] : ['hr', 'min']) : (zh ? ['分', '秒'] : ['min', 'sec']);
    const remainder = total % 60;
    return `${Math.floor(total / 60)} ${units[0]}` + (remainder ? ` ${remainder} ${units[1]}` : '');
}

function bodyReference(data) {
    const earth = planetData.find(planet => planet.isEarth);
    const ratio = data.radiusMetric / earth.radiusMetric;
    const radius = Number.isFinite(ratio) && ratio > 0
        ? (ratio < 0.1 ? ratio.toPrecision(3) : ratio.toFixed(2)) : (isZh() ? '暂无数据' : 'N/A');
    // Satellite axes measure the short leg from the parent, not the trip from the Sun.
    const moon = data.type === 'Moon';
    const parent = moon && planetData.find(planet => planet.moons?.includes(data));
    const sunlight = lightDuration(moon ? parent?.orbitSemiMajorAxisAU : data.orbitSemiMajorAxisAU);
    const parentLight = parent ? lightDuration(data.orbitSemiMajorAxisAU) : '';
    return { radius, parent, sunlight, parentLight };
}

function refreshAssetNote() {
    const note = document.getElementById('info-asset-note');
    if (!note) return;
    note.hidden = !(lastInspected?.kind === 'solar' && lastInspected.data.surfaceFallback);
    if (note.hidden) {
        note.textContent = '';
    } else if (lastInspected.data.type === 'Asteroid') {
        note.textContent = isZh() ? '模型未能加载，正在显示示意形状。' : 'Model unavailable. Showing an illustrative shape.';
    } else {
        note.textContent = isZh() ? '部分贴图未能加载，正在显示简化外观。' : 'Some textures were unavailable. Showing a simplified view.';
    }
}

// Keep each display choice while navigating. A new visit starts in
// simulated extreme UV for the Sun and approximate natural colours for ice giants.
function updateSolarIllustration(data, note) {
    const solar = data.type === 'Star';
    const iceGiant = data.isNeptune || data.isUranus;
    let button = document.querySelector('#info-solar-fields .illustration-toggle');
    if (!solar && !iceGiant) {
        if (button) button.hidden = true;
        const caption = data.name === 'Moon' ? (isZh() ? "月球轨道为示意，位置和月相不随行星日历更新。" : SiteLanguage.t("Illustrative orbit. The Moon’s position and phase do not follow the calendar."))
            : data.type === 'Comet' ? (isZh() ? "示例轨道，彗星位置仅作演示。" : SiteLanguage.t("Example orbit. The comet’s position is illustrative."))
            : REAL_TEXTURES[data.name]?.includes('_fictional') ? (isZh() ? "表面为示意图，部分细节经过重建。" : SiteLanguage.t("Illustrated surface. Some details are reconstructed.")) : '';
        if (caption) {
            note.textContent = caption;
            note.hidden = false;
        }
        return;
    }
    if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'info-mini-btn illustration-toggle';
        button.setAttribute('aria-describedby', note.id);
        note.after(button);
    }
    button.id = solar ? 'solar-band-toggle' : 'ice-color-toggle';
    button.hidden = note.hidden = false;
    const mode = solar ? shaderUniforms.extremeUV : shaderUniforms.enhancedIceColors;
    const refresh = () => {
        if (iceGiant) {
            note.textContent = mode.value
                ? (isZh() ? "增强色示意 · 突出云层差异" : SiteLanguage.t("Enhanced colors · cloud detail"))
                : (isZh() ? "近似自然色" : SiteLanguage.t("Approximate natural colors"));
            button.textContent = mode.value
                ? (isZh() ? "切换到近似自然色" : SiteLanguage.t("Show approximate natural colors"))
                : (isZh() ? "切换到增强色" : SiteLanguage.t("Show enhanced colors"));
            return;
        }
        const uv = mode.value;
        note.textContent = uv ? (isZh() ? "极紫外 · 304 Å · 模拟配色" : SiteLanguage.t("Extreme UV · 304 Å · simulated colors")) : (isZh() ? "可见光示意" : SiteLanguage.t("Visible light · illustration"));
        button.textContent = uv ? (isZh() ? "切换到可见光" : SiteLanguage.t("Show visible light")) : (isZh() ? "切换到极紫外" : SiteLanguage.t("Show extreme UV"));
    };
    button.onclick = () => {
        mode.value = !mode.value;
        refresh();
    };
    refresh();
}

function fillObjectInfo(data) {
    if (!data) return;
    lastInspected = { kind: 'solar', data };
    refreshAssetNote();
    const solarFields = document.getElementById('info-solar-fields');
    const skyFields = document.getElementById('info-sky-fields');
    const badge = document.getElementById('info-badge');
    if (solarFields) solarFields.hidden = false;
    if (skyFields) skyFields.hidden = true;
    document.getElementById('info-observation-photo')?.remove();

    const enName = data.displayName || data.name || 'Celestial object';
    window.SolarTimeline?.updateDistance();
    const simulated = data.simulated === true;
    const note = document.getElementById('simulation-note');
    note.hidden = !simulated;
    updateSolarIllustration(data, note);
    for (const id of ['radius-metric', 'radius-relative', 'orbit-au', 'orbit-scene', 'eccentricity']) {
        document.getElementById('info-' + id).hidden = simulated || (data.type === 'Star' && id === 'eccentricity');
    }
    if (simulated) {
        const number = enName.split(' ').pop();
        document.getElementById('info-title').textContent = isZh() ? '模拟小行星 ' + number : 'Simulated asteroid ' + number;
        badge.textContent = isZh() ? '主小行星带 · 示意' : 'Main belt · Illustration';
        badge.hidden = false;
        note.textContent = isZh()
            ? '这是模型生成的岩石。编号只用于在这里再次找到它，大小和轨道都是示意。'
            : 'This rock was generated for the model. Its number is local to this scene. Its size and orbit are illustrative.';
        document.getElementById('info-light-solar').hidden = true;
        document.getElementById('info-solar-actions').hidden = true;
        document.getElementById('info-panel').style.display = 'block';
        return;
    }
    const zhName = window.SkyCatalog ? window.SkyCatalog.getSolarZh(enName) : '';
    const zh = isZh();
    const rawType = data.type || 'Unknown';
    const typeLabel = zh ? (SOLAR_TYPE_ZH[rawType] || rawType) : rawType;
    const { radius, parent, sunlight, parentLight } = bodyReference(data);
    const parentName = parent && ((zh && window.SkyCatalog?.getSolarZh(parent.name)) || parent.name);
    const estimate = data.estimatedRadius ? '~' : '';

    if (badge) {
        badge.textContent = zh ? `太阳系 · ${typeLabel}` : `Solar System · ${rawType}`;
        badge.hidden = false;
    }
    document.getElementById('info-title').innerText = zh ? (zhName || enName) : enName === 'Hiaka' ? 'Hiʻiaka' : enName;
    const km = Number.isFinite(data.radiusMetric) ? data.radiusMetric.toLocaleString(zh ? 'zh-CN' : 'en') : (zh ? '暂无数据' : 'N/A');
    document.getElementById('info-radius-metric').textContent = zh
        ? `平均半径（千米）：${estimate}${km}`
        : `Mean radius (km): ${estimate}${km}`;
    document.getElementById('info-radius-relative').textContent = (zh ? '相对半径 (地球=1)：' : 'Radius (Earth=1): ') + estimate + radius;
    const axis = data.orbitSemiMajorAxisAU;
    const orbit = document.getElementById('info-orbit-au');
    if (parent && Number.isFinite(axis)) {
        const distance = Math.round(axis * KM_PER_AU).toLocaleString();
        orbit.textContent = zh
            ? `绕${parentName}轨道半长轴：${distance} 千米`
            : `Orbit about ${parentName} (semi-major axis): ${distance} km`;
    } else {
        const value = rawType === 'Star' ? (zh ? '太阳系中心' : 'Solar center') : Number.isFinite(axis) ? axis.toFixed(3) : (zh ? '暂无数据' : 'N/A');
        orbit.textContent = (zh ? '轨道半长轴 (AU)：' : 'Orbital semi-major axis (AU): ') + value;
    }
    document.getElementById('info-orbit-scene').innerText = zh
        ? `场景轨道半径：${data.orbitRadius !== undefined ? (data.orbitRadius === 0 && data.type === 'Star' ? '中心' : data.orbitRadius.toFixed(1)) : '暂无数据'}`
        : `Orbit (visual units): ${data.orbitRadius !== undefined ? (data.orbitRadius === 0 && data.type === 'Star' ? 'Centre' : data.orbitRadius.toFixed(1)) : 'N/A'}`;
    document.getElementById('info-eccentricity').innerText = zh
        ? `轨道偏心率：${data.e !== undefined ? data.e.toFixed(4) : (data.eccentricity !== undefined ? data.eccentricity.toFixed(4) : '暂无数据')}`
        : `Orbital eccentricity: ${data.e !== undefined ? data.e.toFixed(4) : (data.eccentricity !== undefined ? data.eccentricity.toFixed(4) : 'N/A')}`;

    const lightEl = document.getElementById('info-light-solar');
    if (lightEl) {
        const orbitName = parentName || (zh ? zhName || enName : enName);
        const lines = [];
        if (sunlight) lines.push(zh ? `阳光到达${orbitName}轨道：约 ${sunlight}` : `Sunlight to ${orbitName} orbit: ~${sunlight}`);
        if (parentLight) lines.push(zh ? `${parentName}到${zhName || enName}的光行时间：约 ${parentLight}` : `Light from ${parentName} to ${enName}: ~${parentLight}`);
        lightEl.textContent = lines.map(line => SiteLanguage.t(line)).join('\n');
        lightEl.hidden = !lines.length;
    }

    const solarActions = document.getElementById('info-solar-actions');
    if (solarActions) {
        const exp = BODY_EXPEDITIONS[enName];
        if (exp) {
            const pair = zh ? exp.zh : exp.en;
            solarActions.innerHTML = '';
            const a = document.createElement('a');
            a.className = 'info-expedition-cta';
            a.href = exp.href;
            const left = document.createElement('span');
            const title = document.createElement('span');
            title.textContent = pair[0];
            const sub = document.createElement('small');
            sub.textContent = pair[1];
            left.append(title, sub);
            const arrow = document.createElement('span');
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '↗';
            a.append(left, arrow);
            a.addEventListener('click', () => {
                trackExperienceEvent('solar_module_click', { module_type: 'expedition', target_path: exp.href, source: 'info-panel' });
            });
            solarActions.appendChild(a);
            solarActions.hidden = false;
        } else {
            solarActions.innerHTML = '';
            solarActions.hidden = true;
        }
    }
    document.getElementById('info-panel').style.display = 'block';
}

// Official, local observation plates for the deep-sky targets. These
// are intentionally kept beside the panel renderer so the image is requested
// only after a visitor selects a target and opens its details disclosure.
const OBSERVATION_PHOTOS = Object.freeze({
    GalacticCenter: {
        image: 'textures/observations/opo0928e.jpg',
        source: 'https://esahubble.org/images/opo0928e/',
        field: '20.99 × 9.99′',
        instrument: 'Hubble · NICMOS',
        band: 'Pa-α 1.87 μm · 1.90 μm',
        processing: {
            en: 'Near-infrared observation with composite colours.', zh: '近红外观测图，经过合成色处理。',
            pt: 'Observação no infravermelho próximo com cores compostas.', es: 'Observación en infrarrojo cercano con colores compuestos.'
        },
        credit: 'NASA, ESA, Q.D. Wang (Univ. of Massachusetts, Amherst, USA) and STScI',
        alt: { en: 'Hubble near-infrared view of the Galactic Center', zh: '哈勃望远镜拍摄的银河系中心近红外图像', pt: 'Vista infravermelha do centro galáctico pelo Hubble', es: 'Vista infrarroja del centro galáctico por Hubble' }
    },
    AndromedaGalaxy: {
        image: 'textures/observations/heic1502a.jpg',
        source: 'https://esahubble.org/images/heic1502a/',
        field: '57.98 × 18.54′',
        instrument: 'Hubble · ACS',
        band: 'b 475 nm · I 814 nm',
        processing: {
            en: 'A cropped section of the PHAT mosaic with processed composite colours.', zh: 'PHAT 拼接图的局部视场，经过合成色处理。',
            pt: 'Recorte do mosaico PHAT com cores compostas processadas.', es: 'Recorte del mosaico PHAT con colores compuestos procesados.'
        },
        credit: 'NASA, ESA, J. Dalcanton (University of Washington, USA), B. F. Williams (University of Washington, USA), L. C. Johnson (University of Washington, USA), the PHAT team, and R. Gendler',
        alt: { en: 'Hubble view of the Andromeda Galaxy', zh: '哈勃望远镜拍摄的仙女座星系图像', pt: 'Vista do Hubble da galáxia de Andrômeda', es: 'Vista de Hubble de la galaxia de Andrómeda' }
    },
    TriangulumGalaxy: {
        image: 'textures/observations/eso1424a.jpg',
        source: 'https://www.eso.org/public/images/eso1424a/',
        field: '68.01 × 57.04′',
        instrument: 'ESO VST · OmegaCAM',
        band: { en: 'g · r · H-alpha', zh: 'g · r · Hα', pt: 'g · r · H-alfa', es: 'g · r · H-alfa' },
        processing: {
            en: 'Wide-field optical survey image of M33. The colours are processed from VST OmegaCAM g, r and H-alpha observations.',
            zh: 'M33 的宽场光学巡天图像，颜色由 VST OmegaCAM 的 g、r 和 Hα 观测数据处理得到。',
            pt: 'Imagem óptica de campo amplo de M33. As cores foram processadas a partir das observações g, r e H-alfa do OmegaCAM do VST.',
            es: 'Imagen óptica de campo amplio de M33. Los colores se procesaron a partir de observaciones g, r y H-alfa de OmegaCAM en el VST.'
        },
        credit: 'ESO',
        alt: { en: 'Wide-field ESO VST image of the Triangulum Galaxy M33', zh: 'ESO VST 拍摄的三角座星系 M33 宽场图像', pt: 'Imagem de campo amplo da galáxia do Triângulo M33 pelo ESO VST', es: 'Imagen de campo amplio de la galaxia del Triángulo M33 por ESO VST' }
    },
    OrionNebula: {
        image: 'textures/observations/opo9424a.jpg',
        source: 'https://esahubble.org/images/opo9424a/',
        field: '2.48 × 2.49′',
        instrument: 'Hubble · WFPC2',
        band: '[O III] 502 nm · H-alpha 656 nm · [N II] 658 nm',
        processing: {
            en: 'Local narrowband field shown as a processed composite; it is not a naked-eye colour view.', zh: '局部窄带视场的合成色图像，不等同于肉眼看到的颜色。',
            pt: 'Campo local de banda estreita em composição processada; não representa as cores a olho nu.', es: 'Campo local de banda estrecha con composición procesada; no representa los colores a simple vista.'
        },
        credit: "C.R. O'Dell/Rice University NASA/ESA",
        alt: { en: 'Hubble image of the Orion Nebula', zh: '哈勃望远镜拍摄的猎户座大星云图像', pt: 'Imagem do Hubble da nebulosa de Órion', es: 'Imagen de Hubble de la nebulosa de Orión' }
    },
    Pleiades: {
        image: 'textures/observations/opo0036a.jpg',
        source: 'https://esahubble.org/images/opo0036a/',
        field: '0.49 × 0.55′',
        instrument: 'Hubble · WFPC2',
        band: 'B 439 nm · V 555 nm · I 814 nm',
        processing: {
            en: 'A local field around the Merope reflection nebula with processed composite colours.', zh: '昴星团梅罗普反射星云附近的局部视场，经过合成色处理。',
            pt: 'Campo local da nebulosa de reflexão de Merope com cores compostas processadas.', es: 'Campo local de la nebulosa de reflexión de Merope con colores compuestos procesados.'
        },
        credit: 'NASA/ESA and The Hubble Heritage Team (STScI/AURA), George Herbig and Theodore Simon (University of Hawaii).',
        alt: { en: 'Hubble view of the Merope reflection nebula in the Pleiades', zh: '哈勃望远镜拍摄的昴星团梅罗普反射星云局部图像', pt: 'Vista do Hubble da nebulosa de reflexão de Merope nas Plêiades', es: 'Vista de Hubble de la nebulosa de reflexión de Merope en las Pléyades' }
    },
    CarinaNebula: {
        image: 'textures/observations/carina-wide-eso1208dc.jpg',
        source: 'https://www.eso.org/public/images/eso1208dc/',
        field: '23.23 × 15.84′',
        dimensions: '1280 × 873 px',
        orientation: {
            en: 'North is up and East is to the left in the official ESO image.',
            zh: '沿用 ESO 官方原图方向，北方朝上、东方在左侧。',
            pt: 'Na imagem oficial do ESO, o norte está para cima e o leste para a esquerda.',
            es: 'En la imagen oficial de ESO, el norte está arriba y el este a la izquierda.'
        },
        instrument: 'ESO',
        band: { en: 'Optical composite', zh: '光学合成', pt: 'Composição óptica', es: 'Composición óptica' },
        processing: {
            en: 'Wide-field colour composite showing Eta Carinae, the Keyhole Nebula, Trumpler 14 and Collinder 228.', zh: '宽场彩色合成图，展示海山二、钥匙孔星云、Trumpler 14 和 Collinder 228。',
            pt: 'Composição colorida de campo amplo que mostra Eta Carinae, a Nebulosa Keyhole, Trumpler 14 e Collinder 228.', es: 'Composición colorida de campo amplio con Eta Carinae, la nebulosa Keyhole, Trumpler 14 y Collinder 228.'
        },
        credit: 'ESO',
        alt: { en: 'Wide-field ESO colour composite of the Carina Nebula', zh: 'ESO 船底座大星云宽场彩色合成图', pt: 'Composição colorida de campo amplo da nebulosa de Carina pelo ESO', es: 'Composición colorida de campo amplio de la nebulosa de Carina por ESO' }
    },
    CosmicCliffs: {
        image: 'textures/observations/carinanebula3.jpg',
        source: 'https://esawebb.org/images/carinanebula3/',
        field: '7.29 × 4.23′',
        dimensions: '1280 × 742 px',
        orientation: {
            en: 'North is 103.0° right of vertical in the official ESA/Webb image.',
            zh: '沿用 ESA/Webb 官方原图方向，北方位于垂直方向右侧 103.0°。',
            pt: 'Na imagem oficial ESA/Webb, o norte está 103,0° à direita da vertical.',
            es: 'En la imagen oficial de ESA/Webb, el norte está 103,0° a la derecha de la vertical.'
        },
        instrument: 'Webb · NIRCam',
        band: 'Pa-α 1.87 μm · 4.44 μm · H₂ 4.7 μm',
        processing: {
            en: 'This NGC 3324 detail maps 4.7 μm to red, 4.44 μm to green and 1.87 μm to blue. It shows jets and outflows within the Cosmic Cliffs.',
            zh: '这张 NGC 3324 局部图将 4.7、4.44 和 1.87 微米分别映射为红、绿、蓝，展示宇宙悬崖中的喷流和外流。',
            pt: 'Este detalhe de NGC 3324 mapeia 4,7 μm para vermelho, 4,44 μm para verde e 1,87 μm para azul. Ele mostra jatos e fluxos nos Penhascos Cósmicos.',
            es: 'Este detalle de NGC 3324 asigna 4,7 μm al rojo, 4,44 μm al verde y 1,87 μm al azul. Muestra chorros y flujos en los Acantilados Cósmicos.'
        },
        credit: 'NASA, ESA, CSA, and STScI, J. DePasquale (STScI)',
        alt: { en: 'Webb NIRCam narrowband view of jets in the Cosmic Cliffs of NGC 3324', zh: '韦布望远镜 NIRCam 拍摄的 NGC 3324 宇宙悬崖喷流窄带图像', pt: 'Imagem NIRCam de banda estreita do Webb com jatos nos Penhascos Cósmicos de NGC 3324', es: 'Imagen NIRCam de banda estrecha de Webb con chorros en los Acantilados Cósmicos de NGC 3324' }
    },
    PillarsOfCreation: {
        image: 'textures/nurseries/weic2218d.jpg',
        source: 'https://esawebb.org/images/weic2218d/',
        field: '≈ 3.57′ × 3.36′',
        orientation: {
            en: 'North is about 7° to the right of vertical. In the comparison, the MIRI frame’s right side is cropped to match NIRCam.',
            zh: '北向从正上方往右偏约 7°。对照时裁去 MIRI 图像右侧的窄边，匹配 NIRCam 的视场。',
            pt: 'O norte fica cerca de 7° à direita da vertical. Na comparação, o lado direito da imagem MIRI é recortado para coincidir com a NIRCam.',
            es: 'El norte está unos 7° a la derecha de la vertical. En la comparación se recorta el borde derecho de la imagen MIRI para igualar el campo de NIRCam.'
        },
        instrument: 'Webb · NIRCam',
        band: {
            en: 'Near-infrared multi-filter composite',
            zh: '近红外多滤镜合成',
            pt: 'Composição infravermelha próxima em vários filtros',
            es: 'Composición infrarroja cercana de varios filtros'
        },
        processing: {
            en: 'A near-infrared multi-filter composite of the Pillars of Creation in the Eagle Nebula. The vivid colours encode different wavelengths and are not natural naked-eye colours.',
            zh: '鹰状星云创生之柱的近红外多滤镜合成图。鲜艳色彩编码了不同波长，并不是肉眼看到的自然色。',
            pt: 'Composição infravermelha próxima em vários filtros dos Pilares da Criação na Nebulosa da Águia. As cores vivas codificam diferentes comprimentos de onda e não são cores naturais a olho nu.',
            es: 'Composición infrarroja cercana de varios filtros de los Pilares de la Creación en la Nebulosa del Águila. Los colores intensos codifican distintas longitudes de onda y no son colores naturales a simple vista.'
        },
        credit: 'NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)',
        alt: {
            en: 'Webb NIRCam view of the Pillars of Creation in the Eagle Nebula',
            zh: '韦布望远镜 NIRCam 拍摄的鹰状星云创生之柱',
            pt: 'Vista NIRCam do Webb dos Pilares da Criação na Nebulosa da Águia',
            es: 'Vista NIRCam de Webb de los Pilares de la Creación en la Nebulosa del Águila'
        }
    },
    RingNebula: {
        image: 'textures/nurseries/weic2320b.jpg',
        source: 'https://esawebb.org/images/weic2320b/',
        field: '2.14′ × 2.17′',
        instrument: 'Webb · NIRCam',
        band: {
            en: 'Near-infrared multi-filter composite',
            zh: '近红外多滤镜合成',
            pt: 'Composição infravermelha próxima em vários filtros',
            es: 'Composición infrarroja cercana de varios filtros'
        },
        processing: {
            en: 'Webb’s near-infrared image reveals fine filaments in this planetary nebula, a shell of gas expelled by a Sun-like star.',
            zh: '韦布望远镜的近红外图像揭示了气体外壳中的细密丝状结构。这些气体来自一颗步入晚年的类太阳恒星。',
            pt: 'A imagem do Webb no infravermelho próximo mostra filamentos na camada de gás expelida por uma estrela semelhante ao Sol.',
            es: 'La imagen del Webb en el infrarrojo cercano muestra filamentos en la capa de gas expulsada por una estrella similar al Sol.'
        },
        credit: 'ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson',
        alt: {
            en: 'Webb NIRCam view of the Ring Nebula in Lyra',
            zh: '韦布望远镜 NIRCam 拍摄的天琴座环状星云',
            pt: 'Vista NIRCam do Webb da Nebulosa do Anel na Lira',
            es: 'Vista NIRCam de Webb de la Nebulosa del Anillo en Lira'
        }
    },
    LMC: {
        image: 'textures/observations/lmc-schmidt-1986-6000p.jpg',
        source: 'https://www.eso.org/public/images/lmc-schmidt-1986-6000p/',
        field: '242.21 × 264.71′',
        instrument: 'ESO Schmidt · 1 m',
        band: { en: 'Optical; the page does not list individual central wavelengths.', zh: '光学波段；官方页面未列出单独的中心波长。', pt: 'Óptico; a página não lista comprimentos de onda centrais individuais.', es: 'Óptico; la página no indica longitudes de onda centrales individuales.' },
        processing: {
            en: 'Wide-field optical survey image; colours are processed for the observation.', zh: '宽场光学巡天图像，颜色经过观测数据处理。',
            pt: 'Imagem óptica de campo amplo; as cores foram processadas para a observação.', es: 'Imagen óptica de campo amplio; los colores fueron procesados para la observación.'
        },
        credit: 'ESO',
        alt: { en: 'Wide-field optical image of the Large Magellanic Cloud', zh: '大麦哲伦云宽场光学图像', pt: 'Imagem óptica de campo amplo da Grande Nuvem de Magalhães', es: 'Imagen óptica de campo amplio de la Gran Nube de Magallanes' }
    },
    SMC: {
        image: 'textures/observations/eso1008b.jpg',
        source: 'https://www.eso.org/public/images/eso1008b/',
        field: '222.57 × 231.42′',
        instrument: 'Digitized Sky Survey 2',
        band: 'B · R',
        processing: {
            en: 'Wide-field two-band optical survey composite centred on NGC 346.', zh: '以 NGC 346 为中心的宽场双波段光学巡天合成图。',
            pt: 'Composição óptica de campo amplo em duas bandas, centrada em NGC 346.', es: 'Composición óptica de campo amplio en dos bandas, centrada en NGC 346.'
        },
        credit: 'ESO/Digitized Sky Survey 2. Acknowledgements: Davide De Martin',
        alt: { en: 'Wide-field optical image of the Small Magellanic Cloud', zh: '小麦哲伦云宽场光学图像', pt: 'Imagem óptica de campo amplo da Pequena Nuvem de Magalhães', es: 'Imagen óptica de campo amplio de la Pequeña Nube de Magallanes' }
    },
    CassiopeiaA: {
        image: 'textures/casa.jpg',
        source: 'https://www.chandra.harvard.edu/photo/2019/firstlight/index.html',
        field: '≈ 8.4′',
        dimensions: '864 × 645 px',
        orientation: {
            en: 'Original official orientation; Chandra does not publish a north/east compass for this image.',
            zh: '沿用 NASA 官方原图方向；钱德拉官方页面未为此图发布北/东方向罗盘。',
            pt: 'Orientação original oficial; a Chandra não publica uma bússola norte/leste para esta imagem.',
            es: 'Orientación oficial original; Chandra no publica una brújula de norte/este para esta imagen.'
        },
        instrument: 'Chandra ACIS + Hubble',
        band: {
            en: 'X-rays 0.5–1.5 / 1.5–2.5 / 4.0–6.0 keV + optical',
            zh: 'X 射线 0.5–1.5 / 1.5–2.5 / 4.0–6.0 keV + 光学',
            pt: 'Raios X 0,5–1,5 / 1,5–2,5 / 4,0–6,0 keV + óptico',
            es: 'Rayos X 0,5–1,5 / 1,5–2,5 / 4,0–6,0 keV + óptico'
        },
        processing: {
            en: 'X-ray energy bands are combined with optical filaments. The colours are a processed composite.',
            zh: '钱德拉不同能段的 X 射线与光学细丝合成为一张处理后的合成图。颜色不是肉眼看到的自然色。',
            pt: 'As bandas de energia de raios X são combinadas com filamentos ópticos. As cores formam uma composição processada.',
            es: 'Las bandas de energía de rayos X se combinan con filamentos ópticos. Los colores son una composición procesada.'
        },
        credit: 'X-ray: NASA/CXC/RIKEN/T. Sato et al.; Optical: NASA/STScI',
        usage: 'https://chandra.si.edu/photo/image_use.html',
        usageLabel: { en: 'Image use', zh: '使用说明', pt: 'Uso da imagem', es: 'Uso de la imagen' },
        alt: {
            en: 'Cassiopeia A supernova remnant in X-ray and optical light',
            zh: '仙后座 A 超新星遗迹的 X 射线与光学合成图',
            pt: 'Remanescente Cassiopeia A em raios X e luz óptica',
            es: 'Remanente Cassiopeia A en rayos X y luz óptica'
        }
    },
    CrabNebula: {
        image: 'textures/crab3d_xray.jpg',
        source: 'https://chandra.harvard.edu/photo/2020/crab3d/more.html',
        field: '≈ 4.6′',
        instrument: 'Chandra',
        band: { en: 'X-rays', zh: 'X 射线', pt: 'Raios X', es: 'Rayos X' },
        processing: {
            en: 'Blue represents X-ray emission in the inner nebula.', zh: '蓝色表示星云内区的 X 射线辐射。',
            pt: 'O azul representa a emissão de raios X no interior da nebulosa.', es: 'El azul representa la emisión de rayos X en el interior de la nebulosa.'
        },
        credit: 'NASA/CXC/SAO',
        usage: 'https://chandra.si.edu/photo/image_use.html',
        usageLabel: { en: 'Image use', zh: '使用说明', pt: 'Uso da imagem', es: 'Uso de la imagen' },
        alt: { en: 'X-ray rings and jets around the Crab pulsar', zh: '蟹状星云脉冲星周围的 X 射线环和喷流', pt: 'Anéis e jatos de raios X ao redor do pulsar do Caranguejo', es: 'Anillos y chorros de rayos X alrededor del púlsar del Cangrejo' }
    },
    Coalsack: {
        image: 'textures/observations/eso1539a.jpg',
        source: 'https://www.eso.org/public/images/eso1539a/',
        field: '34.02 × 37.71′',
        instrument: 'MPG/ESO 2.2 m · WFI',
        band: 'V · Rc · I',
        processing: {
            en: 'Local optical and infrared composite; the dark cloud appears by blocking background starlight.', zh: '局部光学与红外合成图；暗云通过遮挡背景星光显现。',
            pt: 'Composição local óptica e infravermelha; a nuvem escura aparece ao bloquear a luz estelar de fundo.', es: 'Composición local óptica e infrarroja; la nube oscura aparece al bloquear la luz estelar de fondo.'
        },
        credit: 'ESO',
        alt: { en: 'Wide-field view of the Coalsack dark nebula', zh: '煤袋暗星云宽场图像', pt: 'Vista de campo amplo da nebulosa escura Saco de Carvão', es: 'Vista de campo amplio de la nebulosa oscura Saco de Carbón' }
    },
    HorseheadNebula: {
        image: 'textures/observations/heic1307a.jpg',
        source: 'https://esahubble.org/images/heic1307a/',
        field: '5.78 × 6.04′',
        dimensions: '1280 × 1338 px',
        orientation: {
            en: 'North is 103.0° left of vertical in the official ESA/Hubble image.',
            zh: '沿用 ESA/Hubble 官方原图方向，北方位于垂直方向左侧 103.0°。',
            pt: 'Na imagem oficial da ESA/Hubble, o norte fica 103,0° à esquerda da vertical.',
            es: 'En la imagen oficial de ESA/Hubble, el norte está 103,0° a la izquierda de la vertical.'
        },
        instrument: 'Hubble · WFC3',
        band: 'J 1.1 μm · H 1.6 μm',
        processing: {
            en: 'Infrared light passes through some dust to reveal folds in the cloud. Colours represent two infrared filters.',
            zh: '红外光能穿透部分尘埃，让云中的褶皱显现出来。图像颜色来自两个红外滤镜的观测数据。',
            pt: 'O infravermelho atravessa parte da poeira e revela dobras na nuvem. As cores representam dois filtros infravermelhos.',
            es: 'El infrarrojo atraviesa parte del polvo y revela pliegues de la nube. Los colores representan dos filtros infrarrojos.'
        },
        credit: 'NASA, ESA, and the Hubble Heritage Team (AURA/STScI)',
        alt: {
            en: 'Hubble infrared view of the Horsehead Nebula (Barnard 33)',
            zh: '哈勃望远镜拍摄的马头星云红外图像',
            pt: 'Vista infravermelha do Hubble da Nebulosa Cabeça de Cavalo',
            es: 'Vista infrarroja de Hubble de la Nebulosa Cabeza de Caballo'
        }
    },
    ButterflyNebula: {
        image: 'textures/observations/heic0910h.jpg',
        source: 'https://esahubble.org/images/heic0910h/',
        field: '2.35 × 2.74′',
        dimensions: '1280 × 1492 px',
        orientation: {
            en: 'North is 128.4° right of vertical in the official ESA/Hubble image.',
            zh: '沿用 ESA/Hubble 官方原图方向，北方位于垂直方向右侧 128.4°。',
            pt: 'Na imagem oficial da ESA/Hubble, o norte fica 128,4° à direita da vertical.',
            es: 'En la imagen oficial de ESA/Hubble, el norte está 128,4° a la derecha de la vertical.'
        },
        instrument: 'Hubble · WFC3',
        band: 'UV 373 nm · He II 469 nm · [O III] 502 nm · Hα 656 nm · [N II] 658 nm · [S II] 673 nm',
        processing: {
            en: 'Ultraviolet and visible narrowband filters trace oxygen, helium, hydrogen, nitrogen and sulphur. The colours are a processed composite.',
            zh: '紫外与可见光窄带滤镜分别追踪氧、氦、氢、氮和硫，颜色经过合成色处理。',
            pt: 'Filtros ultravioleta e visíveis de banda estreita mostram oxigênio, hélio, hidrogênio, nitrogênio e enxofre. As cores são uma composição processada.',
            es: 'Filtros ultravioleta y visibles de banda estrecha muestran oxígeno, helio, hidrógeno, nitrógeno y azufre. Los colores son una composición procesada.'
        },
        credit: 'NASA, ESA and the Hubble SM4 ERO Team',
        alt: {
            en: 'Hubble image of the Butterfly Nebula (NGC 6302)',
            zh: '哈勃望远镜拍摄的蝴蝶星云图像',
            pt: 'Imagem do Hubble da Nebulosa da Borboleta',
            es: 'Imagen de Hubble de la Nebulosa de la Mariposa'
        }
    },
    Westerlund2: {
        image: 'textures/observations/heic1509a.jpg',
        source: 'https://esahubble.org/images/heic1509a/',
        field: '7.44 × 5.57′',
        dimensions: '1280 × 959 px',
        orientation: {
            en: 'North is 8.8° left of vertical in the official ESA/Hubble image.',
            zh: '沿用 ESA/Hubble 官方原图方向，北方位于垂直方向左侧 8.8°。',
            pt: 'Na imagem oficial da ESA/Hubble, o norte fica 8,8° à esquerda da vertical.',
            es: 'En la imagen oficial de ESA/Hubble, el norte está 8,8° a la izquierda de la vertical.'
        },
        instrument: 'Hubble · ACS + WFC3',
        band: 'V 555 nm · I 814 nm · J 1.25 μm',
        processing: {
            en: 'Visible and near-infrared observations combine the cluster’s dense stellar core with the surrounding dusty star-forming region.',
            zh: '可见光与近红外观测结合了星团致密核心和周围的尘埃恒星形成区。',
            pt: 'Observações visíveis e infravermelhas combinam o núcleo estelar denso com a região de formação estelar coberta de poeira.',
            es: 'Las observaciones visible e infrarroja combinan el núcleo estelar denso con la región de formación estelar cubierta de polvo.'
        },
        credit: 'NASA, ESA, the Hubble Heritage Team (STScI/AURA), A. Nota (ESA/STScI), and the Westerlund 2 Science Team',
        alt: {
            en: 'Hubble view of the young open cluster Westerlund 2',
            zh: '哈勃望远镜拍摄的年轻疏散星团韦斯特卢德 2',
            pt: 'Vista do Hubble do jovem aglomerado aberto Westerlund 2',
            es: 'Vista de Hubble del joven cúmulo abierto Westerlund 2'
        }
    },
    OmegaCentauri: {
        image: 'textures/observations/eso1119b.jpg',
        source: 'https://www.eso.org/public/images/eso1119b/',
        field: '50.88 × 50.88′',
        dimensions: '1280 × 1280 px',
        orientation: {
            en: 'North is up in the official ESO image.',
            zh: '沿用 ESO 官方原图方向，北方朝上。',
            pt: 'Na imagem oficial do ESO, o norte fica para cima.',
            es: 'En la imagen oficial de ESO, el norte está arriba.'
        },
        instrument: 'VST · OmegaCAM',
        band: 'G 480 nm · R 625 nm · I 770 nm',
        processing: {
            en: 'Wide-field optical survey composite containing roughly 300,000 stars and reaching the cluster’s faint outer regions.',
            zh: '宽场光学巡天合成图，包含约 30 万颗恒星，并延伸到星团暗淡的外围区域。',
            pt: 'Composição óptica de campo amplo com cerca de 300 mil estrelas, alcançando as regiões externas mais tênues do aglomerado.',
            es: 'Composición óptica de campo amplio con unas 300 000 estrellas que alcanza las regiones exteriores más débiles del cúmulo.'
        },
        credit: 'ESO/INAF-VST/OmegaCAM. Acknowledgement: A. Grado, L. Limatola/INAF-Capodimonte Observatory',
        alt: {
            en: 'ESO VST wide-field view of the globular cluster Omega Centauri',
            zh: 'ESO VST 拍摄的半人马座 ω 球状星团宽场图像',
            pt: 'Vista ampla do ESO VST do aglomerado globular Ômega Centauri',
            es: 'Vista amplia del VST de ESO del cúmulo globular Omega Centauri'
        }
    }
});

const OBSERVATION_LABELS = Object.freeze({
    vi: { zoom: 'Phóng to ảnh', close: 'Đóng', open: 'Ảnh qua kính thiên văn', heading: 'Ảnh quan sát chính thức', field: 'Trường nhìn', dimensions: 'Kích thước ảnh', orientation: 'Hướng ảnh', instrument: 'Thiết bị / kính thiên văn', band: 'Dải sóng / bộ lọc', credit: 'Ghi công', source: 'Nguồn chính thức ↗', license: 'CC BY 4.0', failure: 'Không tải được ảnh xem trước. Hãy mở nguồn chính thức bên dưới.' },
    fr: { zoom: 'Agrandir l’image', close: 'Fermer', open: 'Image du télescope', heading: 'Image d’observation officielle', field: 'Champ de vision', dimensions: 'Taille de l’image', orientation: 'Orientation', instrument: 'Instrument / télescope', band: 'Bande / filtres', credit: 'Crédit', source: 'Source officielle ↗', license: 'CC BY 4.0', failure: 'Impossible de charger l’aperçu. Consultez la source officielle ci-dessous.' },
    en: { zoom: 'Enlarge image', close: 'Close', open: 'Telescope image', heading: 'Official observation image', field: 'Field of view', dimensions: 'Image size', orientation: 'Orientation', instrument: 'Instrument / telescope', band: 'Band / filters', credit: 'Credit', source: 'Official source ↗', license: 'CC BY 4.0', failure: 'The local preview could not be loaded. Use the official source below.' },
    zh: { zoom: '放大观测图', close: '关闭', open: '望远镜观测图', heading: '官方观测图', field: '视场', dimensions: '图像尺寸', orientation: '图像方向', instrument: '仪器 / 望远镜', band: '波段 / 滤镜', credit: '署名', source: '官方来源 ↗', license: 'CC BY 4.0', failure: '本地预览加载失败，请打开下方的官方来源。' },
    pt: { zoom: 'Ampliar imagem', close: 'Fechar', open: 'Imagem do telescópio', heading: 'Imagem de observação oficial', field: 'Campo de visão', dimensions: 'Tamanho da imagem', orientation: 'Orientação', instrument: 'Instrumento / telescópio', band: 'Banda / filtros', credit: 'Crédito', source: 'Fonte oficial ↗', license: 'CC BY 4.0', failure: 'A prévia local não pôde ser carregada. Use a fonte oficial abaixo.' },
    es: { zoom: 'Ampliar imagen', close: 'Cerrar', open: 'Imagen del telescopio', heading: 'Imagen de observación oficial', field: 'Campo de visión', dimensions: 'Tamaño de imagen', orientation: 'Orientación', instrument: 'Instrumento / telescopio', band: 'Banda / filtros', credit: 'Crédito', source: 'Fuente oficial ↗', license: 'CC BY 4.0', failure: 'No se pudo cargar la vista previa local. Usa la fuente oficial de abajo.' }
});

function openObservationPreview(figure, credit, source, labels) {
    const dialog = document.createElement('dialog');
    dialog.className = 'observation-preview';
    dialog.setAttribute('aria-label', labels.heading);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'info-mini-btn';
    close.textContent = labels.close + ' ×';
    close.onclick = () => dialog.close();
    const preview = figure.cloneNode(true);
    const img = preview.querySelector('img');
    preview.querySelector('button').replaceWith(img);
    img.loading = 'eager';
    dialog.append(close, preview, credit.cloneNode(true), source.cloneNode(true));
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialog.showModal();
}

function renderObservationPhoto(item, skyFields, actionsEl) {
    // Official observation plate. The disclosure is deliberately created
    // after selection and the local image receives src only when opened.
    const previousObservation = document.getElementById('info-observation-photo');
    const keepObservationOpen = previousObservation?.open && previousObservation.dataset.target === item.id;
    previousObservation?.remove();
    const observation = OBSERVATION_PHOTOS[item.id];
    if (observation) {
        const language = SiteLanguage.read();
        const labels = OBSERVATION_LABELS[language] || OBSERVATION_LABELS.en;
        const localized = value => typeof value === 'string' ? value : (value[language] || SiteLanguage.t(value.en));
        const details = document.createElement('details');
        details.id = 'info-observation-photo';
        details.className = 'info-observation';
        details.dataset.target = item.id;

        const summary = document.createElement('summary');
        summary.textContent = labels.open;
        details.appendChild(summary);

        const body = document.createElement('div');
        body.className = 'info-observation-body';
        const heading = document.createElement('p');
        heading.className = 'info-observation-heading';
        heading.textContent = labels.heading;
        body.appendChild(heading);

        const status = document.createElement('p');
        status.className = 'info-observation-status';
        status.hidden = true;
        body.appendChild(status);

        const figure = document.createElement('figure');
        figure.className = 'info-observation-figure';
        const image = document.createElement('img');
        image.className = 'info-observation-image';
        image.loading = 'lazy';
        image.decoding = 'async';
        image.alt = observation.alt[language] || observation.alt.en;
        const caption = document.createElement('figcaption');
        caption.textContent = localized(observation.processing);
        const zoom = document.createElement('button');
        zoom.type = 'button';
        zoom.className = 'observation-zoom';
        zoom.title = labels.zoom;
        zoom.setAttribute('aria-label', labels.zoom);
        zoom.setAttribute('aria-haspopup', 'dialog');
        zoom.appendChild(image);
        figure.append(zoom, caption);
        body.appendChild(figure);

        const metadata = document.createElement('dl');
        metadata.className = 'info-observation-meta';
        const metadataRows = [
            [labels.field, observation.field],
            [labels.instrument, observation.instrument],
            [labels.band, localized(observation.band)]
        ];
        if (observation.dimensions) metadataRows.splice(1, 0, [labels.dimensions, observation.dimensions]);
        if (observation.orientation) metadataRows.splice(2, 0, [labels.orientation, localized(observation.orientation)]);
        for (const [label, value] of metadataRows) {
            const term = document.createElement('dt');
            term.textContent = label;
            const description = document.createElement('dd');
            description.textContent = value;
            metadata.append(term, description);
        }
        body.appendChild(metadata);

        const credit = document.createElement('p');
        credit.className = 'info-observation-credit';
        credit.append(document.createTextNode(`${labels.credit}: ${observation.credit} · `));
        const license = document.createElement('a');
        license.href = observation.usage || 'https://creativecommons.org/licenses/by/4.0/';
        license.target = '_blank';
        license.rel = 'noopener noreferrer';
        license.textContent = observation.usageLabel ? localized(observation.usageLabel) : labels.license;
        credit.appendChild(license);
        body.appendChild(credit);

        const source = document.createElement('p');
        source.className = 'info-observation-source';
        const sourceLink = document.createElement('a');
        sourceLink.href = observation.source;
        sourceLink.target = '_blank';
        sourceLink.rel = 'noopener noreferrer';
        sourceLink.textContent = labels.source;
        source.appendChild(sourceLink);
        body.appendChild(source);
        zoom.onclick = () => openObservationPreview(figure, credit, source, labels);
        details.appendChild(body);
        skyFields.insertBefore(details, actionsEl);

        let imageRequested = false;
        const loadObservationImage = () => {
            if (imageRequested) return;
            imageRequested = true;
            image.addEventListener('error', () => {
                zoom.hidden = true;
                status.hidden = false;
                status.textContent = labels.failure;
            }, { once: true });
            image.src = observation.image;
        };
        details.addEventListener('toggle', () => {
            if (details.open) loadObservationImage();
        });
        if (keepObservationOpen) {
            details.open = true;
            loadObservationImage();
        }
    }
}

function fillSkyObjectInfo(item) {
    const solarFields = document.getElementById('info-solar-fields');
    const skyFields = document.getElementById('info-sky-fields');
    if (!skyFields || !item) return;
    lastInspected = { kind: 'sky', data: item };
    refreshAssetNote();
    if (solarFields) solarFields.hidden = true;
    skyFields.hidden = false;

    const zh = isZh();
    const language = ['zh', 'pt', 'es', 'vi', 'fr'].includes(window.UI_LANG) ? window.UI_LANG : 'en';
    const badge = document.getElementById('info-badge');
    const kindLabelsEn = {
        star: 'Deep Space · Star',
        constellation: 'IAU Constellation',
        asterism: 'Star Pattern',
        deepsky: `Deep Space · ${item.category || 'Nebula'}`
    };
    const kindLabelsZh = {
        star: '深空探索 · 恒星',
        constellation: 'IAU 官方星座',
        asterism: '著名星群',
        deepsky: `深空天体 · ${item.kindZh || '星云'}`
    };
    if (badge) {
        badge.textContent = (zh ? kindLabelsZh : kindLabelsEn)[item.kind] || (zh ? '深空探索' : 'Deep Space');
        badge.hidden = false;
    }

    document.getElementById('info-title').innerText = zh ? (item.zh || item.en) : item.en;

    const subtitleEl = document.getElementById('info-sky-subtitle');
    if (item.kind === 'star') {
        if (zh) {
            subtitleEl.textContent = [item.bayer, item.constellationZh ? `位于${item.constellationZh}` : '', `视星等 ${item.mag}`].filter(Boolean).join(' · ');
        } else {
            subtitleEl.textContent = [item.bayer, item.constellationEn ? `In ${item.constellationEn}` : '', `Mag ${item.mag}`].filter(Boolean).join(' · ');
        }
    } else if (item.kind === 'constellation') {
        subtitleEl.textContent = zh
            ? `星座缩写 ${item.id}`
            : [item.id, item.meaning ? `“${item.meaning}”` : 'Official IAU sky region'].filter(Boolean).join(' · ');
    } else {
        subtitleEl.textContent = zh
            ? (item.kind === 'asterism' ? '经典夜空认星路标' : (item.kindZh || '深空地标'))
            : (item.kind === 'asterism' ? 'Classic sky landmark pattern' : (item.category || 'Deep-sky object'));
    }

    for (const id of [
        'crab-explore', 'casa-explore', 'orion-explore', 'cliffs-explore', 'pillars-explore', 'ring-explore',
        'horsehead-observatory', 'butterfly-observatory', 'westerlund2-observatory', 'omega-centauri-observatory'
    ]) {
        document.getElementById(id)?.remove();
    }
    const expeditionCta = {
        OrionNebula: {
            id: 'orion-explore',
            href: 'orion-nebula.html?lang=',
            zh: '进入猎户座大星云 3D',
            key: 'Explore the Orion Nebula in 3D'
        },
        CosmicCliffs: {
            id: 'cliffs-explore',
            href: 'cosmic-cliffs.html?lang=',
            zh: '进入宇宙悬崖 3D',
            key: 'Explore the Cosmic Cliffs in 3D'
        },
        PillarsOfCreation: {
            id: 'pillars-explore',
            href: 'pillars-of-creation.html?lang=',
            zh: '进入创生之柱 3D',
            key: 'Explore the Pillars of Creation in 3D'
        },
        RingNebula: {
            id: 'ring-explore',
            href: 'ring-nebula.html?lang=',
            zh: '进入环状星云 3D',
            key: 'Explore the Ring Nebula in 3D'
        },
        CrabNebula: {
            id: 'crab-explore',
            href: 'crab-nebula.html?lang=',
            zh: '进入蟹状星云 3D',
            key: 'Explore the Crab Nebula in 3D'
        },
        CassiopeiaA: {
            id: 'casa-explore',
            href: 'cassiopeia-a.html?lang=',
            zh: '进入仙后座 A 3D',
            key: 'Explore Cassiopeia A in 3D'
        }
    }[item.id];
    if (expeditionCta) {
        const enter = document.createElement('a');
        enter.id = expeditionCta.id;
        enter.className = 'info-expedition-cta';
        enter.href = expeditionCta.href + window.UI_LANG;
        enter.textContent = zh ? expeditionCta.zh : SiteLanguage.t(expeditionCta.key);
        subtitleEl.after(enter);
    }
    const observationCta = {
        HorseheadNebula: {
            id: 'horsehead-observatory',
            zh: '查看马头星云高清观测图',
            key: 'View the high-resolution Horsehead Nebula observation'
        },
        ButterflyNebula: {
            id: 'butterfly-observatory',
            zh: '查看蝴蝶星云高清观测图',
            key: 'View the high-resolution Butterfly Nebula observation'
        },
        Westerlund2: {
            id: 'westerlund2-observatory',
            zh: '查看韦斯特卢德 2 高清观测图',
            key: 'View the high-resolution Westerlund 2 observation'
        },
        OmegaCentauri: {
            id: 'omega-centauri-observatory',
            zh: '查看半人马座 ω 星团高清观测图',
            key: 'View the high-resolution Omega Centauri observation'
        }
    }[item.id];
    if (observationCta) {
        const enter = document.createElement('a');
        const lang = SiteLanguage.read();
        enter.id = observationCta.id;
        enter.className = 'info-expedition-cta info-observation-cta';
        enter.href = 'observatory.html?' + new URLSearchParams({ target: item.id, from: 'sky', lang });
        enter.textContent = lang === 'zh' ? observationCta.zh : SiteLanguage.t(observationCta.key);
        subtitleEl.after(enter);
    }

    // 1. 光的时间胶囊（按当前语言单语清晰展示）
    const capsule = document.getElementById('info-light-capsule');
    if (item.ly && window.SkyCatalog) {
        const info = window.SkyCatalog.describeLightTravel(item.ly);
        const lyFormatted = zh
            ? (item.ly >= 10000 ? `${(item.ly / 10000).toFixed(item.ly >= 1000000 ? 0 : 1)} 万光年` : `${(item.ly >= 100 ? Math.round(item.ly).toLocaleString() : item.ly)} 光年`)
            : (item.ly >= 1000000 ? `${(item.ly / 1000000).toFixed(2)}M light-years` : `${(item.ly >= 100 ? Math.round(item.ly).toLocaleString() : item.ly)} light-years`);
        document.getElementById('info-sky-distance').textContent = lyFormatted;
        document.getElementById('info-sky-travel').textContent = info ? (zh ? info.travelZh : info.travelEn) : '';
        document.getElementById('info-sky-era').textContent = info ? (zh ? info.eraZh : info.eraEn) : '';

        const hereLabelEn = item.ly >= 1000000 ? `${(item.ly / 1000000).toFixed(1)}M yr` : item.ly >= 1000 ? `${(item.ly / 1000).toFixed(1)}k yr` : `${item.ly} yr`;
        const hereLabelZh = item.ly >= 10000 ? `${(item.ly / 10000).toFixed(item.ly >= 1000000 ? 0 : 1)}万年` : `${item.ly}年`;
        const steps = zh
            ? [
                ['地球', '8.3分', false],
                ['海王星', '4.2时', false],
                ['比邻星', '4.25年', item.id === 'ProximaCentauri'],
                [item.id === 'ProximaCentauri' ? '天狼星' : '当前目标', item.id === 'ProximaCentauri' ? '8.6年' : hereLabelZh, item.id !== 'ProximaCentauri']
            ]
            : [
                ['Earth', '8.3 min', false],
                ['Neptune', '4.2 hr', false],
                ['Proxima', '4.25 yr', item.id === 'ProximaCentauri'],
                [item.id === 'ProximaCentauri' ? 'Sirius' : 'Selected', item.id === 'ProximaCentauri' ? '8.6 yr' : hereLabelEn, item.id !== 'ProximaCentauri']
            ];
        const ladder = document.getElementById('info-scale-ladder');
        ladder.innerHTML = '';
        for (const [label, val, active] of steps) {
            const step = document.createElement('span');
            step.className = active ? 'ladder-step active' : 'ladder-step';
            const strong = document.createElement('strong');
            strong.textContent = val;
            const small = document.createElement('small');
            small.textContent = label;
            step.append(strong, small);
            ladder.appendChild(step);
        }
        capsule.hidden = false;
    } else {
        capsule.hidden = true;
    }

    // 2. 与太阳真实颜色及直径比例对比（恒星）
    const compareEl = document.getElementById('info-star-compare');
    if (item.kind === 'star' && item.rSun && item.temp) {
        const sunDisc = document.getElementById('compare-sun-disc');
        const starDisc = document.getElementById('compare-star-disc');
        const sunLabel = document.getElementById('compare-sun-label');
        const ratio = item.rSun;
        let sunPx = 18, starPx = 18;
        if (ratio >= 1) {
            starPx = Math.min(54, Math.max(19, 18 * Math.pow(ratio, 0.34)));
            sunPx = ratio > 30 ? Math.max(6, Math.round(54 / Math.pow(ratio, 0.42))) : 18;
        } else {
            sunPx = 28;
            starPx = Math.max(7, Math.round(28 * Math.pow(ratio, 0.65)));
        }
        const starColor = kelvinToCssRgb(item.temp);
        const sunColor = kelvinToCssRgb(5772);
        sunDisc.style.width = `${sunPx}px`;
        sunDisc.style.height = `${sunPx}px`;
        sunDisc.style.background = sunColor;
        sunDisc.style.boxShadow = `0 0 ${Math.max(8, sunPx * 0.6)}px ${sunColor}`;

        starDisc.style.width = `${starPx}px`;
        starDisc.style.height = `${starPx}px`;
        starDisc.style.background = starColor;
        starDisc.style.boxShadow = `0 0 ${Math.max(10, starPx * 0.75)}px ${starColor}`;

        const ratioText = ratio >= 10 ? `~${Math.round(ratio)}×` : `${ratio}×`;
        if (sunLabel) sunLabel.textContent = zh ? '太阳 · 1×' : 'Sun · 1×';
        document.getElementById('compare-star-label').textContent = `${zh ? (item.zh || item.en) : item.en} · ${ratioText}`;
        document.getElementById('compare-star-meta').textContent = zh
            ? `表面温度约 ${item.temp.toLocaleString()} K（太阳 5,772 K）· 直径约为太阳的 ${ratioText}`
            : `Surface ~${item.temp.toLocaleString()} K (Sun: 5,772 K) · Diameter ${ratioText} Sun`;
        compareEl.hidden = false;
    } else {
        compareEl.hidden = true;
    }

    // 3. 通俗单语看点
    const storyEl = document.getElementById('info-sky-story');
    let storyText = language === 'zh'
        ? (item.storyZh || item.storyEn || '')
        : language === 'pt'
            ? (item.storyPt || item.storyEn || '')
            : language === 'es'
                ? (item.storyEs || item.storyEn || '')
                : (item.storyEn || '');
    if (!storyText && item.kind === 'constellation' && window.SkyCatalog) {
        const members = window.SkyCatalog.STARS.filter(s => s.con === item.id).slice(0, 4);
        if (members.length) {
            storyText = zh
                ? `主要亮星：${members.map(m => `${m.zh}（${m.ly} 光年）`).join('、')}。同一星座的星星只是从太阳系看去方向相近，实际在三维深空中远近相差很大。`
                : `Brightest stars here: ${members.map(m => `${m.en} (${m.ly} ly)`).join(', ')}. Stars in a constellation appear together from our viewpoint, though they lie at very different distances in 3D space.`;
        }
    }
    storyEl.textContent = storyText;
    storyEl.hidden = !storyText;

    // 4. 关联操作按钮
    const actionsEl = document.getElementById('info-sky-actions');
    actionsEl.innerHTML = '';

    renderObservationPhoto(item, skyFields, actionsEl);

    if (item.kind === 'star' && item.con && window.SkyCatalog) {
        const con = window.SkyCatalog.getConstellation(item.con);
        if (con) {
            const conBtn = document.createElement('button');
            conBtn.type = 'button';
            conBtn.className = 'info-mini-btn';
            conBtn.textContent = zh ? `查看星座：${con.zh}` : `Constellation: ${con.en}`;
            conBtn.addEventListener('click', () => window.focusSkyObject && window.focusSkyObject(con, { source: 'info-constellation' }));
            actionsEl.appendChild(conBtn);
        }
    }
    if (item.kind === 'star' && Number.isFinite(Number(item.ly)) && Number(item.ly) <= 30 && item.id) {
        const nearby=document.createElement('a');
        nearby.className='info-mini-btn info-nearby-cta';
        const lang=SiteLanguage.read();
        const nearbyLabels={
            zh:'在近邻恒星地图中查看',
            pt:'Ver no mapa de estrelas próximas',
            es:'Ver en el mapa de estrellas cercanas',
            en:'View in nearby-star map'
        };
        nearby.textContent=nearbyLabels[lang] || nearbyLabels.en;
        nearby.href='nearby-stars.html?'+new URLSearchParams({lang,from:'sky',focus:item.id});
        nearby.addEventListener('click',()=>trackExperienceEvent('nearby_stars_open',{source:'sky-info',object_name:item.id}));
        actionsEl.appendChild(nearby);
    }
    if (item.id === 'GalacticCenter') {
        const galaxy=document.createElement('a');
        galaxy.className='info-mini-btn info-galaxy-cta';
        const galaxyLabels={
            zh:'进入银河系地图 · 探索银心',
            pt:'Abrir o mapa da Via Láctea · centro galáctico',
            es:'Abrir el mapa de la Vía Láctea · centro galáctico',
            en:'Open the Milky Way map · Galactic Center'
        };
        galaxy.textContent=galaxyLabels[SiteLanguage.read()]||galaxyLabels.en;
        galaxy.href='nearby-stars.html?'+new URLSearchParams({view:'galaxy',stop:'center',lang:SiteLanguage.read(),from:'sky',focus:'GalacticCenter'});
        galaxy.addEventListener('click',()=>trackExperienceEvent('galaxy_map_open',{source:'sky-info',object_name:item.id}));
        actionsEl.appendChild(galaxy);
    }
    if (LOCAL_GROUP_TARGETS.has(item.id)) {
        const local=document.createElement('a');
        local.className='info-mini-btn info-local-group-cta';
        local.textContent=LOCAL_GROUP_CTA_LABELS[SiteLanguage.read()] || LOCAL_GROUP_CTA_LABELS.en;
        local.href='local-group.html?'+new URLSearchParams({from:'sky',target:item.id,lang:SiteLanguage.read()});
        local.addEventListener('click',()=>trackExperienceEvent('local_group_open',{source:'sky-info',object_name:item.id}));
        actionsEl.appendChild(local);
    }
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'info-mini-btn';
    backBtn.textContent = zh ? '☉ 回到太阳系' : '☉ Return to Sun';
    backBtn.addEventListener('click', () => focusCelestialObject('Sun', { source: 'return-from-sky' }));
    actionsEl.appendChild(backBtn);

    document.getElementById('info-panel').style.display = 'block';
}

function findCelestialObject(name) {
    if (!name) return null;
    const normalizedName = String(name).toLowerCase();
    if (normalizedName === 'sun' && typeof sun !== 'undefined' && sun && sun.userData) {
        return { displayName: 'Sun', name: 'Sun', mesh: sun };
    }
    return celestialObjects.find(object => {
        const data = object.mesh && object.mesh.userData ? object.mesh.userData : object;
        return [object.displayName, object.name, data.displayName, data.name]
            .filter(Boolean)
            .some(value => String(value).toLowerCase() === normalizedName);
    }) || null;
}

function buildCurrentViewUrl() {
    const url = new URL(window.location.href);
    if (window.CURRENT_FOCUS) url.searchParams.set('focus', window.CURRENT_FOCUS);
    else {
        url.searchParams.delete('focus');
        if (window.INITIAL_PLANET) url.pathname = new URL('./', url).pathname;
    }
    if (window.SolarTimeline?.active()) url.searchParams.set('date', new Date(SolarTimeline.time()).toISOString());
    else url.searchParams.delete('date');
    if (url.searchParams.has('lang')) url.searchParams.set('lang', window.UI_LANG);
    return url;
}

function setDetailsExpanded(expanded) {
    const panel = document.getElementById('info-panel');
    const toggle = document.getElementById('info-toggle');
    panel.classList.toggle('folded', !expanded);
    panel.scrollTop = 0;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? (isZh() ? '收起' : 'Less') : (isZh() ? '详情' : 'Details');
}

let focusReturn = null;
let focusRequest = 0;
function syncFocusedView(name, source = 'unknown') {
    if (!name) return;
    focusRequest++;
    if (compactExplorer.matches && source.startsWith('canvas-')) setGuideVisible(false);
    setDetailsExpanded(true);
    window.ExplorerTools?.visit(name, source);
    window.CURRENT_FOCUS = name;
    window.ExplorerLibrary?.visit('planet:'+String(name).toLowerCase(), source!=='guided-tour' && pageParameters.get('embed')!=='1');
    focusReturn = source==='cosmos-search' ? document.getElementById('cosmos-search-input') :
        source==='planet-navigation' || source==='sky-quick-chip' ? document.activeElement : null;
    if(focusReturn) requestAnimationFrame(()=>{
        if(focusReturn && document.getElementById('info-panel').offsetHeight) document.getElementById('info-title').focus({preventScroll:true});
    });
    // 不再用 history.replaceState 改写 ?focus=：否则 GA4 增强型衡量会把每次点选行星/恒星都重复计成一次 page_view，
    // 导致首页浏览量虚高近 10 倍。分享和复制嵌入时由 buildCurrentViewUrl() 动态拼出 ?focus= 链接。
    document.querySelectorAll('[data-focus]').forEach(link => {
        if (link.getAttribute('data-focus').toLowerCase() === String(name).toLowerCase()) {
            link.dataset.selected = 'true';
        } else {
            delete link.dataset.selected;
        }
    });
    document.querySelectorAll('[data-sky-focus]').forEach(btn => {
        if (btn.getAttribute('data-sky-focus').toLowerCase() === String(name).toLowerCase()) {
            btn.dataset.selected = 'true';
        } else {
            delete btn.dataset.selected;
        }
    });
    trackExperienceEvent('solar_object_focus', { object_name: name, interaction_source: source });
}

function focusCelestialObject(name, options = {}) {
    const { duration = 1300, source = 'guide' } = options;
    const request = ++focusRequest;
    const target = findCelestialObject(name);
    if (!target?.mesh && !options.afterLoad && window.SKY_EXPLORER?.featuredAsteroids?.().some(item=>
        [item.name,item.displayName].some(label=>label.toLowerCase()===String(name).toLowerCase()))) {
        showToast(isZh() ? '正在加载小行星模型…' : SiteLanguage.t('Loading asteroid models…'));
        window.SKY_EXPLORER.ensureFeaturedAsteroid(name).then(()=>{
            // Another search, selection or return to overview takes priority over a slow download.
            if (request===focusRequest) {
                document.getElementById('action-toast')?.classList.remove('visible');
                focusCelestialObject(name,{...options,afterLoad:true});
            }
        });
        return true;
    }
    if (!target || !target.mesh) {
        if (typeof window.focusSkyObject === 'function' && window.focusSkyObject(name, options)) return true;
        const label = isZh() ? (window.SkyCatalog?.getSolarZh(name) || name) : name;
        showToast(isZh() ? `未在当前场景找到 ${label}。` : `Could not find ${name} in this scene.`);
        return false;
    }

    const data = target.mesh.userData || target;
    if (data.type && /belt/i.test(data.type)) return false;
    selectObject(target.mesh, data, { duration, source });
    return true;
}

function setGuideVisible(visible, record = true) {
    const panel = document.getElementById('experience-panel');
    const openButton = document.getElementById('panel-open');
    const quickSearch = document.getElementById('quick-search-open');
    if (!panel || !openButton) return;
    const changed = panel.hidden === visible;
    const restoreFocus = !visible && panel.contains(document.activeElement);
    document.body.classList.toggle('guide-open', visible);
    panel.classList.remove('touring');
    panel.hidden = !visible;
    openButton.hidden = visible;
    openButton.setAttribute('aria-expanded', String(visible));
    if (quickSearch) quickSearch.hidden = visible;
    if (visible && changed) panel.scrollTop = 0;
    if (restoreFocus) openButton.focus({ preventScroll: true });
    if (record && changed) trackExperienceEvent(visible ? 'solar_guide_open' : 'solar_guide_close');
}

function updateGuideLabel() {
    const open = document.getElementById('panel-open');
    open.textContent = compactExplorer.matches
        ? (isZh() ? '探索八个世界' : 'Explore 8 worlds')
        : (isZh() ? '探索指南' : 'Explore & learn');
}

function setupGuideLayout() {
    const controls = document.getElementById('scene-controls');
    const settings = document.getElementById('settings-popover');
    const bar = document.querySelector('.collapsed-bar');
    const panel = document.getElementById('experience-panel');
    const open = document.getElementById('panel-open');
    const close = document.getElementById('panel-close');
    const starMap = document.getElementById('starmap-toggle');
    const clean = document.getElementById('clean-view-toggle');
    const hub = document.getElementById('sky-hub-guide');
    const entries = panel.querySelector('.scale-entries');
    settings.prepend(...document.querySelectorAll('.time-control'));
    const actions = panel.querySelector('.primary-actions');
    let desktopGuide = true;

    // Keep the main destinations visible while the guide is closed.
    function arrange() {
        if (compactExplorer.matches) {
            desktopGuide = !panel.hidden;
            if (entries) entries.prepend(hub);
            bar.append(starMap, clean);
            panel.querySelector('.expeditions').after(actions);
        } else {
            controls.prepend(hub, starMap);
            controls.append(clean);
            panel.querySelector('.experience-copy').after(actions);
        }
        updateGuideLabel();
        setGuideVisible(!compactExplorer.matches && desktopGuide, false);
    }
    arrange();
    compactExplorer.addEventListener('change', arrange);

    function showGuide() {
        setGuideVisible(true);
        close.focus({ preventScroll: true });
    }
    open.addEventListener('click', showGuide);
    close.addEventListener('click', () => setGuideVisible(false));
    const head = panel.querySelector('.guide-head');
    for (const target of [open, head]) {
        let startY;
        target.addEventListener('pointerdown', event => {
            if (!compactExplorer.matches || !event.isPrimary || event.target !== target) return;
            startY = event.clientY;
            target.setPointerCapture(event.pointerId);
        });
        target.addEventListener('pointerup', event => {
            if (startY === undefined) return;
            const delta = event.clientY - startY;
            startY = undefined;
            if (target === head && delta > 45) setGuideVisible(false);
            if (target === open && delta < -45) showGuide();
        });
        target.addEventListener('pointercancel', () => { startY = undefined; });
    }
}

async function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return;
    }
    const textArea = document.createElement('textarea');
    textArea.value = value;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    textArea.remove();
}

async function shareCurrentView() {
    const focusName = window.CURRENT_FOCUS || 'the Solar System';
    const sky = window.CURRENT_FOCUS && window.SkyCatalog?.findSkyTarget(focusName);
    const displayName = isZh()
        ? (/^Asteroid \d+$/.test(focusName) ? focusName.replace('Asteroid ', '模拟小行星 ')
            : window.SkyCatalog?.getSolarZh(focusName) || sky?.zh || (window.CURRENT_FOCUS ? focusName : '太阳系'))
        : sky?.en || focusName;
    const lang = SiteLanguage.read();
    const localName = window.CURRENT_FOCUS ? SiteLanguage.t(displayName.replace(/^Asteroid (\d+)$/, 'Simulated asteroid $1')) : SiteLanguage.t('Solar System');
    const shareData = {
        title: lang === 'pt' || lang === 'es' || SiteLanguage.extended(lang) ? localName + ' — ' + SiteLanguage.t('3D Solar System') : isZh() ? `${displayName} — 三维太阳系` : `${displayName} — 3D Solar System`,
        text: lang === 'pt' ? 'Explore ' + localName + ' no Sistema Solar 3D.' :
            lang === 'es' ? 'Explora ' + localName + ' en el sistema solar 3D.' :
            lang === 'vi' ? 'Khám phá ' + localName + ' trong Hệ Mặt Trời 3D.' :
            lang === 'fr' ? 'Explorez le Système solaire en 3D · ' + localName :
            isZh() ? `在三维太阳系中探索${displayName}。` : `Explore ${displayName} in this interactive 3D Solar System visualization.`,
        url: buildCurrentViewUrl().toString()
    };
    try {
        if (navigator.share) {
            await navigator.share(shareData);
            showToast(isZh() ? '已打开分享菜单。' : 'Share sheet opened.');
            trackExperienceEvent('solar_view_share', { method: 'native', object_name: focusName });
        } else {
            await copyText(shareData.url);
            showToast(isZh() ? '已复制当前视角链接。' : 'View link copied.');
            trackExperienceEvent('solar_view_share', { method: 'clipboard', object_name: focusName });
        }
    } catch (error) {
        if (error && error.name !== 'AbortError') showToast(isZh() ? '当前环境不支持分享。' : 'Sharing was not available.');
    }
}

function saveSceneImage() {
    if (!renderer || !renderer.domElement) {
        showToast(isZh() ? '场景仍在加载中。' : 'The scene is still loading.');
        return;
    }
    try {
        renderer.render(scene, camera);
        const imageUrl = renderer.domElement.toDataURL('image/png');
        const link = document.createElement('a');
        const focusName = String(window.CURRENT_FOCUS || 'solar-system').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        link.href = imageUrl;
        link.download = `mzu-${focusName}-3d-view.png`;
        link.click();
        showToast(isZh() ? '已保存高清截图。' : 'Scene image saved.');
        trackExperienceEvent('solar_snapshot_download', { object_name: focusName });
    } catch (error) {
        console.error('Snapshot failed:', error);
        showToast(isZh() ? '当前浏览器无法导出截图。' : 'This browser could not save the scene image.');
    }
}

async function copyEmbedCode() {
    const url = buildCurrentViewUrl();
    // Embedded explorers use the established frameable paths on the root site.
    if(document.documentElement.dataset.edition) url.pathname=url.pathname.replace(/^\/(es|pt-br|zh-cn)\//,'/');
    url.searchParams.set('embed', '1');
    // An iframe is copied for another page, so preserve the language the
    // author is currently looking at instead of relying on the embedder's
    // local preference.
    url.searchParams.set('lang', window.UI_LANG || SiteLanguage.read());
    url.searchParams.delete('quality');
    const title = isZh() ? '三维太阳系互动模拟器' : SiteLanguage.t('Interactive 3D Solar System');
    const code = `<iframe src="${url.toString().replaceAll('&', '&amp;')}" title="${title}" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"></iframe>`;
    try {
        await copyText(code);
        showToast(isZh() ? '已复制响应式嵌入代码。' : 'Responsive embed code copied.');
        trackExperienceEvent('solar_embed_copy', { object_name: window.CURRENT_FOCUS || 'solar-system' });
    } catch (error) {
        showToast(isZh() ? '无法复制嵌入代码。' : 'Could not copy the embed code.');
    }
}

function renderTourStep() {
    if (currentTourStep < 0) return;
    const step = planetTour[currentTourStep];
    const zh = isZh();
    const card = document.getElementById('tour-card');
    if (!card) return;
    card.hidden = false;
    document.getElementById('tour-progress').textContent = zh
        ? `第 ${currentTourStep + 1} / ${planetTour.length} 站`
        : `Stop ${currentTourStep + 1} of ${planetTour.length}`;
    document.getElementById('tour-title').textContent = zh ? step.zh : step.name;
    document.getElementById('tour-fact').textContent = zh ? step.factZh : step.fact;
    const tourBtn = document.getElementById('tour-button');
    if (tourBtn) {
        tourBtn.textContent = currentTourStep === planetTour.length - 1
            ? (zh ? '重新开始导览' : 'Restart planet tour')
            : (zh ? '下一颗行星' : 'Next planet');
    }
}

function advancePlanetTour() {
    currentTourStep = (currentTourStep + 1) % planetTour.length;
    const step = planetTour[currentTourStep];
    if (!focusCelestialObject(step.name, { source: 'guided-tour' })) return;
    renderTourStep();
    const panel = document.getElementById('experience-panel');
    panel.classList.toggle('touring', compactExplorer.matches);
    if (compactExplorer.matches) panel.scrollTop = 0;
    else document.getElementById('tour-card').scrollIntoView({ block: 'nearest' });
    trackExperienceEvent('solar_tour_step', { step_number: currentTourStep + 1, object_name: step.name });
}

function updateStarMapUi() {
    const btn = document.getElementById('starmap-toggle');
    const status = document.getElementById('constellation-status');
    const select = document.getElementById('constellation-select');
    const on = window.SKY_EXPLORER ? window.SKY_EXPLORER.isStarMapEnabled() : false;
    const zh = isZh();
    if (btn) {
        btn.setAttribute('aria-pressed', String(on));
        btn.querySelector('span').textContent = zh ? '星图' : 'Star map';
    }
    if (status && select) {
        if (!on) {
            status.textContent = zh ? '开启星图后生效' : 'When Star map is on';
        } else {
            status.textContent = select.value === 'all'
                ? (zh ? '显示全天 88 星座' : 'Showing all 88')
                : (zh ? '自动浮现视线星座' : 'Focusing nearby gaze');
        }
    }
}

function setSelectOptionLabels(selectId, map) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    Array.from(sel.options).forEach(opt => {
        if (map[opt.value]) opt.textContent = map[opt.value];
    });
}

// 一键切换全站交互界面语言（严格保持英文与中文彻底分离，不混排；静态 SEO 正文在英文模式下原样不动）
function applyInterfaceLanguage(lang, manual) {
    window.UI_LANG = lang;
    window.ExplorerTools?.translate();
    const zh = isZh();
    document.getElementById('loading-screen').lang = SiteLanguage.tag();
    if (document.activeElement?.id === 'cosmos-search-input') {
        document.activeElement.dispatchEvent(new Event('input'));
    }

    if (manual) {
        showToast(zh ? '已切换为简体中文' : 'Switched to English');
        trackExperienceEvent('solar_language_switch', { lang });
    }

    const searchInput = document.getElementById('cosmos-search-input');
    if (searchInput) {
        searchInput.placeholder = zh ? '搜索行星、卫星、恒星或星座' : 'Search planets, moons and stars';
    }

    const tourBtn = document.getElementById('tour-button');
    if (tourBtn && currentTourStep < 0) tourBtn.textContent = zh ? '开始行星导览' : 'Start planet tour';
    else renderTourStep();

    const setTxt = (id, en, cn) => { const el = document.getElementById(id); if (el) el.textContent = zh ? cn : en; };
    setTxt('share-button', 'Share view', '分享视角');
    setTxt('snapshot-button', 'Save image', '保存截图');
    setTxt('embed-button', 'Copy embed', '复制嵌入');
    updateGuideLabel();
    setTxt('label-speed', 'Speed', '速度');
    setTxt('label-scale', 'Scale', '比例');
    setTxt('label-quality', 'Quality', '画质');
    setTxt('label-skylines', 'Constellations', '星座连线');
    setTxt('settings-name', 'Settings', '设置');
    setTxt('clean-name', 'Clean', '纯净');
    setTxt('clean-view-exit', 'Show UI · H', '显示界面 · H');
    setTxt('nav-label-sky', 'Look into deep space', '仰望周围深空');

    const quickSearch = document.getElementById('quick-search-open');
    if (quickSearch) quickSearch.innerHTML = zh ? '⌕ 搜索 <kbd>/</kbd>' : '⌕ Search <kbd>/</kbd>';

    // 下拉框选项单语化
    const speedOpts = zh
        ? { artistic: '艺术演示', '0.0416667': '真实 · 1 小时/秒', '1': '真实 · 1 天/秒', '7': '真实 · 1 周/秒', '30.4375': '真实 · 1 月/秒', '365.25': '真实 · 1 年/秒' }
        : { artistic: 'Artistic', '0.0416667': 'Real · 1 hour/s', '1': 'Real · 1 day/s', '7': 'Real · 1 week/s', '30.4375': 'Real · 1 month/s', '365.25': 'Real · 1 year/s' };
    setSelectOptionLabels('time-select', speedOpts);
    setSelectOptionLabels('scale-select', zh
        ? { artistic: '艺术比例', distance: '真实距离', size: '真实大小', true: '完全真实比例' }
        : { artistic: 'Artistic', distance: 'Real distances', size: 'Real sizes', true: 'True scale' });
    setSelectOptionLabels('quality-select', zh
        ? { auto: '自动', high: '高', balanced: '均衡', low: '低' }
        : { auto: 'Auto', high: 'High', balanced: 'Balanced', low: 'Low' });
    setSelectOptionLabels('constellation-select', zh
        ? { focus: '视线聚光灯', all: '全天 88 星座' }
        : { focus: 'Spotlight', all: 'All 88' });

    // 行星快捷链接与深空地标胶囊单语化
    if (window.SkyCatalog) {
        document.querySelectorAll('.planet-links a[data-focus]').forEach(a => {
            const en = a.getAttribute('data-focus');
            const cn = window.SkyCatalog.getSolarZh(en);
            a.textContent = zh && cn ? cn : en;
        });
    }
    document.querySelectorAll('[data-sky-focus]').forEach(btn => {
        const key = btn.getAttribute('data-sky-focus');
        const entry = SKY_CHIP_LABELS[key];
        if (entry) {
            const label = entry[window.UI_LANG] || (zh ? entry.zh : entry.en);
            btn.textContent = label;
        }
    });
    document.querySelectorAll('.expedition-tile').forEach(tile => {
        const href = tile.getAttribute('href');
        const labels = EXPEDITION_LABELS[href];
        if (!labels) return;
        const pair = zh ? labels.zh : labels.en;
        const strong = tile.querySelector('strong');
        const span = tile.querySelector('span');
        if (strong) strong.textContent = pair[0];
        if (span) span.textContent = pair[1];
    });

    window.ExplorerGuide?.translate();
    window.ExplorerLibrary?.refresh();
    updateQualityUi();
    updateStarMapUi();
    if (window.SKY_EXPLORER) window.SKY_EXPLORER.refreshLocale();
    if (window.SolarJourney) window.SolarJourney.refreshLocale();

    // 若详情卡片正打开着，立即用新语言重绘卡片内容
    const infoPanel = document.getElementById('info-panel');
    if (infoPanel && infoPanel.style.display === 'block' && lastInspected) {
        setDetailsExpanded(!infoPanel.classList.contains('folded'));
        if (lastInspected.kind === 'solar') fillObjectInfo(lastInspected.data);
        else if (lastInspected.kind === 'sky') fillSkyObjectInfo(lastInspected.data);
    }
}

function setupCosmosSearch() {
    const input = document.getElementById('cosmos-search-input');
    const resultsBox = document.getElementById('cosmos-search-results');
    const clearBtn = document.getElementById('cosmos-search-clear');
    const kbdHint = document.getElementById('cosmos-search-kbd');
    const quickOpen = document.getElementById('quick-search-open');
    if (!input || !resultsBox || !window.SkyCatalog) return;

    let currentMatches = [];
    let activeIndex = -1;

    function getDefaultSuggestions() {
        const zh = isZh();
        return [
            { kind: 'star', id: 'Sirius', en: 'Sirius', zh: '天狼星', subtitle: zh ? '夜空最亮恒星 · 8.6 光年' : 'Brightest night star · 8.6 ly', target: window.SkyCatalog.findSkyTarget('Sirius') },
            { kind: 'deepsky', id: 'CrabNebula', en: 'Crab Nebula (M1)', zh: '蟹状星云 (M1)', subtitle: zh ? '飞入星云 · 3D' : 'Fly into the nebula · 3D', target: window.SkyCatalog.findSkyTarget('CrabNebula') },
            { kind: 'deepsky', id: 'CassiopeiaA', en: 'Cassiopeia A (Cas A)', zh: '仙后座 A', subtitle: zh ? '超新星遗迹 · 3D' : 'Supernova remnant · 3D', target: window.SkyCatalog.findSkyTarget('CassiopeiaA') },
            { kind: 'asterism', id: 'BigDipper', en: 'Big Dipper', zh: '北斗七星', subtitle: zh ? '北方夜空标志性勺子' : 'Classic northern ladle', target: window.SkyCatalog.findSkyTarget('BigDipper') },
            { kind: 'constellation', id: 'Ori', en: 'Orion', zh: '猎户座', subtitle: zh ? '冬季代表星座' : 'Constellation · The Hunter', target: window.SkyCatalog.findSkyTarget('Ori') },
            { kind: 'solar', id: 'Saturn', en: 'Saturn', zh: '土星', subtitle: zh ? '拥有壮观光环的气态巨行星' : 'Ringed gas giant' },
            { kind: 'solar', id: 'Titan', en: 'Titan', zh: '土卫六', subtitle: zh ? '土星最大的卫星' : 'Largest moon of Saturn' },
            { kind: 'deepsky', id: 'AndromedaGalaxy', en: 'Andromeda Galaxy (M31)', zh: '仙女座星系 (M31)', subtitle: zh ? '漩涡星系 · 254 万光年' : 'Spiral Galaxy · 2.54M ly', target: window.SkyCatalog.findSkyTarget('AndromedaGalaxy') },
            { kind: 'deepsky', id: 'TriangulumGalaxy', en: 'Triangulum Galaxy (M33)', zh: '三角座星系 (M33)', subtitle: zh ? '本星系群漩涡星系 · 274 万光年' : 'Spiral Galaxy · 2.74M ly', target: window.SkyCatalog.findSkyTarget('TriangulumGalaxy') }
        ];
    }

    const badgeEn = { solar: 'Solar', star: 'Star', constellation: 'Constellation', asterism: 'Pattern', deepsky: 'Deep Sky' };
    const badgeZh = { solar: '太阳系', star: '恒星', constellation: '星座', asterism: '星群', deepsky: '深空' };

    function closeResults() {
        input.removeAttribute('aria-activedescendant');
        resultsBox.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        activeIndex = -1;
    }

    function activateMatch(match) {
        if (!match) return;
        closeResults();
        input.blur();
        if (compactExplorer.matches) setGuideVisible(false);

        if (match.kind === 'solar') {
            focusCelestialObject(match.id, { source: 'cosmos-search' });
        } else if (typeof window.focusSkyObject === 'function') {
            window.focusSkyObject(match.target || match.id, { source: 'cosmos-search' });
        }
    }

    function formatItemSubtitle(m) {
        if (!isZh()) return m.subtitle || '';
        if (m.target) {
            if (m.kind === 'star') return `恒星 · ${m.target.ly >= 100 ? Math.round(m.target.ly).toLocaleString() : m.target.ly} 光年`;
            if (m.kind === 'constellation') return 'IAU 官方星座';
            if (m.kind === 'asterism') return '著名星群';
            if (m.kind === 'deepsky') {
                const lyZh = m.target.ly >= 10000 ? `${(m.target.ly / 10000).toFixed(m.target.ly >= 1000000 ? 0 : 1)} 万光年` : `${m.target.ly} 光年`;
                return `${m.target.kindZh || '深空天体'} · ${lyZh}`;
            }
        }
        return SOLAR_TYPE_ZH[m.subtitle] || m.subtitle || '';
    }

    function renderMatches(matches, isDefault) {
        const zh = isZh();
        currentMatches = matches;
        activeIndex = matches.length ? 0 : -1;
        input.removeAttribute('aria-activedescendant');
        resultsBox.innerHTML = '';

        if (!matches.length) {
            const empty = document.createElement('div');
            empty.className = 'search-empty';
            empty.textContent = zh ? '未找到匹配的行星、恒星或星座。' : 'No matching world, star, or constellation.';
            resultsBox.appendChild(empty);
            resultsBox.hidden = false;
            input.setAttribute('aria-expanded', 'true');
            return;
        }

        if (isDefault) {
            const header = document.createElement('div');
            header.className = 'search-section-label';
            header.textContent = zh ? '热门探索' : 'Suggested destinations';
            resultsBox.appendChild(header);
        }

        matches.forEach((m, idx) => {
            const option = document.createElement('button');
            option.type = 'button';
            option.role = 'option';
            option.tabIndex=-1;
            option.id='cosmos-match-'+idx;
            if(idx===activeIndex) input.setAttribute('aria-activedescendant',option.id);
            option.className = idx === activeIndex ? 'search-item active' : 'search-item';
            option.setAttribute('aria-selected', String(idx === activeIndex));

            const mainRow = document.createElement('span');
            mainRow.className = 'search-item-main';
            const title = document.createElement('strong');
            title.textContent = zh ? (m.zh || m.en) : m.en;
            const sub = document.createElement('small');
            sub.textContent = isDefault ? m.subtitle : formatItemSubtitle(m);
            mainRow.append(title, sub);

            const tag = document.createElement('span');
            tag.className = `search-tag tag-${m.kind}`;
            tag.textContent = (zh ? badgeZh : badgeEn)[m.kind] || m.kind;

            option.append(mainRow, tag);
            option.addEventListener('pointerdown', e => {
                e.preventDefault();
                activateMatch(m);
            });
            option.addEventListener('click', e=>{if(e.detail===0 && !resultsBox.hidden) activateMatch(m);});
            resultsBox.appendChild(option);
        });
        resultsBox.hidden = false;
        input.setAttribute('aria-expanded', 'true');
    }

    function refreshSearch() {
        const q = input.value.trim();
        if (clearBtn) clearBtn.hidden = !q;
        if (kbdHint) kbdHint.hidden = !!q;
        if (!q) {
            renderMatches(getDefaultSuggestions().filter(item => item.kind === 'solar' || item.target), true);
            return;
        }
        const solarList = window.SKY_EXPLORER ? window.SKY_EXPLORER.getCelestialObjects() : celestialObjects;
        const named = window.SKY_EXPLORER?.featuredAsteroids?.() || [];
        const found = window.SkyCatalog.search(q, [...solarList,...named], 8);
        renderMatches(found, false);
    }

    function highlightOption(nextIdx) {
        if (!currentMatches.length) return;
        activeIndex = (nextIdx + currentMatches.length) % currentMatches.length;
        resultsBox.querySelectorAll('.search-item').forEach((el, idx) => {
            el.classList.toggle('active', idx === activeIndex);
            el.setAttribute('aria-selected', String(idx === activeIndex));
            if(idx===activeIndex){
                input.setAttribute('aria-activedescendant',el.id);
                el.scrollIntoView({block:'nearest'});
            }
        });
    }

    input.addEventListener('focus', refreshSearch);
    input.addEventListener('input', () => { focusRequest++; refreshSearch(); });
    input.addEventListener('blur', () => setTimeout(()=>{ if(document.activeElement!==input) closeResults(); }, 120));
    input.addEventListener('keydown', event => {
        if(event.isComposing) return;
        if (event.key === 'ArrowDown') { event.preventDefault(); highlightOption(activeIndex + 1); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); highlightOption(activeIndex - 1); }
        else if (event.key === 'Enter' && activeIndex >= 0) { event.preventDefault(); activateMatch(currentMatches[activeIndex]); }
        else if (event.key === 'Escape') { event.stopPropagation(); closeResults(); input.blur(); }
    });

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            input.value = '';
            refreshSearch();
            input.focus();
        });
    }
    if (quickOpen) {
        quickOpen.addEventListener('click', () => {
            setGuideVisible(true);
            input.focus();
        });
    }

    document.querySelectorAll('[data-sky-focus]').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-sky-focus');
            if (compactExplorer.matches) setGuideVisible(false);
            if (typeof window.focusSkyObject === 'function') {
                window.focusSkyObject(key, { source: 'sky-quick-chip' });
            }
        });
    });
}

function setupToolbarAndShortcuts() {
    const starmapBtn = document.getElementById('starmap-toggle');
    const styleSelect = document.getElementById('constellation-select');
    const settingsBtn = document.getElementById('settings-toggle');
    const settingsPopover = document.getElementById('settings-popover');
    const settingsWrap = document.getElementById('settings-menu-wrap');
    const cleanBtn = document.getElementById('clean-view-toggle');
    const cleanExitBtn = document.getElementById('clean-view-exit');

    function setSettingsOpen(open) {
        if (!settingsBtn || !settingsPopover) return;
        settingsPopover.hidden = !open;
        settingsBtn.setAttribute('aria-expanded', String(open));
    }

    function setCleanView(active) {
        document.body.classList.toggle('clean-view-mode', active);
        if (cleanBtn) cleanBtn.setAttribute('aria-pressed', String(active));
        if (cleanExitBtn) cleanExitBtn.hidden = !active;
        if (active) setSettingsOpen(false);
        trackExperienceEvent('solar_clean_view', { enabled: active });
    }

    function toggleStarMap(announce) {
        if (!window.SKY_EXPLORER) return;
        const next = !window.SKY_EXPLORER.isStarMapEnabled();
        window.SKY_EXPLORER.setStarMapEnabled(next, styleSelect ? styleSelect.value : 'focus');
        updateStarMapUi();
        if (announce) {
            showToast(next
                ? (isZh() ? '已开启星图：可悬停认星并查看星座连线' : 'Star map on — hover stars or explore constellations')
                : (isZh() ? '已关闭星图：恢复纯净太阳系背景' : 'Star map off — clean Solar System sky'));
        }
        trackExperienceEvent('solar_starmap_toggle', { enabled: next });
    }

    if (starmapBtn) starmapBtn.addEventListener('click', () => toggleStarMap(true));
    if (styleSelect) {
        styleSelect.addEventListener('change', e => {
            const val = e.target.value;
            if (window.SKY_EXPLORER) {
                // 在设置里切换星座连线样式时，如果星图原本没开则顺手自动开启，符合直觉
                window.SKY_EXPLORER.setStarMapEnabled(true, val);
            }
            updateStarMapUi();
        });
    }

    if (settingsBtn && settingsPopover) {
        settingsBtn.addEventListener('click', e => {
            e.stopPropagation();
            setSettingsOpen(settingsPopover.hidden);
            if (!settingsPopover.hidden) trackExperienceEvent('solar_settings_open', { layout:compactExplorer.matches?'compact':'wide' });
        });
        for (const [id,eventName] of [['time-select','solar_speed_change'],['scale-select','solar_scale_change']]) {
            document.getElementById(id).addEventListener('change', event => {
                trackExperienceEvent(eventName,{ mode:event.target.value, layout:compactExplorer.matches?'compact':'wide' });
            });
        }
        document.addEventListener('focusin', e => {
            if (!settingsPopover.hidden && !settingsWrap.contains(e.target)) setSettingsOpen(false);
        });
        document.addEventListener('pointerdown', e => {
            if (!settingsPopover.hidden && settingsWrap && !settingsWrap.contains(e.target)) {
                setSettingsOpen(false);
            }
        });
    }

    if (cleanBtn) cleanBtn.addEventListener('click', () => setCleanView(!document.body.classList.contains('clean-view-mode')));
    if (cleanExitBtn) cleanExitBtn.addEventListener('click', () => setCleanView(false));

    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || window.SolarJourney?.active()) return;
        if (event.key === 'Escape') {
            if (settingsPopover && !settingsPopover.hidden) { setSettingsOpen(false); settingsBtn.focus(); return; }
            if (document.body.classList.contains('clean-view-mode')) { setCleanView(false); return; }
            if (compactExplorer.matches && !document.getElementById('experience-panel').hidden) {
                setGuideVisible(false);
                return;
            }
            document.querySelector('#info-panel .close-button').click();
            return;
        }
        if (event.target.matches('input, textarea, select') || event.metaKey || event.ctrlKey || event.altKey) return;
        const k = event.key.toLowerCase();
        if (k === 'c') {
            toggleStarMap(true);
        } else if (k === 'h') {
            setCleanView(!document.body.classList.contains('clean-view-mode'));
        } else if (event.key === '/') {
            const input = document.getElementById('cosmos-search-input');
            if (input) {
                event.preventDefault();
                if (document.body.classList.contains('clean-view-mode')) setCleanView(false);
                if (document.getElementById('experience-panel').hidden) setGuideVisible(true);
                input.focus();
                input.select();
            }
        }
    });
}

// The original history entry owns the camera. A cached page already has
// that camera, while a discarded WebGL page can rebuild it before first paint.
function captureExplorerView() {
    const guide = document.getElementById('experience-panel');
    const info = document.getElementById('info-panel');
    return {
        focus:window.CURRENT_FOCUS || null,
        target:controls.target.toArray(),
        offset:isTransitioningCamera ? null : camera.position.clone().sub(controls.target).toArray(),
        scale:scaleMode, starMap:starMapEnabled, mode:window.SolarTimeline?.mode(), instant:window.SolarTimeline?.time(),
        guide:!guide.hidden, guideScroll:guide.scrollTop, info:!!lastInspected,
        folded:info.classList.contains('folded'), infoScroll:info.scrollTop
    };
}
function resumeExplorerView() {
    const library = window.ExplorerLibrary;
    if (!library?.rememberExcursion) return;
    library.rememberExcursion(() => window.SolarJourney?.checkpoint?.() || captureExplorerView());
    const saved = library.takeExcursion();
    if (!saved?.target || saved.target.length !== 3 || !saved.target.every(Number.isFinite)) return;
    releaseTracking();
    if (window.SolarTimeline) {
        if (saved.mode === 'off') SolarTimeline.clear();
        else if (Number.isFinite(saved.instant)) SolarTimeline.set(saved.mode === 'now' ? Date.now() : saved.instant,saved.mode);
    }
    if (typeof saved.starMap === 'boolean') window.SKY_EXPLORER.setStarMapEnabled(saved.starMap);
    if (saved.focus) focusCelestialObject(saved.focus, { duration:0, source:'expedition-return' });
    if (saved.offset?.length === 3 && saved.offset.every(Number.isFinite) && scaleMode === saved.scale &&
            (!saved.focus || trackedObject)) {
        // Rebase the offset on the body's current position. Using the old
        // world position would point into empty space after orbital motion.
        activeCameraTweens.forEach(tween => tween.stop());
        activeCameraTweens = [];
        isTransitioningCamera = false;
        if (trackedObject) {
            trackedObject.getWorldPosition(controls.target);
            trackedObject.userData._lastPos = controls.target.clone();
        } else controls.target.fromArray(saved.target);
        camera.position.fromArray(saved.offset).add(controls.target);
        camera.lookAt(controls.target);
    }
    const guide = document.getElementById('experience-panel');
    const info = document.getElementById('info-panel');
    setGuideVisible(saved.guide,false);
    if (!saved.info) {
        info.style.display = 'none';
        lastInspected = null;
    } else setDetailsExpanded(!saved.folded);
    guide.scrollTop = saved.guideScroll;
    info.scrollTop = saved.infoScroll;
    frameExplorerView();
    if (saved.voyage && window.SolarTimeline) window.SolarJourney?.restore?.(saved.voyage);
}

function setupExperienceUi() {
    const embedMode = pageParameters.get('embed') === '1';
    if (embedMode) {
        document.body.classList.add('embed-mode');
        const fullUrl = new URL(window.location.href);
        fullUrl.searchParams.delete('embed');
        document.getElementById('embed-badge').href = fullUrl.toString();
    }
    if (lowDetailMode) document.body.classList.add('low-detail-mode');

    setupGuideLayout();
    window.ExplorerGuide?.setup();
    window.ExplorerTools?.setup();
    const infoToggle = document.getElementById('info-toggle');
    infoToggle.addEventListener('click', () => setDetailsExpanded(infoToggle.getAttribute('aria-expanded') !== 'true'));
    if (window.ResizeObserver) {
        const reframe = new ResizeObserver(frameExplorerView);
        reframe.observe(document.getElementById('info-panel'));
        reframe.observe(document.getElementById('experience-panel'));
        reframe.observe(document.getElementById('calendar'));
        reframe.observe(document.getElementById('view-nav'));
    }
    document.querySelector('#info-panel .close-button').addEventListener('click', () => {
        focusRequest++;
        const panel=document.getElementById('info-panel');
        const restore=panel.contains(document.activeElement) || (focusReturn && panel.offsetHeight);
        panel.style.display = 'none';
        if(restore) {
            const fallback = document.getElementById(focusReturn?.id==='cosmos-search-input'?'quick-search-open':'panel-open');
            const target=focusReturn?.offsetHeight?focusReturn:fallback.offsetHeight?fallback:renderer.domElement;
            target.focus({preventScroll:true});
        }
        focusReturn=null;
        lastInspected = null;
        if (window.SKY_EXPLORER) window.SKY_EXPLORER.clearSkySelection();
    });
    document.getElementById('music-button').addEventListener('click', toggleMusic);
    document.getElementById('orbit-glow-button').addEventListener('click', toggleOrbitGlow);
    document.getElementById('tour-button').addEventListener('click', advancePlanetTour);
    document.getElementById('share-button').addEventListener('click', shareCurrentView);
    document.getElementById('snapshot-button').addEventListener('click', saveSceneImage);
    document.getElementById('embed-button').addEventListener('click', copyEmbedCode);
    document.getElementById('quality-select').addEventListener('change', event => {
        changeQualityPreference(event.target.value);
    });

    setupCosmosSearch();
    setupToolbarAndShortcuts();
    // explorer-start.js may have rendered the loading fallback in Chinese
    // before the scene was ready. Restore its English source text before
    // SiteLanguage snapshots data-zh nodes, otherwise a later switch back to
    // English would keep those fallback links in Chinese.
    const loadingEnglish = {
        'loading-title': '3D Solar System',
        'loading-text': 'Preparing the Solar System…',
        'loading-help': 'Still waiting? Try reloading (Ctrl+F5 on Windows) or open a page that works without WebGL.',
        'loading-retry': 'Retry',
        'loading-sandbox': 'Open 2D sandbox',
        'loading-guide': 'Read the guide'
    };
    for (const [id, text] of Object.entries(loadingEnglish)) {
        const element = document.getElementById(id);
        if (element) element.textContent = text;
    }
    SiteLanguage.bind('lang-toggle', applyInterfaceLanguage);

    window.addEventListener('solar-quality-adjusted', event => {
        updateQualityUi();
        if (!event.detail.recovering) showToast(isZh()
            ? `检测到每秒 ${event.detail.measuredFps} 帧，已自动调整画质。`
            : `Auto quality reduced render load after ${event.detail.measuredFps} fps.`);
        trackExperienceEvent('solar_quality_auto_adjust', {
            relief_level: event.detail.level,
            measured_fps: event.detail.measuredFps
        });
    });

    if (document.body.dataset.pageKind === 'home') {
        document.querySelectorAll('[data-focus]').forEach(link => {
            link.addEventListener('click', event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                if (focusCelestialObject(link.dataset.focus, { source: 'planet-navigation' })) {
                    event.preventDefault();
                    if (compactExplorer.matches) setGuideVisible(false);
                }
            });
        });
    }

    // 统计首页/行星页导向第一人称探索页、引力沙盒与科普工具页的真实点击，方便评估各模块受欢迎程度
    document.querySelectorAll('.expedition-tile, .expedition-entry, .planet-links a:not([data-focus]), .mission-links a, .guide-deck a, #related-experiment').forEach(link => {
        link.addEventListener('click', () => {
            const href = link.getAttribute('href') || '';
            const section = link.classList.contains('expedition-tile') || link.classList.contains('expedition-entry')
                ? 'expedition'
                : href.includes('gravity-sandbox') ? 'sandbox' : href.includes('classroom') ? 'classroom' : href.includes('what-if') ? 'what-if' : href.includes('experiments') ? 'lab' : href.includes('passport') ? 'passport' : 'sky-tool';
            trackExperienceEvent('solar_module_click', { module_type: section, target_path: href });
        });
    });

    document.addEventListener('keydown', event => {
        if (window.SolarJourney?.active() || event.key.toLowerCase() !== 'g' || event.target.matches('input, textarea, select') || event.metaKey || event.ctrlKey || event.altKey) return;
        if (document.body.classList.contains('clean-view-mode')) return;
        setGuideVisible(document.getElementById('experience-panel').hidden);
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
            clock.stop();
        } else if (renderer && animationFrameId === null) {
            frameMonitor.reset();
            wakeScene();
            clock.start();
            animate();
        }
    });

}
