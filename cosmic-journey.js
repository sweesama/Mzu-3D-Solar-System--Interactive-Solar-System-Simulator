(function () {
    'use strict';

    const labels = {
        en: {
            gravityLink: 'When would Earth feel the Sun disappear?',
            brand: '3D Solar System', passport: 'Space passport', pageNav: 'Page navigation', routeLabel: 'Cosmic route', speedControl: 'Playback speed', progressControl: 'Journey progress', eyebrow: 'BEYOND THE SOLAR SYSTEM',
            title: 'Cosmic scale journey',
            lead: 'Pull back from our blue planet and feel the distances change. This guided scale model crosses the Solar System, the space between stars, and the neighbourhood of galaxies.',
            routeEyebrow: 'THE ROUTE', routeHeading: 'Eight distances', scaleNoteTitle: 'A logarithmic view',
            scaleNote: 'Use the numbered stops to compare distances. The logarithmic scale keeps the Moon and Andromeda on the same line.',
            stageEyebrow: 'READ THE DISTANCE', stageHeading: 'From a world to a galaxy',
            distanceFromEarthLabel: 'Approx. distance from Earth', distanceFromSunLabel: 'Approx. distance from Sun', lightLabel: 'Light travel time', contextLabel: 'What you are seeing',
            previous: 'Previous', play: 'Play journey', pause: 'Pause', replay: 'Replay', next: 'Next',
            speedLabel: 'Speed', progressLabel: 'Journey progress', complete: 'Journey complete',
            current: 'Current stop', factsEyebrow: 'WHY THESE STOPS', factsHeading: 'A scale you can hold in your head',
            factsText: 'The first few stops use astronomical units. Once the route leaves the Sun, light-years become the useful language. The map is logarithmic, while every number in the readout is the published distance scale.',
            sourcesLabel: 'Sources', sourceSolar: 'NASA Solar System', sourceVoyager: 'NASA Voyager facts',
            sourceAndromeda: 'NASA Andromeda Galaxy', sourceNote: 'Distances are rounded teaching values. The route is a visual scale model, not a navigational ephemeris.',
            routeMap: 'Interactive cosmic scale map', earth: 'Earth', moon: 'Moon', sun: 'Sun', neptune: 'Neptune',
            heliopause: 'Heliopause', proxima: 'Proxima Centauri', center: 'Milky Way centre', andromeda: 'Andromeda Galaxy',
            earthDistance: 'Our home', moonDistance: '384,400 km', sunDistance: '1 AU · 149.6 million km',
            neptuneDistance: '≈30.1 AU · 4.50 billion km', heliopauseDistance: '≈120 AU · 18.0 billion km',
            proximaDistance: '4.246 light-years', centerDistance: '26,000 light-years', andromedaDistance: '2.5 million light-years',
            earthLight: 'Now', moonLight: '1.28 seconds', sunLight: '8 min 20 sec', neptuneLight: '4 h 10 min',
            heliopauseLight: '16 h 40 min', proximaLight: '4.246 years', centerLight: '26,000 years', andromedaLight: '2.5 million years',
            earthContext: 'Earth is our starting point. The blue rim is a thin layer of atmosphere.', moonContext: 'A radio signal takes about 2.6 seconds to reach the Moon and return.', sunContext: 'Sunlight takes a little over eight minutes to reach Earth.', neptuneContext: 'The farthest major planet. A message there takes more than four hours one way.',
            heliopauseContext: 'Voyager 1 crossed this boundary in 2012, leaving the Sun’s particle bubble.', proximaContext: 'The nearest star beyond the Sun appears as it was just over four years ago.', centerContext: 'The centre of our galaxy, hidden behind dust and about 26,000 light-years away.', andromedaContext: 'The nearest large galaxy. Its light shows Andromeda as it was 2.5 million years ago.',
            routeStep: 'Route stop', lightFrom: 'Light from this stop', reached: 'You reached the edge of the route.'
        },
        zh: {
            gravityLink: '太阳消失多久后，地球才会受到影响？',
            brand: '三维太阳系', passport: '探索护照', pageNav: '页面导航', routeLabel: '宇宙路线', speedControl: '播放速度', progressControl: '旅程进度', eyebrow: '走出太阳系',
            title: '宇宙尺度之旅', lead: '从蓝色地球向外拉远，感受距离如何改变。这段引导式尺度模型会穿过太阳系、恒星之间的空间，抵达银河系和邻近星系。',
            routeEyebrow: '旅程路线', routeHeading: '八个距离节点', scaleNoteTitle: '对数尺度视图',
            scaleNote: '对照编号选择一站。对数刻度让月球和仙女座星系的距离可以放在同一条轴上。',
            stageEyebrow: '读懂距离', stageHeading: '从一个世界到一个星系',
            distanceFromEarthLabel: '距地球（近似）', distanceFromSunLabel: '距太阳（近似）', lightLabel: '光行时间', contextLabel: '你正在看到什么',
            previous: '上一个', play: '播放旅程', pause: '暂停', replay: '重新播放', next: '下一个',
            speedLabel: '速度', progressLabel: '旅程进度', complete: '旅程完成',
            current: '当前节点', factsEyebrow: '为什么选择这些节点', factsHeading: '把宇宙尺度装进脑海',
            factsText: '前几个节点使用天文单位。离开太阳后，光年成为更合适的语言。地图采用对数尺度，读数中的每个数字都对应公开的距离量级。',
            sourcesLabel: '资料来源', sourceSolar: 'NASA 太阳系', sourceVoyager: 'NASA 旅行者号资料',
            sourceAndromeda: 'NASA 仙女座星系', sourceNote: '距离为四舍五入的教学数值。路线是视觉尺度模型，不是导航星历。',
            routeMap: '可交互的宇宙尺度地图', earth: '地球', moon: '月球', sun: '太阳', neptune: '海王星',
            heliopause: '日球层顶', proxima: '比邻星', center: '银河系中心', andromeda: '仙女座星系',
            earthDistance: '我们的家园', moonDistance: '38.44 万千米', sunDistance: '1 天文单位 · 1.496 亿千米',
            neptuneDistance: '约 30.1 天文单位 · 45.0 亿千米', heliopauseDistance: '约 120 天文单位 · 180 亿千米',
            proximaDistance: '4.246 光年', centerDistance: '26,000 光年', andromedaDistance: '250 万光年',
            earthLight: '现在', moonLight: '1.28 秒', sunLight: '8 分 20 秒', neptuneLight: '4 小时 10 分',
            heliopauseLight: '16 小时 40 分', proximaLight: '4.246 年', centerLight: '26,000 年', andromedaLight: '250 万年',
            earthContext: '旅程从地球出发。沿着蓝色地平线，可以看到薄薄的大气层。', moonContext: '无线电信号从地球到月球再返回，大约需要 2.6 秒。',
            sunContext: '阳光需要八分多钟才能抵达地球。', neptuneContext: '距离太阳最远的大行星，单程信息需要四个多小时。',
            heliopauseContext: '旅行者一号在 2012 年越过这道边界，离开太阳的粒子泡。', proximaContext: '比邻星是离太阳最近的恒星。我们现在看到的是它四年多以前的样子。',
            centerContext: '银河系的中心藏在尘埃之后，距离我们约 26,000 光年。', andromedaContext: '最近的大型星系，它的光让我们看到 250 万年前的仙女座。',
            routeStep: '路线节点', lightFrom: '从这里出发的光', reached: '你已抵达路线的尽头。'
        },
        pt: {
            gravityLink: 'Quanto tempo levaria para a Terra sentir o desaparecimento do Sol?',
            brand: 'Sistema Solar 3D', passport: 'Passaporte espacial', pageNav: 'Navegação da página', routeLabel: 'Rota cósmica', speedControl: 'Velocidade de reprodução', progressControl: 'Progresso da viagem', eyebrow: 'ALÉM DO SISTEMA SOLAR',
            title: 'Viagem pela escala cósmica', lead: 'Afaste-se do nosso planeta azul e sinta as distâncias mudarem. Este modelo guiado atravessa o Sistema Solar, o espaço entre estrelas e a vizinhança das galáxias.',
            routeEyebrow: 'A ROTA', routeHeading: 'Oito distâncias', scaleNoteTitle: 'Uma visão logarítmica',
            scaleNote: 'Compare as distâncias pelas paradas numeradas. A escala logarítmica coloca a Lua e Andrômeda na mesma linha.',
            stageEyebrow: 'LEIA A DISTÂNCIA', stageHeading: 'De um mundo a uma galáxia',
            distanceFromEarthLabel: 'Distância aproximada da Terra', distanceFromSunLabel: 'Distância aproximada do Sol', lightLabel: 'Tempo de viagem da luz', contextLabel: 'O que você está vendo',
            previous: 'Anterior', play: 'Iniciar viagem', pause: 'Pausar', replay: 'Repetir', next: 'Próximo',
            speedLabel: 'Velocidade', progressLabel: 'Progresso da viagem', complete: 'Viagem concluída',
            current: 'Parada atual', factsEyebrow: 'POR QUE ESTAS PARADAS', factsHeading: 'Uma escala que cabe na cabeça',
            factsText: 'As primeiras paradas usam unidades astronômicas. Depois do Sol, anos-luz se tornam a linguagem útil. O mapa é logarítmico, enquanto cada número mostra a escala de distância publicada.',
            sourcesLabel: 'Fontes', sourceSolar: 'Sistema Solar da NASA', sourceVoyager: 'Fatos da Voyager pela NASA',
            sourceAndromeda: 'Galáxia de Andrômeda pela NASA', sourceNote: 'Distâncias arredondadas para ensino. A rota é um modelo visual, não uma efeméride de navegação.',
            routeMap: 'Mapa interativo da escala cósmica', earth: 'Terra', moon: 'Lua', sun: 'Sol', neptune: 'Netuno',
            heliopause: 'Heliopausa', proxima: 'Proxima Centauri', center: 'Centro da Via Láctea', andromeda: 'Galáxia de Andrômeda',
            earthDistance: 'Nossa casa', moonDistance: '384.400 km', sunDistance: '1 UA · 149,6 milhões de km',
            neptuneDistance: '≈30,1 UA · 4,50 bilhões de km', heliopauseDistance: '≈120 UA · 18,0 bilhões de km',
            proximaDistance: '4,246 anos-luz', centerDistance: '26.000 anos-luz', andromedaDistance: '2,5 milhões de anos-luz',
            earthLight: 'Agora', moonLight: '1,28 segundo', sunLight: '8 min 20 s', neptuneLight: '4 h 10 min',
            heliopauseLight: '16 h 40 min', proximaLight: '4,246 anos', centerLight: '26.000 anos', andromedaLight: '2,5 milhões de anos',
            earthContext: 'A viagem começa na Terra. A borda azul é uma fina camada de atmosfera.', moonContext: 'Um sinal de rádio leva cerca de 2,6 segundos para ir até a Lua e voltar.',
            sunContext: 'A luz solar leva pouco mais de oito minutos para chegar à Terra.', neptuneContext: 'O planeta principal mais distante. Uma mensagem leva mais de quatro horas em um sentido.',
            heliopauseContext: 'A Voyager 1 cruzou este limite em 2012, deixando a bolha de partículas do Sol.', proximaContext: 'Vemos a estrela mais próxima do Sol como era há pouco mais de quatro anos.',
            centerContext: 'O centro da nossa galáxia, escondido atrás de poeira e a cerca de 26.000 anos-luz.', andromedaContext: 'A grande galáxia mais próxima. Sua luz mostra Andrômeda como era há 2,5 milhões de anos.',
            routeStep: 'Parada da rota', lightFrom: 'Luz desta parada', reached: 'Você chegou ao fim da rota.'
        },
        es: {
            gravityLink: '¿Cuánto tardaría la Tierra en sentir la desaparición del Sol?',
            brand: 'Sistema Solar 3D', passport: 'Pasaporte espacial', pageNav: 'Navegación de la página', routeLabel: 'Ruta cósmica', speedControl: 'Velocidad de reproducción', progressControl: 'Progreso del viaje', eyebrow: 'MÁS ALLÁ DEL SISTEMA SOLAR',
            title: 'Viaje por la escala cósmica', lead: 'Aléjate de nuestro planeta azul y siente cómo cambian las distancias. Este modelo guiado cruza el Sistema Solar, el espacio entre estrellas y el vecindario de las galaxias.',
            routeEyebrow: 'LA RUTA', routeHeading: 'Ocho distancias', scaleNoteTitle: 'Una vista logarítmica',
            scaleNote: 'Compara las distancias con las paradas numeradas. La escala logarítmica sitúa la Luna y Andrómeda en la misma línea.',
            stageEyebrow: 'LEE LA DISTANCIA', stageHeading: 'De un mundo a una galaxia',
            distanceFromEarthLabel: 'Distancia aproximada desde la Tierra', distanceFromSunLabel: 'Distancia aproximada desde el Sol', lightLabel: 'Tiempo de viaje de la luz', contextLabel: 'Qué estás viendo',
            previous: 'Anterior', play: 'Reproducir viaje', pause: 'Pausar', replay: 'Repetir', next: 'Siguiente',
            speedLabel: 'Velocidad', progressLabel: 'Progreso del viaje', complete: 'Viaje completado',
            current: 'Parada actual', factsEyebrow: 'POR QUÉ ESTAS PARADAS', factsHeading: 'Una escala que cabe en la mente',
            factsText: 'Las primeras paradas usan unidades astronómicas. Después del Sol, los años luz son el lenguaje útil. El mapa es logarítmico, mientras cada cifra muestra la escala de distancia publicada.',
            sourcesLabel: 'Fuentes', sourceSolar: 'Sistema Solar de NASA', sourceVoyager: 'Datos de Voyager de NASA',
            sourceAndromeda: 'Galaxia de Andrómeda de NASA', sourceNote: 'Distancias redondeadas para enseñar. La ruta es un modelo visual, no una efeméride de navegación.',
            routeMap: 'Mapa interactivo de escala cósmica', earth: 'Tierra', moon: 'Luna', sun: 'Sol', neptune: 'Neptuno',
            heliopause: 'Heliopausa', proxima: 'Próxima Centauri', center: 'Centro de la Vía Láctea', andromeda: 'Galaxia de Andrómeda',
            earthDistance: 'Nuestro hogar', moonDistance: '384.400 km', sunDistance: '1 UA · 149,6 millones de km',
            neptuneDistance: '≈30,1 UA · 4.500 millones de km', heliopauseDistance: '≈120 UA · 18.000 millones de km',
            proximaDistance: '4,246 años luz', centerDistance: '26.000 años luz', andromedaDistance: '2,5 millones de años luz',
            earthLight: 'Ahora', moonLight: '1,28 segundos', sunLight: '8 min 20 s', neptuneLight: '4 h 10 min',
            heliopauseLight: '16 h 40 min', proximaLight: '4,246 años', centerLight: '26.000 años', andromedaLight: '2,5 millones de años',
            earthContext: 'El viaje empieza en la Tierra. El borde azul es una fina capa de atmósfera.', moonContext: 'Una señal de radio tarda unos 2,6 segundos en ir a la Luna y volver.',
            sunContext: 'La luz del Sol tarda algo más de ocho minutos en llegar a la Tierra.', neptuneContext: 'El planeta principal más lejano. Un mensaje tarda más de cuatro horas en un sentido.',
            heliopauseContext: 'La Voyager 1 cruzó este límite en 2012 y dejó la burbuja de partículas del Sol.', proximaContext: 'Vemos la estrella más cercana al Sol tal como era hace algo más de cuatro años.',
            centerContext: 'El centro de nuestra galaxia, oculto tras polvo y a unos 26.000 años luz.', andromedaContext: 'La gran galaxia más cercana. Su luz muestra Andrómeda tal como era hace 2,5 millones de años.',
            routeStep: 'Parada de la ruta', lightFrom: 'Luz desde esta parada', reached: 'Has llegado al final de la ruta.'
        }
    };

    const stops = [
        { id: 'earth', key: 'earth', distanceKey: 'earthDistance', lightKey: 'earthLight', contextKey: 'earthContext', au: 0 },
        { id: 'moon', key: 'moon', distanceKey: 'moonDistance', lightKey: 'moonLight', contextKey: 'moonContext', au: 0.00257 },
        { id: 'sun', key: 'sun', distanceKey: 'sunDistance', lightKey: 'sunLight', contextKey: 'sunContext', au: 1 },
        { id: 'neptune', key: 'neptune', distanceKey: 'neptuneDistance', distanceReference: 'sun', lightKey: 'neptuneLight', contextKey: 'neptuneContext', au: 30.1 },
        { id: 'heliopause', key: 'heliopause', distanceKey: 'heliopauseDistance', distanceReference: 'sun', lightKey: 'heliopauseLight', contextKey: 'heliopauseContext', au: 120 },
        { id: 'proxima', key: 'proxima', distanceKey: 'proximaDistance', lightKey: 'proximaLight', contextKey: 'proximaContext', au: 268420 },
        { id: 'center', key: 'center', distanceKey: 'centerDistance', lightKey: 'centerLight', contextKey: 'centerContext', au: 1644266000 },
        { id: 'andromeda', key: 'andromeda', distanceKey: 'andromedaDistance', lightKey: 'andromedaLight', contextKey: 'andromedaContext', au: 158102500000 }
    ];
    const byId = id => document.getElementById(id);
    const routeList = byId('cosmic-stop-list');
    const canvas = byId('cosmic-canvas');
    const context = canvas.getContext('2d');
    let progress = 0;
    let playing = false;
    let lastCompletedDay;
    let journeyExited = false;
    let journeyInteracted = false;
    let raf = 0;
    let lastFrame = 0;
    let lastRenderedIndex = -1;
    let renderedComplete = false;
    let lastRenderedLanguage = '';
    let stars = [];
    const portraits = new Map();

    function language() {
        return window.SiteLanguage?.read?.() || 'en';
    }
    function label(key) {
        return labels[language()]?.[key] || labels.en[key] || key;
    }
    function title(stop) { return label(stop.key); }
    function formatStopDistance(stop) { return label(stop.distanceKey); }
    function formatDistanceLabel(stop) {
        return label(stop.distanceReference === 'sun' ? 'distanceFromSunLabel' : 'distanceFromEarthLabel');
    }

    function buildRoute() {
        routeList.textContent = '';
        stops.forEach((stop, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'cosmic-stop';
            button.dataset.stopId = stop.id;
            button.type = 'button';
            button.innerHTML = '<span class="cosmic-stop-index">' + String(index + 1).padStart(2, '0') + '</span><span><span class="cosmic-stop-name"></span><span class="cosmic-stop-distance"></span></span>';
            button.addEventListener('click', () => setProgress(index / (stops.length - 1), true));
            routeList.appendChild(button);
        });
    }

    function currentPosition() {
        const scaled = progress * (stops.length - 1);
        const low = Math.min(stops.length - 1, Math.floor(scaled));
        const high = Math.min(stops.length - 1, low + 1);
        return { low, high, mix: scaled - low };
    }

    function activeIndex() {
        const pos = currentPosition();
        return pos.mix >= .5 ? pos.high : pos.low;
    }

    function routeX(au, width) {
        const max = stops[stops.length - 1].au;
        // Resolve Earth and Moon separately while preserving a log distance axis.
        return width * (.065 + .87 * Math.log1p(au * 1e4) / Math.log1p(max * 1e4));
    }

    // Cache each illustration independently of the moving distance marker.
    function portrait(index) {
        if (portraits.has(index)) return portraits.get(index);
        const tile = document.createElement('canvas');
        tile.width = 680;
        tile.height = 320;
        const ctx = tile.getContext('2d');
        ctx.translate(340, 160);
        const tau = Math.PI * 2;
        let seed = 1293 + index;
        const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        function glow(radius, color) {
            const g = ctx.createRadialGradient(0,0,0,0,0,radius);
            g.addColorStop(0,color);
            g.addColorStop(1,'transparent');
            ctx.fillStyle=g;
            ctx.fillRect(-radius,-radius,radius*2,radius*2);
        }
        function disc(x,y,radius,color) {
            ctx.beginPath();
            ctx.arc(x,y,radius,0,tau);
            ctx.fillStyle=color;
            ctx.fill();
        }
        if (index>=6) {
            ctx.rotate(index===7 ? -.31 : -.13);
            ctx.scale(1,index===7 ? .32 : .56);
            glow(290,'#6790e671');
            for (let n=0; n<9600; n++) {
                const r = Math.pow(rand(),1.5)*275;
                const a = n%4 * Math.PI/2 + 4.5*Math.log1p(r/40) + (rand()-.5)*(.52+rand());
                const jitter = (rand()-.5)*38;
                ctx.globalAlpha = (.2+.8*rand())*(1-r/320);
                ctx.fillStyle = r<60 ? '#ffd397' : n%5===0 ? '#fff8ec' : '#9fc6ff';
                ctx.fillRect(Math.cos(a)*r+jitter,Math.sin(a)*r+jitter,rand()*2+.3,rand()*3+1);
            }
            ctx.globalAlpha=1;
            glow(94,'#ffd49b');
            glow(34,'#fffdf7');
        } else if (index===4) {
            for(let i=0;i<16;i++){
                ctx.beginPath();
                ctx.ellipse(i*4,0,175+i*3,94+i*2,0,0,tau);
                ctx.strokeStyle='rgba(102,213,255,'+(.27-i*.014)+')';
                ctx.stroke();
            }
            glow(115,'#f4a841b0');
            disc(0,0,10,'#fffab4');
            for(let i=0;i<760;i++){
                const a=rand()*tau, d=rand()*94+16;
                disc(Math.cos(a)*d*1.7,Math.sin(a)*d,.5+rand()*.9,'#8adeffa8');
            }
        } else if (index===2 || index===5) {
            const red = index===5;
            glow(160,red?'#ff3b18':'#ffc750');
            disc(0,0,86,red?'#e3441e':'#ffb22c');
            for(let i=0;i<4600;i++){
                const a=rand()*tau,d=Math.sqrt(rand())*86;
                disc(Math.cos(a)*d,Math.sin(a)*d,rand()*4, i%2 ? '#ffe77548' : '#b518001d');
            }
            glow(113,red?'#ff9e42':'#fff99d');
        } else {
            glow(155,'#73bfff9e');
            disc(0,0,110,index===1?'#9b9da7':'#3760b1');
            const map = new Image();
            map.onload = () => {
                // Sample the explorer's equirectangular map on a lit hemisphere.
                const source = document.createElement('canvas');
                source.width=768;
                source.height=384;
                const surface = source.getContext('2d');
                surface.drawImage(map,0,0,768,384);
                const pixels = surface.getImageData(0,0,768,384).data;
                const globe = ctx.getImageData(230,50,220,220);
                for(let i=0;i<220*220;i++){
                    const x=(i%220-109.5)/110, y=(Math.floor(i/220)-109.5)/110;
                    if (x*x+y*y>=1) continue;
                    const z=Math.sqrt(1-x*x-y*y);
                    const u=Math.floor(384+768*Math.atan2(x,z)/tau);
                    const v=Math.floor(192+384*Math.asin(y)/Math.PI);
                    const light=.12+Math.max(0,z*.9-x*.49-y*.34);
                    for (let k=0;k<3;k++) globe.data[i*4+k]=pixels[(v*768+u)*4+k]*light;
                    globe.data[i*4+3]=255;
                }
                ctx.putImageData(globe,230,50);
                draw();
            };
            map.src = 'textures/'+({0:'overview/2k_earth_daymap',1:'previews/2k_moon',3:'overview/2k_neptune'})[index]+'.webp';
        }
        portraits.set(index,tile);
        return tile;
    }

    function resizeCanvas() {
        const rect = canvas.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.max(1, rect.width);
        const height = Math.max(250, rect.height || width / 1.9);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        stars = Array.from({ length: Math.max(80, Math.round(width / 5)) }, (_, index) => ({
            x: ((index * 83.17) % 1000) / 1000 * width,
            y: ((index * 47.33 + 19) % 1000) / 1000 * height,
            r: .35 + ((index * 17) % 10) / 10,
            a: .22 + ((index * 29) % 70) / 100
        }));
        draw();
    }

    function draw() {
        const width = canvas.width / Math.min(window.devicePixelRatio || 1, 2);
        const height = canvas.height / Math.min(window.devicePixelRatio || 1, 2);
        if (!width || !height) return;
        context.clearRect(0, 0, width, height);
        const background = context.createRadialGradient(width * .5, height * .42, 0, width * .5, height * .42, width * .72);
        background.addColorStop(0, '#121f3e');
        background.addColorStop(.45, '#070d20');
        background.addColorStop(1, '#02040c');
        context.fillStyle = background;
        context.fillRect(0, 0, width, height);
        context.save();
        stars.forEach(star => {
            context.globalAlpha = star.a;
            context.fillStyle = '#dbe8ff';
            context.beginPath();
            context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
            context.fill();
        });
        context.restore();

        const current = activeIndex();
        const baseY = height - 44;
        const size = Math.min((baseY-66)*.94,width/2.125);
        context.drawImage(portrait(current),(width-size*2.125)/2, (baseY+30-size)/2, size*2.125,size);
        const points = stops.map(stop=>({ x:routeX(stop.au,width), y:baseY }));
        const pos = currentPosition();
        const a = points[pos.low];
        const b = points[pos.high];
        const cx = a.x + (b.x - a.x) * pos.mix;
        const cy = a.y + (b.y - a.y) * pos.mix;
        context.save();
        context.fillStyle = '#7894b478';
        context.fillRect(points[0].x,baseY,width*.87,1.4);
        context.fillStyle = '#ffd16a';
        context.fillRect(points[0].x,baseY,cx-points[0].x,1.4);
        context.textAlign = 'center';
        points.forEach(({x,y},index)=>{
            const selected = current === index;
            context.fillStyle = selected ? '#ffe3a4' : '#b1ccef';
            context.font = selected ? '700 12px system-ui' : '11px system-ui';
            context.fillText(String(index+1).padStart(2,'0'),x,y+(index%2 ? 24 : -14));
            context.beginPath();
            context.arc(x,y,selected ? 4 : 2.5,0,Math.PI*2);
            context.fill();
        });
        context.strokeStyle = '#ffd16a';
        context.beginPath();
        context.arc(cx,cy,7,0,Math.PI*2);
        context.stroke();
        context.restore();
    }

    function formatProgressOutput(index) {
        return String(index + 1) + ' / ' + String(stops.length);
    }

    function updateUrl(index) {
        const url = new URL(window.location.href);
        url.searchParams.delete('progress');
        url.searchParams.set('stop', stops[index].id);
        window.history.replaceState(window.history.state, '', url);
    }

    function journeyStart(input) {
        window.OrbitProgress?.start?.('voyage','beyond');
        journeyInteracted = true;
        window.SiteAnalytics?.trackOnce?.('cosmic-start','cosmic_journey_start',{input:input || 'control'});
    }

    function journeyExit(reason) {
        if (journeyExited || !journeyInteracted || progress <= 0 || progress >= 1) return;
        journeyExited = true;
        window.SiteAnalytics?.trackOnce?.('cosmic-exit','cosmic_journey_exit',{
            stop_index:activeIndex(),
            progress_bucket:Math.floor(progress * 4) / 4,
            reason:reason || 'pagehide'
        });
    }

    function recordCompletion() {
        const tracker = window.OrbitProgress;
        if (!tracker) return;
        const day = tracker.dayOf(new Date());
        if (lastCompletedDay === day) return;
        lastCompletedDay = day;
        tracker.record('voyage','beyond');
        window.SiteAnalytics?.trackOnce?.('cosmic-complete','cosmic_journey_complete',{
            stop_index:stops.length - 1
        });
    }

    function render(force = false) {
        const index = activeIndex();
        const lang = language();
        const changed = force || index !== lastRenderedIndex || lang !== lastRenderedLanguage || (progress===1) !== renderedComplete;
        renderedComplete = progress===1;
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang === 'pt' ? 'pt-BR' : lang;
        if (changed) {
            document.title = label('title') + ' | ' + label('brand');
            document.querySelectorAll('[data-cosmic]').forEach(element => {
                const key = element.dataset.cosmic;
                if (labels.en[key]) element.textContent = label(key);
            });
            document.querySelector('.cosmic-top nav')?.setAttribute('aria-label', label('pageNav'));
            document.querySelector('.cosmic-home')?.setAttribute('aria-label', label('brand'));
            document.querySelector('.cosmic-layout')?.setAttribute('aria-label', label('routeLabel'));
            byId('cosmic-canvas').setAttribute('aria-label', label('routeMap'));
            byId('cosmic-speed').setAttribute('aria-label', label('speedControl'));
            byId('cosmic-progress').setAttribute('aria-label', label('progressControl'));
            byId('cosmic-current-name').textContent = title(stops[index]);
            byId('cosmic-current-distance').textContent = formatStopDistance(stops[index]);
            byId('cosmic-distance-label').textContent = formatDistanceLabel(stops[index]);
            byId('cosmic-distance').textContent = formatStopDistance(stops[index]);
            byId('cosmic-light').textContent = label(stops[index].lightKey);
            byId('cosmic-context').textContent = label(stops[index].contextKey);
            byId('cosmic-stage-status').textContent = progress >= 1 ? label('complete') : label('current') + ' · ' + formatProgressOutput(index);
            byId('cosmic-progress-value').textContent = formatProgressOutput(index);
            byId('cosmic-play').textContent = progress >= 1 ? label('replay') : playing ? label('pause') : label('play');
            byId('cosmic-prev').textContent = label('previous');
            byId('cosmic-next').textContent = label('next');
            document.querySelectorAll('.cosmic-stop').forEach((button, buttonIndex) => {
                const stop = stops[buttonIndex];
                button.querySelector('.cosmic-stop-name').textContent = title(stop);
                button.querySelector('.cosmic-stop-distance').textContent = formatStopDistance(stop);
                if (buttonIndex === index) button.setAttribute('aria-current', 'step');
                else button.removeAttribute('aria-current');
            });
            byId('cosmic-prev').disabled = index === 0;
            byId('cosmic-next').disabled = progress >= 1;
            lastRenderedIndex = index;
            lastRenderedLanguage = lang;
        }
        byId('cosmic-progress').value = String(Math.round(progress * 1000));
        draw();
    }

    function setProgress(value, updateHistory) {
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) return;
        if (updateHistory) journeyStart('control');
        progress = Math.min(1, Math.max(0, parsed));
        if (progress >= 1) {
            playing = false;
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
            recordCompletion();
        }
        if (updateHistory || progress===1) updateUrl(activeIndex());
        render();
    }

    function setStop(index) {
        if (!Number.isFinite(index)) return;
        const target = Math.min(stops.length - 1, Math.max(0, index));
        setProgress(target / (stops.length - 1), true);
    }

    function frame(timestamp) {
        raf = 0;
        if (!playing) return;
        if (!lastFrame) lastFrame = timestamp;
        const delta = Math.min(80, timestamp - lastFrame);
        lastFrame = timestamp;
        const speed = Number(byId('cosmic-speed').value) || 1;
        setProgress(progress + delta * speed / 52000, false);
        if (playing) raf = requestAnimationFrame(frame);
    }

    function togglePlay() {
        journeyStart('play');
        if (progress >= 1) progress = 0;
        playing = !playing;
        lastFrame = 0;
        if (!playing && raf) {
            cancelAnimationFrame(raf);
            raf = 0;
        }
        if (playing && !raf) raf = requestAnimationFrame(frame);
        updateUrl(activeIndex());
        render(true);
    }

    function start() {
        window.SiteAnalytics?.trackOnce?.('cosmic-view','cosmic_journey_view');
        buildRoute();
        byId('cosmic-prev').addEventListener('click', () => setStop(activeIndex() - 1));
        byId('cosmic-next').addEventListener('click', () => setStop(activeIndex() + 1));
        byId('cosmic-play').addEventListener('click', togglePlay);
        byId('cosmic-progress').addEventListener('input', event => setProgress(Number(event.target.value) / 1000, true));
        canvas.addEventListener('click', event => {
            const rect = canvas.getBoundingClientRect();
            if (event.clientY < rect.bottom-81) { togglePlay(); return; }
            const x = event.clientX - rect.left;
            let closest = 0;
            let distance = Infinity;
            stops.forEach((stop, index) => {
                const candidate = Math.abs(routeX(stop.au, rect.width) - x);
                if (candidate < distance) { distance = candidate; closest = index; }
            });
            setStop(closest);
        });
        window.addEventListener('resize', resizeCanvas, { passive: true });
        window.addEventListener('pagehide', () => journeyExit('pagehide'));
        const query = new URLSearchParams(window.location.search);
        const requested = stops.findIndex(stop => stop.id === query.get('stop'));
        if (requested >= 0) progress = requested / (stops.length - 1);
        if (query.has('progress')) {
            const requestedProgress = Number(query.get('progress'));
            if (Number.isFinite(requestedProgress)) progress = Math.min(1, Math.max(0, requestedProgress));
        }
        // Opening a shared stop should not complete a mission without interaction.
        window.SiteLanguage?.bind?.('lang-toggle', () => render(true));
        resizeCanvas();
        render(true);
    }

    window.CosmicJourney = Object.freeze({ setStop, setProgress, play: togglePlay, getProgress: () => progress });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
}());
