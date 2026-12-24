(function (root) {
    'use strict';

    const expeditions = Object.freeze([
        { key: 'mzu-moon-discoveries-v1', href: 'moon.html', slug: 'moon', en: 'Moon', zh: '月球', pt: 'Lua', es: 'Luna', taglineEn: 'Walk the near side under a black sky.', taglineZh: '在黑色天空下漫步月球正面。', taglinePt: 'Caminhe pelo lado visível sob um céu negro.', taglineEs: 'Camina por la cara visible bajo un cielo negro.', icon: '☾', color: '#d4d1c8', palette: ['#07090d', '#1b2430', '#d4d1c8', '#f1e9d5'] },
        { key: 'mzu-mars-discoveries-v1', href: 'mars-expedition.html', slug: 'mars', en: 'Mars', zh: '火星', pt: 'Marte', es: 'Marte', taglineEn: 'Follow dust, strata, and a red horizon.', taglineZh: '循着尘埃、地层和红色地平线前进。', taglinePt: 'Siga a poeira, as camadas e o horizonte vermelho.', taglineEs: 'Sigue el polvo, los estratos y el horizonte rojo.', icon: '◉', color: '#d7835e', palette: ['#1a0e12', '#5d2020', '#c7654b', '#f4bf92'] },
        { key: 'mzu-venus-discoveries-v1', href: 'venus-expedition.html', slug: 'venus', en: 'Venus', zh: '金星', pt: 'Vênus', es: 'Venus', taglineEn: 'Look through a warm, imagined cloud deck.', taglineZh: '穿过浓厚的云层，走上灼热的地表。', taglinePt: 'Olhe através de um manto de nuvens quentes.', taglineEs: 'Mira a través de un manto de nubes cálidas.', icon: '◌', color: '#e2a356', palette: ['#191108', '#6c3a1e', '#dd9344', '#ffe2a4'] },
        { key: 'mzu-mercury-discoveries-v1', href: 'mercury-expedition.html', slug: 'mercury', en: 'Mercury', zh: '水星', pt: 'Mercúrio', es: 'Mercurio', taglineEn: 'Trace long shadows across a cratered world.', taglineZh: '在布满陨石坑的世界追踪漫长阴影。', taglinePt: 'Siga sombras longas por um mundo cheio de crateras.', taglineEs: 'Sigue sombras largas por un mundo lleno de cráteres.', icon: '○', color: '#b6b2a8', palette: ['#0d1117', '#33404b', '#a7a9a6', '#e9e3d1'] },
        { key: 'mzu-jupiter-descent-v1', href: 'jupiter-expedition.html', slug: 'jupiter', en: 'Jupiter', zh: '木星', pt: 'Júpiter', es: 'Júpiter', taglineEn: 'Descend into a storm of layered cloud.', taglineZh: '下降至层叠云海与风暴之中。', taglinePt: 'Desça por uma tempestade de nuvens em camadas.', taglineEs: 'Desciende por una tormenta de nubes superpuestas.', icon: '≋', color: '#e5b37a', palette: ['#101018', '#5b392c', '#ca865b', '#ffe2b4'] },
        { key: 'mzu-saturn-rings-v1', href: 'saturn-expedition.html', slug: 'saturn', en: 'Saturn', zh: '土星', pt: 'Saturno', es: 'Saturno', taglineEn: 'Drift beside the rings and their quiet ice.', taglineZh: '漂浮在环带与安静的冰屑旁。', taglinePt: 'Flutue ao lado dos anéis e de seu gelo silencioso.', taglineEs: 'Flota junto a los anillos y su hielo silencioso.', icon: '◯', color: '#ead39c', palette: ['#101018', '#4a3b2a', '#c8a66f', '#fff1c8'] },
        { key: 'mzu-uranus-rings-v1', href: 'uranus-expedition.html', slug: 'uranus', en: 'Uranus', zh: '天王星', pt: 'Urano', es: 'Urano', taglineEn: 'Meet a pale world tilted on its side.', taglineZh: '探访一颗侧躺着自转的淡蓝色行星。', taglinePt: 'Conheça um mundo pálido inclinado de lado.', taglineEs: 'Conoce un mundo pálido inclinado de lado.', icon: '◍', color: '#8dd2d2', palette: ['#08171d', '#17414b', '#7fc7c6', '#d6ffff'] },
        { key: 'mzu-neptune-storm-v1', href: 'neptune-expedition.html', slug: 'neptune', en: 'Neptune', zh: '海王星', pt: 'Netuno', es: 'Neptuno', taglineEn: 'Fly into a blue atmosphere in motion.', taglineZh: '飞入流动的蓝色大气层。', taglinePt: 'Voe por uma atmosfera azul em movimento.', taglineEs: 'Vuela por una atmósfera azul en movimiento.', icon: '●', color: '#759bf1', palette: ['#080d23', '#17296e', '#4266d2', '#b4d7ff'] }
    ]);
    const LANDMARKS_PER_WORLD = 5;
    const TOTAL_LANDMARKS = expeditions.length * LANDMARKS_PER_WORLD;
    const LAST_EXPEDITION_KEY = 'mzu-last-expedition-v1';
    const copy = {
        en: {
            title: 'Space Passport — 3D Solar System',
            logged: 'Discoveries logged',
            completed: 'Worlds completed',
            status: 'Passport status',
            everyWorld: 'Every world has five landmarks',
            keepExploring: 'Keep exploring',
            ready: 'Ready to launch',
            progress: '{count} / 8 complete',
            allComplete: 'All worlds complete',
            localSaved: 'Saved on this device',
            storageBlocked: 'Local storage is unavailable',
            continueJourney: 'Continue your journey',
            nextTransmission: 'NEXT TRANSMISSION',
            firstCopy: 'Your log is waiting for its first signal. Start with the Moon, then return here to collect your trail.',
            continueCopy: '{world} is waiting for you. You have {count} of 5 discoveries logged here.',
            completeCopy: '{world} is complete. Revisit the landscape, or choose another world from the archive.',
            startWith: 'Start with the Moon',
            continueWith: 'Continue on {world}',
            revisit: 'Revisit {world}',
            openWorld: 'Open expedition',
            makePostcard: 'Make postcard',
            lockedPostcard: '5 discoveries to unlock',
            loggedInWorld: '{count} / 5 discoveries',
            completedBadge: 'COMPLETE',
            postcardUnlocked: '{world} is complete. Your commemorative postcard is ready.',
            postcardLocked: 'Complete {remaining} more {landmarkWord} in {world} to unlock this postcard.',
            landmarkSingular: 'discovery',
            landmarkPlural: 'discoveries',
            download: 'Download PNG',
            share: 'Share postcard',
            copied: 'Passport link copied. Your local progress stays on this device.',
            copyFailed: 'Copy is unavailable here. You can still download or share the postcard image.',
            shared: 'Postcard shared.',
            sharedLink: 'Postcard link shared. Use Download PNG to keep the image.',
            invitation: 'Explore {world} and collect a postcard.',
            shareFallback: 'File sharing is not available here, so the postcard was downloaded instead.',
            shareCancelled: 'Sharing was cancelled.',
            postcardDiscoveries: '{count} / 5 DISCOVERIES',
            postcardComplete: 'EXPEDITION COMPLETE',
            postcardInProgress: 'FIELD NOTE IN PROGRESS',
            postcardDate: 'PRINTED {date}',
            canvasLabel: 'Commemorative {world} expedition postcard'
        },
        zh: {
            title: '太空探索护照 — 3D 太阳系',
            logged: '已记录发现',
            completed: '已完成世界',
            status: '护照状态',
            everyWorld: '每个世界都有 5 个地标',
            keepExploring: '继续探索',
            ready: '准备出发',
            progress: '已完成 {count} / 8',
            allComplete: '全部世界完成',
            localSaved: '保存在此设备',
            storageBlocked: '本地存储不可用',
            continueJourney: '继续你的旅程',
            nextTransmission: '下一条探索指令',
            firstCopy: '你的探索记录正等待第一条信号。从月球出发，然后回到这里收集足迹。',
            continueCopy: '{world}正在等你回来。这里已经记录了 {count} / 5 个发现。',
            completeCopy: '{world}已经完成。你可以重访这片风景，也可以从档案中选择另一个世界。',
            startWith: '从月球出发',
            continueWith: '继续探索{world}',
            revisit: '重访{world}',
            openWorld: '进入探索',
            makePostcard: '制作明信片',
            lockedPostcard: '完成 5 个发现后解锁',
            loggedInWorld: '{count} / 5 个发现',
            completedBadge: '已完成',
            postcardUnlocked: '{world}已经完成，你的纪念明信片可以导出了。',
            postcardLocked: '在{world}再完成 {remaining} 个发现即可解锁这张明信片。',
            landmarkSingular: '个发现',
            landmarkPlural: '个发现',
            download: '下载 PNG',
            share: '分享明信片',
            copied: '护照链接已复制。本地进度仍保存在此设备。',
            copyFailed: '当前环境无法复制链接，但仍可以下载或分享明信片图片。',
            shared: '明信片已分享。',
            sharedLink: '已分享明信片页面链接。下载 PNG 即可保留图片。',
            invitation: '来探索{world}，收集纪念明信片。',
            shareFallback: '当前环境不支持文件分享，已改为下载明信片。',
            shareCancelled: '已取消分享。',
            postcardDiscoveries: '{count} / 5 个发现',
            postcardComplete: '探索已完成',
            postcardInProgress: '探索进行中',
            postcardDate: '{date} 制作',
            canvasLabel: '{world} 纪念探索明信片'
        },
        pt: {
            title: 'Passaporte espacial — Sistema Solar 3D',
            logged: 'Descobertas registradas', completed: 'Mundos concluídos', status: 'Status do passaporte',
            everyWorld: 'Cada mundo tem cinco marcos', keepExploring: 'Continue explorando', ready: 'Pronto para partir',
            progress: '{count} / 8 concluídos', allComplete: 'Todos os mundos concluídos',
            localSaved: 'Salvo neste dispositivo', storageBlocked: 'Armazenamento local indisponível',
            continueJourney: 'Continue sua jornada', nextTransmission: 'PRÓXIMA TRANSMISSÃO',
            firstCopy: 'Seu diário aguarda o primeiro sinal. Comece pela Lua e volte aqui para registrar seu caminho.',
            continueCopy: '{world} espera por você. Há {count} de 5 descobertas registradas aqui.',
            completeCopy: '{world} está completo. Revise a paisagem ou escolha outro mundo no arquivo.',
            startWith: 'Começar pela Lua', continueWith: 'Continuar em {world}', revisit: 'Revisitar {world}',
            openWorld: 'Abrir exploração', makePostcard: 'Criar cartão-postal', lockedPostcard: '5 descobertas para desbloquear',
            loggedInWorld: '{count} / 5 descobertas', completedBadge: 'CONCLUÍDO',
            postcardUnlocked: '{world} está completo. Seu cartão-postal comemorativo está pronto.',
            postcardLocked: 'Conclua mais {remaining} {landmarkWord} em {world} para desbloquear este cartão-postal.',
            landmarkSingular: 'descoberta', landmarkPlural: 'descobertas', download: 'Baixar PNG', share: 'Compartilhar cartão-postal',
            copied: 'Link do passaporte copiado. Seu progresso local permanece neste dispositivo.',
            copyFailed: 'Não foi possível copiar aqui. Ainda é possível baixar ou compartilhar a imagem.',
            shared: 'Cartão-postal compartilhado.', sharedLink: 'Link do cartão-postal compartilhado. Use Baixar PNG para guardar a imagem.',
            invitation: 'Explore {world} e colecione um cartão-postal.', shareFallback: 'O compartilhamento de arquivos não está disponível; o cartão-postal foi baixado.',
            shareCancelled: 'Compartilhamento cancelado.', postcardDiscoveries: '{count} / 5 DESCOBERTAS',
            postcardComplete: 'EXPEDIÇÃO CONCLUÍDA', postcardInProgress: 'ANOTAÇÃO EM ANDAMENTO',
            postcardDate: 'IMPRESSO EM {date}', canvasLabel: 'Cartão-postal comemorativo da expedição a {world}'
        },
        es: {
            title: 'Pasaporte espacial — Sistema Solar 3D',
            logged: 'Descubrimientos registrados', completed: 'Mundos completados', status: 'Estado del pasaporte',
            everyWorld: 'Cada mundo tiene cinco hitos', keepExploring: 'Sigue explorando', ready: 'Listo para despegar',
            progress: '{count} / 8 completados', allComplete: 'Todos los mundos completados',
            localSaved: 'Guardado en este dispositivo', storageBlocked: 'El almacenamiento local no está disponible',
            continueJourney: 'Continúa tu viaje', nextTransmission: 'PRÓXIMA TRANSMISIÓN',
            firstCopy: 'Tu diario espera la primera señal. Empieza por la Luna y vuelve aquí para recoger tu rastro.',
            continueCopy: '{world} te espera. Aquí tienes {count} de 5 descubrimientos registrados.',
            completeCopy: '{world} está completo. Vuelve a visitar el paisaje o elige otro mundo del archivo.',
            startWith: 'Empezar por la Luna', continueWith: 'Continuar en {world}', revisit: 'Volver a visitar {world}',
            openWorld: 'Abrir expedición', makePostcard: 'Crear postal', lockedPostcard: '5 descubrimientos para desbloquear',
            loggedInWorld: '{count} / 5 descubrimientos', completedBadge: 'COMPLETADO',
            postcardUnlocked: '{world} está completo. Tu postal conmemorativa está lista.',
            postcardLocked: 'Completa {remaining} {landmarkWord} más en {world} para desbloquear esta postal.',
            landmarkSingular: 'descubrimiento', landmarkPlural: 'descubrimientos', download: 'Descargar PNG', share: 'Compartir postal',
            copied: 'Enlace del pasaporte copiado. Tu progreso local permanece en este dispositivo.',
            copyFailed: 'No se puede copiar aquí. Aún puedes descargar o compartir la imagen.',
            shared: 'Postal compartida.', sharedLink: 'Enlace de la postal compartido. Usa Descargar PNG para conservar la imagen.',
            invitation: 'Explora {world} y consigue una postal.', shareFallback: 'No se pueden compartir archivos aquí, así que la postal se descargó.',
            shareCancelled: 'Compartición cancelada.', postcardDiscoveries: '{count} / 5 DESCUBRIMIENTOS',
            postcardComplete: 'EXPEDICIÓN COMPLETADA', postcardInProgress: 'NOTA DE CAMPO EN CURSO',
            postcardDate: 'IMPRESA {date}', canvasLabel: 'Postal conmemorativa de la expedición a {world}'
        }
    };
    let language = root.SiteLanguage?.read?.() || 'en';
    let selectedKey = null;
    let storageAvailable = true;
    let snapshot = null;

    const $ = id => document.getElementById(id);
    const worldName = expedition => language === 'zh' ? expedition.zh
        : language === 'pt' ? expedition.pt : language === 'es' ? expedition.es : root.SiteLanguage.t(expedition.en,language);
    const tagline = expedition => language === 'zh' ? expedition.taglineZh
        : language === 'pt' ? expedition.taglinePt : language === 'es' ? expedition.taglineEs : root.SiteLanguage.t(expedition.taglineEn,language);
    const format = (value, variables = {}) => {
        let result = (copy[language] && copy[language][value]) || root.SiteLanguage.t(copy.en[value] || value,language);
        Object.keys(variables).forEach(key => { result = result.replaceAll(`{${key}}`, String(variables[key])); });
        return result;
    };
    const track = (name, params = {}) => {
        if (root.SiteAnalytics?.track) root.SiteAnalytics.track(name, params);
        else if (typeof root.gtag === 'function') root.gtag('event', name, params);
    };
    function read(key) {
        try { return root.localStorage.getItem(key); } catch (error) { storageAvailable = false; return null; }
    }
    function readJson(key) {
        const raw = read(key);
        if (!raw) return null;
        try { return JSON.parse(raw); } catch (error) { return null; }
    }
    function countFor(expedition) {
        if (root.SpacePassport?.readProgress) return root.SpacePassport.readProgress(expedition.key);
        const value = readJson(expedition.key);
        if (!Array.isArray(value)) return 0;
        const allowed = new Set(expedition.ids || []);
        return Math.min(LANDMARKS_PER_WORLD, new Set(value.filter(item => allowed.has(item))).size);
    }
    function makeSnapshot() {
        const worlds = expeditions.map(expedition => ({ expedition, count: countFor(expedition) }));
        return {
            worlds,
            total: worlds.reduce((sum, world) => sum + world.count, 0),
            complete: worlds.filter(world => world.count >= LANDMARKS_PER_WORLD).length,
            last: readJson(LAST_EXPEDITION_KEY)
        };
    }
    function route(expedition) {
        return `${expedition.href}?lang=${encodeURIComponent(language)}`;
    }
    function setText(id, value) { const element = $(id); if (element) element.textContent = value; }
    function renderSummary() {
        const { total, complete } = snapshot;
        setText('total-found', `${total} / ${TOTAL_LANDMARKS}`);
        setText('worlds-complete', `${complete} / ${expeditions.length}`);
        $('storage-note').toggleAttribute('data-blocked',!storageAvailable);
        setText('storage-note', storageAvailable ? format('localSaved') : format('storageBlocked'));
        setText('passport-status', complete === expeditions.length ? format('allComplete') : total ? format('progress', { count: complete }) : format('ready'));
        setText('passport-status-note', complete === expeditions.length ? format('makePostcard') : format('keepExploring'));
    }
    function renderResume() {
        const last = snapshot.last && expeditions.find(expedition => expedition.key === snapshot.last.key);
        const fallback = snapshot.worlds.find(world => world.count && world.count < LANDMARKS_PER_WORLD)?.expedition
            || snapshot.worlds.find(world => world.count > 0)?.expedition || expeditions[0];
        const expedition = last || fallback;
        const current = snapshot.worlds.find(world => world.expedition.key === expedition.key);
        const complete = current.count >= LANDMARKS_PER_WORLD;
        const returning = last || current.count;
        const phrase = words => root.SiteLanguage?.phrase(words,language) || words[0];
        const name = worldName(expedition);
        setText('passport-title',phrase(['Exploration passport','探索护照','Passaporte de exploração','Pasaporte de exploración','Hộ chiếu khám phá','Passeport d’exploration']));
        setText('resume-title',returning ? name : '');
        setText('resume-copy',returning ? format('loggedInWorld',{count:current.count}) : '');
        $('resume-panel').querySelector('.resume-copy').hidden=!returning;
        $('log-planet').dataset.world=expedition.slug;
        setText('resume-button-label', returning ? format(complete ? 'revisit' : 'continueWith', { world: worldName(expedition) }) : format('startWith'));
        const button = $('resume-button');
        if (button) button.href = route(expedition);
    }
    function makeElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }
    function renderCards() {
        const grid = $('expedition-grid');
        if (!grid) return;
        grid.replaceChildren();
        snapshot.worlds.forEach(({ expedition, count }, index) => {
            const complete = count >= LANDMARKS_PER_WORLD;
            const card = makeElement('article', 'expedition-card');
            card.style.setProperty('--planet-color', expedition.color);
            card.setAttribute('aria-label', `${worldName(expedition)}: ${format('loggedInWorld', { count })}`);
            const top = makeElement('div', 'card-top');
            const portrait=makeElement('span','world-portrait');
            portrait.dataset.world=expedition.slug;
            portrait.setAttribute('aria-hidden','true');
            top.append(portrait);
            const heading = makeElement('div');
            heading.append(makeElement('p', 'expedition-index', language === 'zh' ? '探索 00' + (index + 1) : language === 'pt' ? 'EXPEDIÇÃO 00' + (index + 1) : language === 'es' ? 'EXPEDICIÓN 00' + (index + 1) : root.SiteLanguage.t('EXPEDITION',language) + ' 00' + (index + 1)));
            const title = makeElement('h3', null, worldName(expedition));
            title.id = `expedition-title-${expedition.slug}`;
            heading.append(title);
            top.append(heading);
            card.append(top);
            card.classList.toggle('complete',complete);
            card.append(makeElement('p', 'expedition-tagline', tagline(expedition)));
            const countRow = makeElement('div', 'card-progress');
            countRow.append(makeElement('strong', null, `${count} / ${LANDMARKS_PER_WORLD}`));
            if(complete)countRow.append(makeElement('span', null, format('completedBadge')));
            card.append(countRow);
            const trackElement = makeElement('div', 'progress-track');
            const fill = makeElement('span');
            fill.style.width = `${(count / LANDMARKS_PER_WORLD) * 100}%`;
            trackElement.append(fill);
            card.append(trackElement);
            const actions = makeElement('div', 'card-actions');
            const open = makeElement('a', 'card-link', format('openWorld'));
            open.href = route(expedition);
            open.setAttribute('aria-label', `${format('openWorld')}: ${worldName(expedition)}`);
            actions.append(open);
            const postcard = makeElement('button', 'card-postcard', complete ? format('makePostcard') : format('lockedPostcard'));
            postcard.type = 'button';
            postcard.disabled = !complete;
            postcard.setAttribute('aria-label', `${complete ? format('makePostcard') : format('lockedPostcard')}: ${worldName(expedition)}`);
            postcard.addEventListener('click', () => {
                setSelected(expedition.key, true);
                $('postcard-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            actions.append(postcard);
            card.append(actions);
            grid.append(card);
        });
    }
    function renderOptions() {
        const select = $('postcard-select');
        if (!select) return;
        if (!selectedKey || !expeditions.some(expedition => expedition.key === selectedKey)) {
            const complete = snapshot.worlds.find(world => world.count >= LANDMARKS_PER_WORLD);
            selectedKey = (complete || snapshot.worlds[0]).expedition.key;
        }
        select.replaceChildren();
        snapshot.worlds.forEach(({ expedition, count }) => {
            const option = makeElement('option', null, `${worldName(expedition)} · ${count} / ${LANDMARKS_PER_WORLD}`);
            option.value = expedition.key;
            option.selected = expedition.key === selectedKey;
            select.append(option);
        });
        select.value = selectedKey;
    }
    function seeded(seed) {
        let value = (seed >>> 0) + 0x6d2b79f5;
        return () => {
            value |= 0;
            value = value + 0x6d2b79f5 | 0;
            let t = Math.imul(value ^ value >>> 15, 1 | value);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function drawPostcard(expedition, count) {
        const canvas = $('postcard-canvas');
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;
        const width = canvas.width, height = canvas.height;
        const [deep, mid, planet, highlight] = expedition.palette;
        const background = context.createLinearGradient(0, 0, width, height);
        background.addColorStop(0, deep); background.addColorStop(.53, mid); background.addColorStop(1, '#080b10');
        context.fillStyle = background; context.fillRect(0, 0, width, height);
        const random = seeded((expeditions.indexOf(expedition) + 1) * 701 + count * 47);
        for (let index = 0; index < 170; index += 1) {
            const x = random() * width, y = random() * height, radius = random() * 2.5 + .35;
            context.globalAlpha = .3 + random() * .65;
            context.fillStyle = index % 7 === 0 ? highlight : '#ffffff';
            context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.fill();
        }
        context.globalAlpha = 1;
        const cx = 845, cy = expedition.slug === 'uranus' ? 326 : 365;
        const radius = expedition.slug === 'uranus' ? 196 : 230;
        const slug = expedition.slug;
        const ringed = slug === 'saturn' || slug === 'uranus';
        const angle = slug === 'uranus' ? -1.37 : -.29;
        const glow = context.createRadialGradient(cx, cy, radius * .8, cx, cy, radius * 1.53);
        glow.addColorStop(0, planet + '60');
        glow.addColorStop(1, planet + '00');
        context.fillStyle = glow;
        context.fillRect(0,0,width,height);
        function orbitRing(front) {
            if (!ringed) return;
            context.save();
            context.translate(cx,cy);
            context.rotate(angle);
            const bands = slug === 'uranus'
                ? [[1.21,1.6,.61],[1.29,2,.69],[1.35,1,.65],[1.39,3,.78],[1.45,1,.43]]
                : [[1.15,9,.19],[1.21,11,.29],[1.28,14,.59],[1.32,6,.74],[1.39,15,.44],[1.44,6,.61],[1.49,3,.54]];
            for (const [r, thickness, alpha] of bands) {
                context.strokeStyle = highlight;
                context.lineWidth = thickness;
                context.globalAlpha = alpha;
                context.beginPath();
                context.ellipse(0,0,radius*r,radius*r*.26,0,front ? 0 : Math.PI,front ? Math.PI : Math.PI*2);
                context.stroke();
            }
            context.restore();
        }
        orbitRing(false);
        const disk = root.PlanetDisc ? root.PlanetDisc.get(expedition.en,renderPostcard,ringed ? angle : 0) : null;
        if (disk) {
            context.drawImage(disk,cx-radius,cy-radius,radius*2,radius*2);
        } else {
            const sphere = context.createRadialGradient(cx-85,cy-93,8,cx,cy,radius);
            sphere.addColorStop(0,highlight);
            sphere.addColorStop(.34,planet);
            sphere.addColorStop(.85,mid);
            sphere.addColorStop(1,deep);
            context.fillStyle = sphere;
            context.beginPath();
            context.arc(cx,cy,radius,0,Math.PI*2);
            context.fill();
        }
        orbitRing(true);

        const zh = language === 'zh';
        context.fillStyle = '#ffffffe6';
        context.font = '600 21px system-ui, sans-serif';
        context.fillText(zh ? '3D Solar System   /   太空探索护照' : language === 'pt' ? '3D Solar System   /   PASSAPORTE ESPACIAL' : language === 'es' ? '3D Solar System   /   PASAPORTE ESPACIAL' : '3D Solar System   /   ' + root.SiteLanguage.t('SPACE PASSPORT', language), 68, 87);
        context.strokeStyle = highlight + '80';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(68,116); context.lineTo(464,116);
        context.moveTo(68,623); context.lineTo(1132,623);
        context.stroke();
        context.fillStyle = highlight;
        context.font = zh ? '600 96px "Songti SC", SimSun, serif' : '400 94px Georgia, serif';
        context.fillText(worldName(expedition).toUpperCase(), 64, 312, 437);
        context.font = '600 23px ui-monospace, Consolas, monospace';
        context.fillStyle = '#ffffffdf';
        const ordinal = String(expeditions.indexOf(expedition)+1).padStart(2,'0');
        context.fillText((zh ? '探索手记   /   ' + worldName(expedition).toUpperCase() : language === 'pt' ? 'NOTAS DE CAMPO' : language === 'es' ? 'NOTAS DE CAMPO' : root.SiteLanguage.t('FIELD NOTES',language)) + '    № ' + ordinal,70,369);

        context.save();
        context.translate(70,478);
        context.rotate(-.055);
        context.strokeStyle = highlight + 'bb';
        context.lineWidth = 2;
        context.strokeRect(0,0,350,69);
        context.fillStyle = highlight;
        context.font = '600 23px ui-monospace, Consolas, monospace';
        context.textAlign = 'center';
        context.fillText(format(count >= LANDMARKS_PER_WORLD ? 'postcardComplete' : 'postcardInProgress').toUpperCase(),175,43,315);
        context.restore();

        for (let i=0; i<5; i++) {
            context.fillStyle = i < count ? highlight : '#ffffff35';
            context.beginPath();
            context.arc(80+i*29,675,8,0,Math.PI*2);
            context.fill();
        }
        context.font = '500 23px ui-monospace, Consolas, monospace';
        context.fillStyle = '#ffffffde';
        context.fillText(format('postcardDiscoveries', { count }).toUpperCase(), 236, 683);
        const date = new Intl.DateTimeFormat(zh ? 'zh-CN' : language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : root.SiteLanguage.tag(), { year:'numeric', month:'short', day:'numeric' }).format(new Date());
        context.textAlign = 'right';
        context.fillText(format('postcardDate', { date }).toUpperCase(),1132,683);
        context.textAlign = 'left';
        return disk !== undefined;
    }
    function renderPostcard() {
        const expedition = expeditions.find(item => item.key === selectedKey) || expeditions[0];
        const world = snapshot.worlds.find(item => item.expedition.key === expedition.key);
        const count = world ? world.count : 0;
        const complete = count >= LANDMARKS_PER_WORLD;
        const ready = drawPostcard(expedition, count);
        const note = $('postcard-note');
        if (note) {
            note.textContent = complete ? format('postcardUnlocked', { world: worldName(expedition) }) : format('postcardLocked', { world: worldName(expedition), remaining: LANDMARKS_PER_WORLD - count, landmarkWord: LANDMARKS_PER_WORLD - count === 1 ? format('landmarkSingular') : format('landmarkPlural') });
            note.classList.toggle('is-locked', !complete);
        }
        ['download-postcard', 'share-postcard'].forEach(id => { const button = $(id); if (button) button.disabled = !complete || !ready; });
        const canvas = $('postcard-canvas');
        if (canvas) canvas.setAttribute('aria-label', format('canvasLabel', { world: worldName(expedition) }));
    }
    function refresh() {
        snapshot = makeSnapshot();
        renderSummary(); renderResume(); renderCards(); renderOptions(); renderPostcard();
        root.PassportMissions?.render(language, snapshot);
        root.ExplorerLibrary?.refresh();
    }
    function setSelected(key, fromCard = false) {
        if (!expeditions.some(expedition => expedition.key === key)) return;
        selectedKey = key;
        const select = $('postcard-select');
        if (select) select.value = key;
        renderPostcard();
        if (fromCard) track('passport_postcard_select', { expedition_id: key });
    }
    function postcardFile() {
        const expedition = expeditions.find(item => item.key === selectedKey) || expeditions[0];
        const name = `mzu-${expedition.slug}-postcard.png`;
        const data = atob($('postcard-canvas').toDataURL('image/png').split(',')[1]);
        const bytes = new Uint8Array(data.length);
        for (let index = 0; index < data.length; index += 1) bytes[index] = data.charCodeAt(index);
        const blob = new Blob([bytes], { type: 'image/png' });
        return { blob, name, expedition };
    }
    function downloadPostcard() {
        const { blob, name, expedition } = postcardFile();
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob); link.download = name; document.body.append(link); link.click(); link.remove();
        root.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        setText('postcard-note', format('postcardUnlocked', { world: worldName(expedition) }));
        track('passport_postcard_export', { expedition_id: expedition.key, format: 'png' });
    }
    async function sharePostcard() {
        const { blob, name, expedition } = postcardFile();
        const file = typeof root.File === 'function' ? new root.File([blob], name, { type: 'image/png' }) : null;
        try {
            if (file && root.navigator.share && root.navigator.canShare?.({ files: [file] })) {
                await root.navigator.share({ title: `${worldName(expedition)} / 3D Solar System`, text: format('postcardUnlocked', { world: worldName(expedition) }), files: [file] });
                setText('postcard-note', format('shared')); track('passport_postcard_share', { expedition_id: expedition.key, mode: 'file' });
                return;
            }
            if (root.navigator.share) {
                await root.navigator.share({ title: `${worldName(expedition)} / 3D Solar System`, text: format('invitation', { world: worldName(expedition) }), url: postcardURL(expedition).href });
                setText('postcard-note', format('sharedLink')); track('passport_postcard_share', { expedition_id: expedition.key, mode: 'link' });
                return;
            }
        } catch (error) {
            if (error && error.name === 'AbortError') { setText('postcard-note', format('shareCancelled')); return; }
        }
        downloadPostcard(); setText('postcard-note', format('shareFallback')); track('passport_postcard_share', { expedition_id: expedition.key, mode: 'download' });
    }
    function postcardURL(expedition) {
        const url = new URL('passport.html', root.location.href);
        url.searchParams.set('world', expedition.slug);
        url.searchParams.set('lang', language);
        url.hash = 'postcard-section';
        return url;
    }
    async function copyPassportLink() {
        const expedition = expeditions.find(item => item.key === selectedKey) || expeditions[0];
        const url = postcardURL(expedition);
        try {
            if (!root.navigator.clipboard?.writeText) throw new Error('clipboard');
            await root.navigator.clipboard.writeText(url.href);
            setText('postcard-note', format('copied')); track('passport_link_copy', { expedition_id: expedition.key });
        } catch (error) { setText('postcard-note', format('copyFailed')); }
    }
    let opened = false;
    function render(nextLanguage) {
        language = ['en', 'zh', 'pt', 'es', 'vi', 'fr'].includes(nextLanguage) ? nextLanguage : 'en';
        document.title = format('title');
        refresh();
        track('passport_language_view', { lang: language });
        if (!opened) {
            opened = true;
            track('passport_view', { lang: language, total_discoveries: snapshot.total });
        }
    }

    const queryWorld = new URLSearchParams(root.location.search).get('world');
    const requested = expeditions.find(expedition => expedition.slug === queryWorld);
    selectedKey = requested?.key || null;
    $('postcard-select')?.addEventListener('change', event => setSelected(event.target.value));
    $('download-postcard')?.addEventListener('click', downloadPostcard);
    $('share-postcard')?.addEventListener('click', sharePostcard);
    $('copy-passport-link')?.addEventListener('click', copyPassportLink);
    root.addEventListener('pageshow', refresh);
    root.addEventListener('storage', refresh);
    if (root.SiteLanguage?.bind) root.SiteLanguage.bind('language-button', render);
    else render(language);
}(globalThis));
