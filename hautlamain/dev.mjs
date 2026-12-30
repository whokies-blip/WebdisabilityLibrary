// Local site: node dev.mjs [port] [folder for the scores]. Same routes and headers as online; scores in memory unless a folder is given.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createHandler } from './lib/http.js'; import { memoryStore } from './lib/store.js';
import { WebSocketServer } from 'ws'; import { createHost, serveArena } from './lib/arena-host.js'; import { createService } from './lib/service.js';
const DIR = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(DIR, 'public'), store = memoryStore(process.argv[3]), service = createService({ store }), api = createHandler(() => store), CONF = JSON.parse(fs.readFileSync(path.join(DIR, 'vercel.json'), 'utf8')), HEADERS = Object.fromEntries(CONF.headers[0].headers.map((h) => [h.key, h.value]));
const TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', wasm: 'application/wasm', svg: 'image/svg+xml', woff2: 'font/woff2', jpg: 'image/jpeg', png: 'image/png', xml: 'application/xml', txt: 'text/plain', webmanifest: 'application/manifest+json', mp4: 'video/mp4' };
const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/_vercel/')) return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(''); // the visit counter only exists online
  const u = new URL(req.url, 'http://localhost');
  const to = CONF.redirects.find((r) => r.source === u.pathname && r.has.every((h) => u.searchParams.has(h.key))); if (to) return res.writeHead(307, { Location: to.destination + u.search }).end();
  if (u.pathname.startsWith('/api')) { const b = []; for await (const c of req) b.push(c); const r = await api(new Request(u, { method: req.method, headers: req.headers, body: b.length ? Buffer.concat(b) : undefined })); res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text()); }
  let f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname))); if (!f.startsWith(ROOT)) return res.writeHead(403).end();
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); else if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  const ok = fs.existsSync(f); if (!ok) f = path.join(ROOT, '404.html'); res.writeHead(ok ? 200 : 404, { ...HEADERS, 'Content-Type': TYPE[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(+process.argv[2] || 8091);
serveArena(new WebSocketServer({ server, path: '/api/arena', maxPayload: 4096 }), createHost({ store, nameOf: async (code) => (await service.login({ code })).name, secret: () => service.sign('arena') }));
