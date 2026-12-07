/**
 * One Euro filter (Casiez et al., CHI 2012).
 * Low jitter when the signal is still, low lag when it moves fast:
 * ideal for a gaze cursor that must stay steady during a fixation
 * but follow quick saccades.
 */
class LowPass {
  constructor() {
    this.y = null;
  }
  filter(x, alpha) {
    this.y = this.y === null ? x : alpha * x + (1 - alpha) * this.y;
    return this.y;
  }
  reset() {
    this.y = null;
  }
}

const alphaFor = (cutoff, dt) => {
  const tau = 1 / (2 * Math.PI * cutoff);
  return 1 / (1 + tau / dt);
};

export class OneEuroFilter {
  /**
   * @param {object} o
   * @param {number} [o.minCutoff=1] Hz. Lower = smoother (more lag at rest).
   * @param {number} [o.beta=0.007] Speed coefficient. Higher = less lag when moving.
   * @param {number} [o.dCutoff=1] Hz. Cutoff for the derivative.
   */
  constructor({ minCutoff = 1, beta = 0.007, dCutoff = 1 } = {}) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    this.x = new LowPass();
    this.dx = new LowPass();
    this.lastTime = null;
    this.lastValue = null;
  }

  filter(value, timestampMs) {
    if (this.lastTime === null) {
      this.lastTime = timestampMs;
      this.lastValue = value;
      this.dx.filter(0, 1);
      return this.x.filter(value, 1);
    }
    const dt = Math.max((timestampMs - this.lastTime) / 1000, 1e-3);
    this.lastTime = timestampMs;
    const dValue = (value - this.lastValue) / dt;
    this.lastValue = value;
    const edx = this.dx.filter(dValue, alphaFor(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.x.filter(value, alphaFor(cutoff, dt));
  }

  reset() {
    this.x.reset();
    this.dx.reset();
    this.lastTime = null;
    this.lastValue = null;
  }
}

/** Convenience wrapper filtering a 2D point with two One Euro filters. */
export class PointFilter {
  constructor(opts) {
    this.fx = new OneEuroFilter(opts);
    this.fy = new OneEuroFilter(opts);
  }
  set(opts) {
    for (const f of [this.fx, this.fy]) Object.assign(f, opts);
  }
  filter(p, t) {
    return { x: this.fx.filter(p.x, t), y: this.fy.filter(p.y, t) };
  }
  reset() {
    this.fx.reset();
    this.fy.reset();
  }
}

/**
 * Map a user-facing "smoothing" level (0 = raw, 1 = very smooth)
 * to One Euro parameters tuned for pixel-space gaze.
 */
export function smoothingToParams(level) {
  const s = Math.min(1, Math.max(0, level));
  return {
    minCutoff: 3 * Math.pow(0.04, s), // 3 Hz .. 0.12 Hz
    beta: 0.02 * Math.pow(0.1, s), // 0.02 .. 0.002
    dCutoff: 1,
  };
}
