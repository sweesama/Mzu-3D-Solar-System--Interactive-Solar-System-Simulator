// Standard links still work with scripts disabled and for modified clicks.
const menu=document.querySelector('.mg-lang');
document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}
});
document.addEventListener('click',async event=>{
    if(!menu.contains(event.target))menu.open=false;
    const link=event.target.closest('a[data-flight]');
    if(!link||event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    event.preventDefault();
    if(document.querySelector('a[data-flight][aria-busy]'))return;
    link.setAttribute('aria-busy','true');
    const {left,top,width,height}=link.getBoundingClientRect();
    try{
        const {openPortal}=await import('./models/galaxy/portals.js?v=2026123102');
        if(await openPortal(link.dataset.flight,{lang:document.documentElement.dataset.edition,
            source:'magellanic_guide',origin:[left+width/2,top+height/2]}))return;
    }catch{/* The direct link remains available if the gallery module fails. */}
    finally{link.removeAttribute('aria-busy')}
    location.assign(link.href);
});
