(function (root) {
    'use strict';

    const key = 'mzu-solar-lang';
    const locales = {
        en: ['en', 'English', 'Language', 'Close'],
        zh: ['zh-CN', '简体中文', '语言', '关闭'],
        pt: ['pt-BR', 'Português (Brasil)', 'Idioma', 'Fechar'],
        es: ['es', 'Español', 'Idioma', 'Cerrar'],
        vi: ['vi', 'Tiếng Việt', 'Ngôn ngữ', 'Đóng'],
        fr: ['fr', 'Français', 'Langue', 'Fermer']
    };
    const supported = value => typeof value === 'string' && Object.hasOwn(locales, value);
    const extended = lang => lang === 'vi' || lang === 'fr';
    const latin = lang => lang === 'pt' || lang === 'es' || extended(lang);
    const additional = Object.create(null);
    let searchIndex = Object.create(null);
    const additionalFormats = [];
    const dictionary = new Map();
    const formatters = [];
    const normalize = value => value.trim().replace(/\s+/g, ' ');

    // Each page registers its own phrases. No visitor text is sent to a
    // translation service. Dynamic messages may have numbers or object names.
    function register(entries, dynamic) {
        for (const [key, pair] of Object.entries(entries)) dictionary.set(normalize(key), pair);
        if (dynamic) formatters.unshift(dynamic);
        if (observer && (current === 'pt' || current === 'es')) visit(document.documentElement, false);
    }
    // Each new language is delivered independently. The two generated
    // scripts use the same page-specific formatter, installed only once.
    function pack(lang, entries) {
        additional[lang] = Object.assign(Object.create(null), entries);
    }
    function extend(_, dynamic) {
        if (dynamic && !additionalFormats.length) additionalFormats.push(dynamic);
    }
    function phrase(values, lang = current) {
        const index = {en:0,zh:1,pt:2,es:3,vi:4,fr:5}[lang];
        return values[index] ?? t(values[0],lang);
    }
    function t(text, lang = current) {
        if (!latin(lang) || typeof text !== 'string') return text;
        const source = normalize(text);
        if (!source) return text;
        const add = extended(lang);
        let result = add ? additional[lang]?.[source] : dictionary.get(source)?.[lang === 'pt' ? 0 : 1];
        if (result == null) {
            for (const format of add ? additionalFormats : formatters) {
                result = format(source, lang);
                if (result != null) break;
            }
        }
        if (result == null || result === source) return text;
        return text.slice(0, text.length - text.trimStart().length) + result + text.slice(text.trimEnd().length);
    }

    // Remember the source only while a translated node is live. If an app
    // replaces the text during a simulation, the new value becomes its source.
    const original = new WeakMap();
    const attributes = ['aria-label','aria-description','aria-valuetext','title','placeholder','alt'];
    const skip = 'script,style,noscript,pre,code,textarea,[translate="no"],.lang-zh,[data-language-control]';
    function translateField(node, field, undo) {
        const value = field ? node.getAttribute(field) : node.data;
        if (!value) return;
        const saved = original.get(node);
        const pair = saved?.get(field);
        if (pair && pair[1] === value && !undo) return;
        if (pair) saved.delete(field);
        const next = undo ? (pair?.[1] === value ? pair[0] : value) : t(value);
        if (value === next) return;
        if (!undo) {
            if (!saved) original.set(node, new Map());
            original.get(node).set(field,[value,next]);
        }
        if (field) node.setAttribute(field, next);
        else node.data = next;
    }
    function visit(node, undo) {
        if (node.nodeType === 3) {
            if (node.data.trim()) translateField(node, '', undo);
        } else if (node.nodeType === 1 && !node.matches(skip)) {
            if (node.hasAttributes()) for (const attr of attributes) {
                if (node.hasAttribute(attr)) translateField(node, attr, undo);
            }
            for (let child=node.firstChild; child; child=child.nextSibling) visit(child,undo);
        }
    }
    let observer;
    function observe() {
        if (!latin(current)) return;
        visit(document.documentElement, false);
        observer ||= new MutationObserver(changes => {
            for (const change of changes) {
                const node = change.target;
                const element = node.nodeType === 3 ? node.parentElement : node;
                if (!node.isConnected || !element || element.closest(skip)) continue;
                if (change.type === 'attributes') translateField(node, change.attributeName, false);
                else if (change.type === 'characterData') translateField(node, '', false);
                else for (const added of change.addedNodes) if (added.isConnected) visit(added, false);
            }
        });
        observer.observe(document.documentElement, {subtree:true, childList:true, characterData:true,
            attributes:true, attributeFilter:attributes});
    }

    function picker(button, choose) {
        const panel = document.createElement('dialog');
        panel.id = 'site-language-panel';
        panel.dataset.languageControl = '';
        panel.setAttribute('aria-labelledby', 'site-language-heading');
        panel.innerHTML = '<div><strong id="site-language-heading"></strong><button type="button" class="language-close">×</button></div>';
        document.body.appendChild(panel);
        const heading = panel.querySelector('strong');
        const close = panel.querySelector('button');
        const dismiss = () => {
            if (panel.close) panel.close();
            else panel.removeAttribute('open');
            button.setAttribute('aria-expanded','false');
            button.focus({preventScroll:true});
        };
        close.onclick = dismiss;
        for (const [code, [tag, name]] of Object.entries(locales)) {
            const option = document.createElement('button');
            option.type = 'button';
            option.lang = tag;
            option.dataset.language = code;
            option.textContent = name;
            option.onclick = () => {
                dismiss();
                choose(code);
            };
            panel.appendChild(option);
        }
        button.dataset.languageControl = '';
        button.setAttribute('aria-haspopup','dialog');
        button.setAttribute('aria-controls',panel.id);
        button.setAttribute('aria-expanded','false');
        button.addEventListener('click', () => {
            if (panel.open) return;
            if (panel.showModal) panel.showModal();
            else panel.setAttribute('open','');
            button.setAttribute('aria-expanded','true');
            panel.querySelector('[aria-pressed="true"]').focus();
        });
        panel.addEventListener('close', () => button.setAttribute('aria-expanded','false'));
        panel.addEventListener('click', e => {
            const r = panel.getBoundingClientRect();
            if (e.target === panel && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dismiss();
        });
        panel.addEventListener('keydown', e => e.stopPropagation());
        return language => {
            const [tag, name, label, exit] = locales[language];
            button.textContent = language === 'zh' ? '中文' : language.toUpperCase();
            button.lang = tag;
            button.title = label + ' · ' + name;
            button.setAttribute('aria-label',button.title);
            heading.textContent = label;
            close.setAttribute('aria-label',exit);
            for (const item of panel.querySelectorAll('[data-language]')) {
                item.setAttribute('aria-pressed',String(item.dataset.language === language));
            }
        };
    }
    function requested() {
        const lang = new URLSearchParams(root.location.search).get('lang');
        return supported(lang) ? lang : null;
    }

    function browserLanguage() {
        const browser = root.navigator || {};
        for (const tag of [...(browser.languages || []), browser.language]) {
            const base = String(tag || '').toLowerCase().split(/[-_]/)[0];
            if (supported(base)) return base;
        }
        return 'en';
    }
    function saved() {
        try {
            const value = root.localStorage.getItem(key);
            if (supported(value)) return value;
        } catch { /* Storage is optional, including in embedded views. */ }
        return null;
    }

    // A link can override the language for this visit without changing the
    // visitor's preference. Only a deliberate switch writes to storage.
    let sessionChoice = null;
    const preferred = () => saved() || browserLanguage();
    // Static editions open in the linked language without changing the visitor’s stored preference.
    const edition = root.document?.documentElement?.dataset?.edition;
    const resolve = () => sessionChoice || requested() || (supported(edition) ? edition : preferred());
    // A deep-space Back link can restore a 3D camera and its original URL.
    // Carry a newer choice across that one traversal only. Fresh links and
    // reloads still use the language that was explicitly requested.
    function resumeLanguage() {
        try {
            const key = 'mzu-deep-return-lang';
            const item = root.sessionStorage.getItem(key);
            if (!item) return;
            root.sessionStorage.removeItem(key);
            const entry = JSON.parse(item);
            const index = root.navigation?.currentEntry?.index;
            const age = Date.now() - entry.time;
            if (entry.path !== root.location.pathname || !supported(entry.lang) ||
                !(age >= 0 && age < 120000) ||
                (entry.index != null && index != null && entry.index !== index)) return;
            const url = new URL(root.location.href);
            url.searchParams.set('lang', entry.lang);
            root.history.replaceState(root.history.state, '', url);
            sessionChoice = null;
        } catch { /* Keep the original language when storage is blocked. */ }
    }
    if (root.performance?.getEntriesByType?.('navigation')[0]?.type === 'back_forward') resumeLanguage();
    let current = resolve();

    // Start the requested pack alongside the remaining page resources. Never
    // block the HTML parser on a dictionary or fetch other languages on idle.
    const loader = root.document?.currentScript;
    const family = loader?.dataset.localePack;
    const legacyFiles = {
        explorer:['explorer'], tools:['tools'], articles:['articles'],
        worlds:['worlds'], outer:['outer','worlds']
    };
    const loaded = new Set();
    const pending = new Map();
    function files(lang) {
        if (!family || !latin(lang)) return [];
        if (extended(lang)) return [lang+'-'+family];
        return legacyFiles[family] || [];
    }
    const ready = lang => files(lang).every(file => loaded.has(file));
    function load(file, lang) {
        if (pending.has(file)) return pending.get(file);
        const task = new Promise(resolve => {
            const script = document.createElement('script');
            script.src = new URL('locales/'+file+'.js'+new URL(loader.src).search,loader.src).href;
            // Only the two legacy expedition dictionaries depend on registration order.
            script.async = family !== 'outer' || extended(lang);
            const finish = ok => {
                clearTimeout(timer);
                script.onerror = script.onload = null;
                script.remove();
                pending.delete(file);
                if (ok) loaded.add(file);
                resolve(ok);
            };
            const timer = setTimeout(() => finish(false), 15000);
            script.onload = () => finish(!extended(lang) || !!additional[lang]);
            script.onerror = () => finish(false);
            document.head.appendChild(script);
        });
        pending.set(file,task);
        return task;
    }
    function prepare(lang) {
        const tasks = files(lang).filter(file => !loaded.has(file)).map(file => load(file,lang));
        return Promise.all(tasks).then(results => results.every(Boolean));
    }
    // Carry a temporary choice on internal navigation if the next page
    // cannot infer it from storage. Hash navigation and downloads stay intact.
    function keepLanguage(event) {
        const link = event.target.closest?.('a[href]');
        if (!link || link.hasAttribute('hreflang') || link.hasAttribute('download') || link.getAttribute('href').startsWith('#')) return;
        const url = new URL(link.href, root.location.href);
        // A localized destination has its own default even after a manual
        // switch updated storage, e.g. English from the Portuguese classroom.
        const targetEdition = { 'zh-cn':'zh', 'pt-br':'pt', es:'es', vi:'vi', fr:'fr' }[url.pathname.split('/')[1]];
        if (url.origin !== root.location.origin || !/^(?:https?:)$/.test(url.protocol) ||
            !/(?:\.html|\/)$/i.test(url.pathname) || supported(url.searchParams.get('lang')) || current === (targetEdition || preferred())) return;
        const original = link.getAttribute('href');
        url.searchParams.set('lang',current);
        link.href = url.href;
        root.setTimeout(() => {
            if (link.href === url.href) link.setAttribute('href',original);
        },0);
    }
    // Install before WebGL startup so links on a failed loading screen
    // retain the same language even if the main UI never reaches bind().
    if (root.document) {
        document.documentElement.lang = locales[current][0];
        document.addEventListener('click', keepLanguage);
        document.addEventListener('auxclick', keepLanguage);
    }

    function bind(buttonId, render) {
        const button = document.getElementById(buttonId);
        const strings = [];
        for (const [source, target] of [['data-zh', null], ['data-zh-label', 'aria-label'], ['data-zh-title', 'title'], ['data-zh-placeholder', 'placeholder']]) {
            for (const element of document.querySelectorAll(`[${source}]`)) {
                const en = element.getAttribute(source.replace('data-zh','data-en')) ?? (target ? element.getAttribute(target) : element.textContent);
                strings.push({ element, target, en, zh: element.getAttribute(source) });
            }
        }
        function apply(language, manual = false) {
            observer?.disconnect();
            if (latin(current) && observer) visit(document.documentElement, true);
            current = language;
            const source = language === 'zh' ? 'zh' : 'en';
            document.documentElement.lang = locales[language][0];
            updatePicker(language);
            for (const item of strings) {
                if (item.target) item.element.setAttribute(item.target, item[source]);
                else item.element.textContent = item[source];
            }
            render(language, manual);
            root.dispatchEvent(new CustomEvent('site-language-change',{detail:language}));
            observe();
        }

        function remember(next) {
            try {
                root.localStorage.setItem(key, next);
                sessionChoice = null;
            } catch { sessionChoice = next; }
            const url = new URL(root.location.href);
            if (sessionChoice || edition || url.searchParams.has('lang')) {
                url.searchParams.set('lang', next);
                try { root.history.replaceState(root.history.state, '', url); } catch { sessionChoice = next; }
            }
        }
        let revision = 0, initialized = false;
        const updatePicker = picker(button, next => select(next, true));
        function select(next, manual = false) {
            const request = ++revision;
            const commit = ok => {
                // Ignore a late download if another choice won the race.
                if (request !== revision) return;
                button.removeAttribute('aria-busy');
                if (!ok) {
                    if (!initialized) apply('en');
                    initialized = true;
                    const message = {
                        en:'Could not load language. Choose it again to retry.',
                        zh:'语言加载失败，请重新选择。', pt:'Falha ao carregar o idioma. Selecione novamente.',
                        es:'No se pudo cargar el idioma. Vuelve a seleccionarlo.',
                        vi:'Không tải được ngôn ngữ. Hãy chọn lại.', fr:'Chargement impossible. Sélectionnez à nouveau la langue.'
                    }[current];
                    button.title = message;
                    button.setAttribute('aria-label', message);
                    const panel = document.getElementById('site-language-panel');
                    panel.querySelector('strong').textContent = message;
                    if (manual && !panel.open) button.click();
                    return;
                }
                if (manual) remember(next);
                apply(next,manual);
                initialized = true;
            };
            if (ready(next)) return commit(true);
            button.setAttribute('aria-busy','true');
            prepare(next).then(commit);
        }
        function refresh() {
            const next = resolve();
            if (next !== current || button.hasAttribute('aria-busy')) select(next);
        }
        root.addEventListener('pageshow', event => {
            if (event.persisted) {
                resumeLanguage();
                refresh();
            }
        });
        root.addEventListener('languagechange', refresh);
        root.addEventListener('storage', event => {
            if (event.key === key || event.key === null) refresh();
        });
        select(current);
    }

    root.SiteLanguage = Object.freeze({ read: () => current, bind, t, register, pack, extend, extended, phrase, ready,
        searchNames: entries => { searchIndex = Object.assign(Object.create(null),entries); },
        aliases: name => searchIndex[name] || dictionary.get(name) || [], tag: () => locales[current][0] });
    if (family && !ready(current)) prepare(current);
}(globalThis));
