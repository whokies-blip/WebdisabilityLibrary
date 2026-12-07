/**
 * Turns MediaPipe Face Landmarker output into a compact, camera-independent
 * description of where the eyes and head point. The mapping from these
 * features to screen pixels is learned during calibration.
 */

// MediaPipe face mesh indices (478-landmark model with iris refinement).
const EYES = {
  right: { outer: 33, inner: 133, upper: 159, lower: 145 },
  left: { outer: 263, inner: 362, upper: 386, lower: 374 },
};
const IRIS_CENTERS = [468, 473];
const NOSE_TIP = 1;
const FOREHEAD = 10;
const CHIN = 152;

/** Order of the raw feature vector. Stored calibrations depend on it. */
export const RAW_KEYS = [
  'rIx', 'rIy', 'lIx', 'lIy', // iris position in each eye frame
  'rLid', 'lLid', // iris height between the lids (0 = top, 1 = bottom)
  'rOpen', 'lOpen', // eye openness (lid gap / eye width)
  'bsH', 'bsV', // blendshape gaze (horizontal / vertical)
  'yaw', 'pitch', 'roll', // head rotation (radians)
  'faceX', 'faceY', 'faceScale', // head position in the image
  'noseX', 'noseY', // nose tip relative to face centre
  'noseTipX', 'noseTipY', // nose tip in the image (head mouse)
];
export const RAW_INDEX = Object.fromEntries(RAW_KEYS.map((k, i) => [k, i]));

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a, b) => a.x * b.x + a.y * b.y;
const len = (a) => Math.hypot(a.x, a.y);

function eyeFeatures(lm, eye, irisCandidates) {
  const outer = lm[eye.outer];
  const inner = lm[eye.inner];
  const center = { x: (outer.x + inner.x) / 2, y: (outer.y + inner.y) / 2 };
  const axis = sub(inner, outer);
  const width = len(axis) || 1e-6;
  const u = { x: axis.x / width, y: axis.y / width };
  const v = { x: -u.y, y: u.x };
  // Pick the iris centre that is closest to this eye (robust to index order).
  let iris = irisCandidates[0];
  let best = Infinity;
  for (const c of irisCandidates) {
    const d = len(sub(c, center));
    if (d < best) {
      best = d;
      iris = c;
    }
  }
  const rel = sub(iris, center);
  const upper = lm[eye.upper];
  const lower = lm[eye.lower];
  const lidGap = dot(sub(lower, upper), v);
  const lidPos = lidGap !== 0 ? dot(sub(iris, upper), v) / lidGap : 0.5;
  return {
    ix: dot(rel, u) / width,
    iy: dot(rel, v) / width,
    lid: lidPos,
    open: Math.abs(lidGap) / width,
  };
}

function headPoseFromMatrix(matrix) {
  // MediaPipe gives a column-major 4x4 matrix in `data`.
  const m = matrix?.data;
  if (!m || m.length < 16) return null;
  const fx = m[8], fy = m[9], fz = m[10];
  return {
    yaw: Math.atan2(fx, fz),
    pitch: Math.atan2(-fy, Math.hypot(fx, fz)),
    roll: Math.atan2(m[1], m[0]),
  };
}

function blend(categories, name) {
  if (!categories) return 0;
  for (const c of categories) if (c.categoryName === name) return c.score;
  return 0;
}

/**
 * @param {Array<{x:number,y:number,z:number}>} lm 478 landmarks (normalised image coords)
 * @param {Array} [blendshapes] categories array of the first face
 * @param {object} [matrix] facial transformation matrix of the first face
 * @returns {{raw: Float64Array, blink: {left:number,right:number}}}
 */
export function extractFeatures(lm, blendshapes, matrix) {
  const irises = IRIS_CENTERS.map((i) => lm[i]).filter(Boolean);
  const r = eyeFeatures(lm, EYES.right, irises);
  const l = eyeFeatures(lm, EYES.left, irises);

  const rOuter = lm[EYES.right.outer];
  const lOuter = lm[EYES.left.outer];
  const faceCenter = { x: (rOuter.x + lOuter.x) / 2, y: (rOuter.y + lOuter.y) / 2 };
  const interOcular = len(sub(lOuter, rOuter)) || 1e-6;
  const nose = lm[NOSE_TIP];
  const eyeAxis = { x: (lOuter.x - rOuter.x) / interOcular, y: (lOuter.y - rOuter.y) / interOcular };
  const eyeNormal = { x: -eyeAxis.y, y: eyeAxis.x };
  const noseRel = sub(nose, faceCenter);

  let pose = headPoseFromMatrix(matrix);
  if (!pose) {
    // Fallback: approximate rotation from the face geometry.
    const top = lm[FOREHEAD];
    const bottom = lm[CHIN];
    const faceH = len(sub(bottom, top)) || 1e-6;
    pose = {
      yaw: dot(noseRel, eyeAxis) / interOcular,
      pitch: (dot(sub(nose, top), eyeNormal) / faceH - 0.5) * 2,
      roll: Math.atan2(eyeAxis.y, eyeAxis.x),
    };
  }

  const bsH =
    (blend(blendshapes, 'eyeLookOutLeft') - blend(blendshapes, 'eyeLookInLeft') +
      blend(blendshapes, 'eyeLookInRight') - blend(blendshapes, 'eyeLookOutRight')) / 2;
  const bsV =
    (blend(blendshapes, 'eyeLookUpLeft') + blend(blendshapes, 'eyeLookUpRight') -
      blend(blendshapes, 'eyeLookDownLeft') - blend(blendshapes, 'eyeLookDownRight')) / 2;

  const raw = new Float64Array(RAW_KEYS.length);
  const set = (k, v) => (raw[RAW_INDEX[k]] = Number.isFinite(v) ? v : 0);
  set('rIx', r.ix);
  set('rIy', r.iy);
  set('lIx', l.ix);
  set('lIy', l.iy);
  set('rLid', r.lid);
  set('lLid', l.lid);
  set('rOpen', r.open);
  set('lOpen', l.open);
  set('bsH', bsH);
  set('bsV', bsV);
  set('yaw', pose.yaw);
  set('pitch', pose.pitch);
  set('roll', pose.roll);
  set('faceX', faceCenter.x);
  set('faceY', faceCenter.y);
  set('faceScale', interOcular);
  set('noseX', dot(noseRel, eyeAxis) / interOcular);
  set('noseY', dot(noseRel, eyeNormal) / interOcular);
  set('noseTipX', nose.x);
  set('noseTipY', nose.y);

  const hasBlend = Array.isArray(blendshapes) && blendshapes.length > 0;
  const blink = hasBlend
    ? { left: blend(blendshapes, 'eyeBlinkLeft'), right: blend(blendshapes, 'eyeBlinkRight') }
    : // Openness ~0.25-0.35 when open, < 0.1 when closed.
      { left: clamp01(1 - l.open / 0.25), right: clamp01(1 - r.open / 0.25) };

  return { raw, blink };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Build the regression input from raw features for an input mode.
 *  - "eyes": iris + lids + blendshapes, plus head pose so the user may move a bit.
 *  - "head": head pointer only (very stable, for users whose eyes are hard to track).
 */
export function buildVector(raw, mode = 'eyes') {
  const g = (k) => raw[RAW_INDEX[k]];
  const yaw = g('yaw');
  const pitch = g('pitch');
  if (mode === 'head') {
    return [yaw, pitch, g('noseX'), g('noseY'), g('faceX'), g('faceY'), yaw * pitch, yaw * yaw, pitch * pitch];
  }
  const ix = (g('rIx') + g('lIx')) / 2;
  const iy = (g('rIy') + g('lIy')) / 2;
  const lid = (g('rLid') + g('lLid')) / 2;
  const open = (g('rOpen') + g('lOpen')) / 2;
  return [
    g('rIx'), g('lIx'), g('rIy'), g('lIy'),
    lid, open, g('bsH'), g('bsV'),
    yaw, pitch, g('faceX'), g('faceY'), g('faceScale'),
    ix * ix, iy * iy, ix * iy, ix * yaw, iy * pitch, lid * lid,
  ];
}

/** Neutral head position, measured while the person faces the centre of the screen. */
export function headCenterFrom(raws) {
  const med = (k) => {
    const v = raws.map((r) => r[RAW_INDEX[k]]).sort((a, b) => a - b);
    return v[v.length >> 1];
  };
  return { x: med('noseTipX'), y: med('noseTipY'), scale: med('faceScale') || 0.15 };
}

/**
 * Head mouse: moving (or turning) the head left moves the pointer left, up moves it up.
 * Uses the nose tip position in the camera image, relative to the neutral position and
 * normalised by face size, so it works whatever the distance to the camera. No calibration.
 *
 * The camera image is not mirrored: when the person moves to THEIR left, the nose moves to
 * the right of the image, hence the minus sign on x.
 *
 * @returns {{fx:number, fy:number}} position as fractions of the viewport
 */
export function headToScreen(raw, center, { sensitivity = 1, invertX = false, invertY = false } = {}) {
  const dx = (raw[RAW_INDEX.noseTipX] - center.x) / center.scale;
  const dy = (raw[RAW_INDEX.noseTipY] - center.y) / center.scale;
  const sx = invertX ? -1 : 1;
  const sy = invertY ? -1 : 1;
  return { fx: 0.5 - sx * sensitivity * 1.6 * dx, fy: 0.5 + sy * sensitivity * 2.2 * dy };
}
