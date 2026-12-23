(function () {
    'use strict';

    // This runs before the 3D libraries so a failed CDN or WebGL startup can
    // still offer a usable exit, even when the scene engine never loads.
    const screen = document.getElementById('loading-screen');
    const actions = document.getElementById('loading-actions');
    const retry = document.getElementById('loading-retry');
    const pageKind = document.body.dataset.pageKind;
    const track = (event, data) => window.gtag?.('event', event, { page_kind: pageKind, ...data });
    // The links are visible by default in case this script itself cannot load.
    actions.hidden = true;
    function localizeActions(zh) {
        retry.textContent = zh ? '重新加载' : 'Retry';
        document.getElementById('loading-sandbox').textContent = zh ? '打开二维引力沙盒' : 'Open 2D sandbox';
        document.getElementById('loading-guide').textContent = zh ? '阅读探索指南' : 'Read the guide';
    }
    function localizeScreen() {
        if (!window.SiteLanguage || !['pt','es','vi','fr'].includes(SiteLanguage.read())) return;
        screen.lang = document.documentElement.lang = SiteLanguage.tag();
        for (const id of ['loading-title','loading-text','loading-help','loading-retry','loading-sandbox','loading-guide']) {
            const item = document.getElementById(id);
            item.textContent = SiteLanguage.t(item.textContent);
        }
    }
    localizeScreen();
    if (window.SiteLanguage?.read() === 'zh') {
        document.documentElement.lang = 'zh-CN';
        screen.lang = 'zh-CN';
        document.getElementById('loading-title').textContent = '三维太阳系';
        document.getElementById('loading-text').textContent = '正在准备太阳系…';
        document.getElementById('loading-help').textContent = '加载时间较长？可以刷新（Windows 按 Ctrl+F5），或打开无需 WebGL 的页面。';
        localizeActions(true);
    }
    // A tab opened in the background can wait minutes for its first frame.
    // Preserve the ready count but exclude that wait from the startup metric.
    let interrupted = document.hidden;
    function recordInterruption() { if (document.hidden) interrupted = true; }
    document.addEventListener('visibilitychange', recordInterruption);
    const slowLoad = setTimeout(() => {
        actions.hidden = false;
        if (!interrupted) track('solar_scene_slow');
    }, 15000);
    track('solar_scene_start');

    function fail(reason) {
        const zh = window.SiteLanguage?.read() === 'zh';
        document.documentElement.lang = zh ? 'zh-CN' : 'en';
        screen.lang = zh ? 'zh-CN' : 'en';
        localizeActions(zh);
        screen.hidden = false;
        screen.classList.remove('fade-out');
        screen.classList.add('failed');
        screen.setAttribute('role', 'alert');
        screen.setAttribute('aria-live', 'assertive');
        document.getElementById('loading-progress-container').hidden = true;
        document.getElementById('loading-title').textContent = zh ? '无法打开三维太阳系' : 'Could not start the 3D explorer';
        const webgl = zh ? 'WebGL 不可用。请检查浏览器的硬件加速设置。' : 'WebGL is unavailable. Check hardware acceleration in your browser.';
        const other = zh ? '场景没能加载。请检查网络后重试。' : 'The scene could not load. Check your connection and retry.';
        document.getElementById('loading-text').textContent = reason === 'webgl' ? webgl : other;
        document.getElementById('loading-help').textContent = zh
            ? '仍有问题？可按 Ctrl+F5 强制刷新，或打开不需要三维显示的页面。'
            : 'Still stuck? Try a hard refresh (Ctrl+F5 on Windows), or continue without 3D.';
        for (const element of document.body.children) {
            if (element !== screen) element.inert = true;
        }
        actions.hidden = false;
        localizeScreen();
        retry.focus();
        track('solar_scene_error', { reason });
    }

    // All scene dependencies are parser-inserted scripts. Analytics and other
    // independent subresources must not hold up WebGL until window.load.
    document.addEventListener('DOMContentLoaded', async () => {
        try {
            if (!window.THREE?.OrbitControls || !window.TWEEN || !window.SolarQualityPolicy || !window.SkyGalaxy || !window.SiteLanguage ||
                typeof init !== 'function' || typeof setupExperienceUi !== 'function') {
                fail('dependency');
                return;
            }
            await init();
            // A preview or background tab can cross the visibility boundary
            // more than once while assets are loading. Keep waiting until the
            // document is actually visible, instead of starting one frame in
            // a hidden tab and leaving the loading screen half initialized.
            while (document.hidden) {
                await new Promise(resolve => document.addEventListener('visibilitychange', resolve, { once: true }));
            }
            // A missing optional tool must not prevent ordinary 3D navigation.
            const hasCalendar = window.SkyEphemeris?.heliocentric && window.SolarTimeline && window.ExplorerTools;
            for (const [id, available] of [['calendar-open', hasCalendar], ['journey-open', hasCalendar && window.SolarJourney]]) {
                if (available) continue;
                const button = document.getElementById(id);
                button.disabled = true;
                button.title = 'Unavailable. Reload to retry.';
                button.dataset.zhTitle = '此功能暂时不可用，请刷新重试。';
            }
            setupExperienceUi();
            initializeMusicButton();
            initializeTimeScaleControl();
            initializeScaleControl();
            animate();
            screen.classList.add('fade-out');
            const hideTimer = setTimeout(() => { screen.hidden = true; }, 500);
            renderer.domElement.addEventListener('webglcontextlost', () => {
                clearTimeout(hideTimer);
                cancelAnimationFrame(animationFrameId);
                fail('webgl');
            }, { once: true });
            const ready = { quality: window.SOLAR_QUALITY.active, rating:'interrupted' };
            if (!interrupted) {
                ready.load_ms = Math.round(performance.now());
                ready.rating = ready.load_ms <= 3000 ? 'good' : ready.load_ms > 8000 ? 'poor' : 'needs-improvement';
            }
            track('solar_scene_ready', ready);
        } catch (error) {
            console.error('Could not start the 3D explorer:', error);
            fail(/webgl/i.test(String(error)) ? 'webgl' : 'initialization');
        } finally {
            document.removeEventListener('visibilitychange', recordInterruption);
            clearTimeout(slowLoad);
        }
    }, { once: true });
}());
