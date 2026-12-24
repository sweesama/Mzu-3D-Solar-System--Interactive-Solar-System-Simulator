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
        <svg viewBox="0 0 440 238" role="img" aria-labelledby="mass-legend mass-apsides">
            <defs>
                <radialGradient id="orbit-sun"><stop stop-color="#ffeeaa"/><stop offset=".18" stop-color="#ffb640" stop-opacity=".7"/><stop offset="1" stop-color="#ed7c16" stop-opacity="0"/></radialGradient>
                <pattern id="orbit-grid" width="22" height="22" patternUnits="userSpaceOnUse" x="242" y="119"><path d="M22 0H0V22" stroke="#24344a" stroke-width=".72" fill="none"/></pattern>
            </defs>
            <rect width="440" height="238" fill="url(#orbit-grid)"/>
            <circle cx="242" cy="119" r="88" fill="none" stroke="#9cafc8" stroke-dasharray="4 5" stroke-width="1.8"/>
            <path id="mass-path" fill="none" stroke="#67dbf0" stroke-width="2.4" stroke-linejoin="round"/>
            <circle cx="242" cy="119" r="23" fill="url(#orbit-sun)"/>
            <circle cx="242" cy="119" r="3.4" fill="#ffdc80"/>
            <circle cx="330" cy="119" r="5.6" fill="#8ddbef" stroke="#e5fdff" stroke-width="1.5"/>
            <path id="mass-velocity" fill="none" stroke="#e1f9ff" stroke-width="1.8" stroke-linecap="round"/>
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
        byId('mass-path').setAttribute('d', curve.points.map((point,i,list) => point ?
            (list[i-1] ? 'L':'M')+(242+88*point[0]).toFixed(2)+' '+(119-88*point[1]).toFixed(2) : '').join(''));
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