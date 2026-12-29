import {label} from './words.js?v=2026122721';
import {markers} from './markers.js?v=2026122721';
import {lyPerKpc,wrap} from './camera.js?v=2026122721';

export function panel(host,canvas,places,app,handlers){
    const {spotName,translate:t,exit,visitHref}=app;
    const get=id=>host.querySelector('#disk-'+id);
    const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
    const tool=(key,id)=>'<button class="glass round" id="disk-'+key+'">'+icon(id)+'</button>';
    host.innerHTML=`
    <div class="disk-fade"></div>
    <div class="disk-block disk-name">
        <div id="disk-kicker"></div><h1 id="disk-title"></h1>
        <div id="disk-key"></div>
    </div>
    <div class="disk-block disk-mode">
        <button class="glass" id="disk-exit"></button>
        <button class="glass" id="disk-places" aria-haspopup="dialog"></button>
    </div>
    <div id="disk-pins"></div>
    <div class="disk-block disk-tools"></div>
    <div class="disk-block disk-note" aria-live="polite">
        <div id="disk-distance"></div>
        <h2 id="disk-name"></h2>
        <div id="disk-plane"></div>
        <div id="disk-progress" hidden aria-hidden="true"><i></i></div>
        <div class="disk-actions">
            <button id="disk-go" hidden></button>
            <button id="disk-fly" class="glass" hidden></button>
        </div>
        <a id="disk-photo" hidden></a>
    </div>
    <div class="disk-block disk-row">
        <div id="disk-presets" role="group">
            <button data-viewpoint="angle"></button><button data-viewpoint="top"></button>
            <button data-viewpoint="side"></button>
        </div>
        <button id="disk-orbit" class="glass"></button>
        <button id="disk-dust" class="glass"></button>
    </div>
    <div class="disk-block disk-measure">
        <div id="disk-scale"></div><div id="disk-angle"></div><p id="disk-hint"></p>
    </div>
    <dialog id="disk-menu" aria-labelledby="disk-menu-title">
        <form method="dialog"><h2 id="disk-menu-title"></h2><button class="glass round"></button></form>
        <div id="disk-list"></div>
    </dialog>
    <dialog id="disk-about" aria-labelledby="disk-info">
        <form method="dialog"><h2 id="disk-info"></h2><button class="glass round"></button></form>
        <article>
           <p id="disk-composition"></p><h3 id="disk-source"></h3><p id="disk-coordinates"></p>
           <p id="disk-keys"></p>
           <a href="https://arxiv.org/abs/1904.05721" rel="noopener noreferrer" target="_blank">GRAVITY Collaboration · 2019 ↗</a>
        </article>
    </dialog>`;
    canvas.id='disk-canvas';canvas.tabIndex=0;
    host.prepend(canvas);
    host.querySelector('.disk-tools').innerHTML=tool('plus','plus')+tool('minus','minus')+
        tool('labels','rings')+tool('reset','reset');
    const caption=p=>p.spot?spotName(p):p.id==='sun'?t('solar'):p.id==='center'?t('centerName'):label('all');
    const menu=get('menu'),about=get('about'),list=get('list');
    const text=(id,value)=>{if(get(id).textContent!==value)get(id).textContent=value};
    const describe=(el,name)=>{el.title=name;el.setAttribute('aria-label',name)};
    const pressed=(id,value)=>get(id).setAttribute('aria-pressed',String(value));
    const mode=get('places'),fly=get('orbit'),dust=get('dust');
    function showMenu(){
        handlers.pause();
        if(!menu.open){
            menu.showModal();
            list.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
        }
    }
    function help(){
        handlers.pause();
        if(menu.open)menu.close();
        about.showModal();
    }
    const pins=markers(get('pins'),places,handlers.choose,showMenu,caption);
    const opts=host.querySelectorAll('[data-viewpoint]');
    for(const el of opts)el.onclick=()=>handlers.view(el.dataset.viewpoint);
    fly.onclick=handlers.orbit;dust.onclick=handlers.dust;
    get('exit').onclick=exit;
    get('plus').onclick=()=>handlers.zoom(1.38);
    get('minus').onclick=()=>handlers.zoom(1/1.38);
    get('reset').onclick=()=>handlers.choose('overview');
    get('fly').onclick=handlers.fly;
    get('labels').onclick=handlers.labels;
    mode.onclick=showMenu;
    for(const dialog of [menu,about]){
        const close=dialog.querySelector('button');
        close.innerHTML=icon('cross');
        dialog.onclick=e=>{
            if(e.target!==dialog)return;
            const r=dialog.getBoundingClientRect();
            if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
        };
    }
    let number;
    const format=x=>number.format(Math.round(x));
    const ly=x=>t('short',format(x));
    function translate(){
        number=new Intl.NumberFormat(SiteLanguage.tag(),{maximumFractionDigits:0});
        text('kicker',label('model'));
        text('title',t('title'));
        text('key',label('key'));
        text('hint',label('drag'));
        text('info',label('study'));
        for(const key of ['composition','source','coordinates'])text(key,label(key));
        text('keys',label('scene'));
        get('exit').innerHTML=icon('left')+'<span></span>';
        get('exit').lastElementChild.textContent=label('map');
        mode.textContent=label('places')+' ▾';
        text('menu-title',label('places'));
        canvas.setAttribute('aria-label',label('scene'));
        describe(get('scale'),label('scale'));
        describe(get('plus'),t('zoomIn'));describe(get('minus'),t('zoomOut'));
        describe(get('labels'),t('marks'));describe(get('reset'),t('resetMap'));
        for(const el of host.querySelectorAll('form button'))describe(el,t('close'));
        get('presets').setAttribute('aria-label',t('controls'));
        for(const el of opts)el.textContent=label(el.dataset.viewpoint);
        dust.textContent=label('dust');
        list.replaceChildren();
        for(const p of places.values()){
            if(p.id==='edge')continue;
            const button=document.createElement('button');
            button.dataset.dest=p.id;
            const note=document.createElement('small');
            if(p.ly>0)note.textContent=ly(p.ly);
            button.append(caption(p),note);
            button.onclick=()=>{menu.close();handlers.choose(p.id)};
            list.append(button);
        }
    }
    function update({focus,orbit,dust,labels,trip}){
        const all=focus.id==='overview'||focus.id==='edge';
        host.dataset.focus=focus.id;
        pressed('orbit',orbit);pressed('dust',dust);pressed('labels',labels);
        fly.innerHTML=(orbit?icon('pause'):icon('ship'))+'<span></span>';
        fly.lastElementChild.textContent=orbit?t('pause'):label('orbit');
        describe(fly,fly.lastElementChild.textContent);
        for(const el of list.children)el.setAttribute('aria-current',String(el.dataset.dest===(all?'overview':focus.id)));
        const sun=focus.id==='sun';
        text('distance',all||sun?t('route')+' · '+ly(app.centre.ly):t('distance',ly(focus.ly)));
        text('name',all?'':caption(focus));
        text('plane',focus.spot?label('plane')+'  '+(focus.height>0?'+':'−')+ly(Math.abs(focus.height)):'');
        const go=get('go'),photo=get('photo'),flight=get('fly');
        flight.hidden=!trip&&!all&&!sun;
        get('progress').hidden=!trip;
        if(!trip)delete host.dataset.leg;
        host.dataset.flight=trip?(trip.paused?'paused':'running'):'idle';
        text('fly',trip?t(trip.paused?'resume':'pause'):t('fly'));
        if(trip){
            text('name','');
            text('distance',t('travel')+' · '+t('fly'));
        }
        go.hidden=all||!!focus.spot||!!trip;
        photo.hidden=!focus.spot;
        if(focus.spot){
            photo.textContent=t('observe')+' ↗';
            photo.href=visitHref(focus.id,SiteLanguage.read());
        }else if(!all){
            go.textContent=(sun?label('nearby'):label('centrePhoto'))+' →';
            go.onclick=sun?()=>document.getElementById('switch-scale').click():exit;
        }
        get('pins').hidden=!labels;
        if(labels)pins.measure();
    }
    function frame(view,pose,focus,labels,w,h){
        const az=wrap(pose.az);
        get('plus').disabled=pose.span<=1;
        get('minus').disabled=pose.span>=60;
        for(const el of opts){
            const key=el.dataset.viewpoint;
            const yes=key==='side'?Math.abs(pose.el)<.001:key==='top'?Math.abs(pose.el-90)<.001:Math.abs(pose.el)>.001&&Math.abs(pose.el-90)>.001;
            el.setAttribute('aria-pressed',String(yes));
        }
        const units=pose.span*lyPerKpc/Math.min(w,h);
        const length=[20000,10000,5000,2000,1000,500,200,100].find(x=>x/units<Math.min(154,w*.25))||100;
        get('scale').style.width=length/units+'px';
        text('scale',ly(length));
        text('angle',(Math.round(az)%360)+'°  /  '+(pose.el>0?'+':'')+Math.round(pose.el)+'°');
        pins.draw(view,focus,labels,w,h);
    }
    const bar=get('progress').firstElementChild;
    function progress(stage,fraction){
        bar.style.transform='scaleX('+fraction+')';
        if(host.dataset.leg!==stage)host.dataset.leg=stage;
    }
    return {translate,update,frame,progress,help,pick:pins.pick,measure:pins.measure};
}
