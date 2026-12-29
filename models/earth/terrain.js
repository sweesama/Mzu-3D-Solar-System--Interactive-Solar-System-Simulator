// Same-document round trip. Each renderer owns its own context. Keep the
// paused Earth scene in memory, drop the entire local renderer on the way out.
let active;
const entry='solarAlpsView';
const session=String(performance.timeOrigin);
const phrase=list=>window.SiteLanguage.phrase(list);
const local=()=>document.documentElement.lang.split('-')[0].toLowerCase();
const launchName=id=>id==='orbit-terrain'?'orbit':'earth';

window.addEventListener('popstate',event=>{
    const state=event.state?.[entry];
    if(active){
        event.stopImmediatePropagation();
        active.finish();
    }else if(state?.session===session){
        // Native Forward only re-enters if the originating camera still exists.
        event.stopImmediatePropagation();
        const button=document.getElementById(state.id);
        if(button?.isConnected&&button.getClientRects().length&&!button.disabled)button.click();
        else{
            const copy={...history.state};delete copy[entry];
            history.replaceState(copy,'');
        }
    }
},true);

export function show({trigger,resume,low,source}){
    if(active){resume();return}
    const via=launchName(trigger.id);
    const request=new URL('./mont-blanc/',document.baseURI);
    request.searchParams.set('lang',local());
    request.searchParams.set('via',via);
    if(low)request.searchParams.set('grid','low');
    const dialog=document.createElement('dialog');
    const frame=document.createElement('iframe');
    const sheet=document.createElement('style');
    const fallback=document.createElement('button');
    const region=phrase(['Mont Blanc','勃朗峰','Monte Branco','Mont Blanc','Mont Blanc','Mont Blanc']);
    dialog.id='alps-view';
    dialog.translate=false;
    dialog.setAttribute('aria-label',region);
    frame.title=region;
    // No GPU handles cross the frame boundary. Read the already-decoded
    // Earth textures once from the same-origin parent, without new requests.
    frame.alpsDeparture=source;
    frame.setAttribute('referrerpolicy','no-referrer');
    frame.src=request.href;
    sheet.textContent=`
       #alps-view{position:fixed;inset:0;box-sizing:border-box;width:100%;height:100%;margin:0;
         padding:0;border:none;border-radius:0;max-width:none;max-height:none;background:#061120;overflow:hidden}
       #alps-view[open],#alps-view::backdrop{background:transparent}
       body:has(#alps-view[open])> :not(canvas, #alps-view,script,style){visibility:hidden!important}
       #alps-view iframe{color-scheme:dark}
       #alps-view iframe{display:block;width:100%;height:100%;border:0;outline:0}
       #alps-view button{position:absolute;left:max(3vw,15px);top:max(3vh,15px);z-index:1;
         min-height:44px;padding:10px 18px;border-radius:12px;background:#122237;border:1px solid #acd5ff66;
         font:500 15px/1.4 system-ui;color:#eef7ff;cursor:pointer}
       #alps-view button[hidden]{display:none}
       @media(prefers-reduced-motion:no-preference){
         #alps-view[open]{animation:terrain-open .18s ease-out}
         @keyframes terrain-open{from{opacity:0}to{opacity:1}}
       }`;
    const back=phrase(['Back','返回','Voltar','Volver','Quay lại','Retour']);
    fallback.textContent='← '+back+'   ·   '+region;
    fallback.type='button';
    const controller=new AbortController(),signal=controller.signal;
    const before=history.state;
    let owns=false,returning=false,guard,watch;
    function finish(){
        if(active?.finish!==finish)return;
        active=null;
        clearTimeout(guard);clearTimeout(watch);
        controller.abort();
        try{
            const child=frame.contentWindow;
            if(child)child.dispatchEvent(new child.Event('alps-release'));
        }catch{/* Navigation may already have discarded the child. */}
        delete frame.alpsDeparture;
        dialog.close();
        dialog.remove();sheet.remove();
        resume();
        if(trigger.isConnected)trigger.focus({preventScroll:true});
    }
    function leave(){
        if(returning)return;
        returning=true;
        if(!owns||history.state?.[entry]?.session!==session){finish();return}
        history.back();
        guard=setTimeout(()=>{
            if(history.state?.[entry]?.session===session)history.replaceState(before,'');
            finish();
        },1200);
    }
    active={finish};
    fallback.onclick=leave;
    dialog.oncancel=e=>{e.preventDefault();leave()};
    dialog.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();leave()}};
    window.addEventListener('message',e=>{
        if(e.source!==frame.contentWindow||e.origin!==location.origin)return;
        if(e.data?.type==='alps-return')leave();
        if(e.data?.type==='alps-mounted'){
            clearTimeout(watch);
            fallback.hidden=true;frame.focus({preventScroll:true});
        }
    },{signal});
    window.addEventListener('pagehide',finish,{once:true,signal});
    document.head.append(sheet);
    dialog.append(frame,fallback);
    document.body.append(dialog);
    try{dialog.showModal()}catch{finish();return}
    try{
        if(before?.[entry]?.session!==session)history.pushState({...before,[entry]:{id:trigger.id,session}},'');
        owns=true;
    }catch{/* A blocked history API still allows returning with the button. */}
    watch=setTimeout(()=>{
        fallback.textContent=phrase(['View unavailable','地形暂不可用','Vista indisponível','Vista no disponible','Chưa tải được','Vue indisponible'])+' · '+back;
    },10000);
}