import { Emitter } from '../core/emitter.js';
import { RAW_KEYS, RAW_INDEX } from '../core/features.js';
import { simulatedHand, describeHand, SIM_ASPECT } from '../core/hands.js';

/**
 * Simulated gaze driven by the mouse. Lets developers (and automated tests)
 * try every feature without a camera. `jitter` adds noise similar to a
 * webcam eye tracker so dwell / snapping behaviour can be tuned realistically.
 * Hold "B" to simulate both eyes closed (blink), "W" a left-eye wink, "R" a right-eye wink,
 * "0" no face in front of the camera, "2" a second face, "+" / "-" moving closer / farther,
 * and facial expressions (MediaPipe blendshapes, ramping up like a real face):
 * "S" smile, "E" raised eyebrows, "O" open mouth, "T" teeth shown (lips stretched).
 * Arrow keys ← → tilt the head.
 *
 * With `hands`, a simulated hand follows the pointer (open by default). Hold "F" fist,
 * "V" V sign, "I" index pointing, "U" thumbs up, "G" fingers wide apart, "J" "K" "L" "M"
 * thumb touching the index / middle / ring / little finger. Press "1"…"5" to hold up that
 * many fingers, "0" a fist (sticky until another digit), "H" to hide / show the hand.
 * (With `hands`, the digits no longer simulate "no face" / "two faces".)
 */
const HAND_HOLD = { f: 'fist', v: 'peace', i: 'point', u: 'up', g: 'spread', j: 1, k: 2, l: 3, m: 4 };
const EXPRESSIONS = {
  s: ['mouthSmileLeft', 'mouthSmileRight', 'cheekSquintLeft', 'cheekSquintRight'],
  e: ['browOuterUpLeft', 'browOuterUpRight', 'browInnerUp'],
  o: ['jawOpen'],
  t: ['mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight'],
};
export class MouseTracker extends Emitter {
  constructor({ jitter = 0, fps = 30, hands = 0, handArea = null } = {}) {
    super();
    this.hands = hands;
    this.handArea = handArea;
    this.hand = { held: null, count: 5, hidden: false, curl: [0, 0, 0, 0, 0], spread: 1, touch: 0, touchAmount: 0 };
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
      if (this.hands && this._handKey(e)) return;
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

  /** Hand simulation keys. Returns true when the key was used. */
  _handKey(e) {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
    const k = e.key.toLowerCase();
    const down = e.type === 'keydown';
    if (/^[0-5]$/.test(k)) {
      if (down) this.hand.count = +k;
      return true;
    }
    if (k === 'h') {
      if (down && !e.repeat) this.hand.hidden = !this.hand.hidden;
      return true;
    }
    if (HAND_HOLD[k] !== undefined) {
      if (down) this.hand.held = HAND_HOLD[k];
      else if (this.hand.held === HAND_HOLD[k]) this.hand.held = null;
      return true;
    }
    return false;
  }

  /** One frame of the simulated hand: fingers move to their goal in about 0.25 s. */
  _simHand(x, y) {
    const h = this.hand;
    if (h.hidden) return [];
    const held = h.held;
    // Fingers out for a count: 1 index, 2 + middle, 3 + ring, 4 + little finger, 5 + thumb.
    let goal = [h.count >= 5 ? 0 : 1, h.count >= 1 ? 0 : 1, h.count >= 2 ? 0 : 1, h.count >= 3 ? 0 : 1, h.count >= 4 ? 0 : 1];
    if (held === 'fist' || held === 'up') goal = [1, 1, 1, 1, 1];
    if (held === 'peace') goal = [1, 0, 0, 1, 1];
    if (held === 'point') goal = [1, 0, 1, 1, 1];
    if (held === 'up') goal[0] = 0;
    if (typeof held === 'number') goal = [0, 0, 0, 0, 0].map((_, i) => (i === held ? 0.45 : 0));
    const step = 4 / this.fps;
    const near = (v, g) => (v < g ? Math.min(g, v + step) : Math.max(g, v - step));
    h.curl = h.curl.map((v, i) => near(v, goal[i]));
    h.spread = near(h.spread, held === 'spread' ? 2.6 : 1);
    if (typeof held === 'number') h.touch = held;
    h.touchAmount = near(h.touchAmount, typeof held === 'number' ? 1 : 0);
    if (h.touchAmount === 0) h.touch = 0;
    // The pointer is where the palm is, seen in a mirror (over the whole window, or over
    // the `handArea` element where the page shows the camera).
    let r = { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const area = typeof this.handArea === 'string' ? document.querySelector(this.handArea) : this.handArea;
    if (area?.getBoundingClientRect) r = area.getBoundingClientRect();
    const lm = simulatedHand({
      x: 1 - (x - r.left) / (r.width || 1), y: (y - r.top) / (r.height || 1), curl: h.curl, spread: h.spread,
      touch: h.touch, touchAmount: h.touchAmount, thumbUp: held === 'up' && h.curl[1] > 0.8,
    });
    return [describeHand(lm, 'right', 1, SIM_ASPECT)];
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
    const hands = this.hands ? this._simHand(this.x, this.y) : undefined;
    if (this.noFace) {
      this.emit('frame', { t: performance.now(), face: false, faceCount: 0, hands });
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
      hands,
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
