(function (root) {
    'use strict';

    /*
     * The long-form sky pages deliberately keep their English metadata and
     * structured data for search engines.  This small client-side layer only
     * changes the visible article and the controls after SiteLanguage has
     * selected a language.  It also gives sky-pages.js one place to ask for a
     * translated runtime string.
     */
    var ZH = {
        "Local sky": "当地观星",
        "Classroom activities": "课堂活动",
        // Match individual text nodes so links, emphasis and disclosure state survive a switch.
        "Guide · Solar system explorer": "指南 · 太阳系探索",
        "3D Solar System lets you explore space online, in 3D, straight from your browser: fly around the Sun and all eight planets, see the real scale of the Solar System, and leave orbit to walk on other worlds. This guide shows how to use each part of the": "用浏览器打开三维太阳系，环绕太阳和八大行星飞行，观察太阳系的真实比例，或离开轨道，登上其他星球。本指南介绍如何使用",
        "To place planets yourself, open the free": "如果想亲自摆放行星，可以打开免费的",
        "Gravity Sandbox": "引力沙盒",
        ", a 2D solar system sandbox in the browser. It is a gravity toy, not the 3D model described below.": "，在平面上发射天体，观察引力如何改变轨迹。下文介绍的是独立的三维太阳系。",
        "Open the interactive solar system": "打开互动太阳系",
        "Planet sizes & distances": "行星大小与距离",
        "Rotate:": "旋转视角",
        "drag with the mouse, or with one finger on a phone or tablet.": "用鼠标拖动，手机和平板上用一根手指拖动。",
        "Zoom:": "缩放",
        "scroll the mouse wheel or pinch.": "滚动鼠标滚轮或用两根手指捏合。",
        "Select:": "选择天体",
        "click or tap a planet or moon to focus the camera on it. The details panel shows its radius in kilometres and relative to Earth, its orbital semi-major axis in AU and its orbital eccentricity.": "点击行星或卫星，镜头会跟随它移动。资料卡列出半径、相对地球的大小、轨道半长轴和偏心率。",
        "Hide the guide:": "隐藏指南",
        "press": "按",
        "to hide or show the side panel and see the whole scene.": "可开关侧栏，留出完整的观察空间。",
        "If you are not sure where to start, press": "第一次使用可以点击",
        "Start planet tour": "开始行星导览",
        ". The camera visits each planet in turn and shows a short fact card. For more detail, open a planet’s own page, such as": "。镜头会依次飞向各颗行星，并显示知识卡片。想进一步了解，可以打开单独的行星页面，例如",
        "Jupiter in 3D": "三维木星",
        "Uranus in 3D": "三维天王星",
        ", which add facts, a short article and frequently asked questions.": "，阅读行星资料、科普短文和常见问题。",
        "The default": "默认的",
        "Artistic": "艺术比例",
        "view compresses sizes and distances so that everything fits on screen. The": "会压缩天体大小和距离，让整个场景都能放进屏幕。",
        "Scale": "比例",
        "menu has three other settings:": "菜单还提供三种选项。",
        "Real distances": "真实距离",
        "places the planets at their true relative distances from the Sun.": "按行星到太阳的实际距离比例布置。",
        "Real sizes": "真实大小",
        "shrinks the Sun, planets and moons to their true relative sizes.": "按实际大小比例缩放太阳、行星和卫星。",
        "True scale": "完全真实比例",
        "combines both, which shows how empty the Solar System really is.": "同时还原大小和距离，让你体会太阳系有多空旷。",
        "The numbers behind these views are summarised in": "有关这些比例的具体数据，见",
        "planet sizes and distances compared": "行星大小与距离对比",
        "The": "",
        "Speed": "速度",
        "Use": "使用",
        "to accelerate the demonstration. At one year per second, Earth circles the Sun while Neptune moves only a few degrees.": "可以加速演示。调到每秒一年，地球转完一圈时，海王星只移动了几度。",
        "Open the": "打开",
        "Planet calendar": "行星日历",
        "for the current positions. Choose a UTC date in years 1–3000 or press": "即可查看当前位置。可选择公元 1 至 3000 年间的世界时日期，或按",
        "to return to the present. The eight planets follow approximate JPL orbits. Moons, spin and other bodies remain illustrative.": "返回当前时间。八大行星的位置使用 JPL 近似轨道计算，卫星、自转及其他天体用于演示。",
        "solar system simulator": "太阳系模拟器",
        "Compare": "还可以对照查看",
        "distances right now": "当前距离",
        "planets visible tonight": "今夜可见的行星",
        "and the": "及",
        "Moon’s phase": "月相",
        "Eight expeditions let you explore worlds up close:": "八条第一人称路线带你近距离探索其他世界。你可以",
        "walk on the Moon": "漫步月球",
        "and": "和",
        "descend into Jupiter": "下潜木星",
        ", or fly through the rings of": "，也可以飞过行星环，探访",
        "and the storms of": "，或穿越风暴，抵达",
        "Share view": "分享视角",
        "copies a link that reopens the planet you are looking at,": "会复制当前目标的链接，",
        "Save image": "保存截图",
        "downloads a picture of the scene, and": "会下载一张场景图片，",
        "Copy embed": "复制嵌入",
        "gives you an iframe snippet for a class page or blog.": "会生成适合课堂页面或博客的 iframe 代码。",
        "Now": "此刻",
        "For a shorter trip, choose": "想来一次短途旅行，可选择",
        "Voyage": "星际旅行",
        "on the": "，入口在",
        "simulator home page": "模拟器首页",
        ". Fly from Earth to Saturn in five stops, with captions and optional narration.": "。从地球飞到土星共五站，全程配有字幕，也可以开启旁白。",
        "Walk on Venus": "漫步金星",
        "Walk on Mars": "漫步火星",
        "Fly through Saturn’s rings": "穿越土星光环",
        "Explore the dark rings of Uranus": "飞越天王星暗环",
        "How high could you jump on the Moon?": "在月球上能跳多高？",
        "What if sunlight stopped reaching Earth?": "如果太阳突然消失，地球多久后才知道？",
        "Explore the scale of the outer Solar System": "探索外太阳系的尺度",
        "Fly from Mercury to Neptune": "从水星飞到海王星",
        "Nine stops cover all eight planets and the asteroid belt.": "全程九站，依次探访八大行星和小行星带。",
        "See the smallest and largest planets up close.": "近看最小和最大的两颗行星。",
        "Walk across Mercury": "漫步水星",
        "Dive into Jupiter’s clouds": "潜入木星云层",
        "Fly through Neptune’s storms": "飞入海王星风暴",
        "Take the nine-stop voyage": "开启九站星际旅行",
        "The flight is a simulation. Distances are estimated at departure.": "飞行是模拟演示，航程按出发时的距离估算。",
        "Your": "你的",
        "Space Passport": "探索护照",
        "records discoveries in this browser. Find all five landmarks in one world to unlock its postcard.": "会在当前浏览器中记录探索进度。找齐一个世界的五个发现点，就能解锁它的纪念明信片。",
        "How high could you jump on Mars? What happens if the Sun loses half its mass? The": "在火星上你能跳多高？太阳质量减半会怎样？打开",
        "Science lab": "科学实验室",
        "lets you test both ideas and explore light travel, eclipses, seasons and planet sizes.": "就能亲手验证，还能探索光速旅行、日月食、四季和行星大小。",
        "When you want to move beyond the planets, open the": "如果想离开行星区域，可以打开",
        "Deep-space atlas": "深空图谱",
        "to compare observation plates and educational 3D flights, with source notes for each target.": "对照观测图和教育三维飞行，并查看每个目标的来源说明。",
        "Build an orbit in the": "想自己设计轨道，可以打开",
        ". Drag to launch a planet, tilt the 2.5D view to inspect the orbit, then save your system or pause and share it. The motion stays in one plane.": "，拖动发射行星，切换到 2.5D 视角倾斜观察轨道，然后保存星系或暂停后分享。天体始终在同一平面内运动。",
        "Leave": "建议将",
        "Quality": "画质",
        "on Auto, which lowers the detail if the frame rate drops, or choose Low on older phones and laptops. Turn": "设为自动，帧率下降时会降低细节。旧手机和笔记本电脑可以选择低画质。打开",
        "Orbit glow": "轨道发光",
        "on to make orbits easier to follow.": "可以让轨道更清晰。",
        "Do I need to install anything to explore space in 3D?": "探索三维太空需要安装软件吗？",
        "No. You can explore space online in any modern browser with WebGL, on desktop or mobile, with no download, account or plug-in.": "不需要。电脑和手机上的现代浏览器只要支持 WebGL 就可以使用，无需下载、注册或安装插件。",
        "Is the 3D solar system to scale?": "三维太阳系按真实比例显示吗？",
        "Not by default. Sizes and distances are compressed so every planet stays visible. Choose Real distances, Real sizes or True scale in the Scale menu to see the real proportions.": "默认会压缩大小和距离，便于观察行星。在比例菜单中选择真实距离、真实大小或完全真实比例，即可查看相应的实际比例。",
        "Does it show where the planets are tonight?": "能查看今夜的行星位置吗？",
        "The default 3D scene is artistic and does not start from a live ephemeris. Yes, for an educational date estimate: open": "默认起始位置用于演示。若要估算指定日期的行星位置，可以打开",
        "and choose a UTC date from year 1 to 3000. The browser estimates the eight planets with JPL approximate Keplerian elements; moons, rotation and other bodies are illustrative. For a rough evening-or-morning guide, open": "，选取公元 1 至 3000 年间的世界时日期。浏览器会用 JPL 近似开普勒轨道根数计算八大行星的位置。卫星、自转及其他天体为示意。想知道清晨或傍晚可以看到哪些行星，请打开",
        ". None of these pages is a telescope ephemeris.": "。这些页面只供科普参考，不能用于精密观测。",
        "Can I link straight to one planet?": "能直接链接到某颗行星吗？",
        "Yes. Every planet has its own page, such as saturn.html, and links such as /?focus=Saturn open the explorer focused on that planet.": "可以。每颗行星都有独立页面，例如 saturn.html。打开 /?focus=Saturn 也会直接聚焦土星。",
        "This is an artistic educational visualization. Sizes, distances and time are compressed in the default view; it is not a professional astronomy tool.": "默认视图压缩了大小、距离和时间，方便科普演示。精密观测请使用专业星历。",
        "3D Solar System is a free, artistic educational visualization. It is not a live ephemeris.": "三维太阳系是免费的互动科普模型。默认视图采用演示位置。",
        "Reference · Solar system scale": "参考资料 · 太阳系比例",
        "The planets differ enormously in size, and the distances between them are far larger than most pictures suggest. The tables below use NASA reference values; the": "行星的大小差异很大，相互间的距离也远比多数插图显示的更远。下表采用 NASA 参考值。",
        "interactive 3D solar system": "互动三维太阳系",
        "can show the same proportions with its": "也可以通过以下选项还原比例",
        "settings. For globes drawn next to each other, use the separate": "。若要把不同星球并排放在一起，请打开",
        "planet size comparison": "行星大小对比",
        ". This page keeps the distances, years and the 1-metre Sun model.": "。本页还列有距离、公转周期和以一米太阳为基准的比例模型。",
        "View the solar system to scale in 3D": "按比例查看三维太阳系",
        "How to use the explorer": "探索操作指南",
        "Planet": "行星",
        "Diameter (km)": "直径（千米）",
        "Mean distance from Sun (million km)": "与太阳的平均距离（百万千米）",
        "Orbital period": "公转周期",
        "Sunlight travel time": "阳光传播时间",
        "88.0 days": "88.0 天",
        "3.2 min": "3.2 分钟",
        "224.7 days": "224.7 天",
        "6.0 min": "6.0 分钟",
        "365.2 days": "365.2 天",
        "8.3 min": "8.3 分钟",
        "687.0 days": "687.0 天",
        "12.7 min": "12.7 分钟",
        "11.9 years": "11.9 年",
        "43.3 min": "43.3 分钟",
        "29.4 years": "29.4 年",
        "83.7 years": "83.7 年",
        "163.7 years": "163.7 年",
        "Diameters are equatorial. One astronomical unit (AU) is Earth’s mean distance from the Sun, about 149.6 million km. Sunlight travel time is the mean distance divided by the speed of light.": "直径指赤道直径。一个天文单位约为地球到太阳的平均距离，即 1.496 亿千米。阳光传播时间等于平均距离除以光速。",
        "Physical data for each planet follow the NASA Planetary Fact Sheet (metric). A negative rotation period means the planet spins backwards (retrograde). “Length of day” is the solar day, from one noon to the next. Jupiter and Saturn moon counts use the newer NASA Science figures as of 2026.": "各行星的物理数据来自 NASA 公制行星资料表。自转周期为负表示行星逆向自转。",
        "Mass (10": "质量（10",
        "Surface gravity (m/s²)": "表面重力（米/秒²）",
        "Escape velocity (km/s)": "逃逸速度（千米/秒）",
        "Rotation period (h)": "自转周期（小时）",
        "Length of day (h)": "太阳日长度（小时）",
        "Mean temperature (°C)": "平均温度（℃）",
        "Surface pressure (bar)": "表面气压（巴）",
        "unknown": "未知",
        "Yes": "有",
        "Gas and ice giants have no solid surface, so their “surface” gravity is measured at the 1-bar pressure level and NASA lists their surface pressure as unknown. Moon counts change as new moons are confirmed. As of 2026, NASA Science lists 115 IAU-recognized moons for Jupiter and 293 confirmed moons for Saturn (as of August 2026). The Planetary Fact Sheet still lists 95 and 274. Counts for the other planets match that sheet. Want this explorer on your own page? See the": "气态巨行星和冰巨行星都没有固体表面，表中重力取自气压为 1 巴的高度。NASA 将其表面气压列为未知。卫星数量会随新发现更新。根据本页采用的 2026 年 NASA 科学资料，木星有 115 颗获国际天文学联合会认可的卫星，土星截至当年 8 月有 293 颗确认卫星。原行星资料表仍列出 95 颗和 274 颗，其他行星的数量沿用该表。若要在自己的网站展示模型，请查看",
        "embed code": "嵌入代码",
        "The Sun is about 1,391,400 km across. Shrink it to a ball 1 metre wide and keep every other size and distance in proportion:": "太阳直径约为 1,391,400 千米。如果将它缩成直径 1 米的球，其他天体的大小和距离也按相同比例缩小，就会得到下面的模型。",
        "Model diameter": "模型直径",
        "Model distance from the “Sun”": "模型中到太阳的距离",
        "Earth becomes a 9 mm bead on the far side of a football pitch, Jupiter is a 10 cm ball, about grapefruit-sized, 560 m away, and Neptune sits over 3 km from the ball. That is why the explorer’s default view compresses distances: at true scale, the planets would be invisible dots.": "地球变成一颗 9 毫米的小珠子，隔着一个足球场。木星是 560 米外直径约 10 厘米的球，大小接近葡萄柚。海王星在 3 千米以外。",
        "The inner planets are close together and small.": "内行星个头小，彼此也较近。",
        "Mercury, Venus, Earth and Mars all orbit within about 1.5 AU and their diameters added together are only about a quarter of Jupiter’s.": "水星、金星、地球和火星的轨道都在约 1.5 个天文单位以内，四颗行星的直径相加也只有木星直径的约四分之一。",
        "The gaps grow quickly.": "行星间隔很快拉大。",
        "The distance roughly doubles from Jupiter (about 5.2 AU) to Saturn (9.6 AU) to Uranus (19.2 AU), and Neptune lies at about 30 AU.": "从木星的约 5.2 个天文单位，到土星的 9.6，再到天王星的 19.2，日心距离大致逐级翻倍。海王星则在约 30 个天文单位处。",
        "Years get very long.": "外行星的一年格外漫长。",
        "Mercury circles the Sun in 88 days; Neptune needs about 164 years.": "水星绕太阳一周只要 88 天，海王星却需要约 164 年。",
        "Venus and Earth are near twins in size": "金星和地球大小相近",
        ", while Uranus and Neptune are a similar pair of ice giants about four times wider than Earth.": "，天王星和海王星这对冰巨行星也很相似，直径约为地球的四倍。",
        "Jupiter. Its equatorial diameter is about 142,984 km, roughly 11 times Earth’s.": "木星。它的赤道直径约为 142,984 千米，是地球的约 11 倍。",
        "Mercury, with a diameter of about 4,879 km, about 38% of Earth’s.": "水星。它的直径约为 4,879 千米，相当于地球的 38%。",
        "At true scale the planets are tiny compared with the gaps between them. If the Sun were a 1-metre ball, Earth would be a 9 mm bead about 108 m away and Neptune would be about 3.2 km away, so a scale model rarely fits on a page or a screen.": "按真实比例，行星的大小与间隔相比微乎其微。若太阳是直径 1 米的球，地球只是约 108 米外的 9 毫米小珠子，海王星则在 3 千米以外。",
        "About 3.2 minutes to Mercury, 8.3 minutes to Earth and about 4.2 hours to Neptune.": "阳光到水星约需 3.2 分钟，到地球约需 8.3 分钟，到海王星约需 4.2 小时。",
        "Source:": "资料来源",
        "NASA Science — Jupiter moons": "NASA 科学 · 木星的卫星",
        "NASA Science — Saturn moons": "NASA 科学 · 土星的卫星",
        "NASA Planetary Fact Sheet": "NASA 行星资料表",
        "(diameter, distance, orbital period, mass, density, gravity, escape velocity, rotation, day length, temperature, pressure, moons, rings) and": "（直径、距离、公转周期、质量、密度、重力、逃逸速度、自转、日长、温度、气压、卫星和行星环）及",
        "NASA Sun Fact Sheet": "NASA 太阳资料表",
        ". Model values are calculated from these figures and rounded.": "。模型数据根据上述数值换算并取整。",
        "The Sun and planets use the Keplerian elements and rates JPL published for approximate positions over 3000 BC–3000 AD (E. M. Standish and J. G. Williams). The tighter 1800–2050 set ends in 2050, so it is not used. Earth is the Earth–Moon barycentre in that table. That point lies about 4,670 km from Earth’s centre, toward the Moon, which is small beside a planetary distance and is already inside JPL’s stated error for the fit.": "太阳和行星采用 Standish 与 Williams 在 JPL 发布的公元前 3000 年至公元 3000 年的开普勒轨道根数和变化率。这套模型的时间跨度比 1800 至 2050 年的精细模型更长。表中地球指地月质心，它在地心朝向月球约 4,670 千米的位置。这一差值小于该模型的标称误差。",
        "JPL’s nominal distance error for this element set, across that whole historical span, is about 1,000 km for Mercury, 8,000 km for Venus, 15,000 km for the Earth–Moon barycentre, 30,000 km for Mars, 1 million km for Jupiter, 4 million km for Saturn, 8 million km for Uranus and 4 million km for Neptune. A given night is often better than the worst case. For precision work, use JPL Horizons.": "在上述时间跨度内，JPL 给出的标称距离误差约为水星 1,000 千米、金星 8,000 千米、地月质心 15,000 千米、火星 30,000 千米、木星 100 万千米、土星 400 万千米、天王星 800 万千米、海王星 400 万千米。具体某一天的实际误差可能更小。这里使用的是近似模型，精密星历请使用 Horizons。",
        "View current orbits in 3D": "在三维太阳系中查看当前轨道",
        "The Moon is separate. Its distance is Earth’s centre to the Moon’s centre, from the series in Jean Meeus,": "月球单独计算。地心与月心之间的距离来自让·米厄斯所著",
        "Astronomical Algorithms": "《天文算法》",
        ", chapter 47. Light-time is distance divided by 299,792.458 km/s, using the astronomical unit of 149,597,870.7 km. “Next closest” is the next local minimum of that distance: perihelion, perigee, or the next planetary close approach.": "第 47 章中的级数。距离除以光速每秒 299,792.458 千米即得光行时。1 天文单位取 149,597,870.7 千米。“下次最近”指距离达到下一个局部最小值的时刻，对应近日点、近地点或下一次行星近接。",
        "Pluto is not in that JPL planet table. Its row uses the J2000 mean elements and centennial rates in the Explanatory Supplement to the Astronomical Almanac (1992, Table 5.8.1), a 250-year fit to DE200. The table allows about 2 million km for that approximate fit. It is not a Horizons ephemeris. Each body also has its own page, with kilometres, miles, astronomical units and light travel time.": "冥王星不在这份 JPL 行星表中。其数据采用《天文年历补编》1992 年版表 5.8.1 的 J2000 平均轨道根数和每世纪变化率，由 DE200 的 250 年数据拟合，误差估计约 200 万千米。各天体的独立页面还提供千米、英里、天文单位和光行时数据。",
        "See also": "另见",
        "the Moon’s phase": "月相",
        "mean sizes and distances": "平均大小与距离",
        ", and each planet in 3D:": "，以及各行星的三维视图",
        "The table is centre-to-centre distance at the time shown. The Sun and planets use JPL’s approximate Keplerian elements for 3000 BC–3000 AD, with Earth represented by the Earth–Moon barycentre. The Moon’s distance is from Earth’s centre, using a series from Jean Meeus,": "表中数据是所示时刻两个天体中心之间的距离。太阳和行星采用 JPL 针对公元前 3000 年至公元 3000 年的近似轨道根数，地球以地月质心表示。月球距离从地心算起，使用让·米厄斯所著",
        ". Pluto uses a separate 250-year Keplerian fit, described above, and is allowed about 2 million km. These are not JPL Horizons values.": "。冥王星采用前文所述的独立 250 年拟合，估计误差约 200 万千米。以上均为近似计算，与 JPL Horizons 精密星历有差异。",
        "Light-time is the distance divided by the speed of light, 299,792.458 km/s. It is how long the light leaving that body takes to reach Earth. The positions themselves are not shifted by light-time.": "光行时是光从该天体传播到地球所需的时间，计算方法是用距离除以光速每秒 299,792.458 千米。",
        "The page compares the distance now with the distance one hour later. Approaching means the centre-to-centre gap is shrinking. It is the rate of change of distance, not the planet’s speed along its orbit.": "页面比较当前与一小时后的距离。“正在接近”表示两个天体中心的间隔正在缩短。这里衡量距离变化率，和沿轨道飞行的速度不同。",
        "The next time this model’s distance reaches a local minimum: perihelion for the Sun, perigee for the Moon, and the next close approach for each planet. Outer-planet dates are softer, because JPL’s nominal distance error for this element set is millions of kilometres.": "指模型中的距离下一次达到局部最小值的时间。对太阳是近日点，对月球是近地点，对行星是下一次近接。外行星的标称距离误差达数百万千米，因此日期也更粗略。",
        "JPL’s nominal distance error for this 3000 BC–3000 AD element set runs from about 1,000 km for Mercury to several million kilometres for the outer planets. The Earth–Moon barycentre also sits about 4,670 km from Earth’s centre. The explorer uses these approximate positions for the eight planets when Calendar is active.": "JPL 给出的标称距离误差从水星约 1,000 千米到外行星数百万千米不等。地月质心离地心约 4,670 千米。三维探索器默认展示演示位置，行星日历使用同一套近似根数。",
        "Yes. Open the": "可以。打开",
        "with Calendar active to see the eight planets at their estimated positions now. Choose Real distances to compare orbits at the same scale.": "，开启行星日历即可查看八大行星当前的估算位置。切换到真实距离，可用相同比例对比各条轨道。",
        "JPL Approximate Positions of the Planets": "JPL 行星近似位置",
        "(Standish and Williams; elements for 3000 BC–3000 AD and the stated nominal errors) · Jean Meeus,": "（Standish 与 Williams，公元前 3000 年至公元 3000 年的轨道根数及标称误差）· 让·米厄斯",
        ", chapter 47, for the Moon ·": "第 47 章的月球计算 ·",
        "for the mean sizes linked from the scale page.": "，提供比例页面引用的天体平均大小。",
        "Distance to one body": "查看单个天体的距离",
        "How far is the Sun from the Earth right now?": "现在太阳距离地球多远？",
        "Earth’s orbit is an ellipse, so the Sun is not a fixed distance away. NASA’s Sun Fact Sheet lists a minimum of 147.1 million km and a maximum of 152.1 million km. The near point, perihelion, falls in early January. The far point, aphelion, falls in early July. That is only about a 3% swing.": "地球轨道为椭圆，日地距离随之变化。NASA 太阳资料表给出的最近距离为 1.471 亿千米，最远为 1.521 亿千米。近日点约在一月初，远日点约在七月初，距离变化约 3%。",
        "The live number uses the same in-browser model as the": "浏览器中的实时计算与此处相同",
        ": JPL’s approximate Keplerian elements for 3000 BC–3000 AD. Earth in that table is the Earth–Moon barycentre, about 4,670 km from Earth’s centre. JPL’s nominal distance error for this fit is about 15,000 km, small beside the 5 million km seasonal change. Light travel time is the distance divided by 299,792.458 km/s, and it stays near 8.3 minutes. The position itself is not shifted by that delay.": "。模型采用 JPL 公元前 3000 年至公元 3000 年的近似开普勒轨道根数。地球以距地心约 4,670 千米的地月质心表示，标称距离误差约为 15,000 千米，远小于全年约 500 万千米的变化量。光行时用距离除以每秒 299,792.458 千米得出，约为 8.3 分钟。位置没有按这段延迟回推。",
        "Back to every body on the distance table": "返回全部天体距离表",
        ". The same clock also fills these pages:": "。以下页面也使用同一设备时钟",
        "How far the Sun is from the Earth right now is the centre-to-centre figure at the top, in kilometres, miles, astronomical units and light travel time. Across the year NASA lists 147.1 million km to 152.1 million km. The figure is computed in your browser from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. Earth in that table is the Earth–Moon barycentre, about 4,670 km from Earth’s centre.": "页面顶部显示此刻的日地中心距离，以千米、英里、天文单位和光行时表示。",
        "NASA’s Sun Fact Sheet lists a minimum of 147.1 million km and a maximum of 152.1 million km. The minimum is perihelion, in early January. The maximum is aphelion, in early July.": "NASA 太阳资料表给出的最小值是 1.471 亿千米，最大值是 1.521 亿千米。近日点在一月初，远日点在七月初。",
        "Light travel time is the current distance divided by 299,792.458 km/s. Across the year it stays near 8.3 minutes: about 8.2 minutes at perihelion and about 8.5 minutes at aphelion. The position on this page is not shifted by that delay.": "当前距离除以每秒 299,792.458 千米就是光行时。全年约为 8.3 分钟，近日点约 8.2 分钟，远日点约 8.5 分钟。",
        "No. A 3% change is too small to make the seasons. Seasons come from Earth’s axial tilt. Earth does move faster near perihelion, so the southern summer, which falls near January, is slightly shorter than the northern summer.": "四季主要由地轴倾斜引起，约 3% 的距离变化不足以解释季节交替。地球在近日点附近移动得更快，因此北半球冬季比夏季短。",
        "(Standish and Williams; elements for 3000 BC–3000 AD) ·": "（Standish 与 Williams，公元前 3000 年至公元 3000 年的轨道根数）·",
        "for the 147.1 and 152.1 million km range.": "，提供 1.471 亿至 1.521 亿千米的距离范围。",
        "The Moon’s path around Earth is an ellipse, and the Sun tugs it, so the distance never sits still. NASA’s Moon Fact Sheet gives a mean perigee of 363,300 km and a mean apogee of 405,500 km, and notes that over a year the distance runs roughly from 357,000 km to 407,000 km.": "月球沿椭圆轨道绕地球运行，同时还受太阳引力影响，距离一直在变化。NASA 月球资料表给出的平均近地点和远地点分别为 363,300 和 405,500 千米。一年内距离大约在 357,000 至 407,000 千米之间变化。",
        "This page uses the same lunar series as the": "本页与",
        "page: Jean Meeus,": "页面采用相同的月球级数，出自让·米厄斯所著",
        ", chapter 47. It is usually good to a few kilometres, not a telescope ephemeris. Light crosses the gap in about 1.2 seconds at the near end of that range and about 1.4 seconds at the far end.": "第 47 章。距离误差通常在几千米量级。光走过这段距离，近时约需 1.2 秒，远时约需 1.4 秒。",
        "The figure is Earth’s centre to the Moon’s centre at the time shown, in kilometres, miles, astronomical units and light travel time. It uses the series in Jean Meeus, Astronomical Algorithms, chapter 47. It is usually good to a few kilometres, not a telescope ephemeris.": "这是所示时刻地心至月心的距离，以千米、英里、天文单位及光行时表示。",
        "Perigee is the nearest point in the Moon’s orbit and apogee is the farthest. NASA’s Moon Fact Sheet gives a mean perigee of 363,300 km and a mean apogee of 405,500 km. Solar tugging changes those, so over a year the distance runs roughly from 357,000 km to 407,000 km.": "月球轨道上离地球最近的位置叫近地点，最远的位置叫远地点。NASA 给出的平均距离分别为 363,300 和 405,500 千米。",
        "A closer Moon subtends a larger angle. From 357,000 km to 407,000 km the apparent diameter changes by about 14%. The difference is real, and it is smaller than many photographs suggest.": "月球越近，视直径越大。距离从 357,000 千米变到 407,000 千米时，视直径约相差 14%。这种差异是真实的，肉眼却很难直接比较。",
        "About 1.2 seconds near 357,000 km and about 1.4 seconds near 407,000 km. The live figure divides the current distance by 299,792.458 km/s.": "距离约 357,000 千米时为 1.2 秒，约 407,000 千米时为 1.4 秒。页面用当前距离除以光速每秒 299,792.458 千米计算。",
        "Sources: Jean Meeus,": "资料来源 · 让·米厄斯",
        ", chapter 47 ·": "第 47 章 ·",
        "NASA Moon Fact Sheet": "NASA 月球资料表",
        "for perigee, apogee and the roughly 357,000–407,000 km yearly range.": "，提供近地点、远地点和全年约 357,000 至 407,000 千米的距离范围。",
        "Mercury orbits inside Earth’s path. The distance is smallest near inferior conjunction, when Mercury passes between Earth and the Sun, and largest near superior conjunction, when Mercury is on the far side of the Sun. NASA’s Mercury Fact Sheet lists that range as 77.3 million km to 221.9 million km.": "水星轨道在地球轨道内侧。水星从太阳和地球之间经过时称为下合，此时距离较近。位于太阳另一侧时称为上合，此时距离较远。NASA 给出的范围为 7,730 万至 2.219 亿千米。",
        "The live figure uses JPL’s approximate Keplerian elements for 3000 BC–3000 AD, the same model as the": "实时值采用 JPL 针对公元前 3000 年至公元 3000 年的近似开普勒根数，计算模型与下列页面相同",
        ". JPL’s nominal distance error for Mercury on that fit is about 1,000 km, far smaller than the orbital swing. Mercury’s year is about 88 days, which is why the number moves quickly. Closest approach is a poor time to look: Mercury is then lost in the Sun’s glare. Use": "。水星的标称距离误差约 1,000 千米。它绕日一周只需约 88 天，因此距离变化很快。最靠近地球时，水星反而淹没在阳光中。请查看",
        "for whether it is in the evening sky, the morning sky, or too close to the Sun.": "，了解它出现在傍晚、清晨，还是离太阳过近。",
        "The figure is the centre-to-centre distance at the time shown. It uses JPL’s approximate Keplerian elements for 3000 BC–3000 AD, with a nominal distance error of about 1,000 km. It is not a JPL Horizons ephemeris.": "这是所示时刻两个天体的中心距离，根据 JPL 的近似开普勒根数计算，水星的标称误差约为 1,000 千米。",
        "NASA’s Mercury Fact Sheet lists a minimum of 77.3 million km and a maximum of 221.9 million km. The minimum falls near inferior conjunction. The maximum falls near superior conjunction, with Mercury behind the Sun.": "NASA 水星资料表给出的最近距离为 7,730 万千米，最远为 2.219 亿千米。最近通常在下合附近，最远在上合附近。",
        "Mercury has the shortest year of the eight planets, about 88 days, and the most eccentric orbit among them. The Earth–Mercury gap can change by millions of kilometres within a few days.": "水星的公转周期约为 88 天，在八大行星中最短，轨道偏心率也最大。因此地球和水星之间的距离变化很快。",
        "No. The closest approaches happen beside the Sun in the sky. Mercury is easiest to see when it stands well east or west of the Sun, in twilight, not when the distance is at its minimum.": "距离最近时水星在天空中靠近太阳。它与太阳的角距离较大时，才更容易在日落后或日出前看到。",
        "NASA Mercury Fact Sheet": "NASA 水星资料表",
        "for the 77.3 and 221.9 million km range.": "，提供 7,730 万至 2.219 亿千米的距离范围。",
        "Venus is the next orbit in, so the gap shrinks toward inferior conjunction and grows toward superior conjunction, when Venus is behind the Sun. NASA’s Venus Fact Sheet lists a minimum of 38.2 million km and a maximum of 261.0 million km. No other planet’s minimum is that small: Mercury’s is 77.3 million km and Mars’s is 54.6 million km.": "金星位于地球轨道内侧，下合时接近地球，上合时位于太阳另一侧。NASA 列出的最小和最大距离分别为 3,820 万和 2.610 亿千米。水星最小距离为 7,730 万千米，火星为 5,460 万千米，都比金星远。",
        "The live figure is the same JPL 3000 BC–3000 AD model as the": "实时值使用同一套 JPL 公元前 3000 年至公元 3000 年的近似模型，见",
        ". The nominal distance error for Venus on that fit is about 8,000 km. At 38.2 million km, light takes a little over 2 minutes. At 261 million km it takes about 15 minutes. Venus is not brightest at the minimum: it is then a thin crescent in the Sun’s glare. It looks brightest a few weeks away from inferior conjunction, when more of the dayside faces Earth and it is still nearby.": "。金星的标称距离误差约为 8,000 千米。光走过 3,820 万千米需要两分多钟，走过 2.61 亿千米约需 15 分钟。距离最近时金星呈细弯月状，淹没在阳光中。下合前后数周，金星仍然很近，朝向地球的亮面却更大，这时看起来最亮。",
        "The figure is the centre-to-centre distance at the time shown, from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. The nominal distance error for Venus on that fit is about 8,000 km. It is not a Horizons ephemeris.": "这是所示时刻地球和金星的中心距离，采用 JPL 的近似开普勒根数计算。金星的标称距离误差约为 8,000 千米。",
        "Which planet comes closest to Earth?": "哪颗行星能最接近地球？",
        "Venus. NASA lists a minimum Earth distance of 38.2 million km, closer than Mercury’s 77.3 million km or Mars’s 54.6 million km. Venus then recedes to 261.0 million km on the far side of the Sun.": "金星。NASA 给出的最小距离为 3,820 万千米，小于水星的 7,730 万千米和火星的 5,460 万千米。",
        "Why is Venus not brightest at its closest?": "为什么金星在距离最近时并不最亮？",
        "At minimum distance Venus is a thin crescent next to the Sun. It looks brightest a few weeks from inferior conjunction, when a larger fraction of the dayside faces Earth and Venus is still nearby. Distance and brightness are not the same thing.": "距离最近时金星像一弯细月，且在天空中紧挨太阳。下合前后几周，金星仍离地球很近，同时有更大的亮面朝向我们，此时看起来最亮。",
        "How long does light take to travel from Venus?": "光从金星到地球需要多久？",
        "About 2 minutes at 38.2 million km and about 15 minutes at 261 million km. The live light-travel time is the current distance divided by 299,792.458 km/s.": "距离 3,820 万千米时约两分钟，2.61 亿千米时约 15 分钟。页面用当前距离除以光速计算实时光行时。",
        "NASA Venus Fact Sheet": "NASA 金星资料表",
        "for the 38.2 and 261.0 million km range.": "，提供 3,820 万至 2.61 亿千米的距离范围。",
        "Mars is outside Earth’s orbit, so the distance is smallest near opposition, when Earth sits between Mars and the Sun, and largest near conjunction, when Mars is on the far side of the Sun. NASA’s Mars Fact Sheet lists the extremes as 54.6 million km and 401.4 million km. A typical opposition is not that close: the same sheet’s mean opposition distance is 78.3 million km.": "火星在地球轨道外侧。冲日时地球位于它和太阳之间，此时距离较近。合日时火星在太阳另一侧，此时距离较远。NASA 火星资料表给出的两端距离为 5,460 万和 4.014 亿千米，平均冲日距离为 7,830 万千米。",
        "Both orbits are ellipses, and Mars’s is the more stretched, so some oppositions are much closer than others. The close ones come when opposition falls near Mars’s perihelion, in a cycle of about 15 to 17 years. The ordinary repeat is the synodic period, about 780 days, so a new opposition arrives every 26 months. The live figure uses the JPL 3000 BC–3000 AD elements shared with the": "两颗行星的轨道都是椭圆，火星轨道更扁。冲日恰逢火星接近近日点时，两者距离尤其近，这种情况约每 15 至 17 年出现一次。普通冲日间隔约 780 天，即 26 个月。实时数据采用 JPL 近似根数，模型与此页相同",
        ". The nominal distance error for Mars is about 30,000 km. At 54.6 million km a radio signal takes about 3 minutes; at 401 million km it takes about 22 minutes, which is why a rover cannot be driven live from Earth.": "。火星的标称距离误差约为 3 万千米。无线电信号跨越 5,460 万千米约需 3 分钟，跨越 4.01 亿千米约需 22 分钟，因此无法从地球实时驾驶火星车。",
        "The figure is the centre-to-centre distance at the time shown, computed in your browser from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. The nominal distance error for Mars on that fit is about 30,000 km. It is not a JPL Horizons ephemeris.": "这是所示时刻地球和火星的中心距离，由浏览器根据 JPL 近似开普勒根数计算。火星的标称距离误差约为 3 万千米。",
        "NASA’s Mars Fact Sheet lists 54.6 million km at the minimum and 401.4 million km at the maximum. The mean distance at opposition on that sheet is 78.3 million km, so a typical close approach is farther than the record minimum.": "NASA 火星资料表列出的最小距离为 5,460 万千米，最大为 4.014 亿千米，平均冲日距离为 7,830 万千米。",
        "Both orbits are ellipses, and Mars’s orbit is noticeably stretched. The closest oppositions happen when Earth catches Mars near perihelion, about every 15 to 17 years. A new opposition still comes every 26 months, but many of those leave Mars more than 100 million km away.": "两颗行星的轨道都是椭圆，火星轨道尤为狭长。地球在火星接近近日点时追上它，冲日距离就会格外近。",
        "About 3 minutes at 54.6 million km and about 22 minutes at 401 million km. The live light-travel time is the one-way delay for the distance shown. That lag is why rovers are not steered in real time from Earth.": "距离 5,460 万千米时约 3 分钟，4.01 亿千米时约 22 分钟。页面显示单程信号延迟，来回通信需要约两倍时间。",
        "NASA Mars Fact Sheet": "NASA 火星资料表",
        "for 54.6 million km, 401.4 million km and the 78.3 million km mean opposition distance.": "，提供 5,460 万千米、4.014 亿千米以及平均冲日距离 7,830 万千米。",
        "Jupiter orbits at about 5.2 AU. Earth adds or subtracts 1 AU depending on whether Jupiter is at opposition or on the far side of the Sun. NASA’s Jupiter Fact Sheet lists the Earth distance as 588.5 million km at minimum and 968.5 million km at maximum. Opposition, the near end, comes about every 13 months.": "木星距离太阳约 5.2 个天文单位。冲日和合日时地球所在的位置不同，会让地木距离增减约一个天文单位。NASA 木星资料表给出的最小值为 5.885 亿千米，最大值为 9.685 亿千米。木星约每 13 个月冲日一次。",
        "The live figure uses the JPL 3000 BC–3000 AD elements on the": "实时值采用 JPL 针对公元前 3000 年至公元 3000 年的近似根数，详见",
        ". JPL’s nominal distance error for Jupiter on that fit is about 1 million km, small beside a gap of 600 to 970 million km. Light takes about 33 minutes to cover the near end and about 54 minutes to cover the far end. “Approaching” on this page means the centre-to-centre gap is shrinking. It is not Jupiter’s speed along its orbit.": "。木星的标称距离误差约 100 万千米，相对于约 6 亿至 9.7 亿千米的距离很小。光行时约 33 至 54 分钟。“正在接近”描述两个天体中心距离的变化，与木星的轨道速度不同。",
        "The figure is the centre-to-centre distance at the time shown, from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. The nominal distance error for Jupiter is about 1 million km. It is not a Horizons ephemeris.": "这是所示时刻地球和木星的中心距离，使用 JPL 近似开普勒根数计算。木星的标称距离误差约为 100 万千米。",
        "NASA’s Jupiter Fact Sheet lists 588.5 million km and 968.5 million km. The minimum is near opposition and the maximum is near conjunction, when Jupiter is behind the Sun.": "NASA 木星资料表给出的最小和最大距离分别为 5.885 亿和 9.685 亿千米，前者在冲日附近，后者在合日附近。",
        "Jupiter’s orbit is nearly circular and far outside Earth’s. Earth’s motion changes the gap by less than a factor of two, and Jupiter itself barely moves in a month. The rate shown here is only the change in distance.": "木星的轨道接近圆形，远在地球轨道之外。地球移动造成的远近差不到一倍，木星自身一个月内也只在轨道上走过很小的角度。这里的速度只表示距离的变化率。",
        "About 33 minutes at 588.5 million km and about 54 minutes at 968.5 million km. You see Jupiter as it was that long ago. This page does not shift the position by that delay.": "相距 5.885 亿千米时约需 33 分钟，相距 9.685 亿千米时约需 54 分钟。你看到的是数十分钟前的木星。页面的位置没有按延迟回推。",
        "NASA Jupiter Fact Sheet": "NASA 木星资料表",
        "for the 588.5 and 968.5 million km range.": "，提供 5.885 亿至 9.685 亿千米的距离范围。",
        "Saturn orbits at about 9.6 AU, so Earth’s position changes the distance less, in proportion, than it does for Mars. NASA’s Saturn Fact Sheet lists 1,205.5 million km at the minimum and 1,658.6 million km at the maximum. The near point is opposition, about every 378 days, when Saturn rises as the Sun sets.": "土星距太阳约 9.6 个天文单位。因此相比火星，地球位置对土星相对距离的影响小得多。NASA 列出的最近和最远距离分别是 12.055 亿和 16.586 亿千米。土星约每 378 天冲日一次，此时接近地球，在日落时升起。",
        "The live number is the JPL 3000 BC–3000 AD model used on the": "实时值采用 JPL 公元前 3000 年至公元 3000 年的模型，详见",
        ". The nominal distance error for Saturn is about 4 million km. Light takes about 67 minutes at the near end and about 1.5 hours at the far end. The opening angle of the rings changes through Saturn’s 29-year orbit, but that tilt does not change the centre-to-centre distance reported here.": "。土星的标称距离误差约为 400 万千米。光行时近时约 67 分钟，远时约 1.5 小时。在土星约 29 年的公转周期中，环的张开角度不断变化，但不影响这里的中心距离。",
        "The figure is the centre-to-centre distance at the time shown, from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. The nominal distance error for Saturn is about 4 million km. It is not a Horizons ephemeris.": "这是所示时刻地球和土星的中心距离，采用 JPL 近似开普勒根数计算。土星的标称距离误差约为 400 万千米。",
        "NASA’s Saturn Fact Sheet lists 1,205.5 million km and 1,658.6 million km. The minimum is near opposition, which returns about every 378 days.": "NASA 土星资料表给出的最近和最远距离为 12.055 亿和 16.586 亿千米。约每 378 天出现一次冲日，此时土星离地球较近。",
        "Even at 1,205.5 million km, light takes about 67 minutes to arrive. At 1,658.6 million km it takes about 1.5 hours. A telescope shows Saturn as it was that long ago.": "即使相距 12.055 亿千米，光也需要约 67 分钟才能到达。距离 16.586 亿千米时要花约 1.5 小时。因此望远镜呈现的是一个多小时前的土星。",
        "No. This page measures centre to centre. The rings’ tilt toward Earth changes how open they look across Saturn’s 29-year orbit. It does not change the distance figure.": "不会。此处测量的是天体中心之间的距离。土星环相对地球的角度在约 29 年的轨道周期内变化，影响的是我们看到的环的形状。",
        "NASA Saturn Fact Sheet": "NASA 土星资料表",
        "for the 1,205.5 and 1,658.6 million km range.": "，提供 12.055 亿至 16.586 亿千米的距离范围。",
        "Uranus orbits at about 19 AU. NASA’s Uranus Fact Sheet lists the distance from Earth as 2,580.6 million km to 3,153.5 million km, about a 22% swing. The near end is opposition and the far end is conjunction. Week to week, the live number creeps rather than jumps.": "天王星距离太阳约 19 个天文单位。NASA 天王星资料表列出的地球距离为 25.806 亿至 31.535 亿千米，变化约 22%。冲日较近，合日较远。每周的实时值只会缓慢变化。",
        "The calculation is the JPL 3000 BC–3000 AD element set on the": "计算采用 JPL 针对公元前 3000 年至公元 3000 年的近似轨道根数，详见",
        ". JPL’s nominal distance error for Uranus is about 8 million km. Light takes about 2.4 hours at the near end and about 2.9 hours at the far end. At its brightest Uranus is about magnitude 5.4, and about 5.6 at a typical opposition: the edge of naked-eye vision under a dark sky. The": "。天王星的标称距离误差约为 800 万千米，光行时约 2.4 至 2.9 小时。最亮时视星等约为 5.4，普通冲日时约为 5.6，接近黑暗天空中的肉眼极限。",
        "visible-tonight": "今夜可见",
        "page treats it as context, not a promise you can see it.": "页面列出天王星供参考，实际未必能看到。",
        "The figure is the centre-to-centre distance at the time shown, from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. The nominal distance error for Uranus is about 8 million km. It is not a Horizons ephemeris.": "这是所示时刻地球和天王星的中心距离，使用 JPL 近似开普勒根数计算。天王星的标称距离误差约为 800 万千米。",
        "NASA’s Uranus Fact Sheet lists 2,580.6 million km at minimum and 3,153.5 million km at maximum. Earth’s whole orbit is small beside Uranus at 19 AU, so the swing is about 22%.": "NASA 天王星资料表给出的最近和最远距离为 25.806 亿和 31.535 亿千米。和这个距离相比，地球整个轨道都很小。",
        "Sometimes, and only just. NASA lists a maximum apparent magnitude of about 5.4, at the limit of naked-eye vision from a dark sky. Most people need binoculars. Elongation on the visible-tonight page does not guarantee you can see it.": "偶尔勉强可见。NASA 列出的最亮视星等约为 5.4，接近黑暗天空中的肉眼极限，通常需要双筒望远镜辅助。",
        "About 2.4 hours at 2,580.6 million km and about 2.9 hours at 3,153.5 million km. The live figure uses the current distance and 299,792.458 km/s.": "相距 25.806 亿千米时约 2.4 小时，相距 31.535 亿千米时约 2.9 小时。实时数值按当前距离和每秒 299,792.458 千米的光速计算。",
        "NASA Uranus Fact Sheet": "NASA 天王星资料表",
        "for the 2,580.6 and 3,153.5 million km range and the magnitude.": "，提供 25.806 亿至 31.535 亿千米的距离范围及视星等。",
        "Neptune orbits at about 30 AU. Adding or removing Earth’s 1 AU changes the distance by only about 9%. NASA’s Neptune Fact Sheet lists 4,319 million km at the minimum and 4,711 million km at the maximum. The live number moves, but not by much from one week to the next.": "海王星距离太阳约 30 个天文单位。增减地球轨道的一个天文单位，距离的整体变化也只有约 9%。NASA 海王星资料表给出的距离为 43.19 亿至 47.11 亿千米，每周变化很小。",
        "The figure uses the JPL 3000 BC–3000 AD elements on the": "本页采用 JPL 公元前 3000 年至公元 3000 年的轨道根数，详见",
        ". The nominal distance error for Neptune is about 4 million km. Light takes about 4.0 hours at the near end and about 4.4 hours at the far end. Neptune is too faint for the naked eye. Among the eight planets it is always the farthest from Earth. Pluto, a dwarf planet, is usually farther still, except near Pluto’s perihelion, and has its own": "。海王星的标称距离误差约为 400 万千米，光行时约 4.0 至 4.4 小时。它太暗，无法用肉眼看见。八大行星中，海王星离地球最远。矮行星冥王星通常在更远处，近日点附近可能例外。冥王星也有单独的",
        "distance page": "距离页面",
        "The figure is the centre-to-centre distance at the time shown, from JPL’s approximate Keplerian elements for 3000 BC–3000 AD. The nominal distance error for Neptune is about 4 million km. It is not a Horizons ephemeris.": "这是所示时刻地球和海王星的中心距离，使用 JPL 近似开普勒根数计算。海王星的标称距离误差约为 400 万千米。",
        "Neptune is about 30 AU from the Sun, and Earth’s orbit is only 1 AU. NASA’s range is 4,319 million km to 4,711 million km, a change of about 9%. The week-to-week movement is a small fraction of that.": "海王星距离太阳约 30 个天文单位，地球轨道半径只有一个天文单位。NASA 列出的范围为 43.19 亿至 47.11 亿千米，变化约 9%。",
        "Among the eight planets, yes. Pluto is a dwarf planet and is usually farther than Neptune. Around Pluto’s 1989 perihelion, Pluto’s distance from the Sun dipped inside Neptune’s orbit, so “farthest” depends on which bodies you count and on the year.": "在八大行星中是的。冥王星属于矮行星，通常比海王星更远。1989 年冥王星经过近日点前后，它一度比海王星更接近太阳。",
        "About 4.0 hours at 4,319 million km and about 4.4 hours at 4,711 million km. The live light-travel time uses the distance on this page divided by 299,792.458 km/s.": "距离 43.19 亿千米时约为 4.0 小时，距离 47.11 亿千米时约为 4.4 小时。实时光行时按本页显示的距离计算。",
        "NASA Neptune Fact Sheet": "NASA 海王星资料表",
        "for the 4,319 and 4,711 million km range.": "，提供 43.19 亿至 47.11 亿千米的距离范围。",
        "Pluto’s orbit runs from 4,435 million km at perihelion to 7,304 million km at aphelion, tilted about 17° to the ecliptic. NASA’s Pluto Fact Sheet lists the distance from Earth as 4,284.7 million km at minimum and 7,528.0 million km at maximum. Pluto passed perihelion in 1989 and is still climbing outward, so a date in the 2020s sits between those extremes, nearer 36 AU than 30.": "冥王星的日心距离从近日点约 44.35 亿千米变到远日点约 73.04 亿千米，轨道面与黄道面夹角约 17°。NASA 列出的地球距离从 42.847 亿至 75.280 亿千米。冥王星在 1989 年经过近日点，正逐渐远离太阳。2020 年代的距离更接近 36 个天文单位。",
        "Pluto is not in the JPL 3000 BC–3000 AD planet table used for the eight planets on the": "冥王星未列入 JPL 为八大行星编制的公元前 3000 年至公元 3000 年轨道表，详情见",
        ". This page uses the J2000 mean elements and centennial rates in the Explanatory Supplement to the Astronomical Almanac (1992, Table 5.8.1), a 250-year fit to DE200, and allows about 2 million km. Neptune’s pull is only averaged into those linear rates, so this is not a Horizons ephemeris. Light takes about 4 hours at the near end of NASA’s range and about 7 hours at the far end.": "。本页采用《天文年历补编》1992 年版表 5.8.1 中的 J2000 平均轨道根数和每世纪变化率，由 DE200 的 250 年数据拟合，估计误差约为 200 万千米。模型只以线性变化率近似海王星的平均引力影响。光走过 NASA 所列距离，近时约需 4 小时，远时约需 7 小时。",
        "The figure is the centre-to-centre distance at the time shown, computed in your browser. It uses the J2000 mean elements and centennial rates in the Explanatory Supplement to the Astronomical Almanac, a 250-year fit to DE200, and allows about 2 million km. It is not a JPL Horizons ephemeris.": "这是浏览器计算的所示时刻两个天体的中心距离，采用 J2000 平均轨道根数和每世纪变化率。对当前年代，误差估计约为 200 万千米。",
        "The International Astronomical Union classed Pluto as a dwarf planet in 2006. It remains in the 3D explorer. Its distance is tracked here because people still ask how far away it is, and because that distance swings more than Neptune’s.": "国际天文学联合会于 2006 年将冥王星归类为矮行星。三维探索器仍保留这颗天体，距离表也继续列出它的数据。",
        "NASA’s Pluto Fact Sheet lists 4,284.7 million km and 7,528.0 million km. From the Sun, perihelion is 4,435 million km and aphelion is 7,304 million km. The most recent perihelion was in 1989.": "NASA 冥王星资料表给出的地球距离为 42.847 亿至 75.280 亿千米。日心距离从近日点约 44.35 亿千米变到远日点约 73.04 亿千米。最近一次经过近日点是在 1989 年。",
        "Mars uses a JPL element set with a published nominal error of about 30,000 km. Pluto’s Keplerian fit folds Neptune’s pull into straight-line rates, so the 2 million km allowance on this page is for the present era. It is not a guarantee for dates centuries away.": "火星采用标称距离误差约 3 万千米的 JPL 轨道根数。冥王星模型用线性变化率近似海王星引力的影响，约 200 万千米的误差估计只针对当前年代，无法保证几个世纪后的精度。",
        "Sources: Explanatory Supplement to the Astronomical Almanac (1992), K. P. Seidelmann, ed., Table 5.8.1, for the J2000 mean elements and centennial rates ·": "资料来源 · K. P. Seidelmann 主编的《天文年历补编》1992 年版表 5.8.1，提供 J2000 平均轨道根数和每世纪变化率 ·",
        "NASA Pluto Fact Sheet": "NASA 冥王星资料表",
        "for the 4,284.7 and 7,528.0 million km Earth range and the perihelion and aphelion.": "，提供与地球距离 42.847 亿至 75.280 亿千米的范围以及近日点和远日点数据。",
        "Jupiter · Saturn · Uranus · Neptune": "木星 · 土星 · 天王星 · 海王星",
        "Diameters, masses and densities are the NASA Planetary Fact Sheet values already published on the": "直径、质量和密度采用本站已列出的 NASA 行星资料表数据，详见",
        "sizes and distances": "大小与距离",
        "page. Moon counts for Jupiter and Saturn follow NASA Science as of 2026 (Saturn as of August 2026). The Fact Sheet still lists 95 and 274. Uranus and Neptune follow that sheet: 28 and 16. Counts change when new moons are confirmed.": "页面。木星和土星的卫星数量采用 2026 年 NASA 科学资料，土星截至当年 8 月。原资料表仍列出 95 颗和 274 颗。天王星和海王星沿用原表的 28 颗和 16 颗。新卫星确认后，数量还会变化。",
        "are mostly hydrogen and helium. Neither has a solid surface you could stand on; the atmosphere simply gets denser with depth. Saturn is the least dense planet. At 687 kg/m³ it sits below water, which is why people say it would float, if an ocean could hold it. Its rings are mostly water ice, about 270,000 km across and often only tens of metres thick.": "主要由氢和氦构成，都没有可以站立的固体表面，越深入大气越稠密。土星是密度最小的行星，平均密度为每立方米 687 千克，比水还低。因此人们常说，如果有足够大的海洋，土星能浮起来。土星环主要由水冰组成，直径约 27 万千米，厚度往往只有几十米。",
        "wear a hydrogen-helium atmosphere, with methane that takes out red light and leaves them blue-green and blue. Under the clouds, much of Uranus is thought to be a hot, dense fluid of water, methane and ammonia. Neptune is a little smaller than Uranus and more massive, and it carries the fastest winds described on this site, up to about 2,000 km/h. Uranus has 13 known rings, narrow and dark, and rolls around the Sun on its side, an axis tilt of about 97.8°. Neptune’s rings are faint.": "的大气以氢和氦为主，甲烷吸收红光，让它们分别呈现蓝绿色和蓝色。天王星云层下方可能主要是由水、甲烷和氨组成的高温稠密流体。海王星比天王星稍小，质量却更大，风速可达每小时约 2,000 千米。天王星有 13 条已知的暗窄光环，地轴倾角约 97.8°，几乎横躺着公转。海王星的环很暗淡。",
        "can focus each giant:": "可以逐一聚焦这些巨行星",
        ". These links open Calendar at the current time. Select Real distances to compare orbits at the same scale. For where they are tonight, use": "。这些链接会在行星日历中打开此刻的位置。选择真实距离，可按相同比例查看轨道。想知道今夜能看见哪些行星，可查看",
        ". For globes drawn to scale, use": "。要按比例并排查看各颗行星，请打开",
        "which planet is bigger": "哪颗行星更大",
        "Jupiter, 142,984 km across and 1,898 × 10²⁴ kg. Saturn is next in size. Neptune is smaller than Uranus but more massive: 102 against 86.8 × 10²⁴ kg.": "木星。它的赤道直径为 142,984 千米，质量约为 1,898 × 10²⁴ 千克。土星的大小排第二。海王星比天王星小，质量却更大。",
        "Jupiter and Saturn are gas giants, made mostly of hydrogen and helium, with no solid surface. Uranus and Neptune are ice giants: a hydrogen-helium atmosphere over a deep hot fluid of water, methane and ammonia.": "木星和土星是气态巨行星，以氢和氦为主，没有固体表面。天王星和海王星属于冰巨行星，内部含有更多水、甲烷和氨等物质。",
        "As of 2026, NASA Science lists 115 IAU-recognized moons for Jupiter and 293 confirmed moons for Saturn, as of August 2026. The NASA Planetary Fact Sheet still lists 95 and 274, and lists 28 for Uranus and 16 for Neptune. Counts change as new moons are confirmed.": "根据本页采用的 2026 年 NASA 科学资料，木星有 115 颗获国际天文学联合会认可的卫星，土星截至当年 8 月有 293 颗确认卫星。NASA 行星资料表仍列出 95 颗与 274 颗，天王星和海王星分别为 28 颗与 16 颗。数量会随新发现而改变。",
        "Saturn. Its main rings span roughly 270,000 km and are made mostly of water ice, often only tens of metres thick. Jupiter’s rings are faint and dusty. Uranus has 13 known rings, narrow and dark. Neptune’s rings are faint.": "土星。主要光环横跨约 27 万千米，主要由水冰组成，厚度往往只有几十米。",
        "Yes. The NASA Planetary Fact Sheet density used on this site is 687 kg per cubic metre, below water at about 1,000. There is no ocean large enough to test it.": "是的。本站采用的 NASA 行星资料表列出土星平均密度为每立方米 687 千克，低于水的约 1,000 千克。",
        "Yes. Open Jupiter, Saturn, Uranus or Neptune in the explorer, or the expeditions that descend into Jupiter, fly the rings of Saturn and Uranus, and fly Neptune’s storms.": "可以。在三维探索器中打开木星、土星、天王星或海王星。还可以进入第一人称路线，下潜木星，飞越土星环、天王星环或海王星风暴。",
        "· ring and interior descriptions as already stated on this site’s Jupiter, Saturn, Uranus and Neptune pages. Moon counts dated 2026.": "· 行星环及内部结构参考本站四颗巨行星的介绍页面。卫星数量采用 2026 年资料。",
        "Your browser estimates the distances. The size comparison uses NASA data.": "距离由浏览器估算，大小对比采用 NASA 数据。",
        "These two are listed so you can see which side of the Sun they are on. They are not part of the naked-eye set above.": "列出这两颗行星，是为了说明它们位于太阳的哪一侧。通常不把它们列入肉眼可见的行星。",
        "A planet east of the Sun sets after the Sun, so it is an evening object. A planet west of the Sun rises before the Sun, so it is a morning object. Under 15° of elongation it is called lost in the Sun’s glare. Past 90° it is up for much of the night, not only in twilight. The “hours” note is elongation divided by 15, the rough spin of the sky. Your latitude and the tilt of the ecliptic move the real rise and set. The planner uses a city you choose and never requests GPS.": "行星在太阳以东时，落下的时间比太阳晚，适合傍晚寻找。在太阳以西时，它比太阳先升起，适合清晨寻找。距角小于 15° 时通常淹没在阳光中，超过 90° 时则可能在夜间较长时间可见。这里用距角除以 15 粗略换算小时数。真实升落时刻还受纬度和黄道倾角影响。规划器使用你选择的城市，不会请求 GPS 定位。",
        "Positions use the same JPL approximate Keplerian elements as the": "行星位置采用与此页相同的 JPL 近似开普勒根数",
        "(Standish and Williams, 3000 BC–3000 AD). Select a planet to open its 3D model.": "（Standish 与 Williams，公元前 3000 年至公元 3000 年）。选择行星即可打开三维模型。",
        ". The": "。另有",
        "is on its own page.": "的独立页面。",
        "Mercury, Venus, Mars, Jupiter and Saturn, when they are far enough from the Sun. Each row says evening sky, morning sky, or lost in the Sun’s glare.": "水星、金星、火星、木星和土星离太阳足够远时可用肉眼看到。表格会提示适合傍晚、清晨观测，还是太靠近太阳。",
        "No. Evening or morning comes from the planet’s ecliptic elongation from the Sun, which is nearly the same worldwide. How high it climbs, and the exact rise and set times, depend on your latitude and longitude. The hour figure treats the sky as turning 15° per hour and ignores the tilt of the ecliptic. The page shows UTC and your device’s time zone. That zone is not a GPS fix.": "不需要。清晨或傍晚的判断来自行星与太阳的黄经差，在全球各地近似相同。行星高度与准确升落时间取决于经纬度。小时数按每小时转过 15° 估算，忽略黄道倾角。页面显示世界时及设备时区，不读取 GPS 定位。",
        "No GPS is requested or sent. Choose a city preset and local date in the planner to estimate a rough altitude and dark-sky window. Its coordinates stay in this browser. The evening-or-morning label above comes from the planet’s ecliptic elongation from the Sun, which is nearly the same worldwide. Exact rise and set times still depend on latitude, longitude, terrain and weather. The page shows UTC and the selected city’s time zone.": "不会请求或发送 GPS 定位。你可以在规划器中选择城市和当地日期，估算大致高度角与黑夜时段。城市坐标只留在本浏览器中。上面的清晨或傍晚标签来自行星与太阳的黄经差，在全球各地近似相同。准确升落时间还取决于经纬度、地形和天气。页面显示世界时以及所选城市的时区。",
        "When it is under 15° from the Sun. That is a naked-eye rule of thumb, not a calculated brightness.": "当距角小于 15° 时。这个阈值是肉眼观测的经验值，没有计算实际亮度。",
        "The angle at Earth between the Sun and the planet. Zero degrees means the planet is in the Sun’s direction. 180° means it is opposite the Sun and up all night.": "从地球看，行星和太阳之间的夹角。0° 表示方向重合，180° 表示方向相反。",
        "Uranus is at the limit of naked-eye vision and usually needs a dark sky. Neptune is too faint for the naked eye and needs binoculars or a telescope. This page does not treat either as a naked-eye target, and it does not compute a magnitude for tonight.": "天王星接近肉眼可见的极限，通常需要很暗的天空。海王星太暗，无法用肉眼看到。",
        "No. The": "默认情况下，",
        "3D solar system": "三维太阳系",
        "3D calendar": "三维行星日历",
        "shows estimated orbits around the Sun. This page estimates how far each planet appears from the Sun in Earth’s sky. Local visibility depends on your location and horizon.": "展示行星绕日的近似轨道。本页估算从地球看每颗行星与太阳之间的夹角，能否看到还取决于你所在的位置和地平线遮挡情况。",
        "Method: geocentric elongation from": "计算地心距角采用",
        "JPL’s approximate planetary elements": "JPL 近似行星轨道根数",
        "(3000 BC–3000 AD). Not a Horizons ephemeris.": "（公元前 3000 年至公元 3000 年）。结果为近似值。",
        ", chapter 47 (equinox of date, without nutation). The Sun’s longitude for the phase follows chapter 25, in the same frame. Illumination uses the angle at the Moon between the Sun and Earth. Principal phases are the moments that longitude difference hits 0°, 90°, 180° and 270°. Checked against published 2026 phase times, the instants usually land within a few minutes. That is good enough for a phase name and a calendar, and it is not a laser-ranging or Horizons product.": "第 47 章，采用当日春分点坐标系，忽略章动。太阳黄经按第 25 章在同一坐标系中计算。照明比例取决于从月球看太阳和地球的夹角。日月黄经差达到 0°、90°、180° 和 270° 时，对应四个主要月相。与公布的 2026 年月相时刻对比，通常相差几分钟，适合识别月相和查看日历。",
        "The drawing is a flat disc. Waxing light is on the right, as seen from the northern hemisphere. South of the equator, mirror it. For the surface itself, open": "图中月球以平面圆盘表示。月相渐盈时右侧发亮，对应北半球视角。南半球看到的方向相反，地平线上的倾斜角度也会随时间和地点变化。",
        "the Moon expedition": "月球探索路线",
        ". Earth’s distance to the Moon is also on the": "。地月距离也列在",
        ", next to the planets. Mean planet sizes are on": "中，和行星并列。行星大小可参见",
        "the size comparison": "大小对比",
        "The name, lit fraction, age since the last new moon, and distance are computed in your browser for the time shown at the top of the page.": "月相名称、受光比例、上次新月以来的月龄和地月距离均由浏览器按所示时间计算。",
        "From the angle at the Moon between the Sun and Earth. The Moon’s place comes from Jean Meeus,": "由站在月球上看太阳和地球的夹角计算。月球位置采用让·米厄斯所著",
        ", chapter 47, and the Sun’s longitude from chapter 25, so both are in the equinox-of-date frame. The lit fraction is (1 + cos i) / 2, where i is that phase angle.": "第 47 章的公式，太阳黄经采用第 25 章的公式，两者都基于当日春分点。亮面比例为 (1 + cos i) / 2，其中 i 为相位角。",
        "The time since the previous new moon in this model, when the Moon’s ecliptic longitude last matched the Sun’s.": "月龄是距上一次新月的时间。新月发生在月球和太阳黄经相同时。",
        "The calendar lists the next new moon, first quarter, full moon and last quarter in UTC. Against published almanac times, these instants usually fall within a few minutes. They are not an official almanac.": "日历列出接下来的新月、上弦月、满月和下弦月，均使用世界时。与公开历表相比，预测时间通常只相差几分钟。",
        "The drawing lights the right side while the Moon is waxing, which is the view from the northern hemisphere. From the southern hemisphere the lit side is mirrored left to right.": "图中月相渐盈时亮面朝右，对应北半球视角。在南半球看到的方向相反，实际倾斜还随位置与时间改变。",
        "The distance is the centre of Earth to the centre of the Moon, from the Meeus series, usually good to a few kilometres. It is not a laser-ranging measurement. Light-time is that distance divided by the speed of light.": "这里显示地心到月心的距离，采用米厄斯级数计算，通常精确到几千米。该距离与观察者所在地到月球的距离略有不同。",
        "Method: Jean Meeus,": "计算方法 · 让·米厄斯",
        ", chapters 25 and 47. Phase names use ecliptic elongation: within 10° of 0° is New, 10–80° Waxing Crescent, 80–100° First Quarter, 100–170° Waxing Gibbous, 170–190° Full, and the waning half mirrors that.": "第 25 章和第 47 章。按日月黄经差命名月相。距 0° 不超过 10° 为新月，10° 至 80° 为蛾眉月，80° 至 100° 为上弦月，100° 至 170° 为盈凸月，170° 至 190° 为满月。渐亏阶段对称划分。",
        "Globes compared by equatorial diameter. This is the visual page. The": "本页按赤道直径并排展示各颗行星。",
        "planet sizes and distances": "行星大小与距离",
        "page keeps the distances, years, sunlight times and the 1-metre Sun scale model. They answer different questions.": "页面则列出距离、公转周期、光行时和一米太阳比例模型。",
        "View Jupiter in 3D": "在三维场景中查看木星",
        "Open the scale-model tables": "打开比例模型表",
        "Saturn’s globe is 84% of Jupiter’s width. The rings, which reach about 270,000 km across, are not drawn.": "土星球体的直径约为木星的 84%。本图未画出横跨约 27 万千米的光环。",
        "120,536 km · Jupiter is 1.19× wider.": "120,536 千米 · 木星直径是它的 1.19 倍。",
        "Left": "左侧",
        "Right": "右侧",
        "Bar length is equatorial diameter, with Jupiter as the full width. The same numbers are in the table on the": "条形长度代表赤道直径，以木星为满宽。相同数据也列在",
        "page.": "页面。",
        "Jupiter. Its equatorial diameter is 142,984 km, 11.21 times Earth’s, using the NASA Planetary Fact Sheet figures on this site.": "木星。NASA 行星资料表列出的赤道直径为 142,984 千米，约为地球的 11.21 倍。",
        "Mercury, at 4,879 km across, 0.38 times Earth’s.": "水星。直径为 4,879 千米，相当于地球的 0.38 倍。",
        "Jupiter is 11.21 times wider than Earth. The circles use equatorial diameter. A volume comparison is the diameter ratio cubed, and this page does not show volume.": "木星的赤道直径为地球的 11.21 倍。圆盘按赤道直径绘制。体积比需要取直径比的三次方，可以到科学实验室比较。",
        "page is the reference: diameters, Sun distances, years, a 1-metre Sun scale model, and the wider fact-sheet table. This page is the visual which-is-bigger comparison. Neither replaces the other.": "页面提供直径、日心距离、公转周期、一米太阳比例模型及行星物理数据。这里用圆盘直接比较大小。",
        "Yes, against each other, by equatorial diameter. Saturn’s rings are not included; the circle is the globe. The Sun is 1,391,400 km across, about 109 times Earth’s diameter, and is left off so the planets stay visible. The sizes and distances page shows that larger scale.": "是的，球体之间按赤道直径的比例绘制，不含土星环。太阳直径约 1,391,400 千米，是地球的约 109 倍。为便于观察行星，这里略去太阳。大小与距离页展示了更大尺度的模型。",
        "Venus is 12,104 km across and Earth is 12,756 km. Venus is about 95% of Earth’s diameter.": "金星直径为 12,104 千米，地球直径为 12,756 千米。金星的直径约为地球的 95%。",
        "Diameters: NASA Planetary Fact Sheet, as listed on this site’s": "直径数据来自 NASA 行星资料表，见本站",
        "page. Sun diameter:": "页面。太阳直径来自",
        ", 1,391,400 km. To see real relative sizes in the explorer, open the": "，约为 1,391,400 千米。若要在三维场景查看实际相对大小，请打开",
        "and set Scale to Real sizes.": "，将比例选为真实大小。",
        "First planet": "第一颗行星",
        "Second planet": "第二颗行星",
        "You can put this free": "可以把免费的",
        "on a class page, blog post, school LMS or Notion-style page. It is an interactive 3D solar system. Copy the code below; no account or API key is needed.": "嵌入课堂网站、博客、学习管理系统或类似 Notion 的页面。复制下方代码即可使用互动三维太阳系。",
        "Paste this into any page that accepts HTML. It keeps a 16:9 shape and scales to the width of your column.": "把代码粘贴到支持 HTML 的页面中。画面将保持 16∶9 的比例，并随所在栏目的宽度缩放。",
        "Please keep the credit line under the frame. It tells your readers where the explorer comes from and helps other teachers find it.": "请保留画面下方的署名链接，方便读者了解来源并找到探索器。",
        "If your platform strips iframes (many forums and some LMS editors do), a plain link works everywhere:": "如果平台会移除 iframe，例如部分论坛和学习管理系统，可以改用普通链接。",
        "Performance:": "性能",
        "the explorer uses WebGL.": "探索器使用 WebGL。",
        "makes it load only when a reader scrolls to it, so it does not slow down the rest of your page.": "会让浏览器在读者滚动到附近时再加载探索器，减少对页面其他部分的影响。",
        "Phones and tablets:": "手机和平板",
        "it works with touch (drag to rotate, pinch to zoom). On small screens, a link that opens it full screen is often more comfortable than a small frame.": "支持触控操作，拖动旋转，双指缩放。小屏设备上也可以提供全屏打开的链接。",
        "Google Sites / Canvas / Moodle:": "Google 协作平台、Canvas 和 Moodle",
        "use the editor’s “Embed” or “HTML” option and paste the code above.": "在编辑器中选择“嵌入”或“HTML”，粘贴上方代码。",
        "Need the numbers too?": "还需要具体数据吗？",
        "Link to the": "可以链接到",
        "planet data quick reference": "行星数据速查表",
        "(NASA values) and the": "（NASA 数据）和",
        "explorer guide": "探索器指南",
        "Embedding is free for education and non-commercial pages. Do not frame it inside pages that claim the explorer as your own work, and do not remove the credit link. It is an artistic educational visualization, not a live ephemeris.": "教育和非商业页面可以免费嵌入。请勿声称探索器是自己的作品，也不要移除署名链接。本模型为科普演示，默认画面采用艺术化比例。",
        "Interactive 3D Solar System": "互动三维太阳系",
        "or": "或",
        "no": "否",
        "No": "无",
        "or the": "或",
        "kg)": "千克）",
        "Open": "打开",
        "km": "千米",
        "kg": "千克",
        "h": "小时",
        "mm": "毫米",
        "cm": "厘米",
        "AU": "天文单位",
        '3D Solar System': '三维太阳系',
        'Open the 3D explorer': '打开三维探索',
        'Guide': '指南',
        'Distances now': '当前距离',
        'Visible tonight': '今夜可见',
        'Moon phase': '月相',
        'Gas giants': '巨行星',
        'Size comparison': '大小对比',
        'Sizes & distances': '大小与距离',
        'Gravity sandbox': '引力沙盒',
        'Embed': '嵌入',
        'Solar System Simulator': '太阳系模拟器',
        'Live · computed in your browser': '实时 · 在浏览器中计算',
        'Live · Moon': '实时 · 月球',
        'Live · Sun': '实时 · 太阳',
        'Live · Mercury': '实时 · 水星',
        'Live · Venus': '实时 · 金星',
        'Live · Mars': '实时 · 火星',
        'Live · Jupiter': '实时 · 木星',
        'Live · Saturn': '实时 · 土星',
        'Live · Uranus': '实时 · 天王星',
        'Live · Neptune': '实时 · 海王星',
        'Live · Pluto': '实时 · 冥王星',
        'Tonight · approximate elongation': '今晚 · 近似距角',
        "Planet size comparison": "行星大小对比",
        "Compare any two of the eight planets at the same scale. The diameters exclude rings.": "任选两颗行星，按同一比例对比赤道直径，不含光环。",
        "Venus ranges from 38.2 to 261 million km from Earth. The estimate below uses the current positions of both planets.": "金星与地球的距离约在 3,820 万到 2.61 亿千米之间。下方根据两颗行星当前的位置估算。",
        'Diameters to scale': '按比例显示直径',
        'Free for teachers, students and bloggers': '教师、学生和博主均可免费使用',
        'Responsive iframe code': '自适应 iframe 代码',
        'Live preview': '实时预览',
        'Just want a link?': '只需要链接？',
        'Explore a planet:': '探索行星：',
        'Sky and compare:': '观测与比较：',
        'Frequently asked questions': '常见问题',
        'How the numbers are computed': '这些数字如何计算',
        'How this is computed': '计算方法',
        'How to read it': '如何阅读结果',
        'Why the distance changes': '距离为什么会变化',
        'Other distances': '其他天体距离',
        'Side by side': '并排比较',
        'What they are made of': '它们由什么组成',
        'See them moving': '观察它们运动',
        'All eight, to one scale': '八大行星统一比例',
        'Pick two planets': '选择两颗行星',
        'Upcoming phases': '即将到来的月相',
        'Body': '天体',
        'Distance from Earth': '与地球的距离',
        'Light-time': '光行时',
        'Motion': '运动状态',
        'Next closest': '下次最近',
        'Next closest approach': '下次最近接近',
        'Next perihelion': '下次近日点',
        'Next perigee': '下次近地点',
        'Phase': '月相',
        'UTC': 'UTC',
        'In 3D': '三维探索',
        'Kind': '类型',
        'Gas giant': '气态巨行星',
        'Ice giant': '冰巨星',
        'Equatorial diameter': '赤道直径',
        'Earth = 1': '地球 = 1',
        'Mass (10²⁴ kg)': '质量（10²⁴ 千克）',
        'Density (kg/m³)': '密度（千克/立方米）',
        'Known moons': '已知卫星',
        'Rings': '光环',
        'Faint, dusty': '暗淡、多尘',
        'Bright water-ice rings': '明亮的水冰光环',
        '13 narrow dark rings': '13 条狭窄暗环',
        'Faint rings': '暗淡光环',
        'Cloud descent': '云层下降',
        'Ring flight': '光环飞行',
        'Dark-ring flight': '暗环飞行',
        'Storm flight': '风暴飞行',
        'See Jupiter in 3D': '在三维中查看木星',
        'Compare diameters': '比较直径',
        'See the Sun in 3D': '在三维中查看太阳',
        'See the Moon in orbit': '查看月球绕行',
        'Walk on the Moon in 3D': '在三维中漫步月球',
        'See Mercury in 3D': '在三维中查看水星',
        'See Venus in 3D': '在三维中查看金星',
        'See Mars in 3D': '在三维中查看火星',
        'See Saturn in 3D': '在三维中查看土星',
        'See Uranus in 3D': '在三维中查看天王星',
        'See Neptune in 3D': '在三维中查看海王星',
        'See Pluto in 3D': '在三维中查看冥王星',
        'All distances': '全部距离',
        'Miles': '英里',
        'Astronomical units': '天文单位',
        'Light travel time': '光行时间',
        'Choose two planets': '选择两颗行星',
        'Jupiter vs Saturn': '木星 vs 土星',
        'Earth vs Jupiter': '地球 vs 木星',
        'Earth vs Venus': '地球 vs 金星',
        'Uranus vs Neptune': '天王星 vs 海王星',
        'Planet sizes and distances': '行星大小与距离',
        'Free iframe code': '免费 iframe 代码',
        'The drawing appears once JavaScript runs.': 'JavaScript 运行后会显示月相图。',
        'The live phase needs JavaScript. It is calculated in your browser.': '实时月相需要 JavaScript，并在浏览器中计算。',
        'This guide needs JavaScript. The elongation is calculated in your browser.': '本指南需要 JavaScript，距角会在浏览器中计算。',
        'These live figures need JavaScript. They are calculated in your browser from published orbital elements.': '这些实时数据需要 JavaScript，并根据已发布的轨道根数在浏览器中计算。',
        'These live figures need JavaScript. They are calculated in your browser from published orbital elements. Nothing is fetched from a server.': '这些实时数据需要 JavaScript，并根据已发布的轨道根数在浏览器中计算；页面不会从服务器获取数据。',
        'The picker needs JavaScript. The drawings and the diameter list above and below are still to scale.': '选择器需要 JavaScript；上下的图示和直径列表仍按比例显示。',
        'The next new moon, quarters and full moon in this model. Times are UTC.': '此模型中接下来出现的新月、上下弦月和满月，时间均为 UTC。',
        'Jupiter and Saturn': '木星和土星',
        'Earth and Jupiter': '地球和木星',
        'The four giants. Jupiter and Saturn are gas giants. Uranus and Neptune are ice giants, smaller and built around heavier ices. The figures below are the ones already used on this site, dated and cited, not a new tally.': '四颗巨行星。木星和土星是气态巨行星，天王星和海王星是冰巨星，体积较小、内部含有更多重元素冰。下列数字沿用本站已有、标注日期并列出来源的数据，并非重新统计。',
        'Globes compared by equatorial diameter. This is the visual page. The planet sizes and distances page keeps the distances, years, sunlight times and the 1-metre Sun scale model. They answer different questions.': '按赤道直径比较行星球体。这是可视化比较页；“行星大小与距离”页保留距离、公转周期、阳光传播时间和一米太阳比例模型，回答的是另一类问题。',
        'Which planet is bigger?': '哪颗行星更大？',
        'The phase name, the lit fraction, the age, the distance and the next four principal phases. All of it is calculated in your browser from a published lunar series, not from a server and not from the artistic orbit in the 3D scene.': '这里显示月相名称、受光比例、月龄、距离以及接下来四个主要月相。所有结果都根据已发布的月球序列在浏览器中计算，不依赖服务器，也不是三维场景中的艺术化轨道。',
        'The Moon’s ecliptic longitude, latitude and distance follow Jean Meeus,': '月球的黄经、黄纬和距离采用 Jean Meeus 的',
        'Your browser estimates these values. Calendar tracks the eight planets in 3D. The Moon and Pluto follow illustrative orbits in that view.': '本页数据由浏览器估算。三维行星日历跟踪八大行星的位置，月球和冥王星在三维场景中沿示意轨道运行。',
        'Walk on the Moon': '漫步月球',
        'Moon expedition': '月球探索',
        '3D explorer': '三维探索器',
        'distance table': '距离表',
        'Distances appear here once the in-browser model runs.': '浏览器中的模型运行后会显示距离。',
        'Computing distances from your device’s clock…': '正在根据设备时钟计算距离……',
        'Computing the distance from your device’s clock…': '正在根据设备时钟计算距离……',
        'Computing the phase from your device’s clock…': '正在根据设备时钟计算月相……',
        'Computing elongations from your device’s clock…': '正在根据设备时钟计算距角……',
        'Computing…': '计算中……',
        'Approximate values': '近似值',
        'Sun': '太阳', 'Moon': '月球', 'Mercury': '水星', 'Venus': '金星', 'Earth': '地球',
        'Mars': '火星', 'Jupiter': '木星', 'Saturn': '土星', 'Uranus': '天王星', 'Neptune': '海王星', 'Pluto': '冥王星',
        'New Moon': '新月', 'Waxing Crescent': '蛾眉月（盈）', 'First Quarter': '上弦月',
        'Waxing Gibbous': '盈凸月', 'Full Moon': '满月', 'Waning Gibbous': '亏凸月',
        'Last Quarter': '下弦月', 'Waning Crescent': '残月（亏）',
        'Approaching': '正在接近', 'Receding': '正在远离',
        'Next closest approach': '下次最近接近', 'Nominal error ': '名义误差 ', 'Approximate fit, allow ': '近似拟合，误差约 ',
        '3D view': '三维视图', 'Full distance table': '完整距离表',
        'Faint, dusty': '暗淡、多尘', 'Bright water-ice rings': '明亮的水冰光环',
        'The circles use equatorial diameter and leave out rings.': '圆形按赤道直径绘制，不包含光环。',
        'The circles use that ratio and leave out rings.': '圆形按这一比例绘制，不包含光环。',
        'The rings, which reach about 270,000 km across, are not drawn.': '木星光环直径约 270,000 千米，本图不绘制光环。',
        'Earth is the small disc. Jupiter is 11.21 times wider.': '地球是较小的圆盘；木星宽度约为地球的 11.21 倍。',
        'To see real relative sizes in the explorer, open the': '要在探索器中查看真实相对大小，请打开',
        'The circles are to scale.': '圆形按比例绘制。'
    };

    var EXTRA_ZH = {
        'How far away are the planets right now?': '行星现在距离地球多远？',
        'Jupiter, Saturn, Uranus and Neptune': '木星、土星、天王星和海王星',
        'Moon phase tonight': '今晚月相',
        'Planets visible tonight': '今晚可见的行星',
        'Which planet is bigger?': '哪颗行星更大？',
        'How to explore space online in 3D': '如何在线三维探索太空',
        'Planet sizes and distances compared': '行星大小与距离比较',
        'Embed the 3D solar system on your website': '将三维太阳系嵌入你的网站',
        'How far away they are': '它们距离多远',
        'Uranus and Neptune': '天王星和海王星',
        'How the numbers are computed': '这些数字如何计算',
        'What is the Moon’s phase right now?': '月球现在是什么月相？',
        'How is the lit fraction calculated?': '受光比例如何计算？',
        'What is the age of the Moon?': '月龄是什么？',
        'When is the next full moon?': '下一次满月是什么时候？',
        'Does the picture match the southern hemisphere?': '这幅图适合南半球吗？',
        'How far away is the Moon?': '月球距离多远？',
        'Which planets are visible tonight?': '今晚哪些行星可见？',
        'Does this use my location?': '这里会使用我的位置吗？',
        'When is a planet lost in the Sun’s glare?': '行星什么时候会消失在太阳强光中？',
        'What is elongation?': '什么是距角？',
        'Can I see Uranus or Neptune without a telescope?': '不使用望远镜能看到天王星或海王星吗？',
        'Is this the same as the 3D model?': '这和三维模型相同吗？',
        'Which of these worlds is the largest?': '这些天体中哪一个最大？',
        'What is the difference between a gas giant and an ice giant?': '气态巨行星和冰巨星有什么区别？',
        'How many moons do they have?': '它们有多少颗卫星？',
        'Which has the brightest rings?': '哪颗行星的光环最明亮？',
        'Is Saturn less dense than water?': '土星的密度比水小吗？',
        'Can I see them in 3D?': '能在三维中看到它们吗？',
        'Which planet is the biggest?': '哪颗行星最大？',
        'Which planet is the smallest?': '哪颗行星最小？',
        'How much bigger is Jupiter than Earth?': '木星比地球大多少？',
        'How is this different from the sizes and distances page?': '这和大小与距离页面有什么不同？',
        'Are the circles to scale?': '这些圆形按比例绘制吗？',
        'Why do Earth and Venus look almost the same?': '为什么地球和金星看起来几乎一样？',
        'Sources:': '资料来源：',
        'Method:': '方法：',
        'How far is each planet from Earth right now?': '每颗行星现在距离地球多远？',
        'What is light-time?': '什么是光行时？',
        'What does approaching or receding mean?': '接近或远离是什么意思？',
        'What is the next closest date?': '下次最近日期是什么时候？',
        'Why might these numbers differ from an almanac?': '为什么这些数字可能和年鉴不同？',
        'Can I see the planets in 3D?': '能在三维中看到行星吗？'
    };

    var HEADING_ZH = {
        'Tips': '提示', 'Terms': '术语', 'Performance tips': '性能提示',
        '1. Move around the solar system': '1. 在太阳系中移动',
        '2. Take the guided planet tour': '2. 进行行星导览',
        '3. Switch to real scale': '3. 切换到真实比例',
        '4. Change speed or choose a date': '4. 调整速度或选择日期',
        '5. Leave orbit: first-person expeditions': '5. 离开轨道：第一人称探索',
        '6. Share, save and embed a view': '6. 分享、保存并嵌入视图',
        '7. Try a science experiment': '7. 动手做科学实验',
        'Planet sizes, distances and years': '行星大小、距离与公转周期',
        'Planet data quick reference': '行星数据速查',
        'A solar system scale model: the Sun as a 1-metre ball': '太阳系比例模型：直径一米的太阳球',
        'What stands out': '值得注意的地方',
        'Which planet is the biggest?': '哪颗行星最大？',
        'Which planet is the smallest?': '哪颗行星最小？',
        'Why are solar system models not to scale?': '为什么太阳系模型通常不按比例？',
        'How long does sunlight take to reach each planet?': '阳光到达每颗行星需要多久？',
        'What are perigee and apogee?': '什么是近地点和远地点？',
        'Why does the Moon look larger some nights?': '为什么有些晚上月亮看起来更大？',
        'How long does light from the Moon take to arrive?': '月光到达地球需要多久？',
        'Why does Neptune’s distance barely change?': '为什么海王星的距离几乎不变？',
        'Is Neptune the farthest planet from Earth?': '海王星是距离地球最远的行星吗？',
        'How long does light take to reach us from Neptune?': '海王星的光到达我们需要多久？',
        'Is Pluto a planet?': '冥王星是行星吗？',
        'What is the closest and farthest Pluto gets from Earth?': '冥王星距离地球最近和最远分别是多少？',
        'Why is this distance less precise than Mars?': '为什么这个距离不如火星精确？',
        'What is the closest and farthest Saturn gets?': '土星距离地球最近和最远分别是多少？',
        'Why is the view of Saturn more than an hour old?': '为什么我们看到的土星已经是一个多小时前的样子？',
        'Do the rings change the distance?': '光环会改变距离吗？',
        'What is the closest and farthest the Sun gets?': '太阳距离地球最近和最远分别是多少？',
        'How long does sunlight take to reach Earth?': '阳光到达地球需要多久？',
        'Does the changing distance cause the seasons?': '距离变化会造成四季吗？',
        'How much does the distance to Uranus vary?': '天王星的距离变化有多大？',
        'Can you see Uranus without a telescope?': '不使用望远镜能看到天王星吗？',
        'How long does light from Uranus take to arrive?': '天王星的光到达地球需要多久？',
        'What is the closest and farthest Mercury gets?': '水星距离地球最近和最远分别是多少？',
        'Why does Mercury’s distance change so quickly?': '为什么水星的距离变化这么快？',
        'Is Mercury easiest to see when it is closest?': '水星最近时最容易看到吗？',
        'What is the closest and farthest Mars gets?': '火星距离地球最近和最远分别是多少？',
        'Why is Mars much closer some years than others?': '为什么有些年份火星会近得多？',
        'How long does a signal take to reach Mars?': '信号到达火星需要多久？',
        'What is Jupiter’s closest and farthest distance from Earth?': '木星距离地球最近和最远分别是多少？',
        'Why does Jupiter’s distance change slowly?': '为什么木星的距离变化缓慢？',
        'How old is the light we see from Jupiter?': '我们看到的木星光线有多“老”？',
        'How to explore space online in 3D': '如何在线三维探索太空',
        'Frequently asked questions': '常见问题'
    };
    Object.keys(HEADING_ZH).forEach(function (key) { ZH[key] = HEADING_ZH[key]; });

    var LEAD_ZH = {
        'Centre-to-centre distances from Earth to the Sun, the Moon, the eight planets and Pluto, with light-time and whether the gap is opening or closing. The arithmetic runs on this page. Nothing is fetched from a server.': '这里给出地球到太阳、月球、八大行星和冥王星的中心到中心距离，以及光行时和距离正在增大还是减小。计算在本页完成，不会从服务器获取数据。',
        'The four giants. Jupiter and Saturn are gas giants. Uranus and Neptune are ice giants, smaller and built around heavier ices. The figures below are the ones already used on this site, dated and cited, not a new tally.': '四颗巨行星中，木星和土星是气态巨行星，天王星和海王星是冰巨星，体积较小、内部含有更多重元素冰。下列数字沿用本站已有、注明日期并列出来源的数据，并非重新统计。',
        'The phase name, the lit fraction, the age, the distance and the next four principal phases. All of it is calculated in your browser from a published lunar series, not from a server and not from the artistic orbit in the 3D scene.': '这里显示月相名称、受光比例、月龄、距离以及接下来四个主要月相。所有结果都根据已发布的月球序列在浏览器中计算，不依赖服务器，也不是三维场景中的艺术化轨道。',
        'For this moment, each naked-eye planet is in the evening sky, the morning sky, or lost in the Sun’s glare. The split is the angle between the planet and the Sun, computed in your browser. Choose a city below when you want a rough altitude and dark-sky window. It is not a chart for a telescope.': '在此刻，每颗肉眼可见行星都处在傍晚天空、清晨天空，或太阳强光遮蔽区域。浏览器根据行星与太阳之间的角度进行分类。选择下方城市即可估算行星仰角和观测时段。此页面不适合作为望远镜星图。',
        'You can put this free solar system simulator on a class page, blog post, school LMS or Notion-style page. It is an interactive 3D solar system. Copy the code below; no account or API key is needed.': '你可以把这个免费的太阳系模拟器放到课堂页面、博客、学校 LMS 或类似 Notion 的页面中。它是一个可交互的三维太阳系；复制下面的代码即可，无需账号或 API 密钥。',
        '3D Solar System lets you explore space online, in 3D, straight from your browser: fly around the Sun and all eight planets, see the real scale of the Solar System, and leave orbit to walk on other worlds. This guide shows how to use each part of the Solar System Simulator.': '三维太阳系让你直接在浏览器中在线探索太空：绕着太阳和八大行星飞行，查看太阳系的真实比例，并离开轨道在其他世界上行走。本指南会介绍太阳系模拟器各部分的用法。',
        'The planets differ enormously in size, and the distances between them are far larger than most pictures suggest. The tables below use NASA reference values; the interactive 3D solar system can show the same proportions with its Real sizes, Real distances and True scale settings. For globes drawn next to each other, use the separate planet size comparison. This page keeps the distances, years and the 1-metre Sun model.': '行星大小差异巨大，彼此之间的距离也远超大多数图片的直观印象。下表使用 NASA 参考值；交互式三维太阳系可通过“真实大小”“真实距离”和“真实比例”设置显示相同比例。若要把球体并排比较，请使用独立的行星大小比较页。本页保留距离、公转周期和一米太阳模型。',
        'Centre-to-centre distance from Earth to Jupiter, updated in this browser. Jupiter is far enough that the gap changes slowly, and the light you see left Jupiter half an hour to an hour ago.': '这里显示浏览器更新的地球到木星中心距离。木星很远，因此距离变化缓慢；你看到的光线在半小时到一小时前就已离开木星。',
        'How far Mars is from Earth right now is the centre-to-centre distance below, in kilometres, miles, astronomical units and light travel time. NASA’s extremes are 54.6 million km at the closest and 401.4 million km when Mars is on the far side of the Sun.': '下方以千米、英里、天文单位和光行时显示火星现在到地球的中心距离。NASA 给出的最近距离为 5,460 万千米，火星位于太阳另一侧时最远可达 4.014 亿千米。',
        'Centre-to-centre distance from Earth to Mercury, updated in this browser. Mercury moves faster than any other planet, so the gap changes by millions of kilometres in a few days.': '这里显示浏览器更新的地球到水星中心距离。水星比其他行星运动更快，因此几天内距离就可能变化数百万千米。',
        'How far the Moon is from Earth right now is the centre-to-centre distance below, in kilometres, miles and light-seconds. NASA’s mean perigee is 363,300 km and mean apogee is 405,500 km; over a year the gap runs roughly from 357,000 km to 407,000 km.': '下方以千米、英里和光秒显示月球现在到地球的中心距离。NASA 给出的平均近地点为 363,300 千米、平均远地点为 405,500 千米；一年内距离大约在 357,000 至 407,000 千米之间变化。',
        'Centre-to-centre distance from Earth to Neptune, computed in this browser. Neptune is the outermost planet, and Earth’s orbit barely changes the gap.': '这里显示浏览器计算的地球到海王星中心距离。海王星是最外侧的行星，地球轨道对这一距离的影响很小。',
        'How far Pluto is from Earth right now is the centre-to-centre distance below, computed in this browser. NASA’s range is 4,284.7 million km to 7,528.0 million km. Pluto is a dwarf planet still climbing outward from its 1989 perihelion.': '下方是浏览器计算的冥王星现在到地球的中心距离。NASA 给出的范围为 42.847 亿至 75.280 亿千米。冥王星是矮行星，仍在离开 1989 年近日点、向外运行。',
        'How far Saturn is from Earth right now is the centre-to-centre distance below. NASA’s range is 1,205.5 million km to 1,658.6 million km, and even at the near end the light takes more than an hour.': '下方是土星现在到地球的中心距离。NASA 给出的范围为 12.055 亿至 16.586 亿千米，即使在最近处，光线也需要一个多小时才能到达。',
        'How far the Sun is from the Earth right now is the live centre-to-centre distance below. NASA’s Sun Fact Sheet puts that gap between 147.1 million km at perihelion and 152.1 million km at aphelion, and this page shows the current distance in kilometres, miles, astronomical units and light travel time.': '下方是太阳现在到地球的实时中心距离。NASA 太阳资料表给出的范围是近日点 1.471 亿千米到远日点 1.521 亿千米；本页同时显示当前千米、英里、天文单位和光行时。',
        'Centre-to-centre distance from Earth to Uranus, updated in this browser. Uranus is so far that Earth’s entire orbit shifts the distance by only about a fifth.': '这里显示浏览器更新的地球到天王星中心距离。天王星非常遥远，地球完整绕日一周也只会让这个距离变化约五分之一。',
        'Centre-to-centre distance from Earth to Venus, computed in this browser and kept up to date from your clock. Venus is the planet that comes nearest to Earth.': '这里显示浏览器根据设备时钟计算并持续更新的地球到金星中心距离。金星是最接近地球的行星。'
    };
    Object.keys(LEAD_ZH).forEach(function (key) { ZH[key] = LEAD_ZH[key]; });

    Object.keys(EXTRA_ZH).forEach(function (key) { ZH[key] = EXTRA_ZH[key]; });

    var TITLES = {
        distance: '行星现在距离地球多远？ | 三维太阳系',
        giants: '气态巨行星与冰巨星比较 | 三维太阳系',
        moon: '今晚月相 | 三维太阳系',
        visible: '今晚可见的行星 | 三维太阳系',
        sizes: '行星大小比较 | 三维太阳系',
        'body-distance': '现在距地球多远？ | 三维太阳系',
        embed: '将三维太阳系嵌入你的网站（免费 iframe 代码）',
        guide: '在线三维探索太空：太阳系探索指南',
        scale: '太阳系行星大小与距离比较：比例模型'
    };

    var ATTR_ZH = {
        'Switch interface language': '切换界面语言',
        'Open the 3D explorer': '打开三维探索',
        'Walk on the Moon': '漫步月球',
        'Explore a planet': '探索行星',
        'Planets visible tonight': '今晚可见的行星',
        'Solar System guide': '太阳系探索指南',
        'Search planets, moons and stars': '搜索行星、卫星和恒星',
        'Search Solar System, stars, and constellations': '搜索太阳系天体、恒星和星座',
        'Search matches': '搜索结果',
        'Live preview': '实时预览',
        'Copy iframe code': '复制 iframe 代码',
        'Open preview in a new tab': '在新标签页打开预览',
        'Display, audio, and sky settings': '显示、声音与星空设置',
        'Hide guide': '收起指南',
        'Close': '关闭'
    };

    var PLANET_ZH = {
        Sun: '太阳', Moon: '月球', Mercury: '水星', Venus: '金星', Earth: '地球', Mars: '火星',
        Jupiter: '木星', Saturn: '土星', Uranus: '天王星', Neptune: '海王星', Pluto: '冥王星'
    };

    var RUNTIME_IDS = {
        'sky-clock': 1, 'distance-body': 1, 'visible-list': 1, 'faint-list': 1, 'moon-caption': 1,
        'moon-name': 1, 'moon-facts': 1, 'phase-body': 1, 'giants-now': 1, 'pair-stage': 1,
        'pair-readout': 1, 'dist-km': 1, 'dist-mi': 1, 'dist-au': 1, 'dist-light': 1,
        'dist-motion': 1, 'dist-next': 1, 'venus-range': 1, 'size-a': 1, 'size-b': 1
    };

    var originals = new WeakMap();
    var originalTitle = document.title;

    function isZh() {
        return root.SiteLanguage && root.SiteLanguage.read
            ? root.SiteLanguage.read() === 'zh'
            : document.documentElement.lang === 'zh-CN';
    }

    function t(en, zh) {
        return isZh() ? (zh || ZH[en] || en) : en;
    }

    function normalize(value) {
        return String(value || '').replace(/\s+/g, ' ').trim();
    }

    function staticTranslation(key) {
        if (key === '.') return '。';
        if (key === ',') return '、';
        if (Object.prototype.hasOwnProperty.call(ZH, key)) return ZH[key];
        const unit = key.match(/^([0-9.,]+) (days|years|min|h|mm|cm|m|km|kg|hours)$/);
        if (unit) return unit[1] + ' ' + ({ days:'天',years:'年',min:'分钟',h:'小时',mm:'毫米',cm:'厘米',m:'米',km:'千米',kg:'千克',hours:'小时' })[unit[2]];
        var match = key.match(/^Explore (\w+) in 3D$/);
        if (match && PLANET_ZH[match[1]]) return '探索' + PLANET_ZH[match[1]] + '模型';
        match = key.match(/^View (\w+)’s current position in 3D$/);
        if (match && PLANET_ZH[match[1]]) return '在三维太阳系中查看' + PLANET_ZH[match[1]] + '的当前位置';
        match = key.match(/^How far is (?:the )?(.+) from Earth right now\?$/);
        if (match) return '现在' + (PLANET_ZH[match[1]] || match[1]) + '距离地球多远？';
        match = key.match(/^How far (?:the )?(.+) is from Earth right now\?$/);
        if (match) return '现在' + (PLANET_ZH[match[1]] || match[1]) + '距离地球多远？';
        return null;
    }

    function runtimeNode(node) {
        var element = node && (node.nodeType === 1 ? node : node.parentElement);
        while (element && element !== document.body) {
            if (element.id && RUNTIME_IDS[element.id]) return true;
            element = element.parentElement;
        }
        return false;
    }

    function translateBody(language) {
        var zh = language === 'zh';
        if (!document.body) return;
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        var node;
        while ((node = walker.nextNode())) {
            if ((!node.nodeValue.trim() && !originals.has(node)) || runtimeNode(node)) continue;
            var parent = node.parentElement;
            if (!parent || /^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/i.test(parent.tagName)) continue;
            if (!originals.has(node)) originals.set(node, node.nodeValue);
            var original = originals.get(node);
            var key = normalize(original);
            var translated = zh ? staticTranslation(key) : null;
            if (translated == null) {
                node.nodeValue = original;
                continue;
            }
            var leading = original.match(/^\s*/)[0];
            var trailing = original.match(/\s*$/)[0];
            node.nodeValue = leading + translated + trailing;
        }
        var elements = document.body.querySelectorAll('[title], [aria-label], [placeholder]');
        elements.forEach(function (element) {
            // SiteLanguage owns explicit data-zh-* attributes. Keep the
            // fallback translator from capturing the already-translated value
            // as its English original during a language round trip.
            if (element.id === 'site-lang-toggle' || element.hasAttribute('data-zh-title') || element.hasAttribute('data-zh-label')) return;
            if (runtimeNode(element) && element.tagName !== 'SELECT') return;
            ['title', 'aria-label', 'placeholder'].forEach(function (attribute) {
                if (!element.hasAttribute(attribute)) return;
                var original = element.getAttribute('data-i18n-' + attribute);
                if (!original) {
                    original = element.getAttribute(attribute);
                    element.setAttribute('data-i18n-' + attribute, original);
                }
                element.setAttribute(attribute, zh ? (ATTR_ZH[original] || ZH[original] || original) : original);
            });
        });
        var kind = document.body.getAttribute('data-sky');
        if (!kind) {
            var path = root.location.pathname;
            kind = path.indexOf('embed') >= 0 ? 'embed' : path.indexOf('space-explorer-guide') >= 0 ? 'guide' : 'scale';
        }
        if (zh && kind === 'body-distance') {
            var bodyName = document.body.getAttribute('data-body');
            document.title = '现在' + (PLANET_ZH[bodyName] || bodyName || '天体') + '距离地球多远？ | 三维太阳系';
        } else if (zh && TITLES[kind]) document.title = TITLES[kind];
        else if (!zh) document.title = originalTitle;
    }

    function ensureToggle() {
        var header = document.querySelector('.site-header');
        if (!header || document.getElementById('site-lang-toggle')) return;
        var button = document.createElement('button');
        button.id = 'site-lang-toggle';
        button.type = 'button';
        button.className = 'lang-toggle';
        button.setAttribute('aria-label', 'Switch interface language');
        button.textContent = '中文';
        header.appendChild(button);
    }

    function render(language) {
        translateBody(language);
        root.dispatchEvent(new CustomEvent('aux-language-change', { detail: { language: language } }));
    }

    function boot() {
        ensureToggle();
        if (root.SiteLanguage && root.SiteLanguage.bind) {
            root.SiteLanguage.bind('site-lang-toggle', render);
        } else {
            var button = document.getElementById('site-lang-toggle');
            if (button) button.addEventListener('click', function () {
                render(isZh() ? 'en' : 'zh');
            });
            render(isZh() ? 'zh' : 'en');
        }
    }

    root.AuxI18n = Object.freeze({
        isZh: isZh,
        t: t,
        name: function (name) { return t(name, PLANET_ZH[name] || name); },
        phase: function (name) { return t(name, ZH[name] || name); },
        render: render
    });

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
}(window));
