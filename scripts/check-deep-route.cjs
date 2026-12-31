'use strict';
const {run,switchLanguage}=require('./browser-test-server.cjs');
const assert=require('node:assert/strict');

run(async(browser,baseURL)=>{
    const p=await browser.newPage({baseURL,locale:'zh-CN',viewport:{width:360,height:760},hasTouch:true});
    p.setDefaultTimeout(90000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
    await p.addInitScript(()=>{
        window.events=[];
        window.gtag=(method,event,data)=>events.push({event,data});
        Object.defineProperty(navigator,'share',{value:undefined});
        Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.sharedLink=url}});
    });
    const hit=async sel=>assert.ok(await p.locator(sel).evaluate(el=>{
        const b=el.getBoundingClientRect();
        return b.width>0 && b.left>=0 && b.bottom<=innerHeight &&
            el.contains(document.elementFromPoint(b.left+b.width*.5,b.top+b.height*.5));
    }),sel+' hidden or masked at '+p.url());
    const ready=()=>p.waitForSelector('body[data-state=ready]',{state:'attached'});
    const events=()=>p.evaluate(()=>window.events);
    const ids=['Hyades','Pleiades','Orion','Rosette','Homunculus','G292','E0102'];
    await p.goto('/deep-space.html?lang=zh&unsafe=not_for_sharing');
    assert.deepEqual(await p.locator('[data-stop]').evaluateAll(els=>els.map(el=>el.dataset.stop)),ids);
    const phrases=new Set();
    for(const [width,lang] of [[320,'es'],[390,'pt'],[768,'en'],[1100,'zh']]){
        await p.setViewportSize({width,height:760});
        await switchLanguage(p,lang);
        phrases.add(await p.innerText('h1'));
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        await hit('#share-flight');
        for(const link of await p.locator('a[data-stop]').all())
            assert.equal(new URL(await link.evaluate(el=>el.href)).searchParams.get('lang'),lang);
    }
    assert.equal(phrases.size,4);
    await p.click('#share-flight');
    assert(!new URL(await p.evaluate(()=>window.sharedLink)).searchParams.has('unsafe'));
    await p.setViewportSize({width:360,height:760});
    await p.click('[data-stop=Hyades]');
    for(const id of ids){
        await ready();
        assert.equal(new URL(p.url()).searchParams.get('target'),id);
        await hit('#flight-next');
        await hit('#share-flight');
        await hit('#back');
        assert.equal(new URL(await p.locator('#back').evaluate(a=>a.href)).hash,'#'+id);
        await p.locator('#progress').evaluate(el=>{
            el.value=500;
            for(const name of ['input','change'])el.dispatchEvent(new Event(name,{bubbles:true}));
        });
        if(id==='G292')await p.click('#halve');
        await p.click('#share-flight');
        const shared=new URL(await p.evaluate(()=>window.sharedLink));
        assert.equal(shared.searchParams.get('target'),id);
        assert.equal(shared.searchParams.get('lang'),'zh');
        assert.equal(shared.searchParams.get('at'),'50');
        if(id==='G292')assert.equal(shared.searchParams.get('cut'),'50');
        assert.equal(shared.searchParams.get('utm_source'),'site_share');
        assert(!shared.searchParams.has('from'));
        const data=await events();
        for(const event of ['deep_ready','deep_share','deep_inside'])
            assert.equal(data.filter(e=>e.event===event&&e.data.target_id===id).length,1,JSON.stringify({id,event,data}));
        if(id==='Pleiades'||id==='G292'){
            await p.goto(shared.href);
            await ready();
            assert.equal(await p.inputValue('#progress'),'500');
            if(id==='G292')assert.equal(await p.inputValue('#section'),'50');
            assert((await events()).some(e=>e.event==='deep_shared_visit'));
        }
        if(id==='Hyades')await p.evaluate(()=>{delete window.gtag});
        await p.click('#flight-next');
        await p.waitForURL(url=>url.searchParams.get('target')!==id);
    }
    assert.equal(new URL(p.url()).hash,'#E0102');
    // Sharing must not gate returning to the selected point in the Galaxy.
    const noShare='**/flight-links.js*';
    await p.route(noShare,route=>route.request().frame().url().includes('/deep-space.html')?route.abort():route.continue());
    const viaGalaxy='/deep-space.html?lang=zh&from=galaxy&stop=OrionNebula#Orion';
    await p.goto(viaGalaxy);
    await p.click('[data-stop=Orion]');
    assert.equal(new URL(p.url()).searchParams.get('via'),'galaxy');
    assert.equal(new URL(p.url()).searchParams.get('stop'),'OrionNebula');
    await p.goto(viaGalaxy);
    await p.click('#back');
    assert.equal(new URL(p.url()).searchParams.get('stop'),'OrionNebula');
    assert.equal(new URL(p.url()).searchParams.get('view'),'galaxy');
    await p.unroute(noShare);
    await p.goto('/local-group.html?lang=pt&target=SMC&photo=wide');
    const photoURL=p.url();
    await p.click('#oxygen-flight');
    const oxygen=p.frameLocator('.mw-portal[data-approach="E0102"] .mw-landed iframe');
    await oxygen.locator('body[data-state=ready]').waitFor({state:'attached'});
    assert.equal(p.url(),photoURL);
    await oxygen.locator('#back').click();
    await p.waitForSelector('.mw-portal',{state:'detached'});
    assert.equal(p.url(),photoURL);
    await p.waitForSelector('#viewer[open] #oxygen-flight');
    assert.equal(new URL(p.url()).searchParams.get('target'),'SMC');
    assert.equal(new URL(p.url()).searchParams.get('lang'),'pt');
    await p.goto('/?deep=1&group=remnants&lang=zh',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#deep-sky[open]');
    await p.waitForFunction(()=>window.events.some(event =>
        event.event==='deep_section_view' && event.data.section_id==='remnants'));
    await hit('[data-remnant=G292]');
    await p.evaluate(() => {
        const content=document.getElementById('deep-content');
        content.style.scrollBehavior='auto';
        for(const group of ['clusters','clouds','models']){
            const anchor=document.getElementById('deep-section-'+group);
            content.scrollTop=Math.max(0,content.scrollTop+
                anchor.getBoundingClientRect().top-content.getBoundingClientRect().top-12);
        }
        content.scrollTop=content.scrollHeight;
    });
    await p.waitForFunction(()=>window.events.some(event =>
        event.event==='deep_section_view' && event.data.section_id==='photos'));
    const sectionViews=()=>p.evaluate(()=>window.events
        .filter(event=>event.event==='deep_section_view').map(event=>event.data.section_id));
    const viewed=await sectionViews();
    assert.equal(viewed.filter(id=>id==='remnants').length,1,JSON.stringify(viewed));
    assert.equal(viewed.filter(id=>id==='photos').length,1,JSON.stringify(viewed));
    for(const group of ['clusters','clouds','models'])
        assert.equal(viewed.filter(id=>id===group).length,0,JSON.stringify(viewed));
    await p.evaluate(() => document.getElementById('deep-content').dispatchEvent(new Event('scroll')));
    await p.waitForTimeout(260);
    assert.deepEqual(await sectionViews(),viewed,'section view events must be deduplicated');
    await p.waitForFunction(()=>animationFrameId===null);
    for(const group of ['clouds','models','photos','maps','clusters']){
        await p.click('[data-group='+group+']');
        await p.waitForSelector('[data-group='+group+'][aria-current=location]');
        const y=await p.locator('#deep-section-'+group).evaluate(n=>n.getBoundingClientRect().top-document.getElementById('deep-content').getBoundingClientRect().top);
        assert(y>=-1&&y<38,group+' misaligned '+y);
    }
    const entries=await p.locator('#deep-sky a[href*="arrive=1"]').evaluateAll(links=>
        links.map(link=>new URL(link.href)).map(url=>url.pathname+'#'+(url.searchParams.get('target')||'')));
    for(const entry of ['/ring-nebula.html#','/pillars-of-creation.html#',
        '/star-cluster.html#Pleiades','/nebula-flight.html#G292'])assert(entries.includes(entry),entry);
    await p.click('#deep-close');
    await p.waitForFunction(()=>animationFrameId!==null);
    assert(!new URL(p.url()).searchParams.has('group'));
    // An automatic approach is neither manual input nor a guided tour.
    const cluster='/star-cluster.html?target=Pleiades&from=gallery&lang=zh&arrive=1';
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.goto(cluster);await ready();
    await p.waitForFunction(()=>document.body.dataset.progress==='250');
    assert.equal(await p.getAttribute('body','data-flight'),'idle');
    assert(!await p.evaluate(()=>events.some(x=>x.event==='deep_interact')));
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.goto(cluster+'&at=72');await ready();
    assert.equal(await p.getAttribute('body','data-progress'),'720');
    await p.goto(cluster);await ready();
    await p.waitForTimeout(350);
    assert.equal(await p.getAttribute('body','data-progress'),'0');
    assert.deepEqual(errors,[]);
    console.log('All seven stops, shared links, localized navigation, SMC return, pause/resume and event deduplication passed');
});
