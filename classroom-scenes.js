'use strict';

// Local controls and diagrams for gravity, light and the seasons.
(() => {
    const scene = document.getElementById('class-scene');
    if (!scene) return;
    const tabs = [...document.querySelectorAll('[data-flow-activity]')];
    if (!tabs.length) return;
    const controls = document.getElementById('class-controls') || (() => {
        const node = document.createElement('div'); node.id = 'class-controls';
        scene.insertAdjacentElement('afterend', node); return node;
    })();

    const languages = {
        en: { model:'Interactive model', choose:'Choose a world', body:'Body', speed:'Launch speed', height:'Peak height', flight:'Time in air', same:'Same launch speed', distance:'Distance from Sun', target:'Destination', travel:'Travel time', pulse:'Send light pulse', pulseSent:'Pulse is travelling', latitude:'Latitude', tilt:'Axial tilt', season:'Orbital season', daylight:'Daylight', declination:'Solar declination', spring:'March equinox', summer:'June solstice', autumn:'September equinox', winter:'December solstice', reset:'Reset', gravityNote:'Vacuum model. Air resistance and posture are omitted.', lightNote:'One astronomical unit is about 499 seconds of light travel.', seasonNote:'Geometric daylight. Refraction and terrain are omitted.', sec:'s', hour:'h', au:'AU', north:'N', south:'S' },
        zh: { model:'互动模型', choose:'选择天体', body:'天体', speed:'起跳速度', height:'最高高度', flight:'滞空时间', same:'相同起跳速度', distance:'距太阳距离', target:'接收天体', travel:'传播时间', pulse:'发出光脉冲', pulseSent:'光脉冲正在传播', latitude:'纬度', tilt:'地轴倾角', season:'轨道季节', daylight:'白昼', declination:'太阳赤纬', spring:'三月春分', summer:'六月夏至', autumn:'九月秋分', winter:'十二月冬至', reset:'重置', gravityNote:'真空模型，未加入空气阻力和身体姿态。', lightNote:'一个天文单位的光行程约需 499 秒。', seasonNote:'几何日照模型，未加入大气折射和地形。', sec:'秒', hour:'小时', au:'天文单位', north:'北', south:'南' },
        pt: { model:'Modelo interativo', choose:'Escolha um mundo', body:'Corpo', speed:'Velocidade inicial', height:'Altura máxima', flight:'Tempo no ar', same:'Mesma velocidade inicial', distance:'Distância ao Sol', target:'Destino', travel:'Tempo de viagem', pulse:'Enviar pulso de luz', pulseSent:'O pulso está viajando', latitude:'Latitude', tilt:'Inclinação axial', season:'Estação orbital', daylight:'Luz do dia', declination:'Declinação solar', spring:'Equinócio de março', summer:'Solstício de junho', autumn:'Equinócio de setembro', winter:'Solstício de dezembro', reset:'Redefinir', gravityNote:'Modelo no vácuo. Resistência do ar e postura não entram.', lightNote:'Uma unidade astronômica equivale a cerca de 499 segundos de luz.', seasonNote:'Luz do dia geométrica. Refração e relevo não entram.', sec:'s', hour:'h', au:'UA', north:'N', south:'S' },
        es: { model:'Modelo interactivo', choose:'Elige un mundo', body:'Cuerpo', speed:'Velocidad inicial', height:'Altura máxima', flight:'Tiempo en el aire', same:'Misma velocidad inicial', distance:'Distancia al Sol', target:'Destino', travel:'Tiempo de viaje', pulse:'Enviar pulso de luz', pulseSent:'El pulso está viajando', latitude:'Latitud', tilt:'Inclinación axial', season:'Estación orbital', daylight:'Luz diurna', declination:'Declinación solar', spring:'Equinoccio de marzo', summer:'Solsticio de junio', autumn:'Equinoccio de septiembre', winter:'Solsticio de diciembre', reset:'Restablecer', gravityNote:'Modelo en vacío. No incluye resistencia del aire ni postura.', lightNote:'Una unidad astronómica equivale a unos 499 segundos de luz.', seasonNote:'Luz diurna geométrica. No incluye refracción ni terreno.', sec:'s', hour:'h', au:'UA', north:'N', south:'S' },
        vi: { model:'Mô hình tương tác', choose:'Chọn một thế giới', body:'Thiên thể', speed:'Vận tốc ban đầu', height:'Độ cao cực đại', flight:'Thời gian bay', same:'Cùng vận tốc ban đầu', distance:'Khoảng cách đến Mặt Trời', target:'Đích đến', travel:'Thời gian truyền', pulse:'Gửi xung ánh sáng', pulseSent:'Xung ánh sáng đang truyền', latitude:'Vĩ độ', tilt:'Độ nghiêng trục', season:'Mùa trên quỹ đạo', daylight:'Thời gian ban ngày', declination:'Xích vĩ Mặt Trời', spring:'Xuân phân tháng Ba', summer:'Hạ chí tháng Sáu', autumn:'Thu phân tháng Chín', winter:'Đông chí tháng Mười Hai', reset:'Đặt lại', gravityNote:'Mô hình chân không, bỏ qua lực cản không khí và tư thế.', lightNote:'Một đơn vị thiên văn tương đương khoảng 499 giây ánh sáng.', seasonNote:'Mô hình ngày hình học, bỏ qua khúc xạ và địa hình.', sec:'giây', hour:'giờ', au:'AU', north:'B', south:'N' },
        fr: { model:'Modèle interactif', choose:'Choisir un monde', body:'Corps', speed:'Vitesse initiale', height:'Hauteur maximale', flight:'Temps de vol', same:'Même vitesse initiale', distance:'Distance au Soleil', target:'Destination', travel:'Temps de trajet', pulse:'Envoyer une impulsion', pulseSent:'L’impulsion est en route', latitude:'Latitude', tilt:'Inclinaison de l’axe', season:'Saison orbitale', daylight:'Durée du jour', declination:'Déclinaison solaire', spring:'Équinoxe de mars', summer:'Solstice de juin', autumn:'Équinoxe de septembre', winter:'Solstice de décembre', reset:'Réinitialiser', gravityNote:'Modèle sous vide. Résistance de l’air et posture exclues.', lightNote:'Une unité astronomique représente environ 499 secondes de trajet lumineux.', seasonNote:'Durée du jour géométrique. Réfraction et relief exclus.', sec:'s', hour:'h', au:'UA', north:'N', south:'S' }
    };
    const bodies = {
        earth: { g:9.8, au:1, color:'#66d8e8', en:'Earth', zh:'地球', pt:'Terra', es:'Tierra', vi:'Trái Đất', fr:'Terre' },
        moon: { g:1.62, au:.00257, color:'#d5d8df', en:'Moon', zh:'月球', pt:'Lua', es:'Luna', vi:'Mặt Trăng', fr:'Lune' },
        mars: { g:3.71, au:1.524, color:'#e99a70', en:'Mars', zh:'火星', pt:'Marte', es:'Marte', vi:'Sao Hỏa', fr:'Mars' }
    };
    const targets = {
        earth: { au:1, color:'#66d8e8', en:'Earth', zh:'地球', pt:'Terra', es:'Tierra', vi:'Trái Đất', fr:'Terre' },
        jupiter: { au:5.203, color:'#eac995', en:'Jupiter', zh:'木星', pt:'Júpiter', es:'Júpiter', vi:'Sao Mộc', fr:'Jupiter' },
        neptune: { au:30.07, color:'#769bff', en:'Neptune', zh:'海王星', pt:'Netuno', es:'Neptuno', vi:'Sao Hải Vương', fr:'Neptune' }
    };
    const defaults = { gravityBody:'earth', speed:10, lightBody:'earth', distance:1, latitude:45, tilt:23.44, season:0, pulse:false };
    const state = { ...defaults };
    const lang = () => { const value=(document.documentElement.lang||'en').toLowerCase(); return value.startsWith('zh')?'zh':value.startsWith('pt')?'pt':value.startsWith('es')?'es':value.startsWith('vi')?'vi':value.startsWith('fr')?'fr':'en'; };
    const text = key => (languages[lang()] || languages.en)[key] || languages.en[key] || key;
    const name = item => item[lang()] || item.en;
    const esc = value => String(value).replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[character]));
    const number = (value, places=2) => Number(value).toLocaleString(lang(), { maximumFractionDigits:places, minimumFractionDigits:places });
    const selected = () => tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.dataset.flowActivity || 'gravity';
    const range = (id,min,max,step,value,label,unit) => `<div class="instrument-range"><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${esc(label)}"><output id="${id}-value">${value}${unit || ''}</output></div>`;
    const result = (id,label,value) => `<div class="instrument-result"><span>${esc(label)}</span><strong id="${id}">${value}</strong></div>`;
    const field = (label,content) => `<label class="instrument-field"><span>${esc(label)}</span>${content}</label>`;
    const local = (...labels)=>window.SiteLanguage.phrase(labels);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const diagrams = (content, description) => `<svg class="instrument-visual" viewBox="0 0 720 430" role="img" aria-label="${esc(description)}">
        <defs>
            <radialGradient id="halo"><stop stop-color="#ffdf77"/><stop offset=".22" stop-color="#feaf30" stop-opacity=".8"/><stop offset=".49" stop-color="#fa8012" stop-opacity=".16"/><stop offset="1" stop-color="#ff8000" stop-opacity="0"/></radialGradient>
            <radialGradient id="shade" cx=".23" cy=".34" r=".81"><stop stop-color="#edf9ff" stop-opacity=".04"/><stop offset=".37" stop-opacity="0"/><stop offset=".65" stop-color="#030720" stop-opacity=".6"/><stop offset=".91" stop-color="#00010d" stop-opacity=".94"/><stop offset="1" stop-color="#204877" stop-opacity=".8"/></radialGradient>
            <linearGradient id="day"><stop stop-color="#bde1ff" stop-opacity=".04"/><stop offset=".43" stop-opacity="0"/><stop offset=".54" stop-color="#050b16" stop-opacity=".87"/><stop offset="1" stop-color="#020515" stop-opacity=".94"/></linearGradient>
            <linearGradient id="lightbeam"><stop stop-color="#ffbd4b"/><stop offset="1" stop-color="#fff8e6" stop-opacity=".45"/></linearGradient>
            <filter id="defocus" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>
        </defs>
        <g fill="#e3ebf9" text-anchor="middle" font-family="inherit" font-size="22">${content}</g></svg>`;
    function sphere(id,x,y,r,axis=0) {
        const src=id==='moon'?'/textures/previews/2k_moon.webp':id==='sun'?'/textures/sandbox/sun.webp':
            '/textures/overview/2k_'+(id==='earth'?'earth_daymap':id)+'.webp';
        const disc='disc-'+id;
        return `<g transform="translate(${x} ${y})">
        ${id==='sun'?`<circle r="${4.1*r}" fill="url(#halo)"/>`:`<circle r="${r}" fill="${id==='earth'?'#379dee':'#b6c3d1'}" opacity=".45" filter="url(#defocus)"/>`}
        <clipPath id="${disc}"><circle r="${r}"/></clipPath>
        <g clip-path="url(#${disc})"><image href="${src}" x="${-2*r}" y="${-r}" width="${4*r}" height="${2*r}" transform="rotate(${axis})" preserveAspectRatio="xMidYMid slice"/>
        ${id==='earth'?`<image href="/textures/overview/2k_earth_clouds.webp" x="${-2*r}" y="${-r}" width="${4*r}" height="${2*r}" transform="rotate(${axis})" opacity=".52" style="mix-blend-mode:screen"/>`:''}
        <circle r="${r}" fill="${id==='sun'?'#ffbb2440':axis||selected()==='seasons'?'url(#day)':'url(#shade)'}" stroke="${id==='sun'?'#fff195':'#96ceff'}" stroke-opacity=".68" stroke-width="3"/></g></g>`;
    }
    function jumpView(body,height,flight) {
        const top=292-210*height/(height+8), amount=292-top;
        const launch = local('Jump','起跳','Saltar','Saltar','Nhảy','Sauter');
        const path = Array.from({length:41},(_,i)=>(-4*(i/40)*(1-i/40)*amount).toFixed(2)).join(';');
        return diagrams(`${sphere(state.gravityBody,172,210,112)}
          <text x="172" y="365">${esc(name(body))}</text>
          <text x="172" y="398" font-size="19" fill="#b1c2d9">g = ${number(body.g)} m/s²</text>
          <path d="M378 306H668M490 295V${top}H610" fill="none" stroke="#869ab3" stroke-width="1.6" stroke-dasharray="5 6"/>
          <path d="M404 306H621" fill="none" stroke="#ffd678" stroke-width="3"/>
          <circle cx="490" cy="${top}" r="8" fill="none" stroke="#ffcf6b" stroke-width="2"/>
          <text x="490" y="${top-27}" fill="#ffdc8e" font-size="28">${number(height)} m</text>
          <g transform="translate(490 292)"><circle r="11" fill="#fff1c4" stroke="#f5b32c" stroke-width="3">
          ${!motion.matches?`<animateTransform attributeName="transform" type="translate" values="${path.split(';').map(p=>'0 '+p).join(';')}" dur="${Math.min(5,Math.max(1,flight))}s" repeatCount="1"/>`:''}</circle></g>
          <text x="490" y="366">${esc(launch)} · ${number(state.speed,1)} m/s</text>`,name(body)+' · '+number(height)+' m');
    }
    function travelView(display) {
        const sun=local('Sun','太阳','Sol','Sol','Mặt Trời','Soleil');
        const target=targets[state.lightBody], custom=Math.abs(state.distance-target.au)>.0005;
        const targetName=custom?local('Receiver','接收点','Receptor','Receptor','Điểm nhận','Récepteur'):name(target);
        const end=custom?604:548;
        return diagrams(`${sphere('sun',105,213,53)}
            <text x="105" y="319">${sun}</text>
            ${custom?'<g transform="translate(604 213)"><circle r="30" fill="none" stroke="#7bcff7" stroke-width="2"/><circle r="6" fill="#fff"/></g>':sphere(state.lightBody,604,213,43)}
            <text x="604" y="319">${esc(targetName)}</text>
            <path d="M169 213H${end}" stroke="url(#lightbeam)" stroke-width="2" stroke-dasharray="5 5"/>
            <text x="360" y="110" fill="#ffda8a" font-size="34">${display}</text>
            <text x="360" y="155">${number(state.distance,3)} ${text('au')}</text>
            <g transform="translate(${state.pulse?end:169} 213)">
              ${state.pulse&&!motion.matches?`<animateTransform attributeName="transform" type="translate" from="169 213" to="${end} 213" dur="${(.8+.8*Math.sqrt(state.distance)).toFixed(2)}s" fill="freeze"/>`:''}
              <circle r="20" fill="#ffbc47" opacity=".74" filter="url(#defocus)"/><circle r="7" fill="#fffaec"/>
            </g>`,sun+' → '+targetName+' · '+display);
    }
    function seasonsView(declination,daylight) {
        // Side view in the plane containing the Sun and the axis. The axis
        // leans toward the Sun for positive solar declination.
        const x=446,y=206,r=123,lat=state.latitude*Math.PI/180;
        const band=-r*Math.sin(lat), half=r*Math.cos(lat);
        const show=`<g transform="translate(${x} ${y}) rotate(${-declination})">
            <path d="M0 -157V157" stroke="#e6f2ff" stroke-width="2" stroke-dasharray="6 4"/>
            <path d="M${-half} ${band}H${half}" stroke="#ffcd65" stroke-width="3"/>
            <circle cx="${-half}" cy="${band}" r="6" fill="#ffca4b" stroke="#fff" stroke-width="2"/>
            <text x="0" y="-168" fill="#a8dcff">N</text></g>`;
        return diagrams(`${sphere('sun',90,206,41)}
          <path d="M143 206H302m-12 -7 12 7-12 7M160 158h127M160 254h127" stroke="#ffce75" opacity=".7" stroke-width="1.8" fill="none"/>
          ${sphere('earth',x,y,r,-declination)}${show}
          <text x="625" y="202" fill="#ffdc88" font-size="25">${state.latitude}°</text>
          <text x="625" y="239">${number(daylight)} h</text>
          <text x="352" y="413">${esc(text(['spring','summer','autumn','winter'][state.season]))} · ${number(state.tilt)}°</text>`,text('daylight')+' '+number(daylight)+' h');
    }
    const output = (id, value) => { const node=controls.querySelector('#'+id); if(node) node.textContent=String(value); };
    const layout = (visual, controlsMarkup, activity, forceControls=false) => {
        scene.removeAttribute('aria-hidden');
        scene.innerHTML=`<div class="instrument-stage"><div class="instrument-canvas">${visual}</div></div>`;
        const previous=controls.querySelector('.instrument-controls[data-generated="true"]');
        if (!forceControls && previous?.dataset.instrument===activity) return;
        const template=document.createElement('template'); template.innerHTML=controlsMarkup.trim();
        const next=template.content.firstElementChild;
        if (!next) return;
        next.dataset.generated='true';
        previous?.replaceWith(next);
        if (!previous) {
            const mount=controls.querySelector('[data-instrument-mount]') || controls;
            mount.append(next);
        }
    };
    const timingNote=()=>local('Animation time is scaled.','动画时间已缩放。','Tempo de animação ajustado.','Tiempo de animación a escala.','Thời gian mô phỏng đã được điều chỉnh.','Durée de l’animation ajustée.');
    const gravity = (force=false) => {
        const body=bodies[state.gravityBody], h=state.speed*state.speed/(2*body.g), time=2*state.speed/body.g;
        const visual=jumpView(body,h,time);
        const bodyOptions=Object.entries(bodies).map(([key,value])=>`<option value="${key}"${key===state.gravityBody?' selected':''}>${esc(name(value))}</option>`).join('');
        layout(visual,`<div class="instrument-controls" data-instrument="gravity">${field(text('body'),`<select id="instrument-gravity-body" aria-label="${esc(text('choose'))}">${bodyOptions}</select>`)}${field(text('speed'),range('instrument-gravity-speed',2,30,.5,state.speed,text('speed'),' m/s'))}<div class="instrument-results">${result('instrument-gravity-height',text('height'),number(h,2)+' m')}${result('instrument-gravity-flight',text('flight'),number(time,2)+' '+text('sec'))}</div><p class="instrument-note">${esc(text('gravityNote')+' '+timingNote())}</p></div>`, 'gravity', force);
        output('instrument-gravity-speed-value',number(state.speed,1)+' m/s');
        output('instrument-gravity-height',number(h,2)+' m');
        output('instrument-gravity-flight',number(time,2)+' '+text('sec')); };
    const light = (force=false) => {
        const target=targets[state.lightBody], seconds=Math.round(state.distance*499.005*10)/10, display=seconds>=3600?number(seconds/3600,2)+' '+text('hour'):Math.floor(seconds/60)+local(' min ',' 分 ',' min ',' min ',' phút ',' min ')+number(seconds%60,1)+' '+text('sec');
        const visual=travelView(display);
        const options=Object.entries(targets).map(([key,value])=>`<option value="${key}"${key===state.lightBody?' selected':''}>${esc(name(value))}</option>`).join('');
        layout(visual,`<div class="instrument-controls" data-instrument="light">${field(text('target'),`<select id="instrument-light-body" aria-label="${esc(text('target'))}">${options}</select>`)}${field(text('distance'),range('instrument-light-distance',.1,35,.001,state.distance,text('distance'),' '+text('au')))}<div class="instrument-results">${result('instrument-light-time',text('travel'),display)}</div><button class="instrument-pulse" type="button" data-pulse>${esc(text('pulse'))}</button><p class="instrument-note">${esc(text('lightNote')+' '+timingNote())}</p></div>`, 'light', force);
        output('instrument-light-distance-value',number(state.distance,3)+' '+text('au'));
        output('instrument-light-time',display);
        const button=controls.querySelector('[data-pulse]');
        const animation=scene.querySelector('animateTransform');
        const arrived=()=>{
            if (state.pulse && selected()==='light' && (!animation||scene.contains(animation))) {
                button.textContent=local('Arrived · send again','已到达 · 再发一次','Chegou · reenviar','Llegó · volver a enviar','Đã đến · gửi lại','Arrivée · renvoyer');
            }
        };
        button.textContent=text(state.pulse?'pulseSent':'pulse');
        if (state.pulse) {
            if (animation) animation.addEventListener('endEvent',arrived,{once:true});
            else arrived();
        }
    };
    const seasons = (force=false) => {
        const rad=Math.PI/180, longitude=state.season*90, dec=Math.asin(Math.sin(state.tilt*rad)*Math.sin(longitude*rad))/rad, latitude=Math.max(-89,Math.min(89,state.latitude)), c=-Math.tan(latitude*rad)*Math.tan(dec*rad), daylight=24*Math.acos(Math.max(-1,Math.min(1,c)))/Math.PI;
        const visual=seasonsView(dec,daylight);
        const names=['spring','summer','autumn','winter']; const options=names.map((key,index)=>`<option value="${index}"${index===state.season?' selected':''}>${esc(text(key))}</option>`).join('');
        layout(visual,`<div class="instrument-controls" data-instrument="seasons">${field(text('latitude'),range('instrument-seasons-latitude',-80,80,1,state.latitude,text('latitude'),'°'))}${field(text('tilt'),range('instrument-seasons-tilt',0,30,.01,state.tilt,text('tilt'),'°'))}${field(text('season'),`<select id="instrument-seasons-season" aria-label="${esc(text('season'))}">${options}</select>`)}<div class="instrument-results">${result('instrument-seasons-daylight',text('daylight'),number(daylight,2)+' h')}${result('instrument-seasons-declination',text('declination'),number(dec,2)+'°')}</div><p class="instrument-note">${esc(text('seasonNote'))}</p></div>`, 'seasons', force);
        output('instrument-seasons-latitude-value',state.latitude+'°');
        output('instrument-seasons-tilt-value',number(state.tilt,2)+'°');
        output('instrument-seasons-daylight',number(daylight,2)+' h');
        output('instrument-seasons-declination',number(dec,2)+'°'); };
    function render(force=false) { const activity=selected();
        if (activity!=='light'||force) state.pulse=false;
        scene.dataset.scene=activity; if (activity==='mass') { scene.innerHTML=''; controls.querySelector('.instrument-controls[data-generated="true"]')?.remove(); return; } if (activity==='gravity') gravity(force); else if (activity==='light') light(force); else seasons(force); bind(activity);
        const distance=controls.querySelector('#instrument-light-distance');
        if(distance)distance.value=state.distance;
        for(const input of controls.querySelectorAll('input[type=range]')){
            input.style.setProperty('--fill',(input.value-input.min)/(input.max-input.min)*100+'%');
        }
    }
    function bind(activity) {
        const generated=controls.querySelector('.instrument-controls[data-generated="true"]');
        if (!generated || generated.dataset.bound === 'true') return;
        generated.dataset.bound='true';
        const listen=(selector,event,fn)=>controls.querySelector(selector)?.addEventListener(event,fn);
        if(activity==='gravity'){ listen('#instrument-gravity-body','change',event=>{state.gravityBody=event.target.value;render();}); listen('#instrument-gravity-speed','input',event=>{state.speed=Number(event.target.value);render();}); }
        if(activity==='light'){ listen('#instrument-light-body','change',event=>{state.lightBody=event.target.value;state.distance=targets[state.lightBody].au;state.pulse=false;render();}); listen('#instrument-light-distance','input',event=>{state.distance=Number(event.target.value);state.pulse=false;render();}); listen('[data-pulse]','click',()=>{state.pulse=true;render();}); }
        if(activity==='seasons'){ listen('#instrument-seasons-latitude','input',event=>{state.latitude=Number(event.target.value);render();}); listen('#instrument-seasons-tilt','input',event=>{state.tilt=Number(event.target.value);render();}); listen('#instrument-seasons-season','change',event=>{state.season=Number(event.target.value);render();}); }
        controls.querySelector('[data-reset]')?.addEventListener('click',reset);
    }
    function reset() {
        const keys={gravity:['speed','gravityBody'],light:['lightBody','distance','pulse'],seasons:['latitude','tilt','season']};
        for(const key of keys[selected()]||[])state[key]=defaults[key];
        render(true);
    }
    function serialize() {
        const activity=selected();
        if (activity==='gravity') return { activity, body:state.gravityBody, speed:Number(state.speed.toFixed(1)) };
        if (activity==='light') return { activity, target:state.lightBody, distance:Number(state.distance.toFixed(3)) };
        if (activity==='seasons') return { activity, latitude:Number(state.latitude.toFixed(0)), tilt:Number(state.tilt.toFixed(2)), season:state.season };
        return { activity };
    }
    function restore(input) {
        const params=input instanceof URLSearchParams ? input : new URLSearchParams(input || '');
        const activity=params.get('activity');
        if (!['gravity','light','seasons','mass'].includes(activity)) return false;
        const finite=(value,min,max)=>{if(value===null||!value.trim())return null;const numberValue=Number(value);return Number.isFinite(numberValue)&&numberValue>=min&&numberValue<=max?numberValue:null;};
        if(activity==='gravity') {
            const body=params.get('body'), speed=finite(params.get('speed'),2,30);
            if(body && Object.hasOwn(bodies,body)) state.gravityBody=body;
            if(speed!==null) state.speed=Math.round(speed*2)/2;
        } else if(activity==='light') {
            const target=params.get('target'), distance=finite(params.get('distance'),.1,35);
            if(target && Object.hasOwn(targets,target)) state.lightBody=target;
            if(distance!==null) state.distance=Math.round(distance*1000)/1000;
            else if(target && Object.hasOwn(targets,target)) state.distance=targets[target].au;
        } else if(activity==='seasons') {
            const latitude=finite(params.get('latitude'),-80,80), tilt=finite(params.get('tilt'),0,30), season=finite(params.get('season'),0,3);
            if(latitude!==null) state.latitude=Math.round(latitude);
            if(tilt!==null) state.tilt=Math.round(tilt*100)/100;
            if(season!==null) state.season=Math.round(season);
        }
        render(true);
        return true;
    }
    let previous='';
    const refresh=()=>{const key=selected()+'-'+lang();if(key===previous)return;previous=key;render(true);};
    tabs.forEach(tab=>new MutationObserver(refresh).observe(tab,{attributes:true,attributeFilter:['aria-selected']}));
    new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    window.ClassroomScenes={ refresh, reset, serialize, restore };
    refresh();
})();
