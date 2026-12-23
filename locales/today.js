(function (root) {
    'use strict';
    var STRINGS = {
        "3D Solar System": ["三维太阳系", "Sistema Solar 3D", "Sistema Solar 3D"],
        "Today’s sky": ["今日天空", "Céu de hoje", "Cielo de hoy"],
        "Open the 3D explorer": ["打开三维探索器", "Abrir o explorador 3D", "Abrir el explorador 3D"],
        "Distances now": ["实时距离", "Distâncias agora", "Distancias ahora"],
        "Visible tonight": ["今晚可见", "Visível esta noite", "Visible esta noche"],
        "LIVE SKY CALENDAR": ["实时天空日历", "CALENDÁRIO DO CÉU AO VIVO", "CALENDARIO DEL CIELO EN VIVO"],
        "Today’s Solar System": ["今日太阳系", "Sistema Solar de hoje", "Sistema Solar de hoy"],
        todayLead: ["选择日期，查看太阳系的大致几何位置、月相和即将发生的天空事件。所有计算都在浏览器中完成。", "Escolha uma data para ver a geometria aproximada do Sistema Solar, a fase da Lua e os próximos eventos. Tudo é calculado no navegador.", "Elige una fecha para ver la geometría aproximada del sistema solar, la fase lunar y los próximos eventos. Todo se calcula en tu navegador."],
        "Calendar date": ["日历日期", "Data do calendário", "Fecha del calendario"],
        "Use today": ["使用今天", "Usar hoje", "Usar hoy"],
        "AT A GLANCE": ["一览", "EM RESUMO", "EN UN VISTAZO"],
        "Sky snapshot": ["天空快照", "Panorama do céu", "Panorama del cielo"],
        "Open today’s mission": ["打开今日任务", "Abrir a missão de hoje", "Abrir la misión de hoy"],
        "PLANET TRACKER": ["行星追踪", "RASTREADOR PLANETÁRIO", "RASTREADOR PLANETARIO"],
        "Where the planets are": ["行星在哪里", "Onde estão os planetas", "Dónde están los planetas"],
        "MOON WATCH": ["月球观测", "OBSERVAÇÃO DA LUA", "OBSERVACIÓN DE LA LUNA"],
        "Moon phase": ["月相", "Fase da Lua", "Fase lunar"],
        "SPACE PASSPORT": ["探索护照", "PASSAPORTE ESPACIAL", "PASAPORTE ESPACIAL"],
        "Event filters": ["筛选天象", "Filtros de eventos", "Filtros de eventos"],
        "Today’s mission": ["今日任务", "Missão de hoje", "Misión de hoy"],
        missionCopy: ["每日任务在当地午夜更新，探索护照会在这台设备上记录你的进度。", "A missão muda à meia-noite no seu horário local. O passaporte acompanha seu progresso neste dispositivo.", "La misión cambia a la medianoche local. El pasaporte registra tu progreso en este dispositivo."],
        "Start the daily mission": ["开始每日任务", "Começar a missão diária", "Comenzar la misión diaria"],
        "Review today’s mission": ["查看今日任务", "Rever a missão de hoje", "Revisar la misión de hoy"],
        "LOOK AHEAD": ["展望未来", "OLHE PARA FRENTE", "MIRA HACIA ADELANTE"],
        "Astronomy event calendar": ["天文事件日历", "Calendário de eventos astronômicos", "Calendario de eventos astronómicos"],
        "All events": ["全部事件", "Todos os eventos", "Todos los eventos"],
        Eclipses: ["日食月食", "Eclipses", "Eclipses"],
        Oppositions: ["行星冲日", "Oposições", "Oposiciones"],
        "Show year": ["显示年份", "Mostrar ano", "Mostrar año"],
        "Event note": ["日月食日期来自 NASA 食典，冲日日期根据 JPL 轨道根数估算。三维链接展示当日世界时 12 点的太阳系，实际发生时刻和各地可见情况会有差异。", "Datas de eclipses segundo o catálogo da NASA. Oposições estimadas com elementos do JPL. Os links em 3D mostram o sistema às 12h UTC de cada data. O horário exato e a visibilidade local variam.", "Las fechas de los eclipses provienen del catálogo de la NASA. Las oposiciones se estiman con elementos del JPL. Los enlaces 3D muestran el sistema a las 12 UTC de cada fecha. La hora exacta y la visibilidad local varían."],
        "NASA eclipse data": ["NASA 日食月食数据", "Dados de eclipses da NASA", "Datos de eclipses de NASA"],
        "JPL elements": ["JPL 行星元素", "Elementos da JPL", "Elementos de JPL"],
        "How this works": ["工作原理", "Como funciona", "Cómo funciona"],
        methodCopy: ["行星位置使用 JPL 的公元前 3000 年至公元 3000 年近似开普勒元素，月球使用 Meeus 截短级数。这些结果适合教学，不是望远镜级星历。本页面不会请求你的位置。", "As posições usam os elementos keplerianos aproximados da JPL de 3000 a.C. a 3000 d.C. A Lua usa uma série truncada de Meeus. São estimativas para ensino, não uma efeméride de precisão. Esta página não pede sua localização.", "Las posiciones usan los elementos keplerianos aproximados de JPL de 3000 a.C. a 3000 d.C. La Luna usa una serie truncada de Meeus. Son estimaciones educativas, no una efeméride de precisión. Esta página no solicita tu ubicación."],
        "Explore the full 3D model": ["探索完整三维模型", "Explorar o modelo 3D completo", "Explorar el modelo 3D completo"],
        "Read the explorer guide": ["阅读探索指南", "Ler o guia do explorador", "Leer la guía del explorador"],
        "Planet sizes and distances": ["行星大小与距离", "Tamanhos e distâncias dos planetas", "Tamaños y distancias planetarias"],
        footerNote: ["这些数值由浏览器在本地计算。事件时间均为 UTC，除非另有说明。", "O navegador calcula estes valores localmente. Os horários dos eventos são UTC, salvo indicação em contrário.", "Tu navegador calcula estos valores localmente. Las horas de los eventos son UTC salvo indicación contraria."],
        "Right now": ["此刻", "Agora", "Ahora"],
        "Earth–Sun distance": ["日地距离", "Distância Terra–Sol", "Distancia Tierra–Sol"],
        "Moon phase today": ["今日月相", "Fase da Lua hoje", "Fase lunar de hoy"],
        "Next event": ["下一事件", "Próximo evento", "Próximo evento"],
        "Computed in your browser": ["由浏览器计算", "Calculado no navegador", "Calculado en tu navegador"],
        "Distance from Earth": ["距地距离", "Distância da Terra", "Distancia desde la Tierra"],
        "Ecliptic elongation": ["黄经距角", "Elongação eclíptica", "Elongación eclíptica"],
        "Motion": ["运动", "Movimento", "Movimiento"],
        "Open in 3D": ["在三维中打开", "Abrir em 3D", "Abrir en 3D"],
        "evening sky": ["傍晚天空", "céu da tarde", "cielo vespertino"],
        "morning sky": ["清晨天空", "céu da manhã", "cielo matutino"],
        "near the Sun": ["靠近太阳", "perto do Sol", "cerca del Sol"],
        "near opposition": ["接近冲日", "perto da oposição", "cerca de la oposición"],
        "approaching": ["正在接近", "aproximando-se", "acercándose"],
        "receding": ["正在远离", "afastando-se", "alejándose"],
        "Next phases": ["接下来月相", "Próximas fases", "Próximas fases"],
        "illumination": ["受光", "iluminada", "iluminada"],
        "No events match this filter.": ["没有符合此筛选条件的事件。", "Nenhum evento corresponde a este filtro.", "Ningún evento coincide con este filtro."],
        "estimated": ["估算", "estimativa", "estimada"],
        "Annular solar eclipse": ["日环食", "Eclipse solar anular", "Eclipse solar anular"],
        "Total lunar eclipse": ["月全食", "Eclipse lunar total", "Eclipse lunar total"],
        "Total solar eclipse": ["日全食", "Eclipse solar total", "Eclipse solar total"],
        "Partial lunar eclipse": ["月偏食", "Eclipse lunar parcial", "Eclipse lunar parcial"],
        "Penumbral lunar eclipse": ["半影月食", "Eclipse lunar penumbral", "Eclipse lunar penumbral"],
        "at opposition": ["冲日", "em oposição", "en oposición"],
        "Next": ["下一次", "Próximo", "Próximo"],
        "Past": ["已过去", "Passado", "Pasado"],
        "UTC": ["UTC", "UTC", "UTC"],
        "No location requested": ["不会请求位置", "Sem pedido de localização", "Sin solicitar ubicación"],
        Snapshot: ["快照", "Instantâneo", "Instantánea"],
        "same UTC clock time as now": ["与当前相同的 UTC 时刻", "mesmo horário UTC de agora", "misma hora UTC que ahora"],
        "Home world": ["所在行星", "planeta de origem", "planeta de origen"],
        "from the Sun": ["距太阳", "do Sol", "del Sol"],
        events: ["个事件", "eventos", "eventos"],
        "Switch language": ["切换语言", "Mudar idioma", "Cambiar idioma"]
    };
    var english = {
        todayLead: "Set a date and see the approximate geometry of the Solar System, the Moon’s phase, and the next sky events. Everything is calculated in your browser.",
        missionCopy: "A new activity appears at local midnight. Your passport tracks your progress on this device.",
        "Event note": "Eclipse dates come from NASA’s catalog. Opposition dates are estimates using JPL elements. The 3D links show the system at 12:00 UTC on each date. Local visibility and the exact event time vary.",
        methodCopy: "The planet positions use JPL’s approximate 3000 BC–3000 AD Keplerian elements. The Moon uses a truncated Meeus series. These are teaching estimates, not a telescope-grade ephemeris. The page does not request your location.",
        footerNote: "Your browser computes these values locally. Times shown for events are UTC unless stated.",
        events: "events",
        Snapshot: "Snapshot",
        "same UTC clock time as now": "same UTC clock time as now",
        "Home world": "Home world",
        "from the Sun": "from the Sun"
    };
    Object.keys(STRINGS).forEach(function (key) { if (!english[key]) english[key] = key; });
    function fourLanguageRow(key) {
        var row = STRINGS[key] || [];
        return [english[key] || key, row[0], row[1], row[2]];
    }
    function phrase(key, lang) {
        var row = fourLanguageRow(key);
        if (root.SiteLanguage && typeof root.SiteLanguage.phrase === 'function') {
            return root.SiteLanguage.phrase(row, lang || (root.SiteLanguage.read ? root.SiteLanguage.read() : 'en'));
        }
        var index = { en: 0, zh: 1, pt: 2, es: 3 }[lang || 'en'];
        return row[index == null ? 0 : index] || row[0];
    }
    root.TodayLocale = {
        strings: STRINGS,
        t: function (key, lang) {
            return phrase(key, lang);
        }
    };
    if (root.SiteLanguage && root.SiteLanguage.register) {
        var pairs = {};
        Object.keys(STRINGS).forEach(function (key) { pairs[key] = [STRINGS[key][1], STRINGS[key][2]]; });
        root.SiteLanguage.register(pairs);
    }
}(typeof globalThis !== 'undefined' ? globalThis : this));
