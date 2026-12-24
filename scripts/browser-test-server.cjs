'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { chromium, webkit } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const mime = { '.html':'text/html; charset=utf-8', '.js':'application/javascript', '.css':'text/css', '.webp':'image/webp',
  '.mp3':'audio/mpeg', '.png':'image/png', '.jpg':'image/jpeg', '.wasm':'application/wasm', '.json':'application/json', '.glb':'model/gltf-binary' };
const server = http.createServer((req,res) => {
  const url = new URL(req.url,'http://localhost');
  const file = path.resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':''));
  if (!file.startsWith(root+path.sep) || url.pathname.includes('/.')) return res.writeHead(404).end();
  fs.readFile(file, (err,data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    res.end(data);
  });
});

async function launch(verify) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  let browser;
  try {
    browser = process.env.WEBKIT_BIN
      ? await webkit.launch({executablePath:process.env.WEBKIT_BIN, headless:true})
      : await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome',headless:true,
      args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--no-first-run']});
    await verify(browser,'http://127.0.0.1:'+server.address().port);
  } finally {
    if (browser) await browser.close();
    server.close();
    server.closeAllConnections?.();
  }
}
exports.run = verify => launch(verify).catch(error => { console.error(error); process.exitCode = 1; });

exports.switchLanguage = async (page, language) => {
  const current = await page.getAttribute('html','lang');
  const target = language || (current === 'zh-CN' ? 'en' : 'zh');
  await page.locator('#lang-toggle,#language-button,#site-lang-toggle').click();
  await page.locator('#site-language-panel [data-language="'+target+'"]').click();
  await page.waitForFunction(code => document.documentElement.lang.split('-')[0] === code &&
    !document.querySelector('[aria-controls="site-language-panel"][aria-busy="true"]'), target);
};
