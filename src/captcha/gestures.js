/**
 * Gesture detectors for the HeadTrack.js CAPTCHA.
 *
 * Every detector turns one camera frame ("signals", see below) into a score:
 * 0 = not doing it at all, 1 = clearly doing it. A gesture counts once its score
 * stays at or above 1 for the hold time. Scores in between are kept in the trace:
 * a real face moves smoothly through them, which the server checks.
 *
 * Signals (one per frame):
 *   { face: boolean, faceCount, nose: {x, y}, scale,
 *     blend: { smile, jawOpen, browUp, blinkL, blinkR },
 *     hand: null | { landmarks: [21 points] } }
 * Neutral (measured at the start, face at rest): { nose: {x, y}, scale }
 *
 * The camera image is not mirrored: when the person turns to THEIR left,
 * the nose moves to the right of the image (x grows).
 */

const clamp = (v, lo = 0, hi = 1.5) => Math.min(hi, Math.max(lo, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Thresholds, in nose displacement divided by the distance between the eyes.
export const HEAD_TURN = 0.3;
export const HEAD_TILT = 0.22;

function headDelta(s, n) {
  if (!s.face || !s.nose || !n) return { dx: 0, dy: 0 };
  const scale = n.scale || s.scale || 0.15;
  return { dx: (s.nose.x - n.nose.x) / scale, dy: (s.nose.y - n.nose.y) / scale };
}

/** Which fingers are stretched out, from the 21 MediaPipe hand landmarks. */
export function fingerStates(lm) {
  if (!lm || lm.length < 21) return null;
  const wrist = lm[0];
  const palm = dist(lm[0], lm[9]) || 1e-6;
  const ext = (tip, pip) => dist(lm[tip], wrist) > dist(lm[pip], wrist) * 1.15;
  const f = {
    thumb: dist(lm[4], lm[9]) > 0.75 * palm && dist(lm[4], lm[17]) > dist(lm[3], lm[17]),
    index: ext(8, 6),
    middle: ext(12, 10),
    ring: ext(16, 14),
    pinky: ext(20, 18),
  };
  // Thumb up: thumb out, the four fingers folded, and its tip clearly above the knuckles.
  const knucklesTop = Math.min(lm[5].y, lm[9].y, lm[13].y, lm[17].y);
  f.thumbUp = f.thumb && !f.index && !f.middle && !f.ring && !f.pinky && lm[4].y < knucklesTop - 0.35 * palm;
  return f;
}

/** Fraction of the conditions met (0..1). */
const ratio = (checks) => checks.filter(Boolean).length / checks.length;

function handScore(s, want) {
  const f = s.hand && fingerStates(s.hand.landmarks);
  if (!f) return 0;
  return want(f);
}

/**
 * The gestures. `cat` groups them so a site can choose (head, face, hands).
 * `icon` and the texts are shown in the widget.
 */
export const GESTURES = {
  'turn-left': {
    cat: 'head', icon: '⬅️',
    fr: 'Tournez la tête vers la gauche', en: 'Turn your head to the left',
    score: (s, n) => clamp(headDelta(s, n).dx / HEAD_TURN),
  },
  'turn-right': {
    cat: 'head', icon: '➡️',
    fr: 'Tournez la tête vers la droite', en: 'Turn your head to the right',
    score: (s, n) => clamp(-headDelta(s, n).dx / HEAD_TURN),
  },
  'look-up': {
    cat: 'head', icon: '⬆️',
    fr: 'Levez la tête vers le haut', en: 'Tilt your head up',
    score: (s, n) => clamp(-headDelta(s, n).dy / HEAD_TILT),
  },
  'look-down': {
    cat: 'head', icon: '⬇️',
    fr: 'Baissez la tête', en: 'Tilt your head down',
    score: (s, n) => clamp(headDelta(s, n).dy / HEAD_TILT),
  },
  smile: {
    cat: 'face', icon: '😁',
    fr: 'Faites un grand sourire', en: 'Give a big smile',
    score: (s) => (s.face ? clamp(s.blend.smile / 0.6) : 0),
  },
  'open-mouth': {
    cat: 'face', icon: '😮',
    fr: 'Ouvrez grand la bouche', en: 'Open your mouth wide',
    score: (s) => (s.face ? clamp(s.blend.jawOpen / 0.45) : 0),
  },
  'raise-eyebrows': {
    cat: 'face', icon: '🤨',
    fr: 'Haussez les sourcils', en: 'Raise your eyebrows',
    score: (s) => (s.face ? clamp(s.blend.browUp / 0.55) : 0),
  },
  'wink-left': {
    cat: 'face', icon: '😉',
    fr: "Fermez l'œil gauche seulement", en: 'Close your left eye only',
    score: (s) => (s.face ? clamp(Math.min(s.blend.blinkL / 0.6, (1 - s.blend.blinkR) / 0.6)) : 0),
  },
  'wink-right': {
    cat: 'face', icon: '😉',
    fr: "Fermez l'œil droit seulement", en: 'Close your right eye only',
    score: (s) => (s.face ? clamp(Math.min(s.blend.blinkR / 0.6, (1 - s.blend.blinkL) / 0.6)) : 0),
  },
  'open-hand': {
    cat: 'hands', icon: '🖐️',
    fr: 'Montrez votre main ouverte, doigts écartés', en: 'Show your open hand, fingers spread',
    score: (s) => handScore(s, (f) => ratio([f.thumb, f.index, f.middle, f.ring, f.pinky])),
  },
  peace: {
    cat: 'hands', icon: '✌️',
    fr: 'Faites le V de la victoire (deux doigts)', en: 'Make a V sign (two fingers)',
    score: (s) => handScore(s, (f) => ratio([f.index, f.middle, !f.ring, !f.pinky])),
  },
  'thumbs-up': {
    cat: 'hands', icon: '👍',
    fr: 'Levez le pouce', en: 'Give a thumbs up',
    score: (s) => handScore(s, (f) => (f.thumbUp ? 1 : ratio([f.thumb, !f.index, !f.middle, !f.ring, !f.pinky]) * 0.8)),
  },
  point: {
    cat: 'hands', icon: '☝️',
    fr: "Levez seulement l'index", en: 'Raise your index finger only',
    score: (s) => handScore(s, (f) => ratio([f.index, !f.middle, !f.ring, !f.pinky])),
  },
};

export const CATEGORIES = ['head', 'face', 'hands'];

/** Gestures that must not follow each other (too similar, or impossible to tell apart). */
const CLASH = { 'wink-left': 'wink-right', 'wink-right': 'wink-left' };

/**
 * Expand a list of categories and/or gesture ids into gesture ids.
 * @param {string[]|string} list e.g. ['head', 'smile'] or 'head,face'
 */
export function expandGestures(list = CATEGORIES) {
  const items = (Array.isArray(list) ? list : String(list).split(',')).map((x) => x.trim()).filter(Boolean);
  const ids = new Set();
  for (const it of items) {
    if (GESTURES[it]) ids.add(it);
    else for (const [id, g] of Object.entries(GESTURES)) if (g.cat === it) ids.add(id);
  }
  return [...ids];
}

/**
 * Pick `count` random gestures: no repeats, no clashing neighbours, and as many
 * different categories as possible (a head move, a face expression, a hand sign…).
 * @param {() => number} [rand] random number generator in [0, 1)
 */
export function pickGestures(count = 3, allowed = CATEGORIES, rand = Math.random) {
  const pool = expandGestures(allowed);
  if (!pool.length) throw new Error('HeadTrackCaptcha: no gesture allowed');
  const byCat = {};
  for (const id of pool) (byCat[GESTURES[id].cat] ||= []).push(id);
  const cats = Object.keys(byCat);
  // Shuffle the categories, then cycle through them.
  for (let i = cats.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cats[i], cats[j]] = [cats[j], cats[i]];
  }
  const out = [];
  for (let k = 0; out.length < count && k < count * 20; k++) {
    const options = byCat[cats[k % cats.length]].filter(
      (id) => !out.includes(id) && CLASH[out[out.length - 1]] !== id,
    );
    if (!options.length) {
      if (out.length >= pool.length) out.push(pool[Math.floor(rand() * pool.length)]); // tiny pools: allow repeats
      continue;
    }
    out.push(options[Math.floor(rand() * options.length)]);
  }
  return out;
}
