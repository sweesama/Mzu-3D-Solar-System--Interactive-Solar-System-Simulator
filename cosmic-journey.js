import {clamp,createAtlas,spanAt,positionAt,travelAt,progressAt,interpolateFlight} from './zoom-atlas.js?v=2026123101';
import {LY_AU as LY} from './zoom-orbits.js?v=2026122207';
import {t} from './zoom-words.js?v=2026122321';
(function () {
    'use strict';

    const labels = {
        en: {
            gravityLink: 'When would Earth feel the Sun disappear?',
            brand: '3D Solar System', passport: 'Space passport', pageNav: 'Page navigation', routeLabel: 'Cosmic route', speedControl: 'Playback speed', progressControl: 'Journey progress', eyebrow: 'BEYOND THE SOLAR SYSTEM',
            title: 'Cosmic scale journey',
            lead: 'Pull back from our blue planet and feel the distances change. This guided scale model crosses the Solar System, the space between stars, and the neighbourhood of galaxies.',
            routeEyebrow: 'THE ROUTE', routeHeading: 'Eight distances', scaleNoteTitle: 'A logarithmic view',
            scaleNote: 'Each step changes the field of view. Between stops the scale changes by a constant factor per unit of travel.',
            stageEyebrow: 'READ THE DISTANCE', stageHeading: 'From a world to a galaxy',
            distanceFromEarthLabel: 'Approx. distance from Earth', distanceFromSunLabel: 'Approx. distance from Sun', lightLabel: 'Light travel time', contextLabel: 'What you are seeing',
            previous: 'Previous', play: 'Play journey', pause: 'Pause', replay: 'Replay', next: 'Next',
            speedLabel: 'Speed', progressLabel: 'Journey progress', complete: 'Journey complete',
            current: 'Current stop', factsEyebrow: 'WHY THESE STOPS', factsHeading: 'A scale you can hold in your head',
            factsText: 'The ruler shows distances projected onto your screen. The figures below the map give the approximate distance to the selected object and the time its light takes to travel that far.',
            sourcesLabel: 'Sources', sourceSolar: 'NASA Solar System', sourceVoyager: 'NASA Voyager facts',
            sourceAndromeda: 'NASA Andromeda Galaxy', sourceNote: 'Distances are rounded teaching values. The route is a visual scale model, not a navigational ephemeris.',
            routeMap: 'Interactive cosmic scale map', earth: 'Earth', moon: 'Moon', sun: 'Sun', neptune: 'Neptune',
            heliopause: 'Heliopause', proxima: 'Proxima Centauri', center: 'Milky Way centre', andromeda: 'Andromeda Galaxy',
            earthDistance: 'Our home', moonDistance: '384,400 km', sunDistance: '1 AU · 149.6 million km',
            neptuneDistance: '≈30.1 AU · 4.50 billion km', heliopauseDistance: '≈120 AU · 18.0 billion km',
            proximaDistance: '4.246 light-years', centerDistance: '26,670 light-years', andromedaDistance: '2.54 million light-years',
            earthLight: 'Now', moonLight: '1.28 seconds', sunLight: '8 min 20 sec', neptuneLight: '4 h 10 min',
            heliopauseLight: '16 h 40 min', proximaLight: '4.246 years', centerLight: '26,670 years', andromedaLight: '2.54 million years',
            earthContext: 'Earth is our starting point. The blue rim is a thin layer of atmosphere.', moonContext: 'A radio signal takes about 2.6 seconds to reach the Moon and return.', sunContext: 'Sunlight takes a little over eight minutes to reach Earth.', neptuneContext: 'The farthest major planet. A message there takes more than four hours one way.',
            heliopauseContext: 'Voyager 1 crossed this boundary in 2012, leaving the Sun’s particle bubble.', proximaContext: 'The nearest star beyond the Sun appears as it was just over four years ago.', centerContext: 'The centre of our galaxy, hidden behind dust and about 26,670 light-years away.', andromedaContext: 'The nearest large galaxy. Its light shows Andromeda as it was 2.54 million years ago.',
            routeStep: 'Route stop', lightFrom: 'Light from this stop', reached: 'You reached the edge of the route.'
        },
        zh: {
            gravityLink: '太阳消失多久后，地球才会受到影响？',
            brand: '三维太阳系', passport: '探索护照', pageNav: '页面导航', routeLabel: '宇宙路线', speedControl: '播放速度', progressControl: '旅程进度', eyebrow: '走出太阳系',
            title: '宇宙尺度之旅', lead: '从蓝色地球向外拉远，感受距离如何改变。这段引导式尺度模型会穿过太阳系、恒星之间的空间，抵达银河系和邻近星系。',
            routeEyebrow: '旅程路线', routeHeading: '八个距离节点', scaleNoteTitle: '对数尺度视图',
            scaleNote: '每一站对应一个视野范围。在相邻两站之间，进度条每移动相同的距离，视野就按相同比例变化。',
            stageEyebrow: '读懂距离', stageHeading: '从一个世界到一个星系',
            distanceFromEarthLabel: '距地球（近似）', distanceFromSunLabel: '距太阳（近似）', lightLabel: '光行时间', contextLabel: '你正在看到什么',
            previous: '上一个', play: '播放旅程', pause: '暂停', replay: '重新播放', next: '下一个',
            speedLabel: '速度', progressLabel: '旅程进度', complete: '旅程完成',
            current: '当前节点', factsEyebrow: '为什么选择这些节点', factsHeading: '把宇宙尺度装进脑海',
            factsText: '比例尺表示投影到屏幕上的距离。地图下方列出所选天体的近似距离，以及光走完这段距离所需的时间。',
            sourcesLabel: '资料来源', sourceSolar: 'NASA 太阳系', sourceVoyager: 'NASA 旅行者号资料',
            sourceAndromeda: 'NASA 仙女座星系', sourceNote: '距离为四舍五入的教学数值。路线是视觉尺度模型，不是导航星历。',
            routeMap: '可交互的宇宙尺度地图', earth: '地球', moon: '月球', sun: '太阳', neptune: '海王星',
            heliopause: '日球层顶', proxima: '比邻星', center: '银河系中心', andromeda: '仙女座星系',
            earthDistance: '我们的家园', moonDistance: '38.44 万千米', sunDistance: '1 天文单位 · 1.496 亿千米',
            neptuneDistance: '约 30.1 天文单位 · 45.0 亿千米', heliopauseDistance: '约 120 天文单位 · 180 亿千米',
            proximaDistance: '4.246 光年', centerDistance: '26,670 光年', andromedaDistance: '254 万光年',
            earthLight: '现在', moonLight: '1.28 秒', sunLight: '8 分 20 秒', neptuneLight: '4 小时 10 分',
            heliopauseLight: '16 小时 40 分', proximaLight: '4.246 年', centerLight: '26,670 年', andromedaLight: '254 万年',
            earthContext: '旅程从地球出发。沿着蓝色地平线，可以看到薄薄的大气层。', moonContext: '无线电信号从地球到月球再返回，大约需要 2.6 秒。',
            sunContext: '阳光需要八分多钟才能抵达地球。', neptuneContext: '距离太阳最远的大行星，单程信息需要四个多小时。',
            heliopauseContext: '旅行者一号在 2012 年越过这道边界，离开太阳的粒子泡。', proximaContext: '比邻星是离太阳最近的恒星。我们现在看到的是它四年多以前的样子。',
            centerContext: '银河系的中心藏在尘埃之后，距离我们约 26,670 光年。', andromedaContext: '最近的大型星系，它的光让我们看到 254 万年前的仙女座。',
            routeStep: '路线节点', lightFrom: '从这里出发的光', reached: '你已抵达路线的尽头。'
        },
        pt: {
            gravityLink: 'Quanto tempo levaria para a Terra sentir o desaparecimento do Sol?',
            brand: 'Sistema Solar 3D', passport: 'Passaporte espacial', pageNav: 'Navegação da página', routeLabel: 'Rota cósmica', speedControl: 'Velocidade de reprodução', progressControl: 'Progresso da viagem', eyebrow: 'ALÉM DO SISTEMA SOLAR',
            title: 'Viagem pela escala cósmica', lead: 'Afaste-se do nosso planeta azul e sinta as distâncias mudarem. Este modelo guiado atravessa o Sistema Solar, o espaço entre estrelas e a vizinhança das galáxias.',
            routeEyebrow: 'A ROTA', routeHeading: 'Oito distâncias', scaleNoteTitle: 'Uma visão logarítmica',
            scaleNote: 'Cada parada tem seu campo de visão. Entre duas paradas, passos iguais na barra ampliam a escala pelo mesmo fator.',
            stageEyebrow: 'LEIA A DISTÂNCIA', stageHeading: 'De um mundo a uma galáxia',
            distanceFromEarthLabel: 'Distância aproximada da Terra', distanceFromSunLabel: 'Distância aproximada do Sol', lightLabel: 'Tempo de viagem da luz', contextLabel: 'O que você está vendo',
            previous: 'Anterior', play: 'Iniciar viagem', pause: 'Pausar', replay: 'Repetir', next: 'Próximo',
            speedLabel: 'Velocidade', progressLabel: 'Progresso da viagem', complete: 'Viagem concluída',
            current: 'Parada atual', factsEyebrow: 'POR QUE ESTAS PARADAS', factsHeading: 'Uma escala que cabe na cabeça',
            factsText: 'A régua mostra distâncias projetadas na tela. Abaixo do mapa, veja a distância aproximada do objeto selecionado e quanto tempo a luz leva para percorrê-la.',
            sourcesLabel: 'Fontes', sourceSolar: 'Sistema Solar da NASA', sourceVoyager: 'Fatos da Voyager pela NASA',
            sourceAndromeda: 'Galáxia de Andrômeda pela NASA', sourceNote: 'Distâncias arredondadas para ensino. A rota é um modelo visual, não uma efeméride de navegação.',
            routeMap: 'Mapa interativo da escala cósmica', earth: 'Terra', moon: 'Lua', sun: 'Sol', neptune: 'Netuno',
            heliopause: 'Heliopausa', proxima: 'Proxima Centauri', center: 'Centro da Via Láctea', andromeda: 'Galáxia de Andrômeda',
            earthDistance: 'Nossa casa', moonDistance: '384.400 km', sunDistance: '1 UA · 149,6 milhões de km',
            neptuneDistance: '≈30,1 UA · 4,50 bilhões de km', heliopauseDistance: '≈120 UA · 18,0 bilhões de km',
            proximaDistance: '4,246 anos-luz', centerDistance: '26.670 anos-luz', andromedaDistance: '2,54 milhões de anos-luz',
            earthLight: 'Agora', moonLight: '1,28 segundo', sunLight: '8 min 20 s', neptuneLight: '4 h 10 min',
            heliopauseLight: '16 h 40 min', proximaLight: '4,246 anos', centerLight: '26.670 anos', andromedaLight: '2,54 milhões de anos',
            earthContext: 'A viagem começa na Terra. A borda azul é uma fina camada de atmosfera.', moonContext: 'Um sinal de rádio leva cerca de 2,6 segundos para ir até a Lua e voltar.',
            sunContext: 'A luz solar leva pouco mais de oito minutos para chegar à Terra.', neptuneContext: 'O planeta principal mais distante. Uma mensagem leva mais de quatro horas em um sentido.',
            heliopauseContext: 'A Voyager 1 cruzou este limite em 2012, deixando a bolha de partículas do Sol.', proximaContext: 'Vemos a estrela mais próxima do Sol como era há pouco mais de quatro anos.',
            centerContext: 'O centro da nossa galáxia, escondido atrás de poeira e a cerca de 26.670 anos-luz.', andromedaContext: 'A grande galáxia mais próxima. Sua luz mostra Andrômeda como era há 2,54 milhões de anos.',
            routeStep: 'Parada da rota', lightFrom: 'Luz desta parada', reached: 'Você chegou ao fim da rota.'
        },
        es: {
            gravityLink: '¿Cuánto tardaría la Tierra en sentir la desaparición del Sol?',
            brand: 'Sistema Solar 3D', passport: 'Pasaporte espacial', pageNav: 'Navegación de la página', routeLabel: 'Ruta cósmica', speedControl: 'Velocidad de reproducción', progressControl: 'Progreso del viaje', eyebrow: 'MÁS ALLÁ DEL SISTEMA SOLAR',
            title: 'Viaje por la escala cósmica', lead: 'Aléjate de nuestro planeta azul y siente cómo cambian las distancias. Este modelo guiado cruza el Sistema Solar, el espacio entre estrellas y el vecindario de las galaxias.',
            routeEyebrow: 'LA RUTA', routeHeading: 'Ocho distancias', scaleNoteTitle: 'Una vista logarítmica',
            scaleNote: 'Cada parada tiene un campo de visión. Entre dos paradas, pasos iguales en la barra cambian la escala por el mismo factor.',
            stageEyebrow: 'LEE LA DISTANCIA', stageHeading: 'De un mundo a una galaxia',
            distanceFromEarthLabel: 'Distancia aproximada desde la Tierra', distanceFromSunLabel: 'Distancia aproximada desde el Sol', lightLabel: 'Tiempo de viaje de la luz', contextLabel: 'Qué estás viendo',
            previous: 'Anterior', play: 'Reproducir viaje', pause: 'Pausar', replay: 'Repetir', next: 'Siguiente',
            speedLabel: 'Velocidad', progressLabel: 'Progreso del viaje', complete: 'Viaje completado',
            current: 'Parada actual', factsEyebrow: 'POR QUÉ ESTAS PARADAS', factsHeading: 'Una escala que cabe en la mente',
            factsText: 'La regla muestra distancias proyectadas en la pantalla. Bajo el mapa se indica la distancia aproximada al objeto elegido y el tiempo que tarda la luz en recorrerla.',
            sourcesLabel: 'Fuentes', sourceSolar: 'Sistema Solar de NASA', sourceVoyager: 'Datos de Voyager de NASA',
            sourceAndromeda: 'Galaxia de Andrómeda de NASA', sourceNote: 'Distancias redondeadas para enseñar. La ruta es un modelo visual, no una efeméride de navegación.',
            routeMap: 'Mapa interactivo de escala cósmica', earth: 'Tierra', moon: 'Luna', sun: 'Sol', neptune: 'Neptuno',
            heliopause: 'Heliopausa', proxima: 'Próxima Centauri', center: 'Centro de la Vía Láctea', andromeda: 'Galaxia de Andrómeda',
            earthDistance: 'Nuestro hogar', moonDistance: '384.400 km', sunDistance: '1 UA · 149,6 millones de km',
            neptuneDistance: '≈30,1 UA · 4.500 millones de km', heliopauseDistance: '≈120 UA · 18.000 millones de km',
            proximaDistance: '4,246 años luz', centerDistance: '26.670 años luz', andromedaDistance: '2,54 millones de años luz',
            earthLight: 'Ahora', moonLight: '1,28 segundos', sunLight: '8 min 20 s', neptuneLight: '4 h 10 min',
            heliopauseLight: '16 h 40 min', proximaLight: '4,246 años', centerLight: '26.670 años', andromedaLight: '2,54 millones de años',
            earthContext: 'El viaje empieza en la Tierra. El borde azul es una fina capa de atmósfera.', moonContext: 'Una señal de radio tarda unos 2,6 segundos en ir a la Luna y volver.',
            sunContext: 'La luz del Sol tarda algo más de ocho minutos en llegar a la Tierra.', neptuneContext: 'El planeta principal más lejano. Un mensaje tarda más de cuatro horas en un sentido.',
            heliopauseContext: 'La Voyager 1 cruzó este límite en 2012 y dejó la burbuja de partículas del Sol.', proximaContext: 'Vemos la estrella más cercana al Sol tal como era hace algo más de cuatro años.',
            centerContext: 'El centro de nuestra galaxia, oculto tras polvo y a unos 26.670 años luz.', andromedaContext: 'La gran galaxia más cercana. Su luz muestra Andrómeda tal como era hace 2,54 millones de años.',
            routeStep: 'Parada de la ruta', lightFrom: 'Luz desde esta parada', reached: 'Has llegado al final de la ruta.'
        }
    };

    const stops = [
        { id: 'earth', key: 'earth', distanceKey: 'earthDistance', lightKey: 'earthLight', contextKey: 'earthContext' },
        { id: 'moon', key: 'moon', distanceKey: 'moonDistance', lightKey: 'moonLight', contextKey: 'moonContext' },
        { id: 'sun', key: 'sun', distanceKey: 'sunDistance', lightKey: 'sunLight', contextKey: 'sunContext' },
        { id: 'neptune', key: 'neptune', distanceKey: 'neptuneDistance', distanceReference: 'sun', lightKey: 'neptuneLight', contextKey: 'neptuneContext' },
        { id: 'heliopause', key: 'heliopause', distanceKey: 'heliopauseDistance', distanceReference: 'sun', lightKey: 'heliopauseLight', contextKey: 'heliopauseContext' },
        { id: 'proxima', key: 'proxima', distanceKey: 'proximaDistance', lightKey: 'proximaLight', contextKey: 'proximaContext' },
        { id: 'center', key: 'center', distanceKey: 'centerDistance', lightKey: 'centerLight', contextKey: 'centerContext' },
        { id: 'andromeda', key: 'andromeda', distanceKey: 'andromedaDistance', lightKey: 'andromedaLight', contextKey: 'andromedaContext' }
    ];
    const byId = id => document.getElementById(id);
    const routeList = byId('cosmic-stop-list');
    const canvas = byId('cosmic-canvas');
    const runtime = window.SiteAnalytics?.monitor?.('journey');
    let progress = 0;
    let playing = false, direction = 1;
    let lastCompletedDay;
    let journeyExited = false;
    let journeyInteracted = false;
    let raf = 0;
    let lastFrame = 0;
    let lastRenderedIndex = -1;
    let renderedComplete = false;
    let lastRenderedLanguage = '';

    function language() {
        return window.SiteLanguage?.read?.() || 'en';
    }
    function label(key) {
        return labels[language()]?.[key] || SiteLanguage.t(labels.en[key] || t(key));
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

    const query=new URLSearchParams(location.search);
    const firstDate=Number(query.get('jd'));
    const dated=firstDate>=1721425.5&&firstDate<2817152.5;
    const calendar=dated&&query.get('calendar')!=='off';
    const jd=dated?firstDate:Date.now()/86400000+2440587.5;
    const epoch=new Date((jd-2440587.5)*86400000);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const source=query.get('from');
    const host=window.frameElement?.id==='scale-viewport'?window.frameElement:null;
    function publish(){
        host?.dispatchEvent(new Event('scalechange'));
    }
    const m33=query.get('stop')==='triangulum'||query.get('focus')==='TriangulumGalaxy';
    const focus=m33?'TriangulumGalaxy':query.get('focus')||'';
    // M33 and M31 share the same scale. Keep the original eight stops and
    // existing shared links, but honour the galaxy chosen in the Local Group.
    if(m33)stops[7]={id:'triangulum',key:'triangulumFull',distanceKey:'triangulumDistance',
        lightKey:'triangulumLight',contextKey:'triangulumContext'};
    const solarNames=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'];
    const groupNames=['AndromedaGalaxy','TriangulumGalaxy','LMC','SMC','pair'];
    function restoreGroupRoute(p){
        const route=query.get('groupTarget');
        if(source!=='group'||!(groupNames.includes(route)||route==='m31m33'))return;
        p.set('target',route);
        if(query.get('groupReverse')==='1')p.set('reverse','1');
    }
    const nebulaNames=['CrabNebula','OrionNebula','HorseheadNebula','CosmicCliffs','PillarsOfCreation','RingNebula','ButterflyNebula','Westerlund2','OmegaCentauri','CassiopeiaA'];
    let zoomed=query.get('view')==='zoom',scene,glide=null,pendingSave,previousBand;
    const ui=key=>byId('z-'+key);
    function updateUrl(){
        const url=new URL(location.href);
        const index=activeIndex();
        url.searchParams.set('stop',stops[index].id);
        if(m33)url.searchParams.set('focus',focus);
        if(Math.abs(progress*7-index)<1e-7)url.searchParams.delete('progress');
        else url.searchParams.set('progress',String(Number(progress.toFixed(7))));
        if(zoomed)url.searchParams.set('view','zoom');else url.searchParams.delete('view');
        url.searchParams.set('jd',jd.toFixed(6));
        if(!calendar)url.searchParams.set('calendar','off');
        scene.save(url);
        if(zoomed)byId('zoom-open').href=destination(band()[1]);
        if(url.href!==location.href){
            history.replaceState(history.state,'',url);
            publish();
        }
    }
    function remember(){
        clearTimeout(pendingSave);
        pendingSave=setTimeout(updateUrl,160);
    }
    function makeReturn(){
        const p=new URLSearchParams({lang:language()});
        let name='solar',path='./';
        if(source==='gallery'){
            name='gallery';p.set('deep','1');
        }else if(source==='nearby'){
            path='nearby-stars.html';name='nearby';p.set('from','gallery');
            if(Object.hasOwn(NearbyCatalog.byId,focus))p.set('focus',focus);
        }else if(source==='galaxy'){
            path='nearby-stars.html';name='galaxy';p.set('view','galaxy');p.set('from','gallery');
            if(['sun','center','edge',...nebulaNames].includes(focus))p.set('stop',focus);
        }else if(source==='group'){
            path='local-group.html';name='group';p.set('from','gallery');
            if(groupNames.includes(focus))p.set('target',focus);
            restoreGroupRoute(p);
        }else if(solarNames.includes(focus))p.set('focus',focus);
        if(name==='gallery'&&solarNames.includes(focus))p.set('focus',focus);
        if((name==='solar'||name==='gallery')&&calendar)p.set('date',epoch.toISOString());
        const back=document.querySelector('.cosmic-home');
        back.href=path+'?'+p;
        back.lastElementChild.textContent=zoomed?t(name):label('brand');
        back.setAttribute('aria-label',back.lastElementChild.textContent);
    }
    function destination(target){
        const p=new URLSearchParams({lang:language()});
        let file='./';
        if(target==='solar'){
            const id=({earth:'Earth',moon:'Moon',earthOrbit:'Earth',neptune:'Neptune',kuiper:'Neptune'})[band()[0]]||'Sun';
            if(calendar)p.set('date',epoch.toISOString());
            p.set('focus',source==='solar'&&solarNames.includes(focus)&&!journeyInteracted?focus:id);
        }else{
            const u=new URL(location.href);
            scene.save(u);
            p.set('from','zoom');
            p.set('zp',progress.toFixed(7));
            if(['solar','gallery','nearby','galaxy','group'].includes(source))p.set('zfrom',source);
            if(focus)p.set('zfocus',focus.slice(0,64));
            p.set('zjd',jd.toFixed(6));
            if(!calendar)p.set('zcalendar','off');
            if(u.searchParams.has('labels'))p.set('zl','off');
            for(const [src,key] of [['yaw','zy'],['tilt','zt']])if(u.searchParams.has(src))p.set(key,u.searchParams.get(src));
            if(target==='nearby'||target.startsWith('nearby:')){
                file='nearby-stars.html';
                const id=target.split(':')[1]||focus;
                p.set('focus',Object.hasOwn(NearbyCatalog.byId,id)?id:'ProximaCentauri');
            }else if(target.startsWith('group')){
                file='local-group.html';
                p.set('target',target.split(':')[1]||(groupNames.includes(focus)?focus:'AndromedaGalaxy'));
                if(!target.includes(':'))restoreGroupRoute(p);
            }else{
                file='nearby-stars.html';p.set('view','galaxy');
                if(target.startsWith('nebula:'))p.set('stop',target.split(':')[1]);
                else if(target==='core')p.set('stop','center');
                else if(source==='galaxy'&&['sun','edge','center',...nebulaNames].includes(focus))p.set('stop',focus);
            }
        }
        return file+'?'+p;
    }
    // Extra labels appear between the eight guide stops. The readout still
    // refers to the selected landmark, never to instantaneous camera speed.
    function band(){
        const au=spanAt(progress),ly=au/LY;
        if(au<.0017)return ['earth','solar'];
        if(au<.085)return ['moon','solar'];
        if(au<1.6)return ['earthOrbit','solar','orbitNote'];
        if(au<12)return ['sun','solar'];
        if(au<90)return ['neptune','solar'];
        if(au<193)return ['kuiper','solar','kuiperNote'];
        if(au<4200)return ['heliopause','solar'];
        if(ly<9)return ['oort','nearby','oortNote'];
        if(ly<26)return ['proxima','nearby'];
        if(ly<640)return ['nearby','nearby','starNote'];
        if(ly<6000)return ['systems','galaxy','starNote'];
        if(ly<25500)return ['systems','galaxy','discNote'];
        if(ly<325000)return ['galaxy','galaxy','modelNote'];
        if(ly<1900000)return ['satellite','group','satelliteNote'];
        if(ly<2900000)return ['group','group','groupNote'];
        return m33?['triangulum','group','m33Note']:['andromeda','group','groupNote'];
    }
    function updateZoom(force){
        const [titleKey,next,note]=band();
        const bandKey=titleKey+'/'+(note||'');
        const changed=force||previousBand!==bandKey;
        previousBand=bandKey;
        ui('scrub').value=String(Math.round(progress*10000));
        ui('track').style.setProperty('--extent',(progress*100).toFixed(3)+'%');
        if(changed){
            const index=activeIndex();
            document.body.dataset.landmark=titleKey;
            const position=String(index+1).padStart(2,'0')+' / 08';
            byId('zoom-kind').textContent=position+'   ·   '+label('title');
            byId('zoom-title').textContent=t(titleKey);
            const match=stops.find(s=>s.id===titleKey);
            const readout=note?t(note):match?formatStopDistance(match)+(titleKey==='earth'?'':'  ·  '+label('lightLabel')+' '+label(match.lightKey)):'';
            byId('zoom-describe').textContent=readout;
            ui('scrub').setAttribute('aria-valuetext',position+' · '+t(titleKey));
            byId('zoom-open').firstElementChild.textContent=t(next);
            byId('zoom-open').href=destination(next);
            for(const dir of [-1,1]){
                const button=ui(dir<0?'reverse':'play'),active=playing&&dir===direction;
                const key=active?'pause':dir<0?'inward':progress>=1?'replay':'outward';
                button.lastElementChild.textContent=t(key);
                button.setAttribute('aria-label',t(key));
                button.title=t(key);
                button.classList.toggle('current',dir===(playing?direction:progress===1?-1:1));
                button.querySelector('use').setAttribute('href',active?'#zi-pause':'#zi-play');
            }
            for(const el of ui('dots').children){
                el.setAttribute('aria-current',+el.dataset.index===index?'step':'false');
            }
        }
        for(const el of ui('dots').children)el.classList.toggle('passed',+el.dataset.index<=progress*7+.00001);
        ui('reverse').disabled=ui('prev').disabled=byId('zoom-in').disabled=progress<=0;
        ui('next').disabled=byId('zoom-out').disabled=progress>=1;
        return changed;
    }
    function translateZoom(){
        document.querySelectorAll('[data-zoom]').forEach(el=>el.textContent=t(el.dataset.zoom));
        document.querySelectorAll('[data-zlabel]').forEach(el=>{
            el.setAttribute('aria-label',t(el.dataset.zlabel));el.title=t(el.dataset.zlabel);
        });
        for(const el of ui('dots').children){
            const i=Number(el.dataset.index);
            el.firstElementChild.textContent=t(stops[i].id);
            el.setAttribute('aria-label',label(stops[i].id));el.title=label(stops[i].id);
        }
        byId('zoom-date').textContent=t('epoch')+' · '+epoch.toLocaleString(SiteLanguage.tag(),{dateStyle:'medium',timeZone:'UTC'})+' UTC';
        makeReturn();
    }
    function resizeCanvas(){scene.resize()}
    function setMode(wide){
        zoomed=wide;
        document.body.classList.toggle('zoom-mode',zoomed);
        render(true);
        resizeCanvas();
        updateUrl();
        if(!wide)canvas.scrollIntoView({block:'center'});
        canvas.focus({preventScroll:true});
    }

    function formatProgressOutput(index) {
        return String(index + 1) + ' / ' + String(stops.length);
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

    function render(force=false,defer=false) {
        const index = activeIndex();
        const lang = language();
        const changed = force || index !== lastRenderedIndex || lang !== lastRenderedLanguage || (progress===1) !== renderedComplete;
        renderedComplete = progress===1;
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang === 'pt' ? 'pt-BR' : lang;
        if (changed) {
            byId('planet-voyage').textContent = SiteLanguage.phrase(["Explore all eight planets","飞越八大行星","Explorar os oito planetas","Explorar los ocho planetas","Khám phá tám hành tinh","Explorer les huit planètes"],lang);
            byId('deep-voyage').textContent = SiteLanguage.phrase(["Fly through star clusters and nebulae","飞入星团和星云","Voar entre aglomerados e nebulosas","Volar entre cúmulos y nebulosas","Bay qua các cụm sao và tinh vân","Traverser des amas et des nébuleuses"],lang);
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
            byId('cosmic-prev').disabled = progress === 0;
            byId('cosmic-next').disabled = progress >= 1;
            lastRenderedIndex = index;
            lastRenderedLanguage = lang;
        }
        byId('cosmic-progress').value = String(Math.round(progress * 1000));
        if(changed)translateZoom();
        const layout=updateZoom(changed);
        scene.draw(progress,layout,defer);
    }

    function stopMotion(){
        runtime?.pause();
        if(raf)cancelAnimationFrame(raf);
        clearTimeout(pendingSave);
        raf=0;playing=false;glide=null;lastFrame=0;
    }
    function pause(){
        if(!playing&&!glide)return;
        stopMotion();render(true);updateUrl();
    }
    function setProgress(value,manual=false){
        const n=Number(value);
        if(!Number.isFinite(n))return;
        if(manual){stopMotion();journeyStart('control')}
        const before=progress;
        progress=clamp(n);
        const finished=progress===1||(playing&&direction<0&&progress===0);
        if(finished){
            stopMotion();
            if(progress===1&&before<1)recordCompletion();
        }
        if(manual||finished)updateUrl();
        render(manual||finished||progress===0||before===0||before===1);
    }
    function frame(time){
        raf=0;
        let rendered=false;
        if(glide){
            const {start,end,duration,wheel}=glide;
            const k=clamp((time-glide.time)/duration);
            if(k>=1){
                glide=null;
                if(wheel){setProgress(end);updateUrl()}
                else setProgress(end,true);
                return;
            }
            // Wheel bursts retarget the same move. Respond immediately to
            // each tick and settle at the product of the requested factors.
            progress=wheel?progressAt(travelAt(start)+(travelAt(end)-travelAt(start))*(1-(1-k)**3)):
                interpolateFlight(start,end,k);
            render();
            rendered=true;
        }else if(playing){
            const speed=Number(byId('cosmic-speed').value)||1;
            const delta=lastFrame?clamp(time-lastFrame,0,100):0;
            lastFrame=time;
            if(delta){setProgress(progressAt(travelAt(progress)+direction*delta*speed/52000));rendered=true}
        }
        if(rendered&&(playing||glide))runtime?.frame(time);
        else if(!playing&&!glide)runtime?.pause();
        if(playing||glide)raf=requestAnimationFrame(frame);
    }
    function seek(value,animate=true,wheel=false){
        stopMotion();
        const end=clamp(value);
        const distance=Math.abs(travelAt(end)-travelAt(progress));
        if(!animate||reduced.matches||distance<.0001){setProgress(end,true);return}
        if(!wheel||!journeyInteracted)journeyStart(wheel?'zoom':'seek');
        glide={start:progress,end,time:performance.now(),duration:wheel?155:290+distance*3980,wheel};
        if(!wheel)render(true);
        raf=requestAnimationFrame(frame);
    }
    function setStop(index){
        if(Number.isFinite(index))seek(index/7,zoomed);
    }
    function step(dir){
        const n=progress*7;
        setStop(dir>0?Math.floor(n+.000001)+1:Math.ceil(n-.000001)-1);
    }
    function togglePlay(dir=playing?direction:1){
        if(playing&&direction===dir){pause();return}
        if(dir<0&&progress<=0)return;
        stopMotion();journeyStart('play');
        if(dir>0&&progress>=1)progress=0;
        direction=dir;
        playing=true;raf=requestAnimationFrame(frame);
        render(true);updateUrl();
    }
    function zoom(factor,wheel=false){
        const base=wheel&&glide?.wheel?glide.end:progress;
        const value=positionAt(spanAt(base)*factor);
        if(wheel&&!reduced.matches){
            if(playing)pause();
            seek(value,true,true);return;
        }
        pause();
        if(!journeyInteracted)journeyStart('zoom');
        if(value===1){if(progress<1)setProgress(1)}
        else{
            const force=progress===1||value===0;
            progress=value;render(force,true);remember();
        }
    }
    function installInput(){
        const touches=new Map();
        let press;
        canvas.addEventListener('wheel',e=>{
            if(!zoomed&&!e.ctrlKey)return;
            e.preventDefault();
            zoom(Math.exp(clamp(e.deltaY*(e.deltaMode ? .11:.0034),-.68,.68)),true);
        },{passive:false});
        canvas.onpointerdown=e=>{
            if(e.button!==0||touches.size>=2)return;
            canvas.setPointerCapture(e.pointerId);
            press=touches.size?null:e;
            touches.set(e.pointerId,e);
        };
        canvas.onpointermove=e=>{
            const old=touches.get(e.pointerId);
            if(!old){
                if(e.pointerType==='mouse')canvas.style.cursor=scene.pick(e.clientX,e.clientY)!==null?'pointer':'';
                return;
            }
            if(press&&Math.hypot(press.clientX-e.clientX,press.clientY-e.clientY)<5)return;
            press=null;
            const other=[...touches.values()].find(p=>p!==old);
            touches.set(e.pointerId,e);
            if(other){
                const gap=p=>Math.max(3,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
                zoom(gap(old)/gap(e));
            }else{
                pause();scene.turn(e.clientX-old.clientX,e.clientY-old.clientY);remember();
            }
        };
        canvas.onpointerup=e=>{
            if(press&&press.pointerId===e.pointerId){
                const hit=scene.pick(e.clientX,e.clientY);
                if(typeof hit==='number')setStop(hit);
                else if(hit){
                    pause();updateUrl();
                    const fallback=()=> (host?parent:window).location.assign(new URL(destination(hit),location.href));
                    const [kind,key]=String(hit).split(':');
                    if((kind==='group'||kind==='nebula')&&key){
                        const origin=[e.clientX,e.clientY];
                        import('./models/galaxy/portals.js?v=2026123102')
                            .then(({openPortal})=>openPortal(key,{lang:language(),origin,source:'cosmic'}))
                            .then(open=>{if(!open)fallback()}).catch(fallback);
                    }else fallback();
                }
                else if(!zoomed)togglePlay();
                else pause();
            }
            if(!press&&touches.size===1&&touches.has(e.pointerId)){
                clearTimeout(pendingSave);updateUrl();
            }
            touches.delete(e.pointerId);press=null;
        };
        canvas.onpointercancel=canvas.onlostpointercapture=e=>{touches.delete(e.pointerId);press=null};
        byId('zoom-in').onclick=()=>seek(positionAt(spanAt(progress)/2.2));
        byId('zoom-out').onclick=()=>seek(positionAt(spanAt(progress)*2.2));
        byId('zoom-reset').onclick=()=>{pause();scene.reset();updateUrl()};
        byId('zoom-labels').onclick=()=>{scene.toggle();updateUrl()};
        document.addEventListener('keydown',e=>{
            if(host&&e.key==='Escape'&&!document.querySelector('dialog[open]')){
                e.preventDefault();
                host.dispatchEvent(new Event('scalereturn'));
                return;
            }
            if(!zoomed||e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open]')||e.target.matches('input,select'))return;
            if(e.key==='ArrowLeft')step(-1);
            else if(e.key==='ArrowRight')step(1);
            else if(e.key==='Home')setStop(0);
            else if(e.key==='End')setStop(7);
            else if(e.key==='+'||e.key==='=')byId('zoom-in').click();
            else if(e.key==='-')byId('zoom-out').click();
            else if(e.key===' '&&!e.target.closest('button,a'))togglePlay();
            else if(e.key==='Escape'){pause();setMode(false)}
            else return;
            e.preventDefault();
        });
    }
    function start(){
        window.SiteAnalytics?.trackOnce?.('cosmic-view','cosmic_journey_view');
        document.body.classList.toggle('zoom-mode',zoomed);
        buildRoute();
        scene=createAtlas(canvas,jd,m33?'TriangulumGalaxy':'AndromedaGalaxy');
        installInput();
        for(let i=0;i<stops.length;i++){
            const el=document.createElement('button');
            el.type='button';el.dataset.index=i;
            el.append(document.createElement('span'));
            el.onclick=()=>setStop(i);
            ui('dots').append(el);
        }
        byId('cosmic-prev').onclick=ui('prev').onclick=()=>step(-1);
        byId('cosmic-next').onclick=ui('next').onclick=()=>step(1);
        byId('cosmic-play').onclick=()=>togglePlay();
        ui('play').onclick=()=>togglePlay(1);
        ui('reverse').onclick=()=>togglePlay(-1);
        for(const slider of [ui('scrub'),byId('cosmic-progress')]){
            slider.oninput=()=>{
                const requested=+slider.value/+slider.max;
                pause();
                if(!journeyInteracted)journeyStart('control');
                setProgress(requested);remember();
            };
            slider.onchange=updateUrl;
        }
        byId('cosmic-speed').onchange=e=>ui('speed').value=e.target.value;
        ui('speed').onchange=e=>byId('cosmic-speed').value=e.target.value;
        byId('zoom-info').onclick=()=>{pause();byId('zoom-notes').showModal()};
        byId('open-zoom').onclick=()=>setMode(true);
        byId('zoom-mode').onclick=()=>setMode(false);
        byId('zoom-open').onclick=e=>{
            pause();updateUrl();
            e.currentTarget.href=destination(band()[1]);
        };
        window.addEventListener('resize',resizeCanvas,{passive:true});
        // Direct links can enter full view after the original guide has laid
        // out. The viewport itself does not resize during this transition.
        if(window.ResizeObserver)new ResizeObserver(resizeCanvas).observe(canvas);
        document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
        window.addEventListener('pagehide',()=>{pause();journeyExit('pagehide')});
        window.addEventListener('pageshow',e=>{if(e.persisted){render(true);resizeCanvas()}});
        const requested=stops.findIndex(s=>s.id===query.get('stop'));
        if(requested>=0)progress=requested/7;
        else if(source==='nearby'&&Object.hasOwn(NearbyCatalog.byId,focus))
            progress=positionAt(Math.max(30,3*NearbyCatalog.byId[focus].ly)*LY);
        else if(m33)progress=1;
        else if(source==='group'&&groupNames.includes(focus))
            progress=positionAt(610000*LY);
        else if(source==='galaxy'&&nebulaNames.includes(focus)){
            const distance=SkyCatalog.findSkyTarget(focus)?.ly;
            if(Number.isFinite(distance))progress=positionAt(2.75*distance*LY);
        }
        else if(source==='solar'&&solarNames.includes(focus)&&focus!=='Earth')
            progress=(solarNames.indexOf(focus)<4?2:3)/7;
        const explicitProgress=query.get('progress');
        const hasProgress=!!explicitProgress?.trim()&&Number.isFinite(Number(explicitProgress));
        if(hasProgress)progress=clamp(Number(explicitProgress));
        // An incoming link is a preview, not a completed passport activity.
        if(host){
            // Only this same-origin host has a live solar scene to return to.
            // All other destinations keep their own top-level address/history.
            for(const link of document.querySelectorAll('a:not([target])'))link.target='_parent';
            document.querySelector('.cosmic-home').addEventListener('click',e=>{
                if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
                e.preventDefault();
                host.dispatchEvent(new Event('scalereturn'));
            });
            function approachStart(pixels){
                if(!pixels)return 0;
                return clamp(positionAt(scene.orbitSpan(pixels))*7-3);
            }
            host.atlas={
                anchor:scene.anchor,
                // These are previews. Neither the passport nor the address
                // should advance while the parent owns the camera.
                approachStart,
                approach(t){progress=(3+t)/7;render(t===1)},
                returnPath(pixels){
                    if(!zoomed)return null;
                    const start=progress;
                    const end=start<2/7?0:Math.min(start,(3+approachStart(pixels))/7);
                    const distance=Math.abs(travelAt(start)-travelAt(end));
                    const straighten=scene.align();
                    document.body.classList.add('returning');
                    return {
                        duration:distance||straighten?280+distance*3070:0,
                        draw(t){
                            straighten?.(t);
                            progress=interpolateFlight(start,end,t);
                            render();
                        }
                    };
                },
                suspend(){window.DeepTrail?.save();stopMotion();journeyExit('return')}
            };
        }
        window.SiteLanguage.bind('lang-toggle',()=>{render(true);resizeCanvas();publish()});
        const saved=window.DeepTrail?.read('cosmic');
        if(saved && Number.isFinite(saved.progress)){
            // On reload deepView can still be the previous throttled sample.
            // Keep the precise URL position, including explicit zero. Browser
            // Back may instead carry a newer pagehide sample from playback.
            const back=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
            if(back||(!hasProgress&&requested<0))progress=clamp(saved.progress);
            direction=saved.direction===-1?-1:1;
            if([...ui('speed').options].some(o=>o.value===saved.speed))
                ui('speed').value=byId('cosmic-speed').value=saved.speed;
            render(true);
        }
        window.DeepTrail?.watch(()=>{
            const u=new URL(location.href);
            scene.save(u);
            u.searchParams.set('stop',stops[activeIndex()].id);
            if(zoomed)u.searchParams.set('view','zoom');else u.searchParams.delete('view');
            return {id:'cosmic',params:Object.fromEntries(u.searchParams),data:{progress,direction,speed:ui('speed').value}};
        });
        document.body.dataset.scene='ready';
    }

    window.CosmicJourney=Object.freeze({setStop,setProgress,play:togglePlay,getProgress:()=>progress});
    start();
}());
