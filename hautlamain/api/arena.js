// Measuring only: how many live connections one machine holds, and how regular its clock is.
import http from 'node:http'; import crypto from 'node:crypto'; import { WebSocketServer } from 'ws';
const here = crypto.randomBytes(3).toString('hex'), server = http.createServer((_, res) => { res.writeHead(426, { 'Content-Type': 'text/plain' }).end('web socket only'); }), wss = new WebSocketServer({ server, maxPayload: 4096 }), load = Buffer.alloc(300, 1);
let last = performance.now(), worst = 0, busy = 0, ticks = 0, cpu = process.cpuUsage();
wss.on('connection', (ws) => { ws.send(JSON.stringify({ here, n: wss.clients.size })); ws.on('error', () => {}); ws.on('message', (d) => { if (d.length === 1) { const c = process.cpuUsage(cpu); ws.send(JSON.stringify({ here, n: wss.clients.size, worst: Math.round(worst), ticks, cpu: Math.round((c.user + c.system) / 1000), mem: Math.round(process.memoryUsage().rss / 1e6) })); worst = 0; ticks = 0; cpu = process.cpuUsage(); } }); });
setInterval(() => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; ticks++; for (const c of wss.clients) if (c.readyState === 1 && c.bufferedAmount < 1e5) c.send(load); }, 50);
export default server;
