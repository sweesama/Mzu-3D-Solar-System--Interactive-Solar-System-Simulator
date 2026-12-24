(() => {
    const from=new URLSearchParams(location.search);
    const galaxy=from.get('from')==='galaxy';
    const stop=from.get('stop');
    function route(link,lang){
        const id=link.dataset.stop;
        const query=new URLSearchParams({lang});
        if(id){
            query.set('target',id);
            query.set('from','atlas');
            if(galaxy)query.set('via','galaxy');
        }else if(galaxy){
            query.set('view','galaxy');
            query.set('from','gallery');
        }else{
            query.set('deep','1');
        }
        if(galaxy&&/^[A-Za-z0-9]{1,24}$/.test(stop||''))query.set('stop',stop);
        if(id)link.search=query;
        else link.href=(galaxy?'nearby-stars.html':'./')+'?'+query;
    }

    // Cards can be clicked while the HTML is still streaming. Carry the
    // original map position even before translation or sharing is ready.
    function follow(event){
        const link=event.target.closest('a[data-stop],a#back');
        if(!link)return;
        const lang=SiteLanguage.read();
        route(link,lang);
        if(link.dataset.stop)window.SiteAnalytics?.track('deep_enter',{target_id:link.dataset.stop,source:'atlas',language:lang});
    }
    document.addEventListener('click',follow,true);
    document.addEventListener('auxclick',follow,true);
    document.addEventListener('DOMContentLoaded',()=>{
        const title=document.title;
        const back=document.getElementById('back');
        const cards=document.querySelectorAll('a[data-stop]');
        const labels=[...document.querySelectorAll('[data-zh]')].map(el=>[el,el.textContent]);
        SiteLanguage.bind('lang-toggle',lang=>{
            for(const [el,en] of labels)el.textContent=el.dataset[lang]||SiteLanguage.t(en);
            document.title=lang==='en'?title:document.querySelector('h1').textContent+' · '+SiteLanguage.t('3D Solar System');
            route(back,lang);
            if(galaxy)back.querySelector('.back-label').textContent=document.querySelector('aside a span').textContent;
            for(const a of cards)route(a,lang);
        });
        window.SiteAnalytics?.track('deep_guide',{language:SiteLanguage.read()});
    });
})();
