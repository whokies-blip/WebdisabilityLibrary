import { Emitter } from '../core/emitter.js';
import { extractFeatures } from '../core/features.js';

const MP_VERSION = '0.10.21';
export const DEFAULT_ASSETS = {
  visionBundleUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`,
  wasmBaseUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`,
  modelAssetUrl:
    'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
};

/**
 * Webcam eye/head tracker built on MediaPipe Face Landmarker.
 * Everything runs locally in the browser: no video ever leaves the device.
 *
 * Events:
 *  - "status" {state: 'loading'|'camera'|'running'|'stopped'|'error', message?}
 *  - "frame"  {t, face:false} | {t, face:true, raw, blink, landmarks}
 */
export class WebcamTracker extends Emitter {
  constructor(options = {}) {
    super();
    this.options = { ...DEFAULT_ASSETS, delegate: 'GPU', maxFps: 30, width: 640, height: 480, ...options };
    this.video = null;
    this.stream = null;
    this.landmarker = null;
    this.running = false;
    this._lastVideoTime = -1;
    this._lastDetect = 0;
  }

  get kind() {
    return 'webcam';
  }

  async _createLandmarker() {
    const o = this.options;
    const vision = await import(/* webpackIgnore: true */ /* @vite-ignore */ o.visionBundleUrl);
    const fileset = await vision.FilesetResolver.forVisionTasks(o.wasmBaseUrl);
    const make = (delegate) =>
      vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: o.modelAssetUrl, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
      });
    try {
      return await make(o.delegate);
    } catch (err) {
      if (o.delegate === 'CPU') throw err;
      console.warn('[GazeAccess] GPU delegate unavailable, falling back to CPU', err);
      return make('CPU');
    }
  }

  async start() {
    if (this.running) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      const message = 'Camera API unavailable. The page must be served over HTTPS (or localhost).';
      this.emit('status', { state: 'error', message });
      throw new Error(message);
    }
    try {
      this.emit('status', { state: 'camera' });
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: this.options.width }, height: { ideal: this.options.height } },
        audio: false,
      });
      const video = document.createElement('video');
      video.setAttribute('playsinline', '');
      video.muted = true;
      video.srcObject = this.stream;
      await video.play();
      this.video = video;

      if (!this.landmarker) {
        this.emit('status', { state: 'loading' });
        this.landmarker = await this._createLandmarker();
      }
      this.running = true;
      this.emit('status', { state: 'running' });
      this._schedule();
    } catch (err) {
      this.stop();
      const message =
        err?.name === 'NotAllowedError'
          ? 'Camera permission was denied.'
          : err?.name === 'NotFoundError'
            ? 'No camera found.'
            : `Could not start eye tracking: ${err?.message || err}`;
      this.emit('status', { state: 'error', message });
      throw err;
    }
  }

  _schedule() {
    if (!this.running) return;
    const v = this.video;
    // Pages that are never rendered (e.g. a Chrome extension's offscreen document) get no
    // video-frame / animation callbacks: fall back to a timer there.
    if (this.options.timerLoop || document.visibilityState === 'hidden') {
      setTimeout(() => this._tick(), 1000 / this.options.maxFps / 2);
    } else if (v && 'requestVideoFrameCallback' in v) v.requestVideoFrameCallback(() => this._tick());
    else requestAnimationFrame(() => this._tick());
  }

  _tick() {
    if (!this.running) return;
    const now = performance.now();
    const v = this.video;
    if (v.readyState >= 2 && v.currentTime !== this._lastVideoTime && now - this._lastDetect >= 1000 / this.options.maxFps) {
      this._lastVideoTime = v.currentTime;
      this._lastDetect = now;
      let result;
      try {
        result = this.landmarker.detectForVideo(v, now);
      } catch (err) {
        console.error('[GazeAccess] detection failed', err);
      }
      const lm = result?.faceLandmarks?.[0];
      if (lm && lm.length >= 474) {
        const { raw, blink } = extractFeatures(
          lm,
          result.faceBlendshapes?.[0]?.categories,
          result.facialTransformationMatrixes?.[0],
        );
        this.emit('frame', { t: now, face: true, raw, blink, landmarks: lm });
      } else {
        this.emit('frame', { t: now, face: false });
      }
    }
    this._schedule();
  }

  stop() {
    this.running = false;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
    this.video = null;
    this.emit('status', { state: 'stopped' });
  }

  destroy() {
    this.stop();
    this.landmarker?.close?.();
    this.landmarker = null;
  }
}
