(() => {
    const title=document.title;
    const from=new URLSearchParams(location.search);
    const back=document.getElementById('back');
    const cards=[...document.querySelectorAll('a[data-stop]')];
    const stops=cards.map(a=>a.dataset.stop);
    const labels=[...document.querySelectorAll('[data-zh]')].map(el=>[el,el.textContent]);
    const galaxy=from.get('from')==='galaxy';
    const stop=from.get('stop');
    SiteLanguage.bind('lang-toggle',lang=>{
        for(const [el,en] of labels)el.textContent=el.dataset[lang]||en;
        document.title=lang==='en'?title:document.querySelector('h1').textContent+' · 3D Solar System';
        back.href='./?deep=1&lang='+lang;
        if(galaxy){
            const query=new URLSearchParams({view:'galaxy',lang,from:'gallery'});
            if(/^[A-Za-z0-9]{1,24}$/.test(stop||''))query.set('stop',stop);
            back.href='nearby-stars.html?'+query;
            back.querySelector('span').textContent=document.querySelector('aside a span').textContent;
        }
        for(const a of cards){
            const query=new URLSearchParams({target:a.dataset.stop,from:'atlas',lang});
            if(galaxy){
                query.set('via','galaxy');
                if(stop&&/^[A-Za-z0-9]{1,24}$/.test(stop))query.set('stop',stop);
            }
            a.search=query;
        }
    });
    document.addEventListener('click',e=>{
        const id=e.target.closest('[data-stop]')?.dataset.stop;
        if(stops.includes(id))SiteAnalytics.track('deep_enter',{target_id:id,source:'atlas',language:SiteLanguage.read()});
    });
    SiteAnalytics.track('deep_guide',{language:SiteLanguage.read()});
})();
