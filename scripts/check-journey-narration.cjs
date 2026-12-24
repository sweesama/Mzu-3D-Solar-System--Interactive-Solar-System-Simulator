'use strict';

// Exercise the optional guide and narration layer without requesting external
// audio. The fake browser voice lets CI verify the exact VoyageGuides script.
const assert = require('node:assert/strict');
const { run } = require('./browser-test-server.cjs');


// Run the real rail with a controlled clock. No GPU pixel comparison or
// timing threshold is needed to catch flips, clipping and lost belt targets.
async function checkCameraRail(page) {
    const result = await page.evaluate(() => {
        const el = id => document.getElementById('journey-' + id);
        const crossed = new Set();
        const start = camera.position.clone(), target = controls.target.clone();
        const before = {scale:scaleMode, enabled:controls.enabled};
        el('open').click();
        const clip = voyageRock;
        const {position,normal} = clip.geometry.attributes;
        const {widthSegments:w, heightSegments:h} = clip.geometry.parameters;
        const seam = [position,normal].every(attr => {
            for (let row=0; row<=h; row++) {
                const j=row*(w+1);
                for (let i=j+1; i<=j+w; i++) {
                    if (row && row<h && i<j+w) continue;
                    if (attr.getX(i)!==attr.getX(j) || attr.getY(i)!==attr.getY(j) || attr.getZ(i)!==attr.getZ(j)) return false;
                }
            }
            return true;
        });
        const bodies = celestialObjects.filter(b=>b.isPlanet || b.isMoon || b.mesh===clip)
            .map(b=>({point:b.mesh.getWorldPosition(new THREE.Vector3()), radius:getWorldRadius(b.mesh,b.radius)}));
        const prev = camera.quaternion.clone();
        let maxTurn = 0, clearance = Infinity;
        const poses = [];
        el('speed').value = '4';
        SolarJourney.frame(5);
        const stalled = el('step').value;
        el('speed').value = '1';
        el('step').value = '0';
        el('step').dispatchEvent(new Event('change'));
        prev.copy(camera.quaternion);
        for (let k=0; k<=328; k++) {
            if (k) SolarJourney.frame(.25);
            const station = Number(el('step').value);
            crossed.add(station);
            maxTurn = Math.max(maxTurn,prev.angleTo(camera.quaternion));
            prev.copy(camera.quaternion);
            for(const b of bodies) clearance = Math.min(clearance,camera.position.distanceTo(b.point)-b.radius);
            const t = k % 72;
            if (t!==0 && t!==40) continue;
            const offset = camera.position.clone().sub(controls.target);
            const length = offset.length();
            const pole = new THREE.Vector3(0,1,0);
            if (station===4) pole.transformDirection(findCelestialObject('Saturn').axialTiltGroup.matrixWorld);
            poses.push({length,phase:offset.normalize().dot(controls.target.clone().normalize().negate()),tilt:Math.abs(offset.dot(pole))});
        }
        el('exit').click();
        const restored = !voyageRock && !clip.userData.runtimePriority && scaleMode===before.scale && controls.enabled===before.enabled
            && camera.position.distanceTo(start)<1e-5 && controls.target.distanceTo(target)<1e-5;
        return {stalled, seam, crossed:[...crossed], poses, maxTurn, clearance, restored};
    });
    assert.equal(result.stalled, '0', 'a stalled frame should not jump to Mars at 4x');
    assert.deepEqual(result.crossed, [0,1,2,3,4]);
    const p = result.poses;
    assert(p[0].phase<.3 && p[1].phase>.6 && p[0].length<p[1].length, 'pull away from Earth’s terminator');
    assert(p[2].phase>p[3].phase && p[2].length>p[3].length, 'approach the dusk side of Mars');
    assert(p[4].length>p[5].length && result.seam, 'approach a closed asteroid surface');
    assert(p[6].length>p[7].length, 'push in along the Jovian cloud bands');
    assert(p[8].tilt<.25 && p[9].tilt>.5, 'rise relative to the ring plane');
    assert(result.maxTurn<.3 && result.clearance>.09, JSON.stringify(result));
    assert(result.restored, 'return the parked camera and release the close-up rock');
}

// Station IDs are shared between routes even when their playback order changes.
async function checkFullVoyage(page, context, baseURL) {
    await page.goto('/vi/?quality=low&voyage=full', {waitUntil:'domcontentloaded', timeout:90000});
    await page.waitForSelector('#journey-route', {timeout:90000});
    assert.equal(await page.getAttribute('#journey-route button[value=full]', 'aria-pressed'), 'true');
    assert.equal(await page.locator('#journey-step option').count(), 9);
    await page.click('#journey-route button[value=short]');
    assert.equal(await page.locator('#journey-step option').count(), 5);
    assert.equal(await page.textContent('#journey-title'), 'Trái Đất');
    await page.click('#journey-route button[value=full]');
    assert.equal(await page.inputValue('#journey-step'), '0');

    const names = ['Sao Thủy','Sao Kim','Trái Đất','Sao Hỏa','Vành đai tiểu hành tinh','Sao Mộc','Sao Thổ','Sao Thiên Vương','Sao Hải Vương'];
    const paths = ['mercury-expedition.html','venus-expedition.html','moon.html','mars-expedition.html','',
        'jupiter-expedition.html','saturn-expedition.html','uranus-expedition.html','neptune-expedition.html'];
    const ids = [5,6,0,1,2,3,4,7,8];
    // Check automatic transitions independently of manual station changes.
    const automatic = await page.evaluate(() => {
        const seen = [];
        for (let frame = 0; frame <= 154 * 4; frame++) {
            const href = document.getElementById('journey-explore').href;
            const path = new URL(href).pathname;
            if (path !== seen.at(-1)) seen.push(path);
            SolarJourney.frame(.25);
        }
        return seen;
    });
    assert.deepEqual(automatic, paths.map(path => '/' + path));
    await page.click('#journey-play');
    for (let i = 0; i < names.length; ++i) {
        await page.selectOption('#journey-step', String(i));
        assert.equal(await page.textContent('#journey-title'), names[i]);
        assert.equal(await page.textContent('#journey-guide-text'), await page.evaluate(id => window.VoyageGuides.vi[id], ids[i]));
        const url = new URL(await page.getAttribute('#journey-explore', 'href'), baseURL);
        assert.equal(url.origin, baseURL);
        assert.equal(url.pathname, '/' + paths[i]);
        assert.equal(url.searchParams.get('lang'), 'vi');
        if (i === 4) assert.equal(url.searchParams.get('focus'), 'Ceres');
    }
    const playingLabel = await page.textContent('#journey-play');
    const tabs = context.pages().length;
    await page.selectOption('#journey-speed', '0.5');
    const departing = Number(await page.inputValue('#journey-progress'));
    await page.click('#journey-explore');
    await page.waitForURL('**/neptune-expedition.html*');
    assert.equal(context.pages().length, tabs);
    await page.waitForSelector('#begin-button:enabled', {timeout:90000});
    await page.click('#begin-button');
    assert.match(await page.innerText('#return-orbit'), /Về hành trình/);
    // Applying a rendering preset reloads this world. A single Back action
    // must still restore the paused voyage, even on a non-cached page.
    const preset = (await page.inputValue('#moon-quality')) === 'low' ? 'balanced' : 'low';
    await Promise.all([
        page.waitForEvent('domcontentloaded', {timeout:90000}),
        page.selectOption('#moon-quality', preset, {force:true})
    ]);
    await page.waitForSelector('#begin-button:enabled', {timeout:90000});
    assert.equal(new URL(page.url()).searchParams.get('quality'), preset);
    await page.click('#begin-button');
    assert.match(await page.innerText('#return-orbit'), /Về hành trình/);
    await page.click('#return-orbit');
    await page.waitForURL('**/vi/?*');
    await page.waitForSelector('#journey-route', {timeout:90000});
    assert.equal(await page.inputValue('#journey-speed'), '0.5');
    assert.equal(await page.inputValue('#journey-step'), '8');
    assert(Number(await page.inputValue('#journey-progress')) >= departing);
    assert.equal(await page.textContent('#journey-title'), names[8]);
    assert.notEqual(await page.textContent('#journey-play'), playingLabel);
    const paused = await page.inputValue('#journey-progress');
    await page.evaluate(() => SolarJourney.frame(.25));
    assert.equal(await page.inputValue('#journey-progress'), paused);
    await page.click('#journey-exit');
    assert(!new URL(page.url()).searchParams.has('voyage'));
}

run(async (browser, baseURL) => {
    const context = await browser.newContext({baseURL, locale:'vi-VN', viewport:{width:390,height:844}});
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === baseURL ? route.continue() : route.abort();
    });
    await context.addInitScript(() => {
        const spoken = [];
        class FakeUtterance {
            constructor(text) { this.text=text; this.rate=1; this.pitch=1; this.voice=null; this.lang=''; }
        }
        const fakeSynth = Object.assign(new EventTarget(), {
            getVoices: () => [{name:'English Natural', lang:'en-US'}, {name:'Microsoft Vietnamese',lang:'vi-VN'}, {name:'Lan Premium', lang:'vi-VN'}],
            speak: utterance => spoken.push(utterance),
            cancel: () => {}
        });
        Object.defineProperty(window, 'speechSynthesis', {configurable:true, value:fakeSynth});
        Object.defineProperty(window, 'SpeechSynthesisUtterance', {configurable:true, value:FakeUtterance});
        window.__journeySpoken = spoken;
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/vi/?quality=low', {waitUntil:'domcontentloaded', timeout:90000});
    await page.waitForSelector('#loading-screen[hidden]', {state:'attached', timeout:90000});
    await checkCameraRail(page);
    assert.equal(await page.evaluate(() => window.VoyageGuides.audio.vi.length),9);
    assert.deepEqual(await page.evaluate(() => window.VoyageGuides.audio.vi.slice(5).map(src => src.split('?')[0].split('/').pop())),
        ['vi-6.mp3','vi-7.mp3','vi-8.mp3','vi-9.mp3']);
    await checkFullVoyage(page, context, baseURL);
    await page.goto('/vi/?quality=low', {waitUntil:'domcontentloaded', timeout:90000});
    await page.waitForSelector('#loading-screen[hidden]', {state:'attached', timeout:90000});
    await page.evaluate(() => {
        // Test the text-only fallback on devices with no usable recording.
        window.VoyageGuides.audio.vi = [];
    });
    if (!(await page.locator('#journey-open').isVisible())) await page.click('#panel-open');
    await page.click('#journey-open');
    await page.waitForSelector('#journey-guide-toggle');
    const guide = await page.evaluate(() => window.VoyageGuides.vi[0]);
    assert.equal(await page.locator('#journey-guide-panel').isHidden(), true);
    await page.click('#journey-guide-toggle');
    assert.equal(await page.locator('#journey-guide-panel').isHidden(), false);
    assert.equal(await page.textContent('#journey-guide-text'), guide);
    assert.notEqual(await page.textContent('#journey-text'), guide);
    await page.click('#journey-voice');
    await page.waitForFunction(() => window.__journeySpoken.length === 1);
    const spoken = await page.evaluate(() => ({
        text:window.__journeySpoken[0].text,
        rate:window.__journeySpoken[0].rate,
        voice:window.__journeySpoken[0].voice.name,
        volume:document.getElementById('background-music').volume,
        status:document.getElementById('journey-voice-status').textContent
    }));
    assert.equal(spoken.text, guide);
    assert.equal(spoken.rate, .96);
    assert(spoken.volume < 1, 'music should duck during narration');
    assert.equal(spoken.voice,'Lan Premium');
    assert.match(spoken.status, /tự nhiên/iu);
    await page.click('#journey-play');
    assert.equal(await page.evaluate(() => document.getElementById('background-music').volume), 1);
    await page.click('#journey-next');
    assert.equal(await page.textContent('#journey-guide-text'), await page.evaluate(() => window.VoyageGuides.vi[1]));
    await page.evaluate(() => {
        speechSynthesis.getVoices = () => [{name:'English Natural',lang:'en-US'}];
        speechSynthesis.dispatchEvent(new Event('voiceschanged'));
    });
    assert(await page.isDisabled('#journey-voice'));
    assert.equal(await page.getAttribute('#journey-voice','aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => document.getElementById('background-music').volume), 1);
    assert(await page.isVisible('#journey-guide-text'));
    assert.deepEqual(errors, []);
    await context.close();

    const guideBody = `window.VoyageGuides={zh:['录音版地球解说。','录音版火星解说。','录音版小行星带解说。','录音版木星解说。','录音版土星解说。'],en:['Recorded Earth guide.','Recorded Mars guide.','Recorded belt guide.','Recorded Jupiter guide.','Recorded Saturn guide.'],audio:{zh:['/mock/earth.mp3','/mock/mars.mp3','/mock/belt.mp3','/mock/jupiter.mp3','/mock/saturn.mp3']}};`;
    async function recordingCase(failPlayback) {
        const isolated = await browser.newContext({baseURL, locale:'zh-CN', viewport:{width:1180,height:760}});
        await isolated.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.pathname.endsWith('/voyage-guides.js')) return route.fulfill({contentType:'application/javascript', body:guideBody});
            return url.origin === baseURL ? route.continue() : route.abort();
        });
        await isolated.addInitScript(fails => {
            const spoken = [], played = [];
            window.__events=[];window.gtag=(...args)=>window.__events.push(args);
            class FakeUtterance { constructor(text) { this.text=text; this.rate=1; this.pitch=1; this.voice=null; this.lang=''; } }
            const fakeSynth = {getVoices:() => [{name:'Chinese Natural Online',lang:'zh-CN'}], speak:u => spoken.push(u), cancel:() => {}};
            class FakeAudio {
                constructor(src) { this.src=src; this.currentSrc=src; this.currentTime=0; this.duration=8; this.readyState=1; this.paused=true; window.__journeyAudio=this; }
                play() { this.paused=false; if (!fails) this.onplaying?.(); played.push({src:this.src,time:this.currentTime}); if (fails) { queueMicrotask(() => this.onerror?.({error:'network'})); return Promise.reject(new Error('network')); } return Promise.resolve(); }
                pause() { this.paused=true; }
                removeAttribute(name) { if (name==='src') { this.src=''; this.currentSrc=''; } }
                load() {}
                addEventListener() {}
            }
            Object.defineProperty(window,'speechSynthesis',{configurable:true,value:fakeSynth});
            Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:FakeUtterance});
            Object.defineProperty(window,'Audio',{configurable:true,value:FakeAudio});
            window.__journeySpoken=spoken; window.__journeyPlayed=played;
        }, failPlayback);
        const view = await isolated.newPage();
        await view.goto('/zh-cn/?quality=low', {waitUntil:'domcontentloaded', timeout:90000});
        await view.waitForSelector('#loading-screen[hidden]', {state:'attached', timeout:90000});
        if (!(await view.locator('#journey-open').isVisible())) await view.click('#panel-open');
        await view.click('#journey-open');
        await view.click('#journey-guide-toggle');
        assert.equal(await view.inputValue('#journey-voice-select'),'auto');
        await view.click('#journey-voice');
        await view.waitForFunction(() => window.__journeyPlayed.length === 1);
        const result = await view.evaluate(() => ({played:window.__journeyPlayed.length, spoken:window.__journeySpoken.length, volume:document.getElementById('background-music').volume}));
        assert.equal(result.played, 1);
        assert.equal(result.volume < 1, true);
        assert.equal(result.spoken, failPlayback ? 1 : 0, failPlayback ? 'failed recording should fall back once' : 'recording should be preferred');
        if (!failPlayback) {
            const countStarts = () => view.evaluate(() => window.__events.filter(e=>e[1]==='voyage_use' && e[2].action==='listen_start' && e[2].source==='recorded').length);
            assert.equal(await countStarts(),1);
            await view.evaluate(() => { window.__journeyAudio.currentTime=3; window.__beforePause=window.__journeyAudio; });
            await view.click('#journey-play');
            await view.click('#journey-play');
            await view.waitForFunction(() => window.__journeyPlayed.length === 2);
            assert.equal(await view.evaluate(() => window.__journeyPlayed[1].time), 3, 'recording should resume from its paused time');
            assert(await view.evaluate(() => window.__journeyAudio === window.__beforePause), 'pause should preserve the buffered recording');
            assert.equal(await countStarts(),1,'resuming the same station should not count a second impression');
            await view.evaluate(() => {
                const range = document.getElementById('journey-progress');
                for (const value of [30, 40, 50]) {
                    range.value = value;
                    range.dispatchEvent(new Event('input'));
                }
                range.dispatchEvent(new Event('change'));
            });
            assert.equal(await view.evaluate(() => window.__journeyPlayed.length), 3, 'one replay on release, not per input');
            await view.selectOption('#journey-speed', '2');
            for (let i=0; i<4; i++) await view.click('#journey-next');
            const eta = await view.textContent('#journey-eta');
            const remaining = Number(eta.match(/(\d+):(\d{2})$/)?.[1] || 0) * 60 + Number(eta.match(/(\d+):(\d{2})$/)?.[2] || 0);
            assert(remaining > 5, 'last stop should extend for a recording at 2x');
            const timing = await view.evaluate(() => {
                // Simulate the recording clock separately from the camera. At
                // 4x a 20-second clip must span a moving orbit, even on Saturn.
                const speed = document.getElementById('journey-speed');
                const progress = document.getElementById('journey-progress');
                const picker = document.getElementById('journey-step');
                speed.value = '4';
                function playLongClip(stop) {
                    picker.value = String(stop);
                    picker.dispatchEvent(new Event('change'));
                    const audio = window.__journeyAudio;
                    audio.duration = 20;
                    const positions = [];
                    for (let i = 1; i <= 79; i++) {
                        audio.currentTime = i / 4;
                        SolarJourney.frame(.25);
                        if ([12, 44, 72].includes(i)) positions.push(Number(progress.value));
                    }
                    const result = { positions, stop:picker.value, speaking:!audio.paused, ended:Number(progress.value) === 1000 };
                    audio.onended?.();
                    for (let i = 0; i < 10; i++) SolarJourney.frame(.25);
                    return {...result, next:picker.value, after:Number(progress.value)};
                }
                return [playLongClip(0), playLongClip(4)];
            });
            for (const clip of timing) {
                const [early, middle, late] = clip.positions;
                assert(early < middle && middle < late, 'orbit should continue during a long recording');
                assert(clip.speaking && !clip.ended, 'the clip must finish before the camera leaves');
            }
            assert.equal(timing[0].stop, '0');
            assert.equal(timing[0].next, '1');
            assert.equal(timing[1].stop, '4');
            assert.equal(timing[1].after, 1000, 'the final station should not add a static tail');
        }
        await view.click('#journey-exit');
        await view.evaluate(() => localStorage.removeItem('voyage-voice-zh'));
        await view.click('#journey-open');
        assert.equal(await view.getAttribute('#journey-voice','aria-pressed'),'false');
        await view.click('#journey-guide-toggle');
        assert.equal(await view.inputValue('#journey-voice-select'),'auto');
        await view.selectOption('#journey-voice-select','device');
        await view.selectOption('#journey-step','3');
        const before = await view.evaluate(() => window.__journeySpoken.length);
        await view.click('#journey-voice');
        await view.waitForFunction(count=>window.__journeySpoken.length===count+1,before);
        assert.match(await view.evaluate(() => window.__journeySpoken.at(-1).text),/木星/);
        await isolated.close();
    }
    await recordingCase(false);
    await recordingCase(true);
    console.log('Passed Voyage guide panel, recording preference, single fallback, browser voice, music ducking and pause restore');
});
