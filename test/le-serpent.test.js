import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { createArena, ARENA } from '../hautlamain/lib/arena.js';
import { createHost } from '../hautlamain/lib/arena-host.js';
import { createNet } from '../hautlamain/src/serpent-net.js';
import { NEW, GONE, packPath, unpackPath, packTick, unpackTick } from '../hautlamain/src/serpent-wire.js';
import { createRun, createRecordedRun, createPilot, replay, looksHuman, packMove, unpackMove, RULES, KINDS } from '../hautlamain/src/serpent-run.js';

const T0 = Date.UTC(2026, 11, 30, 9), noise = (s) => () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** A player with slow reflexes. */
function play(seed, { skill = 0.7, lag = 5, dt = () => 1 / 60 } = {}) { const S = createRecordedRun({ seed }), P = createPilot({ skill, noise: noise(seed) }), q = []; for (let i = 0; i < 60 * 600 && !S.over; i++) { const d = dt(); q.push(P(S.snakes[0], S, d)); S.advance(d, q.length > lag ? q.shift() : null); } return S; }
function run(seed = 5, players = 1) { const ev = [], W = createRun({ seed, players, onEvent: (k, d) => ev.push([k, d]) }); return { W, S: W.snakes[0], ev, kinds: () => ev.map((e) => e[0]), step(secs, m = null) { for (let i = 0; i < secs * 60; i++) W.step(1 / 60, [m]); } }; }
/** Puts a fruit right in front of the snake. */
const feed = (W, S, kind = KINDS.fruit) => { const f = { id: 9999 + W.eaten + Math.floor(W.t * 60), x: S.x + S.hx * 0.4, y: S.y + S.hy * 0.4, kind, t: 9, life: 1e9 }; W.fruits.push(f); return f; };

// ---- Alone
test('a run played again gives the same score, whatever the rhythm of the pictures', () => {
  for (let k = 0; k < 14; k++) { const r = noise(k + 9), S = play(700 + k, { skill: 0.3 + (k % 7) / 10, dt: () => 0.02 + 0.014 * r() }), R = replay(700 + k, S.moves()); assert.ok(S.over); assert.deepEqual([R.score, R.dist, R.t, R.over, R.why, R.eaten], [S.score, S.dist, S.t, true, S.why, S.eaten]); }
});
test('everyone gets the same fruit from the same seed', () => { const at = (s) => createRun({ seed: s }).fruits.map((f) => [f.x, f.y]); assert.deepEqual(at(20261230), at(20261230)); assert.notDeepEqual(at(20261230), at(20261231)); });
test('a direction survives the trip; no direction means straight ahead', () => { for (const [x, y] of [[1, 0], [-0.6, 0.8], [0, -1]]) { const u = unpackMove(packMove({ x: x * 3, y: y * 3 })); assert.ok(Math.abs(u.x / 100 - x) < 0.006 && Math.abs(u.y / 100 - y) < 0.006); } assert.deepEqual(packMove(null), [0, 0]); assert.deepEqual(unpackMove([0, 0]), { x: 0, y: 0 }); });
test('the snake turns towards the finger, never on the spot, and goes straight when the finger is still', () => { const { S, step } = run(); const y0 = S.y; step(0.5); assert.equal(S.y, y0); step(0.1, { x: -1, y: 0.01 }); assert.ok(S.hx > 0, 'no half turn at once'); step(0.8, { x: -1, y: 0.01 }); assert.ok(S.hx < -0.99); });
test('fruit makes it longer little by little, and the tail never goes back', () => { const { W, S, step, kinds } = run(); const len = S.len; let tail = S.s - S.len; feed(W, S); step(0.05); assert.ok(kinds().includes('eat')); assert.ok(S.len < len + 0.3, 'not all at once'); for (let i = 0; i < 90; i++) { W.step(1 / 60, [null]); assert.ok(S.s - S.len >= tail - 1e-9); tail = S.s - S.len; } assert.ok(Math.abs(S.len - len - RULES.grow) < 1e-6); });
test('fruit in a row multiplies the points, a pause loses the row, a golden apple is worth four', () => {
  const { W, S, step } = run(); const pts = []; for (let i = 0; i < 4; i++) { const b = W.score; feed(W, S); W.step(1 / 60, [null]); pts.push(W.score - b); } assert.equal(W.combo, 4); assert.ok(pts[3] >= pts[0] * 2); W.fruits.length = 0; S.x = 0; S.y = 0; for (let i = 0; i < 270; i++) { W.fruits.length = 0; const l = Math.hypot(S.x, S.y) || 1; W.step(1 / 60, [{ x: -S.y / l - S.x / 3, y: S.x / l - S.y / 3 }]); if (S.stun > 0) S.stun = 0; } assert.equal(W.combo, 0);
  const A = run(), B = run(); feed(A.W, A.S); feed(B.W, B.S, KINDS.gold); A.step(0.02); B.step(0.02); assert.equal(B.W.score, A.W.score * 4);
});
test('scissors cut a third of what has grown', () => { const { W, S, step, ev } = run(); S.len = 25; feed(W, S, KINDS.scissors); step(0.02); assert.ok(Math.abs(S.len - 18) < 0.2, `${S.len}`); assert.equal(ev.find((e) => e[0] === 'cut')[1].lose > 6, true); });
test('the wall costs a life, once; three times and it is over, with everything the page needs', () => {
  const { W, S, step, ev } = run(); W.fruits.length = 0; step(4, { x: 1, y: 0 }); assert.equal(W.lives, 2); assert.equal(ev.filter((e) => e[0] === 'crash').length, 1); assert.ok(Math.abs(S.x) < RULES.X); step(20, { x: 1, y: 0 }); assert.equal(W.lives, 0); assert.ok(W.over); const o = ev.at(-1); assert.equal(o[0], 'over'); assert.equal(o[1].S, S); assert.equal(o[1].why, W.why);
});
test('biting its own tail costs a life and the end of the tail falls off', () => { const { W, S, ev } = run(); S.len = 5; S.more = 14; for (let i = 0; i < 60 * 12 && !ev.some((e) => e[0] === 'crash'); i++) { W.fruits.length = 0; const t = W.t; W.step(1 / 60, [t < 2 ? { x: 1, y: 0 } : { x: -S.hy, y: S.hx }]); } const c = ev.find((e) => e[0] === 'crash')[1]; assert.equal(c.why, 'self'); assert.ok(c.lost > 1); });
test('new places come every seven fruits, with rocks that never land on the head', () => { for (let k = 1; k < 8; k++) { const { W, S, ev } = run(k); for (let i = 0; i < 400 && W.eaten < 28; i++) { W.lives = 3; S.stun = 0; S.safe = 9; feed(W, S); W.step(1 / 60, [{ x: -S.y - S.x + 0.01, y: S.x - S.y }]); } assert.equal(W.level, 4); assert.ok(W.rocks.length >= 4); assert.equal(ev.filter((e) => e[0] === 'level').length, 4); for (const r of W.rocks) assert.ok(Math.abs(r.x) < RULES.X && Math.abs(r.y) < RULES.Y); } });
test('several at once: the head that touches a body is out, its own tail is harmless', () => { const { W, ev } = run(3, 2), [A, B] = W.snakes; W.fruits.length = 0; for (let i = 0; i < 60 * 9 && !W.over; i++) { W.fruits.length = 0; W.step(1 / 60, [{ x: -A.y - A.x, y: A.x - A.y }, { x: A.x - B.x, y: A.y - B.y }]); } assert.ok(W.over); assert.equal(ev.filter((e) => e[0] === 'round').length, 1); });

// ---- What travels
test('the arena and the browser understand each other', () => {
  const path = [[1.24, -3.5], [120.02, -88.88]]; assert.deepEqual(unpackPath(packPath(path)), path); for (const bad of [[], [2], [2, 0, 0], [1, 0, 0, 0, 0], [2, 0, 0, 0, 0, 0]]) assert.equal(unpackPath(Uint8Array.from(bad)), null);
  const o = { R: 61.5, len: 12.3, rank: 3, total: 40, view: [-3, 2, -1, 4], snakes: [{ id: 7, flags: NEW, name: 'Zoé 🐍', skin: 4, len: 8.5, points: [[1, 2], [1.2, 2]] }, { id: 8, flags: 0, len: 9, points: [[5, 5]] }, { id: 9, flags: GONE }], fruits: [{ id: 70000, x: 3.5, y: -2, v: 3 }], gone: [[12, 7]] }, r = unpackTick(packTick(o));
  assert.deepEqual([r.R, r.len, r.rank, r.total, r.view, r.gone], [o.R, o.len, o.rank, o.total, o.view, o.gone]); assert.equal(r.snakes[0].name, 'Zoé 🐍'); assert.deepEqual(r.snakes[0].points, o.snakes[0].points); assert.equal(r.snakes[2].flags, GONE); assert.deepEqual(r.fruits, o.fruits);
});

// ---- The arena
const link = () => { const l = { got: [], send: (m) => l.got.push(m), close() { l.closed = true; }, busy: () => false, say: (t) => l.got.filter((m) => typeof m === 'string').map((m) => JSON.parse(m)).filter((m) => m.t === t) }; return l; };
const arena = () => createArena({ random: ((r) => () => (r() + 1) / 2)(noise(77)), now: () => 0 });
test('few people: robots keep them company, and say they are robots; they leave as people come in', () => {
  const A = arena(), l = link(); A.enter(l, { name: 'Zoé' }); for (let i = 0; i < 60; i++) A.step(0.05); assert.equal(A.snakes.size, ARENA.crowd); const rows = l.say('top').at(-1).rows; assert.ok(rows.length === 10 && rows.every((r) => r[5] === 1 || r[1] === 'Zoé')); assert.equal(A.people(), 1);
  for (let i = 0; i < 30; i++) A.enter(link()); for (let i = 0; i < 700; i++) { for (const p of A.players) if (p.S) p.S.heard = A.t; A.step(0.05); } const robots = [...A.snakes.values()].filter((S) => S.robot).length; assert.ok(robots < 10, `${robots} robots left`);
});
test('the arena grows with the crowd, within a few seconds', () => { const A = arena(); A.enter(link()); A.step(0.05); const R = A.R; for (let i = 0; i < 150; i++) A.enter(link()); for (let i = 0; i < 100; i++) A.step(0.05); assert.ok(A.R > R * 2, `${R} → ${A.R}`); });
test('a snake that goes faster than the rules is put back where it was', () => { const A = arena(), l = link(), p = A.enter(l), S = p.S; A.step(0.05); const x = S.x; A.feed(p, [[x + 9, S.y]]); assert.equal(S.x, x); assert.equal(l.say('snap').length, 1); for (let i = 0; i < 40; i++) A.feed(p, [[S.x + S.hx * 0.3, S.y + S.hy * 0.3]]); assert.ok(Math.hypot(S.x - x, S.y - l.say('snap')[0].y) < ARENA.slack + 1.5, 'no more than the slack'); });
test('the head that meets a body falls, says who did it, and becomes fruit', () => {
  const A = arena(), l = link(), p = A.enter(l, { name: 'A' }), S = p.S; for (const o of [...A.snakes.values()]) if (o !== S) { o.alive = false; A.snakes.delete(o.id); } A.t += 5; const B = A.spawn({ name: 'B', x: S.x + S.hx * 2 - S.hy * 1.5, y: S.y + S.hy * 2 + S.hx * 1.5, hx: -S.hy, hy: S.hx }); S.budget = 50; const before = A.fruits;
  for (let i = 0; i < 20 && p.S; i++) { S.budget = 9; A.feed(p, [[S.x + S.hx * 0.2, S.y + S.hy * 0.2]]); } const d = l.say('dead')[0]; assert.equal(d.why, 'body'); assert.equal(d.by.name, 'B'); assert.equal(B.kills, 1); assert.ok(A.fruits > before + 3); assert.equal(p.S, null); A.begin(p); assert.ok(p.S && l.say('you').length === 2);
});
test('each player only hears about what is around them', () => { const A = arena(), l = link(), p = A.enter(l, { vw: 10, vh: 6 }); for (let i = 0; i < 60; i++) A.enter(link()); for (let i = 0; i < 80; i++) A.step(0.05); const seen = p.known.size; assert.ok(seen < 40, `${seen}`); for (const f of l.got.filter((m) => typeof m !== 'string').flatMap((m) => unpackTick(m).fruits)) assert.ok(Math.hypot(f.x - p.eye.x, f.y - p.eye.y) < 90); });

// ---- Meeting in the same arena, through the real browser code
/** Several machines behind one address: a new connection reaches the next one. */
function world(n, o = {}) {
  const quick = memoryStore(), store = o.slow ? { ...quick, async get(k) { const v = await quick.get(k); await wait(o.slow); return v; } } : quick, hosts = Array.from({ length: n }, (_, i) => { const timers = []; const h = createHost({ store, nameOf: async (c) => (c === 'zoe' ? 'Zoé' : ''), stay: o.stay || 1e9, every: (f, ms) => { const t = setInterval(f, ms); timers.push(t); return t; }, ...o }); h.timers = timers; h.i = i; return h; }); let next = 0;
  const socket = () => { const h = hosts[(o.route || ((k) => k))(next++) % n], ws = { readyState: 0, host: h, send(m) { if (ws.readyState === 1) seat.message(typeof m === 'string' ? m : m, typeof m !== 'string'); }, close() { if (ws.readyState > 1) return; ws.readyState = 3; seat.gone(); setTimeout(() => ws.onclose?.(), 0); } }, seat = h.connect({ send: (m) => { if (ws.readyState === 1) setTimeout(() => ws.onmessage?.({ data: m }), 0); }, close: () => setTimeout(() => ws.close(), 1), busy: () => false }); setTimeout(() => { ws.readyState = 1; ws.onopen?.(); }, 0); ws.binaryType = ''; return ws; };
  const all = []; return { hosts, store, join(opt = {}) { const ev = [], N = createNet({ url: '', socket, onEvent: (k, d) => ev.push([k, d]), code: () => opt.code || '' }); N.ev = ev; all.push(N); N.join(opt); return N; }, async until(f, ms = 4000) { const t = Date.now(); while (!f() && Date.now() - t < ms) { for (const N of all) N.step(0.02, null); await wait(15); } return f(); }, stop() { for (const N of all) N.leave(); for (const h of hosts) h.timers.forEach(clearInterval); } };
}
test('several machines: everyone ends up in the same arena, names are checked by the server', async () => {
  const w = world(3); try { const a = w.join({ code: 'zoe' }); assert.ok(await w.until(() => a.state === 'play')); const b = w.join(), c = w.join(), d = w.join({ code: 'fake' }); assert.ok(await w.until(() => [b, c, d].every((N) => N.state === 'play'))); assert.equal(new Set([a, b, c, d].map((N) => N.arena)).size, 1); assert.deepEqual([a, b, d].map((N) => N.me.name), ['Zoé', '', '']); assert.ok(await w.until(() => a.people === 4)); } finally { w.stop(); }
});
test('a friend\'s link leads to the friend\'s arena; a closed one leads to the common arena', async () => {
  const w = world(2); try { const a = w.join(); await w.until(() => a.state === 'play'); const b = w.join({ arena: a.arena }), c = w.join({ arena: 'ZZZZ' }); assert.ok(await w.until(() => b.state === 'play' && c.state === 'play', 6000)); assert.equal(b.arena, a.arena); assert.equal(c.arena, a.arena); assert.ok(c.ev.some((e) => e[0] === 'closed')); } finally { w.stop(); }
});
test('the line is cut for a moment: same snake afterwards', async () => { const w = world(2); try { const a = w.join(); await w.until(() => a.state === 'play'); const id = a.me.id; a.cut(); assert.ok(await w.until(() => a.state === 'back')); assert.ok(await w.until(() => a.state === 'play')); assert.equal(a.me.id, id); assert.ok(a.ev.some((e) => e[0] === 'in' && e[1].back)); assert.ok(!a.ev.some((e) => e[0] === 'dead')); } finally { w.stop(); } });
test('two arenas opened at the same moment become one, and nobody loses their snake', async () => {
  const w = world(3, { slow: 60 }); try { const N = [w.join(), w.join(), w.join()]; assert.ok(await w.until(() => N.every((n) => n.state === 'play'))); const before = new Set(N.map((n) => n.arena)).size; assert.ok(before > 1, 'the race happened'); assert.ok(await w.until(() => N.every((n) => n.state === 'play') && new Set(N.map((n) => n.arena)).size === 1, 24000)); assert.ok(!N.some((n) => n.ev.some((e) => e[0] === 'lost'))); assert.equal(w.hosts.filter((h) => h.arena.people() > 0).length, 1); } finally { w.stop(); }
});
test('the host sends every newcomer to a machine that is not the main arena: the main arena goes there', async () => {
  const w = world(2, { slow: 60, route: (k) => (k === 0 ? 0 : 1) }); try { w.hosts[0]; const a = w.join(), b = w.join(); assert.ok(await w.until(() => a.state === 'play' && b.state === 'play')); assert.notEqual(a.arena, b.arena); assert.ok(await w.until(() => a.state === 'play' && b.state === 'play' && a.arena === b.arena, 30000)); const c = w.join(); assert.ok(await w.until(() => c.state === 'play')); assert.equal(c.arena, a.arena); assert.equal(c.stats.knocks, 0); assert.ok(![a, b].some((n) => n.ev.some((e) => e[0] === 'lost' || e[0] === 'dead' && e[1].why === 'gone'))); } finally { w.stop(); }
});
test('before the host cuts the line, the snake is taken along with its length', async () => { const w = world(1, { stay: 500 }); try { const a = w.join(); await w.until(() => a.state === 'play'); a.me && (w.hosts[0].arena.snakes.get(a.me.id).more = 30); const id = a.me.id; assert.ok(await w.until(() => a.state === 'play' && a.me && a.me.id !== id, 5000)); assert.ok(a.me.len + a.me.more > 25, `${a.me.len + a.me.more}`); assert.ok(!a.ev.some((e) => e[0] === 'dead')); } finally { w.stop(); } });
test('a length made up by the browser is refused', async () => { const h = createHost({ store: memoryStore(), every: () => ({}), later: () => ({}) }), l = link(); await h.connect(l).message(JSON.stringify({ t: 'hello', pass: `390_${Date.now()}_${'0'.repeat(32)}` }), false); assert.equal(l.say('you')[0].len, ARENA.start); });
test('rubbish does not disturb the arena', async () => { const h = createHost({ store: memoryStore(), every: () => ({}), later: () => ({}) }), l = link(), c = h.connect(l); for (const m of ['', '{', 'null', '[]', '{"t":"spawn"}', '{"t":"view"}', '{"t":"constructor"}', '{"t":"__proto__"}', '{"t":"back","key":"x"}']) await c.message(m, false); await c.message(new Uint8Array([9, 9]), true); assert.equal(h.arena.players.size, 0); const d = h.connect(link()); await d.message('{"t":"hello","vw":"x","vh":1e9}', false); await d.message(new Uint8Array([2, 255, 255, 0]), true); await d.message(new Uint8Array(4001).fill(2), true); assert.equal(h.arena.players.size, 1); h.arena.step(0.05); });

// ---- The site around it
test('the server counts the points itself, on the snake\'s own board', async () => {
  let t = T0; const store = memoryStore(), S = createService({ store, now: () => t, env: {} }), { code } = await S.signup({ name: 'Zoe', consent: true }), k = await S.ticket(), P = play(20261230, { skill: 0.9, lag: 3 }); t += (P.t + 9) * 1000;
  const r = await S.score({ code, ticket: k.ticket, game: 'serpent', moves: Buffer.from(P.moves()).toString('base64') }); assert.equal(r.score ?? r.s, P.score); const b = await S.board({ game: 'serpent' }); assert.deepEqual(b.today.rows.map((x) => [x.n, x.s]), [['Zoe', P.score]]); for (const g of ['tunnel', 'tour', 'comete', 'fil']) assert.equal((await S.board({ game: g })).today.total, 0); assert.ok(looksHuman(P.moves())); await S.remove({ code }); assert.equal((await createService({ store, now: () => t + 5e5, env: {} }).board({ game: 'serpent' })).today.total, 0);
});
test('how many people are in the arena is told, and forgotten when the arena sleeps', async () => { let t = T0; const store = memoryStore(), S = createService({ store, now: () => t, env: {} }); assert.equal((await S.crowd()).people, 0); await store.put('arena/home.json', { code: 'ABCD', at: t, since: t, people: 41 }); assert.equal((await S.crowd()).people, 41); t += 60e3; assert.equal((await S.crowd()).people, 0); });
test('the page has two ways to play and its own address, in both languages', () => {
  const src = (f) => fs.readFileSync(new URL(`../hautlamain/${f}`, import.meta.url), 'utf8'), modes = src('src/modes.html'); assert.deepEqual([...modes.matchAll(/data-mode="(\w+)"/g)].map((m) => m[1]), ['solo', 'net']); const b = src('build.mjs'); for (const u of ['le-serpent', 'en/the-snake']) assert.ok(b.includes(`'${u}'`)); assert.match(src('src/vie-privee.html'), /en réseau/); assert.match(src('src/others.html'), /serpent\.jpg/);
});
