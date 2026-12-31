const fs = require('fs');
const path = require('path');

const root = __dirname;
const indexPath = path.join(root, 'index.html');
const source = fs.readFileSync(indexPath, 'utf8');
const SITE = 'https://www.3dsolarsystem.net/';

const planets = [
  {
    name: 'Mercury',
    description: '3D view of Mercury: rotate and zoom a free interactive Mercury model in your browser, then learn why this small, cratered world has the shortest year of any planet.',
    intro: 'Mercury is the smallest planet and the closest major planet to the Sun. Its year lasts about 88 Earth days, while its heavily cratered surface records a long history of impacts.',
    detail: 'Use the scene to inspect Mercury in context, then compare its small visual radius and eccentric orbit with the other planets.',
    facts: ['Year: 88 Earth days', 'Distance from the Sun: about 58 million km', 'Surface gravity: 3.7 m/s²'],
    expedition: { href: 'mercury-expedition.html', label: 'Walk on Mercury', text: 'Walk a cratered plain under a black sky and a Sun up to three times wider.' }
  },
  {
    name: 'Venus',
    description: '3D view of Venus: rotate and zoom a free interactive Venus model in your browser, then learn about its dense carbon-dioxide atmosphere and extreme greenhouse effect.',
    intro: 'Venus is similar to Earth in size but radically different at the surface. A dense carbon-dioxide atmosphere and sulfuric-acid clouds help make it the hottest planet.',
    detail: 'Focus the 3D view on Venus, inspect its reference data, and compare its nearly circular orbit with those of neighbouring planets.',
    facts: ['Surface temperature: about 465 °C', 'Surface pressure: about 92 times Earth’s', 'Rotation: 243 Earth days, backwards'],
    expedition: { href: 'venus-expedition.html', label: 'Walk on Venus', text: 'Stand on a volcanic plain at 465 °C beneath a heavy orange sky.' }
  },
  {
    name: 'Earth',
    description: '3D view of Earth: rotate and zoom a free interactive Earth model in your browser, then check basic planetary and orbital reference data.',
    intro: 'Earth is the third planet from the Sun and the only world currently known to support life. Liquid surface water covers most of the planet, and the Moon is its natural satellite.',
    detail: 'Use the 3D view to focus on Earth, select the Moon, and compare their available radius and orbit fields.',
    facts: ['Mean radius: about 6,371 km', 'Year: about 365.25 days', 'Moon: about 384,400 km away'],
    expedition: { href: 'moon.html', label: 'Walk on the Moon', text: 'Walk and jump in lunar gravity with Earth hanging above the horizon.' }
  },
  {
    name: 'Mars',
    description: '3D view of Mars: rotate and zoom a free interactive Mars model in your browser, then learn about the cold, dusty Red Planet.',
    intro: 'Mars is a cold, rocky world with a thin atmosphere dominated by carbon dioxide. Iron minerals in its soil give the planet its familiar red appearance.',
    detail: 'Focus on Mars, then select its small moons Phobos and Deimos to compare the objects represented in the scene.',
    facts: ['Day (sol): about 24 h 40 min', 'Surface gravity: 3.71 m/s², 38% of Earth’s', 'Moons: Phobos and Deimos'],
    expedition: { href: 'mars-expedition.html', label: 'Walk on Mars', text: 'Walk a dusty plain in 38% gravity under a butterscotch sky.' }
  },
  {
    name: 'Jupiter',
    description: '3D view of Jupiter: rotate and zoom a free interactive Jupiter model in your browser, with selected Galilean moons and key facts.',
    intro: 'Jupiter is the largest planet in the Solar System. Its striped atmosphere hosts powerful storms, including the long-lived Great Red Spot.',
    detail: 'Use the 3D view to focus on Jupiter and select its represented moons to compare their sizes and orbital fields.',
    facts: ['Diameter: about 11 times Earth’s', 'Day: about 9 h 56 min', 'Galilean moons: Io, Europa, Ganymede, Callisto'],
    expedition: { href: 'jupiter-expedition.html', label: 'Descend into Jupiter', text: 'Ride a probe down through ammonia clouds to the lightning layer.' }
  },
  {
    name: 'Saturn',
    description: '3D view of Saturn: rotate and zoom a free interactive Saturn model in your browser, with its rings and selected moons.',
    intro: 'Saturn is a gas giant best known for its broad ring system, made mainly of ice particles with smaller amounts of rocky material and dust.',
    detail: 'Focus on Saturn to view its rings in context, then inspect the represented moons and compare their reference data.',
    facts: ['Main rings: about 270,000 km across', 'Day: about 10.7 hours', 'Average density: lower than water'],
    expedition: { href: 'saturn-expedition.html', label: 'Fly through Saturn’s rings', text: 'Cruise the icy ring plane with NASA’s Cassini flying alongside.' }
  },
  {
    name: 'Uranus',
    description: '3D view of Uranus: rotate and zoom a free interactive Uranus model in your browser, then learn why this ice giant spins tipped on its side.',
    intro: 'Uranus is an ice giant with a rotation axis tilted roughly sideways relative to its orbit. Methane in its atmosphere contributes to its blue-green appearance.',
    detail: 'Use the 3D scene to focus on Uranus and compare its distant orbit and selected moons with the inner Solar System.',
    facts: ['Axial tilt: about 97.8° (NASA Planetary Fact Sheet)', 'Year: about 84 Earth years', 'Visited once: Voyager 2, 1986'],
    expedition: { href: 'uranus-expedition.html', label: 'Fly through Uranus’s rings', text: 'Drift between narrow, charcoal-dark rings beside Voyager 2.' }
  },
  {
    name: 'Neptune',
    description: '3D view of Neptune: rotate and zoom a free interactive Neptune model in your browser, then learn about the distant blue ice giant and its strong winds.',
    intro: 'Neptune is the farthest major planet from the Sun. It is a cold ice giant with active weather and some of the fastest winds measured in the Solar System.',
    detail: 'Focus the scene on Neptune, inspect its available reference data, and compare its orbit with the seven other major planets.',
    facts: ['Winds: up to about 2,000 km/h', 'Year: about 165 Earth years (163.7 tropical years)', 'Visited once: Voyager 2, 1989'],
    expedition: { href: 'neptune-expedition.html', label: 'Fly into Neptune’s storms', text: 'Fly the storm layer toward the Great Dark Spot beside Voyager 2.' }
  }
];

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

// Visible "About" article + FAQ for each planet page (also emitted as FAQPage JSON-LD).
// Facts follow the NASA Planetary Fact Sheet and NASA Science planet pages linked as sources.
const articles = {
  Mercury: {
    about: [
      'Mercury is the smallest of the eight planets, only slightly larger than Earth’s Moon, and the closest to the Sun at an average of about 58 million km (0.39 AU). It races around the Sun in 88 Earth days but turns slowly, so one full day–night cycle, sunrise to sunrise, lasts about 176 Earth days.',
      'With almost no atmosphere to hold heat, its surface swings from about 430 °C in daylight to about −180 °C at night. Mercury’s iron core makes up an unusually large share of the planet; as it cooled, the whole planet shrank and its crust wrinkled into long cliffs called lobate scarps. NASA’s MESSENGER spacecraft orbited Mercury from 2011 to 2015 and found evidence of water ice in permanently shadowed craters near the poles.'
    ],
    faq: [
      ['Is Mercury the hottest planet?', 'No. Venus is hotter, at about 465 °C, because its thick carbon-dioxide atmosphere traps heat. Mercury’s days are scorching, but with almost no atmosphere its nights fall to about −180 °C.'],
      ['How long is a day on Mercury?', 'Mercury spins once every 59 Earth days, but because it also moves quickly along its orbit, a full solar day from one sunrise to the next lasts about 176 Earth days — two Mercury years.'],
      ['Does Mercury have any moons?', 'No. Mercury and Venus are the only planets in the Solar System without moons.']
    ]
  },
  Venus: {
    about: [
      'Venus is the second planet from the Sun and almost Earth’s twin in size and mass, but its surface is hostile. Atmospheric pressure at the surface is about 92 times that at sea level on Earth. Its thick carbon-dioxide atmosphere traps heat in a runaway greenhouse effect, keeping the surface near 465 °C — hotter than Mercury, even though Venus is farther from the Sun.',
      'Thick clouds of sulfuric acid hide the ground and reflect most sunlight, which is why Venus is the brightest planet in our night sky. It spins backwards compared with most planets, and very slowly: one rotation takes 243 Earth days, longer than its 225-day year. Soviet Venera landers photographed its basalt plains in the 1970s and 1980s, and NASA’s Magellan orbiter mapped almost the whole surface by radar.'
    ],
    faq: [
      ['Why is Venus hotter than Mercury?', 'Venus’s dense carbon-dioxide atmosphere traps heat in a runaway greenhouse effect, so the whole surface stays near 465 °C day and night. Mercury has almost no atmosphere, so its heat escapes into space.'],
      ['Can you see Venus from Earth?', 'Yes. After the Moon it is the brightest natural object in the night sky, often called the morning star or evening star because it appears near sunrise or sunset.'],
      ['Is a day on Venus longer than a year?', 'Yes. Venus takes 243 Earth days to rotate once but only 225 days to orbit the Sun. Because it spins backwards, the time from one sunrise to the next is about 117 Earth days.']
    ]
  },
  Earth: {
    about: [
      'Earth is the third planet from the Sun, at an average distance of about 150 million km (1 AU), and the only world known to support life. About 71% of its surface is covered by liquid water, and a nitrogen–oxygen atmosphere shields life and keeps temperatures moderate. Earth is the densest planet in the Solar System and the largest of the four rocky planets.',
      'Earth’s axis is tilted about 23.4°, which gives us seasons. Its single natural satellite, the Moon, is about a quarter of Earth’s diameter and orbits at an average of 384,400 km. The Moon’s gravity raises ocean tides and helps keep Earth’s tilt stable over long periods.'
    ],
    faq: [
      ['Why does Earth have seasons?', 'Because Earth’s axis is tilted about 23.4°. As Earth orbits the Sun, each hemisphere takes turns leaning toward the Sun (summer) and away from it (winter). Changes in distance from the Sun are too small to cause seasons.'],
      ['How far away is the Moon?', 'About 384,400 km on average. Light covers that distance in roughly 1.3 seconds.'],
      ['How long does Earth take to orbit the Sun?', 'About 365.25 days. The extra quarter day is why calendars add a leap day every four years.']
    ]
  },
  Mars: {
    about: [
      'Mars is the fourth planet from the Sun, about half Earth’s diameter, orbiting at roughly 228 million km (1.52 AU). Iron oxide in its dust gives it its red colour. Its thin atmosphere is mostly carbon dioxide, with surface pressure under 1% of Earth’s, so liquid water cannot last long on the surface today — yet dry river valleys, lake deposits and water-formed minerals show that water once flowed there.',
      'Mars hosts Olympus Mons, the largest volcano in the Solar System at about 22 km high, and Valles Marineris, a canyon system about 4,000 km long. A Martian day, called a sol, lasts about 24 hours 40 minutes, and a year about 687 Earth days. NASA’s Curiosity and Perseverance rovers continue to explore its surface.'
    ],
    faq: [
      ['Why is Mars red?', 'Its surface dust and rocks are rich in iron oxide — essentially rust — which gives the planet its reddish colour.'],
      ['Could humans breathe on Mars?', 'No. The air is about 95% carbon dioxide and less than 1% as dense as Earth’s, so astronauts would need pressurised suits and their own oxygen.'],
      ['How long is a year on Mars?', 'About 687 Earth days — nearly two Earth years.']
    ]
  },
  Jupiter: {
    about: [
      'Jupiter is the largest planet in the Solar System — more than twice as massive as all the other planets combined and about 11 times Earth’s diameter. It is a gas giant made mostly of hydrogen and helium, with no solid surface. Its colourful stripes are cloud bands stretched by fast rotation: a day on Jupiter lasts under 10 hours, the shortest of any planet.',
      'The Great Red Spot is a storm larger than Earth that has been observed for well over 150 years. Jupiter has 115 IAU-recognized moons as of 2026 (NASA Science), including the four large Galilean moons discovered in 1610: volcanic Io, ice-covered Europa, Ganymede — the largest moon in the Solar System — and Callisto. NASA’s Juno spacecraft has orbited Jupiter since 2016.'
    ],
    faq: [
      ['Can you stand on Jupiter?', 'No. Jupiter has no solid surface; its hydrogen and helium atmosphere simply gets denser and hotter with depth.'],
      ['How big is Jupiter compared with Earth?', 'Jupiter is about 11 times wider than Earth, and more than 1,300 Earths could fit inside it.'],
      ['How many moons does Jupiter have?', '115 IAU-recognized moons as of 2026 (NASA Science). The count changes as new moons are confirmed. The four largest, found by Galileo in 1610, are Io, Europa, Ganymede and Callisto.'],
      ['What is the Great Red Spot?', 'A giant, long-lived storm spinning in Jupiter’s southern hemisphere. It is wider than Earth and has been watched for well over 150 years, although it has been slowly shrinking.']
    ]
  },
  Saturn: {
    about: [
      'Saturn is the sixth planet from the Sun and the second largest, a gas giant about nine times wider than Earth. It is famous for its rings, made mostly of water-ice pieces ranging from tiny grains to boulders several metres across. The main rings span roughly 270,000 km yet are often only tens of metres thick.',
      'Saturn is the least dense planet — on average less dense than water. A day lasts about 10.7 hours and a year about 29.4 Earth years. Saturn has 293 confirmed moons as of August 2026 (NASA Science); the count keeps rising as new small moons are confirmed. The largest, Titan, is bigger than the planet Mercury and has a thick nitrogen atmosphere with lakes of liquid methane. NASA’s Cassini spacecraft studied Saturn from orbit from 2004 to 2017.'
    ],
    faq: [
      ['What are Saturn’s rings made of?', 'Mostly chunks of water ice, from dust-sized grains to boulders several metres across, with small amounts of rock and dust.'],
      ['Would Saturn float in water?', 'In principle, yes: its average density is lower than water’s. Of course, there is no ocean anywhere near big enough to try it.'],
      ['How many moons does Saturn have?', '293 confirmed moons as of August 2026 (NASA Science). The count keeps rising as new small moons are confirmed. Titan is by far the largest.']
    ]
  },
  Uranus: {
    about: [
      'Uranus is the seventh planet from the Sun, an ice giant about four times wider than Earth. Its axis is tilted about 97.8° (NASA Planetary Fact Sheet), so it rolls around the Sun on its side; over its 84-year orbit, each pole gets around 42 years of continuous sunlight followed by 42 years of darkness. Methane in its upper atmosphere absorbs red light, giving Uranus its pale blue-green colour.',
      'Beneath the clouds, much of the planet is thought to be a hot, dense fluid of water, methane and ammonia ices. Uranus has 13 known rings — narrow and dark — and more than two dozen moons named after characters from Shakespeare and Alexander Pope, such as Titania, Oberon and Miranda. It was the first planet discovered with a telescope, by William Herschel in 1781, and Voyager 2 is the only spacecraft to have visited, flying past in January 1986.'
    ],
    faq: [
      ['Why is Uranus tilted on its side?', 'Scientists think one or more giant collisions early in the Solar System’s history knocked it over, though the exact cause is still debated.'],
      ['Why is Uranus blue-green?', 'Methane gas in its upper atmosphere absorbs red light and reflects blue and green light back into space.'],
      ['How long is a year on Uranus?', 'About 84 Earth years.']
    ]
  },
  Neptune: {
    about: [
      'Neptune is the eighth and farthest planet from the Sun, about 4.5 billion km away (30 AU), where sunlight is roughly 900 times fainter than on Earth. It is an ice giant slightly smaller than Uranus but more massive, and it has the fastest winds measured on any planet — up to about 2,000 km/h.',
      'Neptune takes about 165 Earth years (163.7 tropical years on the NASA Planetary Fact Sheet) to orbit the Sun, so it completed its first full orbit since discovery only in 2011. It was the first planet found by mathematical prediction rather than by searching the sky. Its largest moon, Triton, orbits backwards and has nitrogen geysers; it was probably captured from the Kuiper Belt. Voyager 2 flew past in August 1989 and photographed the Great Dark Spot, a storm about as wide as Earth.'
    ],
    faq: [
      ['How was Neptune discovered?', 'Astronomers noticed that Uranus was being tugged off its predicted path. Urbain Le Verrier calculated where an unseen planet should be, and Johann Galle found Neptune close to that position in 1846.'],
      ['Why is Neptune so windy?', 'It is not fully understood. Neptune radiates more heat than it receives from the Sun, and with no solid surface to create friction, its winds can reach about 2,000 km/h.'],
      ['How long is a year on Neptune?', 'About 165 Earth years (163.7 tropical years on the NASA Planetary Fact Sheet).']
    ]
  }
};

// Keep the localized guide with its English source. Only the current planet's
// text is shipped to the browser, and switching languages preserves open FAQs.
const guideZh = {
  Mercury: {
    name: '水星',
    intro: '水星是八大行星中最小、离太阳最近的一颗。它几乎没有大气，地表布满撞击坑。',
    facts: ['公转一周：约 88 个地球日', '距太阳：约 5,800 万千米', '表面重力加速度：3.7 米/秒²'],
    detail: '旋转视角，对比水星和其他行星的大小与轨道形状。',
    expedition: ['漫步水星', '在黑色天幕下走过撞击坑平原，仰望比地球上大得多的太阳。'],
    about: [
      '水星只比月球稍大，距太阳平均约 5,800 万千米（0.39 天文单位）。它绕太阳一周只要约 88 个地球日，自转却很慢。从一次日出到下一次日出要等约 176 个地球日。',
      '由于几乎没有大气保温，水星白天可达 430°C，夜间可降至零下 180°C。它有一个很大的铁核，冷却收缩让地壳挤出绵延的陡崖。2011 至 2015 年，NASA 的“信使号”在轨道上研究水星，在极地永久阴影坑中找到了水冰存在的证据。'
    ],
    faq: [
      ['水星是最热的行星吗？', '不是。金星浓厚的二氧化碳大气能留住热量，地表约 465°C。水星白天虽然很热，夜晚却能降到零下 180°C。'],
      ['水星上的一天有多长？', '水星自转一周约需 59 个地球日。由于公转也很快，两次日出相隔约 176 个地球日，相当于两个水星年。'],
      ['水星有卫星吗？', '没有。八大行星中只有水星和金星没有天然卫星。']
    ]
  },
  Venus: {
    name: '金星',
    intro: '金星与地球大小相近，地表环境却截然不同。浓厚的二氧化碳大气让它成为最热的行星，硫酸云遮住了地表。',
    facts: ['地表温度：约 465°C', '地表气压：约为地球海平面的 92 倍', '自转一周：约 243 个地球日，方向与多数行星相反'],
    detail: '对比金星与相邻行星的轨道，看看它的轨道有多接近圆形。',
    expedition: ['漫步金星', '在厚重的橙色天空下，走上约 465°C 的火山平原。'],
    about: [
      '金星是离太阳第二近的行星，大小和质量都接近地球。它的地表气压约为地球海平面的 92 倍。浓厚的二氧化碳大气造成强烈的温室效应，地表温度约为 465°C，比离太阳更近的水星还热。',
      '硫酸云反射了大部分阳光，让金星成为夜空中最亮的行星。它缓慢地反向自转，自转一周约 243 个地球日，比公转一周的 225 个地球日还长。苏联的“金星号”着陆器拍到了玄武岩平原，NASA 的“麦哲伦号”则用雷达测绘了几乎整个地表。'
    ],
    faq: [
      ['金星为什么比水星热？', '浓厚的二氧化碳大气留住热量，让金星昼夜都维持在约 465°C。水星几乎没有大气，热量更容易散失。'],
      ['从地球上能看到金星吗？', '可以。金星在夜空中的亮度仅次于月球，常在日出前或日落后出现，也被称为启明星或长庚星。'],
      ['金星的一天比一年还长吗？', '如果说的是自转周期，是的：自转约 243 个地球日，公转约 225 个地球日。但由于反向自转，从一次日出到下一次日出只需约 117 个地球日。']
    ]
  },
  Earth: {
    name: '地球',
    intro: '地球是离太阳第三近的行星，也是目前唯一已知有生命的世界。液态水覆盖了大部分地表，月球是它的天然卫星。',
    facts: ['平均半径：约 6,371 千米', '公转一周：约 365.25 天', '地月平均距离：约 384,400 千米'],
    detail: '依次点选地球和月球，比较它们的半径和轨道数据。',
    expedition: ['漫步月球', '在月球重力下行走、跳跃，看地球悬在地平线上方。'],
    about: [
      '地球与太阳的平均距离约为 1.5 亿千米（1 天文单位）。约 71% 的地表被液态水覆盖，以氮和氧为主的大气保护生命、调节温度。地球是太阳系密度最高的行星，也是四颗岩石行星中最大的一颗。',
      '地轴倾角约 23.4°，使地球有了四季。月球直径约为地球的四分之一，平均距离约 384,400 千米。月球的引力会引起潮汐，也有助于地轴倾角长期保持稳定。'
    ],
    faq: [
      ['地球为什么有四季？', '地轴倾斜约 23.4°。地球公转时，南北半球轮流朝向和背离太阳，形成夏季和冬季。四季并不是地球与太阳距离变化造成的。'],
      ['月球离地球有多远？', '平均约 384,400 千米。光走过这段距离大约需要 1.28 秒。'],
      ['地球绕太阳一周要多久？', '约 365.25 天。多出的约四分之一天，是日历通常每四年增加一个闰日的原因。']
    ]
  },
  Mars: {
    name: '火星',
    intro: '火星是一颗寒冷的岩石行星，稀薄的大气以二氧化碳为主。尘土中的氧化铁使它呈现红色。',
    facts: ['一个火星日：约 24 小时 40 分', '表面重力加速度：3.71 米/秒²，约为地球的 38%', '卫星：火卫一和火卫二'],
    detail: '聚焦火星，再选择火卫一和火卫二，比较这两颗小卫星。',
    expedition: ['漫步火星', '在焦糖色的天空下，以地球约 38% 的重力走过尘土平原。'],
    about: [
      '火星是离太阳第四近的行星，直径约为地球的一半，距太阳约 2.28 亿千米。它的地表气压不到地球的 1%，液态水很难长期留在地表。但干涸的河谷、湖泊沉积物和水成矿物表明，这里曾有流水。',
      '火星上有高约 22 千米的奥林匹斯山和长约 4,000 千米的水手谷。一个火星日约为 24 小时 40 分，一年约为 687 个地球日。NASA 的“好奇号”和“毅力号”火星车都曾在地表开展科学探测。'
    ],
    faq: [
      ['火星为什么是红色的？', '火星表面的岩石和尘土富含氧化铁，也就是常说的铁锈，因此呈现红色。'],
      ['人在火星上能直接呼吸吗？', '不能。火星大气很稀薄，约 95% 是二氧化碳。宇航员需要加压航天服和自己的氧气供应。'],
      ['火星的一年有多长？', '约 687 个地球日，接近两个地球年。']
    ]
  },
  Jupiter: {
    name: '木星',
    intro: '木星是太阳系最大的行星。它的条纹状大气里有强烈风暴，其中就有持续了很久的大红斑。',
    facts: ['直径：约为地球的 11 倍', '自转一周：约 9 小时 56 分', '伽利略卫星：木卫一、木卫二、木卫三、木卫四'],
    detail: '选择木星和它的卫星，看看它们的大小和轨道有什么不同。',
    expedition: ['潜入木星云层', '乘探测器穿过氨云，下降到闪电频发的云层。'],
    about: [
      '木星的质量超过其余七颗行星质量总和的两倍，直径约为地球的 11 倍。它主要由氢和氦组成，没有可供站立的固体表面。快速自转帮助形成了彩色云带。木星自转一周不到 10 小时，是八大行星中最快的。',
      '大红斑是一场比地球还宽的风暴，人类已持续观测它超过 150 年。NASA 2026 年的资料列出 115 颗获国际天文学联合会认可的木星卫星。伽利略在 1610 年发现了其中最大的四颗：火山活跃的木卫一、冰封的木卫二、太阳系最大的卫星木卫三，以及木卫四。'
    ],
    faq: [
      ['能站在木星上吗？', '不能。木星没有可供站立的固体表面，越往深处，氢和氦越密集，温度也越高。'],
      ['木星比地球大多少？', '木星直径约为地球的 11 倍，体积相当于 1,300 多个地球。'],
      ['木星有多少颗卫星？', '据 NASA 2026 年的资料，国际天文学联合会已认可 115 颗。随着新卫星得到确认，数字还会变化。'],
      ['大红斑是什么？', '木星南半球的一场巨型旋转风暴。它比地球还宽，人类已观测它超过 150 年，近年它正缓慢缩小。']
    ]
  },
  Saturn: {
    name: '土星',
    intro: '土星是以宽阔光环闻名的气态巨行星。光环主要由水冰颗粒构成，还混有少量岩石和尘埃。',
    facts: ['主环直径：约 27 万千米', '自转一周：约 10.7 小时', '平均密度：低于水'],
    detail: '从不同角度观察土星环，再点选卫星比较它们的数据。',
    expedition: ['穿越土星光环', '与 NASA 的“卡西尼号”一起，在冰粒组成的环面巡航。'],
    about: [
      '土星是离太阳第六近、体积第二大的行星，直径约为地球的九倍。它的光环主要由水冰组成，小到尘粒，大到几米宽的冰块。主环横跨约 27 万千米，许多地方却只有几十米厚。',
      '土星的平均密度比水还低。它自转一周约需 10.7 小时，公转一周约需 29.4 个地球年。据 NASA 资料，截至 2026 年 8 月已确认 293 颗土星卫星。最大的土卫六比水星还大，拥有浓厚的氮气大气和液态甲烷湖。2004 至 2017 年，“卡西尼号”在轨道上研究了土星。'
    ],
    faq: [
      ['土星环由什么组成？', '主要是水冰，小到尘粒，大到几米宽的冰块，另有少量岩石和尘埃。'],
      ['土星能浮在水上吗？', '从平均密度来看可以，因为土星平均密度比水低。当然，并没有大到能做这个实验的海洋。'],
      ['土星有多少颗卫星？', '据 NASA 资料，截至 2026 年 8 月已确认 293 颗，其中土卫六最大。新卫星得到确认后数字还会变化。']
    ]
  },
  Uranus: {
    name: '天王星',
    intro: '天王星是一颗几乎侧着自转的冰巨行星。大气中的甲烷让它呈现出淡淡的蓝绿色。',
    facts: ['自转轴倾角：约 97.8°', '公转一周：约 84 个地球年', '唯一飞掠探测器：旅行者 2 号（1986 年）'],
    detail: '观察天王星倾斜的光环，比较它与内太阳系行星的轨道。',
    expedition: ['飞越天王星暗环', '与“旅行者 2 号”一起，穿行于狭窄而暗淡的光环之间。'],
    about: [
      '天王星是离太阳第七近的行星，直径约为地球的四倍。它的自转轴倾角约 97.8°，几乎是侧着绕太阳公转。每个极点大约有 42 年的白昼，之后又有约 42 年的黑夜。上层大气中的甲烷吸收红光，让它呈现蓝绿色。',
      '云层下方可能有由水、甲烷和氨等组成的高温高密度流体。天王星有 13 条已知光环，还有许多以文学作品角色命名的卫星。1781 年，赫歇尔用望远镜发现了天王星。1986 年 1 月，“旅行者 2 号”飞掠这里，至今仍是唯一造访过天王星的探测器。'
    ],
    faq: [
      ['天王星为什么侧着转？', '一种解释是，太阳系早期的一次或多次巨大撞击改变了它的自转轴方向。确切原因仍在研究中。'],
      ['天王星为什么呈蓝绿色？', '上层大气中的甲烷吸收红光，返回太空的光里蓝光和绿光占比更高。'],
      ['天王星的一年有多长？', '约 84 个地球年。']
    ]
  },
  Neptune: {
    name: '海王星',
    intro: '海王星是离太阳最远的行星。这颗寒冷的冰巨行星大气活动剧烈，拥有太阳系中数一数二的强风。',
    facts: ['风速：最高约每小时 2,000 千米', '公转一周：约 165 个地球年', '唯一飞掠探测器：旅行者 2 号（1989 年）'],
    detail: '查看海王星的数据，将它的轨道与另外七颗行星作比较。',
    expedition: ['飞入海王星风暴', '与“旅行者 2 号”一起飞过风暴云层，靠近大暗斑。'],
    about: [
      '海王星是第八颗行星，距太阳约 45 亿千米（30 天文单位），接收到的阳光强度只有地球附近的约九百分之一。它比天王星略小，质量却更大。大气中的风速可达每小时约 2,000 千米。',
      '海王星绕太阳一周约需 165 个地球年，直到 2011 年才完成被发现以来的第一次公转。它是第一颗通过数学预测找到的行星。最大的卫星海卫一反向公转，表面有氮气喷泉，可能来自柯伊伯带。“旅行者 2 号”在 1989 年 8 月飞掠时拍到了大暗斑。'
    ],
    faq: [
      ['人类是怎样发现海王星的？', '天文学家注意到天王星偏离了预测轨道。勒维耶推算出一颗未知行星可能的位置，伽勒于 1846 年在附近找到了海王星。'],
      ['海王星的风为什么这么强？', '科学家还没有完整答案。海王星向外辐射的能量比从太阳得到的更多，且没有固体表面来阻挡气流。风速可达每小时约 2,000 千米。'],
      ['海王星的一年有多长？', '公转一周约需 165 个地球年。NASA 行星资料表中列出的回归周期约为 163.7 个地球年。']
    ]
  }
};

function sourceHtml(planet) {
  const links = [
    [`https://science.nasa.gov/${planet.name.toLowerCase()}/`, `NASA Science — ${planet.name}`]
  ];
  if (planet.name === 'Jupiter') links.push(['https://science.nasa.gov/jupiter/jupiter-moons/', 'NASA Science — Jupiter moons']);
  if (planet.name === 'Saturn') links.push(['https://science.nasa.gov/saturn/moons/', 'NASA Science — Saturn moons']);
  if (planet.name === 'Uranus') links.push(['https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html', 'NASA Uranus Fact Sheet']);
  links.push(['https://nssdc.gsfc.nasa.gov/planetary/factsheet/', 'NASA Planetary Fact Sheet']);
  links.push(['https://ssd.jpl.nasa.gov/sats/phys_par/', 'JPL satellite radii'], ['https://ssd.jpl.nasa.gov/sats/elem/', 'JPL satellite orbits']);
  return links.map(([href, label]) => `<a href="${href}" rel="noopener" target="_blank">${label}</a>`).join(' · ');
}

const homeAnchors = {
  Mercury: 'solar system simulator',
  Venus: 'interactive solar system',
  Earth: 'interactive 3D solar system',
  Mars: '3D solar system',
  Jupiter: 'free solar system simulator',
  Saturn: 'interactive solar system model',
  Uranus: '3D solar system simulator',
  Neptune: 'full 3D solar system'
};

function buildArticle(planet) {
  const data = articles[planet.name];
  const zh = guideZh[planet.name];
  if (zh.about.length !== data.about.length || zh.faq.length !== data.faq.length || zh.facts.length !== planet.facts.length) {
    throw new Error(`Incomplete bilingual guide: ${planet.name}`);
  }
  const homeAnchor = homeAnchors[planet.name] || 'solar system simulator';
  return `<!-- PLANET-ARTICLE:START -->
        <section class="planet-article" aria-label="About ${planet.name} and FAQ" data-zh-label="${zh.name}介绍与常见问题">
            <details class="panel-accordion">
                <summary class="panel-accordion-summary"><span id="about-title" data-zh="了解${zh.name}">About ${planet.name}</span><span class="accordion-caret" aria-hidden="true">▾</span></summary>
                <div class="panel-accordion-body">
${data.about.map((p, i) => `                    <p data-zh="${escapeHtml(zh.about[i])}">${escapeHtml(p)}</p>`).join('\n')}
                    <p><span data-zh="打开">Open the</span> <a href="./" data-zh="三维太阳系">${homeAnchor}</a> <span data-zh="，对比${zh.name}和其他行星。">to see ${planet.name} beside the other planets.</span></p>
                </div>
            </details>
            <details class="panel-accordion">
                <summary class="panel-accordion-summary"><span data-zh="${zh.name}常见问题（${data.faq.length}）">${planet.name}: frequently asked questions (${data.faq.length})</span><span class="accordion-caret" aria-hidden="true">▾</span></summary>
                <div class="panel-accordion-body faq-list">
${data.faq.map(([q, a], i) => `                    <details class="faq-item"><summary><h3 data-zh="${escapeHtml(zh.faq[i][0])}">${escapeHtml(q)}</h3></summary><p data-zh="${escapeHtml(zh.faq[i][1])}">${escapeHtml(a)}</p></details>`).join('\n')}
                </div>
            </details>
            <p class="planet-sources"><span data-zh="资料来源：">Sources:</span> ${sourceHtml(planet)}.</p>
        </section>
        <!-- PLANET-ARTICLE:END -->`;
}

function jsonLdScript(id, data) {
  return `<script id="${id}" type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n    </script>`;
}

function replaceMeta(html, attribute, key, value) {
  const expression = new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*">`, 'i');
  if (!expression.test(html)) throw new Error(`Missing ${attribute} metadata: ${key}`);
  return html.replace(expression, `<meta ${attribute}="${key}" content="${escapeHtml(value)}">`);
}

function buildStructuredData(planet, url, image) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${planet.name} — Interactive 3D Planet View`,
    description: planet.description,
    url,
    image,
    isPartOf: {
      '@type': 'WebApplication',
      name: '3D Solar System',
      url: SITE
    },
    about: {
      '@type': 'Thing',
      name: planet.name
    },
    relatedLink: `${SITE}${planet.expedition.href}`
  };
}

function buildPlanetPage(planet) {
  const zh = guideZh[planet.name];
  const slug = planet.name.toLowerCase();
  const canonical = `${SITE}${slug}.html`;
  const image = `${SITE}og/${slug}.jpg`;
  const imageAlt = `${planet.name} in the 3D Solar System`;
  const title = `${planet.name} 3D View: Rotate an Interactive 3D Model & Facts`;
  let html = source.replace(/(<link rel="alternate" hreflang="[^"]+" href="[^"]+\/)(">)/g, (_,dir,end)=>dir+slug+'.html'+end);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  html = replaceMeta(html, 'name', 'description', planet.description);
  html = replaceMeta(html, 'property', 'og:title', title);
  html = replaceMeta(html, 'property', 'og:description', planet.description);
  html = replaceMeta(html, 'property', 'og:url', canonical);
  html = replaceMeta(html, 'property', 'og:image', image);
  html = replaceMeta(html, 'property', 'og:image:alt', imageAlt);
  html = replaceMeta(html, 'name', 'twitter:title', title);
  html = replaceMeta(html, 'name', 'twitter:description', planet.description);
  html = replaceMeta(html, 'name', 'twitter:image', image);
  html = replaceMeta(html, 'name', 'twitter:image:alt', imageAlt);
  html = html.replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${canonical}">`);
  html = html.replace(
    /<script id="app-structured-data" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="app-structured-data" type="application/ld+json">\n${JSON.stringify(buildStructuredData(planet, canonical, image), null, 2)}\n    </script>`
  );
  html = html.replace(
    '<body data-page-kind="home">',
    `<body data-page-kind="planet" data-page-planet="${planet.name}">`
  );
  // The compact launch bar is reserved for home. Planet pages keep
  // their existing article and activity links.
  html = html.replace(/^[ \t]*<a id="sandbox-quick"[^\n]*<\/a>\r?\n/m, '');
  html = html.replace(
    '</head>',
    `    <script>window.INITIAL_PLANET = ${JSON.stringify(planet.name)};</script>\n</head>`
  );

  const visibleContent = `<!-- PAGE-CONTENT:START -->
        <section class="experience-copy">
            <p class="eyebrow" data-zh="行星互动视角">Interactive planet view</p>
            <h1 data-zh="探索${zh.name}">Explore ${planet.name} in 3D</h1>
            <p data-zh="${escapeHtml(zh.intro)}">${escapeHtml(planet.intro)}</p>
            <ul class="planet-facts">
${planet.facts.map((fact, i) => `                <li data-zh="${escapeHtml(zh.facts[i])}">${escapeHtml(fact)}</li>`).join('\n')}
            </ul>
            <p data-zh="${escapeHtml(zh.detail)}">${escapeHtml(planet.detail)}</p>
            <p class="model-note" data-zh="默认压缩比例与时间。打开行星日历可查看指定日期的位置。">Scale and time are compressed by default. Open Calendar for planet positions by date.</p>
        </section>
        <!-- PAGE-CONTENT:END -->`;

  html = html.replace(/<!-- PAGE-CONTENT:START -->[\s\S]*?<!-- PAGE-CONTENT:END -->/, visibleContent);
  html = html.replace(/<!-- PLANET-ARTICLE:START -->[\s\S]*?<!-- PLANET-ARTICLE:END -->/, buildArticle(planet));
  const faqData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: articles[planet.name].faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))
  };
  const breadcrumbData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '3D Solar System', item: SITE },
      { '@type': 'ListItem', position: 2, name: planet.name, item: canonical }
    ]
  };
  html = html.replace(
    /<script id="faq-structured-data" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `${jsonLdScript('faq-structured-data', faqData)}\n    ${jsonLdScript('breadcrumb-structured-data', breadcrumbData)}`
  );

  // Feature this planet's own expedition as a large card, and drop its tile from the grid.
  const { href, label, text } = planet.expedition;
  const tile = new RegExp(`\\s*<a class="expedition-tile" href="${href.replace('.', '\\.')}">[^\\n]*</a>`);
  if (!tile.test(html)) throw new Error(`Missing expedition tile for ${href}`);
  html = html.replace(tile, '');
  const featured = `<a class="expedition-entry" href="${href}"><span class="eyebrow" data-zh="第一人称探索">${planet.name === 'Earth' ? 'Moon' : planet.name} expedition</span><strong><span data-zh="${escapeHtml(zh.expedition[0])}">${label}</span> <span aria-hidden="true">↗</span></strong><span data-zh="${escapeHtml(zh.expedition[1])}">${escapeHtml(text)}</span></a>\n        <!-- EXPEDITIONS:START -->`;
  html = html.replace('<!-- EXPEDITIONS:START -->', featured);
  html = html.replace('data-zh="第一人称探索">First-person expeditions</h2>', 'data-zh="更多第一人称探索">More first-person expeditions</h2>');

  html = html.replace(
    new RegExp(`<a href="${slug}\\.html" data-focus="${planet.name}">`, 'i'),
    `<a href="${slug}.html" data-focus="${planet.name}" aria-current="page">`
  );

  return html;
}

// Let the validator render the same templates without overwriting stale output.
module.exports = { planets, buildPlanetPage };
if (require.main === module) {
  for (const planet of planets) {
    const file = planet.name.toLowerCase() + '.html';
    fs.writeFileSync(path.join(root, file), buildPlanetPage(planet), 'utf8');
    console.log(`Generated ${file}`);
  }
  console.log(`Generated ${planets.length} visible, page-specific planet pages.`);
}
