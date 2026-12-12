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

const LANG_STORAGE_KEY = 'mzu-solar-lang';
let currentTourStep = -1;
let toastTimer = null;
let lastInspected = null;

function readInitialLang() {
    const paramLang = typeof pageParameters !== 'undefined' ? pageParameters.get('lang') : null;
    if (paramLang === 'zh' || paramLang === 'en') return paramLang;
    try {
        const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
        if (saved === 'zh' || saved === 'en') return saved;
    } catch (error) { /* ignore storage restrictions */ }
    return 'en';
}

window.UI_LANG = readInitialLang();
const isZh = () => window.UI_LANG === 'zh';

const SOLAR_TYPE_ZH = {
    Star: '恒星', Planet: '行星', 'Dwarf Planet': '矮行星', Moon: '卫星',
    Asteroid: '小行星', Comet: '彗星'
};

const SKY_CHIP_LABELS = {
    ProximaCentauri: { en: 'Proxima Centauri', zh: '比邻星' },
    Sirius: { en: 'Sirius', zh: '天狼星' },
    Betelgeuse: { en: 'Betelgeuse', zh: '参宿四' },
    BigDipper: { en: 'Big Dipper', zh: '北斗七星' },
    Ori: { en: 'Orion', zh: '猎户座' },
    Polaris: { en: 'Polaris', zh: '北极星' },
    GalacticCenter: { en: 'Galactic Center', zh: '银河系中心' },
    AndromedaGalaxy: { en: 'Andromeda (M31)', zh: '仙女座星系' }
};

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

    const url = new URL(window.location.href);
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

// 计算阳光从太阳到达某颗太阳系天体所需的时间（1 AU ≈ 499.005 秒）
function formatSolarLightTime(au) {
    if (!Number.isFinite(au) || au <= 0) return '';
    const sec = au * 499.00478;
    if (isZh()) {
        if (sec < 90) return `阳光到达需约 ${Math.round(sec)} 秒`;
        if (sec < 3600) {
            const m = Math.floor(sec / 60), s = Math.round(sec % 60);
            return s > 0 ? `阳光到达需约 ${m} 分 ${s} 秒` : `阳光到达需约 ${m} 分钟`;
        }
        const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
        return h < 48 ? `阳光到达需约 ${h} 小时 ${m} 分` : `距太阳约 ${(sec / 86400).toFixed(1)} 光日`;
    }
    if (sec < 90) return `~${Math.round(sec)} sec from the Sun at light speed`;
    if (sec < 3600) {
        const m = Math.floor(sec / 60), s = Math.round(sec % 60);
        return s > 0 ? `~${m} min ${s} sec of sunlight travel` : `~${m} min of sunlight travel`;
    }
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h < 48 ? `~${h} hr ${m} min of sunlight travel` : `~${(sec / 86400).toFixed(1)} light-days from the Sun`;
}

function fillObjectInfo(data) {
    if (!data) return;
    lastInspected = { kind: 'solar', data };
    const solarFields = document.getElementById('info-solar-fields');
    const skyFields = document.getElementById('info-sky-fields');
    const badge = document.getElementById('info-badge');
    if (solarFields) solarFields.hidden = false;
    if (skyFields) skyFields.hidden = true;

    const enName = data.displayName || data.name || 'Celestial object';
    const zhName = window.SkyCatalog ? window.SkyCatalog.getSolarZh(enName) : '';
    const zh = isZh();
    const rawType = data.type || 'Unknown';
    const typeLabel = zh ? (SOLAR_TYPE_ZH[rawType] || rawType) : rawType;

    if (badge) {
        badge.textContent = zh ? `太阳系 · ${typeLabel}` : `Solar System · ${rawType}`;
        badge.hidden = false;
    }
    document.getElementById('info-title').innerText = zh ? (zhName || enName) : enName;
    document.getElementById('info-name').innerText = zh ? `名称：${zhName || enName}` : `Name: ${enName}`;
    document.getElementById('info-type').innerText = zh ? `类型：${typeLabel}` : `Type: ${rawType}`;
    document.getElementById('info-radius-metric').innerText = zh
        ? `半径 (km)：${data.radiusMetric !== undefined ? data.radiusMetric.toLocaleString() : 'N/A'}`
        : `Radius (km): ${data.radiusMetric !== undefined ? data.radiusMetric.toLocaleString() : 'N/A'}`;
    document.getElementById('info-radius-relative').innerText = zh
        ? `相对半径 (地球=1)：${data.radius !== undefined ? data.radius.toFixed(2) : 'N/A'}`
        : `Radius (Earth=1): ${data.radius !== undefined ? data.radius.toFixed(2) : 'N/A'}`;
    document.getElementById('info-orbit-au').innerText = zh
        ? `轨道半长轴 (AU)：${data.orbitSemiMajorAxisAU !== undefined ? (data.orbitSemiMajorAxisAU === 0 && data.type === 'Star' ? '太阳系中心' : data.orbitSemiMajorAxisAU.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })) : 'N/A'}`
        : `Orbital semi-major axis (AU): ${data.orbitSemiMajorAxisAU !== undefined ? (data.orbitSemiMajorAxisAU === 0 && data.type === 'Star' ? 'Solar Center' : data.orbitSemiMajorAxisAU.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })) : 'N/A'}`;
    document.getElementById('info-orbit-scene').innerText = zh
        ? `场景轨道半径：${data.orbitRadius !== undefined ? (data.orbitRadius === 0 && data.type === 'Star' ? '中心' : data.orbitRadius.toFixed(1)) : 'N/A'}`
        : `Orbit (visual units): ${data.orbitRadius !== undefined ? (data.orbitRadius === 0 && data.type === 'Star' ? 'Centre' : data.orbitRadius.toFixed(1)) : 'N/A'}`;
    document.getElementById('info-eccentricity').innerText = zh
        ? `轨道偏心率：${data.e !== undefined ? data.e.toFixed(4) : (data.eccentricity !== undefined ? data.eccentricity.toFixed(4) : 'N/A')}`
        : `Orbital eccentricity: ${data.e !== undefined ? data.e.toFixed(4) : (data.eccentricity !== undefined ? data.eccentricity.toFixed(4) : 'N/A')}`;

    const lightEl = document.getElementById('info-light-solar');
    if (lightEl) {
        const lt = formatSolarLightTime(data.orbitSemiMajorAxisAU);
        if (lt) {
            lightEl.textContent = zh ? `光速尺度：${lt}` : `Light travel: ${lt}`;
            lightEl.hidden = false;
        } else {
            lightEl.hidden = true;
        }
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

function fillSkyObjectInfo(item) {
    const solarFields = document.getElementById('info-solar-fields');
    const skyFields = document.getElementById('info-sky-fields');
    if (!skyFields || !item) return;
    lastInspected = { kind: 'sky', data: item };
    if (solarFields) solarFields.hidden = true;
    skyFields.hidden = false;

    const zh = isZh();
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
            ? `${item.en} (${item.id})`
            : [item.id, item.meaning ? `“${item.meaning}”` : 'Official IAU sky region'].filter(Boolean).join(' · ');
    } else {
        subtitleEl.textContent = zh
            ? (item.kind === 'asterism' ? '经典夜空认星路标' : (item.kindZh || '深空地标'))
            : (item.kind === 'asterism' ? 'Classic sky landmark pattern' : (item.category || 'Deep-sky object'));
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
    let storyText = zh ? (item.storyZh || item.storyEn || '') : (item.storyEn || '');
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
    return url;
}

function syncFocusedView(name, source = 'unknown') {
    if (!name) return;
    window.CURRENT_FOCUS = name;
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
    const { updateUrl = true, duration = 1300, source = 'guide' } = options;
    const target = findCelestialObject(name);
    if (!target || !target.mesh) {
        if (typeof window.focusSkyObject === 'function' && window.focusSkyObject(name, options)) return true;
        showToast(isZh() ? `未在当前场景找到 ${name}。` : `Could not find ${name} in this scene.`);
        return false;
    }

    if (window.SKY_EXPLORER) window.SKY_EXPLORER.clearSkySelection();
    const data = target.mesh.userData || target;
    if (data.type && /belt/i.test(data.type)) return false;

    fillObjectInfo(data);
    flyCameraToObject(target.mesh, data, duration);

    if (updateUrl) syncFocusedView(data.displayName || data.name || name, source);
    return true;
}

function setGuideVisible(visible) {
    const panel = document.getElementById('experience-panel');
    const openButton = document.getElementById('panel-open');
    const quickSearch = document.getElementById('quick-search-open');
    if (!panel || !openButton) return;
    panel.hidden = !visible;
    openButton.hidden = visible;
    if (quickSearch) quickSearch.hidden = visible;
    trackExperienceEvent(visible ? 'solar_guide_open' : 'solar_guide_close');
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
    const focusName = window.CURRENT_FOCUS || window.INITIAL_PLANET || 'the Solar System';
    const shareData = {
        title: `${focusName} — 3D Solar System`,
        text: `Explore ${focusName} in this interactive 3D Solar System visualization.`,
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
        const focusName = String(window.CURRENT_FOCUS || window.INITIAL_PLANET || 'solar-system').toLowerCase().replace(/[^a-z0-9]+/g, '-');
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
    url.searchParams.set('embed', '1');
    url.searchParams.delete('quality');
    const code = `<iframe src="${url.toString()}" title="Interactive 3D Solar System" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"></iframe>`;
    try {
        await copyText(code);
        showToast(isZh() ? '已复制响应式嵌入代码。' : 'Responsive embed code copied.');
        trackExperienceEvent('solar_embed_copy', { object_name: window.CURRENT_FOCUS || window.INITIAL_PLANET || 'solar-system' });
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
        btn.textContent = on
            ? (zh ? '✦ 星图：开' : '✦ Star map: On')
            : (zh ? '✦ 星图：关' : '✦ Star map: Off');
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
function applyInterfaceLanguage(lang) {
    window.UI_LANG = lang === 'zh' ? 'zh' : 'en';
    const zh = isZh();

    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
        langBtn.textContent = zh ? 'EN' : '中文';
        langBtn.title = zh ? 'Switch to English' : '切换为简体中文';
    }

    const searchInput = document.getElementById('cosmos-search-input');
    if (searchInput) {
        searchInput.placeholder = zh
            ? '搜索行星、卫星、恒星、星座（如 土卫六、天狼星、M31）…'
            : 'Search planets, stars, constellations (Sirius, Titan, M31)…';
    }

    const tourBtn = document.getElementById('tour-button');
    if (tourBtn && currentTourStep < 0) tourBtn.textContent = zh ? '开始行星导览' : 'Start planet tour';
    else renderTourStep();

    const setTxt = (id, en, cn) => { const el = document.getElementById(id); if (el) el.textContent = zh ? cn : en; };
    setTxt('share-button', 'Share view', '分享视角');
    setTxt('snapshot-button', 'Save image', '保存截图');
    setTxt('embed-button', 'Copy embed', '复制嵌入');
    setTxt('panel-open', 'Explore & learn', '探索指南');
    setTxt('label-speed', 'Speed', '速度');
    setTxt('label-scale', 'Scale', '比例');
    setTxt('label-quality', 'Quality', '画质');
    setTxt('label-skylines', 'Constellations', '星座连线');
    setTxt('settings-toggle', '⚙ Settings', '⚙ 设置');
    setTxt('clean-view-toggle', 'Clean', '纯净');
    setTxt('clean-view-exit', 'Show UI · H', '显示界面 · H');
    setTxt('nav-label-sky', 'Look into deep space', '仰望周围深空');

    const quickSearch = document.getElementById('quick-search-open');
    if (quickSearch) quickSearch.innerHTML = zh ? '⌕ 搜索 <kbd>/</kbd>' : '⌕ Search <kbd>/</kbd>';

    // 下拉框选项单语化
    const speedOpts = zh
        ? { artistic: '艺术演示', '0.0416667': '真实 · 1 小时/秒', '1': '真实 · 1 天/秒', '7': '真实 · 1 周/秒', '30.4375': '真实 · 1 月/秒', '365.25': '真实 · 1 年/秒' }
        : { artistic: 'Artistic', '0.0416667': 'Real · 1 hour/s', '1': 'Real · 1 day/s', '7': 'Real · 1 week/s', '30.4375': 'Real · 1 month/s', '365.25': 'Real · 1 year/s' };
    setSelectOptionLabels('time-select', speedOpts);
    setSelectOptionLabels('time-jump-select', speedOpts);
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
        if (entry) btn.textContent = zh ? entry.zh : entry.en;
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

    updateQualityUi();
    updateStarMapUi();
    if (window.SKY_EXPLORER) window.SKY_EXPLORER.refreshLocale();

    // 若详情卡片正打开着，立即用新语言重绘卡片内容
    const infoPanel = document.getElementById('info-panel');
    if (infoPanel && infoPanel.style.display === 'block' && lastInspected) {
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
            { kind: 'asterism', id: 'BigDipper', en: 'Big Dipper', zh: '北斗七星', subtitle: zh ? '北方夜空标志性勺子' : 'Classic northern ladle', target: window.SkyCatalog.findSkyTarget('BigDipper') },
            { kind: 'constellation', id: 'Ori', en: 'Orion', zh: '猎户座', subtitle: zh ? '冬季代表星座' : 'Constellation · The Hunter', target: window.SkyCatalog.findSkyTarget('Ori') },
            { kind: 'solar', id: 'Saturn', en: 'Saturn', zh: '土星', subtitle: zh ? '拥有壮观光环的气态巨行星' : 'Ringed gas giant' },
            { kind: 'solar', id: 'Titan', en: 'Titan', zh: '土卫六', subtitle: zh ? '土星最大的卫星' : 'Largest moon of Saturn' },
            { kind: 'deepsky', id: 'AndromedaGalaxy', en: 'Andromeda Galaxy (M31)', zh: '仙女座星系 (M31)', subtitle: zh ? '漩涡星系 · 254 万光年' : 'Spiral Galaxy · 2.54M ly', target: window.SkyCatalog.findSkyTarget('AndromedaGalaxy') }
        ];
    }

    const badgeEn = { solar: 'Solar', star: 'Star', constellation: 'Constellation', asterism: 'Pattern', deepsky: 'Deep Sky' };
    const badgeZh = { solar: '太阳系', star: '恒星', constellation: '星座', asterism: '星群', deepsky: '深空' };

    function closeResults() {
        resultsBox.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        activeIndex = -1;
    }

    function activateMatch(match) {
        if (!match) return;
        closeResults();
        input.blur();
        if (window.matchMedia('(max-width: 720px)').matches) setGuideVisible(false);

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
        const found = window.SkyCatalog.search(q, solarList, 8);
        renderMatches(found, false);
    }

    function highlightOption(nextIdx) {
        if (!currentMatches.length) return;
        activeIndex = (nextIdx + currentMatches.length) % currentMatches.length;
        resultsBox.querySelectorAll('.search-item').forEach((el, idx) => {
            el.classList.toggle('active', idx === activeIndex);
            el.setAttribute('aria-selected', String(idx === activeIndex));
        });
    }

    input.addEventListener('focus', refreshSearch);
    input.addEventListener('input', refreshSearch);
    input.addEventListener('blur', () => setTimeout(closeResults, 120));
    input.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown') { event.preventDefault(); highlightOption(activeIndex + 1); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); highlightOption(activeIndex - 1); }
        else if (event.key === 'Enter' && activeIndex >= 0) { event.preventDefault(); activateMatch(currentMatches[activeIndex]); }
        else if (event.key === 'Escape') { closeResults(); input.blur(); }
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
            setTimeout(() => input.focus(), 40);
        });
    }

    document.querySelectorAll('[data-sky-focus]').forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-sky-focus');
            if (window.matchMedia('(max-width: 720px)').matches) setGuideVisible(false);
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
    const langBtn = document.getElementById('lang-toggle');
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
        });
        document.addEventListener('pointerdown', e => {
            if (!settingsPopover.hidden && settingsWrap && !settingsWrap.contains(e.target)) {
                setSettingsOpen(false);
            }
        });
    }

    if (langBtn) {
        langBtn.addEventListener('click', () => {
            const next = isZh() ? 'en' : 'zh';
            try { window.localStorage.setItem(LANG_STORAGE_KEY, next); } catch (error) { /* ignore */ }
            applyInterfaceLanguage(next);
            showToast(next === 'zh' ? '已切换为简体中文' : 'Switched to English');
            trackExperienceEvent('solar_language_switch', { lang: next });
        });
    }

    if (cleanBtn) cleanBtn.addEventListener('click', () => setCleanView(!document.body.classList.contains('clean-view-mode')));
    if (cleanExitBtn) cleanExitBtn.addEventListener('click', () => setCleanView(false));

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            if (settingsPopover && !settingsPopover.hidden) { setSettingsOpen(false); return; }
            if (document.body.classList.contains('clean-view-mode')) { setCleanView(false); return; }
        }
        if (event.target.matches('input, textarea, select, button') || event.metaKey || event.ctrlKey || event.altKey) return;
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

function setupExperienceUi() {
    const embedMode = pageParameters.get('embed') === '1';
    if (embedMode) {
        document.body.classList.add('embed-mode');
        const fullUrl = new URL(window.location.href);
        fullUrl.searchParams.delete('embed');
        document.getElementById('embed-badge').href = fullUrl.toString();
    }
    if (lowDetailMode) document.body.classList.add('low-detail-mode');

    document.getElementById('panel-close').addEventListener('click', () => setGuideVisible(false));
    document.getElementById('panel-open').addEventListener('click', () => setGuideVisible(true));
    document.querySelector('#info-panel .close-button').addEventListener('click', () => {
        document.getElementById('info-panel').style.display = 'none';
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
    applyInterfaceLanguage(window.UI_LANG);

    window.addEventListener('solar-quality-adjusted', event => {
        updateQualityUi();
        showToast(isZh()
            ? `自动画质已在 ${event.detail.measuredFps} fps 后优化渲染负载。`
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
                if (focusCelestialObject(link.dataset.focus, { source: 'planet-navigation' })) event.preventDefault();
            });
        });
    }

    // 统计首页/行星页导向第一人称探索页、引力沙盒与科普工具页的真实点击，方便评估各模块受欢迎程度
    document.querySelectorAll('.expedition-tile, .expedition-entry, .planet-links a:not([data-focus])').forEach(link => {
        link.addEventListener('click', () => {
            const href = link.getAttribute('href') || '';
            const section = link.classList.contains('expedition-tile') || link.classList.contains('expedition-entry')
                ? 'expedition'
                : (href.includes('gravity-sandbox') ? 'sandbox' : 'sky-tool');
            trackExperienceEvent('solar_module_click', { module_type: section, target_path: href });
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key.toLowerCase() !== 'g' || event.target.matches('input, textarea, select, button')) return;
        if (document.body.classList.contains('clean-view-mode')) return;
        setGuideVisible(document.getElementById('experience-panel').hidden);
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
            clock.stop();
        } else if (renderer && animationFrameId === null) {
            performanceSampleStartedAt = 0;
            performanceSampleFrames = 0;
            clock.start();
            animate();
        }
    });

    if (window.INITIAL_PLANET) {
        window.CURRENT_FOCUS = window.INITIAL_PLANET;
        document.querySelectorAll('[data-focus]').forEach(link => {
            if (link.dataset.focus.toLowerCase() === String(window.INITIAL_PLANET).toLowerCase()) link.dataset.selected = 'true';
        });
    }
}
