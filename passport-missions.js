(function(root) {
    'use strict';
    const progress = root.OrbitProgress;
    const daily = document.getElementById('daily');
    const badges = document.getElementById('badges');
    let nextDay, lastDay, refresh;
    const BADGE_IDS = ['first_landing','field_scout','cartographer','lab_crew','orbit_artist',
        'signal_sent','skywatcher','intergalactic','regular_visitor','what_if_explorer'];
    const BADGE_BASELINE_KEY = 'mzu-analytics-badge-baseline-v1';
    function element(parent, tag, className, value) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (value != null) el.textContent = value;
        parent.append(el);
        return el;
    }
    function render(language, archive) {
        const index = {en:0, zh:1, pt:2, es:3}[language];
        const t = (...words) => root.SiteLanguage.phrase(words, language);
        const data = progress.snapshot();
        const mission = root.OrbitMissions.get(language, data);
        const has = key => Number(data.activities.includes(key));
        const whatIfCards = [
            ['sun',t('What if the Sun vanished?','假如太阳消失？','E se o Sol desaparecesse?','¿Y si desapareciera el Sol?'),t('Watch Earth leave its orbit.','观察地球离开原来的轨道。','Veja a Terra deixar a órbita.','Mira cómo la Tierra deja su órbita.')],
            ['moons',t('Give Earth two moons','给地球加上第二颗月亮','Dê duas luas à Terra','Dale dos lunas a la Tierra'),t('Compare two equal-mass moons.','比较两颗相同质量的月亮。','Compare duas luas com a mesma massa.','Compara dos lunas de igual masa.')],
            ['jupiter',t('Replace Jupiter with a star','把木星换成恒星','Substitua Júpiter por uma estrela','Sustituye Júpiter por una estrella'),t('See the Sun move too.','观察太阳也会被牵动。','Veja o Sol mover-se também.','Mira cómo el Sol también se mueve.')],
            ['mass',t('Change the Sun’s mass','改变太阳质量','Mude a massa do Sol','Cambia la masa del Sol'),t('Find the escape-speed threshold.','寻找逃逸速度的临界点。','Encontre o limite da velocidade de escape.','Encuentra el límite de la velocidad de escape.')]
        ];
        const nextLab = progress.labs.find(id=>!has('lab:'+id)) || 'jump';
        const medals = [
            [t('First landing','首次着陆','Primeiro pouso','Primer aterrizaje'),
             t('Find a landmark','发现一处地标','Descubra um lugar','Descubre un lugar'),
             archive.total,1,'#expeditions-title','M17 34V13l17 4-17 5M11 35q13-4 26 0'],
            [t('Field scout','实地调查员','Em campo','En el terreno'),
             t('Finish one expedition','完成一次完整探险','Conclua uma expedição','Completa una expedición'),
             archive.complete,1,'#expeditions-title','M11 32l10-18 6 12 4-6 7 12zM18 20l3 2 3-2'],
            [t('Cartographer','星际制图师','Mapa estelar','Mapa estelar'),
             t('Find all 40 landmarks','发现全部 40 处地标','Descubra os 40 lugares','Descubre los 40 lugares'),
             archive.total,40,'#expeditions-title','M24 11a13 13 0 1 1 0 26 13 13 0 1 1 0-26M18 30l4-9 8-3-4 9z'],
            [t('Lab crew','实验研究员','No laboratório','En el laboratorio'),
             t('Run all six experiments','运行全部六个实验','Faça os seis experimentos','Realiza los seis experimentos'),
             data.labs,6,'experiments.html#'+nextLab,'M19 12h10M21 12v10l-8 13h22l-8-13V12M18 27h12M23 31h1'],
            [t('Orbit artist','轨道设计师','Arte em órbita','Arte en órbita'),
             t('Save a sandbox system','保存一个沙盒星系','Salve um sistema','Guarda un sistema'),
             has('sandbox:save'),1,'gravity-sandbox.html','M24 15a9 9 0 1 1 0 18 9 9 0 1 1 0-18M15 23C-7 44 51 20 36 19l-3 1'],
            [t('Signal sent','深空信号','Sinal enviado','Señal enviada'),
             t('Share or copy a sandbox link','分享或复制沙盒链接','Compartilhe ou copie o link de um sistema','Comparte o copia el enlace de un sistema'),
             has('sandbox:share'),1,'gravity-sandbox.html','M14 35l8-9M15 16l17 15Q11 36 15 16M22 24l6-7M28 12q8 1 9 8'],
            [t('Skywatcher','天象观测员','De olho no céu','Mirada al cielo'),
             t('Open a calendar event in 3D','从日历打开三维天象','Abra um evento do calendário em 3D','Abre un evento del calendario en 3D'),
             has('event:view'),1,'today.html#events','M29 14a11 11 0 1 0 6 16 12 12 0 0 1-6-16M35 12v8m-4-4h8'],
            [t('Intergalactic','星系旅行者','Entre galáxias','Entre galaxias'),
             t('Reach Andromeda','抵达仙女座星系','Chegue a Andrômeda','Llega a Andrómeda'),
             has('voyage:beyond'),1,'cosmic-journey.html','M10 26q4-16 21-12c13 4 1 18-7 10-8-8-20 6-7 10q17 4 21-12'],
            [t('Regular visitor','常驻探险家','Visitas frequentes','Visitas frecuentes'),
             t('Finish three daily missions','完成三次每日任务','Cumpra três missões diárias','Completa tres misiones diarias'),
             data.days.length,3,'#daily','M24 10l4 10 10 1-8 7 2 10-8-6-8 6 2-10-8-7 10-1z'],
            [t('What If explorer','假设宇宙探索者','Explorador E Se','Explorador ¿Y si?'),
             t('Complete all four What If experiments','完成全部四个假设实验','Conclua os quatro experimentos E Se','Completa los cuatro experimentos ¿Y si?'),
             data.whatifs,4,'what-if.html','M24 8l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1z']
        ];
        const earnedBadgeIds = medals.reduce((set, medal, index) => {
            if (medal[2] >= medal[3]) set.add(BADGE_IDS[index]);
            return set;
        }, new Set());
        let previousBadgeIds = null;
        try {
            const stored = root.localStorage.getItem(BADGE_BASELINE_KEY);
            if (stored) previousBadgeIds = new Set(JSON.parse(stored).filter(id => BADGE_IDS.includes(id)));
        } catch { /* Private windows keep the baseline in memory only. */ }
        if (!previousBadgeIds) {
            previousBadgeIds = new Set(earnedBadgeIds);
        } else {
            for (const badgeId of earnedBadgeIds) {
                if (!previousBadgeIds.has(badgeId)) {
                    root.SiteAnalytics?.track?.('badge_unlocked',{badge_id:badgeId});
                }
            }
        }
        try { root.localStorage.setItem(BADGE_BASELINE_KEY, JSON.stringify([...earnedBadgeIds])); } catch { /* optional */ }
        const unlocked = medals.filter(([, ,value,goal])=>value>=goal).length;
        const label = t('Badges','徽章','Insígnias','Insignias')+' · '+unlocked+' / '+medals.length;
        const date = (day,options) => new Intl.DateTimeFormat(['en','zh-CN','pt-BR','es'][index] || language,
            {...options,timeZone:'UTC'}).format(new Date(day * 86400000));
        daily.replaceChildren();
        const content = element(daily,'div');
        element(content,'p','eyebrow',t('DAILY MISSION','每日任务','MISSÃO DIÁRIA','MISIÓN DIARIA')+'   /   '+date(data.today,{month:'short',day:'numeric'}));
        element(content,'h2','',mission.title).id = 'daily-title';
        element(content,'p','mission-body',mission.body);
        const go = element(content,'a',data.done?'secondary-button':'primary-button',data.done
            ? t('✓ Complete · Revisit','✓ 已完成 · 再去看看','✓ Concluída · Rever','✓ Completada · Volver')
            : t('Start mission →','开始任务 →','Começar missão →','Iniciar misión →'));
        go.id = 'daily-start';
        const link = new URL(mission.href,location.href);
        link.searchParams.set('lang',language);
        go.href = link.href;
        go.addEventListener('click', () => {
            root.SiteAnalytics?.track?.('daily_mission_entry',{
                mission_type:mission.type, mission_id:mission.id
            });
        }, { once:true });
        const week = element(daily,'div','mission-week');
        element(week,'strong','',t('Day streak','连续完成天数','Dias seguidos','Días seguidos')+' · '+data.run);
        const row = element(week,'ol');
        for(let d=data.today-6;d<=data.today;d++){
            const completed = data.days.includes(d);
            const day = element(row,'li',completed?'checked':'');
            element(day,'span','',date(d,{weekday:'narrow'}));
            element(day,'b','',completed?'✓':date(d,{day:'numeric'}));
            day.setAttribute('aria-label',date(d,{weekday:'long',month:'long',day:'numeric'})+' · '+
                (completed?t('Complete','已完成','Concluída','Completada'):t('Incomplete','未完成','Pendente','Pendiente')));
            if(d===data.today) day.setAttribute('aria-current','date');
        }
        element(week,'a','',label+'   ↓').href = '#badges';
        if(data.mode!=='localStorage') element(week,'p','mission-body',
            data.mode==='sessionStorage' ? t('Progress lasts for this tab only.','进度仅在此标签页保留。','Progresso salvo apenas nesta aba.','El progreso solo se guarda en esta pestaña.')
            : t('Progress cannot be saved.','当前无法保存进度。','Não é possível salvar.','No se puede guardar el progreso.'));
        badges.replaceChildren();
        const challenge = element(badges,'div','whatif-challenges');
        element(challenge,'p','eyebrow',t('WHAT IF?','假如……','E SE…?','¿Y SI…?'));
        element(challenge,'h2','',t('Four orbital challenges','四个轨道实验挑战','Quatro desafios orbitais','Cuatro desafíos orbitales'));
        element(challenge,'p','mission-body',t('Play a simulation from start to finish to add it to your passport.','完整运行一次模拟，就能将它加入探索护照。','Assista a uma simulação do início ao fim para registrá-la no passaporte.','Reproduce una simulación de principio a fin para añadirla al pasaporte.'));
        const challengeGrid = element(challenge,'div','whatif-grid');
        for (const [id,name,detail] of whatIfCards) {
            const complete = data.whatifIds.includes(id);
            const card = element(challengeGrid,'a',complete?'complete':'');
            card.href = 'what-if.html#'+id;
            card.dataset.whatifId = id;
            card.setAttribute('aria-label',name+' · '+(complete?t('Complete','已完成','Concluído','Completado'):t('Try this experiment','试试这个实验','Experimentar','Probar este experimento')));
            element(card,'strong','',name);
            element(card,'span','',detail);
            element(card,'small','',complete?t('✓ Complete','✓ 已完成','✓ Concluído','✓ Completado'):t('Not run yet','尚未运行','Ainda não executado','Aún no ejecutado'));
        }
        const heading = element(badges,'div','section-heading');
        element(heading,'h2','',label).id='badges-title';
        const grid = element(badges,'div','medal-grid');
        for (const [index, [name,rule,value,goal,href,path]] of medals.entries()) {
            const earned = value>=goal;
            const item = element(grid,'a',earned?'earned':'');
            item.dataset.badgeId = BADGE_IDS[index];
            item.href=href;
            const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
            svg.setAttribute('viewBox','0 0 48 48');
            svg.setAttribute('aria-hidden','true');
            const glyph = document.createElementNS(svg.namespaceURI,'path');
            glyph.setAttribute('d',path);
            svg.append(glyph);
            item.append(svg);
            const body = element(item,'div');
            element(body,'strong','',name);
            element(body,'span','',rule);
            element(body,'small','',earned ? t('✓ Earned','✓ 已获得','✓ Conquistada','✓ Conseguida') : value+' / '+goal+'  →');
        }
        lastDay = data.today;
        refresh = () => render(language,archive);
        clearTimeout(nextDay);
        const tomorrow = new Date();
        tomorrow.setHours(24,0,0,80);
        nextDay = setTimeout(refresh, Math.max(100,tomorrow-Date.now()));
    }
    document.addEventListener('visibilitychange',()=>{
        if(!document.hidden && progress.dayOf(new Date())!==lastDay) refresh?.();
    });
    root.addEventListener('passport-progress',()=>refresh?.());
    root.PassportMissions = Object.freeze({render});
})(globalThis);
