'use strict';

// Crawlable HTML links are checked separately from the broader asset check in
// the quality gate. Only the site's small, explicit hash routers are accepted.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const {URL} = require('node:url');

const root = path.resolve(__dirname, '..');
const siteHosts = new Set(['www.3dsolarsystem.net', '3dsolarsystem.net']);
const localeDirs = new Set(['es', 'fr', 'pt-br', 'vi', 'zh-cn']);
const experimentRoutes = new Set(['jump', 'light', 'mass', 'eclipse', 'seasons', 'volume']);
const whatIfRoutes = new Set(['sun', 'moons', 'jupiter', 'mass']);
const classroomActivities = new Set(['gravity', 'light', 'seasons', 'mass']);

function fail(message) {
    throw new Error(message);
}

function trackedHtml() {
    const result = cp.spawnSync('git', ['ls-files', '*.html'], {
        cwd: root, encoding: 'utf8'
    });
    if (result.status !== 0) fail(result.stderr || 'git ls-files *.html failed');
    return result.stdout.trim().split(/\r?\n/).filter(Boolean)
        .map(file => file.replaceAll('\\', '/'));
}

function read(file) {
    return fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
}

function htmlText(value) {
    return value
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, decimal) => String.fromCodePoint(Number(decimal)));
}

function fileUrl(file) {
    return new URL('https://www.3dsolarsystem.net/' + file);
}

function pagePath(file) {
    const urlPath = '/' + file;
    return urlPath.endsWith('/index.html') ? urlPath.slice(0, -'index.html'.length) : urlPath;
}

function canonicalPath(urlPath) {
    const decoded = decodeURIComponent(urlPath || '/');
    if (decoded === '/index.html') return '/';
    return decoded.endsWith('/index.html') ? decoded.slice(0, -'index.html'.length) : decoded;
}

function localeOf(file) {
    const first = file.split('/')[0];
    return localeDirs.has(first) ? first : null;
}

function rootCounterpart(file) {
    const locale = localeOf(file);
    return locale ? file.slice(locale.length + 1) : file;
}

function attribute(tag, name) {
    const pattern = new RegExp('\\s' + name + '\\s*=\\s*(["\'])([\\s\\S]*?)\\1', 'i');
    return tag.match(pattern)?.[2] ?? null;
}

function anchors(html) {
    const found = new Set();
    for (const match of html.matchAll(/\b(?:id|name)\s*=\s*(["'])([^"']+)\1/gi)) {
        found.add(htmlText(match[2]));
    }
    return found;
}

function pageCandidate(pathname, pages) {
    const decoded = decodeURIComponent(pathname || '/');
    const candidates = [canonicalPath(decoded)];
    if (decoded.endsWith('/')) candidates.push(decoded + 'index.html');
    if (!path.posix.extname(decoded)) {
        candidates.push(decoded + '.html');
        candidates.push(decoded + '/');
    }
    for (const candidate of candidates) {
        const file = pages.get(candidate) || pages.get(canonicalPath(candidate));
        if (file) return file;
    }
    return null;
}

function dynamicFragment(file, fragment) {
    const name = path.posix.basename(file);
    if (name === 'experiments.html') return experimentRoutes.has(fragment);
    if (name === 'what-if.html') return whatIfRoutes.has(fragment);
    if (name !== 'classroom.html' || !fragment.startsWith('classroom=')) return false;
    const params = new URLSearchParams(fragment.slice('classroom='.length));
    return classroomActivities.has(params.get('activity'));
}

function validFragment(targetFile, fragment, anchorsByFile) {
    if (!fragment) return true;
    return anchorsByFile.get(targetFile).has(fragment)
        || dynamicFragment(targetFile, fragment);
}

function sameSite(url) {
    return siteHosts.has(url.hostname.toLowerCase());
}

function isPageLike(url) {
    const pathname = url.pathname;
    return pathname === '/' || pathname.endsWith('/') || !path.posix.extname(pathname)
        || /\.html?$/i.test(pathname);
}

function shortestPaths(graph, start) {
    const distances = new Map([[start, 0]]);
    const queue = [start];
    for (let cursor = 0; cursor < queue.length; cursor++) {
        const source = queue[cursor];
        for (const target of graph.get(source) || []) {
            if (distances.has(target)) continue;
            distances.set(target, distances.get(source) + 1);
            queue.push(target);
        }
    }
    return distances;
}

function check() {
    const files = trackedHtml();
    if (!files.includes('index.html')) fail('Tracked HTML has no index.html homepage');
    const htmlByFile = new Map(files.map(file => [file, read(file)]));
    const anchorsByFile = new Map(files.map(file => [file, anchors(htmlByFile.get(file))]));
    const pages = new Map();
    for (const file of files) {
        const urlPath = pagePath(file);
        pages.set(canonicalPath(urlPath), file);
        pages.set(urlPath, file);
    }

    const graph = new Map(files.map(file => [file, new Set()]));
    const errors = [];
    const fragments = [];
    const queryErrors = [];
    let anchorCount = 0;
    let localLinkCount = 0;

    for (const [source, html] of htmlByFile) {
        const sourceURL = fileUrl(source);
        const baseRaw = html.match(/<base\s+href=(["'])([^"']*)\1/i)?.[2];
        let baseURL;
        try {
            baseURL = new URL(htmlText(baseRaw || sourceURL.pathname), sourceURL);
        } catch (_) {
            errors.push(source + ' has an invalid <base> URL');
            continue;
        }
        for (const match of html.matchAll(/<a\b([\s\S]*?)>/gi)) {
            const tag = match[0];
            const rawHref = attribute(tag, 'href');
            if (rawHref == null) continue;
            const href = htmlText(rawHref.trim());
            if (!href || /^(?:data|mailto|tel|javascript|blob):/i.test(href)) continue;
            let url;
            try {
                url = new URL(href, baseURL);
            } catch (_) {
                errors.push(source + ' -> ' + href + ' has an invalid URL');
                continue;
            }
            if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
            if (!sameSite(url)) continue;
            if (url.searchParams.has('voyage')
                && !new Set(['1', 'full']).has(url.searchParams.get('voyage'))) {
                queryErrors.push(source + ' -> ' + href + ' has an unsupported voyage value');
            }
            if (!isPageLike(url)) continue;
            const target = pageCandidate(url.pathname, pages);
            if (!target) {
                errors.push(source + ' -> ' + href + ' points to a missing HTML page');
                continue;
            }
            localLinkCount++;
            if (target !== source) graph.get(source).add(target);
            const fragment = decodeURIComponent(url.hash.slice(1));
            if (fragment) {
                anchorCount++;
                if (!validFragment(target, fragment, anchorsByFile)) {
                    fragments.push(source + ' -> ' + href + ' has no named anchor or supported route');
                }
            }
        }
    }

    if (errors.length) fail('Missing or invalid internal HTML links:\n' + errors.slice(0, 40).join('\n')
        + (errors.length > 40 ? '\n…and ' + (errors.length - 40) + ' more' : ''));
    if (queryErrors.length) fail('Unsupported internal route parameters:\n' + queryErrors.join('\n'));
    if (fragments.length) fail('Invalid internal fragments:\n' + fragments.slice(0, 40).join('\n')
        + (fragments.length > 40 ? '\n…and ' + (fragments.length - 40) + ' more' : ''));

    // Locale pages use <base href="/"> and share canonical root routes. Their
    // generated copies must still have a matching canonical page in the repo.
    const canonicalFiles = files.filter(file => !localeOf(file));
    const distances = shortestPaths(graph, 'index.html');
    const orphans = files.filter(file => !distances.has(file));
    const localeOrphans = files.filter(file => localeOf(file)
        && !files.includes(rootCounterpart(file)));
    if (localeOrphans.length) fail('Locale pages without a canonical counterpart:\n' + localeOrphans.join('\n'));
    if (orphans.length) fail('HTML pages have no static path from index.html:\n' + orphans.join('\n'));

    const maxDepth = Math.max(...distances.values());
    const baseDepth = Math.max(...canonicalFiles.map(file => distances.get(file)));
    const homepageLinks = [...(graph.get('index.html') || [])].length;
    console.log('[links] checked ' + files.length + ' tracked HTML pages, ' + localLinkCount
        + ' same-site page links and ' + anchorCount + ' fragments');
    console.log('[links] homepage has ' + homepageLinks + ' static destinations, all '
        + files.length + ' pages are reachable, max depth ' + maxDepth + ' (' + baseDepth + ' before localization)');
}

check();
