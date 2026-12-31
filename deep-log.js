// Shared by the atlas, the home gallery (on demand), and the passport.
(() => {
    'use strict';
    const trail=window.DeepTrail;
    if(!trail)return;
    const labels={
        title:['Deep space log','深空足迹','Diário do espaço profundo','Diario del espacio profundo','Nhật ký vũ trụ','Carnet du ciel profond'],
        log:['My log','探索记录','Meu diário','Mi diario','Nhật ký','Mon carnet'],
        resume:['Continue','继续探索','Continuar','Continuar','Tiếp tục','Reprendre'],
        all:['See all','查看全部','Ver tudo','Ver todo','Xem tất cả','Tout voir'],
        less:['Show less','收起','Recolher','Ver menos','Thu gọn','Réduire'],
        pin:['Pin','置顶','Fixar','Fijar','Ghim','Épingler'],
        unpin:['Unpin','取消置顶','Desafixar','Desfijar','Bỏ ghim','Désépingler'],
        undo:['Undo removal','撤销移除','Desfazer remoção','Deshacer eliminación','Hoàn tác xóa','Annuler le retrait'],
        remove:['Remove','移除此条','Remover','Quitar','Xóa mục','Retirer'],
        manage:['Manage','管理记录','Gerenciar','Administrar','Quản lý','Gérer'],
        privacy:['Saved in this browser only. Separate from passport backups.','只保存在当前浏览器，不包含在护照备份中。','Só neste navegador. Fora do backup do passaporte.','Solo en este navegador. No se incluye en la copia del pasaporte.','Chỉ lưu trên trình duyệt này, không nằm trong bản sao lưu hộ chiếu.','Sur ce navigateur uniquement, hors sauvegarde du passeport.'],
        enabled:['Remember my views','记住探索位置','Lembrar minhas vistas','Recordar mis vistas','Ghi nhớ góc nhìn','Mémoriser mes vues'],
        clear:['Clear deep space log','清空深空足迹','Limpar diário','Borrar diario','Xóa nhật ký','Effacer le carnet'],
        confirm:['Delete all, including pins?','包括置顶记录，确认清空？','Excluir tudo, inclusive os fixados?','¿Borrar todo, incluidos los fijados?','Xóa tất cả, kể cả mục đã ghim?','Tout effacer, y compris les épingles ?'],
        unavailable:['Storage unavailable','浏览器存储不可用','Armazenamento indisponível','Almacenamiento no disponible','Không thể lưu','Stockage indisponible'],
        atlas:['Explore deep space','去深空探索','Explorar o espaço','Explorar el espacio','Khám phá vũ trụ','Explorer le ciel profond'],
        manual:['Free flight','自由飞行','Voo livre','Vuelo libre','Bay tự do','Vol libre'],
        flight:['Route','航程','Trajeto','Ruta','Hành trình','Parcours'],
        slice:['Section','剖面','Corte','Corte','Mặt cắt','Coupe'],
        nearby:['Nearby stars','近邻恒星','Estrelas próximas','Estrellas cercanas','Các sao lân cận','Étoiles proches'],
        galaxy:['Milky Way','银河系地图','Via Láctea','Vía Láctea','Ngân Hà','Voie lactée'],
        center:['Galactic center','银河系中心','Centro galáctico','Centro galáctico','Tâm Ngân Hà','Centre galactique'],
        M31:['Andromeda Galaxy','仙女座星系','Galáxia de Andrômeda','Galaxia de Andrómeda','Thiên hà Tiên Nữ','Galaxie d’Andromède'],
        LMC:['Large Magellanic Cloud','大麦哲伦云','Grande Nuvem de Magalhães','Gran Nube de Magallanes','Đám Mây Magellan Lớn','Grand Nuage de Magellan'],
        SMC:['Small Magellanic Cloud','小麦哲伦云','Pequena Nuvem de Magalhães','Pequeña Nube de Magallanes','Đám Mây Magellan Nhỏ','Petit Nuage de Magellan'],
        M33:['Triangulum Galaxy','三角座星系','Galáxia do Triângulo','Galaxia del Triángulo','Thiên hà Tam Giác','Galaxie du Triangle'],
        group:['Local Group','本星系群','Grupo Local','Grupo Local','Nhóm Địa Phương','Groupe local'],
        cosmic:['Cosmic journey','宇宙之旅','Viagem cósmica','Viaje cósmico','Hành trình vũ trụ','Voyage cosmique'],
        Hyades:['Hyades','毕星团','Híades','Híades','Cụm Hyades','Hyades'],
        Pleiades:['Pleiades','昴星团','Plêiades','Pléyades','Cụm Pleiades','Pléiades'],
        Orion:['Orion molecular clouds','猎户座分子云','Nuvens de Órion','Nubes de Orión','Mây phân tử Lạp Hộ','Nuages moléculaires d’Orion'],
        Rosette:['Rosette cloud','玫瑰分子云','Nuvem da Roseta','Nube de la Roseta','Mây Hoa Hồng','Nuage de la Rosette'],
        Homunculus:['Homunculus Nebula','小人星云','Nebulosa do Homúnculo','Nebulosa del Homúnculo','Tinh vân Homunculus','Nébuleuse de l’Homoncule'],
        CrabNebula:['Crab Nebula','蟹状星云','Nebulosa do Caranguejo','Nebulosa del Cangrejo','Tinh vân Con Cua','Nébuleuse du Crabe'],
        CassiopeiaA:['Cassiopeia A','仙后座 A','Cassiopeia A','Casiopea A','Cassiopeia A','Cassiopée A'],
        OrionNebula:['Orion Nebula','猎户座大星云','Nebulosa de Órion','Nebulosa de Orión','Tinh vân Lạp Hộ','Nébuleuse d’Orion'],
        RingNebula:['Ring Nebula','环状星云','Nebulosa do Anel','Nebulosa del Anillo','Tinh vân Chiếc Nhẫn','Nébuleuse de la Lyre'],
        CosmicCliffs:['Cosmic Cliffs','宇宙悬崖','Penhascos Cósmicos','Acantilados Cósmicos','Vách đá vũ trụ','Falaises cosmiques'],
        PillarsOfCreation:['Pillars of Creation','创生之柱','Pilares da Criação','Pilares de la Creación','Trụ Cột Sáng Tạo','Piliers de la Création'],
        HorseheadNebula:['Horsehead Nebula','马头星云','Nebulosa Cabeça de Cavalo','Nebulosa Cabeza de Caballo','Tinh vân Đầu Ngựa','Nébuleuse de la Tête de Cheval'],
        Westerlund2:['Westerlund 2','韦斯特卢德 2 星团','Westerlund 2','Westerlund 2','Westerlund 2','Westerlund 2'],
        ButterflyNebula:['Butterfly Nebula','蝴蝶星云','Nebulosa da Borboleta','Nebulosa de la Mariposa','Tinh vân Bướm','Nébuleuse du Papillon'],
        OmegaCentauri:['Omega Centauri','半人马座 ω 星团','Ômega Centauri','Omega Centauri','Omega Centauri','Oméga du Centaure']
    };
    const $=id=>document.getElementById(id);
    const t=key=>Object.hasOwn(labels,key)?SiteLanguage.phrase(labels[key]):key;
    const profile=$('deep-log');
    let more=false, editing=false, removed;
    function node(parent,tag,cls,text){
        const el=document.createElement(tag);
        el.className=cls;
        if(text)el.textContent=text;
        parent.append(el);
        return el;
    }
    function button(parent,cls,text,fn){
        const b=node(parent,'button',cls,text);
        b.type='button';
        b.onclick=fn;
        return b;
    }
    function image({id,params}){
        if(['Hyades','Pleiades'].includes(id))return 'models/clusters/'+id+'.webp';
        if(['Orion','Rosette','Homunculus'].includes(id))return 'models/cloud-flight/'+id+'.webp';
        if(['G292','E0102'].includes(id))return 'models/remnants/'+id+'.webp';
        if(id==='group' && ['SMC','LMC','TriangulumGalaxy'].includes(params?.target))id=params.target;
        const base={M31:'AndromedaWide',M33:'TriangulumGalaxy',galaxy:'GalacticCenter',group:'AndromedaGalaxy',cosmic:'AndromedaWide',nearby:'Pleiades'};
        return 'textures/deep-sky/'+(base[id]||id)+'.webp?v=2026122501';
    }
    function row(parent,v,summary=false){
        const a=node(parent,'a','trail-open');
        a.href=trail.link(v,profile?'passport':$('deep-sky')?'gallery':'atlas');
        a.dataset.resume=v.id;
        const img=node(a,'img','');
        img.alt='';
        img.loading='lazy';
        img.src=image(v);
        const copy=node(a,'span','trail-text');
        const {data}=v;
        const extra=[];
        if(v.id==='nearby' && Array.isArray(data.names) && typeof data.names[0]==='string'){
            const name=SiteLanguage.phrase(data.names);
            if(typeof name==='string' && name.length<64)extra.push(name);
        }
        if(v.id==='group'){
            const names={AndromedaGalaxy:'M31',TriangulumGalaxy:'M33',LMC:'LMC',SMC:'SMC',pair:'LMC ↔ SMC',m31m33:'M31 ↔ M33'};
            if(Object.hasOwn(names,data.target))extra.push(names[data.target]);
        }
        if(v.id==='galaxy'){
            if(data.stop==='center')extra.push(t('center'));
            const bands={core:'Hubble',hubble:'Hubble',chandra:'Chandra',spitzer:'Spitzer'};
            const plates=[data.band,data.compareOn && data.compareBand].filter(b=>Object.hasOwn(bands,b));
            if(plates.length)extra.push(plates.map(b=>bands[b]).join(' / '));
        }
        const progress=v.id==='group'?data.lastTravel:data.progress;
        if(data.free===true)extra.push(t('manual'));
        else if(Number.isFinite(progress)&&progress>0&&progress<=1)
            extra.push(t('flight')+' '+Math.round(progress*100)+'%');
        if(data.section>0&&data.section<=1)extra.push(t('slice')+' '+Math.round(data.section*100)+'%');
        if(!summary && v.at>0 && v.at<=8.64e15)
            extra.push(new Date(v.at).toLocaleDateString(SiteLanguage.tag(),{month:'short',day:'numeric'}));
        node(copy,'strong','',t(v.id));
        if(extra.length)node(copy,'span','trail-meta',extra.join('  ·  '));
        const play=node(a,'span','trail-play',t('resume'));
        play.setAttribute('aria-hidden','true');
        a.setAttribute('aria-label',[t('resume'),t(v.id),...extra].join(' · '));
        return a;
    }
    function strip(box,log){
        const recent=log.visits[0];
        box.hidden=!recent || log.disabled;
        box.replaceChildren();
        if(box.hidden)return;
        row(box,recent,true).id='trail-resume';
        node(box,'a','trail-log',t('log')).href='/passport.html?lang='+SiteLanguage.read()+'#deep-log';
    }
    const icons={
        pin:'M6 5Q6 3 8 3H16Q18 3 18 5V21L12 17L6 21Z',
        remove:'M6 6L18 18M18 6L6 18'
    };
    function action(parent,kind,label,fn){
        const b=button(parent,'trail-action','',fn);
        b.title=label;
        b.setAttribute('aria-label',label);
        b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[kind]+'"/></svg>';
        return b;
    }
    function render(log){
        profile.hidden=false;
        profile.replaceChildren();
        const head=node(profile,'div','trail-head');
        const title=node(head,'h2','',t('title'));
        title.tabIndex=-1;
        title.id='deep-log-title';
        const manage=button(head,'trail-link',t('manage'),()=>{editing=!editing;refresh();$('trail-manage').focus()});
        manage.id='trail-manage';
        manage.setAttribute('aria-expanded',String(editing));
        function update(focus){
            if(!trail.write(log)){
                node(head,'span','trail-meta',t('unavailable')).role='status';
                return;
            }
            refresh();
            (focus && $(focus)||$('deep-log-title')).focus({preventScroll:true});
        }
        if(editing){
            const settings=node(profile,'div','trail-settings');
            node(settings,'p','',t('privacy'));
            const label=node(settings,'label','');
            const toggle=node(label,'input','');
            toggle.type='checkbox';
            toggle.id='trail-enabled';
            toggle.checked=!log.disabled;
            toggle.onchange=()=>{log.disabled=!toggle.checked;update(toggle.id)};
            label.append(t('enabled'));
            if(log.visits.length){
                const clear=button(settings,'trail-link',t('clear'),()=>{
                    if(clear.dataset.confirm){removed=null;log.visits=[];update('trail-manage')}
                    else {clear.dataset.confirm='1';clear.textContent=t('confirm')}
                });
                clear.id='trail-clear';
            }
        }
        const visits=[...log.visits].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned));
        for(const v of visits.slice(0,more?visits.length:3)){
            const item=node(profile,'div','trail-row');
            row(item,v);
            const pin=action(item,'pin',t(v.pinned?'unpin':'pin')+' · '+t(v.id),()=>{
                v.pinned=!v.pinned;
                update(pin.id);
            });
            pin.id='trail-pin-'+v.id;
            pin.setAttribute('aria-pressed',String(!!v.pinned));
            action(item,'remove',t('remove')+' · '+t(v.id),()=>{
                removed=v;
                log.visits=log.visits.filter(other=>other.id!==v.id);
                update('trail-undo');
            });
        }
        const footer=node(profile,'div','trail-foot');
        node(footer,'a','trail-link',t('atlas')+' →').href='deep-space.html?lang='+SiteLanguage.read();
        if(removed){
            const undo=button(footer,'trail-link',t('undo')+' · '+t(removed.id),()=>{
                log.visits.push(removed);
                log.visits.sort((a,b)=>b.at-a.at);
                removed=null;
                update();
            });
            undo.id='trail-undo';
        }
        if(visits.length>3)button(footer,'trail-link',more?t('less'):t('all')+' ('+visits.length+')',()=>{
            more=!more;refresh();$('deep-log-title').focus({preventScroll:true});
        });
    }
    function refresh(){
        const log=trail.load(),box=$('trail-strip');
        if(box)strip(box,log);
        if(profile)render(log);
    }
    window.DeepLog=Object.freeze({refresh});
    window.addEventListener('site-language-change',refresh);
    window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
    window.addEventListener('pagehide',()=>{removed=null});
    window.addEventListener('storage',e=>{if(!e.key||e.key==='mzu-deep-trail-v1'){removed=null;refresh()}});
    refresh();
})();
