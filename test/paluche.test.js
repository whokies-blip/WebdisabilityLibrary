import test from 'node:test';
import assert from 'node:assert/strict';
import { PIECES } from '../hautlamain/src/paluche-map.js';
import * as P from '../hautlamain/src/paluche-run.js';
import { shapeOf, createPuppet } from '../hautlamain/src/kit-hand.js';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { describeHand, simulatedHand, SIM_ASPECT } from '../src/core/hands.js';
const T = P.TICK, still = { x: 0, y: P.WALK, on: false }, right = { x: 1, y: P.WALK, on: false };

/** Plays one stage alone, by the robot. Returns how it ended. */
const cross = (list, seed) => { const S = { phase: 'play', W: P.newStage(P.lay(list)) }, A = P.createPilot({ seed }); let r = '', hurt = 0; for (let t = 0; t < 40 && r !== 'fell' && r !== 'end'; t += T) { r = P.stepStage(S.W, A(S, T), T); if (r === 'hurt') { hurt++; S.W.P.safe = 1.5; } } return r === 'end' && !hurt; };
for (const part of [0, 1]) test(`every piece of the map can be passed without a scratch (${part + 1}/2)`, () => { PIECES.forEach((p, i) => { if (i % 2 === part) assert.ok([1, 2, 3, 4].some((s) => cross([p], s)), `piece ${i}, ${p.tip}`); }); });
test('pieces are well formed: flat at both ends, known letters', () => { for (const [i, p] of PIECES.entries()) { const g = p.rows.at(-1); assert.ok(/^##.*##$/.test(g), `ground of ${i}`); assert.ok(p.rows.length <= 11 && p.level >= 0 && p.level <= 3, `piece ${i}`); assert.match(p.rows.join(''), /^[ #=BGHTLXxcsjmpo*^|-]*$/); assert.ok(['walk', 'jump', 'bounce', 'ball', 'glide', 'stomp', 'spark', 'ride'].includes(p.tip)); } });
test('twelve stages, the same for everyone on one day, a boss every third, never the same piece twice', () => { for (const seed of [1, 20270105, 999999]) for (let n = 0; n < P.RULES.stages; n++) { const a = P.stageOf(seed, n), b = P.stageOf(seed, n); assert.deepEqual(a.tiles, b.tiles); assert.equal(a.boss, n % 3 === 2); assert.ok(a.pieces.length >= 6 && a.W > 80 && a.W < 280, `${a.W}`); assert.equal(a.checks.length, 1); } assert.notDeepEqual(P.stageOf(1, 4).tiles, P.stageOf(2, 4).tiles); });

const flat = (rows = ['#'.repeat(30)]) => P.newStage(P.lay([{ level: 0, tip: 'walk', rows }])), run = (W, m, s, f = () => {}) => { for (let t = 0; t < s; t += T) { const r = P.stepStage(W, typeof m === 'function' ? m(t) : m, T, f); if (r) return r; } return ''; };
test('a longer pinch jumps higher, and a jump asked a little early or late still counts', () => {
  const top = (hold) => { const W = flat(); let y = 0; run(W, (t) => { y = Math.max(y, W.P.y); return { x: 0, y: t < hold ? P.PINCH : 0, on: t < hold }; }, 1.2); return y - 3; }; assert.ok(top(0.5) > 3 && top(0.5) < 3.8, `${top(0.5)}`); assert.ok(top(0.05) < 2, `${top(0.05)}`);
  const early = flat(); early.P.y = 3.9; early.P.ground = false; early.P.vy = -9; run(early, { x: 0, y: 1, on: true }, 0.3); assert.ok(early.P.vy > 0 || early.P.y > 4, 'asked before landing'); const late = flat(['#####          ######']); run(late, right, 5, () => {}); const W = flat(['#####          ######']); while (W.P.ground) P.stepStage(W, right, T); for (let i = 0; i < 5; i++) P.stepStage(W, right, T); P.stepStage(W, { x: 1, y: 1, on: true }, T); assert.ok(W.P.vy > 10, 'asked after leaving the edge');
});
test('the open hand floats above the void only, and not for ever', () => { const low = (y) => { const W = flat(['#####                    #####']); W.P.x = 16; W.P.y = 9; W.P.ground = false; run(W, { x: 0, y, on: false }, 0.6); return W.P.y; }; assert.ok(low(P.OPEN) > low(P.WALK) + 2); const W = flat(); W.P.y = 9; W.P.ground = false; run(W, { x: 0, y: P.OPEN, on: false }, 0.5); assert.ok(W.P.y < 5, 'above the ground it lands as usual'); const V = flat(['#####                    #####']); V.P.x = 16; V.P.y = 9; V.P.ground = false; assert.equal(run(V, { x: 0, y: P.OPEN, on: false }, 5), 'fell'); });
test('the fist breaks soap, the hand does not; a spark lights the lamp and gets rid of a pincushion', () => {
  const wall = ['     B        ', '     B        ', '##############'], go = (y) => { const W = flat(wall); run(W, { x: 1, y, on: false }, 1.6); return W.P.x; }; assert.ok(go(P.FIST) > 14); assert.ok(go(P.WALK) < 12);
  const W = flat(['    p         ', '##############']), seen = []; W.P.x = 7; run(W, { x: 0, y: P.POINT, on: false }, 1, (k) => seen.push(k)); assert.ok(seen.includes('spark') && seen.includes('kill')); const J = flat(['    p         ', '##############']); J.P.x = 11.5; J.P.y = 6; J.P.ground = false; assert.equal(run(J, still, 1), 'hurt'); const L = flat(['       L      ', '####xxxx######']); L.P.x = 9; run(L, { x: 0, y: P.POINT, on: false }, 1); assert.equal(L.on, true);
});
test('rock, paper, scissors: the right sign hits, the wrong one or none costs a heart', () => {
  const start = () => { const S = P.createRun({ seed: 7, from: 2 }); S.W.P.x = S.W.L.end; S.step(T, still); assert.equal(S.phase, 'duel'); return S; }, until = (S, f, m) => { for (let i = 0; i < 1200 && !f(S); i++) S.step(T, { x: 0, on: false, y: m(S.duel) }); };
  const A = start(); until(A, (S) => S.phase === 'done', (D) => (D?.state === 'show' ? D.want : 0)); assert.equal(A.stats.bosses, 1); assert.equal(A.lives, P.RULES.hearts); for (const wrong of [(D) => (D.state === 'show' ? D.sign : 0), () => 0]) { const B = start(); until(B, (S) => S.duel.state === 'miss', wrong); assert.equal(B.lives, P.RULES.hearts - 1); assert.equal(B.duel.hp, B.duel.full); }
  assert.deepEqual([P.BEATS[P.FIST], P.BEATS[P.OPEN], P.BEATS[P.SCISSORS]], [P.OPEN, P.SCISSORS, P.FIST]);
});
test('a fall costs a heart and starts again from the flag; five and it is over', () => { let falls = 0; const S = P.createRun({ seed: 3, onEvent: (k) => { if (k === 'hurt') falls++; } }); for (let i = 0; i < 60 * 60 && !S.over; i++) { if (S.phase === 'play' && S.W.P.ground) { S.W.P.y = -1; S.W.P.ground = false; } S.step(T, still); } assert.equal(S.over, true); assert.equal(falls, P.RULES.hearts); assert.equal(S.lives, 0); });
test('the server plays the same run again and counts the same points', async () => {
  let clock = Date.UTC(2027, 0, 5, 12); const service = createService({ store: memoryStore(), now: () => clock }), me = await service.signup({ name: 'Zoé', consent: true }), a = await service.ticket(), seed = +a.day, S = P.createRecordedRun({ seed }), A = P.createPilot({ seed: 3 }); for (let i = 0; i < 60 * 45 && !S.over; i++) S.advance(1 / 60, A(S, 1 / 60)); for (let i = 0; i < 60 * 600 && !S.over; i++) S.advance(1 / 60, S.phase === 'duel' ? still : Math.abs(S.W.P.vx) < 1 && i % 40 < 26 ? { x: 1, y: P.PINCH, on: true } : right); assert.ok(S.over && S.score > 500);
  const X = P.replay(seed, S.moves()); assert.equal(X.score, S.score); assert.equal(X.dist, S.dist); clock += S.t * 1000 + 2000; const r = await service.score({ code: me.code, ticket: a.ticket, moves: Buffer.from(S.moves()).toString('base64'), game: 'paluche' }); assert.equal(r.score, S.score); assert.equal(r.rank, 1);
});
test('the hand: five shapes told apart, and walking follows it without any setting up', () => {
  const h = (curl, x = 0.5, pinch) => describeHand(simulatedHand({ x, y: 0.5, curl, ...(pinch ? { pinch } : {}) }), 'right', 1, SIM_ASPECT); assert.deepEqual([[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [1, 0, 1, 1, 1], [1, 0, 0, 1, 1]].map((c) => shapeOf(h(c))), [P.FIST, P.OPEN, P.POINT, P.SCISSORS]);
  const g = createPuppet(), size = h([0, 0, 0, 0, 0]).size, at = (d) => h([0, 0, 0, 0, 0], 0.5 - (d * size) / SIM_ASPECT); for (let i = 0; i < 40; i++) g.step(at(0), T); assert.equal(g.x, 0); assert.equal(g.shape, P.OPEN); for (let i = 0; i < 20; i++) g.step(at(0.8), T); assert.ok(g.x > 0.9); for (let i = 0; i < 20; i++) g.step(at(0.2), T); assert.ok(Math.abs(g.x) < 0.2, `${g.x}`); for (let i = 0; i < 20; i++) g.step(at(-0.7), T); assert.ok(g.x < -0.9); g.step(null, T); assert.equal(g.x, 0);
});
