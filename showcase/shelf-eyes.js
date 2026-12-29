// What the camera of "the shelf that asks why" (pourquoi.html) sees: hands and products. No face model is loaded here.
// Everyday objects come from a general detector; the products taught in the store aisle demo (rayon.html, same
// browser) are recognised too, with the same method: cut out, hands painted over, compared with their pictures.
import { describeHand } from '../src/core/hands.js';
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21', MODELS = 'https://storage.googleapis.com/mediapipe-models/', KEY = 'ht-rayon-products-2';
const K = ['thumb', 'index', 'middle', 'ring', 'pinky'], TIP = [4, 8, 12, 16, 20], BASE = [2, 5, 9, 13, 17];

/**
 * Fingers shown on purpose: 1 to 5, or 0 when the hand is not raised (at rest, holding something, pointing down).
 * lm: 21 landmarks (0..1); aspect: width / height of the image. Without it, a wide camera makes a thumb look folded.
 * Measured on 396 photos of HaGRID showing one, two or three fingers, thumb included or not: right 98 times out of
 * 100 (94 to 100 depending on the sign); a hand at rest taken for an answer 1 time out of 93 (27 without the "raised" rule).
 */
export function shownFingers(lm, aspect) {
  const h = describeHand(lm.map((p) => ({ x: p.x, y: p.y / aspect, z: p.z || 0 }))), L = h.landmarks, up = [0, 1, 2, 3, 4].filter((i) => h.extended[K[i]]);
  const raised = L[9].y < L[0].y && up.every((i) => (i === 0 && up.length > 1) || L[TIP[i]].y < L[BASE[i]].y - 0.2 * h.size);
  return { n: raised ? up.length : 0, thumbUp: raised && h.thumbUp };
}

const cx = (b) => b.x + b.w / 2, cy = (b) => b.y + b.h / 2, grow = (b, k) => ({ x: cx(b) - b.w * k / 2, y: cy(b) - b.h * k / 2, w: b.w * k, h: b.h * k });
const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const same = (a, b) => inter(a, b) > 0.45 * Math.min(a.w * a.h, b.w * b.h);
const boxOf = (lm) => { const X = lm.map((p) => p.x), Y = lm.map((p) => p.y), x = Math.min(...X), y = Math.min(...Y); return { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y }; };

/** classes: names of the general detector to keep. Boxes and points are shares of the camera image, not mirrored. */
export async function openEyes(classes) {
  const unpack = (b) => Array.from(atob(b), (c) => (c.charCodeAt(0) - 128) / 400); let own = [], bare = [];
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); bare = (s.bare || []).map(unpack); 
    // Old pictures taken in hand, before hands were painted over, are left out (as in rayon.html).
    own = (s.own || []).map((p) => ({ ...p, vecs: p.views ? p.views.filter((w) => p.clean || w.k === 'solo').flatMap((w) => w.v.map(unpack)) : p.vecs || [] })).filter((p) => p.vecs.length);
  } catch { /* unreadable: everyday objects only */ }
  const vision = await import(`${MP}/vision_bundle.mjs`), files = await vision.FilesetResolver.forVisionTasks(`${MP}/wasm`);
  const make = async (kind, path, o) => { const f = (delegate) => vision[kind].createFromOptions(files, { baseOptions: { modelAssetPath: MODELS + path, delegate }, ...o }); try { return await f('GPU'); } catch { return f('CPU'); } };
  const [handsM, detector, embedder, segmenter] = await Promise.all([
    make('HandLandmarker', 'hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', { runningMode: 'VIDEO', numHands: 2 }),
    make('ObjectDetector', 'object_detector/efficientdet_lite2/float16/1/efficientdet_lite2.tflite', { runningMode: 'VIDEO', scoreThreshold: 0.25, maxResults: 12, categoryAllowlist: classes }),
    ...(own.length ? [make('ImageEmbedder', 'image_embedder/mobilenet_v3_large/float32/1/mobilenet_v3_large.tflite', { runningMode: 'IMAGE', l2Normalize: true }), make('InteractiveSegmenter', 'interactive_segmenter/magic_touch/float32/1/magic_touch.tflite', { outputConfidenceMasks: true, outputCategoryMask: false })] : []),
  ]);
  const N = 224, canvas = () => { const c = Object.assign(document.createElement('canvas'), { width: N, height: N }); return [c, c.getContext('2d', { willReadFrequently: true })]; }, [cutC, cutG] = canvas(), [eC, eG] = canvas();
  let v, hands = [], handsKeep = [], keepT = 0, handSeen = [], objs = [], tracks = [], stills = [], lastDet = -1e9, held = [], spot = null, miss = 0, turn = 0;

  // ----- Taught products -----
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const near = (e, vecs) => { const s = vecs.map((x) => dot(e, x)).sort((a, b) => b - a).slice(0, 3); return s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0; };
  const print = () => embedder.embed(eC).embeddings[0].floatEmbedding;
  function match(e) { const s = own.map((p) => ({ p, s: near(e, p.vecs) })).sort((a, b) => b.s - a.s); return s[0].s > 0.5 && s[0].s - (s[1]?.s || 0) > 0.06 && s[0].s - near(e, bare) > 0.05 ? s[0] : null; }
  const square = (x, y, side) => { const a = v.videoWidth / v.videoHeight; return { x: x - side / a / 2, y: y - side / 2, w: side / a, h: side }; };
  /** Hands painted over in the background grey, so that a hand on the product is not taken for a part of it. */
  function wipeHands(g, X, Y) {
    if (hands.length) { handsKeep = hands; keepT = performance.now(); }
    g.save(); g.strokeStyle = g.fillStyle = '#808080'; g.lineCap = g.lineJoin = 'round';
    for (const h of performance.now() - keepT < 350 ? handsKeep : []) {
      const P = h.lm.map((q) => [X(q.x), Y(q.y)]), palm = Math.hypot(P[5][0] - P[17][0], P[5][1] - P[17][1]) || 1, line = (f) => { g.beginPath(); f.forEach((i, k) => (k ? g.lineTo(...P[i]) : g.moveTo(...P[i]))); };
      g.lineWidth = palm * 0.34; for (const f of [[0, 1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]) { line(f); g.stroke(); }
      line([0, 1, 5, 9, 13, 17]); g.closePath(); g.fill(); g.stroke();
      const mx = (P[5][0] + P[17][0]) / 2, my = (P[5][1] + P[17][1]) / 2; g.lineWidth = palm * 0.95; g.beginPath(); g.moveTo(...P[0]); g.lineTo(P[0][0] + (P[0][0] - mx) * 1.6, P[0][1] + (P[0][1] - my) * 1.6); g.stroke(); // forearm
    }
    g.restore();
  }
  /** The object in the middle of the region, its background erased: its box, or null. Its picture is left on eC. */
  function cutOut(sq) {
    const W = v.videoWidth, H = v.videoHeight, k = N / (sq.w * W); cutG.fillStyle = '#808080'; cutG.fillRect(0, 0, N, N); cutG.drawImage(v, -sq.x * W * k, -sq.y * H * k, W * k, H * k);
    const res = segmenter.segment(cutC, { keypoint: { x: 0.5, y: 0.5 } }), m = res.confidenceMasks[0], conf = m.getAsFloat32Array(), mw = m.width, mh = m.height, on = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) on[y * N + x] = conf[(y * mh / N | 0) * mw + (x * mw / N | 0)] > 0.5 ? 1 : 0; m.close?.(); res.close?.();
    let start = -1; const c = N / 2; for (let r = 0; r < N * 0.15 && start < 0; r += 3) for (let a = 0; a < 6.3; a += 0.5) { const i = (c + r * Math.sin(a) | 0) * N + (c + r * Math.cos(a) | 0); if (on[i]) { start = i; break; } }
    if (start < 0) return null;
    const stack = [start]; on[start] = 2; let n = 0, x0 = N, x1 = 0, y0 = N, y1 = 0; const push = (i) => { if (on[i] === 1) { on[i] = 2; stack.push(i); } };
    while (stack.length) { const i = stack.pop(), x = i % N, y = i / N | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (x) push(i - 1); if (x < N - 1) push(i + 1); if (y) push(i - N); if (y < N - 1) push(i + N); }
    if (n < N * N * 0.01 || n > N * N * 0.8) return null;
    const id = cutG.getImageData(0, 0, N, N); for (let i = 0; i < N * N; i++) if (on[i] !== 2) id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 128;
    cutG.putImageData(id, 0, 0); wipeHands(cutG, (x) => (x - sq.x) * W * k, (y) => (y - sq.y) * H * k);
    const s = Math.max(x1 - x0, y1 - y0) * 1.08; eG.fillStyle = '#808080'; eG.fillRect(0, 0, N, N); eG.drawImage(cutC, (x0 + x1 - s) / 2, (y0 + y1 - s) / 2, s, s, 0, 0, N, N);
    return { x: sq.x + x0 / N * sq.w, y: sq.y + y0 / N * sq.h, w: (x1 - x0) / N * sq.w, h: (y1 - y0) / N * sq.h };
  }
  /** The same without cutting out, for printed packaging. */
  function plain(b) {
    const W = v.videoWidth, H = v.videoHeight, k = N / (Math.max(b.w * W, b.h * H) * 1.04), w = b.w * W * k, h = b.h * H * k;
    eG.fillStyle = '#808080'; eG.fillRect(0, 0, N, N); eG.drawImage(v, b.x * W, b.y * H, b.w * W, b.h * H, (N - w) / 2, (N - h) / 2, w, h); wipeHands(eG, (x) => (x - b.x) * W * k + (N - w) / 2, (y) => (y - b.y) * H * k + (N - h) / 2);
  }
  /** One place is checked at a time: where the product was last seen, else what a hand may hold, in turn. */
  function findOwn(dets) {
    const a = v.videoWidth / v.videoHeight, list = dets.filter((d) => handSeen.some((h) => inter(grow(h.b, 1.2), d.box) > 0)).map((d) => ({ ...square(cx(d.box), cy(d.box), Math.max(d.box.w * a, d.box.h) * 1.35), inner: d.box }));
    for (const h of hands) { const P = h.lm, w = P[0], g = { x: (P[4].x + P[8].x + P[12].x) / 3, y: (P[4].y + P[8].y + P[12].y) / 3 }, s = Math.max(h.box.w * a, h.box.h) * 2.4; list.push(square(g.x, g.y, s), square(g.x + (g.x - w.x) * 0.5, g.y + (g.y - w.y) * 0.5, s)); }
    list.push(square(0.5, 0.5, 1));
    const sq = spot || list[turn++ % list.length]; let box = cutOut(sq), m = box && match(print());
    if (!m) for (const b of sq.inner ? [sq.inner] : [0.45, 0.62, 0.85].map((k) => grow(sq, k))) { plain(b); const r = match(print()); if (r && (!m || r.s > m.s)) { m = r; box = b; } }
    if (!m) { if (!spot || ++miss >= 3) spot = null; return null; }
    miss = 0; spot = square(cx(box), cy(box), Math.min(1.3, Math.max(box.w * a, box.h) * 1.5)); spot.inner = box; return { pid: 'own:' + m.p.id, s: m.s, box };
  }

  // ----- In hand or not: near a hand; or moving, when the product hides the hand. Never when it just stands there. -----
  // With no hand in sight it must be large and really travel: the box of a small thing far behind always trembles a little.
  function detect() {
    const W = v.videoWidth, H = v.videoHeight;
    return detector.detectForVideo(v, performance.now()).detections.map((d) => ({ pid: d.categories[0].categoryName, s: d.categories[0].score, box: { x: d.boundingBox.originX / W, y: d.boundingBox.originY / H, w: d.boundingBox.width / W, h: d.boundingBox.height / H } })).filter((d) => d.box.w * d.box.h < 0.6);
  }
  /** Adds to each product how far it travelled, in shares of its size: move over 3 seconds, late over the last 1.6; far: move in shares of the image. */
  function follow(D, now) {
    const span = (path, d) => { const X = path.map((q) => q[1]), Y = path.map((q) => q[2]); return Math.max((Math.max(...X) - Math.min(...X)) / d.box.w, (Math.max(...Y) - Math.min(...Y)) / d.box.h); };
    for (const d of D) {
      let o = objs.find((x) => x.pid === d.pid && x.t !== now && Math.hypot(cx(x.box) - cx(d.box), cy(x.box) - cy(d.box)) < Math.max(d.box.w, d.box.h) * 1.2); if (!o) objs.push(o = { pid: d.pid, path: [] });
      o.box = d.box; o.t = now; o.path.push([now, cx(d.box), cy(d.box)]); while (o.path.length > 4 && now - o.path[0][0] > 3000) o.path.shift();
      d.move = span(o.path, d); const L = o.path.filter((q) => now - q[0] < 1600), S = o.path.slice(-4), steps = S.slice(1).map((q, i) => q[1] - S[i][1]);
      d.far = d.move * Math.max(d.box.w, d.box.h); d.late = L.length < 5 ? 1 : span(L, d); d.age = now - o.path[0][0]; 
      // Widths of the image per second, only for a gesture that goes the same way three times in a row: a box also jumps by itself.
      d.vx = steps.length === 3 && (steps.every((x) => x > 0.025) || steps.every((x) => x < -0.025)) ? (S[3][1] - S[0][1]) / (S[3][0] - S[0][0]) * 1000 : 0;
    }
    objs = objs.filter((o) => now - o.t < 1500); return D;
  }
  function products(now) {
    handSeen = [...hands.map((h) => ({ b: h.box, t: now })), ...handSeen.filter((h) => now - h.t < 1200 && !hands.some((x) => inter(grow(x.box, 1.5), h.b) > 0))];
    let D = detect(); if (own.length) { const m = findOwn(D); D = m ? [m] : []; }
    // Things standing on the shelf or behind the shopper are remembered: a hand passing in front does not pick them up.
    // A product already in hand has to stay still longer, with no hand in sight: it was put down in front of the camera.
    const hand = (d) => handSeen.some((h) => inter(grow(h.b, 1.15), d.box) > 0.12 * Math.min(h.b.w * h.b.h, d.box.w * d.box.h)), place = (d) => stills.find((q) => { const k = q.box.w * q.box.h / (d.box.w * d.box.h); return Math.hypot((cx(q.box) - cx(d.box)) / d.box.w, (cy(q.box) - cy(d.box)) / d.box.h) < 0.25 && k > 0.5 && k < 2; });
    stills = stills.filter((q) => now - q.t < 30000); tracks = tracks.filter((q) => now - q.t < 1200);
    for (const d of follow(D, now)) { d.held = held.some((h) => same(h.box, d.box)); let q = place(d); if (!q && !hand(d) && (d.held ? d.age > 2500 && d.late < 1 && d.move <= 0.03 : d.age > 1000 && d.late < 1 && (d.late <= 0.03 || d.far < 0.015))) stills.push(q = {}); if (q) { q.t = now; q.box ||= d.box; } d.still = !!q; }
    // One object, one name: the general detector may hesitate (bottle, vase). The best name of the first second stays.
    const out = [];
    for (const d of D.filter((d) => !d.still && (hand(d) || (d.held ? d.move > 0.03 : d.move > 0.12 && d.far > 0.03 && d.box.w * d.box.h > 0.015)) && d.s > (d.held ? 0.25 : 0.38)).sort((a, b) => b.s + (b.held ? 0.2 : 0) - a.s - (a.held ? 0.2 : 0))) if (!out.some((o) => same(o.box, d.box))) {
      let q = tracks.find((x) => same(x.box, d.box)); if (!q) tracks.push(q = { votes: {}, born: now, name: d.pid });
      q.box = d.box; q.t = now; q.votes[d.pid] = (q.votes[d.pid] || 0) + d.s; if (now - q.born < 1000) q.name = Object.keys(q.votes).sort((a, b) => q.votes[b] - q.votes[a])[0]; out.push({ ...d, pid: q.name });
    }
    return out;
  }
  return {
    own,
    /** One look at the video: { hands: [{ lm, box, n, thumbUp }], held: products in hand, or null when they were not checked this time }. */
    look(video, now) {
      v = video; const aspect = v.videoWidth / v.videoHeight, r = handsM.detectForVideo(v, performance.now());
      hands = r.landmarks.map((lm) => ({ lm, box: boxOf(lm), ...shownFingers(lm, aspect) }));
      if (now - lastDet < 140) return { hands, held: null };
      lastDet = now; held = products(now); return { hands, held };
    },
  };
}
