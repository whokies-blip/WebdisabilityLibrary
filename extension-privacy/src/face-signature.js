// Demo-grade owner recognition: 40 face proportions measured on the MediaPipe 3D landmarks,
// divided by the eye span, compared with the proportions recorded during enrolment.
const P = { eoR: 33, eoL: 263, eiR: 133, eiL: 362, nose: 1, bridge: 168, nb: 2, nwR: 98, nwL: 327, mR: 61, mL: 291, ulip: 0, llip: 17, chin: 152, fore: 10, chR: 234, chL: 454, brR: 70, brL: 300, bmR: 105, bmL: 334, jR: 172, jL: 397, ebR: 159, ebL: 386 };
const PAIRS = [
  ['eiR', 'eiL'], ['eoR', 'eiR'], ['eoL', 'eiL'], ['bridge', 'nose'], ['nose', 'nb'], ['nwR', 'nwL'], ['mR', 'mL'], ['ulip', 'llip'], ['nb', 'ulip'], ['llip', 'chin'],
  ['nose', 'chin'], ['fore', 'bridge'], ['fore', 'chin'], ['chR', 'chL'], ['jR', 'jL'], ['brR', 'brL'], ['brR', 'eoR'], ['brL', 'eoL'], ['bmR', 'ebR'], ['bmL', 'ebL'],
  ['eoR', 'mR'], ['eoL', 'mL'], ['eiR', 'nose'], ['eiL', 'nose'], ['chR', 'nose'], ['chL', 'nose'], ['chR', 'mR'], ['chL', 'mL'], ['jR', 'chin'], ['jL', 'chin'],
  ['nwR', 'mR'], ['nwL', 'mL'], ['bridge', 'eoR'], ['bridge', 'eoL'], ['fore', 'brR'], ['fore', 'brL'], ['mR', 'chin'], ['mL', 'chin'], ['eoR', 'chR'], ['eoL', 'chL'],
];
export function signature(lm, aspect = 4 / 3) {
  const q = (k) => lm[P[k]];
  const d = (a, b) => { const A = q(a), B = q(b); return Math.hypot((A.x - B.x) * aspect, A.y - B.y, ((A.z || 0) - (B.z || 0)) * aspect); };
  const span = d('eoR', 'eoL') || 1e-6;
  return PAIRS.map(([a, b]) => d(a, b) / span);
}
/** Head roughly facing the camera: the nose sits between the eyes (proportions are only compared then). */
export function frontal(lm) {
  const r = lm[33], l = lm[263], n = lm[1], top = lm[10], chin = lm[152];
  const span = Math.abs(l.x - r.x) || 1e-6;
  const yaw = (n.x - (r.x + l.x) / 2) / span, pitch = (n.y - top.y) / ((chin.y - top.y) || 1e-6);
  return Math.abs(yaw) < 0.22 && pitch > 0.38 && pitch < 0.68;
}
export function compare(sig, owner) {
  let s = 0;
  for (let i = 0; i < sig.length; i++) s += Math.abs(sig[i] - owner.mean[i]) / Math.max(owner.sd[i], 0.012 * owner.mean[i] + 0.004);
  const z = s / sig.length;
  return Math.max(0, Math.min(1, 1 - (z - 1.2) / 2.3));
}
export function enrolStats(samples) {
  const n = samples[0].length, mean = Array(n).fill(0), sd = Array(n).fill(0);
  samples.forEach((s) => s.forEach((v, i) => { mean[i] += v / samples.length; }));
  samples.forEach((s) => s.forEach((v, i) => { sd[i] += (v - mean[i]) ** 2 / samples.length; }));
  return { mean, sd: sd.map(Math.sqrt), n: samples.length, at: Date.now(), v: 1 };
}
