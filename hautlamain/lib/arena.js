// The great arena of "The Snake": one world for everyone, run by one machine, up to a few hundred players. Knows nothing about sockets:
// a player is { send(text or bytes), close(), busy() }. Each browser steers its own snake, so nobody feels a delay; the arena checks
// the path, decides who hits whom and who eats what, and shows each player only what is around them.
import crypto from 'node:crypto';
import { RULES, createSnake, createGrid, createPilot, steer, lay, aim, feel, widthOf } from '../src/serpent-run.js';
import { CHUNK, NEW, GONE, FAST, ROBOT, packTick, unpackPath } from '../src/serpent-wire.js';

export const ARENA = { tick: 50, speed: 5, crowd: 20, full: 300, room: 520, least: 40, start: 6, safe: 2.5, sparse: 11, drop: 0.9, slack: 3.5, away: 4000, idle: 45e3, home: 25e3, beat: 8e3, rate: 45 };
const ABC = 'ABCDEFGHJKMNPQRSTVWXYZ', ROBOTS = ['Zigzag', 'Boa', 'Lasso', 'Kobra', 'Spago', 'Wiggle', 'Python', 'Tango', 'Vermicelle', 'Slinky', 'Mamba', 'Loopy', 'Nouille', 'Ondine', 'Ruban', 'Pixel', 'Bobine', 'Turbo', 'Chenille', 'Moka', 'Tortillon', 'Ziggy'];
const dist = (x, y) => Math.sqrt(x * x + y * y), ck = (i, j) => (i + 100) * 256 + j + 100;

export function createArena({ random = Math.random, now = () => performance.now(), code = [...crypto.randomBytes(4)].map((b) => ABC[b % ABC.length]).join('') } = {}) {
  const A = { code, R: ARENA.least, snakes: new Map(), players: new Set(), grid: createGrid(), chunks: new Map(), fruits: 0, t: 0, ticks: 0, work: 0 }; let last = now(), nextId = 1, nextFruit = 1, robots = 0;
  const noise = () => random() * 2 - 1, freeId = () => { do nextId = (nextId % 65000) + 1; while (A.snakes.has(nextId)); return nextId; };

  // ---- Fruits, sorted by squares of 8 units
  const chunk = (x, y) => { const k = ck(Math.floor(x / CHUNK), Math.floor(y / CHUNK)); let c = A.chunks.get(k); if (!c) A.chunks.set(k, (c = { fruits: new Map(), seen: new Set() })); return c; };
  function put(x, y, v) { const c = chunk(x, y), f = { id: nextFruit, x, y, v, c }; nextFruit = (nextFruit % 4e9) + 1; c.fruits.set(f.id, f); A.fruits++; for (const p of c.seen) p.news.push(f); }
  function take(f, by) { if (!f.c.fruits.delete(f.id)) return; A.fruits--; for (const p of f.c.seen) p.gone.push([f.id, by]); }
  function anywhere(m = 3) { for (;;) { const x = noise() * (A.R - m), y = noise() * (A.R - m); if (dist(x, y) < A.R - m) return [x, y]; } }
  const around = (x, y, r, f) => { for (let i = Math.floor((x - r) / CHUNK); i <= Math.floor((x + r) / CHUNK); i++) for (let j = Math.floor((y - r) / CHUNK); j <= Math.floor((y + r) / CHUNK); j++) { const c = A.chunks.get(ck(i, j)); if (c) for (const q of c.fruits.values()) f(q); } };

  // ---- Snakes
  function spawn(o) {
    let best = null, free = -1; for (let i = 0; i < 40; i++) { const [x, y] = anywhere(10); let d = 14; A.grid.around(x, y, 9, (p) => { d = Math.min(d, dist(p.x - x, p.y - y)); }); for (const S of A.snakes.values()) d = Math.min(d, dist(S.x - x, S.y - y)); if (d > free) { free = d; best = [x, y]; } if (d >= 12) break; }
    const [x, y] = best, l = dist(x, y) || 1, S = createSnake({ id: freeId(), x, y, hx: -x / l, hy: -y / l, len: ARENA.start, ...o }); S.speed = ARENA.speed; S.near = 0; S.boost = -1e9; S.budget = ARENA.slack; S.heard = A.t; S.born = A.t; S.kills = 0;
    const { X, Y, D } = S; for (let i = 1; i <= D.length; i++) { S.X = X.slice(0, i); S.Y = Y.slice(0, i); S.D = D.slice(0, i); A.grid.add(S); } S.X = X; S.Y = Y; S.D = D; S.laid = 0; A.snakes.set(S.id, S); return S;
  }
  const total = (S) => S.len + S.more;
  function die(S, why, by) {
    if (!S.alive) return; S.alive = false; A.snakes.delete(S.id); const step = ARENA.drop, whole = total(S), from = Math.max(S.from, 0), w = widthOf(S.len); let d = -1e9, left = Math.floor(whole / step); // the body turns into fruits, for whoever comes first
    for (let i = from; i < S.D.length && left > 0; i++) if (S.D[i] >= S.s - S.len && S.D[i] - d >= step) { d = S.D[i]; const x = S.X[i] + noise() * w, y = S.Y[i] + noise() * w; if (dist(x, y) < A.R - 0.5) { put(x, y, whole > 60 ? 4 : 3); left--; } }
    if (by && by !== S) by.kills++; const p = S.player; if (p) { p.S = null; p.link.send(JSON.stringify({ t: 'dead', why, by: by ? { id: by.id, name: by.name, robot: !!by.robot } : null, len: Math.round(whole * 10) / 10, kills: S.kills, time: Math.round(A.t - S.born), best: S.top })); }
  }
  /** One more point of path: what does the head meet there? */
  function meet(S) {
    if (dist(S.x, S.y) > A.R - widthOf(S.len) * 0.6) return die(S, 'wall', null); const f = feel(S, A.grid, false); S.near = f.near; if (f.near > 0.2) S.boost = A.t; if (f.hit && A.t - S.born > ARENA.safe) return die(S, 'body', f.hit.S);
    const reach = widthOf(S.len) + RULES.magnet; around(S.x, S.y, reach, (q) => { if (dist(q.x - S.x, q.y - S.y) < reach) { take(q, S.id); S.more += 0.16 * q.v; } });
  }
  /** The path a browser sends. Faster than the rules allow: the snake is put back where it was. */
  function feed(p, points) {
    const S = p.S; if (!S) return; S.heard = A.t; let ok = true;
    for (const [x, y] of points) { const d = dist(x - S.x, y - S.y); if (d < 1e-4) continue; if (d > 1.2 || d > S.budget) { ok = false; break; } S.budget -= d; S.hx = (x - S.x) / d; S.hy = (y - S.y) / d; S.x = x; S.y = y; S.s += d; const g = Math.min(S.more, d * 0.8); S.more -= g; S.len += g; if (lay(S)) A.grid.add(S); meet(S); if (!S.alive) return; }
    if (!ok) p.link.send(JSON.stringify({ t: 'snap', x: S.x, y: S.y, hx: S.hx, hy: S.hy }));
  }

  // ---- Robots keep the place alive while there are few players. They leave as people come in.
  const view = { goal: (S) => { let g = null, b = 1e9; around(S.x, S.y, 7, (q) => { const d = dist(q.x - S.x, q.y - S.y) / q.v; if (d < b) { b = d; g = q; } }); return g || { x: 0, y: 0 }; }, blocked: (S, x, y, m) => { if (dist(x, y) > A.R - m - 0.4) return true; let hit = false; A.grid.around(x, y, m + RULES.wide, (q) => { if (!hit && q.S !== S && dist(q.x - x, q.y - y) < m + widthOf(q.S.len) * 0.9) hit = true; }); return hit; } };
  function robotsStep(dt) {
    const want = Math.max(0, ARENA.crowd - [...A.players].filter((p) => p.S).length), list = [...A.snakes.values()].filter((S) => S.robot);
    if (list.length < want) { const used = new Set(list.map((S) => S.name)); let name; do name = ROBOTS[robots++ % ROBOTS.length]; while (used.has(name)); const S = spawn({ name, skin: Math.floor(random() * 12), len: ARENA.start + random() * random() * 26 }); S.robot = createPilot({ skill: 0.35 + 0.5 * random(), noise }); }
    else if (list.length > want) { const S = list.sort((a, b) => a.len - b.len)[0]; if (![...A.players].some((p) => p.known.has(S.id))) die(S, 'left', null); } // out of sight only
    for (const S of list) if (S.alive) for (let k = 0; k < 2 && S.alive; k++) { const m = S.robot(S, view, dt / 2); aim(S, m.x, m.y); S.fast = Math.max(0, Math.min(1, S.fast + (S.near > 0.25 ? dt * 2.5 : -dt * 0.8))) * 0.9; if (steer(S, dt / 2)) A.grid.add(S); meet(S); }
  }

  // ---- What each player sees
  function box(S) { if (A.ticks % 8 === S.id % 8 || !S.box) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = S.from; i < S.D.length; i += 4) { const x = S.X[i], y = S.Y[i]; if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } S.box = [a, b, c, d]; } const B = S.box; B[0] = Math.min(B[0], S.x); B[1] = Math.max(B[1], S.x); B[2] = Math.min(B[2], S.y); B[3] = Math.max(B[3], S.y); return B; }
  function look(p, ranks) {
    if (p.link.busy()) return; const S = p.S, c = S || p.eye; if (S) { p.eye.x = S.x; p.eye.y = S.y; } const zoom = 1 + Math.min(0.9, (S ? S.len : p.eye.len) / 160), hw = p.vw * zoom + 2.5, hh = p.vh * zoom + 2.5, snakes = [], seen = new Set();
    for (const o of A.snakes.values()) {
      if (o === S) continue; const B = o.box; if (B[1] < c.x - hw || B[0] > c.x + hw || B[3] < c.y - hh || B[2] > c.y + hh) continue; seen.add(o.id); const was = p.known.get(o.id), flags = (o.fast > 0.3 || A.t - o.boost < 0.4 ? FAST : 0) | (o.robot ? ROBOT : 0), pts = []; let d = was;
      if (was === undefined) { for (let i = o.from; i < o.D.length - 1; i += 2) if (o.D[i] >= o.s - o.len - 0.5) pts.push([o.X[i], o.Y[i]]); pts.push([o.X.at(-1), o.Y.at(-1)]); d = o.D.at(-1); snakes.push({ id: o.id, flags: flags | NEW, name: o.name, skin: o.skin, len: o.len, points: pts }); }
      else { let i = o.D.length; while (i > o.from && o.D[i - 1] > was) i--; for (; i < o.D.length; i++) { pts.push([o.X[i], o.Y[i]]); d = o.D[i]; } if (pts.length) snakes.push({ id: o.id, flags, len: o.len, points: pts }); } p.known.set(o.id, d);
    }
    for (const id of p.known.keys()) if (!seen.has(id)) { p.known.delete(id); snakes.push({ id, flags: GONE }); }
    const v = [Math.floor((c.x - hw) / CHUNK), Math.floor((c.x + hw) / CHUNK), Math.floor((c.y - hh) / CHUNK), Math.floor((c.y + hh) / CHUNK)], fruits = p.news.filter((f) => f.c.fruits.has(f.id)), gone = p.gone; p.news = []; p.gone = [];
    if (v.join() !== p.at) { p.at = v.join(); const keep = new Set(); for (let i = v[0]; i <= v[1]; i++) for (let j = v[2]; j <= v[3]; j++) { const h = chunk(i * CHUNK + 1, j * CHUNK + 1); keep.add(h); if (!p.chunks.has(h)) { h.seen.add(p); fruits.push(...h.fruits.values()); } } for (const h of p.chunks) if (!keep.has(h)) h.seen.delete(p); p.chunks = keep; }
    p.link.send(packTick({ R: A.R, len: S ? total(S) : 0, rank: S ? ranks.get(S.id) : 0, total: A.snakes.size, view: v, snakes, fruits, gone }));
  }

  /** One step of the arena, twenty times a second. */
  A.step = (dt) => {
    const t0 = performance.now(); A.t += dt; A.ticks++; const n = Math.max(ARENA.crowd, A.snakes.size), goal = Math.max(ARENA.least, Math.sqrt((n * ARENA.room) / Math.PI)); A.R += Math.max(-0.15 * dt, Math.min(Math.max(1.5, (goal - A.R) * 0.6) * dt, goal - A.R));
    const want = Math.floor((Math.PI * A.R * A.R) / ARENA.sparse); for (let i = Math.min(want - A.fruits, A.ticks < 2 ? 1e5 : 40); i > 0; i--) { const [x, y] = anywhere(1.5); put(x, y, random() < 0.08 ? 3 : 1 + (random() < 0.3)); }
    for (const S of A.snakes.values()) { S.budget = Math.min(ARENA.slack, S.budget + dt * ARENA.speed * (A.t - S.boost < 1.6 ? RULES.dash : 1) * 1.12); S.top = Math.max(S.top || 0, total(S)); }
    for (const p of A.players) if (p.S && A.t - p.S.heard > (p.gone_ ? ARENA.away / 1000 : 12)) { die(p.S, 'away', null); if (p.gone_) forget(p); }
    robotsStep(dt); if (A.ticks % 200 === 0) { A.grid.sweep(); for (const [k, c] of A.chunks) if (!c.fruits.size && !c.seen.size) A.chunks.delete(k); }
    for (const S of A.snakes.values()) box(S); const order = [...A.snakes.values()].sort((a, b) => total(b) - total(a)), ranks = new Map(order.map((S, i) => [S.id, i + 1]));
    if (A.ticks % 20 === 0) { const m = JSON.stringify({ t: 'top', people: A.people(), rows: order.slice(0, 10).map((S) => [S.id, S.name, Math.round(total(S)), Math.round((S.x / A.R) * 100), Math.round((S.y / A.R) * 100), S.robot ? 1 : 0]) }); for (const p of A.players) if (!p.gone_) p.link.send(m); }
    for (const p of A.players) if (!p.gone_) look(p, ranks); A.work += (performance.now() - t0 - A.work) * 0.05;
  };
  A.advance = () => { const t = now(); const dt = Math.min(0.25, (t - last) / 1000); last = t; A.step(dt); };
  A.people = () => { let n = 0; for (const p of A.players) if (!p.gone_) n++; return n; };
  A.full = () => A.people() >= ARENA.full || A.work > 32;

  // ---- Coming and going
  const forget = (p) => { for (const c of p.chunks) c.seen.delete(p); A.players.delete(p); };
  A.enter = (link, { name = '', vw = 14, vh = 8, len } = {}) => {
    if (!A.players.size) last = now(); const size = (v, a, b) => Math.max(a, Math.min(b, +v || a)), p = { link, name, key: crypto.randomBytes(9).toString('base64url'), vw: size(vw, 5, 20), vh: size(vh, 5, 20), known: new Map(), chunks: new Set(), news: [], gone: [], at: '', eye: { x: 0, y: 0, len: 0 }, S: null, gone_: false }; A.players.add(p); if (!A.ticks) A.step(0.001); A.begin(p, len); return p;
  };
  return Object.assign(A, { spawn, die, feed, put, total, forget, begin(p, len) { if (p.S) return; p.S = spawn({ name: p.name, skin: Math.floor(random() * 12), len: Math.max(ARENA.start, Math.min(400, +len || 0)) }); p.S.player = p; p.known.clear(); hello(p); }, hello });
  function hello(p) { const S = p.S; p.known.clear(); for (const c of p.chunks) c.seen.delete(p); p.chunks = new Set(); p.at = ''; p.news = []; p.gone = []; p.link.send(JSON.stringify({ t: 'you', code: A.code, key: p.key, name: p.name, alive: !!S, ...(S ? { id: S.id, x: S.x, y: S.y, hx: S.hx, hy: S.hy, len: total(S), skin: S.skin } : {}), R: A.R, people: A.people() })); }
}
