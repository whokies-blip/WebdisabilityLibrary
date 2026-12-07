// Runs the webcam + MediaPipe face tracking inside the extension (no remote code).
import { WebcamTracker } from '../../src/trackers/webcam.js';

const url = (p) => chrome.runtime.getURL(p);
const tracker = new WebcamTracker({
  visionBundleUrl: url('vendor/vision_bundle.mjs'),
  wasmBaseUrl: url('vendor/wasm'),
  modelAssetUrl: url('vendor/face_landmarker.task'),
  timerLoop: true,
});

tracker.on('frame', (f) => {
  chrome.runtime
    .sendMessage({
      type: 'cam:frame',
      frame: { face: f.face, raw: f.raw ? Array.from(f.raw) : null, blink: f.blink || null },
    })
    .catch(() => {});
});
tracker.on('status', (status) => chrome.runtime.sendMessage({ type: 'cam:status', status }).catch(() => {}));

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.target !== 'offscreen') return false;
  if (msg.type === 'cam:start') {
    if (tracker.running) {
      sendResponse({ ok: true });
      return false;
    }
    tracker.start().then(
      () => sendResponse({ ok: true }),
      (e) => sendResponse({ ok: false, error: e?.name, message: e?.message || String(e) }),
    );
    return true;
  }
  if (msg.type === 'cam:stop') tracker.stop();
  return false;
});
