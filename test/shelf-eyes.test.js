import test from 'node:test';
import assert from 'node:assert/strict';
import { shownFingers } from '../showcase/shelf-eyes.js';

/** An upright right hand in a square image, then stored as a camera of the given shape would. up: thumb, index, middle, ring, little finger. */
function hand(up, aspect = 1, flip = false) {
  const base = [[0.42, 0.62], [0.43, 0.5], [0.5, 0.49], [0.56, 0.5], [0.61, 0.53]], P = [[0.5, 0.75]];
  up.forEach((on, i) => { const [x, y] = base[i]; for (let k = 0; k < 4; k++) P.push(i === 0 ? (on ? [x - 0.05 * k, y - 0.03 * k] : [x + 0.03 * k, y - 0.01 * k]) : on ? [x, y - 0.07 * k] : [x, y - [0, 0.05, 0, -0.04][k]]); });
  return P.map(([x, y]) => ({ x: 0.5 + (x - 0.5) / aspect, y: flip ? 1 - y : y, z: 0 }));
}
for (const aspect of [3 / 4, 4 / 3, 16 / 9]) test(`fingers are counted the same way on a ${aspect.toFixed(2)} camera`, () => {
  for (const [up, n] of [[[0, 1, 0, 0, 0], 1], [[0, 1, 1, 0, 0], 2], [[0, 1, 1, 1, 0], 3], [[1, 1, 1, 0, 0], 3], [[1, 1, 1, 1, 1], 5], [[0, 0, 0, 0, 0], 0]]) assert.equal(shownFingers(hand(up, aspect), aspect).n, n, up.join());
});
test('a hand hanging down answers nothing', () => assert.equal(shownFingers(hand([0, 1, 1, 0, 0], 16 / 9, true), 16 / 9).n, 0));
