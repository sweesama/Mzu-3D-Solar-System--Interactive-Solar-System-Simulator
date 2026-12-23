(function () {
    'use strict';

    // Run before the external libraries. An unavailable engine cannot display
    // its own error, and a slow connection should still leave a way out.
    const overlay = document.getElementById('loading-overlay');
    const label = document.getElementById('loading-label');
    const options = document.createElement('div');
    options.className = 'loading-options';
    const world = location.pathname.match(/(?:^|\/)(moon|mercury|venus|mars|jupiter|saturn|uranus|neptune)(?:-expedition)?\.html$/)?.[1] || 'moon';
    const initialLanguage = window.SiteLanguage?.read() || 'en';
    options.innerHTML = '<a href=""><span class="lang-en">Retry</span><span class="lang-zh">重新加载</span></a>' +
        '<a href="gravity-sandbox.html"><span class="lang-en">Open 2D sandbox</span><span class="lang-zh">打开二维引力沙盒</span></a>';
    label.after(options);
    const zh = initialLanguage === 'zh';
    const heading = overlay.querySelector('.eyebrow');
    const prefix = { en: 'EXPEDITION', zh: '探索', pt: 'EXPEDIÇÃO', es: 'EXPEDICIÓN', vi:'THÁM HIỂM', fr:'EXPÉDITION' };
    const title = heading?.textContent;
    function updateOverlay(language) {
        if (heading) heading.textContent = title.replace('EXPEDITION', prefix[language]);
        const messages = ['Retry', 'Open 2D sandbox'];
        options.querySelectorAll('.lang-en').forEach((el,index) => {
            el.textContent = SiteLanguage.t(messages[index],language);
        });
    }
    updateOverlay(initialLanguage);
    window.addEventListener('site-language-change', event => updateOverlay(event.detail));
    if (['pt','es','vi','fr'].includes(initialLanguage)) {
        for (const el of overlay.querySelectorAll('[data-i18n]')) el.textContent = SiteLanguage.t(el.textContent);
    }
    if (zh) {
        document.documentElement.lang = 'zh-CN';
        label.textContent = '正在准备探索场景…';
        overlay.querySelector('[data-i18n="return"]').textContent = '返回太阳系';
    }

    setTimeout(() => {
        if (!overlay.hidden) overlay.classList.add('slow');
    }, 15000);
    document.addEventListener('DOMContentLoaded', () => {
        if (overlay.dataset.state) return;
        overlay.dataset.state = 'failed';
        label.dataset.i18n = 'loadingFailed';
        const currentLanguage = window.SiteLanguage?.read() || initialLanguage;
        label.textContent = currentLanguage === 'zh' ? '探索场景未能加载，请检查网络后重试。'
            : (window.WorldLocales?.translate('This expedition could not load. Check your connection and retry.', currentLanguage, world)
                || 'This expedition could not load. Check your connection and retry.');
    }, { once: true });
}());
