(function (root) {
    'use strict';
    // The scene can start before the translation file arrives. Build each
    // language's field notes only on first use, after its pack is complete.
    function clone(value, lang) {
        if (Array.isArray(value)) return value.map(item => clone(item, lang));
        if (value && typeof value === 'object') {
            return Object.fromEntries(Object.entries(value).map(([key,item]) => [key, clone(item, lang)]));
        }
        return root.SiteLanguage.t(value,lang);
    }
    function install(dictionary, discoveries) {
        for (const table of [dictionary,discoveries]) {
            if (!table?.en) continue;
            for (const lang of ['pt','es','vi','fr']) {
                let translated;
                Object.defineProperty(table,lang,{
                    configurable:true, enumerable:true,
                    get() {
                        if (!root.SiteLanguage.ready(lang)) return table.en;
                        return translated ||= clone(table.en,lang);
                    }
                });
            }
        }
    }
    root.WorldLocales = Object.freeze({install,translate:(value,lang)=>root.SiteLanguage.t(value,lang)});
}(globalThis));
