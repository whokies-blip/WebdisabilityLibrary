import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GESTURES, fingerStates, pickGestures, expandGestures } from '../src/captcha/gestures.js';
import { ChallengeRunner, downsample } from '../src/captcha/runner.js';
import { fakeHand, signalsFromResults } from '../src/captcha/trackers.js';
import { createChallenge, verifyResponse, createMemoryNonceStore, readChallenge, GESTURE_CATEGORIES } from '../server/headtrack-captcha.js';

const SECRET = 'test-secret-0123456789abcdef';
const neutral = { nose: { x: 0.5, y: 0.5 }, scale: 0.15 };
const face = (over = {}) => ({
  face: true, faceCount: 1, nose: { x: 0.5, y: 0.5 }, scale: 0.15,
  blend: { smile: 0.02, jawOpen: 0.02, browUp: 0.02, blinkL: 0.03, blinkR: 0.03 }, hand: null, ...over,
});

test('server and client know the same gestures', () => {
  assert.deepEqual(Object.keys(GESTURE_CATEGORIES).sort(), Object.keys(GESTURES).sort());
  for (const [id, cat] of Object.entries(GESTURE_CATEGORIES)) assert.equal(GESTURES[id].cat, cat, id);
});

test('finger states from hand landmarks', () => {
  const open = fingerStates(fakeHand([1, 1, 1, 1, 1]));
  assert.ok(open.thumb && open.index && open.middle && open.ring && open.pinky);
  const v = fingerStates(fakeHand([0, 1, 1, 0, 0]));
  assert.deepEqual([v.thumb, v.index, v.middle, v.ring, v.pinky], [false, true, true, false, false]);
  const up = fingerStates(fakeHand('up'));
  assert.ok(up.thumbUp);
  assert.ok(!fingerStates(fakeHand([1, 1, 1, 1, 1])).thumbUp);
});

test('hand gestures score 1 only for their own pose', () => {
  const poses = { 'open-hand': [1, 1, 1, 1, 1], peace: [0, 1, 1, 0, 0], point: [0, 1, 0, 0, 0], 'thumbs-up': 'up' };
  for (const [id, shape] of Object.entries(poses)) {
    const s = face({ hand: { landmarks: fakeHand(shape) } });
    for (const other of Object.keys(poses)) {
      const score = GESTURES[other].score(s, neutral);
      if (other === id) assert.equal(score, 1, `${id} should match itself`);
      else assert.ok(score < 1, `${id} pose must not pass ${other} (${score})`);
    }
  }
});

test('head and face scores', () => {
  // Turning to the person's left moves the nose to the right of the (unmirrored) image.
  assert.ok(GESTURES['turn-left'].score(face({ nose: { x: 0.56, y: 0.5 } }), neutral) >= 1);
  assert.equal(GESTURES['turn-right'].score(face({ nose: { x: 0.56, y: 0.5 } }), neutral), 0);
  assert.ok(GESTURES['look-up'].score(face({ nose: { x: 0.5, y: 0.46 } }), neutral) >= 1);
  assert.ok(GESTURES.smile.score(face({ blend: { smile: 0.8, jawOpen: 0, browUp: 0, blinkL: 0, blinkR: 0 } })) >= 1);
  // Both eyes closed is a blink, not a wink.
  assert.ok(GESTURES['wink-left'].score(face({ blend: { smile: 0, jawOpen: 0, browUp: 0, blinkL: 0.9, blinkR: 0.9 } })) < 1);
  assert.ok(GESTURES['wink-left'].score(face({ blend: { smile: 0, jawOpen: 0, browUp: 0, blinkL: 0.9, blinkR: 0.05 } })) >= 1);
});

test('pickGestures mixes categories and never repeats', () => {
  for (let k = 0; k < 200; k++) {
    const g = pickGestures(3);
    assert.equal(new Set(g).size, 3);
    assert.equal(new Set(g.map((id) => GESTURES[id].cat)).size, 3);
  }
  assert.ok(pickGestures(3, ['face']).every((id) => GESTURES[id].cat === 'face'));
  assert.deepEqual(expandGestures('smile, head').sort(), ['look-down', 'look-up', 'smile', 'turn-left', 'turn-right'].sort());
});

/** Simulates a person: neutral face, then each gesture ramping up, held, then released. */
function perform(runner, steps, { t0 = 1000, reaction = 400, hold = 800 } = {}) {
  let t = t0;
  let v;
  const frame = (s) => {
    v = runner.update(t, s);
    t += 33;
  };
  for (let i = 0; i < 15; i++) frame(face());
  for (const id of steps) {
    const start = t;
    while (t - start < reaction) frame(face());
    for (let k = 1; k <= 8; k++) frame(poseFor(id, k / 8));
    const on = t;
    while (t - on < hold) frame(poseFor(id, 1));
    for (let k = 7; k >= 0; k--) frame(poseFor(id, k / 8));
  }
  return v;
}

function poseFor(id, a) {
  const b = { smile: 0.02, jawOpen: 0.02, browUp: 0.02, blinkL: 0.03, blinkR: 0.03 };
  const nose = { x: 0.5, y: 0.5 };
  let hand = null;
  switch (id) {
    case 'turn-left': nose.x += 0.07 * a; break;
    case 'turn-right': nose.x -= 0.07 * a; break;
    case 'look-up': nose.y -= 0.05 * a; break;
    case 'look-down': nose.y += 0.05 * a; break;
    case 'smile': b.smile = 0.9 * a; break;
    case 'open-mouth': b.jawOpen = 0.7 * a; break;
    case 'raise-eyebrows': b.browUp = 0.8 * a; break;
    case 'wink-left': b.blinkL = 0.95 * a; break;
    case 'wink-right': b.blinkR = 0.95 * a; break;
    default:
      if (a >= 0.5) hand = { landmarks: fakeHand({ 'open-hand': [1, 1, 1, 1, 1], peace: [0, 1, 1, 0, 0], point: [0, 1, 0, 0, 0], 'thumbs-up': 'up' }[id]) };
  }
  return face({ nose, blend: b, hand });
}

test('runner: a person doing the gestures passes, with a trace', () => {
  const steps = ['turn-left', 'smile', 'peace'];
  const r = new ChallengeRunner(steps);
  const v = perform(r, steps);
  assert.equal(v.phase, 'done');
  assert.equal(r.trace.length, 3);
  for (const [i, s] of r.trace.entries()) {
    assert.equal(s.g, steps[i]);
    assert.ok(s.on - s.shown >= 300);
    assert.ok(s.ok - s.on >= 600);
  }
});

test('runner: holding one pose does not pass the next step', () => {
  const r = new ChallengeRunner(['smile', 'open-mouth']);
  let t = 0;
  for (let i = 0; i < 15; i++) r.update((t += 33), face());
  // Smile and open mouth together, the whole time.
  let v;
  for (let i = 0; i < 200; i++) v = r.update((t += 33), face({ blend: { smile: 0.9, jawOpen: 0.7, browUp: 0, blinkL: 0, blinkR: 0 } }));
  // The smile started after the first instruction, so step 1 passes. Step 2 (open mouth) was
  // already being done when it was shown, and the smile was never released: it must not pass.
  assert.equal(v.step, 1);
  assert.equal(v.phase, 'step');
  assert.equal(v.armed, false);
});

test('runner: time out', () => {
  const r = new ChallengeRunner(['smile'], { stepTimeoutMs: 2000 });
  let t = 0;
  let v;
  for (let i = 0; i < 120; i++) v = r.update((t += 33), face());
  assert.equal(v.phase, 'failed');
  assert.equal(v.reason, 'timeout');
});

test('downsample keeps the peak', () => {
  const d = downsample([0, 0.1, 0.3, 0.6, 1.2, 0.9, 0.4, 0.2, 0.1, 0, 0, 0], 5);
  assert.equal(d.length, 5);
  assert.ok(d.includes(1.2));
});

test('signals from MediaPipe results', () => {
  const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  lm[33] = { x: 0.43, y: 0.45 };
  lm[263] = { x: 0.57, y: 0.45 };
  const cats = [{ categoryName: 'mouthSmileLeft', score: 0.8 }, { categoryName: 'mouthSmileRight', score: 0.6 }, { categoryName: 'eyeBlinkLeft', score: 0.9 }];
  const s = signalsFromResults({ faceLandmarks: [lm], faceBlendshapes: [{ categories: cats }] }, null);
  assert.equal(s.face, true);
  assert.ok(Math.abs(s.blend.smile - 0.7) < 1e-9);
  assert.ok(Math.abs(s.scale - 0.14) < 1e-9);
  assert.equal(s.blend.blinkL, 0.9);
  assert.equal(signalsFromResults({ faceLandmarks: [] }, null).face, false);
});

// ---- Server ----

function answerFor(ch, steps = ch.steps) {
  const r = new ChallengeRunner(steps);
  perform(r, steps);
  return Buffer.from(JSON.stringify({ v: 1, token: ch.token, steps, trace: r.trace })).toString('base64url');
}

/** Pretend the challenge was issued `ms` ago (the server checks the trace is not longer than real time). */
function issuedAgo(ch, ms) {
  const [data] = ch.token.split('.');
  const p = JSON.parse(Buffer.from(data, 'base64url').toString());
  p.iat -= ms;
  const d2 = Buffer.from(JSON.stringify(p)).toString('base64url');
  return d2; // unsigned: used to check that tampering is refused
}

test('server: a genuine answer passes once', async (t) => {
  const realNow = Date.now;
  t.after(() => (Date.now = realNow));
  const ch = createChallenge({ secret: SECRET, steps: 3 });
  assert.equal(ch.steps.length, 3);
  assert.ok(readChallenge(ch.token, SECRET));
  const response = answerFor(ch);
  Date.now = () => realNow() + 20000; // the person took ~20 s
  const nonces = createMemoryNonceStore();
  const ok = await verifyResponse(response, { secret: SECRET, nonces });
  assert.equal(ok.success, true, JSON.stringify(ok));
  const again = await verifyResponse(response, { secret: SECRET, nonces });
  assert.deepEqual([again.success, again.reason], [false, 'already-used']);
});

test('server: refuses tampering, wrong secret, expiry and bots', async (t) => {
  const realNow = Date.now;
  t.after(() => (Date.now = realNow));
  const ch = createChallenge({ secret: SECRET, steps: 3, gestures: ['head', 'face'] });
  const later = () => realNow() + 20000;

  // Answer submitted instantly: the trace says ~10 s passed, but it didn't.
  assert.equal((await verifyResponse(answerFor(ch), { secret: SECRET })).reason, 'too-fast');

  Date.now = later;
  assert.equal((await verifyResponse(answerFor(ch), { secret: 'another-secret-0123456789' })).reason, 'bad-signature');
  assert.equal((await verifyResponse('not base64 json', { secret: SECRET })).reason, 'malformed');

  // Choosing easier gestures than the ones issued.
  const easy = ['smile', 'smile', 'smile'];
  assert.equal((await verifyResponse(answerFor(ch, easy), { secret: SECRET })).reason, 'wrong-steps');

  // Changing the signed payload (e.g. pushing back the expiry).
  const forged = { ...ch, token: `${issuedAgo(ch, 60000)}.${ch.token.split('.')[1]}` };
  assert.equal((await verifyResponse(answerFor(forged), { secret: SECRET })).reason, 'bad-signature');

  // A script that sets scores straight to 1 with no movement in between.
  const good = JSON.parse(Buffer.from(answerFor(ch), 'base64url').toString());
  const robot = structuredClone(good);
  robot.trace[0].s = [0, 0, 1, 1, 1, 1];
  assert.equal((await verifyResponse(Buffer.from(JSON.stringify(robot)).toString('base64url'), { secret: SECRET })).reason, 'no-motion');
  // Reacting faster than a human.
  const quick = structuredClone(good);
  quick.trace[1].on = quick.trace[1].shown + 20;
  assert.equal((await verifyResponse(Buffer.from(JSON.stringify(quick)).toString('base64url'), { secret: SECRET })).reason, 'too-fast');
  // Not holding the gesture.
  const brief = structuredClone(good);
  brief.trace[2].ok = brief.trace[2].on + 100;
  assert.equal((await verifyResponse(Buffer.from(JSON.stringify(brief)).toString('base64url'), { secret: SECRET })).reason, 'not-held');

  // Expired.
  Date.now = () => realNow() + 10 * 60 * 1000;
  assert.equal((await verifyResponse(answerFor(ch), { secret: SECRET })).reason, 'expired');
});

test('server: requires a real secret', () => {
  assert.throws(() => createChallenge({ secret: 'short' }), /secret/);
});
