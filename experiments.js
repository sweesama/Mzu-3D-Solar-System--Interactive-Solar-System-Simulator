(() => {
    'use strict';
    const lab = window.ExperimentModels;
    const bodies = lab.bodies;
    const byId = id => document.getElementById(id);
    const ctx = byId('view').getContext('2d');
    const tabs = Array.from(document.querySelectorAll('nav a'));
    const tabLabels = new Map(tabs.map(tab => [tab, {
        en: tab.textContent.trim(),
        zh: tab.getAttribute('data-zh') || tab.textContent.trim()
    }]));
    const massClassroomCopy = {
        en: 'Classroom: adjust solar mass and orbit speed together ↗',
        zh: '课堂：同时调节太阳质量与轨道速度 ↗',
        pt: 'Aula: ajuste a massa solar e a velocidade orbital juntas ↗',
        es: 'Clase: ajusta la masa solar y la velocidad orbital juntas ↗',
        fr: 'Classe : ajustez ensemble la masse solaire et la vitesse orbitale ↗',
        vi: 'Lớp học: điều chỉnh khối lượng Mặt Trời và vận tốc quỹ đạo cùng nhau ↗'
    };
    const gold = '#ffcd63', blue = '#8acaff', white = '#e8eef9';
    const originalTitle = document.title;
    const labels = {
        jump: [
            ['How high could you jump?', '在另一颗星球上能跳多高？'],
            ['Take off at the same speed on both worlds. Weaker gravity means a higher jump and more time in the air.', '在两颗星球上以同样的速度起跳。重力越小，跳得越高，滞空时间也越久。'],
            ['At constant gravity g, launch speed v gives height v²/(2g) and flight time 2v/g. Air resistance is ignored. The height scale is shared. The astronauts are icons.', '假设重力加速度 g 恒定，起跳速度为 v，最高点为 v²/(2g)，滞空时间为 2v/g。忽略空气阻力。两边高度刻度相同，宇航员为示意图标。']
        ],
        light: [
            ['When would sunlight arrive?', '阳光要多久才能到达？'],
            ['Follow a pulse from the Sun to a planet’s orbit. Try 1× to let the clock run in real seconds.', '跟随一束光，从太阳飞向行星轨道。选择 1 倍速，可以按真实时间观察。'],
            ['Light travels through a vacuum at 299,792.458 km/s. Time equals the orbital semi-major axis divided by this speed. The actual distance changes along an orbit. Body sizes are enlarged.', '真空中的光速为每秒 299,792.458 千米。用轨道半长轴除以光速估算时间。实际距离随轨道位置变化。图中天体已放大。']
        ],
        mass: [
            ['What if the Sun changed mass?', '如果太阳质量突然改变呢？'],
            ['Earth starts on a circular orbit. Its initial speed stays the same. Reduce the Sun to half its mass and the orbit opens into an escape path.', '让地球从圆轨道出发，保持初速度不变。把太阳质量减至原来的一半，地球就能沿开放轨道逃逸。'],
            ['An ideal two-body model fixes the Sun and ignores other planets. The dotted circle marks the original orbit. The path shows one new orbit or two Earth years, whichever comes first. The view rescales to fit.', '理想双体模型固定太阳，忽略其他行星。虚线圆表示原始轨道。新轨迹最多显示一个公转周期或两个地球年，以较短者为准。图幅随轨迹缩放。']
        ],
        eclipse: [
            ['Whose shadow falls where?', '谁的影子落在了谁身上？'],
            ['Move the Moon, then change the viewing angle. The inset shows the Sun from the marked point on Earth during a solar eclipse or on the Moon during a lunar eclipse.', '日食时月影落在地球上，月食时月球进入地影。移动月球，再调节观察角度。左上小窗显示从地球或月球上标记的位置看见的太阳。'],
            ['The dark inner cone is the umbra. The lighter region is the penumbra. The diagram uses enlarged disks and simplified cross-sections. It does not model antumbra, annular or hybrid eclipses, and cannot predict eclipse dates.', '深色内锥是本影，浅色外层是半影。图中放大天体并简化了阴影截面，没有模拟反本影、日环食或混合食，也无法预报日月食。']
        ],
        seasons: [
            ['Why does daylight change?', '白昼为什么有长有短？'],
            ['Watch the selected latitude as Earth travels around the Sun. Set the tilt to zero, then compare the two hemispheres.', '让地球绕太阳公转，观察选定纬度的日照时长。把地轴倾角调为零，再比较南北半球。'],
            ['A circular year starts at the March equinox. Solar declination is asin(sin(tilt) × sin(longitude)). The diagram projects the tilt toward the Sun. Daylight assumes a flat horizon with no refraction.', '简化为圆轨道，从三月春分点开始。太阳赤纬等于地轴倾角正弦与太阳黄经正弦之积的反正弦。图中显示地轴向太阳方向的投影。假设地平线平坦，忽略大气折射。']
        ],
        volume: [
            ['How much bigger by volume?', '体积相差多少倍？'],
            ['Compare the disks at the same scale. Double a planet’s diameter and its volume grows eightfold.', '图中两颗星球按相同比例显示。直径增加到两倍，体积就会变成八倍。'],
            ['Using mean radii, the volume ratio is (R₁/R₂)³. This compares equal volumes of material. Whole spheres would leave gaps. Rings are excluded.', '用平均半径计算体积比 (R₁/R₂)³。这里比较等体积的物质，直接堆放球体会留下空隙。行星环不计入体积。']
        ]
    };
    const defaults = {
        jump: { world: 'Moon', height: .5 },
        light: { world: 'Earth', rate: 60 },
        mass: { mass: 1.6 },
        eclipse: { kind: 'solar', offset: 0, angle: 0 },
        seasons: { tilt: 23.44, latitude: 40, angle: 90 },
        volume: { first: 'Jupiter', second: 'Earth' }
    };
    let key, state, language = 'en', playing = false, time = 0, last = 0, frameId, path, pathScale;
    const zhName = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercúrio', Venus: 'Vênus', Earth: 'Terra', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Netuno' };
    const esName = { Sun: 'Sol', Moon: 'Luna', Mercury: 'Mercurio', Venus: 'Venus', Earth: 'Tierra', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Neptuno' };
    const tr = (en, cn) => {
        if (language === 'zh') return cn;
        if (typeof SiteLanguage?.t === 'function') return SiteLanguage.t(en, language);
        return en;
    };
    const name = id => language === 'zh' ? bodies[id][3]
        : language === 'pt' ? zhName[id] || id
        : language === 'es' ? esName[id] || id : tr(id,id);
    const values = Object.keys(bodies);
    const fixed = (value, n = 2) => Number(value.toFixed(n)).toString();
    const ratio = value => Number(value.toPrecision(4)).toLocaleString(language === 'zh' ? 'zh-CN' : language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : SiteLanguage.tag(), { maximumSignificantDigits: 4 }) + '×';
    function clock(seconds) {
        const s = Math.round(seconds);
        return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':');
    }
    function metric(label1, v1, label2, v2) {
        const pairs = [[label1, v1],[label2, v2]];
        byId('readout').replaceChildren(...pairs.map(([label, value]) => {
            const node = document.createElement('div');
            const title = document.createElement('span'), number = document.createElement('strong');
            title.textContent = label;
            number.textContent = value;
            node.append(title, number);
            return node;
        }));
    }

    const fieldTrips = {
        Moon: ["moon.html","Walk on the Moon","漫步月球","Caminhar na Lua","Caminar por la Luna","Đi bộ trên Mặt Trăng","Marcher sur la Lune"],
        Earth: ["earth.html","Explore Earth in 3D","三维地球","Explorar a Terra em 3D","Explorar la Tierra en 3D","Khám phá Trái Đất 3D","Explorer la Terre en 3D"],
        Mars: ["mars-expedition.html","Walk on Mars","漫步火星","Caminhar em Marte","Caminar por Marte","Đi bộ trên Sao Hỏa","Marcher sur Mars"],
        Venus: ["venus-expedition.html","Walk on Venus","漫步金星","Caminhar em Vênus","Caminar por Venus","Đi bộ trên Sao Kim","Marcher sur Vénus"],
        Mercury: ["mercury-expedition.html","Walk across Mercury","漫步水星","Caminhar em Mercúrio","Caminar por Mercurio","Đi bộ trên Sao Thủy","Marcher sur Mercure"],
        Jupiter: ["jupiter-expedition.html","Dive into Jupiter’s clouds","潜入木星云层","Mergulhar nas nuvens de Júpiter","Sumergirse en las nubes de Júpiter","Bay vào tầng mây của Sao Mộc","Plonger dans les nuages de Jupiter"],
        Saturn: ["saturn-expedition.html","Fly through Saturn’s rings","穿越土星光环","Voar entre os anéis de Saturno","Volar entre los anillos de Saturno","Bay qua vành đai Sao Thổ","Traverser les anneaux de Saturne"],
        Uranus: ["uranus-expedition.html","Explore the dark rings of Uranus","飞越天王星暗环","Explorar os anéis escuros de Urano","Explorar los anillos oscuros de Urano","Khám phá các vành đai tối của Sao Thiên Vương","Explorer les anneaux sombres d’Uranus"],
        Neptune: ["neptune-expedition.html","Fly through Neptune’s storms","飞入海王星风暴","Voar pelas tempestades de Netuno","Volar entre las tormentas de Neptuno","Bay qua bão trên Sao Hải Vương","Traverser les tempêtes de Neptune"],
        eclipse: ["moon-phase/","Check the Moon’s phase","查看月相","Ver a fase da Lua","Ver la fase lunar","Xem pha Mặt Trăng","Voir la phase de la Lune"],
        seasons: ["earth.html","Explore Earth in 3D","三维地球","Explorar a Terra em 3D","Explorar la Tierra en 3D","Khám phá Trái Đất 3D","Explorer la Terre en 3D"],
        volume: ["size-comparison/","Compare planet diameters","对比行星直径","Comparar diâmetros dos planetas","Comparar diámetros planetarios","So sánh đường kính hành tinh","Comparer les diamètres des planètes"]
    };
    function updateFieldTrip() {
        const link = byId('field-trip');
        const destination = fieldTrips[state.world || key];
        link.hidden = !destination;
        if (!destination) return;
        const [href, ...labels] = destination;
        link.href = href;
        link.textContent = SiteLanguage.phrase(labels, language) + ' ↗';
    }

    function control(id, title, options, min, max, step, suffix) {
        const row = document.createElement('div');
        const label = document.createElement('label');
        label.textContent = title;
        const input = document.createElement(options ? 'select' : 'input');
        input.id = label.htmlFor = 'lab-' + id;
        const out = document.createElement('output');
        if (options) {
            for (const [value, text] of options) input.add(new Option(text, value));
        } else {
            Object.assign(input, { type: 'range', min, max, step });
            out.id = 'value-' + id;
            out.setAttribute('for', input.id);
            out.textContent = state[id] + suffix;
            label.append(out);
        }
        input.value = state[id];
        input.addEventListener('input', () => {
            state[id] = typeof state[id] === 'number' ? Number(input.value) : input.value;
            if (!options) out.textContent = input.value + suffix;
            if (id === 'world') updateFieldTrip();
            if (id !== 'rate') { pause(); time = 0; }
            refresh();
        });
        row.append(label, input);
        byId('controls').append(row);
    }

    function build() {
        byId('controls').replaceChildren();
        const world = list => list.map(item => [item, name(item)]);
        const slider = (id,label,min,max,step,suffix) => control(id,label,null,min,max,step,suffix);
        switch (key) {
        case 'jump':
            control('world',tr('Jump on','跳跃地点'),world(['Moon','Mercury','Venus','Mars']));
            slider('height',tr('Your jump on Earth','你在地球上的跳跃高度'),.1,1.5,.05,' m');
            break;
        case 'light':
            control('world',tr('Destination','目的地'),world(values.filter(item => item !== 'Moon')));
            control('rate',tr('Playback speed','播放速度'),[1,10,60,600,3600].map(v => [v,v+'×']));
            break;
        case 'mass':
            slider('mass',tr('Mass in Suns','质量（太阳质量）'),.1,3,.05,'×');
            break;
        case 'eclipse':
            control('kind',tr('Alignment','排列方式'),[['solar',tr('Solar eclipse','日食')],['lunar',tr('Lunar eclipse','月食')]]);
            slider('offset',tr('Moon offset (diagram units)','月球偏移（图示单位）'),-110,110,1,'');
            slider('angle',tr('Viewing angle','观察角度'),-85,85,1,'°');
            break;
        case 'seasons':
            slider('angle',tr('Solar longitude','太阳黄经'),0,360,1,'°');
            slider('latitude',tr('Latitude (+ north, − south)','纬度（北正南负）'),-89,89,1,'°');
            slider('tilt',tr('Axial tilt','地轴倾角'),0,45,.01,'°');
            break;
        case 'volume':
            control('first',tr('First world','第一颗星球'),world(values));
            control('second',tr('Reference world','参照星球'),world(values));
            break;
        }
    }

    const solarDisk = {
        covered: ['Sun hidden','太阳被完全遮挡'],
        part: ['Partly hidden','太阳被部分遮挡'],
        visible: ['Full disk','太阳完整可见']
    };
    const eclipseLabels = {
        clear: ['No eclipse','没有食'], solar: ['Total in a region','局部地区日全食'],
        partialSun: ['Partial solar','日偏食'], lunar: ['Total lunar','月全食'],
        partialMoon: ['Partial lunar','月偏食'], penumbral: ['Penumbral','半影月食']
    };
    function refresh() {
        if(key==='mass')byId('mass-classroom-link').href='classroom.html#classroom=activity=mass&mass='+state.mass.toFixed(2)+'&speed=1.00';
        const s = state;
        if (key === 'jump') {
            const jump = lab.jump(s.height,s.world);
            metric(name(s.world)+tr(' jump','跳跃高度'),fixed(jump.height)+' m',tr('Time aloft','滞空时间'),fixed(jump.duration)+' s');
        } else if (key === 'light') {
            const ray = lab.light(s.world);
            metric(tr('Travel time (h:m:s)','光行时间（时分秒）'),clock(ray.seconds),tr('Orbit size','轨道半长轴'),fixed(bodies[s.world][2],4)+' AU');
        } else if (key === 'mass') {
            path = lab.massChange(s.mass);
            pathScale = 125 / Math.max(1, ...path.points.map(([x,y]) => Math.hypot(x,y)));
            metric(tr('New period','新周期'),Number.isFinite(path.period) ? fixed(path.period)+tr(' years',' 年') : tr('Escape','逃逸'),
                tr('Path shown','展示时长'),Math.round(path.span * 365.25)+tr(' days',' 天'));
        } else if (key === 'eclipse') {
            const shadow = lab.eclipse(s.kind,s.offset,s.angle);
            metric(tr('Overall alignment','整体食象'),tr(...eclipseLabels[shadow.state]),
                tr('At the marker','标记处的视野'),tr(...solarDisk[shadow.view]));
        } else if (key === 'seasons') {
            const sun = lab.season(s.tilt,s.angle,s.latitude);
            metric(tr('Daylight','白昼'),fixed(sun.daylight,1)+' h',tr('Solar declination','太阳赤纬'),fixed(sun.declination,1)+'°');
        } else {
            const comparison = lab.volume(s.first,s.second);
            metric(tr('Volume ratio','体积比'),ratio(comparison.volumes),tr('Diameter ratio','直径比'),ratio(comparison.ratio));
        }
        draw();
        buttonLabel();
    }
    function circle(x,y,r,fill,stroke) {
        ctx.beginPath();
        ctx.arc(x,y,r,0,Math.PI*2);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
    }
    function line(x,y,xx,yy,color,weight=1) {
        ctx.beginPath();
        ctx.moveTo(x,y); ctx.lineTo(xx,yy);
        ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke();
        ctx.lineWidth = 1;
    }
    function label(text,x,y,color=white,align='center',size=21) {
        ctx.textAlign = align;
        ctx.fillStyle = color;
        ctx.font = '550 ' + size + 'px system-ui,sans-serif';
        ctx.fillText(text,x,y);
    }
    function body(id,x,y,r) {
        const map = window.PlanetDisc?.get(id, draw);
        if (map) ctx.drawImage(map, x-r, y-r, 2*r, 2*r);
        else {
            const fill = ctx.createRadialGradient(x-r*.4,y-r*.4,0,x,y,r);
            fill.addColorStop(0,id === 'Earth' ? blue : '#ead1b9');
            fill.addColorStop(1,'#303a4d');
            circle(x,y,r,fill);
        }
        circle(x,y,r,null,'#d4e6ff55');
    }
    function sun(x,y,r) {
        const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
        gradient.addColorStop(0,'#fff8c0'); gradient.addColorStop(.87,'#ffbc46'); gradient.addColorStop(1,'#ff7e24');
        ctx.save();
        ctx.shadowBlur = 46; ctx.shadowColor = '#ff921a';
        circle(x,y,r,gradient);
        ctx.restore();
    }
    function astronaut(x,y,color) {
        ctx.save();
        ctx.translate(x,y);
        ctx.lineCap = 'round';
        for (const dir of [-1,1]) {
            line(0,-17,dir*8,-2,white,7);
            line(dir*4,-26,dir*15,-31,white,6);
        }
        line(0,-27,0,-15,color,14);
        circle(0,-40,12,white);
        circle(2,-40,8,'#203450');
        line(3,-44,6,-42,'#add8ff',2);
        ctx.restore();
    }

    function drawJump() {
        const tests = ['Earth',state.world].map(id => lab.jump(state.height,id));
        const scale = 170/Math.max(...tests.map(t => t.height));
        line(320,20,320,303,'#b8dfff29');
        tests.forEach((test,i) => {
            const x = 162 + i*316, color = i ? gold : blue;
            const height = test.at(time);
            const peak = 250 - test.height * scale;
            ctx.save();
            ctx.setLineDash([6,6]); line(x-94,peak,x+94,peak,color);
            ctx.restore();
            line(x-92,peak,x-92,250,color,2);
            for (const y of [250,peak]) line(x-97,y,x-86,y,color,2);
            label(fixed(test.height)+' m',x+82,peak-12,color);
            ctx.fillStyle = i ? '#96725044' : '#527caa44';
            ctx.fillRect(x-120,250,240,12);
            line(x-120,250,x+120,250,color,2);
            astronaut(x,250 - height * scale,color);
            label(name(i ? state.world : 'Earth'),x,298);
        });
    }

    function drawLight() {
        const target = lab.light(state.world);
        const t = Math.min(time/target.seconds,1);
        const x = 80 + 480*t;
        ctx.save();
        ctx.setLineDash([5,8]); line(80,165,560,165,'#98aecb');
        ctx.restore();
        line(80,165,x,165,gold,3);
        for (let i=1; i<10; i++) line(80+i*48,180,80+i*48,188,'#8da1be');
        sun(80,165,54);
        body(state.world,560,165,36);
        ctx.save(); ctx.shadowColor = gold; ctx.shadowBlur = 26;
        circle(x,165,8,'white');
        ctx.restore();
        label(clock(Math.min(time,target.seconds)),320,77,gold,'center',32);
        label(tr('Sun','太阳'),80,258);
        label(name(state.world),560,258);
            label(language === 'zh' ? fixed(target.km/1e8,3)+' 亿千米'
                : language === 'pt' ? fixed(target.km/1e6,1)+' milhões de km'
                : language === 'es' ? fixed(target.km/1e6,1)+' millones de km'
                : fixed(target.km/1e6,1)+tr(' million km',''),320,222,blue);
    }

    function drawMass() {
        const points = path.points;
        const scale = pathScale;
        const at = Math.min(600, Math.round(time/8*600));
        ctx.save(); ctx.translate(320,157); ctx.setLineDash([4,5]);
        circle(0,0,scale,null,'#92bded99');
        ctx.setLineDash([]);
        for (const [limit,color] of [[600,'#ffdc8650'],[at,gold]]) {
            ctx.beginPath();
            for (let i=0; i<=limit; i++) ctx.lineTo(points[i][0]*scale,-points[i][1]*scale);
            ctx.strokeStyle=color; ctx.lineWidth=2.5; ctx.stroke();
        }
        sun(0,0,Math.min(12,scale*.18));
        const [x,y] = points[at];
        body('Earth',x*scale,-y*scale,Math.min(12,scale*.14));
        ctx.restore();
        label('1 AU',32,274,blue,'left',18);
        line(32,285,32+scale,285,blue,2);
        label(Math.round(path.span*365.25*at/600)+tr(' d',' 天'),600,289,white,'right');
    }

    function drawEclipse() {
        const m = lab.eclipse(state.kind,state.offset,state.angle);
        const {caster, target, source, earth, moon} = m;
        const far = target.x + target.r;
        for (const side of [-1,1]) {
            const k = (far - caster.x) / (caster.x - source.x);
            const center = caster.y + k*(caster.y - source.y);
            const width = caster.r + k*(caster.r + side*source.r);
            ctx.fillStyle = side === 1 ? '#596f9770' : '#010207d9';
            ctx.beginPath(); ctx.moveTo(caster.x,caster.y-caster.r);
            ctx.lineTo(far,center-width); ctx.lineTo(far,center+width);
            ctx.lineTo(caster.x,caster.y+caster.r); ctx.closePath(); ctx.fill();
            for (const dir of [-1,1]) line(source.x,source.y-dir*side*source.r,far,center+dir*width,'#e5c77a80',1.5);
        }
        sun(source.x,source.y,source.r);
        body('Earth',earth.x,earth.y,earth.r);
        body('Moon',moon.x,moon.y,moon.r);
        ctx.save(); ctx.beginPath(); ctx.arc(target.x,target.y,target.r,0,Math.PI*2); ctx.clip();
        for (const [width,color] of [[m.penumbra,'#15172b66'],[m.umbra,'#060913bf']]) {
            ctx.fillStyle = color;
            if (state.kind === 'solar') circle(target.x, m.center, Math.max(0,width), color);
            else ctx.fillRect(target.x-target.r,m.center-width,2*target.r,2*width);
        }
        ctx.restore();
        circle(target.x, m.observerY, 6, '#8df7ff', '#142440');
        ctx.save();
        circle(169,61,52,'#080c18','#8df7ff');
        ctx.clip();
        sun(169,61,29);
        circle(169,61+29*m.shift,29*m.size,'#070a10','#7f92a5');
        ctx.restore();
        label(tr(...solarDisk[m.view]),235,48,'#8df7ff','left',18);
        label(tr('Sun','太阳'),source.x,252,gold);
        label(name('Earth'),earth.x,244,blue);
        label(name('Moon'),moon.x,moon.y < 210 ? moon.y+50 : moon.y-32);
    }

    function drawSeasons() {
        const {declination,daylight} = lab.season(state.tilt,state.angle,state.latitude);
        const d = declination*Math.PI/180;
        const lat = state.latitude*Math.PI/180;
        sun(54,150,65);
        for (let y=90; y<=210; y+=30) {
            line(134,y,281,y,'#ffcc6688',2); line(273,y-5,281,y,gold,2); line(273,y+5,281,y,gold,2);
        }
        ctx.save(); ctx.translate(408,150);
        ctx.save(); ctx.rotate(-d); body('Earth',0,0,103); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.arc(0,0,103,0,2*Math.PI); ctx.clip();
        ctx.fillStyle='#020613ba'; ctx.fillRect(0,-104,104,208);
        ctx.restore();
        ctx.rotate(-d);
        line(0,-126,0,126,'#e2eeffaa',2);
        line(-103,0,103,0,'#fff8');
        const span = Math.cos(lat)*103, y = -Math.sin(lat)*103;
        line(-span,y,span,y,gold,4);
        label(tr('N','北'),0,-131,blue);
        ctx.restore();
        label(tr('Day','昼'),90,278,gold);
        label(tr('Night','夜'),551,278,blue);
        line(175,271,465,271,'#394e6f',10);
        line(175,271,175+290*daylight/24,271,gold,10);
    }

    function draw() {
        if (!state) return;
        ctx.setTransform(2,0,0,2,0,0);
        ctx.clearRect(0,0,640,320);
        for (let i=1; i<185; i++) {
            circle(320+320*Math.sin(i*154.9),160+155*Math.cos(i*117.49),i%9===0 ? 1.2 : .65,'#c7dfff7f');
        }
        if (key === 'jump') drawJump();
        else if (key === 'light') drawLight();
        else if (key === 'mass') drawMass();
        else if (key === 'eclipse') drawEclipse();
        else if (key === 'seasons') drawSeasons();
        else {
            const scale = 112 / Math.max(bodies[state.first][0],bodies[state.second][0]);
            [state.first, state.second].forEach((id,i) => {
                const x = 170 + 300*i;
                const r = bodies[id][0];
                body(id,x,136,r*scale);
                label(name(id),x,277,i ? blue : gold);
                const locale = language === 'zh' ? 'zh-CN' : language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : SiteLanguage.tag();
                label(r.toLocaleString(locale)+' km',x,304,white,'center',18);
            });
        }
    }

    function buttonLabel() {
        byId('run').textContent = key === 'volume' ? tr('Swap worlds','交换星球')
            : key === 'eclipse' ? tr('Align','对齐') : playing ? tr('Pause','暂停')
            : key === 'jump' ? tr('Jump','跳跃') : tr('Play','播放');
    }
    function pause() {
        playing = false;
        cancelAnimationFrame(frameId);
        buttonLabel();
    }
    function tick(timestamp) {
        if (!playing) return;
        const delta = Math.max(0, (timestamp - last) / 1000);
        last = timestamp;
        time += delta * (key === 'light' ? state.rate : 1);
        const limit = key === 'jump' ? lab.jump(state.height,state.world).duration
            : key === 'light' ? lab.light(state.world).seconds : key === 'mass' ? 8 : Infinity;
        if (key === 'seasons') {
            const angle = Math.floor(time*30) % 360;
            if (angle !== state.angle) {
                state.angle = angle;
                byId('lab-angle').value = angle;
                byId('value-angle').textContent = angle+'°';
                refresh();
            }
        } else {
            if (time >= limit) { time = limit; pause(); }
            draw();
        }
        if (playing) frameId = requestAnimationFrame(tick);
    }
    byId('run').onclick = () => {
        if (!playing || key === 'volume' || key === 'eclipse') {
            window.OrbitProgress?.record?.('lab', key);
            window.SiteAnalytics?.trackOnce?.('experiment-start:'+key,
                'experiment_start',{experiment:key});
        }
        if (key === 'volume') {
            [state.first,state.second] = [state.second,state.first];
            build(); refresh();
        } else if (key === 'eclipse') {
            state.offset = state.angle = 0; build(); refresh();
        } else if (playing) pause();
        else {
            if (key === 'seasons') time = state.angle/30;
            if ((key === 'jump' && time >= lab.jump(state.height,state.world).duration) ||
                (key === 'light' && time >= lab.light(state.world).seconds) || (key === 'mass' && time >= 8)) time = 0;
            playing = true;
            last = performance.now();
            buttonLabel();
            frameId = requestAnimationFrame(tick);
        }
    };
    function render() {
        const index = tabs.findIndex(tab => tab.hash === '#' + key);
        const next = tabs[(index + 1) % tabs.length];
        tabs.forEach((tab,i) => {
            if (i === index) tab.setAttribute('aria-current','page');
            else tab.removeAttribute('aria-current');
        });
        document.title = language === 'zh'
            ? '太空科学实验室 · 六个互动实验'
            : language === 'pt' ? 'Laboratório de ciência espacial · Seis experiências interativas'
            : language === 'es' ? 'Laboratorio de ciencia espacial · Seis experimentos interactivos'
            : tr(originalTitle,originalTitle);
        byId('next').href = next.hash;
        const nextLabel = tabLabels.get(next) || { en: next.textContent.trim(), zh: next.textContent.trim() };
        byId('next').textContent = tr('Next · ','下一项 · ') + tr(nextLabel.en, nextLabel.zh) + ' →';
        const massClassroom = byId('mass-classroom-link');
        if (massClassroom) {
            massClassroom.hidden = key !== 'mass';
            massClassroom.textContent = massClassroomCopy[language] || massClassroomCopy.en;
        }
        byId('number').textContent = tr('Experiment 0','实验 0') + (index+1) + ' / 06';
        const [question, explanation, method] = labels[key];
        byId('question').textContent = tr(...question);
        byId('explanation').textContent = tr(...explanation);
        byId('method').textContent = tr(...method);
        updateFieldTrip();
        window.ExplorerLibrary?.refresh();
        byId('readout').setAttribute('aria-live',key === 'seasons' ? 'off' : 'polite');
        build();
        refresh();
    }
    const library = window.ExplorerLibrary;
    library?.rememberExcursion?.(() => ({ key, state, time }));
    let previousLab = library?.takeExcursion?.();
    function change() {
        pause();
        const id = location.hash.slice(1);
        key = Object.hasOwn(defaults,id) ? id : 'jump';
        state = { ...defaults[key] };
        time = 0;
        if (previousLab?.key === key && ['jump','light'].includes(key)) {
            const prior = previousLab.state;
            if (key === 'jump' && ['Moon','Mercury','Venus','Mars'].includes(prior?.world)) {
                state.world = prior.world;
                if (prior.height >= 0.1 && prior.height <= 1.5) state.height = prior.height;
            }
            if (key === 'light' && values.includes(prior?.world)) {
                state.world = prior.world;
                if ([1,10,60,600,3600].includes(prior.rate)) state.rate = prior.rate;
            }
            if (Number.isFinite(previousLab.time)) time = previousLab.time;
        }
        previousLab = null;
        window.ExplorerLibrary?.visit('lab:'+key);
        // Opening the selected lab is the mission start. The run/alignment
        // control below remains the completion interaction.
        window.OrbitProgress?.start?.('lab', key);
        render();
    }
    byId('reset').onclick = change;
    window.addEventListener('hashchange', change);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    SiteLanguage.bind('lang-toggle', selectedLanguage => {
        language = selectedLanguage || 'en';
        if (state) render();
        else change();
    });
})();
