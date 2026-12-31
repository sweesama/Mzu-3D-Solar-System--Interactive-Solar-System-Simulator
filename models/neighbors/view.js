import '../../site-language.js?v=2026122906';
import {clamp,project,viewBasis} from '../galaxy/camera.js?v=2026122721';

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
let sky=$('#sky');
const body=document.body,dialog=$('#details');
const q=new URLSearchParams(location.search),embedded=window!==top;
// Use the same preference and language resolution as the main site. A shared
// link never overwrites the visitor's saved preference.
const editions={en:['en','/?lang=en'],zh:['zh-CN','/zh-cn/'],pt:['pt-BR','/pt-br/'],
    es:['es','/es/'],fr:['fr','/fr/'],vi:['vi','/vi/']};
const explicit=q.get('lang')?.toLowerCase().split(/[-_]/)[0];
const preferred=Object.hasOwn(editions,explicit)?explicit:window.SiteLanguage.read();
let lang=Object.hasOwn(editions,preferred)?preferred:'en';
let words;
try{
    words=(await import('./locales/'+lang+'.js?v=2026123120')).default;
}catch{
    // A missing translation must not prevent the observation or renderer opening.
    words=(await import('./locales/en.js?fallback=2026123120')).default;
    lang='en';
}
const [tag,home]=editions[lang];
const touch=matchMedia('(pointer:coarse)').matches;
const compact=touch||navigator.deviceMemory<=4;
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const rad=Math.PI/180,limit=x=>clamp(x,0,1),ease=f=>f*f*(3-2*f);
const mix=(a,b,f)=>a+(b-a)*f;
const fmt=new Intl.NumberFormat(tag).format;
const sizeMB=new Intl.NumberFormat(tag,{minimumFractionDigits:2,maximumFractionDigits:2}).format;
let target=['M33','LMC','SMC'].includes(q.get('target'))?q.get('target'):'M33',quality=q.get('quality')==='high'&&target==='M33'?'high':'balanced';
// Public view links carry only a small, validated camera snapshot. An explicit
// snapshot is authoritative over the private DeepTrail log, including when a
// parameter is malformed; malformed fields fall back to a neutral pose rather
// than leaking a visitor's locally saved camera into a shared URL.
const shareNumber=(key,min,max,fallback)=>{
    const raw=q.get(key);
    if(raw===null||raw.trim()==='')return fallback;
    const value=Number(raw);
    return Number.isFinite(value)&&value>=min&&value<=max?value:fallback;
};
const shareExplicit=q.get('share')==='1'||q.get('utm_source')==='site_share'||
    ['mode','step','yaw','pitch','zoom','plate','photo_scale','photo_x','photo_y'].some(key=>q.has(key));
const sharedPose=shareExplicit?{
    mode:q.get('mode')==='photo'?'photo':'3d',
    step:shareNumber('step',0,4,0),
    yaw:shareNumber('yaw',-180,180,0),
    pitch:shareNumber('pitch',-176,176,0),
    zoom:shareNumber('zoom',-1.83,0,0),
    plate:q.get('plate')==='1'?1:0,
    photoScale:shareNumber('photo_scale',1,9,1),
    photoX:shareNumber('photo_x',-1,1,0),
    photoY:shareNumber('photo_y',-1,1,0)
}:null;
const sharedArrival=!!sharedPose;
const socialArrival=q.get('utm_medium')==='social';
if(sharedArrival){
    body.dataset.shared='1';
    // Never make an incoming public link fetch the optional HD payload.
    quality='balanced';
}
let model,controller,revision=0,lastFrame=0,raf=0,probing=false;
const closest=-1.83;
let step=0,goal=0,yaw=0,pitch=0,zoom=0,aimZ=0,resetting=false;
let inPhoto=false,plate=0,photoScale=1,dx=0,dy=0,travel=false;
let sharedApplied=false,sharedPhotoApplied=false;
let request='',pending=false,held=new Map(),linger=0,quiet,notice,active=-1;
const cap=compact?185000:545000;
let budget=cap,fast=0;
const connectionType=String(navigator.connection?.effectiveType||'').toLowerCase();
const weakConnection=Boolean(navigator.connection?.saveData)||['slow-2g','2g','3g'].includes(connectionType);
const hosted=!!window.frameElement?.hasAttribute('data-deep-host');
const parentGalaxy=window.frameElement?.dataset.parentGalaxy||'';
// Defer the peer-navigation code until the visitor selects a new scene.
async function launch(id,origin){
    cancelSwitch();
    tour(false);goal=step;aimZ=zoom;saveView();
    if(id==='M31'&&parentGalaxy==='M31'){
        document.dispatchEvent(new CustomEvent('deep-exit'));return;
    }
    const {openPortal}=await import('../galaxy/portals.js?v=2026123102');
    if(!await openPortal(id,{lang,origin,source:'group'}))throw Error('Unknown peer');
}
const info={
 M33:{name:words.mName,short:words.mShort,code:'M33   ·   NGC 598',region:'NGC 604',
  distance:words.mDistance,el:35,roll:-21.1,
  images:['eso1424a-hd','weic2407a-hd'],links:['https://www.eso.org/public/images/eso1424a/','https://esawebb.org/images/weic2407a/'],
  survey:'https://archive.stsci.edu/hlsp/phatter',paper:'https://arxiv.org/abs/2308.11618',
  labels:words.mLabels,
  titles:words.mTitles,
  notes:words.mNotes},
 LMC:{name:words.lName,short:words.lShort,code:'LMC   ·   PGC 17223',region:words.lRegion,
  distance:words.lDistance,el:64.14,roll:120.77,
  images:['lmc-schmidt-1986-6000p','weic2212a-hd'],links:['https://www.eso.org/public/images/lmc-schmidt-1986-6000p/','https://esawebb.org/images/weic2212a/'],
  survey:'https://arxiv.org/abs/1804.07765',paper:'https://iopscience.iop.org/article/10.3847/1538-4357/ad93ae',
  labels:words.lLabels,
  titles:words.lTitles,
  notes:words.lNotes},
 SMC:{name:words.sName,short:words.sShort,code:'SMC   ·   NGC 292',region:words.sRegion,
  distance:words.sDistance,el:62.8,roll:-22.4,
  images:['eso1008b','weic2301a-hd'],links:['https://www.eso.org/public/images/eso1008b/','https://esawebb.org/images/weic2301a/'],
  survey:'https://arxiv.org/abs/1707.04500',paper:'https://arxiv.org/abs/1707.04500',
  labels:words.sLabels,
  titles:words.sTitles,
  notes:words.sNotes}
};
const entrySource=['atlas','group','share','direct'].includes(q.get('from'))?q.get('from'):'direct';
function trackNeighbor(event,extra={}){
    // The host already accounts for this transition, including fallback and retry.
    // Count camera shares here, but never count the same gallery landing twice.
    if(embedded && ['enter','hop','return'].includes(event))return;
    window.SiteAnalytics?.track('neighbor_'+event,{
        target_id:target,
        source:socialArrival?'social':sharedArrival?'shared':entrySource,
        language:lang,
        mode:inPhoto?'photo':'3d',
        relay:sharedArrival,
        ...extra
    });
}
const label=(selector,name)=>{const el=$(selector);el.title=name;el.setAttribute('aria-label',name)};
document.documentElement.lang=tag;
$('#catalog').setAttribute('aria-label',words.group);
$('#andromeda').title=SiteLanguage.phrase(['Andromeda Galaxy','仙女座星系','Galáxia de Andrômeda','Galaxia de Andrómeda','Thiên hà Tiên Nữ','Galaxie d’Andromède'],lang);
$('#andromeda').onclick=()=>launch('M31').catch(()=>location.assign('/local-group.html?target=AndromedaGalaxy&lang='+lang));
const remnant=$('#remnant');
remnant.setAttribute('data-child-flight','');
remnant.href+='&lang='+lang;
label('#remnant',words.e0102Route);
function oxygen(e){
    if(e.button||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    if(dialog.open)dialog.close();
    launch('E0102').catch(()=>location.assign(remnant.href));
}
remnant.onclick=oxygen;
const atlas=!embedded&&q.get('from')==='atlas';
const returnLabel=window.frameElement?.dataset.returnLabel;
$('#back').textContent=returnLabel||(embedded||atlas?words.group:words.solar);
$('#home').href=home;
if(atlas){
    // Return to the original plate, even if the visitor changed galaxies.
    const source=['LMC','SMC'].includes(q.get('source'))?q.get('source'):'TriangulumGalaxy';
    const route=q.get('route'),pair=source==='LMC'||source==='SMC'?'pair':'m31m33';
    const params=new URLSearchParams({target:route===pair?pair:source,lang,
        photo:q.get('photo')==='detail'?'detail':'wide'});
    if(route==='pair')params.set('reverse','1');
    $('#home').href='/local-group.html?'+params;
    $('#home').addEventListener('click',e=>{
        if(e.button||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
        const nav=window.navigation,index=nav?.currentEntry?.index;
        if(history.length<2)return;
        const previous=index>0?nav.entries()[index-1]:null;
        const url=previous?.url||(!nav&&document.referrer);
        if(url){
            const u=new URL(url);
            if(u.origin!==location.origin||u.pathname!=='/local-group.html')return;
        }else{
            if(!previous?.key)return;
            try{
                if(sessionStorage.getItem('mzu-local-group-entry')!==previous.key)return;
            }catch{return}
        }
        e.preventDefault();history.back();
    });
}
if(hosted)$('#home').addEventListener('click',e=>{
    if(e.button||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
    e.preventDefault();
    document.dispatchEvent(new CustomEvent('deep-exit',{detail:{target,parentGalaxy}}));
});
label('#home',returnLabel||words.back+' · '+$('#back').textContent);label('#clean',words.hide);label('#show',words.show);
label('#about',words.details);label('#close',words.close);
label('#plus',words.zoomIn);label('#minus',words.zoomOut);label('#origin',words.reset);
label('#share-flight',words.share);
$('#home').addEventListener('click',()=>trackNeighbor('return'));
$('#retry').textContent=words.retry;
$('[data-quality=balanced]').textContent=words.balanced;$('[data-quality=high]').textContent=words.high;
const narrow=matchMedia('(max-width: 1220px)');
for(const button of all('button[data-target]')){
    const k=button.dataset.target;
    const size=()=>button.textContent=narrow.matches||k==='M33'?k:info[k].name;
    size();narrow.addEventListener('change',size);
    button.title=info[k].name;button.setAttribute('aria-label',info[k].name);
    button.onclick=e=>{
        if(k===target){if(inPhoto)photo(false);stopAt(0);return}
        trackNeighbor('hop',{from_target:target,to_target:k});
        if(hosted){
            document.dispatchEvent(new CustomEvent('deep-hop',{detail:{target:k}}));
            return;
        }
        launch(k,e.detail?[e.clientX,e.clientY]:null).catch(()=>switchTo(k,k==='M33'&&highWanted?'high':'balanced'));
    };
}
let highWanted=quality==='high';
for(const button of all('button[data-quality]'))button.onclick=()=>{
    if(target!=='M33')return;
    const tier=button.dataset.quality;
    highWanted=tier==='high';switchTo(target,tier)
};
function tell(text){
    clearTimeout(notice);$('#notice').textContent=text;$('#notice').hidden=false;
    notice=setTimeout(()=>$('#notice').hidden=true,2400);
}
const shareRound=value=>String(Math.round(value*1000)/1000);
function freezeForShare(){
    if(travel)tour(false);
    goal=step;aimZ=zoom;travel=false;resetting=false;
}
// Protocol: target/quality identify the model; mode is 3d or photo. The 3D
// pose uses step/yaw/pitch/zoom. Photo links add plate and normalized pan
// values, so the same observation survives a different viewport size.
function shareURL(){
    freezeForShare();
    const address=new URL('/nearby-galaxies.html',location.origin),p=address.searchParams;
    p.set('target',target);
    // Public links stay on the balanced payload. A recipient can opt into HD
    // after landing, but a shared link must not trigger a large cold download.
    p.set('quality','balanced');
    p.set('mode',inPhoto?'photo':'3d');
    p.set('step',shareRound(clamp(step,0,4)));
    p.set('yaw',shareRound(((yaw%360)+540)%360-180));
    p.set('pitch',shareRound(clamp(pitch,-176,176)));
    p.set('zoom',shareRound(clamp(zoom,closest,0)));
    if(inPhoto){
        const width=innerWidth*(photoScale-1)/2,height=innerHeight*(photoScale-1)/2;
        p.set('plate',String(plate?1:0));
        p.set('photo_scale',shareRound(clamp(photoScale,1,9)));
        p.set('photo_x',shareRound(width?clamp(dx/width,-1,1):0));
        p.set('photo_y',shareRound(height?clamp(dy/height,-1,1):0));
    }
    p.set('lang',lang);p.set('share','1');
    p.set('utm_source','site_share');p.set('utm_medium','referral');
    p.set('utm_campaign','nearby_galaxies');
    p.set('utm_content',target.toLowerCase()+'_'+(inPhoto?'photo':'3d'));
    return address.href;
}
async function sendShare(){
    const url=shareURL();
    if(navigator.share){
        try{
            await navigator.share({title:document.title,url});
            trackNeighbor('share',{method:'native_share'});return;
        }catch(error){if(error?.name==='AbortError')return}
    }
    try{
        if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
        await navigator.clipboard.writeText(url);
        tell(words.copied);trackNeighbor('share',{method:'clipboard'});return;
    }catch{
        const copied=window.prompt(words.shareFailed,url);
        if(copied!==null)trackNeighbor('share',{method:'prompt'});
    }
}
$('#share-flight').hidden=false;
$('#share-flight').addEventListener('click',sendShare);
function applySharedPose(){
    if(!sharedPose)return;
    step=goal=sharedPose.step;
    yaw=((sharedPose.yaw%360)+540)%360-180;
    pitch=clamp(sharedPose.pitch,-176,176);
    zoom=aimZ=clamp(sharedPose.zoom,closest,0);
    travel=false;resetting=false;syncOuter();
}
function tour(on){
    travel=on;
    const copy=on?words.pause:words.fly;
    $('#tour span').textContent=copy;label('#tour',copy);
    $('#tour path').setAttribute('d',on?'M7 5h3v14H7ZM14 5h3v14h-3Z':'M6 4 20 12 6 20Z');
    if(on){
        if(step===4&&zoom<=closest+.002)setPose(0);
        lastFrame=0;goal=4;resetting=true;aimZ=zoom;wake();
    }
}
function stopAt(value){
    tour(false);goal=clamp(value,0,4);aimZ=0;
    resetting=true;yaw=((yaw%360)+540)%360-180;wake();
    syncOuter();
}
function setPose(v){step=goal=v;yaw=pitch=zoom=aimZ=0;resetting=false;syncOuter()}
function syncOuter(){
    const outer=step<=.012&&goal<=.012&&zoom>=-.012&&aimZ>=-.012;
    if(outer!==(body.dataset.outer==='1')){
        if(outer)body.dataset.outer='1';else delete body.dataset.outer;
    }
}
function saveView(){
    // A public link is an isolated visit. Do not replace the visitor's
    // personal trail with someone else's shared camera.
    if(sharedArrival)return;
    window.DeepTrail?.save();
}
function restoreView(){
    if(sharedArrival||q.has('view')||q.has('reset'))return;
    const v=window.DeepTrail?.read(target);
    if(!v)return;
    const finite=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
    step=goal=clamp(finite(v.step,finite(v.progress,0)*4),0,4);
    yaw=((finite(v.yaw,0)%360)+540)%360-180;pitch=clamp(finite(v.pitch,0),-176,176);
    zoom=aimZ=clamp(finite(v.zoom,0),closest,0);
    resetting=false;
}
function describe(){
    const f=info[target],n=Math.round(step);
    const near=n===4&&step===4&&zoom>-.24&&!travel;
    const caption=near?5:n;
    if(!inPhoto&&caption===active)return;
    active=caption;
    for(const button of all('[data-stop]')){
        const i=Number(button.dataset.stop);button.textContent=f.labels[i];button.title=f.titles[i];
        if(i===n)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
    }
    $('#eyebrow').textContent=inPhoto?(plate?'JWST   ·   NIRCam':'ESO   ·   '+(target==='M33'?'VST':target==='SMC'?'DSS2':'Schmidt')):f.code+(n?'   '+words.modelTag:'');
    $('h1').textContent=inPhoto?(plate?f.region:f.name):f.titles[n];
    $('#sub').textContent=inPhoto?(plate?words.detail:f.distance):
        near?(touch?words.pinch:words.scroll):f.notes[n];
}
function credits(){
    const f=info[target],a=$('#credits');a.replaceChildren();
    const item=(txt,url)=>{
        const link=document.createElement('a');link.textContent=txt;link.href=url;link.target='_blank';link.rel='noopener noreferrer';a.append(link);
    };
    const gap=()=>a.append('  ·  ');
    if(inPhoto){
        const credit=target==='SMC'?(plate?'NASA, ESA, CSA, STScI, A. Pagan (STScI)':'ESO / Digitized Sky Survey 2 · Davide De Martin'):plate?'NASA, ESA, CSA, STScI':'ESO';
        item(credit,f.links[plate]);gap();item('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/')
    }
    else{item('ESO',f.links[0]);gap();item(target==='M33'?'HST / PHATTER':target==='SMC'?words.cepheidStudy:words.study,f.survey);gap();a.append(words.simulated)}
}
function display(){
    const f=info[target];active=-1;
    label('#marker',f.region);
    for(const button of all('button[data-target]'))button.setAttribute('aria-pressed',String(button.dataset.target===target));
    for(const button of all('button[data-quality]'))button.setAttribute('aria-pressed',String(button.dataset.quality===quality));
    remnant.hidden=target!=='SMC'||inPhoto;
    $('#levels').hidden=inPhoto||target!=='M33';
    $('#options').hidden=inPhoto;
    $('#track').hidden=inPhoto;$('#plates').hidden=!inPhoto;
    $('[data-plate="0"]').textContent=words.wide;$('[data-plate="1"]').textContent=f.region;
    $('#marker span').textContent=target==='M33'?f.region:target==='LMC'?'30 Dor':f.region;
    $('#photo span').textContent=inPhoto?words.model:words.observation;label('#photo',$('#photo span').textContent);
    label('#sky',f.name+' · '+(touch?words.touch:words.orbit));
    document.title=f.name+' · 3D Solar System';
    describe();credits();tour(false);
}
// Model axes are the deprojected minor and major axes. The first view
// shares the wide observation's orientation. The ensuing orbit is authored.
function camera(w,h){
    const cfg=info[target],l=target==='LMC',[x,y]=model.focus;
    const near=Math.atan2(-y,-x)/rad;
    const az=near< -90?near+360:near;
    const aspect=w/h,wide=aspect<1?1.13:1;
    // Hold just outside the stellar association. A further dolly carries
    // the observer through the region instead of starting past its centre.
    const small=target==='SMC';
    const heading=az+(l?5:small?-7:8),reach=l?1.49:small?1.38:1.61;
    const curve=[
      [l?30.4:small?30.1:29.2,0,cfg.el,cfg.roll,0,0,18,l?1.15:small?1.18:1.31],
      [l?22:small?23.2:24.8,az*.44+(small?-13:19),l?29:small?36:68,l?73:small?36:4,x*.21,y*.21,32,l?1.26:small?1.23:1.26],
      [l?6.2:small?6.35:6.5,az+(small?-18:24),l?49:small?42:49,26,x*.99,y*.99,46,l?1.22:small?1.18:1.22],
      [l?2.17:small?2.24:2.26,az+(small?38:-44),l?14:small?18:14,7,x,y,52,l?.97:small?.94:.97],
      [2.21,heading,l?1.15:small?1.36:1.65,0,x+reach*cosd(heading),y+reach*sind(heading),56,l?.91:small?.9:.92]
    ];
    const i=Math.min(3,Math.floor(step));
    // A slope shared by consecutive segments preserves speed at each
    // waypoint. Limit tangents at local extrema to avoid overshooting.
    const t=step-i,k=ease(t);
    const tangent=(u,v)=>u*v>0?2*u*v/(u+v):0;
    const get=j=>{
        const read=n=>j===0?Math.log(curve[n][0]):curve[n][j];
        const start=read(i),end=read(i+1),d=end-start;
        const left=i?tangent(start-read(i-1),d):.54*d;
        const right=i<3?tangent(d,read(i+2)-end):0;
        return mix(start,end,k)+t*(1-t)*(left*(1-t)-right*t);
    };
    const center=[get(4),get(5),0];
    // Pass along one side of the cavity. The same arc is followed in
    // reverse when scrolling back. Angle and lateral speed ease at both ends.
    if(i===3){
        const arc=(l?-.18:small?.16:.22)*Math.sin(Math.PI*k)**2;
        center[0]+=arc*sind(heading);center[1]-=arc*cosd(heading);
    }
    const r=Math.hypot(center[0],center[1]);
    center[2]=.54*ease(limit((r-8.5)/9.5))*(center[1]+.31*center[0])/Math.max(1,r);
    const pose={span:wide*Math.exp(get(0)+zoom),angle:get(6),az:get(1)+yaw,el:clamp(get(2)+pitch,-89.5,89.5),
        target:center,offset:[0,aspect<1?.15:.014],viewportWidth:w,viewportHeight:h,exposure:get(7)};
    const frame=viewBasis(pose,w,h);
    if(i===3&&(yaw||pitch)){
        // Orbit the near association until we reach it. Beyond that, turn
        // in place rather than swinging the camera back across the region.
        const distance=.5*pose.span/Math.tan(.5*pose.angle*rad);
        const correction=k*Math.min(reach,.96*distance);
        const az0=get(1),el0=get(2);
        const base=[cosd(el0)*cosd(az0),cosd(el0)*sind(az0),-sind(el0)];
        for(let j=0;j<3;j++)frame.eye[j]+=(frame.forward[j]-base[j])*correction;
    }
    const {right,above}=frame,c=cosd(get(3)),s=sind(get(3));
    frame.right=right.map((u,j)=>u*c+above[j]*s);
    frame.above=above.map((u,j)=>above[j]*c-right[j]*s);
    pose.basis=frame;pose.roll=get(3);
    return pose;
}
const cosd=x=>Math.cos(rad*x),sind=x=>Math.sin(rad*x);
function pin(pose,w,h){
    const p=project([...model.focus,0],pose.basis);
    const x=p?w*(.5+.5*p[0]):0,y=p?h*(.5-.5*p[1]):0;
    const visible=p&&step<1.76&&x>24&&x<w-130&&y>80&&y<h-(w<720?220:147)&&!held.size;
    const node=$('#marker');node.hidden=!visible;
    if(visible)node.style.transform='translate3d('+(x-16.5).toFixed(1)+'px,'+(y-20).toFixed(1)+'px,0)';
    const span=pose.span*model.unit*3261.56/Math.min(w,h)*(w<=670?25:53);
    const value=words.scale.replace('{n}',fmt(Math.round(span)));
    if($('#scale').textContent!==value)$('#scale').textContent=value;
}
let drawing=false,redraw=false;
function revealScene(){
    if(!pending)return;
    pending=false;body.dataset.scene='ready';body.dataset.arrival='ready';$('#progress').hidden=true;
    body.dataset.target=target;body.dataset.quality=quality;body.dataset.bytes=model.bytes;
    body.dataset.drawn=model.count;
}
function wake(){
    if(drawing){redraw=true;return}
    if(!raf&&model&&!disposed&&!document.hidden&&!inPhoto&&!dialog.open)raf=requestAnimationFrame(frame);
}
async function frame(now){
    raf=0;
    if(!model||probing||inPhoto||document.hidden||dialog.open)return;
    try{
        const dt=clamp((now-(lastFrame||now-16))/1000,.001,.079);
        lastFrame=now;
        const k=reduce.matches?1:1-Math.exp(-dt*10);
        if(resetting){
            yaw*=1-k;pitch*=1-k;
            if(Math.abs(yaw)+Math.abs(pitch)<.025){resetting=false;yaw=pitch=0}
        }
        const diff=goal-step;
        if(travel){
            if(step<4)step=Math.min(4,step+dt*.193);
            else{
                // Once inside, dolly through the young stars. Slow near the
                // cluster, then ease out while looking along the disc.
                const rate=.133+.135*ease(limit((-zoom-.32)/.62));
                zoom=aimZ=Math.max(closest,zoom-dt*rate);
                if(zoom===closest)tour(false);
            }
        }else step+=Math.abs(diff)<.003||reduce.matches?diff:clamp(diff*k,-dt*1.01,dt*1.01);
        zoom+=Math.abs(aimZ-zoom)<.002?aimZ-zoom:(aimZ-zoom)*k;
        const motion=travel||step!==goal||zoom!==aimZ||resetting||now<linger;
        const w=innerWidth,h=innerHeight;
        const pixels=compact?620000:1900000;
        const dpr=Math.min(2,devicePixelRatio,4096/Math.max(w,h),Math.sqrt((motion?Math.min(pixels,budget*2.52):pixels)/(w*h)));
        const a=Math.round(w*dpr),b=Math.round(h*dpr);
        const pose=camera(w,h),scene=model,backend=stage;
        const cameraState=[step,yaw,pitch,zoom].map(x=>x.toFixed(3)).join('/');
        drawing=true;
        const elapsed=await backend.paint({width:a,height:b,pose,motion,budget});
        if(scene!==model||backend!==stage||disposed||probing)return;
        if(motion){
            if(elapsed>56){budget=Math.max(compact?115000:275000,budget*.82);fast=0}
            else if(elapsed<35&&++fast>12){fast=0;budget=Math.min(cap,budget*1.1)}
        }
        sky.dataset.sequence=String(1+(+sky.dataset.sequence||0));
        body.dataset.frame=motion?'motion':'still';
        sky.dataset.pose=cameraState;
        syncOuter();
        revealScene();
        pin(pose,w,h);describe();
        if(motion&&(travel||step!==goal||zoom!==aimZ||resetting))redraw=true;
    }catch(e){
        if(!disposed&&model){
            console.warn('Neighbour draw',e.message);
            useWorker=false;graphicsLost();
        }
    }
    finally{
        drawing=false;
        if(redraw){redraw=false;wake()}
    }
}
function refresh(){
    linger=reduce.matches?0:performance.now()+125;
    wake();clearTimeout(quiet);quiet=setTimeout(wake,154);
}
function loadField(url,series,high,signal){
    return new Promise((resolve,reject)=>{
        const worker=new Worker(new URL('./field.js?v=2026123120',import.meta.url),{type:'module'});
        let idle;
        const hint=setTimeout(()=>{
            if(!model&&!embedded)$('#progress em').textContent=words.slow;
        },6500);
        function finish(err,field){
            clearTimeout(idle);clearTimeout(hint);
            signal.removeEventListener('abort',cancel);
            worker.terminate();
            $('#progress em').textContent='';$('#progress b').textContent='';
            if(err)reject(err);else resolve(field);
        }
        const cancel=()=>finish(Error('cancelled'));
        const reset=()=>{
            clearTimeout(idle);
            // HD can have a long quiet interval on mobile radio links. The
            // transfer helper retries chunks, while this is only a final
            // guard against a worker that stopped reporting altogether.
            const inactivity=high?90000:(weakConnection?40000:28000);
            idle=setTimeout(()=>finish(Error('Download stalled')),inactivity);
        };
        reset();
        signal.addEventListener('abort',cancel,{once:true});
        worker.onmessage=({data})=>{
            if(data.decoding){
                body.dataset.decoding='1';
                clearTimeout(idle);
                idle=setTimeout(()=>finish(Error('Decode stalled')),45000);
                return;
            }
            if(data.received){
                reset();
                const pct=Math.min(99,Math.floor(100*data.received/data.total));
                body.dataset.received=data.received;
                const progress=' · '+pct+'%';
                if($('#progress b').textContent!==progress)$('#progress b').textContent=progress;
                if(!model&&data.total)$('#progress em').textContent=words.progress
                    .replace('{done}',sizeMB(data.received/1e6))
                    .replace('{total}',sizeMB(data.total/1e6));
                return;
            }
            finish(data.error?Error(data.error):null,data);
        };
        worker.onerror=e=>finish(Error(e.message));
        worker.postMessage({url,series,high,compact});
    });
}
function error(e,id,tier){
    console.warn('Neighbour viewer',e.message);
    if(model&&stage&&!pending){
        highWanted=quality==='high';
        body.dataset.scene='ready';body.dataset.arrival='ready';
        $('#progress').hidden=inPhoto;
        $('#progress').classList.add('recoverable');
        $('#progress span').textContent=words.keep;
        $('#retry').hidden=false;$('#retry').textContent=words.retry;
        $('#retry').onclick=()=>switchTo(id,tier,true);
        return;
    }
    body.dataset.arrival='fallback';body.dataset.scene='error';
    $('#progress').hidden=inPhoto;$('#retry').hidden=false;
    $('#progress span').textContent=e.message==='Download stalled'?words.timeout:words.unavailable;
}
// Both context creation and a "parallel" program status query can block
// for hundreds of milliseconds on a cold driver. Keep them off the UI
// thread, transferring the field only after the worker has a valid context.
let stage,opening,useWorker=!!sky.transferControlToOffscreen,disposed=false,recovered=false;
document.addEventListener('deep-exit',cancelSwitch);
function cancelSwitch(){
    if(body.dataset.scene!=='switching')return false;
    revision++;
    highWanted=quality==='high';
    delete body.dataset.received;
    delete body.dataset.decoding;
    controller?.abort();request='';probing=false;
    body.dataset.scene='ready';$('#progress').hidden=true;$('#retry').hidden=true;
    wake();
    return true;
}
function replaceCanvas(){
    const replacement=sky.cloneNode(false);
    sky.replaceWith(replacement);sky=replacement;
    sky.width=120;sky.height=84;
    held.clear();bindSurface(sky);
}
function graphicsLost(){
    if(disposed||!stage)return;
    saveView();
    const resume=!!model&&!recovered&&!inPhoto;
    controller?.abort();request='';model=null;pending=false;probing=false;
    stage.dispose();stage=null;opening=null;replaceCanvas();
    $('#retry').onclick=()=>switchTo(target,quality,true);
    if(resume){
        recovered=true;
        switchTo(target,quality,true);
    }else error(Error('Graphics context lost'),quality);
}
function remoteSurface(){
    const worker=new Worker(new URL('./surface.js?v=2026123103',import.meta.url),{type:'module'});
    const jobs=new Map();
    let seq=0,closed=false;
    function call(method,arg,transfer=[]){
        return new Promise((resolve,reject)=>{
            if(closed)return reject(Error('Graphics closed'));
            const id=++seq;
            worker.postMessage({id,method,arg},transfer);
            const timer=setTimeout(fail,method==='upload'?50000:20000);
            jobs.set(id,{resolve,reject,timer});
        });
    }
    function dispose(){
        closed=true;worker.terminate();
        for(const job of jobs.values()){
            clearTimeout(job.timer);
            job.reject(Error('Graphics closed'));
        }
        jobs.clear();
    }
    function fail(){
        if(closed)return;
        dispose();
        if(stage?.dispose===dispose){useWorker=false;graphicsLost()}
    }
    worker.onerror=e=>{e.preventDefault();fail()};
    worker.onmessageerror=fail;
    worker.onmessage=({data:{id,value,error,lost}})=>{
        if(lost)return fail();
        const job=jobs.get(id);
        if(!job)return;
        clearTimeout(job.timer);jobs.delete(id);
        if(error)job.reject(Error(error));else job.resolve(value);
    };
    return {
        async open(){
            const canvas=sky.transferControlToOffscreen();
            await call('open',canvas,[canvas]);
        },
        begin:()=>call('begin'),
        cancel:()=>call('cancel').catch(()=>{}),
        upload:arg=>call('upload',arg,[arg.cells.buffer,arg.stars]),
        commit:()=>call('commit').catch(fail),
        paint:arg=>call('paint',arg),
        dispose
    };
}
let booting;
async function openStage(){
    if(useWorker){
        try{
            booting=remoteSurface();
            await booting.open();
            stage=booting;
            body.dataset.graphics='worker';
            return stage;
        }catch{
            booting?.dispose();
            if(disposed)throw Error('Viewer closed');
            // Offscreen transfer is irreversible. Rebind input on a fresh
            // canvas if the worker or its WebGL features are unavailable.
            useWorker=false;replaceCanvas();
        }finally{booting=null}
    }
    const {createSurface}=await import('./surface.js?v=2026123103');
    if(disposed)throw Error('Viewer closed');
    stage=createSurface(sky,graphicsLost);
    body.dataset.graphics='local';
    return stage;
}
async function switchTo(id,tier,force=false){
    if(!force&&request===id+tier)return;
    $('#progress').classList.remove('recoverable');
    if(!force&&model&&id===target&&tier===quality){
        // Re-selecting the active model cancels a slow upgrade without
        // downloading it again or losing the current camera.
        cancelSwitch();
        $('#progress').hidden=true;
        if(inPhoto)photo(false);
        return;
    }
    const rev=++revision;
    request=id+tier;
    controller?.abort();controller=new AbortController();
    const signal=controller.signal,valid=()=>!signal.aborted&&rev===revision;
    if(inPhoto)photo(false);
    pending=false;probing=false;
    tour(false);goal=step;aimZ=zoom;
    const old=!!model,high=tier==='high';
    body.dataset.scene=old?'switching':'loading';
    $('#progress').hidden=false;$('#retry').hidden=!old;
    delete body.dataset.received;
    delete body.dataset.decoding;
    const caption=words.loading+' '+info[id].name+' · '+(high?words.high:words.model);
    $('#progress span').textContent=caption;
    $('#retry').textContent=old?words.cancel:words.retry;
    $('#retry').onclick=old?cancelSwitch:()=>switchTo(id,tier,true);
    let backend;
    try{
        const url=new URL('./'+id.toLowerCase()+'-'+tier+'.bin',import.meta.url).href;
        // Run decoding in parallel with graphics driver and shader startup.
        const loading=loadField(url,id==='LMC'?2:id==='SMC'?3:1,high,signal);
        const ready=async()=>{
            backend=await (opening??=openStage().catch(e=>{opening=null;throw e}));
            if(!valid())return;
            signal.addEventListener('abort',backend.cancel,{once:true});
            await backend.begin();
        };
        const [field]=await Promise.all([loading,ready()]);
        if(!valid())return;
        const count=field.stars.byteLength/16;
        probing=true;
        await backend.upload({cells:field.cells,stars:field.stars,size:field.size,compact,
            nursery:[...field.focus,id==='LMC'?1:id==='SMC'?.32:0]});
        if(!valid())return;
        signal.removeEventListener('abort',backend.cancel);
        // Commit and publish as one turn, with no cancellation point in
        // between. The first paint acknowledgement reveals the new scene.
        backend.commit();probing=false;
        const change=id!==target;
        target=id;quality=tier;
        const {observed,illustration,focus,unit,bytes}=field;
        model={observed,illustration,focus,unit,bytes,count};
        if(change)setPose(0);
        if(!old||change){
            if(sharedArrival&&!sharedApplied){applySharedPose();sharedApplied=true}
            else restoreView();
        }
        display();
        if(!embedded){
            const updated=new URL(location.href);updated.searchParams.set('target',target);updated.searchParams.set('quality',quality);
            history.replaceState(history.state,'',updated);
        }
        pending=true;
        // Never force the visitor out of a photo that was opened while waiting.
        if(inPhoto&&change)choosePlate(0);
        if(sharedArrival&&!sharedPhotoApplied&&!old&&sharedPose.mode==='photo'){
            openSharedPhoto();sharedPhotoApplied=true;
        }
        if(inPhoto)revealScene();
        budget=cap;fast=0;lastFrame=0;wake();
    }catch(e){
        if(valid()){
            controller.abort();
            // A failed first GPU probe can be specific to worker WebGL.
            // Retry on the local path. Download errors keep the warm stage.
            if(probing&&!model&&useWorker&&backend===stage){
                useWorker=false;stage.dispose();stage=null;opening=null;replaceCanvas();
            }
            error(e,id,tier);wake();
        }
    }finally{
        if(rev===revision){request='';probing=false;delete body.dataset.decoding}
    }
}
function adjust(delta){
    if(inPhoto){photoScale=clamp(photoScale*Math.exp(delta*.36),1,9);pan();return}
    if(!model)return;
    tour(false);resetting=false;
    if(goal>=4&&delta>0||aimZ<0&&delta<0){
        const next=aimZ-delta*.45;
        aimZ=clamp(next,closest,0);
        if(next>0)goal=clamp(4-next/.45,0,4);
    }else goal=clamp(goal+delta,0,4);
    syncOuter();wake();
}
function pan(){
    const x=innerWidth*(photoScale-1)/2,y=innerHeight*(photoScale-1)/2;
    dx=clamp(dx,-x,x);dy=clamp(dy,-y,y);
    $('#plate').style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+photoScale+')';
}
let pendingPhoto;
function choosePlate(i,restore=null){
    plate=i;
    if(restore){
        photoScale=clamp(restore.scale,1,9);
        const width=innerWidth*(photoScale-1)/2,height=innerHeight*(photoScale-1)/2;
        dx=width*clamp(restore.x,-1,1);dy=height*clamp(restore.y,-1,1);
    }else{photoScale=1;dx=dy=0}
    pan();
    for(const e of all('[data-plate]'))e.setAttribute('aria-pressed',String(+e.dataset.plate===plate));
    // Keep the last frame visible while a slow telescope image decodes.
    const img=pendingPhoto=new Image();
    img.id='plate';img.alt=plate?info[target].region:info[target].name;
    img.draggable=false;
    const current=()=>inPhoto&&pendingPhoto===img;
    const hint=setTimeout(()=>{if(current())tell(words.loading)},600);
    const failed=()=>{
        clearTimeout(hint);
        if(current()){photo(false);tell(words.noPhoto)}
    };
    img.onerror=failed;
    img.onload=async()=>{
        try{await img.decode()}catch{return failed()}
        clearTimeout(hint);
        if(!current())return;
        pendingPhoto=null;
        if($('#notice').textContent===words.loading)$('#notice').hidden=true;
        $('#plate').replaceWith(img);pan();credits();
        requestAnimationFrame(()=>{if(inPhoto&&!pendingPhoto)body.setAttribute('data-photo','')});
    };
    img.src='/textures/observations/'+info[target].images[plate]+'.jpg';
    describe();$('#credits').replaceChildren();
}
function openSharedPhoto(){
    if(!sharedPose||sharedPose.mode!=='photo'||inPhoto)return;
    inPhoto=true;
    $('#observation').hidden=false;
    body.setAttribute('data-comparing','');
    display();
    choosePlate(sharedPose.plate,{scale:sharedPose.photoScale,x:sharedPose.photoX,y:sharedPose.photoY});
}
function photo(on){
    inPhoto=on;
    const observation=$('#observation');
    if(on){
        observation.hidden=false;
        body.setAttribute('data-comparing','');
    }else{
        pendingPhoto=null;
        if($('#notice').textContent===words.loading)$('#notice').hidden=true;
        body.removeAttribute('data-comparing');
        body.removeAttribute('data-photo');
        setTimeout(()=>{if(!inPhoto)observation.hidden=true},390);
    }
    if(on){goal=step;plate=step>=1.7?1:0;$('#progress').hidden=true}
    display();
    if(on)choosePlate(plate);
    else{$('#progress').hidden=body.dataset.scene==='ready'&&!$('#progress').classList.contains('recoverable');lastFrame=0;wake()}
}
function clean(on){
    body.toggleAttribute('data-clean',on);$('#show').hidden=!on;
}
function details(){
    const f=info[target],m=target==='M33',s=target==='SMC';
    $('h2').textContent=words.heading;
    const text=$('article');text.replaceChildren();
    const copy=m?[
        words.mField,
        words.mSurvey,
        words.mSource
    ]:s?[
        words.sField,
        words.sSurvey
    ]:[
        words.lField,
        words.lSurvey
    ];
    if(model)copy.unshift(sizeMB(model.bytes/1e6)+' MB   ·   '+fmt(model.illustration)+' '+words.stars+(m?'   ·   '+fmt(model.observed)+' '+words.samples:''));
    copy.push(words.limits);
    if(model&&model.count<model.observed+model.illustration)copy.push(words.subset.replace('{n}',fmt(model.count)));
    copy.push('ESO · NASA, ESA, CSA, STScI');
    for(const s of copy){const p=document.createElement('p');p.textContent=s;text.append(p)}
    const sources=m?[['ESO',f.links[0]],['Webb',f.links[1]],['MAST · PHATTER',f.survey],[words.doi,'https://doi.org/10.17909/t9-ksyp-na40']]:
        s?[['ESO',f.links[0]],[words.webbNGC346,f.links[1]],[words.e0102Route,'/nebula-flight.html?target=E0102&from=group&photo=wide'],[words.cepheidStudy,f.survey],['LMC · SMC · H I','/'+({zh:'zh-cn/',pt:'pt-br/',fr:'fr/',vi:'vi/',es:'es/'}[lang]||'')+'magellanic-clouds-guide.html']]:
        [['ESO',f.links[0]],['Webb',f.links[1]],['SMASH',f.survey],[words.structure,f.paper]];
    for(const [title,href] of [...sources,['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']]){
        const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=title+' ↗';
        if(s&&title===words.e0102Route){
            a.target='_self';a.href=remnant.href;a.setAttribute('data-child-flight','');a.onclick=oxygen;
        }
        text.append(a)
    }
    dialog.showModal();
}
bindSurface(sky);bindSurface($('#observation'));
function bindSurface(surface){
    // A finger can start on the nursery marker and the other on the sky.
    // Capture both on the canvas, retaining the marker action only for a tap.
    let tap=null;
    function begin(e,marker=false){
        if(e.button!==0)return;
        tap=marker&&!held.size?e.pointerId:null;
        if(!inPhoto){
            tour(false);goal=step;aimZ=zoom;resetting=false;
            surface.focus({preventScroll:true});
        }
        held.set(e.pointerId,[e.clientX,e.clientY]);surface.setPointerCapture(e.pointerId);
    }
    surface.onpointerdown=e=>begin(e);
    if(surface===sky)$('#marker').onpointerdown=e=>{
        if(e.pointerType==='touch')begin(e,true);
    };
    surface.onpointerup=e=>{
        if(tap===e.pointerId&&held.size===1)stopAt(2);
        tap=null;
    };
    surface.onpointermove=e=>{
        const prev=held.get(e.pointerId);
        if(!prev)return;
        const p=[e.clientX,e.clientY],u=p[0]-prev[0],v=p[1]-prev[1];
        if(tap===e.pointerId){
            if(u*u+v*v<64)return;
            tap=null;
        }
        held.set(e.pointerId,p);
        if(held.size>1){
            const other=[...held.values()].find(a=>a!==p);
            const length=a=>Math.max(3,Math.hypot(a[0]-other[0],a[1]-other[1]));
            adjust(clamp(Math.log(length(p)/length(prev))*1.65,-.3,.3));return;
        }
        if(inPhoto){dx+=u;dy+=v;pan();return}
        if(!model)return;
        const roll=camera(innerWidth,innerHeight).roll;
        const a=u*cosd(roll)-v*sind(roll),b=v*cosd(roll)+u*sind(roll);
        const factor=150/Math.min(innerWidth,innerHeight);
        yaw-=a*factor;
        const base=camera(innerWidth,innerHeight).el;
        pitch+=clamp(b*factor,-88-base,88-base);
        refresh();
    };
    surface.onlostpointercapture=e=>{tap=null;held.delete(e.pointerId);if(!inPhoto)refresh()};
}
window.addEventListener('wheel',e=>{
    if(dialog.open||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
    e.preventDefault();adjust(-clamp(e.deltaY*(e.deltaMode?22:1)/424,-.52,.52));
},{passive:false});
window.addEventListener('keydown',e=>{
    if(dialog.open||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){
        if(inPhoto){photo(false);e.preventDefault()}
        else if(body.hasAttribute('data-clean'))clean(false);
        else if(hosted||parentGalaxy==='M31')document.dispatchEvent(new CustomEvent('deep-exit',{detail:{target,parentGalaxy}}));
        else if(!embedded)$('#home').click();
    }
    if(e.key==='h'||e.key==='H')clean(!body.hasAttribute('data-clean'));
    if(e.key==='o'||e.key==='O')photo(!inPhoto);
    if(['+','=','-','_'].includes(e.key))adjust(['-','_'].includes(e.key)?-.46:.46);
    if(inPhoto)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')stopAt(Math.round(goal)+(e.key==='ArrowRight'?1:-1));
    if(/^[1-5]$/.test(e.key))stopAt(+e.key-1);
    if(e.key==='Home')stopAt(0);
    if(e.code==='Space'&&!e.target.matches('button,a')){e.preventDefault();$('#tour').click()}
});
$('#plus').onclick=()=>adjust(.53);$('#minus').onclick=()=>adjust(-.53);
$('#origin').onclick=()=>inPhoto?choosePlate(plate):stopAt(0);
$('#clean').onclick=()=>clean(true);$('#show').onclick=()=>clean(false);
$('#about').onclick=details;$('#close').onclick=()=>dialog.close();
dialog.onclose=()=>{lastFrame=0;wake()};
$('#photo').onclick=()=>photo(!inPhoto);
$('#tour').onclick=()=>{if(travel){tour(false);goal=step;aimZ=zoom;wake()}else tour(true)};
$('#marker').onclick=()=>stopAt(2);
for(const b of all('[data-stop]'))b.onclick=()=>stopAt(+b.dataset.stop);
for(const b of all('[data-plate]'))b.onclick=()=>choosePlate(+b.dataset.plate);
window.addEventListener('resize',()=>{if(inPhoto)pan();else wake()});
document.addEventListener('visibilitychange',()=>{
    lastFrame=0;if(document.hidden){goal=step;tour(false);held.clear();return}
    wake();
});
document.addEventListener('deep-save',saveView);
window.addEventListener('pagehide',e=>{
    if(e.persisted)return;
    saveView();disposed=true;
    cancelAnimationFrame(raf);controller?.abort();booting?.dispose();stage?.dispose();model=null;
});
sky.width=120;sky.height=84;
// Standalone inspection link. Arrivals from the Local Group always open wide.
if(!embedded&&q.get('view')==='inside')setPose(4);
let readyTracked='';
new MutationObserver(()=>{
    if(body.dataset.scene!=='ready'||readyTracked)return;
    readyTracked=target;
    trackNeighbor(socialArrival?'social_visit':sharedArrival?'shared_visit':'enter');
    if (!sharedArrival && !socialArrival) return;
    // One first interaction per landing, independent of later hops, retries or quality changes.
    function used(event){
        if (!event.isTrusted || body.dataset.scene!=='ready' || event.target.closest?.('#home,#share-flight')) return;
        if (event.type==='keydown'&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(event.key)) return;
        for(const name of ['pointerdown','keydown','wheel']) window.removeEventListener(name,used,true);
        trackNeighbor(socialArrival?'social_use':'shared_use');
    }
    for(const name of ['pointerdown','keydown','wheel']) window.addEventListener(name,used,{capture:true,passive:true});
}).observe(body,{attributes:true,attributeFilter:['data-scene']});
if(!sharedArrival)window.DeepTrail?.watch(()=>body.dataset.scene==='ready'?{id:target,data:{step,yaw,pitch,zoom,quality,progress:step/4},params:{quality}}:null);
display();
switchTo(target,quality);
