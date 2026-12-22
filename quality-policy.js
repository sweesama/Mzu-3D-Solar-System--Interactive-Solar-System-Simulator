(function exposeSolarQualityPolicy(root, factory) {
    const policy = factory();
    if (typeof module === 'object' && module.exports) module.exports = policy;
    if (root) root.SolarQualityPolicy = policy;
}(typeof globalThis !== 'undefined' ? globalThis : this, function createSolarQualityPolicy() {
    const VALID_PREFERENCES = new Set(['auto', 'high', 'balanced', 'low']);
    const RENDER_PROFILES = Object.freeze({
        high: Object.freeze({ asteroids: 3000, stars: 40000, kuiperObjects: 10000, maxPixelRatio: 2, featuredModels: true }),
        balanced: Object.freeze({ asteroids: 1800, stars: 26000, kuiperObjects: 7000, maxPixelRatio: 1.75, featuredModels: true }),
        low: Object.freeze({ asteroids: 700, stars: 12000, kuiperObjects: 3000, maxPixelRatio: 1.25, featuredModels: false })
    });

    function normalizePreference(value) {
        const normalized = String(value || '').toLowerCase();
        if (normalized === 'medium') return 'balanced';
        return VALID_PREFERENCES.has(normalized) ? normalized : '';
    }

    function chooseAutomaticQuality(signals = {}) {
        const deviceMemory = Number(signals.deviceMemory || 0);
        const hardwareThreads = Number(signals.hardwareThreads || 0);
        const viewportPixels = Number(signals.viewportPixels || 0);
        const compactViewport = Boolean(signals.compactViewport);
        const saveData = Boolean(signals.saveData);

        const clearlyMemoryConstrained = deviceMemory > 0 && deviceMemory <= 2;
        const clearlyCpuConstrained = hardwareThreads > 0 && hardwareThreads <= 2;
        const jointlyConstrained = deviceMemory > 0 && deviceMemory <= 4 &&
            hardwareThreads > 0 && hardwareThreads <= 4;
        if (saveData || clearlyMemoryConstrained || clearlyCpuConstrained || jointlyConstrained) return 'low';

        const strongMemory = deviceMemory >= 8;
        const strongCpu = hardwareThreads >= 8;
        const manageablePixelLoad = viewportPixels > 0 && viewportPixels <= 5200000;
        const strongKnownDevice = strongMemory && strongCpu;
        const strongDesktopWithOneUnknownSignal = !compactViewport &&
            ((strongMemory && hardwareThreads === 0) || (strongCpu && deviceMemory === 0));
        if (manageablePixelLoad && (strongKnownDevice || strongDesktopWithOneUnknownSignal)) return 'high';

        return 'balanced';
    }

    // Sample presented frames, not animation callbacks. Leave a gap between
    // downshift and recovery so a device near a threshold stays in one gear.
    function createFrameMonitor(base, preference) {
        const ceiling = base === 'low' ? 1 : 2;
        let level = 0, started, last, frames, slow, fast, paced, retryAfter = 0;
        function reset() {
            started = last = undefined;
            slow = fast = frames = 0;
        }
        reset();
        function sample(now, idle = false) {
            if (preference !== 'auto') return;
            if (!Number.isFinite(now)) { reset(); return; }
            // Do not include a tab suspension, sleep or a change of pacing.
            if (last === undefined || now <= last || now - last > 2500 || idle !== paced) {
                reset();
                started = last = now;
                paced = idle;
                return;
            }
            last = now;
            frames++;
            const elapsed = now - started;
            if (elapsed < 4000) return;
            const fps = frames * 1000 / elapsed;
            frames = 0;
            started = now;
            slow = fps < (idle ? 23 : 34) ? slow + 1 : 0;
            fast = !idle && fps >= 52 ? fast + 1 : 0;
            const previous = level;
            if (level < ceiling && (slow >= 2 || fps < 20)) {
                level++;
            } else if (level && fast >= 3 && now >= retryAfter) {
                level--;
                // If this step proves too expensive, don't repeat it every
                // few seconds as the load alternates around the threshold.
                retryAfter = now + 30000;
            } else return;
            slow = fast = 0;
            const active = level === 0 ? base : level === 1 && base === 'high' ? 'balanced' : 'low';
            const cap = level === 0 ? RENDER_PROFILES[base].maxPixelRatio
                : level === 1 && base !== 'low' ? (base === 'high' ? 1.5 : 1.25) : 1;
            return {level, active, cap, recovering: level < previous, measuredFps: Math.round(fps)};
        }
        return {reset, sample, get pendingFrames() { return frames; }};
    }

    return Object.freeze({
        createFrameMonitor,
        QUALITY_STORAGE_KEY: 'mzu-solar-quality',
        RENDER_PROFILES,
        normalizePreference,
        chooseAutomaticQuality
    });
}));
