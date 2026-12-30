// Test only, never online: plays in the arena through the browser's own network code, from the host's side.
import { WebSocket } from 'ws';
import { createNet } from '../src/serpent-net.js';
import { createPilot } from '../src/serpent-run.js';
export async function GET(req) {
  if (process.env.VERCEL_ENV === 'production') return new Response('', { status: 404 });
  const q = new URL(req.url, 'http://x').searchParams, n = Math.min(300, +q.get('n') || 5), T = Math.min(45, +q.get('s') || 10), every = +q.get('every') || 0, base = `https://${process.env.VERCEL_URL}`, cookie = req.headers.get('cookie') || '', ev = {}, errs = {}, joins = [], P = [], t0 = performance.now(); let gap = 0, last = t0, deaths = 0, lateJoin = 0;
  const socket = (u) => { const w = new WebSocket(u, { origin: base, headers: { cookie }, handshakeTimeout: 15000 }); w.on('error', (e) => { const k = String(e.message).slice(0, 80); errs[k] = (errs[k] || 0) + 1; }); return w; };
  const add = () => { const o = { at: performance.now(), pilot: createPilot({ skill: 0.7, noise: () => Math.random() * 2 - 1 }) }; o.N = createNet({ url: base.replace('http', 'ws') + '/api/arena', socket, onEvent: (k, d) => { ev[k] = (ev[k] || 0) + 1; if (k === 'in' && !o.in) { o.in = true; joins.push(performance.now() - o.at); } if (k === 'dead') setTimeout(() => o.N.join(), 1500); } }); o.N.join(); P.push(o); };
  const W = (N) => ({ goal: (S) => { let g = null, b = 1e9; for (const f of N.fruits.values()) { const d = Math.hypot(f.x - S.x, f.y - S.y) / f.v; if (d < b) { b = d; g = f; } } return g || { x: 0, y: 0 }; }, blocked: (S, x, y, m) => { if (Math.hypot(x, y) > N.R - m - 0.4) return true; for (const o of N.others.values()) for (let i = o.from; i < o.D.length; i += 3) if (o.D[i] > o.s - o.len && Math.hypot(o.X[i] - x, o.Y[i] - y) < m + 0.35) return true; return false; } });
  const iv = setInterval(() => { const t = performance.now(), dt = Math.min(0.2, (t - last) / 1000); gap = Math.max(gap, t - last); last = t; for (const o of P) o.N.step(dt, o.N.me ? o.pilot(o.N.me, W(o.N), dt) : null); }, 25);
  for (let i = 0; i < n; i++) { add(); if (every) await new Promise((r) => setTimeout(r, every)); else if (i % 20 === 19) await new Promise((r) => setTimeout(r, 150)); }
  await new Promise((r) => setTimeout(r, T * 1000)); if (q.get('cut')) { P.forEach((o) => o.N.cut()); await new Promise((r) => setTimeout(r, 4000)); } clearInterval(iv); joins.sort((a, b) => a - b); const count = (f) => { const c = {}; for (const o of P) { const k = f(o.N); c[k] = (c[k] || 0) + 1; } return c; }, sum = (f) => P.reduce((a, o) => a + f(o.N), 0), secs = (performance.now() - t0) / 1000, A = P[0].N;
  const out = { n, states: count((N) => N.state), arenas: count((N) => N.arena), people: A.people, total: A.total, R: A.R, joined: joins.length, join: [joins[0], joins[joins.length >> 1], joins.at(-1)].map(Math.round), knocks: sum((N) => N.stats.knocks), snaps: sum((N) => N.stats.snaps), ev, errs, kBin: +(sum((N) => N.stats.in) / n / secs / 1000).toFixed(1), clientGap: Math.round(gap), region: process.env.VERCEL_REGION };
  P.forEach((o) => o.N.leave()); return Response.json(out);
}
