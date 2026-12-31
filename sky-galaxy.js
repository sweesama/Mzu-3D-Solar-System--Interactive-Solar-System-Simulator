// 真实坐标的星空与银河（首页和探索页共用）。全部由 Three.js 实时生成，不使用银河照片。
//
// 1. 亮星：耶鲁亮星星表 BSC5 的 9096 颗真实恒星（textures/bsc5_stars.bin，由 build_star_catalog.cjs 生成），
//    位置、亮度（星等）、颜色（光谱型 → 色温）都来自星表，所以猎户座、北斗七星等星座都在真实的位置。
// 2. 暗星：数万颗肉眼极限以下的暗星，密度按银河结构分布（银心方向和银道面附近更密，被尘埃挡住的地方更稀）。
// 3. 银河光带：着色器按真实银道坐标（l, b）计算：薄盘 + 厚盘 + 银心核球，叠加有名的星云区域
//    （盾牌座星云、人马座大星云、天鹅座星云、船底座星云）、暗尘带（大暗隙、煤袋、蛇夫座暗云）、
//    红色发射星云（船底座、礁湖、北美、猎户座、巴纳德环）和大、小麦哲伦云、仙女座星系。
//
// 坐标系：场景的 XZ 平面是黄道面，+Y 指向黄道北极，黄经 0°（春分点）指向 +X（与 main.js 中行星公转方向一致）。
(function (root) {
    const DEG = Math.PI / 180;
    const OBLIQUITY = 23.4393 * DEG;                 // J2000 黄赤交角

    // 赤道坐标（赤经、赤纬，弧度）→ 场景方向向量
    function equatorialToScene(ra, dec, target) {
        const cd = Math.cos(dec);
        const x = cd * Math.cos(ra), y = cd * Math.sin(ra), z = Math.sin(dec);
        const ye = y * Math.cos(OBLIQUITY) + z * Math.sin(OBLIQUITY);   // 转到黄道坐标
        const ze = -y * Math.sin(OBLIQUITY) + z * Math.cos(OBLIQUITY);
        return (target || new THREE.Vector3()).set(x, ze, -ye);
    }

    // 银道坐标轴（J2000）：X 指向银心，Z 指向银河北极，Y 指向银经 90°
    const GAL_Z = equatorialToScene(192.85948 * DEG, 27.12825 * DEG);
    const GAL_X = equatorialToScene(266.40500 * DEG, -28.93617 * DEG);
    GAL_X.sub(GAL_Z.clone().multiplyScalar(GAL_X.dot(GAL_Z))).normalize();
    const GAL_Y = new THREE.Vector3().crossVectors(GAL_Z, GAL_X).normalize();

    const NOISE = `
        float hash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vnoise(vec3 x){
            vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                       mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        // Keep all five octaves. On WebGL2 a runtime loop bound avoids
        // expanding the noise lattice at each call during shader compilation.
        #if __VERSION__ >= 300
        uniform int uBandOctaves;
        #else
        const int uBandOctaves = 5;
        #endif
        float fbm(vec3 p) {
            float s = 0.0, a = 0.5;
            for (int i = 0; i < uBandOctaves; i++) {
                s += a * vnoise(p);
                p = p * 2.03 + vec3(1.7, 9.2, 3.1);
                a *= 0.5;
            }
            return s / 0.97;
        }
    `;

    const bandVertex = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const bandFragment = `
        uniform float uIntensity; uniform float uFade; uniform vec3 uGx; uniform vec3 uGy; uniform vec3 uGz; varying vec3 vDir;
        #ifdef DATA
        uniform sampler2D uDust; uniform sampler2D uStars;
        #endif
        ${NOISE}
        // 银道坐标 (l, b)，单位：度；l 在 -180..180，0 为银心
        float blob(vec2 p, vec2 c, vec2 r){ vec2 d = p - c; d.x = mod(d.x + 180.0, 360.0) - 180.0; d.x *= cos(radians(p.y)); d /= r; return exp(-dot(d, d)); }
        float ring(vec2 p, vec2 c, float R, float w){ vec2 d = p - c; d.x = mod(d.x + 180.0, 360.0) - 180.0; d.x *= cos(radians(p.y)); float k = (length(d) - R) / w; return exp(-k * k); }
        float dither(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }
        void main(){
            vec3 d = normalize(vDir);
            vec3 g = vec3(dot(d, uGx), dot(d, uGy), dot(d, uGz));
            float L = degrees(atan(g.y, g.x));
            float B = degrees(asin(clamp(g.z, -1.0, 1.0)));
            vec2 p = vec2(L, B);
            float inner = exp(-L * L / 3600.0);                      // 1 = 朝向银心的半边

            // 结构噪声：沿银道面拉长（垂直方向压缩），并用"域扭曲"把云团扭成丝缕状
            vec3 q = vec3(g.x, g.y, g.z * 2.2);
            float n1 = fbm(q * 3.0 + 4.1);
            vec3 w = vec3(fbm(q * 5.0 + 1.7), fbm(q * 5.0 + 8.3), fbm(q * 5.0 + 3.9)) - 0.5;
            float n2 = fbm(q * 11.0 + w * 2.4);                       // 尘埃丝的主要形状
            float n3 = fbm(g * 34.0 + 7.3);                           // 细小的星云颗粒
            float n4 = vnoise(g * 90.0) * 0.6 + vnoise(g * 190.0) * 0.4; // 更细的颗粒：模拟无数分辨不出的暗星

            #ifdef DATA
            // 真实数据：亮度 = Gaia DR3 实测恒星光（已经是被尘埃挡过之后的样子）；
            // 再用 SFD 尘埃图里"比 Gaia 天区更细"的那部分起伏，刻出清晰的暗带边缘
            vec2 uv = vec2(fract(L / 360.0 + 1.0), (B + 90.0) / 180.0);
            float E = pow(10.0, texture2D(uDust, uv).r * 4.5 - 2.5);
            vec3 s = texture2D(uStars, uv).rgb;
            float Fb = pow(10.0, s.r * 4.5 - 5.0), Ff = pow(10.0, s.g * 4.5 - 5.0), Eb = pow(10.0, s.b * 4.5 - 2.5);
            // 7–13 等亮星（Fb）每个天区只有几十颗，统计起伏大、会变成斑点，这里不用；它们已由星表点亮
            float detail = clamp(exp(-0.65 * (log(1.0 + 1.55 * E) - log(1.0 + 1.55 * Eb))), 0.35, 1.5);
            float light = pow(Ff / 0.02, 1.15) * detail;
            float trans = clamp(detail, 0.0, 1.0);
            vec3 tint = mix(vec3(0.80, 0.85, 1.0), vec3(1.0, 0.88, 0.70), inner) * mix(vec3(1.0), vec3(1.0, 0.86, 0.72), smoothstep(0.2, 3.0, Eb));
            vec3 col = tint * light * mix(0.8, 1.2, n3) * mix(0.85, 1.15, n4);
            #else
            // 恒星光：薄盘 + 厚盘 + 核球（核球是银心附近一大团偏黄的老年恒星，上下各延伸十几度）
            float h = 3.0 + 3.0 * inner;
            float disk = (0.28 + 0.72 * exp(-L * L / 3900.0)) * (0.66 * exp(-B * B / (h * h)) + 0.34 * exp(-abs(B) / 9.0));
            float bulge = exp(-1.6 * length(vec2(L / 12.0, (B + 1.0) / 8.5))) + 0.35 * exp(-1.4 * length(vec2(L / 26.0, B / 15.0)));
            float clouds = 0.70 * blob(p, vec2(27.5, -2.5), vec2(3.2, 2.2))   // 盾牌座星云
                         + 0.90 * blob(p, vec2(2.5, -5.0), vec2(5.0, 3.2))    // 人马座大星云
                         + 0.45 * blob(p, vec2(12.0, -0.8), vec2(1.3, 0.9))   // M24 小人马座星云
                         + 0.50 * blob(p, vec2(76.0, 1.5), vec2(7.0, 3.5))    // 天鹅座星云
                         + 0.50 * blob(p, vec2(-73.0, -1.0), vec2(7.0, 3.0))  // 船底座
                         + 0.35 * blob(p, vec2(-33.0, -1.5), vec2(5.0, 2.5))  // 矩尺座
                         + 0.30 * blob(p, vec2(-50.0, 0.0), vec2(6.0, 3.0));  // 半人马座
            float grain = mix(0.55, 1.45, n3) * mix(0.75, 1.25, n4);
            float mottling = mix(0.5, 1.4, n1) * grain;

            // 星际尘埃（光学厚度）：贴着银道面的暗带，在银心到天鹅座一侧最浓，并分叉成"大暗隙"。
            // 边缘用较窄的阈值，暗带轮廓清晰锐利，而不是一团团烟雾
            float lane = exp(-pow((B - 0.6) / (1.5 + 2.2 * inner), 2.0)) * (0.35 + 0.65 * exp(-pow((L - 18.0) / 50.0, 2.0)));
            float rift = exp(-pow((B - 2.8) / 2.0, 2.0)) * smoothstep(5.0, 22.0, L) * smoothstep(88.0, 62.0, L);
            float clump = smoothstep(0.40, 0.62, n2 + 0.3 * (n1 - 0.5));
            float fine = mix(0.55, 1.35, n3);
            float tau = (lane * 3.2 + rift * 2.4) * clump * fine
                      + 2.6 * blob(p, vec2(-58.8, -0.6), vec2(2.6, 2.0)) * mix(0.7, 1.2, n3) // 煤袋星云
                      + 2.4 * blob(p, vec2(-3.0, 6.5), vec2(3.2, 1.1)) * clump                // 烟斗星云
                      + 1.6 * blob(p, vec2(-6.5, 16.0), vec2(3.0, 2.2)) * fine                // 蛇夫座 ρ 暗云
                      + 1.8 * blob(p, vec2(-4.0, 11.0), vec2(1.1, 4.0)) * clump               // 连到银道面的暗云丝
                      + 1.5 * blob(p, vec2(89.0, 2.0), vec2(3.5, 2.0)) * clump                // 北煤袋
                      + 1.2 * blob(p, vec2(173.0, -14.0), vec2(8.0, 5.0)) * clump;            // 金牛座暗云
            float trans = exp(-tau);

            vec3 diskColor = mix(vec3(0.76, 0.82, 1.0), vec3(1.0, 0.92, 0.80), inner);
            vec3 col = (diskColor * (disk + clouds) * mottling + vec3(1.0, 0.84, 0.64) * bulge * 2.2 * grain) * trans;
            col *= mix(vec3(1.0, 0.82, 0.66), vec3(1.0), trans);     // 尘埃边缘的光略微变红（星际红化）
            #endif

            // 红色发射星云（氢 α）
            float ha = 0.90 * blob(p, vec2(-72.4, -0.6), vec2(1.3, 1.0))      // 船底座大星云
                     + 0.60 * blob(p, vec2(6.0, -1.2), vec2(0.9, 0.7))        // 礁湖、三叶星云
                     + 0.35 * blob(p, vec2(16.5, 0.6), vec2(0.8, 0.6))        // 鹰状、ω 星云
                     + 0.55 * blob(p, vec2(85.0, -1.0), vec2(1.8, 1.4))       // 北美、鹈鹕星云
                     + 0.25 * blob(p, vec2(99.3, 3.7), vec2(1.6, 1.6))        // IC 1396
                     + 0.30 * blob(p, vec2(-153.7, -2.1), vec2(0.8, 0.8))     // 玫瑰星云
                     + 0.60 * blob(p, vec2(-151.0, -19.4), vec2(0.45, 0.6))    // 猎户座大星云
                     + 0.10 * ring(p, vec2(-153.0, -17.5), 7.0, 0.6) * smoothstep(0.45, 0.8, n2) // 巴纳德环
                     + 0.06 * blob(p, vec2(-102.0, -2.0), vec2(15.0, 13.0)) * n1  // 船帆座 Gum 星云
                     + 0.30 * blob(p, vec2(-80.5, -31.7), vec2(0.45, 0.45));  // 大麦哲伦云里的蜘蛛星云
            col += vec3(0.46, 0.28, 0.30) * ha * mix(0.5, 1.3, n2) * mix(0.5, 1.0, trans);

            // 河外星系：仙女座星系太小，Gaia 天区分辨不出，始终用模型；大、小麦哲伦云在数据模式下直接来自 Gaia
            col += vec3(0.86, 0.88, 1.0) * 0.10 * blob(p, vec2(121.2, -21.6), vec2(1.6, 0.6));
            #ifndef DATA
            col += vec3(0.86, 0.88, 1.0) * (0.20 * blob(p, vec2(-79.5, -32.9), vec2(4.8, 3.6)) * mix(0.4, 1.5, n3) + 0.22 * blob(p, vec2(-79.0, -33.6), vec2(2.8, 0.8)) * mix(0.6, 1.3, n3)
                                         + 0.12 * blob(p, vec2(-57.2, -44.3), vec2(2.4, 1.5)) * mix(0.5, 1.4, n3));
            #endif

            // 柔和的曝光曲线：亮处渐渐饱和，不会像直接放大那样过曝成一片白
            col = 1.0 - exp(-col * uIntensity);
            gl_FragColor = vec4(col * uFade, 1.0);
            #include <encodings_fragment>
            #ifndef BAKE
            gl_FragColor.rgb += dither(gl_FragCoord.xy) / 255.0;    // 抖动：消除暗部渐变的色带
            #endif
        }`;

    // 显示烘焙好的立方体贴图：每个像素只采样一次，开销极小
    const cubeFragment = `
        uniform samplerCube uCube; uniform float uFade; varying vec3 vDir;
        float dither(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }
        void main(){
            gl_FragColor = sRGBToLinear(vec4(textureCube(uCube, normalize(vDir)).rgb, 1.0));  // 贴图里存的是 sRGB
            #include <encodings_fragment>
            gl_FragColor.rgb = max(gl_FragColor.rgb + dither(gl_FragCoord.xy) / 255.0, 0.0) * uFade;
        }`;

    // 启动时把银河渲染到立方体贴图，之后每帧只读贴图。天空无需深度或模板缓冲。
    // 仍然是代码实时生成的，不是图片文件；只是不必每一帧都重新计算几十次噪声。
    function bakeBand(renderer, uniforms, size, defines, existing) {
        // 8 位 sRGB 存储（暗部精度和屏幕一样），不生成多级纹理：贴图像素比屏幕像素大，用不到。
        // 每面 1536 像素约占 57 MB 显存；之前的半精度浮点 + 多级纹理在 2048 时要 268 MB，手机吃不消。
        const target = existing || new THREE.WebGLCubeRenderTarget(size, {
            type: THREE.UnsignedByteType, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding,
            depthBuffer: false, stencilBuffer: false,
            generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter
        });
        const material = new THREE.ShaderMaterial({
            vertexShader: bandVertex, fragmentShader: bandFragment, side: THREE.BackSide,
            depthWrite: false, depthTest: false, defines: Object.assign({ BAKE: '' }, defines), uniforms: Object.assign({ uFade: { value: 1 } }, uniforms)
        });
        const bakeScene = new THREE.Scene();
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(10, 128, 96), material);
        bakeScene.add(sphere);
        new THREE.CubeCamera(0.1, 100, target).update(renderer, bakeScene);
        sphere.geometry.dispose();
        material.dispose();
        return target;
    }

    const starVertex = `
        attribute float aMag; attribute vec3 aColor;
        uniform float uPixelRatio; uniform float uGain; uniform float uFade; uniform float uSpikes;
        varying vec3 vColor; varying float vSpike; varying float vCoreScale;
        void main(){
            float flux = pow(10.0, -0.4 * (aMag - 4.0));                   // 星等 → 亮度（4 等星为 1）
            vColor = aColor * pow(clamp(flux, 0.015, 2.6), 0.68) * uGain * uFade;
            float baseSize = clamp(1.45 + (4.5 - aMag) * 0.82, 1.0, 6.2);
            // 一等亮星（视星等 < 1.8）适度扩大画布以容纳纤细十字微星芒，同时按比例缩小核心半径避免星点发胖
            float bright = uSpikes * (1.0 - smoothstep(-0.6, 1.85, aMag));
            float fullSize = mix(baseSize, clamp(10.0 + (1.8 - aMag) * 4.2, 10.0, 20.0), step(0.02, bright));
            vSpike = bright;
            vCoreScale = fullSize / baseSize;
            gl_PointSize = fullSize * uPixelRatio;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`;
    const starFragment = `
        varying vec3 vColor; varying float vSpike; varying float vCoreScale;
        void main(){
            vec2 uv = (gl_PointCoord - 0.5) * 2.0;
            float r = length(uv);
            if (r > 1.0) discard;
            float rc = r * vCoreScale;
            float core = exp(-rc * rc * 3.6);
            float halo = vSpike > 0.01 ? exp(-r * r * 5.2) * 0.16 * vSpike : 0.0;
            float spike = vSpike > 0.01
                ? (exp(-abs(uv.x * vCoreScale) * 9.5) * exp(-abs(uv.y) * 3.2)
                 + exp(-abs(uv.y * vCoreScale) * 9.5) * exp(-abs(uv.x) * 3.2)) * 0.30 * vSpike
                : 0.0;
            float a = core + halo + spike;
            if (a < 0.015) discard;
            gl_FragColor = vec4(vColor * a, 1.0);
            #include <encodings_fragment>
        }`;

    const lineVertex = `
        attribute float aGroup; attribute float aTip;
        uniform float uBaseAlpha; uniform float uPrimaryId; uniform float uPrimaryAlpha;
        uniform float uSecondaryId; uniform float uSecondaryAlpha; uniform float uFade;
        varying float vAlpha; varying float vHighlight;
        void main(){
            float isPri = 1.0 - step(0.5, abs(aGroup - uPrimaryId));
            float isSec = 1.0 - step(0.5, abs(aGroup - uSecondaryId));
            float hi = max(isPri * uPrimaryAlpha, isSec * uSecondaryAlpha);
            vHighlight = max(isPri, isSec * 0.65);
            vAlpha = max(uBaseAlpha, hi) * aTip * uFade;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`;
    const lineFragment = `
        uniform vec3 uBaseColor; uniform vec3 uHiColor;
        varying float vAlpha; varying float vHighlight;
        void main(){
            if (vAlpha < 0.004) discard;
            vec3 col = mix(uBaseColor, uHiColor, vHighlight);
            gl_FragColor = vec4(col * vAlpha, 1.0);
            #include <encodings_fragment>
        }`;

    const reticleVertex = `
        varying vec2 vUv;
        void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
    const reticleFragment = `
        uniform float uAlpha; uniform float uTime; uniform vec3 uColor;
        varying vec2 vUv;
        void main(){
            float r = length(vUv);
            if (r > 1.0 || uAlpha < 0.01) discard;
            float pulse = 0.76 + 0.03 * sin(uTime * 2.4);
            // 带四个对称缺口的纤细瞄准环 + 柔和外晕
            float ring = exp(-pow((r - pulse) / 0.042, 2.0));
            float gap = smoothstep(0.14, 0.28, abs(abs(vUv.x) - abs(vUv.y)) + 0.08);
            float ticks = exp(-pow((r - pulse) / 0.11, 2.0)) * (1.0 - smoothstep(0.03, 0.08, min(abs(vUv.x), abs(vUv.y))));
            float a = (ring * gap * 0.85 + ticks * 0.55) * uAlpha;
            if (a < 0.01) discard;
            gl_FragColor = vec4(uColor * a, 1.0);
            #include <encodings_fragment>
        }`;

    // 色温 → 颜色（Tanner Helland 黑体近似），再适度向白色靠拢：亮星保留更鲜明的橙红/冰蓝对比
    function temperatureColor(kelvin, target, offset, vivid) {
        const t = kelvin / 100;
        const r = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
        const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
        const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
        const mixK = vivid ? 0.74 : 0.6;
        const c = (v) => Math.min(1, Math.max(0, v / 255)) * mixK + (1 - mixK);
        target[offset] = c(r);
        target[offset + 1] = c(g);
        target[offset + 2] = c(b);
    }

    // 用于暗星分布的银河亮度近似（与着色器同一模型，去掉噪声）
    function galacticDensity(gx, gy, gz) {
        const DEG = Math.PI / 180;
        const L = Math.atan2(gy, gx) / DEG, B = Math.asin(Math.max(-1, Math.min(1, gz))) / DEG;
        const inner = Math.exp(-L * L / 3600), h = 3.2 + 2.6 * inner;
        const disk = (0.3 + 0.7 * Math.exp(-L * L / 3900)) * (0.68 * Math.exp(-B * B / (h * h)) + 0.32 * Math.exp(-Math.abs(B) / 10));
        const bulge = Math.exp(-1.7 * Math.hypot(L / 10, (B + 1.2) / 7));
        const lane = Math.exp(-Math.pow((B - 0.4) / (1.4 + 1.3 * inner), 2)) * (0.35 + 0.65 * Math.exp(-Math.pow((L - 18) / 48, 2)));
        return (disk + bulge * 1.5) * Math.exp(-lane * 1.3);
    }

    // Keep the same random sequence and float32 attributes in both paths.
    function sampleFaintStars(count, radius, ax, ay, az) {
        const positions = new Float32Array(count * 3);
        const mags = new Float32Array(count);
        const colors = new Float32Array(count * 3);
        const k = Math.log(2.5), scale = Math.exp(k * 3) - 1;
        let seed = 917331;
        const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < count;) {
            const y = rand() * 2 - 1, phi = rand() * Math.PI * 2, r = Math.sqrt(1 - y * y);
            const x = r * Math.cos(phi), z = r * Math.sin(phi);
            const draw = rand() * 1.9;
            if (draw > 0.12) {
                const gz = x * az.x + y * az.y + z * az.z;
                // At |b| >= 20 degrees even the widest disk (h=5.8)
                // plus the bulge at l=0 is below 0.061, before extinction.
                if (Math.abs(gz) >= 0.343 && draw > 0.181) continue;
                const gx = x * ax.x + y * ax.y + z * ax.z;
                const gy = x * ay.x + y * ay.y + z * ay.z;
                if (draw > 0.12 + galacticDensity(gx, gy, gz)) continue;
            }
            mags[i] = 9.5 - Math.log(1 + rand() * scale) / k;
            temperatureColor(3200 + Math.pow(rand(), 1.6) * 9000, colors, i * 3, false);
            positions[i * 3] = x * radius;
            positions[i * 3 + 1] = y * radius;
            positions[i * 3 + 2] = z * radius;
            i++;
        }
        return { positions, mags, colors };
    }

    // Share the sampler with the synchronous path. A blocked or stalled
    // worker must never leave the explorer waiting behind the loading screen.
    function prepareFaintStars(count, radius) {
        return new Promise(resolve => {
            let worker, url, timer;
            const finish = data => {
                clearTimeout(timer);
                worker?.terminate();
                if (url) URL.revokeObjectURL(url);
                resolve(data);
            };
            try {
                const body = [
                    temperatureColor.toString(), galacticDensity.toString(), sampleFaintStars.toString(),
                    'self.onmessage = ({ data }) => {',
                    '  const stars = sampleFaintStars(...data);',
                    '  self.postMessage(stars, [stars.positions.buffer, stars.mags.buffer, stars.colors.buffer]);',
                    '};'
                ].join('\n');
                url = URL.createObjectURL(new Blob([body], { type: 'application/javascript' }));
                worker = new Worker(url);
                worker.onmessage = e => finish(e.data);
                worker.onerror = e => { e.preventDefault(); finish(null); };
                timer = setTimeout(() => finish(null), 2500);
                worker.postMessage([count, radius * 0.97, GAL_X, GAL_Y, GAL_Z]);
            } catch { finish(null); }
        });
    }

    function loadCatalog(url = 'textures/bsc5_stars.bin') {
        return fetch(url)
            .then(res => { if (!res.ok) throw new Error(res.status); return res.arrayBuffer(); })
            .catch(err => { console.warn('亮星星表加载失败，只显示暗星和银河：', err); return null; });
    }

    function cullStarCells(scene, group, radius) {
        // The mobile viewport sees a small part of the celestial sphere.
        // Keep positions and magnitudes in catalog order and change only the
        // draw indices, without adding a draw call per sky cell.
        const skyCells = new WeakMap();
        const skyClip = new THREE.Matrix4(), skyFrustum = new THREE.Frustum();
        function indexStarCells(geometry) {
            const positions = geometry.attributes.position;
            const n = 12, bins = new Array(n * n * n);
            // The star layers are shells in sky-local coordinates.
            const half = radius / n;
            const bin = v => Math.min(n - 1, Math.max(0, Math.floor((v + radius) / (2 * half))));
            for (let i = 0; i < positions.count; i++) {
                const x = bin(positions.getX(i)), y = bin(positions.getY(i)), z = bin(positions.getZ(i));
                const key = x + n * (y + n * z);
                if (!bins[key]) {
                    const center = new THREE.Vector3(2*x + 1 - n, 2*y + 1 - n, 2*z + 1 - n).multiplyScalar(half);
                    // Enclose the whole cell, plus a margin for floating point rounding.
                    bins[key] = { sphere:new THREE.Sphere(center, half * 1.734), indices:[], visible:false };
                }
                bins[key].indices.push(i);
            }
            const Index = positions.count > 65535 ? Uint32Array : Uint16Array;
            const cells = bins.filter(Boolean);
            for (const cell of cells) cell.indices = new Index(cell.indices);
            const index = new THREE.BufferAttribute(new Index(positions.count), 1).setUsage(THREE.DynamicDrawUsage);
            geometry.setIndex(index);
            const state = { cells, index, clip:new THREE.Matrix4(), budget:null };
            skyCells.set(geometry, state);
            return state;
        }

        const previous = scene.onBeforeRender;
        // Buffer updates must precede Three's geometry upload for this
        // particular camera (including the scale-flight camera).
        scene.onBeforeRender = function (renderer, world, view) {
            previous.apply(this, arguments);
            if (!group.visible) return;
            skyClip.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse).multiply(group.matrixWorld);
            skyFrustum.setFromProjectionMatrix(skyClip);
            for (const points of group.children) {
                const geometry = points.geometry;
                if (!points.isPoints || !geometry.attributes.aMag) continue;
                let state = skyCells.get(geometry);
                if (!state) {
                    if (geometry.attributes.position.count > 65535 && !renderer.capabilities.isWebGL2 &&
                        !renderer.extensions.has('OES_element_index_uint')) continue;
                    state = indexStarCells(geometry);
                }
                // A stationary camera can change quality. Catalog layers have
                // no point limit, so their cached selection stays intact.
                const budget = points.userData.starLimit ?? Infinity;
                let changed = state.budget !== budget;
                if (!changed && state.clip.equals(skyClip)) continue;
                state.budget = budget;
                state.clip.copy(skyClip);
                for (const cell of state.cells) {
                    const visible = skyFrustum.intersectsSphere(cell.sphere);
                    if (cell.visible !== visible) changed = true;
                    cell.visible = visible;
                }
                if (!changed) continue;
                let count = 0;
                for (const cell of state.cells) {
                    if (!cell.visible) continue;
                    const indices = cell.indices;
                    if (indices[indices.length - 1] < budget) {
                        state.index.array.set(indices, count);
                        count += indices.length;
                    } else {
                        // Each cell is sorted by original vertex ID. Restrict
                        // the same prefix in every cell, preserving coverage.
                        for (let i = 0; i < indices.length && indices[i] < budget; i++) {
                            state.index.array[count++] = indices[i];
                        }
                    }
                }
                geometry.setDrawRange(0, count);
                if (count) {
                    state.index.updateRange.count = count;
                    state.index.needsUpdate = true;
                }
            }
        };
    }

    function makeStarPoints(positions, mags, colors, uniforms, additive) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('aMag', new THREE.BufferAttribute(mags, 1));
        geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
        const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
            vertexShader: starVertex, fragmentShader: starFragment, uniforms,
            // 不透明队列 + 关闭深度测试 + 叠加混合：星星在行星之前画好，行星再盖上去；
            // 这样即使真实大小模式把近裁剪面调到极小、远处深度精度失效，星星也不会闪烁或消失
            // additive 模式（叠加在页面原有的天空上）：改为透明队列 + 深度测试，被地面和近处物体正常遮挡
            transparent: !!additive, depthTest: !!additive, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
        }));
        points.frustumCulled = false;
        points.renderOrder = -9;
        return points;
    }

    // 把星座或星群的压缩折线构建为单次绘制的球面大圆弧线段（两端留出微小呼吸间隙不戳穿星核）
    function buildSphericalLines(entries, lineRadius, additive, baseHex, hiHex, fade) {
        const positions = [], groups = [], tips = [];
        const indexById = Object.create(null);
        const a = new THREE.Vector3(), b = new THREE.Vector3(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3();

        const slerpPoint = (u, v, omega, sinOmega, t, out) => {
            if (sinOmega < 1e-4) return out.copy(u).lerp(v, t).normalize().multiplyScalar(lineRadius);
            const s0 = Math.sin((1 - t) * omega) / sinOmega, s1 = Math.sin(t * omega) / sinOmega;
            return out.set(u.x * s0 + v.x * s1, u.y * s0 + v.y * s1, u.z * s0 + v.z * s1).multiplyScalar(lineRadius);
        };

        for (let idx = 0; idx < entries.length; idx++) {
            const entry = entries[idx];
            indexById[entry.id] = idx;
            for (const poly of entry.lines || []) {
                for (let k = 0; k + 3 < poly.length; k += 2) {
                    equatorialToScene((poly[k] / 100) * DEG, (poly[k + 1] / 100) * DEG, a);
                    equatorialToScene((poly[k + 2] / 100) * DEG, (poly[k + 3] / 100) * DEG, b);
                    const dot = Math.max(-1, Math.min(1, a.dot(b)));
                    const omega = Math.acos(dot);
                    if (omega < 0.002) continue;
                    const sinOmega = Math.sin(omega);
                    const pad = Math.min(0.22, (0.55 * DEG) / omega);
                    const tStart = pad, tEnd = 1 - pad;
                    const steps = Math.max(1, Math.ceil(omega / (4 * DEG)));
                    for (let s = 0; s < steps; s++) {
                        const u0 = tStart + (tEnd - tStart) * (s / steps);
                        const u1 = tStart + (tEnd - tStart) * ((s + 1) / steps);
                        slerpPoint(a, b, omega, sinOmega, u0, p0);
                        slerpPoint(a, b, omega, sinOmega, u1, p1);
                        positions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
                        groups.push(idx, idx);
                        tips.push(s === 0 ? 0.42 : 1.0, s === steps - 1 ? 0.42 : 1.0);
                    }
                }
            }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('aGroup', new THREE.Float32BufferAttribute(groups, 1));
        geometry.setAttribute('aTip', new THREE.Float32BufferAttribute(tips, 1));
        const lineUniforms = {
            uBaseAlpha: { value: 0 },
            uPrimaryId: { value: -999 }, uPrimaryAlpha: { value: 0 },
            uSecondaryId: { value: -999 }, uSecondaryAlpha: { value: 0 },
            uBaseColor: { value: new THREE.Color(baseHex) },
            uHiColor: { value: new THREE.Color(hiHex) },
            uFade: fade
        };
        const mesh = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({
            vertexShader: lineVertex, fragmentShader: lineFragment, uniforms: lineUniforms,
            transparent: !!additive, depthTest: !!additive, depthWrite: false,
            blending: THREE.AdditiveBlending, fog: false
        }));
        mesh.frustumCulled = false;
        mesh.renderOrder = -8;
        return { mesh, uniforms: lineUniforms, indexById };
    }

    /**
     * 创建星空 + 银河。
     * @param {object} [options]
     * @param {number} [options.radius=6000]      天空球半径，必须小于相机 far
     * @param {number} [options.intensity=1]      银河光带曝光（1 为默认，适合黑色太空背景）
     * @param {number} [options.starGain=1]       星星整体亮度
     * @param {number} [options.faintStars=30000] 暗星数量（按画质调整）
     * @param {number} [options.pixelRatio=1]     渲染像素比，保证高分屏上星点大小一致
     * @param {string} [options.catalogUrl]       亮星星表二进制文件地址
     * @param {THREE.WebGLRenderer} [options.renderer] 传入后，银河光带会在启动时烘焙成立方体贴图（推荐，省性能）
     * @param {number} [options.bakeSize=1024]    烘焙贴图每个面的边长（像素）
     * @param {boolean} [options.dataMaps=true]   是否加载真实观测数据图（textures/galaxy_dust.png、galaxy_stars.png）
     * @param {string} [options.dataPath='textures/'] 数据图所在目录
     * @param {THREE.Vector3} [options.centerToward] 可选：让银心朝向这个方向（用于行星表面的本地天空）
     * @param {boolean} [options.additive=false]  叠加在页面已有的天空颜色上（火星、外行星页面），而不是替换成黑色太空
     * @returns {THREE.Group} group.userData.setPixelRatio(pr) 更新星点大小；group.userData.setFade(0..1) 淡入淡出（如火星夜空）
     */
    function create(options) {
        const o = options || {};
        const radius = o.radius || 6000;
        const group = new THREE.Group();
        group.name = 'skyGalaxy';
        group.frustumCulled = false;
        // 在行星表面时：把整个天球转一下，让银心出现在指定方向（真实天空中银心的位置随地点和时间变化）
        if (o.centerToward) group.quaternion.setFromUnitVectors(GAL_X, o.centerToward.clone().normalize());

        const bandUniforms = { uBandOctaves: { value: 5 }, uIntensity: { value: 0.13 * (o.intensity === undefined ? 1 : o.intensity) }, uGx: { value: GAL_X }, uGy: { value: GAL_Y }, uGz: { value: GAL_Z } };
        const bakeSize = o.bakeSize || 1024;
        let cube = null;
        if (o.renderer) {
            try { cube = bakeBand(o.renderer, bandUniforms, bakeSize); }
            catch (err) { console.warn('银河烘焙失败，改为逐帧计算：', err); }
        }
        const additive = !!o.additive;
        const fade = { value: 1 };
        const band = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), new THREE.ShaderMaterial({
            vertexShader: bandVertex, fragmentShader: cube ? cubeFragment : bandFragment, side: THREE.BackSide,
            depthWrite: false, depthTest: additive, fog: false,
            transparent: additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
            uniforms: cube ? { uCube: { value: cube.texture }, uFade: fade } : Object.assign({ uFade: fade }, bandUniforms)
        }));
        band.name = 'milkyWayBand';
        band.renderOrder = -10;                      // 最先画，后面的一切都盖在它上面
        band.frustumCulled = false;
        group.add(band);

        // 真实观测数据（Gaia 恒星光 + SFD 尘埃，见 build_galaxy_maps.cjs）：加载完成后重新烘焙一次，
        // 把上面的模型银河换成数据银河；加载失败就继续用模型。页面启动时可以延后，
        // 由星图开关在用户真正需要时调用 loadDataMaps()。
        let dataMapPromise = null;
        const loadDataMaps = () => {
            if (dataMapPromise) return dataMapPromise;
            const base = o.dataPath || 'textures/';
            const loader = new THREE.TextureLoader();
            const load = (name) => new Promise((resolve, reject) => loader.load(base + name, (t) => {
                t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
                t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;   // 银经方向首尾相接
                resolve(t);
            }, undefined, reject));
            dataMapPromise = Promise.all([load('galaxy_dust.png'), load('galaxy_stars.png')]).then(([dustTex, starTex]) => {
                const dataUniforms = Object.assign({ uDust: { value: dustTex }, uStars: { value: starTex } }, bandUniforms);
                if (cube) {
                    // Overwrite all six faces in place. On mobile a second
                    // full-size cube during the swap can exhaust GPU memory.
                    bakeBand(o.renderer, dataUniforms, bakeSize, { DATA: '' }, cube);
                    dustTex.dispose(); starTex.dispose();     // 烘焙完就不再需要原始数据图
                } else {
                    Object.assign(band.material.uniforms, dataUniforms);
                    band.material.defines = { DATA: '' };
                    band.material.needsUpdate = true;
                }
                group.userData.dataLoaded = true;
            }).catch((err) => {
                console.warn('银河观测数据加载失败，继续使用模型：', err);
                return false;
            });
            return dataMapPromise;
        };
        if (o.dataMaps !== false) loadDataMaps();

        const uniforms = {
            uPixelRatio: { value: o.pixelRatio || 1 },
            uGain: { value: o.starGain === undefined ? 1 : o.starGain },
            uFade: fade,
            uSpikes: { value: o.spikes === false ? 0 : 1 }
        };
        let deepMarkerUniforms = null;
        group.userData.setPixelRatio = (pr) => {
            uniforms.uPixelRatio.value = pr;
            if (deepMarkerUniforms) deepMarkerUniforms.uPixelRatio.value = pr;
        };
        group.userData.setFade = (k) => { fade.value = k; group.visible = k > 0.005; };
        group.userData.setSpikes = (enabled) => { uniforms.uSpikes.value = enabled ? 1 : 0; };
        group.userData.loadDataMaps = loadDataMaps;
        // Unlike image textures, a render target has no CPU pixels to upload
        // after WebGL returns. Rebuild the sky before the first resumed draw.
        group.userData.restoreBand = () => {
            if (!cube) return;
            bakeBand(o.renderer, bandUniforms, bakeSize, undefined, cube);
            if (group.userData.dataLoaded) {
                group.userData.dataLoaded = false;
                dataMapPromise = null;
                loadDataMaps();
            }
        };
        const starRadius = radius * 0.97;
        if (o.scene && root.matchMedia?.('(pointer: coarse), (max-width: 720px)').matches) {
            cullStarCells(o.scene, group, starRadius);
        }
        const dir = new THREE.Vector3();

        const count = o.faintStars === undefined ? 30000 : o.faintStars;
        let faintPoints;
        let starLimit = Infinity;
        group.userData.setStarBudget = budget => {
            starLimit = budget >= count ? Infinity : Math.max(0, Math.floor(budget));
            if (!faintPoints) return;
            faintPoints.userData.starLimit = starLimit;
            // Desktop and WebGL1 without 32-bit indices draw the original
            // buffer directly. The indexed path applies the cap per sky cell.
            if (!faintPoints.geometry.index) faintPoints.geometry.setDrawRange(0, Math.min(count, starLimit));
        };
        const addFaint = data => {
            const faint = data || sampleFaintStars(count, starRadius, GAL_X, GAL_Y, GAL_Z);
            faintPoints = makeStarPoints(faint.positions, faint.mags, faint.colors, uniforms, additive);
            if (Number.isFinite(starLimit)) group.userData.setStarBudget(starLimit);
            group.add(faintPoints);
        };
        if (o.faintData) group.userData.faintReady = o.faintData.then(addFaint);
        else addFaint();

        // 亮星：真实星表
        const addCatalog = (buffer) => {
            const view = new DataView(buffer), count = buffer.byteLength / 8;
            const pos = new Float32Array(count * 3), mag = new Float32Array(count), col = new Float32Array(count * 3);
            for (let i = 0; i < count; i++) {
                const ra = view.getUint16(i * 8, true) / 65535 * Math.PI * 2;
                const dec = view.getInt16(i * 8 + 2, true) / 32767 * Math.PI / 2;
                equatorialToScene(ra, dec, dir).multiplyScalar(starRadius);
                pos.set([dir.x, dir.y, dir.z], i * 3);
                mag[i] = view.getInt16(i * 8 + 4, true) / 100;
                temperatureColor(2000 * Math.pow(20, view.getUint8(i * 8 + 6) / 255), col, i * 3, mag[i] < 2.5);
            }
            const stars = makeStarPoints(pos, mag, col, uniforms, additive);
            stars.name = 'brightStarCatalog';
            group.add(stars);
        };
        (o.catalog || loadCatalog(o.catalogUrl))
            .then(buffer => { if (buffer) addCatalog(buffer); })
            .catch(err => console.warn('亮星星表解析失败：', err));

        // 星座连线、著名星群与深空选中定位环（当加载了 SkyCatalog 且启用星座图层时创建）
        const catalog = root.SkyCatalog;
        if (o.constellations && catalog) {
            const lineRadius = radius * 0.962;
            const conLayer = buildSphericalLines(catalog.CONSTELLATIONS, lineRadius, additive, 0x5c84bf, 0x9ec5ff, fade);
            conLayer.mesh.name = 'constellationLines';
            group.add(conLayer.mesh);

            const astLayer = buildSphericalLines(catalog.ASTERISMS, lineRadius * 0.999, additive, 0xffca63, 0xffe09a, fade);
            astLayer.mesh.name = 'asterismLines';
            group.add(astLayer.mesh);

            const reticleSize = radius * 0.042;
            const reticleUniforms = { uAlpha: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color(0xffd479) } };
            const reticle = new THREE.Mesh(new THREE.PlaneGeometry(reticleSize, reticleSize), new THREE.ShaderMaterial({
                vertexShader: reticleVertex, fragmentShader: reticleFragment, uniforms: reticleUniforms,
                transparent: !!additive, depthTest: !!additive, depthWrite: false,
                blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false
            }));
            reticle.name = 'skyTargetReticle';
            reticle.frustumCulled = false;
            reticle.renderOrder = -7;
            reticle.visible = false;
            group.add(reticle);

            // Deep-sky targets are quiet when the sky map is closed. Once it
            // is open, small blue markers provide a forgiving tap target.
            // The catalog remains the source of truth for generated entries.
            const deepSky = Array.isArray(catalog.DEEP_SKY) ? catalog.DEEP_SKY : [];
            const deepPositions = [];
            for (const item of deepSky) {
                if (!item.vec) continue;
                deepPositions.push(item.vec[0] * lineRadius, item.vec[1] * lineRadius, item.vec[2] * lineRadius);
            }
            const deepGeometry = new THREE.BufferGeometry();
            deepGeometry.setAttribute('position', new THREE.Float32BufferAttribute(deepPositions, 3));
            deepMarkerUniforms = {
                uAlpha: { value: 0 },
                uPixelRatio: { value: o.pixelRatio || 1 },
                uTime: { value: 0 }
            };
            const deepMarkers = new THREE.Points(deepGeometry, new THREE.ShaderMaterial({
                uniforms: deepMarkerUniforms,
                vertexShader: `
                    uniform float uPixelRatio, uTime;
                    varying float vPulse;
                    void main() {
                        vec4 mv = modelViewMatrix * vec4(position, 1.0);
                        gl_Position = projectionMatrix * mv;
                        vPulse = 0.82 + 0.18 * sin(uTime * 1.8 + position.x * 0.003);
                        gl_PointSize = min(18.0, max(7.0, 10.0 * uPixelRatio)) * vPulse;
                    }`,
                fragmentShader: `
                    uniform float uAlpha;
                    varying float vPulse;
                    void main() {
                        vec2 p = gl_PointCoord - 0.5;
                        float r = length(p) * 2.0;
                        float ring = (1.0 - smoothstep(0.60, 1.0, r)) * smoothstep(0.28, 0.48, r);
                        float core = 1.0 - smoothstep(0.0, 0.24, r);
                        vec3 color = mix(vec3(0.33, 0.66, 1.0), vec3(0.82, 0.94, 1.0), core);
                        gl_FragColor = vec4(color, (ring * 0.62 + core * 0.92) * uAlpha * vPulse);
                    }`,
                transparent: true, depthTest: false, depthWrite: false,
                blending: THREE.AdditiveBlending, fog: false
            }));
            deepMarkers.name = 'deepSkyTargetMarkers';
            deepMarkers.frustumCulled = false;
            deepMarkers.renderOrder = -6;
            group.add(deepMarkers);
            let deepMarkerCount = deepPositions.length / 3;
            const syncDeepSkyMarkers = () => {
                const current = deepSky.filter(item => item?.vec);
                if (current.length === deepMarkerCount) return;
                const positions = [];
                for (const item of current) {
                    positions.push(item.vec[0] * lineRadius, item.vec[1] * lineRadius, item.vec[2] * lineRadius);
                }
                deepMarkers.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
                deepMarkers.geometry.computeBoundingSphere();
                deepMarkerCount = current.length;
            };

            const state = {
                mode: o.constellationMode || 'focus', // 'off' | 'focus' | 'all'
                lockedItem: null,
                hoveredItem: null,
                spotlightCon: null,
                targetReticleAlpha: 0
            };

            const applyTargets = (dt, viewDir, isOrbitDragging) => {
                const step = Math.min(1, (dt || 0.016) * 6.5);
                syncDeepSkyMarkers();
                // 1. 全天星座底线透明度（拖动镜头旋转太阳系时略微压暗，让位给行星轨道）
                const wantBase = state.mode === 'all' ? (isOrbitDragging ? 0.10 : 0.17) : 0;
                conLayer.uniforms.uBaseAlpha.value += (wantBase - conLayer.uniforms.uBaseAlpha.value) * step;

                // 2. 主高亮星座：优先显示用户点击/搜索锁定的目标所属星座
                let priConCode = null, wantPri = 0;
                if (state.lockedItem) {
                    if (state.lockedItem.kind === 'constellation') { priConCode = state.lockedItem.id; wantPri = 0.62; }
                    else if (state.lockedItem.con) { priConCode = state.lockedItem.con; wantPri = 0.48; }
                }
                if (priConCode && conLayer.indexById[priConCode] !== undefined) {
                    conLayer.uniforms.uPrimaryId.value = conLayer.indexById[priConCode];
                }
                conLayer.uniforms.uPrimaryAlpha.value += (wantPri - conLayer.uniforms.uPrimaryAlpha.value) * step;
                if (conLayer.uniforms.uPrimaryAlpha.value < 0.005 && !priConCode) conLayer.uniforms.uPrimaryId.value = -999;

                // 3. 次高亮星座：悬停亮星所属星座，或聚光灯模式下视线中心对准的星座
                let secConObj = null, wantSec = 0;
                if (state.hoveredItem && state.hoveredItem.con) {
                    secConObj = catalog.getConstellation(state.hoveredItem.con);
                    wantSec = 0.44;
                } else if (state.mode === 'focus' && viewDir) {
                    secConObj = catalog.findNearestConstellation(viewDir.x, viewDir.y, viewDir.z, 0.87);
                    wantSec = secConObj ? (isOrbitDragging ? 0.18 : 0.30) : 0;
                }
                state.spotlightCon = secConObj;
                if (secConObj && secConObj.id !== priConCode && conLayer.indexById[secConObj.id] !== undefined) {
                    conLayer.uniforms.uSecondaryId.value = conLayer.indexById[secConObj.id];
                } else {
                    wantSec = 0;
                }
                conLayer.uniforms.uSecondaryAlpha.value += (wantSec - conLayer.uniforms.uSecondaryAlpha.value) * step;
                conLayer.mesh.visible = conLayer.uniforms.uBaseAlpha.value > 0.004
                    || conLayer.uniforms.uPrimaryAlpha.value > 0.004
                    || conLayer.uniforms.uSecondaryAlpha.value > 0.004;

                // 4. 著名星群金色连线（如北斗七星、夏季大三角）
                let astIdx = -999, wantAst = 0;
                if (state.lockedItem && state.lockedItem.kind === 'asterism') {
                    astIdx = astLayer.indexById[state.lockedItem.id] ?? -999;
                    wantAst = 0.62;
                }
                if (astIdx >= 0) astLayer.uniforms.uPrimaryId.value = astIdx;
                astLayer.uniforms.uPrimaryAlpha.value += (wantAst - astLayer.uniforms.uPrimaryAlpha.value) * step;
                astLayer.mesh.visible = astLayer.uniforms.uPrimaryAlpha.value > 0.004;

                // 5. 选中恒星或深空星云的呼吸定位环
                reticleUniforms.uTime.value += dt || 0.016;
                reticleUniforms.uAlpha.value += (state.targetReticleAlpha - reticleUniforms.uAlpha.value) * step;
                reticle.visible = reticleUniforms.uAlpha.value > 0.01;
                deepMarkerUniforms.uTime.value += dt || 0.016;
                const wantDeepMarkers = state.mode === 'off' ? 0 : (isOrbitDragging ? 0.56 : 0.9);
                deepMarkerUniforms.uAlpha.value += (wantDeepMarkers - deepMarkerUniforms.uAlpha.value) * step;
                deepMarkers.visible = deepMarkerUniforms.uAlpha.value > 0.01;
            };

            group.userData.setConstellationMode = (mode) => {
                state.mode = ['off', 'focus', 'all'].includes(mode) ? mode : 'focus';
                return state.mode;
            };
            group.userData.getConstellationMode = () => state.mode;
            group.userData.setHoveredSkyItem = (item) => { state.hoveredItem = item || null; };
            group.userData.pickDeepSky = (dx, dy, dz, maxAngleRad = 0.035) => {
                if (state.mode === 'off' || !deepSky.length) return null;
                const threshold = Math.cos(maxAngleRad);
                let best = null;
                let bestDot = threshold;
                for (const item of deepSky) {
                    if (!item?.vec) continue;
                    const dot = dx * item.vec[0] + dy * item.vec[1] + dz * item.vec[2];
                    if (dot > bestDot) {
                        bestDot = dot;
                        best = item;
                    }
                }
                return best;
            };
            group.userData.setLockedSkyItem = (item) => {
                state.lockedItem = item || null;
                if (item && (item.kind === 'star' || item.kind === 'deepsky') && item.vec) {
                    reticle.position.set(item.vec[0] * lineRadius, item.vec[1] * lineRadius, item.vec[2] * lineRadius);
                    reticle.lookAt(0, 0, 0);
                    reticleUniforms.uColor.value.setHex(item.kind === 'deepsky' ? 0x8cc8ff : 0xffd479);
                    state.targetReticleAlpha = 0.92;
                } else {
                    state.targetReticleAlpha = 0;
                }
            };
            group.userData.getActiveOverlayInfo = () => ({
                locked: state.lockedItem,
                hovered: state.hoveredItem,
                spotlight: state.spotlightCon
            });
            group.userData.updateConstellations = applyTargets;
        }
        return group;
    }

    root.SkyGalaxy = Object.freeze({ create, prepareFaintStars, loadCatalog, equatorialToScene, axes: { x: GAL_X, y: GAL_Y, z: GAL_Z } });
}(typeof globalThis !== 'undefined' ? globalThis : this));
