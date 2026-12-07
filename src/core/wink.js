/**
 * Wink detector: one eye closed while the other stays open, held for a while.
 *
 * Openness values (any unit, e.g. eyelid gap / eye width) are compared with each eye's own
 * "open" level, learned continuously, so small or droopy eyes work too. To be tolerant of
 * real faces and webcam noise:
 *  - a wink STARTS on a clear signal (closed eye < startClosed, other eye > startOpen),
 *  - it CONTINUES on a looser one (closed eye < holdClosed and clearly more closed than the
 *    other), so the other eye may squint a little,
 *  - short interruptions (a flicker of the lid, a quick blink of the other eye, a missed
 *    frame) shorter than `graceMs` do not restart the countdown.
 * A normal blink closes both eyes at once and never starts a wink.
 */
export class WinkDetector {
  constructor(opts = {}) {
    this.opts = { startClosed: 0.55, startOpen: 0.65, holdClosed: 0.72, holdGap: 0.18, graceMs: 280, ...opts };
    this.base = null;
    this.eye = null;
    this.since = 0;
    this.lostAt = null;
    this.fired = false;
  }

  reset() {
    this.eye = null;
    this.lostAt = null;
    this.fired = false;
  }

  /**
   * @param {number} L left-eye openness  @param {number} R right-eye openness
   * @param {number} t time (ms)  @param {number} holdMs how long the wink must last
   * @returns {{eye: 'left'|'right'|null, progress: number, started: boolean, fire: boolean, aborted: boolean}}
   */
  update(L, R, t, holdMs) {
    const o = this.opts;
    const b = (this.base ||= { l: L, r: R });
    const relL = L / (b.l || 1e-6);
    const relR = R / (b.r || 1e-6);
    const out = { eye: null, progress: 0, started: false, fire: false, aborted: false };

    if (this.eye) {
      const [w, other] = this.eye === 'left' ? [relL, relR] : [relR, relL];
      if (w < o.holdClosed && other - w > o.holdGap) {
        this.lostAt = null;
      } else {
        this.lostAt ??= t;
        if (t - this.lostAt > o.graceMs) {
          out.aborted = !this.fired;
          this.reset();
        }
      }
    }

    if (!this.eye) {
      const eye =
        relL < o.startClosed && relR > o.startOpen ? 'left' : relR < o.startClosed && relL > o.startOpen ? 'right' : null;
      if (!eye) {
        // Learn the normal open level: quickly upwards, slowly downwards.
        if (relL > 0.6 && relR > 0.6) {
          b.l += (L - b.l) * (L > b.l ? 0.1 : 0.01);
          b.r += (R - b.r) * (R > b.r ? 0.1 : 0.01);
        }
        return out;
      }
      this.eye = eye;
      this.since = t;
      this.lostAt = null;
      this.fired = false;
      out.started = true;
    }

    out.eye = this.eye;
    out.progress = this.fired ? 1 : Math.min((t - this.since) / holdMs, 1);
    if (out.progress >= 1 && !this.fired && this.lostAt === null) {
      this.fired = true;
      out.fire = true;
    }
    return out;
  }
}
