'use strict';

// Workers Builds deploys main independently. Read the public release marker
// so that a successful build on a different host cannot pass this check.
const assert = require('node:assert/strict');
const { setTimeout: pause } = require('node:timers/promises');
const commit = process.env.GITHUB_SHA || process.argv[2];
assert(/^[0-9a-f]{40}$/.test(commit || ''), 'pass the full commit SHA');
const release = commit.slice(0, 7) + '-1';
const origin = 'https://www.3dsolarsystem.net';

async function check(url, status, inspect) {
    const response = await fetch(url, {
        redirect: 'manual', signal: AbortSignal.timeout(15000)
    });
    try {
        assert.equal(response.status, status, url + ' HTTP ' + response.status);
        await inspect(response);
    } finally {
        if (!response.bodyUsed) await response.body?.cancel();
    }
}

async function site(path, inspect, status = 200) {
    await check(origin + path, status, async response => {
        const actual = response.headers.get('x-solar-release');
        assert.equal(actual, release, path + ' returned release ' + (actual || 'unknown'));
        assert(!response.headers.has('x-vercel-id'), path + ' still served by Vercel');
        assert(!/noindex/i.test(response.headers.get('x-robots-tag') || ''), path + ' indexing blocked');
        if (inspect) await inspect(response);
    });
}

async function probe() {
    await site('/', async response => {
        const html = await response.text();
        assert(html.includes('rel="canonical" href="' + origin + '/"'), 'missing home canonical');
        assert(!response.headers.has('x-frame-options'), 'classroom embedding is blocked');
    });
    await site('/zh-cn/', async response => assert((await response.text()).includes('lang="zh-CN"')));
    await site('/robots.txt', async response => {
        const robots = await response.text();
        assert(!/^Disallow:\s*\/\s*$/im.test(robots), 'public robots.txt blocks indexing');
        assert(robots.includes(origin + '/sitemap.xml'));
    });
    await site('/main.js', response => assert.match(response.headers.get('content-type'), /javascript/));
    await site('/passport.html', response => assert.equal(response.headers.get('x-frame-options'), 'SAMEORIGIN'));
    await site('/nearby-galaxies.html');
    await site('/not-a-page-3d-solar-system.html', undefined, 404);
    const path = '/zh-cn/?focus=Earth';
    await check('https://3dsolarsystem.net' + path, 308, response => {
        assert.equal(response.headers.get('location'), origin + path);
        assert.equal(response.headers.get('x-solar-redirect'), 'www-1');
    });
}

(async () => {
    const until = Date.now() + (process.env.GITHUB_ACTIONS === 'true' ? 12 * 60_000 : 0);
    for (;;) {
        try {
            await probe();
            console.log('Cloudflare is serving ' + release + ' on ' + origin);
            return;
        } catch (error) {
            if (Date.now() >= until) throw error;
            console.log('Waiting for ' + release + '. ' + error.message);
            await pause(20_000);
        }
    }
})().catch(error => {
    console.error(error);
    process.exitCode = 1;
});