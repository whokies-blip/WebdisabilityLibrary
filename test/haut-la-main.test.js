import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrack, createRun, createRecordedRun, replay, looksHuman, packMove, unpackMove, pilot, dailySeed, readChallenge, writeChallenge, RULES } from '../showcase/haut-la-main-run.js';

const still = { steer: 0, duck: 0, fingers: null, hand: null };
const play = (seed, input, seconds, log = []) => { const S = createRun({ seed, onEvent: (k, d) => log.push([k, d]) }); for (let i = 0; i < seconds * 60 && !S.over; i++) S.step(1 / 60, input(S)); return S; };
const SEEDS = [1, 7, 20261229, 20270101, 424242, 999999937];

test('the same seed gives the same tunnel, another seed another one', () => {
  const shape = (s) => { const T = createTrack(s); T.until(200); return JSON.stringify([T.obstacles, T.orbs]); };
  assert.equal(shape(20261229), shape(20261229));
  assert.notEqual(shape(20261229), shape(20261230));
  assert.equal(dailySeed(new Date(2027, 0, 5)), 20270105);
});

test('every tunnel is fair', () => {
  for (const s of SEEDS) {
    const T = createTrack(s); T.until(400);
    let lastN = null;
    T.obstacles.forEach((o, i) => {
      const p = T.obstacles[i - 1];
      if (p) { assert.ok(o.t - p.t > 0.8, `${s}: ${o.t - p.t} s between two obstacles`); assert.ok(o.z > p.z); }
      if (p && o.t - p.t < 1.05 && p.free && o.free) assert.equal(o.free, p.free, 'no jump from one side to the other in under a second');
      if (o.n != null) { assert.notEqual(o.n, lastN, 'a hand left as it is never opens the next door'); lastN = o.n; }
      if (o.label && o.label !== 'fist') { const [a, b] = o.label.split(/[+−]/).map(Number); assert.equal(o.label.includes('+') ? a + b : o.label.includes('−') ? a - b : a, o.n, o.label); }
    });
    for (const b of T.orbs) assert.ok(Math.hypot(b.x, b.y) < 3.1, 'orbs stay inside the tunnel');
    assert.deepEqual([...new Set(T.obstacles.map((o) => o.kind))].sort(), ['bar', 'combo', 'door', 'wall']);
  }
});

test('playing right never hurts, doing nothing ends the run after three hits', () => {
  for (const s of SEEDS) {
    const S = play(s, pilot, 240);
    assert.equal(S.stats.hits, 0); assert.ok(!S.over && S.world.i >= 6 && S.score > 20000, `${s}: ${S.score}`);
    const log = [], idle = play(s, () => still, 60, log);
    assert.ok(idle.over && idle.t < 15 && idle.lives === 0);
    assert.equal(log.filter(([k]) => k === 'hit').length, 3);
  }
});

test('a human player, half a second late on everything, reaches the fourth world', () => {
  for (const s of SEEDS) {
    const queue = [];
    const S = play(s, (S) => { queue.push(pilot(S)); return queue.length > 30 ? queue.shift() : still; }, 95);
    assert.ok(S.world.i >= 3, `${s}: world ${S.world.i + 1}, ${S.stats.hits} hits`);
  }
});

test('fingers passing by open nothing, a steady hand does', () => {
  const S = createRun({ seed: 3 }), door = S.track.obstacles[0];
  assert.equal(door.n, 5);
  while (door.t - S.t > 2) S.step(1 / 60, still);
  for (const f of [5, 5, 5, 5, 4, 5, 5, 5, 3]) S.step(1 / 60, { ...still, fingers: f });
  assert.equal(door.open, false);
  for (let i = 0; i < 9; i++) S.step(1 / 60, { ...still, fingers: 5 });
  assert.equal(door.open, true); assert.equal(door.perfect, true);
});

test('orbs need the hand, and a full gauge smashes everything', () => {
  const noHand = play(5, (S) => ({ ...pilot(S), hand: null }), 60);
  assert.equal(noHand.stats.orbs, 0);
  const S = play(5, (S) => (S.hyperT > 0.1 ? still : pilot(S)), 120);
  assert.ok(S.stats.hypers >= 1 && S.stats.smashed >= 1); assert.equal(S.stats.hits, 0);
});

test('a challenge link keeps its data and refuses anything else', () => {
  const c = { seed: 20261229, score: 12450, dist: 1312.7, name: 'Zoé & Léo' };
  assert.deepEqual(readChallenge(writeChallenge(c)), { ...c, dist: 1312, name: 'Zoé  Léo' });
  assert.equal(readChallenge('1~2~3~<img onerror=x>').name, 'img onerror=x');
  for (const bad of ['', null, 'x', '1~2', '-1~2~3~a', '1~2~3', '99999999999~1~1~a']) assert.equal(readChallenge(bad), null);
  assert.equal(readChallenge('1~2~3~%E0%A4%A').name, '');
  assert.equal(RULES.lives, 3);
});

/** A clumsy player: late by `late` frames, on a screen with uneven frames. */
function human(seed, late, seconds, pauses = 0) {
  const S = createRecordedRun({ seed }), queue = [];
  for (let i = 0; i < seconds * 60 && !S.over; i++) {
    const q = pilot(S), w = Math.sin(i / 9) * 0.07; queue.push({ ...q, steer: q.steer + w, hand: { x: q.hand.x + w, y: q.hand.y } });
    if (pauses && i % 700 === 699) S.askResume();
    S.advance([0.007, 0.016, 0.034][i % 3], queue.length > late ? queue.shift() : still);
  }
  return S;
}
test('a run played again from its moves gives exactly the same score', () => {
  for (const s of SEEDS) {
    const S = human(s, 34, 200, 1); assert.ok(S.over || S.t > 60);
    const R = replay(s, S.moves());
    assert.deepEqual([R.score, R.over, R.lives, R.stats], [S.score, S.over, S.lives, S.stats]);
    assert.ok(Math.abs(R.t - S.t) < 0.02); assert.ok(looksHuman(R));
    assert.notEqual(replay(s + 1, S.moves()).score, S.score, 'the moves only fit their own tunnel');
  }
});
test('moves survive being written down, broken ones never crash', () => {
  for (const m of [{ steer: -1, duck: 0, fingers: 0, hand: null }, { steer: 0.37, duck: 1, fingers: 5, hand: { x: -1, y: 0.99 } }, { ...still, steer: 0 }]) assert.deepEqual(unpackMove(packMove(m)), m);
  const wild = Uint8Array.from({ length: 5000 }, (_, i) => (i * 7919) % 256), S = replay(9, wild); assert.ok(Number.isFinite(S.score) && S.over);
  assert.equal(replay(9, new Uint8Array(0)).over, false);
});
test('pausing cannot be used as a shield, and a machine is not a human', () => {
  const all = Uint8Array.from({ length: 5 * 30 * 60 }, (_, i) => [100, 128, 7, 100, 100][i % 5]); assert.ok(replay(4, all).over);
  const S = createRecordedRun({ seed: 4 }); for (let i = 0; i < 60 * 60; i++) S.advance(1 / 60, pilot(S)); assert.equal(looksHuman(S), false);
});
