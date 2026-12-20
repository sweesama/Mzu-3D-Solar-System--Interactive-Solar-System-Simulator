// A camera rail in the actual explorer. Preserve the visitor's scene and take
// one position snapshot, so a live clock cannot move a stop during playback.
window.SolarJourney = (() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const pick = (en, zh) => isZh() ? zh : SiteLanguage.t(en);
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
    const segment = 18, dwell = 10, duration = segment * (stops.length - 1) + dwell;
    let snapshot = null, route, elapsed, playing, current, voice = false;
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

    function stopSpeaking() {
        if (voice && synth) synth.cancel();
    }

    function narrate(index) {
        if (!canSpeak || !voice || !playing || document.hidden) return;
        stopSpeaking();
        const line = stops[index];
        const speech = new SpeechSynthesisUtterance(pick(line[2], line[3]));
        speech.lang = SiteLanguage.read() === 'en' ? 'en-US' : SiteLanguage.tag();
        speech.rate = Math.min(1.5, Math.max(1, Number(speed.value)));
        speech.onerror = event => {
            if (!active() || !voice || ['canceled','interrupted'].includes(event.error)) return;
            voice = false;
            voiceButton.setAttribute('aria-pressed', 'false');
            showToast(pick('Voice unavailable. Captions remain on.', '当前设备无法朗读，已保留字幕。'));
        };
        synth.speak(speech);
    }

    function caption(index, speak = true) {
        current = index;
        const line = stops[index];
        byId('journey-step').textContent = String(index + 1).padStart(2,'0') + ' / 05';
        byId('journey-title').textContent = pick(line[0], line[1]);
        byId('journey-text').textContent = pick(line[2], line[3]);
        byId('journey-prev').disabled = index === 0;
        byId('journey-next').disabled = index === stops.length - 1;
        if (speak) narrate(index);
    }

    function updatePlay() {
        play.textContent = elapsed >= duration ? pick('Replay','重播') : playing ? pick('Pause','暂停') : pick('Play','播放');
    }

    function toggle() {
        if (elapsed >= duration) { elapsed = 0; current = -1; }
        playing = !playing;
        if (playing && current >= 0) narrate(current);
        else stopSpeaking();
        updatePlay();
    }

    function frame(dt) {
        if (!snapshot) return;
        if (playing) elapsed = Math.min(duration, elapsed + dt * Number(speed.value));
        if (elapsed >= duration && playing) { playing = false; updatePlay(); stopSpeaking(); }
        const i = Math.min(stops.length - 1, Math.floor(elapsed / segment));
        const a = route[i], b = route[Math.min(i + 1, route.length - 1)];
        const t = elapsed % segment;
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
        const portrait = innerWidth < innerHeight;
        camera.zoom = Math.min(1, camera.aspect) * (side ? .62 : .93);
        camera.setViewOffset(innerWidth, innerHeight, side ? innerWidth * .245 : 0,
            side ? 0 : innerHeight * (portrait ? .165 : .135), innerWidth, innerHeight);
        if (i !== current) caption(i);
        progress.value = String(Math.round(elapsed * 1000 / duration));
        const km = a.total + (b.total - a.total) * flight;
        const seconds = Math.ceil((duration - elapsed) / Number(speed.value));
        byId('journey-distance').textContent = isZh() ? '示意航程 ≈ ' + (km / 1e8).toFixed(2) + ' 亿千米'
            : 'Route ≈ ' + (km / 1e6).toFixed(1) + ' M km';
        byId('journey-eta').textContent = pick('Time left ', '剩余 ') + Math.floor(seconds/60) + ':' + String(seconds % 60).padStart(2,'0');
    }

    function begin() {
        if (active()) return;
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
        voiceButton.hidden = !canSpeak;
        document.body.classList.add('journey-active');
        byId('journey').hidden = false;
        updatePlay();
        frame(0);
        play.focus({preventScroll:true});
    }

    function exit() {
        if (!snapshot) return;
        stopSpeaking();
        const old = snapshot;
        snapshot = null;
        byId('journey').hidden = true;
        document.body.classList.remove('journey-active');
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
        byId('journey-open').focus({preventScroll:true});
    }

    function seek(value) {
        elapsed = Math.min(duration, Math.max(0, value));
        frame(0);
        updatePlay();
    }
    byId('journey-open').onclick = begin;
    byId('journey-exit').onclick = exit;
    byId('journey-prev').onclick = () => seek((current - 1) * segment);
    byId('journey-next').onclick = () => seek((current + 1) * segment);
    progress.oninput = () => seek(Number(progress.value) * duration / 1000);
    play.onclick = toggle;
    voiceButton.onclick = () => {
        stopSpeaking();
        voice = !voice;
        voiceButton.setAttribute('aria-pressed', String(voice));
        if (voice) narrate(current);
    };
    document.addEventListener('visibilitychange', () => {
        if (!active()) return;
        if (document.hidden) stopSpeaking();
        else narrate(current);
    });
    window.addEventListener('pagehide', () => { if (active()) stopSpeaking(); });
    document.addEventListener('keydown', event => {
        if (!active()) return;
        if (event.key === 'Escape') { event.preventDefault(); exit(); }
        else if (event.code === 'Space' && !event.target.closest('button,input,select')) { event.preventDefault(); toggle(); }
    });
    function refreshLocale() {
        if (!snapshot) return;
        if (current >= 0) caption(current, voice && playing);
        updatePlay();
        frame(0);
    }

    return { active, frame, refreshLocale };
})();
