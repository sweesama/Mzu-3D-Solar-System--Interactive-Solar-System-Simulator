// The Bridge is mostly neutral hydrogen. This short cutaway visualises its
// filaments, not the optical sky or a reconstruction of individual H I shells.
// Muller et al., MNRAS 339, 105. https://arxiv.org/abs/astro-ph/0210615
export function crossing(host,from,to,lang){
    if(!((from==='LMC'&&to==='SMC')||(from==='SMC'&&to==='LMC'))||
       matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const overlay=document.createElement('div');
    overlay.className='mw-crossing';
    overlay.setAttribute('role','status');
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    canvas.width=960;canvas.height=540;
    const label=document.createElement('span');
    label.textContent=from+'  →  '+to+'   ·   '+SiteLanguage.phrase([
        'Magellanic Bridge · simulated H I','麦哲伦桥 · 中性氢示意','Ponte de Magalhães · H I simulado',
        'Puente de Magallanes · H I simulado','Cầu Magellan · mô phỏng H I','Pont de Magellan · H I simulé'],lang);
    overlay.append(canvas,label);
    host.append(overlay);
    // Build three different depth layers once and move the eye through them.
    // No downloads, WebGL contexts, per-frame point allocations or timers.
    let seed=4231;
    const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const layers=Array.from({length:3},(_,layer)=>{
        const sheet=document.createElement('canvas');
        sheet.width=1200;sheet.height=620;
        const g=sheet.getContext('2d');
        g.globalCompositeOperation='lighter';
        for(let i=0;i<4200;i++){
            const x=rand()*1200,u=x/1200;
            const fil=i%9,noise=rand()+rand()+rand()-1.5;
            const y=301+46*Math.sin(6*u+layer*.7)+25*Math.cos(15*u+fil*.8)+
                11*Math.cos(50*u+layer)+noise*(13+35*rand())+fil*6-28;
            const r=rand()*14+1;
            g.fillStyle=layer===2?'#abb9ee05':'#6694b905';
            g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
        }
        for(let i=0;i<900;i++){
            const size=.35+rand()**6*1.2;
            g.fillStyle=i%4?'#bcd6f694':'#efd5bb8c';
            g.fillRect(rand()*1200,rand()*620,size,size);
        }
        return sheet;
    });
    let raf;
    const start=performance.now();
    function finish(){cancelAnimationFrame(raf);overlay.remove()}
    function draw(now){
        const u=Math.max(0,(now-start)/1790);
        if(u>=1||!overlay.isConnected){finish();return}
        overlay.style.opacity=String(Math.min(1,10*u,(1-u)*3.4));
        ctx.clearRect(0,0,960,540);
        ctx.globalCompositeOperation='lighter';
        layers.forEach((s,i)=>{
            const scale=1+u*(.16+i*.27);
            const x=(.5-u)*(from==='LMC'?1:-1)*(150+125*i);
            ctx.globalAlpha=.56-i*.06;
            ctx.drawImage(s,480-600*scale+x,270-310*scale,1200*scale,620*scale);
        });
        raf=requestAnimationFrame(draw);
    }
    draw(start);
    return finish;
}
