// Shared by the nearby stars, Milky Way and Local Group maps.
window.ZoomNavigation=(()=>{
    'use strict';
    const labels={
        en:['Scale journey','Open continuous scale journey'],
        zh:['尺度之旅','打开连续尺度之旅'],
        pt:['Viagem de escala','Abrir a viagem pela escala cósmica'],
        es:['Viaje de escala','Abrir el viaje por la escala cósmica']
    };
    const params=new URLSearchParams(location.search);
    const fromZoom=params.get('from')==='zoom';
    const entryLang=params.get('lang')||SiteLanguage.read();
    const entryLength=history.length;
    let previous;
    if(fromZoom&&document.referrer){
        const ref=new URL(document.referrer);
        if(ref.origin===location.origin&&ref.pathname==='/cosmic-journey.html')previous=ref;
    }
    function backHref(){
        const lang=SiteLanguage.read();
        const q=new URLSearchParams({view:'zoom',lang});
        const fields=[
            ['zp','progress',0,1],['zy','yaw',-Math.PI,Math.PI],
            ['zt','tilt',-1.35,1.35],['zjd','jd',1721425.5,2817152.5]
        ];
        for(const [key,name,min,max] of fields){
            const n=Number(params.get(key));
            if(params.has(key)&&Number.isFinite(n)&&min<=n&&n<=max)q.set(name,String(n));
        }
        const from=params.get('zfrom'),focus=params.get('zfocus');
        if(['solar','gallery','nearby','galaxy','group'].includes(from))q.set('from',from);
        if(/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(focus||''))q.set('focus',focus);
        if(params.get('zcalendar')==='off')q.set('calendar','off');
        if(params.get('zl')==='off')q.set('labels','off');
        // Keep the original entry point even if the user changed languages.
        if(previous&&!params.has('zfrom')){
            for(const key of ['from','focus','jd','calendar']){
                if(previous.searchParams.has(key))q.set(key,previous.searchParams.get(key));
            }
        }
        return 'cosmic-journey.html?'+q;
    }
    if(previous)document.getElementById('back').addEventListener('click',e=>{
        if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        if(history.state?.mapSteps||history.length<2||history.length!==entryLength||entryLang!==SiteLanguage.read())return;
        e.preventDefault();history.back();
    });
    function update(from,stop,focus){
        const lang=SiteLanguage.read();
        const [label,title]=labels[lang]||labels.en.map(s=>SiteLanguage.t(s));
        const a=document.getElementById('zoom-journey');
        const query=new URLSearchParams({view:'zoom',lang,from,focus});
        // Use a framing that fits the selected object between the guide stops.
        const between=from==='nearby'&&!['Sun','ProximaCentauri'].includes(focus)
            ||from==='group'&&focus!=='AndromedaGalaxy'
            ||from==='galaxy'&&!['center','sun','overview','edge'].includes(focus);
        if(from==='group'&&focus==='TriangulumGalaxy')query.set('stop','triangulum');
        else if(!between)query.set('stop',stop);
        a.href='cosmic-journey.html?'+query;
        a.querySelector('span').textContent=label;
        a.setAttribute('aria-label',title);a.title=title;
    }
    return Object.freeze({fromZoom,backHref,update,label:()=>labels[SiteLanguage.read()]?.[0]||SiteLanguage.t(labels.en[0])});
})();
