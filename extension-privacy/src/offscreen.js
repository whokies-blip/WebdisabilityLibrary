// HeadTrack Privacy Shield: the camera and the decision run here (offscreen document in Chrome,
// hidden window in the desktop app). Nothing leaves the computer: frames are analysed by MediaPipe
// and a face recognition network inside the app; only the decision is sent to the tabs / screens.
import { WebcamTracker } from '../../src/trackers/webcam.js';
import { loadFaceId, faceIdReady, faceDescriptor, ownerDistance, FaceVerifier } from './face-id.js';

const url = (p) => chrome.runtime.getURL(p);
const tracker = new WebcamTracker({
  visionBundleUrl: url('vendor/vision_bundle.mjs'),
  wasmBaseUrl: url('vendor/wasm'),
  modelAssetUrl: url('vendor/face_landmarker.task'),
  numFaces: 3,
  timerLoop: true,
});
loadFaceId(url('vendor/face-api/')).catch((e) => console.error('[privacy] face recognition model', e));

let settings = { delay: 150, two: true, rec: true };
let owner = null, pausedUntil = 0;
// Offscreen documents only have chrome.runtime: the settings come from the service worker.
function setConfig(c) {
  if (!c) return;
  settings = { ...settings, ...(c.settings || {}) };
  const o = c.owner?.v === 3 ? c.owner : null; // older owners (face proportions) must enrol again
  if (JSON.stringify(o) !== JSON.stringify(owner)) { owner = o; verifier.reset(); }
  pausedUntil = c.pausedUntil || 0;
}
const verifier = new FaceVerifier();
chrome.runtime.sendMessage({ type: 'priv:config-get' }).then(setConfig).catch(() => {});

let faces = 0, lastSeen = performance.now(), lostAt = null, shown = null, clearSince = 0, enrolling = null, lastReact = null, busy = false, lastCheck = 0, lastNose = null;

tracker.on('frame', (f) => {
  const now = f.t;
  const n = f.face ? Math.max(1, f.faceCount || 1) : 0;
  // Any change in who is in front (count, a face leaving, a jump of the face) is judged afresh.
  const nose = f.face && f.landmarks ? f.landmarks[1] : null;
  if (n !== faces || n !== 1 || (nose && lastNose && Math.hypot(nose.x - lastNose.x, nose.y - lastNose.y) > 0.2)) verifier.reset();
  faces = n; lastNose = nose;
  if (faces) { lastSeen = now; lostAt = null; } else lostAt ??= now;
  // Face recognition, about 6 times a second, on the single face in front.
  if (faces === 1 && f.landmarks && faceIdReady() && !busy && now - lastCheck > 150 && (owner || enrolling)) {
    busy = true; lastCheck = now;
    const lm = f.landmarks;
    faceDescriptor(tracker.video, lm).then((d) => {
      if (!d) return;
      if (enrolling) enrolling.descs.push(d);
      else if (owner && faces === 1) verifier.push(ownerDistance(d, owner), performance.now());
    }).catch((e) => console.error(e)).finally(() => { busy = false; });
  }
  if (enrolling) {
    // At least 4 s and 8 checks (a slow computer takes longer), at most 15 s.
    const age = now - enrolling.since, k = Math.min(1, age / 4000, enrolling.descs.length / 8);
    send({ type: 'priv:enroll-progress', k });
    if (k >= 1 || age > 15000) finishEnrol();
  }
  decide(now);
});
tracker.on('status', (status) => send({ type: 'priv:cam', status }));
// Between frames too, so "nobody" fires on time even if the camera slows down.
setInterval(() => decide(performance.now()), 50);

function reasonNow(now) {
  if (pausedUntil > Date.now()) return '';
  if (faces === 0) return now - lastSeen >= settings.delay ? 'nobody' : '';
  if (settings.two && faces >= 2) return 'two';
  if (settings.rec && owner && !enrolling) { verifier.tick(now); if (verifier.state !== 'owner') return verifier.state; } // 'verify' or 'stranger'
  return '';
}
let lastPush = 0;
function decide(now) {
  if (!tracker.running) return;
  let r = reasonNow(now);
  // Blurring never waits; clearing waits 250 ms of good conditions so the veil does not flicker.
  if (!r && shown) { clearSince ||= now; if (now - clearSince < 250) r = shown; } else clearSince = 0;
  const changed = r !== shown;
  if (changed && r === 'nobody' && lostAt != null) lastReact = Math.round(now - lostAt);
  if (changed) shown = r;
  if (changed || now - lastPush > 250) {
    lastPush = now;
    send({ type: 'priv:state', state: { blur: !!r, reason: r || '', faces, score: owner ? verifier.score : null, distance: owner ? verifier.d : null, enrolled: !!owner, modelReady: faceIdReady(), paused: pausedUntil > Date.now(), lastReact, enrolling: !!enrolling }, changed });
  }
}
function send(msg) { chrome.runtime.sendMessage(msg).catch(() => {}); }

function finishEnrol() {
  const descs = enrolling.descs; enrolling = null;
  if (descs.length < 8) { send({ type: 'priv:enroll-done', ok: false }); return; }
  owner = { descs, n: descs.length, at: Date.now(), v: 3 }; verifier.reset();
  send({ type: 'priv:owner', owner });
  send({ type: 'priv:enroll-done', ok: true, n: descs.length });
}

// This document only exists while protection is on: start the camera as soon as it loads.
let starting = null;
function startCam() {
  if (tracker.running) return Promise.resolve({ ok: true });
  starting ??= tracker.start().then(() => ({ ok: true }), (e) => { starting = null; const r = { ok: false, error: e?.name, message: e?.message || String(e) }; send({ type: 'priv:cam-error', ...r }); return r; });
  return starting;
}
startCam();
chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
  if (msg.target !== 'offscreen') return false;
  if (msg.type === 'cam:start') { startCam().then(sendResponse); return true; }
  if (msg.type === 'priv:config') setConfig(msg.config);
  if (msg.type === 'priv:enroll') { enrolling = { since: performance.now(), descs: [] }; sendResponse({ ok: true }); }
  return false;
});
