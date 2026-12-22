const {run}=require('./browser-test-server.cjs');
const path=require('node:path');
run(async(b,baseURL)=>{
 const p=await b.newPage({baseURL,viewport:{width:1200,height:630},locale:'en-US'});
 await p.goto('/nebula-flight.html?target=E0102&lang=en');
 await p.waitForSelector('body[data-state=ready] #space',{timeout:60000});
 await p.addStyleTag({content:`
  body{background:#030812}
  body>:not(canvas,#capture){display:none!important}
  #space{transform:translateX(228px);mask-image:linear-gradient(90deg,transparent 0%,#000 32%)}
  #capture{position:absolute;inset:0;padding:65px;color:#edf5ff;font-family:system-ui}
  #capture>span{color:#ffdda1;letter-spacing:5px;font-weight:580;font-size:23px}
  #capture strong{display:block;font-size:88px;letter-spacing:-3px;line-height:1.05;margin:96px 0 32px}
  #capture p{color:#c0d6ed;font-size:29px;line-height:1.4}
  #capture b{position:absolute;bottom:59px;font-size:23px}
  #capture small{position:absolute;bottom:54px;right:50px;font-size:16px;color:#b4cbde}
 `});
 await p.evaluate(()=>{
  document.body.insertAdjacentHTML('beforeend','<div id="capture"><span>3D SOLAR SYSTEM</span><strong>Deep space<br>in 3D</strong><p>Star clusters, nebulae<br>and supernova remnants</p><b>3dsolarsystem.net</b><small>E0102 · Model from ESO / MUSE-DEEP · CC BY 4.0</small></div>');
 });
 await p.waitForTimeout(300);
 await p.screenshot({path:path.resolve('og/deep-space.jpg'),quality:94});
});
