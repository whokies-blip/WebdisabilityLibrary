import test from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { createHandler } from '../hautlamain/lib/http.js';
import { createRun, createRecordedRun, createPilot, createPlan, replay, looksHuman, packMove, unpackMove, zoneOf, RULES } from '../hautlamain/src/tour-run.js';

const T0 = Date.UTC(2026, 11, 30, 9), still = { hand: { x: 1, y: -0.6 }, closed: false }, noise = (s) => () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; };
/** A player with slow reflexes, who stops grabbing after `stop` seconds. */
function play(seed, stop, { skill = 0.8, lag = 12, dt = () => 1 / 60 } = {}) { const S = createRecordedRun({ seed }), P = createPilot({ skill, noise: noise(seed) }), q = []; for (let i = 0; i < 60 * 400 && !S.over; i++) { const d = dt(); q.push(P(S, d)); S.advance(d, S.t < stop && q.length > lag ? q.shift() : still); } assert.ok(S.over); return S; }
/** Puts blocks on the tower without a hand: [offset, …] from the middle of the floor below. */
function build(offsets, seed = 5) { const ev = [], S = createRun({ seed, onEvent: (k, d) => ev.push([k, d]) }); for (const off of offsets) { S.step(1 / 60, still); const b = S.block; Object.assign(b, { state: 'drop', x: S.topX + off, y: S.tower.length + 0.01, vx: 0, vy: 1, wind: 0, kind: 'floor', w: 3 }); S.step(1 / 60, still); } return { S, ev, kinds: ev.map((e) => e[0]) }; }

test('everyone gets the same blocks from the same seed', () => {
  const a = createPlan(20261230), b = createPlan(20261230), c = createPlan(20261231), list = (p) => Array.from({ length: 60 }, (_, i) => p(i)); assert.deepEqual(list(a), list(b)); assert.notDeepEqual(list(a), list(c));
  for (const s of [1, 2, 3, 20270101]) { const l = list(createPlan(s)); assert.ok(l.slice(0, 7).every((x) => x.kind === 'floor') && l.slice(0, 10).every((x) => !x.wind), 'a quiet start'); assert.ok(l.some((x) => x.kind === 'steel') && l.some((x) => x.kind === 'gold') && l.some((x) => x.wind)); assert.ok(l[50].limit < l[5].limit); }
});
test('a run played again gives the same score, whatever the rhythm of the pictures', () => {
  for (let k = 0; k < 24; k++) { const r = noise(k + 9), S = play(700 + k, 10 + k * 2, { skill: 0.3 + (k % 7) / 10, dt: () => 0.02 + 0.014 * r() }), R = replay(700 + k, S.moves()); assert.deepEqual([R.score, R.dist, R.t, R.over], [S.score, S.dist, S.t, true]); assert.ok(looksHuman(R)); }
});
test('moves survive the trip', () => { for (const m of [{ hand: { x: -1, y: 1 }, closed: true }, { hand: { x: 0.37, y: -0.52 }, closed: false }, { hand: { x: 0, y: 0 }, closed: null }, { hand: null, closed: null }]) assert.deepEqual(unpackMove(packMove(m)), m); assert.ok(packMove(still, true)[2] & 128); });
test('perfect drops line up, multiply the points and cement the tower', () => {
  const { S, kinds, ev } = build([0, 0.1, -0.1, 0.12, 0.05]); assert.equal(S.floors, 5); assert.ok(S.tower.every((b) => b.x === S.tower[0].x)); assert.equal(S.mult, 5); assert.equal(S.base, 4); assert.equal(kinds.filter((k) => k === 'cement').length, 1); const pts = ev.filter((e) => e[0] === 'land').map((e) => e[1].pts); assert.ok(pts[3] > 2 * pts[0]);
});
test('too much weight on one side: what is above the weak floor falls, one life', () => {
  const { S, kinds, ev } = build([0, 0.9, 0.9, 0.9]); assert.ok(kinds.includes('fall')); const f = ev.find((e) => e[0] === 'fall')[1]; assert.equal(f.side, 1); assert.ok(f.lost.length > 1); assert.equal(S.lives, RULES.lives - 1); assert.equal(S.floors + f.lost.length, 4); assert.equal(S.dist, 3);
  const back = build([0, 0.9, -0.9, 0.3]); assert.ok(!back.kinds.includes('fall'), 'balanced on the other side'); const held = build([0, 0, 0, 0, 0.9, 0.9, 0.9, 0.9]); assert.ok(held.S.floors >= 4, 'cement never falls'); assert.ok(held.kinds.includes('fall'));
});
test('a block that misses or waits too long costs a life; three and it is over', () => {
  const miss = build([0, 6]); for (let i = 0; i < 200; i++) miss.S.step(1 / 60, still); assert.deepEqual(miss.ev.find((e) => e[0] === 'miss')[1], { why: 'beside' });
  const S = createRun({ seed: 3 }); for (let i = 0; i < 60 * 60 && !S.over; i++) S.step(1 / 60, still); assert.ok(S.over); assert.equal(S.why, 'late'); assert.equal(S.score, 0); assert.ok(S.t > 20, 'the first blocks leave time to learn');
});
test('a cemented tower gives a lost life back; zones follow the height', () => { const { S, ev } = build([0, 6]); for (let i = 0; i < 200; i++) S.step(1 / 60, still); assert.equal(S.lives, 2); for (let k = 0; k < 4; k++) { Object.assign(S.block, { state: 'drop', x: S.topX, y: S.tower.length + 0.01, vx: 0, vy: 1, wind: 0 }); S.step(1 / 60, still); } assert.equal(S.lives, 3); assert.ok(ev.some((e) => e[0] === 'cement' && e[1].life)); assert.deepEqual([0, 9, 10, 20, 35, 50, 99].map(zoneOf), [0, 0, 1, 2, 3, 4, 4]); });
test('no hand for a moment: the block stays in the fingers', () => { const S = createRun({ seed: 8 }), P = createPilot({ skill: 1 }); for (let i = 0; i < 600 && S.block?.state !== 'held'; i++) S.step(1 / 60, P(S, 1 / 60)); for (let i = 0; i < 30; i++) S.step(1 / 60, { hand: null, closed: null }); assert.equal(S.block.state, 'held'); });

test('the tower has its own leaderboard, for the same account', async () => {
  const c = { t: T0 }, store = memoryStore(), s = createService({ store, now: () => c.t }), zoe = await s.signup({ name: 'Zoé', consent: true });
  for (let k = 0; k < 12; k++) { // runs of every length: moves are written differently in each game
    const t = await s.ticket(), S = play(+t.day, 6 + k * 2.3, { skill: 0.5 + k / 30 }), send = (o = {}) => s.score({ game: 'tour', code: zoe.code, ticket: t.ticket, moves: Buffer.from(S.moves()).toString('base64'), ...o });
    if (!k) await assert.rejects(send(), (e) => e.code === 'run_refused', 'sent before the time such a run takes'); c.t += S.t * 1000 + 1000; const r = await send(); assert.equal(r.score, S.score); assert.equal(r.rank, 1);
    if (!k) { await assert.rejects(send({ game: 'chess' }), (e) => e.code === 'bad_request'); await assert.rejects(send({ game: 'tunnel' }), (e) => e.code === 'run_refused'); await assert.rejects(send({ game: '__proto__' }), (e) => e.code === 'bad_request'); }
  }
  c.t += 6000; const tour = await s.board({ game: 'tour' }), tunnel = await s.board({}); assert.deepEqual(tour.today.rows.map((r) => r.n), ['Zoé']); assert.ok(tour.today.rows[0].d >= 1); assert.equal(tunnel.today.total, 0); assert.equal((await store.list('tour/')).length, 1);
  await s.remove({ code: zoe.code }); assert.equal((await store.list('tour/')).length, 0); assert.equal((await s.board({ game: 'tour' })).today.total, 0);
});
test('the web address says which game', async () => { const h = createHandler(() => memoryStore()), get = async (q) => (await h(new Request(`http://x/api/board${q}`))).status; assert.deepEqual([await get(''), await get('?game=tour'), await get('?game=tunnel'), await get('?game=other')], [200, 200, 200, 400]); });
test('a hand that is always there first is not a person', () => { const S = createRecordedRun({ seed: 11 }); S.reactions.push(0.2, 0.2, 0.2, 0.21, 0.2); assert.equal(looksHuman(S), false); });
