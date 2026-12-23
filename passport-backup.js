(function (root) {
    'use strict';

    const SCHEMA = '3d-solar-system-passport';
    const VERSION = 1;
    const MAX_BYTES = 256 * 1024;
    const MAX_LIST = 10000;
    const MAX_FAVORITES = 18;
    const ACTIVITIES_KEY = root.OrbitProgress.key;
    const FAVORITES_KEY = 'mzu-favorites-v1';
    const EXPEDITIONS = root.SpacePassport.worlds.map(world => [world.key, world.ids]);
    const ACTIVITY_IDS = new Set(root.OrbitProgress.activityIds);
    const strings = {
        en: {
            eyebrow: 'LOCAL BACKUP',
            title: 'Keep a copy of your passport',
            intro: 'Export your discoveries, daily missions and saved favorites as a small JSON file. Recent browsing history stays on this device.',
            export: 'Download backup',
            choose: 'Choose a JSON backup',
            import: 'Review import',
            apply: 'Merge this backup',
            cancel: 'Cancel',
            noFile: 'Choose a JSON backup to preview it.',
            exported: 'Backup downloaded.',
            tooLarge: 'This file is too large. Choose a passport backup under 256 KB.',
            invalid: 'That file is not a valid 3D Solar System passport backup.',
            preview: '{expeditions} expedition groups, {discoveries} discoveries, {days} mission days, {activities} activities and {favorites} favorites will be added. Existing progress is kept.',
            nothing: 'There is nothing new to add. Your local passport is already at least as complete.',
            confirm: 'Merge this backup into the passport on this device?',
            imported: 'Backup merged. Refreshing your passport…',
            failed: 'Unable to save the backup or merge progress. Check browser storage and try again.',
            storage: 'Keep the file on your device or move it to another browser. Save Gravity Sandbox projects separately.',
            count: '{count} items'
        },
        zh: {
            eyebrow: '本机备份',
            title: '保留一份护照备份',
            intro: '将探索发现、每日任务和收藏导出为一个小型 JSON 文件。最近访问记录仍只保存在本机。',
            export: '下载备份',
            choose: '选择 JSON 备份',
            import: '预览导入',
            apply: '合并这份备份',
            cancel: '取消',
            noFile: '请选择 JSON 备份文件进行预览。',
            exported: '备份已下载。',
            tooLarge: '文件太大，请选择 256 KB 以下的护照备份。',
            invalid: '这不是有效的三维太阳系护照备份。',
            preview: '将新增 {expeditions} 组探险、{discoveries} 条发现、{days} 个任务日、{activities} 项活动和 {favorites} 个收藏。现有进度会保留。',
            nothing: '没有新的内容可添加。本机护照已经至少同样完整。',
            confirm: '要把这份备份合并到当前设备的护照吗？',
            imported: '备份已合并，正在刷新护照……',
            failed: '无法备份或合并进度。请检查浏览器的本地存储权限与剩余空间。',
            storage: '文件保存在本机，也可以带到另一台设备恢复。引力沙盒作品需要在沙盒里单独导出。',
            count: '{count} 项'
        },
        pt: {
            eyebrow: 'BACKUP LOCAL',
            title: 'Guarde uma cópia do passaporte',
            intro: 'Exporte descobertas, missões diárias e favoritos como um pequeno arquivo JSON. O histórico recente fica neste dispositivo.',
            export: 'Baixar backup',
            choose: 'Escolher backup JSON',
            import: 'Revisar importação',
            apply: 'Mesclar este backup',
            cancel: 'Cancelar',
            noFile: 'Escolha um backup JSON para ver a prévia.',
            exported: 'Backup baixado.',
            tooLarge: 'O arquivo é grande demais. Escolha um backup com menos de 256 KB.',
            invalid: 'Este arquivo não é um backup válido do 3D Solar System.',
            preview: '{expeditions} grupos de expedição, {discoveries} descobertas, {days} dias de missão, {activities} atividades e {favorites} favoritos serão adicionados. O progresso existente será mantido.',
            nothing: 'Não há nada novo para adicionar. O passaporte local já está pelo menos tão completo.',
            confirm: 'Mesclar este backup ao passaporte neste dispositivo?',
            imported: 'Backup mesclado. Atualizando o passaporte…',
            failed: 'Não foi possível salvar ou mesclar os dados. Verifique o armazenamento do navegador.',
            storage: 'Use o arquivo neste dispositivo ou em outro navegador. Exporte seus projetos de gravidade separadamente.',
            count: '{count} itens'
        },
        es: {
            eyebrow: 'COPIA LOCAL',
            title: 'Guarda una copia de tu pasaporte',
            intro: 'Exporta descubrimientos, misiones diarias y favoritos en un archivo JSON pequeño. El historial reciente permanece en este dispositivo.',
            export: 'Descargar copia',
            choose: 'Elegir copia JSON',
            import: 'Revisar importación',
            apply: 'Combinar esta copia',
            cancel: 'Cancelar',
            noFile: 'Elige una copia JSON para ver la vista previa.',
            exported: 'Copia descargada.',
            tooLarge: 'El archivo es demasiado grande. Elige una copia de menos de 256 KB.',
            invalid: 'Este archivo no es una copia válida de 3D Solar System.',
            preview: 'Se añadirán {expeditions} grupos de expedición, {discoveries} descubrimientos, {days} días de misión, {activities} actividades y {favorites} favoritos. El progreso existente se conservará.',
            nothing: 'No hay nada nuevo que añadir. Tu pasaporte local ya está igual o más completo.',
            confirm: '¿Combinar esta copia con el pasaporte de este dispositivo?',
            imported: 'Copia combinada. Actualizando el pasaporte…',
            failed: 'No se pudo guardar ni combinar la copia. Comprueba el almacenamiento del navegador.',
            storage: 'Usa el archivo en este dispositivo o en otro navegador. Exporta tus proyectos de gravedad por separado.',
            count: '{count} elementos'
        }
    };

    const language = () => {
        const value = root.SiteLanguage?.read?.() || root.document?.documentElement?.lang || 'en';
        if (root.SiteLanguage?.extended?.(value)) return value;
        return String(value).toLowerCase().startsWith('zh') ? 'zh'
            : String(value).toLowerCase().startsWith('pt') ? 'pt'
                : String(value).toLowerCase().startsWith('es') ? 'es' : 'en';
    };
    const text = (key, vars = {}) => Object.keys(vars).reduce(
        (value, name) => value.replaceAll('{' + name + '}', String(vars[name])),
        strings[language()]?.[key] || root.SiteLanguage?.t?.(strings.en[key]) || strings.en[key] || key
    );
    const storage = () => {
        try { return root.localStorage; } catch { return null; }
    };
    const plainObject = value => value && typeof value === 'object' && !Array.isArray(value);
    const uniqueStrings = (value, allowed, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [];
        const seen = new Set();
        for (const item of value) {
            if (typeof item !== 'string' || !allowed.has(item) || seen.has(item)) continue;
            seen.add(item);
            output.push(item);
        }
        return output;
    };
    const strictStrings = (value, allowed, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [];
        const seen = new Set();
        for (const item of value) {
            if (typeof item !== 'string' || !allowed.has(item) || seen.has(item)) return null;
            seen.add(item);
            output.push(item);
        }
        return output;
    };
    const uniqueIntegers = (value, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [];
        const seen = new Set();
        for (const item of value) {
            if (!Number.isInteger(item) || Math.abs(item) >= 1000000 || seen.has(item)) continue;
            seen.add(item);
            output.push(item);
        }
        return output.sort((a, b) => a - b);
    };
    const strictIntegers = (value, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [];
        const seen = new Set();
        for (const item of value) {
            if (!Number.isInteger(item) || Math.abs(item) >= 1000000 || seen.has(item)) return null;
            seen.add(item);
            output.push(item);
        }
        return output.sort((a, b) => a - b);
    };
    const readJson = (store, key) => {
        if (!store) return null;
        try {
            const raw = store.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch { return null; }
    };
    const favoriteIds = () => {
        const ids = root.ExplorerLibrary?.ids;
        if (Array.isArray(ids)) return new Set(ids.filter(item => typeof item === 'string' && item.length <= 80));
        return new Set();
    };
    const emptyData = () => ({
        expeditions: Object.fromEntries(EXPEDITIONS.map(([key]) => [key, []])),
        activities: { days: [], activities: [] },
        favorites: []
    });

    function readCurrent(store = storage()) {
        const data = emptyData();
        for (const [key, ids] of EXPEDITIONS) {
            const parsed = readJson(store, key);
            data.expeditions[key] = uniqueStrings(parsed, new Set(ids), ids.length) || [];
        }
        const progress = readJson(store, ACTIVITIES_KEY);
        if (plainObject(progress)) {
            data.activities.days = uniqueIntegers(progress.days, MAX_LIST) || [];
            data.activities.activities = uniqueStrings(progress.activities, ACTIVITY_IDS, ACTIVITY_IDS.size) || [];
        }
        const favorites = readJson(store, FAVORITES_KEY);
        data.favorites = uniqueStrings(favorites, favoriteIds(), MAX_FAVORITES) || [];
        return data;
    }

    function createPayload(store = storage()) {
        const data = readCurrent(store);
        return {
            schema: SCHEMA,
            version: VERSION,
            exportedAt: new Date().toISOString(),
            expeditions: data.expeditions,
            activities: data.activities,
            favorites: data.favorites
        };
    }

    function validate(input, options = {}) {
        const errors = [];
        if (!plainObject(input) || input.schema !== SCHEMA || input.version !== VERSION) {
            return { ok: false, errors: ['schema'] };
        }
        if (input.exportedAt !== undefined && (typeof input.exportedAt !== 'string' || Number.isNaN(Date.parse(input.exportedAt)))) errors.push('date');
        const result = emptyData();
        if (!plainObject(input.expeditions)) errors.push('expeditions');
        else {
            for (const [key, ids] of EXPEDITIONS) {
                if (input.expeditions[key] !== undefined) {
                    const clean = strictStrings(input.expeditions[key], new Set(ids), ids.length);
                    if (!clean) errors.push(key);
                    else result.expeditions[key] = clean;
                }
            }
        }
        if (!plainObject(input.activities)) errors.push('activities');
        else {
            result.activities.days = strictIntegers(input.activities.days, MAX_LIST);
            result.activities.activities = strictStrings(input.activities.activities, ACTIVITY_IDS, ACTIVITY_IDS.size);
            if (!result.activities.days || !result.activities.activities) errors.push('activity-values');
        }
        const allowedFavorites = options.allowedFavoriteIds instanceof Set
            ? options.allowedFavoriteIds : favoriteIds();
        if (!Array.isArray(input.favorites)) errors.push('favorites');
        else {
            result.favorites = strictStrings(input.favorites, allowedFavorites, MAX_FAVORITES);
            if (!result.favorites) errors.push('favorite-values');
        }
        if (errors.length) return { ok: false, errors };
        return { ok: true, value: { schema: SCHEMA, version: VERSION, ...result } };
    }

    function mergeData(current, incoming, allowedFavorites) {
        const merged = emptyData();
        const breakdown = { expeditions: 0, discoveries: 0, days: 0, activities: 0, favorites: 0 };
        let additions = 0;
        for (const [key] of EXPEDITIONS) {
            const existing = new Set(current.expeditions[key] || []);
            const incomingValues = incoming.expeditions[key] || [];
            const newValues = incomingValues.filter(value => !existing.has(value));
            const values = [...new Set([...existing, ...incomingValues])];
            merged.expeditions[key] = values;
            breakdown.discoveries += newValues.length;
            if (newValues.length) breakdown.expeditions += 1;
        }
        const existingDays = new Set(current.activities.days || []);
        const existingActivities = new Set(current.activities.activities || []);
        breakdown.days = (incoming.activities.days || []).filter(day => !existingDays.has(day)).length;
        const newActivities = (incoming.activities.activities || []).filter(activity => !existingActivities.has(activity));
        breakdown.activities = newActivities.length;
        merged.activities.days = [...new Set([...existingDays, ...(incoming.activities.days || [])])].sort((a, b) => a - b);
        merged.activities.activities = [...new Set([...existingActivities, ...(incoming.activities.activities || [])])];
        const allowed = allowedFavorites instanceof Set ? allowedFavorites : new Set();
        const existingFavorites = new Set(current.favorites || []);
        const newFavorites = (incoming.favorites || []).filter(item => allowed.has(item) && !existingFavorites.has(item));
        merged.favorites = [...new Set([...existingFavorites, ...(incoming.favorites || [])])].filter(item => allowed.has(item)).slice(0, MAX_FAVORITES);
        breakdown.favorites = Math.max(0, Math.min(newFavorites.length, merged.favorites.length - existingFavorites.size));
        additions = breakdown.discoveries + breakdown.days + breakdown.activities + breakdown.favorites;
        return { data: merged, additions: Math.max(0, additions), breakdown };
    }

    function serialized(data) {
        return new Map([
            ...EXPEDITIONS.map(([key]) => [key, JSON.stringify(data.expeditions[key])]),
            [ACTIVITIES_KEY, JSON.stringify(data.activities)],
            [FAVORITES_KEY, JSON.stringify(data.favorites)]
        ]);
    }

    function applyMerge(incoming, store = storage(), options = {}) {
        if (!store) return { ok: false, reason: 'storage' };
        const valid = validate(incoming, options);
        if (!valid.ok) return { ok: false, reason: 'invalid', errors: valid.errors };
        const current = readCurrent(store);
        const allowed = options.allowedFavoriteIds instanceof Set ? options.allowedFavoriteIds : favoriteIds();
        const merged = mergeData(current, valid.value, allowed);
        const writes = serialized(merged.data);
        const previous = new Map();
        try {
            for (const [key, value] of writes) previous.set(key, store.getItem(key));
            for (const [key, value] of writes) store.setItem(key, value);
        } catch (error) {
            for (const [key, value] of previous) {
                try {
                    if (value === null) store.removeItem(key); else store.setItem(key, value);
                } catch { /* Best-effort rollback; no data is intentionally removed. */ }
            }
            return { ok: false, reason: 'write' };
        }
        root.dispatchEvent?.(new Event('passport-progress'));
        return { ok: true, additions: merged.additions, breakdown: merged.breakdown, data: merged.data };
    }

    function download(store = storage()) {
        if (!store) return { ok:false, reason:'storage' };
        const payload = createPayload(store);
        const body = JSON.stringify(payload, null, 2);
        if (!root.document?.createElement || !root.URL?.createObjectURL) return { ok: false, reason: 'download' };
        const blob = new Blob([body], { type: 'application/json' });
        const link = root.document.createElement('a');
        link.href = root.URL.createObjectURL(blob);
        link.download = '3d-solar-system-passport.json';
        link.click();
        root.setTimeout?.(() => root.URL.revokeObjectURL(link.href), 1000);
        return { ok: true, bytes: body.length };
    }

    function counts(value) {
        const data = value || emptyData();
        return {
            expeditions: Object.values(data.expeditions || {}).filter(items => items.length).length,
            discoveries: Object.values(data.expeditions || {}).reduce((total, items) => total + items.length, 0),
            days: data.activities?.days?.length || 0,
            activities: data.activities?.activities?.length || 0,
            favorites: data.favorites?.length || 0
        };
    }

    function mount() {
        const section = root.document?.getElementById('passport-backup');
        if (!section || section.dataset.backupMounted) return;
        section.dataset.backupMounted = 'true';
        section.classList.add('passport-backup');
        section.innerHTML = '<div class="passport-backup-heading"><div><p class="eyebrow" data-backup="eyebrow"></p><h2 data-backup="title"></h2></div><p data-backup="intro"></p></div>' +
            '<div class="passport-backup-actions"><button id="passport-backup-export" class="primary-button" type="button"></button><label class="secondary-button passport-backup-file"><span data-backup="choose"></span><input id="passport-backup-file" type="file" accept="application/json,.json"></label></div>' +
            '<p class="passport-backup-storage" data-backup="storage"></p><div id="passport-backup-preview" class="passport-backup-preview" role="status" aria-live="polite" hidden></div>' +
            '<div class="passport-backup-confirm" hidden><button id="passport-backup-apply" class="primary-button" type="button"></button><button id="passport-backup-cancel" class="text-button" type="button"></button></div>';
        let pending = null, statusKey, statusVars, requestId=0;
        const $ = id => root.document.getElementById(id);
        const render = () => {
            section.querySelectorAll('[data-backup]').forEach(element => {
                element.textContent = text(element.dataset.backup);
            });
            $('passport-backup-export').textContent = text('export');
            $('passport-backup-apply').textContent = text('apply');
            $('passport-backup-cancel').textContent = text('cancel');
            if(statusKey) status(statusKey, statusVars);
        };
        const status = (key, vars) => {
            statusKey=key; statusVars=vars;
            const message=text(key,vars);
            const element = $('passport-backup-preview');
            element.hidden = !message;
            element.textContent = message || '';
        };
        const resetPending = () => {
            requestId++;
            pending = null;
            section.querySelector('.passport-backup-confirm').hidden = true;
            $('passport-backup-file').value = '';
        };
        const allowed = () => {
            const ids = root.ExplorerLibrary?.ids;
            return new Set(Array.isArray(ids) ? ids.filter(item => typeof item === 'string') : []);
        };
        $('passport-backup-export').addEventListener('click', () => {
            const result = download();
            resetPending();
            status(result.ok ? 'exported' : 'failed');
            if(result.ok) root.SiteAnalytics?.track?.('passport_backup_export');
        });
        $('passport-backup-file').addEventListener('change', async event => {
            const file = event.target.files?.[0];
            resetPending();
            const currentRequest=requestId;
            if (!file) return status('noFile');
            if (file.size > MAX_BYTES) return status('tooLarge');
            try {
                const raw = await file.text();
                if(currentRequest!==requestId) return;
                if (new Blob([raw]).size > MAX_BYTES) return status('tooLarge');
                const parsed = JSON.parse(raw);
                const result = validate(parsed, { allowedFavoriteIds: allowed() });
                if (!result.ok) return status('invalid');
                pending = result.value;
                const current = readCurrent();
                const merged = mergeData(current, pending, allowed());
                status(merged.additions ? 'preview' : 'nothing', merged.breakdown);
                section.querySelector('.passport-backup-confirm').hidden = !merged.additions;
                root.SiteAnalytics?.track?.('passport_backup_preview');
            } catch {
                if(currentRequest===requestId) status('invalid');
            }
        });
        $('passport-backup-apply').addEventListener('click', () => {
            if (!pending || !root.confirm(text('confirm'))) return;
            const result = applyMerge(pending, storage(), { allowedFavoriteIds: allowed() });
            if (!result.ok) {
                status('failed');
                return resetPending();
            }
            status('imported');
            root.SiteAnalytics?.track?.('passport_backup_import', { added_count: result.additions });
            root.setTimeout?.(() => root.location?.reload?.(), 250);
        });
        $('passport-backup-cancel').addEventListener('click', () => {
            resetPending();
            status('noFile');
        });
        render();
        const observer = root.MutationObserver && new MutationObserver(render);
        observer?.observe(root.document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    root.PassportBackup = Object.freeze({
        schema: SCHEMA, version: VERSION, maxBytes: MAX_BYTES,
        createPayload, validate, readCurrent, mergeData, applyMerge, counts, mount
    });
    if (root.document?.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mount, { once: true });
    else mount();
}(globalThis));
