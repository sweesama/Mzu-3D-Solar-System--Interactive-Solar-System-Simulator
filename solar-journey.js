// A camera rail in the actual explorer. Preserve the visitor's scene and take
// one position snapshot, so a live clock cannot move a stop during playback.
window.SolarJourney = (() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const pick = (en, zh) => isZh() ? zh : SiteLanguage.t(en);
    const language = () => {
        const value = SiteLanguage?.read?.() || document.documentElement.dataset.edition || 'en';
        return value === 'zh-CN' ? 'zh' : value.split('-')[0].toLowerCase();
    };
    const localeTag = () => SiteLanguage?.tag?.() || (language() === 'en' ? 'en-US' : language());
    const interfaceCopy = {
        en: { guide:'Open full guide', hideGuide:'Hide full guide', narration:'AI voice', narrationOn:'AI narration on', voiceLabel:'Voice', automatic:'Automatic', recorded:'AI recording', natural:'Natural browser voice', device:'Device voice · captions remain available', unavailable:'Voice unavailable · captions remain on', paused:'Narration paused', ready:'Choose narration to hear this guide', guideMissing:'No extended guide is available in this language.' },
        zh: { guide:'展开完整解说', hideGuide:'收起完整解说', narration:'AI 解说', narrationOn:'AI 解说已开启', voiceLabel:'声音', automatic:'自动选择', recorded:'AI 录音', natural:'自然浏览器声音', device:'设备声音 · 可继续使用字幕', unavailable:'声音不可用 · 已保留字幕', paused:'解说已暂停', ready:'打开解说即可听到这一站的引导', guideMissing:'当前语言暂时没有完整解说。' },
        es: { guide:'Abrir guía completa', hideGuide:'Ocultar guía completa', narration:'Voz IA', narrationOn:'Narración con IA activada', voiceLabel:'Voz', automatic:'Automática', recorded:'Grabación con IA', natural:'Voz natural del navegador', device:'Voz del dispositivo · los subtítulos siguen disponibles', unavailable:'Voz no disponible · se mantienen los subtítulos', paused:'Narración en pausa', ready:'Activa la narración para escuchar esta guía' },
        pt: { guide:'Abrir guia completa', hideGuide:'Ocultar guia completa', narration:'Voz IA', narrationOn:'Narração com IA ativada', voiceLabel:'Voz', automatic:'Automática', recorded:'Gravação com IA', natural:'Voz natural do navegador', device:'Voz do dispositivo · as legendas continuam disponíveis', unavailable:'Voz indisponível · as legendas continuam', paused:'Narração pausada', ready:'Ative a narração para ouvir esta orientação' },
        fr: { guide:'Ouvrir le guide complet', hideGuide:'Masquer le guide complet', narration:'Voix IA', narrationOn:'Narration IA activée', voiceLabel:'Voix', automatic:'Automatique', recorded:'Enregistrement IA', natural:'Voix naturelle du navigateur', device:'Voix de l’appareil · les sous-titres restent disponibles', unavailable:'Voix indisponible · les sous-titres restent visibles', paused:'Narration en pause', ready:'Activez la narration pour écouter ce guide' },
        vi: { guide:'Mở hướng dẫn đầy đủ', hideGuide:'Thu gọn hướng dẫn', narration:'Giọng AI', narrationOn:'Đã bật thuyết minh AI', voiceLabel:'Giọng đọc', automatic:'Tự động', recorded:'Bản thu AI', natural:'Giọng tự nhiên của trình duyệt', device:'Giọng của thiết bị · vẫn có phụ đề', unavailable:'Không có giọng đọc · vẫn giữ phụ đề', paused:'Đã tạm dừng thuyết minh', ready:'Bật thuyết minh để nghe hướng dẫn này' }
    };
    const stationNames = {
        en: ['Earth', 'Mars', 'Asteroid belt', 'Jupiter', 'Saturn', 'Mercury', 'Venus', 'Uranus', 'Neptune'],
        zh: ['地球', '火星', '小行星带', '木星', '土星', '水星', '金星', '天王星', '海王星'],
        pt: ['Terra', 'Marte', 'Cinturão de asteroides', 'Júpiter', 'Saturno', 'Mercúrio', 'Vênus', 'Urano', 'Netuno'],
        es: ['Tierra', 'Marte', 'Cinturón de asteroides', 'Júpiter', 'Saturno', 'Mercurio', 'Venus', 'Urano', 'Neptuno'],
        fr: ['Terre', 'Mars', 'Ceinture d’astéroïdes', 'Jupiter', 'Saturne', 'Mercure', 'Vénus', 'Uranus', 'Neptune'],
        vi: ['Trái Đất', 'Sao Hỏa', 'Vành đai tiểu hành tinh', 'Sao Mộc', 'Sao Thổ', 'Sao Thủy', 'Sao Kim', 'Sao Thiên Vương', 'Sao Hải Vương']
    };
    const stationPickerLabels = {
        en: 'Choose a voyage stop', zh: '选择旅行站点', pt: 'Escolha uma parada',
        es: 'Elige una parada', fr: 'Choisir une étape', vi: 'Chọn điểm dừng'
    };
    const copy = key => (interfaceCopy[language()] || interfaceCopy.en)[key] || interfaceCopy.en[key];
    const catalogue = [
        ['Earth', '地球',
            'Look back at the thin blue rim. Almost all the air we breathe lies close to this tiny world.',
            '回望地球边缘那圈蓝光。我们呼吸的空气，几乎都聚集在这颗小小星球的表面附近。'],
        ['Mars', '火星',
            'Iron minerals in the dusty ground give Mars its rusty glow. Its two small moons are Phobos and Deimos.',
            '火星尘土中的铁矿物让大地泛出锈红色。火卫一和火卫二是它的两颗小卫星。'],
        ['Asteroid belt', '小行星带',
            'The rocks here are simulated and enlarged. In the real belt, even neighbours are usually far apart.',
            '这里的岩石由模型生成，尺寸也被放大了。在真实的小行星带，相邻的天体通常相隔很远。'],
        ['Jupiter', '木星',
            'Those alternating bands are clouds carried by fast winds in opposite directions. There is no solid surface to land on.',
            '木星上深浅相间的条纹，是不同方向的强风带动的云带。这里没有能让飞船着陆的固体表面。'],
        ['Saturn', '土星',
            'The rings look solid from here. Up close, they resolve into countless pieces of ice orbiting independently.',
            '远看连成一片的土星环，其实由无数冰粒组成。每一粒冰都沿着自己的轨道绕土星飞行。'],
        ['Mercury', '水星',
            'Long shadows trace the rims of impact craters. Mercury has almost no atmosphere to soften the sunlight.',
            '光线斜穿过陨石坑，坑壁拉出长长的阴影。水星几乎没有大气来散射阳光。',
            'Sombras longas contornam as crateras. Mercúrio quase não tem atmosfera para dispersar a luz solar.',
            'Las sombras perfilan los cráteres. Mercurio apenas tiene atmósfera para dispersar la luz solar.',
            'Bóng dài viền quanh các hố va chạm. Sao Thủy gần như không có khí quyển để tán xạ ánh nắng.',
            'De longues ombres dessinent les cratères. Mercure n’a presque pas d’atmosphère pour diffuser la lumière.'],
        ['Venus', '金星',
            'These clouds hide a rocky planet. Beneath them, a dense atmosphere traps enough heat to melt lead.',
            '云层下藏着一颗岩石行星。浓厚的大气留住热量，让金星地表热得足以熔化铅。',
            'As nuvens escondem um planeta rochoso. A atmosfera densa retém calor suficiente para derreter chumbo.',
            'Las nubes ocultan un planeta rocoso. Su densa atmósfera retiene suficiente calor para fundir el plomo.',
            'Dưới lớp mây là một hành tinh đá. Bầu khí quyển dày đặc giữ nhiệt khiến bề mặt nóng đến mức làm tan chảy chì.',
            'Ces nuages cachent un monde rocheux. Son atmosphère dense retient assez de chaleur pour faire fondre le plomb.'],
        ['Uranus', '天王星',
            'Follow the tilt of the dark rings. They circle the equator of a planet that spins almost on its side.',
            '沿着暗环看过去，就能辨认出天王星赤道的倾角。这颗行星几乎是侧躺着自转的。',
            'Repare na inclinação dos anéis escuros. Eles seguem o equador de um planeta que gira quase deitado.',
            'Fíjate en los anillos oscuros. Siguen el ecuador de un planeta que gira casi tumbado.',
            'Hãy nhìn độ nghiêng của các vành đai tối. Chúng bao quanh xích đạo của một hành tinh tự quay gần như nằm ngang.',
            'Suivez l’inclinaison des anneaux sombres. Ils entourent l’équateur d’une planète qui tourne presque couchée.'],
        ['Neptune', '海王星',
            'Beyond these blue clouds, the Sun is about 30 times farther away than it is from Earth. Winds here can exceed 2,000 km/h.',
            '海王星到太阳的距离约为日地距离的 30 倍。这片蓝色云层里，风速可以超过每小时 2,000 千米。',
            'Netuno fica cerca de 30 vezes mais longe do Sol que a Terra. Os ventos podem passar de 2.000 km/h.',
            'Neptuno está unas 30 veces más lejos del Sol que la Tierra. Los vientos pueden superar los 2.000 km/h.',
            'Sao Hải Vương cách Mặt Trời xa gấp khoảng 30 lần Trái Đất. Gió ở đây có thể vượt 2.000 km/h.',
            'Neptune est environ 30 fois plus loin du Soleil que la Terre. Les vents peuvent dépasser 2 000 km/h.']
    ];
    // The first five IDs are shared with the existing recordings and analytics.
    // Keep these stable when a route visits the same worlds in a different order.
    const itineraries = { short:[0,1,2,3,4], full:[5,6,0,1,2,3,4,7,8] };
    const routePicker = byId('journey-route');
    const explore = byId('journey-explore');
    const excursions = [
        ['moon.html', 'Walk on the Moon', '漫步月球'],
        ['mars-expedition.html', 'Walk on Mars', '漫步火星'],
        ['./?focus=Ceres', 'Explore Ceres', '近看谷神星', 'Explorar Ceres', 'Explorar Ceres', 'Khám phá Ceres', 'Explorer Cérès'],
        ['jupiter-expedition.html', 'Descend into Jupiter', '潜入木星云层'],
        ['saturn-expedition.html', 'Fly Saturn’s rings', '穿越土星光环'],
        ['mercury-expedition.html', 'Walk on Mercury', '漫步水星'],
        ['venus-expedition.html', 'Walk on Venus', '漫步金星'],
        ['uranus-expedition.html', 'Fly Uranus’s rings', '飞越天王星暗环'],
        ['neptune-expedition.html', 'Fly Neptune’s storms', '飞入海王星风暴']
    ];
    let itinerary = 'short', ids = itineraries.short;
    let stops, duration;
    let distanceLabel;
    function refreshRoutePicker() {
        distanceLabel = SiteLanguage.phrase(['Route','航程','Rota','Ruta','Lộ trình','Trajet']);
        routePicker.setAttribute('aria-label', SiteLanguage.phrase(['Voyage route','旅行路线','Roteiro','Itinerario','Lộ trình','Itinéraire']));
        const [short, full] = routePicker.children;
        const names = stationNames[language()] || stationNames.en;
        short.textContent = SiteLanguage.phrase(['5 stops','短途 5 站','5 paradas','5 paradas','5 điểm','5 étapes']);
        full.textContent = SiteLanguage.phrase(['All 8 planets','八大行星','8 planetas','8 planetas','8 hành tinh','8 planètes']);
        short.title = [names[0], names[4]].join(' → ');
        full.title = [names[5], names[8]].join(' → ');
        for (const button of routePicker.children) {
            button.setAttribute('aria-pressed', String(button.value === itinerary));
        }
    }
    function stationLink(id) {
        const [href, ...labels] = excursions[id];
        const url = new URL(href, document.baseURI);
        url.searchParams.set('lang', language());
        explore.href = url.href;
        explore.textContent = SiteLanguage.phrase(labels);
        // An expedition returns to this exact rail position. Ceres is a
        // standalone orbit view, so keep its existing separate tab.
        explore.target = id === 2 ? '_blank' : '_self';
        explore.title = id === 2 ? SiteLanguage.phrase(['Pause and open in a new tab','暂停旅程，在新标签页打开','Pausar e abrir em nova aba','Pausar y abrir en otra pestaña','Tạm dừng và mở trong thẻ mới','Mettre en pause et ouvrir dans un nouvel onglet'])
            : SiteLanguage.phrase(['Pause here and explore','在此暂停，进入探索','Pausar aqui e explorar','Pausar aquí y explorar','Tạm dừng ở đây và khám phá','Faire une pause ici et explorer']);
    }
    // Progress and seeks use a fixed rail. Only the pace along it changes with narration.
    const segment = 18, dwell = 10;
    let snapshot = null, route, elapsed, playing, current, voice = false;
    let narrationUI = null, guideExpanded = false, voiceChoice = 'auto';
    let resumeClip = null, returning = false;
    let activeAudio = null, narrationToken = 0, savedMusicVolume = null;
    let stationSeconds = [], deviceSeconds = 0, clipPaused = false;
    let voiceElapsed = 0, spokenStop = -1, viewTop = 0, viewBottom = 0;
    const active = () => Boolean(snapshot);
    const progress = byId('journey-progress');
    const speed = byId('journey-speed');
    const voiceButton = byId('journey-voice');
    const play = byId('journey-play');
    const up = new THREE.Vector3(0, 1, 0);
    const synth = window.speechSynthesis;
    const canSpeak = Boolean(synth && window.SpeechSynthesisUtterance);
    const ease = t => t * t * (3 - 2 * t);
    const vector = mesh => mesh.getWorldPosition(new THREE.Vector3());
    const requested = new URLSearchParams(location.search).get('voyage');
    const directEntry = requested === '1' || requested === 'full';
    let directEntryPending = directEntry;
    let directEntryTimer = null;

    function stationName(index) {
        const names = stationNames[language()] || stationNames.en;
        return names[ids[index]] || stationNames.en[ids[index]] || '';
    }

    function refreshStationPicker() {
        refreshRoutePicker();
        const picker = byId('journey-step');
        if (!picker || picker.tagName !== 'SELECT') return;
        const value = picker.value;
        picker.replaceChildren(...stops.map((_, index) => {
            const option = new Option(`${index + 1}/${stops.length} · ${stationName(index)}`, String(index));
            return option;
        }));
        picker.value = value;
        picker.setAttribute('aria-label', stationPickerLabels[language()] || stationPickerLabels.en);
    }

    function ensureStationPicker() {
        const currentStep = byId('journey-step');
        if (!currentStep || currentStep.tagName === 'SELECT') {
            refreshStationPicker();
            return;
        }
        const picker = document.createElement('select');
        picker.id = 'journey-step';
        picker.className = 'journey-station-picker';
        picker.addEventListener('change', event => visitStation(Number(event.target.value)));
        currentStep.replaceWith(picker);
        refreshStationPicker();
    }

    // Angles are measured from the sunward meridian and the chosen equator.
    // Each pair describes the arrival and departure, in degrees and body radii.
    const shots = [
        { azimuth:[79, 39], elevation:[6, 15], range:[3.00, 3.96] }, // Earth, withdraw from the terminator
        { azimuth:[35, 74], elevation:[19, 5], range:[3.90, 3.14] }, // Mars, approach the evening limb
        { azimuth:[63, 25], elevation:[14, 28], range:[5.30, 3.30] }, // Main belt
        { azimuth:[57, 19], elevation:[15, 7], range:[3.77, 3.03] }, // Jupiter, drift along the bands
        { azimuth:[54, 29], elevation:[12, 36], range:[7.60, 6.85] }, // Saturn, rise above the rings
        { azimuth:[66, 32], elevation:[8, 18], range:[3.65, 3.13] }, // Mercury
        { azimuth:[29, 69], elevation:[18, 6], range:[3.70, 3.12] }, // Venus
        { azimuth:[55, 23], elevation:[17, 36], range:[6.60, 5.95] }, // Uranus
        { azimuth:[58, 22], elevation:[19, 7], range:[3.87, 3.15] } // Neptune
    ];
    const rad = Math.PI / 180;
    const mix = (a, b, u) => a + (b - a) * u;
    const between = (pair, u) => mix(pair[0], pair[1], u);
    const direction = new THREE.Vector3();

    function orbitDirection(stop, u, out) {
        const {shot, pole, noon, sense, face} = stop;
        const latitude = face * between(shot.elevation, u) * rad;
        return out.copy(noon).applyAxisAngle(pole, sense * between(shot.azimuth, u) * rad)
            .multiplyScalar(Math.cos(latitude)).addScaledVector(pole, Math.sin(latitude));
    }

    // Check both directions once at departure. Scaled moons can otherwise
    // fill the foreground or even pass through the camera. Never move a moon.
    function chooseAngle(stop, bodies) {
        const {point, radius, shot} = stop;
        const extent = radius * (shot === shots[4] ? 2.4 : shot === shots[7] ? 2.04 : 1);
        const candidates = [];
        for (const other of bodies) {
            if (other.body === stop.body) continue;
            const {size} = other;
            const distance = other.point.distanceTo(point);
            if (distance > radius * (shot.range[0] + 2) + size && size < distance * .045) continue;
            candidates.push({delta:other.point.clone().sub(point), size, distance});
        }
        const line = new THREE.Line3(), nearest = new THREE.Vector3();
        let best = Infinity, bestSense = stop.sense, bestFace = stop.face;
        const preferred = stop.face;
        for (const face of [preferred, -preferred]) {
            for (const sense of [-1, 1]) {
                stop.sense = sense;
                stop.face = face;
                let cost = face === preferred ? 0 : .1;
                for (let j = 0; j <= 16; j++) {
                    const u = j / 16;
                    orbitDirection(stop, u, direction);
                    const range = radius * between(shot.range, u);
                    line.end.copy(direction).multiplyScalar(range);
                    for (const {delta, size, distance} of candidates) {
                        // A foreground object can cross the camera itself
                        // between two samples, even when outside both views.
                        if (j && Math.abs(distance - range) < size + 1) {
                            line.closestPointToPoint(delta, true, nearest);
                            if (nearest.distanceTo(delta) < size + .22) cost += 1000;
                        }
                        const along = delta.dot(direction);
                        const depth = range - along;
                        if (depth < -size) continue;
                        const side = Math.sqrt(Math.max(0, distance * distance - along * along));
                        const cone = size + Math.max(0, depth) * extent / range;
                        if (side < cone * 1.35) {
                            const weight = along > 0 ? 10 : 1;
                            cost += weight * (1.35 - side / cone) * Math.min(1, size / cone * 6);
                        }
                    }
                    line.start.copy(line.end);
                }
                if (cost < best) { best = cost; bestSense = sense; bestFace = face; }
                if (!cost) return;
            }
        }
        stop.sense = bestSense;
        stop.face = bestFace;
    }

    function configureStop(body, point, radius, total, index) {
        const sunward = point.clone().normalize().negate();
        // The actual spin axis fixes the Jovian equator and the ring plane,
        // independently of the date, orbital position and surface rotation.
        const pole = up.clone();
        if (body?.axialTiltGroup) pole.transformDirection(body.axialTiltGroup.matrixWorld);
        // Sweep across the terminator without letting seasonal declination
        // turn an Earth or Mars close-up into a view of the unlit hemisphere.
        if (index < 2 || index === 5 || index === 6) pole.projectOnPlane(sunward).normalize();
        const noon = sunward.clone().projectOnPlane(pole).normalize();
        const face = (index === 4 || index >= 7) && pole.dot(sunward) < 0 ? -1 : 1;
        return {body, point, radius, total, pole, noon, face, sense:-1, shot:shots[index]};
    }

    function buildRoute() {
        const jd = SkyEphemeris.julianDate(new Date(SolarTimeline.time()));
        let total = 0, last;
        const mars = vector(findCelestialObject('Mars').mesh);
        const jupiter = vector(findCelestialObject('Jupiter').mesh);
        const mid = mars.clone().lerp(jupiter, .5).setLength(51);
        let rock, closest = Infinity;
        const bodies = [{point:vector(sun), size:getWorldRadius(sun, 8)}];
        for (const body of celestialObjects) {
            const simulated = body.mesh.userData.simulated;
            if (simulated && !isRuntimeAsteroidVisible(body)) continue;
            const point = vector(body.mesh);
            bodies.push({body, point, size:getWorldRadius(body.mesh, body.radius)});
            if (!simulated || body.radius < .095) continue;
            const score = point.distanceTo(mid);
            if (score < closest) { rock = body; closest = score; }
        }
        if (rock) snapshot.releaseRock = focusVoyageRock(rock);
        const path = stops.map(([name], i) => {
            const id = ids[i];
            const belt = id === 2;
            const body = belt ? rock : findCelestialObject(name);
            const point = body ? vector(body.mesh) : mid;
            const radius = body ? getWorldRadius(body.mesh, body.radius) : 1;
            let physical;
            if (belt) {
                physical = point.clone().setLength(body?.mesh.userData.orbitSemiMajorAxisAU || 2.7);
            } else {
                const xyz = SkyEphemeris.heliocentric(name, jd);
                physical = new THREE.Vector3(xyz.x, xyz.z, -xyz.y);
            }
            if (last) total += physical.distanceTo(last) * SkyEphemeris.AU_KM;
            last = physical;
            const stop = configureStop(body, point, radius, total, id);
            chooseAngle(stop, bodies);
            return stop;
        });
        for (let i = 1; i < path.length; i++) planTransfer(path[i - 1], path[i], bodies);
        return path;
    }

    function placeCamera(a, b, t) {
        if (t > dwell && a !== b) {
            return travel(a, b, (t - dwell) / (segment - dwell), camera.position, controls.target);
        }
        const u = ease(Math.min(1, t / dwell));
        orbitDirection(a, u, direction);
        controls.target.copy(a.point);
        camera.position.copy(a.point).addScaledVector(direction, a.radius * between(a.shot.range, u));
        return 0;
    }

    function travel(a, b, u, position, target) {
        // Pull back and lock onto the next destination while above the orbital
        // plane. Both ends have the same pose and zero velocity as the orbit.
        const progress = ease(Math.max(0, Math.min(1, (u - .18) / .64)));
        target.lerpVectors(a.point, b.point, progress);
        const {start, turn, depart, arrive, high, lift} = a.transfer;
        const yaw = start + turn * ease(u);
        const rise = Math.sin(Math.PI * u) ** 2;
        const pitch = mix(mix(depart, arrive, progress), lift, rise);
        direction.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        // Interpolate distance logarithmically so small targets recede gradually.
        const base = u < .5 ? a.radius * a.shot.range[1] : b.radius * b.shot.range[0];
        position.copy(target).addScaledVector(direction, base * Math.pow(high / base, rise));
        return progress;
    }

    function planTransfer(a, b, bodies) {
        const from = orbitDirection(a, 1, new THREE.Vector3());
        const to = orbitDirection(b, 0, new THREE.Vector3());
        const start = Math.atan2(from.x, from.z);
        const turn = Math.atan2(to.x, to.z) - start;
        const range = Math.max(a.radius * a.shot.range[1], b.radius * b.shot.range[0]);
        const high = range * 1.24 + a.point.distanceTo(b.point) * .74;
        const leg = a.transfer = {
            start, turn:Math.atan2(Math.sin(turn), Math.cos(turn)),
            depart:Math.asin(from.y), arrive:Math.asin(to.y), high, lift:.83
        };
        // Test swept segments, not only their endpoints. Try a slightly
        // steeper or shallower arc if enlarged scenery crosses the path.
        const line = new THREE.Line3(), target = new THREE.Vector3(), closest = new THREE.Vector3();
        const samples = Array.from({length:49}, () => new THREE.Vector3());
        const bounds = new THREE.Box3();
        let best = -Infinity, bestLift = leg.lift;
        for (const lift of [.83, 1.06, .62, 1.22, .45]) {
            leg.lift = lift;
            let clearance = .18;
            samples.forEach((p, j) => travel(a, b, j / (samples.length - 1), p, target));
            bounds.setFromPoints(samples);
            for (const {point, size} of bodies) {
                if (bounds.distanceToPoint(point) > size + .18) continue;
                for (let j = 1; j < samples.length; j++) {
                    line.set(samples[j-1], samples[j]);
                    line.closestPointToPoint(point, true, closest);
                    clearance = Math.min(clearance, closest.distanceTo(point) - size);
                }
            }
            if (clearance >= .18) return;
            if (clearance > best) { best = clearance; bestLift = lift; }
        }
        leg.lift = bestLift;
    }

    // Count successful playback separately from a request to listen.
    // Deduplicate resumes and replay per tab session, station, language and source.
    function logVoyage(action, index, source) {
        const params = {language:language(), route:itinerary};
        if (Number.isInteger(index) && index>=0 && index<stops.length) params.stop_index = ids[index];
        if (source) params.source = source;
        const key = ['voyage',itinerary,action,params.language,params.stop_index,source].join('-');
        window.SiteAnalytics?.behaviorOnce?.(key,'voyage',action,params);
    }

    function recordingFor(index) {
        const catalogue = window.VoyageGuides?.audio;
        const entries = catalogue && Array.isArray(catalogue[language()]) ? catalogue[language()] : null;
        const source = entries?.[ids[index]];
        return typeof source === 'string' && source.trim() ? source.trim() : null;
    }

    function hasRecording() {
        const entries = window.VoyageGuides?.audio?.[language()];
        return Array.isArray(entries) && entries.some(source => typeof source === 'string' && source.trim());
    }

    function guideFor(index) {
        const text = window.VoyageGuides?.[language()]?.[ids[index]];
        return typeof text === 'string' && text.trim() ? text.trim() : '';
    }

    function stopAudioAndSpeech() {
        if (activeAudio) {
            activeAudio.onended = null;
            activeAudio.onerror = null;
            activeAudio.pause();
            activeAudio.removeAttribute('src');
            activeAudio.load?.();
            activeAudio = null;
        }
        deviceSeconds = 0;
        if (synth) synth.cancel();
    }

    function duckMusic() {
        const music = byId('background-music');
        if (!music || savedMusicVolume !== null) return;
        savedMusicVolume = Number.isFinite(music.volume) ? music.volume : 1;
        music.volume = Math.max(0, savedMusicVolume * .15);
    }

    function restoreMusic() {
        const music = byId('background-music');
        if (!music || savedMusicVolume === null) return;
        music.volume = savedMusicVolume;
        savedMusicVolume = null;
    }

    function stopSpeaking({restore = true} = {}) {
        narrationToken += 1;
        stopAudioAndSpeech();
        if (restore) restoreMusic();
    }

    function voiceList() {
        return canSpeak ? (synth.getVoices?.() || []) : [];
    }

    function languageMatches(voiceItem) {
        const wanted=language();
        const tag=String(voiceItem?.lang || '').replaceAll('_','-').toLowerCase();
        if (tag.split('-')[0]!==wanted) return false;
        // Simplified Chinese guides use Mandarin even on multilingual devices.
        return wanted!=='zh' || !/(?:^|-)(?:hk|mo|yue)(?:-|\s|$)|cantonese|粤语|廣東話/i.test(tag+' '+voiceItem?.name);
    }

    function naturalScore(voiceItem) {
        const name = String(voiceItem?.name || '').toLowerCase();
        // Explicit quality tiers take precedence over vendor names.
        const tier=/natural|neural|premium|自然语音|高品质|cao cấp/.test(name)?4:
            /enhanced|增强|進階/.test(name)?3:/online/.test(name)?2:/google/.test(name)?1:0;
        return tier*10 + (language()==='zh' && /zh[-_]cn/i.test(voiceItem.lang) ? 1:0);
    }

    function bestVoice() {
        const all = voiceList();
        const matching = all.filter(languageMatches);
        return matching.slice().sort((a, b) => naturalScore(b) - naturalScore(a))[0] || null;
    }

    function voiceKey(item) {
        return 'browser:'+item.lang+':'+(item.voiceURI||item.name);
    }
    function selectedBrowserVoice() {
        const all = voiceList();
        if (voiceChoice!=='auto') {
            const selected = all.find(item=>languageMatches(item)&&voiceKey(item)===voiceChoice);
            if (selected) return selected;
        }
        return bestVoice();
    }

    function updateVoiceStatus(message = '') {
        const status = byId('journey-voice-status');
        if (status) status.textContent = message || copy('ready');
    }

    function recordingStatus() {
        const seconds = window.VoyageGuides?.seconds?.[language()]?.[ids[current]];
        if (!seconds) return copy('recorded');
        return Math.round(seconds) + ' ' + SiteLanguage.phrase(['s','秒','s','s','giây','s']);
    }

    function estimateNarrationSeconds(index) {
        const text = guideFor(index);
        if (!text) return 0;
        const count = language() === 'zh' ? text.replace(/\s/g, '').length / 4 : text.trim().split(/\s+/).length / 2.15;
        return Math.max(6, Math.min(28, count));
    }

    // Keep the orbit moving through the sentence. Use the media clock so a
    // pause, buffering or a change of camera speed cannot cut off the ending.
    function secondsToSpeak() {
        if (!voice || current < 0 || spokenStop === current) return 0;
        if (deviceSeconds) {
            // Web Speech has no duration. Leave room for slower voices, with a
            // finite wait if the platform never dispatches the end event.
            return voiceElapsed < 36 ? Math.max(.5, deviceSeconds - voiceElapsed) : 0;
        }
        const audio = activeAudio;
        if (!audio) return 0;
        const length = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : stationSeconds[current];
        if (!length || voiceElapsed > length + 10) return 0;
        return Math.max(.12, length - (audio.currentTime || 0));
    }

    function timeToDeparture() {
        const start = current * segment;
        // Starting narration during a transfer should never rewind the rail.
        return Math.min(duration, start + (elapsed < start + dwell ? dwell : segment)) - elapsed;
    }

    function pauseSpeaking() {
        if (!voice) return;
        // Keep the same buffered clip. Reloading and seeking can restart a
        // sentence on networks or servers that do not support byte ranges.
        if (!activeAudio) return stopSpeaking();
        clipPaused = true;
        activeAudio.pause();
        restoreMusic();
    }

    function saveClip() {
        if (activeAudio && voiceChoice === 'auto' && activeAudio.currentTime > 0) {
            resumeClip = {index:current, source:recordingFor(current), seconds:activeAudio.currentTime};
        }
    }

    function startClip(audio) {
        // A frozen page can keep its Audio object but lose the media clock.
        // Restore either that object or the new one from a cold history load.
        const position = resumeClip;
        resumeClip = null;
        if (position?.index === current && position.source === recordingFor(current)) {
            const seek = () => {
                if (activeAudio !== audio || Math.abs(audio.currentTime - position.seconds) < .15) return;
                try { audio.currentTime = position.seconds; } catch { /* Stream is not seekable. */ }
            };
            seek();
            if (!audio.readyState) audio.addEventListener?.('loadedmetadata', seek, {once:true});
        }
        clipPaused = false;
        const pending = audio.play();
        pending?.catch(error => {
            // A pause or a station change can abort an in-flight play().
            if (audio !== activeAudio || error?.name === 'AbortError') return;
            audio.onerror?.();
        });
    }

    function resumeSpeaking() {
        if (!voice || current < 0 || spokenStop === current || deviceSeconds) return;
        if (!activeAudio) return narrate(current, true);
        if (clipPaused || activeAudio.paused) {
            duckMusic();
            updateVoiceStatus(recordingStatus());
            startClip(activeAudio);
        }
    }

    function refreshVoiceOptions() {
        if (!narrationUI) return;
        const select = byId('journey-voice-select');
        const all = voiceList();
        select.replaceChildren();
        const recording = recordingFor(current ?? 0);
        const phrase=(...values)=>SiteLanguage.phrase(values);
        select.add(new Option(recording ? copy('recorded') : copy('automatic'), 'auto'));
        const candidates = all.filter(languageMatches).sort((a,b)=>naturalScore(b)-naturalScore(a));
        if(recording && candidates.length)select.add(new Option(phrase('Device voice','设备语音 · 优选','Voz do dispositivo','Voz del dispositivo','Giọng thiết bị','Voix de l’appareil'),'device'));
        for (const item of candidates) {
            select.add(new Option(`${item.name || 'Browser voice'} · ${item.lang || language()}`, voiceKey(item)));
        }
        if (voiceChoice==='auto' && !voice && candidates.length) {
            let saved;
            try { saved=localStorage.getItem('voyage-voice-'+language()); }
            catch (_) { /* Selection still works for this visit. */ }
            if (saved && [...select.options].some(option=>option.value===saved)) voiceChoice=saved;
        }
        if (![...select.options].some(option => option.value === voiceChoice)) voiceChoice = 'auto';
        select.value = voiceChoice;
        const timings = voiceChoice === 'auto' && window.VoyageGuides?.seconds?.[language()];
        stationSeconds = stops.map((_, i) => (timings && recordingFor(i) && timings[ids[i]]) || estimateNarrationSeconds(i));
        if (current >= 0) byId('journey-guide-text').textContent = guideFor(current) || copy('guideMissing');
        select.hidden = !canSpeak || candidates.length < (recording?1:2) || !guideExpanded;
        byId('journey-voice-label').hidden = select.hidden;
        select.closest('.journey-voice-tools').hidden = !guideExpanded ? !!recording || candidates.length>0 : !!recording && !candidates.length;
        const chosen = selectedBrowserVoice();
        if (recording && voiceChoice === 'auto') updateVoiceStatus(recordingStatus());
        else if (!canSpeak || !chosen) updateVoiceStatus(copy('unavailable'));
        else if (naturalScore(chosen) >= 10) updateVoiceStatus(copy('natural'));
        else updateVoiceStatus(copy('device'));
        if (voiceButton && active()) {
            voiceButton.disabled = !recording && !chosen;
            if (!voiceButton.disabled) voiceButton.title = voice ? copy('narrationOn') : copy('narration');
            if (voiceButton.disabled && voice) {
                voice = false;
                stopSpeaking();
                voiceButton.setAttribute('aria-pressed', 'false');
                voiceButton.title = copy('unavailable');
            }
        }
    }

    let framing;
    function measureViewport() {
        const journey = byId('journey');
        if (!active() || journey.hidden) return;
        viewTop = journey.querySelector('.journey-header').getBoundingClientRect().bottom;
        viewBottom = journey.querySelector('.journey-caption').getBoundingClientRect().top;
    }

    function ensureNarrationUI() {
        if (narrationUI) return;
        const journey = byId('journey');
        const deck = journey.querySelector('.journey-deck');
        narrationUI = document.createElement('section');
        narrationUI.className = 'journey-narration';
        narrationUI.innerHTML = `<button type="button" id="journey-guide-toggle" class="journey-guide-toggle" aria-expanded="false" aria-controls="journey-guide-panel"></button>
            <div id="journey-guide-panel" class="journey-guide-panel" hidden role="region" aria-labelledby="journey-guide-toggle"><p id="journey-guide-text"></p></div>
            <div class="journey-voice-tools"><label for="journey-voice-select" id="journey-voice-label"></label><select id="journey-voice-select"></select><span id="journey-voice-status" role="status" aria-live="polite"></span></div>`;
        journey.insertBefore(narrationUI, deck);
        ensureStationPicker();
        // Measure only on a layout change, never in the WebGL render loop.
        if (window.ResizeObserver) {
            const observer = new ResizeObserver(measureViewport);
            for (const item of journey.children) observer.observe(item);
        }
        window.addEventListener('resize', measureViewport);
        byId('journey-guide-toggle').addEventListener('click', () => {
            guideExpanded = !guideExpanded;
            byId('journey-guide-panel').hidden = !guideExpanded;
            journey.classList.toggle('reading-guide',guideExpanded);
            byId('journey-guide-toggle').setAttribute('aria-expanded', String(guideExpanded));
            updateLabels();
        });
        byId('journey-voice-select').addEventListener('change', event => {
            voiceChoice = event.target.value;
            try { localStorage.setItem('voyage-voice-'+language(),voiceChoice); } catch (_) { /* Optional setting. */ }
            refreshVoiceOptions();
            if (voice) narrate(current, true);
        });
        if (synth?.addEventListener) synth.addEventListener('voiceschanged', refreshVoiceOptions);
        updateLabels();
    }

    function showVoiceUnavailable() {
        deviceSeconds = 0;
        voice = false;
        voiceButton.setAttribute('aria-pressed', 'false');
        updateLabels();
        updateVoiceStatus(copy('unavailable'));
        restoreMusic();
        showToast(pick('Voice unavailable. Captions remain on.', '当前设备无法朗读，已保留字幕。'));
    }

    function speakWithBrowser(index, token, source='device') {
        const selected = selectedBrowserVoice();
        const text = guideFor(index);
        if (!text || !canSpeak || !selected) return showVoiceUnavailable();
        voiceElapsed = 0;
        deviceSeconds = estimateNarrationSeconds(index);
        byId('journey-guide-text').textContent=text;
        const speech = new SpeechSynthesisUtterance(text);
        speech.voice = selected;
        speech.lang = selected.lang || localeTag();
        speech.rate = language()==='zh' ? 1 : language()==='vi' ? .96 : .92;
        speech.pitch = 1;
        speech.onstart = () => {
            if (token === narrationToken) logVoyage('listen_start',index,source);
        };
        speech.onend = () => {
            if (token !== narrationToken) return;
            spokenStop = index;
            deviceSeconds = 0;
            restoreMusic();
            logVoyage('listen_complete',index,source);
        };
        speech.onerror = event => {
            if (token !== narrationToken || ['canceled','interrupted'].includes(event.error)) return;
            showVoiceUnavailable();
            restoreMusic();
        };
        updateVoiceStatus(naturalScore(selected) >= 10 ? copy('natural') : copy('device'));
        try { synth.speak(speech); }
        catch (_) { showVoiceUnavailable(); restoreMusic(); }
    }

    function playRecording(index, source, token) {
        const audio = new Audio(source);
        audio.preload = 'none';
        audio.playsInline = true;
        activeAudio = audio;
        let failed = false;
        const rememberDuration = () => {
            if (activeAudio === audio && Number.isFinite(audio.duration) && audio.duration > 0) stationSeconds[index] = audio.duration;
        };
        if (audio.readyState >= 1) rememberDuration();
        else audio.addEventListener?.('loadedmetadata', rememberDuration, {once:true});
        const fallbackToBrowser = () => {
            if (failed || token !== narrationToken) return;
            failed = true;
            audio.onended = null;
            audio.onerror = null;
            audio.pause();
            audio.removeAttribute('src');
            audio.load?.();
            if (activeAudio === audio) activeAudio = null;
            if (document.hidden || clipPaused) return;
            speakWithBrowser(index, token, 'fallback');
        };
        updateVoiceStatus(recordingStatus());
        audio.onplaying = () => {
            if (token === narrationToken && activeAudio === audio) logVoyage('listen_start',index,'recorded');
        };
        audio.onended = () => {
            if (token !== narrationToken) return;
            activeAudio = null;
            spokenStop = index;
            restoreMusic();
            logVoyage('listen_complete',index,'recorded');
        };
        audio.onerror = fallbackToBrowser;
        startClip(audio);
    }

    function narrate(index, force = false) {
        if (!voice || !active() || (!playing && !force) || document.hidden || scrubbing) return;
        stopSpeaking({restore:false});
        const token = narrationToken;
        voiceElapsed = 0;
        spokenStop = -1;
        duckMusic();
        const source = voiceChoice === 'auto' ? recordingFor(index) : null;
        if (source) {
            playRecording(index, source, token);
        }
        else speakWithBrowser(index, token);
    }

    function caption(index, speak = true) {
        current = index;
        const line = stops[index];
        byId('journey-step').value = String(index);
        byId('journey-title').textContent = stationName(index);
        byId('journey-text').textContent = SiteLanguage.phrase(line.slice(2));
        stationLink(ids[index]);
        if (narrationUI) {
            byId('journey-guide-panel').scrollTop = 0;
            refreshVoiceOptions();
        }
        byId('journey-prev').disabled = index === 0;
        byId('journey-next').disabled = index === stops.length - 1;
        if (speak) narrate(index);
    }

    function updatePlay() {
        const resume = SiteLanguage.phrase(['Resume','继续','Retomar','Seguir','Tiếp tục','Reprendre']);
        play.textContent = elapsed >= duration ? pick('Replay','重播') : playing ? pick('Pause','暂停') :
            returning ? resume : pick('Play','播放');
        if (!playing && voice) updateVoiceStatus(copy('paused'));
    }

    function updateLabels() {
        if (!narrationUI) return;
        const toggle = byId('journey-guide-toggle');
        toggle.textContent = guideExpanded ? copy('hideGuide') : copy('guide');
        byId('journey-voice-label').textContent = copy('voiceLabel');
        if (voiceButton) {
            voiceButton.textContent = copy('narration');
            voiceButton.title = voice ? copy('narrationOn') : copy('narration');
        }
        refreshStationPicker();
        refreshVoiceOptions();
    }

    function toggle() {
        returning = false;
        if (elapsed >= duration) { elapsed = 0; current = -1; spokenStop = -1; }
        playing = !playing;
        logVoyage(playing ? 'resume' : 'pause');
        if (playing && current >= 0) resumeSpeaking();
        else pauseSpeaking();
        updatePlay();
    }

    function frame(dt) {
        if (!snapshot) return;
        if (playing && !document.hidden && !scrubbing) {
            const rate = Number(speed.value);
            // A long main-thread stall must not skip a station, even at 4x.
            dt = Math.min(dt, .25);
            const speechLeft = secondsToSpeak();
            if (speechLeft) voiceElapsed += dt;
            let step = dt * rate;
            if (speechLeft) {
                // Distribute the remaining arc over the remaining audio. Even a
                // long frame must leave a little track until the end event.
                step = Math.min(step, timeToDeparture() * dt / (speechLeft + dt));
            }
            elapsed = Math.min(duration, elapsed + step);
        }
        if (elapsed >= duration && playing) {
            playing = false;
            if (!scrubbing && dt>0) logVoyage('complete');
            updatePlay();
            stopSpeaking();
        }
        const i = Math.min(stops.length - 1, Math.floor(elapsed / segment));
        const a = route[i], b = route[Math.min(i + 1, route.length - 1)];
        const t = elapsed - i * segment;
        if (i !== current) {
            caption(i);
            // The observer fires after the first paint. Measure once now to
            // avoid a jump when entering a tour or jumping to a new station.
            measureViewport();
        }
        const flight = placeCamera(a, b, t);
        camera.lookAt(controls.target);
        // Fit the largest shot to the unobstructed sky. In landscape on
        // phones the controls occupy a column to the right of the subject.
        const side = innerHeight <= 540 && innerWidth > innerHeight;
        const bottom = viewBottom || innerHeight * .63;
        const top = viewTop || 54;
        const height = side ? innerHeight : Math.max(65, bottom - top);
        const width = side ? innerWidth * .48 : innerWidth;
        const center = side ? innerHeight * .5 : Math.min(innerHeight * .42, (top + bottom) * .5);
        const size = Math.min(width * .86, height * .90, innerHeight * .69);
        // Ease small caption-height changes during playback. Reframe a
        // deliberate seek or orientation change immediately.
        if (!framing || !dt || !playing || framing.w !== innerWidth || framing.h !== innerHeight) {
            framing = {w:innerWidth, h:innerHeight, center, size};
        } else {
            const blend = 1 - Math.exp(-9 * dt);
            framing.size = mix(framing.size, size, blend);
            framing.center = mix(framing.center, center, blend);
        }
        camera.zoom = 1.58 * framing.size / innerHeight;
        camera.setViewOffset(innerWidth, innerHeight, side ? innerWidth * .25 : 0,
            innerHeight * .5 - framing.center, innerWidth, innerHeight);
        progress.value = String(Math.round(elapsed * 1000 / duration));
        const km = a.total + (b.total - a.total) * flight;
        const rate = Number(speed.value);
        let remaining = (duration - elapsed) / rate;
        if (voice && current >= 0 && elapsed < duration) {
            remaining += Math.max(0, secondsToSpeak() - timeToDeparture() / rate);
            for (let next = current + 1; next < stops.length; next++) {
                remaining += Math.max(0, stationSeconds[next] - dwell / rate);
            }
        }
        const seconds = Math.ceil(remaining);
        byId('journey-distance').textContent = isZh() ? '示意航程 ≈ ' + (km / 1e8).toFixed(2) + ' 亿千米'
            : distanceLabel + ' ≈ ' + (km / 1e6).toFixed(1) + ' M km';
        byId('journey-eta').textContent = pick('Time left ', '剩余 ') + Math.floor(seconds/60) + ':' + String(seconds % 60).padStart(2,'0');
    }

    function setRoute(name) {
        snapshot.releaseRock?.();
        snapshot.releaseRock = null;
        resumeClip = null;
        returning = false;
        itinerary = name;
        ids = itineraries[name];
        stops = ids.map(id => catalogue[id]);
        duration = segment * (stops.length - 1) + dwell;
        elapsed = 0;
        current = spokenStop = -1;
        route = buildRoute();
        if (narrationUI) refreshStationPicker();
    }

    function checkpoint() {
        if (!active()) return null;
        saveClip();
        return {...snapshot.home, voyage:{
            route:itinerary, elapsed, rate:speed.value, instant:SolarTimeline.time(),
            guide:guideExpanded, scroll:byId('journey-guide-panel')?.scrollTop || 0,
            voice, clip:resumeClip, spokenStop, language:language()
        }};
    }

    function begin(saved = null) {
        if (active()) return;
        directEntryPending = false;
        clearTimeout(directEntryTimer);
        scrubbing = false;
        viewTop = viewBottom = 0;
        spokenStop = -1;
        snapshot = {
            home:captureExplorerView(),
            mode: SolarTimeline.mode(), instant: SolarTimeline.time(), scale: scaleMode,
            position: camera.position.clone(), target: controls.target.clone(), tracked: trackedObject,
            min: controls.minDistance, starMap: starMapEnabled, wasFlying: isTransitioningCamera,
            lines: orbitLines.filter(line => line.visible)
        };
        snapshot.lines.forEach(line => { line.visible = false; });
        releaseTracking();
        controls.enabled = false;
        window.SKY_EXPLORER.setStarMapEnabled(false);
        scaleMode = 'artistic';
        SolarTimeline.set(saved?.instant ?? snapshot.instant ?? Date.now());
        applyScaleMode();
        const requestedRoute = saved?.route || new URLSearchParams(location.search).get('voyage');
        setRoute(requestedRoute === 'full' ? 'full' : 'short');
        playing = !saved && !matchMedia('(prefers-reduced-motion: reduce)').matches;
        ensureNarrationUI();
        if (saved) {
            elapsed = Math.max(0,Math.min(duration,saved.elapsed));
            if ([...speed.options].some(option => option.value === saved.rate)) speed.value = saved.rate;
            if (saved.guide && !guideExpanded) byId('journey-guide-toggle').click();
            voice = !!saved.voice;
            voiceButton.setAttribute('aria-pressed', String(voice));
            if (voice && saved.language === language()) {
                resumeClip = saved.clip;
                spokenStop = saved.spokenStop;
            }
            returning = true;
        }
        voiceButton.hidden = false;
        if (!saved) logVoyage('open');
        voiceButton.disabled = !canSpeak && !hasRecording();
        document.body.classList.add('journey-active');
        byId('journey').hidden = false;
        updatePlay();
        frame(0);
        refreshVoiceOptions();
        if (saved) {
            updatePlay();
            byId('journey-guide-panel').scrollTop = saved.scroll;
        }
        play.focus({preventScroll:true});
    }

    function exit() {
        if (!snapshot) return;
        resumeClip = null;
        stopSpeaking();
        const old = snapshot;
        old.releaseRock?.();
        logVoyage('exit',current);
        snapshot = null;
        voice = false;
        voiceButton.setAttribute('aria-pressed','false');
        byId('journey').hidden = true;
        document.body.classList.remove('journey-active');
        guideExpanded = false;
        byId('journey').classList.remove('reading-guide');
        if (narrationUI) {
            byId('journey-guide-panel').hidden = true;
            byId('journey-guide-toggle').setAttribute('aria-expanded', 'false');
        }
        old.lines.forEach(line => { line.visible = true; });
        scaleMode = old.scale;
        if (old.mode === 'off') SolarTimeline.clear();
        else SolarTimeline.set(old.mode === 'now' ? Date.now() : old.instant, old.mode);
        applyScaleMode();
        window.SKY_EXPLORER.setStarMapEnabled(old.starMap);
        controls.enabled = true;
        controls.minDistance = old.min;
        controls.target.copy(old.target);
        camera.position.copy(old.position);
        trackedObject = old.tracked;
        if (trackedObject) {
            const newTarget = vector(trackedObject);
            trackedObject.userData._lastPos = newTarget.clone();
            if (old.wasFlying) flyCameraToObject(trackedObject, trackedObject.userData, 450);
            else {
                camera.position.add(newTarget.clone().sub(old.target));
                controls.target.copy(newTarget);
            }
        } else if (lastInspected?.kind === 'sky') {
            flyCameraToSkyItem(lastInspected.data, 350);
        }
        frameExplorerView();
        if (new URLSearchParams(location.search).has('voyage')) {
            const cleanUrl = new URL(location.href);
            cleanUrl.searchParams.delete('voyage');
            history.replaceState(history.state, '', cleanUrl.href);
        }
        byId('journey-open').focus({preventScroll:true});
    }

    let scrubbing = false;
    function seek(value) {
        returning = false;
        resumeClip = null;
        stopSpeaking();
        spokenStop = -1;
        const previous = current;
        elapsed = Math.min(duration, Math.max(0, value));
        frame(0);
        updatePlay();
        if (voice && (!playing || previous === current) && !scrubbing && elapsed < duration) narrate(current, true);
    }
    routePicker.onclick = event => {
        const next = event.target.closest('button')?.value;
        if (!active() || !Object.hasOwn(itineraries, next) || itinerary === next) return;
        stopSpeaking();
        setRoute(next);
        const url = new URL(location.href);
        url.searchParams.set('voyage', itinerary === 'full' ? 'full' : '1');
        history.replaceState(history.state, '', url);
        logVoyage('route');
        updatePlay();
        frame(0);
    };
    function pauseForExcursion() {
        saveClip();
        returning = true;
        playing = false;
        pauseSpeaking();
        updatePlay();
        logVoyage('explore', current);
    }
    explore.addEventListener('click', pauseForExcursion);
    explore.addEventListener('auxclick', event => {
        if (event.button === 1) pauseForExcursion();
    });
    byId('journey-open').onclick = () => begin();
    byId('journey-exit').onclick = exit;
    function visitStation(index) {
        if (index !== current) logVoyage('select',index);
        seek(index * segment);
    }
    byId('journey-prev').onclick = () => visitStation(current - 1);
    byId('journey-next').onclick = () => visitStation(current + 1);
    progress.oninput = () => {
        scrubbing = true;
        seek(Number(progress.value) * duration / 1000);
    };
    progress.onchange = () => {
        scrubbing = false;
        if (voice && current >= 0 && elapsed < duration) narrate(current, true);
    };
    progress.onpointercancel = progress.onblur = () => {
        if (scrubbing) progress.onchange();
    };
    play.onclick = toggle;
    voiceButton.onclick = () => {
        resumeClip = null;
        stopSpeaking();
        voice = !voice;
        if(voice) logVoyage('listen');
        voiceButton.setAttribute('aria-pressed', String(voice));
        updateLabels();
        if (voice) narrate(current, true);
    };
    document.addEventListener('visibilitychange', () => {
        if (!active()) return;
        if (document.hidden) pauseSpeaking();
        else if (playing) resumeSpeaking();
    });
    window.addEventListener('pagehide', event => {
        if (active()) event.persisted ? pauseSpeaking() : stopSpeaking();
    });
    document.addEventListener('keydown', event => {
        if (!active()) return;
        if (event.key === 'Escape') { event.preventDefault(); exit(); }
        else if (event.code === 'Space' && !event.target.closest('button,input,select,a')) { event.preventDefault(); toggle(); }
    });
    function refreshLocale() {
        if (!snapshot) return;
        stopSpeaking();
        voiceChoice = 'auto';
        spokenStop = -1;
        if (current >= 0) caption(current, voice && playing);
        updatePlay();
        updateLabels();
        frame(0);
    }

    // The language picker can be used after the voyage has opened. Keep the
    // compact station control in the same language without touching playback.
    window.addEventListener('site-language-change', refreshStationPicker);

    function queueDirectEntry() {
        if (!directEntryPending) return;
        const deadline=Date.now()+120000;
        const attempt = () => {
            if (!directEntryPending || active()) return;
            const screen = byId('loading-screen');
            if (Date.now()>deadline||screen?.classList.contains('failed')||screen?.dataset.state==='failed') return;
            const ready = screen?.hidden === true && window.SKY_EXPLORER && window.SolarTimeline && document.querySelector('canvas');
            if (ready) {
                directEntryPending = false;
                directEntryTimer = null;
                begin();
                return;
            }
            directEntryTimer = setTimeout(attempt, 120);
        };
        attempt();
    }

    queueDirectEntry();

    function restore(saved) {
        if (saved && Object.hasOwn(itineraries,saved.route) && Number.isFinite(saved.elapsed)) begin(saved);
    }
    return { active, frame, refreshLocale, checkpoint, restore };
})();
