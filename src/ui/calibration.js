const POINT_SETS = {
  5: [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]],
  9: [[0.5, 0.5], [0.1, 0.1], [0.5, 0.1], [0.9, 0.1], [0.9, 0.5], [0.9, 0.9], [0.5, 0.9], [0.1, 0.9], [0.1, 0.5]],
  13: [
    [0.5, 0.5], [0.1, 0.1], [0.5, 0.1], [0.9, 0.1], [0.9, 0.5], [0.9, 0.9], [0.5, 0.9], [0.1, 0.9], [0.1, 0.5],
    [0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7],
  ],
};
const VALIDATION_POINTS = [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]];
const FOLLOW_COLS = 4;
const FOLLOW_ROWS = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const h = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export class CancelledError extends Error {
  constructor() {
    super('Calibration cancelled');
    this.name = 'CancelledError';
  }
}

/**
 * Full-screen calibration. Three ways to run it:
 *  - "auto":     the person looks at dots that advance on their own (no hands at all);
 *  - "assisted": a helper clicks each dot with a real mouse when the person is looking at it;
 *  - "follow":   the person follows the mouse pointer that a helper moves around while holding the button.
 * A short validation pass then measures accuracy.
 */
export class Calibration {
  /**
   * @param {object} deps
   * @param {ShadowRoot|Element} deps.container
   * @param {object} deps.strings
   * @param {object} deps.tracker emits "frame"
   * @param {import('../core/model.js').GazeModel} deps.model
   * @param {(raw) => {x:number,y:number}|null} deps.predict
   */
  constructor({ container, strings, tracker, model, predict }) {
    this.strings = strings;
    this.tracker = tracker;
    this.model = model;
    this.predict = predict;
    this.el = h('div', 'cal');
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', strings.calTitle);
    container.append(this.el);
    this.phase = 'idle';
    this._listeners = [];
    this._lastFrame = null;
    this._frameHandlers = new Set();
    this._offFrame = tracker.on('frame', (f) => {
      this._lastFrame = f;
      for (const fn of this._frameHandlers) fn(f);
    });
  }

  get isOpen() {
    return this.phase !== 'idle';
  }

  /** Whether gaze-driven dwell should be active on calibration buttons. */
  get gazeEnabled() {
    return (this.phase === 'result' || this.phase === 'intro') && this.model.isTrained;
  }

  uiTargets() {
    return this.gazeEnabled ? [...this.el.querySelectorAll('[data-ga-target]')] : [];
  }

  _listen(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    this._listeners.push(() => target.removeEventListener(type, fn, opts));
  }

  _unlistenAll() {
    this._listeners.forEach((off) => off());
    this._listeners = [];
  }

  _onFrames(fn) {
    this._frameHandlers.add(fn);
    return () => this._frameHandlers.delete(fn);
  }

  _check() {
    if (this._cancelled) throw new CancelledError();
  }

  /**
   * @param {object} [o]
   * @param {'auto'|'assisted'|'follow'} [o.mode] skip the intro screen
   * @param {5|9|13} [o.points=9]
   * @param {'eyes'|'head'} [o.inputMode]
   * @returns {Promise<{errorPx:number, errorPct:number, quality:string, inputMode:string}>}
   */
  async run({ mode, points = 9, inputMode } = {}) {
    if (this.isOpen) throw new Error('Calibration already running');
    this._cancelled = false;
    this.el.classList.add('on');
    this._listen(window, 'keydown', (e) => {
      if (e.key === 'Escape') this.cancel();
    });
    try {
      if (inputMode) this.model.mode = inputMode;
      for (;;) {
        const chosen = mode || (await this._intro());
        const previous = this.model.toJSON();
        this.model.clear();
        try {
          if (chosen === 'follow') await this._follow();
          else await this._points(POINT_SETS[points] || POINT_SETS[9], chosen === 'assisted');
          this.model.fit();
        } catch (err) {
          if (err instanceof CancelledError) {
            // Restore the previous calibration if the user cancels half-way.
            const restored = previous.samples.length ? previous : null;
            if (restored) {
              this.model.samples = restored.samples;
              try {
                this.model.fit();
              } catch {
                this.model.clear();
              }
            }
          }
          throw err;
        }
        const stats = await this._validate();
        const choice = await this._result(stats);
        if (choice === 'accept') return { ...stats, inputMode: this.model.mode };
        if (choice === 'head' || choice === 'eyes') this.model.mode = choice;
        mode = choice === 'retry' ? mode : undefined;
      }
    } finally {
      this._close();
    }
  }

  cancel() {
    this._cancelled = true;
    this._wake?.();
  }

  _close() {
    this._unlistenAll();
    this._frameHandlers.clear();
    this.el.textContent = '';
    this.el.className = 'cal';
    this.phase = 'idle';
  }

  _interruptibleSleep(ms) {
    return new Promise((resolve) => {
      const t = setTimeout(done, ms);
      function done() {
        clearTimeout(t);
        resolve();
      }
      this._wake = done;
    }).then(() => this._check());
  }

  // ---------------------------------------------------------------- intro
  _intro() {
    const s = this.strings;
    this.phase = 'intro';
    this.el.textContent = '';
    const box = h('div', 'intro');
    const preview = h('div', 'preview');
    const canvas = h('canvas');
    const video = this.tracker.video;
    if (video) {
      video.style.cssText = '';
      preview.append(video);
      video.play?.().catch(() => {});
    }
    preview.append(canvas);
    const status = h('div', 'facestatus', '…');
    const modes = h('div', 'modes');
    const countdown = h('div', 'countdown');
    box.append(h('h1', null, s.calTitle), h('p', null, s.calIntro), preview, status, modes, countdown);

    const cancelBtn = h('button', 'btn', s.calCancel);
    cancelBtn.type = 'button';
    cancelBtn.dataset.gaTarget = '';
    box.append(cancelBtn);
    this.el.append(box);

    // Removing a <video> from the document pauses it: restart it so tracking continues.
    const detach = () => {
      if (!video) return;
      video.remove();
      video.play?.().catch(() => {});
    };
    return new Promise((resolve, reject) => {
      let remaining = 8000;
      let last = performance.now();
      const finish = (m) => {
        offFrames();
        clearInterval(timer);
        detach();
        resolve(m);
      };
      for (const [m, title, desc] of [
        ['auto', s.calModeAuto, s.calModeAutoDesc],
        ['assisted', s.calModeAssisted, s.calModeAssistedDesc],
        ['follow', s.calModeFollow, s.calModeFollowDesc],
      ]) {
        const b = h('button', 'btn' + (m === 'auto' ? ' primary' : ''), title);
        b.type = 'button';
        b.dataset.gaTarget = '';
        b.append(h('small', null, desc));
        b.addEventListener('click', () => finish(m));
        modes.append(b);
      }
      cancelBtn.addEventListener('click', () => {
        offFrames();
        clearInterval(timer);
        detach();
        reject(new CancelledError());
      });
      const ctx = canvas.getContext('2d');
      const offFrames = this._onFrames((f) => {
        preview.classList.toggle('ok', !!f.face);
        preview.classList.toggle('bad', !f.face);
        status.textContent = f.face ? `✓ ${s.calFaceOk}` : s.calFaceMissing;
        canvas.width = 320;
        canvas.height = 240;
        ctx.clearRect(0, 0, 320, 240);
        if (f.landmarks) {
          ctx.fillStyle = '#ffd400';
          for (const i of [33, 133, 263, 362, 468, 473, 159, 145, 386, 374]) {
            const p = f.landmarks[i];
            if (!p) continue;
            ctx.beginPath();
            ctx.arc(p.x * 320, p.y * 240, i >= 468 ? 4 : 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
      // Auto-start (for people using the system on their own) once a face is visible.
      const timer = setInterval(() => {
        if (this._cancelled) {
          offFrames();
          clearInterval(timer);
          detach();
          reject(new CancelledError());
          return;
        }
        const now = performance.now();
        if (this._lastFrame?.face) remaining -= now - last;
        last = now;
        countdown.textContent = s.calAutoStart(Math.max(0, Math.ceil(remaining / 1000)));
        if (remaining <= 0) finish('auto');
      }, 200);
    });
  }

  // ---------------------------------------------------------- dot calibration
  _usable(f) {
    return f && f.face && f.raw && Math.max(f.blink.left, f.blink.right) < 0.5;
  }

  async _collect(ms, fx, fy, group, { minSamples = 8, maxMs = 3500 } = {}) {
    let n = 0;
    const start = performance.now();
    const off = this._onFrames((f) => {
      if (!this._usable(f)) return;
      this.model.addSample(f.raw, fx, fy, group);
      n++;
    });
    try {
      while (performance.now() - start < ms || (n < minSamples && performance.now() - start < maxMs)) {
        await this._interruptibleSleep(50);
      }
    } finally {
      off();
    }
    return n;
  }

  _dot() {
    const dot = h('div', 'dot');
    dot.append(h('div', 'outer'), h('div', 'inner'));
    return dot;
  }

  _place(dot, fx, fy) {
    dot.style.transform = `translate(${fx * innerWidth}px, ${fy * innerHeight}px)`;
  }

  async _points(points, assisted) {
    const s = this.strings;
    this.phase = 'points';
    this.el.textContent = '';
    const hint = h('div', 'hint top', assisted ? s.calHelperClick : s.calLookDot);
    const dot = this._dot();
    this.el.append(hint, dot);
    this._place(dot, 0.5, 0.5);
    await this._interruptibleSleep(assisted ? 200 : 1200);
    for (let i = 0; i < points.length; i++) {
      const [fx, fy] = points[i];
      dot.className = 'dot' + (assisted ? ' clickable' : '');
      this._place(dot, fx, fy);
      if (assisted) {
        await this._waitForHelper(dot);
        dot.classList.add('collect');
        await this._collect(900, fx, fy, i);
      } else {
        await this._interruptibleSleep(i === 0 ? 300 : 900); // eyes travel + settle
        dot.classList.add('collect');
        await this._collect(1100, fx, fy, i);
      }
      dot.classList.add('done');
      await this._interruptibleSleep(150);
    }
  }

  _waitForHelper(dot) {
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        dot.removeEventListener('pointerdown', onClick);
        removeEventListener('keydown', onKey);
        clearInterval(poll);
      };
      const onClick = (e) => {
        e.preventDefault();
        cleanup();
        resolve();
      };
      const onKey = (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cleanup();
          resolve();
        }
      };
      const poll = setInterval(() => {
        if (this._cancelled) {
          cleanup();
          reject(new CancelledError());
        }
      }, 100);
      dot.addEventListener('pointerdown', onClick);
      addEventListener('keydown', onKey);
    });
  }

  // ------------------------------------------------------------- follow mode
  async _follow() {
    const s = this.strings;
    this.phase = 'follow';
    this.el.textContent = '';
    this.el.classList.add('follow');
    const grid = h('div', 'grid-cells');
    const cells = [];
    for (let i = 0; i < FOLLOW_COLS * FOLLOW_ROWS; i++) {
      const c = h('div');
      cells.push(c);
      grid.append(c);
    }
    const hint = h('div', 'hint top', s.calFollow);
    const ring = h('div', 'follow-ring');
    const bar = h('div', 'bar-wrap');
    const coverage = h('span', null, s.calFollowCoverage(0, cells.length));
    const finishBtn = h('button', 'btn primary', s.calFinish);
    finishBtn.type = 'button';
    finishBtn.disabled = true;
    bar.append(coverage, finishBtn);
    this.el.append(grid, hint, ring, bar);

    const counts = new Array(cells.length).fill(0);
    const history = []; // pointer positions, to compensate for eye lag
    let down = false;
    let px = innerWidth / 2;
    let py = innerHeight / 2;
    ring.style.transform = `translate(${px}px, ${py}px)`;
    const EYE_LAG_MS = 120;

    const enough = () => counts.filter((c) => c >= 8).length >= Math.ceil(cells.length * 0.75);
    this._listen(this.el, 'pointermove', (e) => {
      px = e.clientX;
      py = e.clientY;
      ring.style.transform = `translate(${px}px, ${py}px)`;
      history.push({ t: performance.now(), x: px, y: py });
      if (history.length > 120) history.shift();
    });
    this._listen(this.el, 'pointerdown', (e) => {
      if (e.target === finishBtn) return;
      down = true;
      ring.classList.add('rec');
    });
    this._listen(window, 'pointerup', () => {
      down = false;
      ring.classList.remove('rec');
    });

    const off = this._onFrames((f) => {
      if (!down || !this._usable(f)) return;
      const t = performance.now() - EYE_LAG_MS;
      let p = history[history.length - 1] || { x: px, y: py };
      for (let i = history.length - 1; i >= 0; i--) {
        if (history[i].t <= t) {
          p = history[i];
          break;
        }
      }
      const fx = p.x / innerWidth;
      const fy = p.y / innerHeight;
      const col = Math.min(FOLLOW_COLS - 1, Math.max(0, Math.floor(fx * FOLLOW_COLS)));
      const row = Math.min(FOLLOW_ROWS - 1, Math.max(0, Math.floor(fy * FOLLOW_ROWS)));
      const cell = row * FOLLOW_COLS + col;
      this.model.addSample(f.raw, fx, fy, cell);
      counts[cell]++;
      if (counts[cell] >= 8) cells[cell].classList.add('filled');
      coverage.textContent = s.calFollowCoverage(counts.filter((c) => c >= 8).length, cells.length);
      finishBtn.disabled = !enough();
    });

    try {
      await new Promise((resolve, reject) => {
        const poll = setInterval(() => {
          if (this._cancelled) {
            clearInterval(poll);
            reject(new CancelledError());
          }
        }, 100);
        const done = () => {
          if (!enough()) return;
          clearInterval(poll);
          resolve();
        };
        finishBtn.addEventListener('click', done);
        this._listen(window, 'keydown', (e) => {
          if (e.key === 'Enter') done();
        });
      });
    } finally {
      off();
      this.el.classList.remove('follow');
    }
  }

  // --------------------------------------------------------------- validation
  async _validate() {
    const s = this.strings;
    this.phase = 'validate';
    this.el.textContent = '';
    const hint = h('div', 'hint top', s.calValidate);
    const dot = this._dot();
    this.el.append(hint, dot);
    const results = [];
    const extra = [];
    for (let i = 0; i < VALIDATION_POINTS.length; i++) {
      const [fx, fy] = VALIDATION_POINTS[i];
      dot.className = 'dot';
      this._place(dot, fx, fy);
      await this._interruptibleSleep(1000);
      dot.classList.add('collect');
      const preds = [];
      const off = this._onFrames((f) => {
        if (!this._usable(f)) return;
        const p = this.predict(f.raw);
        if (p) preds.push(p);
        extra.push({ raw: f.raw, fx, fy, group: `v${i}` });
      });
      await this._interruptibleSleep(900);
      off();
      dot.classList.add('done');
      if (preds.length) {
        // Median is robust against the odd blink / glance.
        const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
        results.push({
          tx: fx * innerWidth,
          ty: fy * innerHeight,
          px: med(preds.map((p) => p.x)),
          py: med(preds.map((p) => p.y)),
        });
      }
    }
    const errs = results.map((r) => Math.hypot(r.px - r.tx, r.py - r.ty));
    const errorPx = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : Infinity;
    const diag = Math.hypot(innerWidth, innerHeight);
    const errorPct = (errorPx / diag) * 100;
    const quality = errorPct < 6 ? 'good' : errorPct < 11 ? 'fair' : 'poor';

    // The validation data is valuable too: add it and refit.
    for (const e of extra) this.model.addSample(e.raw, e.fx, e.fy, e.group);
    try {
      this.model.fit();
    } catch {
      /* keep previous fit */
    }
    return { errorPx: Math.round(errorPx), errorPct: +errorPct.toFixed(1), quality, points: results };
  }

  // ------------------------------------------------------------------ result
  _result(stats) {
    const s = this.strings;
    this.phase = 'result';
    this.el.textContent = '';
    const box = h('div', 'result');
    for (const r of stats.points) {
      const t = h('div', 'tgt-dot');
      t.style.left = r.tx + 'px';
      t.style.top = r.ty + 'px';
      const e = h('div', 'err-dot');
      e.style.left = r.px + 'px';
      e.style.top = r.py + 'px';
      const line = h('div', 'err-line');
      const len = Math.hypot(r.px - r.tx, r.py - r.ty);
      line.style.cssText = `left:${r.tx}px;top:${r.ty}px;width:${len}px;transform:rotate(${Math.atan2(r.py - r.ty, r.px - r.tx)}rad)`;
      this.el.append(line, t, e);
    }
    const countdown = h('div', 'countdown');
    box.append(
      h('h1', null, s.calResult),
      h('div', 'q ' + stats.quality, s.calQuality[stats.quality]),
      h('p', null, Number.isFinite(stats.errorPx) ? s.calAccuracy(stats.errorPx, stats.errorPct) : ''),
    );
    const row = h('div', 'row2');
    box.append(row, countdown);
    this.el.append(box);

    return new Promise((resolve, reject) => {
      let remaining = stats.quality === 'poor' ? 20000 : 10000;
      const finish = (v) => {
        clearInterval(timer);
        resolve(v);
      };
      const add = (label, value, primary) => {
        const b = h('button', 'btn' + (primary ? ' primary' : ''), label);
        b.type = 'button';
        b.dataset.gaTarget = '';
        b.addEventListener('click', () => finish(value));
        row.append(b);
      };
      add(s.calAccept, 'accept', stats.quality !== 'poor');
      add(s.calRetry, 'retry', stats.quality === 'poor');
      if (this.model.mode === 'eyes') add(s.calHeadMode, 'head');
      else add(s.calEyeMode, 'eyes');
      const timer = setInterval(() => {
        if (this._cancelled) {
          clearInterval(timer);
          reject(new CancelledError());
          return;
        }
        remaining -= 250;
        countdown.textContent = s.calAutoAccept(Math.max(0, Math.ceil(remaining / 1000)));
        if (remaining <= 0) finish('accept');
      }, 250);
    });
  }

  destroy() {
    this.cancel();
    this._offFrame?.();
    this.el.remove();
  }
}
