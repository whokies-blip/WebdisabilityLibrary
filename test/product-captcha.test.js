import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProductRunner, zoneDist } from '../src/captcha/product.js';
import { createProductChallenge, createChallenge, verifyResponse, createMemoryNonceStore, readChallenge } from '../server/headtrack-captcha.js';

const SECRET = 'test-secret-0123456789abcdef';
const CAMPAIGN = { id: 'demo', brand: 'Acme', title: 'Gourde 750 ml', tagline: 'Froid 24 h' };
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const face = (x, y) => ({ face: true, nose: { x, y }, scale: 0.15 });

/** A head that turns smoothly towards a target (with a little sway), then holds still. */
function drive(runner, target, { ms = 1500, t0 = 1000 } = {}) {
  const L = runner.layout;
  let t = t0, v;
  for (let i = 0; i < 10; i++) v = runner.update((t += 33), face(0.5, 0.5));
  // Nose position that puts the card on the target (gains of ProductRunner).
  const nx = 0.5 - ((target.x - L.start.x) / runner.gainX) * 0.15;
  const ny = 0.5 + ((target.y - L.start.y) / runner.gainY) * 0.15;
  const steps = Math.round(ms / 33);
  for (let i = 1; i <= steps && runner.phase === 'drag'; i++) {
    const k = Math.min(1, i / (steps * 0.55));
    const ease = k < 1 ? 0.5 - Math.cos(Math.PI * k) / 2 : 1;
    const sway = Math.sin(Math.PI * k) * 0.006;
    v = runner.update((t += 33), face(0.5 + (nx - 0.5) * ease, 0.5 + (ny - 0.5) * ease + sway));
  }
  return v;
}

test('product challenge: signed layout, two targets on opposite sides', () => {
  const ch = createProductChallenge({ secret: SECRET, campaign: CAMPAIGN });
  assert.equal(ch.kind, 'product');
  assert.equal(ch.product.title, 'Gourde 750 ml');
  const p = readChallenge(ch.token, SECRET);
  assert.deepEqual(p.layout, ch.layout);
  assert.equal(p.campaign, 'demo');
  assert.ok(Math.sign(ch.layout.ok.x - 0.5) === -Math.sign(ch.layout.visit.x - 0.5));
});

test('the head moves the card; held on ✓ it passes, and the server accepts it once', async () => {
  const ch = createProductChallenge({ secret: SECRET, campaign: CAMPAIGN });
  const r = new ProductRunner(ch.layout, { holdMs: ch.holdMs });
  const v = drive(r, ch.layout.ok);
  assert.equal(v.phase, 'ok');
  assert.ok(zoneDist(r.pos, ch.layout.ok) < ch.layout.ok.r);
  const response = enc({ v: 1, kind: 'product', token: ch.token, ...r.answer });
  const nonces = createMemoryNonceStore();
  const res = await verifyResponse(response, { secret: SECRET, nonces });
  assert.equal(res.success, true, JSON.stringify(res));
  assert.equal(res.campaign, 'demo');
  assert.equal((await verifyResponse(response, { secret: SECRET, nonces })).reason, 'already-used');
});

test('held on the brand target, the card opens the product sheet; coming back restarts at A', () => {
  const ch = createProductChallenge({ secret: SECRET, campaign: CAMPAIGN });
  const r = new ProductRunner(ch.layout);
  assert.equal(drive(r, ch.layout.visit).phase, 'visit');
  assert.equal(r.answer, null);
  r.restart();
  assert.equal(r.phase, 'neutral');
  assert.deepEqual(r.pos, ch.layout.start);
  assert.equal(drive(r, ch.layout.ok, { t0: 9000 }).phase, 'ok');
  assert.equal(r.answer.visited, 1);
});

test('server: refuses the brand target, jumps, robotic lines and the wrong kind of token', async () => {
  const ch = createProductChallenge({ secret: SECRET, campaign: CAMPAIGN });
  const L = ch.layout;
  // Ended on the brand target (the browser lied about which target it was).
  const r = new ProductRunner(L);
  drive(r, L.visit);
  const path = r.path.slice();
  const last = path[path.length - 1][0];
  let res = await verifyResponse(enc({ v: 1, kind: 'product', token: ch.token, path, in: last - 700, ok: last }), { secret: SECRET });
  assert.equal(res.reason, 'visit-target');

  // A bot: straight line at constant speed, then holds.
  const line = [];
  for (let i = 0; i <= 30; i++) line.push([i * 33, +(L.start.x + (L.ok.x - L.start.x) * (i / 30)).toFixed(3), +(L.start.y + (L.ok.y - L.start.y) * (i / 30)).toFixed(3)]);
  for (let i = 1; i <= 25; i++) line.push([990 + i * 33, L.ok.x, L.ok.y]);
  res = await verifyResponse(enc({ v: 1, kind: 'product', token: ch.token, path: line, in: 990, ok: 990 + 25 * 33 }), { secret: SECRET });
  assert.equal(res.reason, 'robotic');

  // Teleport: start, then straight on the target.
  const jump = [[0, L.start.x, L.start.y], ...Array.from({ length: 40 }, (_, i) => [33 + i * 33, L.ok.x, L.ok.y])];
  res = await verifyResponse(enc({ v: 1, kind: 'product', token: ch.token, path: jump, in: 33, ok: 33 + 39 * 33 }), { secret: SECRET });
  assert.equal(res.reason, 'jump');

  // A gestures token can't be used for a product answer, and the other way round.
  const g = createChallenge({ secret: SECRET });
  res = await verifyResponse(enc({ v: 1, kind: 'product', token: g.token, path: line, in: 990, ok: 1815 }), { secret: SECRET });
  assert.equal(res.reason, 'wrong-kind');
  res = await verifyResponse(enc({ v: 1, token: ch.token, steps: [], trace: [] }), { secret: SECRET });
  assert.equal(res.reason, 'wrong-kind');
});
