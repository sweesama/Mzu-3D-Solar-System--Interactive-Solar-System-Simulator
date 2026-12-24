'use strict';
// The launch radius is the unit of length and the original circular speed
// the unit of speed. The planet starts at (1, 0), moving tangentially.
// r(theta) = p/(1+(p-1)cos(theta)) puts the focus at the Sun even when
// the starting point is the apoapsis. A single open orbit ends at infinity.
function classroomOrbit(mass, speed) {
    const p = speed * speed / mass;
    const e = Math.abs(p - 1);
    const open = p >= 2;
    const angle = open ? Math.acos(-1 / (p - 1)) : Math.PI * 2;
    const points = [];
    for (let step = 0; step <= 480; step++) {
        const theta = angle * step / 480;
        const r = p / (1 + (p - 1) * Math.cos(theta));
        // Keep the SVG coordinates finite. For very long ellipses the far
        // portion lies beyond the left of the view, so break the line there.
        if (r > 8 || !(r > 0)) {
            if (open) break;
            if (points.at(-1) !== null) points.push(null);
            continue;
        }
        points.push([r * Math.cos(theta), r * Math.sin(theta)]);
    }
    return { points, e, open, near:p/(1+e), far:open ? Infinity : p/(1-e) };
}

if (typeof document !== 'undefined') (() => {
    const panel = document.getElementById('flow-mass-model');
    const byId = id => document.getElementById(id);
    const t = (...labels) => SiteLanguage.phrase(labels);
    const figure = document.createElement('figure');
    figure.id = 'mass-diagram';
    figure.setAttribute('translate','no');
    figure.innerHTML = `
        <svg viewBox="0 0 440 238" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="mass-legend mass-apsides">
            <defs>
                <linearGradient id="orbit-sky" x1="0" y1="0" x2="1" y2="1">
                    <stop stop-color="#050b16"/>
                    <stop offset=".55" stop-color="#091729"/>
                    <stop offset="1" stop-color="#050a14"/>
                </linearGradient>
                <radialGradient id="orbit-vignette" cx="55%" cy="48%" r="72%">
                    <stop offset=".55" stop-color="#071327" stop-opacity="0"/>
                    <stop offset="1" stop-color="#02050b" stop-opacity=".68"/>
                </radialGradient>
                <radialGradient id="orbit-sun" cx="42%" cy="38%">
                    <stop stop-color="#fffbe0"/>
                    <stop offset=".2" stop-color="#ffe9a1"/>
                    <stop offset=".55" stop-color="#ffad36" stop-opacity=".78"/>
                    <stop offset="1" stop-color="#e66818" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="orbit-path" x1="0" y1="1" x2="1" y2="0">
                    <stop stop-color="#4bb8e8"/>
                    <stop offset=".48" stop-color="#8cecff"/>
                    <stop offset="1" stop-color="#53c4e4"/>
                </linearGradient>
                <linearGradient id="orbit-planet" x1=".2" y1=".1" x2=".85" y2=".9">
                    <stop stop-color="#e6fbff"/>
                    <stop offset=".22" stop-color="#79dcec"/>
                    <stop offset=".72" stop-color="#2389bc"/>
                    <stop offset="1" stop-color="#104565"/>
                </linearGradient>
                <filter id="orbit-soft-glow" x="-100%" y="-100%" width="300%" height="300%" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="5"/>
                </filter>
                <filter id="orbit-path-glow" x="-20%" y="-40%" width="140%" height="180%" color-interpolation-filters="sRGB">
                    <feGaussianBlur stdDeviation="3.2"/>
                </filter>
                <pattern id="orbit-grid" width="22" height="22" patternUnits="userSpaceOnUse">
                    <path d="M22 0H0V22" stroke="#35506c" stroke-width=".62" fill="none" opacity=".62"/>
                </pattern>
            </defs>
            <rect width="440" height="238" rx="10" fill="url(#orbit-sky)"/>
            <g id="orbit-stars" fill="#d6efff" aria-hidden="true">
                <circle cx="26" cy="29" r=".75" opacity=".62"/><circle cx="72" cy="184" r=".55" opacity=".42"/>
                <circle cx="111" cy="34" r=".42" opacity=".38"/><circle cx="142" cy="208" r=".7" opacity=".5"/>
                <circle cx="188" cy="24" r=".52" opacity=".45"/><circle cx="211" cy="189" r=".36" opacity=".35"/>
                <circle cx="286" cy="26" r=".58" opacity=".46"/><circle cx="319" cy="203" r=".72" opacity=".58"/>
                <circle cx="353" cy="42" r=".43" opacity=".38"/><circle cx="387" cy="181" r=".55" opacity=".45"/>
                <circle cx="413" cy="82" r=".7" opacity=".55"/><circle cx="18" cy="133" r=".38" opacity=".36"/>
            </g>
            <rect width="440" height="238" rx="10" fill="url(#orbit-grid)" opacity=".48"/>
            <rect width="440" height="238" rx="10" fill="url(#orbit-vignette)"/>
            <circle cx="242" cy="119" r="88" fill="none" stroke="#b7c8da" stroke-opacity=".58" stroke-dasharray="3 6" stroke-width="1.45"/>
            <circle cx="242" cy="119" r="88" fill="none" stroke="#8fa8c0" stroke-opacity=".12" stroke-width="5"/>
            <path id="mass-path-glow" fill="none" stroke="#54d8f4" stroke-opacity=".32" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" filter="url(#orbit-path-glow)"/>
            <path id="mass-path" fill="none" stroke="url(#orbit-path)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
            <circle cx="242" cy="119" r="26" fill="#ffad36" opacity=".18" filter="url(#orbit-soft-glow)"/>
            <circle cx="242" cy="119" r="17" fill="url(#orbit-sun)"/>
            <circle cx="238.5" cy="115.5" r="3.3" fill="#fffbe0" opacity=".86"/>
            <circle cx="242" cy="119" r="3.8" fill="#ffd77c"/>
            <circle cx="330" cy="119" r="10" fill="#43c9ed" opacity=".16" filter="url(#orbit-soft-glow)"/>
            <circle cx="330" cy="119" r="6" fill="url(#orbit-planet)" stroke="#e6fcff" stroke-width="1.25"/>
            <path id="mass-velocity" fill="none" stroke="#e7fbff" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" opacity=".94"/>
        </svg>
        <figcaption><div id="mass-legend"><span></span><strong></strong></div><div id="mass-apsides"></div></figcaption>`;
    panel.prepend(figure);
    function render() {
        if (panel.hidden) return;
        const speed = byId('flow-mass-speed').valueAsNumber;
        const curve = classroomOrbit(byId('flow-mass-factor').valueAsNumber, speed);
        const num = new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:3});
        const shape = curve.open ? t('Escape','逃逸轨道','Escape','Escape','Thoát ly','Échappement') :
            curve.e < .000001 ? t('Circle','圆形轨道','Círculo','Círculo','Đường tròn','Cercle') :
            t('Ellipse','椭圆轨道','Elipse','Elipse','Elip','Ellipse');
        const pathData = curve.points.map((point,i,list) => point ?
            (list[i-1] ? 'L' : 'M') + (242+88*point[0]).toFixed(2) + ' ' + (119-88*point[1]).toFixed(2) : '').join('');
        byId('mass-path').setAttribute('d', pathData);
        byId('mass-path-glow').setAttribute('d', pathData);
        const tip = 109 - speed * 25;
        byId('mass-velocity').setAttribute('d','M330 111V'+tip+'m-4 6 4-6 4 6');
        byId('mass-legend').firstElementChild.textContent = '┄ 1 AU';
        byId('mass-legend').lastElementChild.textContent = '━ '+ shape + ' · e = ' + num.format(curve.e);
        byId('mass-apsides').textContent =
            t('Closest','近日点','Periélio','Perihelio','Cận nhật','Périhélie')+' '+num.format(curve.near)+' AU  ·  '+
            t('Farthest','远日点','Afélio','Afelio','Viễn nhật','Aphélie')+' '+num.format(curve.far)+' AU';
    }
    // The activity can change via a tab, restored link or history navigation.
    new MutationObserver(render).observe(panel, {attributes:true,attributeFilter:['hidden']});
    panel.addEventListener('input',render);
    window.addEventListener('site-language-change',render);
    window.addEventListener('pageshow',render);
    window.addEventListener('popstate',render);
    render();
})();
