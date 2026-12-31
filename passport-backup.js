(function (root) {
    'use strict';

    const SCHEMA = '3d-solar-system-passport';
    // Keep the established schema version: deepTrail is an additive, optional
    // field, so existing v1 files and the project's v1 regression remain valid.
    const VERSION = 1;
    const MAX_BYTES = 256 * 1024;
    const MAX_LIST = 10000;
    const MAX_FAVORITES = 18;
    const MAX_DEEP_VISITS = 32;
    const ACTIVITIES_KEY = root.OrbitProgress?.key || 'mzu-passport-activities-v1';
    const FAVORITES_KEY = 'mzu-favorites-v1';
    const DEEP_KEY = 'mzu-deep-trail-v1';
    const EXPEDITIONS = (root.SpacePassport?.worlds || []).map(world => [world.key, world.ids]);
    const EXPEDITION_KEYS = new Set(EXPEDITIONS.map(([key]) => key));
    const ACTIVITY_IDS = new Set(root.OrbitProgress?.activityIds || []);
    const DEEP_IDS = new Set([
        'nearby', 'galaxy', 'group', 'cosmic', 'M31', 'LMC', 'SMC', 'M33',
        'Hyades', 'Pleiades', 'Orion', 'Rosette', 'Homunculus', 'G292', 'E0102',
        'CrabNebula', 'CassiopeiaA', 'OrionNebula', 'RingNebula', 'CosmicCliffs',
        'PillarsOfCreation', 'HorseheadNebula', 'Westerlund2', 'ButterflyNebula',
        'OmegaCentauri'
    ]);

    // A passport is not a localStorage dump. These are the camera and
    // presentation fields used by the existing deep-space viewers. Anything
    // outside this finite list is rejected on import and omitted on export.
    const DEEP_FIELDS = new Set([
        'progress', 'section', 'free', 'camera', 'star', 'direction', 'speed', 'stop',
        'view', 'band', 'detail', 'zoom', 'fx', 'fy', 'showPins', 'expanded', 'photo',
        'flight', 'flightT', 'target', 'flightStart', 'flightLookStart', 'plate',
        'step', 'yaw', 'pitch', 'quality', 'mode', 'flat', 'manualFlat', 'pivot', 'pose',
        'divider', 'detailWanted', 'passOrigin', 'state', 'lastOrbit', 'lastPlate',
        'elapsed', 'tour', 'eye', 'pos', 'position', 'x', 'y', 'z', 'tx', 'ty', 'tz',
        'scale', 'bank', 'clearance', 'cut', 'focus', 'custom', 'dust', 'veil',
        'grid', 'chart', 'compare', 'at', 'jd', 'labels', 'active', 'model', 'origin',
        'range', 'arrived', 'reversed', 'lastTravel', 'field', 'viewerOpen', 'panX', 'panY',
        'map', 'showLabels', 'compareOn', 'compareBand', 'compareFraction', 'route'
    ]);
    const DEEP_PARAM_FIELDS = new Set([
        'quality', 'stop', 'band', 'compare', 'view', 'target', 'labels', 'calendar', 'yaw',
        'tilt', 'jd', 'detail', 'cut', 'reverse', 'photo'
    ]);
    const NESTED_FIELDS = new Set([...DEEP_FIELDS, 'value', 'min', 'max', 'time', 'id', 'center',
        'mw3d', 'maz', 'mel', 'mpc', 'mdust', 'mpins']);
    const SAFE_TEXT = /^[A-Za-z0-9_.:+-]{1,80}$/;
    const strings = {
        en: {
            eyebrow: 'LOCAL BACKUP', title: 'Keep your passport in your hands',
            intro: 'Export only planet discoveries, deep-space footprints and saved bookmarks. Classroom work, accounts, URLs and analytics never leave this browser.',
            export: 'Download backup', choose: 'Choose a JSON backup', import: 'Review import',
            apply: 'Apply this backup', cancel: 'Cancel', undo: 'Undo last import',
            noFile: 'Choose a JSON backup to preview it.', exported: 'Backup downloaded.',
            tooLarge: 'This file is too large. Choose a passport backup under 256 KB.',
            invalid: 'That file is not a valid 3D Solar System passport backup.',
            preview: 'Adds {expeditions} expedition groups, {discoveries} discoveries, {days} mission days, {activities} activities, {favorites} favorites and {deepVisits} deep-space footprints. {conflicts} footprint conflicts need a choice.',
            nothing: 'There is nothing new to add. Your local passport is already at least as complete.',
            confirm: 'Apply this backup to the passport on this device?',
            imported: 'Backup applied. Your current page and resume paths are unchanged.', undone: 'The last import was undone safely.',
            failed: 'Unable to save the backup or merge progress. Check browser storage and try again.',
            storage: 'Privacy-first local file. It contains no account, URL, classroom input or analytics.',
            conflict: 'When a footprint exists on both devices', conflictNewer: 'Keep the newer visit',
            conflictCurrent: 'Keep this device', conflictBackup: 'Use the backup',
            conflictHint: 'Choose which camera state to keep before applying.', count: '{count} items'
        },
        zh: {
            eyebrow: '本机备份', title: '把探索护照留在自己手里',
            intro: '只导出行星发现、深空足迹和已有收藏。课堂输入、账号、网址与统计信息不会离开本机。',
            export: '下载备份', choose: '选择 JSON 备份', import: '预览导入', apply: '应用这份备份',
            cancel: '取消', undo: '撤销上次导入', noFile: '请选择 JSON 备份文件进行预览。',
            exported: '备份已下载。', tooLarge: '文件太大，请选择 256 KB 以下的护照备份。',
            invalid: '这不是有效的三维太阳系护照备份。',
            preview: '将新增 {expeditions} 组探险、{discoveries} 条发现、{days} 个任务日、{activities} 项活动、{favorites} 个收藏和 {deepVisits} 条深空足迹；有 {conflicts} 条足迹需要选择冲突处理方式。',
            nothing: '没有新的内容可添加。本机护照已经至少同样完整。',
            confirm: '要把这份备份应用到当前设备的护照吗？',
            imported: '备份已应用。当前页面和原有续看路径保持不变。', undone: '已安全撤销上次导入。',
            failed: '无法保存或合并进度。请检查浏览器的本地存储权限与剩余空间。',
            storage: '隐私优先的本机文件，不含账号、网址、课堂输入或统计信息。',
            conflict: '同一条足迹在两台设备都存在时', conflictNewer: '保留较新的记录',
            conflictCurrent: '保留本机记录', conflictBackup: '使用备份记录',
            conflictHint: '应用前选择要保留哪一份镜头状态。', count: '{count} 项'
        },
        pt: {
            eyebrow: 'BACKUP LOCAL', title: 'Mantenha seu passaporte com você',
            intro: 'Exporte apenas descobertas planetárias, pegadas do espaço profundo e favoritos. Dados de aula, contas, URLs e análises ficam fora deste arquivo.',
            export: 'Baixar backup', choose: 'Escolher backup JSON', import: 'Revisar importação',
            apply: 'Aplicar este backup', cancel: 'Cancelar', undo: 'Desfazer última importação',
            noFile: 'Escolha um backup JSON para ver a prévia.', exported: 'Backup baixado.',
            tooLarge: 'O arquivo é grande demais. Escolha um backup com menos de 256 KB.',
            invalid: 'Este arquivo não é um backup válido do 3D Solar System.',
            preview: 'Adiciona {expeditions} grupos de expedição, {discoveries} descobertas, {days} dias de missão, {activities} atividades, {favorites} favoritos e {deepVisits} pegadas profundas. {conflicts} conflitos precisam de escolha.',
            nothing: 'Não há nada novo para adicionar. O passaporte local já está pelo menos tão completo.',
            confirm: 'Aplicar este backup ao passaporte neste dispositivo?',
            imported: 'Backup aplicado. A página atual e os caminhos de retomada permanecem iguais.',
            undone: 'A última importação foi desfeita com segurança.',
            failed: 'Não foi possível salvar ou mesclar os dados. Verifique o armazenamento do navegador.',
            storage: 'Arquivo local e privado. Não contém conta, URL, entrada de aula ou análise.',
            conflict: 'Quando uma pegada existe nos dois dispositivos', conflictNewer: 'Manter a visita mais recente',
            conflictCurrent: 'Manter este dispositivo', conflictBackup: 'Usar o backup',
            conflictHint: 'Escolha qual estado da câmera manter antes de aplicar.', count: '{count} itens'
        },
        es: {
            eyebrow: 'COPIA LOCAL', title: 'Guarda tu pasaporte contigo',
            intro: 'Exporta solo descubrimientos planetarios, huellas del espacio profundo y favoritos. El trabajo de clase, las cuentas, las URL y las métricas no salen del navegador.',
            export: 'Descargar copia', choose: 'Elegir copia JSON', import: 'Revisar importación',
            apply: 'Aplicar esta copia', cancel: 'Cancelar', undo: 'Deshacer última importación',
            noFile: 'Elige una copia JSON para ver la vista previa.', exported: 'Copia descargada.',
            tooLarge: 'El archivo es demasiado grande. Elige una copia de menos de 256 KB.',
            invalid: 'Este archivo no es una copia válida de 3D Solar System.',
            preview: 'Añade {expeditions} grupos de expedición, {discoveries} descubrimientos, {days} días de misión, {activities} actividades, {favorites} favoritos y {deepVisits} huellas profundas. Hay {conflicts} conflictos que requieren una elección.',
            nothing: 'No hay nada nuevo que añadir. Tu pasaporte local ya está igual o más completo.',
            confirm: '¿Aplicar esta copia al pasaporte de este dispositivo?',
            imported: 'Copia aplicada. La página actual y las rutas para continuar no cambian.',
            undone: 'La última importación se deshizo de forma segura.',
            failed: 'No se pudo guardar ni combinar la copia. Comprueba el almacenamiento del navegador.',
            storage: 'Archivo local y privado. No contiene cuentas, URL, entradas de clase ni métricas.',
            conflict: 'Cuando una huella existe en ambos dispositivos', conflictNewer: 'Conservar la visita más reciente',
            conflictCurrent: 'Conservar este dispositivo', conflictBackup: 'Usar la copia',
            conflictHint: 'Elige qué estado de cámara conservar antes de aplicar.', count: '{count} elementos'
        },
        vi: {
            eyebrow: 'SAO LƯU CỤC BỘ', title: 'Giữ hộ chiếu khám phá của bạn',
            intro: 'Chỉ xuất các phát hiện hành tinh, dấu chân không gian sâu và mục đã lưu. Nội dung lớp học, tài khoản, URL và số liệu không rời khỏi trình duyệt này.',
            export: 'Tải bản sao lưu', choose: 'Chọn bản sao lưu JSON', import: 'Xem trước nhập',
            apply: 'Áp dụng bản sao lưu', cancel: 'Hủy', undo: 'Hoàn tác lần nhập gần nhất',
            noFile: 'Hãy chọn bản sao lưu JSON để xem trước.', exported: 'Đã tải bản sao lưu.',
            tooLarge: 'Tệp quá lớn. Hãy chọn bản sao lưu dưới 256 KB.',
            invalid: 'Tệp này không phải bản sao lưu hộ chiếu 3D Solar System hợp lệ.',
            preview: 'Sẽ thêm {expeditions} nhóm thám hiểm, {discoveries} phát hiện, {days} ngày nhiệm vụ, {activities} hoạt động, {favorites} mục lưu và {deepVisits} dấu chân không gian sâu. Có {conflicts} xung đột cần chọn.',
            nothing: 'Không có nội dung mới. Hộ chiếu trên thiết bị này đã đầy đủ tương đương hoặc hơn.',
            confirm: 'Áp dụng bản sao lưu này vào hộ chiếu trên thiết bị?',
            imported: 'Đã áp dụng bản sao lưu. Trang hiện tại và đường dẫn tiếp tục vẫn được giữ nguyên.',
            undone: 'Đã hoàn tác lần nhập gần nhất một cách an toàn.',
            failed: 'Không thể lưu hoặc gộp dữ liệu. Hãy kiểm tra quyền lưu trữ của trình duyệt.',
            storage: 'Tệp cục bộ, ưu tiên riêng tư. Không có tài khoản, URL, nội dung lớp học hay số liệu.',
            conflict: 'Khi dấu chân có ở cả hai thiết bị', conflictNewer: 'Giữ lần thăm mới hơn',
            conflictCurrent: 'Giữ thiết bị này', conflictBackup: 'Dùng bản sao lưu',
            conflictHint: 'Chọn trạng thái máy quay cần giữ trước khi áp dụng.', count: '{count} mục'
        },
        fr: {
            eyebrow: 'SAUVEGARDE LOCALE', title: 'Gardez votre passeport avec vous',
            intro: 'Exportez uniquement les découvertes planétaires, les traces de l’espace profond et les favoris. Travail de classe, comptes, URL et statistiques restent dans ce navigateur.',
            export: 'Télécharger la sauvegarde', choose: 'Choisir une sauvegarde JSON', import: 'Prévisualiser l’import',
            apply: 'Appliquer cette sauvegarde', cancel: 'Annuler', undo: 'Annuler le dernier import',
            noFile: 'Choisissez une sauvegarde JSON pour afficher l’aperçu.', exported: 'Sauvegarde téléchargée.',
            tooLarge: 'Le fichier est trop volumineux. Choisissez une sauvegarde de moins de 256 Ko.',
            invalid: 'Ce fichier n’est pas une sauvegarde valide de 3D Solar System.',
            preview: 'Ajoute {expeditions} groupes d’expédition, {discoveries} découvertes, {days} jours de mission, {activities} activités, {favorites} favoris et {deepVisits} traces de l’espace profond. {conflicts} conflits nécessitent un choix.',
            nothing: 'Rien de nouveau à ajouter. Votre passeport local est déjà au moins aussi complet.',
            confirm: 'Appliquer cette sauvegarde au passeport de cet appareil ?',
            imported: 'Sauvegarde appliquée. La page et les parcours de reprise restent inchangés.',
            undone: 'Le dernier import a été annulé en toute sécurité.',
            failed: 'Impossible d’enregistrer ou de fusionner les données. Vérifiez le stockage du navigateur.',
            storage: 'Fichier local et privé. Il ne contient ni compte, ni URL, ni saisie de cours, ni statistique.',
            conflict: 'Lorsqu’une trace existe sur les deux appareils', conflictNewer: 'Garder la visite la plus récente',
            conflictCurrent: 'Garder cet appareil', conflictBackup: 'Utiliser la sauvegarde',
            conflictHint: 'Choisissez l’état de caméra à conserver avant application.', count: '{count} éléments'
        }
    };

    const language = () => {
        const value = String(root.SiteLanguage?.read?.() || root.document?.documentElement?.lang || 'en').toLowerCase();
        if (value.startsWith('zh')) return 'zh'; if (value.startsWith('pt')) return 'pt';
        if (value.startsWith('es')) return 'es'; if (value.startsWith('vi')) return 'vi';
        if (value.startsWith('fr')) return 'fr'; return 'en';
    };
    const changed = {
        en:'Your progress changed after import. Undo is unavailable to protect the newer data.',
        zh:'导入后产生了新进度。为保留这些记录，已停用本次撤销。',
        pt:'Seu progresso mudou após a importação. A opção de desfazer foi desativada para preservar os novos dados.',
        es:'Tu progreso cambió tras la importación. Se ha desactivado la opción de deshacer para conservar los nuevos datos.',
        vi:'Tiến trình đã thay đổi sau khi nhập. Tính năng hoàn tác đã tắt để giữ dữ liệu mới.',
        fr:'Votre progression a changé depuis l’importation. L’annulation est désactivée pour préserver les nouvelles données.'
    };
    for (const [lang,message] of Object.entries(changed)) strings[lang].changed = message;
    const text = (key, vars = {}) => Object.getOwnPropertyNames(vars).reduce(
        (value, name) => value.replaceAll('{' + name + '}', String(vars[name])),
        strings[language()]?.[key] || strings.en[key] || key
    );
    const storage = () => { try { return root.localStorage; } catch { return null; } };
    const plainObject = value => value && typeof value === 'object' && !Array.isArray(value);
    const exactKeys = (value, allowed) => plainObject(value) && Object.keys(value).every(key => allowed.has(key));
    const uniqueStrings = (value, allowed, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [], seen = new Set();
        for (const item of value) { if (typeof item !== 'string' || !allowed.has(item) || seen.has(item)) continue; seen.add(item); output.push(item); }
        return output;
    };
    const strictStrings = (value, allowed, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [], seen = new Set();
        for (const item of value) { if (typeof item !== 'string' || !allowed.has(item) || seen.has(item)) return null; seen.add(item); output.push(item); }
        return output;
    };
    const uniqueIntegers = (value, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [], seen = new Set();
        for (const item of value) { if (!Number.isInteger(item) || Math.abs(item) >= 1000000 || seen.has(item)) continue; seen.add(item); output.push(item); }
        return output.sort((a, b) => a - b);
    };
    const strictIntegers = (value, limit) => {
        if (!Array.isArray(value) || value.length > limit) return null;
        const output = [], seen = new Set();
        for (const item of value) { if (!Number.isInteger(item) || Math.abs(item) >= 1000000 || seen.has(item)) return null; seen.add(item); output.push(item); }
        return output.sort((a, b) => a - b);
    };
    const readJson = (store, key) => { if (!store) return null; try { const raw = store.getItem(key); return raw ? JSON.parse(raw) : null; } catch { return null; } };
    const favoriteIds = () => new Set(Array.isArray(root.ExplorerLibrary?.ids) ? root.ExplorerLibrary.ids.filter(item => typeof item === 'string' && item.length <= 80) : []);

    function cleanSafe(value, depth = 0, strict = true) {
        if (depth > 4) return null;
        if (typeof value === 'number') return Number.isFinite(value) && Math.abs(value) <= 10000000 ? value : null;
        if (typeof value === 'boolean') return value;
        if (typeof value === 'string') {
            if (value === '') return '';
            if (value.length > 80 || !SAFE_TEXT.test(value) || /https?|www\.|\\|\/|<|>/i.test(value)) return null;
            return value;
        }
        if (Array.isArray(value)) {
            if (value.length > 32) return null;
            const output = [];
            for (const item of value) { const clean = cleanSafe(item, depth + 1, strict); if (clean === null) return null; output.push(clean); }
            return output;
        }
        if (!plainObject(value) || Object.keys(value).length > 24) return null;
        const output = {};
        for (const [key, item] of Object.entries(value)) {
            if (item === null && key === 'center') continue;
            if (!NESTED_FIELDS.has(key)) { if (strict) return null; continue; }
            const clean = cleanSafe(item, depth + 1, strict); if (clean === null) return null; output[key] = clean;
        }
        return output;
    }

    function cleanDeepVisit(value, strict = true) {
        if (!plainObject(value) || !exactKeys(value, new Set(['id', 'at', 'data', 'params', 'pinned']))) return null;
        if (typeof value.id !== 'string' || !DEEP_IDS.has(value.id) || !Number.isFinite(value.at) || value.at < 0 || value.at > 4102444800000) return null;
        if (!plainObject(value.data)) return null;
        const data = {};
        for (const [key, item] of Object.entries(value.data)) {
            // Labels are translated by the destination. Persist only identifiers and camera data.
            if (item === null && ['map','tour','lastOrbit','lastPlate','custom','flightStart','flightLookStart','route','pivot','pose','target','focus'].includes(key)) continue;
            if (!DEEP_FIELDS.has(key)) { if (strict) return null; continue; }
            const clean = cleanSafe(item, 0, strict); if (clean === null) return null; data[key] = clean;
        }
        const params = {};
        if (value.params !== undefined) {
            if (!plainObject(value.params)) return null;
            for (const [key, item] of Object.entries(value.params)) {
                if (!DEEP_PARAM_FIELDS.has(key)) { if (strict) return null; continue; }
                if (typeof item !== 'string' || item.length > 80 || !SAFE_TEXT.test(item) || /https?|www\.|\\|\/|<|>/i.test(item)) return null;
                params[key] = item;
            }
        }
        return { id: value.id, at: Math.round(value.at), data, params, pinned: value.pinned === true };
    }
    function cleanDeepTrail(value, strict = true) {
        if (!plainObject(value) || !exactKeys(value, new Set(['disabled', 'visits']))) return null;
        if (value.disabled !== undefined && typeof value.disabled !== 'boolean') return null;
        if (!Array.isArray(value.visits) || value.visits.length > MAX_DEEP_VISITS) return null;
        const visits = [], seen = new Set();
        for (const visit of value.visits) {
            const clean = cleanDeepVisit(visit, strict);
            if (!clean || seen.has(clean.id)) { if (strict) return null; continue; }
            seen.add(clean.id); visits.push(clean);
        }
        visits.sort((a, b) => b.at - a.at); return { disabled: value.disabled === true, visits };
    }
    const emptyData = () => ({ expeditions: Object.fromEntries(EXPEDITIONS.map(([key]) => [key, []])), activities: { days: [], activities: [] }, favorites: [], deepTrail: { disabled: false, visits: [] } });

    function readCurrent(store = storage()) {
        const data = emptyData();
        for (const [key, ids] of EXPEDITIONS) data.expeditions[key] = uniqueStrings(readJson(store, key), new Set(ids), ids.length) || [];
        const progress = readJson(store, ACTIVITIES_KEY);
        if (plainObject(progress)) { data.activities.days = uniqueIntegers(progress.days, MAX_LIST) || []; data.activities.activities = uniqueStrings(progress.activities, ACTIVITY_IDS, ACTIVITY_IDS.size) || []; }
        data.favorites = uniqueStrings(readJson(store, FAVORITES_KEY), favoriteIds(), MAX_FAVORITES) || [];
        data.deepTrail = cleanDeepTrail(readJson(store, DEEP_KEY) || { disabled: false, visits: [] }, false) || data.deepTrail;
        return data;
    }
    function createPayload(store = storage()) {
        const data = readCurrent(store);
        return { schema: SCHEMA, version: VERSION, exportedAt: new Date().toISOString(), expeditions: data.expeditions, activities: data.activities, favorites: data.favorites, deepTrail: data.deepTrail };
    }
    function validate(input, options = {}) {
        const errors = [], topKeys = new Set(['schema', 'version', 'exportedAt', 'expeditions', 'activities', 'favorites', 'deepTrail']);
        if (!plainObject(input) || !Object.keys(input).every(key => topKeys.has(key)) || input.schema !== SCHEMA || ![1, VERSION].includes(input.version)) return { ok: false, errors: ['schema'] };
        if (input.exportedAt !== undefined && (typeof input.exportedAt !== 'string' || Number.isNaN(Date.parse(input.exportedAt)))) errors.push('date');
        const result = emptyData();
        if (!plainObject(input.expeditions) || !Object.keys(input.expeditions).every(key => EXPEDITION_KEYS.has(key))) errors.push('expeditions');
        else for (const [key, ids] of EXPEDITIONS) if (input.expeditions[key] !== undefined) { const clean = strictStrings(input.expeditions[key], new Set(ids), ids.length); if (!clean) errors.push(key); else result.expeditions[key] = clean; }
        if (!plainObject(input.activities) || !exactKeys(input.activities, new Set(['days', 'activities']))) errors.push('activities');
        else { result.activities.days = strictIntegers(input.activities.days, MAX_LIST); result.activities.activities = strictStrings(input.activities.activities, ACTIVITY_IDS, ACTIVITY_IDS.size); if (!result.activities.days || !result.activities.activities) errors.push('activity-values'); }
        const allowedFavorites = options.allowedFavoriteIds instanceof Set ? options.allowedFavoriteIds : favoriteIds();
        result.favorites = strictStrings(input.favorites, allowedFavorites, MAX_FAVORITES); if (!result.favorites) errors.push('favorite-values');
        if (input.deepTrail !== undefined) { result.deepTrail = cleanDeepTrail(input.deepTrail, true); if (!result.deepTrail) errors.push('deep-trail'); }
        if (errors.length) return { ok: false, errors }; return { ok: true, value: { schema: SCHEMA, version: VERSION, ...result } };
    }
    function mergeData(current, incoming, allowedFavorites, conflict = 'newer') {
        const merged = emptyData(), breakdown = { expeditions: 0, discoveries: 0, days: 0, activities: 0, favorites: 0 };
        Object.defineProperties(breakdown, { deepVisits: { value: 0, writable: true }, conflicts: { value: 0, writable: true } });
        for (const [key] of EXPEDITIONS) { const existing = new Set(current.expeditions[key] || []), incomingValues = incoming.expeditions[key] || [], newValues = incomingValues.filter(value => !existing.has(value)); merged.expeditions[key] = [...new Set([...existing, ...incomingValues])]; breakdown.discoveries += newValues.length; if (newValues.length) breakdown.expeditions++; }
        const existingDays = new Set(current.activities.days || []), existingActivities = new Set(current.activities.activities || []);
        breakdown.days = (incoming.activities.days || []).filter(day => !existingDays.has(day)).length; breakdown.activities = (incoming.activities.activities || []).filter(activity => !existingActivities.has(activity)).length;
        merged.activities.days = [...new Set([...existingDays, ...(incoming.activities.days || [])])].sort((a, b) => a - b); merged.activities.activities = [...new Set([...existingActivities, ...(incoming.activities.activities || [])])];
        const allowed = allowedFavorites instanceof Set ? allowedFavorites : new Set(), existingFavorites = new Set((current.favorites || []).filter(item => allowed.has(item))), incomingFavorites = (incoming.favorites || []).filter(item => allowed.has(item));
        merged.favorites = [...new Set([...existingFavorites, ...incomingFavorites])].slice(0, MAX_FAVORITES); breakdown.favorites = merged.favorites.filter(item => !existingFavorites.has(item)).length;
        const oldTrail = current.deepTrail || { disabled: false, visits: [] }, newTrail = incoming.deepTrail || { disabled: false, visits: [] }, byId = new Map((oldTrail.visits || []).map(visit => [visit.id, visit]));
        for (const visit of newTrail.visits || []) { const old = byId.get(visit.id); if (!old) { byId.set(visit.id, visit); breakdown.deepVisits++; continue; } breakdown.conflicts++; if (conflict === 'backup' || (conflict === 'newer' && visit.at > old.at)) byId.set(visit.id, visit); }
        merged.deepTrail = { disabled: oldTrail.disabled, visits: [...byId.values()].sort((a, b) => b.at - a.at).slice(0, MAX_DEEP_VISITS) };
        const replaced = [...byId.values()].some(visit => !oldTrail.visits?.some(old => old.id === visit.id && JSON.stringify(old) === JSON.stringify(visit)));
        const additions = breakdown.discoveries + breakdown.days + breakdown.activities + breakdown.favorites + breakdown.deepVisits;
        return { data: merged, additions, changed: additions > 0 || replaced, breakdown };
    }
    function serialized(data) { return new Map([...EXPEDITIONS.map(([key]) => [key, JSON.stringify(data.expeditions[key])]), [ACTIVITIES_KEY, JSON.stringify(data.activities)], [FAVORITES_KEY, JSON.stringify(data.favorites)], [DEEP_KEY, JSON.stringify(data.deepTrail)]]); }
    function writeRecords(writes, store) {
        const previous = new Map();
        const write = (key,value) => value === null ? store.removeItem(key) : store.setItem(key,value);
        try {
            for (const [key] of writes) previous.set(key,store.getItem(key));
            for (const [key,value] of writes) write(key,value);
            return {ok:true,previous};
        } catch {
            for (const [key,value] of previous) {
                try { write(key,value); } catch { /* best effort if storage was revoked */ }
            }
            return {ok:false,reason:'write'};
        }
    }
    const writeData = (data,store) => writeRecords(serialized(data),store);
    function notify() { root.dispatchEvent?.(new Event('passport-progress')); root.dispatchEvent?.(new Event('storage')); }
    function applyMerge(incoming, store = storage(), options = {}) {
        if (!store) return { ok: false, reason: 'storage' }; const valid = validate(incoming, options); if (!valid.ok) return { ok: false, reason: 'invalid', errors: valid.errors };
        const current = readCurrent(store), allowed = options.allowedFavoriteIds instanceof Set ? options.allowedFavoriteIds : favoriteIds(), merged = mergeData(current, valid.value, allowed, options.conflict || 'newer'), saved = writeData(merged.data, store);
        if (!saved.ok) return saved; notify(); return { ok: true, undo: {before:saved.previous, after:serialized(merged.data)}, additions: merged.additions, changed: merged.changed, breakdown: merged.breakdown, data: merged.data, previous: { schema: SCHEMA, version: VERSION, ...current } };
    }
    function restore(data, store = storage(), options = {}) {
        if (!store) return { ok: false, reason: 'storage' }; const valid = validate(data, options); if (!valid.ok) return { ok: false, reason: 'invalid', errors: valid.errors }; const saved = writeData(valid.value, store); if (!saved.ok) return saved; notify(); return { ok: true, data: valid.value };
    }
    function download(store = storage()) {
        if (!store) return { ok: false, reason: 'storage' }; const body = JSON.stringify(createPayload(store), null, 2), BlobCtor = root.Blob || Blob;
        if (!root.document?.createElement || !root.URL?.createObjectURL || !BlobCtor) return { ok: false, reason: 'download' }; const blob = new BlobCtor([body], { type: 'application/json' }), link = root.document.createElement('a');
        link.href = root.URL.createObjectURL(blob); link.download = '3d-solar-system-passport.json'; root.document.body?.append(link); link.click(); link.remove(); root.setTimeout?.(() => root.URL.revokeObjectURL(link.href), 1000); return { ok: true, bytes: body.length };
    }
    function counts(value) { const data = value || { expeditions: {}, activities: {}, favorites: [], deepTrail: {} }; return { expeditions: Object.values(data.expeditions || {}).filter(items => items.length).length, discoveries: Object.values(data.expeditions || {}).reduce((total, items) => total + items.length, 0), days: data.activities?.days?.length || 0, activities: data.activities?.activities?.length || 0, favorites: data.favorites?.length || 0, deepVisits: data.deepTrail?.visits?.length || 0 }; }

    function mount() {
        const section = root.document?.getElementById('passport-backup'); if (!section || section.dataset.backupMounted) return;
        section.dataset.backupMounted = 'true'; section.classList.add('passport-backup');
        section.innerHTML = '<div class="passport-backup-heading"><div><p class="eyebrow" data-backup="eyebrow"></p><h2 data-backup="title"></h2></div><p data-backup="intro"></p></div>' +
            '<div class="passport-backup-actions"><button id="passport-backup-export" class="primary-button" type="button"></button><label class="secondary-button passport-backup-file"><span data-backup="choose"></span><input id="passport-backup-file" type="file" accept="application/json,.json"></label></div>' +
            '<p class="passport-backup-storage" data-backup="storage"></p><div id="passport-backup-preview" class="passport-backup-preview" role="status" aria-live="polite" hidden></div>' +
            '<div class="passport-backup-confirm" hidden><div class="passport-backup-conflict"><label for="passport-backup-conflict" data-backup="conflict"></label><select id="passport-backup-conflict"><option value="newer"></option><option value="current"></option><option value="backup"></option></select><small data-backup="conflictHint"></small></div><button id="passport-backup-apply" class="primary-button" type="button"></button><button id="passport-backup-cancel" class="text-button" type="button"></button></div>' +
            '<button id="passport-backup-undo" class="secondary-button passport-backup-undo" type="button" hidden></button>';
        let pending = null, undoData = null, statusKey, statusVars, requestId = 0; const $ = id => root.document.getElementById(id), allowed = () => favoriteIds();
        const status = (key, vars) => { statusKey = key; statusVars = vars; const element = $('passport-backup-preview'); element.hidden = !key; element.textContent = text(key, vars); };
        const preview = () => { if (!pending) return; const merged = mergeData(readCurrent(), pending, allowed(), $('passport-backup-conflict').value); status(merged.changed ? 'preview' : 'nothing', merged.breakdown); section.querySelector('.passport-backup-confirm').hidden = !merged.changed; };
        const render = () => { section.querySelectorAll('[data-backup]').forEach(element => { element.textContent = text(element.dataset.backup); }); $('passport-backup-export').textContent = text('export'); $('passport-backup-apply').textContent = text('apply'); $('passport-backup-cancel').textContent = text('cancel'); $('passport-backup-undo').textContent = text('undo'); const select = $('passport-backup-conflict'); select.options[0].textContent = text('conflictNewer'); select.options[1].textContent = text('conflictCurrent'); select.options[2].textContent = text('conflictBackup'); if (statusKey) status(statusKey, statusVars); if (pending) preview(); };
        const resetPending = () => { requestId++; pending = null; section.querySelector('.passport-backup-confirm').hidden = true; $('passport-backup-file').value = ''; };
        $('passport-backup-export').addEventListener('click', () => { const result = download(); resetPending(); status(result.ok ? 'exported' : 'failed'); if (result.ok) root.SiteAnalytics?.track?.('passport_backup_export'); });
        $('passport-backup-file').addEventListener('change', async event => { const file = event.target.files?.[0]; resetPending(); const currentRequest = requestId; if (!file) return status('noFile'); if (file.size > MAX_BYTES) return status('tooLarge'); try { const raw = await file.text(); if (currentRequest !== requestId) return; if (new Blob([raw]).size > MAX_BYTES) return status('tooLarge'); const result = validate(JSON.parse(raw), { allowedFavoriteIds: allowed() }); if (!result.ok) return status('invalid'); pending = result.value; $('passport-backup-conflict').value = 'newer'; preview(); root.SiteAnalytics?.track?.('passport_backup_preview'); } catch { if (currentRequest === requestId) status('invalid'); } });
        $('passport-backup-conflict').addEventListener('change', preview);
        $('passport-backup-apply').addEventListener('click', () => { if (!pending || !(root.confirm?.(text('confirm')) ?? true)) return; const mode = $('passport-backup-conflict').value, result = applyMerge(pending, storage(), { allowedFavoriteIds: allowed(), conflict: mode }); if (!result.ok) { status('failed'); return resetPending(); } undoData = result.undo; $('passport-backup-undo').hidden = false; resetPending(); status('imported'); root.SiteAnalytics?.track?.('passport_backup_import', { added_count: result.additions, conflict_mode: mode }); });
        $('passport-backup-cancel').addEventListener('click', () => { resetPending(); status('noFile'); });
        $('passport-backup-undo').addEventListener('click', () => {
            const store = storage();
            if (!undoData || !store) return status('failed');
            // A discovery or a new save in another tab must never be overwritten by a stale undo.
            try {
                for (const [key,expected] of undoData.after) {
                    if (store.getItem(key) !== expected) {
                        $('passport-backup-undo').hidden = true;
                        undoData = null;
                        return status('changed');
                    }
                }
            } catch { return status('failed'); }
            if (!writeRecords(undoData.before,store).ok) return status('failed');
            undoData = null;
            $('passport-backup-undo').hidden = true;
            resetPending();
            notify();
            status('undone');
        });
        render(); const observer = root.MutationObserver && new MutationObserver(render); observer?.observe(root.document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    root.PassportBackup = Object.freeze({ schema: SCHEMA, version: VERSION, maxBytes: MAX_BYTES, createPayload, validate, readCurrent, mergeData, applyMerge, restore, counts, mount });
    if (root.document?.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
}(globalThis));
