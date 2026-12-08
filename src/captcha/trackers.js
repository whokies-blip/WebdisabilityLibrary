import { Emitter } from '../core/emitter.js';

const MP_VERSION = '0.10.21';
export const CAPTCHA_ASSETS = {
  visionBundleUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`,
  wasmBaseUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`,
  faceModelUrl: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  handModelUrl: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
};

const NOSE_TIP = 1;
const R_OUTER = 33;
const L_OUTER = 263;

function blendMap(categories) {
  const m = {};
  for (const c of categories || []) m[c.categoryName] = c.score;
  return m;
}

/** Signals from MediaPipe results (see gestures.js). Exported for tests. */
export function signalsFromResults(face, hands) {
  const lm = face?.faceLandmarks?.[0];
  const hand = hands?.landmarks?.[0] ? { landmarks: hands.landmarks[0] } : null;
  if (!lm) return { face: false, faceCount: 0, hand };
  const b = blendMap(face.faceBlendshapes?.[0]?.categories);
  const r = lm[R_OUTER];
  const l = lm[L_OUTER];
  return {
    face: true,
    faceCount: face.faceLandmarks.length,
    nose: { x: lm[NOSE_TIP].x, y: lm[NOSE_TIP].y },
    scale: Math.hypot(l.x - r.x, l.y - r.y) || 0.15,
    blend: {
      smile: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2,
      jawOpen: b.jawOpen || 0,
      browUp: Math.max(b.browInnerUp || 0, ((b.browOuterUpLeft || 0) + (b.browOuterUpRight || 0)) / 2),
      blinkL: b.eyeBlinkLeft || 0,
      blinkR: b.eyeBlinkRight || 0,
    },
    hand,
  };
}

/**
 * Webcam: MediaPipe Face Landmarker, plus Hand Landmarker when the challenge has hand gestures.
 * Everything runs in the page; no image leaves the device.
 * Emits "frame" (signals with t) and "status" ({state, message}).
 */
export class CaptchaWebcam extends Emitter {
  constructor(options = {}) {
    super();
    this.o = { ...CAPTCHA_ASSETS, delegate: 'GPU', hands: false, maxFps: 30, ...options };
    this.video = null;
    this.running = false;
  }

  async _load() {
    const o = this.o;
    const vision = await import(/* webpackIgnore: true */ /* @vite-ignore */ o.visionBundleUrl);
    const fileset = await vision.FilesetResolver.forVisionTasks(o.wasmBaseUrl);
    const make = async (delegate) => {
      const face = await vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: o.faceModelUrl, delegate },
        runningMode: 'VIDEO',
        numFaces: 2,
        outputFaceBlendshapes: true,
      });
      const hands = o.hands
        ? await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: o.handModelUrl, delegate },
          runningMode: 'VIDEO',
          numHands: 1,
        })
        : null;
      return { face, hands };
    };
    try {
      return await make(o.delegate);
    } catch (err) {
      if (o.delegate === 'CPU') throw err;
      console.warn('[HeadTrackCaptcha] GPU unavailable, using the CPU', err);
      return make('CPU');
    }
  }

  /** @param {HTMLVideoElement} video element to show the camera in (the preview) */
  async start(video) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('Camera API unavailable (the page must be served over HTTPS).'), { code: 'no-camera' });
    }
    this.emit('status', { state: 'camera' });
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch (err) {
      throw Object.assign(err, { code: err?.name === 'NotAllowedError' ? 'denied' : 'no-camera' });
    }
    this.video = video;
    video.muted = true;
    video.setAttribute('playsinline', '');
    video.srcObject = this.stream;
    await video.play();
    if (!this.models) {
      this.emit('status', { state: 'loading' });
      this.models = await this._load();
    }
    this.running = true;
    this.emit('status', { state: 'running' });
    this._last = 0;
    this._lastVideoTime = -1;
    this._loop();
  }

  _loop() {
    if (!this.running) return;
    const v = this.video;
    const next = () => ('requestVideoFrameCallback' in v ? v.requestVideoFrameCallback(() => this._tick()) : requestAnimationFrame(() => this._tick()));
    this._next = next;
    next();
  }

  _tick() {
    if (!this.running) return;
    const v = this.video;
    const now = performance.now();
    if (v.readyState >= 2 && v.currentTime !== this._lastVideoTime && now - this._last >= 1000 / this.o.maxFps) {
      this._lastVideoTime = v.currentTime;
      this._last = now;
      try {
        const face = this.models.face.detectForVideo(v, now);
        const hands = this.models.hands?.detectForVideo(v, now);
        this.emit('frame', { t: now, ...signalsFromResults(face, hands) });
      } catch (err) {
        console.error('[HeadTrackCaptcha] detection failed', err);
      }
    }
    this._next();
  }

  stop() {
    this.running = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
  }

  destroy() {
    this.stop();
    this.models?.face?.close?.();
    this.models?.hands?.close?.();
    this.models = null;
  }
}

/**
 * Simulation without a camera, for development and automated tests.
 * The mouse is the head (move it left / right / up / down from the centre of the window).
 * Hold: S smile, O open mouth, E eyebrows, W / R left / right eye closed,
 * 5 open hand, V (or 2) V sign, T thumbs up, 1 index finger, 0 no face.
 * Expressions ramp up over a quarter of a second, like a real face.
 */
export class CaptchaMouse extends Emitter {
  constructor({ fps = 30 } = {}) {
    super();
    this.fps = fps;
    this.video = null;
    this.x = innerWidth / 2;
    this.y = innerHeight / 2;
    this.keys = new Set();
    this.level = { smile: 0, jawOpen: 0, browUp: 0, blinkL: 0, blinkR: 0 };
    this._onMove = (e) => {
      this.x = e.clientX;
      this.y = e.clientY;
    };
    this._onKey = (e) => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') this.keys.add(k);
      else this.keys.delete(k);
    };
  }

  async start() {
    addEventListener('pointermove', this._onMove, { passive: true });
    addEventListener('keydown', this._onKey);
    addEventListener('keyup', this._onKey);
    this.running = true;
    this.emit('status', { state: 'running' });
    this._timer = setInterval(() => this._tick(), 1000 / this.fps);
  }

  _hand() {
    const k = this.keys;
    const shape = k.has('5') ? [1, 1, 1, 1, 1] : k.has('v') || k.has('2') ? [0, 1, 1, 0, 0] : k.has('1') ? [0, 1, 0, 0, 0] : k.has('t') ? 'up' : null;
    return shape ? { landmarks: fakeHand(shape) } : null;
  }

  _tick() {
    const k = this.keys;
    const step = 4 / this.fps; // about 0.25 s from 0 to 1
    const target = { smile: k.has('s'), jawOpen: k.has('o'), browUp: k.has('e'), blinkL: k.has('w'), blinkR: k.has('r') };
    for (const name in target) {
      const goal = target[name] ? 0.95 : 0.03;
      const v = this.level[name];
      this.level[name] = v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step);
    }
    const t = performance.now();
    if (k.has('0')) {
      this.emit('frame', { t, face: false, faceCount: 0, hand: null });
      return;
    }
    // Pointer left of centre = head turned to the person's left = nose to the right of the image.
    const dx = -((this.x - innerWidth / 2) / (innerWidth / 2)) * 0.6;
    const dy = ((this.y - innerHeight / 2) / (innerHeight / 2)) * 0.45;
    const scale = 0.15;
    this.emit('frame', {
      t,
      face: true,
      faceCount: 1,
      nose: { x: 0.5 + dx * scale, y: 0.5 + dy * scale },
      scale,
      blend: { ...this.level },
      hand: this._hand(),
    });
  }

  stop() {
    this.running = false;
    clearInterval(this._timer);
    removeEventListener('pointermove', this._onMove);
    removeEventListener('keydown', this._onKey);
    removeEventListener('keyup', this._onKey);
  }

  destroy() {
    this.stop();
  }
}

/**
 * Builds 21 hand landmarks (an upright hand, palm to the camera) with the given fingers
 * stretched out: [thumb, index, middle, ring, pinky] (1 = out), or 'up' for a thumbs up.
 * Used by the simulator and the unit tests.
 */
export function fakeHand(shape) {
  const P = (x, y) => ({ x, y, z: 0 });
  const thumbsUp = shape === 'up';
  const f = thumbsUp ? [1, 0, 0, 0, 0] : shape;
  const lm = new Array(21);
  lm[0] = P(0.5, 0.8); // wrist
  // Knuckles (MCP) of index..pinky across the palm, 0.15 above the wrist.
  const baseX = [0.44, 0.48, 0.52, 0.56];
  for (let i = 0; i < 4; i++) {
    const b = 5 + i * 4;
    const x = baseX[i];
    lm[b] = P(x, 0.65);
    if (f[i + 1]) {
      lm[b + 1] = P(x, 0.59); lm[b + 2] = P(x, 0.54); lm[b + 3] = P(x, 0.5);
    } else {
      // Folded: the finger curls back towards the palm.
      lm[b + 1] = P(x, 0.6); lm[b + 2] = P(x, 0.64); lm[b + 3] = P(x, 0.68);
    }
  }
  // Thumb (1..4) from the base of the palm.
  lm[1] = P(0.45, 0.76);
  if (thumbsUp) {
    lm[2] = P(0.4, 0.66); lm[3] = P(0.39, 0.58); lm[4] = P(0.38, 0.5);
  } else if (f[0]) {
    lm[2] = P(0.4, 0.72); lm[3] = P(0.35, 0.69); lm[4] = P(0.3, 0.66);
  } else {
    lm[2] = P(0.44, 0.72); lm[3] = P(0.47, 0.7); lm[4] = P(0.5, 0.69);
  }
  return lm;
}
