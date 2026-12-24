'use strict';

// Render the classroom hero from the same local Earth maps used by the site.
// The output is a static WebP so the classroom page does not need another
// WebGL scene or another network request for its decorative header.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { once } = require('node:events');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'classroom-horizon.webp');
const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.png': 'image/png'
};

const pageHtml = `<!doctype html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#070c14;overflow:hidden}canvas{display:block}</style>
<script src="/vendor/three.min.js"></script></head><body></body></html>`;

function createServer() {
    return http.createServer((request, response) => {
        const url = new URL(request.url, 'http://127.0.0.1');
        if (url.pathname === '/render.html') {
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            response.end(pageHtml);
            return;
        }
        const file = path.resolve(root, `.${url.pathname}`);
        if (!file.startsWith(root + path.sep)) {
            response.writeHead(404).end();
            return;
        }
        fs.readFile(file, (error, data) => {
            if (error) return response.writeHead(404).end();
            response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
            response.end(data);
        });
    });
}

async function main() {
    const server = createServer();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const port = server.address().port;
    const browser = await chromium.launch({
        channel: process.env.BROWSER_CHANNEL || 'chrome',
        headless: true,
        args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-background-networking']
    });
    try {
        const page = await browser.newPage({ viewport: { width: 1800, height: 440 }, deviceScaleFactor: 1 });
        await page.goto(`http://127.0.0.1:${port}/render.html`, { waitUntil: 'load' });
        const result = await page.evaluate(async () => {
            const THREE = window.THREE;
            const width = 1800;
            const height = 440;
            const scene = new THREE.Scene();
            scene.background = new THREE.Color(0x070c14);
            const camera = new THREE.OrthographicCamera(-900, 900, 220, -220, 1, 4000);
            camera.position.set(0, 0, 1500);
            camera.lookAt(0, 0, 0);
            const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
            renderer.setPixelRatio(1);
            renderer.setSize(width, height, false);
            renderer.outputEncoding = THREE.sRGBEncoding;
            document.body.appendChild(renderer.domElement);

            const textureLoader = new THREE.TextureLoader();
            const loadTexture = url => new Promise((resolve, reject) => {
                textureLoader.load(url, texture => {
                    texture.anisotropy = 4;
                    texture.encoding = THREE.sRGBEncoding;
                    resolve(texture);
                }, undefined, reject);
            });
            const [dayMap, nightMap, cloudMap] = await Promise.all([
                loadTexture('/textures/2k_earth_daymap.jpg'),
                loadTexture('/textures/2k_earth_nightmap.jpg'),
                loadTexture('/textures/2k_earth_clouds.jpg')
            ]);

            // Sparse, cool stars add depth without turning the scientific
            // Earth view into a colorful nebula illustration.
            let seed = 93271;
            const random = () => {
                seed = (seed * 1664525 + 1013904223) >>> 0;
                return seed / 4294967296;
            };
            const starPositions = [];
            for (let i = 0; i < 170; i += 1) {
                const x = -900 + random() * 1800;
                const y = -220 + random() * 440;
                if (x > 500 && random() < 0.72) continue;
                starPositions.push(x, y, -260);
            }
            const starGeometry = new THREE.BufferGeometry();
            starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
            scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({
                color: 0xb9d5f3, size: 1.35, sizeAttenuation: false, transparent: true, opacity: 0.78
            })));

            const earthVertex = `
                varying vec2 vUv;
                varying vec3 vNormal;
                void main() {
                    vUv = uv;
                    vNormal = normalize(mat3(modelMatrix) * normal);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `;
            const earthFragment = `
                uniform sampler2D dayMap;
                uniform sampler2D nightMap;
                uniform vec3 lightDir;
                varying vec2 vUv;
                varying vec3 vNormal;
                void main() {
                    vec3 normal = normalize(vNormal);
                    float diffuse = dot(normal, normalize(lightDir));
                    float dayMix = smoothstep(-0.16, 0.30, diffuse);
                    vec3 day = texture2D(dayMap, vUv).rgb;
                    vec3 night = texture2D(nightMap, vUv).rgb;
                    // Keep a little land and ocean detail in the blue-hour
                    // half while allowing the calibrated night map to carry
                    // the warm city lights.
                    vec3 color = day * (0.12 + 0.78 * max(diffuse, 0.0)) + night * 2.7 * (1.0 - dayMix);
                    float limb = pow(1.0 - max(normal.z, 0.0), 2.6);
                    color += vec3(0.008, 0.045, 0.10) * limb;
                    gl_FragColor = vec4(color, 1.0);
                }
            `;
            const earth = new THREE.Mesh(new THREE.SphereGeometry(650, 160, 96), new THREE.ShaderMaterial({
                uniforms: {
                    dayMap: { value: dayMap },
                    nightMap: { value: nightMap },
                    lightDir: { value: new THREE.Vector3(0.80, 0.35, -0.40).normalize() }
                },
                vertexShader: earthVertex,
                fragmentShader: earthFragment
            }));
            earth.position.set(680, -370, 0);
            earth.rotation.set(0.02, -0.72, -0.10);
            scene.add(earth);

            const cloudFragment = `
                uniform sampler2D cloudMap;
                uniform vec3 lightDir;
                varying vec2 vUv;
                varying vec3 vNormal;
                void main() {
                    vec3 normal = normalize(vNormal);
                    float diffuse = dot(normal, normalize(lightDir));
                    float density = dot(texture2D(cloudMap, vUv).rgb, vec3(0.299, 0.587, 0.114));
                    float alpha = smoothstep(0.34, 0.62, density) * (0.10 + 0.76 * smoothstep(-0.08, 0.35, diffuse));
                    if (alpha < 0.015) discard;
                    vec3 color = mix(vec3(0.16, 0.23, 0.32), vec3(0.93, 0.97, 1.0), smoothstep(-0.04, 0.30, diffuse));
                    gl_FragColor = vec4(color, alpha * 0.62);
                }
            `;
            const clouds = new THREE.Mesh(new THREE.SphereGeometry(655, 160, 96), new THREE.ShaderMaterial({
                uniforms: {
                    cloudMap: { value: cloudMap },
                    lightDir: { value: new THREE.Vector3(0.80, 0.35, -0.40).normalize() }
                },
                vertexShader: earthVertex,
                fragmentShader: cloudFragment,
                transparent: true,
                depthWrite: false,
                side: THREE.FrontSide
            }));
            clouds.position.copy(earth.position);
            clouds.rotation.copy(earth.rotation);
            scene.add(clouds);

            const atmosphereFragment = `
                varying vec3 vNormal;
                void main() {
                    vec3 normal = normalize(vNormal);
                    float rim = pow(1.0 - max(normal.z, 0.0), 3.1);
                    gl_FragColor = vec4(0.08, 0.38, 0.76, rim * 0.38);
                }
            `;
            const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(663, 160, 96), new THREE.ShaderMaterial({
                vertexShader: earthVertex,
                fragmentShader: atmosphereFragment,
                transparent: true,
                depthWrite: false,
                side: THREE.BackSide,
                blending: THREE.AdditiveBlending
            }));
            atmosphere.position.copy(earth.position);
            atmosphere.rotation.copy(earth.rotation);
            scene.add(atmosphere);

            renderer.render(scene, camera);
            const data = renderer.domElement.toDataURL('image/webp', 0.82);
            return { data, width, height };
        });
        const [, encoded] = result.data.split(',', 2);
        const buffer = Buffer.from(encoded, 'base64');
        if (result.width !== 1800 || result.height !== 440) throw new Error('Unexpected canvas dimensions');
        if (buffer.length >= 130000) throw new Error(`WebP is ${buffer.length} bytes, expected under 130 KB`);
        fs.writeFileSync(output, buffer);
        console.log(`Wrote ${path.relative(root, output)} (${result.width}×${result.height}, ${buffer.length} bytes)`);
    } finally {
        await browser.close();
        server.close();
    }
}

main().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
