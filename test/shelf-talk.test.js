import test from 'node:test';
import assert from 'node:assert/strict';
import { createTalk, TIMES } from '../showcase/shelf-talk.js';

/** Plays a scene at 20 images per second. steps: [seconds, product or '', sign, in the basket zone] */
function play(steps) {
  const rows = new Map(), states = []; let t = 0;
  const talk = createTalk({ onRecord: (r) => rows.set(r.id, r), onChange: () => states.push(talk.state) });
  for (const [s, p, sign = '', basket = false] of steps) for (let i = 0; i < s * 20; i++) talk.see({ held: p ? [{ pid: p, basket }] : [], sign }, t += 50);
  return { talk, rows: [...rows.values()], states };
}

test('put back, one finger: too expensive, then thumb up: won back', () => {
  const { rows, states } = play([[2, 'bottle'], [2, ''], [1.6, '', '1'], [1, ''], [1.6, '', 'up']]);
  assert.deepEqual(states, ['held', 'ask', 'help', 'end']);
  assert.equal(rows.length, 1); assert.deepEqual([rows[0].out, rows[0].reason, rows[0].saved], ['back', 'price', true]);
});
test('two and three fingers, and the thumb as the first finger', () => {
  for (const [s, r] of [['2', 'info'], ['3', 'model'], ['up', 'price']]) assert.equal(play([[2, 'cup'], [2, ''], [1.6, '', s]]).rows[0].reason, r);
});
test('put in the basket: bought, no question', () => {
  const { rows, states } = play([[2, 'cup'], [0.5, 'cup', '', true], [2, '']]);
  assert.deepEqual(states, ['held', 'end']); assert.equal(rows[0].out, 'bought');
});
test('a product hidden for a moment is not put back', () => {
  const { rows, states } = play([[2, 'cup'], [1, ''], [2, 'cup'], [1.1, ''], [1, 'cup']]);
  assert.deepEqual(states, ['held']); assert.equal(rows.length, 0);
});
test('hidden a little too long: the question goes away and nothing counts as put back', () => {
  const { rows, talk } = play([[2, 'cup'], [2, ''], [2, 'cup']]);
  assert.equal(talk.state, 'held'); assert.equal(rows.filter((r) => r.out === 'back').length, 0);
});
test('a product seen for an instant asks nothing', () => assert.deepEqual(play([[0.3, 'cup'], [3, '']]).states, []));
test('the open hand that has just let go of the product is not a "no thanks"', () => {
  assert.equal(play([[2, 'cup'], [5, '', '5']]).talk.state, 'ask');
  // …even when it is missed on one image, or misread on another
  assert.equal(play([[2, 'cup'], [2, '', '5'], [0.05, ''], [2, '', '5'], [0.05, '', '3'], [2, '', '5']]).talk.state, 'ask');
  assert.equal(play([[2, 'cup'], [2, '', '5'], [0.6, ''], [1.6, '', '5']]).rows[0].reason, 'declined');
});
test('a sign shown too briefly, or changing, does not answer', () => {
  assert.equal(play([[2, 'cup'], [2, ''], [0.9, '', '1'], [0.9, '', '2'], [0.9, '', '1']]).talk.state, 'ask');
});
test('one missed image does not restart the count', () => assert.equal(play([[2, 'cup'], [2, ''], [0.7, '', '2'], [0.1, ''], [0.7, '', '2']]).rows[0].reason, 'info'));
test('the thumb that answered "1" does not also accept the help', () => {
  const { rows, talk } = play([[2, 'cup'], [2, ''], [5, '', 'up']]);
  assert.equal(talk.state, 'help'); assert.equal(rows[0].saved, false);
});
test('raising one finger in front of the help changes nothing', () => assert.equal(play([[2, 'cup'], [2, ''], [1.6, '', '2'], [1, ''], [3, '', '1']]).talk.state, 'help'));
test('nobody answers: written down as silent, back to the start', () => {
  const { rows, talk } = play([[2, 'cup'], [TIMES.ask / 1000 + 3, '']]);
  assert.equal(rows[0].reason, 'silent'); assert.equal(talk.state, 'idle');
});
test('one product after another: the first one counts as put back', () => {
  const { rows, talk } = play([[2, 'cup'], [2, 'book']]);
  assert.equal(rows.length, 1); assert.deepEqual([rows[0].pid, rows[0].out], ['cup', 'back']); assert.equal(talk.pid, 'book');
});
test('a hand making a sign holds nothing: a product seen behind it does not restart the visit', () => {
  const { rows, talk } = play([[2, 'cup'], [2, ''], [1.6, '', '1'], [1, ''], [1.5, 'cell phone', 'up']]);
  assert.equal(talk.state, 'end'); assert.equal(rows.length, 1); assert.equal(rows[0].saved, true);
});
