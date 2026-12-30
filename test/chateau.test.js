import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../hautlamain/src/chateau-run.js';
import * as D from '../hautlamain/src/chateau-day.js';
import { POOL } from '../hautlamain/src/chateau-pool.js';
const rnd = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
const fire = (Q, kind, [x, y, act]) => { const v = C.launch(x, y); Q.shoot(kind, v.vx, v.vy); for (let i = 0; i < 360 && !Q.still && Q.ghosts; i++) { if (act && kind !== 'ball' && i === Math.round(act * 60)) Q.power(); Q.step(1 / 60); } };
const KIND = { a: 'ball', p: 'split', o: 'bomb' };

test('a castle is written and read the same way, and refuses what cannot be built', () => {
  const l = C.readCastle('cw70cwc0aw74oo90ew95'); assert.equal(C.writeCastle(l), 'cw70cwc0aw74oo90ew95'); assert.equal(C.checkCastle(l), null);
  assert.equal(C.checkCastle([...l, { k: 'e', m: 'w', x: 9, y: 0 }]), 'overlap'); assert.equal(C.checkCastle([...l, { k: 'e', m: 'w', x: 19, y: 0 }]), 'piece'); assert.equal(C.checkCastle([...l, { k: 'o', m: 's', x: 0, y: 0 }]), 'piece'); assert.equal(C.checkCastle([...l, { k: 'constructor', m: 'w', x: 0, y: 0 }]), 'piece'); assert.equal(C.checkCastle(l.filter((p) => p.k !== 'o')), 'ghosts'); assert.equal(C.checkCastle(l.slice(0, 2)), 'size');
});
test('every castle stands by itself, and falls with the cannonballs given', () => {
  assert.equal(new Set(POOL.map((l) => l.split('|')[1])).size, POOL.length);
  for (let i = 0; i < POOL.length; i += 3) { const [, code, kinds, par, sol] = POOL[i].split('|'), l = C.readCastle(code); assert.equal(C.checkCastle(l), null, code); const Q = C.createSiege(l), shots = sol.split(';').map((s) => s.split(',').map(Number)); assert.ok(Q.moved < 0.1, `${code} ${Q.moved}`); assert.equal(Q.still, true); assert.ok(shots.length <= kinds.length); assert.equal(+par, shots.length); shots.forEach((s, k) => fire(Q, KIND[kinds[k]], s)); assert.equal(Q.ghosts, 0, `${i} ${code}`); }
});
test('the castles of a day are the same for everyone, and get harder', () => { const a = C.castlesOf(20261230, POOL), b = C.castlesOf(20261230, POOL), at = (c) => POOL.findIndex((l) => l.split('|')[1] === C.writeCastle(c.pieces)); assert.deepEqual(a, b); assert.equal(a.length, 10); for (let i = 1; i < 10; i++) assert.ok(at(a[i]) > at(a[i - 1])); assert.notDeepEqual(C.castlesOf(20261231, POOL), a); });
test('the server finds the same score from the moves, and quickly', () => { for (const [seed, skill, r] of [[20261230, 1, 3], [20261231, 0.85, 5], [77, 0.6, 9]]) { const S = D.createRecordedRun({ seed }), P = D.createPilot({ skill, rand: rnd(r) }); while (!S.over && S.t < 600) S.advance(1 / 60, P(S, 1 / 60)); assert.ok(S.over); const t = performance.now(), R = D.replay(seed, S.moves()); assert.ok(performance.now() - t < 6000); assert.equal(R.over, true); assert.equal(R.score, S.score); assert.deepEqual(R.stats, S.stats); assert.ok(D.looksHuman(R)); } });
test('second pinch: the blue ball becomes three, the bomb goes off, the grey ball does nothing; once only', () => {
  for (const [kind, n] of [['split', 3], ['bomb', 0], ['ball', 1]]) { const Q = C.createSiege(C.readCastle('cw70cwc0aw74oo90')), v = C.launch(-2, -2); Q.shoot(kind, v.vx, v.vy); for (let i = 0; i < 20; i++) Q.step(1 / 60); assert.equal(Q.power(), kind !== 'ball'); assert.equal(Q.balls.length, n); assert.equal(Q.power(), false); assert.equal(Q.balls.length, n); }
});
test('three balls wasted cost a heart, and the same castle is tried again', () => { const S = D.createRun({ seed: 20261230 }), go = (m, n = 1) => { for (let i = 0; i < n && !S.over; i++) S.step(1 / 60, m); }, off = { x: 0, y: 0, on: false }, code = C.writeCastle(S.castles[0].pieces); for (let life = 3; life > 0; life--) { assert.equal(S.lives, life); for (let k = 0; k < 3; k++) { while (S.phase !== 'aim' || S.wait > 0) go(off); go({ x: 1, y: -0.4, on: true }, 12); go({ x: 1, y: -0.4, on: false }); assert.equal(S.phase, 'fly'); } while (S.phase === 'fly') go(off); } assert.equal(S.over, true); assert.equal(S.n, 0); assert.equal(S.score, 0); assert.equal(C.writeCastle(S.castles[0].pieces), code); });
test('the hand leaving does not shoot', () => { const S = D.createRun({ seed: 4 }); for (let i = 0; i < 20; i++) S.step(1 / 60, { x: -2, y: 0, on: true }); S.step(1 / 60, { x: -2, y: 0, on: false, away: true }); assert.equal(S.shots, 0); assert.equal(S.phase, 'aim'); });
