import test from 'node:test';
import assert from 'node:assert/strict';
import { RidgeRegression, solveSPD } from '../src/core/regression.js';
import { OneEuroFilter } from '../src/core/filters.js';
import { GazeModel } from '../src/core/model.js';
import { RAW_KEYS, RAW_INDEX, extractFeatures } from '../src/core/features.js';

// Deterministic PRNG so tests are reproducible.
function rng(seed = 42) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());

test('solveSPD solves a small system', () => {
  const x = solveSPD([[4, 1], [1, 3]], [1, 2]);
  assert.ok(Math.abs(x[0] - 1 / 11) < 1e-9);
  assert.ok(Math.abs(x[1] - 7 / 11) < 1e-9);
});

test('ridge regression recovers a linear mapping', () => {
  const r = rng(1);
  const X = [];
  const Y = [];
  for (let i = 0; i < 200; i++) {
    const a = r() * 10, b = r() * 5, c = r();
    X.push([a, b, c]);
    Y.push([2 * a - b + 3, 0.5 * c + 1]);
  }
  const reg = new RidgeRegression(1e-6).fit(X, Y);
  const [y0, y1] = reg.predict([4, 2, 0.5]);
  assert.ok(Math.abs(y0 - 9) < 1e-4, `got ${y0}`);
  assert.ok(Math.abs(y1 - 1.25) < 1e-4, `got ${y1}`);
  const copy = RidgeRegression.fromJSON(JSON.parse(JSON.stringify(reg.toJSON())));
  assert.deepEqual(copy.predict([1, 1, 1]), reg.predict([1, 1, 1]));
});

test('One Euro filter reduces jitter on a still signal', () => {
  const r = rng(2);
  const f = new OneEuroFilter({ minCutoff: 0.5, beta: 0.001 });
  let rawVar = 0, outVar = 0;
  for (let i = 0; i < 300; i++) {
    const noise = gauss(r) * 20;
    const out = f.filter(500 + noise, i * 33);
    if (i > 50) {
      rawVar += noise ** 2;
      outVar += (out - 500) ** 2;
    }
  }
  assert.ok(outVar < rawVar / 5, `filtered variance ${outVar} vs raw ${rawVar}`);
});

/** Fake eye features for a person looking at (fx, fy), with tracker noise. */
function fakeRaw(fx, fy, r, noise = 0.01) {
  const raw = new Float64Array(RAW_KEYS.length);
  const set = (k, v) => (raw[RAW_INDEX[k]] = v + gauss(r) * noise);
  set('rIx', (fx - 0.5) * 0.3);
  set('lIx', (fx - 0.5) * 0.3);
  set('rIy', (fy - 0.5) * 0.12);
  set('lIy', (fy - 0.5) * 0.12);
  set('rLid', 0.3 + fy * 0.4);
  set('lLid', 0.3 + fy * 0.4);
  set('rOpen', 0.28 - fy * 0.05);
  set('lOpen', 0.28 - fy * 0.05);
  set('bsH', (fx - 0.5) * 0.8);
  set('bsV', (0.5 - fy) * 0.8);
  set('faceX', 0.5);
  set('faceY', 0.45);
  set('faceScale', 0.15);
  set('noseX', (fx - 0.5) * 0.2);
  set('noseY', (fy - 0.5) * 0.2);
  set('yaw', (fx - 0.5) * 0.3);
  set('pitch', (fy - 0.5) * 0.2);
  return raw;
}

test('GazeModel learns screen positions from calibration samples', () => {
  const r = rng(3);
  const model = new GazeModel({ mode: 'eyes' });
  const pts = [[0.5, 0.5], [0.1, 0.1], [0.5, 0.1], [0.9, 0.1], [0.9, 0.5], [0.9, 0.9], [0.5, 0.9], [0.1, 0.9], [0.1, 0.5]];
  pts.forEach(([fx, fy], i) => {
    for (let k = 0; k < 30; k++) model.addSample(fakeRaw(fx, fy, r), fx, fy, i);
    // a few garbage samples (blink / glance) that outlier rejection should drop
    for (let k = 0; k < 3; k++) model.addSample(fakeRaw(r(), r(), r, 0.2), fx, fy, i);
  });
  model.fit();
  let err = 0;
  const tests = [[0.3, 0.3], [0.7, 0.6], [0.2, 0.8], [0.6, 0.2]];
  for (const [fx, fy] of tests) {
    const p = model.predict(fakeRaw(fx, fy, r, 0));
    err += Math.hypot(p.fx - fx, p.fy - fy);
  }
  err /= tests.length;
  assert.ok(err < 0.05, `mean error ${err}`);

  // Serialisation round-trip.
  const copy = GazeModel.fromJSON(JSON.parse(JSON.stringify(model.toJSON())));
  const a = model.predict(fakeRaw(0.4, 0.4, r, 0));
  const b = copy.predict(fakeRaw(0.4, 0.4, r, 0));
  assert.ok(Math.hypot(a.fx - b.fx, a.fy - b.fy) < 1e-3);
});

test('head pointer mode also calibrates', () => {
  const r = rng(4);
  const model = new GazeModel({ mode: 'head' });
  [[0.1, 0.1], [0.9, 0.1], [0.5, 0.5], [0.1, 0.9], [0.9, 0.9]].forEach(([fx, fy], i) => {
    for (let k = 0; k < 20; k++) model.addSample(fakeRaw(fx, fy, r, 0.003), fx, fy, i);
  });
  model.fit();
  const p = model.predict(fakeRaw(0.3, 0.7, r, 0));
  assert.ok(Math.hypot(p.fx - 0.3, p.fy - 0.7) < 0.06, JSON.stringify(p));
});

test('fromJSON rejects incompatible data', () => {
  assert.equal(GazeModel.fromJSON(null), null);
  assert.equal(GazeModel.fromJSON({ version: 1, keys: ['x'], samples: [] }), null);
});

test('extractFeatures: iris moving toward the inner corner changes ix', () => {
  const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  // right eye (image left): outer 33 at x=.35, inner 133 at x=.45
  Object.assign(lm[33], { x: 0.35, y: 0.4 });
  Object.assign(lm[133], { x: 0.45, y: 0.4 });
  Object.assign(lm[159], { x: 0.4, y: 0.385 });
  Object.assign(lm[145], { x: 0.4, y: 0.415 });
  // left eye: inner 362 at .55, outer 263 at .65
  Object.assign(lm[362], { x: 0.55, y: 0.4 });
  Object.assign(lm[263], { x: 0.65, y: 0.4 });
  Object.assign(lm[386], { x: 0.6, y: 0.385 });
  Object.assign(lm[374], { x: 0.6, y: 0.415 });
  Object.assign(lm[1], { x: 0.5, y: 0.5 });
  Object.assign(lm[10], { x: 0.5, y: 0.25 });
  Object.assign(lm[152], { x: 0.5, y: 0.7 });
  const at = (dx) => {
    Object.assign(lm[468], { x: 0.4 + dx, y: 0.4 });
    Object.assign(lm[473], { x: 0.6 + dx, y: 0.4 });
    return extractFeatures(lm, null, null).raw;
  };
  const centre = at(0);
  const moved = at(0.02);
  assert.ok(Math.abs(centre[RAW_INDEX.rIx]) < 1e-9);
  assert.ok(moved[RAW_INDEX.rIx] > 0.1);
  assert.ok(moved[RAW_INDEX.lIx] < -0.1, 'left eye axis points the other way');
  assert.ok(Math.abs(centre[RAW_INDEX.rLid] - 0.5) < 1e-9);
});

test('head mouse: moving the head left moves the pointer left, up moves it up', async () => {
  const { headToScreen, headCenterFrom } = await import('../src/core/features.js');
  const raw = (x, y) => {
    const r = new Float64Array(RAW_KEYS.length);
    r[RAW_INDEX.noseTipX] = x;
    r[RAW_INDEX.noseTipY] = y;
    r[RAW_INDEX.faceScale] = 0.15;
    return r;
  };
  const center = headCenterFrom([raw(0.5, 0.5), raw(0.501, 0.499), raw(0.499, 0.5)]);
  const mid = headToScreen(raw(0.5, 0.5), center);
  assert.ok(Math.abs(mid.fx - 0.5) < 0.02 && Math.abs(mid.fy - 0.5) < 0.02);
  // Person moves to THEIR left = towards the right of the (non-mirrored) camera image.
  assert.ok(headToScreen(raw(0.54, 0.5), center).fx < 0.3, 'pointer goes left');
  assert.ok(headToScreen(raw(0.46, 0.5), center).fx > 0.7, 'pointer goes right');
  assert.ok(headToScreen(raw(0.5, 0.46), center).fy < 0.3, 'pointer goes up');
  assert.ok(headToScreen(raw(0.5, 0.54), center).fy > 0.7, 'pointer goes down');
  assert.ok(headToScreen(raw(0.54, 0.5), center, { invertX: true }).fx > 0.7, 'invert option');
  const slow = headToScreen(raw(0.51, 0.5), center, { sensitivity: 0.5 });
  const fast = headToScreen(raw(0.51, 0.5), center, { sensitivity: 2 });
  assert.ok(0.5 - fast.fx > 0.5 - slow.fx, 'sensitivity scales the movement');
});

test('address bar: typed text becomes a URL or a search', async () => {
  const { toUrl } = await import('../src/gazeaccess.js');
  assert.equal(toUrl('google.fr'), 'https://google.fr');
  assert.equal(toUrl('www.lemonde.fr/politique'), 'https://www.lemonde.fr/politique');
  assert.equal(toUrl('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(toUrl('meteo paris'), 'https://www.google.com/search?q=meteo%20paris');
  assert.equal(toUrl('javascript://x%0aalert(1)'), 'https://www.google.com/search?q=javascript%3A%2F%2Fx%250aalert(1)');
  assert.equal(toUrl('  '), null);
});

test('PoseReader: degrees from the person point of view, direction learnt from the nose', async () => {
  const { PoseReader } = await import('../src/core/pose.js');
  // A camera whose matrix yaw has the "wrong" sign: + when the person turns right.
  const p = new PoseReader();
  let last;
  for (let i = 0; i < 200; i++) {
    const a = Math.sin(i / 10) * 0.5; // person's right when > 0
    last = p.read({ yaw: a, pitch: 0, noseX: -a * 0.8, noseY: 0.4 }, null);
  }
  const a = Math.sin(199 / 10) * 0.5;
  assert.ok(Math.abs(last.yaw - a * 180 / Math.PI) < 1, `yaw ${last.yaw}`);
  // Roll from the eye corners: right eye (image left) lower = tilt to the right.
  const lm = [];
  lm[33] = { x: 0.4, y: 0.55 };
  lm[263] = { x: 0.6, y: 0.45 };
  assert.ok(Math.abs(p.read({ yaw: 0, pitch: 0, noseX: 0, noseY: 0.4 }, lm, 1).roll - 26.6) < 0.5);
  // Mouse: pointer on the right of the screen = person's right.
  assert.ok(p.read({ noseX: 0.9, noseY: 0.5 }, null, 1, true).yaw > 50);
});
