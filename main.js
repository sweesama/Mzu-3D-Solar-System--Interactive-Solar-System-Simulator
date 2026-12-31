// Scene, Camera, Renderer
        let scene, camera, renderer;
        // Orbit Controls
        let controls;
        // Store planets and other celestial objects for animation updates
        const celestialObjects = [];
        // Clock for animation
        const clock = new THREE.Clock();
        // Uniforms for shaders that need time
        const shaderUniforms = {
            time: { value: 0 },
            extremeUV: { value: true },
            enhancedIceColors: { value: false }
        };
        // Raycaster for object picking
        const raycaster = new THREE.Raycaster();
        raycaster.params.Points = { threshold: 2 };
        raycaster.params.Line = { threshold: 1 };
        const mouse = new THREE.Vector2();
        const pointerDownPosition = new THREE.Vector2();

        const pageParameters = new URLSearchParams(window.location.search);
        const QUALITY_STORAGE_KEY = SolarQualityPolicy.QUALITY_STORAGE_KEY;

        function readStoredQualityPreference() {
            try {
                return SolarQualityPolicy.normalizePreference(window.localStorage.getItem(QUALITY_STORAGE_KEY));
            } catch (error) {
                return '';
            }
        }

        const requestedQuality = SolarQualityPolicy.normalizePreference(pageParameters.get('quality'));
        const qualityPreference = requestedQuality || readStoredQualityPreference() || 'auto';
        const deviceMemory = Number(navigator.deviceMemory || 0);
        const hardwareThreads = Number(navigator.hardwareConcurrency || 0);
        const saveDataEnabled = Boolean(navigator.connection && navigator.connection.saveData);
        const compactViewport = window.matchMedia('(max-width: 720px)').matches;
        const effectivePixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const viewportPixels = window.innerWidth * window.innerHeight * effectivePixelRatio * effectivePixelRatio;

        const qualitySignals = {
            deviceMemory,
            hardwareThreads,
            saveData: saveDataEnabled,
            compactViewport,
            viewportPixels
        };
        const activeQuality = qualityPreference === 'auto'
            ? SolarQualityPolicy.chooseAutomaticQuality(qualitySignals)
            : qualityPreference;
        const lowDetailMode = activeQuality === 'low';
        const highDetailMode = activeQuality === 'high';
        const renderProfile = SolarQualityPolicy.RENDER_PROFILES[activeQuality];
        let runtimePixelRatioCap = renderProfile.maxPixelRatio;
        const frameMonitor = SolarQualityPolicy.createFrameMonitor(activeQuality, qualityPreference);
        const solarRuntime = window.SiteAnalytics?.monitor?.('solar');

        window.SOLAR_QUALITY = {
            preference: qualityPreference,
            active: activeQuality,
            runtimeReliefLevel: 0,
            signals: { ...qualitySignals, viewportPixels: Math.round(viewportPixels) }
        };

        // Store all orbit lines for glow toggle
        const orbitLines = [];
        let orbitGlowEnabled = false;

        // Camera Tracking Variables
        let trackedObject = null;
        let skyGalaxyObject = null;
        let starMapEnabled = false;
        let starMapStyle = 'focus';
        let isOrbitDragging = false;
        let hoveredSkyItem = null;
        let hoverPointerFrame = 0;
        let hoverPointerX = 0;
        let hoverPointerY = 0;
        let hoverPointerTarget = null;
        let refreshScaleLocale = null;
        let refreshTimeLocale = null;
        const _skyViewDir = new THREE.Vector3();
        const _skyProjectVec = new THREE.Vector3();
        // Reuse hot-path math objects. The explorer can update hundreds of
        // bodies per frame, so allocating vectors and matrices here creates
        // needless garbage collections on phones.
        const _cometWorldPosition = new THREE.Vector3();
        const _antiSunWorld = new THREE.Vector3();
        const _velWorld = new THREE.Vector3();
        const _lagWorld = new THREE.Vector3();
        const _upWorld = new THREE.Vector3();
        const _trackedTargetPos = new THREE.Vector3();
        const _trackedMoveDelta = new THREE.Vector3();
        const _sunWorldPosition = new THREE.Vector3();
        const _cameraWorldPosition = new THREE.Vector3();
        const _sunDirection = new THREE.Vector3();
        const _sunFrustum = new THREE.Frustum();
        const _sunProjectionMatrix = new THREE.Matrix4();
        const _cometParentWorldQuat = new THREE.Quaternion();
        const _cometWorldQuat = new THREE.Quaternion();
        const _cometBasisMatrix = new THREE.Matrix4();
        let _sunOcclusionObjects = [];
        let _sunOcclusionSceneSize = -1;
        let _sunOcclusionFrame = 0;
        let _sunOcclusionVisible = true;
        let isTransitioningCamera = false;
        let activeScaleFlight = false;
        const ORBIT_SPEED_MULTIPLIER = 2.5; // 与 animate() 中的轨道速度倍率保持一致
        const ARTISTIC_SPIN_MULTIPLIER = 2;

        // ✨ 真实速度模式：公转周期（地球日）与自转周期（小时），来源 NASA 行星/卫星数据表（恒星周期）。
        // 卫星没写自转周期的 = 潮汐锁定（同一面始终朝向母星，自转角严格跟随轨道真近点角）。
        const REAL_PERIODS = {
            Sun: { spinHours: 609.12 },
            Mercury: { orbitDays: 87.969, spinHours: 1407.6 }, Venus: { orbitDays: 224.701, spinHours: 5832.5 },
            Earth: { orbitDays: 365.256, spinHours: 23.934 }, Mars: { orbitDays: 686.98, spinHours: 24.623 },
            Jupiter: { orbitDays: 4332.59, spinHours: 9.925 }, Saturn: { orbitDays: 10759.22, spinHours: 10.656 },
            Uranus: { orbitDays: 30688.5, spinHours: 17.24 }, Neptune: { orbitDays: 60182, spinHours: 16.11 },
            Pluto: { orbitDays: 90560, spinHours: 153.29 }, Ceres: { orbitDays: 1680, spinHours: 9.074 },
            Eris: { orbitDays: 203830, spinHours: 378.9 }, Makemake: { orbitDays: 111845, spinHours: 22.83 },
            Haumea: { orbitDays: 103410, spinHours: 3.915 },
            Moon: { orbitDays: 27.322 }, Phobos: { orbitDays: 0.31891 }, Deimos: { orbitDays: 1.26244 },
            Io: { orbitDays: 1.769 }, Europa: { orbitDays: 3.551 }, Ganymede: { orbitDays: 7.155 }, Callisto: { orbitDays: 16.689 },
            Mimas: { orbitDays: 0.942 }, Enceladus: { orbitDays: 1.370 }, Tethys: { orbitDays: 1.888 },
            Dione: { orbitDays: 2.737 }, Rhea: { orbitDays: 4.518 }, Titan: { orbitDays: 15.945 }, Iapetus: { orbitDays: 79.3215 },
            Miranda: { orbitDays: 1.413 }, Ariel: { orbitDays: 2.52 }, Umbriel: { orbitDays: 4.144 }, Titania: { orbitDays: 8.706 }, Oberon: { orbitDays: 13.463 },
            Triton: { orbitDays: 5.877 }, Nereid: { orbitDays: 360.13, spinHours: 11.594 },
            Charon: { orbitDays: 6.387 }, Styx: { orbitDays: 20.16, spinHours: 77.76 }, Nix: { orbitDays: 24.85, spinHours: 43.89 }, Kerberos: { orbitDays: 32.17, spinHours: 127.4 }, Hydra: { orbitDays: 38.2, spinHours: 10.31 },
            Hiaka: { orbitDays: 49.12, spinHours: 9.8 }, Namaka: { orbitDays: 18.28 }
        };
        const TIME_SCALE_STORAGE_KEY = 'mzu-time-scale';
        // 超过 ~1.5 圈/秒的高速旋转采用对数软压缩：既消除帧率跟不上引起的剧烈乱闪，
        // 又保证严格单调递增——在 1 年/秒等高倍率下，木卫一 > 木卫二 > 木卫三 > 木卫四的内快外慢次序依然清晰自然
        const VISUAL_RATE_KNEE = Math.PI * 3.0;
        let realDaysPerSecond = 0; // 0 = 艺术化速度；> 0 = 真实速度，每秒经过多少地球日

        // 场景轨道半径 → 天文单位：仅取主序单调递增的行星与海王星外矮行星作基准点插值
        let orbitDistancePoints;
        function sceneRadiusToAU(radius) {
            // planetData contains the fixed artistic radii. Scale changes
            // operate on celestialObjects, so the interpolation table is stable.
            const pts = orbitDistancePoints ??= [[0, 0]].concat(
                planetData
                    .filter(p => p.orbitSemiMajorAxisAU && p.orbitRadius && p.type !== 'Moon' && p.name !== 'Ceres')
                    .map(p => [p.orbitRadius, p.orbitSemiMajorAxisAU])
                    .sort((a, b) => a[0] - b[0])
            );
            for (let i = 1; i < pts.length; i++) {
                if (radius <= pts[i][0]) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (radius - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
            }
            const [lr, la] = pts[pts.length - 1];
            return la * radius / lr;
        }
        function clampVisualRate(rate) {
            const abs = Math.abs(rate);
            if (abs <= VISUAL_RATE_KNEE) return rate;
            return Math.sign(rate) * (VISUAL_RATE_KNEE + Math.log1p((abs - VISUAL_RATE_KNEE) / VISUAL_RATE_KNEE) * 1.9);
        }
        // 每个天体的真实公转/自转角速度（弧度/地球日），第一次用到时算好缓存
        function realRates(obj) {
            if (obj.realRates) return obj.realRates;
            const name = obj.mesh && obj.mesh.name;
            const data = REAL_PERIODS[name];
            const orbitSign = (obj.speed || 0) < 0 ? -1 : 1;
            let orbitDays = data && data.orbitDays;
            if (!orbitDays && !obj.isMoon && (obj.baseOrbitRadius || obj.orbitRadius)) {
                const au = (obj.mesh && obj.mesh.userData && obj.mesh.userData.orbitSemiMajorAxisAU) || sceneRadiusToAU(obj.baseOrbitRadius || obj.orbitRadius);
                orbitDays = 365.256 * Math.pow(Math.max(0.05, au), 1.5); // 开普勒第三定律
            }
            // 没有数据的小卫星：按"艺术速度相对月球"的比例折算
            const orbit = orbitDays ? orbitSign * 2 * Math.PI / orbitDays : (obj.speed || 0) / 0.1022 * (2 * Math.PI / 27.322);
            const tidallyLocked = Boolean(obj.isMoon && !(data && data.spinHours));
            let spin = null;
            if (data && data.spinHours) spin = 2 * Math.PI / (data.spinHours / 24);
            else if (tidallyLocked) spin = orbit;
            obj.realRates = { orbit, spin, tidallyLocked };
            return obj.realRates;
        }
        // 当前模式下的公转、自转角速度（弧度/秒）
        function orbitRateFor(obj) {
            if (realDaysPerSecond <= 0) return (obj.speed || 0) * ORBIT_SPEED_MULTIPLIER;
            const rate = realRates(obj).orbit * realDaysPerSecond;
            // Preserve the planetary phase even at one year/second. Only
            // satellite orbits and spins can run too fast to resolve.
            return obj.isMoon ? clampVisualRate(rate) : rate;
        }
        function spinRateFor(obj) {
            const artistic = (obj.rotationSpeed || 0) * ARTISTIC_SPIN_MULTIPLIER;
            if (realDaysPerSecond <= 0) return artistic;
            const spin = realRates(obj).spin;
            return spin === null ? artistic : clampVisualRate(spin * realDaysPerSecond);
        }
        // ✨ 比例模式：artistic（默认，压缩后好看）/ distance（真实距离）/ size（真实大小）/ true（真实距离+真实大小）
        // 真实距离：1 天文单位 = AU_SCENE 个场景单位，海王星约在 1200 处。
        // 真实大小：行星、矮行星、卫星和太阳按真实半径缩放（小行星和彗星保持原样，否则完全看不见）。
        const AU_SCENE = 40;
        const KM_PER_AU = 149597870.7;
        const SUN_RADIUS_KM = 695700;
        const SCALE_MODE_STORAGE_KEY = 'mzu-scale-mode';
        let scaleMode = 'artistic';
        const isRealDistance = () => scaleMode === 'distance' || scaleMode === 'true';
        const isRealSize = () => scaleMode === 'size' || scaleMode === 'true';
        const planetMarkers = [];
        let kuiperBeltObject = null;
        let sunPrimaryFlareElement = null;

        // 每公里对应多少场景单位：真实距离下与天文单位一致；否则以太阳视觉半径为基准
        const kmToScene = () => isRealDistance() ? AU_SCENE / KM_PER_AU : sunRadiusVisual / SUN_RADIUS_KM;

        function applyScaleMode() {
            const realDistance = isRealDistance();
            const realSize = isRealSize();
            const k = kmToScene();
            celestialObjects.forEach(obj => {
                if (obj.baseOrbitRadius === undefined) obj.baseOrbitRadius = obj.orbitRadius;
                const data = (obj.mesh && obj.mesh.userData) || {};
                let orbit = obj.baseOrbitRadius;
                if (obj.isMoon) {
                    // 只要开启了真实大小（size 或 true），母星与卫星均已按真实比例缩小，卫星轨道即可按真实半径倍数缩放；
                    // 在 size（行星间距压缩）下做一个温和上限保护，防止极远外圈卫星越过邻近行星轨道
                    if (realSize && data.orbitSemiMajorAxisAU) {
                        const rawMoonOrbit = data.orbitSemiMajorAxisAU * KM_PER_AU * k;
                        orbit = realDistance ? rawMoonOrbit : Math.min(rawMoonOrbit, obj.baseOrbitRadius * 1.4);
                    }
                } else if (realDistance) {
                    const au = data.orbitSemiMajorAxisAU || sceneRadiusToAU(obj.baseOrbitRadius);
                    orbit = au * AU_SCENE;
                }
                if (obj.isComet && obj.trueEccentricity !== undefined) {
                    obj.eccentricity = realDistance ? obj.trueEccentricity : obj.visualEccentricity;
                }
                obj.orbitRadius = orbit;
                const orbitFactor = obj.baseOrbitRadius > 0 ? orbit / obj.baseOrbitRadius : 1;
                if (obj.orbitLine) {
                    obj.orbitLine.scale.set(orbitFactor, orbitFactor, 1);
                }
                if (obj.isAsteroid && obj.baseY !== undefined && obj.pivot) {
                    obj.pivot.position.y = obj.baseY * orbitFactor;
                    if (!obj.pivot.matrixAutoUpdate) {
                        obj.pivot.updateMatrix();
                        obj.pivot.updateMatrixWorld();
                    }
                }
                const scalable = (obj.isPlanet || obj.isMoon) && obj.mesh && obj.radius;
                if (scalable) {
                    if (!obj.baseMeshScale) obj.baseMeshScale = obj.mesh.scale.clone();
                    const realRadius = data.radiusMetric ? data.radiusMetric * k : obj.radius;
                    const scaleFactor = realSize ? realRadius / obj.radius : 1;
                    obj.mesh.scale.copy(obj.baseMeshScale).multiplyScalar(scaleFactor);
                    if (obj.ringMesh) obj.ringMesh.scale.setScalar(scaleFactor);
                }
                updateOrbitalPosition(obj);
            });
            // 仅"真实距离（天体放大）"模式下把太阳从 8 收束到 4.2，避免日冕淹没水星近日点（12.3）；真实大小模式下严格按真实物理半径缩放
            const sunScale = realSize ? (SUN_RADIUS_KM * k) / sunRadiusVisual : (realDistance ? 0.52 : 1);
            if (sun) sun.scale.setScalar(sunScale);
            if (sunPrimaryFlareElement) {
                sunPrimaryFlareElement.size = realSize ? 130 : (realDistance ? 380 : 700);
            }
            if (kuiperBeltObject) {
                // 创建时柯伊伯带半径 160..240（中心 200）对应真实主柯伊伯带 32..48 AU（中心 40 AU）
                const factor = realDistance ? (40 * AU_SCENE) / 200 : 1;
                kuiperBeltObject.scale.setScalar(factor);
            }
            controls.maxDistance = realDistance ? 6500 : 1500;
            planetMarkers.forEach(marker => { marker.visible = scaleMode !== 'artistic'; });
            // Scale changes can alter which mesh is in front of the Sun even
            // though the scene child count stays the same. Force the cached
            // occluder list to be reconsidered on the next frame.
            _sunOcclusionSceneSize = -1;
        }

        // 当前在世界坐标里的真实半径（考虑缩放）；精灵标记会先换成它对应的行星
        const _worldRadiusScale = new THREE.Vector3();
        function getWorldRadius(object, fallback) {
            const geometry = object && object.geometry;
            if (geometry) {
                if (!geometry.boundingSphere) geometry.computeBoundingSphere();
                object.getWorldScale(_worldRadiusScale);
                return geometry.boundingSphere.radius * _worldRadiusScale.x;
            }
            return fallback || 1;
        }

        // 比例下拉框：切换后重新摆放所有天体；正在追踪某个天体就重新飞过去，否则退到能看全太阳系的位置
        function initializeScaleControl() {
            const select = document.getElementById('scale-select');
            const status = document.getElementById('scale-status');
            if (!select) return;
            const descriptionsEn = {
                artistic: 'Compressed for viewing',
                distance: 'True distances · sizes enlarged',
                size: 'True sizes · distances compressed',
                true: 'True scale · planets are tiny dots'
            };
            const descriptionsZh = {
                artistic: '视觉压缩比例',
                distance: '真实距离 · 天体放大',
                size: '真实大小 · 距离压缩',
                true: '完全真实比例'
            };
            const updateStatusText = () => {
                const table = window.UI_LANG === 'zh' ? descriptionsZh : descriptionsEn;
                status.textContent = table[scaleMode] || table.artistic;
            };
            refreshScaleLocale = updateStatusText;
            const apply = (value, reframe) => {
                scaleMode = descriptionsEn[value] ? value : 'artistic';
                updateStatusText();
                applyScaleMode();
                if (!reframe) return;
                if (trackedObject && trackedObject.userData && trackedObject.userData.displayName) {
                    flyCameraToObject(trackedObject, trackedObject.userData);
                    return;
                }
                flyToOverview();
            };
            let saved = null;
            try { saved = localStorage.getItem(SCALE_MODE_STORAGE_KEY); } catch (error) { saved = null; }
            if (saved && descriptionsEn[saved]) select.value = saved;
            apply(select.value, select.value !== 'artistic');
            select.addEventListener('change', () => {
                apply(select.value, true);
                try { localStorage.setItem(SCALE_MODE_STORAGE_KEY, select.value); } catch (error) { /* 无痕模式下不保存 */ }
            });
        }

        let animationFrameId = null;
        let lastBackdropFrame = -Infinity;
        let starTwinkleUniforms = null;
        let softDotTexture = null;
        // ✨ Phase 3.x：保存当前活跃的相机 tween 引用，新点击时主动清除，避免新旧 tween 争夺 camera.position
        let activeCameraTweens = [];

        // --- 真实贴图配置表（来自 Solar System Scope，CC-BY 4.0）---
        // Both planets and moons use progressive maps. Originals are for close views.
        const REAL_TEXTURES = {
            'Mercury': 'textures/2k_mercury.jpg',
            'Venus':   'textures/2k_venus_atmosphere.jpg',
            'Earth':   'textures/2k_earth_daymap.jpg',
            'Mars':    'textures/2k_mars.jpg',
            'Jupiter': 'textures/2k_jupiter.jpg',
            'Saturn':  'textures/2k_saturn.jpg',
            'Uranus':  'textures/2k_uranus.jpg',
            'Neptune': 'textures/2k_neptune.jpg',
            'Moon':    'textures/2k_moon.webp',
            // ✨ Phase 3.x：SSS 提供的 4 颗矮行星 fictional（含程序化填补空白）2K 贴图
            'Ceres':    'textures/2k_ceres_fictional.webp',
            'Eris':     'textures/2k_eris_fictional.webp',
            'Haumea':   'textures/2k_haumea_fictional.jpg',
            'Makemake': 'textures/2k_makemake_fictional.webp',
            // ✨ 卫星贴图（来自 stevealbers.net，基于 NASA Voyager/Galileo/Cassini/Juno 公开域素材）
            // 木星卫星：
            'Io':       'textures/moon_io.webp',
            'Europa':   'textures/moon_europa.webp',
            'Ganymede': 'textures/moon_ganymede.jpg',
            'Callisto': 'textures/moon_callisto.jpg',
            // 土星卫星：
            'Mimas':    'textures/moon_mimas.webp',
            'Titan':    'textures/moon_titan.jpg',
            'Rhea':     'textures/moon_rhea.webp',
            'Enceladus': 'textures/moon_enceladus.jpg',
            'Tethys':   'textures/moon_tethys.jpg',
            'Dione':    'textures/moon_dione.jpg',
            'Iapetus':  'textures/moon_iapetus.jpg',
            // 天王星卫星：
            'Miranda':  'textures/moon_miranda.jpg',
            'Ariel':    'textures/moon_ariel.jpg',
            'Umbriel':  'textures/moon_umbriel.jpg',
            'Titania':  'textures/moon_titania.jpg',
            'Oberon':   'textures/moon_oberon.jpg',
            // 海王星卫星：
            'Triton':   'textures/moon_triton.jpg',
            // 冥卫：
            'Charon':   'textures/moon_charon.jpg',
            // 海卫/冥卫 Nix：Celestia 内容库中由新视野号照片重投影的地图（CC-BY-3.0，作者 Askaniy Anpilogov）
            'Nix':      'textures/moon_nix_celestia.jpg',
            // 冥王星（Steve Albers 基于 New Horizons 数据的地图，8K 缩小为 2K）：
            'Pluto':    'textures/pluto_rgb_cyl_2k.jpg',
            // 火星卫星（来自 Grant Hutchison/Cornell，基于 NASA 公开域素材）：
            'Phobos':   'textures/moon_phobos.jpg',
            'Deimos':   'textures/moon_deimos.jpg'
        };

        // 背景与特殊贴图（不属于行星本体）
        const EXTRA_TEXTURES = {
            saturnRing:  'textures/2k_saturn_ring_alpha.png', // 土星环（含 alpha）
            earthClouds: 'textures/2k_earth_clouds.jpg',      // 地球云层（独立透明球）
            earthNight:  'textures/2k_earth_nightmap.jpg'    // 地球夜晚城市灯光
        };

        // --- Celestial Body Data with Metric and Scene Units ---
        // radius: visual radius relative to Earth=1 for scene display
        // radiusMetric: actual radius in kilometers
        // orbitRadius: visual orbit radius in scene units for display
        // Moon semi-major axes are relative to the parent, not the Sun. Keep the
        // JPL values in km at source: ssd.jpl.nasa.gov/sats/{elem,phys_par}/.
        // e: eccentricity
        // speed: factor for orbital speed in animation (arbitrary)
        // rotationSpeed: factor for self-rotation speed in animation (arbitrary)
        // axialTilt: in radians

        const planetData = [
            { name: 'Mercury', displayName: 'Mercury', type: "Planet", e: 0.2056, color: 0x888888,
                radius: 0.38, radiusMetric: 2439.7, orbitRadius: 16, orbitSemiMajorAxisAU: 0.387098,
                speed: 0.0479, rotationSpeed: 0.005, axialTilt: 0.00052, materialProps: { roughness: 0.9, metalness: 0.1 }, isMercury: true },
            { name: 'Venus', displayName: 'Venus', type: "Planet", e: 0.0067, color: 0xf8e0a0,
                radius: 0.95, radiusMetric: 6051.8, orbitRadius: 22, orbitSemiMajorAxisAU: 0.723332,
                speed: 0.0350, rotationSpeed: 0.002, axialTilt: 3.0959, materialProps: { roughness: 0.8, metalness: 0.15 }, isVenus: true, hasAtmosphere: true, atmosphereColor: 0xffe080, atmosphereScale: 1.015 },
            {
                name: 'Earth', displayName: 'Earth', type: "Planet", e: 0.0167, color: 0x5070bb,
                radius: 1.0, radiusMetric: 6371.0, orbitRadius: 30, orbitSemiMajorAxisAU: 1.000000,
                speed: 0.0298, rotationSpeed: 0.020, axialTilt: 0.4091, materialProps: { roughness: 0.5, metalness: 0.15 }, isEarth: true, hasAtmosphere: true, atmosphereColor: 0x87ceeb, atmosphereScale: 1.012,
                moons: [
                    { name: 'Moon', displayName: 'Moon', type: "Moon", e: 0.0549,
                      radius: 0.27, radiusMetric: 1737.4, orbitRadius: 2.5, orbitSemiMajorAxisAU: 384400 / KM_PER_AU,
                      speed: 0.1022, color: 0xbbbbbb, materialProps: { roughness: 0.9, metalness: 0.05 }, isMoon: true, rotationSpeed: 0.0027 } // Moon's rotation is tidally locked
                ]
            },
            {
                name: 'Mars', displayName: 'Mars', type: "Planet", e: 0.0934, color: 0xdc7633,
                radius: 0.53, radiusMetric: 3389.5, orbitRadius: 38, orbitSemiMajorAxisAU: 1.523680,
                speed: 0.0241, rotationSpeed: 0.018, axialTilt: 0.4396, materialProps: { roughness: 0.85, metalness: 0.15 }, isMars: true,
                 moons: [
                    { name: 'Phobos', displayName: 'Phobos', type: "Moon", e: 0.0151, radius: 0.06, radiusMetric: 11.08, orbitRadius: 0.9, orbitSemiMajorAxisAU: 9375 / KM_PER_AU, speed: 0.47, color: 0x554433, materialProps: { roughness: 0.95, metalness: 0.0 }, rotationSpeed: 0.01 },
                    { name: 'Deimos', displayName: 'Deimos', type: "Moon", e: 0.0002, radius: 0.04, radiusMetric: 6.2, orbitRadius: 1.5, orbitSemiMajorAxisAU: 23457 / KM_PER_AU, speed: 0.23, color: 0x605040, materialProps: { roughness: 0.95, metalness: 0.0 }, rotationSpeed: 0.008 }
                ]
            },
            {
                name: 'Jupiter', displayName: 'Jupiter', type: "Planet", e: 0.0489, color: 0xffd700,
                radius: 4.2, radiusMetric: 69911, orbitRadius: 65, orbitSemiMajorAxisAU: 5.2044,
                speed: 0.0131, rotationSpeed: 0.045, axialTilt: 0.0547, materialProps: { roughness: 0.7, metalness: 0.0 }, isJupiter: true, hasRings: true, ringType: "jupiter",
                moons: [
                    { name: 'Io', displayName: 'Io', type: "Moon", e: 0.0041, radius: 0.45, radiusMetric: 1821.49, orbitRadius: 8.7, orbitSemiMajorAxisAU: 421800 / KM_PER_AU, speed: 0.173, color: 0xfdd835, materialProps: { roughness: 0.7, metalness: 0.1 }, isIo: true, rotationSpeed: 0.015 },
                    { name: 'Europa', displayName: 'Europa', type: "Moon", e: 0.0094, radius: 0.38, radiusMetric: 1560.8, orbitRadius: 10, orbitSemiMajorAxisAU: 671100 / KM_PER_AU, speed: 0.137, color: 0xeeeeee, materialProps: { roughness: 0.6, metalness: 0.05 }, isEuropa: true, rotationSpeed: 0.012 },
                    { name: 'Ganymede', displayName: 'Ganymede', type: "Moon", e: 0.0013, radius: 0.65, radiusMetric: 2631.2, orbitRadius: 14, orbitSemiMajorAxisAU: 1070400 / KM_PER_AU, speed: 0.108, color: 0xa0a0a0, materialProps: { roughness: 0.8, metalness: 0.1 }, isGanymede: true, rotationSpeed: 0.01 },
                    { name: 'Callisto', displayName: 'Callisto', type: "Moon", e: 0.0074, radius: 0.60, radiusMetric: 2410.3, orbitRadius: 19, orbitSemiMajorAxisAU: 1882700 / KM_PER_AU, speed: 0.082, color: 0x606060, materialProps: { roughness: 0.9, metalness: 0.05 }, isCallisto: true, rotationSpeed: 0.009 }
                ]
            },
            {
                name: 'Saturn', displayName: 'Saturn', type: "Planet", e: 0.0565, color: 0xf0e68c,
                radius: 3.8, radiusMetric: 58232, orbitRadius: 95, orbitSemiMajorAxisAU: 9.5826,
                speed: 0.0097, rotationSpeed: 0.040, axialTilt: 0.4660, materialProps: { roughness: 0.75, metalness: 0.05 }, isSaturn: true, hasRings: true, ringType: "saturn",
                moons: [
                    { name: 'Mimas', displayName: 'Mimas', type: "Moon", e: 0.0196, radius: 0.1, radiusMetric: 198.2, orbitRadius: 10.2, orbitSemiMajorAxisAU: 186000 / KM_PER_AU, speed: 0.07, color: 0xbbbbbb, materialProps: { roughness: 0.85, metalness: 0.05 }, isMimas: true, rotationSpeed: 0.008 },
                    { name: 'Titan', displayName: 'Titan', type: "Moon", e: 0.0288, radius: 0.7, radiusMetric: 2574.76, orbitRadius: 15.1, orbitSemiMajorAxisAU: 1221900 / KM_PER_AU, speed: 0.017, color: 0xffa500, materialProps: { roughness: 0.6, metalness: 0.1 }, isTitan: true, hasAtmosphere: true, atmosphereColor:0xffc04d, atmosphereScale: 1.05, rotationSpeed: 0.003 },
                    { name: 'Rhea', displayName: 'Rhea', type: "Moon", e: 0.001, radius: 0.25, radiusMetric: 763.5, orbitRadius: 13.5, orbitSemiMajorAxisAU: 527200 / KM_PER_AU, speed: 0.032, color: 0xb0b0b0, materialProps: { roughness: 0.8, metalness: 0.05 }, isRhea: true, rotationSpeed: 0.005 },
                    { name: 'Enceladus', displayName: 'Enceladus', type: "Moon", e: 0.0047, radius: 0.11, radiusMetric: 252.1, orbitRadius: 10.9, orbitSemiMajorAxisAU: 238400 / KM_PER_AU, speed: 0.058, color: 0xe8f0f5, materialProps: { roughness: 0.6, metalness: 0.05 }, rotationSpeed: 0.007 },
                    { name: 'Tethys', displayName: 'Tethys', type: "Moon", e: 0.0001, radius: 0.18, radiusMetric: 531.1, orbitRadius: 11.65, orbitSemiMajorAxisAU: 295000 / KM_PER_AU, speed: 0.049, color: 0xd0d0d0, materialProps: { roughness: 0.8, metalness: 0.05 }, rotationSpeed: 0.006 },
                    { name: 'Dione', displayName: 'Dione', type: "Moon", e: 0.0022, radius: 0.19, radiusMetric: 561.4, orbitRadius: 12.45, orbitSemiMajorAxisAU: 377700 / KM_PER_AU, speed: 0.041, color: 0xc8c8c8, materialProps: { roughness: 0.8, metalness: 0.05 }, rotationSpeed: 0.005 },
                    { name: 'Iapetus', displayName: 'Iapetus', type: "Moon", e: 0.0283, radius: 0.23, radiusMetric: 734.3, orbitRadius: 18.5, orbitSemiMajorAxisAU: 3561700 / KM_PER_AU, speed: 0.0076, color: 0x7a6e60, materialProps: { roughness: 0.85, metalness: 0.05 }, rotationSpeed: 0.002 },
                ]
            },
            { name: 'Uranus', displayName: 'Uranus', type: "Planet", e: 0.0457, color: 0xafdde9,
                radius: 2.2, radiusMetric: 25362, orbitRadius: 125, orbitSemiMajorAxisAU: 19.2184,
                speed: 0.0068, rotationSpeed: 0.025, axialTilt: 1.709, materialProps: { roughness: 0.7, metalness: 0.1 }, isUranus: true, hasRings: true, ringType: "uranus",
                moons: [
                    { name: 'Miranda', displayName: 'Miranda', type: "Moon", e: 0.0013, radius: 0.09, radiusMetric: 235.8, orbitRadius: 5.05, orbitSemiMajorAxisAU: 129846 / KM_PER_AU, speed: 0.085, color: 0x9fb3cc, materialProps: { roughness: 0.8, metalness: 0.05 }, isMiranda: true, rotationSpeed: 0.008 },
                    { name: 'Ariel', displayName: 'Ariel', type: "Moon", e: 0.0012, radius: 0.12, radiusMetric: 578.9, orbitRadius: 5.8, orbitSemiMajorAxisAU: 190929 / KM_PER_AU, speed: 0.062, color: 0xafc3dc, materialProps: { roughness: 0.75, metalness: 0.08 }, isAriel: true, rotationSpeed: 0.006 },
                    { name: 'Umbriel', displayName: 'Umbriel', type: "Moon", e: 0.0039, radius: 0.11, radiusMetric: 584.7, orbitRadius: 6.5, orbitSemiMajorAxisAU: 265986 / KM_PER_AU, speed: 0.048, color: 0x7f8fa0, materialProps: { roughness: 0.85, metalness: 0.06 }, isUmbriel: true, rotationSpeed: 0.005 },
                    { name: 'Titania', displayName: 'Titania', type: "Moon", e: 0.0011, radius: 0.16, radiusMetric: 788.9, orbitRadius: 7.4, orbitSemiMajorAxisAU: 436298 / KM_PER_AU, speed: 0.035, color: 0xbfd3e0, materialProps: { roughness: 0.7, metalness: 0.1 }, isTitania: true, rotationSpeed: 0.004 },
                    { name: 'Oberon', displayName: 'Oberon', type: "Moon", e: 0.0014, radius: 0.15, radiusMetric: 761.4, orbitRadius: 8.5, orbitSemiMajorAxisAU: 583511 / KM_PER_AU, speed: 0.028, color: 0x8fa0b0, materialProps: { roughness: 0.8, metalness: 0.07 }, isOberon: true, rotationSpeed: 0.003 }
                ]
            },
            { name: 'Neptune', displayName: 'Neptune', type: "Planet", e: 0.0113, color: 0x3b5998,
                radius: 2.1, radiusMetric: 24622, orbitRadius: 150, orbitSemiMajorAxisAU: 30.110,
                speed: 0.0054, rotationSpeed: 0.026, axialTilt: 0.4945, materialProps: { roughness: 0.65, metalness: 0.1 }, isNeptune: true, hasRings: true, ringType: "neptune",
                moons: [
                    { name: 'Triton', displayName: 'Triton', type: "Moon", e: 0.000016, radius: 0.21, radiusMetric: 1352.6, orbitRadius: 6.2, orbitSemiMajorAxisAU: 354800 / KM_PER_AU, speed: -0.025, color: 0xb8c6db, materialProps: { roughness: 0.6, metalness: 0.15 }, isTriton: true, hasAtmosphere: true, atmosphereColor: 0xc8d6e8, atmosphereScale: 1.02, rotationSpeed: -0.008 },
                    { name: 'Nereid', displayName: 'Nereid', type: "Moon", e: 0.7512, radius: 0.08, radiusMetric: 170, orbitRadius: 28, orbitSemiMajorAxisAU: 5513900 / KM_PER_AU, speed: 0.003, color: 0x8a9bb0, materialProps: { roughness: 0.9, metalness: 0.05 }, isNereid: true, isTinyMoon: true, rotationSpeed: 0.002 }
                ]
            },
            // Dwarf Planet System
            { name: 'Pluto', displayName: 'Pluto', type: "Dwarf Planet", e: 0.2488, color: 0x8b7d6b,
                radius: 0.19, radiusMetric: 1188.3, orbitRadius: 260, orbitSemiMajorAxisAU: 39.482,
                speed: 0.0047, rotationSpeed: 0.015, axialTilt: 2.1386, materialProps: { roughness: 0.85, metalness: 0.05 }, isPluto: true,
                moons: [
                    { name: 'Charon', displayName: 'Charon', type: "Moon", e: 0.0002, radius: 0.09, radiusMetric: 606, orbitRadius: 1.0, orbitSemiMajorAxisAU: 19600 / KM_PER_AU, speed: 0.112, color: 0x8b7d6b, materialProps: { roughness: 0.85, metalness: 0.05 }, isCharon: true, rotationSpeed: 0.015 },
                    { name: 'Styx', displayName: 'Styx', type: "Moon", e: 0.025, radius: 0.02, radiusMetric: 5.2, orbitRadius: 1.8, orbitSemiMajorAxisAU: 43200 / KM_PER_AU, speed: 0.085, color: 0x6b5d4b, materialProps: { roughness: 0.9, metalness: 0.0 }, isTinyMoon: true, rotationSpeed: 0.01 },
                    { name: 'Nix', displayName: 'Nix', type: "Moon", e: 0.015, radius: 0.025, radiusMetric: 18, orbitRadius: 2.2, orbitSemiMajorAxisAU: 49300 / KM_PER_AU, speed: 0.072, color: 0x7b6d5b, materialProps: { roughness: 0.9, metalness: 0.0 }, isTinyMoon: true, shapeModel: 'nix', rotationSpeed: 0.01 },
                    { name: 'Kerberos', displayName: 'Kerberos', type: "Moon", e: 0.01, radius: 0.015, radiusMetric: 6, orbitRadius: 2.6, orbitSemiMajorAxisAU: 58300 / KM_PER_AU, speed: 0.062, color: 0x5b4d3b, materialProps: { roughness: 0.9, metalness: 0.0 }, isTinyMoon: true, rotationSpeed: 0.01 },
                    { name: 'Hydra', displayName: 'Hydra', type: "Moon", e: 0.009, radius: 0.03, radiusMetric: 18.5, orbitRadius: 3.0, orbitSemiMajorAxisAU: 65200 / KM_PER_AU, speed: 0.055, color: 0x7b6d5b, materialProps: { roughness: 0.9, metalness: 0.0 }, isTinyMoon: true, shapeModel: 'hydra', rotationSpeed: 0.01 }
                ]
            },
            { name: 'Ceres', displayName: 'Ceres', type: "Dwarf Planet", e: 0.0760, color: 0x8b7355,
                radius: 0.15, radiusMetric: 473.0, orbitRadius: 50, orbitSemiMajorAxisAU: 2.767,
                speed: 0.0178, rotationSpeed: 0.025, axialTilt: 0.070, materialProps: { roughness: 0.8, metalness: 0.1 }, isCeres: true },
            { name: 'Eris', displayName: 'Eris', type: "Dwarf Planet", e: 0.4407, color: 0x7b7b7b,
                radius: 0.18, radiusMetric: 1163.0, orbitRadius: 320, orbitSemiMajorAxisAU: 67.668,
                speed: 0.0034, rotationSpeed: 0.012, axialTilt: 1.5882, materialProps: { roughness: 0.85, metalness: 0.05 }, isEris: true },
            { name: 'Makemake', displayName: 'Makemake', type: "Dwarf Planet", e: 0.1599, color: 0x9b8b7b,
                radius: 0.16, radiusMetric: 715.0, orbitRadius: 280, orbitSemiMajorAxisAU: 45.792,
                speed: 0.0040, rotationSpeed: 0.018, axialTilt: 0.1571, materialProps: { roughness: 0.85, metalness: 0.05 }, isMakemake: true },
            { name: 'Haumea', displayName: 'Haumea', type: "Dwarf Planet", e: 0.1951, color: 0x8b7b6b,
                radius: 0.14, radiusMetric: 797.5, orbitRadius: 270, orbitSemiMajorAxisAU: 43.335,
                speed: 0.0042, rotationSpeed: 0.030, axialTilt: 0.5934, materialProps: { roughness: 0.8, metalness: 0.1 }, isHaumea: true, hasRings: true, ringType: "haumea",
                moons: [
                    // Hi'iaka: triaxial ellipsoid a x b x c = 240 x 180 x 143 km (Ortiz et al., 2025, stellar occultations); visible albedo 0.76, so icy-bright
                    // Ragozzine & Brown (2009), Table 2. Namaka's size is only an estimate.
                    { name: 'Hiaka', displayName: 'Hiaka', type: "Moon", e: 0.0513, radius: 0.02, radiusMetric: 185, orbitRadius: 1.2, orbitSemiMajorAxisAU: 49880 / KM_PER_AU, speed: 0.085, color: 0xd9d3c7, materialProps: { roughness: 0.9, metalness: 0.0 }, ellipsoid: [240, 180, 143], rotationSpeed: 0.01 },
                    { name: 'Namaka', displayName: 'Namaka', type: "Moon", e: 0.249, radius: 0.015, radiusMetric: 75, estimatedRadius: true, orbitRadius: 0.8, orbitSemiMajorAxisAU: 25657 / KM_PER_AU, speed: 0.065, color: 0x6b5b4b, materialProps: { roughness: 0.9, metalness: 0.0 }, rotationSpeed: 0.01 }
                ]
            }
        ];
        const sunRadiusVisual = 8; // Visual radius relative to Earth for scene display
        const sunRadiusMetric = 695700; // km
        const sunDisplayName = 'Sun';
        let sun, sunGlowObject, sunLensflare;

        // A numbered rock must resolve to the same mesh and orbit on another device.
        function beltRandom(seed) {
            return () => {
                seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
                return seed / 4294967296;
            };
        }

    function sampleKuiperBelt(data) {
        const { count, beltInnerRadius, beltOuterRadius, beltHeight } = data;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            const a = beltInnerRadius + Math.random() * (beltOuterRadius - beltInnerRadius);
            const e = Math.random() * 0.25; const M = Math.random() * Math.PI * 2;
            let E_kbo = M; for (let k = 0; k < 5; k++) { E_kbo = M + e * Math.sin(E_kbo); }
            const r_kbo = a * (1 - e * Math.cos(E_kbo));
            const trueAnomaly = 2 * Math.atan2(Math.sqrt(1+e) * Math.sin(E_kbo/2), Math.sqrt(1-e) * Math.cos(E_kbo/2));
            const x = r_kbo * Math.cos(trueAnomaly);
            const z = r_kbo * Math.sin(trueAnomaly);
            const inclination = (Math.random() - 0.5) * 0.35;
            const longitudeOfAscendingNode = Math.random() * Math.PI * 2;
            const cx = Math.cos(inclination), sx = Math.sin(inclination);
            const cy = Math.cos(longitudeOfAscendingNode), sy = Math.sin(longitudeOfAscendingNode);
            const y1 = -z * sx; const z1 = z * cx; const x1 = x;
            const x2 = x1 * cy + z1 * sy; const z2 = -x1 * sy + z1 * cy;
            const y2 = y1 + (Math.random() - 0.5) * beltHeight * (1 + (Math.random()-0.5)*1.2); 
            positions[i * 3] = x2; positions[i * 3 + 1] = y2; positions[i * 3 + 2] = z2;
        }
        return positions;
    }

        const workerCode = `
${sampleKuiperBelt.toString()}
self.onmessage = function(e) {
    if (e.data.type !== 'GENERATE_KUIPER_BELT') return;
    const positions = sampleKuiperBelt(e.data.data);
    self.postMessage({ type: 'KUIPER_BELT_DATA', positions }, [positions.buffer]);
};
`;

        let sceneStopped = false;
        let confirmRestoredFrame, renderFailure;
        function pauseExplorer() {
            sceneStopped = true;
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
            solarRuntime?.pause();
        }
        async function yieldThread() {
            await new Promise(resolve => setTimeout(resolve, 0));
            if (sceneStopped) throw new Error('WebGL context lost during startup');
        }
        function updateProgress(text, pct) {
            const screen = document.getElementById('loading-screen');
            if (!screen || screen.hidden || screen.classList.contains('failed')) return;
            const textEl = document.getElementById('loading-text');
            const barEl = document.getElementById('loading-progress-bar');
            if (textEl) textEl.innerText = SiteLanguage.t(text);
            if (barEl) barEl.style.width = Math.max(0, Math.min(100, pct)) + '%';
        }

        const skyRadius = 9500;
        const faintCount = Math.round(renderProfile.stars * 2.5);
        function createExplorerRenderer() {
            // r128 probes default attributes on failure, then throws even if
            // that probe worked. Keep the first usable context on one canvas.
            const canvas = document.createElement('canvas');
            canvas.style.display = 'block';
            const preferred = {
                alpha: false, depth: true, stencil: true, antialias: !lowDetailMode,
                powerPreference: lowDetailMode ? 'low-power' : 'high-performance'
            };
            for (const attributes of [preferred, {alpha:false, antialias:false}, undefined]) {
                for (const type of ['webgl2', 'webgl', 'experimental-webgl']) {
                    const context = canvas.getContext(type, attributes);
                    if (!context) continue;
                    if (attributes !== preferred) window.SOLAR_QUALITY.compatibleContext = true;
                    return new THREE.WebGLRenderer({ canvas, context, ...context.getContextAttributes() });
                }
            }
            throw new Error('WebGL context unavailable');
        }

        async function init(recovery, starter) {
            updateProgress(isZh() ? '正在初始化场景…' : 'Initializing environment…', 5);
            // Overlap network, star sampling and WebGL initialization. Only
            // the overview maps used by every scene are requested here.
            const catalog = retrySmallAsset(() => SkyGalaxy.loadCatalog());
            const faintStars = SkyGalaxy.prepareFaintStars(faintCount, skyRadius);
            startOverviewMaps(starter, catalog);
            await yieldThread();

            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 12000);
            camera.position.set(0, 130, 182);
            frameExplorerView();

            renderer = createExplorerRenderer();
            // Install before the first upload. A lost context can otherwise
            // be reported as ready while the first frame is still pending.
            function lost() {
                if (sceneStopped) return;
                pauseExplorer();
                confirmRestoredFrame = null;
                recovery.lost();
            }
            renderer.domElement.addEventListener('webglcontextlost', event => {
                event.preventDefault();
                lost();
            });
            // Three has already recreated its internal WebGL state. CPU-side
            // objects, textures, listeners and the camera survive in place.
            renderer.domElement.addEventListener('webglcontextrestored', () => {
                if (!sceneStopped || renderer.getContext().isContextLost() || !recovery.contextBack()) return;
                try {
                    skyGalaxyObject.userData.restoreBand?.();
                    confirmRestoredFrame = recovery.presented;
                    sceneStopped = false;
                    resumeCoveredScene();
                } catch (error) {
                    recovery.fail('render');
                }
            });
            renderFailure = error => {
                if (renderer.getContext().isContextLost()) return lost();
                console.error('Solar frame failed:', error);
                pauseExplorer();
                recovery.fail('render');
            };
            // Set the ratio while the buffer is still tiny, avoiding a full
            // intermediate allocation on high-density screens.
            applyRendererPixelRatio();
            renderer.setSize(window.innerWidth, window.innerHeight);
            // Also cover devices without instancing.
            scene.onBeforeRender = (r, _scene, view) =>
                updateSurfaceLevels(view, r.domElement.height * view.projectionMatrix.elements[5]);
            renderer.outputEncoding = THREE.sRGBEncoding; // 让画面颜色真实不偏暗（修复程序化纹理偏灰问题）

            // 阴影改为着色器里的解析式日食阴影（addEclipseShadows），不再使用锯齿明显、
            // 且每帧要额外渲染 6 次场景的点光源立方体阴影贴图
            renderer.shadowMap.enabled = false;

            document.body.appendChild(renderer.domElement);

            controls = new THREE.OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.05;
            controls.minDistance = 20;
            controls.maxDistance = 1500;
            renderer.domElement.addEventListener('wheel', zoomEarth, {capture:true, passive:false});
            renderer.domElement.addEventListener('wheel', outwardWheel, {capture:true, passive:false});
            renderer.domElement.addEventListener('wheel', restoreOrbitSpeed);

            updateProgress(isZh() ? '正在点亮太阳…' : 'Igniting Sun…', 10);
            await yieldThread();
            sun = createSun();
            if (!sun) throw new Error('Sun initialization failed');
            scene.add(sun);

            sunGlowObject = sun.getObjectByName("sunGlowSprite");
            sunLensflare = sun.getObjectByName("sunLensflareSystem");

            if (!sunGlowObject) console.warn('[DEBUG] sunGlowObject not found on sun.');
            if (!sunLensflare) console.warn('[DEBUG] sunLensflare not found on sun.');

            // 夜面只有环境光。0.08 时背光的火星会暗成一颗看不出纹理的黑球；
            // 略抬到 0.14，夜面仍明显暗于昼面，但表面颜色还留得住。地球夜灯是自发光，不受这点环境光盖掉。
            const ambientLight = new THREE.AmbientLight(0xffffff, 0.085);
            scene.add(ambientLight);

            const totalPlanets = planetData.length;
            for (let i = 0; i < totalPlanets; i++) {
                const data = planetData[i];
                const name = isZh() && window.SkyCatalog?.getSolarZh(data.name) || data.displayName;
                updateProgress(isZh() ? `正在生成${name}…` : `Generating ${name}…`, 10 + (i / totalPlanets) * 40);
                await yieldThread();
                createPlanet(data);
            }

            updateProgress(isZh() ? '正在生成小行星带…' : 'Generating asteroid belt…', 50);
            await yieldThread();
            await createAsteroidBeltAsync();

            // Detailed Bennu and Itokawa models are optional. Keep them out of
            // the normal startup path. A shared link that focuses one of them
            // still loads the requested model before the first camera move.
            const requestedFeaturedAsteroid = findFeaturedAsteroid(pageParameters.get('focus'));
            if (requestedFeaturedAsteroid) {
                updateProgress(isZh() ? '正在加载小行星模型…' : 'Loading asteroid models…', 68);
                await yieldThread();
                await ensureFeaturedAsteroid(requestedFeaturedAsteroid.name);
            }

            updateProgress(isZh() ? '正在生成柯伊伯带…' : 'Generating Kuiper belt…', 70);
            await yieldThread();
            createKuiperBelt();

            updateProgress(isZh() ? '正在生成银河…' : 'Generating Milky Way…', 80);
            await yieldThread();
            createStarfield(faintStars, catalog);

            updateProgress(isZh() ? '正在生成彗星…' : 'Creating comets…', 90);
            await yieldThread();
            // --- Create Comets with Metric Data ---
            // 真实彗星大部分时间都在寒冷的外太阳系休眠（无彗尾），只有进入内太阳系水冰升华线（< ~3.5 AU）才长出彗发与双尾。
            // 这里让三颗彗星初始处在不同轨道阶段：哈雷型刚过近日点展现柔和双尾，另外两颗在外太阳系安静巡航。
            createComet({
                name: "HalleyTypeComet", displayName: "Halley-type Comet", type: "Comet",
                orbitRadius: 112, visualEccentricity: 0.80, orbitSemiMajorAxisAU: 17.834, e: 0.9671,
                coreRadius: 0.12, coreRadiusMetric: 5.5,
                speed: 0.0016, rotationSpeed: 0.005, coreColor: 0x4b4740, coreEmissive: 0x080706, coreEmissiveIntensity: 0.04,
                ionColor: 0x78c4ff, dustColor: 0xfbe9cf, coreShape: "elongated",
                initialOrbitRotationX: 0.48, initialOrbitRotationY: 0.85, initialMeanAnomaly: 0.06, maxTailLength: 13
            });

            createComet({
                name: "LongPeriodExampleComet", displayName: "Long-period Comet (LP-1)", type: "Comet",
                orbitRadius: 240, visualEccentricity: 0.89, orbitSemiMajorAxisAU: 85, e: 0.965,
                coreRadius: 0.24, coreRadiusMetric: 10,
                speed: 0.00055, rotationSpeed: 0.003, coreColor: 0x3f3b34, coreEmissive: 0x070605, coreEmissiveIntensity: 0.04,
                ionColor: 0x82d2ff, dustColor: 0xfff0d8, coreShape: "bilobed",
                initialOrbitRotationX: 0.95, initialOrbitRotationY: 3.6, initialMeanAnomaly: 3.2, maxTailLength: 16
            });

            createComet({
                name: "ShortPeriodExampleComet", displayName: "Short-period Comet (SP-1)", type: "Comet",
                orbitRadius: 50, visualEccentricity: 0.34, orbitSemiMajorAxisAU: 3.46, e: 0.641,
                coreRadius: 0.15, coreRadiusMetric: 2,
                speed: 0.0042, rotationSpeed: 0.007, coreColor: 0x5a5044, coreEmissive: 0x090705, coreEmissiveIntensity: 0.04,
                ionColor: 0x7cc0f5, dustColor: 0xf4dfc4, coreShape: "irregular",
                initialOrbitRotationX: -0.22, initialOrbitRotationY: 2.1, initialMeanAnomaly: 2.4, maxTailLength: 9
            });

            updateProgress(isZh() ? '正在准备视角…' : 'Preparing the view…', 95);
            await yieldThread();

            // The sky and the comets can be built while the worker finishes.
            await skyGalaxyObject.userData.faintReady;
            wakeScene();
            for (const type of ['pointerdown', 'pointerup', 'wheel', 'keydown', 'resize']) {
                window.addEventListener(type, wakeScene, {passive:true, capture:true});
            }
            document.getElementById('deep-sky')?.addEventListener('close', resumeCoveredScene);
            window.addEventListener('resize', onWindowResize, false);
            window.addEventListener('pointerdown', onPointerDown, false);
            window.addEventListener('pointermove', onPointerMove, { passive: true });
            window.addEventListener('pointerup', onPointerUp, false);
            document.addEventListener('visibilitychange', () => {
                // Browsers may discard a pending rAF while a tab is hidden.
                // Clear its handle so the first pointer move after resume can
                // schedule a fresh hover lookup.
                if (document.hidden && hoverPointerFrame) {
                    cancelAnimationFrame(hoverPointerFrame);
                    hoverPointerFrame = 0;
                    hoverPointerTarget = null;
                }
            }, { passive: true });
            controls.addEventListener('start', () => { isOrbitDragging = true; });
            controls.addEventListener('end', () => { isOrbitDragging = false; });
            // Offer a deliberate continuation at the OrbitControls limit.
            // Camera tweens and the initial overview must never trigger it.
            let atEdge = false;
            controls.addEventListener('change', () => {
                if (!isOrbitDragging && !atEdge) return;
                const limit = controls.maxDistance * (atEdge ? .92 : .998);
                const show = camera.position.distanceToSquared(controls.target) >= limit * limit;
                if (show === atEdge) return;
                atEdge = show;
                document.body.classList.toggle('at-scale-edge', show);
                showWheelHint(show);
            });

            window.SolarTimeline?.setup();
            const focusName = pageParameters.get('focus');
            if (focusName || window.INITIAL_PLANET) {
                // Place bodies before the first animation frame. Explicit links take
                // priority over the planet page's default, without a synthetic click.
                celestialObjects.forEach(updateOrbitalPosition);
                const handled = focusName && focusCelestialObject(focusName, { duration: 1500, source: 'url-focus' });
                if (!handled && window.INITIAL_PLANET) {
                    focusCelestialObject(window.INITIAL_PLANET, { duration: 2000, source: 'initial-page-focus' });
                }
            }

            // 各向异性过滤：斜着看行星边缘和土星环时贴图不再糊成一片（低画质时不开）
            if (!lowDetailMode) {
                const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
                scene.traverse(object => {
                    const material = object.material;
                    if (material && material.map && material.map.anisotropy < maxAnisotropy) {
                        material.map.anisotropy = maxAnisotropy;
                        material.map.needsUpdate = !!material.map.image;
                    }
                });
            }
            console.log("太阳系模拟初始化完成 (动态小行星带, 增强柯伊伯带, 精确数据字段, 矮行星系统)。");
            updateProgress(isZh() ? '准备就绪' : 'Ready', 100);
        }

        function createProceduralTexture(width, height, drawFunction) { /* ... NO CHANGE ... */
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d');
            drawFunction(context, width, height);
            const texture = new THREE.CanvasTexture(canvas);
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.encoding = THREE.sRGBEncoding; // Canvas 画出来的像素本身就是 sRGB 颜色，要显式告诉 Three.js
            texture.needsUpdate = true;
            return texture;
        }

        const const_shader_noise_functions = ` /* ... NO CHANGE ... */
            vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
            vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
            vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
            float snoise(vec3 v) {
                const vec2 C = vec2(1.0/6.0, 1.0/3.0) ;
                const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
                vec3 i  = floor(v + dot(v, C.yyy) );
                vec3 x0 =   v - i + dot(i, C.xxx) ;
                vec3 g = step(x0.yzx, x0.xyz);
                vec3 l = 1.0 - g;
                vec3 i1 = min( g.xyz, l.zxy );
                vec3 i2 = max( g.xyz, l.zxy );
                vec3 x1 = x0 - i1 + C.xxx;
                vec3 x2 = x0 - i2 + C.yyy;
                vec3 x3 = x0 - D.yyy;
                i = mod289(i);
                vec4 p = permute( permute( permute(
                            i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                        + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
                        + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
                float n_ = 0.142857142857;
                vec3  ns = n_ * D.wyz - D.xzx;
                vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
                vec4 x_ = floor(j * ns.z);
                vec4 y_ = floor(j - 7.0 * x_ );
                vec4 x = x_ *ns.x + ns.yyyy;
                vec4 y = y_ *ns.x + ns.yyyy;
                vec4 h = 1.0 - abs(x) - abs(y);
                vec4 b0 = vec4( x.xy, y.xy );
                vec4 b1 = vec4( x.zw, y.zw );
                vec4 s0 = floor(b0)*2.0 + 1.0;
                vec4 s1 = floor(b1)*2.0 + 1.0;
                vec4 sh = -step(h, vec4(0.0));
                vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
                vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
                vec3 p0 = vec3(a0.xy,h.x);
                vec3 p1 = vec3(a0.zw,h.y);
                vec3 p2 = vec3(a1.xy,h.z);
                vec3 p3 = vec3(a1.zw,h.w);
                vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
                p0 *= norm.x;
                p1 *= norm.y;
                p2 *= norm.z;
                p3 *= norm.w;
                vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
                m = m * m;
                return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
            }
            float fbm(vec3 p) {
                float value = 0.0;
                float amplitude = 0.5;
                for (int i = 0; i < 6; i++) {
                    value += amplitude * snoise(p);
                    p *= 2.0;
                    amplitude *= 0.5;
                }
                return value;
            }
        `;

        // ✨ 解析式日食阴影（替代锯齿严重的点光源阴影贴图）
        // 太阳在世界原点。对每个像素，沿"指向太阳"的射线检查是否被某个球体（行星/卫星）挡住：
        // 射线到球心的最近距离 < 球半径 → 在阴影里；边缘按太阳视大小做平滑半影，所以永远没有锯齿。
        // A displayed radius or orbit may be magnified by orders of magnitude.
        // Derive solar irradiance from AU, then compensate the display exposure
        // in close-ups. Moons and their planet share one exposure.
        const lightSystems = [];
        function createSystemLight(mesh) {
            const light = { mesh, solarFlux: 1, display: { value: 1 } };
            if (mesh.userData.isSaturn) {
                light.shadow = {
                    ringCenter: { value: new THREE.Vector3() },
                    ringAxis: { value: new THREE.Vector3() },
                    ringRange: { value: new THREE.Vector2() },
                    ringMask: { value: null },
                    // Use the physical angular size of the Sun for Saturn's
                    // ring penumbra. Artistic mode enlarges the displayed
                    // Sun and must not enlarge this shadow with it.
                    ringSunAngularRadius: { value: 0 }
                };
            }
            lightSystems.push(light);
            return light;
        }

        const lightCameraOffset = new THREE.Vector3();
        function updateSystemLights() {
            for (const system of lightSystems) {
                const { mesh, shadow } = system;
                const data = mesh.userData;
                const position = mesh.parent.parent.position;
                const unitsPerAU = isRealDistance() ? AU_SCENE : data.orbitRadius / data.orbitSemiMajorAxisAU;
                const distanceAU = Math.max(0.01, position.length() / unitsPerAU);
                system.solarFlux = 1 / (distanceAU * distanceAU);
                const radius = data.radius * mesh.scale.x;
                const range = lightCameraOffset.subVectors(camera.position, position).length() / radius;
                const overview = THREE.MathUtils.clamp(0.86 * Math.pow(system.solarFlux, 0.085), 0.38, 1.08);
                system.display.value = THREE.MathUtils.lerp(0.76, overview, THREE.MathUtils.smoothstep(range, 6, 24));
                if (shadow && system.ring) {
                    shadow.ringSunAngularRadius.value =
                        (SUN_RADIUS_KM / KM_PER_AU) / Math.max(distanceAU, 0.01);
                    shadow.ringMask.value = system.ring.material.map;
                    shadow.ringCenter.value.copy(position);
                    shadow.ringAxis.value.copy(sceneNorth).applyQuaternion(mesh.parent.quaternion);
                    const bounds = system.ring.geometry.parameters;
                    shadow.ringRange.value.set(bounds.innerRadius, bounds.outerRadius).multiplyScalar(system.ring.scale.x);
                }
            }
        }

        // Intersect the sunward ray with Saturn's equatorial plane. Reuse the
        // displayed ring's alpha profile, including the Cassini Division.
        const RING_SHADOW_GLSL = `
            uniform sampler2D ringMask;
            uniform vec3 ringAxis, ringCenter;
            uniform vec2 ringRange;
            float ringTransmission(vec3 p) {
                vec3 towardSun = normalize(-p);
                float slope = dot(towardSun, ringAxis);
                // When the ray is almost parallel to the ring plane, the
                // intersection is numerically unstable and the physical
                // shadow is effectively absent from the visible surface.
                if (abs(slope) < 0.001) return 1.0;
                float visibility = smoothstep(0.001, 0.02, abs(slope));
                vec3 localPos = p - ringCenter;
                float alongRay = -dot(localPos, ringAxis) / slope;
                float r = length(localPos + alongRay * towardSun);
                if (alongRay <= 0.0 || r < ringRange.x || r > ringRange.y) return 1.0;
                float u = (r - ringRange.x) / (ringRange.y - ringRange.x);
                // The 2048x125 Saturn map is a radial alpha profile. A
                // three-tap radial average gives the Sun's small physical
                // penumbra without inventing a large blur in artistic scale.
                float penumbra = abs(alongRay) * ringSunAngularRadius /
                    max(abs(slope), 0.02) / max(ringRange.y - ringRange.x, 1e-4);
                penumbra = clamp(penumbra, 0.0, 0.04);
                float centerAlpha = texture2D(ringMask, vec2(clamp(u, 0.0, 1.0), 0.5)).a;
                if (penumbra < 0.0001) return 1.0 - 0.82 * visibility * centerAlpha;
                float leftAlpha = texture2D(ringMask, vec2(clamp(u - penumbra, 0.0, 1.0), 0.5)).a;
                float rightAlpha = texture2D(ringMask, vec2(clamp(u + penumbra, 0.0, 1.0), 0.5)).a;
                float alpha = centerAlpha * 0.5 + (leftAlpha + rightAlpha) * 0.25;
                return 1.0 - 0.82 * visibility * alpha;
            }`;

        const eclipseReceivers = [];
        const ECLIPSE_MAX_OCCLUDERS = 7;
        const ECLIPSE_GLSL = `
            uniform vec4 uOccluders[${ECLIPSE_MAX_OCCLUDERS}];
            uniform float uSunRadius, uSolarLight, ringSunAngularRadius;
            varying vec3 vEclipseWorld;
            float eclipseShadow(vec3 p) {
                vec3 toSun = -p;
                float dSun = length(toSun);
                vec3 dir = toSun / max(dSun, 1e-4);
                float lit = 1.0;
                for (int i = 0; i < ${ECLIPSE_MAX_OCCLUDERS}; i++) {
                    float r = uOccluders[i].w;
                    if (r <= 0.0) continue;
                    vec3 oc = uOccluders[i].xyz - p;
                    float t = dot(oc, dir);
                    if (t <= 0.0 || t >= dSun) continue;
                    float miss = length(oc - dir * t);
                    // Saturn's ring receiver uses the physical solar angle;
                    // all other receivers retain the displayed-Sun fallback
                    // with ringSunAngularRadius == 0.
                    float sourceRadius = ringSunAngularRadius > 0.0
                        ? dSun * ringSunAngularRadius : uSunRadius;
                    float pen = min(sourceRadius * t / dSun, r * 0.6);
                    lit *= mix(0.06, 1.0, smoothstep(r - pen, r + pen, miss));
                }
                return lit;
            }`;
        // 给材质注入日食阴影；occluders 是一个可以后续继续 push 的 Mesh 数组（例如行星的卫星）
        function addEclipseShadows(material, occluders, system, surface = false, saturnRingReceiver = false) {
            const ringShadow = surface && system.shadow;
            const uniforms = {
                uSolarLight: system.display,
                uOccluders: { value: Array.from({ length: ECLIPSE_MAX_OCCLUDERS }, () => new THREE.Vector4()) },
                uSunRadius: { value: 1 },
                ringSunAngularRadius: { value: 0 }
            };
            const previous = material.onBeforeCompile;
            material.onBeforeCompile = (shader, rendererRef) => {
                if (previous) previous(shader, rendererRef);
                Object.assign(shader.uniforms, uniforms);
                if (ringShadow || saturnRingReceiver) {
                    Object.assign(shader.uniforms, system.shadow);
                }
                if (ringShadow) {
                    shader.fragmentShader = RING_SHADOW_GLSL + '\n' + shader.fragmentShader;
                }
                shader.vertexShader = 'varying vec3 vEclipseWorld;\n' + shader.vertexShader.replace(
                    '#include <project_vertex>',
                    '#include <project_vertex>\nvEclipseWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'
                );
                shader.fragmentShader = ECLIPSE_GLSL + '\n' + shader.fragmentShader;
                if (shader.fragmentShader.includes('#include <lights_fragment_end>')) {
                    // 受光材质：只压暗太阳直射光，环境光和地球夜灯不受影响
                    shader.fragmentShader = shader.fragmentShader.replace(
                        '#include <lights_fragment_end>',
                        '#include <lights_fragment_end>\nfloat eclLit = uSolarLight * eclipseShadow(vEclipseWorld)' + (ringShadow ? ' * ringTransmission(vEclipseWorld)' : '') + ';\nreflectedLight.directDiffuse *= eclLit;\nreflectedLight.directSpecular *= eclLit;'
                    );
                } else {
                    // 不受光材质（土星环贴图）：直接压暗颜色
                    shader.fragmentShader = shader.fragmentShader.replace(
                        '#include <fog_fragment>',
                        'gl_FragColor.rgb *= sqrt(uSolarLight) * mix(0.2, 1.0, eclipseShadow(vEclipseWorld));\n#include <fog_fragment>'
                    );
                }
            };
            // 地球材质还有昼夜着色器，缓存键必须区分，否则不同材质会错用同一个编译结果
            const cacheKey = (ringShadow ? 'rings|' : saturnRingReceiver ? 'saturn-ring|' : 'eclipse|') + (previous ? previous.toString() : '');
            material.customProgramCacheKey = () => cacheKey;
            material.needsUpdate = true;
            eclipseReceivers.push({ uniforms, occluders });
        }
        const _eclipseWorldPos = new THREE.Vector3();

        // 每帧：星空与银河背景跟随镜头（相当于无限远）；靠近很小的天体时把近裁剪面调小，
        // 否则真实大小模式下镜头还没贴近行星，行星就被裁掉了；离某颗行星很近时隐藏它的标记
        let starfieldObject = null;
        const _helperTarget = new THREE.Vector3();
        function updateScaleViewHelpers() {
            if (!starfieldObject) starfieldObject = scene.getObjectByName('starfield');
            if (starfieldObject) starfieldObject.position.copy(camera.position);

            const focusDistance = camera.position.distanceTo(controls.target);
            const desiredNear = (isRealSize() || focusDistance < 1) ? THREE.MathUtils.clamp(focusDistance * 0.01, 1e-5, 0.1) : 0.1;
            if (Math.abs(camera.near - desiredNear) / desiredNear > 0.2) {
                camera.near = desiredNear;
                camera.updateProjectionMatrix();
            }

            if (scaleMode === 'artistic') return;
            // 1) 镜头离某颗行星很近时，行星本身已经够大，隐藏它的标记
            // 2) 其余标记按屏幕位置排队：靠近镜头的优先保留，和已保留标记距离太近的隐藏，避免名字互相重叠
            const shown = [];
            const candidates = planetMarkers.filter(marker => marker.userData.focusMesh).map(marker => {
                const target = marker.userData.focusMesh;
                target.getWorldPosition(_helperTarget);
                const radius = getWorldRadius(target, 1);
                const distance = camera.position.distanceTo(_helperTarget);
                return { marker, distance, nearby: distance < radius * 40, screen: _helperTarget.clone().project(camera) };
            }).sort((a, b) => a.distance - b.distance);
            for (const item of candidates) {
                const { marker, screen } = item;
                const inFront = screen.z < 1;
                const x = (screen.x * 0.5 + 0.5) * innerWidth, y = (-screen.y * 0.5 + 0.5) * innerHeight;
                const crowded = shown.some(p => Math.hypot(p.x - x, p.y - y) < 90);
                marker.visible = !item.nearby && inFront && !crowded;
                if (marker.visible) shown.push({ x, y });
            }
        }

        function updateEclipseShadows() {
            updateSystemLights();
            const sunRadius = (sun && sun.geometry && sun.geometry.parameters ? sun.geometry.parameters.radius : 1) * (sun ? sun.scale.x : 1);
            for (const receiver of eclipseReceivers) {
                receiver.uniforms.uSunRadius.value = sunRadius;
                const slots = receiver.uniforms.uOccluders.value;
                for (let i = 0; i < ECLIPSE_MAX_OCCLUDERS; i++) {
                    const mesh = receiver.occluders[i];
                    if (!mesh || !mesh.geometry || !mesh.geometry.parameters) { slots[i].set(0, 0, 0, 0); continue; }
                    // getWorldPosition refreshes matrixWorld. The first column
                    // already contains the same positive X scale used by the shadow.
                    mesh.getWorldPosition(_eclipseWorldPos);
                    const m = mesh.matrixWorld.elements;
                    const scale = Math.sqrt(m[0]*m[0] + m[1]*m[1] + m[2]*m[2]);
                    slots[i].set(_eclipseWorldPos.x, _eclipseWorldPos.y, _eclipseWorldPos.z, mesh.geometry.parameters.radius * scale);
                }
            }
        }

        // 柔和圆点贴图：给 PointsMaterial 用，让粒子（柯伊伯带、彗尾）显示为圆点而不是正方形
        function getSoftDotTexture() {
            if (softDotTexture) return softDotTexture;
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 64;
            const ctx = canvas.getContext('2d');
            const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.35, 'rgba(255,255,255,0.75)');
            gradient.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 64, 64);
            softDotTexture = new THREE.CanvasTexture(canvas);
            return softDotTexture;
        }

        function createSun() { // Added metric data to userData
            const sunGeometry = new THREE.SphereGeometry(sunRadiusVisual, 64, 64); // Use visual radius for geometry
            const sunMaterial = new THREE.ShaderMaterial({ /* ... NO CHANGE ... */
                uniforms: {
                    time: shaderUniforms.time,
                    uFieldCount: { value: 4 },
                    uTurbulenceOctaves: { value: 4 },
                    uExtremeUV: shaderUniforms.extremeUV
                },
                // ✨ 太阳表面：用球面三维坐标采样噪声（没有贴图接缝、两极不挤压），叠加
                // 大尺度对流 + 细密米粒组织 + 偶尔出现的黑子，再做"临边昏暗"（中心亮、边缘暗而偏红）。
                vertexShader: `
                    varying vec3 vSunPos;
                    varying vec3 vSunNormal;
                    varying vec3 vSunView;
                    void main() {
                        vSunPos = normalize(position);
                        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                        vSunNormal = normalize(normalMatrix * normal);
                        vSunView = normalize(-mvPosition.xyz);
                        gl_Position = projectionMatrix * mvPosition;
                    }
                `,
                fragmentShader: `
                    uniform float time;
                    uniform bool uExtremeUV;
                    varying vec3 vSunPos;
                    varying vec3 vSunNormal;
                    varying vec3 vSunView;
                    ${const_shader_noise_functions}
                    // Reuse the simplex code for the four fields instead of
                    // compiling one expanded copy per sample. GLSL ES 1.00
                    // needs a constant loop bound for vector/array indexing.
                    #if __VERSION__ >= 300
                    uniform int uFieldCount, uTurbulenceOctaves;
                    #else
                    const int uTurbulenceOctaves = 4;
                    #endif
                    float noise2(vec3 p) { return snoise(p) * 0.62 + snoise(p * 2.1) * 0.38; }
                    float noise4(vec3 p) {
                        const vec4 scales = vec4(1.0, 2.0, 4.1, 8.3);
                        const vec4 weights = vec4(0.5, 0.27, 0.15, 0.08);
                        float sum = 0.0;
                        for (int i = 0; i < uTurbulenceOctaves; i++) sum += snoise(p * scales[i]) * weights[i];
                        return sum;
                    }

                    void main() {
                        // 风格参照 NASA SDO 卫星 304Å 波段影像：橙红色、纤维状翻滚的色球层，
                        // 明亮的活动区斑块，暗色细丝，边缘一圈更亮的辉光。
                        vec3 p = vSunPos;
                        float t = time;
                        vec3 domains[4];
                        if (uExtremeUV) {
                            // Three warp components and one active-region field.
                            domains[0] = p * 1.7 + vec3(0.0, 0.0, t * 0.020);
                            domains[1] = p * 1.7 + vec3(5.2, 1.3, 2.8 + t * 0.020);
                            domains[2] = p * 1.7 + vec3(2.1, 7.7, 4.4 - t * 0.015);
                            domains[3] = p * 1.25 + vec3(9.0, 2.0, t * 0.004);
                        } else {
                            // Convection and sunspots.
                            domains[0] = normalize(p) * 9.0 + t * 0.003;
                            domains[1] = normalize(p) * 5.0;
                        }
                        vec4 fields = vec4(0.0);
                        #if __VERSION__ >= 300
                        for (int i = 0; i < uFieldCount; i++) {
                            if (!uExtremeUV && i == 2) break;
                            fields[i] = noise2(domains[i]);
                        }
                        #else
                        fields.xy = vec2(noise2(domains[0]), noise2(domains[1]));
                        if (uExtremeUV) fields.zw = vec2(noise2(domains[2]), noise2(domains[3]));
                        #endif
                        if (!uExtremeUV) {
                            // Visible-light illustration. A photospheric disk has
                            // limb darkening. Keep granulation subtle.
                            vec3 n = normalize(p);
                            float mu = clamp(dot(normalize(vSunNormal), normalize(vSunView)), 0.0, 1.0);
                            float convection = fields.x;
                            float grain = snoise(n * 72.0 + convection + t * 0.014);
                            float spots = smoothstep(0.65, 0.85, fields.y + 0.12 * grain);
                            float textureLight = 1.0 + 0.047 * convection + 0.029 * grain - 0.48 * spots;
                            vec3 disk = vec3(1.0, 0.977, 0.924) * textureLight;
                            disk *= sqrt(0.40 + 0.60 * mu);
                            gl_FragColor = vec4(disk, 1.0);
                            return;
                        }
                        // 扭曲噪声（domain warping）：先用一层噪声把坐标"拧"一下，再采样，得到被拉扯、翻卷的流体纹理
                        // （这里用 2–4 层的轻量噪声叠加，完整 6 层 fbm 叠太多次会让部分显卡编译失败）
                        vec3 warp = fields.xyz;
                        float turbulence = noise4(p * 3.2 + warp * 1.8 + vec3(t * 0.03)) * 0.5 + 0.5;
                        // 细密纤维（类似针状体的毛绒质感）：沿扭曲方向拉长的山脊噪声
                        float fibre = 1.0 - abs(snoise(p * 19.0 + warp * 3.5 + vec3(t * 0.05)));
                        fibre = pow(fibre, 4.0);
                        // 活动区：大块明亮区域，内部再叠一层更亮的核心
                        float activeField = fields.w * 0.5 + 0.5;
                        float plage = smoothstep(0.58, 0.78, activeField); // 注意：active 是 GLSL 保留字，不能当变量名
                        float plageCore = smoothstep(0.72, 0.86, activeField);
                        // 暗色细丝：低频噪声里很细的一条条"零线"
                        float filament = pow(1.0 - abs(snoise(p * 2.6 + warp * 0.6 + vec3(3.0, 8.0, 1.0))), 34.0) * (1.0 - plage);

                        float intensity = 0.28 + turbulence * 0.42 + fibre * 0.22 + plage * 0.32 + plageCore * 0.35;
                        intensity *= 1.0 - filament * 0.55;

                        vec3 deep = vec3(0.32, 0.04, 0.0);
                        vec3 ember = vec3(0.86, 0.24, 0.02);
                        vec3 flame = vec3(1.0, 0.56, 0.08);
                        vec3 white = vec3(1.0, 0.93, 0.66);
                        vec3 color = mix(deep, ember, smoothstep(0.05, 0.45, intensity));
                        color = mix(color, flame, smoothstep(0.42, 0.78, intensity));
                        color = mix(color, white, smoothstep(0.78, 1.15, intensity));

                        // 304Å 下的太阳边缘反而更亮（色球层在边缘处叠得更厚）
                        float mu = clamp(dot(vSunNormal, vSunView), 0.0, 1.0);
                        color += vec3(1.0, 0.42, 0.06) * pow(1.0 - mu, 3.0) * 0.55;
                        color *= 1.15;

                        gl_FragColor = vec4(color, 1.0);
                    }
                `
            });

            const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
            sunMesh.name = "Sun";
            sunMesh.userData = {
                displayName: sunDisplayName,
                type: "Star",
                radius: sunRadiusVisual,         // Visual radius for scene scale
                radiusMetric: sunRadiusMetric,   // Actual radius in km
                orbitRadius: 0,                  // Sun is the center (scene units)
                orbitSemiMajorAxisAU: 0          // Sun is the center (AU)
            };

            // 距离设为 0（不设人为硬截断）：否则在真实距离模式下远日点 > 3000 的外海王星天体（如阋神星）会完全变黑
            const pointLight = new THREE.PointLight(0xffffff, 2.0, 0);
            sunMesh.add(pointLight);

            const flareColor = new THREE.Color(0xffffff); /* ... NO CHANGE ... */
            const createFlareTexture = (size, drawFunc) => {
                return createProceduralTexture(size, size, (ctx, w, h) => {
                    drawFunc(ctx, w, h, flareColor);
                });
            };
            const textureFlare0 = createFlareTexture(256, (ctx, w, h, color) => {
                const gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
                gradient.addColorStop(0.0, `rgba(${color.r*255},${color.g*255},${color.b*255},0.4)`);
                gradient.addColorStop(0.3, `rgba(${color.r*255},${color.g*255},${color.b*255},0.2)`);
                gradient.addColorStop(1.0, `rgba(${color.r*255},${color.g*255},${color.b*255},0.0)`);
                ctx.fillStyle = gradient;
                ctx.fillRect(0,0,w,h);
            });

            const lensflare = new THREE.Lensflare(); /* ... NO CHANGE ... */
            // 只保留柔和的主光晕；原来的六边形/圆环"鬼影"像贴纸，太阳在画面中央时会直接盖在日面上
            sunPrimaryFlareElement = new THREE.LensflareElement(textureFlare0, 700, 0, new THREE.Color(0x797266));
            lensflare.addElement(sunPrimaryFlareElement);
            lensflare.name = "sunLensflareSystem";
            pointLight.add(lensflare);


            // ✨ 日冕：一张始终朝向镜头的平面，着色器按"离日面边缘的距离"计算光晕衰减，
            // 并沿径向加入缓慢流动的噪声"冕流"，替代原来静止的渐变贴图。
            const CORONA_EXTENT = 4.0; // 平面半宽 = 4 倍太阳半径
            const coronaMaterial = new THREE.ShaderMaterial({
                uniforms: {
                    time: shaderUniforms.time,
                    uExtremeUV: shaderUniforms.extremeUV,
                    uExtent: { value: CORONA_EXTENT },
                    uCoronaFields: { value: 3 }
                },
                vertexShader: `
                    varying vec2 vCoronaUv;
                    void main() {
                        vCoronaUv = uv;
                        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                    }
                `,
                fragmentShader: `
                    uniform float time;
                    uniform float uExtent;
                    #if __VERSION__ >= 300
                    uniform int uCoronaFields;
                    #endif
                    uniform bool uExtremeUV;
                    varying vec2 vCoronaUv;
                    ${const_shader_noise_functions}
                    void main() {
                        vec2 q = (vCoronaUv - 0.5) * 2.0 * uExtent; // 以太阳半径为单位
                        float r = length(q);
                        if (r < 0.98) discard;
                        vec2 dir = q / r;
                        float h = r - 1.0;
                        if (!uExtremeUV) {
                            // Subtle camera glare, not a constant visible corona.
                            float veil = 0.34 * exp(-max(h, 0.0) * 6.0) + 0.12 * exp(-max(h, 0.0) * 1.8);
                            gl_FragColor = vec4(1.0, 0.94, 0.78, veil);
                            return;
                        }
                        // 冕流：沿径向拉长的噪声，缓慢向外流动
                        // Share the same six-octave function across the streamer,
                        // prominence height and fine wisps.
                        vec3 domains[3];
                        domains[0] = vec3(dir * 2.6, h * 0.9 - time * 0.06);
                        domains[1] = vec3(dir * 5.0, time * 0.03);
                        domains[2] = vec3(dir * 16.0, h * 7.0 - time * 0.1);
                        #if __VERSION__ >= 300
                        vec3 fields = vec3(0.0);
                        for (int i = 0; i < uCoronaFields; i++) fields[i] = fbm(domains[i]);
                        #else
                        vec3 fields = vec3(fbm(domains[0]), fbm(domains[1]), fbm(domains[2]));
                        #endif
                        float streamer = fields.x * 0.5 + 0.5;
                        streamer = mix(0.55, 1.35, smoothstep(0.35, 0.8, streamer));
                        float inner = exp(-h * 5.5);
                        float outer = exp(-h * 0.95) * 0.45 * streamer;
                        float fade = 1.0 - smoothstep(uExtent * 0.75, uExtent, r);
                        float glow = (inner + outer) * fade;
                        vec3 color = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.8, 0.5), clamp(inner * 1.2, 0.0, 1.0)) * glow;

                        // 色球层边缘：一圈参差不齐、不停跳动的橙红"毛边"（针状体）
                        float fringeHeight = 0.02 + 0.025 * (snoise(vec3(dir * 34.0, time * 0.35)) * 0.5 + 0.5);
                        float fringe = 1.0 - smoothstep(fringeHeight * 0.4, fringeHeight, h);
                        color += vec3(1.0, 0.38, 0.06) * fringe * 1.1;

                        // 日珥：只在少数几个方位冒出的火焰状弧/羽，内部是向外飘动的丝缕
                        float promSite = smoothstep(0.62, 0.82, snoise(vec3(dir * 1.6, 4.0 + time * 0.008)) * 0.5 + 0.5);
                        float promHeight = 0.1 + 0.22 * (fields.y * 0.5 + 0.5);
                        float wisps = smoothstep(0.38, 0.72, fields.z * 0.5 + 0.5);
                        float prominence = promSite * (1.0 - smoothstep(promHeight * 0.55, promHeight, h)) * wisps;
                        color += vec3(1.0, 0.32, 0.05) * prominence * 1.2;

                        float alpha = clamp(glow + fringe + prominence, 0.0, 1.0);
                        gl_FragColor = vec4(color, alpha);
                    }
                `,
                blending: THREE.AdditiveBlending,
                transparent: true,
                depthWrite: false
            });
            const sunGlow = new THREE.Mesh(new THREE.PlaneGeometry(sunRadiusVisual * CORONA_EXTENT * 2, sunRadiusVisual * CORONA_EXTENT * 2), coronaMaterial);
            sunGlow.name = "sunGlowSprite"; // 名字保留：遮挡/视野判断代码按这个名字找光晕
            sunGlow.renderOrder = 2;
            // 每帧让平面正对镜头（相当于一个能跑自定义着色器的"精灵"）
            const coronaParentQuat = new THREE.Quaternion();
            sunGlow.onBeforeRender = (rendererRef, sceneRef, cameraRef) => {
                if (!sunGlow.parent) return;
                sunGlow.parent.getWorldQuaternion(coronaParentQuat).invert();
                sunGlow.quaternion.copy(coronaParentQuat).multiply(cameraRef.quaternion);
                sunGlow.updateMatrix();
                sunGlow.matrixWorld.multiplyMatrices(sunGlow.parent.matrixWorld, sunGlow.matrix);
            };
            sunMesh.add(sunGlow);

            return sunMesh;
        }

        const surfaceLoader = new THREE.TextureLoader();
        const moonPosition = new THREE.Vector3();

        // A white texel leaves the fallback planet colour untouched while
        // the real map decodes. Start with the final sRGB sampler so a late
        // preview doesn't switch shader variants just after the first frame.
        const pendingSurface = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
        pendingSurface.encoding = THREE.sRGBEncoding;
        pendingSurface.needsUpdate = true;

        // Share TextureLoader results even if the browser cache is disabled.
        const overviewMaps = new Map();
        // Retry a failed small asset once, waiting for connectivity if needed.
        // A preview failure must not trigger a much larger close-up download.
        async function retrySmallAsset(load) {
            const result = await load();
            if (result) return result;
            if (navigator.onLine !== false) await new Promise(resolve => setTimeout(resolve, 1200));
            if (navigator.onLine === false) {
                await new Promise(resolve => window.addEventListener('online', resolve, { once: true }));
            }
            return load();
        }

        function loadOverview(url) {
            return retrySmallAsset(() => new Promise(resolve =>
                surfaceLoader.load(url, resolve, undefined, () => resolve(null))));
        }

        function starterMap(image, index) {
            if (!image || image.naturalWidth !== 512 || image.naturalHeight !== 256) return null;
            const tile = document.createElement('canvas');
            tile.width = 128;
            tile.height = 64;
            const ctx = tile.getContext('2d');
            if (!ctx) return null;
            ctx.drawImage(image, index % 4 * 128, Math.floor(index / 4) * 64, 128, 64, 0, 0, 128, 64);
            return new THREE.CanvasTexture(tile);
        }

        function startOverviewMaps(starter, catalog) {
            const focus = pageParameters.get('focus') || window.INITIAL_PLANET;
            const sources = [];
            const planets = planetData.slice().sort((a, b) => Number(b.name === focus) - Number(a.name === focus));
            for (const { name } of planets) {
                if (REAL_TEXTURES[name]) sources.push(REAL_TEXTURES[name]);
                if (name === 'Earth') sources.push(EXTRA_TEXTURES.earthNight, EXTRA_TEXTURES.earthClouds);
            }
            const urls = sources.map(overviewURL);
            if (urls.length !== 15) starter = null;
            const tiles = urls.slice().sort(); // scripts/build-overview.cjs --starter
            // Give the bright-star catalog a head start on a slow link. Never
            // wait for it to draw, or hold up a planet opened by a direct link.
            const lead = starter && Promise.race([catalog, new Promise(resolve => setTimeout(resolve, 1200))]);
            for (const url of urls) {
                const immediate = focus && (url === urls[0] || (focus === 'Earth' && url.includes('2k_earth_')));
                const full = lead && !immediate ? lead.then(() => loadOverview(url)) : loadOverview(url);
                overviewMaps.set(url, { full, starter, index: tiles.indexOf(url) });
            }
        }
        // Decode close-up maps concurrently, then let the existing render loop
        // promote one per frame. The preview stays visible until the swap.
        const readyDetails = [];
        function readMap(url, loaded, failed, detail = false) {
            if (detail) {
                return surfaceLoader.load(url, map => {
                    const queue = () => readyDetails.push(() => loaded(map));
                    // TextureLoader has already received a successful load. If
                    // decode() is missing or rejects, keep its usual upload path.
                    if (map.image.decode) map.image.decode().then(queue, queue);
                    else queue();
                }, undefined, failed);
            }
            const pending = overviewMaps.get(url);
            if (!pending) return surfaceLoader.load(url, loaded, undefined, failed);
            overviewMaps.delete(url);
            let received = false;
            if (pending.starter) pending.starter.then(image => {
                if (received) return;
                const tile = starterMap(image, pending.index);
                if (tile) loaded(tile);
            });
            pending.full.then(map => {
                if (!map) return failed?.();
                received = true;
                loaded(map);
            });
        }

        // Keep the browser's source images for instant return visits, but
        // don't leave a 2K texture on the GPU for every distant world. The
        // same texture object is used by Earth's night and cloud uniforms.
        const surfaceImages = new WeakMap();
        const detailedImages = new Set();
        function rememberImage(owner, body, image, preview, texture) {
            if (!touchViewport.matches) return;
            let entry = surfaceImages.get(owner);
            if (!entry) {
                entry = { body, reduced:false, lastNear:performance.now() };
                surfaceImages.set(owner, entry);
            }
            if (preview) entry.small = image;
            else {
                entry.large = image;
                entry.texture = texture;
                entry.reduced = false;
                entry.lastNear = performance.now();
            }
            if (entry.large && entry.small && entry.large.width > entry.small.width) detailedImages.add(entry);
        }

        function updateDetailedImages(view, projection, now) {
            // Re-entering a world can restore several cached 2K layers at once.
            // Those GPU uploads share the same budget as newly decoded layers.
            let promoted = readyDetails.length > 0;
            if (promoted) readyDetails.shift()();
            for (const entry of detailedImages) {
                const mesh = entry.body.focusMesh;
                if (!mesh) continue;
                const distance = surfacePosition.setFromMatrixPosition(mesh.matrixWorld).distanceTo(view.position);
                const pixels = entry.body.radius * mesh.matrixWorld.getMaxScaleOnAxis() * projection / distance;
                const important = mesh === trackedObject || !touchViewport.matches || pixels > 48;
                if (important || pixels > 24) entry.lastNear = now;
                if (entry.reduced ? !important : now - entry.lastNear < 12000) continue;
                if (entry.reduced) {
                    if (promoted) continue;
                    promoted = true;
                }
                entry.reduced = !entry.reduced;
                entry.texture.image = entry.reduced ? entry.small : entry.large;
                entry.texture.needsUpdate = true;
            }
        }

        // Keep the current surface until a replacement has actually decoded.
        function loadSurfaceMap(material, data, url, preview = false) {
            readMap(url, map => {
                rememberImage(material, data, map.image, preview, map);
                if (preview && material.userData.fullMap) {
                    map.dispose();
                    return;
                }
                map.wrapS = map.wrapT = THREE.RepeatWrapping;
                map.encoding = THREE.sRGBEncoding;
                if (!lowDetailMode) map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
                if (material.map !== pendingSurface) material.map?.dispose();
                material.map = map;
                material.color.setHex(0xffffff);
                material.needsUpdate = true;
                if (!preview) {
                    material.userData.fullMap = true;
                    if (data.surfaceFallback) {
                        data.surfaceFallback = false;
                        refreshAssetNote();
                    }
                }
            }, () => {
                if (preview && material.userData.fullMap) return;
                console.warn(`Surface map unavailable, keeping fallback: ${url}`);
                data.surfaceFallback = true;
                refreshAssetNote();
            }, !preview);
        }

        function loadMoonShape(moonMesh, moonData, moonVisualRadius) {
            // Published New Horizons shape models (Porter et al., CC BY 4.0), decimated by build_hydra_shape.cjs.
            // They replace the placeholder sphere after decode. Keep the sphere on failure.
            fetch(`models/${moonData.shapeModel}_shape.json`).then(r => r.ok ? r.json() : null).then(shape => {
                if (!shape) return;
                const shapeGeometry = new THREE.BufferGeometry();
                shapeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(shape.positions.map(v => v * moonVisualRadius), 3));
                if (shape.uvs) shapeGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(shape.uvs, 2));
                shapeGeometry.setIndex(shape.indices);
                shapeGeometry.computeVertexNormals();
                moonMesh.geometry.dispose();
                moonMesh.geometry = shapeGeometry;
            }).catch(() => { });
        }

        function deferMoonMap(mesh) {
            const data = mesh.userData;
            const url = REAL_TEXTURES[data.name];
            if (!url && !data.shapeModel) return;
            let previewStarted = false;
            // Three calls this only for meshes in the view frustum. Use the actual
            // projection and world scale so portrait and true-size modes agree.
            mesh.onBeforeRender = () => {
                const focused = trackedObject === mesh;
                if (!focused && isTransitioningCamera) return;
                const distance = moonPosition.setFromMatrixPosition(mesh.matrixWorld).distanceTo(camera.position);
                const radius = data.radius * mesh.matrixWorld.getMaxScaleOnAxis();
                const pixels = window.innerHeight * camera.projectionMatrix.elements[5] * radius / distance;
                if (!focused && pixels < 16) return;
                if (!previewStarted) {
                    previewStarted = true;
                    if (data.shapeModel) loadMoonShape(mesh, data, data.radius);
                    if (!url) {
                        delete mesh.onBeforeRender;
                        return;
                    }
                    const preview = url.replace('textures/', 'textures/previews/').replace(/\.\w+$/, '.webp');
                    loadSurfaceMap(mesh.material, data, preview, true);
                }
                if (!lowDetailMode && !saveDataEnabled) {
                    if (!focused && pixels < 120) return;
                    loadSurfaceMap(mesh.material, data, url);
                }
                // Restore Three's no-op; a missing file must not be retried every frame.
                delete mesh.onBeforeRender;
            };
        }

        function overviewURL(url) {
            const preview = url.replace('textures/', 'textures/overview/').replace(/\.\w+$/, '.webp');
            // Keep cached 1024px previews from masking the smaller dwarf maps.
            return preview.endsWith('_fictional.webp') ? preview + '?v=512' : preview;
        }

        // Keep samplers stable when replacing the two Earth overlay maps.
        // The cloud and night shaders retain references to the original texture.
        function earthLayer(url, upgrades, body) {
            const texture = new THREE.Texture();
            let detailed = false;
            function load(src, high) {
                readMap(src, decoded => {
                    rememberImage(texture, body, decoded.image, !high, texture);
                    if (high || !detailed) {
                        texture.image = decoded.image;
                        texture.needsUpdate = true;
                        detailed = high;
                    }
                    decoded.dispose();
                }, undefined, high);
            }
            load(overviewURL(url),false);
            upgrades.push(() => { if (!detailed) load(url, true); });
            return texture;
        }

        // Equatorial, polar, and second equatorial semi-axes in km.
        // NAIF pck00011 BODY*_RADII; Haumea uses the 2017 occultation solution
        // (Ortiz et al., doi:10.1038/nature24051), an approximate shape.
        const BODY_AXES_KM = {
            Jupiter: [71492, 66854, 71492], Saturn: [60268, 54364, 60268],
            Uranus: [25559, 24973, 25559], Neptune: [24764, 24341, 24764],
            Haumea: [1161, 513, 852]
        };
        // Radial extent of the drawn bands. Faint outer dust is omitted.
        // PDS Ring-Moon Systems Node, https://pds-rings.seti.org/
        const RING_BOUNDS_KM = {
            Jupiter: [100000, 129100], Saturn: [66900, 140612],
            Uranus: [41000, 51350], Neptune: [41000, 62941], Haumea: [2252, 2322]
        };

        // IAU pole directions near J2000, in equatorial degrees. The mesh spins
        // positively about +Y, so reverse the pole for retrograde Venus/Uranus.
        // Approximate fixed poles (NAIF pck00011), not an attitude ephemeris.
        const PLANET_POLES = {
            Mercury: [281.0103, 61.4155], Venus: [272.76, 67.16],
            Mars: [317.68, 52.89], Jupiter: [268.0566, 64.4953],
            Saturn: [40.589, 83.537], Uranus: [257.311, -15.175], Neptune: [299.36, 43.46]
        };
        const sceneNorth = new THREE.Vector3(0, 1, 0);
        const poleVector = new THREE.Vector3();

        function setEarthPole(group, jd = 2451545) {
            // Invert the mean-equator transform used by sky-horizon.js (IAU 1976).
            // Precession changes the pole, not the ecliptic frame of the Moon.
            const t = (jd - 2451545) / 36525;
            const s = t * Math.PI / (180 * 3600);
            const zeta = (2306.2181 + 0.30188*t + 0.017998*t*t) * s;
            const theta = (2004.3109 - 0.42665*t - 0.041833*t*t) * s;
            SkyGalaxy.equatorialToScene(-zeta, Math.PI/2 - theta, poleVector);
            group.quaternion.setFromUnitVectors(sceneNorth, poleVector);
        }

        function orientEquator(group, data) {
            if (data.isEarth) return setEarthPole(group);
            const pole = PLANET_POLES[data.name];
            if (!pole) {
                group.rotation.z = data.axialTilt;
                return;
            }
            const rad = Math.PI / 180;
            SkyGalaxy.equatorialToScene(pole[0] * rad, pole[1] * rad, poleVector);
            if (data.isVenus || data.isUranus) poleVector.negate();
            group.quaternion.setFromUnitVectors(sceneNorth, poleVector);
        }

        // Sample the locus in eccentric anomaly, not in time. This also keeps
        // highly eccentric orbits smooth at periapsis without any iteration.
        function ellipseGeometry(a, e) {
            const points = [];
            const b = a * Math.sqrt(1 - e*e);
            for (let i = 0; i <= 128; i++) {
                const E = i * Math.PI / 64;
                points.push(new THREE.Vector2(a * (Math.cos(E) - e), -b * Math.sin(E)));
            }
            return new THREE.BufferGeometry().setFromPoints(points);
        }

        function createPlanet(planetData) { // userData now includes metric data from planetData
            const upgrades = [];
            let planetMaterial, earthNight;
            let texture;
            // Use planetData.radius for geometry (visual radius)
            const visualRadius = planetData.radius;

            // 优先尝试加载真实贴图（来自 Solar System Scope）
            // 如果该行星在 REAL_TEXTURES 表中有对应贴图，使用真实贴图；否则走下面的程序化分支
            const realTextureUrl = REAL_TEXTURES[planetData.name];
            if (realTextureUrl) {
                planetMaterial = new THREE.MeshStandardMaterial({ color: planetData.color, map: pendingSurface, ...planetData.materialProps });
                loadSurfaceMap(planetMaterial, planetData, overviewURL(realTextureUrl), true);
                upgrades.push(() => {
                    if (!planetMaterial.userData.fullMap) loadSurfaceMap(planetMaterial, planetData, realTextureUrl);
                });

                // ✨ Phase 3.1：地球昼夜 Shader
                // 思路：太阳在世界原点 (0,0,0)。对每个像素计算它的世界法线和"指向太阳"方向的夹角，
                // 夹角 > 0 = 朝阳的白天侧（用日间贴图），夹角 < 0 = 背阳的夜晚侧（叠加城市灯光自发光）。
                if (planetData.isEarth) {
                    const nightTex = earthLayer(EXTRA_TEXTURES.earthNight, upgrades, planetData);
                    earthNight = nightTex;
                    nightTex.encoding = THREE.sRGBEncoding;
                    nightTex.wrapS = THREE.RepeatWrapping;
                    nightTex.wrapT = THREE.RepeatWrapping;

                    planetMaterial.onBeforeCompile = (shader) => {
                        shader.uniforms.nightMap = { value: nightTex };

                        // 顶点着色器：计算世界空间法线和位置，传给片元
                        shader.vertexShader = 'varying vec3 vWorldNormalDN;\nvarying vec3 vWorldPosDN;\nvarying vec2 vUvDN;\n' + shader.vertexShader;
                        shader.vertexShader = shader.vertexShader.replace(
                            '#include <worldpos_vertex>',
                            `#include <worldpos_vertex>
                            vWorldNormalDN = normalize(mat3(modelMatrix) * normal);
                            vWorldPosDN = (modelMatrix * vec4(transformed, 1.0)).xyz;
                            vUvDN = uv;`
                        );

                        // 片元着色器：在 emissive 阶段叠加城市灯光
                        shader.fragmentShader = 'uniform sampler2D nightMap;\nvarying vec3 vWorldNormalDN;\nvarying vec3 vWorldPosDN;\nvarying vec2 vUvDN;\n' + shader.fragmentShader;
                        shader.fragmentShader = shader.fragmentShader.replace(
                            '#include <emissivemap_fragment>',
                            `#include <emissivemap_fragment>
                            // 太阳在世界原点，sunDir = 从地表指向太阳
                            vec3 sunDirDN = normalize(-vWorldPosDN);
                            float facingDN = dot(vWorldNormalDN, sunDirDN);
                            // facingDN > 0 = 白天，< 0 = 夜晚；用 smoothstep 平滑过渡（晨昏线）
                            float nightMixDN = 1.0 - smoothstep(-0.24, 0.03, facingDN);
                            // This auxiliary sampler bypasses Three's built-in map decoding.
                            // Blend in linear light so the dark ocean doesn't glow at midnight.
                            vec3 nightColDN = sRGBToLinear(texture2D(nightMap, vUvDN)).rgb;
                            diffuseColor.rgb *= mix(1.0, 0.22, nightMixDN);
                            totalEmissiveRadiance += nightColDN * nightMixDN * 1.6;`
                        );
                    };
                }
            } else if (planetData.isEarth) { /* ... ULTRA-REALISTIC EARTH TEXTURE ... */
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // 创建更高质量的地球纹理
                    
                    // 1. 海洋基础层 - 深邃的海洋渐变
                    const oceanGradient = ctx.createLinearGradient(0, 0, 0, h);
                    oceanGradient.addColorStop(0, '#1a4d7a');    // 深蓝（北极）
                    oceanGradient.addColorStop(0.3, '#2e5f8a');  // 中蓝
                    oceanGradient.addColorStop(0.5, '#1e5085');  // 深蓝（赤道）
                    oceanGradient.addColorStop(0.7, '#2e5f8a');  // 中蓝
                    oceanGradient.addColorStop(1, '#1a4d7a');    // 深蓝（南极）
                    ctx.fillStyle = oceanGradient;
                    ctx.fillRect(0, 0, w, h);
                    
                    // 2. 添加海洋深度变化
                    ctx.globalAlpha = 0.3;
                    for(let i = 0; i < 200; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        const radius = Math.random() * 20 + 5;
                        const depthGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
                        depthGradient.addColorStop(0, 'rgba(30, 60, 90, 0.4)');
                        depthGradient.addColorStop(1, 'rgba(20, 40, 70, 0.1)');
                        ctx.fillStyle = depthGradient;
                        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 3. 超真实大陆系统 - 基于真实地理分布
                    const continents = [
                        // 北美洲 - 更精确的形状和位置
                        { 
                            x: 0.12, y: 0.22, w: 0.28, h: 0.45, color: '#4a7c59',
                            details: [
                                // 阿拉斯加
                                { x: 0.05, y: 0.08, w: 0.08, h: 0.12, color: '#5d8a6b' },
                                // 格陵兰
                                { x: 0.35, y: 0.05, w: 0.06, h: 0.15, color: '#e8f4f8' },
                                // 佛罗里达
                                { x: 0.22, y: 0.35, w: 0.03, h: 0.08, color: '#4a7c59' }
                            ]
                        },
                        // 南美洲 - 更真实的轮廓
                        { 
                            x: 0.18, y: 0.52, w: 0.12, h: 0.42, color: '#5d8a6b',
                            details: [
                                // 亚马逊盆地
                                { x: 0.22, y: 0.65, w: 0.06, h: 0.15, color: '#6b9b7a' },
                                // 巴塔哥尼亚
                                { x: 0.25, y: 0.88, w: 0.04, h: 0.08, color: '#8b7355' }
                            ]
                        },
                        // 欧洲 - 包含更多细节
                        { 
                            x: 0.42, y: 0.15, w: 0.15, h: 0.28, color: '#4a7c59',
                            details: [
                                // 斯堪的纳维亚半岛
                                { x: 0.45, y: 0.08, w: 0.04, h: 0.12, color: '#5d8a6b' },
                                // 英国
                                { x: 0.38, y: 0.18, w: 0.02, h: 0.03, color: '#4a7c59' },
                                // 意大利
                                { x: 0.46, y: 0.28, w: 0.015, h: 0.04, color: '#4a7c59' }
                            ]
                        },
                        // 非洲 - 更准确的位置和形状
                        { 
                            x: 0.46, y: 0.32, w: 0.16, h: 0.5, color: '#8b7355',
                            details: [
                                // 撒哈拉沙漠
                                { x: 0.48, y: 0.35, w: 0.12, h: 0.08, color: '#d4a574' },
                                // 刚果盆地
                                { x: 0.48, y: 0.55, w: 0.08, h: 0.12, color: '#6b9b7a' },
                                // 马达加斯加
                                { x: 0.62, y: 0.65, w: 0.02, h: 0.06, color: '#5d8a6b' }
                            ]
                        },
                        // 亚洲 - 最大的大陆，更多细节
                        { 
                            x: 0.58, y: 0.08, w: 0.38, h: 0.65, color: '#4a7c59',
                            details: [
                                // 西伯利亚
                                { x: 0.65, y: 0.05, w: 0.25, h: 0.15, color: '#e8f4f8' },
                                // 中国
                                { x: 0.75, y: 0.25, w: 0.12, h: 0.15, color: '#5d8a6b' },
                                // 印度
                                { x: 0.68, y: 0.42, w: 0.06, h: 0.08, color: '#6b9b7a' },
                                // 东南亚群岛
                                { x: 0.78, y: 0.52, w: 0.15, h: 0.08, color: '#5d8a6b' },
                                // 日本
                                { x: 0.88, y: 0.28, w: 0.03, h: 0.08, color: '#4a7c59' }
                            ]
                        },
                        // 澳洲 - 更准确的位置
                        { 
                            x: 0.78, y: 0.68, w: 0.12, h: 0.12, color: '#8b7355',
                            details: [
                                // 新西兰
                                { x: 0.92, y: 0.78, w: 0.02, h: 0.04, color: '#4a7c59' },
                                // 新几内亚
                                { x: 0.82, y: 0.62, w: 0.04, h: 0.06, color: '#5d8a6b' }
                            ]
                        },
                        // 南极洲
                        { 
                            x: 0.3, y: 0.92, w: 0.4, h: 0.06, color: '#f0f8ff',
                            details: []
                        }
                    ];
                    
                    continents.forEach(continent => {
                        // 绘制主要大陆块
                        drawDetailedContinent(ctx, continent, w, h);
                        
                        // 绘制大陆细节
                        continent.details.forEach(detail => {
                            drawDetailedContinent(ctx, detail, w, h);
                        });
                    });
                    
                    // 绘制详细大陆的函数
                    function drawDetailedContinent(ctx, continent, w, h) {
                        ctx.fillStyle = continent.color;
                        
                        const centerX = continent.x * w;
                        const centerY = continent.y * h;
                        const width = continent.w * w;
                        const height = continent.h * h;
                        
                        // 创建更自然的大陆形状
                        ctx.beginPath();
                        const points = 16; // 增加点数以获得更精确的形状
                        
                        for(let i = 0; i < points; i++) {
                            const angle = (i / points) * Math.PI * 2;
                            
                            // 基于真实大陆形状的半径变化
                            let radiusVariation = 1.0;
                            if(continent.color.includes('e8f4f8')) {
                                // 冰雪覆盖区域（格陵兰、西伯利亚）
                                radiusVariation = 0.6 + Math.random() * 0.3;
                            } else if(continent.color === '#d4a574') {
                                // 沙漠区域
                                radiusVariation = 0.8 + Math.random() * 0.4;
                            } else if(continent.color === '#8b7355') {
                                // 干燥地区
                                radiusVariation = 0.7 + Math.random() * 0.5;
                            } else {
                                // 森林/草原地区
                                radiusVariation = 0.6 + Math.random() * 0.7;
                            }
                            
                            const radiusX = (width / 2) * radiusVariation;
                            const radiusY = (height / 2) * radiusVariation;
                            
                            const x = centerX + Math.cos(angle) * radiusX;
                            const y = centerY + Math.sin(angle) * radiusY;
                            
                            if(i === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.closePath();
                        ctx.fill();
                        
                        // 添加地形细节
                        const detailCount = Math.floor(width * height / 5000); // 基于面积确定细节数量
                        
                        ctx.globalAlpha = 0.6;
                        for(let i = 0; i < detailCount; i++) {
                            const x = centerX + (Math.random() - 0.5) * width;
                            const y = centerY + (Math.random() - 0.5) * height;
                            const radius = Math.random() * 8 + 2;
                            
                            // 根据大陆类型添加不同的地形
                            if(continent.color.includes('e8f4f8')) {
                                // 冰雪地区
                                ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
                            } else if(continent.color === '#d4a574') {
                                // 沙漠
                                ctx.fillStyle = 'rgba(205, 170, 125, 0.4)';
                            } else if(continent.color === '#8b7355') {
                                // 干燥地区
                                ctx.fillStyle = 'rgba(139, 115, 85, 0.3)';
                            } else {
                                // 植被地区
                                const terrainType = Math.random();
                                if(terrainType < 0.4) {
                                    // 森林
                                    ctx.fillStyle = 'rgba(34, 85, 34, 0.4)';
                                } else if(terrainType < 0.7) {
                                    // 山脉
                                    ctx.fillStyle = 'rgba(139, 90, 43, 0.3)';
                                } else {
                                    // 平原
                                    ctx.fillStyle = 'rgba(144, 238, 144, 0.3)';
                                }
                            }
                            
                            ctx.beginPath();
                            ctx.arc(x, y, radius, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        ctx.globalAlpha = 1.0;
                    }
                    
                    // 4. 超真实水文系统 - 基于真实河流分布
                    ctx.globalAlpha = 0.7;
                    
                    // 主要河流系统
                    const majorRivers = [
                        // 亚马逊河
                        { startX: 0.25, startY: 0.65, points: 25, width: 3, color: 'rgba(65, 105, 225, 0.8)' },
                        // 尼罗河
                        { startX: 0.52, startY: 0.45, points: 30, width: 2, color: 'rgba(70, 130, 180, 0.7)' },
                        // 长江
                        { startX: 0.82, startY: 0.35, points: 20, width: 2, color: 'rgba(100, 149, 237, 0.7)' },
                        // 密西西比河
                        { startX: 0.22, startY: 0.32, points: 22, width: 2, color: 'rgba(65, 105, 225, 0.7)' },
                        // 伏尔加河
                        { startX: 0.52, startY: 0.18, points: 18, width: 1.5, color: 'rgba(70, 130, 180, 0.6)' },
                        // 恒河
                        { startX: 0.72, startY: 0.42, points: 16, width: 1.5, color: 'rgba(100, 149, 237, 0.6)' }
                    ];
                    
                    majorRivers.forEach(river => {
                        ctx.strokeStyle = river.color;
                        ctx.lineWidth = river.width;
                        ctx.beginPath();
                        
                        const startX = river.startX * w;
                        const startY = river.startY * h;
                        ctx.moveTo(startX, startY);
                        
                        // 创建自然的河流路径
                        let currentX = startX;
                        let currentY = startY;
                        
                        for(let j = 0; j < river.points; j++) {
                            // 河流的自然弯曲
                            const curve = Math.sin(j * 0.3) * 15;
                            currentX += (Math.random() - 0.4) * 25 + curve;
                            currentY += (Math.random() - 0.3) * 20;
                            ctx.lineTo(currentX, currentY);
                        }
                        ctx.stroke();
                    });
                    
                    // 添加湖泊
                    const lakes = [
                        { x: 0.22, y: 0.28, radius: 8 },   // 五大湖区
                        { x: 0.55, y: 0.18, radius: 6 },   // 贝加尔湖
                        { x: 0.18, y: 0.42, radius: 5 },   // 大湖地区
                        { x: 0.48, y: 0.58, radius: 4 },   // 维多利亚湖
                        { x: 0.25, y: 0.72, radius: 3 }    // 巴拉圭湖系
                    ];
                    
                    lakes.forEach(lake => {
                        const lakeGradient = ctx.createRadialGradient(
                            lake.x * w, lake.y * h, 0,
                            lake.x * w, lake.y * h, lake.radius
                        );
                        lakeGradient.addColorStop(0, 'rgba(135, 206, 235, 0.8)');
                        lakeGradient.addColorStop(1, 'rgba(70, 130, 180, 0.4)');
                        
                        ctx.fillStyle = lakeGradient;
                        ctx.beginPath();
                        ctx.arc(lake.x * w, lake.y * h, lake.radius, 0, Math.PI * 2);
                        ctx.fill();
                    });
                    
                    ctx.globalAlpha = 1.0;
                    
                    // 5. 高分辨率多层云系统
                    const cloudLayers = [
                        { alpha: 0.25, color: 'rgba(255, 255, 255, 0.4)', count: 120, size: [15, 40] },
                        { alpha: 0.2, color: 'rgba(240, 248, 255, 0.5)', count: 180, size: [10, 25] },
                        { alpha: 0.15, color: 'rgba(230, 230, 250, 0.3)', count: 240, size: [6, 18] }
                    ];
                    
                    cloudLayers.forEach(layer => {
                        ctx.globalAlpha = layer.alpha;
                        for(let i = 0; i < layer.count; i++) {
                            const x = Math.random() * w;
                            const y = Math.random() * h;
                            const radius = Math.random() * (layer.size[1] - layer.size[0]) + layer.size[0];
                            
                            // 创建云朵团
                            const cloudGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
                            cloudGradient.addColorStop(0, layer.color);
                            cloudGradient.addColorStop(0.7, layer.color.replace(/[\d.]+\)$/, '0.2)'));
                            cloudGradient.addColorStop(1, layer.color.replace(/[\d.]+\)$/, '0)'));
                            
                            ctx.fillStyle = cloudGradient;
                            ctx.beginPath();
                            ctx.arc(x, y, radius, 0, Math.PI * 2);
                            ctx.fill();
                            
                            // 添加云朵细节
                            for(let j = 0; j < 3; j++) {
                                const detailX = x + (Math.random() - 0.5) * radius;
                                const detailY = y + (Math.random() - 0.5) * radius;
                                const detailRadius = radius * (0.3 + Math.random() * 0.4);
                                
                                ctx.fillStyle = layer.color;
                                ctx.beginPath();
                                ctx.arc(detailX, detailY, detailRadius, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        }
                    });
                    ctx.globalAlpha = 1.0;
                    
                    // 6. 超高分辨率极地冰盖系统
                    // 北极 - 更复杂的多层冰盖
                    const northPoleGradient = ctx.createRadialGradient(w/2, 0, 0, w/2, 0, h*0.18);
                    northPoleGradient.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
                    northPoleGradient.addColorStop(0.3, 'rgba(248, 248, 255, 0.9)');
                    northPoleGradient.addColorStop(0.6, 'rgba(235, 245, 255, 0.7)');
                    northPoleGradient.addColorStop(0.8, 'rgba(220, 235, 255, 0.4)');
                    northPoleGradient.addColorStop(1, 'rgba(200, 220, 255, 0.1)');
                    ctx.fillStyle = northPoleGradient;
                    ctx.fillRect(0, 0, w, h*0.18);
                    
                    // 北极冰盖裂缝和细节
                    ctx.globalAlpha = 0.3;
                    for(let i = 0; i < 50; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h * 0.15;
                        const length = Math.random() * 20 + 5;
                        
                        ctx.strokeStyle = 'rgba(200, 220, 255, 0.6)';
                        ctx.lineWidth = Math.random() * 2 + 0.5;
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        ctx.lineTo(x + (Math.random() - 0.5) * length, y + Math.random() * length);
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 南极 - 包含冰架系统
                    const southPoleGradient = ctx.createRadialGradient(w/2, h, 0, w/2, h, h*0.18);
                    southPoleGradient.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
                    southPoleGradient.addColorStop(0.3, 'rgba(248, 248, 255, 0.9)');
                    southPoleGradient.addColorStop(0.6, 'rgba(235, 245, 255, 0.7)');
                    southPoleGradient.addColorStop(0.8, 'rgba(220, 235, 255, 0.4)');
                    southPoleGradient.addColorStop(1, 'rgba(200, 220, 255, 0.1)');
                    ctx.fillStyle = southPoleGradient;
                    ctx.fillRect(0, h*0.82, w, h*0.18);
                    
                    // 南极冰架延伸
                    ctx.globalAlpha = 0.4;
                    const iceShelves = [
                        { x: 0.4, y: 0.85, w: 0.08, h: 0.03 },  // 罗斯冰架
                        { x: 0.6, y: 0.88, w: 0.06, h: 0.02 },  // 菲尔希纳冰架
                        { x: 0.3, y: 0.87, w: 0.04, h: 0.025 }   // 其他冰架
                    ];
                    
                    iceShelves.forEach(shelf => {
                        const shelfGradient = ctx.createLinearGradient(
                            shelf.x * w, shelf.y * h,
                            shelf.x * w, (shelf.y + shelf.h) * h
                        );
                        shelfGradient.addColorStop(0, 'rgba(240, 248, 255, 0.8)');
                        shelfGradient.addColorStop(1, 'rgba(200, 220, 255, 0.2)');
                        
                        ctx.fillStyle = shelfGradient;
                        ctx.fillRect(
                            shelf.x * w, shelf.y * h,
                            shelf.w * w, shelf.h * h
                        );
                    });
                    ctx.globalAlpha = 1.0;
                    
                    // 7. 大气散射效果
                    ctx.globalAlpha = 0.1;
                    const atmosphereGradient = ctx.createLinearGradient(0, 0, 0, h);
                    atmosphereGradient.addColorStop(0, 'rgba(135, 206, 235, 0.3)');
                    atmosphereGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
                    atmosphereGradient.addColorStop(1, 'rgba(135, 206, 235, 0.3)');
                    ctx.fillStyle = atmosphereGradient;
                    ctx.fillRect(0, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isJupiter) { /* ... ULTRA-REALISTIC JUPITER TEXTURE ... */
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // 超真实木星纹理系统
                    
                    // 1. 基础大气层 - 模拟木星氢氦大气
                    const baseGradient = ctx.createLinearGradient(0, 0, 0, h);
                    baseGradient.addColorStop(0, '#d4a574');     // 北极
                    baseGradient.addColorStop(0.1, '#c19660');   // 高纬度
                    baseGradient.addColorStop(0.25, '#cd853f');  // 中纬度
                    baseGradient.addColorStop(0.5, '#daa520');   // 赤道
                    baseGradient.addColorStop(0.75, '#cd853f');  // 中纬度
                    baseGradient.addColorStop(0.9, '#c19660');   // 高纬度
                    baseGradient.addColorStop(1, '#d4a574');     // 南极
                    ctx.fillStyle = baseGradient;
                    ctx.fillRect(0, 0, w, h);
                    
                    // 2. 木星复杂的带状系统 - 基于真实观测数据
                    const bands = [
                        // 北极区域
                        { y: 0.02, height: 0.04, color: '#e6d4c1', type: 'zone', alpha: 0.8 },
                        { y: 0.06, height: 0.03, color: '#cd853f', type: 'belt', alpha: 0.9 },
                        { y: 0.09, height: 0.04, color: '#f4e4c1', type: 'zone', alpha: 0.7 },
                        { y: 0.13, height: 0.03, color: '#b8860b', type: 'belt', alpha: 0.95 },
                        // 北温带
                        { y: 0.16, height: 0.05, color: '#daa520', type: 'zone', alpha: 0.8 },
                        { y: 0.21, height: 0.03, color: '#a0522d', type: 'belt', alpha: 0.9 },
                        { y: 0.24, height: 0.04, color: '#ffd700', type: 'zone', alpha: 0.75 },
                        // 北热带
                        { y: 0.28, height: 0.06, color: '#cd853f', type: 'belt', alpha: 0.85 },
                        { y: 0.34, height: 0.08, color: '#f0e68c', type: 'zone', alpha: 0.7 },
                        // 赤道区域（包含大红斑）
                        { y: 0.42, height: 0.04, color: '#b8860b', type: 'belt', alpha: 0.9 },
                        { y: 0.46, height: 0.08, color: '#daa520', type: 'zone', alpha: 0.75 },
                        // 南热带
                        { y: 0.54, height: 0.06, color: '#cd853f', type: 'belt', alpha: 0.85 },
                        { y: 0.60, height: 0.08, color: '#f0e68c', type: 'zone', alpha: 0.7 },
                        // 南温带
                        { y: 0.68, height: 0.04, color: '#ffd700', type: 'zone', alpha: 0.75 },
                        { y: 0.72, height: 0.03, color: '#a0522d', type: 'belt', alpha: 0.9 },
                        { y: 0.75, height: 0.05, color: '#daa520', type: 'zone', alpha: 0.8 },
                        // 南极区域
                        { y: 0.80, height: 0.03, color: '#b8860b', type: 'belt', alpha: 0.95 },
                        { y: 0.83, height: 0.04, color: '#f4e4c1', type: 'zone', alpha: 0.7 },
                        { y: 0.87, height: 0.03, color: '#cd853f', type: 'belt', alpha: 0.9 },
                        { y: 0.90, height: 0.04, color: '#e6d4c1', type: 'zone', alpha: 0.8 },
                        { y: 0.94, height: 0.04, color: '#d4a574', type: 'polar', alpha: 0.9 }
                    ];
                    
                    bands.forEach(band => {
                        const bandY = band.y * h;
                        const bandHeight = band.height * h;
                        
                        // 创建带状渐变
                        const bandGradient = ctx.createLinearGradient(0, bandY, 0, bandY + bandHeight);
                        if(band.type === 'belt') {
                            // 暗带 - 更深的颜色
                            bandGradient.addColorStop(0, band.color.replace(')', ', 0.7)').replace('rgb', 'rgba'));
                            bandGradient.addColorStop(0.5, band.color.replace(')', `, ${band.alpha})`).replace('rgb', 'rgba'));
                            bandGradient.addColorStop(1, band.color.replace(')', ', 0.7)').replace('rgb', 'rgba'));
                        } else {
                            // 亮区 - 更亮的颜色
                            bandGradient.addColorStop(0, band.color.replace(')', ', 0.5)').replace('rgb', 'rgba'));
                            bandGradient.addColorStop(0.5, band.color.replace(')', `, ${band.alpha})`).replace('rgb', 'rgba'));
                            bandGradient.addColorStop(1, band.color.replace(')', ', 0.5)').replace('rgb', 'rgba'));
                        }
                        
                        ctx.fillStyle = bandGradient;
                        ctx.fillRect(0, bandY, w, bandHeight);
                        
                        // 添加带状湍流细节
                        ctx.globalAlpha = band.alpha * 0.4;
                        for(let i = 0; i < 200; i++) {
                            const x = Math.random() * w;
                            const y = bandY + Math.random() * bandHeight;
                            const size = Math.random() * 4 + 1;
                            
                            const turbulenceGradient = ctx.createRadialGradient(x, y, 0, x, y, size);
                            turbulenceGradient.addColorStop(0, band.color);
                            turbulenceGradient.addColorStop(1, band.color.replace(')', ', 0)').replace('rgb', 'rgba'));
                            
                            ctx.fillStyle = turbulenceGradient;
                            ctx.fillRect(x - size, y - size, size * 2, size * 2);
                        }
                        ctx.globalAlpha = 1.0;
                    });
                    
                    // 3. 木星大红斑 - 超级风暴系统
                    const greatRedSpot = {
                        x: 0.62, y: 0.45, width: 0.12, height: 0.08, rotation: -Math.PI / 8
                    };
                    
                    // 大红斑主体
                    const grsX = greatRedSpot.x * w;
                    const grsY = greatRedSpot.y * h;
                    const grsWidth = greatRedSpot.width * w;
                    const grsHeight = greatRedSpot.height * h;
                    
                    ctx.save();
                    ctx.translate(grsX, grsY);
                    ctx.rotate(greatRedSpot.rotation);
                    
                    // 大红斑渐变 - 模拟真实的 storm 结构
                    const grsGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, grsWidth/2);
                    grsGradient.addColorStop(0, 'rgba(178, 34, 34, 0.9)');      // 深红中心
                    grsGradient.addColorStop(0.3, 'rgba(220, 20, 60, 0.8)');    // 红色中层
                    grsGradient.addColorStop(0.6, 'rgba(255, 69, 0, 0.6)');     // 橙红色
                    grsGradient.addColorStop(0.8, 'rgba(255, 140, 0, 0.3)');   // 浅橙色
                    grsGradient.addColorStop(1, 'rgba(255, 165, 0, 0.1)');     // 边缘透明
                    
                    ctx.fillStyle = grsGradient;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, grsWidth/2, grsHeight/2, 0, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 大红斑内部涡旋结构
                    ctx.globalAlpha = 0.6;
                    for(let spiral = 0; spiral < 3; spiral++) {
                        ctx.strokeStyle = 'rgba(139, 0, 0, 0.8)';
                        ctx.lineWidth = 2;
                        ctx.beginPath();
                        
                        for(let angle = 0; angle < Math.PI * 6; angle += 0.05) {
                            const radius = (angle / (Math.PI * 6)) * Math.min(grsWidth, grsHeight) * 0.4;
                            const x = Math.cos(angle + spiral * Math.PI * 2 / 3) * radius;
                            const y = Math.sin(angle + spiral * Math.PI * 2 / 3) * radius * 0.7;
                            
                            if(angle === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1.0;
                    ctx.restore();
                    
                    // 4. 其他椭圆形风暴（白斑等）
                    const storms = [
                        { x: 0.25, y: 0.35, width: 0.04, height: 0.02, color: '#f5f5dc', alpha: 0.7 },
                        { x: 0.75, y: 0.25, width: 0.03, height: 0.015, color: '#ffffff', alpha: 0.8 },
                        { x: 0.45, y: 0.65, width: 0.05, height: 0.025, color: '#f5f5dc', alpha: 0.6 },
                        { x: 0.15, y: 0.55, width: 0.035, height: 0.02, color: '#ffffff', alpha: 0.7 },
                        { x: 0.85, y: 0.70, width: 0.04, height: 0.02, color: '#f5f5dc', alpha: 0.6 }
                    ];
                    
                    storms.forEach(storm => {
                        const stormX = storm.x * w;
                        const stormY = storm.y * h;
                        const stormWidth = storm.width * w;
                        const stormHeight = storm.height * h;
                        
                        const stormGradient = ctx.createRadialGradient(
                            stormX, stormY, 0,
                            stormX, stormY, stormWidth/2
                        );
                        stormGradient.addColorStop(0, storm.color.replace(')', `, ${storm.alpha})`).replace('rgb', 'rgba'));
                        stormGradient.addColorStop(0.7, storm.color.replace(')', `, ${storm.alpha * 0.5})`).replace('rgb', 'rgba'));
                        stormGradient.addColorStop(1, storm.color.replace(')', ', 0)').replace('rgb', 'rgba'));
                        
                        ctx.fillStyle = stormGradient;
                        ctx.beginPath();
                        ctx.ellipse(stormX, stormY, stormWidth/2, stormHeight/2, 0, 0, Math.PI * 2);
                        ctx.fill();
                    });
                    
                    // 5. 湍流和复杂气流模式
                    ctx.globalAlpha = 0.3;
                    for(let i = 0; i < 50; i++) {
                        const centerX = Math.random() * w;
                        const centerY = Math.random() * h;
                        const radius = Math.random() * 30 + 10;
                        
                        // 创建湍流涡旋
                        const turbulenceGradient = ctx.createRadialGradient(
                            centerX, centerY, 0,
                            centerX, centerY, radius
                        );
                        turbulenceGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
                        turbulenceGradient.addColorStop(0.5, 'rgba(218, 165, 32, 0.2)');
                        turbulenceGradient.addColorStop(1, 'rgba(184, 134, 11, 0.1)');
                        
                        ctx.fillStyle = turbulenceGradient;
                        ctx.beginPath();
                        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
                        ctx.fill();
                        
                        // 添加涡旋线条
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        for(let angle = 0; angle < Math.PI * 2; angle += 0.2) {
                            const x = centerX + Math.cos(angle) * radius * 0.8;
                            const y = centerY + Math.sin(angle) * radius * 0.8;
                            
                            if(angle === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 6. 极地特征
                    // 北极涡旋
                    const northPoleGradient = ctx.createRadialGradient(w/2, 0, 0, w/2, 0, h*0.08);
                    northPoleGradient.addColorStop(0, 'rgba(135, 206, 235, 0.6)');
                    northPoleGradient.addColorStop(0.5, 'rgba(176, 196, 222, 0.3)');
                    northPoleGradient.addColorStop(1, 'rgba(210, 180, 140, 0.1)');
                    ctx.fillStyle = northPoleGradient;
                    ctx.fillRect(0, 0, w, h*0.08);
                    
                    // 南极涡旋
                    const southPoleGradient = ctx.createRadialGradient(w/2, h, 0, w/2, h, h*0.08);
                    southPoleGradient.addColorStop(0, 'rgba(135, 206, 235, 0.6)');
                    southPoleGradient.addColorStop(0.5, 'rgba(176, 196, 222, 0.3)');
                    southPoleGradient.addColorStop(1, 'rgba(210, 180, 140, 0.1)');
                    ctx.fillStyle = southPoleGradient;
                    ctx.fillRect(0, h*0.92, w, h*0.08);
                    
                    // 7. 大气散射效果
                    ctx.globalAlpha = 0.12;
                    const atmosphereGradient = ctx.createLinearGradient(0, 0, 0, h);
                    atmosphereGradient.addColorStop(0, 'rgba(255, 248, 220, 0.3)');
                    atmosphereGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
                    atmosphereGradient.addColorStop(1, 'rgba(255, 248, 220, 0.3)');
                    ctx.fillStyle = atmosphereGradient;
                    ctx.fillRect(0, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isVenus) { /* ... ULTRA-REALISTIC VENUS TEXTURE ... */
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // 超真实金星纹理系统 - 基于麦哲伦探测器数据
                    
                    // 1. 基础大气层 - 浓厚的二氧化碳大气
                    const baseGradient = ctx.createLinearGradient(0, 0, 0, h);
                    baseGradient.addColorStop(0, '#ffd4a3');     // 极地亮区
                    baseGradient.addColorStop(0.2, '#ffb366');   // 高纬度
                    baseGradient.addColorStop(0.4, '#ff9933');  // 中纬度
                    baseGradient.addColorStop(0.5, '#e67300');   // 赤道带
                    baseGradient.addColorStop(0.6, '#ff9933');  // 中纬度
                    baseGradient.addColorStop(0.8, '#ffb366');  // 高纬度
                    baseGradient.addColorStop(1, '#ffd4a3');     // 极地亮区
                    ctx.fillStyle = baseGradient;
                    ctx.fillRect(0, 0, w, h);
                    
                    // 2. 金星Y形云带系统 - 基于真实观测
                    const cloudBands = [
                        { y: 0.1, height: 0.05, color: '#ffcc99', alpha: 0.6 },
                        { y: 0.2, height: 0.08, color: '#ff9966', alpha: 0.8 },
                        { y: 0.35, height: 0.12, color: '#ff8c1a', alpha: 0.9 },
                        { y: 0.5, height: 0.08, color: '#e67300', alpha: 0.7 },
                        { y: 0.65, height: 0.12, color: '#ff8c1a', alpha: 0.9 },
                        { y: 0.8, height: 0.08, color: '#ff9966', alpha: 0.8 },
                        { y: 0.9, height: 0.05, color: '#ffcc99', alpha: 0.6 }
                    ];
                    
                    cloudBands.forEach(band => {
                        const bandY = band.y * h;
                        const bandHeight = band.height * h;
                        
                        const bandGradient = ctx.createLinearGradient(0, bandY, 0, bandY + bandHeight);
                        bandGradient.addColorStop(0, band.color.replace(')', ', 0.2)').replace('rgb', 'rgba'));
                        bandGradient.addColorStop(0.5, band.color.replace(')', `, ${band.alpha})`).replace('rgb', 'rgba'));
                        bandGradient.addColorStop(1, band.color.replace(')', ', 0.2)').replace('rgb', 'rgba'));
                        
                        ctx.fillStyle = bandGradient;
                        ctx.fillRect(0, bandY, w, bandHeight);
                        
                        // 添加云带纹理
                        ctx.globalAlpha = band.alpha * 0.3;
                        for(let i = 0; i < 50; i++) {
                            const x = Math.random() * w;
                            const y = bandY + Math.random() * bandHeight;
                            const size = Math.random() * 4 + 1;
                            
                            ctx.fillStyle = band.color.replace(')', ', 0.4)').replace('rgb', 'rgba');
                            ctx.beginPath();
                            ctx.arc(x, y, size, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        ctx.globalAlpha = 1.0;
                    });
                    
                    // 3. 火山平原区域 - 基于真实金星地质
                    const volcanicPlains = [
                        { x: 0.2, y: 0.3, w: 0.15, h: 0.1, color: '#cc6633' },
                        { x: 0.6, y: 0.4, w: 0.2, h: 0.15, color: '#b3592d' },
                        { x: 0.3, y: 0.7, w: 0.12, h: 0.08, color: '#cc6633' },
                        { x: 0.7, y: 0.2, w: 0.1, h: 0.12, color: '#b3592d' }
                    ];
                    
                    volcanicPlains.forEach(plain => {
                        const plainGradient = ctx.createRadialGradient(
                            plain.x * w, plain.y * h, 0,
                            plain.x * w, plain.y * h, Math.max(plain.w * w, plain.h * h) * 0.5
                        );
                        plainGradient.addColorStop(0, plain.color);
                        plainGradient.addColorStop(1, plain.color.replace(')', ', 0.3)').replace('rgb', 'rgba'));
                        
                        ctx.fillStyle = plainGradient;
                        ctx.fillRect(
                            (plain.x - plain.w/2) * w, 
                            (plain.y - plain.h/2) * h, 
                            plain.w * w, 
                            plain.h * h
                        );
                    });
                    
                    // 4. 高地地形 - 金星大陆
                    ctx.globalAlpha = 0.4;
                    for(let i = 0; i < 30; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        const radius = Math.random() * 20 + 10;
                        
                        const highlandGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
                        highlandGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
                        highlandGradient.addColorStop(0.5, 'rgba(255, 220, 180, 0.3)');
                        highlandGradient.addColorStop(1, 'rgba(255, 200, 150, 0.1)');
                        
                        ctx.fillStyle = highlandGradient;
                        ctx.beginPath();
                        ctx.arc(x, y, radius, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 5. 大气散射效果
                    ctx.globalAlpha = 0.2;
                    const atmosphereGradient = ctx.createLinearGradient(0, 0, 0, h);
                    atmosphereGradient.addColorStop(0, 'rgba(255, 230, 180, 0.4)');
                    atmosphereGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
                    atmosphereGradient.addColorStop(1, 'rgba(255, 230, 180, 0.4)');
                    ctx.fillStyle = atmosphereGradient;
                    ctx.fillRect(0, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isMars) { /* ... ULTRA-REALISTIC MARS TEXTURE ... */
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // 超真实火星纹理系统 - 基于火星探测器数据
                    
                    // 1. 基础地表 - 火星土壤基色
                    const baseGradient = ctx.createLinearGradient(0, 0, 0, h);
                    baseGradient.addColorStop(0, '#d2691e');     // 北极
                    baseGradient.addColorStop(0.15, '#cd853f');  // 高纬度
                    baseGradient.addColorStop(0.4, '#b22222');  // 中纬度
                    baseGradient.addColorStop(0.5, '#8b0000');   // 赤道
                    baseGradient.addColorStop(0.6, '#b22222');  // 中纬度
                    baseGradient.addColorStop(0.85, '#cd853f');  // 高纬度
                    baseGradient.addColorStop(1, '#d2691e');     // 南极
                    ctx.fillStyle = baseGradient;
                    ctx.fillRect(0, 0, w, h);
                    
                    // 2. 极地冰盖系统
                    // 北极冰盖
                    const northPoleGradient = ctx.createRadialGradient(w/2, 0, 0, w/2, 0, h*0.15);
                    northPoleGradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
                    northPoleGradient.addColorStop(0.3, 'rgba(240, 248, 255, 0.8)');
                    northPoleGradient.addColorStop(0.6, 'rgba(220, 235, 255, 0.4)');
                    northPoleGradient.addColorStop(1, 'rgba(200, 220, 255, 0.1)');
                    ctx.fillStyle = northPoleGradient;
                    ctx.fillRect(0, 0, w, h*0.15);
                    
                    // 南极冰盖
                    const southPoleGradient = ctx.createRadialGradient(w/2, h, 0, w/2, h, h*0.12);
                    southPoleGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
                    southPoleGradient.addColorStop(0.4, 'rgba(240, 248, 255, 0.7)');
                    southPoleGradient.addColorStop(0.7, 'rgba(220, 235, 255, 0.3)');
                    southPoleGradient.addColorStop(1, 'rgba(200, 220, 255, 0.1)');
                    ctx.fillStyle = southPoleGradient;
                    ctx.fillRect(0, h*0.88, w, h*0.12);
                    
                    // 3. 主要地质特征 - 基于真实火星地形
                    const features = [
                        // 水手峡谷系统
                        { x: 0.4, y: 0.4, w: 0.25, h: 0.08, type: 'canyon', color: '#8b4513' },
                        // 奥林匹斯山
                        { x: 0.3, y: 0.25, w: 0.08, h: 0.06, type: 'volcano', color: '#a0522d' },
                        // 塔尔西斯火山群
                        { x: 0.35, y: 0.3, w: 0.15, h: 0.1, type: 'volcanic', color: '#cd853f' },
                        // 希腊盆地
                        { x: 0.7, y: 0.7, w: 0.2, h: 0.15, type: 'basin', color: '#8b0000' },
                        // 阿拉伯高地
                        { x: 0.15, y: 0.2, w: 0.2, h: 0.25, type: 'highland', color: '#d2691e' }
                    ];
                    
                    features.forEach(feature => {
                        if (feature.type === 'canyon') {
                            // 水手峡谷的详细绘制
                            ctx.strokeStyle = feature.color;
                            ctx.lineWidth = 3;
                            ctx.beginPath();
                            ctx.moveTo(feature.x * w, feature.y * h);
                            ctx.lineTo((feature.x + feature.w) * w, (feature.y + feature.h * 0.3) * h);
                            ctx.lineTo((feature.x + feature.w * 0.8) * w, (feature.y + feature.h) * h);
                            ctx.stroke();
                            
                            // 峡谷阴影
                            ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                            ctx.fillRect(feature.x * w, feature.y * h, feature.w * w, feature.h * h);
                        } else if (feature.type === 'volcano') {
                            // 火山锥形
                            const volcanoGradient = ctx.createRadialGradient(
                                feature.x * w, feature.y * h, 0,
                                feature.x * w, feature.y * h, Math.max(feature.w * w, feature.h * h) * 0.5
                            );
                            volcanoGradient.addColorStop(0, feature.color);
                            volcanoGradient.addColorStop(0.7, feature.color.replace(')', ', 0.6)').replace('rgb', 'rgba'));
                            volcanoGradient.addColorStop(1, feature.color.replace(')', ', 0.2)').replace('rgb', 'rgba'));
                            
                            ctx.fillStyle = volcanoGradient;
                            ctx.beginPath();
                            ctx.arc(feature.x * w, feature.y * h, Math.max(feature.w * w, feature.h * h) * 0.5, 0, Math.PI * 2);
                            ctx.fill();
                        } else {
                            // 其他地质特征
                            const featureGradient = ctx.createRadialGradient(
                                feature.x * w, feature.y * h, 0,
                                feature.x * w, feature.y * h, Math.max(feature.w * w, feature.h * h) * 0.5
                            );
                            featureGradient.addColorStop(0, feature.color);
                            featureGradient.addColorStop(1, feature.color.replace(')', ', 0.4)').replace('rgb', 'rgba'));
                            
                            ctx.fillStyle = featureGradient;
                            ctx.fillRect(
                                (feature.x - feature.w/2) * w, 
                                (feature.y - feature.h/2) * h, 
                                feature.w * w, 
                                feature.h * h
                            );
                        }
                    });
                    
                    // 4. 沙丘和风成地貌
                    ctx.globalAlpha = 0.6;
                    for(let i = 0; i < 100; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        const width = Math.random() * 30 + 10;
                        const height = Math.random() * 15 + 5;
                        
                        const duneGradient = ctx.createLinearGradient(x, y, x + width, y + height);
                        duneGradient.addColorStop(0, 'rgba(205, 133, 63, 0.4)');
                        duneGradient.addColorStop(0.5, 'rgba(184, 134, 11, 0.6)');
                        duneGradient.addColorStop(1, 'rgba(160, 82, 45, 0.3)');
                        
                        ctx.fillStyle = duneGradient;
                        ctx.beginPath();
                        ctx.ellipse(x, y, width, height, Math.random() * Math.PI, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 5. 陨石坑分布
                    ctx.globalAlpha = 0.5;
                    for(let i = 0; i < 80; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        const radius = Math.random() * 8 + 2;
                        
                        const craterGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
                        craterGradient.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
                        craterGradient.addColorStop(0.7, 'rgba(139, 69, 19, 0.3)');
                        craterGradient.addColorStop(1, 'rgba(205, 133, 63, 0.1)');
                        
                        ctx.fillStyle = craterGradient;
                        ctx.beginPath();
                        ctx.arc(x, y, radius, 0, Math.PI * 2);
                        ctx.fill();
                        
                        // 陨石坑边缘
                        ctx.strokeStyle = 'rgba(160, 82, 45, 0.6)';
                        ctx.lineWidth = 1;
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 6. 尘埃和大气效果
                    ctx.globalAlpha = 0.15;
                    const dustGradient = ctx.createLinearGradient(0, 0, 0, h);
                    dustGradient.addColorStop(0, 'rgba(255, 200, 150, 0.3)');
                    dustGradient.addColorStop(0.5, 'rgba(255, 165, 0, 0.2)');
                    dustGradient.addColorStop(1, 'rgba(255, 200, 150, 0.3)');
                    ctx.fillStyle = dustGradient;
                    ctx.fillRect(0, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isMercury) { /* ... ULTRA-REALISTIC MERCURY TEXTURE ... */
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // 超真实水星纹理系统 - 基于信使号探测器数据
                    
                    // 1. 基础地表 - 水星特有的灰褐色表面
                    const baseGradient = ctx.createLinearGradient(0, 0, 0, h);
                    baseGradient.addColorStop(0, '#8b7d6b');     // 北极
                    baseGradient.addColorStop(0.2, '#6b5d4b');   // 高纬度
                    baseGradient.addColorStop(0.4, '#5b4d3b');   // 中纬度
                    baseGradient.addColorStop(0.5, '#4b3d2b');   // 赤道
                    baseGradient.addColorStop(0.6, '#5b4d3b');   // 中纬度
                    baseGradient.addColorStop(0.8, '#6b5d4b');   // 高纬度
                    baseGradient.addColorStop(1, '#8b7d6b');     // 南极
                    ctx.fillStyle = baseGradient;
                    ctx.fillRect(0, 0, w, h);
                    
                    // 2. 大型陨石坑系统 - 水星的标志性特征
                    const majorCraters = [
                        // 卡洛里盆地 - 水星最大的陨石坑
                        { x: 0.35, y: 0.45, radius: 40, type: 'basin', color: '#3b2d1b' },
                        // 其他主要陨石坑
                        { x: 0.6, y: 0.3, radius: 25, type: 'crater', color: '#4b3d2b' },
                        { x: 0.2, y: 0.6, radius: 20, type: 'crater', color: '#4b3d2b' },
                        { x: 0.8, y: 0.7, radius: 18, type: 'crater', color: '#4b3d2b' },
                        { x: 0.15, y: 0.25, radius: 15, type: 'crater', color: '#4b3d2b' }
                    ];
                    
                    majorCraters.forEach(crater => {
                        if (crater.type === 'basin') {
                            // 卡洛里盆地的多环结构
                            for(let ring = 0; ring < 3; ring++) {
                                const ringRadius = crater.radius * (1 - ring * 0.3);
                                const ringGradient = ctx.createRadialGradient(
                                    crater.x * w, crater.y * h, ringRadius * 0.5,
                                    crater.x * w, crater.y * h, ringRadius
                                );
                                ringGradient.addColorStop(0, 'rgba(59, 45, 27, 0.8)');
                                ringGradient.addColorStop(0.7, 'rgba(75, 61, 43, 0.4)');
                                ringGradient.addColorStop(1, 'rgba(91, 77, 59, 0.1)');
                                
                                ctx.fillStyle = ringGradient;
                                ctx.beginPath();
                                ctx.arc(crater.x * w, crater.y * h, ringRadius, 0, Math.PI * 2);
                                ctx.fill();
                            }
                        } else {
                            // 普通陨石坑
                            const craterGradient = ctx.createRadialGradient(
                                crater.x * w, crater.y * h, 0,
                                crater.x * w, crater.y * h, crater.radius
                            );
                            craterGradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
                            // 安全地转换十六进制颜色值为rgba格式
                            const hexColor = crater.color.replace('#', '');
                            const r = parseInt(hexColor.substr(0, 2), 16);
                            const g = parseInt(hexColor.substr(2, 2), 16);
                            const b = parseInt(hexColor.substr(4, 2), 16);
                            craterGradient.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, 0.4)`);
                            craterGradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.1)`);
                            
                            ctx.fillStyle = craterGradient;
                            ctx.beginPath();
                            ctx.arc(crater.x * w, crater.y * h, crater.radius, 0, Math.PI * 2);
                            ctx.fill();
                            
                            // 陨石坑边缘
                            ctx.strokeStyle = 'rgba(107, 93, 75, 0.8)';
                            ctx.lineWidth = 2;
                            ctx.stroke();
                        }
                    });
                    
                    // 3. 中小型陨石坑分布
                    ctx.globalAlpha = 0.7;
                    for(let i = 0; i < 200; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        const radius = Math.random() * 12 + 2;
                        
                        const craterGradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
                        craterGradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
                        craterGradient.addColorStop(0.6, 'rgba(75, 61, 43, 0.3)');
                        craterGradient.addColorStop(1, 'rgba(107, 93, 75, 0.1)');
                        
                        ctx.fillStyle = craterGradient;
                        ctx.beginPath();
                        ctx.arc(x, y, radius, 0, Math.PI * 2);
                        ctx.fill();
                        
                        // 小陨石坑边缘
                        if (radius > 5) {
                            ctx.strokeStyle = 'rgba(91, 77, 59, 0.6)';
                            ctx.lineWidth = 1;
                            ctx.stroke();
                        }
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 4. 丘陵和山脉地形
                    ctx.globalAlpha = 0.4;
                    for(let i = 0; i < 50; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        const width = Math.random() * 40 + 10;
                        const height = Math.random() * 20 + 5;
                        
                        const hillGradient = ctx.createRadialGradient(x, y, 0, x, y, Math.max(width, height));
                        hillGradient.addColorStop(0, 'rgba(139, 121, 107, 0.6)');
                        hillGradient.addColorStop(0.7, 'rgba(107, 93, 75, 0.3)');
                        hillGradient.addColorStop(1, 'rgba(75, 61, 43, 0.1)');
                        
                        ctx.fillStyle = hillGradient;
                        ctx.beginPath();
                        ctx.ellipse(x, y, width, height, Math.random() * Math.PI, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 5. 表面纹理细节
                    ctx.globalAlpha = 0.3;
                    for(let i = 0; i < 1000; i++) {
                        const x = Math.random() * w;
                        const y = Math.random() * h;
                        
                        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(107, 93, 75, 0.4)' : 'rgba(75, 61, 43, 0.3)';
                        ctx.fillRect(x, y, 1, 1);
                    }
                    ctx.globalAlpha = 1.0;
                    
                    // 6. 温度梯度效果（面向太阳的一侧更热）
                    const tempGradient = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.3);
                    tempGradient.addColorStop(0, 'rgba(255, 200, 150, 0.1)');
                    tempGradient.addColorStop(0.5, 'rgba(255, 180, 120, 0.05)');
                    tempGradient.addColorStop(1, 'rgba(255, 160, 90, 0.0)');
                    
                    ctx.globalAlpha = 0.2;
                    ctx.fillStyle = tempGradient;
                    ctx.fillRect(0, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isSaturn) { /* ... ULTRA-REALISTIC SATURN TEXTURE ... */
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // 超真实土星纹理系统
                    
                    // 1. 基础大气层 - 多层渐变模拟土星氢氦大气
                    const baseGradient = ctx.createLinearGradient(0, 0, 0, h);
                    baseGradient.addColorStop(0, '#faf0e6');     // 极地淡色
                    baseGradient.addColorStop(0.15, '#f5e6d3');  // 高纬度
                    baseGradient.addColorStop(0.3, '#deb887');   // 中纬度
                    baseGradient.addColorStop(0.5, '#d2b48c');   // 赤道带
                    baseGradient.addColorStop(0.7, '#deb887');   // 中纬度
                    baseGradient.addColorStop(0.85, '#f5e6d3');  // 高纬度
                    baseGradient.addColorStop(1, '#faf0e6');     // 极地淡色
                    ctx.fillStyle = baseGradient;
                    ctx.fillRect(0, 0, w, h);
                    
                    // 2. 复杂的带状云系统 - 基于真实土星观测
                    const cloudBands = [
                        { y: 0.05, height: 0.03, color: '#e6d4c1', alpha: 0.6, type: 'high' },
                        { y: 0.08, height: 0.02, color: '#d4c4b0', alpha: 0.4, type: 'medium' },
                        { y: 0.12, height: 0.04, color: '#c4b4a0', alpha: 0.7, type: 'fast' },
                        { y: 0.18, height: 0.03, color: '#e6d4c1', alpha: 0.5, type: 'slow' },
                        { y: 0.23, height: 0.05, color: '#b4a490', alpha: 0.8, type: 'fast' },
                        { y: 0.30, height: 0.04, color: '#d4c4b0', alpha: 0.6, type: 'medium' },
                        { y: 0.36, height: 0.08, color: '#a49480', alpha: 0.9, type: 'equatorial' },
                        { y: 0.46, height: 0.06, color: '#b4a490', alpha: 0.8, type: 'fast' },
                        { y: 0.54, height: 0.04, color: '#d4c4b0', alpha: 0.6, type: 'medium' },
                        { y: 0.60, height: 0.05, color: '#c4b4a0', alpha: 0.7, type: 'fast' },
                        { y: 0.67, height: 0.03, color: '#e6d4c1', alpha: 0.5, type: 'slow' },
                        { y: 0.72, height: 0.04, color: '#b4a490', alpha: 0.8, type: 'fast' },
                        { y: 0.78, height: 0.03, color: '#d4c4b0', alpha: 0.4, type: 'medium' },
                        { y: 0.83, height: 0.02, color: '#e6d4c1', alpha: 0.6, type: 'high' },
                        { y: 0.87, height: 0.03, color: '#d4c4b0', alpha: 0.5, type: 'medium' },
                        { y: 0.92, height: 0.04, color: '#e6d4c1', alpha: 0.6, type: 'polar' }
                    ];
                    
                    cloudBands.forEach(band => {
                        const bandY = band.y * h;
                        const bandHeight = band.height * h;
                        
                        // 创建云带渐变
                        const bandGradient = ctx.createLinearGradient(0, bandY, 0, bandY + bandHeight);
                        bandGradient.addColorStop(0, band.color.replace(')', ', 0.1)').replace('rgb', 'rgba'));
                        bandGradient.addColorStop(0.5, band.color.replace(')', `, ${band.alpha})`).replace('rgb', 'rgba'));
                        bandGradient.addColorStop(1, band.color.replace(')', ', 0.1)').replace('rgb', 'rgba'));
                        
                        ctx.fillStyle = bandGradient;
                        ctx.fillRect(0, bandY, w, bandHeight);
                        
                        // 添加云带纹理细节
                        ctx.globalAlpha = band.alpha * 0.3;
                        for(let i = 0; i < 100; i++) {
                            const x = Math.random() * w;
                            const y = bandY + Math.random() * bandHeight;
                            const size = Math.random() * 3 + 1;
                            
                            const cloudGradient = ctx.createRadialGradient(x, y, 0, x, y, size);
                            cloudGradient.addColorStop(0, band.color);
                            cloudGradient.addColorStop(1, band.color.replace(')', ', 0)').replace('rgb', 'rgba'));
                            
                            ctx.fillStyle = cloudGradient;
                            ctx.fillRect(x - size, y - size, size * 2, size * 2);
                        }
                        ctx.globalAlpha = 1.0;
                    });
                    
                    // 3. 土星风暴系统
                    const storms = [
                        // 北半球风暴群
                        { x: 0.2, y: 0.25, radius: 15, color: '#cd853f', intensity: 0.7 },
                        { x: 0.7, y: 0.32, radius: 12, color: '#daa520', intensity: 0.6 },
                        { x: 0.4, y: 0.28, radius: 8, color: '#b8860b', intensity: 0.5 },
                        // 南半球风暴群
                        { x: 0.3, y: 0.65, radius: 18, color: '#cd853f', intensity: 0.8 },
                        { x: 0.8, y: 0.72, radius: 14, color: '#daa520', intensity: 0.6 },
                        { x: 0.6, y: 0.68, radius: 10, color: '#b8860b', intensity: 0.5 }
                    ];
                    
                    storms.forEach(storm => {
                        const stormX = storm.x * w;
                        const stormY = storm.y * h;
                        const stormRadius = storm.radius;
                        
                        // 创建风暴涡旋
                        const stormGradient = ctx.createRadialGradient(
                            stormX, stormY, 0,
                            stormX, stormY, stormRadius
                        );
                        stormGradient.addColorStop(0, storm.color.replace(')', `, ${storm.intensity})`).replace('rgb', 'rgba'));
                        stormGradient.addColorStop(0.5, storm.color.replace(')', `, ${storm.intensity * 0.5})`).replace('rgb', 'rgba'));
                        stormGradient.addColorStop(1, storm.color.replace(')', ', 0)').replace('rgb', 'rgba'));
                        
                        ctx.fillStyle = stormGradient;
                        ctx.beginPath();
                        ctx.arc(stormX, stormY, stormRadius, 0, Math.PI * 2);
                        ctx.fill();
                        
                        // 添加风暴螺旋结构
                        ctx.globalAlpha = storm.intensity * 0.4;
                        ctx.strokeStyle = storm.color;
                        ctx.lineWidth = 2;
                        
                        for(let spiral = 0; spiral < 3; spiral++) {
                            ctx.beginPath();
                            for(let angle = 0; angle < Math.PI * 4; angle += 0.1) {
                                const radius = (angle / (Math.PI * 4)) * stormRadius;
                                const x = stormX + Math.cos(angle + spiral * Math.PI * 2 / 3) * radius;
                                const y = stormY + Math.sin(angle + spiral * Math.PI * 2 / 3) * radius;
                                
                                if(angle === 0) ctx.moveTo(x, y);
                                else ctx.lineTo(x, y);
                            }
                            ctx.stroke();
                        }
                        ctx.globalAlpha = 1.0;
                    });
                    
                    // 4. 北极六边形风暴系统 - 土星的标志性特征
                    const hexagonCenterX = w * 0.5;
                    const hexagonCenterY = h * 0.08;
                    const hexagonRadius = w * 0.08;
                    
                    ctx.globalAlpha = 0.6;
                    ctx.strokeStyle = '#f4a460';
                    ctx.lineWidth = 3;
                    
                    // 绘制六边形边界
                    ctx.beginPath();
                    for(let i = 0; i <= 6; i++) {
                        const angle = (i / 6) * Math.PI * 2;
                        const x = hexagonCenterX + Math.cos(angle) * hexagonRadius;
                        const y = hexagonCenterY + Math.sin(angle) * hexagonRadius;
                        
                        if(i === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                    
                    // 添加六边形内部涡旋
                    const hexagonGradient = ctx.createRadialGradient(
                        hexagonCenterX, hexagonCenterY, 0,
                        hexagonCenterX, hexagonCenterY, hexagonRadius
                    );
                    hexagonGradient.addColorStop(0, 'rgba(244, 164, 96, 0.4)');
                    hexagonGradient.addColorStop(0.7, 'rgba(222, 184, 135, 0.2)');
                    hexagonGradient.addColorStop(1, 'rgba(205, 133, 63, 0.1)');
                    
                    ctx.fillStyle = hexagonGradient;
                    ctx.beginPath();
                    ctx.arc(hexagonCenterX, hexagonCenterY, hexagonRadius, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.globalAlpha = 1.0;
                    
                    // 5. 南极极地涡旋
                    const southPoleX = w * 0.5;
                    const southPoleY = h * 0.92;
                    const southPoleRadius = w * 0.06;
                    
                    const southPoleGradient = ctx.createRadialGradient(
                        southPoleX, southPoleY, 0,
                        southPoleX, southPoleY, southPoleRadius
                    );
                    southPoleGradient.addColorStop(0, 'rgba(250, 240, 230, 0.6)');
                    southPoleGradient.addColorStop(0.5, 'rgba(238, 203, 173, 0.3)');
                    southPoleGradient.addColorStop(1, 'rgba(222, 184, 135, 0.1)');
                    
                    ctx.fillStyle = southPoleGradient;
                    ctx.beginPath();
                    ctx.arc(southPoleX, southPoleY, southPoleRadius, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 6. 大气散射效果
                    ctx.globalAlpha = 0.15;
                    const atmosphereGradient = ctx.createLinearGradient(0, 0, 0, h);
                    atmosphereGradient.addColorStop(0, 'rgba(255, 248, 240, 0.3)');
                    atmosphereGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
                    atmosphereGradient.addColorStop(1, 'rgba(255, 248, 240, 0.3)');
                    ctx.fillStyle = atmosphereGradient;
                    ctx.fillRect(0, 0, w, h);
                    ctx.globalAlpha = 1.0;
                    
                    // 7. 环系统阴影模拟
                    ctx.globalAlpha = 0.2;
                    const ringShadowGradient = ctx.createLinearGradient(0, h * 0.4, 0, h * 0.6);
                    ringShadowGradient.addColorStop(0, 'rgba(139, 90, 43, 0.1)');
                    ringShadowGradient.addColorStop(0.5, 'rgba(160, 82, 45, 0.3)');
                    ringShadowGradient.addColorStop(1, 'rgba(139, 90, 43, 0.1)');
                    ctx.fillStyle = ringShadowGradient;
                    ctx.fillRect(0, h * 0.4, w, h * 0.2);
                    ctx.globalAlpha = 1.0;
                    
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isUranus) {
                // High-res Procedural Uranus Texture
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // Base color (pale cyan/blue)
                    ctx.fillStyle = '#b5e3e3';
                    ctx.fillRect(0, 0, w, h);

                    // Latitudinal banding（y 步长由循环体内的 bandHeight 累加，外部不再多跳 4 像素）
                    ctx.globalCompositeOperation = 'overlay';
                    ctx.globalAlpha = 0.15;
                    for(let y = 0; y < h;) {
                        ctx.fillStyle = (Math.random() > 0.5) ? '#ffffff' : '#88ccdd';
                        let bandHeight = Math.random() * 8 + 2;
                        ctx.fillRect(0, y, w, bandHeight);
                        y += bandHeight;
                    }

                    // Bright poles (Uranus has an extreme axial tilt, poles are often bright)
                    ctx.globalCompositeOperation = 'source-over';
                    let gradientTop = null;
                    if (ctx.createLinearGradient) {
                        gradientTop = ctx.createLinearGradient(0, 0, 0, h/4);
                        gradientTop.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
                        gradientTop.addColorStop(1, 'rgba(255, 255, 255, 0)');
                        ctx.fillStyle = gradientTop;
                        ctx.fillRect(0, 0, w, h/4);

                        
                        let gradientBot = ctx.createLinearGradient(0, h, 0, h - h/4);
                        gradientBot.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
                        gradientBot.addColorStop(1, 'rgba(255, 255, 255, 0)');
                        ctx.fillStyle = gradientBot;
                        ctx.fillRect(0, h - h/4, w, h/4);
                    }

                    // Subtle noise
                    ctx.globalAlpha = 0.05;
                    for(let i = 0; i < 20000; i++) {
                        ctx.fillStyle = Math.random() > 0.5 ? '#ffffff' : '#66aacc';
                        ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*2+1, Math.random()*2+1);
                    }
                    ctx.globalAlpha = 1.0;
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isNeptune) {
                // High-res Procedural Neptune Texture
                texture = createProceduralTexture(1024, 512, (ctx, w, h) => {
                    // Base color (deep ocean blue)
                    ctx.fillStyle = '#2b447a';
                    ctx.fillRect(0, 0, w, h);
                    
                    // Rich Latitudinal bands
                    ctx.globalCompositeOperation = 'overlay';
                    for(let y = 0; y < h; y += 2) {
                        ctx.globalAlpha = Math.random() * 0.3;
                        ctx.fillStyle = (Math.random() > 0.5) ? '#182b54' : '#4773c2';
                        let bandHeight = Math.random() * 6 + 2;
                        ctx.fillRect(0, y, w, bandHeight);
                        y += bandHeight;
                    }

                    ctx.globalCompositeOperation = 'source-over';
                    
                    // Great Dark Spot (approx at mid-southern latitude)
                    if (ctx.createRadialGradient) {
                        ctx.globalAlpha = 0.7;
                        const spotGradient = ctx.createRadialGradient(w*0.6, h*0.65, 0, w*0.6, h*0.65, h*0.08);
                        spotGradient.addColorStop(0, '#101b36');
                        spotGradient.addColorStop(1, 'rgba(16, 27, 54, 0)');
                        ctx.fillStyle = spotGradient;
                        // Draw an ellipse for the dark spot
                        ctx.save();
                        ctx.translate(w*0.6, h*0.65);
                        ctx.scale(2, 1);
                        ctx.beginPath();
                        ctx.arc(0, 0, h*0.06, 0, Math.PI*2);
                        ctx.fill();
                        ctx.restore();
                    }

                    // White cirrus clouds (methane ice clouds)
                    ctx.globalAlpha = 0.8;
                    ctx.fillStyle = '#ffffff';
                    for(let i = 0; i < 50; i++) {
                        let cx = Math.random() * w;
                        // Concentrate some clouds near the dark spot
                        if(i < 15) cx = w*0.6 + (Math.random()*w*0.1 - w*0.05);
                        let cy = Math.random() * h;
                        if(i < 15) cy = h*0.65 + (Math.random()*h*0.1 - h*0.05);
                        
                        let cloudWidth = Math.random() * 30 + 10;
                        let cloudHeight = Math.random() * 2 + 1;
                        ctx.fillRect(cx, cy, cloudWidth, cloudHeight);
                    }
                    
                    // Subtle noise
                    ctx.globalAlpha = 0.05;
                    for(let i = 0; i < 20000; i++) {
                        ctx.fillStyle = (Math.random() > 0.5) ? '#112244' : '#6688cc';
                        ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*2+1, Math.random()*2+1);
                    }
                    ctx.globalAlpha = 1.0;
                });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isPluto) { /* ... NO CHANGE IN TEXTURE LOGIC ... */
                texture = createProceduralTexture(128, 64, (ctx, w, h) => { /* Pluto */ ctx.fillStyle = '#8b7d6b'; ctx.fillRect(0,0,w,h); ctx.globalAlpha = 0.4; for(let i=0; i<80; i++) { ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(139,125,107,0.3)' : 'rgba(107,93,75,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); } ctx.globalAlpha = 1.0; ctx.fillStyle = 'rgba(150,140,125,0.8)'; for(let i=0; i<12; i++) { ctx.beginPath(); const cx = Math.random()*w; const cy = Math.random()*h; const rx = Math.random()*w*0.2 + w*0.05; const ry = Math.random()*h*0.15 + h*0.05; ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); ctx.fill(); } ctx.fillStyle = 'rgba(200,195,185,0.7)'; ctx.beginPath(); ctx.arc(w*0.7, h*0.3, w*0.08, 0, Math.PI*2); ctx.fill(); });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isCeres) { /* ... NO CHANGE IN TEXTURE LOGIC ... */
                texture = createProceduralTexture(128, 64, (ctx, w, h) => { /* Ceres */ ctx.fillStyle = '#8b7355'; ctx.fillRect(0,0,w,h); ctx.globalAlpha = 0.3; for(let i=0; i<100; i++) { ctx.fillStyle = (Math.random() > 0.6) ? 'rgba(120,100,70,0.4)' : 'rgba(80,60,40,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); } ctx.globalAlpha = 1.0; ctx.fillStyle = 'rgba(140,120,90,0.6)'; for(let i=0; i<8; i++) { ctx.beginPath(); const cx = Math.random()*w; const cy = Math.random()*h; const rx = Math.random()*w*0.15 + w*0.03; const ry = Math.random()*h*0.12 + h*0.03; ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); ctx.fill(); } ctx.fillStyle = 'rgba(160,145,120,0.5)'; ctx.beginPath(); ctx.arc(w*0.8, h*0.2, w*0.06, 0, Math.PI*2); ctx.fill(); });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isEris) { /* ... NO CHANGE IN TEXTURE LOGIC ... */
                texture = createProceduralTexture(128, 64, (ctx, w, h) => { /* Eris */ ctx.fillStyle = '#7b7b7b'; ctx.fillRect(0,0,w,h); ctx.globalAlpha = 0.3; for(let i=0; i<120; i++) { ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(100,100,100,0.3)' : 'rgba(60,60,60,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); } ctx.globalAlpha = 1.0; ctx.fillStyle = 'rgba(120,120,120,0.7)'; for(let i=0; i<15; i++) { ctx.beginPath(); const cx = Math.random()*w; const cy = Math.random()*h; const rx = Math.random()*w*0.1 + w*0.02; const ry = Math.random()*h*0.08 + h*0.02; ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); ctx.fill(); } ctx.fillStyle = 'rgba(150,150,150,0.6)'; ctx.beginPath(); ctx.arc(w*0.6, h*0.4, w*0.07, 0, Math.PI*2); ctx.fill(); });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isMakemake) { /* ... NO CHANGE IN TEXTURE LOGIC ... */
                texture = createProceduralTexture(128, 64, (ctx, w, h) => { /* Makemake */ ctx.fillStyle = '#9b8b7b'; ctx.fillRect(0,0,w,h); ctx.globalAlpha = 0.35; for(let i=0; i<90; i++) { ctx.fillStyle = (Math.random() > 0.6) ? 'rgba(140,120,100,0.4)' : 'rgba(90,70,50,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); } ctx.globalAlpha = 1.0; ctx.fillStyle = 'rgba(130,110,90,0.6)'; for(let i=0; i<10; i++) { ctx.beginPath(); const cx = Math.random()*w; const cy = Math.random()*h; const rx = Math.random()*w*0.12 + w*0.03; const ry = Math.random()*h*0.1 + h*0.03; ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); ctx.fill(); } ctx.fillStyle = 'rgba(150,130,110,0.5)'; ctx.beginPath(); ctx.arc(w*0.7, h*0.3, w*0.06, 0, Math.PI*2); ctx.fill(); });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isHaumea) { /* ... NO CHANGE IN TEXTURE LOGIC ... */
                texture = createProceduralTexture(128, 64, (ctx, w, h) => { /* Haumea */ ctx.fillStyle = '#8b7b6b'; ctx.fillRect(0,0,w,h); ctx.globalAlpha = 0.4; for(let i=0; i<85; i++) { ctx.fillStyle = (Math.random() > 0.55) ? 'rgba(130,110,90,0.4)' : 'rgba(80,60,40,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); } ctx.globalAlpha = 1.0; ctx.fillStyle = 'rgba(120,100,80,0.6)'; for(let i=0; i<9; i++) { ctx.beginPath(); const cx = Math.random()*w; const cy = Math.random()*h; const rx = Math.random()*w*0.13 + w*0.04; const ry = Math.random()*h*0.11 + h*0.04; ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); ctx.fill(); } ctx.fillStyle = 'rgba(140,120,100,0.5)'; ctx.beginPath(); ctx.arc(w*0.65, h*0.35, w*0.05, 0, Math.PI*2); ctx.fill(); });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            } else if (planetData.isTinyMoon || planetData.isNereid) { /* No survey map exists for these Hubble-only bodies, so they get a cratered surface in their own colour */
                const base = '#' + planetData.color.toString(16).padStart(6, '0');
                texture = createProceduralTexture(256, 128, (ctx, w, h) => { ctx.fillStyle = base; ctx.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const cx = Math.random() * w, cy = Math.random() * h, r = 2 + Math.random() * 12; ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx + r * 0.25, cy + r * 0.25, r * 0.8, 0, Math.PI * 2); ctx.fill(); } });
                planetMaterial = new THREE.MeshStandardMaterial({ map: texture, ...planetData.materialProps });
            }
            else { /* ... NO CHANGE ... */
                planetMaterial = new THREE.MeshStandardMaterial({ color: planetData.color, ...planetData.materialProps });
            }

            // 放大观察时球体轮廓要圆润：高画质 96×64 段，低画质保持 48 段
            const planetMesh = surfaceMesh(visualRadius, planetMaterial, lowDetailMode ? 48 : 96, lowDetailMode ? 48 : 64);
            planetMesh.name = planetData.name;
            const axes = BODY_AXES_KM[planetData.name];
            if (axes) planetMesh.scale.set(...axes).divideScalar(planetData.radiusMetric);
            if (upgrades.length && !saveDataEnabled) {
                planetMesh.onBeforeRender = () => {
                    const distance = moonPosition.setFromMatrixPosition(planetMesh.matrixWorld).distanceTo(camera.position);
                    const radius = visualRadius * planetMesh.matrixWorld.getMaxScaleOnAxis();
                    const pixels = innerHeight * camera.projectionMatrix.elements[5] * radius / distance;
                    if (trackedObject !== planetMesh && (isTransitioningCamera || pixels < 180)) return;
                    delete planetMesh.onBeforeRender;
                    for (const upgrade of upgrades) upgrade();
                };
            }
            planetMesh.userData = planetData; // This now contains metric data if available in planetData
            // 行星表面接收自己卫星的影子（如木卫一投在木星上的黑点）；卫星创建时会加入这个数组
            const planetOccluders = [];
            planetMesh.userData.eclipseOccluders = planetOccluders;
            if (planetData.isJupiter) {
                // Preserve detail in the bright zones. Extract only local structure
                // already in the cloud map, fading it out as texels become subpixel.
                planetMaterial.onBeforeCompile = shader => {
                    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
                        #ifdef USE_MAP
                            vec2 offset = vec2(1.5 / 2048.0, 1.5 / 1024.0);
                            vec3 neighbors = texture2D(map, vUv + offset).rgb + texture2D(map, vUv - offset).rgb
                                + texture2D(map, vUv + vec2(offset.x, -offset.y)).rgb
                                + texture2D(map, vUv + vec2(-offset.x, offset.y)).rgb;
                            vec3 nearby = mapTexelToLinear(vec4(0.25 * neighbors, 1.0)).rgb;
                            float detail = dot(diffuseColor.rgb - nearby, vec3(0.2126, 0.7152, 0.0722));
                            float strength = 1.0 - smoothstep(0.002, 0.008, fwidth(vUv.y));
                            diffuseColor.rgb *= 0.83 + strength * clamp(detail * 0.8, -0.12, 0.10);
                        #endif`);
                };
            }
            // Use the same surface map for both views. The approximate natural
            // palette retains some chroma from the bands as well as luminance.
            // Enhanced mode uses the original map with no colour remapping.
            if (planetData.isNeptune || planetData.isUranus) {
                planetMaterial.onBeforeCompile = shader => {
                    shader.uniforms.enhancedIceColors = shaderUniforms.enhancedIceColors;
                    shader.uniforms.iceBase = { value: planetData.isNeptune
                        ? new THREE.Vector3(0.265, 0.51, 0.62)
                        : new THREE.Vector3(0.34, 0.57, 0.60) };
                    shader.uniforms.mapLuma = { value: planetData.isNeptune ? 0.113 : 0.54 };
                    shader.fragmentShader = 'uniform bool enhancedIceColors; uniform vec3 iceBase; uniform float mapLuma;\n' +
                        shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
                            if (!enhancedIceColors) {
                                float cloudLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
                                float bands = clamp(1.0 + 0.52 * (cloudLuma / mapLuma - 1.0), 0.60, 1.65);
                                diffuseColor.rgb = mix(iceBase * bands, diffuseColor.rgb, 0.20);
                            }`);
                };
            }
            const systemLight = createSystemLight(planetMesh);
            addEclipseShadows(planetMaterial, planetOccluders, systemLight, true);
            
 
            
            // A very small lift keeps dwarf planets selectable on a dark background.
            if (planetData.type === "Dwarf Planet") {
                planetMaterial.emissive = new THREE.Color(planetData.color);
                planetMaterial.emissiveIntensity = 0.025;
            }

            // 地球独立云层（Phase 2）：在地球本体外套一个稍大一点的透明球，贴上 2k_earth_clouds.jpg
            // 云层会随地球本体一起旋转（因为是 planetMesh 的子物体）
            if (planetData.isEarth) {
                const cloudsTex = earthLayer(EXTRA_TEXTURES.earthClouds, upgrades, planetData);
                cloudsTex.encoding = THREE.sRGBEncoding;
                cloudsTex.wrapS = THREE.RepeatWrapping;
                cloudsTex.wrapT = THREE.RepeatWrapping;
                const cloudsMaterial = new THREE.MeshStandardMaterial({
                    map: cloudsTex,
                    alphaMap: cloudsTex,    // 同一张图既作色彩又作 alpha：白云不透明，黑色背景透明
                    transparent: true,
                    depthWrite: false,
                    opacity: 0.85,
                    roughness: 0.95,
                    metalness: 0.0
                });
                addEclipseShadows(cloudsMaterial, planetOccluders, systemLight);
                const cloudsMesh = surfaceMesh(visualRadius * 1.003, cloudsMaterial, 96, 64);
                cloudsMesh.name = "EarthClouds";
                cloudsMesh.castShadow = false;
                cloudsMesh.receiveShadow = false;
                planetMesh.add(cloudsMesh);
                // ✨ Phase 3.2：把云层引用挂到地球 mesh 上，让 animate() 中给云层加额外旋转
                planetMesh.userData.earthCloudsMesh = cloudsMesh;
            }

            const axialTiltGroup = new THREE.Object3D();
            orientEquator(axialTiltGroup, planetData);
            axialTiltGroup.add(planetMesh);

            // A numeric tap target needs no transparent mesh or draw call.
            if (visualRadius < 1.5) planetData.pickRadius = Math.max(visualRadius * 6, 2.5);


            // The orbit pivot carries the translation but no obliquity.
            const orbitPivot = new THREE.Object3D();
            scene.add(orbitPivot);
            orbitPivot.add(axialTiltGroup);

            // 给每颗行星与卫星一个确定性、错落自然的初始平近点角，避免每次刷新八大行星全排在 +X 轴一条直线上
            let phaseHash = 0;
            const nameStr = planetData.name || '';
            for (let c = 0; c < nameStr.length; c++) phaseHash = (phaseHash * 31 + nameStr.charCodeAt(c)) % 10007;
            const initialPlanetM = ((phaseHash * 2.399963) % (Math.PI * 2));

            celestialObjects.push({ /* ... NO CHANGE ... */
                isPlanet: true,
                mesh: planetMesh,
                pivot: orbitPivot,
                meanAnomaly: initialPlanetM,
                speed: planetData.speed,
                rotationSpeed: planetData.rotationSpeed,
                axialTiltGroup: axialTiltGroup,
                orbitRadius: planetData.orbitRadius, // Scene orbit radius
                eccentricity: planetData.e,
                // For info panel, data is on planetMesh.userData
                // Storing some here for direct access if ever needed, but primary source is userData
                displayName: planetData.displayName,
                type: planetData.type,
                radius: visualRadius // Scene radius
            });

            if (planetData.moons) { 
                planetData.moons.forEach(moonData => {
                    const moonVisualRadius = moonData.radius;
                    let moonTexture;
                    if (moonData.isMoon) { moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{ctx.fillStyle = '#b0b0b0';ctx.fillRect(0,0,w,h);ctx.globalAlpha=0.7;for(let i=0;i<80;i++){const cX=Math.random()*w,cY=Math.random()*h,cR=Math.random()*(w*0.04)+w*0.01;ctx.fillStyle=(Math.random()<0.6)?'rgba(80,80,80,0.6)':'rgba(160,160,160,0.4)';ctx.beginPath();ctx.arc(cX,cY,cR,0,2*Math.PI);ctx.fill();}ctx.globalAlpha=1.0;});}
                    else if (moonData.isIo) { moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{ctx.fillStyle = '#fdd835';ctx.fillRect(0,0,w,h);for(let i=0;i<20;i++){ctx.fillStyle=(Math.random()<0.5)?'rgba(200,50,0,0.7)':'rgba(50,50,50,0.6)';ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*w*0.05+w*0.02,0,2*Math.PI);ctx.fill();}}); }
                    else if (moonData.isEuropa) { moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{ctx.fillStyle = '#ddeeff';ctx.fillRect(0,0,w,h);ctx.strokeStyle='rgba(150,180,200,0.5)';ctx.lineWidth=1;for(let i=0;i<30;i++){ctx.beginPath();ctx.moveTo(Math.random()*w,Math.random()*h);ctx.lineTo(Math.random()*w,Math.random()*h);ctx.stroke();}}); }
                    else if (moonData.isGanymede) { moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{ctx.fillStyle = '#9090a0';ctx.fillRect(0,0,w,h);for(let i=0;i<40;i++){ctx.fillStyle=(Math.random()<0.6)?'rgba(60,60,70,0.5)':'rgba(150,150,160,0.3)';ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*w*0.04+w*0.01,0,2*Math.PI);ctx.fill();}}); }
                    else if (moonData.isCallisto) { moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{ctx.fillStyle = '#505055';ctx.fillRect(0,0,w,h);for(let i=0;i<100;i++){ctx.fillStyle='rgba(200,200,220,0.6)';ctx.beginPath();ctx.arc(Math.random()*w,Math.random()*h,Math.random()*w*0.02+w*0.005,0,2*Math.PI);ctx.fill();}}); }
                    else if (moonData.isTitan) {
                        moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{
                            ctx.fillStyle = '#d2a060';
                            ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.2;
                            for(let i=0; i<20; i++){
                                ctx.fillStyle = (Math.random() < 0.5) ? 'rgba(240,200,150,0.3)' : 'rgba(200,160,120,0.2)';
                                ctx.beginPath();
                                ctx.ellipse(Math.random()*w, Math.random()*h, Math.random()*w*0.2+w*0.1, Math.random()*h*0.15+h*0.05, Math.random()*Math.PI, 0, 2*Math.PI);
                                ctx.fill();
                            }
                            ctx.globalAlpha = 1.0;
                        });
                    } else if (moonData.isMimas) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#b8b8b8'; ctx.fillRect(0,0,w,h);
                            ctx.fillStyle = 'rgba(60,60,60,0.7)';
                            ctx.beginPath();
                            ctx.arc(w*0.3, h*0.5, w*0.2, 0, 2*Math.PI);
                            ctx.fill();
                            ctx.globalAlpha = 0.6;
                            for(let i=0; i<20; i++){ const cR=Math.random()*(w*0.05)+w*0.01; ctx.fillStyle='rgba(80,80,80,0.5)'; ctx.beginPath(); ctx.arc(Math.random()*w,Math.random()*h,cR,0,2*Math.PI); ctx.fill(); }
                            ctx.globalAlpha = 1.0;
                        });
                    } else if (moonData.isCharon) {
                        moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{
                            ctx.fillStyle = '#8b7d6b'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.4;
                            for(let i=0; i<60; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(139,125,107,0.3)' : 'rgba(107,93,75,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            ctx.fillStyle = 'rgba(150,140,125,0.6)';
                            for(let i=0; i<8; i++){ 
                                ctx.beginPath(); 
                                const cx = Math.random()*w; 
                                const cy = Math.random()*h; 
                                const rx = Math.random()*w*0.15 + w*0.03; 
                                const ry = Math.random()*h*0.12 + h*0.03; 
                                ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isMiranda) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#9fb3cc'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.4;
                            for(let i=0; i<40; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(120,140,160,0.4)' : 'rgba(80,100,120,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            // 添加一些地形特征
                            for(let i=0; i<3; i++){ 
                                ctx.fillStyle = 'rgba(100,120,140,0.5)';
                                ctx.beginPath(); 
                                const cx = Math.random()*w; 
                                const cy = Math.random()*h; 
                                const rx = Math.random()*w*0.15 + w*0.05; 
                                const ry = Math.random()*h*0.1 + h*0.03; 
                                ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isAriel) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#afc3dc'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.3;
                            for(let i=0; i<30; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(140,160,180,0.4)' : 'rgba(100,120,140,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            // 平坦的冰层表面
                            for(let i=0; i<5; i++){ 
                                ctx.fillStyle = 'rgba(160,180,200,0.4)';
                                ctx.beginPath(); 
                                ctx.ellipse(Math.random()*w, Math.random()*h, Math.random()*w*0.1+w*0.05, Math.random()*h*0.08+h*0.02, Math.random()*Math.PI, 0, 2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isUmbriel) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#7f8fa0'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.5;
                            for(let i=0; i<50; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(100,110,120,0.3)' : 'rgba(60,70,80,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            // 暗色表面
                            ctx.fillStyle = 'rgba(80,90,100,0.6)';
                            for(let i=0; i<8; i++){ 
                                ctx.beginPath(); 
                                ctx.arc(Math.random()*w, Math.random()*h, Math.random()*w*0.05+w*0.01, 0, 2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isTitania) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#bfd3e0'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.3;
                            for(let i=0; i<35; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(160,180,200,0.4)' : 'rgba(120,140,160,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            // 最大的天王星卫星
                            for(let i=0; i<6; i++){ 
                                ctx.fillStyle = 'rgba(150,170,190,0.5)';
                                ctx.beginPath(); 
                                ctx.ellipse(Math.random()*w, Math.random()*h, Math.random()*w*0.12+w*0.04, Math.random()*h*0.08+h*0.02, Math.random()*Math.PI, 0, 2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isOberon) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#8fa0b0'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.4;
                            for(let i=0; i<45; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(120,140,160,0.3)' : 'rgba(80,100,120,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            // 老化的表面
                            ctx.fillStyle = 'rgba(100,120,140,0.5)';
                            for(let i=0; i<10; i++){ 
                                ctx.beginPath(); 
                                ctx.arc(Math.random()*w, Math.random()*h, Math.random()*w*0.06+w*0.02, 0, 2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isTriton) {
                        moonTexture = createProceduralTexture(128,64,(ctx,w,h)=>{
                            ctx.fillStyle = '#b8c6db'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.2;
                            // 年轻的冰层表面
                            for(let i=0; i<25; i++){
                                ctx.fillStyle = (Math.random() < 0.5) ? 'rgba(200,210,220,0.3)' : 'rgba(160,180,200,0.2)';
                                ctx.beginPath();
                                ctx.ellipse(Math.random()*w, Math.random()*h, Math.random()*w*0.15+w*0.05, Math.random()*h*0.1+h*0.03, Math.random()*Math.PI, 0, 2*Math.PI);
                                ctx.fill();
                            }
                            ctx.globalAlpha = 1.0;
                            // 地质特征
                            ctx.fillStyle = 'rgba(150,170,190,0.6)';
                            for(let i=0; i<8; i++){ 
                                ctx.beginPath(); 
                                const cx = Math.random()*w; 
                                const cy = Math.random()*h; 
                                const rx = Math.random()*w*0.1 + w*0.02; 
                                const ry = Math.random()*h*0.08 + h*0.02; 
                                ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isNereid) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#8a9bb0'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.6;
                            for(let i=0; i<40; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(110,130,150,0.3)' : 'rgba(70,90,110,0.3)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            // 不规则形状的小卫星
                            ctx.fillStyle = 'rgba(90,110,130,0.5)';
                            for(let i=0; i<12; i++){ 
                                ctx.beginPath(); 
                                ctx.arc(Math.random()*w, Math.random()*h, Math.random()*w*0.04+w*0.01, 0, 2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    } else if (moonData.isHiaka || moonData.isNamaka) {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = moonData.isHiaka ? '#7b6b5b' : '#6b5b4b'; ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.3;
                            for(let i=0; i<25; i++){ ctx.fillStyle = (Math.random() > 0.5) ? 'rgba(130,110,90,0.3)' : 'rgba(80,60,40,0.2)'; ctx.fillRect(Math.random()*w, Math.random()*h, 1, 1); }
                            ctx.globalAlpha = 1.0;
                            ctx.fillStyle = 'rgba(120,100,80,0.5)';
                            for(let i=0; i<5; i++){ 
                                ctx.beginPath(); 
                                const cx = Math.random()*w; 
                                const cy = Math.random()*h; 
                                const rx = Math.random()*w*0.1 + w*0.02; 
                                const ry = Math.random()*h*0.08 + h*0.02; 
                                ctx.ellipse(cx,cy,rx,ry, Math.random()*Math.PI, 0,2*Math.PI); 
                                ctx.fill(); 
                            }
                        });
                    }
                     else {
                        moonTexture = createProceduralTexture(64,32,(ctx,w,h)=>{
                            ctx.fillStyle = '#' + (moonData.color ?? 0x777777).toString(16).padStart(6, '0');
                            ctx.fillRect(0,0,w,h);
                            ctx.globalAlpha = 0.5;
                            for(let i=0;i<10;i++){ ctx.fillStyle='rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.arc(Math.random()*w,Math.random()*h,Math.random()*w*0.1,0,2*Math.PI); ctx.fill(); }
                            ctx.globalAlpha = 1.0;
                        });
                    }

                    const moonMaterial = new THREE.MeshStandardMaterial({ map: moonTexture, ...moonData.materialProps });
                    const moonMesh = moonData.shapeModel || lowDetailMode
                        ? new THREE.Mesh(new THREE.SphereGeometry(moonVisualRadius, 16, 16), moonMaterial)
                        : surfaceMesh(moonVisualRadius, moonMaterial, 40, 28);
                    // Triaxial body: squash the sphere to the measured axis ratios (longest axis = the moon's radius)
                    if (moonData.ellipsoid) moonMesh.scale.set(1, moonData.ellipsoid[1] / moonData.ellipsoid[0], moonData.ellipsoid[2] / moonData.ellipsoid[0]);
                    moonMesh.name = moonData.name;
                    moonMesh.userData = moonData; // Contains metric data if available
                    moonData.focusMesh = moonMesh;
                    deferMoonMap(moonMesh);
                    // 卫星进入母星影子时会变暗（月食），同时它也会把影子投到母星上
                    addEclipseShadows(moonMaterial, [planetMesh], systemLight);
                    if (planetMesh.userData.eclipseOccluders && planetMesh.userData.eclipseOccluders.length < ECLIPSE_MAX_OCCLUDERS) planetMesh.userData.eclipseOccluders.push(moonMesh);
                    
 

                    const moonOrbitPivot = new THREE.Object3D();
                    if (moonData.name === 'Moon') {
                        // JPL mean elements, J2000 ecliptic. The calendar covers
                        // planets only, so this is an illustrative lunar orbit.
                        // https://ssd.jpl.nasa.gov/sats/elem/
                        const rad = Math.PI / 180;
                        moonOrbitPivot.rotation.set(5.16 * rad, 125.08 * rad, 0, 'YXZ');
                        moonOrbitPivot.rotateY(318.15 * rad);
                        orbitPivot.add(moonOrbitPivot);
                    } else {
                        axialTiltGroup.add(moonOrbitPivot);
                    }

                    moonOrbitPivot.add(moonMesh);

                    // Cap the tap target at 35% of the moon's orbital radius.
                    moonData.pickRadius = Math.min(Math.max(moonVisualRadius * 6, 0.15), (moonData.orbitRadius || 1) * 0.35);

                    let moonHash = 0;
                    const mStr = moonData.name || '';
                    for (let c = 0; c < mStr.length; c++) moonHash = (moonHash * 37 + mStr.charCodeAt(c)) % 10007;
                    celestialObjects.push({
                        isMoon: true,
                        mesh: moonMesh,
                        pivot: moonOrbitPivot,
                        meanAnomaly: (moonHash * 2.399963) % (Math.PI * 2),
                        speed: moonData.speed,
                        rotationSpeed: moonData.rotationSpeed || 0.001,
                        orbitRadius: moonData.orbitRadius, // Scene orbit radius
                        eccentricity: moonData.e || 0,
                        parentObject: planetMesh,
                        displayName: moonData.displayName,
                        type: moonData.type,
                        radius: moonVisualRadius // Scene radius
                    });

                    const moonOrbitLineMat = new THREE.LineBasicMaterial({ color: 0x444444, transparent: true, opacity: 0.3 });
                    const moonOrbitGeom = ellipseGeometry(moonData.orbitRadius, moonData.e || 0);
                    const moonOrbitLine = new THREE.Line(moonOrbitGeom, moonOrbitLineMat);
                    moonOrbitLine.rotation.x = Math.PI / 2;
                    moonOrbitPivot.add(moonOrbitLine);
                    
                    // Store moon orbit line reference for glow toggle
                    moonOrbitLine.userData = { isMoonOrbit: true };
                    orbitLines.push(moonOrbitLine);
                    const moonEntry = celestialObjects.find(o => o.mesh && o.mesh.name === moonData.name && o.isMoon);
                    if (moonEntry) moonEntry.orbitLine = moonOrbitLine;
                });
            }


            if (planetData.hasAtmosphere) {
                const atmosphereMaterial = new THREE.ShaderMaterial({
                    uniforms: {
                        glowColor: { value: new THREE.Color(planetData.isEarth ? 0x469eff : planetData.atmosphereColor) },
                        viewVector: { value: camera.position }
                    },
                    vertexShader: `
                        varying vec3 vNormalWorld;
                        varying vec3 vPositionWorld;
                        void main() {
                            vNormalWorld = normalize( mat3(modelMatrix[0].xyz, modelMatrix[1].xyz, modelMatrix[2].xyz) * normal );
                            vPositionWorld = (modelMatrix * vec4( position, 1.0 )).xyz;
                            gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
                        }
                    `,
                    fragmentShader: `
                        uniform vec3 glowColor;
                        uniform vec3 viewVector;
                        varying vec3 vNormalWorld;
                        varying vec3 vPositionWorld;
                        void main() {
                            vec3 viewDirection = normalize(viewVector - vPositionWorld);
                            vec3 outward = normalize(vNormalWorld);
                            vec3 sunward = normalize(-vPositionWorld);
                            float cosine = clamp(dot(outward, viewDirection), 0.0, 1.0);
                            float rim = pow(1.0 - cosine, 3.6);
                            float sunlit = smoothstep(-0.18, 0.28, dot(outward, sunward));
                            float intensity = rim * mix(0.015, 0.68, sunlit);
                            ${planetData.isEarth ? `
                            // A narrow airglow along the sunlit limb and a softer inner veil.
                            float horizon = 1.0 - cosine;
                            intensity += sunlit * (0.16 * horizon * horizon + 0.22 * pow(horizon, 12.0));` : ''}
                            gl_FragColor = vec4(glowColor, intensity);
                        }
                    `,
                    side: THREE.FrontSide,
                    blending: THREE.AdditiveBlending,
                    transparent: true,
                    depthWrite: false
                });
                const atmosphereMesh = surfaceMesh(visualRadius * planetData.atmosphereScale, atmosphereMaterial, 48, 48);
                // 设置大气层mesh的userData，与主行星相同，这样点击大气层时也能显示信息卡片
                atmosphereMesh.userData = planetData;
                planetMesh.add(atmosphereMesh);
                if (earthNight && !lowDetailMode && !saveDataEnabled && renderer.capabilities.isWebGL2 &&
                    (!deviceMemory || deviceMemory > 4) && (!hardwareThreads || hardwareThreads > 2) &&
                    !/^(slow-)?2g$/.test(navigator.connection?.effectiveType || '')) {
                    earthFocus = { mesh: planetMesh, night: earthNight, clouds: planetMesh.userData.earthCloudsMesh,
                        atmosphere: atmosphereMesh, occluders: planetOccluders, brightness: systemLight.display };
                }
            }


            if (planetData.hasRings) { 
                const km = visualRadius / planetData.radiusMetric;
                const [ringInner, ringOuter] = RING_BOUNDS_KM[planetData.name].map(r => r * km);
                let ringMaterial;
                const ringSegments = 128; // 环的角向分段数（越多越圆滑）

                const ringGeometry = new THREE.RingGeometry(ringInner, ringOuter, ringSegments);
                switch (planetData.ringType) {
                    case "saturn": {
                        const ringTex = new THREE.TextureLoader().load(EXTRA_TEXTURES.saturnRing,
                            undefined, undefined,
                            () => {
                                console.warn(`Ring map unavailable: ${EXTRA_TEXTURES.saturnRing}`);
                                const fallback = createRingMaterial('saturn', visualRadius);
                                ringMaterial.map = fallback.map;
                                ringMaterial.alphaMap = null;
                                ringMaterial.needsUpdate = true;
                                ringTex.dispose();
                                fallback.dispose();
                                planetData.surfaceFallback = true;
                                refreshAssetNote();
                            }
                        );
                        ringTex.encoding = THREE.sRGBEncoding;
                        ringMaterial = new THREE.MeshBasicMaterial({
                            map: ringTex,
                            // PNG alpha already stores the gaps and translucency.
                            transparent: true,
                            side: THREE.DoubleSide,
                            depthWrite: false
                        });
                        break;
                    }
                        
                    case "haumea":
                        ringMaterial = new THREE.MeshBasicMaterial({
                            color: 0xaaa498, transparent: true, opacity: 0.47,
                            side: THREE.DoubleSide, depthWrite: false
                        });
                        break;
                    default:
                        ringMaterial = createRingMaterial(planetData.ringType, visualRadius);
                }

                // Radial maps use U for radius and V for azimuth.
                {
                    const pos = ringGeometry.attributes.position;
                    const uv = ringGeometry.attributes.uv;
                    const v3 = new THREE.Vector3();
                    for (let i = 0; i < pos.count; i++) {
                        v3.fromBufferAttribute(pos, i);
                        const r = v3.length();
                        const theta = Math.atan2(v3.y, v3.x) / (Math.PI * 2) + 0.5;
                        uv.setXY(i, (r - ringInner) / Math.max(1e-5, ringOuter - ringInner), theta);
                    }
                    uv.needsUpdate = true;
                }
                
                const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
                // 行星投在自己环上的影子（土星照片里最经典的那块暗区）
                addEclipseShadows(ringMaterial, [planetMesh], systemLight, false, planetData.isSaturn);
                systemLight.ring = ringMesh;
                ringMesh.rotation.x = Math.PI / 2;
                // 光环挂在 axialTiltGroup 上（已随行星赤道倾角倾斜，与规则卫星轨道严格共面，且不会随行星表面高速自转而乱甩）
                axialTiltGroup.add(ringMesh);
                const ringOwner = celestialObjects.find(o => o.mesh === planetMesh);
                if (ringOwner) ringOwner.ringMesh = ringMesh;
            }
            const orbitLineGeometry = ellipseGeometry(planetData.orbitRadius, planetData.e || 0);
            const orbitLineMaterial = new THREE.LineBasicMaterial({ color: 0x282828, transparent: true, opacity: 0.25 });
            const orbitLine = new THREE.Line(orbitLineGeometry, orbitLineMaterial);
            orbitLine.rotation.x = Math.PI / 2;
            scene.add(orbitLine);
            
            // Store orbit line reference for glow toggle
            orbitLine.userData = { isPlanetOrbit: true };
            orbitLines.push(orbitLine);
            const planetEntry = celestialObjects.find(o => o.mesh === planetMesh);
            if (planetEntry) planetEntry.orbitLine = orbitLine;

            // 真实比例模式下行星太小看不见：加一个固定屏幕大小的圆圈标记和名字，点它也能聚焦
            planetData.focusMesh = planetMesh;
            const enMarkerLabel = planetData.displayName || planetData.name;
            const zhMarkerLabel = window.SkyCatalog ? window.SkyCatalog.getSolarZh(enMarkerLabel) : '';
            const initMarkerLabel = window.UI_LANG === 'zh' && zhMarkerLabel ? zhMarkerLabel : SiteLanguage.t(enMarkerLabel);
            const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: getMarkerTexture(initMarkerLabel), depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false }));
            marker.center.set(0.125, 0.5);
            marker.scale.set(0.16, 0.04, 1);
            marker.renderOrder = 10;
            marker.userData = planetData;
            marker.name = planetData.name + '_marker';
            marker.visible = scaleMode !== 'artistic';
            axialTiltGroup.add(marker);
            planetMarkers.push(marker);
        }

        // 标记贴图：左边一个空心圆圈，右边是名字（画在一张 256×64 的画布上）
        function getMarkerTexture(label) {
            const canvas = document.createElement('canvas');
            canvas.width = 256; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.strokeStyle = 'rgba(255, 214, 120, 0.95)';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(32, 32, 12, 0, Math.PI * 2); ctx.stroke();
            ctx.font = '600 26px Inter, "Segoe UI", sans-serif';
            ctx.fillStyle = 'rgba(240, 236, 226, 0.95)';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 4;
            ctx.fillText(label, 56, 33);
            const texture = new THREE.CanvasTexture(canvas);
            texture.encoding = THREE.sRGBEncoding;
            return texture;
        }

        // Write a complete RGBA buffer once per ring. Preserve the original
        // sampling order, fine radial gaps and per-pixel opacity noise.
        function createRingTexture(draw) {
            return createProceduralTexture(1024, 64, (ctx, w, h) => {
                const image = ctx.createImageData(w, h);
                const pixels = image.data;
                draw((x, y, r, g, b, alpha) => {
                    const i = (y * w + x) * 4;
                    pixels[i] = r;
                    pixels[i + 1] = g;
                    pixels[i + 2] = b;
                    pixels[i + 3] = Math.round(alpha * 255);
                }, w, h);
                ctx.putImageData(image, 0, 0);
            });
        }

        function createRingMaterial(ringType, planetRadius) {
            let ringTexture;
            
            switch (ringType) {
                case "saturn":
                    // 土星环 - 明亮复杂，多层结构
                    ringTexture = createRingTexture((pixel, w, h) => {
                        const baseColor = new THREE.Color(0xad9f84);
                        for (let x = 0; x < w; x++) {
                            let radialPosition = x / w;
                            let alpha = 0.6;
                            let r = baseColor.r, g = baseColor.g, b = baseColor.b;

                            // 卡西尼环缝
                            if (radialPosition > 0.65 && radialPosition < 0.72) {
                                alpha *= 0.1;
                            } else if (radialPosition > 0.3 && radialPosition < 0.6) {
                                alpha *= 1.1;
                                r *= 1.05; g *= 1.05; b *= 1.05;
                            } else {
                                alpha *= 0.9;
                                r *= 0.95; g *= 0.95; b *= 0.95;
                            }
                            
                            r = Math.max(0, Math.min(1, r));
                            g = Math.max(0, Math.min(1, g));
                            b = Math.max(0, Math.min(1, b));

                            for (let y = 0; y < h; y++) {
                                let noiseVal = Math.random() * 0.4 - 0.2;
                                const currentAlpha = THREE.MathUtils.clamp(alpha + noiseVal * 0.2, 0.05, 0.8);
                                const currentR = THREE.MathUtils.clamp(r + noiseVal * 0.1, 0.0, 1.0);
                                const currentG = THREE.MathUtils.clamp(g + noiseVal * 0.1, 0.0, 1.0);
                                const currentB = THREE.MathUtils.clamp(b + noiseVal * 0.1, 0.0, 1.0);
                                pixel(x, y, Math.floor(currentR*255), Math.floor(currentG*255), Math.floor(currentB*255), currentAlpha);
                            }
                        }
                    });
                    break;
                    
                case "uranus":
                    // 天王星环 - 暗淡，由暗色物质组成
                    ringTexture = createRingTexture((pixel, w, h) => {
                        for (let x = 0; x < w; x++) {
                            let radialPosition = x / w;
                            let alpha = 0.15; // 非常暗淡
                            
                            // 天王星环的多个细环
                            if (radialPosition > 0.2 && radialPosition < 0.25) alpha = 0.3;
                            else if (radialPosition > 0.35 && radialPosition < 0.4) alpha = 0.25;
                            else if (radialPosition > 0.5 && radialPosition < 0.55) alpha = 0.35;
                            else if (radialPosition > 0.7 && radialPosition < 0.75) alpha = 0.2;
                            else if (radialPosition > 0.85 && radialPosition < 0.9) alpha = 0.15;
                            else alpha = 0.05;
                            
                            for (let y = 0; y < h; y++) {
                                let noiseVal = Math.random() * 0.1 - 0.05;
                                const currentAlpha = THREE.MathUtils.clamp(alpha + noiseVal, 0.01, 0.4);
                                pixel(x, y, Math.floor(100 + noiseVal * 20), Math.floor(120 + noiseVal * 20), Math.floor(140 + noiseVal * 20), currentAlpha);
                            }
                        }
                    });
                    break;
                    
                case "neptune":
                    // 海王星环 - 非常暗淡，有明亮的弧段
                    ringTexture = createRingTexture((pixel, w, h) => {
                        for (let x = 0; x < w; x++) {
                            let radialPosition = x / w;
                            let alpha = 0.08; // 极其暗淡
                            
                            // 亚当斯环（包含弧段）
                            if (radialPosition > 0.4 && radialPosition < 0.45) {
                                // 模拟弧段 - 某些区域更亮
                                const arcAngle = (x / w) * Math.PI * 8;
                                if (Math.sin(arcAngle) > 0.7) {
                                    alpha = 0.4; // 明亮的弧段
                                } else {
                                    alpha = 0.1;
                                }
                            }
                            // 其他环
                            else if (radialPosition > 0.6 && radialPosition < 0.65) alpha = 0.12;
                            else if (radialPosition > 0.8 && radialPosition < 0.85) alpha = 0.08;
                            else alpha = 0.02;
                            
                            for (let y = 0; y < h; y++) {
                                let noiseVal = Math.random() * 0.05 - 0.025;
                                const currentAlpha = THREE.MathUtils.clamp(alpha + noiseVal, 0.01, 0.5);
                                pixel(x, y, Math.floor(80 + noiseVal * 20), Math.floor(100 + noiseVal * 20), Math.floor(160 + noiseVal * 30), currentAlpha);
                            }
                        }
                    });
                    break;
                    
                case "jupiter":
                    // 木星环 - 非常暗淡的尘埃环
                    ringTexture = createRingTexture((pixel, w, h) => {
                        for (let x = 0; x < w; x++) {
                            let radialPosition = x / w;
                            let alpha = 0.03; // 几乎透明
                            
                            // 木星环的主要部分
                            if (radialPosition > 0.7 && radialPosition < 0.9) {
                                alpha = 0.08;
                            } else if (radialPosition > 0.4 && radialPosition < 0.6) {
                                alpha = 0.05;
                            } else {
                                alpha = 0.01;
                            }
                            
                            for (let y = 0; y < h; y++) {
                                let noiseVal = Math.random() * 0.02 - 0.01;
                                const currentAlpha = THREE.MathUtils.clamp(alpha + noiseVal, 0.005, 0.1);
                                pixel(x, y, Math.floor(150 + noiseVal * 30), Math.floor(140 + noiseVal * 30), Math.floor(120 + noiseVal * 30), currentAlpha);
                            }
                        }
                    });
                    break;
                    
                default:
                    // 默认土星环
                    ringTexture = createRingTexture((pixel, w, h) => {
                        const baseColor = new THREE.Color(0xad9f84);
                        for (let x = 0; x < w; x++) {
                            let radialPosition = x / w;
                            let alpha = 0.6;
                            let r = baseColor.r, g = baseColor.g, b = baseColor.b;
                            
                            if (radialPosition > 0.65 && radialPosition < 0.72) alpha *= 0.1;
                            else if (radialPosition > 0.3 && radialPosition < 0.6) {
                                alpha *= 1.1; r *= 1.05; g *= 1.05; b *= 1.05;
                            } else {
                                alpha *= 0.9; r *= 0.95; g *= 0.95; b *= 0.95;
                            }
                            
                            for (let y = 0; y < h; y++) {
                                let noiseVal = Math.random() * 0.4 - 0.2;
                                const currentAlpha = THREE.MathUtils.clamp(alpha + noiseVal * 0.2, 0.05, 0.8);
                                pixel(x, y, Math.floor(r*255), Math.floor(g*255), Math.floor(b*255), currentAlpha);
                            }
                        }
                    });
            }
            
            return new THREE.MeshStandardMaterial({
                map: ringTexture,
                side: THREE.DoubleSide,
                transparent: true,
                alphaTest: 0.01,
                roughness: 0.95,
                metalness: 0.02
            });
        }

        function createSmallBodySurfaceTexture(baseColor, textureSize = 128, random = Math.random) {
            const canvas = document.createElement('canvas');
            canvas.width = textureSize;
            canvas.height = textureSize;
            const ctx = canvas.getContext('2d');
            const color = new THREE.Color(baseColor);
            const baseR = Math.floor(color.r * 255);
            const baseG = Math.floor(color.g * 255);
            const baseB = Math.floor(color.b * 255);
            ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
            ctx.fillRect(0, 0, textureSize, textureSize);
            for (let i = 0; i < 900; i++) {
                const x = random() * textureSize;
                const y = random() * textureSize;
                const brightness = 0.55 + random() * 0.75;
                const alpha = 0.18 + random() * 0.32;
                ctx.fillStyle = `rgba(${Math.min(255, baseR * brightness)}, ${Math.min(255, baseG * brightness)}, ${Math.min(255, baseB * brightness)}, ${alpha})`;
                ctx.fillRect(x, y, 1 + random() * 2, 1 + random() * 2);
            }
            for (let i = 0; i < 26; i++) {
                const x = random() * textureSize;
                const y = random() * textureSize;
                const r = 3 + random() * 13;
                const gradient = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r);
                gradient.addColorStop(0, `rgba(${Math.min(255, baseR * 1.35)}, ${Math.min(255, baseG * 1.35)}, ${Math.min(255, baseB * 1.35)}, 0.36)`);
                gradient.addColorStop(0.45, `rgba(${baseR * 0.55}, ${baseG * 0.55}, ${baseB * 0.55}, 0.42)`);
                gradient.addColorStop(1, `rgba(${baseR * 0.25}, ${baseG * 0.25}, ${baseB * 0.25}, 0)`);
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(x, y, r, 0, Math.PI * 2);
                ctx.fill();
            }
            const texture = new THREE.CanvasTexture(canvas);
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.repeat.set(1.8, 1.2);
            texture.encoding = THREE.sRGBEncoding;
            return texture;
        }

        // 改进的小行星几何体生成函数
        function createEnhancedAsteroidGeometry(size, random) {
            // Preserve the belt's seeded sequence, including its material choices.
            const seed = random();
            let phase = seed * 19;
            const vertices = 11 * 9;
            for (let i = 0; i < Math.floor(vertices * .3); i++) {
                phase += Math.floor(random() * vertices) * .017 + (1.08 + random() * .22) * .73;
            }
            return rockSurface(size, seed, phase * .11, 10, 8);
        }

        function rockSurface(size, seed, phase, w, h) {
            const geometry = new THREE.SphereGeometry(size, w, h);
            geometry.userData = {seed, phase};
            const {position, normal} = geometry.attributes;
            const direction = new THREE.Vector3();
            const shape = new THREE.Vector3(1.06 + .09 * Math.sin(seed * 11.3), .85 + .08 * Math.cos(seed * 7.1), 1);
            for (let i = 0; i < position.count; i++) {
                // UVs split the seam and poles. Give duplicates the same
                // position, and sample relief by direction at both resolutions.
                const row = Math.floor(i / (w + 1));
                const col = i % (w + 1);
                const source = row === 0 || row === h || col === w ? row * (w + 1) : i;
                if (i !== source) {
                    position.copyAt(i, position, source);
                    continue;
                }
                const {x,y,z} = direction.fromBufferAttribute(position, i).normalize();
                let relief = .11 * Math.sin(x * 3.2 + y * 3.7 + z * 2.7 + phase)
                    + .054 * Math.sin(x * 6.3 - y * 5.7 + z * 4.5 + phase * 1.7)
                    + .025 * Math.cos(x * 11.1 + y * 8.7 - z * 10.9 + phase * .63);
                if (w > 10) {
                    relief += .018 * Math.sin(22*x + 7*y) * Math.cos(26*z + 12*x + phase)
                        + .012 * Math.sin(49*y - 34*z + phase) * Math.cos(53*x + 19*z);
                }
                direction.multiply(shape).multiplyScalar(size * (1 + relief));
                position.setXYZ(i, direction.x, direction.y, direction.z);
            }
            geometry.computeVertexNormals();
            const sum = new THREE.Vector3();
            for (let row = 0; row <= h; row++) {
                const first = row * (w + 1);
                const step = row === 0 || row === h ? 1 : w;
                sum.set(0, 0, 0);
                for (let j = first; j <= first + w; j += step) sum.add(direction.fromBufferAttribute(normal, j));
                sum.normalize();
                for (let j = first; j <= first + w; j += step) normal.setXYZ(j, sum.x, sum.y, sum.z);
            }
            geometry.computeBoundingSphere();
            return geometry;
        }

        // A small tiled height map adds grains only at inspection distance.
        function rockGrain(seed) {
            const random = beltRandom(Math.floor(seed * 0xffffffff));
            const width = 256;
            const pixels = new Uint8Array(width * width * 4);
            for (let i = 0; i < pixels.length; i += 4) {
                const value = 255 * (.58 * random() + .42 * random());
                pixels[i] = pixels[i + 1] = pixels[i + 2] = value;
                pixels[i + 3] = 255;
            }
            const map = new THREE.DataTexture(pixels, width, width);
            map.wrapS = map.wrapT = THREE.RepeatWrapping;
            map.magFilter = THREE.LinearFilter;
            map.minFilter = THREE.LinearMipmapLinearFilter;
            map.generateMipmaps = true;
            map.needsUpdate = true;
            return map;
        }

        // Draw only the visited rock outside the shared instanced belt. Its
        // orbit and surface seed stay the same even under mobile load shedding.
        let voyageRock = null;
        function focusVoyageRock(body) {
            const {mesh, pivot} = body;
            const {geometry, material} = mesh;
            const {seed, phase} = geometry.userData;
            const priority = mesh.userData.runtimePriority;
            voyageRock = mesh;
            mesh.userData.runtimePriority = true;
            mesh.geometry = rockSurface(geometry.parameters.radius, seed, phase, 64, 48);
            mesh.material = material.clone();
            mesh.material.color.setHex(0xaaa19b);
            mesh.material.bumpMap = rockGrain(seed);
            mesh.material.bumpScale = .001;
            if (asteroidBatching) {
                pivot.visible = true;
                scene.add(pivot);
            }
            return () => {
                if (asteroidBatching) {
                    scene.remove(pivot);
                    pivot.visible = false;
                }
                mesh.geometry.dispose();
                mesh.material.bumpMap.dispose();
                mesh.material.dispose();
                mesh.geometry = geometry;
                mesh.material = material;
                mesh.userData.runtimePriority = priority;
                voyageRock = null;
            };
        }
        
        // 改进的小行星材质生成函数
        function createEnhancedAsteroidMaterial(size, random) {
            // 真实的小行星颜色（灰褐色系）
            const colorVariations = [
                0x4a453f, // 深灰褐色
                0x5a4f45, // 灰褐色
                0x6a594f, // 浅灰褐色
                0x4a4a4a, // 中灰色
                0x5a5550, // 暖灰色
                0x3a3a35, // 深灰色
                0x4a4842  // 暗褐色
            ];
            
            const baseColor = colorVariations[Math.floor(random() * colorVariations.length)];
            
            return new THREE.MeshStandardMaterial({
                color: baseColor,
                map: createSmallBodySurfaceTexture(baseColor, 128, random),
                roughness: 0.92 + random() * 0.06,
                metalness: 0.0 + random() * 0.03,
            });
        }

        // The same textured sphere is often a dot in the overview and fills
        // the screen during inspection. Allocate its dense mesh only on approach.
        const surfaceLevels = [];
        function surfaceMesh(radius, material, width, height) {
            const preview = new THREE.SphereGeometry(radius, 16, 12);
            const mesh = new THREE.Mesh(preview, material);
            surfaceLevels.push({mesh, radius, preview, width, height, full: null});
            return mesh;
        }

        // Mount the Earth material only after an actual desktop focus. During
        // scale handoffs each view still gets its own local eye and light.
        // Capture only wheel-in over the visible Earth or its focused view.
        let earthWheel=null, atlasOpen=false, atlasUnavailable=false, lastEarthClose=-Infinity;
        // Continue outward only after OrbitControls has exhausted its own zoom.
        // Do not claim a planet link, pinch-zoom, the atlas, or an embedded view.
        let galaxyLoad=null,edgeIntent=0,edgeAt=0,priorZoomSpeed;
        function showWheelHint(show){
            document.getElementById('wheel-galaxy-hint')?.remove();
            if(!show||touchViewport.matches||window.self!==window.top||window.INITIAL_PLANET||
                document.body.matches('.embed-mode,.clean-view-mode')||window.SolarJourney?.active())return;
            const copy={en:'Keep scrolling out to the Milky Way',zh:'继续向外滚动，飞向银河系',
                es:'Sigue alejándote para ver la Vía Láctea',pt:'Continue a afastar para ver a Via Láctea',
                fr:'Dézoomez encore pour voir la Voie lactée',vi:'Cuộn ra xa hơn để thấy Ngân Hà'};
            const hint=document.createElement('div');
            hint.id='wheel-galaxy-hint';hint.translate=false;
            hint.textContent=copy[window.SiteLanguage?.read()]||copy.en;
            hint.style.cssText='position:fixed;z-index:8;left:50%;bottom:43px;transform:translateX(-50%);pointer-events:none;color:#f2d09b;font-size:13px;line-height:1.5;text-shadow:0 1px 5px #000,0 1px 9px #000;white-space:nowrap';
            document.body.append(hint);
            setTimeout(()=>hint.remove(),4300);
        }
        function restoreOrbitSpeed(){
            if(priorZoomSpeed!==undefined){controls.zoomSpeed=priorZoomSpeed;priorZoomSpeed=undefined;}
        }
        function outwardWheel(e) {
            const now=performance.now(), dy=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?400:1);
            if(galaxyLoad && dy<0)galaxyLoad.cancelled=true;
            if(dy<=0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.buttons||e.defaultPrevented||
                Math.abs(e.deltaX)>Math.abs(e.deltaY)||activeScaleFlight||isTransitioningCamera||observingEarth||
                atlasOpen||sceneStopped||document.hidden||!controls.enabled||!controls.enableZoom||
                window.SolarJourney?.active()||window.self!==window.top||window.INITIAL_PLANET||
                touchViewport.matches||document.body.classList.contains('embed-mode')||document.querySelector('dialog[open]')){
                edgeIntent=0;return;
            }
            const range=camera.position.distanceTo(controls.target)/controls.maxDistance;
            if(range<.998){
                // At the outer orbits the old fixed 5% step took dozens of
                // detents. Leave small touchpad steps and close-ups alone.
                edgeIntent=0;
                if(range>.18&&dy>=36&&!trackedObject){
                    priorZoomSpeed=controls.zoomSpeed;
                    controls.zoomSpeed*=1+1.7*THREE.MathUtils.smoothstep(range,.18,.48);
                }
                return;
            }
            if(now-edgeAt>520)edgeIntent=0;
            edgeAt=now;
            edgeIntent+=Math.min(dy,120);
            if(edgeIntent<145&&!galaxyLoad)return;
            e.preventDefault();e.stopImmediatePropagation();
            if(galaxyLoad){
                galaxyLoad.amount=Math.min(galaxyLoad.amount+dy,3300);return;
            }
            const request=galaxyLoad={amount:edgeIntent,cancelled:false};
            edgeIntent=0;
            import('./models/galaxy/passage.js?v=2026123102').then(({enter})=>{
                if(request.cancelled||activeScaleFlight||isTransitioningCamera||observingEarth||
                    sceneStopped||document.hidden||!controls.enabled||window.SolarJourney?.active()||
                    document.querySelector('dialog[open]')||
                    camera.position.distanceTo(controls.target)<controls.maxDistance*.998)return;
                document.getElementById('wheel-galaxy-hint')?.remove();
                enter(request.amount);
            }).catch(error=>console.warn('Milky Way route unavailable',error.message))
              .finally(()=>{galaxyLoad=null;edgeIntent=0});
        }
        function zoomEarth(event) {
            if (!earthFocus || atlasUnavailable || atlasOpen || observingEarth || sceneStopped ||
                touchViewport.matches || !controls.enabled || !event.deltaY || event.ctrlKey || event.metaKey ||
                activeScaleFlight || window.SolarJourney?.active() || document.querySelector('dialog[open]')) return;
            const mesh=earthFocus.mesh;
            if (event.deltaY>0 && !earthWheel) return;
            if (trackedObject!==mesh) {
                if (isTransitioningCamera || trackedObject || event.deltaY>=0) return;
                const center=mesh.getWorldPosition(new THREE.Vector3());
                const projected=center.clone().project(camera);
                if(projected.z< -1 || projected.z>1) return;
                const pixelRadius=getWorldRadius(mesh,1)*innerHeight*camera.projectionMatrix.elements[5]/(2*camera.position.distanceTo(center));
                if(Math.hypot(event.clientX-innerWidth*(1+projected.x)/2,event.clientY-innerHeight*(1-projected.y)/2)>Math.max(7,pixelRadius))return;
                const sight=new THREE.Raycaster(camera.position,center.clone().sub(camera.position).normalize());
                if (sight.ray.distanceToPoint(sun.position)<getWorldRadius(sun,sunRadiusVisual) && camera.position.distanceTo(sun.position)<camera.position.distanceTo(center)) return;
                event.preventDefault();event.stopImmediatePropagation();
                focusCelestialObject('Earth',{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:930,source:'earth-wheel'});
                return;
            }
            const dist=camera.position.distanceTo(controls.target)/getWorldRadius(mesh,1);
            if (!isTransitioningCamera && dist>3.2) return;
            event.preventDefault();event.stopImmediatePropagation();
            if (performance.now()-lastEarthClose<120) return;
            const unit=event.deltaMode===1?32:event.deltaMode===2?240:1;
            if(!earthWheel)earthWheel={steps:0};
            earthWheel.steps=THREE.MathUtils.clamp(earthWheel.steps-event.deltaY*unit/100,0,16);
            earthWheel.x=isTransitioningCamera?null:event.clientX;
            earthWheel.y=isTransitioningCamera?null:event.clientY;
            if(!earthWheel.steps)earthWheel=null;
        }

        const atlasURL=()=>import('./models/earth/atlas.js?v=2026122915');
        function processEarthWheel(){
            // Only the small shader/controller module is shared with a settled
            // desktop Earth. The imagery still requires deliberate magnification.
            if(earthFocus && trackedObject===earthFocus.mesh && !touchViewport.matches &&
                !earthFocus.warmStarted && !isTransitioningCamera && !observingEarth &&
                !activeScaleFlight && !window.SolarJourney?.active()){
                earthFocus.warmStarted=true;
                atlasURL().then(module=>{
                    if(!sceneStopped && trackedObject===earthFocus.mesh &&
                        renderer.getContext().getExtension('KHR_parallel_shader_compile'))module.prepare(renderer);
                }).catch(()=>{ /* keep normal navigation */ });
            }
            if(!earthWheel)return;
            if(trackedObject!==earthFocus?.mesh || observingEarth || activeScaleFlight || window.SolarJourney?.active()){
                earthWheel=null;return;
            }
            if(isTransitioningCamera||earthWheel.loading)return;
            const intent=earthWheel;
            intent.loading=true;
            atlasURL().then(({browse})=>{
                if(intent!==earthWheel || observingEarth || !intent.steps)return;
                earthWheel=null;
                if(!coverSolarScene(true))return;
                atlasOpen=true;
                const restore=()=>{
                    if(!atlasOpen)return;
                    atlasOpen=false;
                    lastEarthClose=performance.now();
                    coverSolarScene(false);
                };
                try{
                    browse({T:THREE,scene,camera,renderer,mesh:earthFocus.mesh,intent,restore});
                }catch(error){restore();throw error;}
            }).catch(error=>{
                earthWheel=null;
                atlasUnavailable=true;
                console.warn('Earth detail unavailable',error);
            });
        }
        let earthFocus = null;
        let observingEarth = false;
        let earthWindowWidth, earthWindowHeight;
        function coverSolarScene(open) {
            if (open) {
                if (sceneStopped || activeScaleFlight || isTransitioningCamera ||
                    trackedObject !== earthFocus?.mesh || window.SolarJourney?.active() ||
                    document.getElementById('deep-sky')?.open) return false;
                earthWindowWidth = window.innerWidth;
                earthWindowHeight = window.innerHeight;
                // Flush any remaining OrbitControls velocity *without* applying it
                // to the view. Returning must reproduce the pose at click time.
                if (controls.enableDamping) {
                    const eye=camera.position.clone(), aim=controls.target.clone();
                    controls.enableDamping=false;
                    try {
                        controls.update();
                        camera.position.copy(eye);
                        controls.target.copy(aim);
                        controls.update();
                    } finally { controls.enableDamping=true; }
                }
                observingEarth = true;
                cancelAnimationFrame(animationFrameId);
                animationFrameId = null;
                frameMonitor.reset();
                solarRuntime?.pause();
            } else if (observingEarth) {
                observingEarth = false;
                if (!sceneStopped) {
                    // A narrow preview followed by the original window must not
                    // change the user's camera on return. Reframe only for a
                    // genuinely new viewport, even when the HUD has reflowed.
                    if (earthWindowWidth !== window.innerWidth || earthWindowHeight !== window.innerHeight) {
                        frameExplorerView();
                    }
                    applyRendererPixelRatio();
                    renderer.setSize(window.innerWidth, window.innerHeight);
                    resumeCoveredScene();
                }
            }
            return true;
        }

        // The local terrain is available from either Earth view. No terrain
        // scripts, images or elevation data are requested on a plain focus.
        let terrainButton, terrainLocale;
        function terrainName() {
            return SiteLanguage.phrase(['Mont Blanc','勃朗峰','Monte Branco','Mont Blanc','Mont Blanc','Mont Blanc']);
        }
        async function openTerrain(trigger,resume,orbitEye) {
            trigger.setAttribute('aria-busy','true');
            try {
                let timer;
                const module=await Promise.race([import('./models/earth/terrain.js?v=2026122913'),
                    new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('Entry unavailable')),15000)})]).finally(()=>clearTimeout(timer));
                if (!trigger.isConnected || sceneStopped) {resume();return}
                const {mesh,clouds}=earthFocus;
                const eye=camera.getWorldPosition(new THREE.Vector3()).sub(mesh.getWorldPosition(new THREE.Vector3()))
                   .applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()).invert())
                   .divideScalar(mesh.matrixWorld.getMaxScaleOnAxis()*mesh.geometry.parameters.radius);
                const origin=orbitEye||{eye:eye.toArray(),fov:camera.getEffectiveFOV(),offset:camera.projectionMatrix.elements.slice(8,10),axis:camera.getWorldDirection(new THREE.Vector3()).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()).invert()).toArray(),up:camera.up.clone().applyQuaternion(camera.quaternion)
                    .applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()).invert()).toArray()};
                module.show({trigger,resume,source:{map:mesh.material.map?.image,clouds:clouds.material.map?.image,...origin},low:qualityPreference==='low'||!!navigator.connection?.saveData});
            } catch (e) {
                resume();
                const toast=document.getElementById('action-toast');
                if(toast){
                    toast.textContent=SiteLanguage.phrase(['View unavailable','地形暂不可用','Vista indisponível','Vista no disponible','Chưa tải được','Vue indisponible']);
                    toast.classList.add('visible');
                    setTimeout(()=>toast.classList.remove('visible'),3000);
                }
            } finally { trigger.removeAttribute('aria-busy'); }
        }
        function terrainAction(show) {
            if (!show) {
                if(terrainButton&&!terrainButton.hidden)terrainButton.hidden=true;
                return;
            }
            if (!terrainButton) {
                const anchor=document.getElementById('info-solar-actions');
                if(!anchor||typeof HTMLDialogElement==='undefined')return;
                const b=terrainButton=document.createElement('button');
                b.type='button';b.id='earth-terrain';b.className='info-expedition-cta';
                b.translate=false;b.setAttribute('aria-haspopup','dialog');
                b.style.cssText='cursor:pointer;order:-2;margin:8px 0;text-align:left;box-sizing:border-box';
                b.innerHTML='<span><span></span><small></small></span><svg width="32" height="24" viewBox="0 0 40 26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 23 12 9l4 5 8-12 14 21Z M12 9l4 5-6 9 M20 8l4 4 3-3"/></svg>';
                b.onclick=()=>{
                    if(!observingEarth&&coverSolarScene(true))openTerrain(b,()=>coverSolarScene(false));
                };
                anchor.before(b);
            }
            if(terrainLocale!==document.documentElement.lang){
                terrainLocale=document.documentElement.lang;
                terrainButton.querySelector('span span').textContent=terrainName();
                terrainButton.querySelector('small').textContent=SiteLanguage.phrase([
                    'Alps · Explore the glacier in 3D','阿尔卑斯山 · 三维冰川探索','Alpes · Explorar a geleira em 3D',
                    'Alpes · Explorar el glaciar en 3D','Dãy Alps · Khám phá sông băng 3D','Alpes · Explorer le glacier en 3D']);
            }
            if(terrainButton.hidden)terrainButton.hidden=false;
        }

        function updateEarthFocus(view) {
            processEarthWheel();
            const earth = earthFocus;
            terrainAction(!!earth&&earth.mesh===trackedObject&&!isTransitioningCamera&&
                !window.SolarJourney?.active()&&!activeScaleFlight);
            if (!earth || earth.failed) return;
            const selected = earth.mesh === trackedObject && !touchViewport.matches &&
                !window.SolarJourney?.active() && !activeScaleFlight;
            if (earth.optics) {
                earth.optics.update(view, selected, !isTransitioningCamera);
                return;
            }
            if (!selected || isTransitioningCamera || earth.loading ||
                !earth.mesh.material.userData.fullMap || !earth.night.image || !earth.clouds.material.map.image ||
                earth.mesh.userData.surfaceFallback) return;
            earth.loading = true;
            import('./models/earth/orbit.js?v=2026122914').then(module => {
                if (sceneStopped || earth.mesh !== trackedObject) return;
                earth.optics = module.setup({
                    ...earth, T: THREE, renderer, camera, sun, coverSolarScene, openTerrain, terrainName,
                    catalog: () => skyGalaxyObject?.getObjectByName('brightStarCatalog')
                });
            }).catch(error => {
                // The original day/night material stays live on a failed load.
                earth.failed = true;
                console.warn('Earth optics unavailable', error);
            }).finally(() => { earth.loading = false; });
        }

        const surfacePosition = new THREE.Vector3();
        function updateSurfaceLevels(view, projection) {
            const now = performance.now();
            updateDetailedImages(view, projection, now);
            updateEarthFocus(view);
            for (const item of surfaceLevels) {
                const mesh = item.mesh;
                const distance = surfacePosition.setFromMatrixPosition(mesh.matrixWorld).distanceTo(view.position);
                const pixels = item.radius * mesh.matrixWorld.getMaxScaleOnAxis() * projection / distance;
                // Separate thresholds prevent swapping every frame at the boundary.
                if (mesh === trackedObject || pixels > 32) {
                    if (!item.full) item.full = new THREE.SphereGeometry(item.radius, item.width, item.height);
                    mesh.geometry = item.full;
                    item.lastNear = now;
                } else if (pixels < 24) {
                    mesh.geometry = item.preview;
                    if (item.full && pixels < 16 && touchViewport.matches && now - item.lastNear > 12000) {
                        item.full.dispose();
                        item.full = null;
                    }
                } else if (item.full) item.lastNear = now;
            }
        }

        // Use every other vertex of the deformed 10 x 8 rock grid. Only the
        // index buffer changes; shared positions, normals, UVs and IDs survive.
        function distantRock(geometry) {
            const result = new THREE.BufferGeometry();
            for (const [key, attribute] of Object.entries(geometry.attributes)) result.setAttribute(key, attribute);
            const {widthSegments:w, heightSegments:h} = geometry.parameters;
            const index = [];
            for (let y = 0; y < h; y += 2) {
                for (let x = 0; x < w; x += 2) {
                    const a = y * (w + 1) + x, b = a + 2 * (w + 1);
                    if (y > 0) index.push(a + 2, a, b + 2);
                    if (y + 2 < h) index.push(a, b, b + 2);
                }
            }
            result.setIndex(index);
            result.boundingSphere = geometry.boundingSphere;
            return result;
        }

        // Retain each orbit pivot and mesh as a queryable object. Only rendering
        // is batched, so camera tracking, calendar and shared IDs stay unchanged.
        const beltGroups = [];
        const simulatedAsteroidByMesh = new WeakMap();
        let runtimeAsteroidBudget = Infinity;
        let asteroidBatching = false;

        function setRuntimeAsteroidRelief(active, level) {
            const profile = SolarQualityPolicy.RENDER_PROFILES[active];
            // WebGL1 without ANGLE instancing keeps one real mesh per rock.
            // Leave that fallback untouched rather than hiding pivots without
            // an equivalent batch draw path.
            if (!asteroidBatching || !beltGroups.length || !profile || level <= 0) {
                runtimeAsteroidBudget = Infinity;
                return;
            }
            runtimeAsteroidBudget = profile.asteroids;
        }

        function isRuntimeAsteroidVisible(obj) {
            if (!Number.isFinite(runtimeAsteroidBudget)) return true;
            const mesh = obj?.mesh || obj;
            if (!mesh) return false;
            if (mesh === trackedObject || mesh.userData?.runtimePriority) return true;
            return Number(mesh.userData?.simulatedIndex || 0) <= runtimeAsteroidBudget;
        }

        function batchBelt() {
            const pools = new Map();
            for (const {mesh,pivot} of celestialObjects) {
                if (!mesh?.userData.simulated) continue;
                if (!pools.has(mesh.geometry)) pools.set(mesh.geometry, []);
                pools.get(mesh.geometry).push(mesh);
                pivot.visible = false;
            }
            for (const [geometry, members] of pools) {
                const instances = new THREE.InstancedMesh(geometry, members[0].material, members.length);
                instances.name = 'Belt batch';
                instances.frustumCulled = false;
                instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                // Three r128 raycasts an entire batch one matrix at a time.
                // Reject empty sightlines first. A possible hit still uses
                // Three's exact triangles, instance IDs and depth ordering.
                const bound = (geometry.boundingSphere.center.length() + geometry.boundingSphere.radius) * 1.201;
                const localRay = new THREE.Ray(), inverse = new THREE.Matrix4(), center = new THREE.Vector3();
                const exact = instances.raycast;
                instances.raycast = function (caster, hits) {
                    localRay.copy(caster.ray).applyMatrix4(inverse.copy(this.matrixWorld).invert());
                    const array = this.instanceMatrix.array;
                    for (let i = 0; i < this.count; i++) {
                        center.fromArray(array, 16 * i + 12);
                        if (localRay.distanceSqToPoint(center) <= bound * bound) {
                            return exact.call(this, caster, hits);
                        }
                    }
                };
                scene.add(instances);
                beltGroups.push({members, instances, full:geometry, distant:distantRock(geometry)});
            }
            const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
            // This callback runs after Three updates world matrices, before sorting.
            const position = new THREE.Vector3();
            scene.onBeforeRender = (_renderer, _scene, view) => {
                const projectionHeight = _renderer.domElement.height * view.projectionMatrix.elements[5];
                updateSurfaceLevels(view, projectionHeight);
                frustum.setFromProjectionMatrix(projection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
                for (const {members, instances, full, distant} of beltGroups) {
                    let count=0, near=false;
                    // The belt generator limits rock scales to 1.2. One nearby
                    // member is enough to switch its entire batch to full detail.
                    const threshold = full.boundingSphere.radius * 1.2 * projectionHeight / 3;
                    for (const mesh of members) {
                        if (mesh === voyageRock || !isRuntimeAsteroidVisible(mesh)) continue;
                        mesh.updateMatrixWorld();
                        if (!frustum.intersectsObject(mesh)) continue;
                        if (!near) near = mesh === trackedObject ||
                            position.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(view.position) < threshold * threshold;
                        instances.setMatrixAt(count++,mesh.matrixWorld);
                    }
                    instances.geometry = near ? full : distant;
                    instances.count = count;
                    instances.visible = count > 0;
                    if (count) {
                        instances.instanceMatrix.updateRange.count = count * 16;
                        instances.instanceMatrix.needsUpdate = true;
                    }
                }
            };
        }

        async function createAsteroidBeltAsync() {
            const random = beltRandom(724);
            const match = /^Asteroid ([1-9]\d{0,3})$/i.exec(pageParameters.get('focus'));
            const requested = match && +match[1] <= SolarQualityPolicy.RENDER_PROFILES.high.asteroids ? +match[1] : 0;
            // Only create one extra mesh if a high-detail link opens in low detail.
            const asteroidCount = renderProfile.asteroids + Number(requested > renderProfile.asteroids);
            const beltInnerRadius = 42;
            const beltOuterRadius = 60;
            const beltHeight = 5;

            console.log(`Creating asteroid belt with ${asteroidCount} objects.`);

            const geometryPool = [];
            const materialPool = [];
            const sizePool = [];
            const poolSize = 10;
            
            for (let p = 0; p < poolSize; p++) {
                let baseSize;
                if (p < 2) baseSize = 0.12;
                else if (p < 5) baseSize = 0.05;
                else baseSize = 0.02;
                
                sizePool.push(baseSize);
                geometryPool.push(createEnhancedAsteroidGeometry(baseSize, random));
                materialPool.push(createEnhancedAsteroidMaterial(baseSize, random));
            }

            // A few thousand seeded samples take less time than starting
            // a dedicated worker. Keep float32 rounding for shared orbits.
            const count = Math.max(asteroidCount, requested);
            const batched = renderer.capabilities.isWebGL2 || renderer.extensions.has('ANGLE_instanced_arrays');
            asteroidBatching = batched;
            const orbitRandom = beltRandom(1731);
            const dataArray = new Float32Array(count * 10);
            for (let i = 0; i < count; i++) {
                const poolIndex = Math.floor(orbitRandom() * poolSize);
                const scale = 0.8 + orbitRandom() * 0.4;
                const a = beltInnerRadius + orbitRandom() * (beltOuterRadius - beltInnerRadius);
                const e = orbitRandom() * 0.08;
                const y_pos = (orbitRandom() - 0.5) * beltHeight * (1 + (orbitRandom()-0.5)*1.0);
                const rotX = (orbitRandom() - 0.5) * 0.25; const rotZ = (orbitRandom() - 0.5) * 0.25; const rotY = orbitRandom() * Math.PI * 2;
                const speed = 0.0015 + orbitRandom() * 0.008; const rotationSpeed = orbitRandom() * 0.02;
                const offset = i * 10;
                dataArray[offset] = poolIndex; dataArray[offset + 1] = scale;
                dataArray[offset + 2] = a; dataArray[offset + 3] = e;
                dataArray[offset + 4] = y_pos; dataArray[offset + 5] = rotX;
                dataArray[offset + 6] = rotZ; dataArray[offset + 7] = rotY;
                dataArray[offset + 8] = speed; dataArray[offset + 9] = rotationSpeed;
            }

            const batchSize = 300;

            for (let i = 0; i < asteroidCount; i += batchSize) {
                for (let j = i; j < Math.min(i + batchSize, asteroidCount); j++) {
                    const number = j < renderProfile.asteroids ? j + 1 : requested;
                    const offset = (number - 1) * 10;
                    const poolIndex = dataArray[offset];
                    const scale = dataArray[offset + 1];
                    const a = dataArray[offset + 2];
                    const e_val = dataArray[offset + 3];
                    const y_pos = dataArray[offset + 4];
                    const rotX = dataArray[offset + 5];
                    const rotZ = dataArray[offset + 6];
                    const rotY = dataArray[offset + 7];
                    const speed = dataArray[offset + 8];
                    const rotationSpeed = dataArray[offset + 9];

                    const asteroidGeometry = geometryPool[poolIndex];
                    const asteroidMaterial = materialPool[poolIndex];
                    const asteroid = new THREE.Mesh(asteroidGeometry, asteroidMaterial);

                    asteroid.scale.set(scale, scale, scale);
                    const asteroidVisualSize = sizePool[poolIndex] * scale;

                    asteroid.castShadow = false;
                    asteroid.receiveShadow = true;

                    const orbitPivot = new THREE.Object3D();
                    orbitPivot.add(asteroid);
                    orbitPivot.position.y = y_pos;
                    orbitPivot.rotation.x = rotX;
                    orbitPivot.rotation.z = rotZ;
                    orbitPivot.rotation.y = rotY;

                    if (batched) {
                        // An instance needs the pivot's fixed inclination, not
                        // another pair of nodes in the renderer's traversal.
                        orbitPivot.matrixAutoUpdate = false;
                        orbitPivot.updateMatrix();
                        orbitPivot.updateMatrixWorld();
                    } else scene.add(orbitPivot);

                    // 真实主小行星带位于火星 (1.52 AU) 与木星 (5.20 AU) 之间的 2.1..3.3 AU 区间
                    const asteroidOrbitAU = 2.1 + ((a - beltInnerRadius) / Math.max(1, beltOuterRadius - beltInnerRadius)) * 1.2;

                    asteroid.userData = {
                        displayName: `Asteroid ${number}`,
                        simulated: true,
                        simulatedIndex: number,
                        // A high-detail shared link may add one asteroid that
                        // is outside the current startup profile. Keep it in
                        // the runtime budget and update it every frame.
                        runtimePriority: number === requested,
                        type: "Asteroid",
                        radius: asteroidVisualSize,
                        orbitRadius: parseFloat(a.toFixed(1)),
                        orbitSemiMajorAxisAU: parseFloat(asteroidOrbitAU.toFixed(3)),
                        eccentricity: parseFloat(e_val.toFixed(3))
                    };

                    const asteroidObject = {
                        isAsteroid: true,
                        mesh: asteroid,
                        pivot: orbitPivot,
                        baseY: y_pos,
                        speed: speed,
                        rotationSpeed: rotationSpeed,
                        orbitRadius: a,
                        eccentricity: e_val,
                        minorAxisRatio: Math.sqrt(1 - e_val * e_val),
                        displayName: asteroid.userData.displayName,
                        type: asteroid.userData.type,
                        radius: asteroid.userData.radius,
                    };
                    celestialObjects.push(asteroidObject);
                    simulatedAsteroidByMesh.set(asteroid, asteroidObject);
                }
                const fraction = Math.min(1, (i + batchSize) / asteroidCount);
                const pct = 50 + fraction * 18;
                const progress = Math.round(fraction * 100);
                updateProgress(isZh() ? `正在生成小行星（${progress}%）…` : `Creating asteroids (${progress}%)…`, pct);
                if (i + batchSize < asteroidCount) await yieldThread();
            }
            if (batched) batchBelt();
        }

        const featuredAsteroids = [
                {
                    name: "Bennu",
                    displayName: "Asteroid Bennu",
                    modelPath: "models/bennu.glb",
                    radius: 0.42,
                    radiusMetric: 0.245,
                    orbitRadius: 50,
                    orbitSemiMajorAxisAU: 1.126,
                    eccentricity: 0.204,
                    speed: 0.006,
                    rotationSpeed: 0.012,
                    initialRotationX: 0.28,
                    initialRotationZ: -0.18
                },
                {
                    name: "Itokawa",
                    displayName: "Asteroid Itokawa",
                    modelPath: "models/itokawa.glb",
                    radius: 0.34,
                    radiusMetric: 0.165,
                    orbitRadius: 56,
                    orbitSemiMajorAxisAU: 1.324,
                    eccentricity: 0.280,
                    speed: 0.0052,
                    rotationSpeed: 0.01,
                    initialRotationX: -0.34,
                    initialRotationZ: 0.42
                }
        ];

        const featuredAsteroidLoads = new Map();
        function findFeaturedAsteroid(name) {
            const normalized = String(name || '').trim().toLowerCase();
            return featuredAsteroids.find(data => data.name.toLowerCase() === normalized ||
                data.displayName.toLowerCase() === normalized) || null;
        }

        function ensureFeaturedAsteroid(name) {
            const data = findFeaturedAsteroid(name);
            if (!data) return Promise.resolve(false);
            if (celestialObjects.some(object => object.displayName?.toLowerCase() === data.displayName.toLowerCase())) {
                return Promise.resolve(true);
            }
            if (!featuredAsteroidLoads.has(data.name)) {
                // Start on a microtask so a loader/construction error becomes a
                // settled request rather than aborting the caller synchronously.
                const load = Promise.resolve().then(() => createFeaturedAsteroidModel(data)).then(() => true).catch(error => {
                    console.warn(data.displayName + ' model unavailable.', error);
                    return false;
                });
                featuredAsteroidLoads.set(data.name, load);
            }
            return featuredAsteroidLoads.get(data.name);
        }

        function createFeaturedAsteroidModel(data) {
            // An optional GLB must not hold up the whole Solar System on a stalled connection.
            let timer;
            const limit = new Promise(resolve => { timer = setTimeout(resolve, 8000); });
            // The GLB parser is needed only for named asteroid encounters.
            const request = import('./vendor/GLTFLoader.js')
                .then(() => new THREE.GLTFLoader().loadAsync(data.modelPath));
            return Promise.race([request, limit])
                .catch(error => console.warn(data.displayName + ' model unavailable.', error))
                .then(gltf => {
                    const model = gltf?.scene || new THREE.Mesh(
                        new THREE.IcosahedronGeometry(1, 1),
                        new THREE.MeshStandardMaterial({ color: 0x8e8780, flatShading: true })
                    );
                    const modelRoot = new THREE.Object3D();
                    const userData = {
                        name: data.name,
                        displayName: data.displayName,
                        type: "Asteroid",
                        surfaceFallback: !gltf?.scene,
                        radius: data.radius,
                        radiusMetric: data.radiusMetric,
                        orbitRadius: data.orbitRadius,
                        orbitSemiMajorAxisAU: data.orbitSemiMajorAxisAU,
                        eccentricity: data.eccentricity
                    };
                    const box = new THREE.Box3().setFromObject(model);
                    const center = box.getCenter(new THREE.Vector3());
                    const size = box.getSize(new THREE.Vector3());
                    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
                    const scale = (data.radius * 2) / maxDimension;
                    modelRoot.name = data.name;
                    modelRoot.userData = userData;
                    model.scale.setScalar(scale);
                    model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
                    modelRoot.rotation.x = data.initialRotationX;
                    modelRoot.rotation.z = data.initialRotationZ;
                    model.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                            child.userData = userData;
                            if (child.material) {
                                child.material.roughness = Math.max(child.material.roughness || 0.8, 0.9);
                                child.material.metalness = Math.min(child.material.metalness || 0, 0.03);
                                child.material.needsUpdate = true;
                            }
                        }
                    });
                    modelRoot.add(model);
                    const orbitPivot = new THREE.Object3D();
                    orbitPivot.add(modelRoot);
                    scene.add(orbitPivot);
                    const asteroidObject = {
                        isAsteroid: true,
                        mesh: modelRoot,
                        pivot: orbitPivot,
                        speed: data.speed,
                        rotationSpeed: data.rotationSpeed,
                        orbitRadius: data.orbitRadius,
                        eccentricity: data.eccentricity,
                        displayName: data.displayName,
                        type: "Asteroid",
                        radius: data.radius
                    };
                    celestialObjects.push(asteroidObject);
                    // Lazy requests can arrive after the initial orbital update pass.
                    // Place the new object immediately; the animation loop keeps it in sync.
                    updateOrbitalPosition(asteroidObject);
                })
                .finally(() => clearTimeout(timer));
        }

  
        // 星空与银河：真实星表的亮星 + 按银河结构分布的暗星 + 按真实银道坐标计算的银河光带（见 sky-galaxy.js）。
        // 整组每帧跟随镜头（名字仍叫 starfield），相当于在无限远处；暗星数量按画质档位调整。
        function createStarfield(faintData, catalog) {
            const sky = SkyGalaxy.create({
                scene,
                radius: skyRadius,
                faintStars: faintCount, faintData, catalog,
                pixelRatio: renderer.getPixelRatio(),
                renderer,
                bakeSize: activeQuality === 'low' ? 768 : activeQuality === 'balanced' ? 1024 : 1536,
                spikes: false,
                constellations: !!window.SkyCatalog,
                constellationMode: 'off',
                dataMaps: false
            });
            sky.name = "starfield";
            skyGalaxyObject = sky;
            sky.userData.exposure = 1;
            starTwinkleUniforms = sky.userData.setPixelRatio;
            scene.add(sky);
        }

        function createKuiperBelt() {
            const kuiperObjectCount = renderProfile.kuiperObjects;
            const beltInnerRadius = 160;
            const beltOuterRadius = 240;
            const beltHeight = 35;

            const kboMaterial = new THREE.PointsMaterial({
                color: 0x788898,
                map: getSoftDotTexture(),
                size: 0.32,
                transparent: true,
                opacity: 0.7,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                sizeAttenuation: true,
            });

            // Some WebViews block blob URLs or workers. Neither is needed
            // to evaluate the scene script or to generate the same orbits.
            const data = { count: kuiperObjectCount, beltInnerRadius, beltOuterRadius, beltHeight };
            let worker, url, timer, finished = false;
            function finish(positions) {
                if (finished) return;
                finished = true;
                clearTimeout(timer);
                worker?.terminate();
                if (url) URL.revokeObjectURL(url);
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute('position', new THREE.BufferAttribute(positions || sampleKuiperBelt(data), 3));
                kuiperBeltObject = new THREE.Points(geometry, kboMaterial);
                kuiperBeltObject.userData = { displayName:'Kuiper Belt', type:'Kuiper Belt Objects' };
                scene.add(kuiperBeltObject);
                geometry.setDrawRange(0, SolarQualityPolicy.RENDER_PROFILES[window.SOLAR_QUALITY.active].kuiperObjects);
                if (isRealDistance()) kuiperBeltObject.scale.setScalar((40 * AU_SCENE) / 200);
            }
            try {
                url = URL.createObjectURL(new Blob([workerCode], { type: 'application/javascript' }));
                worker = new Worker(url);
                worker.onmessage = event => finish(event.data.positions);
                worker.onerror = event => { event.preventDefault(); finish(); };
                timer = setTimeout(finish, 4000);
                worker.postMessage({type:'GENERATE_KUIPER_BELT', data});
            } catch {
                finish();
            }
        }

// ... (rest of the code remains the same)
        function createCometCoreGeometry(radius, shape) {
            const geometry = new THREE.SphereGeometry(radius, 28, 18);
            const positionAttribute = geometry.getAttribute('position');
            const vertex = new THREE.Vector3();
            for (let i = 0; i < positionAttribute.count; i++) {
                vertex.fromBufferAttribute(positionAttribute, i);
                const nx = vertex.x / radius;
                const ny = vertex.y / radius;
                const nz = vertex.z / radius;
                const ridge = Math.sin(nx * 9.7 + ny * 4.3) * Math.cos(nz * 7.1);
                const pit = Math.sin((nx + nz) * 13.0) * Math.sin(ny * 8.0);
                let deform = 1 + ridge * 0.16 + pit * 0.08;
                if (shape === "bilobed") {
                    const neck = Math.exp(-Math.pow(nx * 3.2, 2));
                    vertex.y *= 1 - neck * 0.42;
                    vertex.z *= 1 - neck * 0.38;
                    vertex.x *= 1.55;
                } else if (shape === "elongated") {
                    vertex.x *= 1.85;
                    vertex.y *= 0.78;
                    vertex.z *= 0.92;
                } else {
                    vertex.x *= 1.25;
                    vertex.y *= 0.86;
                    vertex.z *= 1.08;
                }
                vertex.multiplyScalar(deform);
                positionAttribute.setXYZ(i, vertex.x, vertex.y, vertex.z);
            }
            geometry.computeVertexNormals();
            return geometry;
        }

        const cometPlumeVertex = `
            attribute float aAlpha;
            attribute float aSize;
            attribute vec3 aColor;
            uniform float uPixelRatio;
            varying float vAlpha;
            varying vec3 vColor;
            void main() {
                vAlpha = aAlpha;
                vColor = aColor;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                gl_PointSize = clamp(aSize * 220.0 / max(3.5, -mv.z), 1.4, 26.0) * uPixelRatio;
                gl_Position = projectionMatrix * mv;
            }`;
        const cometPlumeFragment = `
            uniform float uActivity;
            varying float vAlpha;
            varying vec3 vColor;
            void main() {
                vec2 uv = (gl_PointCoord - 0.5) * 2.0;
                float r2 = dot(uv, uv);
                if (r2 > 1.0) discard;
                float soft = exp(-r2 * 3.6) * (1.0 - r2);
                float a = soft * vAlpha * uActivity;
                if (a < 0.004) discard;
                gl_FragColor = vec4(vColor * a, 1.0);
                #include <encodings_fragment>
            }`;

        function createComet(cometData) {
            const defaults = {
                name: "Comet", displayName: "Comet", type: "Comet",
                orbitRadius: 120, visualEccentricity: 0.8, orbitSemiMajorAxisAU: 18,
                e: 0.95, speed: 0.0015, rotationSpeed: 0.005,
                coreRadius: 0.16, coreRadiusMetric: 5,
                coreColor: 0x4b4740, coreEmissive: 0x080706, coreEmissiveIntensity: 0.04,
                ionColor: 0x78c4ff, dustColor: 0xfbe9cf, maxTailLength: 12, coreShape: "irregular",
                initialOrbitRotationX: 0.4, initialOrbitRotationY: 1.0, initialMeanAnomaly: 1.8
            };
            const data = { ...defaults, ...cometData };
            const trueEcc = data.e !== undefined ? data.e : data.eccentricity;
            const visEcc = data.visualEccentricity !== undefined ? data.visualEccentricity : Math.min(0.85, trueEcc);

            const coreGeometry = createCometCoreGeometry(data.coreRadius, data.coreShape);
            const coreMaterial = new THREE.MeshStandardMaterial({
                color: data.coreColor,
                map: createSmallBodySurfaceTexture(data.coreColor),
                roughness: 0.96,
                metalness: 0.02,
                emissive: data.coreEmissive,
                emissiveIntensity: data.coreEmissiveIntensity
            });
            const core = new THREE.Mesh(coreGeometry, coreMaterial);
            core.name = data.name;
            core.userData = {
                displayName: data.displayName,
                type: data.type,
                radius: data.coreRadius,
                radiusMetric: data.coreRadiusMetric,
                orbitRadius: data.orbitRadius,
                orbitSemiMajorAxisAU: data.orbitSemiMajorAxisAU,
                eccentricity: trueEcc
            };
            core.castShadow = false;

            // 真实彗星羽流：彗发（Coma）+ 严格背日的淡蓝离子尾（Ion tail）+ 向轨道后方微弯扩散的暖白尘埃尾（Dust tail）
            // 归一化空间中 +Z 为严格背日方向，+X 为轨道运动滞后方向；实际长度仅在 animate() 中缩放一次，绝不双重相乘
            const positions = [], alphas = [], sizes = [], colors = [];
            const ionCol = new THREE.Color(data.ionColor);
            const dustCol = new THREE.Color(data.dustColor);
            const comaCol = ionCol.clone().lerp(dustCol, 0.55);
            let cSeed = 0;
            for (let k = 0; k < data.name.length; k++) cSeed = (cSeed * 33 + data.name.charCodeAt(k)) % 99991;
            const crand = () => (cSeed = (cSeed * 16807 + 11) % 2147483647) / 2147483647;

            // 1. 彗发（包裹在彗核四周的柔和气体晕）
            for (let i = 0; i < 55; i++) {
                const u = crand() * 2 - 1, phi = crand() * Math.PI * 2, s = Math.sqrt(1 - u * u);
                const rad = Math.pow(crand(), 0.7) * (data.coreRadius * 2.6 + 0.25);
                positions.push(s * Math.cos(phi) * rad, u * rad, s * Math.sin(phi) * rad + rad * 0.35);
                alphas.push(0.20 * (1 - rad / (data.coreRadius * 2.6 + 0.3)));
                sizes.push(0.45 + crand() * 0.55);
                colors.push(comaCol.r, comaCol.g, comaCol.b);
            }
            // 2. 离子尾（窄束、笔直沿 +Z 背向太阳、末端按幂律柔和消散）
            for (let i = 0; i < 190; i++) {
                const t = Math.pow(crand(), 1.45);
                const spread = (0.025 + 0.09 * t) * Math.sqrt(-2 * Math.log(Math.max(1e-4, crand()))) * 0.5;
                const ang = crand() * Math.PI * 2;
                positions.push(Math.cos(ang) * spread, Math.sin(ang) * spread, t);
                alphas.push(0.24 * Math.pow(1 - t, 2.35));
                sizes.push(0.32 + 1.15 * t);
                colors.push(ionCol.r, ionCol.g, ionCol.b);
            }
            // 3. 尘埃尾（受辐射压与轨道惯性共同作用，向 +X 滞后侧优雅弯曲并呈扇形散开）
            for (let i = 0; i < 240; i++) {
                const t = Math.pow(crand(), 1.3);
                const fan = 0.035 + 0.22 * t;
                const bend = 0.22 * Math.pow(t, 1.65);
                positions.push(bend + (crand() - 0.5) * fan * 1.3, (crand() - 0.5) * fan * 0.85, t * 0.86);
                alphas.push(0.22 * Math.pow(1 - t, 2.15));
                sizes.push(0.42 + 1.45 * t);
                colors.push(dustCol.r, dustCol.g, dustCol.b);
            }

            const tailGeometry = new THREE.BufferGeometry();
            tailGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            tailGeometry.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphas, 1));
            tailGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
            tailGeometry.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));

            const plumeUniforms = {
                uActivity: { value: 0 },
                uPixelRatio: { value: renderer ? renderer.getPixelRatio() : 1 }
            };
            const tail = new THREE.Points(tailGeometry, new THREE.ShaderMaterial({
                vertexShader: cometPlumeVertex,
                fragmentShader: cometPlumeFragment,
                uniforms: plumeUniforms,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            }));
            tail.name = data.name + "Tail";
            tail.frustumCulled = false;
            tail.userData = { maxTailLength: data.maxTailLength, uniforms: plumeUniforms };

            const orbitPivot = new THREE.Object3D();
            orbitPivot.rotation.x = data.initialOrbitRotationX;
            orbitPivot.rotation.y = data.initialOrbitRotationY;
            orbitPivot.add(core);
            // 彗尾直接挂在轨道平面容器下（不挂在每帧自转的 core 上，避免彗尾随彗核自转乱甩）
            orbitPivot.add(tail);
            scene.add(orbitPivot);

            celestialObjects.push({
                isComet: true,
                mesh: core,
                pivot: orbitPivot,
                meanAnomaly: data.initialMeanAnomaly,
                speed: data.speed,
                rotationSpeed: data.rotationSpeed,
                orbitRadius: data.orbitRadius,
                eccentricity: isRealDistance() ? trueEcc : visEcc,
                trueEccentricity: trueEcc,
                visualEccentricity: visEcc,
                tail: tail,
                displayName: data.displayName,
                type: data.type,
                radius: data.coreRadius
            });
            console.log(`${data.displayName} initialized: a_scene=${data.orbitRadius}, a_AU=${data.orbitSemiMajorAxisAU}, e=${trueEcc}, M0=${data.initialMeanAnomaly}`);
        }


        function onPointerDown(event) {
            pointerDownPosition.x = event.clientX;
            pointerDownPosition.y = event.clientY;
        }

        // 桌面端悬停在亮星上时（仅在星图开启时生效）显示当前语言的轻巧微标签，并柔和点亮所在星座
        function clearHoveredStar() {
            if (!hoveredSkyItem) return;
            hoveredSkyItem = null;
            if (skyGalaxyObject && skyGalaxyObject.userData.setHoveredSkyItem) skyGalaxyObject.userData.setHoveredSkyItem(null);
            const hoverChip = document.getElementById('sky-hover-chip');
            if (hoverChip) hoverChip.hidden = true;
            if (renderer && renderer.domElement) renderer.domElement.style.cursor = '';
        }

        function updateHoveredSkyStar(event) {
            if (!starMapEnabled || !camera || !renderer || !window.SkyCatalog || isOrbitDragging || event.pointerType === 'touch') {
                if (hoveredSkyItem) clearHoveredStar();
                return;
            }
            const hoverChip = document.getElementById('sky-hover-chip');
            if (event.target !== renderer.domElement) {
                clearHoveredStar();
                return;
            }
            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
            raycaster.setFromCamera(mouse, camera);
            const d = raycaster.ray.direction;
            const deepSky = skyGalaxyObject?.userData.pickDeepSky?.(d.x, d.y, d.z, 0.032);
            const star = deepSky || window.SkyCatalog.pickStarByDirection(d.x, d.y, d.z, 0.018);
            if (star !== hoveredSkyItem) {
                hoveredSkyItem = star;
                if (skyGalaxyObject && skyGalaxyObject.userData.setHoveredSkyItem) {
                    skyGalaxyObject.userData.setHoveredSkyItem(star);
                }
                renderer.domElement.style.cursor = star ? 'pointer' : '';
            }
            if (hoverChip) {
                if (star) {
                    const isZh = window.UI_LANG === 'zh';
                    const nameLabel = isZh ? (star.zh || star.en) : star.en;
                    const lyText = star.ly >= 100 ? Math.round(star.ly).toLocaleString() : star.ly;
                    hoverChip.textContent = isZh ? `${nameLabel}  ·  ${lyText} 光年` : `${nameLabel}  ·  ${lyText} ly`;
                    hoverChip.hidden = false;
                    const x = Math.min(window.innerWidth - 200, Math.max(12, event.clientX + 14));
                    const y = Math.min(window.innerHeight - 40, Math.max(12, event.clientY - 18));
                    hoverChip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
                } else {
                    hoverChip.hidden = true;
                }
            }
        }

        function onPointerMove(event) {
            // Pointer events can arrive far faster than a display frame. Keep
            // only the latest position and perform one star lookup per frame.
            // This preserves hover behavior while avoiding repeated catalog
            // searches during a fast mouse movement.
            if (!starMapEnabled || event.pointerType === 'touch') {
                if (hoverPointerFrame) {
                    cancelAnimationFrame(hoverPointerFrame);
                    hoverPointerFrame = 0;
                }
                hoverPointerTarget = null;
                if (hoveredSkyItem) clearHoveredStar();
                return;
            }
            hoverPointerX = event.clientX;
            hoverPointerY = event.clientY;
            hoverPointerTarget = event.target;
            if (hoverPointerFrame) return;
            hoverPointerFrame = requestAnimationFrame(() => {
                hoverPointerFrame = 0;
                updateHoveredSkyStar({
                    clientX: hoverPointerX,
                    clientY: hoverPointerY,
                    pointerType: 'mouse',
                    target: hoverPointerTarget
                });
            });
        }

        function releaseTracking() {
            activeCameraTweens.forEach(tween => tween.stop());
            activeCameraTweens = [];
            isTransitioningCamera = false;
            trackedObject = null;
            window.SKY_EXPLORER.clearSkySelection();
        }

        function flyToOverview() {
            releaseTracking();
            controls.minDistance = 20;
            const destination = isRealDistance() ? { x: 0, y: 900, z: 1700 } : { x: 0, y: 130, z: 182 };
            const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1050;
            activeCameraTweens = [
                new TWEEN.Tween(camera.position).to(destination, duration).easing(TWEEN.Easing.Quadratic.InOut).start(),
                new TWEEN.Tween(controls.target).to({ x: 0, y: 0, z: 0 }, duration).easing(TWEEN.Easing.Quadratic.InOut).start()
            ];
        }

        // Render the hand-off through a second camera. Tracking, controls,
        // the saved guide inset and the calendar all stay on the live camera.
        window.beginScaleFlight = function () {
            if (activeScaleFlight || !renderer || !controls || !sun || window.SolarJourney?.active()) return null;
            const eye = camera.clone();
            const arc = new THREE.Spherical();
            const outer = findCelestialObject('Neptune')?.orbitRadius;
            const focalLength = () => innerHeight * camera.zoom / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
            const outerRadius = outer * focalLength() / camera.position.length();
            const direction = new THREE.Vector3();
            const centre = new THREE.Vector3();
            const end = new THREE.Quaternion();
            const anchor = new THREE.Vector3();
            const enabled = controls.enabled;
            controls.enabled = false;
            const render = view => {
                if (starfieldObject) starfieldObject.position.copy(view.position);
                renderer.render(scene, view);
            };
            function draw(t, aim) {
                if (!activeScaleFlight || document.hidden) return;
                const earth = aim.body === 'Earth';
                const body = earth ? findCelestialObject('Earth')?.mesh : sun;
                if (!body) return;
                body.getWorldPosition(centre);
                direction.subVectors(camera.position, centre);
                const start = direction.length();
                if (!start) return;
                const width = innerWidth, height = innerHeight;
                const radius = getWorldRadius(body, earth ? 1 : sunRadiusVisual);
                const focal = focalLength();
                // Match the globe for an Earth approach. For an outward
                // flight, align Neptune's orbit since the Sun is a symbol
                // on the atlas. Turn towards a pole without flipping sides.
                let finish = radius * Math.hypot(1, focal / aim.radius);
                if (!earth) {
                    if (outer) finish = outer * focal / aim.outerRadius;
                    finish = Math.max(start, aim.limitRange ? Math.min(eye.far*.76,finish) : finish);
                    arc.setFromVector3(direction);
                    arc.phi = THREE.MathUtils.lerp(arc.phi, direction.y < 0 ? Math.PI - .14 : .14, t);
                    direction.setFromSpherical(arc);
                }
                eye.position.copy(centre).addScaledVector(direction, Math.pow(finish / start, t));
                eye.near = Math.min(camera.near, radius * .1);
                eye.zoom = camera.zoom;
                const inset = camera.view?.enabled ? camera.view : null;
                eye.setViewOffset(width, height,
                    THREE.MathUtils.lerp(inset?.offsetX || 0, width * (.5 - aim.x), t),
                    THREE.MathUtils.lerp(inset?.offsetY || 0, height * (.5 - aim.y), t),
                    width, height);
                eye.lookAt(centre);
                end.copy(eye.quaternion);
                eye.quaternion.copy(camera.quaternion).slerp(end, Math.min(1, t * 1.6));
                render(eye);
                if(aim.limitRange)return anchor.copy(centre).project(eye);
            }
            function restore() {
                activeScaleFlight = false;
                controls.enabled = enabled;
                clock.getDelta();
                if (!document.hidden) render(camera);
                resumeCoveredScene();
            }
            activeScaleFlight = true;
            return { draw, restore, outerRadius };
        };

        function selectObject(tempObj, data, { source = 'canvas-selection', duration = 1500 } = {}) {
                    // 点到的是点击辅助球或屏幕标记时，换成它代表的真正天体（镜头距离按天体本身大小算）
                    if (data?.type === 'Asteroid' && !data.simulated) {
                        // GLB child meshes can have offset origins. Track the centred model root.
                        tempObj = findCelestialObject(data.displayName)?.mesh || tempObj;
                    }
                    if (data?.focusMesh && tempObj.isSprite) {
                        tempObj = data.focusMesh;
                    }
                    if (skyGalaxyObject && skyGalaxyObject.userData.setLockedSkyItem) {
                        skyGalaxyObject.userData.setLockedSkyItem(null);
                    }
                    fillObjectInfo(data);
                    syncFocusedView(data.displayName || data.name, source);

                    // ✨ Phase 3.x Bug 修复：Belt 类型（Kuiper/Asteroid）是一大堆粒子的集合体，
                    // 没有明确的 radius，位置在原点，强行移动镜头会直接钻进太阳。
                    // 这类对象只显示信息面板，不移动镜头、不追踪。
                    const isBeltType = data.type && /belt/i.test(data.type);
                    if (isBeltType) {
                        releaseTracking();
                        return;
                    }

                    flyCameraToObject(tempObj, data, duration);
        }

        // 平滑转身仰望深空目标（恒星 / 星座 / 星群 / 星云），同时把太阳系留在画面下方余光里当参照物
        function flyCameraToSkyItem(item, duration = 1400) {
            if (!item || !item.vec || !camera || !controls) return;
            trackedObject = null;
            isTransitioningCamera = true;
            activeCameraTweens.forEach(t => t.stop());
            activeCameraTweens = [];

            if (skyGalaxyObject && skyGalaxyObject.userData.setLockedSkyItem) {
                skyGalaxyObject.userData.setLockedSkyItem(item);
            }

            const dir = new THREE.Vector3(item.vec[0], item.vec[1], item.vec[2]).normalize();
            const refUp = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
            const right = new THREE.Vector3().crossVectors(dir, refUp).normalize();
            const screenUp = new THREE.Vector3().crossVectors(right, dir).normalize();

            const viewSpan = isRealDistance() ? 320 : 155;
            // 把旋转锚点设在太阳上方约 48 单位处，相机退后正对 dir：目标舒展悬浮于屏幕中上方，太阳系落在下方作前景剪影
            const endTarget = screenUp.clone().multiplyScalar(viewSpan * 0.31);
            const endCamera = endTarget.clone().sub(dir.clone().multiplyScalar(viewSpan));
            controls.minDistance = Math.min(controls.minDistance, 10);

            const startCamera = camera.position.clone();
            const startTarget = controls.target.clone();
            const safeSunRadius = sun ? getWorldRadius(sun, 10) * 2.8 : 28;
            const sidePush = right.clone().multiplyScalar(safeSunRadius);
            const flight = { t: 0 };

            const camTween = new TWEEN.Tween(flight)
                .to({ t: 1 }, duration)
                .easing(TWEEN.Easing.Cubic.InOut)
                .onUpdate(() => {
                    controls.target.lerpVectors(startTarget, endTarget, flight.t);
                    camera.position.lerpVectors(startCamera, endCamera, flight.t);
                    // 若起止点恰好跨过太阳两侧，中段自动沿弧线绕开太阳，避免镜头穿进太阳内部
                    const r = camera.position.length();
                    if (r < safeSunRadius) {
                        const arc = Math.sin(flight.t * Math.PI);
                        camera.position.addScaledVector(sidePush, arc).setLength(safeSunRadius);
                    }
                })
                .onComplete(() => {
                    controls.target.copy(endTarget);
                    camera.position.copy(endCamera);
                    isTransitioningCamera = false;
                })
                .start();
            activeCameraTweens.push(camTween);
        }

        window.focusSkyObject = function (targetOrName, options = {}) {
            if (!window.SkyCatalog) return false;
            const item = typeof targetOrName === 'string' ? window.SkyCatalog.findSkyTarget(targetOrName) : targetOrName;
            if (!item) return false;
            if (typeof fillSkyObjectInfo === 'function') fillSkyObjectInfo(item);
            flyCameraToSkyItem(item, options.duration !== undefined ? options.duration : 1400);
            syncFocusedView(item.id || item.en, options.source || 'sky-explorer');
            return true;
        };

        window.SKY_EXPLORER = {
            getCatalog: () => window.SkyCatalog || null,
            getCelestialObjects: () => sun && sun.userData ? [{ displayName: 'Sun', name: 'Sun', type: 'Star', mesh: sun }, ...celestialObjects] : celestialObjects,
            isStarMapEnabled: () => starMapEnabled,
            getStarMapStyle: () => starMapStyle,
            setStarMapEnabled: (enabled, style) => {
                starMapEnabled = Boolean(enabled);
                if (style === 'focus' || style === 'all') starMapStyle = style;
                skyGalaxyObject?.userData.setSpikes?.(starMapEnabled && !lowDetailMode);
                if (starMapEnabled) skyGalaxyObject?.userData.loadDataMaps?.();
                if (!starMapEnabled) {
                    if (hoverPointerFrame) cancelAnimationFrame(hoverPointerFrame);
                    hoverPointerFrame = 0;
                    hoverPointerTarget = null;
                    clearHoveredStar();
                }
                if (skyGalaxyObject && skyGalaxyObject.userData.setConstellationMode) {
                    skyGalaxyObject.userData.setConstellationMode(starMapEnabled ? starMapStyle : 'off');
                }
                return starMapEnabled;
            },
            ensureFeaturedAsteroid: name => ensureFeaturedAsteroid(name),
            featuredAsteroids: () => featuredAsteroids.map(data => ({
                name: data.name,
                displayName: data.displayName,
                isAsteroid:true, type:'Asteroid'
            })),
            setConstellationStyle: (style) => {
                if (style === 'focus' || style === 'all') starMapStyle = style;
                if (starMapEnabled && skyGalaxyObject && skyGalaxyObject.userData.setConstellationMode) {
                    skyGalaxyObject.userData.setConstellationMode(starMapStyle);
                }
                return starMapStyle;
            },
            clearSkySelection: () => { if (skyGalaxyObject && skyGalaxyObject.userData.setLockedSkyItem) skyGalaxyObject.userData.setLockedSkyItem(null); },
            refreshLocale: () => {
                if (refreshScaleLocale) refreshScaleLocale();
                if (refreshTimeLocale) refreshTimeLocale();
                updateOrbitGlowLabel();
                updateMusicButtonLabel();
                planetMarkers.forEach(m => {
                    const d = m.userData || {};
                    const en = d.displayName || d.name || '';
                    const zh = window.SkyCatalog ? window.SkyCatalog.getSolarZh(en) : '';
                    const nextLabel = window.UI_LANG === 'zh' && zh ? zh : SiteLanguage.t(en);
                    if (m.material && m.material.map) m.material.map.dispose();
                    if (m.material) {
                        m.material.map = getMarkerTexture(nextLabel);
                        m.material.needsUpdate = true;
                    }
                });
            }
        };

        // 聚焦时如果顺着当前视线停在背光面，行星只剩环境光，看起来像没贴图。
        // 保留视线里绕太阳的那一侧，把相位角收到约 60°（大约四分之三被照亮）。
        // 已经在向阳侧时不改方向。太阳自己不偏。
        const FOCUS_SUNLIT_DOT = 0.5;
        function sunlitFocusOffset(worldPosition, preferredDirection, distance) {
            const sunDir = worldPosition.clone().negate();
            const preferred = preferredDirection.clone();
            if (preferred.lengthSq() < 1e-6) preferred.set(0, 0.35, 1);
            if (sunDir.lengthSq() < 1e-6) return preferred.normalize().multiplyScalar(distance);
            sunDir.normalize();
            preferred.normalize();
            const facing = preferred.dot(sunDir);
            if (facing >= FOCUS_SUNLIT_DOT) return preferred.multiplyScalar(distance);
            const sideways = preferred.addScaledVector(sunDir, -facing);
            if (sideways.lengthSq() < 1e-6) {
                const up = Math.abs(sunDir.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
                sideways.crossVectors(sunDir, up);
            }
            sideways.normalize();
            const side = Math.sqrt(1 - FOCUS_SUNLIT_DOT * FOCUS_SUNLIT_DOT);
            return sunDir.multiplyScalar(FOCUS_SUNLIT_DOT).addScaledVector(sideways, side).multiplyScalar(distance);
        }

        // 镜头飞向某个天体并开始追踪（点击选择和导览共用）
        function flyCameraToObject(tempObj, data, duration = 1500) {
                    // Set tracked object for camera tracking
                    trackedObject = tempObj;
                    isTransitioningCamera = true;

                    // Initialize or update _lastPos
                    const targetPosition = new THREE.Vector3();
                    // A hidden runtime-tier asteroid still keeps its phase
                    // clock. Recompute its local position immediately before
                    // a search/link focus so the camera never flies to stale
                    // coordinates; tracking then makes it a render exception.
                    const simulatedAsteroid = simulatedAsteroidByMesh.get(tempObj);
                    if (simulatedAsteroid) updateOrbitalPosition(simulatedAsteroid);
                    tempObj.getWorldPosition(targetPosition);
                    if (!tempObj.userData._lastPos) {
                        tempObj.userData._lastPos = targetPosition.clone();
                    }

                    // ✨ Phase 3.x：先停掉旧 tween，避免新旧 tween 同时改 camera.position 互相打架
                    // （之前点击太阳偶尔进入太阳内部就是这个 bug 导致的）
                    activeCameraTweens.forEach(t => t.stop());
                    activeCameraTweens = [];

                    // 按世界坐标里的实际半径算镜头距离（真实大小模式下行星会缩得很小）
                    const objectRadius = getWorldRadius(tempObj, data.radius || 1);
                    let distance;
                    if (data.type === "Star") {
                        distance = isRealSize() ? objectRadius * 6 : Math.max(objectRadius * 4, 60); // 太阳保留较远距离
                        controls.minDistance = isRealSize() ? objectRadius * 1.5 : 20;
                    } else {
                        // Frame the disks of the ice giants. The faint outer rings
                        // remain visible on zooming out. Fit Saturn and Haumea whole.
                        const ring = data.isUranus || data.isNeptune ? null : RING_BOUNDS_KM[tempObj.name];
                        const diskRadius = ring ? objectRadius * ring[1] / BODY_AXES_KM[tempObj.name][0] : 0;
                        distance = Math.max(objectRadius * 2.5, diskRadius * 2.28);
                        controls.minDistance = Math.max(1e-5, objectRadius * 1.2);
                    }

                    // Transition camera using TWEEN
                    // 镜头飞行每一帧都追着天体的"实时位置"插值，而不是飞向预测的终点：
                    // 真实大小模式下镜头只离行星千分之几个单位，预测哪怕差 1% 都会让镜头停在很远的地方
                    const preferredOffset = camera.position.clone().sub(controls.target);
                    // Avoid looking straight along Saturn's rings when first
                    // framing it. Move only the camera, never tilt the system.
                    if (data.isSaturn && preferredOffset.lengthSq() > 1e-6) {
                        const axis = sceneNorth.clone().applyQuaternion(tempObj.parent.quaternion);
                        const facing = preferredOffset.normalize().dot(axis);
                        if (Math.abs(facing) < 0.35) {
                            const sign = axis.dot(targetPosition) > 0 ? -1 : 1;
                            preferredOffset.addScaledVector(axis, sign * 0.5 - facing);
                        }
                    }
                    const offset = data.type === "Star"
                        ? (preferredOffset.lengthSq() < 1e-4 ? new THREE.Vector3(0, 0, 1) : preferredOffset.normalize()).multiplyScalar(distance)
                        : sunlitFocusOffset(targetPosition, preferredOffset, distance);
                    const startCamera = camera.position.clone();
                    const startTarget = controls.target.clone();
                    const liveTarget = new THREE.Vector3();
                    const flight = { t: 0 };
                    const flightTarget = tempObj;
                    const camTween = new TWEEN.Tween(flight)
                        .to({ t: 1 }, duration)
                        .easing(TWEEN.Easing.Quadratic.InOut)
                        .onUpdate(() => {
                            flightTarget.getWorldPosition(liveTarget);
                            controls.target.lerpVectors(startTarget, liveTarget, flight.t);
                            camera.position.lerpVectors(startCamera, liveTarget.clone().add(offset), flight.t);
                        })
                        .onComplete(() => {
                            flightTarget.getWorldPosition(liveTarget);
                            controls.target.copy(liveTarget);
                            camera.position.copy(liveTarget).add(offset);
                            if (flightTarget.userData) flightTarget.userData._lastPos = liveTarget.clone();
                            isTransitioningCamera = false;
                        })
                        .start();

                    activeCameraTweens.push(camTween);
        }

        function onPointerUp(event) { // Updated to show more specific data
            if (activeScaleFlight || window.SolarJourney?.active() || (renderer && event.target !== renderer.domElement)) return;
            // Ignore if it's a drag (10px tolerance)
            const deltaX = Math.abs(event.clientX - pointerDownPosition.x);
            const deltaY = Math.abs(event.clientY - pointerDownPosition.y);
            if (deltaX > 10 || deltaY > 10) return;

            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;

            raycaster.setFromCamera(mouse, camera);
            // Pick solid bodies directly. Bright stars, orbit paths, decorative
            // particles and clouds must never compete for the first few hits.
            let tempObj = null;
            let bestScore = Infinity;
            const center = new THREE.Vector3();
            function consider(mesh, bodyRadius, hitRadius = 0, irregular = false) {
                center.setFromMatrixPosition(mesh.matrixWorld);
                const d2 = raycaster.ray.distanceSqToPoint(center);
                // Keep the edge of a tracked disk easy to tap even when a
                // thinner atmosphere reveals a little more of the background.
                const dCamera2 = camera.position.distanceToSquared(center);
                const padding = event.pointerType === 'touch' && trackedObject === mesh
                    ? 4 * 2 * Math.sqrt(dCamera2) / (innerHeight * camera.projectionMatrix.elements[5]) : 0;
                const radius = Math.max(bodyRadius + padding, dCamera2 > hitRadius*hitRadius ? hitRadius : 0);
                if (d2 > radius*radius || radius <= 0) return;
                const score = d2 / (radius*radius);
                if (score >= bestScore) return;
                if (irregular && !raycaster.intersectObject(mesh, true).length) return;
                tempObj = mesh;
                bestScore = score;
            }
            if (sun) consider(sun, sunRadiusVisual * sun.matrixWorld.getMaxScaleOnAxis());
            for (const obj of celestialObjects) {
                const mesh = obj.mesh;
                if (!mesh?.visible || !mesh.userData.displayName ||
                    (obj.isAsteroid && mesh.userData.simulated && !isRuntimeAsteroidVisible(obj))) continue;
                const scale = mesh.matrixWorld.getMaxScaleOnAxis();
                const data = mesh.userData;
                if (obj.isMoon || obj.isPlanet) {
                    const radius = obj.radius * scale * (data.atmosphereScale || 1);
                    consider(mesh, radius, (data.pickRadius || 0) * scale);
                } else {
                    const radius = mesh.geometry?.boundingSphere?.radius * scale || data.radius * 1.8;
                    consider(mesh, radius, 0, true);
                }
            }
            if (!tempObj) {
                const markers = planetMarkers.filter(m=>m.visible);
                tempObj = raycaster.intersectObjects(markers,false)[0]?.object;
            }
            let clickedObjectData = tempObj?.userData;

            // 星图开启时，点击深空标记可直接聚焦该星云或星系。它优先
            // 于恒星拾取，避免附近亮星抢走深空目标。
            if (!clickedObjectData && starMapEnabled && window.SkyCatalog) {
                const d = raycaster.ray.direction;
                const tol = event.pointerType === 'touch' ? 0.036 : 0.022;
                const pickedDeepSky = skyGalaxyObject?.userData.pickDeepSky?.(
                    d.x, d.y, d.z, event.pointerType === 'touch' ? 0.052 : 0.032
                );
                if (pickedDeepSky && typeof window.focusSkyObject === 'function') {
                    window.focusSkyObject(pickedDeepSky, { source: 'canvas-deepsky-pick' });
                    return;
                }
                const pickedStar = window.SkyCatalog.pickStarByDirection(d.x, d.y, d.z, tol);
                if (pickedStar && typeof window.focusSkyObject === 'function') {
                    window.focusSkyObject(pickedStar, { source: 'canvas-star-pick' });
                    return;
                }
            }

            if (!clickedObjectData && kuiperBeltObject?.visible && raycaster.intersectObject(kuiperBeltObject,false).length) {
                tempObj = kuiperBeltObject;
                clickedObjectData = tempObj.userData;
            }

            if (clickedObjectData) selectObject(tempObj, clickedObjectData);
        }

        function applyRendererPixelRatio() {
            if (!renderer) return;
            const ratio = Math.min(window.devicePixelRatio || 1, runtimePixelRatioCap);
            if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
        }

        // Keep simulated bodies intact: changing detail must never invalidate
        // a search result, a saved orbit or a previously shared asteroid link.
        function applyRuntimeQuality(change) {
            const {level, active, cap} = change;
            runtimePixelRatioCap = cap;
            window.SOLAR_QUALITY.runtimeReliefLevel = level;
            window.SOLAR_QUALITY.active = active;
            document.body.classList.toggle('low-detail-mode', active === 'low');
            const profile = SolarQualityPolicy.RENDER_PROFILES[active];
            if (profile) {
                // The startup profile remains untouched. Only automatic
                // runtime relief changes the generated faint-star budget.
                skyGalaxyObject?.userData.setStarBudget?.(Math.round(profile.stars * 2.5));
                setRuntimeAsteroidRelief(active, level);
            }
            if (kuiperBeltObject) {
                if (profile) kuiperBeltObject.geometry.setDrawRange(0, profile.kuiperObjects);
            }
            applyRendererPixelRatio();
            window.dispatchEvent(new CustomEvent('solar-quality-adjusted', {detail: change}));
        }

        // An unattended phone doesn't need a full-rate render loop. The clock
        // still advances by real elapsed time. Any input wakes the next frame.
        const touchViewport = window.matchMedia('(pointer: coarse), (max-width: 720px)');
        let lastInteraction = 0, lastPresented = -Infinity;
        function wakeScene() { lastInteraction = performance.now(); }
        function idlePhone(now) {
            return qualityPreference === 'auto' && touchViewport.matches &&
                now - lastInteraction > 12000 && !isOrbitDragging && !isTransitioningCamera &&
                !window.SolarJourney?.active() && !document.getElementById('experience-panel').classList.contains('touring');
        }

        function frameExplorerView() {
            if (observingEarth) return;
            // Fit the unobstructed rectangle while keeping the full canvas for
            // rendering and picking. A landscape phone puts the card on the right.
            const width = window.innerWidth, height = window.innerHeight;
            camera.aspect = width / height;
            const guide = document.getElementById('experience-panel');
            const calendar = document.getElementById('calendar');
            const card = calendar?.offsetHeight ? calendar : guide.classList.contains('touring') ? guide : document.getElementById('info-panel');
            if (!card.offsetHeight) {
                // Keep the Sun centred in the usable sky when the desktop
                // explorer is docked. The camera still covers the full canvas.
                const inset = !compactExplorer.matches && guide.offsetWidth ? guide.offsetLeft + guide.offsetWidth : 0;
                camera.zoom = Math.min(1, (width - inset) / height);
                if (inset) camera.setViewOffset(width, height, -inset / 2, 0, width, height);
                else camera.clearViewOffset();
                return;
            }
            let left = 0, right = width, bottom = height;
            const toolbar = document.getElementById('scene-controls');
            const bar = document.getElementById('view-nav');
            const top = Math.max(toolbar.offsetTop + toolbar.offsetHeight, bar ? bar.offsetTop + bar.offsetHeight : 0);
            if (!compactExplorer.matches) {
                if (guide.offsetWidth) left = guide.offsetLeft + guide.offsetWidth;
                right = card.offsetLeft;
            } else if (card.offsetLeft >= width / 2) {
                right = card.offsetLeft;
                bottom = document.querySelector('.collapsed-bar').offsetTop || height;
            } else {
                bottom = card.offsetTop;
            }
            camera.zoom = Math.max(1, Math.min(right - left, bottom - top)) / height;
            camera.setViewOffset(width, height, (width - right - left) / 2, (height - bottom - top) / 2, width, height);
        }

        function onWindowResize() {
            if (observingEarth) return;
            frameExplorerView();
            applyRendererPixelRatio();
            renderer.setSize(window.innerWidth, window.innerHeight);
 
        }

        // 根据平近点角把天体摆到椭圆轨道真实位置上（不旋转父节点 pivot.rotation.y，从而保持行星地轴北极指向、
        // 光环平面空间姿态恒定，且不把公转角速度错误叠加到恒星自转或潮汐锁定卫星上）
        // Solve M = E - e sin(E) with a safeguarded Newton iteration. The
        // previous fixed-point pass was fine for planets but did not converge
        // reliably for the near-parabolic example comets.
        function solveEccentricAnomaly(meanAnomaly, eccentricity) {
            const pi = Math.PI;
            const twoPi = pi * 2;
            const M = (((meanAnomaly + pi) % twoPi) + twoPi) % twoPi - pi;
            const e = Math.max(0, Math.min(0.999999999999, eccentricity));
            let lo = -pi;
            let hi = pi;
            let E = M + e * Math.sin(M);
            if (!(E > lo && E < hi)) E = M;

            for (let i = 0; i < 14; i++) {
                const f = E - e * Math.sin(E) - M;
                if (Math.abs(f) <= 1e-13) return E;
                if (f > 0) hi = E;
                else lo = E;
                const candidate = E - f / (1 - e * Math.cos(E));
                E = Number.isFinite(candidate) && candidate > lo && candidate < hi
                    ? candidate
                    : (lo + hi) / 2;
            }

            // The bracket makes the result deterministic even in the unlikely
            // case that Newton's method has not reached the requested tolerance.
            for (let i = 0; i < 64; i++) {
                E = (lo + hi) / 2;
                const f = E - e * Math.sin(E) - M;
                if (Math.abs(f) <= 1e-13) return E;
                if (f > 0) hi = E;
                else lo = E;
            }
            return E;
        }

        function updateOrbitalPosition(obj) {
            if (obj.calendarOrbit && window.SolarTimeline.place(obj)) return;
            if (obj.meanAnomaly === undefined) obj.meanAnomaly = 0;
            const M = obj.meanAnomaly;
            const e = obj.eccentricity || 0;
            const a = obj.orbitRadius; // Scene orbit radius

            let r = a; // Distance from focus (sun/parent)
            let M_wrapped = M % (2 * Math.PI);
            if (M_wrapped < 0) M_wrapped += 2 * Math.PI;
            let trueAnomaly = M_wrapped;

            if (e > 0.0001) {
                const E = solveEccentricAnomaly(M_wrapped, e);
                // Numbered belt rocks have no tides or comet tails that
                // need true anomaly. Use the same Kepler solution in Cartesian
                // form and avoid the round trip through atan2, sin and cos.
                if (obj.isAsteroid && obj.mesh.userData.simulated) {
                    obj.mesh.position.x = a * (Math.cos(E) - e);
                    obj.mesh.position.z = -a * obj.minorAxisRatio * Math.sin(E);
                    return;
                }
                r = a * (1 - e * Math.cos(E));
                trueAnomaly = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
            }
            obj.trueAnomaly = trueAnomaly;

            const positionedObject = obj.isPlanet ? obj.pivot : obj.mesh;
            if (positionedObject) {
                positionedObject.position.x = r * Math.cos(trueAnomaly);
                positionedObject.position.z = -r * Math.sin(trueAnomaly);
            }
        }

        function resumeCoveredScene() {
            if (sceneStopped || document.hidden || observingEarth || activeScaleFlight || document.getElementById('deep-sky')?.open ||
                animationFrameId !== null || !renderer || renderer.getContext().isContextLost()) return;
            clock.getDelta();
            frameMonitor.reset();
            wakeScene();
            animationFrameId = requestAnimationFrame(animate);
        }

        function animate(frameTimestamp = performance.now()) {
            try {
                drawExplorerFrame(frameTimestamp);
            } catch (error) {
                renderFailure(error);
            }
        }

        function drawExplorerFrame(frameTimestamp) {
            if (sceneStopped || document.hidden) {
                solarRuntime?.pause();
                animationFrameId = null;
                return;
            }
            // A modal owns its canvas. Its close/restore handler resumes this
            // loop once, also when the tab was hidden during the transition.
            if (observingEarth || activeScaleFlight || document.getElementById('deep-sky')?.open) {
                frameMonitor.reset();
                solarRuntime?.pause();
                animationFrameId = null;
                return;
            }
            // The first render runs synchronously. A queued rAF can still carry
            // a timestamp from before that render finished. Drawing it again
            // would delay the first paint and charge startup to runtime twice.
            if (frameTimestamp < lastPresented) {
                animationFrameId = requestAnimationFrame(animate);
                return;
            }
            const initialFrame = lastPresented === -Infinity;
            // On phones the open guide covers most of the canvas. Leave time
            // for scrolling, typing and taps; active camera motion always wins.
            const backdrop = compactExplorer.matches && document.body.classList.contains('guide-open') &&
                !isOrbitDragging && !isTransitioningCamera && !window.SolarJourney?.active() &&
                !document.getElementById('experience-panel').classList.contains('touring');
            let measure = !backdrop;
            if (backdrop) {
                frameMonitor.reset();
                if (frameTimestamp-lastBackdropFrame < 80) {
                    animationFrameId = requestAnimationFrame(animate);
                    return;
                }
                lastBackdropFrame = frameTimestamp;
            } else {
                lastBackdropFrame = -Infinity;
                const idle = idlePhone(frameTimestamp);
                measure = !idle;
                if (idle && frameTimestamp - lastPresented < 1000 / 30 - 1) {
                    animationFrameId = requestAnimationFrame(animate);
                    return;
                }
                if (!initialFrame) {
                    const change = frameMonitor.sample(frameTimestamp, idle);
                    if (change) applyRuntimeQuality(change);
                }
            }
            const frameDelta = clock.getDelta();
            window.SolarTimeline?.advance(frameDelta);
            const delta = window.SolarTimeline?.active() ? 0 : frameDelta;
            const elapsedTime = clock.getElapsedTime();

            TWEEN.update();

            if (!shaderUniforms || shaderUniforms.time === undefined) {
                console.error('[DEBUG] CRITICAL: shaderUniforms.time is undefined! Sun shader will not animate.');
            } else {
                shaderUniforms.time.value = elapsedTime;
            }

            // 太阳自转：真实模式下按 25.38 地球日的恒星周期自转；艺术模式下保持轻柔自转
            if (sun) {
                const sunSpinRate = realDaysPerSecond > 0
                    ? clampVisualRate((2 * Math.PI / (REAL_PERIODS.Sun.spinHours / 24)) * realDaysPerSecond)
                    : 0.004 * ARTISTIC_SPIN_MULTIPLIER;
                sun.rotation.y += sunSpinRate * delta;
            }

            celestialObjects.forEach(obj => {
                if (obj.meanAnomaly === undefined) obj.meanAnomaly = 0;
                obj.meanAnomaly += orbitRateFor(obj) * delta;
                if (obj.isAsteroid && obj.mesh.userData.simulated) {
                    // Keep every rock's phase clock continuous, but during
                    // automatic relief skip the expensive Kepler solve for
                    // stable, non-drawn rocks. A focused/shared-link rock is
                    // included by isRuntimeAsteroidVisible().
                    obj.mesh.rotation.y += obj.rotationSpeed * ARTISTIC_SPIN_MULTIPLIER * delta;
                    if (!isRuntimeAsteroidVisible(obj)) return;
                    updateOrbitalPosition(obj);
                    return;
                }
                updateOrbitalPosition(obj);

                if (obj.mesh) { // Self-rotation
                    const rates = realRates(obj);
                    if (rates.tidallyLocked) {
                        // 潮汐锁定卫星（月球、木卫、土卫、海卫一、冥卫一等）：正面中心始终精确朝向母星
                        obj.mesh.rotation.y = (obj.trueAnomaly || 0) + Math.PI;
                    } else {
                        const spinRate = spinRateFor(obj);
                        obj.mesh.rotation.y += spinRate * delta;
                        // ✨ Phase 3.2：地球云层相对地表缓慢飘移（真实速度模式下飘得更慢，免得跟着高速自转乱转）
                        if (obj.mesh.userData && obj.mesh.userData.earthCloudsMesh) {
                            obj.mesh.userData.earthCloudsMesh.rotation.y += spinRate * delta * (realDaysPerSecond > 0 ? 0.03 : 0.25);
                        }
                    }
                }

                if (obj.isComet && obj.tail) {
                    // 同步彗尾起点到彗核局部位置
                    obj.tail.position.copy(obj.mesh.position);
                    obj.pivot.updateMatrixWorld();

                    obj.mesh.getWorldPosition(_cometWorldPosition);
                    const distToSun = _cometWorldPosition.length();

                    // 换算成等效日心天文单位（AU）：真实彗星在进入水冰升华线（~3.5–4.2 AU）以内才挥发产生彗发与彗尾
                    const equivAU = isRealDistance() ? (distToSun / AU_SCENE) : sceneRadiusToAU(distToSun);
                    const frostFade = 1.0 - THREE.MathUtils.smoothstep(equivAU, 1.8, 4.2);
                    const activity = THREE.MathUtils.clamp(Math.pow(1.25 / Math.max(0.5, equivAU), 1.75) * frostFade, 0, 1);

                    if (activity < 0.008 || distToSun < 1e-3) {
                        obj.tail.visible = false;
                    } else {
                        obj.tail.visible = true;
                        // 世界空间严格背日向量 (+Z) 与轨道运动滞后方向 (+X)
                        _antiSunWorld.copy(_cometWorldPosition).divideScalar(distToSun);
                        const nu = obj.trueAnomaly || 0;
                        const ecc = obj.eccentricity || 0;
                        const sign = (obj.speed || 0) < 0 ? -1 : 1;
                        // 局部轨道平面内的瞬时速度切向：dr/dν = r·e·sin(ν)/(1+e·cos(ν))，转换到 (x=r cos ν, z=-r sin ν)
                        const denom = Math.max(0.02, 1 + ecc * Math.cos(nu));
                        const vxLocal = (-Math.sin(nu) + (ecc * Math.sin(nu) * Math.cos(nu)) / denom) * sign;
                        const vzLocal = (-Math.cos(nu) - (ecc * Math.sin(nu) * Math.sin(nu)) / denom) * sign;
                        obj.pivot.getWorldQuaternion(_cometParentWorldQuat);
                        _velWorld.set(vxLocal, 0, vzLocal).applyQuaternion(_cometParentWorldQuat).normalize();
                        _lagWorld.copy(_velWorld).negate().addScaledVector(_antiSunWorld, -_velWorld.dot(_antiSunWorld));
                        if (_lagWorld.lengthSq() < 1e-5) {
                            _lagWorld.set(0, 1, 0).cross(_antiSunWorld);
                        }
                        _lagWorld.normalize();
                        _upWorld.crossVectors(_antiSunWorld, _lagWorld).normalize();
                        _cometBasisMatrix.makeBasis(_lagWorld, _upWorld, _antiSunWorld);
                        _cometWorldQuat.setFromRotationMatrix(_cometBasisMatrix);
                        // 转换到父容器 orbitPivot 的局部空间，100% 消除父容器倾角与彗核自转带来的方向偏差
                        obj.tail.quaternion.copy(_cometParentWorldQuat).invert().multiply(_cometWorldQuat);

                        const maxLen = (obj.tail.userData.maxTailLength || 12) * (isRealDistance() ? 1.35 : 1.0);
                        const tailLen = maxLen * (0.22 + 0.78 * activity);
                        const tailWidth = tailLen * 0.22;
                        obj.tail.scale.set(tailWidth, tailWidth, tailLen);
                        obj.tail.userData.uniforms.uActivity.value = activity;
                        obj.tail.userData.uniforms.uPixelRatio.value = renderer.getPixelRatio();
                    }
                }
            });

            if (trackedObject) {
                trackedObject.getWorldPosition(_trackedTargetPos);
                
                if (!isTransitioningCamera) {
                    if (trackedObject.userData && trackedObject.userData._lastPos) {
                        _trackedMoveDelta.copy(_trackedTargetPos).sub(trackedObject.userData._lastPos);
                        camera.position.add(_trackedMoveDelta);
                    }
                    controls.target.copy(_trackedTargetPos);
                }
                
                if (trackedObject.userData) {
                    if (!trackedObject.userData._lastPos) trackedObject.userData._lastPos = new THREE.Vector3();
                    trackedObject.userData._lastPos.copy(_trackedTargetPos);
                }
            }

            if (sun && sunGlowObject && sunLensflare) {
                // Occlusion is visually stable across adjacent frames. Reuse
                // the raycast list and sample every other frame, which avoids a
                // scene-wide recursive raycast on every animation tick.
                _sunOcclusionFrame++;
                if (_sunOcclusionFrame % 2 === 0 || _sunOcclusionSceneSize !== scene.children.length) {
                    sun.getWorldPosition(_sunWorldPosition);
                    camera.getWorldPosition(_cameraWorldPosition);
                    _sunProjectionMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
                    _sunFrustum.setFromProjectionMatrix(_sunProjectionMatrix);

                    const sunInView = _sunFrustum.containsPoint(_sunWorldPosition);
                    let sunOccluded = false;

                    if (sunInView) {
                        _sunDirection.subVectors(_sunWorldPosition, _cameraWorldPosition).normalize();
                        raycaster.set(_cameraWorldPosition, _sunDirection);
                        if (_sunOcclusionSceneSize !== scene.children.length || _sunOcclusionFrame % 30 === 0) {
                            _sunOcclusionObjects = scene.children.filter(objInScene =>
                                objInScene !== sun &&
                                objInScene !== sunGlowObject &&
                                !(objInScene.type === 'Lensflare') &&
                                objInScene.isMesh &&
                                objInScene.material && !objInScene.material.transparent &&
                                objInScene.geometry && objInScene.visible
                            );
                            _sunOcclusionSceneSize = scene.children.length;
                        }
                        const intersects = raycaster.intersectObjects(_sunOcclusionObjects, true);
                        if (intersects.length > 0) {
                            const distanceToSun = _cameraWorldPosition.distanceTo(_sunWorldPosition);
                            const effectiveSunRadius = getWorldRadius(sun, sunRadiusVisual);
                            if (intersects[0].distance < distanceToSun - effectiveSunRadius) sunOccluded = true;
                        }
                    }
                    _sunOcclusionVisible = sunInView && !sunOccluded;
                }
                sunGlowObject.visible = _sunOcclusionVisible;
                sunLensflare.visible = _sunOcclusionVisible;
            }


            if (window.SolarJourney?.active()) window.SolarJourney.frame(frameDelta);
            else controls.update();
            updateScaleViewHelpers();
            updateEclipseShadows();
            if (starTwinkleUniforms) starTwinkleUniforms(renderer.getPixelRatio());
            if (skyGalaxyObject && skyGalaxyObject.userData.updateConstellations) {
                camera.getWorldDirection(_skyViewDir);
                // 正对太阳中心（夹角 < ~15°）俯瞰太阳系时抑制自动聚光灯，保持初始太阳系画面纯净；视线移向周围星空时自动浮现
                const camLen = camera.position.length() || 1;
                const toSunDot = -(_skyViewDir.x * camera.position.x + _skyViewDir.y * camera.position.y + _skyViewDir.z * camera.position.z) / camLen;
                // Preserve the full Milky Way in the overview. Dim the sky only
                // when the unobstructed solar disk fills a larger part of the view.
                const sunSize = sunRadiusVisual * sun.scale.x * camera.zoom / camLen;
                const glare = _sunOcclusionVisible && !starMapEnabled
                    ? THREE.MathUtils.smoothstep(sunSize, 0.05, 0.13) * THREE.MathUtils.smoothstep(toSunDot, 0.78, 1) : 0;
                const skyExposure = 1 - 0.32 * glare;
                const skyInfo = skyGalaxyObject.userData;
                skyInfo.exposure += (skyExposure - skyInfo.exposure) * (1 - Math.exp(-5 * frameDelta));
                skyInfo.setFade(skyInfo.exposure);
                const gazeForSpotlight = toSunDot > 0.966 ? null : _skyViewDir;
                skyGalaxyObject.userData.updateConstellations(frameDelta, gazeForSpotlight, isOrbitDragging);
                const labelEl = document.getElementById('sky-constellation-label');
                if (labelEl) {
                    const info = skyGalaxyObject.userData.getActiveOverlayInfo();
                    const activeGroup = (info.locked && (info.locked.kind === 'constellation' || info.locked.kind === 'asterism'))
                        ? info.locked
                        : (info.locked && info.locked.con && window.SkyCatalog ? window.SkyCatalog.getConstellation(info.locked.con) : (info.hovered && info.hovered.con && window.SkyCatalog ? window.SkyCatalog.getConstellation(info.hovered.con) : info.spotlight));
                    if (activeGroup && activeGroup.vec && !isOrbitDragging) {
                        _skyProjectVec.set(
                            camera.position.x + activeGroup.vec[0] * 1000,
                            camera.position.y + activeGroup.vec[1] * 1000,
                            camera.position.z + activeGroup.vec[2] * 1000
                        ).project(camera);
                        if (_skyProjectVec.z < 1 && Math.abs(_skyProjectVec.x) < 0.82 && Math.abs(_skyProjectVec.y) < 0.82) {
                            const lx = (_skyProjectVec.x * 0.5 + 0.5) * window.innerWidth;
                            const ly = (-_skyProjectVec.y * 0.5 + 0.5) * window.innerHeight;
                            const isZh = window.UI_LANG === 'zh';
                            const text = isZh ? (activeGroup.zh || activeGroup.en) : SiteLanguage.t(activeGroup.en).toUpperCase();
                            if (labelEl.textContent !== text) labelEl.textContent = text;
                            labelEl.style.transform = `translate3d(${Math.round(lx)}px, ${Math.round(ly)}px, 0) translate(-50%, -50%)`;
                            labelEl.classList.add('visible');
                        } else {
                            labelEl.classList.remove('visible');
                        }
                    } else {
                        labelEl.classList.remove('visible');
                    }
                }
            }
            renderer.render(scene, camera);
            if (sceneStopped) return;
            if (confirmRestoredFrame && !renderer.getContext().isContextLost()) {
                confirmRestoredFrame();
                confirmRestoredFrame = null;
            }
            // Shader compilation and initial uploads belong to solar_scene_ready.
            // Keep the first real stall after submission in the runtime sample.
            lastPresented = initialFrame ? performance.now() : frameTimestamp;
            if (solarRuntime) {
                if (measure) solarRuntime.frame(lastPresented, window.SOLAR_QUALITY.active);
                else solarRuntime.pause();
            }
            animationFrameId = requestAnimationFrame(animate);
 
        }

        function updateOrbitGlowLabel() {
            const button = document.getElementById('orbit-glow-button');
            if (!button) return;
            const isZh = window.UI_LANG === 'zh';
            button.textContent = orbitGlowEnabled
                ? (isZh ? '轨道发光：开' : 'Orbit glow: On')
                : (isZh ? '轨道发光：关' : 'Orbit glow: Off');
        }

        // Toggle orbit glow function
        function toggleOrbitGlow() {
            orbitGlowEnabled = !orbitGlowEnabled;
            const button = document.getElementById('orbit-glow-button');
            updateOrbitGlowLabel();
            
            if (orbitGlowEnabled) {
                button.style.borderColor = '#9966ff';
                button.style.boxShadow = '0 0 10px rgba(153,102,255,0.5)';
                
                // Enable glow for all orbit lines
                orbitLines.forEach(orbitLine => {
                    if (orbitLine.userData.isPlanetOrbit) {
                        orbitLine.material.color.setHex(0x9966ff);
                        orbitLine.material.opacity = 0.8;
                        orbitLine.material.linewidth = 2;
                    } else if (orbitLine.userData.isMoonOrbit) {
                        orbitLine.material.color.setHex(0x66aaff);
                        orbitLine.material.opacity = 0.6;
                        orbitLine.material.linewidth = 1;
                    }
                });
            } else {
                button.style.borderColor = '#444';
                button.style.boxShadow = 'none';
                
                // Disable glow for all orbit lines
                orbitLines.forEach(orbitLine => {
                    if (orbitLine.userData.isPlanetOrbit) {
                        orbitLine.material.color.setHex(0x282828);
                        orbitLine.material.opacity = 0.25;
                        orbitLine.material.linewidth = 1;
                    } else if (orbitLine.userData.isMoonOrbit) {
                        orbitLine.material.color.setHex(0x444444);
                        orbitLine.material.opacity = 0.3;
                        orbitLine.material.linewidth = 1;
                    }
                });
            }
        }

        // Keep play() in the original gesture, including touch and keyboard.
        // A superseded play promise must never turn the UI back on after a pause.
        const backgroundMusic = document.getElementById('background-music');
        const musicButton = document.getElementById('music-button');
        const musicLabels = {
            off:['Music: Off','音乐：关','Música: não','Música: no'],
            waiting:['Loading…','缓冲中…','Carregando…','Cargando…'],
            on:['Music: On','音乐：开','Música: sim','Música: sí'],
            error:['Retry','重试','Tentar de novo','Reintentar'],
            play:['Play music','播放音乐','Tocar música','Reproducir música'],
            pause:['Pause music','暂停音乐','Pausar música','Pausar música'],
            cancel:['Cancel loading music','取消加载音乐','Cancelar o carregamento da música','Cancelar la carga de música'],
            retry:['Music unavailable. Tap to retry.','音乐暂不可用，点击重试。','Música indisponível. Toque para tentar de novo.','Música no disponible. Toca para reintentar.']
        };
        let musicState = 'off', musicRequest = 0, musicStart = null;
        const wantsMusic = () => musicState === 'on' || musicState === 'waiting';
        const musicText = key => musicLabels[key][['en','zh','pt','es'].indexOf(SiteLanguage.read())] || SiteLanguage.t(musicLabels[key][0]);

        function updateMusicButtonLabel() {
            const action = {off:'play',on:'pause',waiting:'cancel',error:'retry'}[musicState];
            const label = musicText(action);
            musicButton.dataset.state = musicState;
            musicButton.querySelector('span').textContent = musicText(musicState);
            musicButton.setAttribute('aria-pressed', String(wantsMusic()));
            musicButton.setAttribute('aria-label', label);
            musicButton.title = label + ' · Beethoven — Moonlight Sonata';
        }
        function musicStatus(state) {
            if (musicState === state) return;
            musicState = state;
            updateMusicButtonLabel();
            if (state === 'error') {
                showToast(musicText('retry'));
                window.SiteAnalytics?.track('music_error', {code:backgroundMusic.error?.code || 0});
            }
            if (state === 'on' && musicStart !== null) {
                window.SiteAnalytics?.track('music_playing', {load_ms:Math.round(performance.now()-musicStart)});
                musicStart = null;
                try { localStorage.setItem('mzu-last-music', String(Date.now())); } catch { /* Optional convenience. */ }
            }
        }
        function toggleMusic() {
            const ticket = ++musicRequest;
            if (wantsMusic()) {
                musicStatus('off');
                backgroundMusic.pause();
                musicStart = null;
                return;
            }
            const retry = musicState === 'error' || backgroundMusic.error;
            musicStart = performance.now();
            musicStatus('waiting');
            const fail = () => {
                if (ticket === musicRequest && wantsMusic()) musicStatus('error');
            };
            try {
                if (retry) backgroundMusic.load();
                const playing = backgroundMusic.play();
                playing?.then(() => {
                    if (ticket === musicRequest && !backgroundMusic.paused && backgroundMusic.readyState >= 3) musicStatus('on');
                }, fail);
            } catch { fail(); }
        }

        function initializeMusicButton() {
            updateOrbitGlowLabel();
            updateMusicButtonLabel();
            backgroundMusic.addEventListener('playing', () => {
                if (!backgroundMusic.paused && wantsMusic()) musicStatus('on');
            });
            backgroundMusic.addEventListener('waiting', () => {
                if (!backgroundMusic.paused && wantsMusic()) musicStatus('waiting');
            });
            backgroundMusic.addEventListener('pause', () => {
                if (backgroundMusic.paused && wantsMusic() && !backgroundMusic.error) musicStatus('off');
            });
            backgroundMusic.addEventListener('error', () => {
                if (wantsMusic() && backgroundMusic.error) musicStatus('error');
            });
            // No autoplay. Keep the soundtrack off the initial resource path.
            const prime = () => {
                if (navigator.connection?.saveData || musicState !== 'off' || backgroundMusic.preload !== 'none') return;
                backgroundMusic.preload = 'metadata';
            };
            musicButton.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')prime()});
            musicButton.addEventListener('focus',prime);
            musicButton.addEventListener('pointerdown',prime,{passive:true});
            // Avoid competing with scene startup. Never call play() from a timer.
            // A previous play is never permission to turn the sound on again.
            const network = navigator.connection;
            if (network?.saveData || /2g|3g/.test(network?.effectiveType || '') ||
                window.top !== window || document.body.classList.contains('embed-mode')) return;
            const preconnect = document.createElement('link');
            preconnect.rel = 'preconnect';
            preconnect.href = new URL(backgroundMusic.querySelector('source').src).origin;
            preconnect.crossOrigin = 'anonymous';
            document.head.append(preconnect);
            let returning = false;
            try {
                const last = Number(localStorage.getItem('mzu-last-music'));
                returning = last > 0 && Date.now() - last < 30 * 86400000;
            } catch { /* Storage is optional. */ }
            // Metadata is only a hint. Skip speculative first-visit requests
            // on unknown, slow or metered connections and on planet pages.
            const fastHome = () => document.body.dataset.pageKind === 'home' &&
                network?.effectiveType === '4g' && network.downlink >= 1.5 &&
                network.type !== 'cellular' && !network.saveData;
            if (!returning && !fastHome()) return;
            const warm = () => {
                if (musicRequest || document.hidden || document.querySelector('dialog[open]') ||
                    !document.getElementById('loading-screen').hidden || /2g|3g/.test(network?.effectiveType || '')) return;
                if (returning || fastHome()) prime();
            };
            setTimeout(() => {
                if (window.requestIdleCallback) window.requestIdleCallback(warm,{ timeout:1200 });
                else warm();
            }, returning ? 1200 : 3500);
        }

        // 速度下拉框：艺术化速度 / 真实速度（多种时间倍率），并把选择记在本机
        function initializeTimeScaleControl() {
            const select = document.getElementById('time-select');
            const status = document.getElementById('time-status');
            if (!select) return;
            const describe = () => {
                const isZh = window.UI_LANG === 'zh';
                let text = isZh ? '视觉加速演示' : 'Compressed for viewing';
                if (realDaysPerSecond > 0) {
                    const yearSeconds = 365.256 / realDaysPerSecond;
                    const fmt = s => s < 90 ? `${Math.round(s)} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1)} h`;
                    text = isZh ? `地球年 ≈ ${fmt(yearSeconds)}` : `Earth year ≈ ${fmt(yearSeconds)}`;
                }
                if (status) status.textContent = window.SolarTimeline?.active()
                    ? (isZh ? '行星日历已接管时间' : 'Planet calendar active') : text;
            };
            refreshTimeLocale = describe;
            const apply = value => {
                const next = Array.from(select.options).some(option => option.value === value) ? value : 'artistic';
                realDaysPerSecond = next === 'artistic' ? 0 : Math.max(0, parseFloat(next) || 0);
                select.value = next;
                describe();
                return next;
            };
            let saved = null;
            try { saved = localStorage.getItem(TIME_SCALE_STORAGE_KEY); } catch (error) { saved = null; }
            apply(saved || select.value);
            const onChange = event => {
                const next = apply(event.target.value);
                try { localStorage.setItem(TIME_SCALE_STORAGE_KEY, next); } catch (error) { /* 无痕模式下不保存 */ }
            };
            select.addEventListener('change', onChange);
        }
