// node scripts/preview-languages.cjs
// Local-only pilot for the explorer, cluster viewer and gravity sandbox.
// Never change the production picker, analytics stream or indexed editions.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const {once} = require('node:events');
const root = path.resolve(__dirname,'..');
const folder = path.join(__dirname,'pilot');
const pages = new Set(['/index.html', '/gravity-sandbox.html', '/star-cluster.html']);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json',
    '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg',
    '.woff2':'font/woff2','.glb':'model/gltf-binary','.wasm':'application/wasm','.bin':'application/octet-stream'};
function loadPhrases() {
    const result = Object.create(null);
    for (const name of fs.readdirSync(folder).filter(name=>name.endsWith('.json')).sort()) {
        const source = JSON.parse(fs.readFileSync(path.join(folder,name),'utf8'));
        for (const [key, pair] of Object.entries(source)) {
            if (!key.trim() || !Array.isArray(pair) || pair.length!==2 || pair.some(value=>typeof value!=='string' || !value.trim()))
                throw new Error(name+' invalid entry '+key);
            const tokens = s => (s.match(/\{\d+\}/g)||[]).sort().join('|');
            if (pair.some(value=>tokens(value)!==tokens(key))) throw new Error(name+' invalid placeholders '+key);
            result[key]=pair;
        }
    }
    return result;
}
async function start(port=0) {
    const phrases = loadPhrases();
    const bundle = 'window.LanguagePilotData='+JSON.stringify(phrases)+';\n'+fs.readFileSync(path.join(folder,'format.js'),'utf8');
    const server = http.createServer((req,res)=>{
        res.setHeader('Cache-Control','no-store');
        res.setHeader('X-Robots-Tag','noindex');
        const fail = () => res.writeHead(404).end();
        if (req.method!=='GET' || !/^127\.0\.0\.1:\d+$/.test(req.headers.host || '')) return fail();
        let pathname;
        try { pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); } catch { return fail(); }
        if (pathname==='/') pathname='/index.html';
        if (pathname==='/pilot.js') return res.writeHead(200,{'Content-Type':mime['.js']}).end(bundle);
        const file=path.resolve(root,'.'+pathname), type=mime[path.extname(file)];
        if (!type || !file.startsWith(root+path.sep) || pathname.includes('/.') || /[\\:\0]/.test(pathname)) return fail();
        fs.readFile(file,(error,data)=>{
            if (error) return fail();
            if (pages.has(pathname)) data=data.toString('utf8').replace(/<script src="site-language\.js/,
                '<script src="/pilot.js"></script><script data-language-pilot src="site-language.js');
            res.writeHead(200,{'Content-Type':type}).end(data);
        });
    });
    server.listen(port,'127.0.0.1');
    await once(server,'listening');
    return {baseURL:'http://127.0.0.1:'+server.address().port, count:Object.keys(phrases).length,
        stop:()=>{ server.close(); server.closeAllConnections?.(); }};
}
module.exports={start,loadPhrases};
if (require.main === module) start(4187).then(({baseURL,count})=>console.log(count+' phrases · '+baseURL+'/?lang=vi · '+baseURL+'/gravity-sandbox.html?lang=fr'));
