import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { createRun, createRecordedRun, createPilot, createCourse, replay, looksHuman, packMove, unpackMove, bonus, RULES } from '../hautlamain/src/comete-run.js';
import { describeHand, simulatedHand, SIM_ASPECT } from '../src/core/hands.js';

const T0 = Date.UTC(2026, 11, 30, 9), noise = (s) => () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; }, idle = { stick: { x: 0, y: 0 }, fire: false };
/** A player with slow reflexes, who lets go after `stop` seconds. */
function play(seed, stop, { skill = 0.7, lag = 12, dt = () => 1 / 60 } = {}) { const S = createRecordedRun({ seed }), P = createPilot({ skill, noise: noise(seed) }), q = []; for (let i = 0; i < 60 * 500 && !S.over; i++) { const d = dt(); q.push(structuredClone(P(S, d))); S.advance(d, S.t < stop && q.length > lag ? q.shift() : idle); } assert.ok(S.over); return S; }
/** An empty course with chosen things on it. */
function scene(things, seed = 5) { const ev = [], S = createRun({ seed, onEvent: (k, d) => ev.push([k, d]) }); S.live = things.map((o, n) => ({ n, ...o })); return { S, ev, kinds: () => ev.map((e) => e[0]), run(secs, m = idle) { for (let i = 0; i < secs * 60; i++) S.step(1 / 60, m); } }; }

test('everyone flies the same course from the same seed, and it can always be passed', () => {
  const take = (s) => createCourse(s).upTo(12000).filter((i) => i.d < 12000); assert.deepEqual(take(20261230), take(20261230)); assert.notDeepEqual(take(20261230), take(20261231));
  for (const s of [1, 2, 3, 20270101]) { const l = take(s), of = (k) => l.filter((i) => i.kind === k); assert.ok(l.every((x, i) => !i || l[i - 1].d <= x.d + 260)); for (const k of ['ring', 'rock', 'mine', 'wall', 'foe', 'rival']) assert.ok(of(k).length > 5, k); assert.equal(l.find((i) => i.kind !== 'rival').kind, 'ring', 'a gentle start');
    for (const w of of('wall')) { const room = [w.x1 < RULES.W ? RULES.W - w.x1 : 0, w.x0 > -RULES.W ? w.x0 + RULES.W : 0, w.y1 < RULES.H ? RULES.H - w.y1 : 0, w.y0 > -RULES.H ? w.y0 + RULES.H : 0]; assert.ok(Math.max(...room) > RULES.ship * 2 + 0.8, 'a way around every barrier'); } }
});
test('a run played again gives the same score, whatever the rhythm of the pictures', () => {
  for (let k = 0; k < 14; k++) { const r = noise(k + 9), S = play(700 + k, 8 + k * 5, { skill: 0.3 + (k % 7) / 10, dt: () => 0.02 + 0.014 * r() }), R = replay(700 + k, S.moves()); assert.deepEqual([R.score, R.dist, R.t, R.over], [S.score, S.dist, S.t, true]); assert.ok(looksHuman(R)); }
});
test('moves survive the trip', () => { for (const m of [{ stick: { x: -1, y: 1 }, fire: true }, { stick: { x: 0.37, y: -0.52 }, fire: false }, { stick: null, fire: false }]) assert.deepEqual(unpackMove(packMove(m)), m); assert.ok(packMove(idle, true)[2] & 128); });
test('rings give turbo, and good moves in a row multiply the points', () => { const { S, ev, run } = scene([1, 2, 3, 4, 5].map((i) => ({ kind: 'ring', d: i * 12, x: 0, y: 0, r: 1.3 }))); run(1.9); const pts = ev.filter((e) => e[0] === 'ring').map((e) => e[1].pts); assert.deepEqual(pts, [50, 50, 50, 100, 100]); assert.ok(S.turbo > 0 && S.speed > S.cruise()); assert.equal(S.stats.bestChain, 5); });
test('firing destroys enemies, crystals and mines, never grey rocks', () => {
  const at = (o) => ({ x: 0, y: 0, r: 0.9, ...o }), gem = scene([at({ kind: 'rock', d: 70, hp: 2 })]); gem.run(0.9, { ...idle, fire: true }); assert.ok(gem.kinds().includes('kill')); assert.equal(gem.S.stats.hits, 0); const rock = scene([at({ kind: 'rock', d: 60, hp: 0 })]); rock.run(2.2, { ...idle, fire: true }); assert.ok(!rock.kinds().includes('kill')); assert.equal(rock.S.stats.hits, 1);
  const foe = () => at({ kind: 'foe', d: 60, bx: 0, by: 0, ax: 0, ay: 0, age: 0, rel: 60, stay: 25, phase: 0, hp: 3, wait: 9, every: 2 }), f = scene([foe()]), before = f.S.time; f.run(1.5, { ...idle, fire: true }); assert.equal(f.S.stats.foes, 1); assert.ok(Math.abs(f.S.time - (before - f.S.t + RULES.prize)) < 1e-6);
});
test('the cannon overheats when it never rests', () => { const { S, kinds, run } = scene([]); run(5, { ...idle, fire: true }); assert.ok(kinds().includes('hot')); const shots = kinds().filter((k) => k === 'shot').length; assert.ok(shots > 10 && shots < 5 / RULES.fire); run(2); assert.equal(S.hot, false); });
test('enemy fire lands where the ship was: moving away saves it', () => { const foe = { kind: 'foe', d: 55, x: 0, y: 0, r: 1, bx: 0, by: 0, ax: 0, ay: 0, age: 0, rel: 25, stay: 25, phase: 0, hp: 9, wait: 0.1, every: 99 }; const still = scene([{ ...foe }]); still.run(1.6); assert.equal(still.S.stats.hits, 1); const gone = scene([{ ...foe }]); gone.run(0.3); gone.run(1.3, { stick: { x: 0.8, y: 0 }, fire: false }); assert.equal(gone.S.stats.hits, 0); });
test('a crash costs time, speed and the chain; one at a time', () => { const { S, run } = scene([20, 21, 22].map((d) => ({ kind: 'rock', d, x: 0, y: 0, r: 1, hp: 0 }))); S.chain = 9; S.mult = 3; run(1); assert.equal(S.stats.hits, 1); assert.equal(S.mult, 1); assert.ok(Math.abs(S.time - (RULES.start - 1 - RULES.cost)) < 1e-6); });
test('gates give time back, less and less, and the clock ends the run', () => { assert.ok(bonus(0) > bonus(5) && bonus(5) > bonus(12)); assert.equal(bonus(99), RULES.least); const S = createRun({ seed: 3 }); let over = null; const T = createRun({ seed: 3, onEvent: (k, d) => { if (k === 'over') over = d; } }); for (let i = 0; i < 60 * 200 && !T.over; i++) T.step(1 / 60, idle); assert.ok(T.over && T.time === 0 && over.left > 0 && over.left <= RULES.gate); assert.ok(S.place === RULES.rivals); });
test('overtaking or shooting a rival both win one place, once', () => { const rival = { kind: 'rival', x: 0, y: 0, r: 0.8, bx: 0, by: 0, age: 0, phase: 0, v: 0, hue: 0 }; const a = scene([{ ...rival, bx: 4.5, d: 20, hp: 4 }]); a.run(1.5, { stick: { x: -0.8, y: 0 }, fire: false }); assert.equal(a.S.place, RULES.rivals - 1); const b = scene([{ ...rival, d: 60, hp: 4 }]); b.run(2.5, { ...idle, fire: true }); assert.equal(b.S.place, RULES.rivals - 1); assert.equal(b.S.stats.kills, 1); });

test('the fist is the stick: it takes hold where it closes, follows, fires with the thumb, lets go when open', async () => {
  const src = fs.readFileSync(new URL('../hautlamain/src/comete-game.js', import.meta.url), 'utf8'), code = src.slice(src.indexOf('const clamp'), src.indexOf('const HTML')) + src.slice(src.indexOf('/** How far the tip of the thumb'), src.indexOf('/** Same options as the other games')), { createStick } = await import('data:text/javascript,' + encodeURIComponent(code));
  const hand = (x, y, { open = false, thumb = false, size = 0.2 } = {}) => describeHand(simulatedHand({ x: 1 - x, y, size, curl: open ? [0, 0, 0, 0, 0] : [thumb ? 0 : 1, 1, 1, 1, 1], thumbUp: thumb }), 'right', 1, SIM_ASPECT), s = createStick(), hold = (h, n = 15) => { for (let i = 0; i < n; i++) s.step(h, 1 / 30); return s; };
  assert.ok(!hold(hand(0.3, 0.6, { open: true })).held); assert.ok(hold(hand(0.3, 0.6)).held); assert.ok(Math.hypot(s.x, s.y) < 0.02 && !s.fire); hold(hand(0.38, 0.6)); assert.ok(s.x > 0.2 && Math.abs(s.y) < 0.05); hold(hand(0.3, 0.5)); assert.ok(s.y > 0.2 && Math.abs(s.x) < 0.05, 'up is up');
  const x1 = (hold(hand(0.38, 0.6)), s.x); s.release(); hold(hand(0.3, 0.6, { size: 0.1 })); hold(hand(0.34, 0.6, { size: 0.1 })); assert.ok(Math.abs(s.x - x1) < 0.12, 'same feeling near or far from the camera');
  s.release(); hold(hand(0.2, 0.5)); hold(hand(0.8, 0.5)); assert.equal(s.x, 1); hold(hand(0.74, 0.5)); assert.ok(s.x < 0.95, 'coming back answers at once'); s.release(); hold(hand(0.5, 0.5)); hold(hand(0.5, 0.5, { thumb: true }), 3); assert.ok(s.fire && s.held); hold(hand(0.5, 0.5), 6); assert.ok(!s.fire); s.step(hand(0.5, 0.5, { open: true }), 1 / 30); assert.ok(s.held, 'one bad picture changes nothing'); hold(hand(0.5, 0.5, { open: true })); assert.ok(!s.held);
});

test('the race has its own leaderboard, for the same account', async () => {
  const c = { t: T0 }, store = memoryStore(), s = createService({ store, now: () => c.t }), zoe = await s.signup({ name: 'Zoé', consent: true });
  for (let k = 0; k < 6; k++) { const t = await s.ticket(), S = play(+t.day, 5 + k * 9, { skill: 0.5 + k / 14 }), send = (o = {}) => s.score({ game: 'comete', code: zoe.code, ticket: t.ticket, moves: Buffer.from(S.moves()).toString('base64'), ...o }); if (!k) await assert.rejects(send(), (e) => e.code === 'run_refused'); c.t += S.t * 1000 + 1000; const r = await send(); assert.equal(r.score, S.score); assert.equal(r.rank, 1); if (!k) await assert.rejects(send({ game: 'tour' }), (e) => e.code === 'run_refused'); }
  assert.equal((await s.board({ game: 'comete' })).today.total, 1); assert.equal((await s.board({ game: 'tour' })).today.total, 0); assert.equal((await s.board()).today.total, 0); await s.remove({ code: zoe.code }); c.t += 1e4; assert.equal((await s.board({ game: 'comete' })).today.total, 0);
});
