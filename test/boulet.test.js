import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../hautlamain/src/boulet-run.js';
const rnd = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
const play = (seed, skill, r, secs = 500) => { const S = G.createRecordedRun({ seed }), P = G.createPilot({ skill, rand: rnd(r) }); while (!S.over && S.t < secs) S.advance(1 / 60, P(S, 1 / 60)); return S; };
const rest = (S, n, m = { x: 0, y: 11, away: false }) => { for (let i = 0; i < n; i++) S.step(1 / 60, m); };

test('every building of the day stands by itself, and leaves room for the ball', () => {
  for (let d = 0; d < 5; d++) for (let n = 0; n < G.RULES.sites; n++) { const s = G.siteOf(20270101 + d, n); assert.ok(G.drift(s, 900) < 0.2, `${d}/${n} ${s.kind}`); assert.ok(s.blocks.some((b) => b.y > G.RULES.line)); if (!n) assert.equal(s.near.length, 0); const l = Math.min(...s.blocks.map((b) => b.x - b.w / 2)), r = Math.max(...s.blocks.map((b) => b.x + b.w / 2)); for (const q of s.near) assert.ok(q.x > r ? q.x - q.w / 2 - r > 1.6 : l - q.x - q.w / 2 > 1.6, `${d}/${n} too close`); }
  assert.deepEqual(G.siteOf(20270101, 3), G.siteOf(20270101, 3)); assert.notDeepEqual(G.siteOf(20270101, 3).blocks, G.siteOf(20270102, 3).blocks);
});
test('the server finds the same score from the moves', () => { for (const [seed, skill, r] of [[20261230, 1, 3], [20261231, 0.7, 5]]) { const S = play(seed, skill, r); assert.ok(S.over); assert.ok(S.stats.sites > 2); const R = G.replay(seed, S.moves()); assert.ok(R.over); assert.equal(R.score, S.score); assert.deepEqual(R.stats, S.stats); assert.ok(G.looksHuman(R)); } });
test('doing nothing costs a life when time runs out, and the same building comes back', () => { const S = G.createRun({ seed: 20261230 }), n = S.site.secs; rest(S, (n + 1) * 60); assert.equal(S.lives, 2); assert.equal(S.phase, 'lost'); rest(S, 120); assert.equal(S.phase, 'work'); assert.equal(S.n, 0); });
test('the ball on the neighbour costs a life, once per blow', () => {
  let S = null, seen = 0; for (let seed = 1; seed < 30 && !seen; seed++) { S = G.createRun({ seed, onEvent: (k) => { if (k === 'ouch') seen++; } }); const P = G.createPilot({ skill: 1, rand: rnd(seed) }); while (S.n < 1 && !S.over) S.step(1 / 60, P(S, 1 / 60)); if (S.over || !S.near.length) continue; const lives = S.lives, q = S.near[0]; rest(S, 120, { x: 0, y: 11 }); for (let i = 0; i < 400 && !seen; i++) S.step(1 / 60, { x: q.x - 3 * Math.cos(i / 9), y: 7 }); if (seen) assert.equal(S.lives, lives - 1); } assert.equal(seen, 1);
});
test('a hand that leaps from side to side at every picture is refused', () => { const S = G.createRun({ seed: 9 }); let i = 0; while (!S.over && i++ < 20000) S.step(1 / 60, { x: i % 2 ? 9 : -9, y: 8 }); assert.ok(S.over); assert.equal(G.looksHuman(S), false); });
