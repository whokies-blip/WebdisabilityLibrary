import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatedHand, describeHand, handsFromResult, handDistance, SIM_ASPECT } from '../src/core/hands.js';

const hand = (o) => describeHand(simulatedHand({ x: 0.5, y: 0.5, ...o }), 'right', 1, SIM_ASPECT);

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

/** The same hand as another camera would give it: landmarks are shares of the width and of the height. */
const seenBy = (lm, aspect) => lm.map((p) => ({ x: 0.5 + ((p.x - 0.5) * SIM_ASPECT) / aspect, y: p.y, z: (p.z * SIM_ASPECT) / aspect }));
const SHAPES = { portrait: 3 / 4, '4:3': 4 / 3, wide: 16 / 9, 'very wide': 21 / 9 };

test('the shape of the camera image changes no measure', () => {
  const poses = { open: [0, 0, 0, 0, 0], fist: [1, 1, 1, 1, 1], peace: [1, 0, 0, 1, 1], point: [1, 0, 1, 1, 1] };
  for (const [name, curl] of Object.entries(poses)) {
    const lm = simulatedHand({ x: 0.5, y: 0.5, curl }), ref = describeHand(lm, 'right', 1, SIM_ASPECT);
    assert.equal(ref.gesture, name);
    for (const [shape, aspect] of Object.entries(SHAPES)) {
      const h = describeHand(seenBy(lm, aspect), 'right', 1, aspect);
      assert.equal(h.gesture, name, `${name}, ${shape}`);
      assert.equal(h.count, ref.count, `${name}, ${shape}`);
      for (const k of ['size', 'pinch', 'spread']) assert.ok(Math.abs(h[k] - ref[k]) < 1e-9, `${name}, ${shape}, ${k}`);
      for (const k of Object.keys(ref.curl)) assert.ok(Math.abs(h.curl[k] - ref.curl[k]) < 1e-6, `${name}, ${shape}, curl ${k}`);
      assert.ok(Math.abs(handDistance(h, 4, 8) - handDistance(ref, 4, 8)) < 1e-9);
    }
  }
});

test('thumb, index and middle finger count as three on a wide camera', () => {
  const lm = simulatedHand({ x: 0.5, y: 0.5, curl: [0, 0, 0, 1, 1] });
  for (const aspect of Object.values(SHAPES)) assert.equal(describeHand(seenBy(lm, aspect), 'right', 1, aspect).count, 3);
});

test('landmarks and palm position stay shares of the image, for drawing', () => {
  const lm = seenBy(simulatedHand({ x: 0.3, y: 0.6 }), 16 / 9), [h] = handsFromResult({ landmarks: [lm], handedness: [[{ categoryName: 'Left', score: 0.9 }]] }, 16 / 9);
  assert.equal(h.side, 'right'); assert.equal(h.aspect, 16 / 9);
  h.landmarks.forEach((p, i) => { assert.ok(Math.abs(p.x - (1 - lm[i].x)) < 1e-12); assert.equal(p.y, lm[i].y); });
});

test('a thumb held out close to the index still counts: three, the French way', () => {
  const open = simulatedHand({ x: 0.5, y: 0.5, curl: [0, 0, 0, 1, 1] }), lm = open.map((p) => ({ ...p })), h = () => describeHand(lm, 'right', 1, SIM_ASPECT); assert.equal(h().count, 3);
  const far = handDistance(h(), 4, 9); for (const k of [3, 4]) for (const a of ['x', 'y']) lm[k][a] += (lm[2][a] - lm[k][a]) * (k === 4 ? 0.22 : 0.1); assert.ok(handDistance(h(), 4, 9) < far); assert.equal(h().count, 3); assert.equal(describeHand(simulatedHand({ x: 0.5, y: 0.5, curl: [1, 0, 0, 1, 1] }), 'right', 1, SIM_ASPECT).count, 2);
});
