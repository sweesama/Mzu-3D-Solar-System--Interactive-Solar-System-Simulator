// Shared by the explorer and its planet/locale editions. No previews or
// volume data are requested until the visitor explicitly opens the gallery.
(() => {
'use strict';
const $=id=>document.getElementById(id);
const body=document.body;
const gallery=$('deep-sky');
const journeyPlanets=new Set(['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']);
const solarJourneyLink=body.dataset.pageKind==='home'
    ? document.querySelector('a[href^="cosmic-journey.html"]')
    : null;
const destinations={
    OrionNebula:'orion-nebula.html', CosmicCliffs:'cosmic-cliffs.html',
    PillarsOfCreation:'pillars-of-creation.html',
    RingNebula:'ring-nebula.html',
    CrabNebula:'crab-nebula.html', CassiopeiaA:'cassiopeia-a.html'
};
const cloudFlights=[
    {
        id:'Homunculus',
        name:['Homunculus','小人星云','Homúnculo','Homúnculo'],
        note:['Shell mapped by spectroscopy','光谱重建双叶外壳','Casca mapeada por espectroscopia','Envoltura reconstruida por espectroscopía'],
        image:'models/cloud-flight/Homunculus.webp'
    },
    {
        id:'Orion',
        name:['Orion molecular cloud','猎户座分子云','Nuvem molecular de Órion','Nube molecular de Orión'],
        note:['3D extinction structure','三维消光结构','Estrutura 3D de extinção','Estructura 3D de extinción'],
        image:'models/cloud-flight/Orion.webp'
    },
    {
        id:'Rosette',
        name:['Rosette molecular cloud','玫瑰分子云','Nuvem molecular da Roseta','Nube molecular de la Roseta'],
        note:['3D extinction structure','三维消光结构','Estrutura 3D de extinção','Estructura 3D de extinción'],
        image:'models/cloud-flight/Rosette.webp'
    }
];
const codes={
    OrionNebula:'M42   /   NGC 1976', CosmicCliffs:'NGC 3324   /   GUM 31',
    PillarsOfCreation:'M16   ·   Webb NIRCam',
    RingNebula:'M57   ·   Webb NIRCam',
    CrabNebula:'M1   /   NGC 1952', CassiopeiaA:'CAS A   /   3C 461'
};
// Nursery cards feature source plates from the tours. The catalog
// also retains the older narrow-band observations of those same regions.
const coverSources={
    AndromedaGalaxy:['https://esahubble.org/images/heic1112f/','ESA/Hubble & Digitized Sky Survey 2. Acknowledgment: Davide De Martin (ESA/Hubble)'],
    OrionNebula:['https://esahubble.org/images/heic0601a/','NASA, ESA, M. Robberto (STScI/ESA) & the Hubble Space Telescope Orion Treasury Project Team'],
    CosmicCliffs:['https://esawebb.org/images/weic2205a/','NASA, ESA, CSA, STScI'],
    PillarsOfCreation:['https://esawebb.org/images/weic2218d/','NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)'],
    RingNebula:['https://esawebb.org/images/weic2320b/','ESA/Webb, NASA, CSA, M. Barlow, N. Cox, R. Wesson']
};
const observations=['HorseheadNebula','Westerlund2','ButterflyNebula','OmegaCentauri'];
const observationLink=id=>'observatory.html?'+new URLSearchParams({target:id,lang:SiteLanguage.read(),from:'gallery'});
const galleryOrder=['AndromedaGalaxy','TriangulumGalaxy','CarinaNebula','Pleiades','GalacticCenter','LMC','SMC','Coalsack'];
const words={
    open:['Deep space','深空','Espaço','Espacio'],
    title:['Deep space','深空探索','Espaço profundo','Espacio profundo'],
    explore:['Explore in 3D','进入三维探索','Explorar em 3D','Explorar en 3D'],
    guided:['Nebulae and star clusters','星云与星团 · 高清导览','Nebulosas e aglomerados','Nebulosas y cúmulos'],
    oxygenNote:['Explore oxygen filaments in 3D','穿行于氧发射丝之间','Explore filamentos de oxigênio','Explora filamentos de oxígeno'],
    debris:['Supernova remnants','超新星遗迹','Remanescentes de supernovas','Restos de supernovas'],
    remnantBadge:['Supernova remnant','超新星遗迹','Remanescente de supernova','Resto de supernova'],
    remnantNote:['Slice through the debris and fly inside','剖开抛射物表面，飞进遗迹内部','Corte a superfície e voe entre os detritos','Corta la superficie y vuela entre los restos'],
    cloudHeading:['Fly through nebulae','飞入星云','Voe pelas nebulosas','Vuela por las nebulosas'],
    cloudSubtitle:['3D models from spectra and dust extinction','三维光谱与尘埃消光重建','Reconstruções espectrais e de extinção','Reconstrucciones espectrales y de extinción'],
    inspect:['Inspect image','查看高清观测图','Ampliar imagem','Ampliar imagen'],
    photos:['Telescope images','望远镜观测图','Imagens de telescópios','Imágenes de telescopios'],
    map:['Open star map','打开星图','Abrir mapa estelar','Abrir mapa estelar'],
    locate:['Locate in sky','在星图中定位','Localizar no céu','Localizar en el cielo'],
    cover:['Cover image','封面图','Capa','Portada'],
    credits:['Image credits','图像来源','Créditos das imagens','Créditos de imágenes'],
    back:['Back to gallery','返回图库','Voltar à galeria','Volver a la galería'],
    ly:['light-years','光年','anos-luz','años luz'],
    cropped:['Previews are cropped. Select an image to see the full field.','缩略图为局部取景，打开可查看完整观测图。','As prévias são recortes. Abra uma imagem para ver o campo inteiro.','Las vistas previas son recortes. Abre una imagen para ver el campo completo.'],
    mapHint:['Select a blue ring on the star map to explore.','点选星图上的蓝色圆环，查看深空天体。','Toque em um círculo azul no mapa para explorar.','Toca un círculo azul en el mapa para explorar.'],
    nearbyTitle:['Nearby stars','近邻恒星','Estrelas próximas','Estrellas cercanas'],
    nearbySubtitle:['Fly between stars and compare distances','从太阳出发，测量恒星之间的距离','Viaje entre estrelas e compare distâncias','Viaja entre estrellas y compara distancias'],
    nearbyRange:['Within 30 light-years of the Sun','距离太阳 30 光年以内','Até 30 anos-luz do Sol','Hasta 30 años luz del Sol'],
    nearbyOpen:['Open nearby-star map','打开近邻恒星地图','Abrir mapa de estrelas próximas','Abrir mapa estelar cercano'],
    galaxyTitle:['Milky Way map','银河系地图','Mapa da Via Láctea','Mapa de la Vía Láctea'],
    galaxySubtitle:['Find the Sun and fly to the Galactic Center','找到太阳，飞向银河系中心','Localize o Sol e voe até o centro galáctico','Encuentra el Sol y vuela al centro galáctico'],
    galaxyRange:['ESA / Gaia · Artist’s view','ESA / Gaia · 科学示意图','ESA / Gaia · Ilustração','ESA / Gaia · Ilustración'],
    galaxyOpen:['Open Milky Way map','打开银河系地图','Abrir mapa da Via Láctea','Abrir mapa de la Vía Láctea'],
    galaxyCenter:['Explore the Galactic Center','探索银河系中心','Explorar o centro galáctico','Explorar el centro galáctico'],
    localTitle:['Local Group','本星系群','Grupo Local','Grupo Local'],
    localSubtitle:['Andromeda, Triangulum and the Magellanic Clouds','仙女座、三角座与麦哲伦双云','Andrômeda, Triângulo e as Nuvens de Magalhães','Andrómeda, Triángulo y las Nubes de Magallanes'],
    localRange:['Five galaxies in 3D','五个星系 · 三维地图','Cinco galáxias em 3D','Cinco galaxias en 3D'],
    localOpen:['Open Local Group map','打开本星系群地图','Abrir o mapa do Grupo Local','Abrir el mapa del Grupo Local'],
    localExplore:['Explore in the Local Group','在本星系群中探索','Explorar no Grupo Local','Explorar en el Grupo Local'],
    journeyRange:['Cosmic scale · 8 stops','尺度之旅 · 八站','Escala cósmica · 8 paradas','Escala cósmica · 8 paradas'],
    journeyTitle:['Earth to Andromeda','从地球到仙女座星系','Da Terra a Andrômeda','De la Tierra a Andrómeda'],
    journeySubtitle:['Start journey','启程','Iniciar viagem','Iniciar viaje'],
    outward:['Zoom out to space','拉远看宇宙','Ver o Universo','Ver el universo'],
    outwardTitle:['Zoom out from the Solar System to the heliopause','从太阳系拉远至日球层顶','Afaste-se do Sistema Solar até a heliopausa','Aléjate del sistema solar hasta la heliopausa'],
    journeyOpen:['Open the cosmic scale journey','打开宇宙尺度之旅','Abrir a viagem pela escala cósmica','Abrir el viaje por la escala cósmica']
};
const t=key=>{
    if (key === 'open') {
        if (SiteLanguage.read() === 'vi') return 'Vũ trụ';
        if (SiteLanguage.read() === 'fr') return 'Ciel';
    }
    return localizedText(words[key]);
};
const local=value=>typeof value==='string'?value:value[SiteLanguage.read()]||SiteLanguage.t(value.en);
const localizedText=values=>values[['en','zh','pt','es'].indexOf(SiteLanguage.read())]||SiteLanguage.t(values[0]);
const element=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
};
function action(cls,label,handler) {
    const button=element('button',cls,label);
    button.type='button';
    button.addEventListener('click',handler);
    return button;
}
function external(href,text) {
    const link=element('a','',text);
    link.href=href;
    link.target='_blank';
    link.rel='noopener noreferrer';
    return link;
}
function nameOf(item) {
    if(SiteLanguage.read()==='zh')return item.zh;
    return SiteLanguage.t(item.en).replace(/ \((?:M\d+|Sgr A\*|Cas A|NGC 3324|B33|NGC 6302)\)$/,'');
}
function distance(item){
    const locale=SiteLanguage.tag();
    const amount=new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(item.ly);
    return amount+' '+t('ly');
}
function map(id) {
    gallery.close();
    if(compactExplorer.matches)setGuideVisible(false);
    if(!SKY_EXPLORER.isStarMapEnabled())$('starmap-toggle').click();
    if(id)window.focusSkyObject(id,{source:'deep-sky'});
    else {
        if($('info-panel').style.display==='block')$('info-panel').querySelector('.close-button').click();
        showToast(t('mapHint'));
    }
    trackExperienceEvent('deep_sky_map',{target_id:id||'all'});
}
function locate(item){
    const button=action('deep-locate',t('locate'),()=>map(item.id));
    button.setAttribute('aria-label',t('locate')+' · '+nameOf(item));
    return button;
}
function preview(item) {
    const img=element('img','deep-preview');
    img.alt='';
    img.loading='lazy';
    img.decoding='async';
    img.fetchPriority='low';
    img.src='textures/deep-sky/'+item.id+'.webp?v=2026122501';
    return img;
}
function launch(item) {
    const link=element('a','deep-fly',t('explore')+' →');
    link.dataset.scene=item.id;
    link.href=destinations[item.id]+'?lang='+SiteLanguage.read()+'&from=gallery&arrive=1';
    link.addEventListener('click',()=>trackExperienceEvent('deep_sky_3d',{target_id:item.id}));
    return link;
}
function nearbyHref(from='gallery',focus='') {
    const query=new URLSearchParams({lang:SiteLanguage.read(),from});
    if(focus)query.set('focus',focus);
    return 'nearby-stars.html?'+query;
}
function galaxyHref(from='gallery',stop='') {
    const query=new URLSearchParams({view:'galaxy',lang:SiteLanguage.read(),from});
    if(stop)query.set('stop',stop);
    return 'nearby-stars.html?'+query;
}
function localGroupHref(from='gallery',target='') {
    const query=new URLSearchParams({from});
    if(target)query.set('target',target);
    query.set('lang',SiteLanguage.read());
    return 'local-group.html?'+query;
}
function cosmicJourneyHref(from='gallery') {
    const query=new URLSearchParams({view:'zoom',from,lang:SiteLanguage.read()});
    const focus=window.CURRENT_FOCUS;
    if(journeyPlanets.has(focus))query.set('focus',focus);
    const timeline=window.SolarTimeline;
    const instant=timeline?.active?.() ? Number(timeline.time?.()) : NaN;
    const date=Number.isFinite(instant) ? new Date(instant) : null;
    const jd=date&&!Number.isNaN(date.getTime()) ? window.SkyEphemeris?.julianDate?.(date) : NaN;
    if(Number.isFinite(jd)&&jd>=1721425.5&&jd<2817152.5)query.set('jd',String(Number(jd.toFixed(6))));
    return new URL('/cosmic-journey.html',location.href).pathname+'?'+query;
}
function cloudFlightHref(id){
    return 'nebula-flight.html?'+new URLSearchParams({target:id,lang:SiteLanguage.read(),from:'gallery',arrive:1});
}
// Keep real links for sharing, new tabs and browsers without modal dialogs.
const launchers=[];
if(solarJourneyLink){
    const group=element('div','scale-entries');
    const guide=$('sky-hub-guide');
    guide.before(group);
    group.append(guide);
    for(const id of ['scale-launch','scale-edge']){
        const link=element('a','deep-launch');
        link.id=id;
        link.translate=false;
        link.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6M4 4l4 4m8 0 4-4m0 16-4-4m-8 0-4 4"/></svg><span></span>';
        launchers.push(link);
        (id==='scale-launch'?group:body).append(link);
    }
}
function refreshSolarJourneyLink(){
    for(const link of launchers){
        link.href=journeyHref(link,'solar');
        link.title=t('outwardTitle');
        link.querySelector('span').textContent=t('outward');
    }
    if(solarJourneyLink)solarJourneyLink.href=cosmicJourneyHref('solar');
}
function journeyCard(){
    const link=element('a','deep-journey-card deep-cosmic-journey-card');
    link.href=cosmicJourneyHref();
    link.setAttribute('aria-label',t('journeyOpen'));
    const copy=element('span','deep-journey-copy');
    copy.append(
        element('span','deep-journey-kicker',t('journeyRange')),
        element('strong','',t('journeyTitle')),
        element('span','',t('journeySubtitle'))
    );
    link.append(copy);
    bindJourney(link,'gallery');
    return link;
}
// Small line drawings distinguish the three map scales without colour coding.
const routeSymbols={
    nearby:'<path d="M5 20l10-9 12 11 10-15M15 11l6 21 6-10"/><circle cx="5" cy="20" r="2"/><circle cx="15" cy="11" r="3"/><circle cx="27" cy="22" r="2.3"/><circle cx="37" cy="7" r="1.5"/><circle cx="21" cy="32" r="1.5"/>',
    galaxy:'<path d="M35 7C20-1-2 19 7 29c5 6 22 0 21-9-.6-5-7-5-10-1M7 35c15 8 37-12 28-22-5-6-22 0-21 9 .6 5 7 5 10 1"/><circle cx="21" cy="21" r="2" fill="currentColor"/>',
    local:'<g transform="rotate(-28 21 21)"><ellipse cx="14" cy="13" rx="9" ry="5"/><ellipse cx="14" cy="13" rx="4" ry="2"/><ellipse cx="29" cy="29" rx="7.5" ry="4"/><ellipse cx="29" cy="29" rx="3" ry="1.5"/><circle cx="9" cy="29" r="2"/><circle cx="32" cy="13" r="2.5"/></g>'
};
function mapCard(id,href,eventName){
    const link=element('a','deep-route deep-'+id+'-card'+(id==='local'?' deep-local-group-card':''));
    link.href=href;
    link.setAttribute('aria-label',t(id+'Open'));
    link.innerHTML='<svg viewBox="0 0 42 42" aria-hidden="true">'+routeSymbols[id]+'</svg>';
    const copy=element('span','deep-route-copy');
    copy.append(element('strong','',t(id+'Title')),element('small','',t(id+'Subtitle')));
    link.title=t(id+'Range');
    link.append(copy);
    link.addEventListener('click',()=>trackExperienceEvent(eventName,{source:'deep-sky-gallery'}));
    return link;
}
function cloudFlightCard(cloud){
    const link=element('a','deep-cloud-card');
    link.dataset.cloud=cloud.id;
    link.href=cloudFlightHref(cloud.id);
    link.setAttribute('aria-label',localizedText(cloud.name)+' · '+localizedText(cloud.note));
    const image=element('img','deep-cloud-preview');
    image.src=cloud.image;
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    const copy=element('span','deep-cloud-copy');
    copy.append(element('strong','',localizedText(cloud.name)),element('small','',localizedText(cloud.note)));
    link.append(image,element('span','deep-cloud-shade'),copy,element('span','deep-cloud-arrow','↗'));
    link.addEventListener('click',()=>trackExperienceEvent('nebula_cloud_flight_open',{target_id:cloud.id}));
    return link;
}
function cloudFlightSection(){
    const heading=element('div','deep-row deep-cloud-heading');
    heading.append(element('h3','',t('cloudHeading')),element('span','deep-cloud-subtitle',t('cloudSubtitle')));
    const cards=element('div','deep-cloud-cards');
    cloudFlights.forEach(cloud=>cards.appendChild(cloudFlightCard(cloud)));
    return [heading,cards];
}
function remnantCard(id){
    const link=element('a','deep-remnant-card');
    link.dataset.remnant=id;
    link.href=cloudFlightHref(id);
    const image=element('img','deep-remnant-preview');
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    image.src='models/remnants/'+id+'.webp';
    const copy=element('span','deep-remnant-copy');
    copy.append(element('small','',t('remnantBadge')),element('strong','',id==='G292'?'G292.0+1.8':'E0102'),
        element('span','',t(id==='G292'?'remnantNote':'oxygenNote')));
    link.append(image,copy,element('span','deep-remnant-arrow','↗'));
    link.addEventListener('click',()=>trackExperienceEvent('remnant_flight_open',{target_id:id}));
    return link;
}
const groups={
    maps:['Maps','路线','Mapas','Mapas'],
    clusters:['Star clusters','星团','Aglomerados','Cúmulos'],
    clouds:['Nebulae','星云','Nebulosas','Nebulosas'],
    remnants:['Remnants','遗迹','Restos','Restos'],
    models:['3D views','模型','Vistas 3D','Vistas 3D'],
    photos:['Images','观测','Fotos','Fotos']
};
const names={
    Pleiades:['Pleiades','昴星团','Plêiades','Pléyades'],
    Hyades:['Hyades','毕星团','Híades','Híades']
};
function clusterHref(target){
    return 'star-cluster.html?'+new URLSearchParams({target,lang:SiteLanguage.read(),from:'gallery',arrive:1});
}
function clusterSection(){
    const heading=element('div','deep-row deep-cloud-heading');
    heading.append(element('h3','',localizedText(['Fly between stars','飞入星团','Voe entre estrelas','Vuela entre estrellas'])),
        element('span','deep-cloud-subtitle',localizedText(['Gaia · Estimated 3D positions','Gaia · 三维位置估计','Gaia · Posições 3D estimadas','Gaia · Posiciones 3D estimadas'])));
    const cards=element('div','deep-clusters');
    for(const id of ['Hyades','Pleiades']){
        const card=element('a','deep-cluster');
        card.dataset.cluster=id;
        card.href=clusterHref(id);
        const img=element('img');
        img.alt='';
        img.decoding='async';
        img.loading='lazy';
        img.src='models/clusters/'+id+'.webp';
        const title=element('span');
        title.append(element('small','',id==='Pleiades'?'M45':'Mel 25'),element('strong','',localizedText(names[id])));
        const arrow=element('span','deep-remnant-arrow','↗');
        arrow.setAttribute('aria-hidden','true');
        card.append(img,title,arrow);
        cards.append(card);
    }
    return [heading,cards];
}
let currentGroup='maps';
let sectionViewState=null, sectionViewTimer=0;
const viewedSections=new Set();
const SECTION_VIEW_SETTLE_MS=220;
function clearSectionViewTimer(){
    if(sectionViewTimer){clearTimeout(sectionViewTimer);sectionViewTimer=0;}
}
function visibleSection(state){
    const {anchors,content}=state;
    const edge=content.getBoundingClientRect().top+22;
    const visible=Object.keys(anchors).reverse().find(id=>anchors[id].getBoundingClientRect().top<=edge);
    return content.scrollHeight-content.scrollTop<=content.clientHeight+2?'photos':visible||'maps';
}
function queueSectionView(){
    clearSectionViewTimer();
    if(!gallery.open||!sectionViewState||document.hidden)return;
    sectionViewTimer=setTimeout(()=>{
        sectionViewTimer=0;
        if(!gallery.open||!sectionViewState||document.hidden)return;
        const id=visibleSection(sectionViewState);
        if(!id||viewedSections.has(id))return;
        viewedSections.add(id);
        window.SiteAnalytics?.track('deep_section_view',{section_id:id,language:SiteLanguage.read()});
    },SECTION_VIEW_SETTLE_MS);
}
document.addEventListener('visibilitychange', queueSectionView);
function sections(anchors){
    const nav=element('nav','deep-index');
    nav.setAttribute('aria-label',t('title'));
    const content=$('deep-content');
    sectionViewState={anchors,content};
    function select(id){
        currentGroup=id;
        for(const button of nav.children){
            if(button.dataset.group===id)button.setAttribute('aria-current','location');
            else button.removeAttribute('aria-current');
        }
    }
    function jump(id,focus){
        const anchor=anchors[id];
        if(!Object.hasOwn(anchors,id))return;
        const offset=anchor.getBoundingClientRect().top-content.getBoundingClientRect().top;
        content.scrollTop=id==='maps'?0:content.scrollTop+offset-12;
        if(focus)anchor.focus({preventScroll:true});
        select(id);
        queueSectionView();
    }
    for(const [id,node] of Object.entries(anchors)){
        if(node.tagName!=='A')node.tabIndex=-1;
        node.id='deep-section-'+id;
        const button=action('',localizedText(groups[id]),()=>{
            jump(id,true);
            window.SiteAnalytics?.track('deep_section',{section_id:id,language:SiteLanguage.read()});
        });
        button.dataset.group=id;
        button.setAttribute('aria-controls',node.id);
        nav.append(button);
    }
    content.before(nav);
    content.onscroll=()=>{
        const id=visibleSection({anchors,content});
        if(id!==currentGroup)select(id);
        queueSectionView();
    };
    select(currentGroup);
    return jump;
}
let jumpTo;
function removeIndex(){
    clearSectionViewTimer();
    sectionViewState=null;
    gallery.querySelector('.deep-index')?.remove();
    $('deep-content').onscroll=null;
}
let restore,top=0,detailItem;
// Defer the history interface until a returning visitor opens the gallery.
function mountTrail(){
    if(window.DeepLog){window.DeepLog.refresh();return}
    if(!window.DeepTrail?.load().visits.length||$('trail-ui-script'))return;
    const style=document.createElement('link');
    style.rel='stylesheet';
    style.href='deep-log.css?v=2026122421';
    const script=document.createElement('script');
    script.id='trail-ui-script';
    script.src='deep-log.js?v=2026123101';
    script.onerror=()=>script.remove();
    document.head.append(style,script);
}
function galleryPage(){
    removeIndex();
    const contents=$('deep-content');
    contents.replaceChildren();
    const features=element('div','deep-features');
    for(const id of Object.keys(destinations)){
        const item=SkyCatalog.findSkyTarget(id);
        const card=element('article','deep-feature');
        card.dataset.id=id;
        const title=element('h3','',nameOf(item));
        const tag=element('p','deep-code',codes[id]);
        const buttons=element('div','deep-buttons');
        buttons.append(launch(item),locate(item));
        card.append(preview(item),tag,title,element('p','deep-distance',distance(item)),buttons);
        features.appendChild(card);
    }
    const routes=element('div','deep-space-routes');
    routes.append(mapCard('nearby',nearbyHref(),'nearby_stars_open'),
        mapCard('galaxy',galaxyHref(),'galaxy_map_open'),mapCard('local',localGroupHref(),'local_group_open'));
    const [cloudHeading,cloudCards]=cloudFlightSection();
    // The telescope tour uses the complete observation, with no inferred
    // depth. Keep these entries separate from the 3D model links.
    const heading=element('div','deep-row');
    heading.append(element('h3','',t('guided')));
    const tours=element('div','deep-plates');
    for(const id of observations){
        const item=SkyCatalog.findSkyTarget(id);
        const card=element('a','deep-tile deep-plate');
        card.dataset.id=id;
        card.href=observationLink(id);
        card.append(preview(item),element('strong','',nameOf(item)),element('small','',distance(item)));
        tours.append(card);
    }
    const models=element('div','deep-row');
    models.append(element('h3','',t('explore')));
    const remnants=element('div','deep-remnants');
    remnants.append(remnantCard('G292'),remnantCard('E0102'));
    const journey=journeyCard();
    const [clusters,stars]=clusterSection();
    const debris=element('div','deep-row deep-cloud-heading');
    debris.append(element('h3','',t('debris')));
    const atlas=element('a','deep-atlas');
    atlas.href='deep-space.html?lang='+SiteLanguage.read();
    atlas.append(element('span','',localizedText(['Beyond the Solar System','飞出太阳系','Além do Sistema Solar','Más allá del sistema solar'])),
        element('span','',localizedText(['7 stops','七站路线','7 paradas','7 paradas'])));
    const resume=element('div','trail-strip');
    resume.hidden=true;
    resume.id='trail-strip';
    const maps=element('div','deep-maps');
    maps.append(resume,journey);
    contents.append(maps,routes,atlas,clusters,stars,cloudHeading,cloudCards,debris,remnants,models,features,heading,tours);
    const bar=element('div','deep-row');
    const credits=action('deep-link',t('credits'),()=>details(null,credits));
    bar.append(element('h3','',t('photos')),credits);
    const grid=element('div','deep-photos');
    for(const id of galleryOrder){
        const item=SkyCatalog.findSkyTarget(id);
        const card=action('deep-tile','',()=>details(item,card));
        card.dataset.id=id;
        card.append(preview(item),element('strong','',nameOf(item)),element('small','',distance(item)));
        grid.append(card);
    }
    contents.append(bar,grid);
    mountTrail();
    jumpTo=sections({maps,clusters,clouds:cloudHeading,remnants:debris,models,photos:heading});
    $('deep-back').hidden=true;
    $('deep-map').hidden=false;
    $('deep-title').textContent=t('title');
    contents.scrollTop=top;
    if(restore)(restore.id?grid.querySelector('[data-id="'+restore.id+'"]'):credits)?.focus({preventScroll:true});
    restore=null;
}
function credit(id) {
    const data=OBSERVATION_PHOTOS[id], labels=OBSERVATION_LABELS[SiteLanguage.read()];
    const p=element('p','deep-credit');
    p.append(external(data.source,labels.source), ' · '+data.credit+' · ',
        external(data.usage||'https://creativecommons.org/licenses/by/4.0/',data.usageLabel?local(data.usageLabel):labels.license));
    return p;
}
function details(item,origin){
    detailItem=item;
    removeIndex();
    const contents=$('deep-content');
    if(!restore){restore={id:origin.dataset.id};top=contents.scrollTop;}
    contents.replaceChildren();
    $('deep-back').hidden=false;
    $('deep-map').hidden=true;
    $('deep-title').textContent=item?nameOf(item):t('credits');
    if(item){
        const data=OBSERVATION_PHOTOS[item.id];
        const image=element('img','deep-full');
        image.alt=local(data.alt);
        image.src=data.image;
        const buttons=element('div','deep-buttons');
        if(destinations[item.id])buttons.append(launch(item));
        if(['LMC','SMC','TriangulumGalaxy','AndromedaGalaxy'].includes(item.id)){
            const visit=element('a','deep-fly',t('explore')+' →');
            visit.dataset.scene=item.id;
            visit.href=item.id==='AndromedaGalaxy'?
                '/local-group.html?target=AndromedaGalaxy&model=M31&lang='+SiteLanguage.read():
                '/nearby-galaxies.html?target='+(item.id==='TriangulumGalaxy'?'M33':item.id)+'&lang='+SiteLanguage.read();
            buttons.append(visit);
        }
        if(observations.includes(item.id)){
            const link=element('a','deep-fly',t('inspect')+' →');
            link.href=observationLink(item.id);
            buttons.append(link);
        }
        if(['Pleiades','CarinaNebula','SMC'].includes(item.id)){
            const target={Pleiades:'Pleiades',CarinaNebula:'Homunculus',SMC:'E0102'}[item.id];
            const label=target==='Pleiades'?t('explore'):target==='E0102'?target:localizedText(cloudFlights[0].name);
            const flight=element('a','deep-fly',label+' →');
            flight.dataset.scene=target;
            flight.href=target==='Pleiades'?clusterHref(target):cloudFlightHref(target);
            buttons.append(flight);
        }
        buttons.append(locate(item));
        const line=element('div','deep-row');
        line.append(element('strong','',data.instrument+' · '+local(data.band)+' · '+data.field),buttons);
        const status=element('p','deep-caption',local(data.processing));
        image.addEventListener('error',()=>{status.textContent=OBSERVATION_LABELS[SiteLanguage.read()].failure});
        contents.append(image,line,status,credit(item.id));
        if(item.id==='GalacticCenter'){
            const center=element('a','deep-galaxy-link',t('galaxyCenter')+' →');
            center.href=galaxyHref('gallery','center');
            center.addEventListener('click',()=>trackExperienceEvent('galaxy_map_open',{source:'galactic-center-photo'}));
            contents.append(center);
        }
        if(['LMC','SMC','AndromedaGalaxy','TriangulumGalaxy'].includes(item.id)){
            const local=element('a','deep-local-link deep-local-group-link',t('localExplore')+' →');
            local.href=localGroupHref('gallery',item.id);
            local.addEventListener('click',()=>trackExperienceEvent('local_group_open',{source:'deep-sky-photo',target_id:item.id}));
            contents.append(local);
            if(['LMC','SMC'].includes(item.id)){
                const guide=element('a','deep-local-link',SiteLanguage.phrase(['The Magellanic Clouds and their bridge','麦哲伦双云与麦哲伦桥','As Nuvens e a Ponte de Magalhães','Las Nubes y el Puente de Magallanes','Hai Đám Mây và Cầu Magellan','Les Nuages et le Pont de Magellan'])+' →');
                const dir={en:'',zh:'zh-cn/',pt:'pt-br/',es:'es/',fr:'fr/',vi:'vi/'}[SiteLanguage.read()];
                guide.href='/'+dir+'magellanic-clouds-guide.html';
                contents.append(guide);
            }
        }
        if(origin)trackExperienceEvent('deep_sky_photo',{target_id:item.id});
    }else{
        contents.append(element('p','deep-caption',t('cropped')));
        for(const id of [...Object.keys(destinations),...observations,...galleryOrder]){
            const target=SkyCatalog.findSkyTarget(id);
            const line=element('div','deep-source');
            const button=action('deep-link',nameOf(target),()=>details(target,origin));
            line.append(button,credit(id));
            if(coverSources[id]){
                const [source,by]=coverSources[id];
                const cover=element('p','deep-credit');
                cover.append(external(source,t('cover')+' ↗'), ' · '+by+' · ',
                    external('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0'));
                line.append(cover);
            }
            contents.append(line);
        }
    }
    contents.scrollTop=0;
    $('deep-back').focus({preventScroll:true});
}
function open(){
    if(gallery.open)return;
    top=0;
    viewedSections.clear();
    clearSectionViewTimer();
    const group=new URLSearchParams(location.search).get('group');
    currentGroup=Object.hasOwn(groups,group)?group:'maps';
    restore=null;
    renderGallery();
    gallery.showModal();
    jumpTo(currentGroup,false);
    trackExperienceEvent('deep_sky_open');
}
function renderGallery(){
    gallery.dataset.lang=SiteLanguage.read();
    $('deep-close').setAttribute('aria-label',OBSERVATION_LABELS[SiteLanguage.read()].close);
    $('deep-map').textContent=t('map');
    $('deep-map').setAttribute('aria-label',t('map'));
    $('deep-back').setAttribute('aria-label',t('back'));
    if(restore){
        const scroll=$('deep-content').scrollTop;
        details(detailItem);
        $('deep-content').scrollTop=scroll;
    }else{
        galleryPage();
        if(gallery.open)jumpTo(currentGroup,false);
    }
}
$('sky-hub-open').onclick=$('sky-hub-guide').onclick=open;
gallery.addEventListener('click',e=>{
    const link=e.target.closest('a');
    if(!link)return;
    if(!e.button&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&link.target!=='_blank'&&new URL(link.href).origin===location.origin){
        const id=link.dataset.scene||link.dataset.cluster||link.dataset.remnant||link.dataset.cloud;
        if(id){
            e.preventDefault();
            const href=link.href;
            import('./models/galaxy/portals.js?v=2026123101')
                .then(({openPortal})=>gallery.open?openPortal(id,{lang:SiteLanguage.read(),source:'gallery',onEnd:()=>{if(gallery.open)mountTrail()}}):true)
                .then(opened=>{if(!opened)location.assign(href)})
                .catch(()=>location.assign(href));
            return;
        }
        const container=$('deep-content');
        const entry={group:currentGroup,scroll:container.scrollTop,item:restore?.id,top,
            offset:link.getBoundingClientRect().top-container.getBoundingClientRect().top,
            card:[...container.querySelectorAll('a:not(#trail-strip a)')].indexOf(link)};
        try { history.replaceState({...history.state,deepGallery:entry},''); } catch { /* Browser back still works. */ }
    }
    const target=link.dataset.cluster||link.dataset.remnant||link.dataset.cloud;
    if(target)window.SiteAnalytics?.track('deep_enter',{source:'gallery',target_id:target,language:SiteLanguage.read()});
});
$('deep-close').onclick=()=>gallery.close();
$('deep-map').onclick=()=>map();
$('deep-back').onclick=galleryPage;
gallery.addEventListener('keydown',e=>e.stopPropagation());
gallery.addEventListener('cancel',e=>{if(restore){e.preventDefault();galleryPage()}});
gallery.addEventListener('click',e=>{
    if(e.target!==gallery)return;
    const rect=gallery.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)gallery.close();
});
gallery.addEventListener('close',()=>{
    if(new URLSearchParams(location.search).get('deep')==='1'){
        const url=new URL(location.href);
        url.searchParams.delete('deep');
        url.searchParams.delete('group');
        history.replaceState(history.state,'',url);
    }
});
function update(){
    $('sky-hub-open').querySelector('span').textContent=t('open');
    $('sky-hub-open').setAttribute('aria-label',t('title'));
    $('sky-hub-guide').querySelector('span').textContent=t('title');
    refreshSolarJourneyLink();
    if(gallery.open&&gallery.dataset.lang!==SiteLanguage.read())renderGallery();
}
function journeyHref(link,from){
    return cosmicJourneyHref(from)+(launchers.includes(link)?'&stop=heliopause':'');
}
function bindJourney(link,from){
    const refresh=()=>{link.href=journeyHref(link,from)};
    link.addEventListener('contextmenu',refresh);
    link.addEventListener('pointerdown',refresh);
    link.addEventListener('click',refresh,{capture:true});
    link.dataset.journey=from;
}
if(solarJourneyLink){
    for(const link of [solarJourneyLink,...launchers])bindJourney(link,'solar');
}
document.addEventListener('click',event=>{
    const link=event.target.closest?.('a[data-journey]');
    if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    trackExperienceEvent('cosmic_journey_open',{source:link.dataset.journey==='gallery'?'deep-sky-gallery':'solar-home'});
    if(!gallery.showModal||window.self!==window.top||body.classList.contains('embed-mode')||window.SolarJourney?.active())return;
    const url=new URL(link.href);
    if(url.origin!==location.origin||url.pathname!=='/cosmic-journey.html')return;
    event.preventDefault();
    import('./scale-flight.js?v=2026122321').then(module=>module.enter(url)).catch(()=>location.assign(url));
});
new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
update();
function forgetGallery(){
    if(!history.state?.deepGallery)return;
    const state={...history.state};
    delete state.deepGallery;
    try{history.replaceState(state,'')}catch{}
}
window.addEventListener('pageshow',e=>{
    if(e.persisted){forgetGallery();if(gallery.open)mountTrail()}
});
const returningGallery=history.state?.deepGallery;
if((returningGallery||new URLSearchParams(location.search).get('deep')==='1')&&!document.body.classList.contains('embed-mode')){
    const start=()=>{
        if(!$('loading-screen').hidden)return;
        observer.disconnect();
        open();
        const saved=returningGallery;
        if(!saved)return;
        forgetGallery();
        const contents=$('deep-content');
        if(Object.hasOwn(groups,saved.group))jumpTo(saved.group,false);
        if(saved.item && galleryOrder.includes(saved.item)){
            contents.scrollTop=saved.top;
            contents.querySelector('.deep-tile[data-id="'+saved.item+'"]')?.click();
            contents.scrollTop=saved.scroll;
        }else if(saved.card>=0){
            const card=contents.querySelectorAll('a:not(#trail-strip a)')[saved.card];
            if(card){
                contents.scrollTop+=card.getBoundingClientRect().top-contents.getBoundingClientRect().top-saved.offset;
                card.focus({preventScroll:true});
            }
        }
    };
    const observer=new MutationObserver(start);
    observer.observe($('loading-screen'),{attributes:true,attributeFilter:['hidden']});
    start();
}
})();
