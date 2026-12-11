// HeadTrack Privacy Shield: the camera and the decision run here, in an offscreen document.
// Nothing leaves the computer: frames are analysed by MediaPipe inside the extension, only
// the decision ("blur" or not, and why) is sent to the tabs.
import { WebcamTracker } from '../../src/trackers/webcam.js';
import { signature, compare, frontal, expressive, enrolStats, Verifier } from './face-signature.js';

const url = (p) => chrome.runtime.getURL(p);
const tracker = new WebcamTracker({
  visionBundleUrl: url('vendor/vision_bundle.mjs'),
  wasmBaseUrl: url('vendor/wasm'),
  modelAssetUrl: url('vendor/face_landmarker.task'),
  numFaces: 3,
  timerLoop: true,
});

let settings = { delay: 150, two: true, rec: true };
let owner = null, pausedUntil = 0;
// Offscreen documents only have chrome.runtime: the settings come from the service worker.
function setConfig(c) {
  if (!c) return;
  settings = { ...settings, ...(c.settings || {}) };
  if (JSON.stringify(c.owner || null) !== JSON.stringify(owner)) { owner = c.owner?.v === 2 ? c.owner : null; verifier.reset(); }
  pausedUntil = c.pausedUntil || 0;
}
chrome.runtime.sendMessage({ type: 'priv:config-get' }).then(setConfig).catch(() => {});

let faces = 0, lastSeen = performance.now(), lostAt = null, score = null, shown = null, clearSince = 0, enrolling = null, lastReact = null, aspect = 4 / 3;
const verifier = new Verifier();
let expressionNow = false;

tracker.on('frame', (f) => {
  const now = f.t;
  const v = tracker.video; if (v?.videoWidth) aspect = v.videoWidth / v.videoHeight;
  faces = f.face ? Math.max(1, f.faceCount || 1) : 0;
  if (faces) { lastSeen = now; lostAt = null; } else lostAt ??= now;
  expressionNow = !!(f.face && expressive(f.blendshapes));
  if (f.face && f.landmarks && f.landmarks.length >= 468 && frontal(f.landmarks) && !expressionNow) {
    const sig = signature(f.landmarks, aspect);
    if (enrolling) enrolling.samples.push(sig);
    else if (owner && faces === 1) verifier.push(compare(sig, owner), now);
  }
  if (faces !== 1 && now - verifier.lastUseful > 4000) verifier.reset(); // someone new sits down: judge them afresh
  score = verifier.score;
  if (enrolling) {
    const k = Math.min(1, (now - enrolling.since) / 3000);
    send({ type: 'priv:enroll-progress', k });
    if (k >= 1) finishEnrol();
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
  if (settings.rec && owner && !enrolling && verifier.state !== 'owner') return verifier.state; // 'verify' or 'stranger'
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
  // Tabs get every change at once; the popup gets a status a few times a second.
  if (changed || now - lastPush > 250) {
    lastPush = now;
    send({ type: 'priv:state', state: { blur: !!r, reason: r || '', faces, score: owner ? score : null, enrolled: !!owner, expression: expressionNow, paused: pausedUntil > Date.now(), lastReact, enrolling: !!enrolling }, changed });
  }
}
function send(msg) { chrome.runtime.sendMessage(msg).catch(() => {}); }

function finishEnrol() {
  const samples = enrolling.samples; enrolling = null;
  if (samples.length < 15) { send({ type: 'priv:enroll-done', ok: false }); return; }
  const o = enrolStats(samples);
  owner = o; verifier.reset();
  send({ type: 'priv:owner', owner: o });
  send({ type: 'priv:enroll-done', ok: true, n: samples.length });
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
  if (msg.type === 'priv:enroll') { enrolling = { since: performance.now(), samples: [] }; sendResponse({ ok: true }); }
  return false;
});
