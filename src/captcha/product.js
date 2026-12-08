/**
 * Product CAPTCHA logic (no DOM, unit-testable): the head moves a product card across the stage.
 *
 * Stage coordinates: x and y from 0 to 1 in a 4:3 stage. Distances are in stage widths
 * (y is scaled by 0.75), the same as on the server.
 *
 * Phases: 'neutral' (measure the head at rest) → 'drag' → 'ok' (held on the verify target)
 * | 'visit' (held on the brand target) | 'failed' (timeout).
 */
export const PRODUCT_ASPECT = 0.75;
export const zoneDist = (p, z) => Math.hypot(p.x - z.x, (p.y - z.y) * PRODUCT_ASPECT);

/** A layout for client-only mode (no server). The server makes its own, signed. */
export function randomLayout(rand = Math.random) {
  const okLeft = rand() < 0.5;
  const y = () => 0.32 + rand() * 0.3;
  return {
    start: { x: 0.5, y: 0.47 + rand() * 0.08 },
    ok: { x: okLeft ? 0.17 : 0.83, y: y(), r: 0.12 },
    visit: { x: okLeft ? 0.83 : 0.17, y: y(), r: 0.12 },
  };
}

const r3 = (v) => Math.round(v * 1000) / 1000;

export class ProductRunner {
  /**
   * @param {{start, ok, visit}} layout
   * @param {object} [o]
   * @param {number} [o.holdMs=700]   time on a target to drop the card there
   * @param {number} [o.gainX=1.1]    card movement per head turn (in eye distances)
   * @param {number} [o.gainY=1.0]
   * @param {number} [o.smooth=0.35]  0..1, higher = follows the head faster
   */
  constructor(layout, { holdMs = 700, gainX = 1.1, gainY = 1.0, smooth = 0.35, timeoutMs = 60000, neutralFrames = 10 } = {}) {
    this.layout = layout;
    Object.assign(this, { holdMs, gainX, gainY, smooth, timeoutMs, neutralFrames });
    this.t0 = null;
    this.visited = 0;
    this.restart();
  }

  /** Back to the start point (e.g. after the brand panel): the head is measured again. */
  restart() {
    this.phase = 'neutral';
    this._samples = [];
    this.neutral = null;
    this.pos = { ...this.layout.start };
    this.path = [];
    this.zone = null;
    this._zoneSince = null;
    this._lastFace = null;
    this._dragStart = null;
    this.answer = null;
  }

  update(t, s) {
    if (this.t0 === null) this.t0 = t;
    if (s.face) this._lastFace = t;
    const faceMissing = !s.face && (this._lastFace === null || t - this._lastFace > 400);
    if (this.phase === 'neutral') {
      if (s.face && s.nose) {
        this._samples.push({ x: s.nose.x, y: s.nose.y, scale: s.scale });
        if (this._samples.length >= this.neutralFrames) {
          const med = (k) => this._samples.map((p) => p[k]).sort((a, b) => a - b)[this._samples.length >> 1];
          this.neutral = { x: med('x'), y: med('y'), scale: med('scale') || 0.15 };
          this.phase = 'drag';
          this._dragStart = t;
          this.path.push([Math.round(t - this.t0), r3(this.pos.x), r3(this.pos.y)]);
        }
      }
      return this.view(faceMissing);
    }
    if (this.phase !== 'drag') return this.view(faceMissing);
    if (t - this._dragStart > this.timeoutMs) {
      this.phase = 'failed';
      return this.view(faceMissing);
    }
    if (s.face && s.nose) {
      const n = this.neutral;
      // Not mirrored camera: turning to the person's right moves the nose left in the image.
      // The card moves like a mirror: to the right of the screen.
      const dx = (s.nose.x - n.x) / n.scale;
      const dy = (s.nose.y - n.y) / n.scale;
      const L = this.layout;
      const tx = Math.min(0.94, Math.max(0.06, L.start.x - dx * this.gainX));
      const ty = Math.min(0.9, Math.max(0.1, L.start.y + dy * this.gainY));
      let mx = (tx - this.pos.x) * this.smooth, my = (ty - this.pos.y) * this.smooth;
      // Speed limit (stage widths per second): a card that flew across would look like a glitch,
      // and the server refuses jumps faster than 3.5.
      const dt = Math.min(0.1, Math.max(0.001, (t - (this._lastT ?? t - 33)) / 1000));
      const d = Math.hypot(mx, my * PRODUCT_ASPECT), max = 2.4 * dt;
      if (d > max) { mx *= max / d; my *= max / d; }
      this.pos = { x: this.pos.x + mx, y: this.pos.y + my };
    }
    this._lastT = t;
    if (this.path.length < 3000) this.path.push([Math.round(t - this.t0), r3(this.pos.x), r3(this.pos.y)]);
    const L = this.layout;
    const zone = zoneDist(this.pos, L.ok) < L.ok.r ? 'ok' : zoneDist(this.pos, L.visit) < L.visit.r ? 'visit' : null;
    if (zone !== this.zone) {
      this.zone = zone;
      this._zoneSince = zone ? t : null;
    }
    if (zone && t - this._zoneSince >= this.holdMs) {
      this.phase = zone;
      if (zone === 'visit') this.visited++;
      if (zone === 'ok') {
        this.answer = {
          path: thin(this.path, 160),
          in: Math.round(this._zoneSince - this.t0),
          ok: Math.round(t - this.t0),
          visited: this.visited,
        };
      }
    }
    return this.view(faceMissing);
  }

  view(faceMissing = false) {
    return {
      phase: this.phase,
      pos: this.pos,
      zone: this.zone,
      progress: this.phase === 'ok' || this.phase === 'visit' ? 1 : this.zone && this._zoneSince !== null ? Math.min(1, (this._lastT - this._zoneSince) / this.holdMs) : 0,
      faceMissing,
    };
  }
}

/** At most `n` points, evenly spread, keeping the first and the last. */
export function thin(path, n) {
  if (path.length <= n) return path.slice();
  const out = [];
  for (let k = 0; k < n; k++) out.push(path[Math.round((k * (path.length - 1)) / (n - 1))]);
  return out;
}
