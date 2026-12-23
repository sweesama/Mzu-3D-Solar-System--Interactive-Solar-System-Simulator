'use strict';
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const {once} = require('node:events');
const root = path.resolve(__dirname,'..');
require('./build-language-packs.cjs')(true);
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json',
    '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg',
    '.woff2':'font/woff2','.glb':'model/gltf-binary','.wasm':'application/wasm','.bin':'application/octet-stream'};
async function start(port=0) {
    const server = http.createServer((req,res)=>{
        res.setHeader('Cache-Control','no-store');
        res.setHeader('X-Robots-Tag','noindex');
        const fail = () => res.writeHead(404).end();
        if (req.method!=='GET' || !/^127\.0\.0\.1:\d+$/.test(req.headers.host || '')) return fail();
        let pathname;
        try { pathname = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); } catch { return fail(); }
        if (pathname.endsWith('/')) pathname+='index.html';
        const file=path.resolve(root,'.'+pathname), type=mime[path.extname(file)];
        if (!type || !file.startsWith(root+path.sep) || pathname.includes('/.') || /[\\:\0]/.test(pathname)) return fail();
        fs.readFile(file,(error,data)=>{
            if (error) return fail();
            res.writeHead(200,{'Content-Type':type}).end(data);
        });
    });
    server.listen(port,'127.0.0.1');
    await once(server,'listening');
    return {baseURL:'http://127.0.0.1:'+server.address().port,
        stop:()=>{ server.close(); server.closeAllConnections?.(); }};
}
module.exports={start};
if (require.main === module) start(4187).then(({baseURL})=>console.log(baseURL+'/vi/ · '+baseURL+'/fr/'));
