// Each activity earns credit only when its interaction actually happens.
(function(root){
    'use strict';
    const titles = {
        'lab:jump': ['A leap in low gravity','低重力跳跃','Um salto em baixa gravidade','Un salto con poca gravedad'],
        'lab:light': ['Race a ray of light','跟着一束光出发','Uma corrida com a luz','Una carrera con la luz'],
        'lab:mass': ['Change the Sun’s pull','改变太阳的引力','Mude a gravidade do Sol','Cambia la gravedad del Sol'],
        'lab:eclipse': ['Line up an eclipse','排一次日月食','Alinhe os astros','Alinea los astros'],
        'lab:seasons': ['A year on a tilted axis','倾斜地轴上的一年','Um ano com o eixo inclinado','Un año con el eje inclinado'],
        'lab:volume': ['Which world fits inside?','行星能装下多少颗地球','Qual planeta cabe no outro?','¿Qué planeta cabe dentro del otro?'],
        'event:view': ['Visit a date in the sky','赴一场天象之约','Uma data no céu','Una cita en el cielo'],
        'voyage:beyond': ['Beyond the Milky Way','飞出银河系','Além da Via Láctea','Más allá de la Vía Láctea'],
        'sandbox:save': ['Design a planetary system','设计一个行星系统','Crie um sistema planetário','Crea un sistema planetario'],
        'whatif:sun': ['What if the Sun vanished?','假如太阳消失？','E se o Sol desaparecesse?','¿Y si desapareciera el Sol?'],
        'whatif:moons': ['Give Earth two moons','给地球加上第二颗月亮','Dê duas luas à Terra','Dale dos lunas a la Tierra'],
        'whatif:jupiter': ['Replace Jupiter with a star','把木星换成恒星','Substitua Júpiter por uma estrela','Sustituye Júpiter por una estrella'],
        'whatif:mass': ['Change the Sun’s mass','改变太阳质量','Mude a massa do Sol','Cambia la masa del Sol'],
        'note:moon': ['Crater country · Moon','月球 · 环形山之间','Lua · Entre crateras','Luna · Entre cráteres'],
        'note:mars': ['Layers of Mars','火星 · 阅读岩层','Marte · Camadas de rocha','Marte · Capas de roca'],
        'note:venus': ['Below the clouds · Venus','金星 · 云层之下','Vênus · Sob as nuvens','Venus · Bajo las nubes'],
        'note:mercury': ['Mercury at the terminator','水星 · 晨昏交界','Mercúrio · Entre dia e noite','Mercurio · Entre el día y la noche'],
        'note:jupiter': ['Dive into Jupiter','木星 · 深入大气','Mergulho em Júpiter','Inmersión en Júpiter'],
        'note:saturn': ['Inside Saturn’s rings','土星 · 穿越冰环','Saturno · Dentro dos anéis','Saturno · Dentro de los anillos'],
        'note:uranus': ['The tilted rings of Uranus','天王星 · 倾斜的暗环','Os anéis inclinados de Urano','Los anillos inclinados de Urano'],
        'note:neptune': ['Storm flight · Neptune','海王星 · 追逐风暴','Netuno · Voo na tempestade','Neptuno · Vuelo en la tormenta']
    };
    const instructions = {
        note: ['Follow the amber markers to a stop and open a field note. You can revisit a discovery.',
            '沿着金色引导点到达任意一站，打开一条探索手记。重读已发现的手记也算完成。',
            'Siga os pontos âmbar até uma parada e abra uma nota de campo. Reler uma descoberta também vale.',
            'Sigue los puntos ámbar hasta una parada y abre una nota de campo. También puedes releer un descubrimiento.'],
        event: ['Choose an eclipse or opposition in the calendar and open its date in the 3D explorer.',
            '在天文日历中选一次日月食或行星冲日，在三维模拟器中打开当天的太阳系。',
            'Escolha um eclipse ou uma oposição no calendário e abra a data no simulador 3D.',
            'Elige un eclipse o una oposición en el calendario y abre la fecha en el simulador 3D.'],
        sandbox: ['Start with a preset or launch a planet. Save the system in a local slot.',
            '选一个预设或发射一颗行星，再把作品保存到本机存档槽。',
            'Use uma cena pronta ou lance um planeta. Salve o sistema em um espaço local.',
            'Usa un escenario o lanza un planeta. Guarda el sistema en un espacio local.'],
        voyage: ['Travel to the Andromeda Galaxy. Play the route or move through the stops yourself.',
            '抵达仙女座星系。可以播放整段旅程，也可以手动逐站前进。',
            'Chegue à galáxia de Andrômeda. Reproduza a viagem ou avance pelas paradas.',
            'Llega a la galaxia de Andrómeda. Reproduce el viaje o avanza por las paradas.'],
        jump: ['Start a jump and compare how long the same push keeps you off the ground.',
            '启动跳跃实验，比较相同起跳速度下的腾空时间。',
            'Inicie o salto e compare o tempo no ar com o mesmo impulso.',
            'Inicia el salto y compara el tiempo en el aire con el mismo impulso.'],
        light: ['Start the light pulse and watch the clock count the trip from the Sun.',
            '发出光脉冲，观察它从太阳出发需要飞行多久。',
            'Inicie o pulso de luz e acompanhe no relógio a viagem desde o Sol.',
            'Lanza el pulso de luz y observa en el reloj el viaje desde el Sol.'],
        mass: ['Run the solar mass experiment and watch how gravity changes the orbit.',
            '运行太阳质量实验，观察引力如何改变轨道。',
            'Inicie o experimento da massa solar e veja como a gravidade muda a órbita.',
            'Inicia el experimento de masa solar y observa cómo cambia la órbita.'],
        eclipse: ['Use the alignment button in the eclipse lab. Watch the shadow move into place.',
            '在日月食实验中按下对齐按钮，观察阴影如何落到目标上。',
            'Use o botão de alinhamento no experimento de eclipses e observe a sombra.',
            'Usa el botón de alineación en el experimento de eclipses y observa la sombra.'],
        seasons: ['Start the seasons experiment and follow the sunlight as Earth circles the Sun.',
            '启动四季实验，观察地球绕太阳运行时两半球的光照变化。',
            'Inicie o experimento das estações e acompanhe a luz ao longo da órbita terrestre.',
            'Inicia el experimento de estaciones y sigue la luz a lo largo de la órbita terrestre.'],
        volume: ['Swap the two worlds in the volume lab and compare their diameter and volume ratios.',
            '在体积实验中交换两颗行星，比较直径比和体积比。',
            'Troque os planetas no experimento de volume e compare as razões de diâmetro e volume.',
            'Intercambia los planetas en el experimento de volumen y compara las razones de diámetro y volumen.'],
        whatif: ['Play the experiment from start to finish and compare the changed path with the original orbit.',
            '从头到尾播放实验，比较改变后的轨迹与原来的轨道。',
            'Execute o experimento do início ao fim e compare a trajetória alterada com a órbita original.',
            'Reproduce el experimento de principio a fin y compara la trayectoria cambiada con la órbita original.']
    };
    function get(language, progress = root.OrbitProgress.snapshot()) {
        const index = {en:0,zh:1,pt:2,es:3}[language] || 0;
        const [type,id] = progress.task.split(':');
        const paths = {lab:'experiments.html#'+id, note:id==='moon'?'moon.html':id+'-expedition.html',
            event:'today.html#events', voyage:'cosmic-journey.html', sandbox:'gravity-sandbox.html', whatif:'what-if.html#'+id};
        const title = titles[progress.task];
        const body = instructions[type==='lab'?id:type];
        return {title:root.SiteLanguage?.phrase?.(title,language) || title[index],body:root.SiteLanguage?.phrase?.(body,language) || body[index],
            href:paths[type],done:progress.done,type,id};
    }
    root.OrbitMissions = Object.freeze({get});
})(globalThis);
