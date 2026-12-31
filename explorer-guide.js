(function(root) {
    'use strict';
    // Move existing links so search engines, keyboard users and both layouts share one destination.
    const words={
        planets:['Planets','行星','Planetas','Planetas','Hành tinh','Planètes'],
        skyTargets:['Stars, constellations & deep sky','恒星、星座与深空','Estrelas, constelações e céu profundo','Estrellas, constelaciones y cielo profundo','Sao, chòm sao và bầu trời sâu','Étoiles, constellations et ciel profond'],
        tools:['Tools & reference','工具与资料','Ferramentas e referências','Herramientas y referencias','Công cụ và tài liệu','Outils et ressources'],
        routes:['Skywatching & activities','观测与活动','Observação e atividades','Observación y actividades','Quan sát và hoạt động','Observation et activités'],
        guide:['Explore','探索','Explorar','Explorar'],
        labs:['Lab','实验','Testar','Probar'],
        today:['Today','今日','Hoje','Hoy'],
        mine:['My space','我的','Meu espaço','Mi espacio'],
        menu:['Explore & learn','探索与实验','Explorar','Explorar'],
        sandbox:['Gravity sandbox','引力沙盒','Sandbox gravitacional','Sandbox gravitacional'],
        sandboxShort:['Sandbox','引力沙盒','Gravidade','Gravedad','Trọng lực','Bac à sable'],
        categories:['Explore by category','按类别探索','Explorar por categoria','Explorar por categoría'],
        library:['Favorites and history','收藏与最近访问','Favoritos e recentes','Favoritos y recientes'],
        backup:['Back up or restore progress','备份与恢复进度','Salvar ou restaurar o progresso','Guardar o restaurar el progreso'],
        saves:['My saved systems','我的沙盒作品','Meus sistemas salvos','Mis sistemas guardados'],
        camera:['3D solar system. Arrow keys rotate. Plus and minus zoom. O returns to overview.','三维太阳系。方向键旋转，加减键缩放，按 O 返回全景。','Sistema Solar 3D. Use as setas para girar, mais e menos para o zoom e O para ver o sistema inteiro.','Sistema Solar 3D. Usa las flechas para girar, más y menos para el zoom y O para ver todo el sistema.'],
        labHint:['Run six hands-on science experiments.','动手做六个太空科学实验。','Faça seis experiências de ciência espacial.','Prueba seis experimentos de ciencia espacial.'],
        ifHint:['Compare four different orbits.','改变引力条件，对照四种轨道实验。','Compare quatro cenários de gravidade.','Compara cuatro escenarios de gravedad.'],
        sandboxHint:['Launch planets and save your system.','发射行星，保存你搭建的星系。','Lance planetas e salve seu sistema.','Lanza planetas y guarda tu sistema.'],
        lessonHint:['Three lessons and a printable worksheet.','三节互动课和可打印的学生问题单。','Três aulas e uma folha para imprimir.','Tres clases y una ficha para imprimir.'],
        journeyHint:['Travel from Earth to Andromeda.','从地球一路走到仙女座星系。','Viaje da Terra até Andrômeda.','Viaja de la Tierra a Andrómeda.'],
        groupTitleLabs:['Experiments and tools','实验与工具','Experimentos e ferramentas','Experimentos y herramientas','Thí nghiệm và công cụ','Expériences et outils'],
        groupTitleToday:['Observe and plan','观测与计划','Observar e planejar','Observar y planificar','Quan sát và lên kế hoạch','Observer et planifier'],
        groupTitleMine:['Your space','你的探索空间','Seu espaço','Tu espacio','Không gian của bạn','Votre espace'],
        groupHintLabs:['Change a variable, test an idea, or start a guided journey.','改变变量、验证想法，或开启一段导览。','Mude uma variável, teste uma ideia ou inicie uma viagem guiada.','Cambia una variable, prueba una idea o inicia un viaje guiado.','Thay đổi biến số, kiểm chứng ý tưởng hoặc bắt đầu hành trình.','Modifiez une variable, testez une idée ou lancez un voyage guidé.'],
        groupHintToday:['See what is visible and choose a time or place.','查看当前可见目标，按时间或地点探索。','Veja o que está visível e escolha uma hora ou lugar.','Mira lo visible y elige una hora o un lugar.','Xem những gì đang nhìn thấy và chọn thời gian hoặc địa điểm.','Voir ce qui est visible et choisir une heure ou un lieu.'],
        groupHintMine:['Keep your views, favourites, and saved experiments together.','集中管理视角、收藏和保存的实验。','Reúna suas vistas, favoritos e experiências salvas.','Reúne tus vistas, favoritos y experimentos guardados.','Giữ góc nhìn, mục yêu thích và thí nghiệm đã lưu ở một nơi.','Conservez vues, favoris et expériences enregistrées au même endroit.']
    };
    const paths={
        guide:'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM5 12c-8 9-1 10 8 4S25 3 18 7',
        labs:'M9 3h6m-5 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
        today:'M4 5h16v15H4zM4 10h16M8 3v4m8-4v4m-8 7h2m4 0h2m-8 3h2',
        mine:'M5 4h14v17l-7-5-7 5Z'
    };
    const label=key=>SiteLanguage.phrase?.(words[key]) ?? words[key][{en:0,zh:1,pt:2,es:3}[SiteLanguage.read()]] ?? SiteLanguage.t(words[key][0]);
    const groupCopy={
        labs:['groupTitleLabs','groupHintLabs'],
        today:['groupTitleToday','groupHintToday'],
        mine:['groupTitleMine','groupHintMine']
    };
    const el=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls});
    let tabs,deck,scene,guide,sandboxLink;
    function select(mode,track=false) {
        guide.dataset.section=mode;
        for(const btn of tabs.children) {
            const active=btn.dataset.tab===mode;
            btn.setAttribute('aria-pressed',String(active));
            btn.tabIndex=active?0:-1;
        }
        for(const group of deck.children) group.hidden=group.dataset.group!==mode;
        deck.hidden=mode==='guide';
        guide.scrollTop=0;
        if(track) root.SiteAnalytics?.track?.('solar_category_open',{category:mode});
    }
    function translate() {
        if(!tabs) return;
        tabs.setAttribute('aria-label',label('categories'));
        for(const node of guide.querySelectorAll('[data-guide-label]')) node.textContent=label(node.dataset.guideLabel);
        if(compactExplorer.matches) document.getElementById('panel-open').textContent=label(sandboxLink?'guide':'menu');
        if(sandboxLink) {
            sandboxLink.querySelector('span').textContent=label(compactExplorer.matches?'sandboxShort':'sandbox');
            sandboxLink.title=label('sandboxHint');
            sandboxLink.setAttribute('aria-label',label('sandbox'));
        }
        for(const button of guide.querySelectorAll('.primary-actions button:not(#tour-button)')) {
            button.title=SiteLanguage.t(button.textContent.trim());
        }
        scene.setAttribute('aria-label',label('camera'));
    }
    function setup() {
        guide=document.getElementById('experience-panel');
        tabs=el('div','guide-tabs');
        tabs.setAttribute('role','group');
        tabs.translate=false;
        deck=el('div','guide-deck');
        guide.querySelector('.guide-head').after(tabs,deck);
        const slots=[];
        for(const mode of Object.keys(paths)) {
            const tab=el('button','guide-tab');
            tab.type='button';
            tab.dataset.tab=mode;
            tab.id='guide-tab-'+mode;
            if(mode!=='guide') tab.setAttribute('aria-controls','guide-group-'+mode);
            tab.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[mode]+'"/></svg><span data-guide-label="'+mode+'"></span>';
            tab.onclick=()=>select(mode,true);
            tabs.append(tab);
            if(mode==='guide') continue;
            const group=el('div','guide-group');
            group.dataset.group=mode;
            group.id='guide-group-'+mode;
            group.setAttribute('role','group');
            group.setAttribute('aria-labelledby','guide-tab-'+mode);
            if(groupCopy[mode]) {
                const heading=el('div','guide-group-head');
                heading.innerHTML='<strong data-guide-label="'+groupCopy[mode][0]+'"></strong><small data-guide-label="'+groupCopy[mode][1]+'"></small>';
                group.append(heading);
            }
            deck.append(group);
        }
        tabs.addEventListener('keydown',event=>{
            if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
            const buttons=[...tabs.querySelectorAll('.guide-tab')];
            const current=buttons.indexOf(document.activeElement);
            if(current<0) return;
            event.preventDefault();
            const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:
                (current+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
            buttons[next].focus();
            select(buttons[next].dataset.tab,true);
        });
        // The journey already carries ?lang, departure and calendar state
        // by the time WebGL starts. Match the destination, retaining the
        // original link and its handlers when moving it between layouts.
        const destinations=[...guide.querySelectorAll(':is(.mission-links,.planet-links) a[href]')];
        function add(mode,href,local,hint) {
            const group=deck.querySelector('[data-group="'+mode+'"]');
            const link=local?el('a',''):destinations.find(a=>
                a.origin===location.origin&&(a.pathname+a.hash).endsWith('/'+href));
            if(!link) return;
            if(local) {
                link.href=href;link.setAttribute('data-guide-label',local);link.translate=false;
            }
            const cell=el('div','guide-destination');
            group.append(cell);
            if(local) cell.append(link);
            else {
                const marker=document.createComment('desktop link');
                link.before(marker);
                slots.push({marker,link,cell});
            }
            if(hint) {
                const sub=el('small','');
                sub.translate=false;sub.dataset.guideLabel=hint;
                cell.append(sub);
            }
        }
        add('labs','experiments.html',null,'labHint');
        add('labs','what-if.html',null,'ifHint');
        add('labs','gravity-sandbox.html',null,'sandboxHint');
        add('labs','cosmic-journey.html',null,'journeyHint');
        add('labs','classroom.html',null,'lessonHint');
        for(const href of ['today.html','passport.html#daily','visible-tonight/','moon-phase/','distance/']) add('today',href);
        add('mine','passport.html');
        add('mine','passport.html#library','library');
        add('mine','gravity-sandbox.html#sandbox-saves','saves');
        add('mine','passport.html#passport-backup','backup');
        const entries = guide.querySelector('.scale-entries');
        if(document.body.dataset.pageKind==='home' && entries) {
            // Keep the primary home link in the HTML so it is discoverable
            // before WebGL starts. Reuse it here instead of creating a second
            // copy; layout() moves the same link into the desktop panel or
            // the mobile collapsed bar without changing its destination.
            sandboxLink=guide.querySelector('#sandbox-quick');
            if(!sandboxLink) {
                sandboxLink=el('a','deep-launch');
                sandboxLink.id='sandbox-quick';
                sandboxLink.href='gravity-sandbox.html';
                sandboxLink.translate=false;
                sandboxLink.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M4 8a9 9 0 1 0 9-5M4 8l1-5m-1 5 5-1"/><circle cx="20" cy="7" r="2"/></svg><span></span>';
            }
            sandboxLink.classList.add('deep-launch');
            sandboxLink.setAttribute('aria-label',label('sandbox'));
            sandboxLink.addEventListener('click',()=>root.SiteAnalytics?.track('sandbox_open',{
                entry_point:compactExplorer.matches?'home_mobile':(guide.hidden?'home_collapsed':'home_panel'),language:SiteLanguage.read()
            }));
        }
        const panelOpen=document.getElementById('panel-open');
        const collapsedBar=document.querySelector('.collapsed-bar');
        function placeSandbox() {
            if(!sandboxLink) return;
            // A closed desktop guide must not strand the one-click sandbox
            // route inside the hidden panel. The same anchor moves back into
            // the launch row as soon as the guide is reopened.
            if(compactExplorer.matches || guide.hidden) panelOpen.after(sandboxLink);
            else entries.prepend(sandboxLink);
        }
        function layout(){
            placeSandbox();
            for(const {link,marker,cell} of slots) {
                if(compactExplorer.matches) cell.prepend(link);
                else marker.after(link);
            }
            select('guide');
            translate();
        }
        scene=renderer.domElement;
        scene.tabIndex=0;
        scene.setAttribute('role','group');
        scene.addEventListener('keydown',event=>{
            if(event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented||root.SolarJourney?.active()||!controls.enabled) return;
            if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_'].includes(event.key)) return;
            event.preventDefault();
            if(isTransitioningCamera) return;
            const offset=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
            const turn=event.shiftKey ? .22 : .085;
            if(event.key==='ArrowLeft') offset.theta-=turn;
            else if(event.key==='ArrowRight') offset.theta+=turn;
            else if(event.key==='ArrowUp') offset.phi-=turn;
            else if(event.key==='ArrowDown') offset.phi+=turn;
            else offset.radius=Math.max(controls.minDistance,Math.min(controls.maxDistance,offset.radius*('=+'.includes(event.key) ? .82 : 1/.82)));
            offset.makeSafe();
            camera.position.setFromSpherical(offset).add(controls.target);
            controls.update();
        });
        layout();
        compactExplorer.addEventListener('change',layout);
        if(sandboxLink && collapsedBar) {
            new MutationObserver(placeSandbox).observe(guide,{attributes:true,attributeFilter:['hidden']});
        }
    }
    root.ExplorerGuide=Object.freeze({setup,translate});
})(window);
