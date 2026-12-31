(function () {
    'use strict';

    // This runs before the 3D libraries so a failed CDN or WebGL startup can
    // still offer a usable exit, even when the scene engine never loads.
    const screen = document.getElementById('loading-screen');
    const actions = document.getElementById('loading-actions');
    const retry = document.getElementById('loading-retry');
    const pageKind = document.body.dataset.pageKind;
    const track = (event, data) => window.gtag?.('event', event, {
        page_kind: pageKind, scene_kind: 'solar', page_location: location.origin + location.pathname,
        page_referrer: '', ...data
    });
    // Count frame use separately from copying a snippet or previewing it here.
    // Never read or report the embedding site's URL or any parent identifiers.
    function measureFrame() {
        if (window.self === window.top || new URLSearchParams(location.search).get('embed') !== '1') return;
        try {
            if (window.parent.document) return;
        } catch { /* Cross-origin parent. */ }
        track('solar_embed_loaded');
        const canvas = renderer.domElement;
        function used(event) {
            if (!event.isTrusted) return;
            canvas.removeEventListener('pointerdown', used);
            canvas.removeEventListener('wheel', used);
            track('solar_embed_engaged');
        }
        canvas.addEventListener('pointerdown', used, { passive: true });
        canvas.addEventListener('wheel', used, { passive: true });
    }
    // Keep focus, language and any linked observation date even on slow loads.
    retry.href = location.href;
    retry.addEventListener('click', event => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
            retry.href !== location.href) return;
        // A link to the current fragment alone would not reload the document.
        event.preventDefault();
        location.reload();
    });
    // The initial dictionary can still be downloading on a weak connection.
    // Keep this first message and the exits independent of any further request.
    actions.hidden = true;
    screen.classList.add('starting');
    const status = document.getElementById('loading-text');
    const help = document.getElementById('loading-help');
    function copy(...values) {
        const lang = window.SiteLanguage?.read() || document.documentElement.dataset.edition;
        return values[['en','zh','pt','es','vi','fr'].indexOf(lang)] || values[0];
    }
    screen.lang = window.SiteLanguage?.tag() || document.documentElement.lang;
    document.getElementById('loading-title').textContent = copy('3D Solar System','三维太阳系','Sistema Solar 3D','Sistema Solar 3D','Hệ Mặt Trời 3D','Système solaire 3D');
    status.textContent = copy('Loading the 3D viewer…','正在加载三维场景…','Carregando o visualizador 3D…','Cargando el visor 3D…','Đang tải trình xem 3D…','Chargement de la vue 3D…');
    retry.textContent = copy('Retry','重新加载','Tentar novamente','Reintentar','Thử lại','Réessayer');
    document.getElementById('loading-sandbox').textContent = copy('Open 2D sandbox','打开二维引力沙盒','Abrir simulador 2D','Abrir simulador 2D','Mở mô phỏng 2D','Ouvrir le bac à sable 2D');
    document.getElementById('loading-guide').textContent = copy('Read the guide','阅读探索指南','Ler o guia','Leer la guía','Đọc hướng dẫn','Lire le guide');
    let slow = false;
    function showOptions() {
        const offline = navigator.onLine === false;
        actions.hidden = !(slow || offline);
        help.textContent = offline
            ? copy('Offline. Reconnect, then retry if necessary.','网络已断开。恢复连接后如仍未加载，请重试。','Sem conexão. Reconecte-se e tente novamente se necessário.','Sin conexión. Vuelve a conectarte y reintenta si es necesario.','Mất kết nối. Hãy kết nối lại rồi thử lại nếu cần.','Hors connexion. Reconnectez-vous puis réessayez si nécessaire.')
            : copy('Still loading. You can wait or open a lighter view.','仍在加载，可以继续等待或打开轻量版。','Ainda carregando. Aguarde ou abra uma opção mais leve.','La carga continúa. Espera o abre una vista más ligera.','Vẫn đang tải. Bạn có thể đợi hoặc mở chế độ nhẹ hơn.','Chargement en cours. Patientez ou ouvrez une vue plus légère.');
    }
    showOptions();
    window.addEventListener('offline', showOptions);
    window.addEventListener('online', showOptions);

    // Only download the small intermediate mip if the engine is taking
    // time to arrive. A high server response time alone is not a slow link.
    let starter;
    const response = performance.getEntriesByType('navigation')[0]?.responseStart || 0;
    function startPreview() {
        starter = new Promise(resolve => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => resolve(null);
            image.src = 'textures/system-starter.webp?v=1';
        });
    }
    const previewTimer = setTimeout(startPreview, Math.max(0, 2200 - (performance.now() - response)));
    // A tab opened in the background can wait minutes for its first frame.
    // Preserve the ready count but exclude that wait from the startup metric.
    let interrupted = document.hidden;
    function recordInterruption() { if (document.hidden) interrupted = true; }
    document.addEventListener('visibilitychange', recordInterruption);
    const slowLoad = setTimeout(() => {
        slow = true;
        showOptions();
        if (!interrupted) track('solar_scene_slow');
    }, 15000);
    track('solar_scene_start');

    let failed = false;
    let submitted = false;
    let hideTimer;
    function fail(reason) {
        if (failed) return;
        failed = true;
        clearTimeout(slowLoad);
        clearTimeout(hideTimer);
        const lost = reason === 'context_lost';
        const unavailable = reason === 'webgl';
        const lighter = lost && window.SOLAR_QUALITY?.active !== 'low';
        // Failure may precede the async dictionary or even the language
        // script itself. Keep the exits usable without another network request.
        document.documentElement.lang = screen.lang = copy('en','zh-CN','pt-BR','es','vi','fr');
        screen.setAttribute('translate', 'no');
        screen.hidden = false;
        screen.classList.remove('fade-out');
        screen.classList.add('failed');
        screen.setAttribute('role', 'alert');
        screen.setAttribute('aria-live', 'assertive');
        document.getElementById('loading-progress-container').hidden = true;
        document.getElementById('loading-title').textContent = lost
            ? copy('3D view interrupted','三维画面已中断','Visualização 3D interrompida','Vista 3D interrumpida','Chế độ 3D bị gián đoạn','Vue 3D interrompue')
            : copy('Could not start the 3D explorer','无法打开三维太阳系','Não foi possível iniciar o explorador 3D','No se pudo iniciar el explorador 3D','Không thể mở trình khám phá 3D','Impossible de démarrer l’explorateur 3D');
        document.getElementById('loading-text').textContent = lost
            ? copy('Your browser stopped rendering the scene.','浏览器已停止绘制三维场景。','O navegador parou de renderizar a cena.','El navegador dejó de mostrar la escena.','Trình duyệt đã ngừng hiển thị cảnh 3D.','Le navigateur a interrompu le rendu de la scène.')
            : unavailable
                ? copy('WebGL is unavailable in this browser.','当前浏览器无法使用 WebGL。','O WebGL não está disponível neste navegador.','WebGL no está disponible en este navegador.','Trình duyệt này không hỗ trợ WebGL lúc này.','WebGL est indisponible dans ce navigateur.')
                : copy('Check your connection and try again.','请检查网络连接后重试。','Confira a conexão e tente novamente.','Comprueba la conexión y vuelve a intentarlo.','Hãy kiểm tra kết nối và thử lại.','Vérifiez votre connexion et réessayez.');
        document.getElementById('loading-help').textContent = lighter
            ? copy('Lower graphics apply to this link only.','轻量画质仅用于此链接，不改动你的设置。','Os gráficos reduzidos valem só para este link.','Los gráficos reducidos solo se aplican a este enlace.','Đồ họa nhẹ chỉ áp dụng cho liên kết này.','La qualité réduite ne vaut que pour ce lien.')
            : copy('Launch planets in 2D without WebGL.','在二维沙盒中发射行星，无需 WebGL。','Lance planetas em 2D sem WebGL.','Lanza planetas en 2D sin WebGL.','Phóng hành tinh trong không gian 2D mà không cần WebGL.','Lancez des planètes en 2D sans WebGL.');
        const destination = lost && submitted && window.CURRENT_FOCUS && typeof buildCurrentViewUrl === 'function'
            ? buildCurrentViewUrl() : new URL(location.href);
        if (lighter) destination.searchParams.set('quality', 'low');
        retry.href = destination.href;
        retry.textContent = lighter
            ? copy('Retry with lighter graphics','用轻量画质重试','Tentar com gráficos leves','Probar con gráficos ligeros','Thử lại với đồ họa nhẹ','Réessayer en qualité réduite')
            : copy('Retry','重新加载','Tentar de novo','Reintentar','Thử lại','Réessayer');
        const sandbox = document.getElementById('loading-sandbox');
        sandbox.textContent = copy('Open 2D sandbox','打开二维引力沙盒','Abrir simulador 2D','Abrir simulador 2D','Mở mô phỏng 2D','Ouvrir le bac à sable 2D');
        document.getElementById('loading-guide').textContent = copy('Read the guide','阅读探索指南','Ler o guia','Leer la guía','Đọc hướng dẫn','Lire le guide');
        if (unavailable) {
            retry.classList.remove('action-primary');
            sandbox.classList.add('action-primary');
            retry.before(sandbox);
        }
        // An open native dialog would otherwise cover the recovery actions.
        for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
        for (const element of document.body.children) {
            if (element !== screen) element.inert = true;
        }
        actions.hidden = false;
        (unavailable ? sandbox : retry).focus();
        track('solar_scene_error', { reason, phase: submitted ? 'runtime' : 'startup' });
    }

    // All scene dependencies are parser-inserted scripts. Analytics and other
    // independent subresources must not hold up WebGL until window.load.
    document.addEventListener('DOMContentLoaded', async () => {
        clearTimeout(previewTimer);
        try {
            if (!window.THREE?.OrbitControls || !window.TWEEN || !window.SolarQualityPolicy || !window.SkyGalaxy || !window.SiteLanguage ||
                typeof init !== 'function' || typeof setupExperienceUi !== 'function') {
                fail('dependency');
                return;
            }
            if (!starter && performance.now() - response >= 2200) startPreview();
            await init(() => fail('context_lost'), starter);
            if (failed) return;
            // A preview or background tab can cross the visibility boundary
            // more than once while assets are loading. Keep waiting until the
            // document is actually visible, instead of starting one frame in
            // a hidden tab and leaving the loading screen half initialized.
            while (document.hidden) {
                await new Promise(resolve => document.addEventListener('visibilitychange', resolve, { once: true }));
            }
            if (failed) return;
            if (renderer.getContext().isContextLost()) return fail('context_lost');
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
            resumeExplorerView();
            animate();
            if (failed || renderer.getContext().isContextLost()) return fail('context_lost');
            submitted = true;
            screen.classList.add('fade-out');
            hideTimer = setTimeout(() => { screen.hidden = true; }, 500);
            const ready = { quality: window.SOLAR_QUALITY.active, rating:'interrupted' };
            if (window.SOLAR_QUALITY.compatibleContext) ready.graphics_mode = 'compatible';
            if (!interrupted) {
                ready.load_ms = Math.round(performance.now());
                ready.rating = ready.load_ms <= 3000 ? 'good' : ready.load_ms > 8000 ? 'poor' : 'needs-improvement';
            }
            track('solar_scene_ready', ready);
            measureFrame();
        } catch (error) {
            if (failed) return;
            console.error('Could not start the 3D explorer:', error);
            fail(/webgl/i.test(String(error)) ? 'webgl' : 'initialization');
        } finally {
            window.removeEventListener('offline', showOptions);
            window.removeEventListener('online', showOptions);
            document.removeEventListener('visibilitychange', recordInterruption);
            clearTimeout(slowLoad);
        }
    }, { once: true });
}());
