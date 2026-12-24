(function(root) {
    'use strict';
    const model = root.WhatIfModel;
    const view = root.WhatIfView;
    const $ = id => document.getElementById(id);
    const draw = view.display($('orbits'));
    const formats = [];
    function num(n,d=0) {
        formats[d] ||= new Intl.NumberFormat(root.SiteLanguage.tag(),{minimumFractionDigits:d,maximumFractionDigits:d});
        return formats[d].format(n);
    }
    const moonModel=model.SCENARIOS['two-moons'];
    const inKm = au => Math.round(au*model.AU_KM);
    const cases = {
        sun: {id:'sun-vanishes', min:30, max:365, step:5, start:100, stats:['separation','velocity']},
        moons: {id:'two-moons', min:inKm(moonModel.min), max:inKm(moonModel.max), step:inKm(moonModel.parameterStep), start:600000, stats:['distA','distB']},
        jupiter: {id:'jupiter-star', min:80, max:120, step:1, start:90, stats:['separation','sunShift']},
        mass: {id:'sun-mass', min:25, max:300, step:5, start:50, stats:['launch','escape']}
    };
    const keys=Object.keys(cases);
    let key, sim, scene, language, settings, value, time=0, progress=0;
    let playing=false, raf=0, nextModel=0, last=0, ended=false, started=false, fullRun=false, toastTimer;
    const t = id => root.WhatIfText(id,language);
    const track = (event,data={}) => root.SiteAnalytics?.track?.('what_if_'+event,{scenario:key,...data});
    const compare = $('compare');
    const param = $('parameter');
    const clock = $('clock');
    const fmtSpeed = v=>num(v*model.AU_KM/86400,2)+' km/s';
    const fmtAU = v=>num(v,3)+' '+t('au');
    const fmtKm = v=>num(Math.round(v*model.AU_KM))+' km';
    function format(v) {
        if(key==='sun') return num(v)+' '+t('days');
        if(key==='moons') return num(v)+' km';
        if(key==='jupiter') return num(v/1000,3)+' M☉';
        return num(v/100,2)+'×';
    }
    function colorTrack(input){
        input.style.setProperty('--fill',100*(input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min))+'%');
    }
    function numbers() {
        const pos=(frame,id)=>frame.bodies.find(b=>b.id===id).position;
        const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
        if(key==='mass'){
            const m=sim.metrics(0);
            return [fmtSpeed(m.speed),fmtSpeed(m.escapeSpeed)];
        }
        if(key==='moons') {
            const m=sim.metrics(time);
            return [fmtKm(m.moonA.radius),fmtKm(m.moonB.radius)];
        }
        const state=sim.state(time);
        const gap=dist(pos(state,'earth'),pos(sim.reference(time),'earth'));
        const second=key==='sun'?fmtSpeed(sim.metrics(time).speed):fmtAU(dist(pos(state,'sun'),{x:0,y:0}));
        return [fmtAU(gap),second];
    }
    function renderCanvas(){
        if(scene) draw({key,sim,scene,time,compare:compare.checked,t});
    }
    function playLabel(){
        $('play').classList.toggle('running',playing);
        $('play-label').textContent=t(playing?'pause':progress>=1?'replay':'play');
    }
    function setProgress(v) {
        progress=Math.min(1,Math.max(0,Number(v)||0));
        // The first 12% of playback shows a light-speed signal. The rest is linear in days.
        const delay=sim.signalDelayDays;
        time=delay ? (progress<.12 ? progress/.12*delay : delay+(progress-.12)/.88*(sim.durationDays-delay)) : progress*sim.durationDays;
        clock.value=String(Math.round(progress*10000));
        colorTrack(clock);
        const seconds = Math.round(time*86400);
        const days = Math.floor(time*10+.000001)/10;
        const stamp = (delay && time<=delay) || (time>0 && days===0)
            ? num(seconds)+' '+t('seconds') : num(days,days%1?1:0)+' '+t(days===1?'day':'days');
        if(stamp!==$('elapsed').textContent){
            $('elapsed').textContent=stamp;
            clock.setAttribute('aria-valuetext',stamp);
        }
        const [a,b]=numbers();
        if($('reading-a').textContent!==a) $('reading-a').textContent=a;
        if($('reading-b').textContent!==b) $('reading-b').textContent=b;
        renderCanvas();
    }
    function build() {
        nextModel=0;
        value=param.valueAsNumber;
        syncClassroomBridge(key,value);
        const params={
            sun:{durationDays:value,parameter:1},
            moons:{durationDays:90,parameter:value/model.AU_KM,maxFrames:1801},
            jupiter:{parameter:value/1000},
            mass:{parameter:value/100}
        };
        sim=model.create(settings.id,params[key]);
        scene=view.buildScene(sim,key,renderCanvas);
        updateInsight();
        setProgress(progress);
    }
    function flush() {
        if(!nextModel) return;
        cancelAnimationFrame(nextModel); build();
    }
    function notify(message) {
        clearTimeout(toastTimer);
        $('feedback').textContent=message;
        $('feedback').hidden=false;
        toastTimer=setTimeout(()=>$('feedback').hidden=true,3400);
    }
    function stop() {
        playing=false;last=0;
        if(raf) cancelAnimationFrame(raf);
        raf=0;
        playLabel();
    }
    function frame(now) {
        raf=0;
        if(!playing) return;
        const delta=last?Math.min(100,now-last):0;
        last=now;
        setProgress(progress+delta*Number($('speed').value)/16500);
        if(progress>=1){
            stop();
            if(!ended) track('complete');
            // Completion credit requires a run from the beginning. Pause and speed changes are fine.
            if(fullRun) {
                root.OrbitProgress?.record('whatif',key);
                updateChallenge();
            }
            ended=true;
        } else raf=requestAnimationFrame(frame);
    }
    function start() {
        flush();
        if(playing){ stop(); return; }
        if(progress>=1) setProgress(0);
        if(progress===0) {
            fullRun=true;
            root.OrbitProgress?.start('whatif',key);
        }
        if(!started) track('start');
        started=playing=true;
        last=0;playLabel();
        raf=requestAnimationFrame(frame);
    }
    function applyValue() {
        $('value').textContent=format(param.valueAsNumber);
        param.setAttribute('aria-valuetext',$('value').textContent);
        colorTrack(param);
    }
    function updateInsight() {
        const massChanged=key==='mass' && value!==cases.mass.start;
        const title=t(massChanged?'massQuestion':'q'+key);
        // Keep the stated outcome in sync with the selected mass, also on exported images.
        const headline=t(massChanged ? value<50?'unbound':value===100?'circular':'bound' : 'h'+key);
        $('question').textContent=title;
        $('headline').textContent=headline;
        document.title=title+' | '+t('brand');
    }
    function updateChallenge() {
        const link=$('challenge-link');
        const state=root.OrbitProgress?.snapshot();
        if(!state) { $('challenge').hidden=true; return; }
        const done=state.whatifIds.includes(key);
        const temporary=state.mode==='memory';
        link.toggleAttribute('data-complete',done);
        if(temporary && done) link.removeAttribute('href');
        else link.href='passport.html#badges';
        link.textContent=done ? (temporary?t('temporary'):'✓ '+t('complete')+' '+state.whatifs+' / 4 ↗') : t('challenge')+' ↗';
    }
    root.addEventListener('pageshow',event=>{if(event.persisted) updateChallenge();});
    root.addEventListener('storage',event=>{if(!event.key || event.key===root.OrbitProgress?.key) updateChallenge();});
    function syncClassroomBridge(key, parameter) {
        const link = $('classroom-mass-link');
        if (!link) return;
        const language = root.SiteLanguage?.read?.() || 'en';
        const copy = {
            en: 'Open the classroom version: adjust mass and speed together ↗',
            zh: '打开课堂版：同时调整太阳质量与轨道速度 ↗',
            pt: 'Abrir a versão de aula: ajuste massa e velocidade juntas ↗',
            es: 'Abrir la versión de clase: ajusta masa y velocidad juntas ↗',
            fr: 'Ouvrir la version classe : ajustez masse et vitesse ensemble ↗',
            vi: 'Mở phiên bản lớp học: điều chỉnh khối lượng và vận tốc cùng nhau ↗'
        };
        link.hidden=key!=='mass';
        if(key==='mass')link.href='classroom.html#classroom=activity=mass&mass='+(parameter/100).toFixed(2)+'&speed=1.00';
        link.textContent = copy[language] || copy.en;
    }
    function labels() {
        syncClassroomBridge(key,param.valueAsNumber);
        updateChallenge();
        $('count').textContent='0'+(keys.indexOf(key)+1)+' / 04';
        $('result').textContent=t('r'+key);
        updateInsight();
        $('method').textContent=t('m'+key);
        $('param-name').textContent=t('p'+key);
        $('min').textContent=format(settings.min);
        $('max').textContent=format(settings.max);
        $('metric-a').textContent=t(settings.stats[0]);
        $('metric-b').textContent=t(settings.stats[1]);
        $('scenarios').setAttribute('aria-label',t('tab'));
        for(const link of $('scenarios').children){
            if(link.hash==='#'+key) link.setAttribute('aria-current','page');
            else link.removeAttribute('aria-current');
        }
        for (const [element,label] of [['reset','reset'],['clock','clock'],['speed','speed'],['poster','poster'],['copy-field','link']]){
            $(element).setAttribute('aria-label',t(label));
            if(['reset','poster'].includes(element)) $(element).title=t(label);
        }
        const [href, ...labels] = {
            sun: ["experiments.html#light","Measure light travel time","测量光的旅行时间","Medir o tempo de viagem da luz","Medir el tiempo de viaje de la luz","Đo thời gian ánh sáng di chuyển","Mesurer le temps de trajet de la lumière"],
            moons: ["moon.html","Walk on the Moon","漫步月球","Caminhar na Lua","Caminar por la Luna","Đi bộ trên Mặt Trăng","Marcher sur la Lune"],
            jupiter: ["jupiter-expedition.html","Dive into Jupiter’s clouds","潜入木星云层","Mergulhar nas nuvens de Júpiter","Sumergirse en las nubes de Júpiter","Bay vào tầng mây của Sao Mộc","Plonger dans les nuages de Jupiter"],
            mass: ["experiments.html#mass","Change the Sun’s mass","改变太阳质量","Alterar a massa do Sol","Cambiar la masa del Sol","Thay đổi khối lượng Mặt Trời","Modifier la masse du Soleil"]
        }[key];
        $('scenario-trip').href = href;
        $('scenario-trip').textContent = SiteLanguage.phrase(labels) + ' ↗';
        $('related').replaceChildren(...keys.filter(id=>id!==key).map(id=>{
            const a=document.createElement('a');
            a.href='#'+id; a.textContent=t('q'+id);
            return a;
        }));
        root.ExplorerLibrary?.refresh?.();
        for (const option of $('speed').options) option.textContent=num(Number(option.value),option.value==='0.5'?1:0)+'×';
        applyValue();playLabel();
    }
    // The share parameters already describe a complete, paused experiment.
    // Reuse their validation locally without appending anything to the URL.
    root.ExplorerLibrary?.rememberExcursion?.(() => ({scenario:new URL(shareLink()).search}));
    let restoreScenario = root.ExplorerLibrary?.takeExcursion?.()?.scenario;
    function load() {
        stop();
        if(nextModel) cancelAnimationFrame(nextModel);
        nextModel=0;
        const url=new URL(location.href);
        if (restoreScenario) {
            url.search = restoreScenario;
            url.searchParams.delete('from');
            restoreScenario = null;
        }
        key=keys.includes(url.hash.slice(1)) ? url.hash.slice(1) : 'sun';
        settings=cases[key];
        const requested=Number(url.searchParams.get('p'));
        const valid=requested>=settings.min && requested<=settings.max && (requested-settings.min)%settings.step===0;
        const position=Number(url.searchParams.get('t'));
        progress=position>=0 && position<=10000?Math.round(position)/10000:0;
        value=valid?requested:settings.start;
        param.min=settings.min;
        param.max=settings.max;
        param.step=settings.step;
        param.value=value;
        const speed=url.searchParams.get('speed');
        $('speed').value=Array.from($('speed').options).some(o=>o.value===speed)?speed:'1';
        compare.checked=url.searchParams.get('compare')!=='0';
        $('baseline').hidden=!compare.checked;
        $('copy-field').hidden=true;
        $('feedback').hidden=true;
        fullRun=ended=started=false;
        labels();build();
        root.ExplorerLibrary?.visit?.('whatif:'+key);
        track('view',{source:url.searchParams.get('from')==='share'?'share':url.searchParams.get('utm_medium')==='social'?'social':'other'});
    }
    function navigate(event) {
        const a=event.target.closest('a');
        if(!a || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button!==0) return;
        event.preventDefault();
        const url=new URL(location.href);
        for(const field of ['from','p','t','compare','speed']) url.searchParams.delete(field);
        url.hash=a.hash;
        if(a.hash==='#'+key) return;
        if(location.href!==url.href) history.pushState(null,'',url);
        const related=event.currentTarget.id==='related';
        load();
        if(related) $('scenarios').scrollIntoView({block:'start'});
    }
    function shareLink() {
        const url=new URL(location.pathname,location.href);
        url.hash=key;
        url.searchParams.set('lang',language);
        url.searchParams.set('p',value);
        url.searchParams.set('t',Math.round(progress*10000));
        if(!compare.checked) url.searchParams.set('compare','0');
        if($('speed').value!=='1') url.searchParams.set('speed',$('speed').value);
        url.searchParams.set('from','share');
        return url.href;
    }
    $('share').addEventListener('click',async()=>{
        flush(); stop();
        setProgress(clock.valueAsNumber/10000);
        playLabel();
        const url=shareLink();
        try {
            await navigator.clipboard.writeText(url);
            notify(t('copied'));
            track('share',{method:'copy'});
        } catch {
            const field=$('copy-field');
            field.value=url; field.hidden=false;field.focus();field.select();
            notify(t('manual'));
        }
    });
    $('poster').addEventListener('click',()=>{
        flush();stop();
        try{
            const img=view.poster({key,sim,scene,t,time,compare:compare.checked},$('elapsed').textContent,format(value),
                $('question').textContent,$('headline').textContent);
            const a=document.createElement('a');
            a.download='what-if-'+key+'.png'; a.href=img.toDataURL('image/png'); a.click();
            notify(t('saved'));track('poster');
        } catch { notify(t('unavailable')); }
    });
    $('play').addEventListener('click',start);
    $('reset').addEventListener('click',()=>{stop();setProgress(0);playLabel();});
    $('scenarios').addEventListener('click',navigate);
    $('related').addEventListener('click',navigate);
    compare.addEventListener('change',()=>{
        $('baseline').hidden=!compare.checked;
        renderCanvas();
        track('compare',{enabled:compare.checked});
    });
    param.addEventListener('input',()=>{
        stop();applyValue();
        fullRun=ended=started=false;
        if(!nextModel) nextModel=requestAnimationFrame(build);
        playLabel();
    });
    param.addEventListener('change',()=>{flush();track('adjust');});
    clock.addEventListener('input',()=>{
        const next=clock.valueAsNumber/10000;
        fullRun=false;
        stop();flush();setProgress(next);playLabel();
    });
    clock.addEventListener('change',()=>track('scrub'));
    root.addEventListener('popstate',load);
    root.addEventListener('resize',renderCanvas);
    if(root.ResizeObserver) new ResizeObserver(renderCanvas).observe($('orbits'));
    document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
    root.SiteLanguage.bind('lang-toggle',lang=>{
        language=lang;
        formats.length=0;
        document.querySelectorAll('[data-t]').forEach(element=>element.textContent=t(element.dataset.t));
        if(!sim) load();
        else {labels();setProgress(progress);}
    });
})(window);
