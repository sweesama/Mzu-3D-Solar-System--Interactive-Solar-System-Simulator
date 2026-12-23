(function (root) {
    'use strict';
    function city(id, names, lat, lon, tz) { return {id:id, name:names, lat:lat, lon:lon, tz:tz}; }
    var cities = [
        city('beijing',['Beijing','北京','Pequim','Pekín'],39.9042,116.4074,'Asia/Shanghai'),
        city('tokyo',['Tokyo','东京','Tóquio','Tokio'],35.6762,139.6503,'Asia/Tokyo'),
        city('seoul',['Seoul','首尔','Seul','Seúl'],37.5665,126.9780,'Asia/Seoul'),
        city('delhi',['New Delhi','新德里','Nova Deli','Nueva Delhi'],28.6139,77.2090,'Asia/Kolkata'),
        city('mumbai',['Mumbai','孟买','Mumbai','Mumbai'],19.0760,72.8777,'Asia/Kolkata'),
        city('bengaluru',['Bengaluru','班加罗尔','Bengaluru','Bengaluru'],12.9716,77.5946,'Asia/Kolkata'),
        city('ho-chi-minh',['Ho Chi Minh City','胡志明市','Cidade de Ho Chi Minh','Ciudad Ho Chi Minh'],10.8231,106.6297,'Asia/Ho_Chi_Minh'),
        city('manila',['Manila','马尼拉','Manila','Manila'],14.5995,120.9842,'Asia/Manila'),
        city('jakarta',['Jakarta','雅加达','Jacarta','Yakarta'],-6.2088,106.8456,'Asia/Jakarta'),
        city('kuala-lumpur',['Kuala Lumpur','吉隆坡','Kuala Lumpur','Kuala Lumpur'],3.1390,101.6869,'Asia/Kuala_Lumpur'),
        city('singapore',['Singapore','新加坡','Singapura','Singapur'],1.3521,103.8198,'Asia/Singapore'),
        city('bangkok',['Bangkok','曼谷','Bangcoc','Bangkok'],13.7563,100.5018,'Asia/Bangkok'),
        city('taipei',['Taipei','台北','Taipei','Taipéi'],25.0330,121.5654,'Asia/Taipei'),
        city('dubai',['Dubai','迪拜','Dubai','Dubái'],25.2048,55.2708,'Asia/Dubai'),
        city('london',['London','伦敦','Londres','Londres'],51.5074,-0.1278,'Europe/London'),
        city('paris',['Paris','巴黎','Paris','París'],48.8566,2.3522,'Europe/Paris'),
        city('berlin',['Berlin','柏林','Berlim','Berlín'],52.5200,13.4050,'Europe/Berlin'),
        city('madrid',['Madrid','马德里','Madri','Madrid'],40.4168,-3.7038,'Europe/Madrid'),
        city('rome',['Rome','罗马','Roma','Roma'],41.9028,12.4964,'Europe/Rome'),
        city('amsterdam',['Amsterdam','阿姆斯特丹','Amsterdã','Ámsterdam'],52.3676,4.9041,'Europe/Amsterdam'),
        city('stockholm',['Stockholm','斯德哥尔摩','Estocolmo','Estocolmo'],59.3293,18.0686,'Europe/Stockholm'),
        city('moscow',['Moscow','莫斯科','Moscou','Moscú'],55.7558,37.6173,'Europe/Moscow'),
        city('tromso',['Tromsø','特罗姆瑟','Tromsø','Tromsø'],69.6492,18.9553,'Europe/Oslo'),
        city('new-york',['New York','纽约','Nova York','Nueva York'],40.7128,-74.0060,'America/New_York'),
        city('los-angeles',['Los Angeles','洛杉矶','Los Angeles','Los Ángeles'],34.0522,-118.2437,'America/Los_Angeles'),
        city('mexico-city',['Mexico City','墨西哥城','Cidade do México','Ciudad de México'],19.4326,-99.1332,'America/Mexico_City'),
        city('toronto',['Toronto','多伦多','Toronto','Toronto'],43.6532,-79.3832,'America/Toronto'),
        city('vancouver',['Vancouver','温哥华','Vancouver','Vancouver'],49.2827,-123.1207,'America/Vancouver'),
        city('sao-paulo',['São Paulo','圣保罗','São Paulo','São Paulo'],-23.5505,-46.6333,'America/Sao_Paulo'),
        city('rio',['Rio de Janeiro','里约热内卢','Rio de Janeiro','Río de Janeiro'],-22.9068,-43.1729,'America/Sao_Paulo'),
        city('buenos-aires',['Buenos Aires','布宜诺斯艾利斯','Buenos Aires','Buenos Aires'],-34.6037,-58.3816,'America/Argentina/Buenos_Aires'),
        city('santiago',['Santiago','圣地亚哥','Santiago','Santiago'],-33.4489,-70.6693,'America/Santiago'),
        city('bogota',['Bogotá','波哥大','Bogotá','Bogotá'],4.7110,-74.0721,'America/Bogota'),
        city('lima',['Lima','利马','Lima','Lima'],-12.0464,-77.0428,'America/Lima'),
        city('cape-town',['Cape Town','开普敦','Cidade do Cabo','Ciudad del Cabo'],-33.9249,18.4241,'Africa/Johannesburg'),
        city('nairobi',['Nairobi','内罗毕','Nairóbi','Nairobi'],-1.2921,36.8219,'Africa/Nairobi'),
        city('cairo',['Cairo','开罗','Cairo','El Cairo'],30.0444,31.2357,'Africa/Cairo'),
        city('sydney',['Sydney','悉尼','Sydney','Sídney'],-33.8688,151.2093,'Australia/Sydney'),
        city('melbourne',['Melbourne','墨尔本','Melbourne','Melbourne'],-37.8136,144.9631,'Australia/Melbourne'),
        city('auckland',['Auckland','奥克兰','Auckland','Auckland'],-36.8509,174.7645,'Pacific/Auckland')
    ];
    var planetNames = {Mercury:['Mercury','水星','Mercúrio','Mercurio'],Venus:['Venus','金星','Vênus','Venus'],Mars:['Mars','火星','Marte','Marte'],Jupiter:['Jupiter','木星','Júpiter','Júpiter'],Saturn:['Saturn','土星','Saturno','Saturno']};
    var colors = {Mercury:'#aaa9a4', Venus:'#e8c778', Mars:'#d26d48', Jupiter:'#e0ad62', Saturn:'#ead7a1'};
    const copy = {
        "en": {
            "eyebrow": "Local sky",
            "title": "Plan a viewing window",
            "intro": "Check the city and local date. The starting city is an example based on your time zone when available. No GPS is used.",
            "cityLabel": "City",
            "citySearch": "Filter cities",
            "dateLabel": "Local date",
            "today": "Use today",
            "night": "Sun below −6°",
            "best": "Suggested time",
            "alt": "Peak altitude",
            "az": "Direction",
            "noWindow": "No night window with the Sun 6° below the horizon.",
            "invalidDate": "Choose a valid local date from 1900 through 2100.",
            "limit": "This is an approximate planning aid. It uses a simple horizon and twilight model, ignores terrain, clouds, haze, light pollution and atmospheric refraction, and does not request your location.",
            "sourcePrefix": "Calculation references",
            "visible": "Worth a look",
            "low": "Below 10° in the dark window",
            "glare": "Too close to the Sun",
            "customSummary": "Use a custom place",
            "customIntro": "Enter coordinates and an IANA time zone. These values stay in this browser and are not added to a link.",
            "customName": "Place name",
            "latitude": "Latitude",
            "longitude": "Longitude",
            "timeZone": "IANA time zone",
            "customApply": "Use this place",
            "customError": "Enter a name, valid latitude and longitude, and a valid IANA time zone.",
            "below": "Below the horizon",
            "noCity": "No matching city. Try a different spelling or enter a custom place.",
            "directions": "N NE E SE S SW W NW",
            "open": "Open 3D model",
            "rule": "From noon to noon, in 15-minute steps. We show the highest point sampled with the Sun at least 6° down. For a suggested time, the planet must be at least 10° up and 15° from the Sun. (+1) means the following day.",
            "jpl": "JPL approximate planetary positions",
            "usno": "Altitude and azimuth (USNO)"
        },
        "zh": {
            "eyebrow": "当地观星",
            "title": "规划观测时段",
            "intro": "请选择城市和当地日期。默认城市仅作示例，优先匹配设备时区，不调用 GPS。",
            "cityLabel": "城市",
            "citySearch": "筛选城市",
            "dateLabel": "当地日期",
            "today": "使用今天",
            "night": "太阳低于 −6°",
            "best": "建议时间",
            "alt": "最高仰角",
            "az": "方位",
            "noWindow": "当天太阳未降至地平线下 6°，无合适时段。",
            "invalidDate": "请选择 1900 至 2100 年间有效的当地日期。",
            "limit": "这是近似规划工具。它使用简化地平线和暮光模型，忽略地形、云层、雾霾、光污染和大气折射，也不会请求你的定位。",
            "sourcePrefix": "计算参考",
            "visible": "适合尝试观测",
            "low": "黑夜中最高不到 10°",
            "glare": "离太阳太近",
            "customSummary": "使用自定义地点",
            "customIntro": "输入坐标和 IANA 时区。这些数据只留在本浏览器中，不会写入链接。",
            "customName": "地点名称",
            "latitude": "纬度",
            "longitude": "经度",
            "timeZone": "IANA 时区",
            "customApply": "使用这个地点",
            "customError": "请输入名称、有效的纬度和经度，以及有效的 IANA 时区。",
            "below": "在地平线以下",
            "noCity": "没有匹配的城市。可改用其他名称或自定义地点。",
            "directions": "北 东北 东 东南 南 西南 西 西北",
            "open": "打开三维模型",
            "rule": "从当地正午到次日正午，每 15 分钟估算一次。列出太阳低于地平线 6° 时行星的最高仰角。只在行星仰角至少 10°、离太阳至少 15° 时推荐观测时间。(+1) 表示次日。",
            "jpl": "JPL 行星位置估算",
            "usno": "仰角和方位角（美国海军天文台）"
        },
        "pt": {
            "eyebrow": "Céu local",
            "title": "Planeje uma janela de observação",
            "intro": "Confira a cidade e a data local. A cidade inicial é um exemplo do seu fuso horário, quando disponível. Não usamos GPS.",
            "cityLabel": "Cidade",
            "citySearch": "Filtrar cidades",
            "dateLabel": "Data local",
            "today": "Usar hoje",
            "night": "Sol abaixo de −6°",
            "best": "Horário sugerido",
            "alt": "Altura máxima",
            "az": "Direção",
            "noWindow": "Sem período noturno com o Sol 6° abaixo do horizonte.",
            "invalidDate": "Escolha uma data local válida de 1900 a 2100.",
            "limit": "Esta é uma ajuda aproximada para planejar. Usa um horizonte e um crepúsculo simplificados, ignora terreno, nuvens, fumaça, poluição luminosa e refração, e não pede sua localização.",
            "sourcePrefix": "Referências do cálculo",
            "visible": "Vale a pena observar",
            "low": "Fica abaixo de 10° no céu escuro",
            "glare": "Perto demais do Sol",
            "customSummary": "Usar um local personalizado",
            "customIntro": "Digite coordenadas e um fuso horário IANA. Esses dados ficam neste navegador e não entram em links.",
            "customName": "Nome do local",
            "latitude": "Latitude",
            "longitude": "Longitude",
            "timeZone": "Fuso horário IANA",
            "customApply": "Usar este local",
            "customError": "Digite um nome, latitude e longitude válidas e um fuso horário IANA válido.",
            "below": "Abaixo do horizonte",
            "noCity": "Nenhuma cidade encontrada. Tente outra grafia ou use um local personalizado.",
            "directions": "N NE L SE S SO O NO",
            "open": "Abrir modelo 3D",
            "rule": "Amostras a cada 15 minutos, de meio-dia a meio-dia. Mostramos a altura máxima com o Sol pelo menos 6° abaixo do horizonte. Sugerimos horários com o planeta a 10° ou mais de altura e a pelo menos 15° do Sol. (+1) indica o dia seguinte.",
            "jpl": "Posições aproximadas dos planetas (JPL)",
            "usno": "Altura e azimute (USNO)"
        },
        "es": {
            "eyebrow": "Cielo local",
            "title": "Planifica una ventana de observación",
            "intro": "Confirma la ciudad y la fecha local. La ciudad inicial es un ejemplo de tu zona horaria si está disponible. No usamos GPS.",
            "cityLabel": "Ciudad",
            "citySearch": "Filtrar ciudades",
            "dateLabel": "Fecha local",
            "today": "Usar hoy",
            "night": "Sol por debajo de −6°",
            "best": "Hora sugerida",
            "alt": "Altura máxima",
            "az": "Dirección",
            "noWindow": "No se encontró una noche con el Sol 6° bajo el horizonte.",
            "invalidDate": "Elige una fecha local válida entre 1900 y 2100.",
            "limit": "Es una ayuda aproximada para planificar. Usa un horizonte y un crepúsculo simplificados, ignora terreno, nubes, bruma, contaminación lumínica y refracción, y no pide tu ubicación.",
            "sourcePrefix": "Referencias del cálculo",
            "visible": "Vale la pena observar",
            "low": "Queda por debajo de 10° con cielo oscuro",
            "glare": "Demasiado cerca del Sol",
            "customSummary": "Usar un lugar personalizado",
            "customIntro": "Introduce coordenadas y una zona horaria IANA. Estos datos permanecen en este navegador y no se añaden a los enlaces.",
            "customName": "Nombre del lugar",
            "latitude": "Latitud",
            "longitude": "Longitud",
            "timeZone": "Zona horaria IANA",
            "customApply": "Usar este lugar",
            "customError": "Introduce un nombre, una latitud y longitud válidas y una zona horaria IANA válida.",
            "below": "Bajo el horizonte",
            "noCity": "No se encontró la ciudad. Prueba otro nombre o usa un lugar personalizado.",
            "directions": "N NE E SE S SO O NO",
            "open": "Abrir modelo 3D",
            "rule": "Muestras cada 15 minutos, de mediodía a mediodía. Indicamos la altura máxima con el Sol al menos 6° bajo el horizonte. Solo sugerimos una hora si el planeta está a 10° de altura o más y a 15° o más del Sol. (+1) indica el día siguiente.",
            "jpl": "Posiciones planetarias aproximadas (JPL)",
            "usno": "Altura y acimut (USNO)"
        }
    };
    var lang='en', $=function(id){return root.document.getElementById(id);};
    var locale=function(){return lang==='zh'?'zh-CN':lang==='pt'?'pt-BR':lang==='es'?'es-ES':lang==='en'?'en-GB':lang;};
    var tr=function(key){return copy[lang]?.[key]||root.SiteLanguage.t(copy.en[key],lang)||key;};
    const sky=root.SkyHorizon;
    let useToday=true;
    const local=names=>root.SiteLanguage.phrase(names,lang);
    const selectedCity=()=>cities.find(c=>c.id===$('local-sky-city').value);
    function timeLabel(instant,city) {
        const date=new Date(instant);
        const time=new Intl.DateTimeFormat(locale(),{timeZone:city.tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
        return time+(sky.dateInZone(city.tz,instant)!==$('local-sky-date').value?' (+1)':'');
    }
    function showPlanet(row,city) {
        const {name,status,best,peak}=row;
        const card=document.createElement('article');
        card.className='local-sky-card'+(best?'':' is-low');
        card.setAttribute('role','listitem');
        card.dataset.planet=name;
        const az=best?Math.round(best.az)%360:0;
        const dir=tr('directions').split(' ')[Math.round(az/45)%8];
        const readout=[
            [tr('best'),best?timeLabel(best.utc,city):'—'],
            [tr('alt'),Math.round((best||peak).alt)+'°'],
            [tr('az'),best?dir+' · '+az+'°':'—']
        ];
        // Only fixed catalogue strings and calculated numbers are rendered here.
        card.innerHTML='<header><h3>'+local(planetNames[name])+'</h3><span class="local-sky-orb" style="--planet-color:'+colors[name]+'" aria-hidden="true"></span></header>'+
            '<p class="local-sky-status">'+tr(status)+'</p><dl>'+
            readout.map(([title,value])=>'<dt>'+title+'</dt><dd>'+value+'</dd>').join('')+
            '</dl><a href="/?focus='+name+'">'+tr('open')+' ↗</a>';
        $('local-sky-results').append(card);
    }
    function render() {
        const city=selectedCity(), note=$('local-sky-note'), results=$('local-sky-results');
        results.replaceChildren();
        if(!city) {note.textContent=tr('noCity');return;}
        const date=$('local-sky-date');
        if(useToday) date.value=sky.dateInZone(city.tz);
        const plan=sky.plan(date.value,city);
        if(!plan) {note.textContent=tr('invalidDate');return;}
        const {samples,rows}=plan;
        const label=local(city.name)+' · '+city.tz;
        if(!samples.length) {note.textContent=label+' · '+tr('noWindow');return;}
        const periods=[];
        let start=samples[0];
        samples.forEach((value,i)=>{
            if(samples[i+1]-value===900000) return;
            periods.push(timeLabel(start,city)+' – '+timeLabel(value,city));
            start=samples[i+1];
        });
        note.textContent=label+' · '+tr('night')+' '+periods.join(' / ');
        rows.sort((a,b)=>Number(!!b.best)-Number(!!a.best)||b.peak.alt-a.peak.alt);
        rows.forEach(row=>showPlanet(row,city));
    }
    const fold=value=>value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
    function refillCities(query,keep) {
        const select=$('local-sky-city'),previous=keep||select.value,filter=fold(query);
        const options=cities.filter(c=>!filter||[...c.name, local(c.name)].some(n=>fold(n).includes(filter)));
        options.sort((a,b)=>local(a.name).localeCompare(local(b.name),locale()));
        select.replaceChildren(...options.map(c=>new Option(local(c.name),c.id)));
        if(options.some(c=>c.id===previous)) select.value=previous;
        select.disabled=!options.length;
        render();
    }
    function applyCustom(){
        const name=$('local-sky-custom-name').value.trim();
        const lat=$('local-sky-lat').valueAsNumber,lon=$('local-sky-lon').valueAsNumber;
        const zone=$('local-sky-tz').value.trim(),error=$('local-sky-custom-error');
        let tz;
        try {tz=new Intl.DateTimeFormat('en-US',{timeZone:zone}).resolvedOptions().timeZone;} catch {}
        if(!name||!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)||Math.abs(lon)>180||!tz){
            error.hidden=false;error.textContent=tr('customError');return;
        }
        const item=city('custom',[name,name,name,name],lat,lon,tz);
        const old=cities.findIndex(c=>c.id==='custom');
        if(old>=0) cities[old]=item;
        else cities.push(item);
        error.hidden=true;
        $('local-sky-city-search').value='';
        refillCities('','custom');
    }
    function labels(keep){
        lang=(root.SiteLanguage?.read()||document.documentElement.lang||'en').toLowerCase().split('-')[0];
        if(!copy[lang] && !root.SiteLanguage.extended(lang)) lang='en';
        document.querySelectorAll('[data-sky-key]').forEach(n=>n.textContent=tr(n.dataset.skyKey));
        document.querySelector('.local-sky-controls').setAttribute('aria-label',tr('title'));
        $('local-sky-city').setAttribute('aria-label',tr('cityLabel'));
        $('local-sky-city-search').setAttribute('aria-label',tr('citySearch'));
        $('local-sky-city-search').placeholder=tr('citySearch');
        $('local-sky-date').setAttribute('aria-label',tr('dateLabel'));
        $('local-sky-tz').placeholder=local(['e.g. Asia/Shanghai','例如 Asia/Shanghai','Ex. Asia/Shanghai','P. ej. Asia/Shanghai']);
        $('local-sky-custom-name').placeholder=tr('customName');
        $('local-sky-custom-error').textContent=tr('customError');
        refillCities($('local-sky-city-search').value,keep);
    }
    function init(){
        if(!$('local-sky')||!sky) return;
        const select=$('local-sky-city');
        const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
        const preset=cities.find(c=>c.tz===zone);
        select.addEventListener('change',render);
        $('local-sky-date').addEventListener('change',()=>{useToday=false;render();});
        $('local-sky-today').addEventListener('click',()=>{useToday=true;render();});
        $('local-sky-city-search').addEventListener('input',function(){refillCities(this.value);});
        $('local-sky-custom-apply').addEventListener('click',applyCustom);
        root.addEventListener('aux-language-change',()=>labels());
        labels(preset?.id||'london');
    }
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
    else init();
})(window);
