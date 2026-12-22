// Each plate has its own frame. Fractions locate details within that image,
// not on an aligned sky map. Field dimensions are in arcminutes.
const hubble='https://esahubble.org/images/';
const plate=(id,label,camera,field,credit,caption,details)=>({
    id,label,camera,field,credit,caption,details,
    url:(id.startsWith('weic')?'https://esawebb.org/images/':id.startsWith('eso')?'https://www.eso.org/public/images/':hubble)+id+'/'
});
export const targets={
 HorseheadNebula:{
    name:['Horsehead Nebula','马头星云','Nebulosa Cabeça de Cavalo','Nebulosa Cabeza de Caballo'],
    code:'BARNARD 33',ly:1300,mb:2.5,
    type:['Dark nebula','暗星云','Nebulosa escura','Nebulosa oscura'],
    plates:[
        plate('heic1307a','Hubble','Hubble · WFC3','5.78′ × 6.04′',
            'NASA, ESA, and the Hubble Heritage Team (AURA/STScI)',
            ['Infrared light reveals folds in the dust. Follow the bright rim from the muzzle across the crest.',
             '红外观测让尘埃中的褶皱显现出来。沿着马鼻上方的亮边，可以一直看到马头顶部。',
             'O infravermelho revela dobras na poeira. Siga a borda brilhante do focinho até o topo da cabeça.',
             'El infrarrojo revela pliegues en el polvo. Sigue el borde brillante desde el hocico hasta la cresta.'],
            [
                [.34,.16,3.4,['Illuminated crest','发亮的顶缘','Crista iluminada','Cresta iluminada']],
                [.19,.44,3.7,['The muzzle','马鼻轮廓','O focinho','El hocico']],
                [.73,.45,4.2,['Dust folds','层叠的尘埃','Dobras de poeira','Pliegues de polvo']]
            ]),
        plate('weic2411a','Webb','Webb · NIRCam','2.13′ × 2.14′',
            'ESA/Webb, NASA, CSA, K. Misselt (University of Arizona) and A. Abergel (IAS/University Paris-Saclay, CNRS)',
            ['Webb frames just the top of the Horsehead. Look for the thin blue edge below the bright star.',
             '韦布把镜头对准马头顶部。亮星下方那道纤细的蓝色弧线，就是云柱被照亮的边缘。',
             'O Webb mostra apenas o topo da cabeça. Procure a fina borda azul abaixo da estrela brilhante.',
             'Webb muestra solo la parte superior de la cabeza. Busca el fino borde azul bajo la estrella brillante.'],
            [
                [.45,.7,2.1,['Blue rim','蓝色弧线','Borda azul','Borde azul']],
                [.43,.16,2.6,['Star and spikes','亮星与衍射尖峰','Picos de difração','Picos de difracción']],
                [.82,.45,3.1,['Background spiral','背景旋涡星系','Espiral ao fundo','Espiral de fondo']]
            ])
    ]
 },
 Westerlund2:{
    name:['Westerlund 2','韦斯特卢德 2 星团','Westerlund 2','Westerlund 2'],
    code:'WD 2  /  RCW 49',ly:20000,mb:3.4,
    type:['Open cluster','疏散星团','Aglomerado aberto','Cúmulo abierto'],
    plates:[
        plate('heic1509a','Hubble','Hubble · ACS + WFC3','7.44′ × 5.57′',
            'NASA, ESA, the Hubble Heritage Team (STScI/AURA), A. Nota (ESA/STScI), and the Westerlund 2 Science Team',
            ['Find the young stars just right of centre. This region combines visible and near-infrared light, revealing stars behind the dust.',
             '画面中央偏右是密集的年轻恒星。这一带结合了可见光和近红外观测，能看到尘埃背后的星星。',
             'À direita do centro estão as estrelas jovens. A luz visível e o infravermelho próximo revelam estrelas atrás da poeira.',
             'Las estrellas jóvenes están a la derecha del centro. La luz visible y el infrarrojo cercano revelan estrellas tras el polvo.'],
            [
                [.575,.43,4.8,['Young stars','年轻的恒星','Estrelas jovens','Estrellas jóvenes']],
                [.45,.66,4.1,['Dust pillars','尘埃柱','Pilares de poeira','Pilares de polvo']],
                [.21,.47,3.4,['Glowing gas','发光的气体','Gás luminoso','Gas luminoso']]
            ]),
        plate('heic1509b','DSS 2','Digitized Sky Survey 2','83.73′ × 72.45′',
            'NASA, ESA, Digitized Sky Survey 2',
            ['This ground-based view spans over ten times the width of the Hubble image. The cluster lies in the small bright cloud near the middle.',
             '这张地面巡天图的视场宽度超过哈勃主图的十倍。星团藏在中央附近那一小片亮云里。',
             'Este campo terrestre é mais de dez vezes mais largo que o do Hubble. O aglomerado fica na pequena nuvem brilhante perto do centro.',
             'Esta vista terrestre es más de diez veces más ancha que la del Hubble. El cúmulo está en la pequeña nube brillante cerca del centro.'],
            [
                [.46,.46,3.1,['RCW 49','RCW 49','RCW 49','RCW 49']],
                [.28,.44,2.6,['Sweeping arc','弧状云带','Arco extenso','Arco extenso']],
                [.72,.75,2.3,['Star field','周围星野','Campo estelar','Campo estelar']]
            ])
    ]
 },
 ButterflyNebula:{
    name:['Butterfly Nebula','蝴蝶星云','Nebulosa da Borboleta','Nebulosa de la Mariposa'],
    code:'NGC 6302',ly:3800,mb:3.6,
    type:['Planetary nebula','行星状星云','Nebulosa planetária','Nebulosa planetaria'],
    plates:[
        plate('heic0910h','Hubble 2009','Hubble · WFC3','2.35′ × 2.74′',
            'NASA, ESA and the Hubble SM4 ERO Team',
            ['A dark belt of dust hides the central star. Gas expelled on either side forms the two wings.',
             '一条暗色尘埃带遮住了中心恒星。恒星向两侧抛出的气体形成了蝴蝶般的双翼。',
             'Uma faixa escura de poeira esconde a estrela central. O gás expelido para os dois lados forma as asas.',
             'Una franja oscura de polvo oculta la estrella central. El gas expulsado a ambos lados forma las alas.'],
            [
                [.535,.47,5.2,['Dust belt','中央尘埃带','Faixa de poeira','Franja de polvo']],
                [.71,.29,3.2,['Upper wing','上翼的气流','Asa superior','Ala superior']],
                [.34,.73,3.5,['Outer filaments','外缘细丝','Filamentos externos','Filamentos externos']]
            ]),
        plate('heic2011b','Hubble 2020','Hubble · WFC3','2.25′ × 2.00′',
            'NASA, ESA, and J. Kastner (RIT)',
            ['Different filters and framing highlight wisps of gas along the wings. Colour differences alone do not show motion.',
             '这幅图换了滤镜和取景方向，双翼边缘的气体细丝更加突出。仅凭两幅图的颜色变化无法判断气体的运动。',
             'Outros filtros e outro enquadramento realçam os filamentos das asas. A diferença de cor por si só não indica movimento.',
             'Otros filtros y otro encuadre destacan los filamentos de las alas. Los cambios de color por sí solos no indican movimiento.'],
            [
                [.49,.51,3.3,['Dark waist','暗色腰带','Cintura escura','Cintura oscura']],
                [.69,.29,2.7,['Curved ridge','弧形亮脊','Arco luminoso','Arco luminoso']],
                [.28,.7,2.8,['Blue filaments','蓝色细丝','Filamentos azuis','Filamentos azules']]
            ])
    ]
 },
 OmegaCentauri:{
    name:['Omega Centauri','半人马座 ω 星团','Ômega Centauri','Omega Centauri'],
    code:'NGC 5139',ly:17000,mb:7.2,
    type:['Globular cluster','球状星团','Aglomerado globular','Cúmulo globular'],
    plates:[
        plate('eso1119b','VST','VST · OmegaCAM','50.88′ × 50.88′',
            'ESO/INAF-VST/OmegaCAM. Acknowledgement: A. Grado, L. Limatola/INAF-Capodimonte Observatory',
            ['This wide field contains about 300,000 stars. Compare the crowded centre with the sparse outskirts, then switch to Hubble for a closer look.',
             '这幅广域观测图包含约 30 万颗恒星。从核心向外看，星点逐渐稀疏。切换到哈勃视角，可以分辨核心的恒星。',
             'Este campo amplo mostra cerca de 300 mil estrelas. Compare o centro denso com a periferia e mude para o Hubble para ver o núcleo de perto.',
             'Este campo amplio muestra unas 300 000 estrellas. Compara el centro denso con la periferia y cambia al Hubble para ver el núcleo de cerca.'],
            [
                [.49,.51,3.2,['Dense centre','密集的核心','Centro denso','Centro denso']],
                [.66,.65,4.8,['Outer halo','外围星晕','Halo externo','Halo exterior']],
                [.21,.26,4.4,['Outskirts','稀疏的外缘','Periferia','Periferia']]
            ]),
        plate('heic2409a','Hubble','Hubble · ACS + WFC3','9.16′ × 9.16′',
            'ESA/Hubble & NASA, M. Häberle (MPIA)',
            ['Hubble resolves individual stars in the crowded core. Look for blue and orange points among them.',
             '哈勃近观图把密集的星团核心分解成一颗颗恒星。试着找出交错其中的蓝色和橙色星点。',
             'O Hubble distingue estrelas individuais no núcleo denso. Procure os pontos azuis e alaranjados.',
             'Hubble distingue estrellas individuales en el núcleo denso. Busca los puntos azules y anaranjados.'],
            [
                [.52,.52,2.8,['Core stars','核心恒星','Estrelas do núcleo','Estrellas del núcleo']],
                [.27,.19,3.2,['Orange stars','橙色星点','Estrelas alaranjadas','Estrellas naranjas']],
                [.76,.7,3.2,['Contrasting colours','星色对比','Contraste de cores','Contraste de colores']]
            ])
    ]
 }
};
