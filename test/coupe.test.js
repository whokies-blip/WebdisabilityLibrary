import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../hautlamain/src/coupe-run.js';
const rnd = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
const play = (seed, skill, r, secs = 400) => { const S = G.createRecordedRun({ seed }), P = G.createPilot({ skill, rand: rnd(r) }); while (!S.over && S.t < secs) S.advance(1 / 60, P(S, 1 / 60)); return S; };
const still = (S, n, m) => { for (let i = 0; i < n; i++) S.step(1 / 60, m); };

test('every level of the day can be solved with its three fireflies, even a little early or late', () => {
  for (let d = 0; d < 6; d++) { const Y = G.createLevels(20270101 + d); for (let n = 0; n < G.RULES.levels; n++) { const L = Y.get(n), q = G.rehearse(L, L.plan); assert.equal(q.state, 'won', `${d}/${n}`); assert.equal(q.got, 3); assert.equal(L.stars.length, 3); let kind = 0; for (const e of [-0.08, -0.04, 0.04, 0.08]) if (G.rehearse(L, L.plan.map(([t, i], k) => [k ? t + e : t, i])).state === 'won') kind++; assert.ok(kind >= 2, `${d}/${n} too strict: ${kind}`); assert.ok(Math.abs(L.basket.x) + L.basket.by < 7.3); } }
});
test('the same day gives the same levels, in whatever order', () => { const a = G.createLevels(20261230), b = G.createLevels(20261230); b.get(7); for (let n = 0; n < 8; n++) assert.deepEqual(a.get(n), b.get(n)); assert.notDeepEqual(G.createLevels(20261231).get(1).ropes, a.get(1).ropes); });
test('each of the first levels brings something new', () => { const Y = G.createLevels(20270105); for (let n = 0; n < 9; n++) assert.ok(Y.get(n).kinds.includes(G.newsOf(n))); assert.ok(Y.get(7).items.some((q) => q.k === 'thorn')); assert.ok(Y.get(5).basket.by > 1); assert.ok(Y.get(6).bubble); });
test('the server finds the same score from the moves', () => { for (const [seed, skill, r] of [[20261230, 1, 3], [20261232, 0.6, 5]]) { const S = play(seed, skill, r); assert.ok(S.over); assert.ok(S.stats.levels > 5); const R = G.replay(seed, S.moves()); assert.ok(R.over); assert.equal(R.score, S.score); assert.deepEqual(R.stats, S.stats); assert.ok(G.looksHuman(R)); } });
test('a slow finger cuts nothing, a quick one cuts, a hand that comes back somewhere else does not', () => {
  const S = G.createRun({ seed: 20261230 }), x = S.level.fruit.x; still(S, 30, { x: x - 2, y: 8 }); for (let i = 0; i < 120; i++) S.step(1 / 60, { x: x - 2 + i / 30, y: 8 }); assert.equal(S.stats.cuts, 0); still(S, 10, { x: x + 2, y: 8, away: true }); still(S, 10, { x: x - 2, y: 8 }); assert.equal(S.stats.cuts, 0); for (let i = 0; i < 12; i++) S.step(1 / 60, { x: x - 2 + i / 3, y: 8 }); assert.equal(S.stats.cuts, 1); still(S, 200, { x: x + 3, y: 8 }); assert.equal(S.stats.levels, 1);
});
test('a fruit beside the basket costs a heart and the same level comes back', () => { const S = G.createRun({ seed: 20261230 }), P = G.createPilot({ skill: 1, rand: rnd(3) }); while (S.n < 1) S.step(1 / 60, P(S, 1 / 60)); const L = S.level; still(S, 30, { x: -9, y: 8.2 }); for (let i = 0; i < 40; i++) S.step(1 / 60, { x: -9 + i / 2, y: 8.2 - i * 0.03 }); for (let i = 0; i < 600 && S.phase === 'cut'; i++) S.step(1 / 60, { x: 9, y: 8 }); assert.equal(S.phase, 'lost'); assert.equal(S.lives, 2); still(S, 120, { x: 9, y: 8 }); assert.equal(S.phase, 'cut'); assert.equal(S.level, L); });
test('a hand that is everywhere at once is refused', () => { const S = G.createRun({ seed: 9 }); let i = 0; while (!S.over && i++ < 40000) S.step(1 / 60, { x: (i >> 1) % 2 ? 9 : -9, y: 2 + ((i * 7) % 70) / 10 }); assert.equal(G.looksHuman(S), false); });
