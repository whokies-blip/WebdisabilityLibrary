// Real face recognition for the privacy shield: a neural network (face-api's ResNet-34 face
// recognition model, a port of dlib's, MIT licence) turns an aligned face into 128 numbers
// trained to stay the same for one person whatever the expression, light or angle, and to differ
// between people. The face is located and aligned with the MediaPipe landmarks we already have.
let faceapi = null, loading = null;
const SIZE = 150;
export function loadFaceId(base) {
  base = String(base); if (!base.endsWith('/')) base += '/';
  loading ??= (async () => {
    faceapi = await import(/* @vite-ignore */ new URL('face-api.esm.js', base).href);
    try { await faceapi.tf.setBackend('webgl'); } catch { await faceapi.tf.setBackend('cpu'); }
    await faceapi.tf.ready();
    // Load the weights ourselves: face-api's loader mangles chrome-extension:// and app:// URLs.
    const manifest = await (await fetch(base + 'face_recognition_model-weights_manifest.json')).json();
    const specs = [], buffers = [];
    for (const group of manifest) {
      specs.push(...group.weights);
      for (const p of group.paths) buffers.push(new Uint8Array(await (await fetch(base + p)).arrayBuffer()));
    }
    const all = new Uint8Array(buffers.reduce((n, b) => n + b.length, 0));
    let off = 0; for (const b of buffers) { all.set(b, off); off += b.length; }
    faceapi.nets.faceRecognitionNet.loadFromWeightMap(faceapi.tf.io.decodeWeights(all.buffer, specs));
    return true;
  })();
  return loading;
}
export const faceIdReady = () => !!faceapi?.nets.faceRecognitionNet.isLoaded;

let canvas = null, alignScale = 1.1;
/** Margin around the face oval in the crop (1 = tight). Tuned on test photos. */
export const setAlignScale = (k) => { alignScale = k; };
/** Crops the face, eyes level, into a 150×150 canvas. src: video or image; lm: MediaPipe landmarks (0..1). */
export function alignedFace(src, lm, scale = alignScale) {
  const W = src.videoWidth || src.naturalWidth || src.width, H = src.videoHeight || src.naturalHeight || src.height;
  const P = (i) => [lm[i].x * W, lm[i].y * H];
  const avg = (a, b) => { const A = P(a), B = P(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; };
  const eR = avg(33, 133), eL = avg(263, 362);
  const angle = Math.atan2(eL[1] - eR[1], eL[0] - eR[0]);
  // Box of the face oval (forehead to chin, cheek to cheek), in the rotated frame.
  const ca = Math.cos(-angle), sa = Math.sin(-angle);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const i of [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]) {
    const [x, y] = P(i), rx = x * ca - y * sa, ry = x * sa + y * ca;
    x0 = Math.min(x0, rx); x1 = Math.max(x1, rx); y0 = Math.min(y0, ry); y1 = Math.max(y1, ry);
  }
  const rcx = (x0 + x1) / 2, rcy = (y0 + y1) / 2, s = Math.max(x1 - x0, y1 - y0) * scale;
  // Back to image coordinates for the centre.
  const cx = rcx * Math.cos(angle) - rcy * Math.sin(angle), cy = rcx * Math.sin(angle) + rcy * Math.cos(angle);
  canvas ??= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.translate(SIZE / 2, SIZE / 2); ctx.rotate(-angle); ctx.scale(SIZE / s, SIZE / s); ctx.translate(-cx, -cy);
  ctx.drawImage(src, 0, 0, W, H);
  return canvas;
}
/** 128 numbers describing who the face is. */
export async function faceDescriptor(src, lm) {
  if (!faceIdReady()) return null;
  const d = await faceapi.computeFaceDescriptor(alignedFace(src, lm));
  return Array.from(Array.isArray(d) ? d[0] : d);
}
export const faceDistance = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
/** Distance to the enrolled owner: the closest of the enrolled descriptors. */
export const ownerDistance = (d, owner) => Math.min(...owner.descs.map((o) => faceDistance(d, o)));

// Decision thresholds on the descriptor distance (same person < 0.45, other people > 0.5). On test
// photos of one man in very different conditions (light, angle, smile, face paint) the distances to
// his enrolment were 0.33–0.46, and 57 other people were at 0.52 or more (median 0.70).
export const ACCEPT = 0.45, REJECT = 0.5;
/**
 * Turns distances into a decision that cannot be fooled by pulling faces:
 * - every frame is judged (no pause during expressions);
 * - "owner" needs 3 good checks and expires after 1.5 s without a fresh one;
 * - a few bad checks drop "owner" to "verify" (blurred), 1 s above REJECT makes it "stranger";
 * - reset() (any change in the faces seen) starts again from "verify".
 */
export class FaceVerifier {
  constructor() { this.reset(); }
  reset() { this.buf = []; this.state = 'verify'; this.lastT = 0; this.highSince = 0; this.d = null; }
  push(d, now) {
    this.buf.push(d); if (this.buf.length > 5) this.buf.shift();
    this.lastT = now;
    const s = [...this.buf].sort((a, b) => a - b); this.d = s[Math.floor(s.length / 2)];
    if (this.d < ACCEPT) { this.highSince = 0; if (this.buf.length >= 3) this.state = 'owner'; }
    else {
      if (this.state === 'owner') this.state = 'verify';
      if (this.d > REJECT) { this.highSince ||= now; if (now - this.highSince > 1000) this.state = 'stranger'; } else this.highSince = 0;
    }
  }
  tick(now) { if (this.state === 'owner' && now - this.lastT > 1500) this.state = 'verify'; }
  /** 0..1 for display: 1 at distance ≤ 0.35, 0.5 at 0.475, 0 at ≥ 0.6. */
  get score() { return this.d == null ? null : Math.max(0, Math.min(1, (0.6 - this.d) / 0.25)); }
}
