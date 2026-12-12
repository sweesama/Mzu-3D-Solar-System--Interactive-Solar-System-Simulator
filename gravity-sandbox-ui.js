(function () {
    if (typeof document === 'undefined') return;

    const canvas = document.getElementById('sandbox');
    const pauseButton = document.getElementById('sandbox-pause');
    const resetButton = document.getElementById('sandbox-reset');
    const trailsButton = document.getElementById('sandbox-trails');
    const speedButton = document.getElementById('sandbox-speed');
    const assistButton = document.getElementById('sandbox-assist');
    const zoomInButton = document.getElementById('sandbox-zoom-in');
    const zoomOutButton = document.getElementById('sandbox-zoom-out');
    const sunMassSlider = document.getElementById('sandbox-sun-mass');
    const sunMassVal = document.getElementById('sandbox-sun-mass-val');
    const hud = document.getElementById('sandbox-hud');
    const sharedBanner = document.getElementById('sandbox-shared-banner');
    const shareButton = document.getElementById('sandbox-share');
    const snapshotButton = document.getElementById('sandbox-snapshot');
    const toastEl = document.getElementById('sandbox-toast');
    const status = document.getElementById('sandbox-status');
    if (!canvas || !pauseButton || !resetButton || !trailsButton || !status || !window.GravitySandbox) return;

    let toastTimer = null;
    function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('visible'); }, 2600);
    }

    const sandbox = window.GravitySandbox;
    const MAX_PLANETS = 40;
    const MIN_SUN_DISTANCE = 32;
    const TRAIL_LIMIT = 130;
    const PALETTE = ['#d9d2c5', '#78b8ff', '#e58152', '#ebd465', '#a688ff', '#5fd6cb', '#f2a6c4'];
    const BODY_KINDS = {
        rocky: { label: 'Rocky planet', m: 8, radius: 6.8, ringed: false, isStar: false, isComet: false },
        giant: { label: 'Gas giant', m: 90, radius: 11.5, ringed: true, isStar: false, isComet: false, color: '#e6c28b' },
        comet: { label: 'Comet', m: 1, radius: 4.0, ringed: false, isStar: false, isComet: true, color: '#8de2ff' },
        star:  { label: 'Companion star', m: 5500, radius: 13.5, ringed: false, isStar: true, isComet: false, color: '#9ed0ff' }
    };
    const SPEEDS = [0.5, 1, 2];

    const ctx = canvas.getContext('2d');
    const starColors = ['#ffffff', '#cfe2ff', '#ffe8c2', '#ffd2a8'];
    const stars = Array.from({ length: 140 }, function (_, i) {
        return {
            x: ((i * 137 + 19) % 1000) / 1000,
            y: ((i * 73 + 41) % 1000) / 1000,
            r: i % 11 === 0 ? 1.8 : i % 4 === 0 ? 1.3 : 0.9,
            a: 0.14 + (i % 7) * 0.08,
            phase: (i * 1.37) % (Math.PI * 2),
            color: starColors[i % starColors.length]
        };
    });

    let bodies = [];
    let currentPreset = 'demo';
    let selectedKind = 'rocky';
    let sunMassFactor = 1.0;
    let speedIndex = 1;
    let viewRadius = 310;
    let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let trailsOn = true;
    let autoOrbit = false;
    let colorIndex = 0;
    let launchedTotal = 0;
    let accumulator = 0;
    let trailTick = 0;
    let drag = null;
    let hoverWorld = null;
    let lastTime = 0;
    let simClock = 0;

    function sendEvent(name, params) {
        if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    }

    function starColorForMass(mass) {
        const ratio = mass / sandbox.SUN_MASS;
        if (ratio < 0.55) return { core: '#ffe8d2', mid: '#e85a24', rim: '#8a1e08', glow: 'rgba(235, 86, 30, 0.45)' };
        if (ratio > 1.8)  return { core: '#ffffff', mid: '#92c7ff', rim: '#3d7ad6', glow: 'rgba(110, 180, 255, 0.48)' };
        // 与主页 304Å 炽热太阳一致的橙金火焰色系
        return { core: '#fff5cc', mid: '#ff961c', rim: '#d93806', glow: 'rgba(255, 130, 32, 0.48)' };
    }

    function radiusForBody(body) {
        if (body.sun) return Math.max(12, Math.min(25, 18 * Math.pow(body.m / sandbox.SUN_MASS, 0.25)));
        if (body.isStar) return 13;
        if (body.isComet) return 4;
        if (body.ringed || body.m >= 60) return 11;
        return Math.max(4.8, Math.min(9.5, 4.3 + Math.sqrt(body.m) * 0.8));
    }

    function decorate(raw) {
        return raw.map(function (body, index) {
            const isPrimary = index === 0;
            const isStar = Boolean(body.isStar || isPrimary);
            const ringed = Boolean(body.ringed || (!isStar && body.m >= 60));
            const isComet = Boolean(body.isComet || (!isStar && body.m <= 2));
            const item = {
                x: body.x,
                y: body.y,
                vx: body.vx,
                vy: body.vy,
                m: body.m,
                sun: isPrimary,
                isStar: isStar,
                ringed: ringed,
                isComet: isComet,
                color: body.color || (isPrimary ? '#ffca4b' : isComet ? '#8de2ff' : PALETTE[(index - 1) % PALETTE.length]),
                trail: []
            };
            item.radius = radiusForBody(item);
            return item;
        });
    }

    function buildPreset(name) {
        const M = sandbox.SUN_MASS;
        if (name === 'empty') {
            return [{ x: 0, y: 0, vx: 0, vy: 0, m: M }];
        }
        if (name === 'binary') {
            // 两颗等近质量恒星绕共同质心公转 + 三颗外围双星轨道行星
            const m1 = 13500, m2 = 10500, sep = 86;
            const mt = m1 + m2;
            const vOrb = Math.sqrt(sandbox.G * mt / sep);
            const r1 = sep * (m2 / mt), r2 = sep * (m1 / mt);
            const s1 = { x: -r1, y: 0, vx: 0, vy: -vOrb * (m2 / mt), m: m1, isStar: true, color: '#ffca4b' };
            const s2 = { x: r2, y: 0, vx: 0, vy: vOrb * (m1 / mt), m: m2, isStar: true, color: '#9ed0ff' };
            const outer = [
                { dist: 165, m: 10, angle: 0.7, color: '#78b8ff' },
                { dist: 225, m: 70, angle: 2.8, ringed: true, color: '#e6c28b' },
                { dist: 285, m: 14, angle: 4.9, color: '#5fd6cb' }
            ].map(function (p) {
                const v = sandbox.circularSpeed(p.dist, mt);
                return {
                    x: Math.cos(p.angle) * p.dist,
                    y: Math.sin(p.angle) * p.dist,
                    vx: -Math.sin(p.angle) * v,
                    vy: Math.cos(p.angle) * v,
                    m: p.m, ringed: p.ringed, color: p.color
                };
            });
            return [s1, s2].concat(outer);
        }
        if (name === 'slingshot') {
            // 巨行星引力弹弓：两颗轻彗星精准掠过气态巨星被引力甩偏
            const sun = { x: 0, y: 0, vx: 0, vy: 0, m: M };
            const giantDist = 155, giantV = sandbox.circularSpeed(giantDist, M);
            const giant = { x: giantDist, y: 0, vx: 0, vy: giantV, m: 420, ringed: true, color: '#e6c28b' };
            const innerV = sandbox.circularSpeed(88, M);
            const inner = { x: -88, y: 0, vx: 0, vy: -innerV, m: 8, color: '#78b8ff' };
            const probe1 = { x: 96, y: -158, vx: 36, vy: 138, m: 1, isComet: true, color: '#8de2ff' };
            const probe2 = { x: 185, y: -190, vx: -18, vy: 112, m: 1, isComet: true, color: '#f2a6c4' };
            return [sun, giant, inner, probe1, probe2];
        }
        if (name === 'harmonic') {
            const sun = { x: 0, y: 0, vx: 0, vy: 0, m: M };
            const specs = [
                { dist: 64,  m: 5,  angle: 0.2, color: '#d9d2c5' },
                { dist: 96,  m: 9,  angle: 1.4, color: '#e58152' },
                { dist: 132, m: 11, angle: 2.5, color: '#78b8ff' },
                { dist: 176, m: 85, angle: 3.7, ringed: true, color: '#e6c28b' },
                { dist: 224, m: 60, angle: 5.0, ringed: true, color: '#ebd465' },
                { dist: 270, m: 18, angle: 0.9, color: '#5fd6cb' }
            ];
            return [sun].concat(specs.map(function (s) {
                const v = sandbox.circularSpeed(s.dist, M);
                return {
                    x: Math.cos(s.angle) * s.dist,
                    y: Math.sin(s.angle) * s.dist,
                    vx: -Math.sin(s.angle) * v,
                    vy: Math.cos(s.angle) * v,
                    m: s.m, ringed: s.ringed, color: s.color
                };
            }));
        }
        return sandbox.createDemo();
    }

    function updateHud() {
        if (!hud) return;
        const speed = SPEEDS[speedIndex];
        hud.textContent = bodies.length + ' bodies · Sun ' + sunMassFactor.toFixed(2).replace(/0$/, '') + '× · ' + speed + '×';
    }

    function loadPreset(presetName, announce) {
        currentPreset = presetName || 'demo';
        bodies = decorate(buildPreset(currentPreset));
        sunMassFactor = currentPreset === 'binary' ? bodies[0].m / sandbox.SUN_MASS : 1.0;
        if (sunMassSlider) sunMassSlider.value = String(Math.max(0.25, Math.min(3, sunMassFactor)));
        if (sunMassVal) sunMassVal.textContent = sunMassFactor.toFixed(2).replace(/0$/, '') + '×';
        viewRadius = currentPreset === 'harmonic' || currentPreset === 'binary' ? 350 : 310;
        colorIndex = bodies.length;
        accumulator = 0;
        drag = null;
        document.querySelectorAll('[data-preset]').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-preset') === currentPreset);
        });
        updateHud();
        if (announce) {
            setStatus('Loaded preset: ' + currentPreset + '. Drag on the canvas to preview an orbit and launch.');
        } else {
            setStatus(running
                ? 'Drag on the canvas to preview an orbit and launch a planet.'
                : 'Motion is paused. Press Play, or drag on the canvas to place a planet.');
        }
    }

    function setStatus(text) { status.textContent = text; }
    function planetCount() { return bodies.reduce(function (c, b) { return c + (b.sun ? 0 : 1); }, 0); }
    function sunBody() { return bodies[0]; }

    function viewScale(width, height) {
        const span = Math.min(width, height);
        return span > 0 ? span / 2 / viewRadius : 1;
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const width = Math.max(1, Math.round(rect.width * dpr));
        const height = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function eventToWorld(event) {
        const rect = canvas.getBoundingClientRect();
        const scale = viewScale(rect.width, rect.height);
        const sun = sunBody();
        return {
            x: (event.clientX - rect.left - rect.width / 2) / scale + sun.x,
            y: (event.clientY - rect.top - rect.height / 2) / scale + sun.y
        };
    }

    function circularVelocityAt(point) {
        const sun = sunBody();
        const dx = point.x - sun.x, dy = point.y - sun.y;
        const dist = Math.hypot(dx, dy);
        if (dist < MIN_SUN_DISTANCE) return { vx: 0, vy: 0, speed: 0 };
        const speed = sandbox.circularSpeed(dist, sun.m);
        return {
            vx: sun.vx - (dy / dist) * speed,
            vy: sun.vy + (dx / dist) * speed,
            speed: speed
        };
    }

    // 实时引力轨道预测：用轻量副本提前积分 ~2.5 秒，返回相对中心太阳的路径与轨道类型
    function predictOrbit(origin, vx, vy, mass) {
        const sim = bodies.map(function (b) { return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, m: b.m }; });
        const idx = sim.length;
        sim.push({ x: origin.x, y: origin.y, vx: vx, vy: vy, m: mass });
        const sun0 = sim[0];
        const r0 = Math.hypot(origin.x - sun0.x, origin.y - sun0.y);
        const rv = Math.hypot(vx - sun0.vx, vy - sun0.vy);
        const energy = 0.5 * rv * rv - (sandbox.G * sun0.m) / Math.max(1, r0);
        const vCirc = sandbox.circularSpeed(Math.max(1, r0), sun0.m);

        const pts = [{ x: origin.x - sun0.x, y: origin.y - sun0.y }];
        let plunges = false;
        const stepDt = sandbox.DT * 2;
        for (let s = 0; s < 165; s++) {
            sandbox.step(sim, stepDt);
            const rx = sim[idx].x - sim[0].x, ry = sim[idx].y - sim[0].y;
            const d = Math.hypot(rx, ry);
            if (d < 24) { plunges = true; pts.push({ x: rx, y: ry }); break; }
            if (s % 2 === 0) pts.push({ x: rx, y: ry });
        }
        let kind = 'elliptical';
        if (plunges) kind = 'plunge';
        else if (energy >= 0) kind = 'escape';
        else if (Math.abs(rv - vCirc) / vCirc < 0.14) kind = 'circular';
        return { pts: pts, kind: kind, speed: rv };
    }

    function recordTrails() {
        if (!trailsOn) return;
        const sun = sunBody();
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            if (body.sun) continue;
            const trail = body.trail;
            // 轨道尾迹记录在相对主恒星坐标系中，这样哪怕双星系统整体轻微漂移，轨道环依然清晰干脆
            const rx = body.x - sun.x, ry = body.y - sun.y;
            const last = trail[trail.length - 1];
            if (last && (last.x - rx) * (last.x - rx) + (last.y - ry) * (last.y - ry) < 1.2) continue;
            trail.push({ x: rx, y: ry });
            if (trail.length > TRAIL_LIMIT) trail.shift();
        }
    }

    function drawStar(body, pulse) {
        const pal = body.sun ? starColorForMass(body.m) : { core: '#ffffff', mid: body.color, rim: '#4d7ac4', glow: 'rgba(155, 205, 255, 0.44)' };
        const r = body.radius;
        // 与主页一致的多层炽热日冕辉光
        const corona = ctx.createRadialGradient(body.x, body.y, r * 0.45, body.x, body.y, r * (3.4 + 0.16 * pulse));
        corona.addColorStop(0, pal.glow);
        corona.addColorStop(0.4, 'rgba(255, 110, 24, 0.14)');
        corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(body.x, body.y, r * 3.6, 0, Math.PI * 2);
        ctx.fill();

        const disc = ctx.createRadialGradient(body.x - r * 0.12, body.y - r * 0.12, r * 0.08, body.x, body.y, r);
        disc.addColorStop(0, pal.core);
        disc.addColorStop(0.58, pal.mid);
        disc.addColorStop(1, pal.rim);
        ctx.fillStyle = disc;
        ctx.beginPath();
        ctx.arc(body.x, body.y, r, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawPlanet(body, sun) {
        const r = body.radius;
        const dx = sun.x - body.x, dy = sun.y - body.y;
        const d = Math.hypot(dx, dy) || 1;
        const lx = dx / d, ly = dy / d;

        if (body.ringed) {
            ctx.save();
            ctx.translate(body.x, body.y);
            ctx.rotate(-0.35);
            ctx.strokeStyle = 'rgba(236, 212, 168, 0.52)';
            ctx.lineWidth = Math.max(1.4, r * 0.24);
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 1.95, r * 0.62, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        if (body.isComet) {
            const coma = ctx.createRadialGradient(body.x, body.y, 0.5, body.x, body.y, r * 3.2);
            coma.addColorStop(0, 'rgba(180, 238, 255, 0.7)');
            coma.addColorStop(1, 'rgba(120, 210, 255, 0)');
            ctx.fillStyle = coma;
            ctx.beginPath();
            ctx.arc(body.x, body.y, r * 3.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // 面向主恒星的实时日照亮面 + 暗面阴影
        const grad = ctx.createRadialGradient(body.x + lx * r * 0.45, body.y + ly * r * 0.45, r * 0.12, body.x, body.y, r * 1.15);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.28, body.color);
        grad.addColorStop(0.85, '#182033');
        grad.addColorStop(1, '#0b101c');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(body.x, body.y, r, 0, Math.PI * 2);
        ctx.fill();

        // 柔和大气边光
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
    }

    function draw() {
        const rect = canvas.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        ctx.clearRect(0, 0, width, height);

        // 与主页一致的纯黑深空 + 斜向柔和银河光带 + 带微星芒的一等背景星
        ctx.fillStyle = '#020308';
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.translate(width * 0.5, height * 0.5);
        ctx.rotate(-0.46);
        const mw = ctx.createLinearGradient(0, -height * 0.42, 0, height * 0.42);
        mw.addColorStop(0, 'rgba(0, 0, 0, 0)');
        mw.addColorStop(0.32, 'rgba(82, 96, 134, 0.055)');
        mw.addColorStop(0.5, 'rgba(135, 146, 178, 0.105)');
        mw.addColorStop(0.68, 'rgba(82, 96, 134, 0.05)');
        mw.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mw;
        ctx.fillRect(-width, -height * 0.45, width * 2, height * 0.9);
        ctx.restore();

        for (let i = 0; i < stars.length; i++) {
            const star = stars[i];
            const sx = star.x * width, sy = star.y * height;
            const twinkle = 0.82 + 0.18 * Math.sin(simClock * 1.3 + star.phase);
            ctx.globalAlpha = star.a * twinkle;
            ctx.fillStyle = star.color;
            ctx.beginPath();
            ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
            ctx.fill();
            if (i % 19 === 0) {
                ctx.globalAlpha = star.a * 0.38;
                ctx.strokeStyle = star.color;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.moveTo(sx - 5.5, sy); ctx.lineTo(sx + 5.5, sy);
                ctx.moveTo(sx, sy - 5.5); ctx.lineTo(sx, sy + 5.5);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;

        const sun = sunBody();
        const scale = viewScale(width, height);
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.scale(scale, scale);
        ctx.translate(-sun.x, -sun.y);

        // 极淡的径向距离参考环，直观凸显轨道偏心率
        ctx.strokeStyle = 'rgba(160, 185, 235, 0.06)';
        ctx.lineWidth = 1 / scale;
        for (let ring = 100; ring <= 600; ring += 100) {
            ctx.beginPath();
            ctx.arc(sun.x, sun.y, ring, 0, Math.PI * 2);
            ctx.stroke();
        }

        // 平滑渐隐轨道尾迹
        if (trailsOn) {
            for (let i = 0; i < bodies.length; i++) {
                const body = bodies[i];
                const trail = body.trail;
                if (body.sun || !trail || trail.length < 2) continue;
                const len = trail.length;
                const step = Math.max(1, Math.floor(len / 28));
                ctx.lineWidth = (body.isComet ? 1.3 : 1.7) / Math.sqrt(scale);
                ctx.lineCap = 'round';
                for (let p = step; p < len; p += step) {
                    const prev = trail[p - step], cur = trail[p];
                    const t = p / len;
                    ctx.globalAlpha = t * t * (body.isComet ? 0.65 : 0.48);
                    ctx.strokeStyle = body.color;
                    ctx.beginPath();
                    ctx.moveTo(sun.x + prev.x, sun.y + prev.y);
                    ctx.lineTo(sun.x + cur.x, sun.y + cur.y);
                    ctx.stroke();
                }
                // 最后一段连到天体当前中心
                const lastPt = trail[len - 1];
                ctx.globalAlpha = 0.55;
                ctx.strokeStyle = body.color;
                ctx.beginPath();
                ctx.moveTo(sun.x + lastPt.x, sun.y + lastPt.y);
                ctx.lineTo(body.x, body.y);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }

        // 拖拽实时轨道预测预览（或在 Auto-orbit 模式下悬停预览圆轨道）
        const previewSpec = BODY_KINDS[selectedKind] || BODY_KINDS.rocky;
        let previewOrigin = null, previewVx = 0, previewVy = 0, drawArrowTo = null;
        if (drag) {
            previewOrigin = { x: drag.x, y: drag.y };
            if (drag.useCircular) {
                const cv = circularVelocityAt(previewOrigin);
                previewVx = cv.vx; previewVy = cv.vy;
                drawArrowTo = { x: drag.x + (cv.vx - sun.vx) * 0.55, y: drag.y + (cv.vy - sun.vy) * 0.55 };
            } else {
                previewVx = (drag.px - drag.x) + sun.vx;
                previewVy = (drag.py - drag.y) + sun.vy;
                drawArrowTo = { x: drag.px, y: drag.py };
            }
        } else if (autoOrbit && hoverWorld && Math.hypot(hoverWorld.x - sun.x, hoverWorld.y - sun.y) >= MIN_SUN_DISTANCE) {
            previewOrigin = hoverWorld;
            const cv = circularVelocityAt(previewOrigin);
            previewVx = cv.vx; previewVy = cv.vy;
        }

        if (previewOrigin) {
            const pred = predictOrbit(previewOrigin, previewVx, previewVy, previewSpec.m);
            const strokeColor = pred.kind === 'plunge' ? '#ff7d7d' : pred.kind === 'escape' ? '#7be3ff' : '#ffe08a';
            ctx.save();
            ctx.strokeStyle = strokeColor;
            ctx.globalAlpha = drag ? 0.72 : 0.4;
            ctx.lineWidth = 1.6 / scale;
            ctx.setLineDash([6 / scale, 5 / scale]);
            ctx.beginPath();
            for (let i = 0; i < pred.pts.length; i++) {
                const px = sun.x + pred.pts[i].x, py = sun.y + pred.pts[i].y;
                if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;

            if (drawArrowTo) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.4 / scale;
                ctx.beginPath();
                ctx.moveTo(previewOrigin.x, previewOrigin.y);
                ctx.lineTo(drawArrowTo.x, drawArrowTo.y);
                ctx.stroke();
            }

            ctx.fillStyle = strokeColor;
            ctx.beginPath();
            ctx.arc(previewOrigin.x, previewOrigin.y, Math.max(4, previewSpec.radius * 0.75), 0, Math.PI * 2);
            ctx.fill();

            if (drag) {
                const tag = pred.kind === 'plunge' ? 'Plunges into Sun' : pred.kind === 'escape' ? 'Escape' : pred.kind === 'circular' ? 'Circular' : 'Elliptical';
                ctx.font = (12 / scale) + 'px Inter, system-ui, sans-serif';
                ctx.fillStyle = strokeColor;
                ctx.fillText(tag + ' · ' + Math.round(pred.speed) + ' px/s', previewOrigin.x + 12 / scale, previewOrigin.y - 10 / scale);
            }
            ctx.restore();
        }

        // 绘制恒星与行星
        const pulse = Math.sin(simClock * 2.2);
        for (let i = 0; i < bodies.length; i++) {
            const body = bodies[i];
            if (body.isStar) drawStar(body, pulse);
            else drawPlanet(body, sun);
        }
        ctx.restore();
    }

    function launch(origin, release, useCircular) {
        const sun = sunBody();
        const dist = Math.hypot(origin.x - sun.x, origin.y - sun.y);
        if (dist < MIN_SUN_DISTANCE) {
            setStatus('That spot is too close to the Sun. Drag farther out.');
            return;
        }
        if (planetCount() >= MAX_PLANETS) {
            setStatus('This sandbox holds ' + MAX_PLANETS + ' orbiting bodies. Reset or choose Empty Sun to clear.');
            return;
        }
        const spec = BODY_KINDS[selectedKind] || BODY_KINDS.rocky;
        let vx, vy;
        if (useCircular) {
            const cv = circularVelocityAt(origin);
            vx = cv.vx; vy = cv.vy;
        } else {
            vx = (release.x - origin.x) + sun.vx;
            vy = (release.y - origin.y) + sun.vy;
        }
        const color = spec.color || PALETTE[colorIndex % PALETTE.length];
        const body = {
            x: origin.x, y: origin.y, vx: vx, vy: vy, m: spec.m,
            sun: false, isStar: spec.isStar, ringed: spec.ringed, isComet: spec.isComet,
            color: color, trail: []
        };
        body.radius = radiusForBody(body);
        bodies.push(body);
        colorIndex += 1;
        launchedTotal += 1;
        updateHud();
        if (launchedTotal === 1 || launchedTotal === 3 || launchedTotal === 10) {
            sendEvent('sandbox_planet_launch', { milestone: launchedTotal, body_kind: selectedKind, active_planets: planetCount() });
        }
        const speed = Math.hypot(vx - sun.vx, vy - sun.vy);
        setStatus(spec.label + ' launched at ' + Math.round(speed) + ' px/s (' + planetCount() + ' orbiting).');
    }

    canvas.addEventListener('pointerdown', function (event) {
        if (event.button != null && event.button !== 0) return;
        canvas.setPointerCapture(event.pointerId);
        const point = eventToWorld(event);
        const useCircular = autoOrbit || event.shiftKey;
        drag = { id: event.pointerId, x: point.x, y: point.y, px: point.x, py: point.y, useCircular: useCircular };
    });
    canvas.addEventListener('pointermove', function (event) {
        const point = eventToWorld(event);
        hoverWorld = point;
        if (!drag || drag.id !== event.pointerId) return;
        drag.px = point.x;
        drag.py = point.y;
    });
    canvas.addEventListener('pointerleave', function () { hoverWorld = null; });
    function endDrag(event) {
        if (!drag || drag.id !== event.pointerId) return;
        const origin = { x: drag.x, y: drag.y };
        const release = { x: drag.px, y: drag.py };
        const useCircular = drag.useCircular || (Math.hypot(release.x - origin.x, release.y - origin.y) < 3 && autoOrbit);
        drag = null;
        launch(origin, release, useCircular);
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', function (event) {
        if (drag && drag.id === event.pointerId) drag = null;
    });
    canvas.addEventListener('wheel', function (event) {
        event.preventDefault();
        const factor = event.deltaY > 0 ? 1.12 : 0.89;
        viewRadius = Math.max(150, Math.min(760, viewRadius * factor));
    }, { passive: false });

    function updatePauseButton() {
        pauseButton.textContent = running ? 'Pause' : 'Play';
        pauseButton.setAttribute('aria-pressed', running ? 'false' : 'true');
    }

    pauseButton.addEventListener('click', function () {
        running = !running;
        updatePauseButton();
        setStatus(running ? 'Running.' : 'Paused. You can still place bodies and inspect predicted paths.');
    });
    resetButton.addEventListener('click', function () {
        if (sharedBanner) sharedBanner.hidden = true;
        loadPreset(currentPreset === 'shared' ? 'demo' : currentPreset, false);
    });
    trailsButton.addEventListener('click', function () {
        trailsOn = !trailsOn;
        trailsButton.textContent = trailsOn ? 'Trails: on' : 'Trails: off';
        trailsButton.setAttribute('aria-pressed', trailsOn ? 'true' : 'false');
        if (!trailsOn) bodies.forEach(function (body) { body.trail = []; });
    });
    if (speedButton) {
        speedButton.addEventListener('click', function () {
            speedIndex = (speedIndex + 1) % SPEEDS.length;
            speedButton.textContent = 'Speed: ' + SPEEDS[speedIndex] + '×';
            updateHud();
        });
    }
    if (assistButton) {
        assistButton.addEventListener('click', function () {
            autoOrbit = !autoOrbit;
            assistButton.textContent = autoOrbit ? 'Auto-orbit: on' : 'Auto-orbit: off';
            assistButton.setAttribute('aria-pressed', autoOrbit ? 'true' : 'false');
            setStatus(autoOrbit ? 'Auto-orbit on: click anywhere to place a body in a circular orbit.' : 'Free launch: click and drag to set any orbit speed and direction.');
        });
    }
    if (zoomInButton) zoomInButton.addEventListener('click', function () { viewRadius = Math.max(150, viewRadius * 0.82); });
    if (zoomOutButton) zoomOutButton.addEventListener('click', function () { viewRadius = Math.min(760, viewRadius * 1.22); });

    if (sunMassSlider) {
        sunMassSlider.addEventListener('input', function () {
            sunMassFactor = parseFloat(sunMassSlider.value) || 1;
            const sun = sunBody();
            if (sun) {
                sun.m = sandbox.SUN_MASS * sunMassFactor;
                sun.radius = radiusForBody(sun);
            }
            if (sunMassVal) sunMassVal.textContent = sunMassFactor.toFixed(2).replace(/0$/, '') + '×';
            updateHud();
        });
        sunMassSlider.addEventListener('change', function () {
            sendEvent('sandbox_sun_mass', { factor: sunMassFactor });
        });
    }

    // 把当前自建星系压缩编码进 ?sys= 参数，支持分享链接原样复现
    function encodeSystem() {
        const sun = sunBody();
        const r1 = function (n) { return Math.round(n * 10) / 10; };
        const rows = bodies.slice(1, 25).map(function (b) {
            const k = b.isStar ? 's' : b.ringed ? 'g' : b.isComet ? 'c' : 'r';
            return [k, r1(b.x - sun.x), r1(b.y - sun.y), r1(b.vx - sun.vx), r1(b.vy - sun.vy), r1(b.m)].join(',');
        });
        return r1(sunMassFactor) + ';' + rows.join('|');
    }

    function tryLoadSharedSystem() {
        const raw = new URLSearchParams(window.location.search).get('sys');
        if (!raw) return false;
        const parts = raw.split(';');
        const factor = parseFloat(parts[0]);
        if (!Number.isFinite(factor) || factor < 0.2 || factor > 3.5) return false;
        const list = [{ x: 0, y: 0, vx: 0, vy: 0, m: sandbox.SUN_MASS * factor }];
        const rows = (parts[1] || '').split('|').filter(Boolean).slice(0, MAX_PLANETS);
        for (let i = 0; i < rows.length; i++) {
            const cols = rows[i].split(',');
            if (cols.length < 6) continue;
            const kind = cols[0];
            const x = parseFloat(cols[1]), y = parseFloat(cols[2]);
            const vx = parseFloat(cols[3]), vy = parseFloat(cols[4]), m = parseFloat(cols[5]);
            if (![x, y, vx, vy, m].every(Number.isFinite)) continue;
            if (Math.abs(x) > 4000 || Math.abs(y) > 4000 || Math.abs(vx) > 2000 || Math.abs(vy) > 2000 || m <= 0 || m > 100000) continue;
            list.push({
                x: x, y: y, vx: vx, vy: vy, m: m,
                isStar: kind === 's', ringed: kind === 'g', isComet: kind === 'c',
                color: kind === 's' ? '#9ed0ff' : kind === 'g' ? '#e6c28b' : kind === 'c' ? '#8de2ff' : PALETTE[i % PALETTE.length]
            });
        }
        if (list.length < 1) return false;
        currentPreset = 'shared';
        bodies = decorate(list);
        sunMassFactor = factor;
        if (sunMassSlider) sunMassSlider.value = String(Math.max(0.25, Math.min(3, factor)));
        if (sunMassVal) sunMassVal.textContent = factor.toFixed(2).replace(/0$/, '') + '×';
        colorIndex = bodies.length;
        document.querySelectorAll('[data-preset]').forEach(function (btn) { btn.classList.remove('active'); });
        if (sharedBanner) sharedBanner.hidden = false;
        updateHud();
        setStatus('Loaded a shared star system (' + planetCount() + ' orbiting bodies). Drag anywhere to remix it.');
        return true;
    }

    async function shareSystem() {
        const url = new URL(window.location.href);
        url.searchParams.set('sys', encodeSystem());
        const href = url.toString();
        try {
            if (navigator.share) {
                await navigator.share({ title: 'My Gravity Sandbox Star System', text: 'Watch or remix the custom solar system I built in Gravity Sandbox!', url: href });
                showToast('Share sheet opened.');
            } else if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(href);
                showToast('Shareable star-system link copied!');
            } else {
                const ta = document.createElement('textarea');
                ta.value = href; ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
                showToast('Shareable star-system link copied!');
            }
            sendEvent('sandbox_share', { body_count: bodies.length, sun_mass: sunMassFactor });
        } catch (err) {
            if (err && err.name !== 'AbortError') showToast('Could not copy link in this browser.');
        }
    }

    function saveSandboxImage() {
        try {
            draw();
            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = 'mzu-gravity-sandbox.png';
            link.click();
            showToast('Star system PNG saved.');
            sendEvent('sandbox_snapshot', { body_count: bodies.length });
        } catch (err) {
            showToast('Could not save image in this browser.');
        }
    }

    if (shareButton) shareButton.addEventListener('click', shareSystem);
    if (snapshotButton) snapshotButton.addEventListener('click', saveSandboxImage);

    document.querySelectorAll('[data-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const p = btn.getAttribute('data-preset');
            if (sharedBanner) sharedBanner.hidden = true;
            loadPreset(p, true);
            sendEvent('sandbox_preset', { preset: p });
        });
    });
    document.querySelectorAll('[data-body-kind]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            selectedKind = btn.getAttribute('data-body-kind') || 'rocky';
            document.querySelectorAll('[data-body-kind]').forEach(function (b) {
                b.classList.toggle('active', b === btn);
            });
        });
    });

    function frame(now) {
        if (!lastTime) lastTime = now;
        const elapsed = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        simClock += elapsed;
        if (running) {
            accumulator += elapsed * SPEEDS[speedIndex];
            let steps = 0;
            while (accumulator >= sandbox.DT && steps < 14) {
                sandbox.step(bodies, sandbox.DT);
                accumulator -= sandbox.DT;
                steps += 1;
                trailTick += 1;
                if (trailTick % 3 === 0) recordTrails();
            }
        }
        draw();
        window.requestAnimationFrame(frame);
    }

    window.addEventListener('resize', resize);
    resize();
    if (!tryLoadSharedSystem()) loadPreset('demo', false);
    updatePauseButton();
    window.requestAnimationFrame(frame);
}());
