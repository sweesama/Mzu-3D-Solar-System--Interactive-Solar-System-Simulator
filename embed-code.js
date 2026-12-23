(() => {
    'use strict';
    const preview = document.getElementById('embed-preview');
    const frame = document.getElementById('example-frame');
    const link = document.getElementById('example-link');
    const example = frame.textContent;
    const standalone = link.textContent;

    function language() {
        return SiteLanguage.read();
    }
    function localized(source, fallback) {
        const value = SiteLanguage.t(source);
        return value === source ? (fallback || source) : value;
    }
    function buttonLabel(button) {
        const source = button.dataset.code === 'example-frame' ? 'Copy embed code' : 'Copy link code';
        return language() === 'zh' ? button.dataset.zh : localized(source, source);
    }
    function copyState(kind) {
        const lang = language();
        if (kind === 'copied') return lang === 'zh' ? '已复制' : lang === 'es' ? 'Copiado' : lang === 'pt' ? 'Copiado' : SiteLanguage.t('Copied',lang);
        return lang === 'zh' ? '代码已选中，可手动复制' : lang === 'es' ? 'Código seleccionado. Copia manualmente.' : lang === 'pt' ? 'Código selecionado. Copie manualmente.' : SiteLanguage.t('Code selected. Copy manually.',lang);
    }

    function render() {
        const lang = language();
        const zh = lang === 'zh';
        const src = './?embed=1&lang=' + lang;
        if (preview.getAttribute('src') !== src) preview.setAttribute('src', src);
        const labels = lang === 'zh'
            ? ['互动三维太阳系', '互动太阳系来自', '三维太阳系', '在三维太阳系中探索行星']
            : lang === 'pt'
                ? ['Sistema Solar 3D interativo', 'Sistema Solar interativo por', 'Sistema Solar 3D', 'Explore os planetas em 3D (Sistema Solar 3D)']
                : lang === 'es'
                    ? ['Sistema Solar 3D interactivo', 'Sistema solar interactivo por', 'Sistema Solar 3D', 'Explora los planetas en 3D (Sistema Solar 3D)']
                    : ['Interactive 3D Solar System', 'Interactive solar system by', '3D Solar System', 'Explore the planets in 3D (3D Solar System)'].map(s=>SiteLanguage.t(s,lang));
        frame.textContent = example.replaceAll('lang=en', 'lang=' + lang)
            .replace('Interactive 3D Solar System', labels[0])
            .replace('Interactive solar system by', labels[1])
            .replace('>3D Solar System<', '>' + labels[2] + '<');
        link.textContent = standalone.replaceAll('lang=en', 'lang=' + lang)
            .replace('Explore the planets in 3D (3D Solar System)', labels[3]);
    }
    window.addEventListener('aux-language-change', render);
    // auxiliary-i18n may have applied the initial language before this
    // bottom-of-page script loaded. Render once so a direct language visit
    // also localizes the code sample and preview iframe.
    render();
    for (const button of document.querySelectorAll('.copy-example')) {
        const node = document.getElementById(button.dataset.code);
        let timer;
        button.addEventListener('click',async () => {
            clearTimeout(timer);
            try {
                await navigator.clipboard.writeText(node.textContent);
                button.textContent = copyState('copied');
            } catch {
                const range = document.createRange();
                range.selectNodeContents(node);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                button.textContent = copyState('selected');
            }
            timer = setTimeout(() => { button.textContent = buttonLabel(button); }, 2800);
        });
    }
})();
