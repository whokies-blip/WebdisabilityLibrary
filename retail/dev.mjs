// Local server: node retail/dev.mjs [port]. Same routes as vercel.json.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import v1 from './api/v1.js'; import session from './api/session.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'), TYPE = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', woff2: 'font/woff2', vtt: 'text/vtt' };
http.createServer(async (req, res) => {
  if (req.url.startsWith('/_vercel/')) return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(''); // the visit counter only exists online
  const u = new URL(req.url, 'http://x'), api = u.pathname === '/api/session' ? session : /^\/api\/v1(\/|$)/.test(u.pathname) ? v1 : null;
  if (api) { let b = ''; for await (const c of req) b += c; req.query = { ...Object.fromEntries(u.searchParams), path: u.pathname.slice(8) }; req.body = b || undefined; res.status = (s) => { res.statusCode = s; return res; }; res.json = (o) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); }; res.send = (s) => res.end(s); return api(req, res); }
  let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (!f.startsWith(ROOT)) return res.writeHead(403).end(); if (u.pathname.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404, { 'Content-Type': TYPE.html }); return res.end(fs.existsSync(ROOT + '/404.html') ? fs.readFileSync(ROOT + '/404.html') : '404'); }
  const size = fs.statSync(f).size, r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || ''), h = { 'Content-Type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  if (r) { const a = +r[1] || 0, b = r[2] ? Math.min(+r[2], size - 1) : size - 1; res.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
  res.writeHead(200, { ...h, 'Content-Length': size }); fs.createReadStream(f).pipe(res);
}).listen(+process.argv[2] || 8090);
