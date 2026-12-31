(() => {
    'use strict';
    const preview = document.getElementById('embed-preview');
    const frame = document.getElementById('example-frame');
    const link = document.getElementById('example-link');
    const example = frame.textContent;
    const standalone = link.textContent;

    const target = document.getElementById('embed-target');
    const ratio = document.getElementById('embed-ratio');
    const options = [
        ['Solar system','太阳系全景','Sistema Solar','Sistema Solar','Hệ Mặt Trời','Système solaire'],
        ['Mercury','水星','Mercúrio','Mercurio','Sao Thủy','Mercure'],
        ['Venus','金星','Vênus','Venus','Sao Kim','Vénus'],
        ['Earth','地球','Terra','Tierra','Trái Đất','Terre'],
        ['Mars','火星','Marte','Marte','Sao Hỏa','Mars'],
        ['Jupiter','木星','Júpiter','Júpiter','Sao Mộc','Jupiter'],
        ['Saturn','土星','Saturno','Saturno','Sao Thổ','Saturne'],
        ['Uranus','天王星','Urano','Urano','Sao Thiên Vương','Uranus'],
        ['Neptune','海王星','Netuno','Neptuno','Sao Hải Vương','Neptune']
    ];
    options.forEach(([name], i) => target.add(new Option(name, i ? name : '')));
    target.closest('.embed-options').removeAttribute('style');
    target.closest('.embed-options').hidden = false;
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
        const phrase = values => SiteLanguage.phrase(values,lang);
        document.getElementById('embed-help').textContent = phrase([
            'Choose a starting view and a frame that fits your page. Paste the code into an HTML block.',
            '选择读者最先看到的天体和画面比例，再将代码粘贴到网页的 HTML 区块中。',
            'Escolha a vista inicial e a proporção. Cole o código em um bloco HTML.',
            'Elige la vista inicial y las proporciones. Pega el código en un bloque HTML.',
            'Chọn góc nhìn ban đầu và tỉ lệ khung hình rồi dán mã vào một khối HTML.',
            'Choisissez la vue de départ et le format du cadre, puis collez le code dans un bloc HTML.'
        ]);
        document.getElementById('target-label').textContent = phrase(['Starting view','初始视角','Vista inicial','Vista inicial','Góc nhìn ban đầu','Vue de départ']);
        document.getElementById('ratio-label').textContent = phrase(['Aspect ratio','画面比例','Proporção','Proporciones','Tỉ lệ khung hình','Format du cadre']);
        options.forEach((names,i) => { target.options[i].textContent = phrase(names); });
        document.getElementById('preview-shape').style.aspectRatio = ratio.value;
        const focus = target.value ? '&focus=' + target.value : '';
        const suffix = 'lang=' + lang + focus.replace('&','&amp;');
        const src = './?embed=1&lang=' + lang + focus;
        if (preview.getAttribute('src') !== src) preview.setAttribute('src', src);
        const labels = lang === 'zh'
            ? ['互动三维太阳系', '互动太阳系来自', '三维太阳系', '在三维太阳系中探索行星']
            : lang === 'pt'
                ? ['Sistema Solar 3D interativo', 'Sistema Solar interativo por', 'Sistema Solar 3D', 'Explore os planetas em 3D (Sistema Solar 3D)']
                : lang === 'es'
                    ? ['Sistema Solar 3D interactivo', 'Sistema solar interactivo por', 'Sistema Solar 3D', 'Explora los planetas en 3D (Sistema Solar 3D)']
                    : ['Interactive 3D Solar System', 'Interactive solar system by', '3D Solar System', 'Explore the planets in 3D (3D Solar System)'].map(s=>SiteLanguage.t(s,lang));
        frame.textContent = example.replace('aspect-ratio:16/9','aspect-ratio:' + ratio.value).replaceAll('lang=en', suffix)
            .replace('Interactive 3D Solar System', labels[0])
            .replace('Interactive solar system by', labels[1])
            .replace('>3D Solar System<', '>' + labels[2] + '<');
        link.textContent = standalone.replaceAll('lang=en', suffix)
            .replace('Explore the planets in 3D (3D Solar System)', labels[3]);
    }
    target.addEventListener('change', render);
    ratio.addEventListener('change', render);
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
                window.SiteAnalytics?.track(node === frame ? 'embed_code_copy' : 'embed_link_copy');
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
