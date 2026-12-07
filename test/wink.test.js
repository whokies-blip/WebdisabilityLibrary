import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WinkDetector } from '../src/core/wink.js';

// Feeds frames every 33 ms; f(t) returns [left, right] openness. Returns the fired events.
function run(f, ms = 2000, holdMs = 1000) {
  const d = new WinkDetector();
  const fired = [];
  for (let t = 0; t <= 300; t += 33) d.update(0.3, 0.3, t, holdMs); // learn the open level
  for (let t = 333; t <= 333 + ms; t += 33) {
    const [L, R] = f(t - 333);
    const r = d.update(L, R, t, holdMs);
    if (r.fire) fired.push({ eye: r.eye, t: t - 333 });
  }
  return fired;
}

test('steady left wink fires once after holdMs', () => {
  const fired = run(() => [0.03, 0.3]);
  assert.equal(fired.length, 1);
  assert.equal(fired[0].eye, 'left');
  assert.ok(fired[0].t >= 990 && fired[0].t < 1100);
});

test('right wink fires as right', () => {
  assert.deepEqual(run(() => [0.3, 0.03]).map((e) => e.eye), ['right']);
});

test('lid flicker and a squinting other eye do not restart the countdown', () => {
  const fired = run((t) => {
    const flicker = Math.floor(t / 33) % 9 === 4; // one noisy frame every 300 ms
    return [flicker ? 0.2 : 0.04, 0.19 + 0.02 * Math.sin(t / 50)]; // other eye squints (~65 %)
  });
  assert.equal(fired.length, 1);
  assert.ok(fired[0].t < 1200, `fired at ${fired[0].t}`);
});

test('a short blink of the other eye during the wink is tolerated', () => {
  const fired = run((t) => [0.03, t > 400 && t < 560 ? 0.03 : 0.3]);
  assert.equal(fired.length, 1);
});

test('normal blinks never fire', () => {
  assert.equal(run((t) => (t % 600 < 150 ? [0.03, 0.04] : [0.3, 0.3]), 4000).length, 0);
});

test('a wink shorter than holdMs does not fire', () => {
  assert.equal(run((t) => (t < 600 ? [0.03, 0.3] : [0.3, 0.3])).length, 0);
});

test('releasing the eye before firing then winking again restarts', () => {
  const fired = run((t) => (t < 500 || (t > 900 && t < 2100) ? [0.03, 0.3] : [0.3, 0.3]), 2500);
  assert.equal(fired.length, 1);
  assert.ok(fired[0].t > 1800);
});
