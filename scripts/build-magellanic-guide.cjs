'use strict';

// Builds the six static editions of the Magellanic Clouds field guide.  The
// page is deliberately static so search crawlers can read the science copy
// without downloading the 3D viewer.  The viewer links remain progressive
// enhancements and retain a source query for returning to this guide.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const site = 'https://www.3dsolarsystem.net/';
const slug = 'magellanic-clouds-guide.html';
const editions = [
  { code: 'en', dir: '', lang: 'en', label: 'English' },
  { code: 'zh', dir: 'zh-cn', lang: 'zh-CN', label: '中文' },
  { code: 'pt', dir: 'pt-br', lang: 'pt-BR', label: 'Português' },
  { code: 'es', dir: 'es', lang: 'es', label: 'Español' },
  { code: 'vi', dir: 'vi', lang: 'vi', label: 'Tiếng Việt' },
  { code: 'fr', dir: 'fr', lang: 'fr', label: 'Français' }
];

const copy = require('./magellanic-copy.cjs');

const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const safeUrl = value => escapeHtml(value);
const pageFor = (edition, text) => {
  const prefix = edition.dir ? '../' : '';
  const canonicalPath = edition.dir ? `${edition.dir}/${slug}` : slug;
  const langLinks = editions.map(item => `<link rel="alternate" hreflang="${item.lang}" href="${site}${item.dir ? item.dir+'/' : ''}${slug}">`).join('\n    ');
  const items = text.hotspots.map((item, index) => {
    const href = index === 0
      ? `${prefix}local-group.html?target=SMC&photo=detail&from=magellanic-guide&lang=${edition.code}`
      : `${prefix}nebula-flight.html?target=E0102&from=magellanic-guide&lang=${edition.code}`;
    return `<article class="mg-hotspot"><div><h3>${escapeHtml(item[0])}</h3></div><div><p>${escapeHtml(item[1])}</p><a ${index===1?'data-flight="E0102" ':''}href="${safeUrl(href)}">${escapeHtml(item[2])} ↗</a></div></article>`;
  }).join('\n');
  const sourceItems = text.sources.map(item => `<li><a href="${safeUrl(item[1])}" target="_blank" rel="noopener noreferrer">${escapeHtml(item[0])}</a></li>`).join('\n');
  const routeItems = text.route.map(item => `<li>${escapeHtml(item)}</li>`).join('\n');
  return `<!doctype html>
<html lang="${edition.lang}" data-edition="${edition.code}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(text.title)}</title>
  <meta name="description" content="${escapeHtml(text.description)}">
  <meta name="author" content="3D Solar System">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#05070d">
  <link rel="canonical" href="${site}${canonicalPath}">
  ${langLinks}
  <link rel="alternate" hreflang="x-default" href="${site}${slug}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(text.title)}">
  <meta property="og:description" content="${escapeHtml(text.description)}">
  <meta property="og:url" content="${site}${canonicalPath}">
  <meta property="og:image" content="${site}textures/observations/lmc-schmidt-1986-6000p.jpg">
  <meta property="og:site_name" content="3D Solar System">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" sizes="32x32" href="${prefix}favicon_io/favicon-32x32.png">
  <link rel="stylesheet" href="${prefix}article.css?v=2026122413">
  <link rel="stylesheet" href="${prefix}magellanic-guide.css?v=2026123101">
  <link rel="stylesheet" href="${prefix}site-language.css?v=2026122325">
  <script src="${prefix}analytics.js?v=2026122413"></script>
  <script src="${prefix}site-language.js?v=2026122416"></script>
  <script type="module" src="${prefix}magellanic-guide.js?v=2026123101"></script>
  <script defer src="${prefix}explore-nav.js?v=2026122501"></script>
  <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Article','headline':text.title,'description':text.description,'url':site+canonicalPath,'inLanguage':edition.lang,'author':{'@type':'Organization','name':'3D Solar System'},'isAccessibleForFree':true})}</script>
</head>
<body class="article-page magellanic-guide" data-static-locale="magellanic">
  <header class="site-header"><a class="brand has-mark" href="./" aria-label="3D Solar System"><img class="brand-mark" src="${prefix}favicon_io/android-chrome-192x192.png" width="32" height="32" alt="" aria-hidden="true"><span translate="no">3D Solar System</span></a><details class="mg-lang"><summary aria-label="${escapeHtml(text.language)} · ${escapeHtml(edition.label)}"><svg width="17" height="17" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>${escapeHtml(edition.label)}</summary><nav aria-label="${escapeHtml(text.language)}">${editions.map(item=>`<a lang="${item.lang}" hreflang="${item.lang}" href="${item.dir ? prefix + item.dir + '/' : prefix}${slug}"${item.code===edition.code?' aria-current="page"':''}>${escapeHtml(item.label)}</a>`).join('')}</nav></details></header>
  <main>
    <div class="mg-hero"><div class="mg-caption"><p class="eyebrow">${escapeHtml(text.eyebrow)}</p>
    <h1>${escapeHtml(text.h1)}</h1>
    <p class="lead">${escapeHtml(text.lead)}</p>
    <p class="mg-actions"><a class="cta" data-flight="LMC" href="${prefix}nearby-galaxies.html?target=LMC&lang=${edition.code}&from=magellanic-guide">${escapeHtml(text.open)}</a><a class="cta secondary" href="${prefix}local-group.html?target=pair&lang=${edition.code}&from=magellanic-guide">${escapeHtml(text.group)}</a></p>
    </div><figure><img fetchpriority="high" src="${prefix}textures/observations/weic2301a.jpg" alt="NGC 346"><figcaption><a href="https://esawebb.org/images/weic2301a/" target="_blank" rel="noopener noreferrer">NGC 346 · Webb NIRCam ↗</a><br>NASA, ESA, CSA, STScI, A. Pagan (STScI) · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption></figure></div>
    <section id="why"><h2>${escapeHtml(text.introTitle)}</h2>${text.intro.map(p=>`<p>${escapeHtml(p)}</p>`).join('')}</section>
    <section id="clouds" class="mg-cloud-grid">
      <article class="mg-cloud"><figure><img loading="lazy" src="${prefix}textures/observations/lmc-schmidt-1986-6000p.jpg" alt="${escapeHtml(text.lmcTitle)}"><figcaption><a href="https://www.eso.org/public/images/lmc-schmidt-1986-6000p/" target="_blank" rel="noopener noreferrer">ESO Schmidt ↗</a> · ESO · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption></figure><div><p class="mg-kicker">LMC</p><h2>${escapeHtml(text.lmcTitle)}</h2><p>${escapeHtml(text.lmcText)}</p><p><a class="cta" data-flight="LMC" href="${prefix}nearby-galaxies.html?target=LMC&lang=${edition.code}&from=magellanic-guide">${escapeHtml(text.lmcAction)}</a></p></div></article>
      <article class="mg-cloud"><figure><img loading="lazy" src="${prefix}textures/observations/eso1008b.jpg" alt="${escapeHtml(text.smcTitle)}"><figcaption><a href="https://www.eso.org/public/images/eso1008b/" target="_blank" rel="noopener noreferrer">ESO/Digitized Sky Survey 2 ↗</a> · Davide De Martin · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></figcaption></figure><div><p class="mg-kicker">SMC</p><h2>${escapeHtml(text.smcTitle)}</h2><p>${escapeHtml(text.smcText)}</p><p><a class="cta" data-flight="SMC" href="${prefix}nearby-galaxies.html?target=SMC&lang=${edition.code}&from=magellanic-guide">${escapeHtml(text.smcAction)}</a></p></div></article>
    </section>
    <section id="bridge" class="mg-callout"><h2>${escapeHtml(text.bridgeTitle)}</h2><p>${escapeHtml(text.bridgeText)}</p><p><a class="cta secondary" href="${prefix}local-group.html?target=pair&lang=${edition.code}&from=magellanic-guide">${escapeHtml(text.bridgeAction)}</a></p></section>
    <section id="hotspots"><h2>${escapeHtml(text.hotspotsTitle)}</h2>${items}</section>
    <section id="route"><h2>${escapeHtml(text.routeTitle)}</h2><ol>${routeItems}</ol></section>
    <aside class="note mg-note"><strong>${escapeHtml(text.noteTitle)}</strong><p>${escapeHtml(text.note)}</p></aside>
    <section id="sources" class="sources"><h2>${escapeHtml(text.sourcesTitle)}</h2><ul>${sourceItems}</ul></section>
    <p class="mg-footer-links"><a href="./">${escapeHtml(text.back)}</a> · <a href="${prefix}space-explorer-guide.html">${escapeHtml(text.nav[1])}</a> · <a href="${prefix}deep-space.html">${escapeHtml(text.nav[2])}</a> · <a href="${prefix}sources.html">${escapeHtml(text.nav[3])}</a></p>
  </main>
  <footer class="site-footer">${escapeHtml(text.noteTitle)} · <span translate="no">3D Solar System</span></footer>
</body>
</html>\n`;
};

for (const edition of editions) {
  const target = path.join(root, edition.dir, slug);
  const expected = pageFor(edition, copy[edition.code]);
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n') !== expected) throw Error('Out of date: '+target);
  } else fs.writeFileSync(target, expected, 'utf8');
}
console.log(`${process.argv.includes('--check')?'Checked':'Built'} ${editions.length} ${slug} editions.`);
