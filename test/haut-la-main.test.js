import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrack, createRun, pilot, dailySeed, readChallenge, writeChallenge, RULES } from '../showcase/haut-la-main-run.js';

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
