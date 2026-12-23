// Used only by the local language pilot, before site-language.js initializes.
(function (root) {
    const phrases = new Map(Object.entries(root.LanguagePilotData)
        .map(([key, pair]) => [key.trim().replace(/\s+/g, ' '),pair]));
    delete root.LanguagePilotData;
    function translate(text, lang) {
        const vi = lang === 'vi';
        const lookup = key => phrases.get(key)?.[vi ? 0 : 1];
        const direct = lookup(text);
        if (direct != null) return direct;
        let match;
        if ((match = /^Speed:\s*(.*)$/.exec(text))) return (vi ? 'Tốc độ: ' : 'Vitesse : ') + match[1];
        if ((match = /^(Rocky planet|Gas giant|Comet|Companion star) launched at (.+) px\/s \((\d+) orbiting\)\.$/.exec(text))) {
            const label = lookup(match[1])?.toLocaleLowerCase(lang) || match[1];
            return vi ? 'Đã phóng ' + label + ' ở tốc độ ' + match[2] + ' px/s (' + match[3] + ' thiên thể trên quỹ đạo).'
                : 'Lancement à ' + match[2] + ' px/s · ' + label + ' (' + match[3] + ' en orbite).';
        }
        if ((match = /^Limit: (\d+) orbiting bodies\. Choose Empty Sun to clear\.$/.exec(text))) {
            return vi ? 'Tối đa ' + match[1] + ' thiên thể. Chọn “Chỉ Mặt Trời” để xóa.'
                : 'Limite de ' + match[1] + ' corps. Choisissez « Soleil seul » pour effacer.';
        }
        if ((match = /^(Shared system|Draft|Saved system|System) loaded\. (Drag to remix it\.|Paused\. Press Play to start\.)$/.exec(text))) {
            const labels = vi ? {'Shared system':'hệ được chia sẻ',Draft:'bản nháp','Saved system':'hệ đã lưu',System:'hệ'}
                : {'Shared system':'Système partagé',Draft:'Brouillon','Saved system':'Système enregistré',System:'Système'};
            const suffix = match[2].startsWith('Drag') ? vi ? 'Kéo để tạo phiên bản mới.' : 'Faites glisser pour le modifier.'
                : vi ? 'Đã tạm dừng. Nhấn phát để bắt đầu.' : 'En pause. Appuyez sur Lecture pour démarrer.';
            return (vi ? 'Đã tải ' + labels[match[1]] : labels[match[1]] + ' chargé') + '. ' + suffix;
        }
        if ((match = /^(.+) thumbnail$/.exec(text))) return (vi ? 'Ảnh thu nhỏ của ' : 'Miniature de ') + match[1];
        if ((match = /^Update “(.+)” with the current system\?$/.exec(text))) return vi
            ? 'Cập nhật “' + match[1] + '” bằng hệ hiện tại?' : 'Remplacer « ' + match[1] + ' » par le système actuel ?';
        if ((match = /^Delete “(.+)”\? This cannot be undone\.$/.exec(text))) return vi
            ? 'Xóa “' + match[1] + '”? Không thể hoàn tác.' : 'Supprimer « ' + match[1] + ' » ? Cette action est irréversible.';
        if ((match = /^(\d+) systems? imported\.(?: (\d+) skipped at the storage limit\.)?$/.exec(text))) {
            const base = vi ? 'Đã nhập ' + match[1] + ' hệ.' : 'Systèmes importés : ' + match[1] + '.';
            if (!match[2]) return base;
            return base + (vi ? ' Đã bỏ qua ' + match[2] + ' hệ do hết dung lượng.' : ' Stockage plein. Systèmes ignorés : ' + match[2] + '.');
        }
        if ((match = /^(.+) · ([\d.,]+) ly$/.exec(text))) return (lookup(match[1]) || match[1]) + ' · ' + match[2] + (vi ? ' năm ánh sáng' : ' a.l.');
        if ((match = /^([\d.,]+) light-years$/.exec(text))) return match[1] + (vi ? ' năm ánh sáng' : ' années-lumière');
        return null;
    }
    root.LanguagePilot = {
        locales: {vi: ['vi','Tiếng Việt','Ngôn ngữ','Đóng'],fr: ['fr','Français','Langue','Fermer']},
        translate
    };
}(window));
