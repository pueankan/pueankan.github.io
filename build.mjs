import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import * as es from 'esbuild';
const OUT = process.argv[2] || 'dist', hash = b => crypto.createHash('sha256').update(b).digest('hex').slice(0, 10);
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const V = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }).slice(2, 16);
const js = async (entry, format, banner) => (await es.build({ entryPoints: [entry], bundle: true, minify: true, format, charset: 'utf8', write: false, target: ['safari15', 'chrome100'], loader: { '.woff2': 'binary' }, banner: banner ? { js: banner } : {}, logLevel: 'error' })).outputFiles[0].contents;
const put = (n, ext, buf) => { const f = `${n}.${hash(buf)}.${ext}`; fs.writeFileSync(path.join(OUT, f), buf); return '/' + f; };
const bill = put('bill', 'js', await js('src/billimg.js', 'esm'));
const app = put('app', 'js', await js('src/app.js', 'iife', `window.__CFG={v:"${V}",bill:"${bill}"};`));
const ur = { thai: 'U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC', latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215' };
const face = (pkg, fam, w) => ['thai', 'latin'].map(s => `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${ur[s]}}`).join('');
const css = [400, 500, 600].map(w => face('ibm-plex-sans-thai', 'IBM Plex Sans Thai', w)).join('') + face('bai-jamjuree', 'Bai Jamjuree', 700) + (await es.transform(fs.readFileSync('src/style.css', 'utf8'), { loader: 'css', minify: true, charset: 'utf8' })).code;
const style = put('app', 'css', Buffer.from(css));
fs.copyFileSync('site/icon.svg', path.join(OUT, 'icon.svg'));
['icon-180.png', 'icon-512.png'].forEach(f => fs.copyFileSync('site/' + f, path.join(OUT, f)));
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({ id: '/', name: 'ห้องเช่า', short_name: 'ห้องเช่า', lang: 'th', start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff', icons: [{ src: '/icon-180.png', sizes: '180x180', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }] }));
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>ห้องเช่า</title><meta name="description" content="จดมิเตอร์ ส่งบิล รับเงินห้องเช่า"><meta name="robots" content="noindex"><meta name="format-detection" content="telephone=no"><meta name="theme-color" content="#ffffff"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="ห้องเช่า"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="stylesheet" href="${style}"></head><body><div id="root"><div class="boot"><p>กำลังเปิด</p></div></div><script src="${app}"></script></body></html>`);
const shell = ['/', style, app, bill, '/icon.svg', '/icon-180.png', '/manifest.webmanifest'];
fs.writeFileSync(path.join(OUT, 'sw.js'), `const V='hc-${hash(shell.join())}',S=${JSON.stringify(shell)};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.all(S.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
if(e.request.mode==='navigate'){e.respondWith(new Promise(r=>{let d=0;const f=x=>{if(!d&&x){d=1;r(x)}};const t=setTimeout(()=>caches.match('/').then(f),3500);fetch(e.request).then(x=>{clearTimeout(t);if(x.ok){f(x)}else caches.match('/').then(c=>f(c||x))}).catch(()=>caches.match('/').then(c=>f(c||Response.error())))}));return}
e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request)))});
`);
// หลังบ้าน
fs.mkdirSync('gas/out', { recursive: true });
const g = (await es.build({ entryPoints: ['src/server.js'], bundle: true, format: 'iife', globalName: 'HC', charset: 'utf8', write: false, target: 'es2019' })).outputFiles[0].text;
fs.writeFileSync('gas/out/Code.gs', `/** @OnlyCurrentDoc */\n// เว็บห้องเช่า หลังบ้าน เวอร์ชัน ${V} สร้างจากโค้ดต้นฉบับ ห้ามแก้ตรงนี้\n${g}\nfunction doPost(e) { return HC.doPost(e); }\nfunction doGet() { return HC.doGet(); }\nfunction setup() { return HC.setup(); }\n`);
console.log(V, fs.readdirSync(OUT).map(f => f + ' ' + (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + 'k').join(' | '), 'gas', (fs.statSync('gas/out/Code.gs').size / 1024).toFixed(0) + 'k');
