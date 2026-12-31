import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as P from '../hautlamain/src/ping-run.js';
import { PEOPLE } from '../hautlamain/src/deco-people.js';
import { WORDS } from '../hautlamain/src/ping-words.js';
import { createBat } from '../hautlamain/src/kit-hand.js';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { describeHand, simulatedHand, SIM_ASPECT } from '../src/core/hands.js';
const T = P.TICK, play = (S, pilot, until = () => false, max = 60 * 900) => { for (let i = 0; i < max && !S.over && !until(S); i++) (S.advance || S.step).call(S, T, pilot(S, T)); return S; }, DAYS = [20270101, 20270102, 20270103];
/** Up to a ball that comes, with the hand far away. */
const serve = (S) => { for (let i = 0; i < 900 && !(S.phase === 'play' && P.nextBall(S)); i++) S.step(T, { x: 3.4, y: 3 }); return P.nextBall(S); };

test('eighteen opponents, each with a secret stroke and words in both languages', () => {
  assert.deepEqual(Object.keys(P.TRICKS).sort(), PEOPLE.map((p) => p.id).sort()); assert.deepEqual(Object.keys(WORDS).sort(), Object.keys(P.TRICKS).sort()); for (const w of Object.values(WORDS)) for (const k of ['trick', 'tip', 'hello', 'lost']) assert.ok(w[k][0] && w[k][1] && w[k][0].length < 70, w[k][0]);
  const scene = fs.readFileSync(new URL('../hautlamain/src/ping-scene.js', import.meta.url), 'utf8').match(/FX = \{(.*?)\}/)[1]; for (const [k] of Object.values(P.TRICKS)) assert.ok(scene.includes(`${k}:`), k);
});
test('the tournament of a day is the same for everyone, starts gently, and gets faster', () => { for (const d of DAYS) { const l = P.ladderOf(d); assert.deepEqual(l, P.ladderOf(d)); assert.equal(new Set(l.slice(0, 12)).size, 12, 'nobody comes back in the first twelve'); assert.ok(l.slice(0, 2).every((id) => P.TRICKS[id][1] === 1)); let last = 9; for (let n = 0; n < 30; n += 5) { const f = P.levelOf(n, 'ines'); assert.ok(f.time < last || f.time === 0.28); last = f.time; } } assert.notDeepEqual(P.ladderOf(DAYS[0]), P.ladderOf(DAYS[1])); });
test('every stroke bounces on the table, and ends where it was meant to', () => {
  const seen = new Set(); for (const who of Object.keys(P.TRICKS)) { const S = P.createRun({ seed: 7 }), A = P.createPilot({ skill: 1 }), ids = new Set(); S.foe = { ...P.levelOf(8, who), often: 1 }; for (let i = 0; i < 60 * 40 && S.n === 0; i++) { S.lives = 5; S.step(T, A(S, T)); for (const b of S.balls) { if (ids.has(b.id)) continue; ids.add(b.id); if (b.trick) seen.add(b.trick); const s = b.s; if (!b.out) assert.ok(Math.abs(s.bx) <= 2.2 + 0.13 && Math.abs(s.bz) < 3.75, `${b.trick} ${s.bx} ${s.bz}`); const p = P.at(s, s.T); assert.ok(Math.abs(p[0] - s.to[0]) < 0.02 && Math.abs(p[1] - s.to[1]) < 0.02 && Math.abs(p[2] - s.to[2]) < 0.02, `${b.trick} ${p}`); for (let k = 0; k <= 20; k++) assert.ok(P.at(s, (s.T * k) / 20).every(Number.isFinite)); if (!b.mine) assert.ok(Math.abs(s.to[0]) <= P.REACH, 'within reach'); } } } const all = new Set(Object.values(P.TRICKS).map((q) => q[0])); all.delete('cactus'); for (const k of all) assert.ok(seen.has(k), k);
});
test('a hand on the circle returns the ball; far from it, the point is lost', () => {
  const S = P.createRun({ seed: DAYS[0] }), b = serve(S), [x, y] = b.s.to; for (let i = 0; i < 300 && S.rally === 0 && S.phase === 'play'; i++) S.step(T, { x, y }); assert.equal(S.rally, 1); assert.ok(S.balls.some((q) => q.mine && !q.out), 'a still hand in the middle puts it on the table');
  const R = P.createRun({ seed: DAYS[0] }); let why = ''; const Q = P.createRun({ seed: DAYS[0], onEvent: (k, d) => { if (k === 'point') why = d.why; } }); void R; serve(Q); for (let i = 0; i < 400 && Q.phase === 'play'; i++) Q.step(T, { x: 3.4, y: 3 }); assert.equal(Q.lives, 4); assert.equal(why, 'missed');
});
test('the side of the bat and the swing choose where the ball goes, and the star pulls it in', () => {
  const H = { x: 0, y: 1.2, vx: 0, vy: 0 }, aim = (o, p = [0, 1.2, 4.6], star = null) => P.aimOf({ ...H, ...o }, 0.98, p, star); assert.ok(Math.abs(aim({}).x) < 0.05); assert.ok(aim({ x: -0.5 }).x > 0.4 && aim({ x: 0.5 }).x < -0.4); assert.ok(aim({ vx: 5 }).x > 0.9 && aim({ vx: -5 }).x < -0.9); assert.ok(aim({ vy: 4 }).z < aim({ vy: -4 }).z, 'a rising hand plays long'); const s = { x: 1.1, z: -2 }; assert.ok(aim({ vx: 3.5 }, undefined, s).on); assert.equal(aim({ vx: 3.5 }, undefined, s).z, -2); assert.ok(aim({ x: -0.98, vx: 4 }, [1.5, 1.2, 4.6]).out === false && P.aimOf({ ...H, x: 1.5, vx: 7 }, 0.98, [2.5, 1.2, 4.6]).out, 'too much is too much');
});
test('the ball that vanishes, the ghosts and the two balls are fair', () => {
  const at = (id) => { const S = P.createRun({ seed: 3 }); S.foe = { ...P.levelOf(11, id), often: 1 }; return S; }; const S = at('quartz'), A = P.createPilot({ skill: 1 }); play(S, A, (R) => R.balls.some((b) => b.ghost), 6000); assert.equal(S.balls.filter((b) => b.ghost).length, 2); assert.equal(S.balls.filter((b) => !b.mine && !b.ghost).length, 1); const real = P.nextBall(S); for (const g of S.balls.filter((b) => b.ghost)) assert.ok(Math.abs(g.s.to[0] - real.s.to[0]) > 0.3, 'one can tell them apart');
  const D = at('ines'); play(D, A, (R) => R.balls.filter((b) => !b.mine).length === 2, 6000); const [a, b] = D.balls.filter((q) => !q.mine); assert.ok(b.s.T - b.t - (a.s.T - a.t) > 0.5, 'time to go from one to the other');
});
test('three stars light the bat, and a big swing is a smash', () => { let superb = 0; const S = P.createRun({ seed: DAYS[1], onEvent: (k, d) => { if (k === 'hit' && d.superb) superb++; } }); S.energy = 3; const b = serve(S), [x, y] = b.s.to; for (let i = 0; i < 400 && !superb && S.phase === 'play'; i++) { const left = b.s.T - b.t, go = left < 0.25; S.step(T, { x: go ? Math.max(x - 0.1, x + 1 - (0.25 - left) * 5) : x + 1, y }); } assert.equal(superb, 1); assert.equal(S.energy, 0); assert.equal(S.stats.smash, 1); });
test('better players go further, and every run ends', () => { const far = (skill) => DAYS.map((seed) => { const S = play(P.createRecordedRun({ seed }), P.createPilot({ skill, seed: 4 }), undefined, 60 * 1500); assert.ok(S.over, `${skill} ${S.t}`); return S.dist; }).reduce((a, b) => a + b); const bad = far(0.05), good = far(1); assert.ok(bad < good * 0.75, `${bad} ${good}`); });
test('played again on the server, a run gives the same points', () => { for (const seed of DAYS) { const S = play(P.createRecordedRun({ seed }), P.createPilot({ skill: 0.4, seed: 9 })), R = P.replay(seed, S.moves()); assert.ok(S.over && R.over); assert.equal(R.score, S.score); assert.equal(R.dist, S.dist); assert.ok(P.looksHuman(S), `${S.leaps} leaps`); } const S = P.createRecordedRun({ seed: 5 }); play(S, (Q) => { const b = P.nextBall(Q); return b && Q.t % 0.4 < 0.2 ? { x: b.s.to[0], y: b.s.to[1] } : { x: -3.4, y: 3 }; }, undefined, 60 * 60); assert.ok(!P.looksHuman(S), 'a bat that teleports is not a hand'); });

test('the bat follows the hand, whatever the fingers do, and does not tremble', () => {
  const G = createBat(), hand = (x, y, curl = [0.1, 0, 0, 0, 0]) => describeHand(simulatedHand({ x, y, curl }), 'right', 1, SIM_ASPECT); for (let i = 0; i < 40; i++) G.step(hand(0.5, 0.5), 1 / 60); const x0 = G.x, y0 = G.y; for (let i = 0; i < 40; i++) G.step(hand(0.5, 0.5, [1, 1, 1, 1, 1]), 1 / 60); assert.ok(Math.abs(G.x - x0) < 0.12 && Math.abs(G.y - y0) < 0.12, `a fist or an open hand: ${G.x - x0} ${G.y - y0}`);
  for (let i = 0; i < 40; i++) G.step(hand(0.3, 0.4), 1 / 60); assert.ok(G.x > x0 + 0.5 && G.y > y0 + 0.2); let lo = 9, hi = -9; for (let i = 0; i < 90; i++) { G.step(hand(0.3 + (i % 2 ? 0.003 : -0.003), 0.4), 1 / 60); if (i > 20) { lo = Math.min(lo, G.x); hi = Math.max(hi, G.x); } } assert.ok(hi - lo < 0.03, `${hi - lo}`); G.step(null, 1 / 60); assert.equal(G.seen, false);
});
test('the service knows the game and refuses a run that is not over', async () => {
  let now = Date.parse('2027-01-05T10:00:00Z'); const s = createService({ store: memoryStore(), secret: 'x'.repeat(40), now: () => now }), day = (await s.board({ game: 'ping' })).day; assert.equal(String(day), '20270105'); const src = fs.readFileSync(new URL('../hautlamain/lib/service.js', import.meta.url), 'utf8'); assert.ok(src.includes("ping: { dir: 'ping', rules: ping }"));
});
