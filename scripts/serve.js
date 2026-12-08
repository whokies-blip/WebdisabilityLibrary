// Tiny static server for the demo (camera access requires https or localhost).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] || '.');
const port = Number(process.env.PORT) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.wasm': 'application/wasm', '.task': 'application/octet-stream', '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  // Vercel Web Analytics only exists once deployed: serve an empty script locally.
  if (req.url.startsWith('/_vercel/insights/')) {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' }).end('');
    return;
  }
  // Demo API (same handlers as the Vercel functions in api/).
  const api = req.url.match(/^\/api\/captcha\/(challenge|verify|visit)(?:\?|$)/);
  if (api) {
    const { default: handler } = await import(`../api/captcha/${api[1]}.js`);
    return handler(req, res);
  }
  try {
    let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
    let file = join(root, path);
    if (!file.startsWith(root)) throw Object.assign(new Error('forbidden'), { code: 'EACCES' });
    if ((await stat(file)).isDirectory()) {
      if (!req.url.split('?')[0].endsWith('/')) {
        res.writeHead(301, { Location: req.url.split('?')[0] + '/' }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch (err) {
    res.writeHead(err.code === 'EACCES' ? 403 : 404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}).listen(port, () => console.log(`GazeAccess demo: http://localhost:${port}/demo/`));
