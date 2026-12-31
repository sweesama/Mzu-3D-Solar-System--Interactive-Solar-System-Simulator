'use strict';

// The default gate uses only Node.js built-ins and the checked-in project
// files. Browser checks are deliberately opt-in because their Playwright
// dependency and GPU are development/CI tools, not site dependencies.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const vm = require('node:vm');
const { URL } = require('node:url');

const root = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const browserMode = args.has('--browser') || args.has('--browser-only');
const staticMode = !args.has('--browser-only');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const fail = message => { throw new Error(message); };

function tracked(glob) {
    const result = cp.spawnSync('git', ['ls-files', glob], { cwd: root, encoding: 'utf8' });
    if (result.status !== 0) fail(result.stderr || `git ls-files ${glob} failed`);
    return result.stdout.trim().split(/\r?\n/).filter(Boolean);
}

function runNode(label, file, extra = []) {
    process.stdout.write(`\n[quality] ${label}\n`);
    const result = cp.spawnSync(process.execPath, [file, ...extra], {
        cwd: root, stdio: 'inherit', env: process.env
    });
    if (result.status !== 0) fail(`${label} failed with exit code ${result.status}`);
}

function checkSyntax() {
    const files = [...tracked('*.js'), ...tracked('*.cjs'), ...tracked('*.mjs')]
        .filter(file => !file.includes('/node_modules/'));
    const modules = [];
    for (const file of files) {
        try {
            if (file.endsWith('.mjs') || /\b(?:export|import)\b/.test(read(file))) {
                modules.push(file);
            } else {
                new vm.Script(read(file), { filename: file });
            }
        } catch (error) {
            fail(`Syntax error in ${file}\n${error.stack || error.message}`);
        }
    }
    if (modules.length) {
        const source = `(async()=>{const fs=require('node:fs'),vm=require('node:vm');for(const file of JSON.parse(process.env.QUALITY_MODULE_FILES)){await new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{identifier:file});}})().catch(error=>{console.error(error.stack||error);process.exitCode=1;});`;
        const result = cp.spawnSync(process.execPath, ['--experimental-vm-modules', '-e', source], {
            cwd: root, encoding: 'utf8', env: { ...process.env, QUALITY_MODULE_FILES: JSON.stringify(modules) }
        });
        if (result.status !== 0) fail(`Syntax error in ES modules\n${result.stderr || result.stdout}`);
    }
    console.log(`[quality] syntax checked ${files.length} JavaScript files in one parser process`);
}

function resolveLocal(from, raw, baseRoot) {
    if (!raw || /^(?:data|mailto|tel|javascript|blob):/i.test(raw) || raw.startsWith('//')) return null;
    const url = new URL(raw, `https://quality.local${baseRoot}`);
    if (url.origin !== 'https://quality.local') return null;
    const pathname = decodeURIComponent(url.pathname);
    const candidates = [pathname];
    if (pathname.endsWith('/')) candidates.push(pathname + 'index.html');
    else {
        candidates.push(pathname + '/index.html');
        if (!path.posix.extname(pathname)) candidates.push(pathname + '.html');
    }
    for (const candidate of candidates) {
        const absolute = path.resolve(root, '.' + candidate);
        if (absolute === root || absolute.startsWith(root + path.sep)) {
            try {
                if (fs.statSync(absolute).isFile()) return null;
            } catch (_) { /* try the next route candidate */ }
        }
    }
    return `${from} -> ${raw}`;
}

function checkLocalReferences() {
    const errors = [];
    for (const file of tracked('*.html')) {
        const html = read(file);
        const baseRoot = /<base\s+href=["']\/["']/i.test(html)
            ? '/' : '/' + path.posix.dirname(file) + '/';
        const attributes = /\b(?:src|href)=["']([^"']+)["']/gi;
        let match;
        while ((match = attributes.exec(html))) {
            const error = resolveLocal(file, match[1], baseRoot);
            if (error) errors.push(error);
        }
    }
    for (const file of tracked('*.css')) {
        const css = read(file);
        const baseRoot = '/' + path.posix.dirname(file) + '/';
        for (const match of css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/gi)) {
            const error = resolveLocal(file, match[1], baseRoot);
            if (error) errors.push(error);
        }
    }
    if (errors.length) fail(`Missing local resource references:\n${errors.slice(0, 40).join('\n')}${errors.length > 40 ? `\n…and ${errors.length - 40} more` : ''}`);
    console.log(`[quality] checked local links and CSS assets in ${tracked('*.html').length} HTML files`);
}

function checkDataReferences() {
    const errors = [];
    const files = [...tracked('*.js'), ...tracked('*.cjs'), ...tracked('*.html')];
    const literal = /["'`](?:\.?\/?)(models|textures)\/([^"'`$?{}\\]+)["'`]/g;
    for (const file of files) {
        for (const match of read(file).matchAll(literal)) {
            const target = `${match[1]}/${match[2]}`.replace(/^\.\//, '');
            // A few loaders keep a literal directory or filename prefix and
            // append the selected body/extension later. Only validate complete
            // literal resource paths here.
            if (/[._-]$/.test(target) || !path.extname(target)) continue;
            const absolute = path.join(root, target);
            if (!fs.existsSync(absolute)) errors.push(`${file} -> ${target}`);
        }
    }
    if (errors.length) fail(`Missing literal model/texture references:\n${errors.slice(0, 40).join('\n')}`);
    console.log('[quality] checked literal model and texture references');
}

function checkVoyageGuides() {
    const context = { window: {} };
    new vm.Script(read('voyage-guides.js')).runInNewContext(context, { timeout: 1000 });
    const guides = context.window.VoyageGuides;
    const recordings = new Set(tracked('audio/voyage/*.mp3'));
    for (const lang of ['en', 'zh', 'es', 'pt', 'fr', 'vi']) {
        if (guides[lang]?.length !== 9 || guides[lang].some(text => !text?.trim())) fail('Missing nine-stop voyage text for ' + lang);
        if (guides.seconds?.[lang]?.length !== 9 || guides.audio?.[lang]?.length !== 9) fail('Incomplete nine-stop guide timing for ' + lang);
        for (let i = 0; i < 9; i++) {
            const file = 'audio/voyage/' + lang + '-' + (i + 1) + '.mp3';
            const src = guides.audio[lang]?.[i] || '';
            if (src.split('?')[0] !== '/' + file || !recordings.has(file) || fs.statSync(path.join(root, file)).size < 1024) {
                fail('Missing voyage recording ' + file);
            }
            const head = fs.readFileSync(path.join(root,file)).subarray(0,4096);
            if (!head.includes('AIGC') || !head.includes('MiniMax')) fail('Missing narration provenance ' + file);
            // Our mono 128 kbps MP3s have a small ID3 header and encoder padding.
            const seconds = guides.seconds[lang][i];
            const estimated = fs.statSync(path.join(root,file)).size / 16000;
            if (!Number.isFinite(seconds) || seconds <= 0 || Math.abs(estimated - seconds) > .5) fail('Incorrect timing for ' + file);
        }
    }
    console.log('[quality] all six nine-stop voyage guides and 54 recording paths checked');
}

// The three nearby galaxies share a renderer and request only one small
// language module. Check it separately from the generated deep page pack.
function checkNeighborAssets() {
    const assert = require('node:assert/strict');
    let reference;
    for (const lang of ['en', 'zh', 'es', 'pt', 'fr', 'vi']) {
        const file = 'models/neighbors/locales/' + lang + '.js';
        const source = read(file).trim();
        assert.match(source, /^export default /, file);
        const dict = JSON.parse(source.slice('export default '.length).replace(/;$/, ''));
        if (!reference) reference = dict;
        for (const id of ['m', 'l', 's']) {
            for (const key of ['Labels', 'Titles', 'Notes']) assert(Array.isArray(dict[id+key]), file + ' ' + id+key);
        }
        assert.deepEqual(Object.keys(dict).sort(), Object.keys(reference).sort(), file);
        for (const [key, value] of Object.entries(dict)) {
            const list = /^(m|l|s)(Labels|Titles|Notes)$/.test(key);
            assert.equal(Array.isArray(value), list, file + ' ' + key);
            if (list) assert.equal(value.length, 5, file + ' ' + key);
            for (const text of list ? value : [value]) {
                assert(typeof text === 'string' && text.trim(), file + ' ' + key);
                assert.equal((text.match(/\{n\}/g) || []).length,
                    ['scale', 'subset'].includes(key) ? 1 : 0, file + ' ' + key);
            }
        }
    }
    for (const [model, series, size] of [['m33-balanced', 1, 768], ['m33-high', 1, 1536], ['lmc-balanced', 2, 768], ['smc-balanced', 3, 768]]) {
        const file = path.join(root, 'models/neighbors', model + '.bin');
        const fd = fs.openSync(file, 'r');
        const header = Buffer.alloc(64);
        try { assert.equal(fs.readSync(fd, header, 0, header.length, 0), 64); }
        finally { fs.closeSync(fd); }
        assert.equal(header.toString('ascii', 0, 8), 'NSKY0001', model);
        assert.equal(header.readUInt32LE(8), size, model);
        assert.equal(header.readUInt32LE(20), series, model);
        const count = header.readUInt32LE(12) + header.readUInt32LE(16);
        assert(count > 0 && count <= 750000, model);
        assert.equal(fs.statSync(file).size, 64 + size * size * 4 + 8 * count, model);
    }
    console.log('[quality] checked six nearby galaxy dictionaries and four model headers and lengths');
}

function checkStarterPreview() {
    runNode('weak-network starter preview freshness', 'scripts/build-overview.cjs', ['--starter-check']);
}

if (staticMode) {
    checkSyntax();
    checkLocalReferences();
    runNode('internal HTML links and crawl paths', 'scripts/check-internal-links.cjs');
    runNode('expedition surface loading and rock budgets', 'scripts/check-expedition-ground.cjs');
    checkDataReferences();
    checkVoyageGuides();
    checkNeighborAssets();
    runNode('reproducible SMC model', 'scripts/build-smc.cjs', ['--check']);
    runNode('lossless HD transfers, retry and cancellation', 'scripts/check-hd-transfer.cjs');
    runNode('six Magellanic guide editions', 'scripts/build-magellanic-guide.cjs', ['--check']);
    runNode('interaction event privacy and duplicate guards', 'scripts/check-behavior.cjs');
    runNode('optional galaxy survey data', 'scripts/check-galaxy-graphs.cjs');
    runNode('generated SEO and scientific data checks', 'validate_site.cjs');
    runNode('language pack parity', 'scripts/build-language-packs.cjs', ['--check']);
    runNode('localized page parity', 'scripts/generate-language-pages.cjs', ['--check']);
    checkStarterPreview();
    runNode('classroom orbit geometry and energy', 'scripts/check-classroom-orbit.cjs');
}

if (browserMode) {
    try { require.resolve('playwright-core'); } catch (_) {
        fail('Browser checks require playwright-core. Install it outside the repository and set NODE_PATH, or run the static gate only.');
    }
    const browserChecks = [
        ['desktop startup and asset budget', 'scripts/check-startup.cjs'],
        ['mobile rendering and detail release', 'scripts/check-mobile-render.cjs'],
        ['mobile pause, touch and orientation', 'scripts/check-mobile-runtime.cjs'],
        ['visual regression and shader budget', 'scripts/check-cold-visual.cjs'],
        ['weak-link preview and recovery', 'scripts/check-weak-start.cjs'],
        ['WebGL restoration and 2D fallback', 'scripts/check-explorer-recovery.cjs'],
        ['sources guide and local feedback', 'scripts/check-sources.cjs'],
        ['existing classroom activities and print layout', 'scripts/check-classroom.cjs'],
        ['classroom activity board', 'scripts/check-classroom-flow.cjs'],
        ['voyage narration and music recovery', 'scripts/check-journey-narration.cjs'],
        ['guide layout and keyboard navigation', 'scripts/check-guide-layout.cjs'],
        ['Mercury mission and passport return', 'scripts/check-walk-return.cjs'],
        ['deep space return views and personal log', 'scripts/check-deep-trail.cjs'],
        ['Magellanic guide, SMC recovery and wheel return', 'scripts/check-magellanic.cjs'],
        ['M33 HD cancellation, failure and retry', 'scripts/check-m33-weak.cjs'],
        ['observatory framing and HD cancellation', 'scripts/check-observatory.cjs'],
        ['shared views and local progress isolation', 'scripts/check-view-share.cjs'],
        ['sandbox first launch and recovery isolation', 'scripts/check-sandbox-quick.cjs'],
        ['sandbox comparison, replay and undo', 'scripts/check-sandbox-comparison.cjs'],
        ['passport backup conflict and undo', 'scripts/check-passport-backup.cjs'],
        ['embed preview and external interaction', 'scripts/check-embed.cjs']
    ];
    // Each scenario uses its own local server and browser. Report all failures
    // in one CI run even if an earlier, unrelated check fails.
    const failures = [];
    for (const [label, file] of browserChecks) {
        try { runNode(label, file); }
        catch (error) { failures.push(error.message); }
    }
    if (failures.length) fail(failures.join('\n'));
}

console.log(`\n[quality] ${staticMode ? 'static' : 'browser'} gate passed`);
