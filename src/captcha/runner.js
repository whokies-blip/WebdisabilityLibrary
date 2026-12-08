import { GESTURES } from './gestures.js';

/**
 * Runs a challenge (a list of gesture ids) over a stream of camera frames.
 * No DOM here, so it can be unit-tested with fake frames.
 *
 * Phases: 'neutral' (measure the face at rest) → 'step' (one per gesture) → 'done' | 'failed'.
 * Within a step the gesture only starts counting once the person is NOT already doing it
 * (and has let go of the previous one), so one held pose can't pass two steps.
 *
 * update() returns a view of the state for the UI:
 *   { phase, step, total, gesture, progress (0..1 of the hold), score, faceMissing, reason }
 */
export class ChallengeRunner {
  constructor(steps, { holdMs = 600, stepTimeoutMs = 20000, neutralFrames = 12, graceMs = 160 } = {}) {
    this.steps = steps;
    this.holdMs = holdMs;
    this.stepTimeoutMs = stepTimeoutMs;
    this.neutralFrames = neutralFrames;
    this.graceMs = graceMs;
    this.reset();
  }

  reset() {
    this.phase = 'neutral';
    this.i = 0;
    this.t0 = null;
    this.neutral = null;
    this._neutralSamples = [];
    this.trace = [];
    this.reason = null;
    this._lastFace = null;
  }

  _beginStep(t) {
    this.phase = 'step';
    this._shown = t;
    this._armed = false;
    this._on = null;
    this._lastAbove = null;
    this._samples = [];
  }

  /**
   * @param {number} t time in ms (performance.now())
   * @param {object} s signals of this frame (see gestures.js)
   */
  update(t, s) {
    if (this.t0 === null) this.t0 = t;
    if (s.face) this._lastFace = t;
    const faceMissing = !s.face && (this._lastFace === null || t - this._lastFace > 400);

    if (this.phase === 'neutral') {
      if (s.face && s.nose) {
        this._neutralSamples.push({ x: s.nose.x, y: s.nose.y, scale: s.scale });
        if (this._neutralSamples.length >= this.neutralFrames) {
          const med = (k) => {
            const v = this._neutralSamples.map((p) => p[k]).sort((a, b) => a - b);
            return v[v.length >> 1];
          };
          this.neutral = { nose: { x: med('x'), y: med('y') }, scale: med('scale') };
          this._beginStep(t);
        }
      }
      return this.view(0, faceMissing);
    }
    if (this.phase !== 'step') return this.view(0, faceMissing);

    const id = this.steps[this.i];
    const g = GESTURES[id];
    const score = s.face ? g.score(s, this.neutral) : 0;

    // A person must stay in front of the camera, even for hand gestures.
    if (faceMissing) {
      this._on = null;
      return this.view(score, true);
    }
    if (t - this._shown > this.stepTimeoutMs) {
      this.phase = 'failed';
      this.reason = 'timeout';
      return this.view(score, faceMissing);
    }

    if (!this._armed) {
      const prev = this.steps[this.i - 1];
      const prevScore = prev ? GESTURES[prev].score(s, this.neutral) : 0;
      if (score < 0.5 && prevScore < 0.6) this._armed = true;
      else return this.view(score, faceMissing);
    }

    if (this._samples.length < 400) this._samples.push(Math.round(score * 100) / 100);

    if (score >= 1) {
      if (this._on === null) this._on = t;
      this._lastAbove = t;
      if (t - this._on >= this.holdMs) {
        this.trace.push({
          g: id,
          shown: Math.round(this._shown - this.t0),
          on: Math.round(this._on - this.t0),
          ok: Math.round(t - this.t0),
          s: downsample(this._samples, 24),
        });
        this.i++;
        if (this.i >= this.steps.length) {
          this.phase = 'done';
          return this.view(score, faceMissing);
        }
        this._beginStep(t);
        return this.view(0, faceMissing);
      }
    } else if (this._on !== null && t - this._lastAbove > this.graceMs) {
      this._on = null; // let go too early: start the hold again
    }
    return this.view(score, faceMissing);
  }

  view(score, faceMissing) {
    const holding = this.phase === 'step' && this._on !== null && this._lastAbove !== null;
    return {
      phase: this.phase,
      step: this.i,
      total: this.steps.length,
      gesture: this.steps[Math.min(this.i, this.steps.length - 1)],
      armed: !!this._armed,
      score,
      progress: this.phase === 'done' ? 1 : holding ? Math.min(1, (this._lastAbove - this._on) / this.holdMs) : 0,
      faceMissing,
      reason: this.reason,
    };
  }
}

/** Keep `n` evenly spaced values, always including the first, the peak and the last. */
export function downsample(values, n) {
  if (values.length <= n) return values.slice();
  const out = [];
  for (let k = 0; k < n; k++) out.push(values[Math.round((k * (values.length - 1)) / (n - 1))]);
  const peak = Math.max(...values);
  if (!out.includes(peak)) out[out.length - 2] = peak;
  return out;
}
