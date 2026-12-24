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
        en: { guide:'Open full guide', hideGuide:'Hide full guide', narration:'Narration', narrationOn:'Narration on', voiceLabel:'Voice', automatic:'Automatic', recorded:'Recorded narration', natural:'Natural browser voice', device:'Device voice · captions remain available', unavailable:'Voice unavailable · captions remain on', paused:'Narration paused', ready:'Choose narration to hear this guide', guideMissing:'No extended guide is available in this language.' },
        zh: { guide:'展开完整解说', hideGuide:'收起完整解说', narration:'AI 解说', narrationOn:'AI 解说已开启', voiceLabel:'声音', automatic:'自动选择', recorded:'AI 录音', natural:'自然浏览器声音', device:'设备声音 · 可继续使用字幕', unavailable:'声音不可用 · 已保留字幕', paused:'解说已暂停', ready:'打开解说即可听到这一站的引导', guideMissing:'当前语言暂时没有完整解说。' },
        es: { guide:'Abrir guía completa', hideGuide:'Ocultar guía completa', narration:'Narración', narrationOn:'Narración activada', voiceLabel:'Voz', automatic:'Automática', recorded:'Narración grabada', natural:'Voz natural del navegador', device:'Voz del dispositivo · los subtítulos siguen disponibles', unavailable:'Voz no disponible · se mantienen los subtítulos', paused:'Narración en pausa', ready:'Activa la narración para escuchar esta guía' },
        pt: { guide:'Abrir guia completa', hideGuide:'Ocultar guia completa', narration:'Narração', narrationOn:'Narração ativada', voiceLabel:'Voz', automatic:'Automática', recorded:'Narração gravada', natural:'Voz natural do navegador', device:'Voz do dispositivo · as legendas continuam disponíveis', unavailable:'Voz indisponível · as legendas continuam', paused:'Narração pausada', ready:'Ative a narração para ouvir esta orientação' },
        fr: { guide:'Ouvrir le guide complet', hideGuide:'Masquer le guide complet', narration:'Narration', narrationOn:'Narration activée', voiceLabel:'Voix', automatic:'Automatique', recorded:'Narration enregistrée', natural:'Voix naturelle du navigateur', device:'Voix de l’appareil · les sous-titres restent disponibles', unavailable:'Voix indisponible · les sous-titres restent visibles', paused:'Narration en pause', ready:'Activez la narration pour écouter ce guide' },
        vi: { guide:'Mở hướng dẫn đầy đủ', hideGuide:'Thu gọn hướng dẫn', narration:'Giọng AI', narrationOn:'Đã bật thuyết minh AI', voiceLabel:'Giọng đọc', automatic:'Tự động', recorded:'Bản thu AI', natural:'Giọng tự nhiên của trình duyệt', device:'Giọng của thiết bị · vẫn có phụ đề', unavailable:'Không có giọng đọc · vẫn giữ phụ đề', paused:'Đã tạm dừng thuyết minh', ready:'Bật thuyết minh để nghe hướng dẫn này' }
    };
    const stationNames = {
        en: ['Earth', 'Mars', 'Asteroid belt', 'Jupiter', 'Saturn'],
        zh: ['地球', '火星', '小行星带', '木星', '土星'],
        pt: ['Terra', 'Marte', 'Cinturão de asteroides', 'Júpiter', 'Saturno'],
        es: ['Tierra', 'Marte', 'Cinturón de asteroides', 'Júpiter', 'Saturno'],
        fr: ['Terre', 'Mars', 'Ceinture d’astéroïdes', 'Jupiter', 'Saturne'],
        vi: ['Trái Đất', 'Sao Hỏa', 'Vành đai tiểu hành tinh', 'Sao Mộc', 'Sao Thổ']
    };
    const stationPickerLabels = {
        en: 'Choose a voyage stop', zh: '选择旅行站点', pt: 'Escolha uma parada',
        es: 'Elige una parada', fr: 'Choisir une étape', vi: 'Chọn điểm dừng'
    };
    const copy = key => (interfaceCopy[language()] || interfaceCopy.en)[key] || interfaceCopy.en[key];
    const stops = [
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
            '远看连成一片的土星环，其实由无数冰粒组成。每一粒冰都沿着自己的轨道绕土星飞行。']
    ];
    const segment = 18, dwell = 10, baseDuration = segment * (stops.length - 1) + dwell;
    let duration = baseDuration;
    let snapshot = null, route, elapsed, playing, current, voice = false;
    let narrationUI = null, guideExpanded = false, voiceChoice = 'auto';
    let activeAudio = null, narrationToken = 0, savedMusicVolume = null, pausedNarration = null, tailExtendedFor = 0;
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
    const directEntry = new URLSearchParams(location.search).get('voyage') === '1';
    let directEntryPending = directEntry;
    let directEntryTimer = null;

    function stationName(index) {
        const names = stationNames[language()] || stationNames.en;
        return names[index] || stationNames.en[index] || '';
    }

    function refreshStationPicker() {
        const picker = byId('journey-step');
        if (!picker || picker.tagName !== 'SELECT') return;
        const value = picker.value;
        picker.replaceChildren(...stops.map((_, index) => {
            const option = new Option(`${String(index + 1).padStart(2, '0')} / 05 · ${stationName(index)}`, String(index));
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

    function buildRoute() {
        const jd = SkyEphemeris.julianDate(new Date(SolarTimeline.time()));
        let total = 0, last;
        const mars = vector(findCelestialObject('Mars').mesh);
        const jupiter = vector(findCelestialObject('Jupiter').mesh);
        const mid = mars.clone().lerp(jupiter, .5).setLength(51);
        let rock, closest = Infinity;
        for (const body of celestialObjects) {
            if (!body.mesh.userData.simulated || body.radius < .095) continue;
            const score = vector(body.mesh).distanceTo(mid);
            if (score < closest) { rock = body; closest = score; }
        }
        return stops.map(([name], i) => {
            const belt = i === 2;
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
            const offset = point.clone().normalize().negate().applyAxisAngle(up, -.75);
            offset.y += i === 4 ? .57 : .27;
            offset.setLength(radius * (i === 4 ? 6.6 : belt ? 5.8 : 3.7));
            return { point, offset, total };
        });
    }

    // Count successful playback separately from a request to listen.
    // Deduplicate resumes and replay per tab session, station, language and source.
    function logVoyage(action, index, source) {
        const params = {language:language()};
        if (Number.isInteger(index) && index>=0 && index<stops.length) params.stop_index = index;
        if (source) params.source = source;
        const key = ['voyage',action,params.language,params.stop_index,source].join('-');
        window.SiteAnalytics?.behaviorOnce?.(key,'voyage',action,params);
    }

    function recordingFor(index) {
        const catalogue = window.VoyageGuides?.audio;
        const entries = catalogue && Array.isArray(catalogue[language()]) ? catalogue[language()] : null;
        const source = entries?.[index];
        return typeof source === 'string' && source.trim() ? source.trim() : null;
    }

    function hasRecording() {
        const entries = window.VoyageGuides?.audio?.[language()];
        return Array.isArray(entries) && entries.some(source => typeof source === 'string' && source.trim());
    }

    function guideFor(index, extended = false) {
        const guide = window.VoyageGuides;
        const entries = extended ? guide?.extended?.[language()] || guide?.[language()] : guide?.[language()];
        const text = entries?.[index];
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
        if (synth) synth.cancel();
    }

    function duckMusic() {
        const music = byId('background-music');
        if (!music || savedMusicVolume !== null) return;
        savedMusicVolume = Number.isFinite(music.volume) ? music.volume : 1;
        const level = ['zh','vi'].includes(language()) ? .15 : .24;
        music.volume = Math.max(0, savedMusicVolume * level);
    }

    function restoreMusic() {
        const music = byId('background-music');
        if (!music || savedMusicVolume === null) return;
        music.volume = savedMusicVolume;
        savedMusicVolume = null;
    }

    function stopSpeaking({restore = true, preserveAudio = false} = {}) {
        narrationToken += 1;
        if (preserveAudio && activeAudio && current >= 0 && !activeAudio.paused) {
            pausedNarration = {index:current, source:activeAudio.currentSrc || activeAudio.src, time:Math.max(0, Number(activeAudio.currentTime) || 0)};
        } else if (!preserveAudio) pausedNarration = null;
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

    function estimateNarrationSeconds(index) {
        const text = guideFor(index,true);
        if (!text) return 0;
        const count = language() === 'zh' ? text.replace(/\s/g, '').length / 4 : text.trim().split(/\s+/).length / 2.15;
        return Math.max(6, Math.min(28, count));
    }

    function extendForNarration(seconds, token) {
        if (current !== stops.length - 1 || token === tailExtendedFor || !Number.isFinite(seconds) || seconds <= 0) return;
        tailExtendedFor = token;
        const rate = Math.max(.5, Number(speed.value) || 1);
        duration = Math.max(duration, elapsed + (seconds + 1.2) * rate);
    }

    function pauseSpeaking() {
        if (!voice) return;
        stopSpeaking({preserveAudio:true});
    }

    function resumeSpeaking() {
        if (!voice || current < 0 || spokenStop === current || activeAudio) return;
        const saved = pausedNarration && pausedNarration.index === current ? pausedNarration : null;
        pausedNarration = null;
        narrate(current, true, saved);
    }

    function refreshVoiceOptions() {
        if (!narrationUI) return;
        const select = byId('journey-voice-select');
        const all = voiceList();
        select.replaceChildren();
        const recording = recordingFor(current ?? 0);
        const phrase=(...values)=>SiteLanguage.phrase(values);
        select.add(new Option(recording
            ?phrase('Short recording','完整解说 · 录音','Áudio curto','Audio breve','Bản thu đầy đủ','Version courte')
            :copy('automatic'), 'auto'));
        const candidates = all.filter(languageMatches).sort((a,b)=>naturalScore(b)-naturalScore(a));
        if(recording && candidates.length)select.add(new Option(phrase('Full guide · device','设备语音 · 优选','Guia completo · dispositivo','Guía completa · dispositivo','Giọng thiết bị','Guide complet · appareil'),'device'));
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
        if(current>=0) byId('journey-guide-text').textContent=guideFor(current,!voice||voiceChoice!=='auto'||!recording||!candidates.length)||copy('guideMissing');
        select.hidden = !canSpeak || candidates.length < (recording?1:2) || !guideExpanded;
        byId('journey-voice-label').hidden = select.hidden;
        select.closest('.journey-voice-tools').hidden = !guideExpanded ? !!recording || candidates.length>0 : !!recording && !candidates.length;
        const chosen = selectedBrowserVoice();
        if (recording && voiceChoice === 'auto') updateVoiceStatus(copy('recorded'));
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
        const measure = () => {
            if (!active() || journey.hidden) return;
            viewTop = journey.querySelector('.journey-header').getBoundingClientRect().bottom;
            viewBottom = journey.querySelector('.journey-caption').getBoundingClientRect().top;
        };
        if (window.ResizeObserver) {
            const observer = new ResizeObserver(measure);
            for (const item of journey.children) observer.observe(item);
        }
        window.addEventListener('resize', measure);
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
        voice = false;
        voiceButton.setAttribute('aria-pressed', 'false');
        updateLabels();
        updateVoiceStatus(copy('unavailable'));
        restoreMusic();
        showToast(pick('Voice unavailable. Captions remain on.', '当前设备无法朗读，已保留字幕。'));
    }

    function speakWithBrowser(index, token, source='device') {
        const selected = selectedBrowserVoice();
        const text = guideFor(index,true);
        if (!text || !canSpeak || !selected) return showVoiceUnavailable();
        extendForNarration(estimateNarrationSeconds(index), token);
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

    function playRecording(index, source, token, resumeAt = 0) {
        const audio = new Audio(source);
        audio.preload = 'none';
        audio.playsInline = true;
        activeAudio = audio;
        let failed = false;
        const setResumeTime = () => {
            if (resumeAt > 0) {
                try { audio.currentTime = resumeAt; } catch (_) { /* Metadata may not be ready yet. */ }
            }
            if (token !== narrationToken) return;
            if (Number.isFinite(audio.duration) && audio.duration > 0) extendForNarration(audio.duration - (Number(audio.currentTime) || 0), token);
        };
        if (audio.readyState >= 1) setResumeTime();
        else audio.addEventListener?.('loadedmetadata', setResumeTime, {once:true});
        const fallbackToBrowser = () => {
            if (failed || token !== narrationToken) return;
            failed = true;
            audio.onended = null;
            audio.onerror = null;
            audio.pause();
            audio.removeAttribute('src');
            audio.load?.();
            if (activeAudio === audio) activeAudio = null;
            speakWithBrowser(index, token, 'fallback');
        };
        updateVoiceStatus(copy('recorded'));
        audio.onplaying = () => {
            if (token === narrationToken && activeAudio === audio) logVoyage('listen_start',index,'recorded');
        };
        audio.onended = () => {
            if (token !== narrationToken) return;
            activeAudio = null;
            pausedNarration = null;
            spokenStop = index;
            restoreMusic();
            logVoyage('listen_complete',index,'recorded');
        };
        audio.onerror = fallbackToBrowser;
        const pending = audio.play();
        if (pending?.catch) pending.catch(fallbackToBrowser);
    }

    function narrate(index, force = false, resume = null) {
        if (!voice || !active() || (!playing && !force) || document.hidden || scrubbing) return;
        stopSpeaking({restore:false});
        const token = narrationToken;
        voiceElapsed = 0;
        spokenStop = -1;
        duckMusic();
        const source = voiceChoice === 'auto' ? recordingFor(index) : null;
        if (source) {
            byId('journey-guide-text').textContent=guideFor(index,!bestVoice());
            playRecording(index, source, token, resume?.time || 0);
        }
        else speakWithBrowser(index, token);
    }

    function caption(index, speak = true) {
        current = index;
        const line = stops[index];
        const stationPicker = byId('journey-step');
        if (stationPicker?.tagName === 'SELECT') stationPicker.value = String(index);
        else if (stationPicker) stationPicker.textContent = String(index + 1).padStart(2,'0') + ' / 05';
        byId('journey-title').textContent = pick(line[0], line[1]);
        byId('journey-text').textContent = pick(line[2], line[3]);
        if (narrationUI) {
            byId('journey-guide-text').textContent = guideFor(index) || copy('guideMissing');
            refreshVoiceOptions();
        }
        byId('journey-prev').disabled = index === 0;
        byId('journey-next').disabled = index === stops.length - 1;
        if (speak) narrate(index);
    }

    function updatePlay() {
        play.textContent = elapsed >= duration ? pick('Replay','重播') : playing ? pick('Pause','暂停') : pick('Play','播放');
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
        if (elapsed >= duration) { elapsed = 0; current = -1; duration = baseDuration; tailExtendedFor = 0; }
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
            const next = Math.min(duration, elapsed + dt * rate);
            const inProgress = voice && current >= 0 && spokenStop !== current && (activeAudio || synth?.speaking);
            // At high camera speeds let a sentence finish before flying away.
            // Explicit seeks always win. Bound waiting for a stalled media request.
            if (inProgress) voiceElapsed += dt;
            const holdUntil = current * segment + dwell;
            const withinLimit = inProgress && voiceElapsed < (activeAudio ? 14 : 24);
            if (withinLimit && current < stops.length - 1 && elapsed <= holdUntil) {
                elapsed = Math.min(next,holdUntil);
            } else if (withinLimit && next >= duration) {
                elapsed = Math.max(elapsed,duration - .01);
            } else elapsed = next;
        }
        if (elapsed >= duration && playing) {
            playing = false;
            if (!scrubbing && dt>0) logVoyage('complete');
            updatePlay();
            stopSpeaking();
        }
        const i = Math.min(stops.length - 1, Math.floor(elapsed / segment));
        const a = route[i], b = route[Math.min(i + 1, route.length - 1)];
        const t = i === stops.length - 1 ? Math.min(dwell,elapsed - i*segment) : elapsed % segment;
        const flight = ease(Math.max(0, (t - dwell) / (segment - dwell)));
        const arc = Math.sin(Math.PI * flight);
        const offset = a.offset.clone().applyAxisAngle(up, .72 * Math.min(t / dwell, 1));
        const altitude = Math.max(24, a.point.distanceTo(b.point) * .4);
        controls.target.lerpVectors(a.point, b.point, flight);
        camera.position.copy(controls.target).add(offset.lerp(b.offset, flight));
        camera.position.y += altitude * arc;
        camera.lookAt(controls.target);
        // Place the horizon above the captions, or to their left on a short phone.
        const side = innerHeight <= 540 && innerWidth > innerHeight;
        const bottom = viewBottom || innerHeight * .63;
        const space = Math.max(70,bottom - viewTop - 30);
        const center = Math.min(innerHeight*.40, (viewTop + bottom) / 2);
        const zoom = Math.min(Math.min(1, camera.aspect) * .93, space / (innerHeight * .51));
        camera.zoom = side ? .59 : zoom;
        camera.setViewOffset(innerWidth, innerHeight, side ? innerWidth * .245 : 0,
            side ? 0 : innerHeight * .5 - center, innerWidth, innerHeight);
        if (i !== current) caption(i);
        progress.value = String(Math.round(elapsed * 1000 / duration));
        const km = a.total + (b.total - a.total) * flight;
        const rate = Number(speed.value);
        let remaining = (duration - elapsed) / rate;
        if (voice && current >= 0 && current < stops.length - 1) {
            const dwellLeft = Math.max(0,(current * segment + dwell - elapsed) / rate);
            if (activeAudio && Number.isFinite(activeAudio.duration)) {
                remaining += Math.max(0,activeAudio.duration - activeAudio.currentTime - dwellLeft);
            }
            remaining += (stops.length - 1 - current) * Math.max(0,9 - dwell / rate);
        }
        const seconds = Math.ceil(remaining);
        byId('journey-distance').textContent = isZh() ? '示意航程 ≈ ' + (km / 1e8).toFixed(2) + ' 亿千米'
            : 'Route ≈ ' + (km / 1e6).toFixed(1) + ' M km';
        byId('journey-eta').textContent = pick('Time left ', '剩余 ') + Math.floor(seconds/60) + ':' + String(seconds % 60).padStart(2,'0');
    }

    function begin() {
        if (active()) return;
        scrubbing = false;
        viewTop = viewBottom = 0;
        spokenStop = -1;
        duration = baseDuration;
        tailExtendedFor = 0;
        pausedNarration = null;
        snapshot = {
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
        SolarTimeline.set(snapshot.instant ?? Date.now());
        applyScaleMode();
        route = buildRoute();
        elapsed = 0; current = -1;
        playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        ensureNarrationUI();
        voiceButton.hidden = false;
        logVoyage('open');
        voiceButton.disabled = !canSpeak && !hasRecording();
        document.body.classList.add('journey-active');
        byId('journey').hidden = false;
        updatePlay();
        frame(0);
        refreshVoiceOptions();
        play.focus({preventScroll:true});
    }

    function exit() {
        if (!snapshot) return;
        stopSpeaking();
        const old = snapshot;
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
        if (new URLSearchParams(location.search).get('voyage') === '1') {
            const cleanUrl = new URL(location.href);
            cleanUrl.searchParams.delete('voyage');
            history.replaceState(history.state, '', cleanUrl.href);
        }
        byId('journey-open').focus({preventScroll:true});
    }

    let scrubbing = false;
    function seek(value) {
        stopSpeaking();
        elapsed = Math.min(duration, Math.max(0, value));
        frame(0);
        updatePlay();
        if (voice && !playing && current >= 0 && elapsed < duration) narrate(current, true);
    }
    byId('journey-open').onclick = begin;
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
    window.addEventListener('pagehide', () => { if (active()) stopSpeaking(); });
    document.addEventListener('keydown', event => {
        if (!active()) return;
        if (event.key === 'Escape') { event.preventDefault(); exit(); }
        else if (event.code === 'Space' && !event.target.closest('button,input,select')) { event.preventDefault(); toggle(); }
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

    return { active, frame, refreshLocale };
})();
