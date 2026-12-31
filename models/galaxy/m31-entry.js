const labels={
    en:['Explore in 3D','Retry 3D'],zh:['进入三维探索','重试三维探索'],
    es:['Explorar en 3D','Reintentar 3D'],pt:['Explorar em 3D','Tentar 3D novamente'],
    fr:['Explorer en 3D','Réessayer en 3D'],vi:['Khám phá 3D','Thử lại 3D']
};
let retry=0;
export async function flyM31(host,lang,route){
    try{
        const api=await import('./m31.js?v=2026123102'+(retry?'&retry='+retry:''));
        if(route.active())await api.openM31(host,lang,route);
    }catch(e){retry++;throw e}
}
export function m31Button(viewer,language){
    const button=document.createElement('button');
    button.type='button';button.className='m31-enter glass';
    const wording=()=>labels[language()]||labels.en;
    let serial=0;
    function refresh(){
        ++serial;button.disabled=false;button.textContent=wording()[0];
    }
    refresh();
    viewer.addEventListener('close',refresh);
    button.addEventListener('click',async()=>{
        const ticket=++serial;
        button.disabled=true;button.textContent='M31 …';
        try{
            const api=await import('./m31.js?v=2026123102'+(retry?'&retry='+retry:''));
            if(ticket!==serial||!viewer.open||button.hidden)return;
            button.disabled=false;button.textContent=wording()[0];
            await api.openM31(viewer,language());
        }catch{
            retry++;if(ticket===serial)button.textContent=wording()[1];
        }finally{button.disabled=false}
    });
    return button;
}
