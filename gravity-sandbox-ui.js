(function () {
    if (typeof document === 'undefined') return;

    const observation = document.getElementById('sandbox-observation');
    const prompts = {
        demo: ['Which planet completes a lap first? Compare the inner and outer trails.',
            '哪颗行星先转完一圈？对比最内侧和最外侧的轨迹。',
            'Qual planeta completa uma volta primeiro? Compare as órbitas interna e externa.',
            '¿Qué planeta completa antes una vuelta? Compara las órbitas interior y exterior.'],
        binary: ['Watch the two stars orbit their shared centre of mass. Which one travels farther?',
            '两颗恒星绕共同质心运动。哪一颗绕行的范围更大？',
            'As estrelas orbitam um centro de massa comum. Qual percorre a órbita maior?',
            'Las estrellas giran en torno a un centro de masa común. ¿Cuál recorre la órbita mayor?'],
        slingshot: ['Watch the two comets as they pass the giant planet. Which path bends more?',
            '看两颗彗星掠过巨行星，哪一条轨迹弯曲得更明显？',
            'Observe os dois cometas ao passarem pelo planeta gigante. Qual trajetória se curva mais?',
            'Observa los dos cometas al pasar junto al planeta gigante. ¿Qué trayectoria se curva más?'],
        harmonic: ['Change the Sun’s mass and compare the six orbits. Reset to try again.',
            '调整太阳质量，比较六条轨道的变化。按重置可以重新实验。',
            'Altere a massa do Sol e compare as seis órbitas. Reinicie para tentar de novo.',
            'Cambia la masa del Sol y compara las seis órbitas. Reinicia para repetir.'],
        empty: ['Drag sideways to launch a planet. Try the same distance with auto-orbit on.',
            '沿切线方向拖动，松手发射。再打开自动入轨，在相同距离试一次。',
            'Arraste na direção tangencial. Repita à mesma distância com a órbita automática.',
            'Arrastra en dirección tangencial. Repite a la misma distancia con la órbita automática.'],
        custom: ['Drag to add a body. A longer drag gives it more speed.',
            '拖动发射新的天体。自由发射时，拖得越远，初速度越大。',
            'Arraste para lançar outro corpo. Quanto mais longe arrastar, maior será a velocidade.',
            'Arrastra para lanzar otro cuerpo. Cuanto más lejos arrastres, mayor será la velocidad.'],
        reference: ['Circular speed estimate','估算圆轨道速度','Velocidade circular estimada','Velocidad circular estimada'],
        near: ['Start farther from the Sun.','请从离太阳远一点的位置开始。','Comece mais longe do Sol.','Empieza más lejos del Sol.']
    };
    function promptText(key) {
        const row = prompts[key] || prompts.custom;
        return row[['en','zh','pt','es'].indexOf(SiteLanguage.read())] || SiteLanguage.t(row[0]);
    }
    function observePreset() {
        observation.style.removeProperty('min-height');
        observation.removeAttribute('data-drag');
        observation.textContent = trial ? practiceText('markers') :
            quickStart && !autoOrbit && !perspectiveMode ? practiceText('quickHint') : promptText(currentPreset);
    }
    // Keep the estimate outside the canvas so thumbs never cover the reading.
    function observeLaunch() {
        if (!drag) return;
        const sun = sunBody();
        const r = Math.hypot(drag.x - sun.x, drag.y - sun.y);
        const circular = sandbox.circularOrbitSpeed(Math.max(1,r), sun.m, BODY_KINDS[selectedKind].m);
        const speed = drag.useCircular ? circular : Math.hypot(drag.px-drag.x, drag.py-drag.y);
        if (!observation.hasAttribute('data-drag')) {
            // Keep the launch point under the finger when a multi-line question is replaced.
            observation.style.minHeight = observation.getBoundingClientRect().height + 'px';
            observation.setAttribute('data-drag','');
        }
        observation.textContent = r < MIN_SUN_DISTANCE ? promptText('near') :
            Math.round(speed) + ' px/s   ·   ' + promptText('reference') + ' ≈ ' + Math.round(circular) + ' px/s';
    }

    const canvas = document.getElementById('sandbox');
    const threeCanvas = document.getElementById('sandbox-3d');
    const pauseButton = document.getElementById('sandbox-pause');
    const resetButton = document.getElementById('sandbox-reset');
    const trailsButton = document.getElementById('sandbox-trails');
    const speedButton = document.getElementById('sandbox-speed');
    const assistButton = document.getElementById('sandbox-assist');
    const zoomInButton = document.getElementById('sandbox-zoom-in');
    const zoomOutButton = document.getElementById('sandbox-zoom-out');
    const tiltSlider = document.getElementById('sandbox-tilt');
    const sunMassSlider = document.getElementById('sandbox-sun-mass');
    const sunMassVal = document.getElementById('sandbox-sun-mass-val');
    const hud = document.getElementById('sandbox-hud');
    const sharedBanner = document.getElementById('sandbox-shared-banner');
    const sharedLabel = document.getElementById('sandbox-shared-label');
    const sharedRemixButton = document.getElementById('sandbox-shared-remix');
    const shareButton = document.getElementById('sandbox-share');
    const snapshotButton = document.getElementById('sandbox-snapshot');
    const saveButton = document.getElementById('sandbox-save');
    const loadButton = document.getElementById('sandbox-load');
    const viewButton = document.getElementById('sandbox-view');
    const saveNameInput = document.getElementById('sandbox-save-name');
    const saveList = document.getElementById('sandbox-save-list');
    const saveNewButton = document.getElementById('sandbox-save-new');
    const saveLoadButton = document.getElementById('sandbox-save-load');
    const saveDeleteButton = document.getElementById('sandbox-save-delete');
    const saveExportButton = document.getElementById('sandbox-save-export');
    const saveImportButton = document.getElementById('sandbox-save-import');
    const saveFileInput = document.getElementById('sandbox-save-file');
    const saveNote = document.getElementById('sandbox-save-note');
    const saveThumb = document.getElementById('sandbox-save-thumb');
    const linkField = document.getElementById('sandbox-link-field');
    const linkInput = document.getElementById('sandbox-link');
    const shareCard = document.getElementById('sandbox-share-card');
    const shareCardOpen = document.getElementById('sandbox-share-card-open');
    const shareCardClose = document.getElementById('sandbox-share-card-close');
    const shareCardTitle = document.getElementById('sandbox-share-title');
    const shareCardPreview = document.getElementById('sandbox-share-preview');
    const shareCardSummary = document.getElementById('sandbox-share-summary');
    const shareCardURL = document.getElementById('sandbox-share-card-url');
    const shareCardCopy = document.getElementById('sandbox-share-card-copy');
    const shareCardDownload = document.getElementById('sandbox-share-card-download');
    const shareCardRemix = document.getElementById('sandbox-share-card-remix');
    const shareCardNote = document.getElementById('sandbox-share-card-note');
    const toastEl = document.getElementById('sandbox-toast');
    const status = document.getElementById('sandbox-status');
    const keepButton = document.getElementById('sandbox-keep');
    const resumeButton = document.getElementById('sandbox-resume');
    const resumeLabel = document.getElementById('sandbox-resume-label');
    if (!canvas || !pauseButton || !resetButton || !trailsButton || !status || !window.GravitySandbox) return;

    const pageTitle = document.title;
    const copy = (en, zh) => {
        const language = SiteLanguage.read();
        if (language === 'zh') return zh;
        if (language === 'vi' || language === 'fr') return SiteLanguage.t(en);
        if ((language === 'pt' || language === 'es') && typeof SiteLanguage.t === 'function') {
            const translated = SiteLanguage.t(en, language);
            if (translated && translated !== en) return translated;
            const launch = String(en).match(/^(Rocky planet|Gas giant|Comet|Companion star) launched at (.+) px\/s \((\d+) orbiting\)\.$/);
            if (launch) {
                const label = language === 'pt' ? BODY_KIND_LOCAL[launch[1]]?.[0] : BODY_KIND_LOCAL[launch[1]]?.[1];
                return language === 'pt' ? `${label} lançado a ${launch[2]} px/s (${launch[3]} em órbita).` : `${label} lanzado a ${launch[2]} px/s (${launch[3]} en órbita).`;
            }
        }
        return en;
    };
    let statusCopy;
    let toastTimer = null;
    let toastCopy;
    function toastText() {
        return Array.isArray(toastCopy) ? copy(...toastCopy) : (toastCopy[SiteLanguage.read()] || toastCopy.en);
    }
    function showToast(en, zh) {
        if (!toastEl) return;
        toastCopy = typeof en === 'string' ? [en, zh] : en;
        toastEl.textContent = toastText();
        toastEl.classList.add('visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('visible'); }, 2600);
    }

    // localStorage is an optional enhancement: private browsing, a blocked
    // origin, or a full quota must never stop the simulator or sharing links.
    function storage() {
        try {
            const store = window.localStorage;
            // A full quota can still allow reading, exporting and deleting existing systems.
            if (storageAvailable === null) storageAvailable = true;
            return store;
        } catch {
            storageAvailable = false;
            return null;
        }
    }

    function uid() {
        try {
            if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
        } catch { /* older or restricted browsers */ }
        return 'save-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
    }

    function defaultSaveName() {
        return copy('My star system', '我的星系');
    }

    function cleanSaveName(value) {
        const name = String(value || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 48);
        return name || defaultSaveName();
    }

    function safeDate(value) {
        const time = Number(value);
        return Number.isFinite(time) && time > 0 ? time : Date.now();
    }

    function safeTilt(value) {
        if (value == null || value === '') return DEFAULT_PERSPECTIVE_TILT;
        const tilt = Number(value);
        return Number.isFinite(tilt) ? Math.max(0.55, Math.min(0.9, tilt)) : DEFAULT_PERSPECTIVE_TILT;
    }

    function validRecord(record) {
        if (!record || typeof record !== 'object' || typeof record.snapshot !== 'string') return null;
        const snapshot = decode(record.snapshot);
        if (!snapshot) return null;
        return {
            id: String(record.id || uid()).slice(0, 80),
            name: cleanSaveName(record.name),
            createdAt: safeDate(record.createdAt),
            updatedAt: safeDate(record.updatedAt || record.createdAt),
            snapshot: record.snapshot,
            viewMode: Boolean(record.viewMode),
            tilt: safeTilt(record.tilt),
            thumbnail: typeof record.thumbnail === 'string' && record.thumbnail.indexOf('data:image/') === 0
                ? record.thumbnail.slice(0, 260000) : ''
        };
    }

    function readSaveRecords() {
        const store = storage();
        if (!store) return [];
        try {
            const parsed = JSON.parse(store.getItem(SAVE_LIST_KEY) || '[]');
            if (!Array.isArray(parsed)) return [];
            const seen = new Set();
            return parsed.map(validRecord).filter(function (item) {
                if (!item || seen.has(item.id)) return false;
                seen.add(item.id);
                return true;
            }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }).slice(0, MAX_SAVED_SYSTEMS);
        } catch {
            return [];
        }
    }

    function writeSaveRecords(records) {
        const store = storage();
        if (!store) return false;
        try {
            store.setItem(SAVE_LIST_KEY, JSON.stringify(records.slice(0, MAX_SAVED_SYSTEMS)));
            storageAvailable = true;
            return true;
        } catch {
            storageAvailable = false;
            return false;
        }
    }

    function legacySave() {
        const store = storage();
        if (!store) return null;
        try { return decode(store.getItem(SAVE_KEY)); } catch { return null; }
    }

    function setSaveNote(en, zh) {
        if (saveNote) saveNote.textContent = copy(en, zh);
    }

    const sandbox = window.GravitySandbox;
    const { MAX_PLANETS, SPEEDS, encode, decode } = window.GravitySandboxState;
    const SAVE_KEY = 'mzu-gravity-system';
    const SAVE_LIST_KEY = 'mzu-gravity-systems';
    const DRAFT_KEY = 'mzu-gravity-draft';
    const MAX_SAVED_SYSTEMS = 12;
    const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
    const MIN_SUN_DISTANCE = 32;
    const DEFAULT_PERSPECTIVE_TILT = 0.72;
    const TRAIL_LIMIT = 130;
    const PALETTE = ['#d9d2c5', '#78b8ff', '#e58152', '#ebd465', '#a688ff', '#5fd6cb', '#f2a6c4'];
    const BODY_KINDS = {
        rocky: { label: 'Rocky planet', zh: '岩石行星', m: 8, radius: 6.8, ringed: false, isStar: false, isComet: false },
        giant: { label: 'Gas giant', zh: '气态巨行星', m: 90, radius: 11.5, ringed: true, isStar: false, isComet: false, color: '#e6c28b' },
        comet: { label: 'Comet', zh: '彗星', m: 1, radius: 4.0, ringed: false, isStar: false, isComet: true, color: '#8de2ff' },
        star:  { label: 'Companion star', zh: '伴星', m: 5500, radius: 13.5, ringed: false, isStar: true, isComet: false, color: '#9ed0ff' }
    };
    const ORBIT_LABELS = {
        plunge: ['Near Sun', '靠近太阳'], escape: ['Escape', '逃逸'],
        circular: ['Near circular', '近圆轨道'], elliptical: ['Elliptical', '椭圆轨道']
    };
    const BODY_KIND_LOCAL = {
        'Rocky planet': ['Planeta rochoso', 'Planeta rocoso'],
        'Gas giant': ['Gigante gasoso', 'Gigante gaseoso'],
        'Comet': ['Cometa', 'Cometa'],
        'Companion star': ['Estrela companheira', 'Estrella compañera']
    };
    const SHARE_CARD_COPY = {
        en: {
            fallback: 'My star system', brand: 'MZU · GRAVITY SANDBOX', remix: 'Open the link to remix this creation',
            body: 'body', bodies: 'bodies', view2d: '2D view', view25: '2.5D view',
            note: 'A link is generated on this device. No account is needed.', copied: 'Share link copied.', downloaded: 'Share card downloaded.'
        },
        zh: {
            fallback: '我的星系', brand: 'MZU · 引力沙盒', remix: '打开链接继续创作',
            body: '个天体', bodies: '个天体', view2d: '2D 视角', view25: '2.5D 视角',
            note: '链接在此设备生成，无需账号。', copied: '分享链接已复制。', downloaded: '分享卡片已下载。'
        },
        pt: {
            fallback: 'Meu sistema estelar', brand: 'MZU · SANDBOX GRAVITACIONAL', remix: 'Abra o link para continuar criando',
            body: 'corpo', bodies: 'corpos', view2d: 'vista 2D', view25: 'vista 2,5D',
            note: 'O link é gerado neste dispositivo. Não é preciso ter uma conta.', copied: 'Link de compartilhamento copiado.', downloaded: 'Cartão de compartilhamento baixado.'
        },
        es: {
            fallback: 'Mi sistema estelar', brand: 'MZU · SANDBOX GRAVITACIONAL', remix: 'Abre el enlace para seguir creando',
            body: 'cuerpo', bodies: 'cuerpos', view2d: 'vista 2D', view25: 'vista 2,5D',
            note: 'El enlace se genera en este dispositivo. No necesitas una cuenta.', copied: 'Enlace para compartir copiado.', downloaded: 'Tarjeta para compartir descargada.'
        }
    };
    const RESUME_COPY = {
        en: { label: 'Continue last saved system', note: 'Open the latest named system on this browser.' },
        zh: { label: '继续上次保存的星系', note: '打开此浏览器中最近保存的命名星系。' },
        pt: { label: 'Continuar o último sistema salvo', note: 'Abrir o sistema nomeado mais recente neste navegador.' },
        es: { label: 'Continuar el último sistema guardado', note: 'Abrir el sistema guardado más reciente en este navegador.' },
        vi: { label: 'Tiếp tục hệ sao đã lưu gần đây', note: 'Mở hệ sao được lưu gần đây nhất trên trình duyệt này.' },
        fr: { label: 'Reprendre le dernier système enregistré', note: 'Ouvrir le système nommé le plus récent dans ce navigateur.' }
    };
    const SAVED_LOAD_COPY = {
        success: {
            en: 'Saved system loaded.', zh: '已载入本机星系存档。', pt: 'Sistema salvo carregado.',
            es: 'Sistema guardado cargado.', vi: 'Đã mở hệ sao đã lưu.', fr: 'Système enregistré chargé.'
        },
        missing: {
            en: 'Choose a saved system first.', zh: '请先选择一个已保存的星系。', pt: 'Escolha primeiro um sistema salvo.',
            es: 'Elige primero un sistema guardado.', vi: 'Hãy chọn một hệ sao đã lưu trước.', fr: 'Choisissez d’abord un système enregistré.'
        },
        unavailable: {
            en: 'That saved system is no longer available.', zh: '这个星系存档已不可用。', pt: 'Esse sistema salvo não está mais disponível.',
            es: 'Ese sistema guardado ya no está disponible.', vi: 'Hệ sao đã lưu này không còn khả dụng.', fr: 'Ce système enregistré n’est plus disponible.'
        },
        invalid: {
            en: 'That saved system could not be opened.', zh: '无法打开这个星系存档。', pt: 'Não foi possível abrir esse sistema salvo.',
            es: 'No se pudo abrir ese sistema guardado.', vi: 'Không thể mở hệ sao đã lưu này.', fr: 'Ce système enregistré ne peut pas être ouvert.'
        },
        newerDraft: {
            en: 'A newer draft is already available. Open My systems to choose what to load.',
            zh: '已有更新的草稿。请打开“我的星系”选择要读取的内容。',
            pt: 'Já existe um rascunho mais recente. Abra Meus sistemas para escolher o que carregar.',
            es: 'Ya hay un borrador más reciente. Abre Mis sistemas para elegir qué cargar.',
            vi: 'Đã có bản nháp mới hơn. Mở Hệ sao của tôi để chọn nội dung cần tải.',
            fr: 'Un brouillon plus récent existe déjà. Ouvrez Mes systèmes pour choisir quoi charger.'
        }
    };
    function resumeLocale() {
        return RESUME_COPY[SiteLanguage.read()] || RESUME_COPY.en;
    }
    function shareCardLocale() {
        return SHARE_CARD_COPY[SiteLanguage.read()] || Object.fromEntries(
            Object.entries(SHARE_CARD_COPY.en).map(([key, text]) => [key, SiteLanguage.t(text)])
        );
    }
    const kindName = value => {
        const language = SiteLanguage.read();
        return language === 'zh' ? value.zh : language === 'pt' ? BODY_KIND_LOCAL[value.label]?.[0] || value.label
            : language === 'es' ? BODY_KIND_LOCAL[value.label]?.[1] || value.label : SiteLanguage.t(value.label);
    };

    const ctx = canvas.getContext('2d');
    // The 2D sandbox is illustrative. Cache the faint sky once per size;
    // only a few bright points need per-frame variation.
    const backdrop = document.createElement('canvas');
    backdrop.width = 0;
    const stars = [];
    function prepareSky(width, height) {
        const pixelScale = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(width, height));
        backdrop.width = Math.ceil(width * pixelScale);
        backdrop.height = Math.ceil(height * pixelScale);
        const sky = backdrop.getContext('2d');
        sky.scale(pixelScale, pixelScale);
        sky.fillStyle = '#020307';
        sky.fillRect(0, 0, width, height);
        let seed = 7417;
        const random = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const colors = ['#ffffff','#cfe2ff','#ffe8c2','#b8cef3'];
        stars.length = 0;
        const area = width * height;
        for (let i=0; i<area/490; i++) {
            const x=random(), y=random(), size=random();
            const color=colors[i%colors.length];
            if (size>.95) {
                stars.push({ x,y, color, r:.6+random()*.78, a:.45+random()*.5, phase:random()*Math.PI*2 });
            } else {
                sky.fillStyle = color;
                sky.globalAlpha = .12 + random()*.5;
                sky.fillRect(x*width, y*height, .35+size, .35+size);
            }
        }
        // A thin, interrupted band of unresolved light. No additional downloads.
        const spread = Math.min(height,width)*.18;
        for (let i=0; i<area/36; i++) {
            const u=random(), x=width*u;
            const mid=height*(.98-u*.82+.028*Math.sin(u*17));
            const offset=spread*(random()+random()+random()-1.5);
            if (Math.abs(offset/spread-.1*Math.sin(u*40))<.10 && random()>.20) continue;
            const y=mid+offset;
            const radius = i%55 ? .16+random()*.45 : spread*.28;
            sky.globalAlpha = .04+random()*.22;
            if (radius>1) {
                const glow = sky.createRadialGradient(x,y,0,x,y,radius);
                glow.addColorStop(0,'#c6d2ea23');
                glow.addColorStop(1,'#c6d2ea00');
                sky.fillStyle=glow;
            } else sky.fillStyle=colors[i%colors.length];
            sky.fillRect(x-radius, y-radius, 2*radius, 2*radius);
        }
    }

    let bodies = [];
    let currentPreset = 'demo';
    let selectedKind = 'rocky';
    let initialSnapshot = null;
    let speedIndex = 1;
    let viewRadius = 310;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let running = !reducedMotion.matches;
    let trailsOn = true;
    let autoOrbit = false;
    let perspectiveMode = false;
    let perspectiveTilt = DEFAULT_PERSPECTIVE_TILT;
    let selectedSaveId = '';
    let storageAvailable = null;
    let draftTimer = null;
    // Simply opening a shared URL or a fresh tab must not overwrite another draft.
    let draftChanged = false;
    let resumePromptRecordId = '';
    // A share-card edit is a presentation change, not a new simulation state.
    // Keep the encoded system and pixels captured when the card opened stable
    // while the author is typing a title or the animation continues.
    let shareCardSnapshot = '';
    let cardView = null;
    let shareCardPreviewCanvas = null;
    let sharedBannerDismissed = false;
    let threeLoadPromise = null;
    let threeView = null;
    let colorIndex = 0;
    let launchedTotal = 0;
    let quickStart = false, launchMarker = null;
    let accumulator = 0;
    let trailTick = 0;
    let drag = null;
    let hoverWorld = null;
    let lastTime = 0;
    let simClock = 0;
    let needsFrame = true;
    let lastMapRevision = -1, lastGalaxyState;

    function sendEvent(name, params) {
        if (window.SiteAnalytics?.track) window.SiteAnalytics.track(name, params || {});
        else if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    }

    // Count arrivals and first launches per navigation, including recovery
    // exits. No campaign tag, identifiers or extra browser storage required.
    function arrivedFromHome() {
        if (!document.referrer || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return false;
        try {
            const from = new URL(document.referrer);
            return from.origin === location.origin && /^\/(?:(?:zh-cn|pt-br|es|fr|vi)\/)?(?:index\.html)?$/.test(from.pathname);
        } catch { return false; }
    }
    let homeArrival = arrivedFromHome();
    let homeLaunch = homeArrival;

    const surfaces = window.SandboxSurfaces;
    // Reuse the live surface cache for the palette, including the initial fallback.
    const samples = [
        {kind:'rocky', color:'#78b8ff', radius:32},
        {kind:'giant', ringed:true, m:55, radius:24},
        {kind:'comet', isComet:true, radius:9},
        {kind:'star', isStar:true, radius:22}
    ].map(body => ({
        ...body, x:body.isComet ? 81 : 56, y:body.isComet ? 30 : 46,
        context:document.querySelector('[data-body-kind="'+body.kind+'"] canvas').getContext('2d')
    }));
    function renderPalette() {
        for (const body of samples) {
            body.context.clearRect(0, 0, 112, 92);
            const light = body.isComet ? {x:150,y:-16} : {x:-34,y:-15};
            surfaces.draw(body.context, body, light, body.radius, 1, 0);
        }
    }

    // Visual size only. A small screen-space floor keeps the surface visible
    // when zoomed out, with a cap to keep adjacent orbits distinguishable.
    function displayRadius(body, scale) {
        const factor = body.isStar ? 1.52 : body.ringed ? 1.85 : 2.05;
        const floor = body.isStar ? 10 : body.ringed ? 8 : body.isComet ? 3.5 : 5;
        return Math.max(body.radius * factor, Math.min(body.radius * 2.65, floor / scale));
    }

    function radiusForBody(body) {
        if (body.sun) return Math.max(12, Math.min(25, 18 * Math.pow(body.m / sandbox.SUN_MASS, 0.25)));
        if (body.isStar) return 13;
        if (body.isComet) return 4;
        if (body.ringed || body.m >= 60) return 11;
        return Math.max(4.8, Math.min(9.5, 4.3 + Math.sqrt(body.m) * 0.8));
    }

    function decorate(raw) {
        return raw.map(function (body, index) {
            const isPrimary = index === 0;
            const isStar = Boolean(body.isStar || isPrimary);
            const ringed = body.ringed ?? (!isStar && body.m >= 60);
            const isComet = body.isComet ?? (!isStar && body.m <= 2);
            const item = {
                x: body.x,
                y: body.y,
                vx: body.vx,
                vy: body.vy,
                m: body.m,
                sun: isPrimary,
                isStar: isStar,
                ringed: ringed,
                isComet: isComet,
                color: body.color || (isPrimary ? '#ffca4b' : isComet ? '#8de2ff' : PALETTE[(index - 1) % PALETTE.length]),
                trail: []
            };
            item.radius = radiusForBody(item);
            return item;
        });
    }

    function buildPreset(name) {
        const M = sandbox.SUN_MASS;
        if (name === 'empty') {
            return [{ x: 0, y: 0, vx: 0, vy: 0, m: M }];
        }
        if (name === 'binary') {
            // 两颗等近质量恒星绕共同质心公转 + 三颗外围双星轨道行星
            const m1 = 13500, m2 = 10500, sep = 86;
            const mt = m1 + m2;
            const vOrb = Math.sqrt(sandbox.G * mt / sep);
            const r1 = sep * (m2 / mt), r2 = sep * (m1 / mt);
            const s1 = { x: -r1, y: 0, vx: 0, vy: -vOrb * (m2 / mt), m: m1, isStar: true, color: '#ffca4b' };
            const s2 = { x: r2, y: 0, vx: 0, vy: vOrb * (m1 / mt), m: m2, isStar: true, color: '#9ed0ff' };
            const outer = [
                { dist: 165, m: 10, angle: 0.7, color: '#78b8ff' },
                { dist: 225, m: 70, angle: 2.8, ringed: true, color: '#e6c28b' },
                { dist: 285, m: 14, angle: 4.9, color: '#5fd6cb' }
            ].map(function (p) {
                const v = sandbox.circularSpeed(p.dist, mt);
                return {
                    x: Math.cos(p.angle) * p.dist,
                    y: Math.sin(p.angle) * p.dist,
                    vx: -Math.sin(p.angle) * v,
                    vy: Math.cos(p.angle) * v,
                    m: p.m, ringed: p.ringed, color: p.color
                };
            });
            return [s1, s2].concat(outer);
        }
        if (name === 'slingshot') {
            // 巨行星引力弹弓：两颗轻彗星精准掠过气态巨星被引力甩偏
            const sun = { x: 0, y: 0, vx: 0, vy: 0, m: M };
            const giantDist = 155, giantV = sandbox.circularSpeed(giantDist, M);
            const giant = { x: giantDist, y: 0, vx: 0, vy: giantV, m: 420, ringed: true, color: '#e6c28b' };
            const innerV = sandbox.circularSpeed(88, M);
            const inner = { x: -88, y: 0, vx: 0, vy: -innerV, m: 8, color: '#78b8ff' };
            const probe1 = { x: 96, y: -158, vx: 36, vy: 138, m: 1, isComet: true, color: '#8de2ff' };
            const probe2 = { x: 185, y: -190, vx: -18, vy: 112, m: 1, isComet: true, color: '#f2a6c4' };
            return [sun, giant, inner, probe1, probe2];
        }
        if (name === 'harmonic') {
            const sun = { x: 0, y: 0, vx: 0, vy: 0, m: M };
            const specs = [
                { dist: 64,  m: 5,  angle: 0.2, color: '#d9d2c5' },
                { dist: 96,  m: 9,  angle: 1.4, color: '#e58152' },
                { dist: 132, m: 11, angle: 2.5, color: '#78b8ff' },
                { dist: 176, m: 85, angle: 3.7, ringed: true, color: '#e6c28b' },
                { dist: 224, m: 60, angle: 5.0, ringed: true, color: '#ebd465' },
                { dist: 270, m: 18, angle: 0.9, color: '#5fd6cb' }
            ];
            return [sun].concat(specs.map(function (s) {
                const v = sandbox.circularSpeed(s.dist, M);
                return {
                    x: Math.cos(s.angle) * s.dist,
                    y: Math.sin(s.angle) * s.dist,
                    vx: -Math.sin(s.angle) * v,
                    vy: Math.cos(s.angle) * v,
                    m: s.m, ringed: s.ringed, color: s.color
                };
            }));
        }
        return sandbox.createDemo();
    }

    function sunFactor() { return sunBody().m / sandbox.SUN_MASS; }

    function updateHud() {
        const speed = SPEEDS[speedIndex];
        const mass = sunFactor().toFixed(3).replace(/0{1,2}$/, '') + '×';
        sunMassSlider.value = String(sunFactor());
        sunMassVal.textContent = mass;
        const count = bodies.length;
        const bodyWord = count === 1 ? copy('body', '个天体') : copy('bodies', '个天体');
        const hudText = SiteLanguage.read() === 'zh' ? `${count} 个天体 · 太阳 ${mass}`
            : SiteLanguage.read() === 'pt' ? `${count} ${count === 1 ? 'corpo' : 'corpos'} · Sol ${mass}`
            : SiteLanguage.read() === 'es' ? `${count} ${count === 1 ? 'cuerpo' : 'cuerpos'} · Sol ${mass}`
            : SiteLanguage.read() === 'vi' ? `${count} thiên thể · Mặt Trời ${mass}`
            : SiteLanguage.read() === 'fr' ? `${count} corps · Soleil ${mass}`
            : `${count} ${bodyWord} · Sun ${mass}`;
        hud.textContent = hudText + ` · ${speed}×` + (perspectiveMode ? ' · 2.5D' : '');
    }

    function updateControls() {
        practiceControls();
        comparisonControls();
        needsFrame = true;
        updateHud();
        updatePauseButton();
        const language = SiteLanguage.read();
        const shortNames = {
            pt: ['Inicial','Binárias','Estilingue','6 planetas','Só o Sol'],
            es: ['Inicial','Binarias','Impulso','6 planetas','Solo Sol'],
            vi: ['Cơ bản','Sao đôi','Gia tốc','6 hành tinh','Mặt Trời'],
            fr: ['Départ','Binaire','Fronde','6 astres','Soleil']
        }[language];
        document.querySelectorAll('[data-preset]').forEach((button,i) => {
            if (shortNames) button.dataset.compact = shortNames[i];
            else delete button.dataset.compact;
        });
        trailsButton.textContent = ({en:'Trails',zh:'轨迹',pt:'Trajetórias',es:'Estelas',vi:'Quỹ đạo',fr:'Traînées'})[language];
        trailsButton.setAttribute('aria-pressed', String(trailsOn));
        assistButton.textContent = ({en:'Auto-orbit',zh:'自动入轨',pt:'Órbita automática',es:'Órbita automática',vi:'Tự vào quỹ đạo',fr:'Orbite auto'})[language];
        assistButton.setAttribute('aria-pressed', String(autoOrbit));
        speedButton.textContent = copy('Speed: ', '速度：') + SPEEDS[speedIndex] + '×';
        speedButton.dataset.rate = SPEEDS[speedIndex] + '×';
        if (viewButton) {
            viewButton.dataset.dimension = perspectiveMode ? '2D' : '2.5D';
            viewButton.textContent = perspectiveMode ? copy('2D view', '2D 视角') : copy('2.5D view', '2.5D 视角');
            viewButton.setAttribute('aria-pressed', String(perspectiveMode));
            viewButton.title = perspectiveMode ? copy('Return to the flat 2D view', '恢复平面二维视角') : copy('Tilt the system view', '倾斜观察星系');
        }
        if (tiltSlider) {
            tiltSlider.value = String(perspectiveTilt);
            tiltSlider.disabled = !perspectiveMode;
        }
        document.querySelectorAll('[data-preset], [data-body-kind]').forEach(btn => {
            const active = btn.dataset.preset === currentPreset || btn.dataset.bodyKind === selectedKind;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
    }

    function replaceBodies(list) {
        launchMarker = null;
        checkpoints.length = 0;
        trial = null;
        keepButton.hidden = true;
        bodies = decorate(list);
        colorIndex = bodies.length;
        accumulator = trailTick = 0;
        hoverWorld = drag = null;
        sharedBanner.hidden = currentPreset !== 'shared' || sharedBannerDismissed;
        linkField.hidden = true;
        updateControls();
    }

    function loadPreset(presetName, announce) {
        if (announce) quickStart = false;
        if (announce) hideResumePrompt();
        if (comparison) closeComparison(false);
        initialSnapshot = null;
        currentPreset = presetName || 'demo';
        viewRadius = currentPreset === 'harmonic' || currentPreset === 'binary' ? 350 : 310;
        replaceBodies(buildPreset(currentPreset));
        if (announce) {
            setStatus('Preset loaded. Drag to preview an orbit and launch.', '已载入预设。拖动预览轨道，松手发射。');
        } else if (running) {
            setStatus('Drag on the canvas to preview an orbit and launch a planet.', '在画布上拖动预览轨道，松手发射行星。');
        } else {
            setStatus('Motion is paused. Press Play, or drag on the canvas to place a planet.', '已暂停。点击播放，或在画布上拖动放置天体。');
        }
    }

    function setStatus(en, zh, key) {
        keepButton.hidden = true;
        statusCopy = key ? {key} : [en, zh];
        status.textContent = key ? practiceText(key) : copy(en, zh);
    }
    function planetCount() { return bodies.reduce(function (c, b) { return c + (b.sun ? 0 : 1); }, 0); }
    function sunBody() { return bodies[0]; }

    function viewScale(width, height) {
        const span = Math.min(width, height);
        return span > 0 ? span / 2 / viewRadius : 1;
    }

    function resize() {
        needsFrame = true;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.max(1, Math.round(rect.width * dpr));
        const height = Math.max(1, Math.round(rect.height * dpr));
        if (!backdrop.width || canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            prepareSky(rect.width, rect.height);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function eventToWorld(event) {
        const rect = canvas.getBoundingClientRect();
        const scale = viewScale(rect.width, rect.height);
        const sun = sunBody();
        const screenX = event.clientX - rect.left - rect.width / 2;
        const screenY = event.clientY - rect.top - rect.height / 2;
        return {
            x: screenX / scale + sun.x,
            // 2.5D is an observation transform only; physics remains in the same plane.
            y: (screenY / (perspectiveMode ? perspectiveTilt : 1)) / scale + sun.y
        };
    }

    function circularVelocityAt(point) {
        const sun = sunBody();
        const dx = point.x - sun.x, dy = point.y - sun.y;
        const dist = Math.hypot(dx, dy);
        if (dist < MIN_SUN_DISTANCE) return { vx: 0, vy: 0, speed: 0 };
        const speed = sandbox.circularOrbitSpeed(dist, sun.m, BODY_KINDS[selectedKind].m);
        return {
            vx: sun.vx - (dy / dist) * speed,
            vy: sun.vy + (dx / dist) * speed,
            speed: speed
        };
    }

    // Store exact, local checkpoints only. Shared links and drafts continue
    // to contain a single system. Trail samples are immutable after creation.
    const checkpoints = [];
    let trial = null;
    // A comparison is intentionally transient. It freezes the current live
    // system while two deterministic launch predictions are replayed, but it
    // never enters an encoded share or save snapshot.
    let comparison = null;
    const practice = document.getElementById('sandbox-practice');
    const quickButton = document.getElementById('sandbox-quick-launch');
    const tryButton = document.getElementById('sandbox-try');
    const undoButton = document.getElementById('sandbox-undo');
    const trialPanel = document.getElementById('sandbox-trial');
    const cancelTrial = document.getElementById('sandbox-trial-cancel');
    const fireTrial = document.getElementById('sandbox-trial-launch');
    const trialReadout = document.getElementById('sandbox-trial-readout');
    const ratios = Array.from(trialPanel.querySelectorAll('[data-ratio]'));
    const compareButton = document.getElementById('sandbox-compare');
    const comparisonPanel = document.getElementById('sandbox-comparison');
    const comparisonClose = document.getElementById('sandbox-comparison-close');
    const comparisonCancel = document.getElementById('sandbox-comparison-cancel');
    const comparisonReplay = document.getElementById('sandbox-comparison-replay');
    const comparisonReset = document.getElementById('sandbox-comparison-reset');
    const comparisonApply = document.getElementById('sandbox-comparison-apply');
    const comparisonReadout = document.getElementById('sandbox-comparison-readout');
    const comparisonHint = document.getElementById('sandbox-comparison-hint');
    const comparisonKicker = document.getElementById('sandbox-comparison-kicker');
    const comparisonLegend = document.querySelector('.sandbox-comparison-legend');
    const comparisonReferenceLabel = document.getElementById('sandbox-comparison-reference-label');
    const comparisonTrialLabel = document.getElementById('sandbox-comparison-trial-label');
    const comparisonRatios = Array.from(document.querySelectorAll('[data-comparison-ratio]'));
    const practiceLabels = {
        quick: ['Quick launch','一键发射','Lançar','Lanzar','Phóng ngay','Lancer'],
        quickHint: [
            'Quick launch uses circular orbit speed. Or drag in space to set your own speed and direction.',
            '一键发射采用圆轨道参考速度。也可以在星空中拖动，自定速度和方向。',
            'Lance à velocidade de uma órbita circular ou arraste no céu para escolher a velocidade e a direção.',
            'Lanza a velocidad orbital circular o arrastra sobre el cielo para elegir la velocidad y la dirección.',
            'Phóng theo tốc độ quỹ đạo tròn hoặc kéo trên bầu trời để chọn tốc độ và hướng.',
            'Lancez à la vitesse orbitale circulaire ou faites glisser sur le ciel pour choisir la vitesse et la direction.'
        ],
        quickResult: [
            'Launched at circular orbit speed. Undo to try a different speed.',
            '已按圆轨道参考速度发射。撤销后，可以换个速度再试。',
            'Lançado à velocidade orbital circular. Desfaça para testar outra velocidade.',
            'Lanzamiento a velocidad orbital circular. Deshazlo para probar otra velocidad.',
            'Đã phóng theo tốc độ quỹ đạo tròn. Hoàn tác để thử tốc độ khác.',
            'Lancement à la vitesse orbitale circulaire. Annulez pour essayer une autre vitesse.'
        ],
        dragHint: [
            'Drag farther for more speed. Release to launch.',
            '拖得越远，初速度越大。松手发射。',
            'Arraste mais longe para aumentar a velocidade. Solte para lançar.',
            'Arrastra más lejos para aumentar la velocidad. Suelta para lanzar.',
            'Kéo xa hơn để tăng tốc độ. Thả tay để phóng.',
            'Glissez plus loin pour accélérer. Relâchez pour lancer.'
        ],
        open: ['Try an orbit','轨道实验','Testar órbita','Probar órbita','Thử quỹ đạo','Essayer une orbite'],
        markers: [
            'Each dot marks half a simulated second. Where does the planet move fastest?',
            '每隔半个模拟秒标一个点。观察点的间距，行星在哪里飞得最快？',
            'Os pontos marcam intervalos de meio segundo simulado. Onde o planeta se move mais rápido?',
            'Los puntos marcan intervalos de medio segundo simulado. ¿Dónde va más rápido el planeta?',
            'Các chấm cách nhau nửa giây mô phỏng. Hành tinh bay nhanh nhất ở đâu?',
            'Un point marque chaque demi-seconde simulée. Où la planète va-t-elle le plus vite ?'
        ],
        keep: ['Save a copy','保存副本','Salvar cópia','Guardar copia','Lưu bản sao','Enregistrer une copie'],
        undo: ['Undo launch','撤销发射','Desfazer lançamento','Deshacer lanzamiento','Hoàn tác phóng','Annuler le lancer'],
        hint: ['Choose a fraction of the circular speed. Compare the paths before launching.',
            '选择圆轨道参考速度的百分比，比较不同的预测路径。',
            'Escolha uma porcentagem da velocidade circular e compare as trajetórias.',
            'Elige un porcentaje de la velocidad circular y compara las trayectorias.',
            'Chọn phần trăm tốc độ quỹ đạo tròn để so sánh đường bay.',
            'Choisissez un pourcentage de la vitesse circulaire et comparez les trajectoires.'],
        launch: ['Launch','发射','Lançar','Lanzar','Phóng','Lancer'],
        cancel: ['Cancel','取消','Cancelar','Cancelar','Hủy','Annuler'],
        estimate: ['Estimate','估计','Estimativa','Estimación','Ước tính','Estimation']
    };
    const comparisonLabels = {
        open: ['Compare runs','双轨迹对照','Comparar trajetórias','Comparar trayectorias','So sánh đường bay','Comparer les trajectoires'],
        kicker: ['SAME START · TWO RUNS','同一初始条件 · 两条轨迹','MESMO INÍCIO · DUAS TRAJETÓRIAS','MISMO INICIO · DOS TRAYECTORIAS','CÙNG ĐIỂM ĐẦU · HAI ĐƯỜNG BAY','MÊME DÉPART · DEUX TRAJECTOIRES'],
        hint: ['Both paths start from this system. Change only launch speed, then replay the result.',
            '两条轨迹从同一个系统出发。只改变发射速度，再回放结果。',
            'As duas trajetórias começam neste sistema. Altere apenas a velocidade de lançamento e reveja o resultado.',
            'Las dos trayectorias parten de este sistema. Cambia solo la velocidad de lanzamiento y repite el resultado.',
            'Hai đường bay bắt đầu từ hệ sao này. Chỉ đổi tốc độ phóng rồi phát lại kết quả.',
            'Les deux trajectoires partent de ce système. Changez seulement la vitesse de lancement, puis rejouez le résultat.'],
        reference: ['Reference · 100%','参考 · 100%','Referência · 100%','Referencia · 100%','Mốc · 100%','Référence · 100%'],
        trial: ['Trial · {percent}%','试验 · {percent}%','Teste · {percent}%','Prueba · {percent}%','Thử nghiệm · {percent}%','Essai · {percent}%'],
        ready: ['Replay is ready.','回放已准备好。','A reprodução está pronta.','La repetición está lista.','Đã sẵn sàng phát lại.','La relecture est prête.'],
        playing: ['Replaying · {time}s','正在回放 · {time} 秒','Reproduzindo · {time}s','Reproduciendo · {time}s','Đang phát lại · {time}s','Lecture · {time}s'],
        paused: ['Replay paused · {time}s','回放已暂停 · {time} 秒','Reprodução pausada · {time}s','Repetición pausada · {time}s','Đã tạm dừng · {time}s','Relecture en pause · {time}s'],
        complete: ['Replay complete · {time}s','回放完成 · {time} 秒','Reprodução concluída · {time}s','Repetición completa · {time}s','Đã phát xong · {time}s','Relecture terminée · {time}s'],
        pause: ['Pause replay','暂停回放','Pausar reprodução','Pausar repetición','Tạm dừng','Mettre en pause'],
        resume: ['Continue replay','继续回放','Continuar reprodução','Continuar repetición','Tiếp tục','Reprendre'],
        reset: ['Replay from start','从头回放','Reproduzir desde o início','Repetir desde el inicio','Phát lại từ đầu','Rejouer depuis le début'],
        apply: ['Use trial','采用试验轨迹','Usar teste','Usar prueba','Dùng thử nghiệm','Utiliser l’essai'],
        cancel: ['Keep editing','继续编辑','Continuar editando','Seguir editando','Tiếp tục chỉnh sửa','Continuer à modifier'],
        close: ['Close comparison','关闭对照','Fechar comparação','Cerrar comparación','Đóng so sánh','Fermer la comparaison'],
        ratioLabel: ['Trial launch speed','试验发射速度','Velocidade de lançamento do teste','Velocidad de lanzamiento de la prueba','Tốc độ phóng thử nghiệm','Vitesse de lancement de l’essai']
    };
    function practiceText(key) {
        return practiceLabels[key][['en','zh','pt','es','vi','fr'].indexOf(SiteLanguage.read())] || practiceLabels[key][0];
    }
    function comparisonText(key, values) {
        const row = comparisonLabels[key] || comparisonLabels.open;
        let text = row[['en','zh','pt','es','vi','fr'].indexOf(SiteLanguage.read())] || row[0];
        Object.keys(values || {}).forEach(function (name) { text = text.replace('{' + name + '}', values[name]); });
        return text;
    }
    function practiceControls() {
        if (!drag) observePreset();
        quickButton.querySelector('span').textContent = practiceText('quick');
        quickButton.hidden = !quickStart || perspectiveMode;
        undoButton.hidden = !quickButton.hidden;
        keepButton.textContent = practiceText('keep');
        tryButton.querySelector('span').textContent = practiceText('open');
        undoButton.querySelector('span').textContent = practiceText('undo');
        document.getElementById('sandbox-trial-hint').textContent = practiceText('hint');
        fireTrial.textContent = practiceText('launch');
        cancelTrial.textContent = practiceText('cancel');
        trialPanel.hidden = !trial;
        practice.hidden = !!trial;
        undoButton.disabled = checkpoints.length === 0;
        tryButton.setAttribute('aria-expanded', String(!!trial));
        ratios.forEach(button => button.setAttribute('aria-pressed', String(+button.dataset.ratio === trial?.ratio)));
        needsFrame = true;
    }
    function comparisonBodySnapshot(list) {
        return list.map(function (body) {
            return {
                x: body.x, y: body.y, vx: body.vx, vy: body.vy, m: body.m,
                sun: Boolean(body.sun), isStar: Boolean(body.isStar), ringed: Boolean(body.ringed),
                isComet: Boolean(body.isComet), color: body.color
            };
        });
    }
    function comparisonSun(list) {
        return list.find(function (body) { return body.sun; }) || list[0];
    }
    function comparisonVelocity(list, origin, ratio, kind) {
        const sun = comparisonSun(list);
        const dx = origin.x - sun.x, dy = origin.y - sun.y;
        const radius = Math.hypot(dx, dy);
        const spec = BODY_KINDS[kind] || BODY_KINDS.rocky;
        const speed = sandbox.circularOrbitSpeed(radius, sun.m, spec.m);
        // Match the existing launch preview: the arrow points opposite the
        // tangential velocity, while release-to-velocity conversion restores
        // the same magnitude and direction used by a real launch.
        const tangentX = radius ? (-dy / radius) * speed : 0;
        const tangentY = radius ? (dx / radius) * speed : 0;
        const release = {
            x: origin.x - ratio * tangentX,
            y: origin.y - ratio * tangentY
        };
        return {
            release: release,
            vx: sun.vx + release.x - origin.x,
            vy: sun.vy + release.y - origin.y,
            speed: speed
        };
    }
    function comparisonDuration(list, origin, velocity) {
        const sun = comparisonSun(list);
        const radius = Math.hypot(origin.x - sun.x, origin.y - sun.y);
        const speed = Math.max(1, Math.hypot(velocity.vx - sun.vx, velocity.vy - sun.vy));
        const period = 2 * Math.PI * radius / speed;
        return Math.min(list.length > 12 ? 3 : 12, period * .95);
    }
    function buildComparisonRuns() {
        if (!comparison) return;
        const bodiesAtStart = comparison.initialBodies;
        const candidate = BODY_KINDS[comparison.selectedKind] || BODY_KINDS.rocky;
        const referenceVelocity = comparisonVelocity(bodiesAtStart, comparison.origin, comparison.referenceRatio, comparison.selectedKind);
        const trialVelocity = comparisonVelocity(bodiesAtStart, comparison.origin, comparison.trialRatio, comparison.selectedKind);
        const duration = Math.max(comparisonDuration(bodiesAtStart, comparison.origin, referenceVelocity),
            comparisonDuration(bodiesAtStart, comparison.origin, trialVelocity));
        const options = { duration: duration, sampleEvery: sandbox.DT * 2 };
        comparison.reference = sandbox.predictOrbit(bodiesAtStart, comparison.origin,
            referenceVelocity.vx, referenceVelocity.vy, candidate.m, options);
        comparison.trial = sandbox.predictOrbit(bodiesAtStart, comparison.origin,
            trialVelocity.vx, trialVelocity.vy, candidate.m, options);
        comparison.duration = Math.max(comparison.reference.duration, comparison.trial.duration);
        comparison.release = trialVelocity.release;
        comparison.replayTime = 0;
        comparison.playing = true;
        comparison.lastReadout = -1;
    }
    function updateComparisonReadout() {
        if (!comparison || !comparisonReadout) return;
        const time = Math.max(0, Math.min(comparison.duration || 0, comparison.replayTime || 0));
        const seconds = time.toFixed(1);
        if (comparison.playing) comparisonReadout.textContent = comparisonText('playing', {time: seconds});
        else if (time >= comparison.duration - .001) comparisonReadout.textContent = comparisonText('complete', {time: seconds});
        else comparisonReadout.textContent = comparisonText('paused', {time: seconds});
    }
    function comparisonControls() {
        if (!comparisonPanel) return;
        comparisonPanel.hidden = !comparison;
        if (compareButton) {
            compareButton.setAttribute('aria-expanded', String(Boolean(comparison)));
            compareButton.querySelector('span').textContent = comparisonText('open');
        }
        if (!comparison) return;
        if (comparisonKicker) comparisonKicker.textContent = comparisonText('kicker');
        if (comparisonHint) comparisonHint.textContent = comparisonText('hint');
        if (comparisonLegend) comparisonLegend.setAttribute('aria-label', comparisonText('reference') + ' · ' + comparisonText('trial', {percent: Math.round(comparison.trialRatio * 100)}));
        if (comparisonReferenceLabel) comparisonReferenceLabel.textContent = comparisonText('reference');
        if (comparisonTrialLabel) comparisonTrialLabel.textContent = comparisonText('trial', {percent: Math.round(comparison.trialRatio * 100)});
        if (comparisonReplay) comparisonReplay.textContent = comparisonText(comparison.playing ? 'pause' : 'resume');
        if (comparisonReset) comparisonReset.textContent = comparisonText('reset');
        if (comparisonApply) comparisonApply.textContent = comparisonText('apply');
        if (comparisonCancel) comparisonCancel.textContent = comparisonText('cancel');
        if (comparisonClose) comparisonClose.setAttribute('aria-label', comparisonText('close'));
        comparisonRatios.forEach(function (button) {
            button.setAttribute('aria-label', comparisonText('ratioLabel') + ' ' + button.textContent);
            button.setAttribute('aria-pressed', String(Number(button.dataset.comparisonRatio) === comparison.trialRatio));
        });
        updateComparisonReadout();
        needsFrame = true;
    }
    function closeComparison(announce) {
        if (!comparison) return;
        const resume = comparison.wasRunning;
        comparison = null;
        if (comparisonPanel) comparisonPanel.hidden = true;
        running = resume;
        updatePauseButton();
        updateControls();
        needsFrame = true;
        if (announce) setStatus('Comparison closed. Your system is ready to edit.', '对照已关闭，可以继续编辑当前星系。');
    }
    function openComparison() {
        if (comparison || !comparisonPanel.hidden) return;
        if (drag) cancelDrag();
        finishTrial(false);
        hideResumePrompt();
        enterFlatView();
        const sun = sunBody();
        const origin = { x: sun.x + .49 * viewRadius, y: sun.y - .065 * viewRadius };
        comparison = {
            initialBodies: comparisonBodySnapshot(bodies),
            selectedKind: selectedKind,
            viewRadius: viewRadius,
            origin: origin,
            referenceRatio: 1,
            trialRatio: 1.5,
            wasRunning: running,
            replayTime: 0,
            playing: true
        };
        // Hold the live system at the captured initial conditions. This keeps
        // Apply trial and Undo exact even if the panel stays open for a while.
        running = false;
        buildComparisonRuns();
        updatePauseButton();
        updateControls();
        comparisonControls();
        setStatus('Two paths use the same starting system. Choose a trial speed to compare.', '两条轨迹使用同一初始系统。选择试验速度进行对照。');
        sendEvent('sandbox_comparison_open');
    }
    function applyComparison() {
        if (!comparison) return;
        if (planetCount() >= MAX_PLANETS) {
            setStatus(`Limit: ${MAX_PLANETS} orbiting bodies. Choose Empty Sun to clear.`, `最多可放置 ${MAX_PLANETS} 个环绕天体。选择“仅太阳”重新开始。`);
            return;
        }
        const origin = comparison.origin;
        const release = comparison.release;
        const ratio = comparison.trialRatio;
        const resume = comparison.wasRunning;
        comparison = null;
        if (comparisonPanel) comparisonPanel.hidden = true;
        updateControls();
        launch(origin, release, false, ratio, 'comparison');
        running = resume;
        updatePauseButton();
        scheduleDraft();
        sendEvent('sandbox_comparison_apply');
    }
    function enterFlatView() {
        if (!perspectiveMode) return;
        perspectiveMode = false;
        threeView?.setVisible(false);
        updateControls();
        setStatus('Returned to the flat launch view for precise placement.', '已回到平面发射视角，方便精确投放。');
    }
    function setTrial(ratio) {
        const sun = sunBody();
        // Start on the right and aim upwards, keeping the arc clear of the dock.
        const origin = { x: sun.x + .49*viewRadius, y: sun.y - .065*viewRadius };
        const cv = circularVelocityAt(origin);
        // Show a complete reference orbit when possible. Limit the cost
        // for large user systems and very long periods.
        const radius = Math.hypot(origin.x - sun.x, origin.y - sun.y);
        const period = 2 * Math.PI * radius / cv.speed;
        const duration = Math.min(bodies.length > 12 ? 3 : 12, period * (ratio < 1 ? .54 : 1));
        trial = { ratio, duration, origin, release: {
            x: origin.x - ratio*(cv.vx - sun.vx),
            y: origin.y - ratio*(cv.vy - sun.vy)
        }};
        practiceControls();
    }
    function finishTrial(focus = false) {
        if (!trial) return;
        trial = null;
        lastTime = 0;
        practiceControls();
        if (focus) tryButton.focus({preventScroll:true});
    }
    function rememberLaunch(ratio, source) {
        if (checkpoints.length >= 8) checkpoints.shift();
        checkpoints.push({
            list: bodies.map(body => ({...body,trail:body.trail.slice()})),
            colorIndex, trailTick, accumulator, simClock, selectedKind, viewRadius, ratio, quickStart, source: source || 'manual'
        });
        undoButton.disabled = false;
    }
    function showLaunchTrial(linked = false) {
        if (drag) return;
        if (comparison) closeComparison(false);
        hideResumePrompt();
        enterFlatView();
        setTrial(1);
        ratios[1].focus({preventScroll:true});
        sendEvent(linked ? 'sandbox_trial_arrival' : 'sandbox_trial_open');
    }
    tryButton.addEventListener('click', () => showLaunchTrial());
    quickButton.addEventListener('click', () => {
        if (!quickStart || trial || comparison || drag || perspectiveMode) return;
        // Pick a clear starting point between the existing orbits. Only the
        // initial velocity is assisted. All subsequent motion is simulated.
        const sun = sunBody();
        const radius = Math.min(185, viewRadius * .66);
        let origin, best = -1;
        for (let i=0; i<16; i++) {
            const angle = -Math.PI/6 + i*Math.PI/8;
            const x = sun.x + radius*Math.cos(angle), y = sun.y + radius*Math.sin(angle);
            const gap = Math.min(...bodies.slice(1).map(b=>Math.hypot(b.x-x,b.y-y)));
            if (gap > best) { origin = {x,y}; best = gap; }
            if (gap > 85) break;
        }
        launch(origin, origin, true, 0, 'quick');
        undoButton.focus({preventScroll:true});
    });
    ratios.forEach(button => button.addEventListener('click', () => {
        if (!trial) return;
        hideResumePrompt();
        const ratio = +button.dataset.ratio;
        setTrial(ratio);
        sendEvent('sandbox_trial_speed',{percent:Math.round(100*ratio)});
    }));
    cancelTrial.addEventListener('click', () => finishTrial(true));
    fireTrial.addEventListener('click', () => {
        if (!trial) return;
        hideResumePrompt();
        const {origin,release,ratio} = trial;
        finishTrial(true);
        launch(origin, release, false, ratio);
    });
    if (compareButton) compareButton.addEventListener('click', openComparison);
    if (comparisonClose) comparisonClose.addEventListener('click', () => closeComparison(true));
    if (comparisonCancel) comparisonCancel.addEventListener('click', () => closeComparison(true));
    comparisonRatios.forEach(function (button) {
        button.addEventListener('click', function () {
            if (!comparison) return;
            const ratio = Number(button.dataset.comparisonRatio);
            if (!(ratio > 0)) return;
            comparison.trialRatio = ratio;
            buildComparisonRuns();
            comparisonControls();
            sendEvent('sandbox_comparison_ratio');
        });
    });
    if (comparisonReplay) comparisonReplay.addEventListener('click', function () {
        if (!comparison) return;
        if (comparison.replayTime >= comparison.duration - .001) comparison.replayTime = 0;
        comparison.playing = !comparison.playing;
        comparisonControls();
        sendEvent('sandbox_comparison_replay');
    });
    if (comparisonReset) comparisonReset.addEventListener('click', function () {
        if (!comparison) return;
        comparison.replayTime = 0;
        comparison.playing = true;
        comparisonControls();
        needsFrame = true;
        sendEvent('sandbox_comparison_reset');
    });
    if (comparisonApply) comparisonApply.addEventListener('click', applyComparison);
    undoButton.addEventListener('click', () => {
        if (drag || trial || !checkpoints.length) return;
        hideResumePrompt();
        const previous = checkpoints.pop();
        quickStart = previous.quickStart;
        launchMarker = null;
        bodies = previous.list;
        closeShareCard();
        linkField.hidden = true;
        ({colorIndex,trailTick,accumulator,simClock,selectedKind,viewRadius} = previous);
        if (!trailsOn) for (const body of bodies) body.trail = [];
        hoverWorld = null;
        lastTime = 0;
        updateControls();
        setStatus('Drag on the canvas to preview an orbit and launch a planet.', '在画布上拖动预览轨道，松手发射行星。');
        if (previous.ratio && previous.source !== 'comparison') {
            enterFlatView();
            setTrial(previous.ratio);
            ratios.find(b=>+b.dataset.ratio===previous.ratio).focus({preventScroll:true});
        } else if (undoButton.disabled) (quickButton.hidden ? tryButton : quickButton).focus({preventScroll:true});
        scheduleDraft();
        sendEvent('sandbox_launch_undo');
    });


    function recordTrails() {
        if (!trailsOn) return;
        const sun = sunBody();
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            if (body.sun) continue;
            const trail = body.trail;
            // 轨道尾迹记录在相对主恒星坐标系中，这样哪怕双星系统整体轻微漂移，轨道环依然清晰干脆
            const rx = body.x - sun.x, ry = body.y - sun.y;
            const last = trail[trail.length - 1];
            if (last && (last.x - rx) * (last.x - rx) + (last.y - ry) * (last.y - ry) < 1.2) continue;
            trail.push({ x: rx, y: ry });
            if (trail.length > TRAIL_LIMIT) trail.shift();
        }
    }

    function drawComparisonPath(run, color, dashed, time, sun, scale) {
        if (!run || !run.pts) return;
        const points = run.pts;
        if (!points.length) return;
        ctx.save();
        ctx.globalAlpha = .92;
        ctx.strokeStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 8 / Math.max(scale, .4);
        ctx.lineWidth = 2.05 / Math.max(scale, .4);
        ctx.lineCap = 'round';
        if (dashed) ctx.setLineDash([8 / Math.max(scale, .4), 6 / Math.max(scale, .4)]);
        ctx.beginPath();
        let markerX = points[0].x, markerY = points[0].y;
        let previous = points[0];
        ctx.moveTo(sun.x + markerX, sun.y + markerY);
        for (let i = 1; i < points.length; i++) {
            const current = points[i];
            if (current.t <= time) {
                markerX = current.x; markerY = current.y; previous = current;
                ctx.lineTo(sun.x + markerX, sun.y + markerY);
                continue;
            }
            const span = current.t - previous.t;
            if (time > previous.t && span > 0) {
                const blend = Math.max(0, Math.min(1, (time - previous.t) / span));
                markerX = previous.x + (current.x - previous.x) * blend;
                markerY = previous.y + (current.y - previous.y) * blend;
                ctx.lineTo(sun.x + markerX, sun.y + markerY);
            }
            break;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 10 / Math.max(scale, .4);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sun.x + markerX, sun.y + markerY, 3.6 / Math.max(scale, .4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    function drawComparisonOverlay(sun, scale) {
        if (!comparison || !comparison.reference || !comparison.trial) return;
        const time = Math.max(0, Math.min(comparison.duration, comparison.replayTime));
        drawComparisonPath(comparison.reference, '#83c9ff', false, time, sun, scale);
        drawComparisonPath(comparison.trial, '#ffd27c', true, time, sun, scale);
    }

    function draw() {
        const rect = canvas.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        ctx.drawImage(backdrop, 0, 0, width, height);

        for (let i = 0; i < stars.length; i++) {
            const star = stars[i];
            const sx = star.x * width, sy = star.y * height;
            const twinkle = 0.82 + 0.18 * Math.sin(simClock * 1.3 + star.phase);
            ctx.globalAlpha = star.a * twinkle;
            ctx.fillStyle = star.color;
            ctx.beginPath();
            ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
            ctx.fill();
            if (i % 19 === 0) {
                ctx.globalAlpha = star.a * 0.38;
                ctx.strokeStyle = star.color;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(sx - 5.5, sy); ctx.lineTo(sx + 5.5, sy);
                ctx.moveTo(sx, sy - 5.5); ctx.lineTo(sx, sy + 5.5);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;

        const sun = sunBody();
        const scale = viewScale(width, height);
        ctx.save();
        ctx.translate(width / 2, height / 2);
        if (perspectiveMode) ctx.scale(1, perspectiveTilt);
        ctx.scale(scale, scale);
        ctx.translate(-sun.x, -sun.y);

        // 极淡的径向距离参考环，直观凸显轨道偏心率
        ctx.strokeStyle = 'rgba(160, 185, 235, 0.06)';
        ctx.lineWidth = 1 / scale;
        for (let ring = 100; ring <= 600; ring += 100) {
            ctx.beginPath();
            ctx.arc(sun.x, sun.y, ring, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 平滑渐隐轨道尾迹
        if (trailsOn) {
            for (let i = 0; i < bodies.length; i++) {
                const body = bodies[i];
                const trail = body.trail;
                if (body.sun || !trail || trail.length < 2) continue;
                const len = trail.length;
                const step = Math.max(1, Math.floor(len / 28));
                ctx.lineWidth = (body.isComet ? 1.3 : 1.7) / Math.sqrt(scale);
                ctx.lineCap = 'round';
                for (let p = step; p < len; p += step) {
                    const prev = trail[p - step], cur = trail[p];
                    const t = p / len;
                    ctx.globalAlpha = t * t * (body.isComet ? 0.65 : 0.48);
                    ctx.strokeStyle = body.color;
                    ctx.beginPath();
                    ctx.moveTo(sun.x + prev.x, sun.y + prev.y);
                    ctx.lineTo(sun.x + cur.x, sun.y + cur.y);
                    ctx.stroke();
                }
                // 最后一段连到天体当前中心
                const lastPt = trail[len - 1];
                ctx.globalAlpha = 0.55;
                ctx.strokeStyle = body.color;
                ctx.beginPath();
                ctx.moveTo(sun.x + lastPt.x, sun.y + lastPt.y);
                ctx.lineTo(body.x, body.y);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }

        // Comparison paths are separate from live trails. They are anchored
        // to the Sun and never mutate the bodies used by save/share links.
        drawComparisonOverlay(sun, scale);

        // 拖拽实时轨道预测预览（或在 Auto-orbit 模式下悬停预览圆轨道）
        const previewSpec = BODY_KINDS[selectedKind] || BODY_KINDS.rocky;
        let previewOrigin = null, previewVx = 0, previewVy = 0, drawArrowTo = null;
        if (trial) {
            previewOrigin = trial.origin;
            drawArrowTo = trial.release;
            previewVx = sun.vx + drawArrowTo.x - previewOrigin.x;
            previewVy = sun.vy + drawArrowTo.y - previewOrigin.y;
        } else if (drag) {
            previewOrigin = { x: drag.x, y: drag.y };
            if (drag.useCircular) {
                const cv = circularVelocityAt(previewOrigin);
                previewVx = cv.vx; previewVy = cv.vy;
                drawArrowTo = { x: drag.x + (cv.vx - sun.vx) * 0.55, y: drag.y + (cv.vy - sun.vy) * 0.55 };
            } else {
                previewVx = (drag.px - drag.x) + sun.vx;
                previewVy = (drag.py - drag.y) + sun.vy;
                drawArrowTo = { x: drag.px, y: drag.py };
            }
        } else if (autoOrbit && hoverWorld && Math.hypot(hoverWorld.x - sun.x, hoverWorld.y - sun.y) >= MIN_SUN_DISTANCE) {
            previewOrigin = hoverWorld;
            const cv = circularVelocityAt(previewOrigin);
            previewVx = cv.vx; previewVy = cv.vy;
        }

        if (previewOrigin) {
            const pred = sandbox.predictOrbit(bodies, previewOrigin, previewVx, previewVy, previewSpec.m, trial);
            const strokeColor = pred.kind === 'plunge' ? '#ff7d7d' : pred.kind === 'escape' ? '#7be3ff' : '#ffe08a';
            ctx.save();
            ctx.strokeStyle = strokeColor;
            ctx.globalAlpha = drag || trial ? .84 : .4;
            ctx.lineWidth = 1.6 / scale;
            ctx.setLineDash([6 / scale, 5 / scale]);
            ctx.beginPath();
            for (let i = 0; i < pred.pts.length; i++) {
                const px = sun.x + pred.pts[i].x, py = sun.y + pred.pts[i].y;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;

            if (drawArrowTo) {
                // Even time intervals make changes in orbital speed visible.
                ctx.fillStyle = strokeColor;
                let nextMark = .5;
                for (const p of pred.pts) {
                    if (p.t < nextMark) continue;
                    ctx.beginPath();
                    ctx.arc(sun.x + p.x, sun.y + p.y, 2.25 / scale, 0, Math.PI * 2);
                    ctx.fill();
                    nextMark += .5;
                }
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.4 / scale;
                ctx.beginPath();
                ctx.moveTo(previewOrigin.x, previewOrigin.y);
                ctx.lineTo(drawArrowTo.x, drawArrowTo.y);
                const dx = drawArrowTo.x - previewOrigin.x, dy = drawArrowTo.y - previewOrigin.y;
                const length = Math.hypot(dx, dy);
                if (length * scale > 15) {
                    const ux = dx / length / scale, uy = dy / length / scale;
                    ctx.lineTo(drawArrowTo.x - 8*ux + 4*uy, drawArrowTo.y - 8*uy - 4*ux);
                    ctx.moveTo(drawArrowTo.x, drawArrowTo.y);
                    ctx.lineTo(drawArrowTo.x - 8*ux - 4*uy, drawArrowTo.y - 8*uy + 4*ux);
                }
                ctx.stroke();
            }

            ctx.fillStyle = strokeColor;
            ctx.beginPath();
            ctx.arc(previewOrigin.x, previewOrigin.y, Math.max(6 / scale, previewSpec.radius * 0.75), 0, Math.PI * 2);
            ctx.fill();

            if (drag || trial) {
                const label = copy(...ORBIT_LABELS[pred.kind]) + ' · ' + Math.round(pred.speed) + copy(' px/s', ' 像素/秒');
                if (trial) {
                    const summary = practiceText('estimate') + ' · ' + label;
                    if (trialReadout.textContent !== summary) trialReadout.textContent = summary;
                } else {
                    ctx.font = (12 / scale) + 'px Inter, system-ui, sans-serif';
                    const xEdge = (width / 2 - 8) / scale;
                    const yEdge = (height / 2 - 16) / scale;
                    const x = Math.max(sun.x - xEdge, Math.min(previewOrigin.x + 12 / scale, sun.x + xEdge - ctx.measureText(label).width));
                    const y = Math.max(sun.y - yEdge, Math.min(previewOrigin.y - 10 / scale, sun.y + yEdge));
                    ctx.fillText(label, x, y);
                }
            }
            ctx.restore();
        }

        // 绘制恒星与行星
        const pulse = Math.sin(simClock * 2.2);
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            surfaces.draw(ctx, body, sun, displayRadius(body, scale), perspectiveMode ? perspectiveTilt : 1, pulse);
        }
        if (launchMarker) {
            const {body, until} = launchMarker;
            if (until <= simClock || !bodies.includes(body)) launchMarker = null;
            else if (!trial && !comparison && !drag) {
                ctx.strokeStyle = '#ffda8a';
                ctx.lineWidth = 1.6 / scale;
                ctx.globalAlpha = Math.min(1, until - simClock);
                const r = displayRadius(body, scale) + 6 / scale;
                for (let i=0; i<4; i++) {
                    const a = i * Math.PI / 2;
                    ctx.beginPath();
                    ctx.arc(body.x,body.y,r,a-.42,a+.42);
                    ctx.stroke();
                }
            }
        }
        ctx.restore();
    }

    // The default path stays on the 2D canvas (including browsers without WebGL).
    // 2.5D lazily loads the same Three.js + galaxy code used by the main explorer,
    // so the first paint and all sharing links remain lightweight and deterministic.
    function loadSandboxScript(src) {
        return new Promise(function (resolve, reject) {
            const existing = document.querySelector('script[data-sandbox-src="' + src + '"]');
            if (existing) {
                if (existing.dataset.loaded === 'true') { resolve(); return; }
                existing.addEventListener('load', resolve, { once: true });
                existing.addEventListener('error', reject, { once: true });
                return;
            }
            const script = document.createElement('script');
            script.src = src;
            script.async = true;
            script.dataset.sandboxSrc = src;
            const timer = setTimeout(failed, 12000);
            function failed() {
                clearTimeout(timer);
                script.remove();
                reject(new Error('Could not load ' + src));
            }
            script.addEventListener('load', function () {
                clearTimeout(timer);
                script.dataset.loaded = 'true';
                resolve();
            }, { once: true });
            script.addEventListener('error', failed, { once: true });
            document.head.appendChild(script);
        });
    }

    function initThreeView() {
        if (!threeCanvas || !window.THREE) throw new Error('WebGL library unavailable');
        const THREE = window.THREE;
        const renderer = new THREE.WebGLRenderer({ canvas: threeCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)));
        renderer.setClearColor(0x020308, 1);
        if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
        else if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 6000);
        const objects = [];
        const bodyGroup = new THREE.Group();
        scene.add(bodyGroup);
        const light = new THREE.PointLight(0xfff4e3, 1.65, 2400, 1.25);
        let galaxy;
        scene.add(light);
        scene.add(new THREE.AmbientLight(0x9ab0d9, 0.28));

        if (window.SkyGalaxy && typeof window.SkyGalaxy.create === 'function') {
            try {
                const connection = navigator.connection;
                const useGalaxyMaps = !(connection && connection.saveData) && Number(navigator.deviceMemory) >= 4;
                galaxy = window.SkyGalaxy.create({ scene, renderer, radius: 3200, pixelRatio: renderer.getPixelRatio(),
                    intensity: 0.64, starGain: 0.65, faintStars: 6000, bakeSize: 256, dataMaps: useGalaxyMaps,
                    centerToward: new THREE.Vector3(0.28, -0.56, -0.8).normalize() });
                scene.add(galaxy);
            } catch (error) { console.warn('Gravity Sandbox galaxy unavailable:', error); }
        }

        const sphere = new THREE.SphereGeometry(1, 56, 36);
        const nucleus = new THREE.SphereGeometry(1, 32, 20);
        const point = new THREE.Vector3();
        const vertices = nucleus.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
            point.fromBufferAttribute(vertices, i);
            const {x,y,z} = point;
            const relief = 1 + 0.09*Math.sin(5*x+2*y)*Math.cos(7*z-y) + 0.045*Math.cos(13*x-8*z);
            vertices.setXYZ(i, x*relief*1.08, y*relief*0.79, z*relief*0.92);
        }
        nucleus.computeVertexNormals();
        const tailMap = new THREE.CanvasTexture(surfaces.tail);
        const ring = new THREE.RingGeometry(1.24, 2.27, 128, 4);
        for (let i = 0; i < ring.attributes.position.count; i++) {
            point.fromBufferAttribute(ring.attributes.position, i);
            ring.attributes.uv.setXY(i, (point.length() - 1.24) / 1.03, 0.5);
        }
        const ringMap = new THREE.CanvasTexture(surfaces.ringMap);
        ringMap.encoding = THREE.sRGBEncoding;
        const ringMaterial = new THREE.MeshBasicMaterial({
            map:ringMap, transparent:true, alphaTest:0.025, side:THREE.DoubleSide, depthWrite:false
        });
        const halo = document.createElement('canvas');
        halo.width = halo.height = 128;
        const glow = halo.getContext('2d');
        const fade = glow.createRadialGradient(64,64,0,64,64,64);
        for (const [r,a] of [[0,1],[0.24,0.69],[0.33,0.24],[0.64,0.047],[1,0]]) {
            fade.addColorStop(r, 'rgba(255,255,255,' + a + ')');
        }
        glow.fillStyle = fade;
        glow.fillRect(0,0,128,128);
        const haloMap = new THREE.CanvasTexture(halo);
        let rendererWidth = 0, rendererHeight = 0;

        function createBody(body) {
            const skin = surfaces.get(surfaces.key(body));
            const map = surfaces.texture(skin);
            const material = body.isStar ? new THREE.MeshBasicMaterial({ map })
                : new THREE.MeshStandardMaterial({
                    map, roughness:skin.name === 'ocean' ? 0.63 : 0.9,
                    emissive:0xffffff, emissiveMap:map, emissiveIntensity:0.15
                });
            const mesh = new THREE.Mesh(body.isComet ? nucleus : sphere,material);
            const pivot = new THREE.Group();
            pivot.add(mesh);
            let aura, tail;
            if (body.isStar || body.isComet) {
                aura = new THREE.Sprite(new THREE.SpriteMaterial({
                    map:haloMap, color:skin.tint, opacity:body.isStar ? 0.6 : 0.42,
                    blending:THREE.AdditiveBlending, depthWrite:false
                }));
                aura.scale.setScalar(body.isStar ? 7.5 : 5.8);
                pivot.add(aura);
            }
            if (body.isComet) {
                tail = new THREE.Sprite(new THREE.SpriteMaterial({
                    map:tailMap, color:body.color, opacity:0.85, blending:THREE.AdditiveBlending, depthWrite:false
                }));
                tail.scale.set(12,3,1);
                tail.center.set(0,0.5);
                pivot.add(tail);
            } else if (body.ringed) {
                const rings = new THREE.Mesh(ring,ringMaterial);
                rings.rotation.x = -Math.PI / 2;
                pivot.rotation.z = skin.name === 'amber' ? -0.32 : 0.41;
                pivot.rotation.x = -0.26;
                pivot.add(rings);
            } else {
                mesh.rotation.x = -0.46;
                mesh.rotation.z = 0.32;
            }
            bodyGroup.add(pivot);

            let trail;
            if (!body.sun) {
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(TRAIL_LIMIT * 3),3));
                geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
                geometry.setDrawRange(0,0);
                trail = new THREE.Line(geometry, new THREE.LineBasicMaterial({
                    color:body.color, transparent:true, opacity:0.58, blending:THREE.AdditiveBlending, depthWrite:false
                }));
                trail.frustumCulled = false;
                bodyGroup.add(trail);
            }
            return {body, mesh, pivot, trail, skin, aura, tail};
        }

        function rebuild(list) {
            for (const object of objects) {
                bodyGroup.remove(object.pivot);
                for (const child of object.pivot.children) {
                    if (child.material !== ringMaterial) child.material.dispose();
                }
                if (object.trail) {
                    bodyGroup.remove(object.trail);
                    object.trail.geometry.dispose();
                    object.trail.material.dispose();
                }
            }
            objects.length = 0;
            for (const body of list) objects.push(createBody(body));
        }

        function resize() {
            const rect = threeCanvas.getBoundingClientRect();
            const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
            if (width === rendererWidth && height === rendererHeight) return;
            rendererWidth = width;
            rendererHeight = height;
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
        }

        function sync(list, sun, radius) {
            if (objects.length !== list.length || objects.some((object,i) => object.body !== list[i])) rebuild(list);
            resize();
            const scale = Math.min(rendererWidth, rendererHeight) / (2 * radius);
            for (const [index, object] of objects.entries()) {
                const {body, pivot, mesh, trail} = object;
                // Positive Y on the flat canvas is towards the observer here.
                pivot.position.set(body.x - sun.x, 0, body.y - sun.y);
                pivot.scale.setScalar(displayRadius(body,scale));
                mesh.rotation.y = -Math.PI*0.6 + simClock * (body.isStar ? 0.06 : 0.2 + index * 0.012);
                if (body.sun && object.skin.name !== surfaces.key(body)) {
                    object.skin = surfaces.get(surfaces.key(body));
                    mesh.material.map = surfaces.texture(object.skin);
                    object.aura.material.color.set(object.skin.tint);
                }
                if (object.tail) {
                    object.tail.material.rotation = Math.atan2(-pivot.position.z*perspectiveTilt, pivot.position.x);
                }
                if (!trail) continue;
                trail.visible = trailsOn && body.trail.length > 1;
                if (!trail.visible) continue;
                const positions = trail.geometry.attributes.position;
                for (let i = 0; i < body.trail.length; i++) {
                    positions.setXYZ(i, body.trail[i].x, 0, body.trail[i].y);
                }
                positions.needsUpdate = true;
                trail.geometry.setDrawRange(0,body.trail.length);
            }
            // Match the flat canvas scale at the centre and keep the sky centred
            // on the observer when zooming or changing the elevation.
            const distance = radius / (Math.tan(camera.fov * Math.PI / 360) * Math.min(1,camera.aspect));
            camera.position.set(0, distance * perspectiveTilt, distance * Math.sqrt(1 - perspectiveTilt ** 2));
            camera.lookAt(0,0,0);
            if (galaxy) galaxy.position.copy(camera.position);
            renderer.render(scene, camera);
        }

        return {
            sync: sync,
            get dataLoaded() { return galaxy?.userData.dataLoaded; },
            resize: resize,
            setVisible: function (visible) { threeCanvas.hidden = !visible; if (visible) resize(); }
        };
    }

    function ensureThreeView() {
        if (!threeCanvas) return Promise.reject(new Error('No 2.5D canvas'));
        if (threeView) return Promise.resolve(threeView);
        if (!threeLoadPromise) {
            threeLoadPromise = Promise.resolve()
                .then(function () { return window.THREE ? null : loadSandboxScript('vendor/three.min.js'); })
                .then(function () { return window.SkyGalaxy ? null : loadSandboxScript('sky-galaxy.js?v=2026122340'); })
                .then(function () { threeView = initThreeView(); return threeView; })
                .catch(function (error) { threeLoadPromise = null; throw error; });
        }
        return threeLoadPromise;
    }

    function updateThreeView() {
        if (!perspectiveMode || !threeView || threeCanvas.hidden) return;
        try {
            threeView.sync(bodies, sunBody(), viewRadius);
        } catch (error) {
            threeView.setVisible(false);
            setStatus('Showing the lightweight tilted view.', '正在使用轻量倾斜视角。');
            draw();
        }
    }

    if (threeCanvas) threeCanvas.addEventListener('webglcontextlost', function (event) {
        event.preventDefault();
        threeCanvas.hidden = true;
        needsFrame = true;
        if (perspectiveMode) setStatus('Graphics interrupted. Showing the lightweight view.', '图形连接中断，已切换到轻量视角。');
    });
    if (threeCanvas) threeCanvas.addEventListener('webglcontextrestored', function () {
        if (perspectiveMode) activateThreePerspective();
    });

    function activateThreePerspective() {
        if (!perspectiveMode || !threeCanvas) return;
        setStatus('Loading the optional 2.5D view…', '正在加载可选的 2.5D 视角……');
        ensureThreeView().then(function (view) {
            if (!perspectiveMode) return;
            view.setVisible(true);
            updateThreeView();
            if (threeCanvas.hidden) return;
            setStatus('2.5D observation enabled. Physics remains in the flat simulation plane.', '已开启 2.5D 观察。物理计算仍在平面模拟中。');
        }).catch(function () {
            if (!perspectiveMode) return;
            if (threeCanvas) threeCanvas.hidden = true;
            showToast('WebGL is unavailable; using the lightweight 2.5D canvas view.', '当前无法使用 WebGL，已使用轻量 2.5D 画布视角。');
            setStatus('2.5D canvas observation enabled. Physics remains in the flat simulation plane.', '已开启 2.5D 画布观察。物理计算仍在平面模拟中。');
        });
    }

    function launch(origin, release, useCircular, ratio = 0, source = 'manual') {
        hideResumePrompt();
        const sun = sunBody();
        const dist = Math.hypot(origin.x - sun.x, origin.y - sun.y);
        if (dist < MIN_SUN_DISTANCE) {
            setStatus('That spot is too close to the Sun. Drag farther out.', '离太阳太近了，请选远一点的位置。');
            return;
        }
        if (planetCount() >= MAX_PLANETS) {
            setStatus(`Limit: ${MAX_PLANETS} orbiting bodies. Choose Empty Sun to clear.`, `最多可放置 ${MAX_PLANETS} 个环绕天体。选择“仅太阳”重新开始。`);
            return;
        }
        const spec = BODY_KINDS[selectedKind] || BODY_KINDS.rocky;
        let vx, vy;
        if (useCircular) {
            const cv = circularVelocityAt(origin);
            vx = cv.vx; vy = cv.vy;
        } else {
            vx = (release.x - origin.x) + sun.vx;
            vy = (release.y - origin.y) + sun.vy;
        }
        const color = spec.color || PALETTE[colorIndex % PALETTE.length];
        const body = {
            x: origin.x, y: origin.y, vx: vx, vy: vy, m: spec.m,
            sun: false, isStar: spec.isStar, ringed: spec.ringed, isComet: spec.isComet,
            color: color, trail: []
        };
        body.radius = radiusForBody(body);
        rememberLaunch(ratio, source);
        bodies.push(body);
        if (quickStart) {
            quickStart = false;
            launchMarker = {body, until:simClock+4};
            practiceControls();
        }
        if (ratio) sendEvent('sandbox_trial_launch', {percent: Math.round(ratio * 100)});
        colorIndex += 1;
        launchedTotal += 1;
        if (homeLaunch) {
            homeLaunch = false;
            sendEvent('sandbox_home_launch');
        }
        if (launchedTotal === 1) {
            window.SiteAnalytics?.trackOnce?.('sandbox-first-launch', 'sandbox_first_launch', {
                body_kind: selectedKind, layout: matchMedia('(max-width:900px)').matches ? 'compact' : 'wide',
                assisted: Boolean(ratio || useCircular)
            });
        }
        updateHud();
        if (launchedTotal === 1 || launchedTotal === 3 || launchedTotal === 10) {
            sendEvent('sandbox_planet_launch', { milestone: launchedTotal, body_kind: selectedKind, active_planets: planetCount() });
        }
        const speed = Math.round(Math.hypot(vx - sun.vx, vy - sun.vy));
        const count = planetCount();
        if (source === 'quick') {
            setStatus(null, null, 'quickResult');
            sendEvent('sandbox_quick_launch');
        } else {
            setStatus(`${spec.label} launched at ${speed} px/s (${count} orbiting).`,
                `已发射${spec.zh}，初速度 ${speed} 像素/秒。现有 ${count} 个环绕天体。`);
        }
        if (ratio && storageAvailable !== false) {
            keepButton.dataset.percent = String(Math.round(ratio * 100));
            keepButton.hidden = false;
        }
        scheduleDraft();
    }

    // Capture the current system as its own named copy. A comparison must
    // never replace the experiment that the user started from.
    keepButton.addEventListener('click', () => {
        const percent = Number(keepButton.dataset.percent);
        const name = kindName(BODY_KINDS[selectedKind]) + ' · ' + percent + '%';
        if (saveCurrentSystem(true, name)) {
            keepButton.hidden = true;
            undoButton.focus({preventScroll:true});
            sendEvent('sandbox_trial_saved', { percent });
        }
    });

    canvas.addEventListener('pointerdown', function (event) {
        if (event.button != null && event.button !== 0) return;
        if (drag || event.isPrimary === false || trial) return;
        hideResumePrompt();
        enterFlatView();
        canvas.setPointerCapture(event.pointerId);
        const point = eventToWorld(event);
        const useCircular = autoOrbit || event.shiftKey;
        drag = { id: event.pointerId, x: point.x, y: point.y, px: point.x, py: point.y, useCircular: useCircular };
        observeLaunch();
    });
    canvas.addEventListener('pointermove', function (event) {
        const point = eventToWorld(event);
        hoverWorld = point;
        if (!drag || drag.id !== event.pointerId) return;
        drag.px = point.x;
        drag.py = point.y;
        observeLaunch();
    });
    canvas.addEventListener('pointerleave', function () { hoverWorld = null; });
    function endDrag(event) {
        if (!drag || drag.id !== event.pointerId) return;
        const origin = { x: drag.x, y: drag.y };
        const release = eventToWorld(event);
        const useCircular = drag.useCircular || (Math.hypot(release.x - origin.x, release.y - origin.y) < 3 && autoOrbit);
        hoverWorld = drag = null;
        lastTime = 0;
        observePreset();
        launch(origin, release, useCircular);
    }
    canvas.addEventListener('pointerup', endDrag);
    function cancelDrag(event) {
        if (!drag || (event?.pointerId != null && drag.id !== event.pointerId)) return;
        const id = drag.id;
        hoverWorld = drag = null;
        if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
        lastTime = 0;
        needsFrame = true;
        observePreset();
    }
    canvas.addEventListener('pointercancel', cancelDrag);
    canvas.addEventListener('lostpointercapture', cancelDrag);
    window.addEventListener('blur', cancelDrag);
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
        cancelDrag();
        finishTrial(true);
        if (comparison) closeComparison(true);
    });
    canvas.addEventListener('wheel', function (event) {
        if (drag || trial) return;
        // Page zoom and normal scrolling remain available at the view limits.
        if (event.ctrlKey || event.metaKey || (event.deltaY>0 ? viewRadius>=760 : viewRadius<=150)) return;
        event.preventDefault();
        const factor = event.deltaY > 0 ? 1.12 : 0.89;
        viewRadius = Math.max(150, Math.min(760, viewRadius * factor));
        scheduleDraft();
    }, { passive: false });

    function updatePauseButton() {
        pauseButton.textContent = running ? copy('Pause', '暂停') : copy('Play', '播放');
        pauseButton.setAttribute('aria-pressed', running ? 'false' : 'true');
    }

    pauseButton.addEventListener('click', function () {
        running = !running;
        updatePauseButton();
        if (running) setStatus('Running.', '正在模拟。');
        else setStatus('Paused. You can still place bodies and inspect predicted paths.', '已暂停。仍可放置天体和预览轨道。');
        scheduleDraft();
    });
    resetButton.addEventListener('click', function () {
        if (initialSnapshot) restoreSystem(initialSnapshot, currentPreset);
        else loadPreset(currentPreset, false);
        scheduleDraft();
    });
    trailsButton.addEventListener('click', function () {
        trailsOn = !trailsOn;
        updateControls();
        if (!trailsOn) bodies.forEach(function (body) { body.trail = []; });
        scheduleDraft();
    });
    if (speedButton) {
        speedButton.addEventListener('click', function () {
            speedIndex = (speedIndex + 1) % SPEEDS.length;
            updateControls();
            scheduleDraft();
        });
    }
    if (assistButton) {
        assistButton.addEventListener('click', function () {
            autoOrbit = !autoOrbit;
            updateControls();
            if (autoOrbit) setStatus('Auto-orbit on. Click to launch at circular speed.', '已开启自动入轨。点选位置，以圆轨道速度发射。');
            else setStatus('Free launch: drag to set speed and direction.', '自由发射：拖动设置初速度和方向。');
            scheduleDraft();
        });
    }
    if (zoomInButton) zoomInButton.addEventListener('click', function () { viewRadius = Math.max(150, viewRadius * 0.82); scheduleDraft(); });
    if (zoomOutButton) zoomOutButton.addEventListener('click', function () { viewRadius = Math.min(760, viewRadius * 1.22); scheduleDraft(); });
    if (tiltSlider) tiltSlider.addEventListener('input', function () {
        perspectiveTilt = safeTilt(tiltSlider.valueAsNumber);
        updateControls();
        if (perspectiveMode) updateThreeView();
        scheduleDraft();
    });

    if (sunMassSlider) {
        sunMassSlider.addEventListener('input', function () {
            if (comparison) closeComparison(false);
            const sun = sunBody();
            keepButton.hidden = true;
            sun.m = sandbox.SUN_MASS * sunMassSlider.valueAsNumber;
            sun.radius = radiusForBody(sun);
            if (trial) setTrial(trial.ratio);
            updateHud();
            scheduleDraft();
        });
        sunMassSlider.addEventListener('change', function () {
            sendEvent('sandbox_sun_mass', { factor: sunFactor() });
            scheduleDraft();
        });
    }

    function encodeSystem() {
        return encode({ bodies, speedIndex, selectedKind, running, trailsOn, autoOrbit, viewRadius });
    }

    function fitImage(target, source, x, y, width, height) {
        const scale = Math.min(width/source.width, height/source.height);
        const w = source.width*scale, h = source.height*scale;
        target.drawImage(source, x+(width-w)/2, y+(height-h)/2, w, h);
    }

    function makeThumbnail() {
        try {
            if (needsFrame || lastMapRevision !== surfaces.revision) renderFrame();
            const thumb = document.createElement('canvas');
            thumb.width = 240;
            thumb.height = 135;
            const thumbCtx = thumb.getContext('2d');
            thumbCtx.fillStyle = '#020308';
            thumbCtx.fillRect(0, 0, thumb.width, thumb.height);
            const source = perspectiveMode && threeView && threeCanvas && !threeCanvas.hidden ? threeCanvas : canvas;
            fitImage(thumbCtx, source, 0, 0, thumb.width, thumb.height);
            return thumb.toDataURL('image/jpeg', 0.58);
        } catch {
            return '';
        }
    }

    function makeSharePreviewCanvas() {
        try {
            if (needsFrame || lastMapRevision !== surfaces.revision) renderFrame();
            const source = perspectiveMode && threeView && threeCanvas && !threeCanvas.hidden ? threeCanvas : canvas;
            const sourceWidth = Math.max(1, Number(source.width) || 1);
            const sourceHeight = Math.max(1, Number(source.height) || 1);
            const preview = document.createElement('canvas');
            const scale = Math.min(1200/sourceWidth, 1080/sourceHeight);
            preview.width = Math.round(sourceWidth * scale);
            preview.height = Math.round(sourceHeight * scale);
            const previewCtx = preview.getContext('2d');
            previewCtx.fillStyle = '#020308';
            previewCtx.fillRect(0, 0, preview.width, preview.height);
            previewCtx.imageSmoothingEnabled = true;
            previewCtx.drawImage(source, 0, 0, sourceWidth, sourceHeight, 0, 0, preview.width, preview.height);
            return preview;
        } catch {
            return null;
        }
    }

    function updateSavePreview(record) {
        if (!saveThumb) return;
        if (record && record.thumbnail) {
            saveThumb.src = record.thumbnail;
            saveThumb.alt = copy(record.name + ' thumbnail', record.name + ' 缩略图');
            saveThumb.hidden = false;
        } else {
            saveThumb.removeAttribute('src');
            saveThumb.alt = '';
            saveThumb.hidden = true;
        }
    }

    function renderSaveList(records) {
        if (!saveList) return;
        const selected = records.find(function (record) { return record.id === selectedSaveId; }) || null;
        if (!selected) selectedSaveId = '';
        saveList.textContent = '';
        const empty = document.createElement('option');
        empty.value = '';
        empty.textContent = records.length ? copy('Select a saved system', '选择已保存的星系') : copy('No saved systems', '暂无保存的星系');
        saveList.appendChild(empty);
        records.forEach(function (record) {
            const option = document.createElement('option');
            option.value = record.id;
            const date = new Date(record.updatedAt);
            const language = SiteLanguage.read();
            const locale = language === 'zh' ? 'zh-CN' : language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : SiteLanguage.tag();
            const dateLabel = Number.isNaN(date.getTime()) ? '' : ' · ' + date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
            option.translate = false;
            option.textContent = record.name + dateLabel;
            saveList.appendChild(option);
        });
        saveList.value = selectedSaveId;
        saveList.disabled = !records.length;
        if (saveNameInput && selected && saveNameInput !== document.activeElement) saveNameInput.value = selected.name;
        updateSavePreview(selected);
        if (saveLoadButton) saveLoadButton.disabled = !selected;
        if (saveDeleteButton) saveDeleteButton.disabled = !selected;
    }

    function clearDraft() {
        clearTimeout(draftTimer);
        if (!draftChanged && currentPreset !== 'draft') return;
        draftChanged = false;
        const store = storage();
        if (!store) return;
        try { store.removeItem(DRAFT_KEY); } catch { /* storage may disappear between calls */ }
    }

    function writeDraft() {
        draftTimer = null;
        if (!draftChanged) return;
        const store = storage();
        if (!store) return;
        try {
            store.setItem(DRAFT_KEY, JSON.stringify({
                version: 1,
                snapshot: encodeSystem(),
                perspectiveMode: perspectiveMode,
                tilt: perspectiveTilt,
                updatedAt: Date.now()
            }));
        } catch {
            storageAvailable = false;
            setSaveNote('The draft could not be saved. Use Share system or export a copy.', '草稿未能保存，请分享星系或导出副本。');
        }
    }

    function scheduleDraft() {
        hideResumePrompt();
        needsFrame = true;
        draftChanged = true;
        clearTimeout(draftTimer);
        draftTimer = setTimeout(writeDraft, 650);
    }

    function readDraft() {
        const store = storage();
        if (!store) return null;
        try {
            const payload = JSON.parse(store.getItem(DRAFT_KEY) || 'null');
            if (!payload || typeof payload.snapshot !== 'string') return null;
            const snapshot = decode(payload.snapshot);
            return snapshot ? { snapshot: snapshot, perspectiveMode: Boolean(payload.perspectiveMode), tilt: safeTilt(payload.tilt), updatedAt: safeDate(payload.updatedAt) } : null;
        } catch {
            return null;
        }
    }

    function renderResumePrompt() {
        if (!resumeButton) return;
        const locale = resumeLocale();
        if (resumeLabel) resumeLabel.textContent = locale.label;
        resumeButton.setAttribute('aria-label', locale.label);
        resumeButton.title = locale.note;
        if (resumePromptRecordId && observation) {
            const minHeight = Math.max(observation.getBoundingClientRect().height,
                parseFloat(getComputedStyle(observation).minHeight) || 0);
            if (minHeight > 0) resumeButton.style.minHeight = minHeight + 'px';
            observation.hidden = true;
        } else if (observation) {
            observation.hidden = false;
            resumeButton.style.removeProperty('min-height');
            observePreset();
        }
        resumeButton.hidden = !resumePromptRecordId;
    }

    function hideResumePrompt() {
        if (!resumePromptRecordId) return;
        resumePromptRecordId = '';
        renderResumePrompt();
    }

    function defaultResumeEntry() {
        const params = new URLSearchParams(window.location.search);
        for (const key of params.keys()) if (key !== 'lang') return false;
        return !window.location.hash && currentPreset === 'demo' && !draftChanged && !trial;
    }

    function loadSaveRecord(record, source) {
        if (!record) return false;
        const snapshot = decode(record.snapshot);
        if (!snapshot) return false;
        selectedSaveId = record.id;
        restoreSystem(snapshot, 'saved', { perspectiveMode: record.viewMode, perspectiveTilt: record.tilt });
        clearDraft();
        showSaveControls();
        showToast(SAVED_LOAD_COPY.success);
        sendEvent('sandbox_saved_load', { source: source || 'manual' });
        return true;
    }

    function loadResumeSystem() {
        const id = resumePromptRecordId;
        if (!id) return;
        // A draft created in another tab is a newer, explicit piece of work;
        // never replace it with the older named record.
        if (readDraft()) {
            hideResumePrompt();
            showToast(SAVED_LOAD_COPY.newerDraft);
            return;
        }
        const record = readSaveRecords().find(function (item) { return item.id === id; });
        hideResumePrompt();
        if (!record) {
            showToast(SAVED_LOAD_COPY.unavailable);
            return;
        }
        if (!loadSaveRecord(record, 'resume')) showToast(SAVED_LOAD_COPY.invalid);
    }

    if (resumeButton) resumeButton.addEventListener('click', loadResumeSystem);

    function restoreSystem(snapshot, source, options) {
        if (!snapshot || !Array.isArray(snapshot.bodies)) return;
        initialSnapshot = snapshot;
        currentPreset = source;
        quickStart = false;
        ({ speedIndex, selectedKind, trailsOn, autoOrbit, viewRadius } = snapshot);
        running = snapshot.running && !reducedMotion.matches;
        if (options && Object.prototype.hasOwnProperty.call(options, 'perspectiveMode')) perspectiveMode = Boolean(options.perspectiveMode);
        if (options && Object.prototype.hasOwnProperty.call(options, 'perspectiveTilt')) perspectiveTilt = safeTilt(options.perspectiveTilt);
        replaceBodies(snapshot.bodies);
        if (perspectiveMode) activateThreePerspective();
        else if (threeView) threeView.setVisible(false);
        const labelEn = source === 'shared' ? 'Shared system' : source === 'draft' ? 'Draft' : source === 'saved' ? 'Saved system' : 'System';
        const labelZh = source === 'shared' ? '分享的星系' : source === 'draft' ? '自动草稿' : source === 'saved' ? '本机存档' : '星系';
        setStatus(labelEn + ' loaded. ' +
            (running ? 'Drag to remix it.' : 'Paused. Press Play to start.'),
            '已载入' + labelZh + '。' +
            (running ? '拖动即可继续创作。' : '当前已暂停，点击播放开始。'));
        updateControls();
    }

    function readSave() {
        return legacySave();
    }

    function showSaveControls(offerResume = false) {
        const records = readSaveRecords();
        // Use the already validated and date-sorted records on initial load.
        if (offerResume && resumeButton && records.length && defaultResumeEntry()) {
            resumePromptRecordId = records[0].id;
            renderResumePrompt();
        }
        renderSaveList(records);
        const legacy = legacySave();
        // Reuse this read on the first visit. Don't parse the saved systems
        // a second time or offer a quick start over a recovery or shared view.
        if (offerResume && !records.length && !legacy && raw === null && currentPreset === 'demo' &&
            !initialSnapshot && !perspectiveMode && !location.hash && params.get('trial') !== '1') {
            quickStart = true;
            practiceControls();
            setStatus(null, null, 'dragHint');
            sendEvent('sandbox_quick_shown');
        }
        if (saveButton) {
            const label = selectedSaveId ? copy('Update system', '更新星系') : copy('Save system', '保存星系');
            saveButton.title = label;
            saveButton.querySelector('span').textContent = label;
        }
        if (loadButton) loadButton.hidden = !legacy;
        if (storageAvailable === false) {
            setSaveNote('Browser storage is unavailable. Use Share system or Export to keep your work.', '浏览器本机存储不可用，请使用“分享星系”或“导出”保留作品。');
        } else if (!records.length && legacy) {
            setSaveNote('Load the older save, then name it and save a copy in My systems.', '可先读取旧版存档，再命名并保存至“我的星系”。');
        } else if (records.length >= MAX_SAVED_SYSTEMS) {
            setSaveNote('Storage is full (12 systems). Update or delete one before saving another.', '已达到 12 个星系的容量上限。请先更新或删除一个存档。');
        } else {
            setSaveNote('Drafts recover automatically on this browser. Named systems stay until you delete them.', '草稿会在此浏览器自动恢复；命名存档会一直保留，直到你删除。');
        }
    }

    function saveCurrentSystem(asNew, suggestedName) {
        hideResumePrompt();
        const records = readSaveRecords();
        const snapshot = encodeSystem();
        const now = Date.now();
        let index = asNew ? -1 : records.findIndex(function (record) { return record.id === selectedSaveId; });
        if (index < 0 && records.length >= MAX_SAVED_SYSTEMS) {
            showToast('Storage is full. Delete a system before saving another.', '存档数量已满，请先删除一个星系。');
            setSaveNote('Storage is full (12 systems). Delete one before saving another.', '已达到 12 个星系的容量上限，请先删除一个存档。');
            return false;
        }
        const previous = index >= 0 ? records[index] : null;
        if (previous && !window.confirm(copy('Update “' + previous.name + '” with the current system?', '确定用当前星系更新“' + previous.name + '”吗？'))) return false;
        const record = {
            id: previous ? previous.id : uid(),
            name: cleanSaveName(suggestedName || (saveNameInput && saveNameInput.value)),
            createdAt: previous ? previous.createdAt : now,
            updatedAt: now,
            snapshot: snapshot,
            viewMode: perspectiveMode,
            tilt: perspectiveTilt,
            thumbnail: makeThumbnail()
        };
        if (index >= 0) records[index] = record;
        else records.unshift(record);
        if (!writeSaveRecords(records)) {
            showToast('Browser storage is unavailable. Use Share system or Export.', '浏览器本机存储不可用，请使用“分享星系”或“导出”。');
            showSaveControls();
            return false;
        }
        // Old single saves remain independently readable and are never overwritten.
        selectedSaveId = record.id;
        clearDraft();
        renderSaveList(records);
        showSaveControls();
        showToast(previous ? 'Star system updated.' : 'New star system saved.', previous ? '星系存档已更新。' : '已新建星系存档。');
        sendEvent('sandbox_save_success',{created:Boolean(!previous)});
        window.OrbitProgress?.record?.('sandbox', 'save');
        return true;
    }

    function loadSelectedSystem() {
        hideResumePrompt();
        const records = readSaveRecords();
        const record = records.find(function (item) { return item.id === selectedSaveId; });
        if (record && loadSaveRecord(record, 'manual')) return;
        showToast(record ? SAVED_LOAD_COPY.invalid : SAVED_LOAD_COPY.missing);
    }

    function loadLegacySystem() {
        hideResumePrompt();
        const legacy = readSave();
        if (legacy) {
            selectedSaveId = '';
            showSaveControls();
            restoreSystem(legacy, 'saved', { perspectiveMode:false, perspectiveTilt:DEFAULT_PERSPECTIVE_TILT });
            scheduleDraft();
            showToast('Older local save loaded.', '已载入旧版本本机存档。');
        } else showToast('Local save unavailable.', '无法读取本机存档。');
    }

    function deleteSelectedSystem() {
        hideResumePrompt();
        const records = readSaveRecords();
        const record = records.find(function (item) { return item.id === selectedSaveId; });
        if (!record) return;
        if (!window.confirm(copy('Delete “' + record.name + '”? This cannot be undone.', '确定删除“' + record.name + '”吗？删除后无法恢复。'))) return;
        const next = records.filter(function (item) { return item.id !== record.id; });
        if (!writeSaveRecords(next)) {
            showToast('Could not update browser storage.', '无法更新浏览器存储。');
            return;
        }
        selectedSaveId = '';
        updateSavePreview(null);
        renderSaveList(next);
        showSaveControls();
        showToast('System deleted.', '星系存档已删除。');
    }

    function exportSystems() {
        const records = readSaveRecords();
        if (!records.length || !storageAvailable) {
            const legacy = readSave();
            const now = Date.now();
            // Include the current creation when saves are blocked. Old plain-text
            // slots have no colour fields, so normalise them just as Load does.
            if (legacy && !records.length) records.push({
                id: uid(), name: copy('Recovered local save', '恢复的本机存档'), createdAt: now, updatedAt: now,
                snapshot: encode({ ...legacy, bodies: decorate(legacy.bodies) }),
                viewMode: false, tilt: DEFAULT_PERSPECTIVE_TILT, thumbnail: ''
            });
            const current = encodeSystem();
            if (!records.some(record => record.snapshot === current)) records.unshift({
                id: uid(), name: cleanSaveName(saveNameInput?.value || copy('Current unsaved system','当前未保存的星系')),
                createdAt: now, updatedAt: now, snapshot: current,
                viewMode: perspectiveMode, tilt: perspectiveTilt, thumbnail: makeThumbnail()
            });
        }
        try {
            const packageFile = saves => new Blob([JSON.stringify({
                format: 'mzu-gravity-systems', version: 1, exportedAt: new Date().toISOString(), saves
            })], { type: 'application/json' });
            let blob = packageFile(records);
            // A backup must fit the same size limit as its importer.
            if (blob.size > MAX_IMPORT_BYTES) blob = packageFile(records.map(r => ({ ...r, thumbnail:'' })));
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'gravity-sandbox-systems.json';
            link.click();
            setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            showToast('Systems exported.', '星系存档已导出。');
        } catch {
            showToast('Could not export systems in this browser.', '当前浏览器无法导出星系存档。');
        }
    }

    async function importSystems(file) {
        if (!file) return;
        hideResumePrompt();
        try {
            if (file.size > MAX_IMPORT_BYTES) throw new Error('large');
            const text = typeof file.text === 'function' ? await file.text() : await new Promise(function (resolve, reject) {
                const reader = new FileReader();
                reader.onload = function () { resolve(reader.result); };
                reader.onerror = reject;
                reader.readAsText(file);
            });
            const parsed = JSON.parse(text);
            const incoming = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.saves) ? parsed.saves : parsed && parsed.snapshot ? [parsed] : [];
            const imported = incoming.map(validRecord).filter(Boolean);
            if (!imported.length) throw new Error('invalid');
            const merged = readSaveRecords();
            const occupied = new Set(merged.map(function (record) { return record.id; }));
            const accepted = [];
            imported.forEach(function (record) {
                if (merged.length + accepted.length >= MAX_SAVED_SYSTEMS) return;
                // Import is additive: never replace a named local system just
                // because an exported record happens to have the same id.
                while (occupied.has(record.id)) record.id = uid();
                occupied.add(record.id);
                accepted.push(record);
            });
            if (!accepted.length) {
                setSaveNote('Storage is full (12 systems). Delete one before importing.', '已达到 12 个星系的容量上限，请先删除一个存档再导入。');
                showToast('No systems imported: storage is full.', '未导入存档：存储容量已满。');
                return;
            }
            merged.push(...accepted);
            merged.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
            if (!writeSaveRecords(merged)) {
                showSaveControls();
                showToast('Import failed. Check browser storage space and permissions.', '导入失败，请检查浏览器存储空间和权限。');
                return;
            }
            selectedSaveId = accepted[0].id;
            renderSaveList(merged);
            showSaveControls();
            const skipped = imported.length - accepted.length;
            showToast(accepted.length + ' system' + (accepted.length === 1 ? '' : 's') + ' imported.' + (skipped ? ' ' + skipped + ' skipped at the storage limit.' : ''), '已导入 ' + accepted.length + ' 个星系存档。' + (skipped ? '因容量限制跳过 ' + skipped + ' 个。' : ''));
        } catch (error) {
            showToast(error && error.message === 'large' ? 'Import file is too large (2 MB max).' : 'Import failed. Choose a valid Gravity Sandbox JSON file.', error && error.message === 'large' ? '导入文件过大（最大 2 MB）。' : '导入失败，请选择有效的引力沙盒 JSON 文件。');
        } finally {
            if (saveFileInput) saveFileInput.value = '';
        }
    }

    if (saveButton) saveButton.addEventListener('click', function () { saveCurrentSystem(false); });
    if (saveNewButton) saveNewButton.addEventListener('click', function () {
        if (saveNameInput && !saveNameInput.value.trim()) saveNameInput.value = defaultSaveName();
        saveCurrentSystem(true);
    });
    if (saveList) saveList.addEventListener('change', function () {
        hideResumePrompt();
        selectedSaveId = saveList.value;
        const record = readSaveRecords().find(function (item) { return item.id === selectedSaveId; });
        if (saveNameInput && record) saveNameInput.value = record.name;
        updateSavePreview(record);
        showSaveControls();
    });
    if (saveLoadButton) saveLoadButton.addEventListener('click', loadSelectedSystem);
    if (saveDeleteButton) saveDeleteButton.addEventListener('click', deleteSelectedSystem);
    if (saveExportButton) saveExportButton.addEventListener('click', exportSystems);
    if (saveImportButton && saveFileInput) saveImportButton.addEventListener('click', function () { saveFileInput.click(); });
    if (saveFileInput) saveFileInput.addEventListener('change', function () { importSystems(saveFileInput.files && saveFileInput.files[0]); });
    if (loadButton) loadButton.addEventListener('click', loadLegacySystem);

    if (viewButton) viewButton.addEventListener('click', function () {
        if (drag || trial) return;
        hideResumePrompt();
        perspectiveMode = !perspectiveMode;
        updateControls();
        setStatus(perspectiveMode ? '2.5D observation enabled. Physics remains in the flat simulation plane.' : 'Flat 2D observation restored.',
            perspectiveMode ? '已开启 2.5D 观察。物理计算仍在平面模拟中。' : '已恢复平面二维观察。');
        if (perspectiveMode) activateThreePerspective();
        else if (threeView) threeView.setVisible(false);
        scheduleDraft();
    });

    function shareURL(name, snapshotValue) {
        const url = new URL(window.location.pathname, window.location.href);
        url.searchParams.set('sys', snapshotValue || encodeSystem());
        const view = snapshotValue && cardView;
        if (view ? view.perspective : perspectiveMode) {
            url.searchParams.set('view', '25');
            url.searchParams.set('tilt', String(view ? view.tilt : perspectiveTilt));
        }
        const title = String(name || '').trim().slice(0, 48);
        // Keep the system payload in the query for compatibility, but put the
        // human title in the fragment so it is never sent to the server.
        url.hash = title ? new URLSearchParams({name:title}).toString() : '';
        return url.toString();
    }

    function currentCreationName() {
        const name = String(shareCardTitle?.value || saveNameInput?.value || '')
            .replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 48);
        return name || shareCardLocale().fallback;
    }

    function enteredCreationName() {
        return String(shareCardTitle?.value || saveNameInput?.value || '').trim().slice(0, 48);
    }

    function sharedText(name) {
        const language = SiteLanguage.read();
        if (!name) return copy('Viewing a shared star system · Drag to remix', '正在查看分享的星系 · 拖动即可继续创作');
        if (language === 'zh') return '正在查看“' + name + '” · 拖动即可继续创作';
        if (language === 'vi') return 'Đang xem “' + name + '” · Kéo để tạo phiên bản mới';
        if (language === 'fr') return 'Vue de « ' + name + ' » · Faites glisser pour modifier';
        if (language === 'pt') return 'Vendo “' + name + '” · arraste para remixar';
        if (language === 'es') return 'Viendo “' + name + '” · arrastra para remezclar';
        return 'Viewing “' + name + '” · Drag to remix';
    }

    function updateSharedLabel(name) {
        // The shared title is user-authored and intentionally bypasses the
        // phrase translator. It is still safe because textContent is used.
        if (sharedLabel) sharedLabel.textContent = sharedText(String(name || '').trim().slice(0, 48));
        if (sharedBanner && sharedBannerDismissed) sharedBanner.hidden = true;
    }

    function updateShareCardSummary() {
        if (!shareCardSummary) return;
        const locale = shareCardLocale();
        const count = cardView?.count ?? bodies.length;
        const unit = count === 1 ? locale.body : locale.bodies;
        const view = (cardView?.perspective ?? perspectiveMode) ? locale.view25 : locale.view2d;
        shareCardSummary.textContent = count + ' ' + unit + ' · ' + view;
    }

    function openShareCard() {
        if (!shareCard) return;
        hideResumePrompt();
        window.SiteAnalytics?.trackOnce?.('sandbox-card-open','sandbox_share_card_open');
        const name = currentCreationName();
        shareCardSnapshot = encodeSystem();
        cardView = { count:bodies.length, perspective:perspectiveMode, tilt:perspectiveTilt };
        shareCardPreviewCanvas = makeSharePreviewCanvas();
        if (shareCardTitle) shareCardTitle.value = name;
        if (shareCardPreview) {
            shareCardPreview.src = shareCardPreviewCanvas ? shareCardPreviewCanvas.toDataURL('image/png') : makeThumbnail();
            shareCardPreview.alt = copy('Preview of “' + name + '”', '“' + name + '”的预览图');
        }
        updateShareCardSummary();
        if (shareCardURL) shareCardURL.value = shareURL(name, shareCardSnapshot);
        if (shareCardNote) shareCardNote.textContent = shareCardLocale().note;
        shareCard.hidden = false;
        shareCard.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
        shareCardTitle?.focus({ preventScroll: true });
    }

    function closeShareCard() {
        if (shareCard) shareCard.hidden = true;
    }

    async function copyShareCardLink() {
        if (!shareCardURL) return;
        const href = shareCardURL.value || shareURL(currentCreationName(), shareCardSnapshot || encodeSystem());
        try {
            await navigator.clipboard.writeText(href);
            if (shareCardNote) shareCardNote.textContent = shareCardLocale().copied;
            showToast('Shareable star-system link copied!', '已复制星系分享链接。');
            window.OrbitProgress?.record?.('sandbox', 'share');
            sendEvent('sandbox_share_card_success',{method:'copy'});
        } catch {
            shareCardURL.value = href;
            shareCardURL.focus();
            shareCardURL.select();
            if (shareCardNote) shareCardNote.textContent = copy('Select the link above to copy it.', '请选中上方链接进行复制。');
        }
    }

    function drawWrappedText(context, value, x, y, maxWidth, lineHeight, maxLines) {
        const chars = Array.from(String(value || ''));
        const lines = [];
        let line = '';
        chars.forEach(function (char) {
            const next = line + char;
            if (line && context.measureText(next).width > maxWidth) {
                lines.push(line);
                line = char;
            } else {
                line = next;
            }
        });
        if (line || !lines.length) lines.push(line);
        if (lines.length > maxLines) {
            lines.length = maxLines;
            let last = lines[maxLines - 1];
            while (last && context.measureText(last + '…').width > maxWidth) last = Array.from(last).slice(0, -1).join('');
            lines[maxLines - 1] = last + '…';
        }
        lines.forEach(function (text, index) { context.fillText(text, x, y + index * lineHeight); });
        return lines.length;
    }

    function downloadShareCard() {
        try {
            const name = currentCreationName();
            const image = shareCardPreviewCanvas || makeSharePreviewCanvas();
            const card = document.createElement('canvas');
            card.width = 1200;
            card.height = 675;
            const c = card.getContext('2d');
            const gradient = c.createLinearGradient(0, 0, card.width, card.height);
            gradient.addColorStop(0, '#101a32');
            gradient.addColorStop(1, '#020308');
            c.fillStyle = gradient;
            c.fillRect(0, 0, card.width, card.height);
            // Keep the source aspect ratio. A phone's square orbit must stay circular on a wide card.
            c.fillStyle = '#020308';
            c.fillRect(0,0,678,675);
            if (image) fitImage(c,image,0,0,678,675);
            c.strokeStyle = '#e5c89030';
            c.lineWidth = 2;
            for (const r of [142,194,248]) {
                c.beginPath();
                c.ellipse(1180,0,r*1.6,r,-.38,0,Math.PI*2);
                c.stroke();
            }
            c.fillStyle = '#ffca79';
            c.font = '600 20px system-ui, sans-serif';
            c.fillText(shareCardLocale().brand, 724, 112, 438);
            c.fillStyle = '#fff0d6';
            c.font = '700 43px system-ui, sans-serif';
            const lines = drawWrappedText(c, name, 724, 204, 432, 54, 3);
            c.fillStyle = '#b7d8ff';
            c.font = '500 24px system-ui, sans-serif';
            c.fillText(shareCardSummary.textContent, 724, 210+lines*54, 430);
            c.fillStyle = '#d2dceb';
            c.font = '400 21px system-ui, sans-serif';
            drawWrappedText(c, shareCardLocale().remix, 724, 478, 419, 32, 2);
            c.fillStyle = '#ffca79';
            c.font = '600 23px system-ui, sans-serif';
            c.fillText('3dsolarsystem.net', 724, 596);
            const link = document.createElement('a');
            link.href = card.toDataURL('image/png');
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'star-system';
            link.download = 'mzu-gravity-' + slug + '.png';
            link.click();
            if (shareCardNote) shareCardNote.textContent = shareCardLocale().downloaded;
        } catch {
            if (shareCardNote) shareCardNote.textContent = copy('Could not create the card in this browser.', '当前浏览器无法制作分享卡片。');
        }
    }

    function remixSharedSystem() {
        hideResumePrompt();
        sharedBannerDismissed = true;
        if (sharedBanner) sharedBanner.hidden = true;
        canvas.focus({ preventScroll: true });
        setStatus('You are editing a shared copy. Your local draft stays separate.', '你正在编辑分享副本，本机草稿保持不变。');
        window.SiteAnalytics?.trackOnce?.('sandbox-remix','sandbox_shared_remix');
    }

    async function shareSystem() {
        hideResumePrompt();
        const name = enteredCreationName();
        const href = shareURL(name);
        linkField.hidden = true;
        let method = '';
        if (navigator.share) {
            try {
                await navigator.share({
                    title: copy('My Gravity Sandbox Star System', '我的引力沙盒星系'),
                    text: copy('Watch or remix the system I built in Gravity Sandbox!', '来看看我在引力沙盒里搭建的星系，你也可以继续创作！'),
                    url: href
                });
                method = 'native';
            } catch (error) {
                if (error.name === 'AbortError') return;
            }
        }
        if (!method) {
            try {
                await navigator.clipboard.writeText(href);
                method = 'clipboard';
            } catch {
                linkInput.value = href;
                linkField.hidden = false;
                linkInput.focus();
                linkInput.select();
                setStatus('Select and copy the link above to share this snapshot.', '选中并复制上方链接，分享当前星系。');
                return;
            }
        }
        if (method === 'native') showToast('Share sheet opened.', '已打开分享菜单。');
        else showToast('Shareable star-system link copied!', '已复制星系分享链接。');
        sendEvent('sandbox_share', { method, body_count: bodies.length, sun_mass: sunFactor() });
        window.OrbitProgress?.record?.('sandbox', 'share');
    }

    function saveSandboxImage() {
        hideResumePrompt();
        try {
            renderFrame();
            const link = document.createElement('a');
            link.href = perspectiveMode && threeView && threeCanvas && !threeCanvas.hidden
                ? threeCanvas.toDataURL('image/png') : canvas.toDataURL('image/png');
            link.download = 'mzu-gravity-sandbox.png';
            link.click();
            showToast('Star system PNG saved.', '已保存星系 PNG 图片。');
            sendEvent('sandbox_snapshot', { body_count: bodies.length });
        } catch (err) {
            showToast('Could not save image in this browser.', '当前浏览器无法保存图片。');
        }
    }

    if (shareButton) shareButton.addEventListener('click', shareSystem);
    if (shareCardOpen) shareCardOpen.addEventListener('click', openShareCard);
    if (shareCardClose) shareCardClose.addEventListener('click', closeShareCard);
    if (shareCardCopy) shareCardCopy.addEventListener('click', copyShareCardLink);
    if (shareCardDownload) shareCardDownload.addEventListener('click', downloadShareCard);
    if (shareCardRemix) shareCardRemix.addEventListener('click', remixSharedSystem);
    if (sharedRemixButton) sharedRemixButton.addEventListener('click', remixSharedSystem);
    if (shareCardTitle) shareCardTitle.addEventListener('input', function () {
        if (!shareCard?.hidden) {
            const name = currentCreationName();
            if (shareCardURL) shareCardURL.value = shareURL(name, shareCardSnapshot || encodeSystem());
            if (shareCardSummary) shareCardSummary.dataset.name = name;
        }
    });
    if (snapshotButton) snapshotButton.addEventListener('click', saveSandboxImage);

    document.querySelectorAll('[data-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const p = btn.getAttribute('data-preset');
            loadPreset(p, true);
            sendEvent('sandbox_preset', { preset: p });
            scheduleDraft();
        });
    });
    document.querySelectorAll('[data-body-kind]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            hideResumePrompt();
            if (comparison) closeComparison(false);
            keepButton.hidden = true;
            selectedKind = btn.getAttribute('data-body-kind') || 'rocky';
            if (trial) setTrial(trial.ratio);
            updateControls();
            scheduleDraft();
        });
    });

    function renderFrame() {
        needsFrame = false;
        if (perspectiveMode && threeView && !threeCanvas.hidden) updateThreeView();
        else draw();
        if (lastMapRevision !== surfaces.revision) renderPalette();
        lastMapRevision = surfaces.revision;
        lastGalaxyState = threeView?.dataLoaded;
    }

    const runtimeFlat = window.SiteAnalytics?.monitor?.('sandbox_2d');
    const runtimeTilt = window.SiteAnalytics?.monitor?.('sandbox_3d');
    let measuredView;
    function frame(now) {
        if (!lastTime) lastTime = now;
        const elapsed = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const advancing = running && !drag && !trial;
        if (advancing) {
            simClock += elapsed;
            accumulator += elapsed * SPEEDS[speedIndex];
            let steps = 0;
            while (accumulator >= sandbox.DT && steps < 14) {
                sandbox.step(bodies, sandbox.DT);
                accumulator -= sandbox.DT;
                steps += 1;
                trailTick += 1;
                if (trailTick % 3 === 0) recordTrails();
            }
        }
        if (comparison && comparison.playing && !drag && !trial) {
            comparison.replayTime = Math.min(comparison.duration, comparison.replayTime + elapsed * SPEEDS[speedIndex]);
            const readoutTick = Math.floor(comparison.replayTime * 10);
            if (readoutTick !== comparison.lastReadout) {
                comparison.lastReadout = readoutTick;
                updateComparisonReadout();
            }
            if (comparison.replayTime >= comparison.duration - .001) {
                comparison.replayTime = comparison.duration;
                comparison.playing = false;
                comparisonControls();
            }
            needsFrame = true;
        }
        // A paused canvas can reuse its pixels until input, a resize or a
        // texture upload changes the image. Keep the integration clock fresh.
        if (advancing || needsFrame || lastMapRevision !== surfaces.revision || lastGalaxyState !== threeView?.dataLoaded) {
            renderFrame();
            if (homeArrival) {
                homeArrival = false;
                sendEvent('sandbox_home_ready');
            }
        }
        if (runtimeFlat || runtimeTilt) {
            const view = advancing ? (perspectiveMode && threeView && !threeCanvas.hidden ? runtimeTilt : runtimeFlat) : null;
            if (measuredView !== view) {
                measuredView?.pause();
                measuredView = view;
            }
            measuredView?.frame(now);
        }
        window.requestAnimationFrame(frame);
    }

    for (const event of ['pointerdown','pointermove','pointerleave','pointerup','pointercancel']) {
        canvas.addEventListener(event, () => { needsFrame = true; });
    }
    const library = document.getElementById('sandbox-saves');
    document.querySelector('.sandbox-library').addEventListener('click', () => {
        library.open = true;
    });
    // Layout changes (including translated text) can resize a paused scene.
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('pagehide', writeDraft);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { cancelDrag(); writeDraft(); }
    });
    resize();
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('sys');
    const snapshot = decode(raw);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    // New links keep the title in the fragment; ?name remains a read-only
    // fallback for links created before named sharing moved out of the query.
    const sharedName = String(hashParams.get('name') || params.get('name') || '').trim().slice(0, 48);
    perspectiveMode = params.get('view') === '25';
    perspectiveTilt = safeTilt(params.get('tilt'));
    if (snapshot) {
        restoreSystem(snapshot, 'shared', { perspectiveMode: perspectiveMode, perspectiveTilt: perspectiveTilt });
        updateSharedLabel(sharedName);
        window.SiteAnalytics?.trackOnce?.('sandbox-shared-view','sandbox_shared_view',
            {has_title:Boolean(sharedName)});
    }
    else if (raw === null) {
        const draft = readDraft();
        if (draft) {
            restoreSystem(draft.snapshot, 'draft', { perspectiveMode: draft.perspectiveMode, perspectiveTilt: draft.tilt });
            showToast('Your unfinished draft was recovered.', '已自动恢复上次未完成的草稿。');
        } else {
            loadPreset('demo', false);
        }
    } else {
        loadPreset('demo', false);
        setStatus('Incomplete or invalid system link. Showing the starter system instead.', '星系链接不完整或无效，已显示入门星系。');
    }
    showSaveControls(true);
    // Leave the current system and draft intact. A shared system takes priority.
    if (params.get('trial') === '1' && raw === null && !location.hash) showLaunchTrial(true);
    if(location.hash==='#sandbox-saves') document.getElementById('sandbox-saves').open=true;
    // Entering the sandbox is the start of the save mission; saving itself is
    // recorded only after the browser accepted the named system.
    window.OrbitProgress?.start?.('sandbox', 'save');
    if (!snapshot && !initialSnapshot && perspectiveMode) activateThreePerspective();
    SiteLanguage.bind('lang-toggle', () => {
        document.title = copy(pageTitle, '引力沙盒 | 三维太阳系');
        if (toastCopy) toastEl.textContent = toastText();
        status.textContent = statusCopy.key ? practiceText(statusCopy.key) : copy(...statusCopy);
        updateControls();
        showSaveControls();
        if (currentPreset === 'shared') updateSharedLabel(sharedName);
        if (shareCard && !shareCard.hidden) {
            updateShareCardSummary();
            if (shareCardNote) shareCardNote.textContent = shareCardLocale().note;
        }
        renderResumePrompt();
        resize();
    });
    if (snapshot && sharedName) window.setTimeout(() => updateSharedLabel(sharedName), 0);
    window.requestAnimationFrame(frame);
}());
