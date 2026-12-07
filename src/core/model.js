import { RidgeRegression } from './regression.js';
import { buildVector, RAW_KEYS } from './features.js';

const LAMBDAS = [0.01, 0.1, 0.5, 2, 8, 32];

/**
 * Learns the mapping raw eye/head features -> screen position (CSS pixels,
 * relative to the viewport) from calibration samples.
 *
 * Positions are stored as fractions of the viewport so that a calibration
 * keeps working if the window is resized.
 */
export class GazeModel {
  constructor({ mode = 'eyes' } = {}) {
    this.mode = mode;
    this.samples = []; // { raw:number[], fx, fy, group }
    this.reg = null;
    this.lambda = null;
    this.trainingError = null; // mean error as fraction of viewport diagonal
  }

  get isTrained() {
    return !!this.reg;
  }

  clear() {
    this.samples = [];
    this.reg = null;
  }

  /**
   * @param {ArrayLike<number>} raw raw feature vector
   * @param {number} fx target x as fraction of viewport width
   * @param {number} fy target y as fraction of viewport height
   * @param {string|number} group samples sharing a group were taken at the same target
   */
  addSample(raw, fx, fy, group = 0) {
    this.samples.push({ raw: Array.from(raw), fx, fy, group: String(group) });
  }

  /** Remove samples whose features deviate a lot from the rest of their group (blinks, glances away). */
  static rejectOutliers(samples, mode, keep = 0.8) {
    const groups = new Map();
    for (const s of samples) {
      if (!groups.has(s.group)) groups.set(s.group, []);
      groups.get(s.group).push(s);
    }
    const out = [];
    for (const list of groups.values()) {
      if (list.length < 5) {
        out.push(...list);
        continue;
      }
      const vecs = list.map((s) => buildVector(s.raw, mode));
      const d = vecs[0].length;
      const med = [];
      const mad = [];
      for (let j = 0; j < d; j++) {
        const col = vecs.map((v) => v[j]).sort((a, b) => a - b);
        med[j] = col[col.length >> 1];
        const dev = col.map((c) => Math.abs(c - med[j])).sort((a, b) => a - b);
        mad[j] = dev[dev.length >> 1] || 1e-9;
      }
      const scored = list.map((s, i) => {
        let score = 0;
        for (let j = 0; j < d; j++) score += Math.min(((vecs[i][j] - med[j]) / mad[j]) ** 2, 100);
        return { s, score };
      });
      scored.sort((a, b) => a.score - b.score);
      out.push(...scored.slice(0, Math.max(3, Math.round(list.length * keep))).map((x) => x.s));
    }
    return out;
  }

  _xy(samples) {
    return {
      X: samples.map((s) => buildVector(s.raw, this.mode)),
      Y: samples.map((s) => [s.fx, s.fy]),
    };
  }

  /**
   * Fit the model. The ridge strength is chosen by leave-one-target-out
   * cross-validation, which measures how well we predict a screen position
   * we never trained on.
   */
  fit() {
    const samples = GazeModel.rejectOutliers(this.samples, this.mode);
    if (samples.length < 6) throw new Error('Not enough calibration samples');
    const groups = [...new Set(samples.map((s) => s.group))];
    const aspect = 16 / 9; // weight x and y errors roughly like screen pixels
    const err = (p, s) => Math.hypot((p[0] - s.fx) * aspect, p[1] - s.fy) / Math.hypot(aspect, 1);

    let bestLambda = LAMBDAS[2];
    if (groups.length >= 4) {
      let bestErr = Infinity;
      for (const lambda of LAMBDAS) {
        let total = 0;
        let count = 0;
        for (const g of groups) {
          const train = samples.filter((s) => s.group !== g);
          const test = samples.filter((s) => s.group === g);
          if (train.length < 6) continue;
          const { X, Y } = this._xy(train);
          const reg = new RidgeRegression(lambda).fit(X, Y);
          for (const s of test) {
            total += err(reg.predict(buildVector(s.raw, this.mode)), s);
            count++;
          }
        }
        const e = total / Math.max(count, 1);
        if (e < bestErr) {
          bestErr = e;
          bestLambda = lambda;
        }
      }
    }
    const { X, Y } = this._xy(samples);
    this.reg = new RidgeRegression(bestLambda).fit(X, Y);
    this.lambda = bestLambda;
    let total = 0;
    for (const s of samples) total += err(this.reg.predict(buildVector(s.raw, this.mode)), s);
    this.trainingError = total / samples.length;
    return this;
  }

  /** @returns {{fx:number, fy:number}|null} position as viewport fractions */
  predict(raw) {
    if (!this.reg) return null;
    const [fx, fy] = this.reg.predict(buildVector(raw, this.mode));
    return { fx, fy };
  }

  toJSON() {
    return {
      version: 1,
      keys: RAW_KEYS,
      mode: this.mode,
      samples: this.samples.map((s) => ({ ...s, raw: s.raw.map((v) => +v.toFixed(5)) })),
    };
  }

  static fromJSON(o) {
    if (!o || o.version !== 1 || JSON.stringify(o.keys) !== JSON.stringify(RAW_KEYS)) return null;
    const m = new GazeModel({ mode: o.mode });
    m.samples = o.samples;
    try {
      m.fit();
    } catch {
      return null;
    }
    return m;
  }
}
