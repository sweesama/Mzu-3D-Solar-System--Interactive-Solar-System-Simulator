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

// Orbital time is measured in years. Kepler's equation for bound trajectories,
// Barker's equation at escape velocity and hyperbolic anomaly above it.
function planetPosition(mass, speed, years) {
    const p=speed*speed/mass, signed=p-1;
    const t=2*Math.PI*years*Math.sqrt(mass);
    if (Math.abs(p-2)<1e-8) {
        const d=2*Math.sinh(Math.asinh(1.5*t/Math.SQRT2)/3);
        return [1-d*d,2*d];
    }
    const a=1/Math.abs(2-p), mean=t/(a*Math.sqrt(a));
    if (p<2) {
        const m=(mean+Math.PI)%(2*Math.PI)-Math.PI;
        let lo=-Math.PI,hi=Math.PI;
        // Bisection stays stable for nearly radial, highly eccentric paths.
        for(let i=0;i<33;i++){
            const u=(lo+hi)/2;
            if(u-signed*Math.sin(u)<m)lo=u;
            else hi=u;
        }
        const u=(lo+hi)/2;
        return [a*(Math.cos(u)-signed), Math.sqrt(a*p)*Math.sin(u)];
    }
    let lo=0,hi=Math.asinh(mean/signed)+3;
    for(let i=0;i<33;i++){
        const h=(lo+hi)/2;
        if(signed*Math.sinh(h)-h<mean)lo=h;
        else hi=h;
    }
    const h=(lo+hi)/2;
    return [a*(signed-Math.cosh(h)),Math.sqrt(a*p)*Math.sinh(h)];
}

if (typeof document !== 'undefined') (() => {
    const $=id=>document.getElementById(id);
    const panel=$('flow-mass-model');
    const t=(...labels)=>SiteLanguage.phrase(labels);
    const figure=document.createElement('figure');
    figure.id='mass-diagram';
    figure.setAttribute('translate','no');
    figure.innerHTML=`
    <svg viewBox="0 0 680 480" role="img" aria-labelledby="mass-legend mass-apsides">
        <defs>
            <radialGradient id="solar-corona">
                <stop offset=".13" stop-color="#ffffca"/>
                <stop offset=".22" stop-color="#ffb037" stop-opacity=".68"/>
                <stop offset=".4" stop-color="#ff9114" stop-opacity=".23"/>
                <stop offset=".7" stop-color="#ea5f0a" stop-opacity=".052"/>
                <stop offset="1" stop-color="#f04b02" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="daylight" cx=".3" cy=".45" r=".69">
                <stop stop-color="#b7deff" stop-opacity="0"/>
                <stop offset=".32" stop-color="#17395b" stop-opacity=".06"/>
                <stop offset=".54" stop-color="#020617" stop-opacity=".7"/>
                <stop offset=".84" stop-color="#000211" stop-opacity=".97"/>
                <stop offset="1" stop-color="#498bd3" stop-opacity=".7"/>
            </radialGradient>
            <clipPath id="solar-disc"><circle r="28"/></clipPath>
            <clipPath id="world-disc"><circle r="15"/></clipPath>
            <filter id="soft-light" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="4"/></filter>
        </defs>
        <circle id="original-path" fill="none" stroke="#c6d7ee" stroke-width="1.2" stroke-opacity=".54" stroke-dasharray="5 6"/>
        <path id="mass-path-glow" stroke="#49b7ff" fill="none" stroke-width="6" opacity=".19" filter="url(#soft-light)"/>
        <path id="mass-path" stroke="#8cd9ff" fill="none" stroke-width="2"/>
        <g id="model-sun">
            <circle r="146" fill="url(#solar-corona)"/>
            <circle r="30" fill="#ffcd53"/>
            <image href="/textures/sandbox/sun.webp" x="-28" y="-28" width="56" height="56" clip-path="url(#solar-disc)" preserveAspectRatio="xMidYMid slice"/>
            <circle r="28" fill="#ffbb24" opacity=".28" stroke="#fff5b6" stroke-width="2"/>
        </g>
        <g id="launch"><circle r="4" fill="#fff"/><path id="mass-velocity" stroke="#dceaf8" stroke-width="1.8" stroke-linecap="round" fill="none"/></g>
        <g id="model-earth">
            <circle r="16" fill="#439bec" opacity=".65" filter="url(#soft-light)"/>
            <circle r="15.8" fill="#5d9bc8"/>
            <image href="/textures/overview/2k_earth_daymap.webp" x="-31" y="-15" width="60" height="30" clip-path="url(#world-disc)"/>
            <image href="/textures/overview/2k_earth_clouds.webp" x="-31" y="-15" width="60" height="30" opacity=".45" clip-path="url(#world-disc)" style="mix-blend-mode:screen"/>
            <circle r="15" fill="url(#daylight)"/>
        </g>
    </svg>
    <figcaption>
      <div id="mass-legend"><span></span><span></span></div>
      <div class="transport"><button type="button" id="orbit-play"></button><button type="button" id="orbit-rewind">↺</button><button type="button" id="orbit-rate">1×</button></div>
    </figcaption>`;
    $('mass-stage').append(figure);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let running=!motion.matches, visible=true, last=0, raf, years=0, rate=1, model;
    let outside=false;
    const play=$('orbit-play');
    function playback(){
        const label=outside?t('Replay','重播','Repetir','Repetir','Phát lại','Rejouer'):running?t('Pause','暂停','Pausar','Pausa','Tạm dừng','Pause'):t('Play','播放','Reproduzir','Reproducir','Phát','Lire');
        play.title=label;play.setAttribute('aria-label',label);
        play.innerHTML='<svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor"><path d="'+(running?'M4 3h4v14H4zm8 0h4v14h-4z':'M5 2L18 10 5 18Z')+'"/></svg>';
        $('orbit-rewind').title=t('Restart','从起点重播','Reiniciar','Reiniciar','Phát lại','Recommencer');
        $('orbit-rewind').setAttribute('aria-label',$('orbit-rewind').title);
        $('orbit-rate').title=t('Playback speed','播放速度','Velocidade','Velocidad','Tốc độ','Vitesse');
        cancelAnimationFrame(raf);last=0;
        if (running && visible && !panel.hidden && !document.hidden)raf=requestAnimationFrame(frame);
    }
    function draw(){
        if (!model)return;
        const {mass,speed,scale,cx}=model;
        const [x,y]=planetPosition(mass,speed,years);
        const px=cx+x*scale,py=240-y*scale;
        // Never teleport a departing planet back to the launch point.
        if (px<15||px>665||py<14||py>466) {
            outside=true;
            running=false;
            playback();
            return;
        }
        const r=scale*Math.hypot(x,y);
        $('model-earth').setAttribute('transform','translate('+(years===0?cx+scale:px)+' '+(years===0?240:py)+') rotate('+(-Math.atan2(y,x)*180/Math.PI)+') scale('+Math.min(1,r/40)+')');
    }
    function frame(now){
        if(!running||!visible||panel.hidden||document.hidden)return;
        if(last)years+=Math.min(now-last,64)*rate/24000;
        last=now;draw();if(running)raf=requestAnimationFrame(frame);
    }
    function rewind() {
        years=0;
        outside=false;
        draw();
        playback();
    }
    play.onclick=()=>{
        if(outside)rewind();
        running=!running;
        playback();
    };
    $('orbit-rewind').onclick=rewind;
    $('orbit-rate').onclick=()=>{rate=rate===4?.5:rate*2;$('orbit-rate').textContent=rate+'×'};
    $('show-reference').onchange=()=>render();
    motion.addEventListener?.('change',()=>{if(motion.matches){running=false;playback()}});
    document.addEventListener('visibilitychange',playback);
    if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playback()}).observe(figure);
    function render() {
        if(panel.hidden){playback();return}
        const mass=$('flow-mass-factor').valueAsNumber;
        const input=$('flow-mass-speed').valueAsNumber;
        // Snap to the exact circular solution within half a displayed increment.
        const speed=Math.abs(input-Math.sqrt(mass))<.0005?Math.sqrt(mass):input;
        const curve=classroomOrbit(mass,speed), circular=curve.e<1e-8;
        // For outward ellipses the semiminor axis is sqrt(aphelion).
        // Fit both apsides up to the 8 AU sampling limit. Use a local view
        // beyond that so escape and nearly parabolic paths remain legible.
        const fit=curve.far<=8;
        const scale=fit?Math.min(202/Math.sqrt(curve.far),602/(1+curve.far)):106;
        const cx=fit?340+(curve.far-1)*scale/2:426;
        if (!model||speed!==model.speed||mass!==model.mass){
            if(outside&&!motion.matches)running=true;
            years=0;
            outside=false;
        }
        model={mass,speed,scale,cx};
        const num=new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:3});
        const shape=curve.open?t('Escape','逃逸轨道','Escape','Escape','Thoát ly','Échappement'):
          circular?t('Circle','圆形轨道','Círculo','Círculo','Đường tròn','Cercle'):t('Ellipse','椭圆轨道','Elipse','Elipse','Elip','Ellipse');
        const path=curve.points.map((pt,i,list)=>pt?(list[i-1]?'L':'M')+(cx+scale*pt[0]).toFixed(2)+' '+(240-scale*pt[1]).toFixed(2):'').join('');
        for(const id of ['mass-path','mass-path-glow'])$(id).setAttribute('d',path);
        $('original-path').setAttribute('cx',cx);
        $('original-path').setAttribute('cy',240);
        $('original-path').setAttribute('r',scale);
        $('original-path').style.display=$('show-reference').checked?'':'none';
        $('model-sun').setAttribute('transform','translate('+cx+' 240) scale('+Math.min(1.15,scale*curve.near/39,.88+.1*mass)+')');
        $('launch').setAttribute('transform','translate('+(cx+scale)+' 240)');
        $('mass-velocity').setAttribute('d','M0 -13V'+(-29-speed*24)+'m-5 7 5-7 5 7');
        const legend=$('mass-legend');legend.firstElementChild.textContent=$('show-reference').checked?'┄ 1 AU':'';
        legend.lastElementChild.textContent='━ '+shape+' · e = '+num.format(curve.e);
        $('mass-apsides').textContent=t('Closest','近日点','Periélio','Perihelio','Cận nhật','Périhélie')+' '+num.format(curve.near)+' AU · '+
            t('Farthest','远日点','Afélio','Afelio','Viễn nhật','Aphélie')+' '+num.format(curve.far)+' AU';
        const days=num.format(365.256*Math.sqrt(((curve.near+curve.far)/2)**3/mass));
        $('mass-period').textContent=curve.open?'':t('Period','公转周期','Período','Período','Chu kỳ','Période')+' '+days+' '+t('days','天','dias','días','ngày','jours');
        const near=num.format(curve.near),far=num.format(curve.far);
        $('orbit-insight').textContent=curve.open?
            t('At this speed Earth escapes. It won’t return to the starting point.','地球达到逃逸速度，会一直远离太阳，不再回到起点。','A Terra escapa e não volta ao ponto de partida.','La Tierra escapa y no vuelve al punto de partida.','Trái Đất thoát ra và không quay lại điểm xuất phát.','La Terre s’échappe sans revenir au point de départ.'):
            circular?t('Earth stays 1 AU from the Sun. One orbit takes '+days+' days.','地球始终与太阳相距 1 天文单位。绕一圈需要 '+days+' 天。','A distância é de 1 UA. Uma volta leva '+days+' dias.','La distancia es de 1 UA. Una vuelta tarda '+days+' días.','Khoảng cách luôn là 1 AU. Một vòng mất '+days+' ngày.','La Terre reste à 1 UA du Soleil. Un tour dure '+days+' jours.'):
            speed<Math.sqrt(mass)?
            t('Earth falls inward to '+near+' AU, then swings back out.','地球会向太阳靠近，最近时相距 '+near+' 天文单位，然后重新向外飞。','A Terra chega a '+near+' UA do Sol e volta a se afastar.','La Tierra se acerca hasta '+near+' UA del Sol y vuelve a alejarse.','Trái Đất đến gần Mặt Trời nhất ở '+near+' AU rồi lại đi xa.','La Terre se rapproche à '+near+' UA du Soleil, puis s’en éloigne.'):
            t('Earth swings out to '+far+' AU before falling back.','地球向外飞到 '+far+' 天文单位，随后回落。','A Terra chega a '+far+' UA antes de voltar.','La Tierra se aleja hasta '+far+' UA antes de volver.','Trái Đất đi xa tới '+far+' AU rồi quay lại.','La Terre s’éloigne jusqu’à '+far+' UA avant de revenir.');
        const example=input===1&&mass===1?'original':input===1&&mass===2?'double':input===Math.ceil(Math.sqrt(2*mass)*1000)/1000?'escape':'';
        document.querySelectorAll('[data-case]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.case===example)));
        draw();playback();
    }
    window.ClassroomOrbitView={render};
    window.addEventListener('pageshow',render);
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});
    else render();
})();
