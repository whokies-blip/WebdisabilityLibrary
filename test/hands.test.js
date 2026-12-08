import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatedHand, describeHand } from '../src/core/hands.js';

const hand = (o) => describeHand(simulatedHand({ x: 0.5, y: 0.5, ...o }), 'right');

test('simulated hand: gestures and finger count', () => {
  const open = hand({ curl: [0, 0, 0, 0, 0] });
  assert.equal(open.gesture, 'open');
  assert.equal(open.count, 5);
  assert.ok(Object.values(open.curl).every((c) => c < 0.15), JSON.stringify(open.curl));
  const fist = hand({ curl: [1, 1, 1, 1, 1] });
  assert.equal(fist.gesture, 'fist');
  assert.equal(fist.count, 0);
  assert.ok(['index', 'middle', 'ring', 'pinky'].every((k) => fist.curl[k] > 0.8), JSON.stringify(fist.curl));
  assert.equal(hand({ curl: [1, 0, 0, 1, 1] }).gesture, 'peace');
  assert.equal(hand({ curl: [1, 0, 1, 1, 1] }).gesture, 'point');
  assert.equal(hand({ curl: [0, 1, 1, 1, 1], thumbUp: true }).gesture, 'thumbs-up');
  for (let n = 1; n <= 4; n++) {
    const curl = [1, n >= 1 ? 0 : 1, n >= 2 ? 0 : 1, n >= 3 ? 0 : 1, n >= 4 ? 0 : 1];
    assert.equal(hand({ curl }).count, n, `count ${n}`);
  }
});

test('simulated hand: thumb touching each finger, mirrored coordinates', () => {
  for (let k = 1; k <= 4; k++) {
    const h = describeHand(simulatedHand({ x: 0.5, y: 0.5, curl: [0, 0.45, 0.45, 0.45, 0.45].map((v, i) => (i === k ? 0.45 : 0)), touch: k, touchAmount: 1 }));
    const tip = [8, 12, 16, 20][k - 1];
    const d = Math.hypot(h.landmarks[4].x - h.landmarks[tip].x, h.landmarks[4].y - h.landmarks[tip].y) / h.size;
    assert.ok(d < 0.05, `finger ${k}: ${d}`);
  }
  // Mirrored: a hand on the left of the camera image is on the right of the screen.
  const h = describeHand(simulatedHand({ x: 0.2, y: 0.5 }));
  assert.ok(h.x > 0.7, String(h.x));
  const spread = hand({ spread: 2 }).spread;
  assert.ok(spread > hand({}).spread + 10);
});
