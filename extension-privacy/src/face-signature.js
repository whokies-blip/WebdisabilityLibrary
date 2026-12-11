// Demo-grade owner recognition, built to ignore facial expressions:
// - only "rigid" points are measured (eye corners, nose, cheekbones, temples, forehead), never the
//   mouth, lips, chin, jaw, eyebrows or eyelids, which move when you smile, talk or pull a face;
// - frames with a strong expression (open mouth, big smile, raised brows, squint, sneer, closed
//   eyes) or a turned head are not compared at all;
// - the decision needs time: "stranger" only after a sustained low score (see Verifier).
const P = {
  eoR: 33, eoL: 263, eiR: 133, eiL: 362, nasion: 168, bridge: 6, tip: 1, sub: 2, nwR: 98, nwL: 327, nsR: 49, nsL: 279,
  chR: 234, chL: 454, tmR: 127, tmL: 356, cbR: 116, cbL: 345, fore: 10, fm: 151, flR: 109, flL: 338,
};
const PAIRS = [
  ['eiR', 'eiL'], ['eoR', 'eiR'], ['eoL', 'eiL'], ['nasion', 'tip'], ['bridge', 'tip'], ['tip', 'sub'], ['nwR', 'nwL'], ['nsR', 'nsL'],
  ['eiR', 'tip'], ['eiL', 'tip'], ['eoR', 'tip'], ['eoL', 'tip'], ['eoR', 'nwR'], ['eoL', 'nwL'], ['chR', 'chL'], ['tmR', 'tmL'],
  ['cbR', 'cbL'], ['chR', 'tip'], ['chL', 'tip'], ['cbR', 'tip'], ['cbL', 'tip'], ['eoR', 'chR'], ['eoL', 'chL'], ['eoR', 'cbR'],
  ['eoL', 'cbL'], ['fore', 'nasion'], ['fm', 'nasion'], ['fore', 'tip'], ['flR', 'flL'], ['flR', 'eoR'], ['flL', 'eoL'], ['tmR', 'eoR'],
  ['tmL', 'eoL'], ['nasion', 'eoR'], ['nasion', 'eoL'], ['sub', 'nwR'], ['sub', 'nwL'], ['fm', 'tip'],
];
export function signature(lm, aspect = 4 / 3) {
  const q = (k) => lm[P[k]];
  const d = (a, b) => { const A = q(a), B = q(b); return Math.hypot((A.x - B.x) * aspect, A.y - B.y, ((A.z || 0) - (B.z || 0)) * aspect); };
  const span = d('eoR', 'eoL') || 1e-6;
  return PAIRS.map(([a, b]) => d(a, b) / span);
}
/** Head roughly facing the camera (proportions are only compared then). */
export function frontal(lm) {
  const r = lm[33], l = lm[263], n = lm[1], top = lm[10], chin = lm[152];
  const span = Math.abs(l.x - r.x) || 1e-6;
  const yaw = (n.x - (r.x + l.x) / 2) / span, pitch = (n.y - top.y) / ((chin.y - top.y) || 1e-6);
  return Math.abs(yaw) < 0.2 && pitch > 0.36 && pitch < 0.66;
}
/** A strong expression: the frame is not used to judge who you are. */
export function expressive(b) {
  if (!b) return false;
  const v = (k) => b[k] || 0, m = (a, c) => Math.max(v(a), v(c));
  return v('jawOpen') > 0.3 || m('mouthSmileLeft', 'mouthSmileRight') > 0.45 || v('browInnerUp') > 0.4 || m('browOuterUpLeft', 'browOuterUpRight') > 0.45
    || m('browDownLeft', 'browDownRight') > 0.45 || m('cheekSquintLeft', 'cheekSquintRight') > 0.4 || m('noseSneerLeft', 'noseSneerRight') > 0.3
    || m('eyeSquintLeft', 'eyeSquintRight') > 0.55 || m('eyeBlinkLeft', 'eyeBlinkRight') > 0.5 || v('mouthPucker') > 0.6 || m('mouthStretchLeft', 'mouthStretchRight') > 0.4;
}
export function compare(sig, owner) {
  let s = 0;
  for (let i = 0; i < sig.length; i++) s += Math.abs(sig[i] - owner.mean[i]) / Math.max(owner.sd[i] * 1.5, 0.018 * owner.mean[i] + 0.004);
  const z = s / sig.length;
  // z: average gap in units of the enrolment spread. Same person on another day ≈ 0.6 (95 % < 0.7),
  // another person ≈ 2.2 (95 % > 1.9) on synthetic tests: the boundary (score 0.5) sits at z ≈ 1.3.
  return Math.max(0, Math.min(1, 1 - (z - 0.85) / 0.9));
}
export function enrolStats(samples) {
  const n = samples[0].length, mean = Array(n).fill(0), sd = Array(n).fill(0);
  // Median-like robust mean: drop the 10 % most unusual frames for each measure.
  for (let i = 0; i < n; i++) {
    const col = samples.map((s) => s[i]).sort((a, b) => a - b), k = Math.floor(col.length * 0.1), keep = col.slice(k, col.length - k);
    mean[i] = keep.reduce((a, c) => a + c, 0) / keep.length;
    sd[i] = Math.sqrt(keep.reduce((a, c) => a + (c - mean[i]) ** 2, 0) / keep.length);
  }
  return { mean, sd, n: samples.length, at: Date.now(), v: 2 };
}
/**
 * Turns per-frame scores into a calm decision: "stranger" only after 1.5 s of low scores on
 * neutral, frontal frames; back to "owner" after a few good frames. Expressive or turned frames
 * keep the current decision.
 */
export class Verifier {
  constructor() { this.reset(); }
  // After a reset (someone sits down) the face is not trusted until a few good frames confirm it.
  reset() { this.buf = []; this.score = null; this.lowSince = 0; this.stranger = false; this.confirmed = false; this.lastUseful = 0; }
  get state() { return this.stranger ? 'stranger' : this.confirmed ? 'owner' : 'verify'; }
  push(score, now) {
    this.buf.push(score); if (this.buf.length > 12) this.buf.shift();
    const sorted = [...this.buf].sort((a, b) => a - b);
    this.score = sorted[Math.floor(sorted.length / 2)]; // median of the last frames: one bad frame changes nothing
    this.lastUseful = now;
    if (this.score < 0.45) { this.lowSince ||= now; if (now - this.lowSince > 1500 && this.buf.length >= 8) this.stranger = true; }
    else { this.lowSince = 0; if (this.score > 0.55) { this.stranger = false; if (this.buf.length >= 4) this.confirmed = true; } }
  }
}
