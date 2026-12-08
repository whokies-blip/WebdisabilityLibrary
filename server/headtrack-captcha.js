/**
 * HeadTrack.js movement CAPTCHA: server side (Node 18+, no dependencies).
 *
 *   import { createChallenge, verifyResponse, createMemoryNonceStore } from './headtrack-captcha.js';
 *
 *   // GET /captcha/challenge
 *   res.json(createChallenge({ secret: process.env.HEADTRACK_CAPTCHA_SECRET }));
 *
 *   // When the form is posted
 *   const result = await verifyResponse(req.body['headtrack-captcha-response'], { secret, nonces });
 *   if (!result.success) return res.status(400).send('Captcha failed: ' + result.reason);
 *
 * The challenge (which gestures, in which order, until when) is signed with your secret, so the
 * browser can't choose easy gestures or reuse an old challenge. The answer carries a short trace
 * of each gesture (timing and a few detection scores, never an image), which is checked against
 * what a person in front of a camera produces. See docs/captcha.md for what this does and does not
 * protect against.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/** Gesture ids and their category. Keep in sync with src/captcha/gestures.js. */
export const GESTURE_CATEGORIES = {
  'turn-left': 'head', 'turn-right': 'head', 'look-up': 'head', 'look-down': 'head',
  smile: 'face', 'open-mouth': 'face', 'raise-eyebrows': 'face', 'wink-left': 'face', 'wink-right': 'face',
  'open-hand': 'hands', peace: 'hands', 'thumbs-up': 'hands', point: 'hands',
};
const CLASH = { 'wink-left': 'wink-right', 'wink-right': 'wink-left' };

const b64url = (buf) => Buffer.from(buf).toString('base64url');
const fromB64url = (s) => Buffer.from(String(s), 'base64url').toString('utf8');

function sign(secret, data) {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

function requireSecret(secret) {
  if (!secret || String(secret).length < 16) {
    throw new Error('HeadTrack captcha: a secret of at least 16 characters is required (e.g. process.env.HEADTRACK_CAPTCHA_SECRET).');
  }
}

/** Expands categories and/or ids into gesture ids. */
export function expandGestures(list = ['head', 'face', 'hands']) {
  const items = (Array.isArray(list) ? list : String(list).split(',')).map((x) => x.trim()).filter(Boolean);
  const out = new Set();
  for (const it of items) {
    if (GESTURE_CATEGORIES[it]) out.add(it);
    else for (const [id, cat] of Object.entries(GESTURE_CATEGORIES)) if (cat === it) out.add(id);
  }
  return [...out];
}

function randomIndex(n) {
  return randomBytes(4).readUInt32BE(0) % n;
}

/** Random gestures, cycling through categories, no repeats, no clashing neighbours. */
export function pickGestures(count, allowed) {
  const pool = expandGestures(allowed);
  if (!pool.length) throw new Error('HeadTrack captcha: no gesture allowed');
  const byCat = {};
  for (const id of pool) (byCat[GESTURE_CATEGORIES[id]] ||= []).push(id);
  const cats = Object.keys(byCat);
  for (let i = cats.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [cats[i], cats[j]] = [cats[j], cats[i]];
  }
  const out = [];
  for (let k = 0; out.length < count && k < count * 20; k++) {
    const options = byCat[cats[k % cats.length]].filter((id) => !out.includes(id) && CLASH[out[out.length - 1]] !== id);
    if (!options.length) {
      if (out.length >= pool.length) out.push(pool[randomIndex(pool.length)]);
      continue;
    }
    out.push(options[randomIndex(options.length)]);
  }
  return out;
}

/**
 * Creates a signed challenge to send to the browser.
 * @param {object} o
 * @param {string} o.secret   server secret (keep it out of the browser)
 * @param {number} [o.steps=3] number of gestures (2 to 6)
 * @param {string[]|string} [o.gestures] allowed categories / ids (default head, face, hands)
 * @param {number} [o.ttlSeconds=300] time to complete it
 * @returns {{ token: string, steps: string[], expiresAt: number }}
 */
export function createChallenge({ secret, steps = 3, gestures, ttlSeconds = 300 } = {}) {
  requireSecret(secret);
  const n = Math.min(6, Math.max(2, Math.round(steps)));
  const list = pickGestures(n, gestures && expandGestures(gestures).length ? gestures : undefined);
  const now = Date.now();
  const payload = { v: 1, id: b64url(randomBytes(12)), steps: list, iat: now, exp: now + ttlSeconds * 1000 };
  const data = b64url(JSON.stringify(payload));
  return { token: `${data}.${sign(secret, data)}`, steps: list, expiresAt: payload.exp };
}

/** Reads and checks the signature of a challenge token. Returns its payload or null. */
export function readChallenge(token, secret) {
  requireSecret(secret);
  const [data, mac] = String(token || '').split('.');
  if (!data || !mac) return null;
  const expected = Buffer.from(sign(secret, data));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    return JSON.parse(fromB64url(data));
  } catch {
    return null;
  }
}

/**
 * Keeps used challenge ids in memory so each one can only pass once.
 * Fine for one server process; with several servers or serverless functions, implement
 * the same two methods on Redis, a database or a KV store.
 */
export function createMemoryNonceStore() {
  const used = new Map();
  return {
    async has(id) {
      return used.has(id);
    },
    async add(id, expiresAt) {
      used.set(id, expiresAt);
      const now = Date.now();
      for (const [k, exp] of used) if (exp < now) used.delete(k);
    },
  };
}

const fail = (reason, extra = {}) => ({ success: false, reason, ...extra });

/**
 * Checks the answer posted by the form (field "headtrack-captcha-response").
 * @param {string} response
 * @param {object} o
 * @param {string} o.secret
 * @param {{has(id):Promise<boolean>, add(id, expiresAt):Promise<void>}} [o.nonces] single-use store (recommended)
 * @param {number} [o.holdMs=600] hold time the widget used
 * @param {number} [o.minReactionMs=150] fastest believable reaction to a new instruction
 * @returns {Promise<{success: boolean, reason?: string, challengeId?: string, steps?: string[], durationMs?: number}>}
 *   reason is one of: malformed, bad-signature, expired, wrong-steps, incomplete, too-fast,
 *   not-held, out-of-order, no-motion, too-slow, already-used, wrong-kind; for product answers
 *   also bad-start, wrong-target, visit-target, jump, robotic (and campaign / visited on success)
 */
export async function verifyResponse(response, { secret, nonces, holdMs = 600, minReactionMs = 150 } = {}) {
  requireSecret(secret);
  let answer;
  try {
    answer = JSON.parse(fromB64url(response));
  } catch {
    return fail('malformed');
  }
  if (!answer || answer.v !== 1) return fail('malformed');
  if (answer.kind === 'product') return verifyProduct(answer, { secret, nonces });
  if (!Array.isArray(answer.trace)) return fail('malformed');

  const ch = readChallenge(answer.token, secret);
  if (!ch) return fail('bad-signature');
  if (ch.kind && ch.kind !== 'gestures') return fail('wrong-kind');
  const now = Date.now();
  if (now > ch.exp) return fail('expired');
  const steps = ch.steps;
  if (!Array.isArray(answer.steps) || answer.steps.join() !== steps.join()) return fail('wrong-steps');
  if (answer.trace.length !== steps.length) return fail('incomplete');

  let prevOk = -Infinity;
  for (let i = 0; i < steps.length; i++) {
    const s = answer.trace[i];
    if (!s || s.g !== steps[i]) return fail('wrong-steps', { step: i });
    const { shown, on, ok } = s;
    if (![shown, on, ok].every(Number.isFinite)) return fail('malformed', { step: i });
    if (shown < prevOk - 5 || on < shown || ok < on) return fail('out-of-order', { step: i });
    if (on - shown < minReactionMs) return fail('too-fast', { step: i });
    if (ok - on < holdMs * 0.9) return fail('not-held', { step: i });
    if (ok - shown > 60000) return fail('too-slow', { step: i });
    // A real face or head moves through intermediate positions. A hand pose can appear
    // between two frames, so this check is for head and face gestures only.
    const samples = Array.isArray(s.s) ? s.s.filter(Number.isFinite) : [];
    if (GESTURE_CATEGORIES[steps[i]] !== 'hands') {
      const ramp = samples.some((v) => v > 0.2 && v < 0.95);
      if (samples.length < 3 || samples[0] >= 0.5 || Math.max(...samples) < 1 || !ramp) return fail('no-motion', { step: i });
    }
    prevOk = ok;
  }
  // The trace can't claim more time than really passed since the challenge was issued.
  const duration = answer.trace[answer.trace.length - 1].ok;
  if (now - ch.iat < duration - 2000) return fail('too-fast');

  if (nonces) {
    if (await nonces.has(ch.id)) return fail('already-used');
    await nonces.add(ch.id, ch.exp);
  }
  return { success: true, challengeId: ch.id, steps, durationMs: duration };
}

// ---------------------------------------------------------------------------------------------
// Product CAPTCHA (sponsored): the person moves a product card with their head from its start
// point (A) to the "verify" target. A second target opens the product / brand page instead.
// ---------------------------------------------------------------------------------------------

/** Distance in the stage (x and y from 0 to 1, a 4:3 stage), in stage widths. */
export const PRODUCT_ASPECT = 0.75;
const zoneDist = (p, z) => Math.hypot(p[1] - z.x, (p[2] - z.y) * PRODUCT_ASPECT);
const rand01 = () => randomBytes(4).readUInt32BE(0) / 2 ** 32;
const r3 = (v) => Math.round(v * 1000) / 1000;

/** Random layout: which side the "verify" target is on, and the heights of both targets. */
export function productLayout() {
  const okLeft = rand01() < 0.5;
  const y = () => r3(0.32 + rand01() * 0.3);
  return {
    start: { x: 0.5, y: r3(0.47 + rand01() * 0.08) },
    ok: { x: okLeft ? 0.17 : 0.83, y: y(), r: 0.12 },
    visit: { x: okLeft ? 0.83 : 0.17, y: y(), r: 0.12 },
  };
}

/**
 * Creates a signed product challenge.
 * @param {object} o
 * @param {string} o.secret
 * @param {object} o.campaign  { id, brand, title, tagline?, image?, price?, details?: string[], color? }
 *   shown in the widget. Keep the destination URL on your server (see the visit route).
 * @param {number} [o.holdMs=700] how long the card must stay on the target
 * @param {number} [o.ttlSeconds=300]
 * @returns {{ token, kind: 'product', layout, holdMs, product, expiresAt }}
 */
export function createProductChallenge({ secret, campaign, holdMs = 700, ttlSeconds = 300 } = {}) {
  requireSecret(secret);
  if (!campaign || !campaign.id || !campaign.title) throw new Error('HeadTrack captcha: a campaign with an id and a title is required');
  const now = Date.now();
  const layout = productLayout();
  const payload = { v: 1, kind: 'product', id: b64url(randomBytes(12)), campaign: String(campaign.id), layout, hold: holdMs, iat: now, exp: now + ttlSeconds * 1000 };
  const data = b64url(JSON.stringify(payload));
  const { id, brand, title, tagline, image, price, details, color } = campaign;
  return { token: `${data}.${sign(secret, data)}`, kind: 'product', layout, holdMs, product: { id, brand, title, tagline, image, price, details, color }, expiresAt: payload.exp };
}

/**
 * Checks a product answer. The path is the card's position over time ([t ms, x, y], x and y in
 * the stage from 0 to 1), sent by the widget. It must start at A, end held on the "verify"
 * target that the server placed, move at a head's speed (no jumps), and not be a perfectly
 * straight, even line.
 */
async function verifyProduct(answer, { secret, nonces }) {
  const ch = readChallenge(answer.token, secret);
  if (!ch) return fail('bad-signature');
  if (ch.kind !== 'product') return fail('wrong-kind');
  const now = Date.now();
  if (now > ch.exp) return fail('expired');
  const L = ch.layout;
  const hold = ch.hold || 700;
  const path = answer.path;
  if (!Array.isArray(path) || path.length < 8 || path.length > 400) return fail('malformed');
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite)) return fail('malformed');
    if (p[1] < -0.1 || p[1] > 1.1 || p[2] < -0.1 || p[2] > 1.1) return fail('malformed');
    if (i && p[0] < path[i - 1][0]) return fail('out-of-order');
  }
  const first = path[0], last = path[path.length - 1];
  if (zoneDist(first, L.start) > 0.08) return fail('bad-start');
  if (zoneDist(last, L.ok) > L.ok.r + 0.02) return fail(zoneDist(last, L.visit) <= L.visit.r + 0.02 ? 'visit-target' : 'wrong-target');
  const tIn = answer.in, tOk = answer.ok;
  if (!Number.isFinite(tIn) || !Number.isFinite(tOk) || Math.abs(tOk - last[0]) > 60) return fail('malformed');
  if (tOk - tIn < hold * 0.9) return fail('not-held');
  if (path.some((p) => p[0] >= tIn && zoneDist(p, L.ok) > L.ok.r + 0.03)) return fail('not-held');
  const duration = last[0] - first[0];
  if (duration < hold + 400) return fail('too-fast');
  if (duration > 120000) return fail('too-slow');
  if (now - ch.iat < last[0] - 2000) return fail('too-fast');

  // The way there (before the hold): a head moves at a limited speed, speeds up and slows down,
  // and never goes in a perfectly straight line.
  const way = path.filter((p) => p[0] <= tIn);
  const speeds = [];
  let length = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const d = Math.hypot(b[1] - a[1], (b[2] - a[2]) * PRODUCT_ASPECT);
    const dt = (b[0] - a[0]) / 1000;
    if (dt <= 0 ? d > 0.02 : d / dt > 3.5) return fail('jump', { at: i });
    if (b[0] <= tIn) { length += d; if (dt > 0) speeds.push(d / dt); }
  }
  if (way.length < 4) return fail('no-motion');
  const straight = zoneDist(way[way.length - 1], { x: first[1], y: first[2] });
  if (straight < 0.15 || length < straight * 0.95) return fail('no-motion');
  const mean = speeds.reduce((a, b) => a + b, 0) / (speeds.length || 1);
  const sd = Math.sqrt(speeds.reduce((a, b) => a + (b - mean) ** 2, 0) / (speeds.length || 1));
  const end = way[way.length - 1];
  const ux = end[1] - first[1], uy = (end[2] - first[2]) * PRODUCT_ASPECT, ul = Math.hypot(ux, uy) || 1;
  const wobble = Math.max(...way.map((p) => Math.abs((p[1] - first[1]) * uy - (p[2] - first[2]) * PRODUCT_ASPECT * ux) / ul));
  if (sd / (mean || 1) < 0.15 || wobble < 0.003) return fail('robotic');

  if (nonces) {
    if (await nonces.has(ch.id)) return fail('already-used');
    await nonces.add(ch.id, ch.exp);
  }
  return { success: true, kind: 'product', challengeId: ch.id, campaign: ch.campaign, visited: !!answer.visited, durationMs: Math.round(duration) };
}

/** Random secret, for a first setup: node -e "import('./server/headtrack-captcha.js').then(m => console.log(m.generateSecret()))" */
export function generateSecret() {
  return randomBytes(32).toString('base64url');
}
