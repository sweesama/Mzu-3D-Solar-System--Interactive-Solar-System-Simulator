(function (root) {
    'use strict';

    if (!root.SiteLanguage || typeof root.SiteLanguage.extend !== 'function') return;

    // Expedition pages assemble a few short labels after the scene starts
    // (distance, altitude and journal progress).  Keep those values local and
    // translate only the stable English fragments through the page dictionary.
    root.SiteLanguage.extend({}, function worldsFormat(text, lang) {
        if ((lang !== 'vi' && lang !== 'fr') || typeof text !== 'string') return null;
        const t = value => root.SiteLanguage.t(value, lang);
        let match;

        // Moon, Mercury, Venus, Mars and Jupiter route cards.
        if ((match = /^(\d+(?:[.,]\d+)?)\s+(m to the stop)$/.exec(text))) {
            return match[1] + ' ' + (t(match[2]) || match[2]);
        }

        // Atmospheric and ring-plane expeditions use the same altitude grammar.
        if ((match = /^([↑↓])\s*(Rise|Descend)\s+(\d+(?:[.,]\d+)?)\s+m to target level$/.exec(text))) {
            const fallback = lang === 'vi'
                ? { Rise: 'Lên', Descend: 'Xuống', suffix: 'm để đến độ cao mục tiêu' }
                : { Rise: 'Monter de', Descend: 'Descendre de', suffix: 'm pour atteindre la cible' };
            const action = t(match[2]);
            const suffix = t('m to target level');
            return match[1] + ' ' + (action === match[2] ? fallback[match[2]] : action)
                + ' ' + match[3] + ' ' + (suffix === 'm to target level' ? fallback.suffix : suffix);
        }

        // The discovery pin's accessible label is written as “<station>, N m”.
        // Station names may already be translated; t() is intentionally
        // idempotent for those values and still handles an English source.
        if ((match = /^(.+),\s*(\d+(?:[.,]\d+)?)\s+m$/.exec(text))) {
            const name = t(match[1]);
            return (name || match[1]) + ', ' + match[2] + ' m';
        }

        // The modal combines a translated journal heading with the numeric
        // completion count.  The count itself is language-neutral.
        if ((match = /^(DISCOVERY RECORDED|FROM YOUR FIELD JOURNAL)\s+·\s+(\d+)\s+\/\s+(\d+)$/.exec(text))) {
            const heading = t(match[1]);
            return (heading || match[1]) + ' · ' + match[2] + ' / ' + match[3];
        }

        return null;
    });
}(typeof globalThis !== 'undefined' ? globalThis : this));
