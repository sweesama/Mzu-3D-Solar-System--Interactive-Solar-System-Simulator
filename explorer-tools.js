// The calendar controls the existing planet meshes. With it off, the model
// resumes exactly the phases and speed it had before the calendar was opened.
window.SolarTimeline = (() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const day = 86400000;
    const start = Date.parse('0001-01-01T00:00:00Z');
    const end = Date.parse('3000-12-31T23:59:59Z');
    const planets = [];
    let badDate = false;
    let ms = null, mode = 'off', jd, lastReadout = '';
    const active = () => mode !== 'off';
    const panel = byId('calendar');
    const field = byId('calendar-input');
    const slider = byId('calendar-scrub');
    const status = byId('calendar-status');

    // Read unambiguous UTC dates only. Date.parse alone rolls Feb 30 into March.
    function parse(value) {
        if (!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d{1,3})?)?Z?)?$/.test(value)) return null;
        const instant = Date.parse(value.length === 10 ? value + 'T00:00:00Z' : value.replace(/Z?$/, 'Z'));
        if (!(instant >= start && instant <= end)) return null;
        return new Date(instant).toISOString().slice(0, 10) === value.slice(0, 10) ? instant : null;
    }

    function setup() {
        if (!window.SkyEphemeris?.heliocentric) return;
        const standard = new Set(['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']);
        for (const body of celestialObjects) {
            if (!body.isPlanet || !standard.has(body.displayName)) continue;
            const line = body.orbitLine;
            body.calendarOrbit = { original: line.geometry, geometry: line.geometry.clone() };
            planets.push(body);
        }
        const requested = pageParameters.get('date');
        if (requested === 'now') set(Date.now(), 'now');
        else if (requested) {
            const value = parse(requested);
            if (value !== null) set(value);
            else badDate = true;
        }
    }

    function invalid() {
        showToast(isZh() ? '日期无效，请使用公元 1 至 3000 年的有效日期。' : 'Choose a valid date between years 1 and 3000.');
    }

    // JPL coordinates are ecliptic XYZ. The scene is Y-up and the original
    // orbit lines are rotated +90° around X, with separate scale for X and Y.
    function place(body) {
        if (!active()) return false;
        const orbit = body.calendarOrbit;
        if (orbit.lastJD === jd && orbit.radius === body.orbitRadius) return true;
        orbit.lastJD = jd;
        const line = body.orbitLine;
        const refresh = orbit.date === undefined || Math.abs(jd - orbit.date) > 1 || orbit.radius !== body.orbitRadius;
        const xyz = SkyEphemeris.heliocentric(body.displayName, jd, refresh ? orbit : null);
        const scale = isRealDistance() ? AU_SCENE : body.orbitRadius / orbit.a;
        body.pivot.position.set(xyz.x * scale, xyz.z * scale, -xyz.y * scale);
        if (body.displayName === 'Earth') setEarthPole(body.axialTiltGroup, jd);
        if (refresh) {
            orbit.date = jd;
            orbit.radius = body.orbitRadius;
            line.geometry = orbit.geometry;
            const { u, v, a, e } = orbit;
            const positions = orbit.geometry.getAttribute('position');
            const semiMajor = a * scale;
            const semiMinor = semiMajor * Math.sqrt(1 - e * e);
            for (let i = 0; i < positions.count; i++) {
                const angle = i * 2 * Math.PI / (positions.count - 1);
                const x = semiMajor * (Math.cos(angle) - e);
                const y = semiMinor * Math.sin(angle);
                positions.setXYZ(i, (u[0]*x + v[0]*y) / line.scale.x,
                    -(u[1]*x + v[1]*y) / line.scale.y, -(u[2]*x + v[2]*y));
            }
            positions.needsUpdate = true;
            orbit.geometry.computeBoundingSphere();
        }
        return true;
    }

    // Always use the same ephemeris as the distance table, even at artistic scale.
    function updateDistance() {
        const line = byId('info-earth-distance');
        const data = lastInspected?.kind === 'solar' ? lastInspected.data : null;
        const name = data?.displayName || data?.name;
        line.hidden = !active() || !SkyEphemeris.PLANET_ORDER.includes(name);
        if (line.hidden) return;
        const km = SkyEphemeris.distanceKm(name, jd);
        const text = (isZh() ? '距地球约 ' : 'Distance from Earth ≈ ') + SkyEphemeris.formatKm(km, name, isZh());
        const localized = SiteLanguage.t(text);
        if (line.textContent !== localized) line.textContent = localized;
    }

    function readout(force = false) {
        if (!active()) return;
        const iso = new Date(ms).toISOString().slice(0, 19);
        if (!force && lastReadout === iso) return;
        lastReadout = iso;
        updateDistance();
        if (force || document.activeElement !== field || mode !== 'pause') field.value = iso;
        const year = iso.slice(0, 4);
        const jan = Date.parse(year + '-01-01T00:00:00Z');
        const next = Date.parse(String(Number(year) + 1).padStart(4, '0') + '-01-01T00:00:00Z');
        slider.max = String((next - jan) / day - 1);
        slider.value = String(Math.floor((ms - jan) / day));
        slider.setAttribute('aria-valuetext', iso.slice(0, 10));
        const prefix = mode === 'now' ? (isZh() ? '实时 ' : 'Live ') : mode === 'reverse' ? '◀ ' : mode === 'forward' ? '▶ ' : '';
        status.textContent = prefix + iso.slice(0, 10);
        status.title = iso.replace('T', ' ') + ' UTC';
    }

    function render() {
        byId('time-select').disabled = active();
        if (active()) {
            byId('time-status').textContent = isZh() ? '行星日历已接管时间' : 'Planet calendar active';
            readout(true);
        } else {
            updateDistance();
            if (refreshTimeLocale) refreshTimeLocale();
        }
        for (const option of ['reverse','pause','forward','now']) {
            byId('calendar-' + option).setAttribute('aria-pressed', String(mode === option));
        }
        status.hidden = !active();
        window.ExplorerTools?.navigation();
    }

    function set(instant, state = 'pause') {
        ms = Math.max(start, Math.min(end, instant));
        mode = state;
        jd = SkyEphemeris.julianDate(new Date(ms));
        planets.forEach(place);
        render();
    }

    function advance(dt) {
        if (!active() || mode === 'pause') return;
        ms = mode === 'now' ? Date.now()
            : ms + (mode === 'reverse' ? -1 : 1) * dt * day * Number(byId('calendar-rate').value);
        if (ms <= start || ms >= end) return set(ms);
        jd = SkyEphemeris.julianDate(new Date(ms));
        readout();
    }

    function clear() {
        mode = 'off';
        ms = null;
        for (const body of planets) {
            body.pivot.position.y = 0;
            if (body.displayName === 'Earth') setEarthPole(body.axialTiltGroup);
            body.orbitLine.geometry = body.calendarOrbit.original;
            body.calendarOrbit.date = body.calendarOrbit.lastJD = undefined;
            updateOrbitalPosition(body);
        }
        render();
    }

    function show(open) {
        if (open) {
            if (compactExplorer.matches) setGuideVisible(false);
            if (!active()) set(Date.now(), 'now');
        }
        panel.hidden = !open;
        document.body.classList.toggle('calendar-open', open);
        for (const button of [byId('calendar-open'), status]) button.setAttribute('aria-expanded', String(open));
        if (open) byId('calendar-close').focus({ preventScroll: true });
        else if (panel.contains(document.activeElement)) (active() ? status : byId('panel-open')).focus({ preventScroll: true });
        frameExplorerView();
    }

    function bind() {
        if (badDate) setTimeout(invalid, 750);
        for (const button of [byId('calendar-open'), status]) button.onclick = () => show(panel.hidden);
        byId('calendar-close').onclick = () => show(false);
        byId('calendar-off').onclick = () => { clear(); show(false); };
        byId('calendar-share').onclick = shareCurrentView;
        byId('calendar-now').onclick = () => set(Date.now(), 'now');
        for (const option of ['reverse','pause','forward']) byId('calendar-' + option).onclick = () => set(ms, option);
        field.onfocus = () => { if (mode !== 'pause') set(ms); };
        field.onchange = () => {
            const value = parse(field.value);
            if (value !== null) set(value);
            else { invalid(); readout(true); }
        };
        slider.oninput = () => {
            const year = new Date(ms).toISOString().slice(0,4);
            const jan = Date.parse(year + '-01-01T00:00:00Z');
            set(jan + Number(slider.value) * day + (ms - jan) % day);
        };
    }
    return { setup, bind, active, place, updateDistance, time: () => ms, mode: () => mode, advance, set, clear, show, render };
})();

window.ExplorerTools = (() => {
    'use strict';
    const byId = id => document.getElementById(id);
    const previous = [];
    const originalTitle = document.title;
    let focused = null;
    let freeCamera = false;

    function navigation() {
        byId('focus-back').hidden = !previous.length;
        byId('focus-release').hidden = !focused || !findCelestialObject(focused)?.mesh;
        byId('focus-overview').hidden = !focused && !freeCamera && !previous.length;
        byId('view-nav').hidden = !focused && !freeCamera && !previous.length && !SolarTimeline.active();
    }

    function remember() {
        if (focused && focused !== previous[previous.length - 1]) {
            previous.push(focused);
            if (previous.length > 20) previous.shift();
        }
    }

    function visit(name, source) {
        if (source !== 'previous-target' && focused !== name) remember();
        focused = name;
        freeCamera = false;
        if (!byId('calendar').hidden) SolarTimeline.show(false);
        navigation();
    }

    function reset(overview) {
        focusRequest++;
        remember();
        focused = window.CURRENT_FOCUS = lastInspected = null;
        freeCamera = !overview;
        byId('info-panel').style.display = 'none';
        byId('tour-card').hidden = true;
        currentTourStep = -1;
        byId('tour-button').textContent = isZh() ? '开始行星导览' : 'Start planet tour';
        document.querySelectorAll('[data-selected]').forEach(link => delete link.dataset.selected);
        if (compactExplorer.matches) setGuideVisible(false, false);
        if (overview) flyToOverview();
        else releaseTracking();
        navigation();
        frameExplorerView();
    }

    function back() {
        const name = previous.pop();
        if (!name) return;
        if (compactExplorer.matches) setGuideVisible(false);
        focusCelestialObject(name, { source: 'previous-target' });
        navigation();
    }

    function passportProgress() {
        const count = byId('passport-count');
        const progress = window.SpacePassport?.snapshot();
        const link = byId('resume-discovery');
        const last = window.SpacePassport?.last?.();
        const remaining = progress?.worlds.filter(world => world.count < SpacePassport.landmarksPerWorld) || [];
        const active = remaining.find(world => world.key === last?.key);
        count.hidden = !progress?.total;
        // A visitor may leave an expedition before finding the first landmark.
        // Keep that local resume pointer visible on the home page, while a cold
        // start remains quiet and a completed passport keeps its existing CTA.
        link.hidden = !(progress?.total || active);
        count.textContent = count.hidden ? '' : progress.total + '/' + progress.totalLandmarks;
        if (link.hidden) return;
        const next = active || remaining.find(world => world.count) || remaining[0];
        if (next) {
            const world = next.id[0].toUpperCase() + next.id.slice(1);
            link.dataset.expeditionId = next.id;
            link.href = next.id === 'moon' ? 'moon.html' : next.id + '-expedition.html';
            link.textContent = isZh() ? '欢迎回来 · 继续探索' + (window.SkyCatalog?.getSolarZh(world) || world) + ' →'
                : 'Welcome back · Continue on ' + (world === 'Moon' ? 'the Moon' : world) + ' →';
        } else {
            delete link.dataset.expeditionId;
            link.href = 'passport.html';
            link.textContent = isZh() ? '已完成全部探索 · 制作明信片 →' : 'All worlds explored · Make a postcard →';
        }
    }

    function translate() {
        const planet = document.body.dataset.pagePlanet;
        document.title = isZh() ? (planet ? '探索' + (window.SkyCatalog?.getSolarZh(planet) || planet) + ' · 三维太阳系' : '三维太阳系模拟器 · 互动探索') : originalTitle;
        SolarTimeline.render();
        passportProgress();
    }

    function setup() {
        SolarTimeline.bind();
        controls.addEventListener('change', () => {
            if (!isOrbitDragging || focused || freeCamera || window.SolarJourney?.active()) return;
            freeCamera = true;
            navigation();
        });
        passportProgress();
        window.addEventListener('pageshow', passportProgress);
        window.addEventListener('storage', passportProgress);
        byId('resume-discovery').addEventListener('click', () => {
            const expeditionId = byId('resume-discovery').dataset.expeditionId;
            if (expeditionId) window.SiteAnalytics?.track('expedition_resume_click', {
                expedition_id: expeditionId,
                source: document.body.dataset.pagePlanet ? 'planet' : 'homepage'
            });
        });
        byId('focus-back').onclick = back;
        byId('focus-overview').onclick = () => reset(true);
        byId('focus-release').onclick = () => reset(false);
        const align = () => {
            const controls = byId('scene-controls').getBoundingClientRect();
            if (controls.height) document.body.style.setProperty('--tools-top', (controls.bottom + 8) + 'px');
        };
        if (window.ResizeObserver) new ResizeObserver(align).observe(byId('scene-controls'));
        window.addEventListener('resize', align);
        align();
        byId('panel-open').addEventListener('click', () => {
            if (!byId('calendar').hidden) SolarTimeline.show(false);
        });
        document.addEventListener('keydown', event => {
            if (event.defaultPrevented || window.SolarJourney?.active()) return;
            if (event.key === 'Escape' && !byId('calendar').hidden) {
                event.preventDefault();
                SolarTimeline.show(false);
                return;
            }
            if (event.target.matches('input, textarea, select') || event.metaKey || event.ctrlKey || event.altKey) return;
            if (event.key.toLowerCase() === 'o') reset(true);
        });
        navigation();
    }

    return { setup, navigation, translate, reset, visit, remembered: name => focused === name || previous.includes(name) };
})();
