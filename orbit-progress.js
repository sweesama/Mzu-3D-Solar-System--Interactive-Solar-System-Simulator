(function (root) {
    'use strict';
    // One mission per local civil day, independent of DST, language or UTC offset.
    const labs = ['jump','light','mass','eclipse','seasons','volume'];
    const worlds = ['moon','mars','venus','mercury','jupiter','saturn','uranus','neptune'];
    const whatifs = ['sun','moons','jupiter','mass'];
    const rotation = [
        'lab:jump','note:moon','event:view','note:mars','lab:light','note:mercury',
        'voyage:beyond','note:saturn','lab:eclipse','note:venus','lab:mass',
        'note:jupiter','sandbox:save','note:uranus','lab:seasons','note:neptune','lab:volume',
        // Keep all 17 original dates in the first cycle, starting on 2026-12-20.
        ...whatifs.map(id => 'whatif:' + id)
    ];
    const allowed = new Set([...rotation, 'sandbox:share']);
    const key = 'mzu-passport-activities-v1';
    const dayOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    const anchor = Date.UTC(2026,11,20) / 86400000;
    const task = day => rotation[((day - anchor) % rotation.length + rotation.length) % rotation.length];
    let fallback = {days:[], activities:[]};
    let mode = 'localStorage';
    function read() {
        let data;
        try {
            data = JSON.parse(root[mode].getItem(key));
        } catch (error) {
            if (error instanceof SyntaxError) return {days:[], activities:[]};
            if (mode === 'localStorage') { mode = 'sessionStorage'; return read(); }
            mode = 'memory';
            return fallback;
        }
        const days = Array.isArray(data?.days) ? data.days.filter(d=>Number.isInteger(d) && Math.abs(d)<1000000) : [];
        const activities = Array.isArray(data?.activities) ? data.activities.filter(a=>allowed.has(a)) : [];
        return {days:[...new Set(days)].sort((a,b)=>a-b), activities:[...new Set(activities)]};
    }
    function write(next) {
        fallback = next;
        for (const storage of mode==='localStorage' ? ['localStorage','sessionStorage'] : ['sessionStorage']) {
            try {
                root[storage].setItem(key, JSON.stringify(next));
                mode = storage;
                return;
            } catch { /* Private windows and full quotas must not break the underlying activity. */ }
        }
        mode = 'memory';
    }
    function snapshot(now = new Date()) {
        const today = dayOf(now);
        const progress = mode==='memory' ? fallback : read();
        const days = progress.days.filter(d=>d<=today);
        const set = new Set(days);
        let run = 0;
        for (let day=today-(set.has(today)?0:1); set.has(day); day--) run++;
        return { today, task:task(today), done:set.has(today), days, run, mode,
            activities:progress.activities.slice(),
            labs:labs.filter(id=>progress.activities.includes('lab:'+id)).length,
            whatifs:whatifs.filter(id=>progress.activities.includes('whatif:'+id)).length,
            whatifIds:whatifs.filter(id=>progress.activities.includes('whatif:'+id)) };
    }
    function notify() {
        const doc = root.document;
        if (!doc?.body) return;
        const lang = root.SiteLanguage?.read() || 'en';
        const notice = doc.createElement('a');
        const strings = {en:'Daily mission complete · Passport',zh:'今日任务完成 · 查看护照',pt:'Missão cumprida · Passaporte',es:'Misión cumplida · Pasaporte'};
        notice.textContent = '✓  ' + (strings[lang] || root.SiteLanguage.t(strings.en,lang)) + ' →';
        notice.href = 'passport.html?lang='+lang+'#daily';
        notice.className = 'daily-award';
        notice.setAttribute('aria-live','polite');
        const dialog = doc.querySelector('dialog[open]');
        (dialog || doc.body).append(notice);
        // Reading a field note should not cost the visitor their route to the passport.
        if (dialog?.id === 'discovery-dialog') {
            dialog.addEventListener('close',()=>notice.remove(),{once:true});
            return;
        }
        root.setTimeout(()=>{ if (notice!==doc.activeElement) notice.remove(); },6500);
        notice.addEventListener('blur',()=>notice.remove(),{once:true});
    }
    function record(type, id) {
        const action = type + ':' + id;
        if (!allowed.has(action)) return false;
        const data = mode==='memory' ? fallback : read();
        const today = dayOf(new Date());
        const earned = action===task(today) && !data.days.includes(today);
        if (!earned && data.activities.includes(action)) return false;
        if (earned) data.days.push(today);
        if (!data.activities.includes(action)) data.activities.push(action);
        write(data);
        if (earned) {
            if (root.SiteAnalytics?.track) {
                root.SiteAnalytics.track('daily_mission_complete',{mission_type:type, mission_id:id});
            } else {
                root.gtag?.('event','daily_mission_complete',{mission_type:type, mission_id:id});
            }
            notify();
        }
        root.dispatchEvent?.(new Event('passport-progress'));
        return earned;
    }
    function start(type, id) {
        const action = type + ':' + id;
        const today = dayOf(new Date());
        if (action !== task(today)) return false;
        const tracker = root.SiteAnalytics;
        if (tracker?.trackOnce) {
            tracker.trackOnce('daily-start:'+today+':'+action,'daily_mission_start',
                {mission_type:type, mission_id:id});
        } else {
            root.gtag?.('event','daily_mission_start',{mission_type:type, mission_id:id});
        }
        return true;
    }
    root.OrbitProgress = Object.freeze({key, snapshot, record, start, task, dayOf,
        activityIds:Object.freeze([...allowed]), labs:Object.freeze(labs), worlds:Object.freeze(worlds), whatifs:Object.freeze(whatifs)});
})(globalThis);
