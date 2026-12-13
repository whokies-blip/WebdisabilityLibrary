// HeadTrack Street View: the webcam runs here (offscreen document). Each frame gives the head
// orientation relative to its neutral position, sent to the Google Maps tab. Nothing leaves the computer.
import { WebcamTracker } from '../../src/trackers/webcam.js';
import { RAW_KEYS } from '../../src/core/features.js';
import { PoseReader } from '../../src/core/pose.js';

const url = (p) => chrome.runtime.getURL(p);
const tracker = new WebcamTracker({
  visionBundleUrl: url('vendor/vision_bundle.mjs'), wasmBaseUrl: url('vendor/wasm'), modelAssetUrl: url('vendor/face_landmarker.task'),
  numFaces: 1, timerLoop: true,
});
const reader = new PoseReader();
let neutral = null, calib = null, smileSince = 0, smileDone = false;
const send = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});
function recenter() { neutral = null; calib = null; }

tracker.on('frame', (f) => {
  const now = f.t;
  if (!f.face || !f.raw) { send({ type: 'sv:head', face: false, t: now }); return; }
  const head = Object.fromEntries(RAW_KEYS.map((k, i) => [k, f.raw[i]]));
  const v = tracker.video, aspect = v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3;
  const pose = reader.read(head, f.landmarks, aspect);
  // Neutral head: the average of the first second (head straight at the screen).
  if (!neutral) {
    calib ??= { since: now, y: 0, p: 0, n: 0 };
    calib.y += pose.yaw; calib.p += pose.pitch; calib.n++;
    if (now - calib.since > 1000 && calib.n >= 8) { neutral = { yaw: calib.y / calib.n, pitch: calib.p / calib.n }; calib = null; send({ type: 'sv:calibrated' }); }
    send({ type: 'sv:head', face: true, calibrating: true, k: calib ? Math.min(1, (now - calib.since) / 1000) : 1, t: now });
    return;
  }
  const b = f.blendshapes || {};
  const smile = ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, mouth = b.jawOpen || 0;
  // A smile held 1 s re-centres the neutral head position.
  if (smile > 0.5 && mouth < 0.35) { smileSince ||= now; if (!smileDone && now - smileSince > 1000) { smileDone = true; recenter(); send({ type: 'sv:recentred' }); } } else { smileSince = 0; smileDone = false; }
  send({ type: 'sv:head', face: true, dy: pose.yaw - neutral.yaw, dp: pose.pitch - neutral.pitch, mouth, t: now });
});
tracker.on('status', (status) => send({ type: 'sv:cam', status }));

let starting = null;
function startCam() {
  if (tracker.running) return Promise.resolve({ ok: true });
  starting ??= tracker.start().then(() => ({ ok: true }), (e) => { starting = null; const r = { ok: false, error: e?.name, message: e?.message || String(e) }; send({ type: 'sv:cam-error', ...r }); return r; });
  return starting;
}
startCam();
chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
  if (msg.target !== 'offscreen') return false;
  if (msg.type === 'sv:recenter') { recenter(); sendResponse({ ok: true }); }
  return false;
});
