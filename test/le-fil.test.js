import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { createRun, createRecordedRun, createPilot, createWires, pointAt, live, replay, looksHuman, packMove, unpackMove, RULES, DS } from '../hautlamain/src/fil-run.js';
import { describeHand, simulatedHand, SIM_ASPECT } from '../src/core/hands.js';

const T0 = Date.UTC(2026, 11, 30, 9), noise = (s) => () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; }, still = { dx: 0, dy: 0, held: true };
/** A player with slow reflexes, who stops moving after `stop` seconds. */
function play(seed, stop, { skill = 0.7, lag = 5, dt = () => 1 / 60 } = {}) { const S = createRecordedRun({ seed }), P = createPilot({ skill, noise: noise(seed) }), q = []; for (let i = 0; i < 60 * 400 && !S.over; i++) { const d = dt(); q.push(P(S, d)); S.advance(d, S.t < stop && q.length > lag ? q.shift() : still); } assert.ok(S.over); return S; }
function run(seed = 5) { const ev = [], S = createRun({ seed, onEvent: (k, d) => ev.push([k, d]) }); return { S, ev, kinds: () => ev.map((e) => e[0]), step(secs, m = still) { for (let i = 0; i < secs * 60; i++) S.step(1 / 60, m); } }; }
/** Puts the ring on the wire at distance s. */
const jump = (S, s) => { const p = pointAt(S.w, s); S.x = p.x + S.sx; S.y = p.y + S.sy; S.s = S.top = s; };

test('everyone gets the same wires from the same seed; they stay in the picture and follow each other', () => {
  const A = createWires(20261230), B = createWires(20261230), C = createWires(20261231); assert.deepEqual(A(11), B(11)); assert.notDeepEqual(A(5).y, C(5).y);
  for (const seed of [1, 2, 3, 20270101, 20270214]) { const W = createWires(seed); for (let n = 0; n < 24; n++) { const w = W(n), p = pointAt(w, 0), e = pointAt(w, w.len); assert.ok(Math.min(...w.y) > -3.9 && Math.max(...w.y) < 3.3, `${seed} ${n}`); assert.ok(Math.max(...w.x.map(Math.abs)) < 7.7); assert.ok(w.len > 14 && w.len < 45); assert.ok(Math.abs(p.x + w.dir * RULES.X) < 0.01 && Math.abs(e.x - w.dir * RULES.X) < 0.1);
    for (let i = 1; i < w.x.length; i++) assert.ok(Math.abs(Math.hypot(w.x[i] - w.x[i - 1], w.y[i] - w.y[i - 1]) - DS) < DS * 0.3, 'even points'); if (n) { const o = pointAt(W(n - 1), W(n - 1).len); assert.ok(Math.hypot(o.x - p.x, o.y - p.y) < 0.12, 'starts where the last one ended'); assert.ok(w.r <= W(n - 1).r && w.speed > W(n - 1).speed); } for (let i = 8; i < w.x.length; i++) { const ax = w.x[i - 4] - w.x[i - 8], ay = w.y[i - 4] - w.y[i - 8], bx = w.x[i] - w.x[i - 4], by = w.y[i] - w.y[i - 4]; assert.ok((ax * bx + ay * by) / Math.hypot(ax, ay) / Math.hypot(bx, by) > -0.35, `no fold: ${seed} ${n} ${i * DS}`); } assert.equal(w.hot.length > 0, n >= 6); w.hot.forEach((h, i) => assert.ok(h.a > 3.5 && h.b < w.len - 1.5 && (!i || h.a > w.hot[i - 1].b + 1.5))); } }
});
test('a run played again gives the same score, whatever the rhythm of the pictures', () => {
  for (let k = 0; k < 14; k++) { const r = noise(k + 9), S = play(700 + k, 6 + k * 6, { skill: 0.3 + (k % 7) / 10, dt: () => 0.02 + 0.014 * r() }), R = replay(700 + k, S.moves()); assert.deepEqual([R.score, R.dist, R.t, R.over, R.why], [S.score, S.dist, S.t, true, S.why]); assert.ok(looksHuman(R)); }
});
test('moves survive the trip, and what rounding leaves is not lost', () => {
  for (const m of [{ dx: 0.4, dy: -0.25, held: true }, { dx: 0, dy: 0, held: false }]) { const u = unpackMove(packMove(m)); assert.ok(Math.abs(u.dx * 2 - m.dx) < 1e-9 && Math.abs(u.dy * 2 - m.dy) < 1e-9 && u.held === m.held); } assert.ok(packMove(still, true)[2] & 128);
  const S = createRecordedRun({ seed: 3 }), x = S.x; for (let i = 0; i < 200; i++) S.advance(1 / 60, { dx: 0.0031, dy: 0, held: true }); assert.ok(Math.abs(S.x - x - 0.62) < 0.02, `${S.x - x}`);
});
test('leaving the wire costs a life, once, and puts the ring back on it', () => {
  const { S, ev, step } = run(); jump(S, 5); step(0.1); S.chain = 12; S.mult = 3; step(0.5, { dx: 0, dy: 0.05, held: true }); assert.equal(S.lives, 2); assert.equal(ev.filter((e) => e[0] === 'touch').length, 1); assert.equal(ev.find((e) => e[0] === 'touch')[1].why, 'wire'); assert.deepEqual([S.chain, S.mult], [0, 1]); assert.ok(S.off < 0.1);
});
test('open fingers: the ring stays where it is; the flame goes on', () => { const { S, step } = run(); jump(S, 6); step(1, { dx: 0.3, dy: 0.3, held: false }); assert.equal(S.lives, 3); assert.ok(Math.abs(S.s - 6) < 0.05); step(RULES.wait); assert.ok(S.flame > 0.5); });
test('the flame waits, runs, catches the slow ones, and steps back after a hit', () => { const { S, ev, step } = run(); jump(S, 2); step(RULES.wait - 0.1); assert.equal(S.flame, 0); step(2.4); assert.equal(S.lives, 2); assert.equal(ev.at(-1)[1].why, 'flame'); jump(S, 9); S.flame = 8.7; S.safe = S.stun = S.fire = 0; step(0.5); assert.equal(S.lives, 1); assert.ok(S.s - S.flame > RULES.back - 0.1); });
test('sparks hurt only while they are on, and warn before', () => {
  const W = createWires(5), w = W(7), h = w.hot[0]; const seen = []; for (let t = 0; t < h.every; t += 0.02) { const v = live(h, t); if (v !== seen.at(-1)) seen.push(v); } assert.ok(/0,1,2/.test([...seen, ...seen].join())); const go = (on) => { const { S, ev } = run(5); for (let i = 0; i < 60 * 200 && S.n < 7; i++) { S.fire = 9; S.safe = 9; jump(S, S.w.len - 0.1); S.step(1 / 60, still); } S.safe = S.stun = S.link = 0; S.fire = 99; while ((live(h, S.t) === 2) !== on) S.t += 0.01; jump(S, (h.a + h.b) / 2); ev.length = 0; S.step(1 / 600, still); return ev.filter((e) => e[0] === 'touch').length; }; assert.equal(go(true), 1); assert.equal(go(false), 0);
});
test('a loop cannot be cut short: the ring has to go round', () => {
  let found = 0; for (let seed = 1; seed < 30 && found < 4; seed++) { const w = createWires(seed)(2); if (!w.loops) continue; let a = 0, b = 0; for (let i = 0; i < w.x.length && !b; i += 2) for (let j = i + 50; j < Math.min(w.x.length, i + 200); j += 2) if (Math.hypot(w.x[i] - w.x[j], w.y[i] - w.y[j]) < 0.08) { a = i * DS; b = j * DS; break; } if (!b) continue; found++; const { S, step } = run(seed); while (S.n < 2) { S.fire = S.safe = 9; jump(S, S.w.len - 0.1); step(0.02); } S.link = 0; S.fire = 99; jump(S, a); step(0.05); assert.ok(S.s < a + 1, `${S.s} ${a} ${b}`); } assert.ok(found >= 3, `${found}`);
});
test('bulbs in a row multiply the points; flawless wires give more, and a life back every third time', () => {
  const { S, ev, step } = run(11); S.lives = 2; for (let n = 0; n < 3; n++) { S.link = 0; for (let s = 0; s < S.w.len && S.n === n; s += 0.4) { S.fire = 9; jump(S, s); S.top = s - 0.3; step(0.02); } S.safe = 0; for (let i = 0; i < 20 && S.n === n; i++) { S.fire = 9; jump(S, S.w.len - 0.1); step(0.02); } } const done = ev.filter((e) => e[0] === 'wire').map((e) => e[1]); assert.deepEqual(done.map((d) => d.life), [false, false, true]); assert.ok(done.every((d) => d.clean)); assert.equal(S.lives, 3); const pts = ev.filter((e) => e[0] === 'bulb').map((e) => e[1].pts); assert.ok(pts[0] === 40 && Math.max(...pts) >= 80 && pts.every((p, i) => !i || p >= pts[i - 1])); assert.equal(S.stats.clean, 3);
});
test('nobody wins by doing nothing, and a better player goes further', () => { const med = (k) => Array.from({ length: 9 }, (_, i) => play(900 + i, 999, { skill: k }).score).sort((a, b) => a - b)[4]; const none = createRun({ seed: 4 }); for (let i = 0; i < 60 * 60 && !none.over; i++) none.step(1 / 60, still); assert.ok(none.over && none.score < 60); assert.ok(med(0) < med(0.5) && med(0.5) < med(0.9)); });

test('the hand holds the ring like a mouse: only its movement counts, and opening the fingers lets go', async () => {
  const src = fs.readFileSync(new URL('../hautlamain/src/fil-game.js', import.meta.url), 'utf8'), code = src.slice(src.indexOf('const clamp'), src.indexOf('const HTML')) + src.slice(src.indexOf('export function createGrip'), src.indexOf('/** Same options as the other games')), { createGrip } = await import('data:text/javascript,' + encodeURIComponent(code));
  const hand = (x, y, { p = 1, size = 0.2 } = {}) => describeHand(simulatedHand({ x: 1 - x, y, size, curl: [0.1, 0.12 + 0.4 * p, 0.16, 0.2, 0.25], touch: 1, touchAmount: p }), 'right', 1, SIM_ASPECT), g = createGrip(), sum = { x: 0, y: 0 }, go = (h, n = 24) => { sum.x = sum.y = 0; for (let i = 0; i < n; i++) { g.step(h, 1 / 30); sum.x += g.dx; sum.y += g.dy; } return sum; };
  const palm = hand(0.5, 0.5).size / SIM_ASPECT; assert.ok(!(go(hand(0.3, 0.6, { p: 0 })), g.held)); go(hand(0.6, 0.5, { p: 0 })); assert.deepEqual(sum, { x: 0, y: 0 }); go(hand(0.6, 0.5)); assert.ok(g.held && Math.hypot(sum.x, sum.y) < 0.4, 'closing the fingers hardly moves the ring');
  const right = go(hand(0.6 + 0.5 * palm, 0.5)).x; assert.ok(Math.abs(right - 1.5) < 0.1, `half a palm to the right: ${right}`); assert.ok(go(hand(0.6 + 0.5 * palm, 0.45)).y > 0.3, 'up is up'); go(null, 1); assert.ok(!g.held); go(hand(0.2, 0.7)); assert.ok(Math.hypot(sum.x, sum.y) < 1e-6 && g.held, 'coming back elsewhere does not move the ring');
  go(hand(0.8, 0.3), 1); assert.ok(Math.hypot(g.dx, g.dy) < 1e-6, 'a leap of the camera is ignored'); go(hand(0.8, 0.3, { p: 0 })); assert.ok(!g.held); go(hand(0.4, 0.4, { p: 0 })); assert.deepEqual(sum, { x: 0, y: 0 });
  const near = createGrip(), a = (s) => { const q = createGrip(); let d = 0; for (let i = 0; i < 40; i++) { q.step(hand(i < 10 ? 0.5 : 0.5 + (0.5 * hand(0, 0, { size: s }).size) / SIM_ASPECT, 0.5, { size: s }), 1 / 30); d += q.dx; } return d; }; assert.ok(near && Math.abs(a(0.12) - a(0.24)) < 0.05, 'same feeling near or far from the camera');
});

test('its own leaderboard: the server plays the run again, and one account serves every game', async () => {
  const store = memoryStore(), s = createService({ store, now: () => T0 + 4e5 }), early = createService({ store, now: () => T0 }), { ticket, day } = await early.ticket(), S = play(+day, 14, { skill: 0.8 }), code = (await s.signup({ name: 'Zoe', consent: true })).code, moves = Buffer.from(S.moves()).toString('base64');
  const r = await s.score({ code, ticket, moves, game: 'fil' }); assert.equal(r.score ?? r.s, S.score); const b = await s.board({ game: 'fil' }); assert.deepEqual(b.today.rows.map((x) => [x.n, x.s, x.d]), [['Zoe', S.score, Math.floor(S.dist)]]); for (const g of ['tunnel', 'tour', 'comete']) assert.equal((await s.board({ game: g })).today.total, 0);
  await assert.rejects(s.score({ code, ticket: (await early.ticket()).ticket, moves: moves.slice(0, 400), game: 'fil' })); await s.remove({ code }); assert.equal((await createService({ store, now: () => T0 + 5e5 }).board({ game: 'fil' })).today.total, 0);
});
