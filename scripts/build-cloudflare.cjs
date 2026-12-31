'use strict';

// Workers Builds runs this script in a fresh checkout of main. The same
// command can run in a detached checkout, without Cloudflare credentials.
// Only .cf-build/assets is public. Keep the manifest outside that directory.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const assert = require('node:assert/strict');

const repo = path.resolve(__dirname, '..');
const configRoot = path.join(__dirname, 'cloudflare');
const destination = path.join(repo, '.cf-build');
assert(!fs.existsSync(destination), 'use a fresh checkout or move the old .cf-build output before building');

const git = (...args) => cp.execFileSync('git', ['-C', repo, ...args], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024
}).trim();
const commit = git('rev-parse', 'HEAD');
assert(/^[0-9a-f]{40}$/i.test(commit), 'HEAD is not a commit');
assert.equal(cp.spawnSync('git', ['-C', repo, 'diff', '--quiet', 'HEAD', '--']).status, 0,
    'working tree has unstaged changes');
assert.equal(cp.spawnSync('git', ['-C', repo, 'diff', '--cached', '--quiet']).status, 0,
    'index has staged changes');

if (process.env.WORKERS_CI_COMMIT_SHA) assert.equal(process.env.WORKERS_CI_COMMIT_SHA, commit);
if (process.env.WORKERS_CI_BRANCH) assert.equal(process.env.WORKERS_CI_BRANCH, 'main');
const release = commit.slice(0, 7) + '-1';

// Stop before creating any deployable output if the site checks fail.
cp.execFileSync(process.execPath, ['scripts/check-quality-gate.cjs'], {cwd: repo, stdio: 'inherit'});

const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const gitBlob = bytes => crypto.createHash('sha1')
    .update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
const textName = name => /\.(?:html?|css|js|json|txt|xml|md|webmanifest|gltf)$/i.test(name);
const normalize = bytes => Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n'));
const inside = (root, name) => {
    const file = path.resolve(root, name);
    assert(file === root || file.startsWith(root + path.sep), `unsafe path: ${name}`);
    return file;
};
const save = (name, bytes) => {
    const file = inside(destination, name);
    fs.mkdirSync(path.dirname(file), {recursive: true});
    assert.equal(fs.realpathSync(path.dirname(file)), path.dirname(file));
    fs.writeFileSync(file, bytes, {flag: 'wx'});
};

const ignoreLines = fs.readFileSync(inside(repo, '.vercelignore'), 'utf8')
    .split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
const ignored = name => {
    if (name.startsWith('.') || name.includes('/.') || name === 'vercel.json' || name === 'wrangler.jsonc' || name.startsWith('scripts/')) return true;
    if (/\.(?:cjs|py|ps1)$/i.test(name)) return true;
    for (const rule of ignoreLines) {
        if (rule.endsWith('/') && (name === rule.slice(0, -1) || name.startsWith(rule))) return true;
        if (rule.startsWith('*.') && name.endsWith(rule.slice(1))) return true;
        if (!rule.includes('*') && name === rule) return true;
        if (rule === 'check-*.cjs' && /^scripts\/check-.*\.cjs$/i.test(name)) return true;
    }
    return false;
};
const publicType = /\.(?:txt|js|css|mp3|html|webp|ico|png|webmanifest|glb|bin|md|jpg|json|gltf|xml|wasm)$/i;
const tree = git('ls-tree', '-r', '-z', '--full-tree', commit).split('\0').filter(Boolean);
assert(tree.length > 700, `unexpectedly small Git tree: ${tree.length}`);
const manifest = {commit, release, files: {}, bytes: 0};
let hdLoader;

const patchFile = inside(configRoot, 'journey-patch.json');
const journeyPatch = JSON.parse(fs.readFileSync(patchFile, 'utf8'));
assert(Array.isArray(journeyPatch) && journeyPatch.length >= 5, 'journey-patch.json is incomplete');
let journeyPages = 0;
for (const entry of tree) {
    const [info, name] = entry.split('\t');
    if (ignored(name)) continue;
    const [mode, type, blob] = info.split(' ');
    assert(['100644', '100755'].includes(mode), `public file is not a regular file: ${name}`);
    assert.equal(type, 'blob', `public entry is not a blob: ${name}`);
    assert(publicType.test(name) && !name.includes('..') && !name.includes(':') && !name.includes('\\'), name);
    const source = inside(repo, name);
    assert(fs.existsSync(source) && fs.lstatSync(source).isFile() && fs.realpathSync(source) === source, name);
    let bytes = fs.readFileSync(source);
    if (gitBlob(bytes) !== blob) {
        assert(textName(name), `working tree bytes differ from Git for binary ${name}`);
        bytes = normalize(bytes);
        assert.equal(gitBlob(bytes), blob, `working tree bytes differ from Git for ${name}`);
    }
    if (name === 'solar-journey.js') {
        let sourceText = bytes.toString('utf8');
        for (const edit of journeyPatch) {
            assert.equal(sourceText.split(edit.before).length, 2, `audio patch does not match ${edit.before.slice(0, 45)}`);
            sourceText = sourceText.replace(edit.before, () => edit.after);
        }
        bytes = Buffer.from(sourceText);
    } else if (name.endsWith('.html') && bytes.includes('solar-journey.js?v=2026122419')) {
        bytes = Buffer.from(bytes.toString().replaceAll(
            'solar-journey.js?v=2026122419', 'solar-journey.js?v=2026123030cf'));
        journeyPages++;
    }
    assert(bytes.length <= 25 * 1024 * 1024, `${name} exceeds Cloudflare's file-size limit`);
    if (name === 'hd-transfer.js') {
        hdLoader = bytes;
        continue;
    }
    manifest.files[name] = sha256(bytes);
    manifest.bytes += bytes.length;
    save(path.join('assets', name), bytes);
}
require('./build-hd.cjs')(hdLoader, name => fs.readFileSync(inside(destination, 'assets/' + name)),
    (name, bytes) => {
        save('assets/' + name, bytes);
        manifest.files[name] = sha256(bytes);
        manifest.bytes += bytes.length;
    });
const names = Object.keys(manifest.files);
assert(names.length > 700 && names.length <= 20000, `unexpected public file count: ${names.length}`);
assert(journeyPages >= 54, `expected at least 54 narration references, got ${journeyPages}`);
for (const name of ['index.html', 'analytics.js', 'robots.txt', 'sitemap.xml', 'solar-journey.js', 'nearby-galaxies.html']) {
    assert(manifest.files[name], `required asset missing: ${name}`);
}

const indexDirs = names.filter(name => /(^|\/)index\.html$/i.test(name))
    .map(name => '/' + name.slice(0, -'index.html'.length));
const redirects = indexDirs.flatMap(dir => [
    `${dir} ${dir}index.html?cfdir=1 200`,
    ...(dir === '/' ? [] : [`${dir.slice(0, -1)} ${dir}index.html 200`])
]);
assert(redirects.length >= 43, `unexpected redirect count: ${redirects.length}`);

const headers = fs.readFileSync(inside(configRoot, 'headers.template'), 'utf8')
    .replaceAll('\r\n', '\n').replace('@RELEASE@', release);
assert(headers.startsWith('/*\n  X-Solar-Release: ' + release + '\n'));
assert(headers.includes('https://www.3dsolarsystem.net/\n  ! X-Frame-Options'));
assert(!headers.split('\n\n')[0].includes('noindex'));
assert(headers.split('\n').every(line => line.length <= 2000), '_headers has a line over 2,000 characters');
save(path.join('assets', '_headers'), headers);
save(path.join('assets', '_redirects'), redirects.join('\n') + '\n');

const config = JSON.parse(fs.readFileSync(path.join(repo, 'wrangler.jsonc'), 'utf8'));
assert.equal(config.name, 'solar-production');
assert.equal(config.workers_dev, false);
assert.equal(config.preview_urls, false);
assert.equal(config.assets.directory, './.cf-build/assets');
assert.equal(config.assets.html_handling, 'none');
assert.deepEqual(config.routes, [{pattern: 'www.3dsolarsystem.net/*', zone_name: '3dsolarsystem.net'}]);
assert(!config.main && !config.assets.run_worker_first);
assert(!Object.hasOwn(manifest.files, 'wrangler.jsonc'));
assert(!Object.keys(manifest.files).some(name => name.startsWith('scripts/')));
manifest.redirects = redirects.length;
manifest.journeyPages = journeyPages;
manifest.generatedAt = new Date().toISOString();
save('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({destination, commit, release, files: names.length, bytes: manifest.bytes,
    redirects: redirects.length, journeyPages}, null, 2));
