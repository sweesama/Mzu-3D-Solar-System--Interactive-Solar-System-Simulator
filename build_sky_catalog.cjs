// 从公开天文星表构建前端宇宙探索数据模块 sky-catalog.js。
// 数据来源：
// 1. 恒星坐标、视星等、色指数与三角视差：ESA Hipparcos 新归算星表 (van Leeuwen 2007, public.hipparcos_newreduction)
// 2. 88 星座连线、星群连线与基础多语星名：改编自 d3-celestial (Copyright (c) 2015 Olaf Frohn, BSD 3-Clause License)
// 3. 中文星座名与恒星常用名：按中国天文学会审定标准简体中文名校订，并补充大众常用俗称便于搜索
//
// 用法：node build_sky_catalog.cjs <数据缓存目录，默认 $TEMP/bsc>
const fs = require('fs');
const path = require('path');

const srcDir = process.argv[2] || path.join(process.env.TEMP || '/tmp', 'bsc');
const constellationsRaw = JSON.parse(fs.readFileSync(path.join(srcDir, 'constellations.json'), 'utf8'));
const constellationLinesRaw = JSON.parse(fs.readFileSync(path.join(srcDir, 'constellations.lines.json'), 'utf8'));
const asterismsRaw = JSON.parse(fs.readFileSync(path.join(srcDir, 'asterisms.json'), 'utf8'));
const starNamesRaw = JSON.parse(fs.readFileSync(path.join(srcDir, 'starnames.json'), 'utf8'));
const starNamesCnRaw = JSON.parse(fs.readFileSync(path.join(srcDir, 'starnames.cn.json'), 'utf8'));
const stars6Raw = JSON.parse(fs.readFileSync(path.join(srcDir, 'stars.6.json'), 'utf8'));
const hipCsv = fs.readFileSync(path.join(srcDir, 'hip_plx.csv'), 'utf8');

// ---------- 1. 中国天文学会标准 88 星座简体中文名与俗称别名 ----------
const CONSTELLATION_ZH = {
    And: ['仙女座'], Ant: ['唧筒座'], Aps: ['天燕座'], Aqr: ['宝瓶座', '水瓶座'], Aql: ['天鹰座'],
    Ara: ['天坛座'], Ari: ['白羊座', '牡羊座'], Aur: ['御夫座'], Boo: ['牧夫座'], Cae: ['雕具座'],
    Cam: ['鹿豹座'], Cnc: ['巨蟹座'], CVn: ['猎犬座'], CMa: ['大犬座'], CMi: ['小犬座'],
    Cap: ['摩羯座', '山羊座'], Car: ['船底座'], Cas: ['仙后座'], Cen: ['半人马座'], Cep: ['仙王座'],
    Cet: ['鲸鱼座'], Cha: ['蝘蜓座'], Cir: ['圆规座'], Col: ['天鸽座'], Com: ['后发座'],
    CrA: ['南冕座'], CrB: ['北冕座'], Crv: ['乌鸦座'], Crt: ['巨爵座'], Cru: ['南十字座'],
    Cyg: ['天鹅座'], Del: ['海豚座'], Dor: ['剑鱼座'], Dra: ['天龙座'], Equ: ['小马座'],
    Eri: ['波江座'], For: ['天炉座'], Gem: ['双子座'], Gru: ['天鹤座'], Her: ['武仙座'],
    Hor: ['时钟座'], Hya: ['长蛇座'], Hyi: ['水蛇座'], Ind: ['印第安座'], Lac: ['蝎虎座'],
    Leo: ['狮子座'], LMi: ['小狮座'], Lep: ['天兔座'], Lib: ['天秤座', '天平座'], Lup: ['豺狼座'],
    Lyn: ['天猫座'], Lyr: ['天琴座'], Men: ['山案座'], Mic: ['显微镜座'], Mon: ['麒麟座'],
    Mus: ['苍蝇座'], Nor: ['矩尺座'], Oct: ['南极座'], Oph: ['蛇夫座'], Ori: ['猎户座'],
    Pav: ['孔雀座'], Peg: ['飞马座'], Per: ['英仙座'], Phe: ['凤凰座'], Pic: ['绘架座'],
    Psc: ['双鱼座'], PsA: ['南鱼座'], Pup: ['船尾座'], Pyx: ['罗盘座'], Ret: ['网罟座'],
    Sge: ['天箭座'], Sgr: ['人马座', '射手座'], Sco: ['天蝎座'], Scl: ['玉夫座'], Sct: ['盾牌座'],
    Ser: ['巨蛇座'], Sex: ['六分仪座'], Tau: ['金牛座'], Tel: ['望远镜座'], Tri: ['三角座'],
    TrA: ['南三角座'], Tuc: ['杜鹃座'], UMa: ['大熊座'], UMi: ['小熊座'], Vel: ['船帆座'],
    Vir: ['室女座', '处女座'], Vol: ['飞鱼座'], Vul: ['狐狸座']
};

// 繁体常见字转简体（用于清理 starnames.json 里的个别繁体星官名）
const TRAD_TO_SIMP = {
    '軒': '轩', '轅': '辕', '參': '参', '畢': '毕', '婁': '娄', '昴': '昴', '觜': '觜', '鬼': '鬼',
    '柳': '柳', '張': '张', '翼': '翼', '軫': '轸', '氐': '氐', '房': '房', '尾': '尾', '箕': '箕',
    '斗': '斗', '牛': '牛', '女': '女', '虛': '虚', '危': '危', '室': '室', '壁': '壁', '奎': '奎',
    '胃': '胃', '織': '织', '鉤': '勾', '陳': '陈', '極': '极', '車': '车', '軍': '军', '門': '门',
    '師': '师', '鶴': '鹤', '鳥': '鸟', '龍': '龙', '馬': '马', '魚': '鱼', '鵝': '鹅', '鷹': '鹰',
    '獵': '猎', '雙': '双', '寶': '宝', '處': '处', '飛': '飞', '長': '长', '風': '风', '雲': '云',
    '電': '电', '雷': '雷', '閣': '阁', '騰': '腾', '離': '离', '敗': '败', '臼': '臼', '杵': '杵',
    '鉞': '钺', '鈇': '鈇', '鑕': '锧', '芻': '刍', '藁': '藁', '苑': '苑', '園': '园', '廁': '厕',
    '屏': '屏', '屎': '屎', '闕': '阙', '瀆': '渎', '樽': '樽', '爟': '爟', '軒': '轩', '璣': '玑',
    '權': '权', '開': '开', '陽': '阳', '搖': '摇', '槍': '枪', '棓': '棓', '貫': '贯', '索': '索',
    '紀': '纪', '肆': '肆', '斛': '斛', '樓': '楼', '庫': '库', '騎': '骑', '陣': '阵', '將': '将',
    '頓': '顿', '頑': '顽', '漸': '渐', '臺': '台', '輦': '辇', '奚': '奚', '仲': '仲', '鈎': '钩',
    '墳': '坟', '壘': '垒', '陣': '阵', '羽': '羽', '林': '林', '綱': '纲', '釔': '钇', '螣': '螣'
};
function toSimp(str) {
    if (!str) return '';
    return String(str).replace(/[\u2000-\u200f]/g, ' ').trim().split('').map(ch => TRAD_TO_SIMP[ch] || ch).join('');
}

// 经度 [-180, 180] 转标准赤经 [0, 360)
function normRa(lon) {
    let r = Number(lon) % 360;
    if (r < 0) r += 360;
    return Math.round(r * 1000) / 1000;
}
function normDec(lat) {
    return Math.round(Number(lat) * 1000) / 1000;
}

// ---------- 2. 解析 Hipparcos 新归算视差 ----------
const hipTable = new Map();
for (const line of hipCsv.trim().split(/\r?\n/).slice(1)) {
    const [hip, ra, dec, plx, ePlx, hpMag, bv] = line.split(',');
    if (!hip) continue;
    hipTable.set(Number(hip), {
        ra: Number(ra),
        dec: Number(dec),
        plx: Number(plx),
        ePlx: Number(ePlx),
        hpMag: Number(hpMag),
        bv: bv !== '' ? Number(bv) : null
    });
}

// ---------- 3. 著名恒星的权威物理校准值、大众熟知中文名与双语科学故事 ----------
// 对于极远超巨星（三角视差误差较大）或双星主星，采用现代干涉仪/天体物理公认测量值校准
const STAR_OVERRIDES = {
    32349: {
        zh: '天狼星', aliases: ['天狼', '大犬座α'], ly: 8.60, temp: 9940, rSun: 1.71,
        storyEn: 'The brightest star in Earth’s night sky — a hot blue-white star with a tiny white-dwarf companion.',
        storyZh: '地球夜空中最亮的恒星，是一颗炙热的蓝白色恒星，身边还绕着一颗只有地球大小的白矮星伴星。'
    },
    30438: {
        zh: '老人星', aliases: ['老人', '南极老人星', '船底座α'], ly: 310, temp: 7400, rSun: 71,
        storyEn: 'The second-brightest night star and a luminous yellow-white supergiant used by spacecraft for deep-space navigation.',
        storyZh: '全天第二亮星，是一颗巨大的黄白色超巨星，许多深空探测器都用它来校准飞行姿态。'
    },
    70890: {
        en: 'Proxima Centauri', zh: '比邻星', bayer: 'α Cen C', con: 'Cen', mag: 11.13,
        aliases: ['半人马座比邻星', '最近恒星'], ly: 4.2465, temp: 3042, rSun: 0.154,
        storyEn: 'The closest star to our Solar System — a dim red dwarf hosting an Earth-sized planet (Proxima b), yet too faint to see with the unaided eye.',
        storyZh: '离太阳系最近的恒星邻居！它是一颗暗淡的红矮星，拥有一颗地球大小的行星，但因本身太暗，肉眼无法直接看见。'
    },
    // Use the AB orbital parallax, not separate single-star solutions for
    // this close binary (Akeson et al. 2021, Table 8, 750.81 mas).
    // https://arxiv.org/pdf/2104.10086
    71681: {
        zh: '南门二B', aliases: ['南门二 B', '半人马座α2', 'Alpha Centauri B', '半人马座α B'], ly: 3261.56 / 750.81
    },
    71683: {
        en: 'Alpha Centauri A', zh: '南门二', aliases: ['Rigil Kentaurus', 'Alpha Centauri', '半人马座α'], ly: 3261.56 / 750.81, temp: 5790, rSun: 1.22,
        storyEn: 'A close twin of our Sun in the nearest bright star system, forming a triple system with Toliman and Proxima Centauri.',
        storyZh: '距离太阳系最近的亮星系统，主星大小和温度都与太阳极为相似，与伴星和比邻星组成三合星系统。'
    },
    69673: {
        zh: '大角星', aliases: ['大角', '牧夫座α'], ly: 36.7, temp: 4286, rSun: 25.4,
        storyEn: 'An aging orange giant swollen to 25 times the Sun’s width — a preview of what our Sun will become in 5 billion years.',
        storyZh: '一颗膨胀到太阳直径 25 倍的橙色红巨星，展示了太阳在约 50 亿年后的未来模样。'
    },
    91262: {
        zh: '织女星', aliases: ['织女一', '织女', '天琴座α'], ly: 25.04, temp: 9602, rSun: 2.36,
        storyEn: 'Spinning so fast it bulges at the equator; Vega was Earth’s North Star 14,000 years ago and serves as astronomy’s magnitude-zero benchmark.',
        storyZh: '自转极快、赤道明显鼓起的蓝白亮星；它是天文学“零等星”的亮度基准，一万四千年前曾是地球的北极星。'
    },
    24608: {
        zh: '五车二', aliases: ['御夫座α'], ly: 42.9, temp: 4970, rSun: 11.9,
        storyEn: 'What looks like one golden star to the eye is actually two giant yellow stars orbiting each other every 104 days.',
        storyZh: '肉眼看似一颗金黄色亮星，实际上是两颗巨大的黄色巨星以 104 天为周期互相绕转。'
    },
    24436: {
        zh: '参宿七', aliases: ['猎户座β'], ly: 863, temp: 12100, rSun: 78.9,
        storyEn: 'Orion’s dazzling blue-white foot — a supergiant shining with the light of roughly 120,000 Suns.',
        storyZh: '猎户座左脚那颗耀眼的蓝超巨星，发光本领约为太阳的 12 万倍。'
    },
    37279: {
        zh: '南河三', aliases: ['小犬座α'], ly: 11.46, temp: 6530, rSun: 2.05,
        storyEn: 'One of our closest bright stellar neighbors, accompanied by a faint white dwarf much like Sirius.',
        storyZh: '距离太阳系非常近的明亮邻居之一，和天狼星一样也有一颗微小的白矮星伴星。'
    },
    7588: {
        zh: '水委一', aliases: ['波江座α'], ly: 139, temp: 15000, rSun: 9.1,
        storyEn: 'The flattest known star — whirling so rapidly that its equator is 56% wider than its poles.',
        storyZh: '已知最“扁”的恒星——因高速自转，它的赤道直径比两极宽出整整 56%。'
    },
    27989: {
        zh: '参宿四', aliases: ['猎户座α'], ly: 548, temp: 3600, rSun: 764,
        storyEn: 'A colossal red supergiant on Orion’s shoulder. Placed at the center of our Solar System, its surface would swallow Mars and reach toward Jupiter.',
        storyZh: '猎户座右肩上的巨型红超巨星。如果把它放在太阳的位置，它的表面会吞没水星、金星、地球和火星，一直延伸到木星轨道附近！'
    },
    97649: {
        zh: '牛郎星', aliases: ['河鼓二', '天鹰座α'], ly: 16.73, temp: 7550, rSun: 1.8,
        storyEn: 'Just 16.7 light-years away, Altair spins once in under 9 hours — compared with the Sun’s 25 days.',
        storyZh: '距离我们仅 16.7 光年，与织女星隔银河相望；它不到 9 小时就自转一圈（太阳需要约 25 天）。'
    },
    21421: {
        zh: '毕宿五', aliases: ['金牛座α'], ly: 65.3, temp: 3910, rSun: 44.1,
        storyEn: 'The fiery orange eye of Taurus the Bull; NASA’s Pioneer 10 probe is heading in its direction and will pass by in about 2 million years.',
        storyZh: '金牛座橙红色的“牛眼”；NASA 的先驱者 10 号探测器正朝它的方向飞去，约 200 万年后才会抵达。'
    },
    65474: {
        zh: '角宿一', aliases: ['室女座α'], ly: 250, temp: 25300, rSun: 7.47,
        storyEn: 'Two scorching blue stars orbiting so closely that mutual gravity pulls both into egg shapes.',
        storyZh: '由两颗炽热的蓝巨星近距离绕转组成，强大的引力把彼此都拉成了鸡蛋形。'
    },
    80763: {
        zh: '心宿二', aliases: ['大火', '天蝎座α'], ly: 550, temp: 3660, rSun: 680,
        storyEn: 'The red heart of Scorpius — known in ancient China as the “Great Fire” star and in Greek as the rival of Mars.',
        storyZh: '天蝎座鲜红的“心脏”，中国古代称为“大火”（七月流火即指此星），直径约为太阳的 680 倍。'
    },
    37826: {
        zh: '北河三', aliases: ['双子座β'], ly: 33.78, temp: 4666, rSun: 9.06,
        storyEn: 'An orange giant just 34 light-years away, confirmed to host a gas-giant planet more massive than Jupiter.',
        storyZh: '距离仅 34 光年的橙巨星，已确认拥有一颗比木星还大的系外气态巨行星。'
    },
    113368: {
        zh: '北落师门', aliases: ['南鱼座α'], ly: 25.13, temp: 8590, rSun: 1.84,
        storyEn: 'A young star surrounded by an icy debris ring — famous as a lonely beacon in the autumn southern sky.',
        storyZh: '一颗被巨大冰尘环包围的年轻恒星，是秋夜南方天空中孤独而醒目的指路明灯。'
    },
    102098: {
        zh: '天津四', aliases: ['天鹅座α'], ly: 2615, temp: 8525, rSun: 203,
        storyEn: 'One of the most distant stars easily seen by eye: it shines from over 2,600 light-years away with the power of nearly 200,000 Suns.',
        storyZh: '肉眼能轻易看到的最遥远恒星之一：远在两千六百多光年外依然明亮，因为它发光本领接近太阳的 20 万倍！'
    },
    49669: {
        zh: '轩辕十四', aliases: ['狮子座α'], ly: 79.3, temp: 12460, rSun: 3.8,
        storyEn: 'The heart of Leo the Lion, sitting almost dead on the ecliptic plane where the Sun and planets travel.',
        storyZh: '狮子座的心脏，几乎正巧压在黄道面上，经常与月亮和行星上演伴月奇观。'
    },
    11767: {
        zh: '北极星', aliases: ['勾陈一', '小熊座α', 'North Star'], ly: 433, temp: 6015, rSun: 37.5,
        storyEn: 'Earth’s current North Star — a pulsating yellow supergiant aligned within 1° of Earth’s north rotational axis.',
        storyZh: '地球当前的北极星——一颗会规律脉动的黄色超巨星，正好对准地球自转轴北端不到 1° 的位置。'
    },
    14576: {
        zh: '大陵五', aliases: ['英仙座β', '魔星'], ly: 90, temp: 13000, rSun: 2.73,
        storyEn: 'The classic “Demon Star” eclipsing binary: every 2 days 21 hours, a dimmer companion passes in front and makes it noticeably wink.',
        storyZh: '著名的食双星：每隔 2 天 21 小时，较暗的伴星就会从主星前方遮挡经过，让它的亮度明显变暗一次。'
    },
    54061: { zh: '天枢', aliases: ['北斗一', '贪狼'] },
    53910: { zh: '天璇', aliases: ['北斗二', '巨门'] },
    58001: { zh: '天玑', aliases: ['北斗三', '禄存'] },
    59774: { zh: '天权', aliases: ['北斗四', '文曲'] },
    62956: { zh: '玉衡', aliases: ['北斗五', '廉贞'] },
    65378: { zh: '开阳', aliases: ['北斗六', '武曲'] },
    67301: { zh: '摇光', aliases: ['北斗七', '破军'] },
    17702: {
        zh: '昴宿六', aliases: ['金牛座η'], ly: 444, temp: 12300, rSun: 8.2,
        storyEn: 'The brightest gem of the Pleiades (Seven Sisters) open star cluster.',
        storyZh: '著名的昴星团（七姐妹星团）中最明亮的主星。'
    }
};

// 色指数 B-V → 有效温度 K（Ballesteros 2012）
function bvToTemp(bv) {
    const c = Number.isFinite(bv) ? Math.max(-0.4, Math.min(2.2, bv)) : 0.65;
    return Math.round(4600 * (1 / (0.92 * c + 1.7) + 1 / (0.92 * c + 0.62)));
}

// 热改正 BC_V（Flower 1996 / Torres 2010 分段近似）与斯特藩-玻尔兹曼半径估算
function estimateRadiusSun(mag, ly, temp) {
    const pc = Math.max(0.5, ly / 3.26156);
    const mv = mag - 5 * Math.log10(pc) + 5;
    const lt = Math.log10(Math.max(2500, Math.min(40000, temp)));
    let bc = 0;
    if (lt < 3.70) bc = -0.190537291496456e5 + 0.155144866764412e5 * lt - 0.421278819301717e4 * lt * lt + 0.381476328422343e3 * lt * lt * lt;
    else if (lt < 3.90) bc = -0.370510203809015e5 + 0.385672629965804e5 * lt - 0.150651486316025e5 * lt * lt + 0.261724637119416e4 * lt * lt * lt - 0.170623810323864e3 * Math.pow(lt, 4);
    else bc = -0.118115450538963e6 + 0.137145973583929e6 * lt - 0.636233812100225e5 * lt * lt + 0.147412923562646e5 * lt * lt * lt - 0.170587278406872e4 * Math.pow(lt, 4) + 0.788731721804990e2 * Math.pow(lt, 5);
    bc = Math.max(-4.2, Math.min(0.1, bc));
    const mBol = mv + bc;
    const r = Math.pow(10, -0.2 * (mBol - 4.74)) * Math.pow(5772 / temp, 2);
    return Math.round(Math.max(0.1, Math.min(1200, r)) * 100) / 100;
}

// ---------- 4. 构建可交互亮星列表 ----------
const stars = [];
const seenIds = new Set();

function addStarFromRecord(hip, fallbackCoords, fallbackMag, fallbackBv) {
    const override = STAR_OVERRIDES[hip] || {};
    const sn = starNamesRaw[String(hip)] || {};
    const sncn = starNamesCnRaw[String(hip)] || {};
    const h = hipTable.get(hip);

    const mag = override.mag !== undefined ? override.mag : fallbackMag;
    const properEn = (override.en || sn.name || '').trim();
    // 筛选规则：V <= 3.55 全部收录；或有正式 IAU 英文专名且 V <= 4.35；或特例（如比邻星）
    if (!override.en && mag > 3.55 && !(properEn && mag <= 4.35)) return;

    const ra = h ? normRa(h.ra) : normRa(fallbackCoords[0]);
    const dec = h ? normDec(h.dec) : normDec(fallbackCoords[1]);
    const bv = h && h.bv !== null ? h.bv : Number(fallbackBv || 0.65);

    let ly = override.ly;
    if (!ly) {
        if (h && h.plx > 0.4) ly = 3261.56 / h.plx;
        else ly = 850; // 极远超巨星兜底估计
    }
    ly = ly < 20 ? Math.round(ly * 100) / 100 : ly < 100 ? Math.round(ly * 10) / 10 : Math.round(ly);

    const temp = override.temp || bvToTemp(bv);
    const rSun = override.rSun || estimateRadiusSun(mag, ly, temp);
    const con = override.con || sn.c || '';
    const bayer = override.bayer || (sn.bayer && con ? `${sn.bayer} ${con}` : (sn.desig && con ? `${sn.desig} ${con}` : `HIP ${hip}`));
    const en = properEn || bayer;

    let zhRaw = override.zh || toSimp(sn.zh || sncn.name || '');
    // 清理含空格的古怪星名（如 "北极二 帝" -> "北极二"）
    if (zhRaw.includes(' ')) zhRaw = zhRaw.split(/\s+/)[0];
    if (!zhRaw && con && CONSTELLATION_ZH[con] && sn.bayer) {
        zhRaw = `${CONSTELLATION_ZH[con][0]}${sn.bayer}`;
    }

    let id = en.replace(/[^A-Za-z0-9]+/g, '');
    if (!id || seenIds.has(id.toLowerCase())) id = `HIP${hip}`;
    seenIds.add(id.toLowerCase());

    const aliases = new Set(override.aliases || []);
    if (sn.zh) aliases.add(toSimp(sn.zh));
    if (sncn.name) aliases.add(toSimp(sncn.name));
    if (sncn.pinyin) {
        const py = sncn.pinyin.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '').toLowerCase();
        if (py.length >= 3) aliases.add(py);
    }
    if (bayer) aliases.add(bayer);
    aliases.delete(zhRaw);
    aliases.delete(en);
    aliases.delete('');

    const item = {
        id, hip, en, zh: zhRaw || en, bayer, con,
        ra, dec, mag: Math.round(mag * 100) / 100, ly, temp, rSun
    };
    if (aliases.size) item.aliases = [...aliases];
    if (override.storyEn) { item.storyEn = override.storyEn; item.storyZh = override.storyZh; }
    stars.push(item);
}

for (const feat of stars6Raw.features) {
    addStarFromRecord(Number(feat.id), feat.geometry.coordinates, Number(feat.properties.mag), feat.properties.bv);
}
// 加入比邻星（肉眼不可见但最重要的邻近恒星）
if (!stars.some(s => s.hip === 70890)) {
    const h = hipTable.get(70890);
    addStarFromRecord(70890, h ? [h.ra, h.dec] : [217.429, -62.679], 11.13, 1.82);
}
stars.sort((a, b) => a.mag - b.mag);

// ---------- 5. 构建 IAU 全天 88 星座数据（合并巨蛇座头尾两段） ----------
const lineMap = new Map();
for (const feat of constellationLinesRaw.features) {
    const id = feat.id;
    const prev = lineMap.get(id) || [];
    for (const poly of feat.geometry.coordinates) {
        if (poly.length < 2) continue;
        // 压缩为交替整数 [ra*100, dec*100, ...]，精度 0.01°
        const packed = [];
        for (const [lon, lat] of poly) {
            packed.push(Math.round(normRa(lon) * 100), Math.round(Number(lat) * 100));
        }
        prev.push(packed);
    }
    lineMap.set(id, prev);
}

const constellationMap = new Map();
for (const feat of constellationsRaw.features) {
    const id = feat.id;
    if (constellationMap.has(id)) continue; // 巨蛇座 Ser 只保留一条元数据，连线已合并
    const p = feat.properties;
    const zhList = CONSTELLATION_ZH[id] || [toSimp(p.zh) || p.name];
    const [lon, lat] = feat.geometry.coordinates;
    const en = p.name.replace(/[\u2000-\u200f]/g, ' ').trim();
    const meaning = (p.en || '').replace(/[\u2000-\u200f]/g, ' ').trim();
    const entry = {
        id, en, zh: zhList[0],
        meaning: meaning && meaning.toLowerCase() !== en.toLowerCase() ? meaning : '',
        rank: Number(p.rank || 2),
        ra: normRa(lon), dec: normDec(lat),
        lines: lineMap.get(id) || []
    };
    if (zhList.length > 1) entry.aliases = zhList.slice(1);
    constellationMap.set(id, entry);
}
const constellations = [...constellationMap.values()].sort((a, b) => a.rank - b.rank || a.en.localeCompare(b.en));

// ---------- 6. 精选 8 个大众耳熟能详的著名星群（Asterisms） ----------
const ASTERISM_PICK = {
    BigDipper: { zh: '北斗七星', aliases: ['勺子星', '北斗'], noteEn: 'Seven bright stars of Ursa Major forming the famous ladle — follow the two bowl stars to find Polaris.', noteZh: '大熊座最著名的七颗亮星，组成柄杓形状——顺着勺口的天璇、天枢延长约 5 倍就能找到北极星。' },
    SummerTriangle: { zh: '夏季大三角', aliases: ['夏夜大三角'], noteEn: 'Formed by Vega, Altair and Deneb spanning across the bright summer Milky Way.', noteZh: '由织女星、牛郎星和天津四跨越璀璨的夏季银河共同组成的巨大直角三角形。' },
    WinterTriangle: { zh: '冬季大三角', aliases: ['冬夜大三角'], noteEn: 'An almost equilateral triangle of Sirius, Betelgeuse and Procyon.', noteZh: '由夜空最亮的天狼星、橙红超巨星参宿四和南河三组成的近乎等边三角形。' },
    WinterHexagon: { zh: '冬季六边形', aliases: ['冬季大椭圆'], noteEn: 'Six first-magnitude winter gems: Sirius, Rigel, Aldebaran, Capella, Pollux and Procyon.', noteZh: '连接天狼星、参宿七、毕宿五、五车二、北河三、南河三这六颗一等亮星的壮观星环。' },
    PegasusSquare: { zh: '飞马座大四方形', aliases: ['秋季四边形'], noteEn: 'The unmistakable autumn landmark pointing toward the Andromeda Galaxy.', noteZh: '秋季夜空的标志性四方形路标，借它可以轻松寻找到仙女座星系。' },
    Teapot: { zh: '人马座茶壶', aliases: ['南斗六星', '茶壶星群'], noteEn: 'Eight stars in Sagittarius shaped like a teapot — steam rising from its spout points straight into the Milky Way’s center.', noteZh: '人马座八颗星组成的“茶壶”形状——茶壶嘴冒出的“热气”正对着银河系最明亮的中心！' },
    TheQueensW: { zh: '仙后座 W 星群', aliases: ['仙后座W', '王良'], noteEn: 'Five bright stars tracing a distinct W (or M) opposite the Big Dipper across the North Star.', noteZh: '仙后座五颗亮星连成醒目的英文字母 W，与北斗七星隔着北极星遥遥相对。' },
    SouthernCross: { zh: '南十字星群', aliases: ['十字架'], noteEn: 'The iconic kite-shaped cross of the southern sky that points toward the south celestial pole.', noteZh: '南半球夜空最著名的标志，长轴延长约 4.5 倍即可指向南天极。' }
};
const asterisms = [];
for (const feat of asterismsRaw.features) {
    const meta = ASTERISM_PICK[feat.id];
    if (!meta) continue;
    const [lon, lat] = feat.properties.loc;
    const lines = feat.geometry.coordinates.filter(p => p.length >= 2).map(poly => {
        const packed = [];
        for (const [x, y] of poly) packed.push(Math.round(normRa(x) * 100), Math.round(Number(y) * 100));
        return packed;
    });
    asterisms.push({
        id: feat.id, en: feat.properties.n, zh: meta.zh, aliases: meta.aliases,
        ra: normRa(lon), dec: normDec(lat), lines,
        storyEn: meta.noteEn, storyZh: meta.noteZh
    });
}

// ---------- 7. 精选深空地标（赤经、赤纬均为 J2000 角度） ----------
const deepSky = [
    {
        id: 'GalacticCenter', en: 'Galactic Center (Sgr A*)', zh: '银河系中心',
        aliases: ['银心', '人马座A*', 'Sagittarius A*', 'Milky Way Center'],
        kind: 'Galactic Core', kindZh: '星系中心', ra: 266.417, dec: -29.008, ly: 26670,
        storyEn: 'The heart of our Milky Way, hiding a supermassive black hole of 4 million solar masses behind dense dust lanes.',
        storyZh: '我们银河系的心脏！浓密的星际尘埃带背后，隐藏着一颗质量约为太阳 400 万倍的超大质量黑洞（人马座 A*）。'
    },
    {
        id: 'AndromedaGalaxy', en: 'Andromeda Galaxy (M31)', zh: '仙女座星系',
        aliases: ['M31', 'NGC 224', '仙女座大星系'],
        kind: 'Spiral Galaxy', kindZh: '漩涡星系', ra: 10.685, dec: 41.269, ly: 2540000,
        storyEn: 'The farthest object visible to the unaided human eye — a trillion-star island universe 2.54 million light-years away.',
        storyZh: '人类肉眼能直接看到的最遥远天体！距离我们约 254 万光年，是一座拥有约一万亿颗恒星的庞大星系岛。'
    },
    {
        id: 'TriangulumGalaxy', en: 'Triangulum Galaxy (M33)', zh: '三角座星系',
        aliases: ['M33', 'M 33', 'Messier 33', 'NGC 598', 'NGC598', 'Triangulum Galaxy', 'Galáxia do Triângulo', 'Galaxia del Triángulo', '三角座大星系', 'sanjiaozuoxingxi'],
        kind: 'Spiral Galaxy', kindZh: '漩涡星系', ra: 23.462069, dec: 30.660175, ly: 2740000,
        storyEn: 'A nearby spiral galaxy in the Local Group. Its star-forming region NGC 604 is one of the largest known stellar nurseries in the group.',
        storyZh: '本星系群中的近邻漩涡星系。它内部的 NGC 604 是本星系群中规模最大的恒星形成区之一。'
    },
    {
        id: 'OrionNebula', en: 'Orion Nebula (M42)', zh: '猎户座大星云',
        aliases: ['M42', 'NGC 1976', 'Nebulosa de Órion', 'Nebulosa de Orión', '猎户座星云', 'liehuzuodaxingyun'],
        kind: 'Stellar Nursery', kindZh: '恒星摇篮星云', ra: 83.822, dec: -5.391, ly: 1344,
        storyEn: 'A glowing hydrogen cloud below Orion’s belt where hundreds of new stars and planetary systems are being born right now.',
        storyZh: '位于猎户座腰带下方的玫瑰色发光氢云，此时此刻里面正孕育着成百上千颗新生恒星与行星系统。'
    },
    {
        id: 'Pleiades', en: 'Pleiades (M45)', zh: '昴星团',
        aliases: ['M45', '七姐妹星团', 'Seven Sisters'],
        kind: 'Open Star Cluster', kindZh: '疏散星团', ra: 56.75, dec: 24.117, ly: 444,
        storyEn: 'A glittering cluster of hot young blue stars born together about 100 million years ago — when dinosaurs walked Earth.',
        storyZh: '由上千颗年轻炽热的蓝恒星组成的璀璨星团，诞生于约 1 亿年前——那时地球上还是恐龙的时代。'
    },
    {
        id: 'CarinaNebula', en: 'Carina Nebula', zh: '船底座大星云',
        aliases: ['NGC 3372', '海山二星云'],
        kind: 'Emission Nebula', kindZh: '发射星云', ra: 161.265, dec: -59.868, ly: 8500,
        storyEn: 'One of the largest diffuse nebulae in our sky, home to towering dust pillars and the unstable hypergiant Eta Carinae.',
        storyZh: '全天最壮观的巨型发光星云之一，内部耸立着巨大的尘埃柱，并住着随时可能爆发的极超巨星“海山二”。'
    },
    {
        id: 'CosmicCliffs', en: 'Cosmic Cliffs (NGC 3324)', zh: '宇宙悬崖',
        aliases: ['NGC 3324', 'NGC3324', 'Cosmic Cliffs', 'CosmicCliffs', 'Gum 31', '宇宙悬崖星云', '船底座NGC3324', 'Carina Cliffs', 'Penhascos Cósmicos', 'Acantilados Cósmicos', 'yuzhouxuanya', 'weic2205a'],
        kind: 'Emission Nebula', kindZh: '发射星云局部', ra: 159.2130417, dec: -58.6202194, ly: 7600,
        storyEn: 'A Webb view of the Cosmic Cliffs, the eroded rim of a gas cavity in Gum 31 and the young cluster NGC 3324.',
        storyZh: '韦布望远镜拍摄的宇宙悬崖，是 Gum 31 内气体空腔被侵蚀的边缘，属于年轻星团 NGC 3324 的局部区域。'
    },
    {
        id: 'PillarsOfCreation', en: 'Pillars of Creation (M16)', zh: '创生之柱',
        aliases: ['M16', 'Eagle Nebula', 'Pillars of Creation', 'PillarsOfCreation', '创生之柱星云', '鹰状星云', '鹰星云', 'Pilares da Criação', 'Pilares de la Creación', 'chuangshengzhizhu'],
        kind: 'Stellar Nursery', kindZh: '恒星形成区', ra: 274.726792, dec: -13.837672, ly: 6500,
        storyEn: 'A star-forming region inside the Eagle Nebula. The famous pillars are columns of cold gas and dust sculpted by young stars.',
        storyZh: '鹰状星云中的恒星形成区。年轻恒星的辐射和星风把冷气体与尘埃塑造成高耸的云柱。'
    },
    {
        id: 'RingNebula', en: 'Ring Nebula (M57)', zh: '环状星云',
        aliases: ['M57', 'NGC 6720', 'NGC6720', 'Ring Nebula', 'Planetary Nebula', '天琴座环状星云', '环状星云', 'Nebulosa do Anel', 'Nebulosa del Anillo', 'huanzhuangxingyun'],
        kind: 'Planetary Nebula', kindZh: '行星状星云', ra: 283.395042, dec: 33.029278, ly: 2500,
        storyEn: 'A planetary nebula in Lyra. A Sun-like star shed its outer layers, leaving a hot white dwarf at the centre.',
        storyZh: '天琴座中的行星状星云。一颗类太阳恒星在晚年抛出外层气体，中心留下了一颗炽热的白矮星。'
    },
    {
        id: 'LMC', en: 'Large Magellanic Cloud', zh: '大麦哲伦云',
        aliases: ['大麦哲伦星系'],
        kind: 'Satellite Galaxy', kindZh: '伴星系', ra: 80.894, dec: -69.756, ly: 163000,
        storyEn: 'A bright satellite galaxy orbiting the Milky Way, glowing softly in the southern sky with the Tarantula Nebula inside.',
        storyZh: '环绕银河系运行的最大明亮伴星系，漂浮在南天夜空中，内部包含极其活跃的蜘蛛星云。'
    },
    {
        id: 'SMC', en: 'Small Magellanic Cloud', zh: '小麦哲伦云',
        aliases: ['小麦哲伦星系'],
        kind: 'Satellite Galaxy', kindZh: '伴星系', ra: 13.187, dec: -72.829, ly: 200000,
        storyEn: 'A dwarf galaxy containing several hundred million stars, paired with the Large Magellanic Cloud in the southern sky.',
        storyZh: '拥有数亿颗恒星的矮伴星系，与大麦哲伦云在南半球夜空中成双成对出现。'
    },
    // J2000 position and approximate distance from https://www.chandra.harvard.edu/photo/2019/firstlight/index.html
    {
        id: 'CassiopeiaA', en: 'Cassiopeia A (Cas A)', zh: '仙后座 A',
        aliases: ['Cas A', 'Cassiopeia A', 'CassiopeiaA', 'SN 1680', '仙后座A', '仙后座 A', 'xianhouzuoa', 'Casiopea A'],
        kind: 'Supernova Remnant', kindZh: '超新星遗迹', ra: 350.86125, dec: 58.8175, ly: 11000,
        storyEn: 'The light from this stellar explosion reached Earth around 1680. Chandra X-rays reveal its shock wave and the elements in the debris.',
        storyZh: '这场恒星爆炸的光约在 1680 年抵达地球。钱德拉的 X 射线观测显示出冲击波和碎片中的不同元素。'
    },
    // J2000 position and approximate distance from https://chandra.harvard.edu/photo/2020/crab3d/
    {
        id: 'CrabNebula', en: 'Crab Nebula (M1)', zh: '蟹状星云',
        aliases: ['M1', 'M 1', 'NGC 1952', 'NGC1952', 'Messier 1', 'Crab Nebula', '蟹狀星雲', 'xiezhuangxingyun', 'Nebulosa del Cangrejo', 'Nebulosa do Caranguejo'],
        kind: 'Supernova Remnant', kindZh: '超新星遗迹', ra: 83.6333333, dec: 22.0144444, ly: 6500,
        storyEn: 'A pulsar powers the rings and jets inside this remnant of a supernova seen in 1054.',
        storyZh: '公元 1054 年人们目睹的超新星爆发留下了这片遗迹。中心的脉冲星仍在为环状盘和喷流供能。'
    },
    {
        id: 'Coalsack', en: 'Coalsack Nebula', zh: '煤袋暗星云',
        aliases: ['煤袋星云'],
        kind: 'Dark Dust Cloud', kindZh: '暗尘埃星云', ra: 192.5, dec: -62.5, ly: 600,
        storyEn: 'Not an empty void, but a thick cloud of cold cosmic dust beside the Southern Cross blocking the Milky Way starlight behind it.',
        storyZh: '并不是没有星星的空洞，而是南十字座旁一团浓密冰冷的星际尘埃云，像墨迹一样遮住了身后的银河星光。'
    },
    // Official J2000 coordinates and distances from the linked observation
    // pages. The image itself remains in OBSERVATION_PHOTOS in experience.js.
    {
        id: 'HorseheadNebula', en: 'Horsehead Nebula (B33)', zh: '马头星云',
        aliases: ['Barnard 33', 'B33', 'Horsehead Nebula', 'Horsehead', '马头星云', '马头',
            'Nebulosa Cabeça de Cavalo', 'Nebulosa Cabeza de Caballo', 'Cabeça de Cavalo', 'Cabeza de Caballo'],
        kind: 'Dark Dust Cloud', kindZh: '暗尘埃星云', ra: 85.254125, dec: -2.453311, ly: 1300,
        storyEn: 'An infrared view of Barnard 33, a dark cloud in Orion. Infrared light passes through some of the dust, revealing folds that are hard to see in visible light.',
        storyZh: '猎户座中的暗尘埃云巴纳德 33。红外光能穿透部分尘埃，让我们看到在可见光下难以分辨的细密褶皱。',
        storyPt: 'Uma vista infravermelha de Barnard 33, uma nuvem escura em Órion. A luz infravermelha atravessa parte da poeira e revela dobras difíceis de distinguir na luz visível.',
        storyEs: 'Una vista infrarroja de Barnard 33, una nube oscura en Orión. El infrarrojo atraviesa parte del polvo y revela pliegues difíciles de distinguir en luz visible.'
    },
    {
        id: 'ButterflyNebula', en: 'Butterfly Nebula (NGC 6302)', zh: '蝴蝶星云',
        aliases: ['NGC 6302', 'NGC6302', 'Bug Nebula', 'Butterfly Nebula', 'Butterfly', '蝴蝶星云',
            '虫形星云', 'Nebulosa da Borboleta', 'Nebulosa de la Mariposa'],
        kind: 'Planetary Nebula', kindZh: '行星状星云', ra: 258.432333, dec: -37.103475, ly: 3800,
        storyEn: 'A bipolar planetary nebula in Scorpius. A dying star expelled its outer layers, shaping hot gas into two fast-moving wings.',
        storyZh: '天蝎座中的双极行星状星云。一颗垂死恒星抛出外层气体，炽热物质在高速外流中形成两片蝶翼。',
        storyPt: 'Uma nebulosa planetária bipolar em Escorpião. Uma estrela moribunda expulsou as camadas externas, formando duas asas de gás quente em movimento rápido.',
        storyEs: 'Una nebulosa planetaria bipolar en Escorpio. Una estrella moribunda expulsó sus capas externas y formó dos alas de gas caliente en rápido movimiento.'
    },
    {
        id: 'Westerlund2', en: 'Westerlund 2', zh: '韦斯特卢德 2 星团',
        aliases: ['Westerlund 2', 'Westerlund2', 'Gum 29', 'RCW 49', '韦斯特卢德2', '韦斯特卢德 2'],
        kind: 'Open Star Cluster', kindZh: '疏散星团', ra: 156.027083, dec: -57.76345, ly: 20000,
        storyEn: 'A young open cluster in the star-forming region Gum 29 in Carina. Visible and near-infrared views reveal a dense group of stars behind a dusty veil.',
        storyZh: '船底座恒星形成区 Gum 29 中的年轻疏散星团。可见光与近红外观测共同揭示了尘埃帷幕后的致密恒星群。',
        storyPt: 'Um jovem aglomerado aberto na região de formação estelar Gum 29, em Carina. A luz visível e o infravermelho próximo revelam um grupo denso de estrelas atrás de um véu de poeira.',
        storyEs: 'Un cúmulo abierto joven en la región de formación estelar Gum 29, en Carina. La luz visible y el infrarrojo cercano revelan un grupo denso de estrellas tras un velo de polvo.'
    },
    {
        id: 'OmegaCentauri', en: 'Omega Centauri', zh: '半人马座 ω 星团',
        aliases: ['NGC 5139', 'NGC5139', 'Omega Centauri', 'Omega', 'ω Centauri', '半人马座ω星团',
            '半人马座 ω 星团', '半人马座欧米茄星团', 'Ômega Centauri'],
        kind: 'Globular Star Cluster', kindZh: '球状星团', ra: 201.696958, dec: -47.479539, ly: 17000,
        storyEn: 'A giant globular cluster in Centaurus. This wide VST view contains roughly 300,000 stars and reaches into the cluster’s faint outer regions.',
        storyZh: '半人马座中的巨大球状星团。这幅宽场 VST 图像包含约 30 万颗恒星，并延伸到星团暗淡的外围区域。',
        storyPt: 'Um enorme aglomerado globular em Centauro. Esta vista ampla do VST contém cerca de 300 mil estrelas e alcança as regiões externas mais tênues.',
        storyEs: 'Un enorme cúmulo globular en Centauro. Esta vista amplia del VST contiene unas 300 000 estrellas y alcanza las regiones exteriores más débiles.'
    }
];

// ---------- 8. 太阳系天体中英文双语辞典 ----------
const solarNames = {
    Sun: ['太阳', '日'],
    Mercury: ['水星'], Venus: ['金星', '太白', '启明星', '长庚星'], Earth: ['地球'], Mars: ['火星', '荧惑'],
    Jupiter: ['木星', '岁星'], Saturn: ['土星', '镇星'], Uranus: ['天王星'], Neptune: ['海王星'],
    Pluto: ['冥王星'], Ceres: ['谷神星'], Eris: ['阋神星'], Makemake: ['鸟神星'], Haumea: ['妊神星'],
    Moon: ['月球', '月亮'], Phobos: ['火卫一'], Deimos: ['火卫二'],
    Io: ['木卫一', '伊奥'], Europa: ['木卫二', '欧罗巴'], Ganymede: ['木卫三', '盖尼米德'], Callisto: ['木卫四', '卡里斯托'],
    Mimas: ['土卫一'], Enceladus: ['土卫二', '恩克拉多斯'], Tethys: ['土卫三'], Dione: ['土卫四'],
    Rhea: ['土卫五'], Titan: ['土卫六', '泰坦'], Iapetus: ['土卫八'],
    Miranda: ['天卫五'], Ariel: ['天卫一'], Umbriel: ['天卫二'], Titania: ['天卫三'], Oberon: ['天卫四'],
    Triton: ['海卫一', '特里同'], Nereid: ['海卫二'],
    Charon: ['冥卫一', '卡戎'], Nix: ['冥卫二'], Hydra: ['冥卫三'], Kerberos: ['冥卫四'], Styx: ['冥卫五'],
    Hiaka: ['妊卫一'], Namaka: ['妊卫二'], Dysnomia: ['阋卫一'],
    Bennu: ['贝努小行星'], Itokawa: ['糸川小行星'],
    'Halley-type Comet': ['哈雷型彗星', '哈雷彗星'],
    'Long-period Comet (LP-1)': ['长周期彗星'],
    'Short-period Comet (SP-1)': ['短周期彗星']
};

// ---------- 9. 生成 sky-catalog.js（使用紧凑元组编码减小体积，运行时展开为可读对象） ----------
const packedStars = stars.map(s => {
    const row = [s.id, s.hip, s.en, s.zh, s.bayer, s.con, s.ra, s.dec, s.mag, s.ly, s.temp, s.rSun];
    if (s.aliases || s.storyEn) row.push(s.aliases || 0);
    if (s.storyEn) row.push(s.storyEn, s.storyZh);
    return row;
});

const runtimeCode = `// 宇宙探索天文目录与纯函数检索模块（由 build_sky_catalog.cjs 生成，浏览器与 Node 共用）。
// 包含：${stars.length} 颗实测亮星（Hipparcos 视差距离 + 温度/太阳半径比 + 中英文名）、
// IAU 全天 ${constellations.length} 星座标准连线、${asterisms.length} 个著名星群、${deepSky.length} 个深空地标及太阳系双语辞典。
// 基础连线与星名数据改编自 d3-celestial (Copyright (c) 2015 Olaf Frohn, BSD 3-Clause License)。
(function (root, factory) {
    var api = factory();
    if (typeof exports === 'object' && typeof module !== 'undefined') module.exports = api;
    root.SkyCatalog = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const DEG = Math.PI / 180;
    const OBLIQUITY = 23.4393 * DEG;
    const RAW_STARS = ${JSON.stringify(packedStars)};
    const STARS = RAW_STARS.map(r => ({
        id: r[0], hip: r[1], en: r[2], zh: r[3], bayer: r[4].includes('undefined') ? 'HIP ' + r[1] : r[4], con: r[5],
        ra: r[6], dec: r[7], mag: r[8], ly: r[9], temp: r[10], rSun: r[11],
        aliases: Array.isArray(r[12]) ? r[12] : undefined,
        storyEn: r[13] || undefined, storyZh: r[14] || undefined
    }));
    const CONSTELLATIONS = ${JSON.stringify(constellations)};
    const ASTERISMS = ${JSON.stringify(asterisms)};
    const DEEP_SKY = ${JSON.stringify(deepSky)};
    const SOLAR_NAMES = ${JSON.stringify(solarNames)};

    // 赤经、赤纬（度）→ 场景黄道坐标系单位方向向量 [x, y, z]（与 sky-galaxy.js 完全一致）
    function eqDegToVec(raDeg, decDeg) {
        const ra = raDeg * DEG, dec = decDeg * DEG;
        const cd = Math.cos(dec);
        const x = cd * Math.cos(ra), y = cd * Math.sin(ra), z = Math.sin(dec);
        const ye = y * Math.cos(OBLIQUITY) + z * Math.sin(OBLIQUITY);
        const ze = -y * Math.sin(OBLIQUITY) + z * Math.cos(OBLIQUITY);
        return [x, ze, -ye];
    }

    const constellationByCode = Object.create(null);
    for (const c of CONSTELLATIONS) {
        c.kind = 'constellation';
        c.vec = eqDegToVec(c.ra, c.dec);
        constellationByCode[c.id] = c;
    }
    for (const s of STARS) {
        s.kind = 'star';
        s.vec = eqDegToVec(s.ra, s.dec);
        const c = constellationByCode[s.con];
        s.constellationEn = c ? c.en : '';
        s.constellationZh = c ? c.zh : '';
    }
    for (const a of ASTERISMS) {
        a.kind = 'asterism';
        a.vec = eqDegToVec(a.ra, a.dec);
    }
    for (const d of DEEP_SKY) {
        d.category = d.kind;
        d.kind = 'deepsky';
        d.vec = eqDegToVec(d.ra, d.dec);
    }

    function getSolarZh(enName) {
        const list = SOLAR_NAMES[enName];
        return list && list.length ? list[0] : '';
    }

    // 把“光年距离”翻译成普通人一秒能懂的“光传播时间胶囊”
    function describeLightTravel(ly) {
        if (!Number.isFinite(ly) || ly <= 0) return null;
        let travelEn, travelZh, eraEn, eraZh;
        if (ly < 10) {
            const years = Math.floor(ly);
            const months = Math.round((ly - years) * 12);
            travelEn = months > 0 ? \`\${years} yr \${months} mo at light speed\` : \`\${ly.toFixed(2)} years at light speed\`;
            travelZh = months > 0 ? \`光需奔跑 \${years} 年 \${months} 个月\` : \`光需奔跑 \${ly.toFixed(2)} 年\`;
            eraEn = \`The starlight you see left this star \${ly.toFixed(1)} years ago — while sunlight takes only 8.3 minutes to reach Earth.\`;
            eraZh = \`你此刻看到的星光在 \${ly.toFixed(1)} 年前出发（作为对比：阳光到地球只需 8 分 20 秒，到海王星约 4.2 小时）。\`;
        } else if (ly < 120) {
            const rounded = Math.round(ly);
            travelEn = \`~\${rounded} years at light speed\`;
            travelZh = \`光需奔跑约 \${rounded} 年\`;
            eraEn = \`This light began its journey within a single human lifetime — roughly \${rounded} years ago.\`;
            eraZh = \`这束光在大约 \${rounded} 年前出发——刚好跨越人类一生的尺度。\`;
        } else if (ly < 50000) {
            // Distances are estimates. Round the epoch rather than attributing
            // every object in a broad range to the same event in human history.
            const period = ly < 1000 ? 5 : 100;
            const rounded = Math.round(ly / period) * period;
            travelEn = \`~\${rounded.toLocaleString('en-US')} years at light speed\`;
            travelZh = \`光行时间约 \${rounded.toLocaleString('zh-CN')} 年\`;
            const precision = ly < 1000 ? 10 : ly < 10000 ? 100 : 1000;
            const year = new Date().getUTCFullYear() - ly;
            const epoch = Math.round(Math.abs(year > 0 ? year : year - 1) / precision) * precision;
            if (epoch === 0) {
                eraEn = 'The light reaching Earth today set out around the start of the Common Era.';
                eraZh = '今天到达地球的光，大约在公元纪年之初出发。';
            } else {
                const date = year > 0 ? epoch + ' CE' : epoch + ' BCE';
                eraEn = \`The light reaching Earth today set out around \${date}.\`;
                eraZh = \`今天到达地球的光，大约在\${year > 0 ? '公元' : '公元前'} \${epoch} 年出发。\`;
            }
        } else {
            const rounded = ly >= 1000000 ? \`\${(ly / 1000000).toFixed(2)} million\` : Math.round(ly / 1000) * 1000;
            const zhNum = ly >= 10000 ? \`\${(ly / 10000).toFixed(ly >= 1000000 ? 0 : 1)} 万\` : String(Math.round(ly));
            travelEn = \`~\${typeof rounded === 'number' ? rounded.toLocaleString() : rounded} years at light speed\`;
            travelZh = \`光需奔跑约 \${zhNum} 年\`;
            eraEn = ly >= 1000000
                ? \`This light left \${(ly / 1000000).toFixed(2)} million years ago — when early hominins first chipped stone tools on Earth.\`
                : \`This light left ~\${Math.round(ly / 1000).toLocaleString()},000 years ago, when early modern humans were spreading across Earth.\`;
            eraZh = ly >= 1000000
                ? \`这束微光在约 \${zhNum} 年前出发——那时地球上的早期古人类才刚刚学会打制石器！\`
                : \`这束光在约 \${zhNum} 年前出发，那时早期智人正在地球上迁徙繁衍。\`;
        }
        return { travelEn, travelZh, eraEn, eraZh };
    }

    // 统一归一化用于快速检索
    // Keep international names searchable even on keyboards without accents.
    function scoreName(en, q, bonus) {
        const names = globalThis.SiteLanguage?.aliases(en) || [];
        let best = scoreField(en, q, bonus);
        for (const name of names) best = Math.max(best, scoreField(name, q, bonus));
        return best;
    }
    function norm(s) {
        return String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[\\s·'’\\-_()+*]+/g, '');
    }

    function scoreField(field, q, exactBonus) {
        if (!field) return 0;
        const f = norm(field);
        if (!f) return 0;
        if (f === q) return 100 + exactBonus;
        if (f.startsWith(q)) return 75 + exactBonus;
        if (f.includes(q)) return 48 + exactBonus;
        return 0;
    }

    // 跨太阳系 + 恒星 + 星座 + 星群 + 深空地标的统一中英文搜索
    function search(query, solarObjects = [], limit = 10) {
        const q = norm(query);
        if (!q) return [];
        const results = [];

        // 1. 太阳系天体
        const seenSolar = new Set();
        for (const obj of solarObjects) {
            const en = obj.displayName || obj.name;
            if (!en || seenSolar.has(en) || /^Asteroid \\d+$/.test(en)) continue;
            seenSolar.add(en);
            const zhList = SOLAR_NAMES[en] || [];
            let score = Math.max(scoreName(en, q, 22), ...zhList.map((z, i) => scoreField(z, q, i === 0 ? 22 : 14)));
            if (score > 0) {
                if (!obj.isMoon && !obj.isAsteroid) score += 6;
                results.push({
                    kind: 'solar', id: en, en, zh: zhList[0] || '',
                    subtitle: obj.type || 'Solar System', score
                });
            }
        }

        // 2. 恒星
        for (const s of STARS) {
            const rankBoost = Math.max(0, 12 - (s.mag + 1.5) * 2);
            let score = Math.max(
                scoreName(s.en, q, 18),
                scoreField(s.zh, q, 18),
                scoreField(s.bayer, q, 8),
                scoreField(s.id, q, 10),
                ...(s.aliases || []).map(a => scoreField(a, q, 12))
            );
            if (score > 0) {
                results.push({
                    kind: 'star', id: s.id, en: s.en, zh: s.zh !== s.en ? s.zh : '',
                    subtitle: \`Star · \${s.ly >= 100 ? Math.round(s.ly).toLocaleString() : s.ly} ly\`,
                    target: s, score: score + rankBoost
                });
            }
        }

        // 3. 88 星座
        for (const c of CONSTELLATIONS) {
            let score = Math.max(
                scoreName(c.en, q, 16),
                scoreField(c.zh, q, 16),
                scoreField(c.id, q, 6),
                scoreField(c.meaning, q, 6),
                ...(c.aliases || []).map(a => scoreField(a, q, 14))
            );
            if (score > 0) {
                results.push({
                    kind: 'constellation', id: c.id, en: c.en, zh: c.zh,
                    subtitle: c.meaning ? \`Constellation · \${c.meaning}\` : 'Constellation',
                    target: c, score: score + (4 - c.rank) * 2
                });
            }
        }

        // 4. 著名星群与深空地标
        for (const a of ASTERISMS) {
            const score = Math.max(
                scoreName(a.en, q, 17),
                scoreField(a.zh, q, 17),
                scoreField(a.id, q, 12),
                ...(a.aliases || []).map(x => scoreField(x, q, 14))
            );
            if (score > 0) {
                results.push({ kind: 'asterism', id: a.id, en: a.en, zh: a.zh, subtitle: 'Star Pattern', target: a, score: score + 5 });
            }
        }
        for (const d of DEEP_SKY) {
            const score = Math.max(
                scoreName(d.en, q, 17),
                scoreField(d.zh, q, 17),
                scoreField(d.id, q, 14),
                ...(d.aliases || []).map(x => scoreField(x, q, 16))
            );
            if (score > 0) {
                const lyLabel = d.ly >= 1000000 ? \`\${(d.ly / 1000000).toFixed(2)}M ly\` : \`\${d.ly.toLocaleString()} ly\`;
                results.push({ kind: 'deepsky', id: d.id, en: d.en, zh: d.zh, subtitle: \`\${d.category} · \${lyLabel}\`, target: d, score: score + 6 });
            }
        }

        results.sort((a, b) => b.score - a.score || a.en.localeCompare(b.en));
        return results.slice(0, limit);
    }

    // 按唯一标识或中英文名精确查找深空目标（供 ?focus= 链接直达和快捷导览使用）
    function findSkyTarget(name) {
        const q = norm(name);
        if (!q) return null;
        for (const list of [STARS, CONSTELLATIONS, ASTERISMS, DEEP_SKY]) {
            for (const item of list) {
                if (norm(item.id) === q || norm(item.en) === q || norm(item.zh) === q) return item;
                if (item.aliases && item.aliases.some(a => norm(a) === q)) return item;
            }
        }
        return null;
    }

    // 根据场景射线单位向量 [dx, dy, dz] 极速拾取指向的亮星（maxAngleRad 为最大角半径，亮星略放宽）
    function pickStarByDirection(dx, dy, dz, maxAngleRad = 0.022) {
        let best = null, bestScore = Infinity;
        for (let i = 0; i < STARS.length; i++) {
            const s = STARS[i];
            if (s.mag > 6.5) continue; // 比邻星仅通过搜索/导览定位，避免误触肉眼不可见暗星
            const v = s.vec;
            const dot = dx * v[0] + dy * v[1] + dz * v[2];
            if (dot < 0.98) continue;
            const ang = Math.acos(Math.min(1, dot));
            const boost = s.mag < 1.5 ? 1.35 : s.mag < 2.5 ? 1.15 : 1.0;
            if (ang <= maxAngleRad * boost) {
                const score = ang / boost;
                if (score < bestScore) { bestScore = score; best = s; }
            }
        }
        return best;
    }

    // 找出视线中心方向最近的星座（用于聚光灯模式自动浮现）
    function findNearestConstellation(dx, dy, dz, minDot = 0.84) {
        let best = null, bestDot = minDot;
        for (let i = 0; i < CONSTELLATIONS.length; i++) {
            const c = CONSTELLATIONS[i];
            const v = c.vec;
            const dot = dx * v[0] + dy * v[1] + dz * v[2];
            if (dot > bestDot) { bestDot = dot; best = c; }
        }
        return best;
    }

    // 首页精选“星空导览”停靠点（覆盖最近恒星、最亮恒星、超巨星、北斗七星、银心、河外星系）
    const FEATURED_SKY_STOPS = [
        'ProximaCentauri', 'Sirius', 'Betelgeuse', 'BigDipper', 'Polaris', 'SummerTriangle', 'GalacticCenter', 'AndromedaGalaxy'
    ];

    return Object.freeze({
        STARS, CONSTELLATIONS, ASTERISMS, DEEP_SKY, SOLAR_NAMES, FEATURED_SKY_STOPS,
        eqDegToVec, getSolarZh, getConstellation: (code) => constellationByCode[code] || null,
        describeLightTravel, search, findSkyTarget, pickStarByDirection, findNearestConstellation
    });
});
`;

const outPath = path.join(__dirname, 'sky-catalog.js');
fs.writeFileSync(outPath, runtimeCode, 'utf8');
console.log(`写出 ${outPath}：${stars.length} 颗亮星，${constellations.length} 个星座，${asterisms.length} 个星群，${deepSky.length} 个深空地标（共 ${(Buffer.byteLength(runtimeCode, 'utf8') / 1024).toFixed(1)} KB）`);
