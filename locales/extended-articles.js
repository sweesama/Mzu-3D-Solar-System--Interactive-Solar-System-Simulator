(function (root) {
    'use strict';

    if (!root.SiteLanguage || typeof root.SiteLanguage.extend !== 'function') return;

    // articles.js has a small set of messages whose body name, unit or number
    // is assembled at runtime. Static article copy is in the page-language
    // bundle; this formatter covers the assembled variants for vi/fr.
    root.SiteLanguage.extend({}, function articlesFormat(text, lang) {
        if ((lang !== 'vi' && lang !== 'fr') || typeof text !== 'string') return null;

        const vi = lang === 'vi';
        const pick = (vietnamese, french) => vi ? vietnamese : french;
        const translate = value => {
            const result = root.SiteLanguage.t(value, lang);
            if (result !== value) return result;
            const names = {
                Sun: ['Mặt Trời', 'Soleil'],
                Moon: ['Mặt Trăng', 'Lune'],
                Mercury: ['Sao Thủy', 'Mercure'],
                Venus: ['Sao Kim', 'Vénus'],
                Earth: ['Trái Đất', 'Terre'],
                Mars: ['Sao Hỏa', 'Mars'],
                Jupiter: ['Sao Mộc', 'Jupiter'],
                Saturn: ['Sao Thổ', 'Saturne'],
                Uranus: ['Sao Thiên Vương', 'Uranus'],
                Neptune: ['Sao Hải Vương', 'Neptune'],
                Pluto: ['Sao Diêm Vương', 'Pluton'],
                'Solar System': ['Hệ Mặt Trời', 'Système solaire'],
                'Deep Space': ['Không gian sâu', 'Espace profond']
            };
            const pair = names[value];
            return pair ? pair[vi ? 0 : 1] : value;
        };
        const formatNumber = value => String(value)
            .replace(/,(?=\d{3}\b)/g, '\u202f')
            .replace('.', ',');
        const unit = {
            days: pick('ngày', 'jours'),
            years: pick('năm', 'ans'),
            min: pick('phút', 'min'),
            h: 'h',
            mm: 'mm',
            cm: 'cm',
            m: 'm',
            km: 'km',
            kg: 'kg',
            hours: pick('giờ', 'heures')
        };
        let match;

        if ((match = /^How far (?:is|the) (?:the )?(.+?) from Earth right now\?$/i.exec(text))) {
            return pick('Khoảng cách hiện tại từ ', 'Distance actuelle de ')
                + translate(match[1])
                + pick(' tới Trái Đất là bao xa?', ' à la Terre ?');
        }
        if ((match = /^Explore (\w+) in 3D$/i.exec(text))) {
            return pick('Khám phá ', 'Explorer ')
                + translate(match[1])
                + ' ' + (vi ? 'trong 3D' : 'en 3D');
        }
        if ((match = /^View (\w+)(?:’s|'s) current position in 3D$/i.exec(text))) {
            return pick('Xem vị trí hiện tại của ', 'Voir la position actuelle de ')
                + translate(match[1]) + ' ' + (vi ? 'trong 3D' : 'en 3D');
        }
        if ((match = /^View (\w+) now in 3D$/i.exec(text))) {
            return pick('Xem ', 'Voir ')
                + translate(match[1]) + pick(' hiện tại trong 3D', ' maintenant en 3D');
        }
        if ((match = /^View (\w+) in 3D$/i.exec(text))) {
            return pick('Xem ', 'Voir ')
                + translate(match[1]) + ' ' + (vi ? 'trong 3D' : 'en 3D');
        }
        if ((match = /^(.+?) \| 3D Solar System$/.exec(text))) {
            return translate(match[1]) + ' | ' + pick('Hệ Mặt Trời 3D', 'Système solaire 3D');
        }
        if ((match = /^Live · (.+)$/.exec(text))) {
            return pick('Trực tiếp · ', 'En direct · ') + translate(match[1]);
        }
        if ((match = /^([0-9.,]+) (days|years|min|h|mm|cm|m|km|kg|hours)$/.exec(text))) {
            return formatNumber(match[1]) + ' ' + unit[match[2]];
        }
        if ((match = /^(.+?) · ([0-9.,]+) (days|years|min|h|mm|cm|m|km|kg|hours)$/.exec(text))) {
            return translate(match[1]) + ' · ' + formatNumber(match[2]) + ' ' + unit[match[3]];
        }
        return null;
    });
}(typeof globalThis !== 'undefined' ? globalThis : this));
