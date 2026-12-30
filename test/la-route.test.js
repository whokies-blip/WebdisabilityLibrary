import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuiz, hide, BANNERS, SIDES } from '../hautlamain/src/route-quiz.js';
import { POOL, CAPITALS, FLAGS, ORDERS, EVENTS } from '../hautlamain/src/route-pool.js';
import * as R from '../hautlamain/src/route-run.js';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { fingersOf, createCounter } from '../hautlamain/src/kit-hand.js';
import { describeHand, simulatedHand, SIM_ASPECT } from '../src/core/hands.js';

test('every written question has three different answers in both languages, short enough to read while running', () => {
  const seen = new Set(); for (const l of POOL) { const p = l.split('|'); assert.equal(p.length, 6, l); assert.match(p[0], /^[123]$/); assert.ok(p[1].length < 60 && p[2].length < 60, l); assert.ok(!seen.has(p[1]), l); seen.add(p[1]); for (const k of [0, 1]) { const a = p.slice(3).map((x) => x.split(' = ')).map((x) => x[k] ?? x[0]); assert.equal(new Set(a).size, 3, l); assert.ok(a.every((x) => x.length < 27), l); } assert.ok(/[?…:]$/.test(p[1]), l); }
  assert.ok(POOL.length > 250); for (const l of CAPITALS) { const p = l.split('|'); assert.ok(p.length === 5 || p.length === 6, l); assert.notEqual(p[2], p[5]); } for (const l of FLAGS) assert.match(l, /^[^|]+\|[^|]+\|[vhxo+]\|(#[0-9a-f]{6} ?){2,3}\|[123]$/); for (const o of ORDERS) assert.deepEqual([...o.list].sort((a, b) => a[2] - b[2]), o.list); assert.deepEqual([...EVENTS].sort((a, b) => a[0] - b[0]), EVENTS);
});
test('thousands of questions: always one right door, and the sums are right', () => {
  const value = (s) => { const [a, b] = s.split(' = '), e = a.replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/'); return b === '?' ? Function(`return ${e}`)() : null; }, n = (o) => +o.t[0].replace('−', '-').replace(',', '.'); let sums = 0, rows = 0, sets = 0; const kinds = new Set();
  for (let s = 0; s < 260; s++) { const Q = createQuiz(1e8 + s * 7177); for (let i = 0; i < 44; i++) {
    const q = Q.at(i); kinds.add(q.kind); assert.equal(new Set(q.opts.map((o) => JSON.stringify(o))).size, 3); assert.ok(q.good >= 0 && q.good < 3 && q.time > 2.5 && q.time < 14); assert.equal(q.ask.length, 2); assert.equal('good' in hide(q), false);
    if (q.kind === 'sum' && / = \?$/.test(q.ask[0])) { sums++; assert.equal(n(q.opts[q.good]), value(q.ask[0]), q.ask[0]); } const hole = /^(\d+) \+ \? = (\d+)$/.exec(q.ask[0]); if (hole) assert.equal(n(q.opts[q.good]), hole[2] - hole[1]); const pc = /^(\d+) % de (\d+)/.exec(q.ask[0]); if (pc) assert.equal(n(q.opts[q.good]), (pc[1] * pc[2]) / 100);
    if (q.ask[1] === 'Which row goes from smallest to largest?') { rows++; q.opts.forEach((o, k) => assert.equal(o.s.every((x, j) => !j || x.z > o.s[j - 1].z), k === q.good)); } if (q.ask[1].startsWith('How many') && q.show) assert.ok(q.show.s.length >= n(q.opts[q.good])); if (q.ask[1].startsWith('Where are there')) assert.equal(q.opts.reduce((b, o, k) => (o.d.length > q.opts[b].d.length ? k : b), 0), q.good); if (q.ask[1].startsWith('Which one is exactly')) assert.deepEqual(q.opts[q.good], q.show); if (q.opts[0].f !== undefined) assert.ok(q.ask[1].endsWith(`${BANNERS[q.opts[q.good].f].en}?`));
    if (q.chain?.i === 0) { sets++; const [a, b, c] = [q, Q.at(i + 1), Q.at(i + 2)]; assert.deepEqual([b.chain.i, c.chain.i], [1, 2]); assert.equal(new Set([a.good, b.good, c.good]).size, 3); assert.deepEqual(c.chain.done, [a.good, b.good]); if (/smallest number/.test(q.ask[1])) assert.ok(n(q.opts[a.good]) < n(q.opts[b.good]) && n(q.opts[b.good]) < n(q.opts[c.good])); }
  } } assert.ok(sums > 500 && rows > 50 && sets > 800); assert.deepEqual([...kinds].sort(), ['know', 'order', 'shape', 'sum']); assert.ok(SIDES.length === 5);
});
const until = (S, f, inp = () => ({ x: 0 }), max = 60 * 90) => { for (let i = 0; i < max; i++) { if (f(S)) return true; S.step(R.TICK, inp(S)); } return false; };
test('nothing is final before the door: one may change fingers, and still fingers dash', () => {
  const S = R.createRun({ seed: 123456789 }); until(S, () => S.phase === 'ask'); const good = S.q.good + 1, bad = (good % 3) + 1; until(S, () => S.dash, () => ({ x: bad })); assert.equal(S.lane, bad); assert.ok(S.asked < 1.4); S.step(R.TICK, { x: good }); assert.equal(S.dash, false); until(S, () => S.phase !== 'ask', () => ({ x: good })); assert.equal(S.phase, 'right'); assert.equal(S.lives, 3); assert.ok(S.score > 100);
  until(S, () => S.phase === 'ask', () => ({ x: good })); until(S, () => S.asked > 3 || S.phase !== 'ask', () => ({ x: good })); assert.equal(S.dash, false, 'fingers left up from the last question do not hurry');
});
test('no answer, or a wrong one, costs a heart; three and it is over', () => { const S = R.createRun({ seed: 987654321 }); const why = []; const T = R.createRun({ seed: 987654321, onEvent: (k, d) => { if (k === 'wrong') why.push(d.late); } }); assert.ok(until(T, () => T.over)); assert.deepEqual(why, [true, true, true]); assert.equal(T.score, 0); until(S, () => S.phase === 'wrong', () => ({ x: S.phase === 'ask' ? ((S.q.good + 1) % 3) + 1 : 0 })); assert.equal(S.lives, 2); });
test('a pause changes the question', () => { const S = R.createRun({ seed: 555555555 }); until(S, () => S.phase === 'ask'); const q = S.q; S.resume(); assert.equal(S.q, null); until(S, () => S.phase === 'ask'); assert.notEqual(S.q, q); assert.equal(S.lives, 3); });
test('the server plays the same run again, and each ticket draws its own questions', async () => {
  for (const skill of [0.7, 0.95]) { const S = R.createRecordedRun({ seed: 314159265 }), P = R.createPilot({ skill, seed: 3 }); for (let i = 0; i < 60 * 900 && !S.over; i++) S.advance(1 / 60, P(S, 1 / 60)); assert.ok(S.over); const X = R.replay(314159265, S.moves()); assert.equal(X.score, S.score); assert.equal(X.dist, S.dist); assert.ok(R.looksHuman(X)); }
  let clock = Date.UTC(2027, 0, 5, 12); const service = createService({ store: memoryStore(), now: () => clock }), me = await service.signup({ name: 'Zoé', consent: true }), a = await service.ticket(), b = await service.ticket(), sa = R.seedOf(a.ticket), sb = R.seedOf(b.ticket); assert.notEqual(sa, sb); for (const s of [sa, sb]) assert.ok(Number.isInteger(s) && s >= 1e8 && s < 9e8);
  const S = R.createRecordedRun({ seed: sa }), P = R.createPilot({ skill: 0.85, seed: 9 }); for (let i = 0; i < 60 * 900 && !S.over; i++) S.advance(1 / 60, P(S, 1 / 60)); clock += S.t * 1000 + 2000; const moves = Buffer.from(S.moves()).toString('base64'); const r = await service.score({ code: me.code, ticket: a.ticket, moves, game: 'route' }); assert.equal(r.score, S.score); assert.equal(r.rank, 1);
  assert.ok(R.replay(sb, S.moves()).score < S.score, 'the answers of one run are worth nothing on another ticket'); const seeds = new Set(); for (let i = 0; i < 300; i++) seeds.add(R.seedOf((await service.ticket()).ticket)); assert.equal(seeds.size, 300);
});
test('one, two, three fingers; the thumb alone counts as one; a fist or an open hand is thinking', () => {
  const h = (curl) => describeHand(simulatedHand({ x: 0.5, y: 0.5, curl }), 'right', 1, SIM_ASPECT); assert.deepEqual([[1, 1, 1, 1, 1], [1, 0, 1, 1, 1], [1, 0, 0, 1, 1], [1, 0, 0, 0, 1], [0, 0, 0, 1, 1], [0, 0, 0, 0, 0]].map((c) => fingersOf(h(c))), [0, 1, 2, 3, 3, 0]); assert.equal(fingersOf(null), 0);
  const c = createCounter(); for (let i = 0; i < 4; i++) c.step(h([1, 0, 1, 1, 1]), 1 / 60); for (let i = 0; i < 4; i++) c.step(h([1, 0, 0, 1, 1]), 1 / 60); assert.equal(c.n, 0, 'fingers one goes through do not count'); for (let i = 0; i < 12; i++) c.step(h([1, 0, 0, 0, 1]), 1 / 60); assert.equal(c.n, 3);
});

test('no game keeps a line open to the server: nothing runs, and nothing is paid, while people play', async () => {
  const fs = await import('node:fs'), at = (p) => new URL(`../hautlamain/${p}`, import.meta.url), src = fs.readdirSync(at('src')).filter((f) => /\.(js|html)$/.test(f)).map((f) => fs.readFileSync(at(`src/${f}`), 'utf8')).join('\n'); assert.doesNotMatch(src, /WebSocket|data-mode=/); assert.deepEqual(fs.readdirSync(at('api')), ['index.js']); const V = JSON.parse(fs.readFileSync(at('vercel.json'), 'utf8')); assert.deepEqual(Object.keys(V.functions), ['api/index.js']); assert.doesNotMatch(JSON.stringify(V), /wss:/);
});
test('a castle put online before the mode was removed is erased with its account, and only that one', async () => {
  const store = memoryStore(), S = createService({ store }), a = await S.signup({ name: 'Ada', consent: true }), b = await S.signup({ name: 'Bob', consent: true }), id = (c) => c.replace(/-/g, '').slice(0, 6), A = id(a.code), B = id(b.code); for (const k of [`castles/${A}/aaa111~1~x~cw.json`, `castles/${B}/bbb222~1~x~cw.json`, `sieges/aaa111/${B}~1~2~9~1~x.json`, `sieges/bbb222/${A}~1~2~9~1~x.json`, 'sieges/bbb222/OTHERS~0~3~9~1~x.json']) await store.put(k, {});
  await S.remove({ code: a.code }); assert.deepEqual([...await store.list('castles/'), ...await store.list('sieges/')], [`castles/${B}/bbb222~1~x~cw.json`, 'sieges/bbb222/OTHERS~0~3~9~1~x.json']);
});
