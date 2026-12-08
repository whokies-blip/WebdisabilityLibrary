import { Emitter } from '../core/emitter.js';
import { RAW_KEYS, RAW_INDEX } from '../core/features.js';

/**
 * Simulated gaze driven by the mouse. Lets developers (and automated tests)
 * try every feature without a camera. `jitter` adds noise similar to a
 * webcam eye tracker so dwell / snapping behaviour can be tuned realistically.
 * Hold "B" to simulate both eyes closed (blink), "W" a left-eye wink, "R" a right-eye wink,
 * "0" no face in front of the camera, "2" a second face, "+" / "-" moving closer / farther,
 * and facial expressions (MediaPipe blendshapes, ramping up like a real face):
 * "S" smile, "E" raised eyebrows, "O" open mouth, "T" teeth shown (lips stretched).
 */
const EXPRESSIONS = {
  s: ['mouthSmileLeft', 'mouthSmileRight', 'cheekSquintLeft', 'cheekSquintRight'],
  e: ['browOuterUpLeft', 'browOuterUpRight', 'browInnerUp'],
  o: ['jawOpen'],
  t: ['mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight'],
};
export class MouseTracker extends Emitter {
  constructor({ jitter = 0, fps = 30 } = {}) {
    super();
    this.jitter = jitter;
    this.fps = fps;
    this.x = innerWidth / 2;
    this.y = innerHeight / 2;
    this.eyesClosed = false;
    this.leftClosed = false;
    this.rightClosed = false;
    this.running = false;
    this.video = null;
    this._onMove = (e) => {
      this.x = e.clientX;
      this.y = e.clientY;
    };
    this._onKey = (e) => {
      if (e.key === 'b' || e.key === 'B') this.eyesClosed = e.type === 'keydown';
      if (e.key === 'w' || e.key === 'W') this.leftClosed = e.type === 'keydown';
      if (e.key === 'r' || e.key === 'R') this.rightClosed = e.type === 'keydown';
      if (e.key === '0') this.noFace = e.type === 'keydown';
      if (e.key === '2') this.twoFaces = e.type === 'keydown';
      if (e.key === '+' || e.key === '=') this.closer = e.type === 'keydown';
      if (e.key === '-') this.farther = e.type === 'keydown';
      // Arrow keys: tilt the head (roll), the right ear towards the right shoulder with →.
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        this.tilt = e.type === 'keydown' ? (e.key === 'ArrowRight' ? 1 : -1) : 0;
        e.preventDefault?.();
      }
      const k = e.key.toLowerCase();
      if (EXPRESSIONS[k]) this.expr[k] = e.type === 'keydown';
    };
    this.expr = {};
    this.level = {};
  }

  get kind() {
    return 'mouse';
  }

  async start() {
    if (this.running) return;
    this.running = true;
    addEventListener('pointermove', this._onMove, { passive: true });
    addEventListener('keydown', this._onKey);
    addEventListener('keyup', this._onKey);
    this.emit('status', { state: 'running' });
    this._timer = setInterval(() => this._tick(), 1000 / this.fps);
  }

  _gauss() {
    return Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
  }

  _tick() {
    if (this.noFace) {
      this.emit('frame', { t: performance.now(), face: false, faceCount: 0 });
      return;
    }
    const x = this.x + this._gauss() * this.jitter;
    const y = this.y + this._gauss() * this.jitter;
    const raw = new Float64Array(RAW_KEYS.length);
    // Encode the pointer as "head position" features so calibration also works.
    raw[RAW_INDEX.faceX] = x / innerWidth;
    raw[RAW_INDEX.faceY] = y / innerHeight;
    raw[RAW_INDEX.noseX] = x / innerWidth;
    raw[RAW_INDEX.noseY] = y / innerHeight;
    raw[RAW_INDEX.rOpen] = this.eyesClosed || this.rightClosed ? 0.02 : 0.3;
    raw[RAW_INDEX.lOpen] = this.eyesClosed || this.leftClosed ? 0.02 : 0.3;
    // Roll reaches about 35° in half a second.
    const goalRoll = (this.tilt || 0) * 0.6;
    this.roll = (this.roll || 0) + Math.max(-0.04, Math.min(0.04, goalRoll - (this.roll || 0)));
    raw[RAW_INDEX.roll] = this.roll;
    raw[RAW_INDEX.faceScale] = this.closer ? 0.24 : this.farther ? 0.1 : 0.15;
    const closed = this.eyesClosed ? 1 : 0;
    // Expressions reach their peak in about a quarter of a second.
    const step = 4 / this.fps;
    const blendshapes = {};
    for (const [k, names] of Object.entries(EXPRESSIONS)) {
      const goal = this.expr[k] ? 0.9 : 0.02;
      const v = this.level[k] ?? 0.02;
      this.level[k] = v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step);
      for (const n of names) blendshapes[n] = this.level[k];
    }
    blendshapes.eyeBlinkLeft = this.leftClosed ? 1 : closed;
    blendshapes.eyeBlinkRight = this.rightClosed ? 1 : closed;
    this.emit('frame', {
      blendshapes,
      t: performance.now(),
      face: true,
      raw,
      blink: { left: this.leftClosed ? 1 : closed, right: this.rightClosed ? 1 : closed },
      direct: { x, y },
      faceCount: this.twoFaces ? 2 : 1,
    });
  }

  stop() {
    this.running = false;
    clearInterval(this._timer);
    removeEventListener('pointermove', this._onMove);
    removeEventListener('keydown', this._onKey);
    removeEventListener('keyup', this._onKey);
    this.emit('status', { state: 'stopped' });
  }

  destroy() {
    this.stop();
  }
}
