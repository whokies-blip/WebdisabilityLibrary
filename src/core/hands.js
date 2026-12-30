/**
 * Hands: turns the 21 MediaPipe hand landmarks into simple, ready-to-use values
 * (which fingers are out, how bent each finger is, pinch, gesture name…), builds a simulated
 * hand for the mouse mode, and draws a hand on a canvas.
 *
 * Coordinates given to pages are MIRRORED (x = 0 on the left of the screen), like the
 * camera preview: a hand moving to the person's right moves to the right of the screen.
 */
export const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
/** Landmark chains of each finger, from the base to the tip. */
export const FINGER_JOINTS = {
  thumb: [1, 2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
};
/** Bones to draw a hand. */
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Which fingers are stretched out (works whatever the hand's orientation). lm: in true proportions, see describeHand's `aspect`. */
export function fingerStates(lm) {
  if (!lm || lm.length < 21) return null;
  const wrist = lm[0];
  const palm = dist(lm[0], lm[9]) || 1e-6;
  const ext = (tip, pip) => dist(lm[tip], wrist) > dist(lm[pip], wrist) * 1.15;
  const f = {
    // Measured on 600 photos of nine signs: these limits stand well clear of a folded thumb (at most 0.56 and 0.02 in 95 % of them).
    thumb: dist(lm[4], lm[9]) > 0.6 * palm && dist(lm[4], lm[17]) - dist(lm[3], lm[17]) > 0.1 * palm,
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

function angle(a, b, c) {
  // Bend at b, in degrees: 0 = straight line a-b-c.
  const u = { x: b.x - a.x, y: b.y - a.y, z: (b.z || 0) - (a.z || 0) };
  const v = { x: c.x - b.x, y: c.y - b.y, z: (c.z || 0) - (b.z || 0) };
  const d = Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z) || 1e-9;
  return (Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y + u.z * v.z) / d))) * 180) / Math.PI;
}

/**
 * How bent each finger is: 0 = straight, 1 = fully bent (fist), from the joint angles.
 * @returns {{thumb:number,index:number,middle:number,ring:number,pinky:number}}
 */
export function fingerCurls(lm) {
  const out = {};
  for (const f of FINGERS) {
    const [a, b, c, d] = FINGER_JOINTS[f];
    // The thumb's first joint moves sideways: only its last two bends count.
    const sum = (f === 'thumb' ? 0 : angle(lm[0], lm[a], lm[b])) + angle(lm[a], lm[b], lm[c]) + angle(lm[b], lm[c], lm[d]);
    out[f] = clamp01(sum / (f === 'thumb' ? 100 : 230));
  }
  return out;
}

/** `hand.pinch` below this: thumb and index tips touch (92 % of 137 photos of the OK sign, no pointing or open hand). */
export const PINCH = 0.33;

/** The name of a common gesture, or null. */
export function gestureName(f, pinch, curl) {
  if (!f) return null;
  const n = ['index', 'middle', 'ring', 'pinky'].filter((k) => f[k]).length;
  if (f.thumbUp) return 'thumbs-up';
  // Pinch: thumb and index tips together, the index not folded into a fist. A little stricter than PINCH:
  // with the other fingers folded too, a fist is close.
  if (pinch < 0.3 && !f.middle && !f.ring && !f.pinky && (curl?.index ?? 0) < 0.75) return 'pinch';
  if (n === 0) return 'fist';
  if (n === 4 && f.thumb) return 'open';
  if (n === 1 && f.index) return 'point';
  if (n === 2 && f.index && f.middle) return 'peace';
  if (n === 2 && f.index && f.pinky) return 'rock';
  return null;
}

/**
 * Everything a page needs about one hand.
 * @param {Array<{x,y,z}>} lm 21 landmarks in the camera image (not mirrored)
 * @param {'left'|'right'} side the person's own hand
 * @param {number} [score]
 * @param {number} [aspect] width / height of the image the landmarks come from. They are shares of the
 *   width and of the height: without it a wide image squeezes the hand, and an outstretched thumb looks folded.
 */
export function describeHand(lm, side = 'right', score = 1, aspect = 1) {
  // Every measure is taken on the hand in its true proportions, in shares of the image height.
  const p = aspect === 1 ? lm : lm.map((q) => ({ x: q.x * aspect, y: q.y, z: (q.z || 0) * aspect }));
  const f = fingerStates(p);
  const size = dist(p[0], p[9]) || 1e-6;
  const pinch = dist3(p[4], p[8]) / size;
  const extended = { thumb: f.thumb, index: f.index, middle: f.middle, ring: f.ring, pinky: f.pinky };
  const count = FINGERS.filter((k) => extended[k]).length;
  const curl = fingerCurls(p);
  const palm = [0, 5, 9, 13, 17].map((i) => lm[i]);
  // Spread: angle between the index and the pinky (degrees).
  const v1 = { x: p[8].x - p[5].x, y: p[8].y - p[5].y };
  const v2 = { x: p[20].x - p[17].x, y: p[20].y - p[17].y };
  const spread = (Math.abs(Math.atan2(v1.x * v2.y - v1.y * v2.x, v1.x * v2.x + v1.y * v2.y)) * 180) / Math.PI;
  return {
    side,
    score,
    landmarks: lm.map((q) => ({ x: 1 - q.x, y: q.y, z: q.z || 0 })),
    x: 1 - palm.reduce((a, q) => a + q.x, 0) / 5,
    y: palm.reduce((a, q) => a + q.y, 0) / 5,
    size,
    aspect,
    extended,
    count,
    curl,
    pinch,
    spread,
    thumbUp: f.thumbUp,
    gesture: gestureName(f, pinch, curl),
  };
}

/** Distance between two landmarks of a described hand, in palm lengths (thumb tip to index tip: 4, 8). */
export function handDistance(hand, a, b) {
  const p = hand.landmarks[a], q = hand.landmarks[b];
  return Math.hypot((p.x - q.x) * (hand.aspect || 1), p.y - q.y) / (hand.size || 1e-6);
}

/**
 * MediaPipe HandLandmarker results → described hands. Its handedness assumes a mirrored
 * (selfie) image; the camera image here is not mirrored, so the label is swapped.
 * @param {number} [aspect] width / height of the camera image
 */
export function handsFromResult(result, aspect = 1) {
  const out = [];
  (result?.landmarks || []).forEach((lm, i) => {
    if (!lm || lm.length < 21) return;
    const cat = result.handedness?.[i]?.[0] || result.handednesses?.[i]?.[0];
    const side = cat?.categoryName === 'Left' ? 'right' : 'left';
    out.push(describeHand(lm, side, cat?.score ?? 1, aspect));
  });
  return out;
}

/** Shape of the image `simulatedHand` is made for. */
export const SIM_ASPECT = 4 / 3;

/**
 * A simulated right hand (camera image coordinates, not mirrored), palm to the camera, as seen
 * by a 4:3 camera: describe it with `describeHand(lm, 'right', 1, SIM_ASPECT)`.
 * @param {object} s
 * @param {number} s.x palm centre, 0..1 (image)
 * @param {number} s.y palm centre, 0..1
 * @param {number[]} s.curl bend of [thumb, index, middle, ring, pinky], 0..1
 * @param {number} [s.spread] 1 = normal, 2 = fingers wide apart
 * @param {number} [s.touch] 1..4: the thumb tip touches this finger (index … pinky)
 * @param {number} [s.touchAmount] 0..1 progress of that touch
 * @param {boolean} [s.thumbUp]
 * @param {number} [s.size] palm length (wrist to middle knuckle)
 */
export function simulatedHand({ x = 0.5, y = 0.5, curl = [0, 0, 0, 0, 0], spread = 1, touch = 0, touchAmount = 0, thumbUp = false, size = 0.17 }) {
  const L = size;
  const lm = new Array(21);
  const P = (px, py, pz = 0) => ({ x: px, y: py, z: pz });
  // Local frame: wrist at (0, 0.55L), fingers pointing up (y < 0). Thumb on the -x side.
  const wrist = P(0, 0.55 * L);
  lm[0] = wrist;
  const bases = [[-0.33, -0.42], [-0.1, -0.45], [0.12, -0.42], [0.31, -0.34]];
  const tilt = [-9, -2, 5, 12];
  const lens = [[0.42, 0.26, 0.2], [0.47, 0.3, 0.22], [0.44, 0.28, 0.21], [0.34, 0.21, 0.19]];
  const bend = [75, 100, 70];
  const fingerTip = [];
  for (let i = 0; i < 4; i++) {
    const c = curl[i + 1] ?? 0;
    const k = 5 + i * 4;
    let p = P(bases[i][0] * L, bases[i][1] * L);
    lm[k] = p;
    const a = (tilt[i] * spread * Math.PI) / 180;
    const u = { x: Math.sin(a), y: -Math.cos(a) };
    let th = 0;
    for (let j = 0; j < 3; j++) {
      th += (bend[j] * c * Math.PI) / 180;
      const len = lens[i][j] * L;
      // Bending folds the finger towards the camera (z < 0), then back down over the palm.
      p = P(p.x + u.x * Math.cos(th) * len, p.y + u.y * Math.cos(th) * len, p.z - Math.sin(th) * len);
      lm[k + j + 1] = p;
    }
    fingerTip.push(p);
  }
  // Thumb.
  const tc = curl[0] ?? 0;
  if (thumbUp) {
    lm[1] = P(-0.4 * L, -0.15 * L);
    lm[2] = P(-0.45 * L, -0.5 * L);
    lm[3] = P(-0.47 * L, -0.85 * L);
    lm[4] = P(-0.48 * L, -1.2 * L);
  } else {
    lm[1] = P(-0.4 * L, 0.22 * L);
    const a0 = (-52 * Math.PI) / 180;
    let p = lm[1], th = 0;
    const segs = [0.42, 0.34, 0.28];
    for (let j = 0; j < 3; j++) {
      th += ((j === 0 ? 50 : 45) * tc * Math.PI) / 180;
      const a = a0 + th * 1.3; // bends across the palm
      p = P(p.x + Math.sin(a) * segs[j] * L, p.y - Math.cos(a) * segs[j] * L, p.z - Math.sin(th) * 0.3 * segs[j] * L);
      lm[2 + j] = p;
    }
    if (touch >= 1 && touch <= 4 && touchAmount > 0) {
      // Opposition: the thumb tip goes to the tip of a finger.
      const target = fingerTip[touch - 1];
      const tip = lm[4];
      const m = touchAmount;
      const to = P(tip.x + (target.x - tip.x) * m, tip.y + (target.y - tip.y) * m, tip.z + (target.z - tip.z) * m);
      lm[4] = to;
      lm[3] = P(lm[1].x + (to.x - lm[1].x) * 0.72 - 0.08 * L * m, lm[1].y + (to.y - lm[1].y) * 0.72, to.z * 0.7);
      lm[2] = P(lm[1].x + (to.x - lm[1].x) * 0.38 - 0.1 * L * m, lm[1].y + (to.y - lm[1].y) * 0.38, to.z * 0.3);
    }
  }
  // The thumb is drawn on the -x side; flipped so it sits towards the body in the mirror view.
  return lm.map((p) => ({ x: x - p.x / SIM_ASPECT, y: y + p.y, z: p.z / SIM_ASPECT }));
}

/**
 * Draw a described hand (mirrored landmarks) on a 2D canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} hand from the `hand` event
 * @param {object} [o] { width, height (default: the canvas size), color, joints, lineWidth }
 */
export function drawHand(ctx, hand, o = {}) {
  const W = o.width ?? ctx.canvas.width;
  const H = o.height ?? ctx.canvas.height;
  const lm = hand.landmarks;
  ctx.save();
  ctx.strokeStyle = o.color || 'rgba(120, 220, 255, 0.95)';
  ctx.lineWidth = o.lineWidth || Math.max(2, W / 220);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [a, b] of HAND_CONNECTIONS) {
    ctx.moveTo(lm[a].x * W, lm[a].y * H);
    ctx.lineTo(lm[b].x * W, lm[b].y * H);
  }
  ctx.stroke();
  ctx.fillStyle = o.joints || '#ffd400';
  const r = ctx.lineWidth * 1.4;
  for (const p of lm) {
    ctx.beginPath();
    ctx.arc(p.x * W, p.y * H, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
