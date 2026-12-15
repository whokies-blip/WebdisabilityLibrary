// HeadTrack Street View: the webcam runs here (offscreen document). Each frame gives the head
// orientation relative to its neutral position, sent to the Google Maps tab. Nothing leaves the computer.
import { WebcamTracker } from '../../src/trackers/webcam.js';
import { RAW_KEYS } from '../../src/core/features.js';
import { PoseReader } from '../../src/core/pose.js';

const url = (p) => chrome.runtime.getURL(p);
const tracker = new WebcamTracker({
  visionBundleUrl: url('vendor/vision_bundle.mjs'), wasmBaseUrl: url('vendor/wasm'), modelAssetUrl: url('vendor/face_landmarker.task'),
  handModelAssetUrl: url('vendor/hand_landmarker.task'), hands: 1,
  numFaces: 1, timerLoop: true,
});
const reader = new PoseReader();
let neutral = null, calib = null, smileSince = 0, smileDone = false, zr = 1;
const send = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});
function recenter() { neutral = null; calib = null; }

// Thumbs up held 0.6 s: take a photo of the screen. Then the thumb must come down before the next one.
let thumbSince = 0, thumbArmed = true;
function thumbs(f, now) {
  const up = (f.hands || []).some((h) => h.thumbUp || h.gesture === 'thumbs-up');
  if (!up) { thumbSince = 0; thumbArmed = true; return 0; }
  if (!thumbArmed) return 0;
  thumbSince ||= now;
  const k = Math.min(1, (now - thumbSince) / 600);
  if (k >= 1) { thumbArmed = false; send({ type: 'sv:snap' }); }
  return k;
}

tracker.on('frame', (f) => {
  const now = f.t;
  const thumb = thumbs(f, now);
  if (!f.face || !f.raw) { send({ type: 'sv:head', face: false, thumb, t: now }); return; }
  const head = Object.fromEntries(RAW_KEYS.map((k, i) => [k, f.raw[i]]));
  const v = tracker.video, aspect = v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3;
  const pose = reader.read(head, f.landmarks, aspect);
  // Neutral head: the average of the first second (head straight at the screen).
  if (!neutral) {
    calib ??= { since: now, y: 0, p: 0, s: 0, n: 0 };
    calib.y += pose.yaw; calib.p += pose.pitch; calib.s += head.faceScale || 0; calib.n++;
    if (now - calib.since > 1000 && calib.n >= 8) { neutral = { yaw: calib.y / calib.n, pitch: calib.p / calib.n, scale: calib.s / calib.n }; calib = null; zr = 1; send({ type: 'sv:calibrated' }); }
    send({ type: 'sv:head', face: true, calibrating: true, thumb, k: calib ? Math.min(1, (now - calib.since) / 1000) : 1, t: now });
    return;
  }
  const b = f.blendshapes || {};
  const smile = ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2, mouth = b.jawOpen || 0;
  // A smile held 1 s re-centres the neutral head position.
  if (smile > 0.5 && mouth < 0.35) { smileSince ||= now; if (!smileDone && now - smileSince > 1000) { smileDone = true; recenter(); send({ type: 'sv:recentred' }); } } else { smileSince = 0; smileDone = false; }
  // Distance: how much bigger the face is than in the neutral position (leaning in = zoom).
  if (neutral.scale > 0 && head.faceScale > 0) zr += (head.faceScale / neutral.scale - zr) * 0.25;
  send({ type: 'sv:head', face: true, dy: pose.yaw - neutral.yaw, dp: pose.pitch - neutral.pitch, zr, mouth, thumb, t: now });
});
tracker.on('status', (status) => send({ type: 'sv:cam', status }));
// Camera thumbnail for the page (small JPEG, about 8 per second, mirrored like a selfie).
const thumb = Object.assign(document.createElement('canvas'), { width: 192, height: 144 });
const tctx = thumb.getContext('2d');
setInterval(() => {
  const v = tracker.video; if (!tracker.running || !v || v.readyState < 2 || !v.videoWidth) return;
  const s = Math.max(thumb.width / v.videoWidth, thumb.height / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s;
  tctx.save(); tctx.translate(thumb.width, 0); tctx.scale(-1, 1); tctx.drawImage(v, (thumb.width - w) / 2, (thumb.height - h) / 2, w, h); tctx.restore();
  send({ type: 'sv:thumb', src: thumb.toDataURL('image/jpeg', 0.6) });
}, 125);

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
