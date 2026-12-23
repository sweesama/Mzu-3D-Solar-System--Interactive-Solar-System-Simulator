(function (root) {
    'use strict';
    var eph = root.SkyEphemeris;
    if (!eph) return;

    var PLANETS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
    var PLANET_KEYS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
    var EVENT_DATA = [
        { date: '2026-02-17', type: 'eclipse', key: 'Annular solar eclipse', detail: 'NASA catalog · annular eclipse', source: 'NASA' },
        { date: '2026-03-03', type: 'eclipse', key: 'Total lunar eclipse', detail: 'NASA catalog · total eclipse', source: 'NASA' },
        { date: '2026-08-12', type: 'eclipse', key: 'Total solar eclipse', detail: 'NASA catalog · total eclipse', source: 'NASA' },
        { date: '2026-08-28', type: 'eclipse', key: 'Partial lunar eclipse', detail: 'NASA catalog · partial eclipse', source: 'NASA' },
        { date: '2027-02-06', type: 'eclipse', key: 'Annular solar eclipse', detail: 'NASA catalog · annular eclipse', source: 'NASA' },
        { date: '2027-02-20', type: 'eclipse', key: 'Penumbral lunar eclipse', detail: 'NASA catalog · penumbral eclipse', source: 'NASA' },
        { date: '2027-07-18', type: 'eclipse', key: 'Penumbral lunar eclipse', detail: 'NASA catalog · penumbral eclipse', source: 'NASA' },
        { date: '2027-08-02', type: 'eclipse', key: 'Total solar eclipse', detail: 'NASA catalog · total eclipse', source: 'NASA' },
        { date: '2027-08-17', type: 'eclipse', key: 'Penumbral lunar eclipse', detail: 'NASA catalog · penumbral eclipse', source: 'NASA' },
        { date: '2028-01-12', type: 'eclipse', key: 'Partial lunar eclipse', detail: 'NASA catalog · partial eclipse', source: 'NASA' },
        { date: '2028-01-26', type: 'eclipse', key: 'Annular solar eclipse', detail: 'NASA catalog · annular eclipse', source: 'NASA' },
        { date: '2028-07-06', type: 'eclipse', key: 'Partial lunar eclipse', detail: 'NASA catalog · partial eclipse', source: 'NASA' },
        { date: '2028-07-22', type: 'eclipse', key: 'Total solar eclipse', detail: 'NASA catalog · total eclipse', source: 'NASA' },
        { date: '2028-12-31', type: 'eclipse', key: 'Total lunar eclipse', detail: 'NASA catalog · total eclipse', source: 'NASA' }
    ];
    // Four-language rows are intentionally ordered as en / zh / pt / es. The
    // central language helper uses the English slot as the safe fallback for
    // Vietnamese and French until their static page bundle supplies a match.
    var PLANET_TRANSLATIONS = {
        Mercury: ['Mercury', '水星', 'Mercúrio', 'Mercurio'], Venus: ['Venus', '金星', 'Vênus', 'Venus'], Earth: ['Earth', '地球', 'Terra', 'Tierra'],
        Mars: ['Mars', '火星', 'Marte', 'Marte'], Jupiter: ['Jupiter', '木星', 'Júpiter', 'Júpiter'], Saturn: ['Saturn', '土星', 'Saturno', 'Saturno'],
        Uranus: ['Uranus', '天王星', 'Urano', 'Urano'], Neptune: ['Neptune', '海王星', 'Netuno', 'Neptuno'], Sun: ['Sun', '太阳', 'Sol', 'Sol'], Moon: ['Moon', '月球', 'Lua', 'Luna']
    };
    var PHASE_TRANSLATIONS = {
        'New Moon': ['New Moon', '新月', 'Lua nova', 'Luna nueva'], 'Waxing Crescent': ['Waxing Crescent', '蛾眉月', 'Lua crescente', 'Luna creciente'],
        'First Quarter': ['First Quarter', '上弦月', 'Quarto crescente', 'Cuarto creciente'], 'Waxing Gibbous': ['Waxing Gibbous', '盈凸月', 'Lua gibosa crescente', 'Gibosa crescente'],
        'Full Moon': ['Full Moon', '满月', 'Lua cheia', 'Luna llena'], 'Waning Gibbous': ['Waning Gibbous', '亏凸月', 'Lua gibosa minguante', 'Gibosa menguante'],
        'Last Quarter': ['Last Quarter', '下弦月', 'Quarto minguante', 'Cuarto menguante'], 'Waning Crescent': ['Waning Crescent', '残月', 'Lua minguante', 'Luna menguante']
    };
    var missionTimer;
    var language = 'en';
    var selectedDate = null;
    var selectedFilter = 'all';
    var events = EVENT_DATA.slice();
    var oppositionCache = null;
    var eventYearInitialized = false;
    var MIN_ISO = '1900-01-01';
    var MAX_ISO = '2099-12-31';
    var $ = function (id) { return document.getElementById(id); };
    var T = function (key) { return root.TodayLocale && root.TodayLocale.t ? root.TodayLocale.t(key, language) : key; };
    function phrase(row) {
        if (!row) return '';
        if (root.SiteLanguage && typeof root.SiteLanguage.phrase === 'function') return root.SiteLanguage.phrase(row, language);
        var index = { en: 0, zh: 1, pt: 2, es: 3 }[language];
        return row[index == null ? 0 : index] || row[0];
    }
    function planetName(name) { return phrase(PLANET_TRANSLATIONS[name]) || name; }
    function phaseName(name) { return phrase(PHASE_TRANSLATIONS[name]) || name; }
    function localeTag() { return language === 'zh' ? 'zh-CN' : language === 'pt' ? 'pt-BR' : language === 'vi' ? 'vi-VN' : language === 'fr' ? 'fr-FR' : language === 'es' ? 'es' : 'en-GB'; }
    function number(value, digits) { return new Intl.NumberFormat(localeTag(), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value); }
    function dateFromIso(value) { return new Date(value + 'T12:00:00Z'); }
    function isoFromDate(value) { return value.toISOString().slice(0, 10); }
    function currentIso() { return isoFromDate(new Date()); }
    function jdForIso(value) { return eph.julianDate(dateFromIso(value)); }
    function validIso(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < MIN_ISO || value > MAX_ISO) return false;
        var date = dateFromIso(value);
        return !Number.isNaN(date.getTime()) && isoFromDate(date) === value;
    }
    function selectedMoment(iso) {
        var now = new Date();
        if (iso === currentIso()) return now;
        var snapshot = dateFromIso(iso);
        snapshot.setUTCHours(now.getUTCHours(), now.getUTCMinutes(), now.getUTCSeconds(), 0);
        return snapshot;
    }
    function jdForSelection(iso) { return eph.julianDate(selectedMoment(iso)); }
    function formatDate(value, options) { return new Intl.DateTimeFormat(localeTag(), Object.assign({ timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }, options || {})).format(dateFromIso(value)); }
    function formatMoment(moment) { return new Intl.DateTimeFormat(localeTag(), { timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(moment) + ' UTC'; }
    function formatKm(km) {
        if (km < 1000000) return number(Math.round(km), 0) + ' ' + (language === 'zh' ? '千米' : 'km');
        return number(km / 1000000, km > 100000000 ? 1 : 2) + ' ' + (language === 'zh' ? '百万千米' : language === 'es' ? 'millones de km' : language === 'pt' ? 'milhões de km' : language === 'vi' ? 'triệu km' : language === 'fr' ? (km < 2000000 ? 'million de km' : 'millions de km') : 'million km');
    }
    function formatAU(km) { return number(km / eph.AU_KM, km / eph.AU_KM < 10 ? 3 : 2) + (language === 'pt' || language === 'es' || language === 'fr' ? ' UA' : ' AU'); }
    function formatSignedKms(value) { return number(Math.abs(value), Math.abs(value) >= 10 ? 1 : 2) + ' km/s'; }
    function dayLabel(iso) { return formatDate(iso, { weekday: 'short' }); }
    function eventDate(iso) { return formatDate(iso, { weekday: 'short', month: 'short', day: 'numeric' }); }
    function parseDate() {
        var query = new URLSearchParams(root.location.search).get('date');
        if (query && validIso(query)) return query;
        return currentIso();
    }
    function setQueryDate(iso) {
        try { var url = new URL(root.location.href); url.searchParams.set('date', iso); root.history.replaceState(root.history.state, '', url); } catch (err) { /* optional */ }
    }
    function buildOppositions() {
        var found = [];
        ['Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].forEach(function (name) {
            var samples = [];
            var start = Date.UTC(2025, 10, 1);
            var end = Date.UTC(2029, 2, 1);
            for (var ms = start; ms < end; ms += 86400000) {
                var iso = new Date(ms).toISOString().slice(0, 10);
                samples.push({ iso: iso, sep: eph.planetElongation(name, jdForIso(iso)).sep });
            }
            var lastIndex = -Infinity;
            for (var i = 1; i < samples.length - 1; i++) {
                if (i - lastIndex < 100 || samples[i].sep < 170) continue;
                if (samples[i].sep >= samples[i - 1].sep && samples[i].sep >= samples[i + 1].sep) {
                    found.push({ date: samples[i].iso, type: 'opposition', object: name, key: name + ' at opposition', detail: 'Computed from JPL approximate elements · near 180° elongation', source: 'JPL' });
                    lastIndex = i;
                }
            }
        });
        return found.filter(function (event) { return event.date >= '2026-01-01' && event.date < '2029-01-01'; });
    }
    function allEvents() { if (!oppositionCache) oppositionCache = buildOppositions(); return events.concat(oppositionCache).sort(function (a, b) { return a.date.localeCompare(b.date); }); }
    function updateStatic() {
        root.document.documentElement.lang = root.SiteLanguage.tag();
        root.document.querySelectorAll('[data-i18n]').forEach(function (node) { node.textContent = T(node.dataset.i18n); });
        root.document.title = T('Today’s Solar System') + ' | ' + T('3D Solar System');
        $('language-button').title = T('Switch language') || 'Switch language';
        root.document.querySelector('.event-filters').setAttribute('aria-label',T('Event filters'));
        if ($('date-previous')) $('date-previous').setAttribute('aria-label', language === 'zh' ? '前一天' : language === 'pt' ? 'Dia anterior' : language === 'es' ? 'Día anterior' : language === 'vi' ? 'Ngày trước' : language === 'fr' ? 'Jour précédent' : 'Previous day');
        if ($('date-next')) $('date-next').setAttribute('aria-label', language === 'zh' ? '后一天' : language === 'pt' ? 'Próximo dia' : language === 'es' ? 'Día siguiente' : language === 'vi' ? 'Ngày sau' : language === 'fr' ? 'Jour suivant' : 'Next day');
    }
    function selectedEvent(date) { return allEvents().filter(function (event) { return event.date >= date; })[0] || null; }
    function renderSnapshot(jd, iso) {
        var moon = eph.moonState(jd), sun = eph.motion('Sun', jd), next = selectedEvent(iso);
        var live = iso === currentIso();
        var items = [
            [live ? 'Right now' : 'Snapshot', formatMoment(selectedMoment(iso)), live ? T('No location requested') : T('same UTC clock time as now')],
            ['Earth–Sun distance', formatAU(sun.distKm), formatKm(sun.distKm)],
            ['Moon phase', phaseName(moon.name), number(moon.illum * 100, 1) + '% ' + T('illumination')],
            ['Next event', next ? eventDate(next.date) : '—', next ? eventTitle(next) : T('No events match this filter.')]
        ];
        $('snapshot-grid').innerHTML = items.map(function (item) { return '<div class="snapshot"><span class="snapshot-kicker">' + esc(T(item[0])) + '</span><strong>' + esc(item[1]) + '</strong><span>' + esc(item[2]) + '</span></div>'; }).join('');
        $('computed-note').textContent = T('Computed in your browser') + ' · ' + T('UTC');
        $('date-note').dataset.live = String(live);
        $('date-note').textContent = (live ? T('Right now') : T('Snapshot')) + ' · ' + formatMoment(selectedMoment(iso)) + ' · ' + (live ? T('No location requested') : T('same UTC clock time as now'));
    }
    function statusFor(elong) {
        if (elong.sky === 'glare') return T('near the Sun');
        if (elong.sep > 165) return T('near opposition');
        return elong.sky === 'evening' ? T('evening sky') : T('morning sky');
    }
    function renderPlanets(jd, iso) {
        var names = ['Sun', 'Moon'].concat(PLANETS);
        $('planet-grid').innerHTML = names.map(function (name) {
            var moon = name === 'Moon' ? eph.moonState(jd) : null;
            var earthVector = name === 'Earth' ? eph.heliocentric('Earth', jd) : null;
            var earthOrbit = earthVector ? Math.hypot(earthVector.x, earthVector.y, earthVector.z) * eph.AU_KM : null;
            var motion = name === 'Earth' ? { distKm: earthOrbit, kms: 0 } : eph.motion(name === 'Moon' ? 'Moon' : name, jd);
            var elong = name === 'Sun' || name === 'Earth' || moon ? null : eph.planetElongation(name, jd);
            var sub = name === 'Sun' ? T('Earth–Sun distance') : name === 'Earth' ? T('Home world') : name === 'Moon' ? phaseName(moon.name) + ' · ' + number(moon.illum * 100, 1) + '% ' + T('illumination') : statusFor(elong);
            var meta = formatAU(motion.distKm);
            var href = '/?focus=' + encodeURIComponent(name) + '&date=' + encodeURIComponent(selectedMoment(iso).toISOString());
            var extra = name === 'Sun' ? formatKm(motion.distKm) : name === 'Earth' ? formatKm(motion.distKm) + ' ' + T('from the Sun') : name === 'Moon' ? formatKm(motion.distKm) : number(elong.sep, 1) + '° · ' + T(motion.approaching ? 'approaching' : 'receding') + ' ' + formatSignedKms(motion.kms);
            return '<article class="planet-card" role="listitem"><span class="planet-orb ' + name.toLowerCase() + '" aria-hidden="true"></span><div><div class="planet-name">' + esc(planetName(name)) + '</div><div class="planet-sub">' + esc(sub) + '</div><div class="planet-actions"><a href="' + href + '">' + esc(T('Open in 3D')) + '</a></div></div><div class="planet-meta"><strong>' + esc(meta) + '</strong><span>' + esc(extra) + '</span></div></article>';
        }).join('');
    }
    function renderPhases(jd) {
        var moon = eph.moonState(jd);
        // The projected terminator is a half ellipse. Its area gives the lit fraction.
        var radius = (50 * Math.abs(1 - 2 * moon.illum)).toFixed(3);
        var sweep = moon.illum >= 0.5 ? 1 : 0;
        var path = 'M50 0 A50 50 0 0 1 50 100 A' + radius + ' 50 0 0 ' + sweep + ' 50 0Z';
        var transform = moon.waxing ? '' : ' transform="translate(100 0) scale(-1 1)"';
        $('moon-phase-card').innerHTML = '<svg viewBox="0 0 100 100" class="moon-disc" aria-hidden="true"><path fill="#e7ebdf" d="' + path + '"' + transform + '></path></svg>' +
            '<div class="moon-copy"><strong>' + esc(phaseName(moon.name)) + '</strong><span>' +
            esc(number(moon.illum * 100, 1) + '% ' + T('illumination') + ' · ' + formatKm(moon.distKm)) + '</span></div>';
        var time = new Intl.DateTimeFormat(localeTag(), { timeZone:'UTC',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23' });
        $('phase-list').innerHTML = '<p class="phase-label">' + esc(T('Next phases')) + '</p>' + eph.upcomingPhases(jd, 4).map(function (phase) {
            return '<div class="phase-row"><span>' + esc(phaseName(phase.name)) + '</span><span>' + esc(time.format(phase.date)) + ' UTC</span></div>';
        }).join('');
    }
    function renderMission() {
        var mission = root.OrbitMissions?.get(language);
        if (!mission) return;
        $('mission-title').textContent = mission.title;
        $('mission-detail').textContent = mission.body;
        $('mission-icon').textContent = mission.done ? '✓' : '✦';
        var link = $('daily-mission-link');
        link.href = mission.type === 'event' ? '#events' : mission.href;
        link.textContent = mission.done ? T('Review today’s mission') : T('Start the daily mission');
        link.dataset.missionType = mission.type;
        link.dataset.missionId = mission.id;
        if (!link.dataset.analyticsBound) {
            link.addEventListener('click', function () {
                if (root.SiteAnalytics && root.SiteAnalytics.track) {
                    root.SiteAnalytics.track('daily_mission_entry',{
                        mission_type:link.dataset.missionType, mission_id:link.dataset.missionId
                    });
                }
                if (link.hash === '#events') root.OrbitProgress?.start?.('event','view');
            });
            link.dataset.analyticsBound = '1';
        }
        clearTimeout(missionTimer);
        var tomorrow = new Date();
        tomorrow.setHours(24,0,0,80);
        missionTimer = setTimeout(renderMission, Math.max(100,tomorrow-Date.now()));
    }
    function eventTitle(event) { return event.type === 'opposition' ? planetName(event.object) + (language === 'zh' ? '' : ' ') + T('at opposition') : T(event.key); }
    function eventDetail(event) {
        if (event.type === 'opposition') {
            return phrase([event.detail, 'JPL 近似元素计算 · 距角接近 180°',
                'Calculado com elementos aproximados da JPL · elongação perto de 180°',
                'Calculado con elementos aproximados de JPL · elongación cercana a 180°',
                'Tính từ các phần tử quỹ đạo gần đúng của JPL · góc ly giác gần 180°',
                'Calcul à partir des éléments approchés du JPL · élongation proche de 180°']);
        }
        if (language === 'zh') return event.key.includes('solar') ? 'NASA 日食目录' : 'NASA 月食目录';
        const catalog = {pt:'Catálogo da NASA', es:'Catálogo de NASA', vi:'Danh mục NASA', fr:'Catalogue de la NASA'};
        return catalog[language] ? catalog[language] + ' · ' + T(event.key).toLocaleLowerCase(language) : event.detail;
    }
    function renderEvents() {
        var year = $('event-year').value, list = allEvents().filter(function (event) { return event.date.slice(0, 4) === year && (selectedFilter === 'all' || event.type === selectedFilter); });
        $('event-count').textContent = number(list.length, 0) + ' ' + T('events') || '';
        $('event-list').innerHTML = list.length ? list.map(function (event) {
            var label = event.type === 'eclipse' ? T('Eclipses') : T('Oppositions');
            var href = '/?date=' + encodeURIComponent(event.date + 'T12:00:00Z') + (event.object ? '&focus=' + encodeURIComponent(event.object) : '');
            return '<article class="event-card"><div class="event-date">' + esc(eventDate(event.date)) + '<small>' + esc(event.date + ' · UTC') + '</small></div><div><div class="event-title">' + esc(eventTitle(event)) + '</div><div class="event-detail">' + esc(eventDetail(event)) + '</div></div><div class="event-kind">' + esc(label) + '<br><a href="' + href + '" data-event-date="' + event.date + '" data-event-kind="' + event.type + '">' + esc(T('Open in 3D')) + '</a></div></article>';
        }).join('') : '<div class="empty-event">' + esc(T('No events match this filter.')) + '</div>';
        root.document.querySelectorAll('[data-event-date]').forEach(function (link) {
            link.addEventListener('click', function () {
                var kind = link.dataset.eventKind || 'event';
                root.SiteAnalytics?.track?.('calendar_event_open',{event_type:kind});
                root.OrbitProgress?.record?.('event', 'view');
            });
        });
    }
    function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]; }); }
    function updateDateButtons() {
        $('date-previous').disabled = selectedDate <= MIN_ISO;
        $('date-next').disabled = selectedDate >= MAX_ISO;
    }
    function renderAll(syncEventYear) {
        var jd = jdForSelection(selectedDate);
        $('date-input').value = selectedDate;
        if (syncEventYear || !eventYearInitialized) {
            // Near year-end, show the year of the next event on a visit to today's sky.
            // Keep a manually chosen historical date aligned with its calendar year.
            var upcoming = selectedDate === currentIso() ? selectedEvent(selectedDate) : null;
            var year = Number((upcoming ? upcoming.date : selectedDate).slice(0,4));
            var years = $('event-year').options;
            $('event-year').value = String(Math.max(Number(years[0].value),Math.min(year,Number(years[years.length-1].value))));
            eventYearInitialized = true;
        }
        updateDateButtons(); renderSnapshot(jd, selectedDate); renderPlanets(jd, selectedDate); renderPhases(jd); renderMission(); renderEvents();
    }
    function shiftDate(amount) {
        var date = dateFromIso(selectedDate);
        date.setUTCDate(date.getUTCDate() + amount);
        var next = isoFromDate(date);
        selectedDate = next < MIN_ISO ? MIN_ISO : next > MAX_ISO ? MAX_ISO : next;
        setQueryDate(selectedDate); renderAll(true);
    }
    function bind() {
        root.addEventListener('pageshow', renderMission);
        root.addEventListener('storage', renderMission);
        root.addEventListener('passport-progress', renderMission);
        root.document.addEventListener('visibilitychange',function () { if (!root.document.hidden) renderMission(); });
        $('date-input').addEventListener('change', function () { if (validIso(this.value)) { selectedDate = this.value; setQueryDate(selectedDate); renderAll(true); } else { this.value = selectedDate; } });
        $('date-previous').addEventListener('click', function () { shiftDate(-1); });
        $('date-next').addEventListener('click', function () { shiftDate(1); });
        $('date-today').addEventListener('click', function () { selectedDate = currentIso(); setQueryDate(selectedDate); renderAll(true); });
        $('event-year').addEventListener('change', renderEvents);
        root.document.querySelectorAll('.event-filter').forEach(function (button) { button.addEventListener('click', function () { selectedFilter = button.dataset.filter; root.document.querySelectorAll('.event-filter').forEach(function (item) { item.classList.toggle('active', item === button); }); renderEvents(); }); });
        if (root.SiteLanguage && root.SiteLanguage.bind) root.SiteLanguage.bind('language-button', function (value) { language = value; updateStatic(); renderAll(false); });
        else { updateStatic(); renderAll(true); }
    }
    function start() {
        language = root.SiteLanguage && root.SiteLanguage.read ? root.SiteLanguage.read() : 'en';
        selectedDate = parseDate();
        bind();
        // Arriving at the calendar is the mission start; opening a 3D event
        // link below is the separate completion interaction.
        if (root.location.hash === '#events') root.OrbitProgress?.start?.('event', 'view');
    }
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
}(typeof globalThis !== 'undefined' ? globalThis : this));
