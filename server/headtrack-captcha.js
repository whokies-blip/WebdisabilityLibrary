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
 *   not-held, out-of-order, no-motion, too-slow, already-used
 */
export async function verifyResponse(response, { secret, nonces, holdMs = 600, minReactionMs = 150 } = {}) {
  requireSecret(secret);
  let answer;
  try {
    answer = JSON.parse(fromB64url(response));
  } catch {
    return fail('malformed');
  }
  if (!answer || answer.v !== 1 || !Array.isArray(answer.trace)) return fail('malformed');

  const ch = readChallenge(answer.token, secret);
  if (!ch) return fail('bad-signature');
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

/** Random secret, for a first setup: node -e "import('./server/headtrack-captcha.js').then(m => console.log(m.generateSecret()))" */
export function generateSecret() {
  return randomBytes(32).toString('base64url');
}
