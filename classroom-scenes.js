'use strict';

// Decorative, static SVG scenes for the first three classroom activities.
// They are intentionally schematic. The lesson copy and controls carry the
// measurements and explanations, while these scenes keep the setup visible
// without revealing an answer.
(() => {
    const host = document.getElementById('class-scene');
    if (!host) return;
    const tabs = [...document.querySelectorAll('[data-flow-activity]')];
    if (!tabs.length) return;

    const copy = {
        gravity: {
            en: { title: 'SAME LAUNCH SPEED', earth: 'Earth', moon: 'Moon', mars: 'Mars' },
            zh: { title: '相同起跳速度', earth: '地球', moon: '月球', mars: '火星' },
            pt: { title: 'MESMA VELOCIDADE INICIAL', earth: 'Terra', moon: 'Lua', mars: 'Marte' },
            es: { title: 'MISMA VELOCIDAD INICIAL', earth: 'Tierra', moon: 'Luna', mars: 'Marte' },
            vi: { title: 'CÙNG VẬN TỐC BAN ĐẦU', earth: 'Trái Đất', moon: 'Mặt Trăng', mars: 'Sao Hỏa' },
            fr: { title: 'MÊME VITESSE DE DÉPART', earth: 'Terre', moon: 'Lune', mars: 'Mars' }
        },
        light: {
            en: { title: 'ONE LIGHT PULSE · THREE DISTANCES', sun: 'Sun', earth: 'Earth', jupiter: 'Jupiter', neptune: 'Neptune' },
            zh: { title: '同一束光 · 三个距离', sun: '太阳', earth: '地球', jupiter: '木星', neptune: '海王星' },
            pt: { title: 'UM PULSO DE LUZ · TRÊS DISTÂNCIAS', sun: 'Sol', earth: 'Terra', jupiter: 'Júpiter', neptune: 'Netuno' },
            es: { title: 'UN PULSO DE LUZ · TRES DISTANCIAS', sun: 'Sol', earth: 'Tierra', jupiter: 'Júpiter', neptune: 'Neptuno' },
            vi: { title: 'MỘT XUNG ÁNH SÁNG · BA KHOẢNG CÁCH', sun: 'Mặt Trời', earth: 'Trái Đất', jupiter: 'Sao Mộc', neptune: 'Sao Hải Vương' },
            fr: { title: 'UNE IMPULSION · TROIS DISTANCES', sun: 'Soleil', earth: 'Terre', jupiter: 'Jupiter', neptune: 'Neptune' }
        },
        seasons: {
            en: { title: 'AXIAL TILT · 23.44°', sun: 'Sun', orbit: 'ORBIT POSITION', a: 'A', b: 'B' },
            zh: { title: '地轴倾角 · 23.44°', sun: '太阳', orbit: '轨道位置', a: 'A', b: 'B' },
            pt: { title: 'INCLINAÇÃO DO EIXO · 23,44°', sun: 'Sol', orbit: 'POSIÇÃO ORBITAL', a: 'A', b: 'B' },
            es: { title: 'INCLINACIÓN DEL EJE · 23,44°', sun: 'Sol', orbit: 'POSICIÓN ORBITAL', a: 'A', b: 'B' },
            vi: { title: 'ĐỘ NGHIÊNG TRỤC · 23,44°', sun: 'Mặt Trời', orbit: 'VỊ TRÍ QUỸ ĐẠO', a: 'A', b: 'B' },
            fr: { title: 'INCLINAISON DE L’AXE · 23,44°', sun: 'Soleil', orbit: 'POSITION ORBITALE', a: 'A', b: 'B' }
        }
    };
    const stars = [
        [22, 28, .65], [66, 190, .42], [104, 34, .38], [148, 205, .58],
        [188, 24, .46], [214, 187, .35], [276, 29, .52], [317, 202, .64],
        [350, 42, .4], [387, 178, .48], [415, 83, .62], [15, 129, .36],
        [82, 92, .28], [401, 27, .32]
    ];
    const esc = value => String(value).replace(/[&<>"']/g, character => ({
        '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    }[character]));
    const locale = () => {
        const lang = (document.documentElement.lang || 'en').toLowerCase();
        return lang.startsWith('zh') ? 'zh' : lang.startsWith('pt') ? 'pt' : lang.startsWith('es') ? 'es' :
            lang.startsWith('vi') ? 'vi' : lang.startsWith('fr') ? 'fr' : 'en';
    };
    const selected = () => tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.dataset.flowActivity || 'gravity';
    const starsMarkup = () => stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
    const commonDefs = `
        <linearGradient id="scene-sky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#040a15"/><stop offset=".56" stop-color="#09182b"/><stop offset="1" stop-color="#050a14"/></linearGradient>
        <radialGradient id="scene-vignette" cx="52%" cy="48%" r="72%"><stop offset=".54" stop-color="#08172b" stop-opacity="0"/><stop offset="1" stop-color="#02050b" stop-opacity=".72"/></radialGradient>
        <radialGradient id="scene-sun" cx="40%" cy="35%"><stop stop-color="#fffbe2"/><stop offset=".18" stop-color="#ffe5a0"/><stop offset=".54" stop-color="#ffad36" stop-opacity=".8"/><stop offset="1" stop-color="#e96d1b" stop-opacity="0"/></radialGradient>
        <radialGradient id="scene-limb" cx="30%" cy="26%" r="82%"><stop offset=".58" stop-color="#ffffff" stop-opacity="0"/><stop offset=".82" stop-color="#07121e" stop-opacity=".13"/><stop offset="1" stop-color="#01050b" stop-opacity=".7"/></radialGradient>
        <linearGradient id="scene-earth-edge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d9fbff" stop-opacity=".9"/><stop offset=".45" stop-color="#55cae3" stop-opacity=".32"/><stop offset="1" stop-color="#0c3655" stop-opacity=".78"/></linearGradient>
        <filter id="scene-glow" x="-100%" y="-100%" width="300%" height="300%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5"/></filter>
        <filter id="scene-line-glow" x="-20%" y="-50%" width="140%" height="200%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.4"/></filter>
        <pattern id="scene-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" stroke="#38546f" stroke-width=".6" fill="none" opacity=".58"/></pattern>
    `;
    const clip = (id, x, y, radius) => `<clipPath id="${id}-clip"><circle cx="${x}" cy="${y}" r="${radius}"/></clipPath>`;
    const globe = (id, x, y, radius, texture, edge='scene-limb') => `
        <g aria-hidden="true">
            <circle cx="${x}" cy="${y}" r="${radius + 2}" fill="#6fdaf1" opacity=".12" filter="url(#scene-glow)"/>
            <image href="${texture}" x="${x-radius}" y="${y-radius}" width="${radius*2}" height="${radius*2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id}-clip)"/>
            <circle cx="${x}" cy="${y}" r="${radius}" fill="url(#${edge})"/>
            <circle cx="${x}" cy="${y}" r="${radius}" fill="none" stroke="url(#scene-earth-edge)" stroke-opacity=".66" stroke-width="1.15"/>
        </g>`;
    const sun = (x, y, radius=22) => `
        <g aria-hidden="true"><circle cx="${x}" cy="${y}" r="${radius+12}" fill="#ffad36" opacity=".16" filter="url(#scene-glow)"/>
        <circle cx="${x}" cy="${y}" r="${radius}" fill="url(#scene-sun)"/>
        <circle cx="${x-4}" cy="${y-4}" r="${radius*.18}" fill="#fffbe4" opacity=".9"/></g>`;
    const label = (text, x, y, anchor='middle', size=11, cls='scene-label') => `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${cls === 'scene-kicker' ? '#f2ca72' : '#d9e8f6'}" font-family="Inter,system-ui,sans-serif" font-weight="${cls === 'scene-kicker' ? '700' : '550'}" letter-spacing="${cls === 'scene-kicker' ? '.08em' : '.01em'}" font-size="${size}">${esc(text)}</text>`;
    const arrow = (x, y1, y2) => `<path d="M${x} ${y1}V${y2}m-4 6 4-6 4 6" fill="none" stroke="#e9fbff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`;
    const shell = (defs, content) => `<svg viewBox="0 0 440 238" preserveAspectRatio="xMidYMid meet" role="img" aria-hidden="true"><defs>${commonDefs}${defs}</defs><rect width="440" height="238" rx="10" fill="url(#scene-sky)"/><g fill="#d6efff" opacity=".7">${starsMarkup()}</g><rect width="440" height="238" rx="10" fill="url(#scene-grid)" opacity=".4"/><rect width="440" height="238" rx="10" fill="url(#scene-vignette)"/>${content}</svg>`;

    const gravityScene = lang => {
        const c = copy.gravity[lang];
        const definitions = [clip('gravity-earth', 82, 160, 27), clip('gravity-moon', 220, 160, 21), clip('gravity-mars', 358, 160, 24)].join('');
        const ground = [82, 220, 358].map(x => `<path d="M${x-34} 191Q${x} 180 ${x+34} 191" fill="none" stroke="#8299b4" stroke-opacity=".38" stroke-width="1"/>`).join('');
        return shell(definitions, `${label(c.title, 220, 24, 'middle', 10, 'scene-kicker')}
            <path d="M44 190H396" stroke="#32485f" stroke-width=".7" stroke-dasharray="2 5" opacity=".7"/>
            ${ground}${arrow(82, 142, 91)}${arrow(220, 142, 91)}${arrow(358, 142, 91)}
            ${globe('gravity-earth',82,160,27,'/textures/overview/2k_earth_daymap.webp')}
            ${globe('gravity-moon',220,160,21,'/textures/previews/2k_moon.webp')}
            ${globe('gravity-mars',358,160,24,'/textures/overview/2k_mars.webp')}
            ${label(c.earth,82,218)}${label(c.moon,220,218)}${label(c.mars,358,218)}`);
    };
    const lightScene = lang => {
        const c = copy.light[lang];
        const definitions = [clip('light-earth', 175, 119, 13), clip('light-jupiter', 286, 119, 21), clip('light-neptune', 397, 119, 17)].join('');
        return shell(definitions, `${label(c.title, 220, 24, 'middle', 10, 'scene-kicker')}
            ${sun(48,119,24)}
            <path d="M80 119H414" fill="none" stroke="#9cdbeb" stroke-opacity=".18" stroke-width="7" filter="url(#scene-line-glow)"/>
            <path d="M80 119H414" fill="none" stroke="#9cc7d9" stroke-opacity=".68" stroke-width="1.3" stroke-dasharray="2 7"/>
            <path d="M108 119l8-4v8z" fill="#f3fbff" opacity=".9"/><circle cx="108" cy="119" r="3.2" fill="#fffced"/>
            ${globe('light-earth',175,119,13,'/textures/overview/2k_earth_daymap.webp')}
            ${globe('light-jupiter',286,119,21,'/textures/overview/2k_jupiter.webp')}
            ${globe('light-neptune',397,119,17,'/textures/overview/2k_neptune.webp')}
            ${label(c.sun,48,174)}${label(c.earth,175,174)}${label(c.jupiter,286,174)}${label(c.neptune,397,174)}`);
    };
    const seasonsScene = lang => {
        const c = copy.seasons[lang];
        const definitions = [clip('seasons-earth-a', 95, 122, 25), clip('seasons-earth-b', 345, 122, 25)].join('');
        const axis = (x,y) => `<path d="M${x-10} ${y-25}L${x+10} ${y+25}" stroke="#e8faff" stroke-width="1.15" stroke-linecap="round" opacity=".85"/><path d="M${x-14} ${y-17}L${x+14} ${y+17}" stroke="#75d8ee" stroke-width=".7" stroke-dasharray="2 3" opacity=".65"/>`;
        return shell(definitions, `${label(c.title,220,24,'middle',10,'scene-kicker')}
            <ellipse cx="220" cy="122" rx="151" ry="75" fill="none" stroke="#a7bbcf" stroke-opacity=".55" stroke-width="1.35" stroke-dasharray="3 6"/>
            <ellipse cx="220" cy="122" rx="151" ry="75" fill="none" stroke="#7b9bb5" stroke-opacity=".1" stroke-width="5"/>
            <path d="M126 122H314" stroke="#eab765" stroke-opacity=".2" stroke-width="1" stroke-dasharray="2 5"/>
            ${sun(220,122,20)}
            <path d="M144 87L199 107M296 107L351 87" fill="none" stroke="#ffdc87" stroke-opacity=".34" stroke-width="1.1"/>
            ${globe('seasons-earth-a',95,122,25,'/textures/overview/2k_earth_daymap.webp')}
            ${globe('seasons-earth-b',345,122,25,'/textures/overview/2k_earth_daymap.webp')}
            ${axis(95,122)}${axis(345,122)}
            ${label(c.orbit+'  '+c.a,95,199)}${label(c.sun,220,164)}${label(c.orbit+'  '+c.b,345,199)}`);
    };
    const render = () => {
        const activity = selected();
        if (activity === 'mass') return '';
        const lang = locale();
        if (activity === 'gravity') return gravityScene(lang);
        if (activity === 'light') return lightScene(lang);
        return seasonsScene(lang);
    };
    let lastActivity = '';
    let lastLocale = '';
    const update = () => {
        const activity = selected();
        const lang = locale();
        if (activity === 'mass') {
            if (lastActivity !== 'mass') {
                host.replaceChildren();
                host.removeAttribute('data-scene');
            }
            lastActivity = activity;
            lastLocale = lang;
            return;
        }
        if (activity === lastActivity && lang === lastLocale) return;
        host.innerHTML = render();
        host.dataset.scene = activity;
        lastActivity = activity;
        lastLocale = lang;
    };
    const tabObserver = new MutationObserver(update);
    tabs.forEach(tab => tabObserver.observe(tab, { attributes:true, attributeFilter:['aria-selected'] }));
    const languageObserver = new MutationObserver(update);
    languageObserver.observe(document.documentElement, { attributes:true, attributeFilter:['lang'] });
    update();
})();
