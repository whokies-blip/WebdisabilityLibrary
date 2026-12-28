// Apparent age and sex of a face, estimated in the browser by face-api's small network (MIT licence, 0.4 MB).
// Measured on 329 frontal adult faces of FairFace, one picture each: the 15-year range shown touches the true
// decade 87 times out of 100; the sex, shown only from 80% certainty (82% of the faces), is right 96 times out of
// 100, less often for women (93) and for Black people (91). Not fit for checking an age.
// One reading is rough: `estimate()` keeps the middle of several readings of one person.
import { alignedFace } from '../extension-privacy/src/face-id.js';
const own = (p) => new URL(p, import.meta.url).href;
const MARGIN = 1.1; // space kept around the face oval; chosen on test photos
let faceapi = null, loading = null, canvas = null;
export function loadAgeSex() {
  return loading ??= (async () => {
    faceapi = await import('../vendor/face-api/face-api.esm.js'); await faceapi.tf.ready();
    const base = '../vendor/face-api-age/age_gender_model', [group] = await (await fetch(own(base + '-weights_manifest.json'))).json();
    faceapi.nets.ageGenderNet.loadFromWeightMap(faceapi.tf.io.decodeWeights(await (await fetch(own(base + '.bin'))).arrayBuffer(), group.weights));
  })();
}
/** Keeps a picture of the face, at the very moment its landmarks were found. src: video or image; lm: MediaPipe landmarks (0..1). */
export function takeFace(src, lm, margin = MARGIN) {
  canvas ??= Object.assign(document.createElement('canvas'), { width: 150, height: 150 });
  canvas.getContext('2d').drawImage(alignedFace(src, lm, margin), 0, 0); // a copy: the face recognition uses the other one
}
/** One reading of the picture kept: { age, woman } (woman: 0..1). */
export async function readAgeSex() {
  const r = await faceapi.nets.ageGenderNet.predictAgeAndGender(canvas);
  return { age: r.age, woman: r.gender === 'female' ? r.genderProbability : 1 - r.genderProbability };
}
const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
/** From the readings of one person: { sex: 'f' | 'm' | null when unsure, from, to } or null when there are too few. */
export function estimate(reads, before) {
  if (reads.length < 4) return null;
  const age = mid(reads.map((r) => r.age)), w = reads.reduce((a, r) => a + r.woman, 0) / reads.length;
  const sex = w > 0.8 ? 'f' : w < 0.2 ? 'm' : null;
  // The range moves only when the middle clearly leaves it, so the display does not flicker.
  if (before && before.sex === sex && Math.abs(age - before.age) < 3) return before;
  const from = Math.max(0, Math.round((age - 7.5) / 5) * 5);
  return { sex, age, from, to: from + 15 };
}
