/*! HeadTrackDisability (GazeAccess) | (c) Georges Antypas | MIT License | https://www.linkedin.com/in/georges-antypas-b1129418/ */
var GazeAccess = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/browser.js
  var browser_exports = {};
  __export(browser_exports, {
    default: () => browser_default
  });

  // src/index.js
  var index_exports = {};
  __export(index_exports, {
    DEFAULTS: () => DEFAULTS,
    DEFAULT_ASSETS: () => DEFAULT_ASSETS,
    FINGERS: () => FINGERS,
    FINGER_JOINTS: () => FINGER_JOINTS,
    GazeAccess: () => GazeAccess,
    GazeModel: () => GazeModel,
    HAND_CONNECTIONS: () => HAND_CONNECTIONS,
    INTERACTIVE_SELECTOR: () => INTERACTIVE_SELECTOR,
    MouseTracker: () => MouseTracker,
    OneEuroFilter: () => OneEuroFilter,
    PINCH: () => PINCH,
    PointFilter: () => PointFilter,
    RAW_INDEX: () => RAW_INDEX,
    RAW_KEYS: () => RAW_KEYS,
    RidgeRegression: () => RidgeRegression,
    SIM_ASPECT: () => SIM_ASPECT,
    TargetFinder: () => TargetFinder,
    WebcamTracker: () => WebcamTracker,
    buildVector: () => buildVector,
    describeHand: () => describeHand,
    drawHand: () => drawHand,
    extractFeatures: () => extractFeatures,
    fingerCurls: () => fingerCurls,
    fingerStates: () => fingerStates,
    gestureName: () => gestureName,
    handDistance: () => handDistance,
    init: () => init,
    isEditable: () => isEditable,
    simulatedHand: () => simulatedHand,
    smoothingToParams: () => smoothingToParams
  });

  // src/core/emitter.js
  var Emitter = class {
    constructor() {
      this._handlers = /* @__PURE__ */ new Map();
    }
    on(type, fn) {
      if (!this._handlers.has(type)) this._handlers.set(type, /* @__PURE__ */ new Set());
      this._handlers.get(type).add(fn);
      return () => this.off(type, fn);
    }
    once(type, fn) {
      const off = this.on(type, (...args) => {
        off();
        fn(...args);
      });
      return off;
    }
    off(type, fn) {
      this._handlers.get(type)?.delete(fn);
    }
    emit(type, payload) {
      const set = this._handlers.get(type);
      if (!set) return;
      for (const fn of [...set]) {
        try {
          fn(payload);
        } catch (err) {
          console.error(`[GazeAccess] "${type}" handler failed`, err);
        }
      }
    }
  };

  // src/core/filters.js
  var LowPass = class {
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
  };
  var alphaFor = (cutoff, dt) => {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  };
  var OneEuroFilter = class {
    /**
     * @param {object} o
     * @param {number} [o.minCutoff=1] Hz. Lower = smoother (more lag at rest).
     * @param {number} [o.beta=0.007] Speed coefficient. Higher = less lag when moving.
     * @param {number} [o.dCutoff=1] Hz. Cutoff for the derivative.
     */
    constructor({ minCutoff = 1, beta = 7e-3, dCutoff = 1 } = {}) {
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
      const dt = Math.max((timestampMs - this.lastTime) / 1e3, 1e-3);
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
  };
  var PointFilter = class {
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
  };
  function smoothingToParams(level) {
    const s = Math.min(1, Math.max(0, level));
    return {
      minCutoff: 3 * Math.pow(0.04, s),
      // 3 Hz .. 0.12 Hz
      beta: 0.02 * Math.pow(0.1, s),
      // 0.02 .. 0.002
      dCutoff: 1
    };
  }

  // src/core/regression.js
  function solveSPD(A, b) {
    const n = A.length;
    const L = Array.from({ length: n }, () => new Float64Array(n));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = A[i][j];
        for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
        if (i === j) {
          L[i][i] = Math.sqrt(Math.max(sum, 1e-12));
        } else {
          L[i][j] = sum / L[j][j];
        }
      }
    }
    const y = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let sum = b[i];
      for (let k = 0; k < i; k++) sum -= L[i][k] * y[k];
      y[i] = sum / L[i][i];
    }
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = y[i];
      for (let k = i + 1; k < n; k++) sum -= L[k][i] * x[k];
      x[i] = sum / L[i][i];
    }
    return x;
  }
  var RidgeRegression = class _RidgeRegression {
    constructor(lambda = 1) {
      this.lambda = lambda;
      this.mean = null;
      this.std = null;
      this.weights = null;
    }
    /**
     * @param {number[][]} X samples x features
     * @param {number[][]} Y samples x outputs
     * @param {number[]} [w] optional per-sample weights
     */
    fit(X, Y, w) {
      const n = X.length;
      if (!n) throw new Error("RidgeRegression.fit: no samples");
      const d = X[0].length;
      const outs = Y[0].length;
      const mean = new Float64Array(d);
      const std = new Float64Array(d);
      for (const row of X) for (let j = 0; j < d; j++) mean[j] += row[j] / n;
      for (const row of X) for (let j = 0; j < d; j++) std[j] += (row[j] - mean[j]) ** 2 / n;
      for (let j = 0; j < d; j++) std[j] = Math.sqrt(std[j]) || 1;
      this.mean = mean;
      this.std = std;
      const D = d + 1;
      const A = Array.from({ length: D }, () => new Float64Array(D));
      const B = Array.from({ length: outs }, () => new Float64Array(D));
      const z = new Float64Array(D);
      for (let i = 0; i < n; i++) {
        const wi = w ? w[i] : 1;
        for (let j = 0; j < d; j++) z[j] = (X[i][j] - mean[j]) / std[j];
        z[d] = 1;
        for (let a = 0; a < D; a++) {
          const za = z[a] * wi;
          for (let b = a; b < D; b++) A[a][b] += za * z[b];
          for (let o = 0; o < outs; o++) B[o][a] += za * Y[i][o];
        }
      }
      for (let a = 0; a < D; a++) for (let b = 0; b < a; b++) A[a][b] = A[b][a];
      for (let j = 0; j < d; j++) A[j][j] += this.lambda;
      A[d][d] += 1e-9;
      this.weights = B.map((b) => solveSPD(A, b));
      return this;
    }
    predict(x) {
      if (!this.weights) throw new Error("RidgeRegression: not fitted");
      const d = this.mean.length;
      return this.weights.map((wt) => {
        let s = wt[d];
        for (let j = 0; j < d; j++) s += wt[j] * ((x[j] - this.mean[j]) / this.std[j]);
        return s;
      });
    }
    toJSON() {
      return {
        lambda: this.lambda,
        mean: Array.from(this.mean),
        std: Array.from(this.std),
        weights: this.weights.map((w) => Array.from(w))
      };
    }
    static fromJSON(o) {
      const r = new _RidgeRegression(o.lambda);
      r.mean = Float64Array.from(o.mean);
      r.std = Float64Array.from(o.std);
      r.weights = o.weights.map((w) => Float64Array.from(w));
      return r;
    }
  };

  // src/core/features.js
  var EYES = {
    right: { outer: 33, inner: 133, upper: 159, lower: 145 },
    left: { outer: 263, inner: 362, upper: 386, lower: 374 }
  };
  var IRIS_CENTERS = [468, 473];
  var NOSE_TIP = 1;
  var FOREHEAD = 10;
  var CHIN = 152;
  var RAW_KEYS = [
    "rIx",
    "rIy",
    "lIx",
    "lIy",
    // iris position in each eye frame
    "rLid",
    "lLid",
    // iris height between the lids (0 = top, 1 = bottom)
    "rOpen",
    "lOpen",
    // eye openness (lid gap / eye width)
    "bsH",
    "bsV",
    // blendshape gaze (horizontal / vertical)
    "yaw",
    "pitch",
    "roll",
    // head rotation (radians)
    "faceX",
    "faceY",
    "faceScale",
    // head position in the image
    "noseX",
    "noseY",
    // nose tip relative to face centre
    "noseTipX",
    "noseTipY"
    // nose tip in the image (head mouse)
  ];
  var RAW_INDEX = Object.fromEntries(RAW_KEYS.map((k, i) => [k, i]));
  var sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var dot = (a, b) => a.x * b.x + a.y * b.y;
  var len = (a) => Math.hypot(a.x, a.y);
  function eyeFeatures(lm, eye, irisCandidates) {
    const outer = lm[eye.outer];
    const inner = lm[eye.inner];
    const center = { x: (outer.x + inner.x) / 2, y: (outer.y + inner.y) / 2 };
    const axis = sub(inner, outer);
    const width = len(axis) || 1e-6;
    const u = { x: axis.x / width, y: axis.y / width };
    const v = { x: -u.y, y: u.x };
    let iris = irisCandidates[0];
    let best = Infinity;
    for (const c of irisCandidates) {
      const d = len(sub(c, center));
      if (d < best) {
        best = d;
        iris = c;
      }
    }
    const rel = sub(iris, center);
    const upper = lm[eye.upper];
    const lower = lm[eye.lower];
    const lidGap = dot(sub(lower, upper), v);
    const lidPos = lidGap !== 0 ? dot(sub(iris, upper), v) / lidGap : 0.5;
    return {
      ix: dot(rel, u) / width,
      iy: dot(rel, v) / width,
      lid: lidPos,
      open: Math.abs(lidGap) / width
    };
  }
  function headPoseFromMatrix(matrix) {
    const m = matrix?.data;
    if (!m || m.length < 16) return null;
    const fx = m[8], fy = m[9], fz = m[10];
    return {
      yaw: Math.atan2(fx, fz),
      pitch: Math.atan2(-fy, Math.hypot(fx, fz)),
      roll: Math.atan2(m[1], m[0])
    };
  }
  function blend(categories, name) {
    if (!categories) return 0;
    for (const c of categories) if (c.categoryName === name) return c.score;
    return 0;
  }
  function extractFeatures(lm, blendshapes, matrix) {
    const irises = IRIS_CENTERS.map((i) => lm[i]).filter(Boolean);
    const r = eyeFeatures(lm, EYES.right, irises);
    const l = eyeFeatures(lm, EYES.left, irises);
    const rOuter = lm[EYES.right.outer];
    const lOuter = lm[EYES.left.outer];
    const faceCenter = { x: (rOuter.x + lOuter.x) / 2, y: (rOuter.y + lOuter.y) / 2 };
    const interOcular = len(sub(lOuter, rOuter)) || 1e-6;
    const nose = lm[NOSE_TIP];
    const eyeAxis = { x: (lOuter.x - rOuter.x) / interOcular, y: (lOuter.y - rOuter.y) / interOcular };
    const eyeNormal = { x: -eyeAxis.y, y: eyeAxis.x };
    const noseRel = sub(nose, faceCenter);
    let pose = headPoseFromMatrix(matrix);
    if (!pose) {
      const top = lm[FOREHEAD];
      const bottom = lm[CHIN];
      const faceH = len(sub(bottom, top)) || 1e-6;
      pose = {
        yaw: dot(noseRel, eyeAxis) / interOcular,
        pitch: (dot(sub(nose, top), eyeNormal) / faceH - 0.5) * 2,
        roll: Math.atan2(eyeAxis.y, eyeAxis.x)
      };
    }
    const bsH = (blend(blendshapes, "eyeLookOutLeft") - blend(blendshapes, "eyeLookInLeft") + blend(blendshapes, "eyeLookInRight") - blend(blendshapes, "eyeLookOutRight")) / 2;
    const bsV = (blend(blendshapes, "eyeLookUpLeft") + blend(blendshapes, "eyeLookUpRight") - blend(blendshapes, "eyeLookDownLeft") - blend(blendshapes, "eyeLookDownRight")) / 2;
    const raw = new Float64Array(RAW_KEYS.length);
    const set = (k, v) => raw[RAW_INDEX[k]] = Number.isFinite(v) ? v : 0;
    set("rIx", r.ix);
    set("rIy", r.iy);
    set("lIx", l.ix);
    set("lIy", l.iy);
    set("rLid", r.lid);
    set("lLid", l.lid);
    set("rOpen", r.open);
    set("lOpen", l.open);
    set("bsH", bsH);
    set("bsV", bsV);
    set("yaw", pose.yaw);
    set("pitch", pose.pitch);
    set("roll", pose.roll);
    set("faceX", faceCenter.x);
    set("faceY", faceCenter.y);
    set("faceScale", interOcular);
    set("noseX", dot(noseRel, eyeAxis) / interOcular);
    set("noseY", dot(noseRel, eyeNormal) / interOcular);
    set("noseTipX", nose.x);
    set("noseTipY", nose.y);
    const hasBlend = Array.isArray(blendshapes) && blendshapes.length > 0;
    const blink = hasBlend ? { left: blend(blendshapes, "eyeBlinkLeft"), right: blend(blendshapes, "eyeBlinkRight") } : (
      // Openness ~0.25-0.35 when open, < 0.1 when closed.
      { left: clamp01(1 - l.open / 0.25), right: clamp01(1 - r.open / 0.25) }
    );
    return { raw, blink };
  }
  var clamp01 = (v) => Math.min(1, Math.max(0, v));
  function buildVector(raw, mode = "eyes") {
    const g = (k) => raw[RAW_INDEX[k]];
    const yaw = g("yaw");
    const pitch = g("pitch");
    if (mode === "head") {
      return [yaw, pitch, g("noseX"), g("noseY"), g("faceX"), g("faceY"), yaw * pitch, yaw * yaw, pitch * pitch];
    }
    const ix = (g("rIx") + g("lIx")) / 2;
    const iy = (g("rIy") + g("lIy")) / 2;
    const lid = (g("rLid") + g("lLid")) / 2;
    const open = (g("rOpen") + g("lOpen")) / 2;
    return [
      g("rIx"),
      g("lIx"),
      g("rIy"),
      g("lIy"),
      lid,
      open,
      g("bsH"),
      g("bsV"),
      yaw,
      pitch,
      g("faceX"),
      g("faceY"),
      g("faceScale"),
      ix * ix,
      iy * iy,
      ix * iy,
      ix * yaw,
      iy * pitch,
      lid * lid
    ];
  }
  function headCenterFrom(raws) {
    const med = (k) => {
      const v = raws.map((r) => r[RAW_INDEX[k]]).sort((a, b) => a - b);
      return v[v.length >> 1];
    };
    return { x: med("noseTipX"), y: med("noseTipY"), scale: med("faceScale") || 0.15 };
  }
  function headToScreen(raw, center, { sensitivity = 1, invertX = false, invertY = false } = {}) {
    const dx = (raw[RAW_INDEX.noseTipX] - center.x) / center.scale;
    const dy = (raw[RAW_INDEX.noseTipY] - center.y) / center.scale;
    const sx = invertX ? -1 : 1;
    const sy = invertY ? -1 : 1;
    return { fx: 0.5 - sx * sensitivity * 0.9 * dx, fy: 0.5 + sy * sensitivity * 1.2 * dy };
  }

  // src/core/model.js
  var LAMBDAS = [0.01, 0.1, 0.5, 2, 8, 32];
  var GazeModel = class _GazeModel {
    constructor({ mode = "eyes" } = {}) {
      this.mode = mode;
      this.samples = [];
      this.reg = null;
      this.lambda = null;
      this.trainingError = null;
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
      const groups = /* @__PURE__ */ new Map();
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
        Y: samples.map((s) => [s.fx, s.fy])
      };
    }
    /**
     * Fit the model. The ridge strength is chosen by leave-one-target-out
     * cross-validation, which measures how well we predict a screen position
     * we never trained on.
     */
    fit() {
      const samples = _GazeModel.rejectOutliers(this.samples, this.mode);
      if (samples.length < 6) throw new Error("Not enough calibration samples");
      const groups = [...new Set(samples.map((s) => s.group))];
      const aspect = 16 / 9;
      const err = (p, s) => Math.hypot((p[0] - s.fx) * aspect, p[1] - s.fy) / Math.hypot(aspect, 1);
      let bestLambda = LAMBDAS[2];
      if (groups.length >= 4) {
        let bestErr = Infinity;
        for (const lambda of LAMBDAS) {
          let total2 = 0;
          let count = 0;
          for (const g of groups) {
            const train = samples.filter((s) => s.group !== g);
            const test = samples.filter((s) => s.group === g);
            if (train.length < 6) continue;
            const { X: X2, Y: Y2 } = this._xy(train);
            const reg = new RidgeRegression(lambda).fit(X2, Y2);
            for (const s of test) {
              total2 += err(reg.predict(buildVector(s.raw, this.mode)), s);
              count++;
            }
          }
          const e = total2 / Math.max(count, 1);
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
        samples: this.samples.map((s) => ({ ...s, raw: s.raw.map((v) => +v.toFixed(5)) }))
      };
    }
    static fromJSON(o) {
      if (!o || o.version !== 1 || JSON.stringify(o.keys) !== JSON.stringify(RAW_KEYS)) return null;
      const m = new _GazeModel({ mode: o.mode });
      m.samples = o.samples;
      try {
        m.fit();
      } catch {
        return null;
      }
      return m;
    }
  };

  // src/core/targets.js
  var INTERACTIVE_SELECTOR = [
    "a[href]",
    "button",
    "input:not([type=hidden])",
    "select",
    "textarea",
    "summary",
    "label[for]",
    "label:has(input, select, textarea)",
    "[role=button]",
    "[role=link]",
    "[role=checkbox]",
    "[role=radio]",
    "[role=tab]",
    "[role=menuitem]",
    "[role=option]",
    "[role=switch]",
    "[role=slider]",
    "[onclick]",
    '[contenteditable=""]',
    "[contenteditable=true]",
    '[tabindex]:not([tabindex="-1"])',
    "[data-gaze-target]"
  ].join(",");
  var distToRect = (x, y, r) => {
    const dx = Math.max(r.left - x, 0, x - r.right);
    const dy = Math.max(r.top - y, 0, y - r.bottom);
    return Math.hypot(dx, dy);
  };
  var TargetFinder = class {
    /**
     * @param {object} o
     * @param {() => Element[]} o.uiTargets interactive elements of the library's own UI
     * @param {() => boolean} o.uiExclusive when true, page elements are ignored (modal UI open)
     * @param {Element} o.host the library's shadow host, to recognise occlusion by our own UI
     */
    constructor({ uiTargets, uiExclusive, host, snapRadius = 60 }) {
      this.uiTargets = uiTargets;
      this.uiExclusive = uiExclusive;
      this.host = host;
      this.snapRadius = snapRadius;
      this._cache = null;
      this._cacheTime = 0;
      this._dirty = true;
      const markDirty = () => this._dirty = true;
      addEventListener("scroll", markDirty, { passive: true, capture: true });
      addEventListener("resize", markDirty, { passive: true });
      this._mo = new MutationObserver(markDirty);
      this._mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "hidden", "disabled"] });
      this._cleanup = () => {
        removeEventListener("scroll", markDirty, { capture: true });
        removeEventListener("resize", markDirty);
        this._mo.disconnect();
      };
    }
    destroy() {
      this._cleanup();
    }
    _pageCandidates() {
      const now = performance.now();
      if (this._cache && !this._dirty && now - this._cacheTime < 1e3) return this._cache;
      if (this._cache && now - this._cacheTime < 120) return this._cache;
      const vw = innerWidth;
      const vh = innerHeight;
      const list = [];
      for (const el of document.querySelectorAll(INTERACTIVE_SELECTOR)) {
        if (el.closest("[data-gaze-ignore]") || el.disabled || el.getAttribute("aria-disabled") === "true") continue;
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0 || r.top > vh || r.left > vw) continue;
        list.push({ el, r });
      }
      this._cache = list;
      this._cacheTime = now;
      this._dirty = false;
      return list;
    }
    _visibleAt(el, r, x, y) {
      const px = Math.min(Math.max(x, r.left + 1), r.right - 1);
      const py = Math.min(Math.max(y, r.top + 1), r.bottom - 1);
      const hit = document.elementFromPoint(px, py);
      if (!hit || hit === this.host) return false;
      return el === hit || el.contains(hit) || hit.contains(el) || hit.tagName === "LABEL" && hit.control === el;
    }
    /** @returns {{el: Element, ui: boolean}|null} */
    find(x, y) {
      let best = null;
      let bestD = Infinity;
      for (const el of this.uiTargets()) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const d = distToRect(x, y, r);
        if (d < bestD) {
          bestD = d;
          best = el;
        }
      }
      if (best && bestD <= Math.min(this.snapRadius, 24)) return { el: best, ui: true };
      if (this.uiExclusive()) return best && bestD <= this.snapRadius ? { el: best, ui: true } : null;
      const cands = this._pageCandidates();
      const scored = [];
      for (const c of cands) {
        const r = c.el.getBoundingClientRect();
        const d = distToRect(x, y, r);
        if (d > this.snapRadius) continue;
        scored.push({ el: c.el, r, d, area: r.width * r.height });
      }
      scored.sort((a, b) => a.d - b.d || a.area - b.area);
      for (const s of scored.slice(0, 4)) {
        if (this._visibleAt(s.el, s.r, x, y)) return { el: s.el, ui: false };
      }
      if (best && bestD <= this.snapRadius) return { el: best, ui: true };
      return null;
    }
  };
  function isEditable(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === "TEXTAREA") return !el.readOnly;
    if (el.tagName !== "INPUT") return false;
    const t = (el.type || "text").toLowerCase();
    return !el.readOnly && ["text", "search", "email", "url", "tel", "password", "number"].includes(t);
  }

  // src/core/wink.js
  var WinkDetector = class {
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
      const b = this.base || (this.base = { l: L, r: R });
      const relL = L / (b.l || 1e-6);
      const relR = R / (b.r || 1e-6);
      const out = { eye: null, progress: 0, started: false, fire: false, aborted: false };
      if (this.eye) {
        const [w, other] = this.eye === "left" ? [relL, relR] : [relR, relL];
        if (w < o.holdClosed && other - w > o.holdGap) {
          this.lostAt = null;
        } else {
          this.lostAt ?? (this.lostAt = t);
          if (t - this.lostAt > o.graceMs) {
            out.aborted = !this.fired;
            this.reset();
          }
        }
      }
      if (!this.eye) {
        const eye = relL < o.startClosed && relR > o.startOpen ? "left" : relR < o.startClosed && relL > o.startOpen ? "right" : null;
        if (!eye) {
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
  };

  // src/core/pose.js
  var DEG = 180 / Math.PI;
  var AXES = ["yaw", "pitch"];
  var PoseReader = class {
    constructor() {
      this.reset();
    }
    reset() {
      this.sign = { yaw: -1, pitch: -1 };
      this.acc = { yaw: 0, pitch: 0 };
      this.mean = null;
    }
    /**
     * @param {object} head raw features by name (see RAW_KEYS)
     * @param {Array<{x:number,y:number}>} [landmarks] face landmarks (normalised image coordinates)
     * @param {number} [aspect] video width / height
     * @param {boolean} [mouse] mouse simulation: the pointer stands for the head
     * @returns {{yaw:number, pitch:number, roll:number}}
     */
    read(head, landmarks, aspect = 4 / 3, mouse = false) {
      if (mouse) {
        return {
          yaw: round((head.noseX - 0.5) * 2 * 80),
          pitch: round((0.5 - head.noseY) * 2 * 60),
          roll: round((head.roll || 0) * DEG)
        };
      }
      const mat = { yaw: head.yaw, pitch: head.pitch };
      const geo = { yaw: -head.noseX, pitch: -head.noseY };
      if (!this.mean) this.mean = { mat: { ...mat }, geo: { ...geo } };
      for (const k of AXES) {
        const dm = mat[k] - this.mean.mat[k];
        const dg = geo[k] - this.mean.geo[k];
        this.mean.mat[k] += (mat[k] - this.mean.mat[k]) * 0.05;
        this.mean.geo[k] += (geo[k] - this.mean.geo[k]) * 0.05;
        this.acc[k] = this.acc[k] * 0.99 + dm * dg;
        if (Math.abs(this.acc[k]) > 0.02) this.sign[k] = Math.sign(this.acc[k]);
      }
      let roll;
      const r = landmarks?.[33];
      const l = landmarks?.[263];
      if (r && l) roll = -Math.atan2(l.y - r.y, (l.x - r.x) * aspect) * DEG;
      else roll = (head.roll || 0) * DEG;
      return {
        yaw: round(this.sign.yaw * mat.yaw * DEG),
        pitch: round(this.sign.pitch * mat.pitch * DEG),
        roll: round(roll)
      };
    }
  };
  var round = (v) => Number.isFinite(v) ? Math.round(v * 10) / 10 : 0;

  // src/core/hands.js
  var HAND_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
  var FINGERS = ["thumb", "index", "middle", "ring", "pinky"];
  var FINGER_JOINTS = {
    thumb: [1, 2, 3, 4],
    index: [5, 6, 7, 8],
    middle: [9, 10, 11, 12],
    ring: [13, 14, 15, 16],
    pinky: [17, 18, 19, 20]
  };
  var HAND_CONNECTIONS = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [0, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [5, 9],
    [9, 10],
    [10, 11],
    [11, 12],
    [9, 13],
    [13, 14],
    [14, 15],
    [15, 16],
    [13, 17],
    [17, 18],
    [18, 19],
    [19, 20],
    [0, 17]
  ];
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
  var clamp012 = (v) => Math.min(1, Math.max(0, v));
  function fingerStates(lm) {
    if (!lm || lm.length < 21) return null;
    const wrist = lm[0];
    const palm = dist(lm[0], lm[9]) || 1e-6;
    const ext = (tip, pip) => dist(lm[tip], wrist) > dist(lm[pip], wrist) * 1.15;
    const f = {
      // Measured on 600 photos of nine signs: these limits stand well clear of a folded thumb (at most 0.56 and 0.02 in 95 % of them).
      thumb: dist(lm[4], lm[9]) > 0.6 * palm && dist(lm[4], lm[17]) - dist(lm[3], lm[17]) > 0.1 * palm,
      index: ext(8, 6),
      middle: ext(12, 10),
      ring: ext(16, 14),
      pinky: ext(20, 18)
    };
    const knucklesTop = Math.min(lm[5].y, lm[9].y, lm[13].y, lm[17].y);
    f.thumbUp = f.thumb && !f.index && !f.middle && !f.ring && !f.pinky && lm[4].y < knucklesTop - 0.35 * palm;
    return f;
  }
  function angle(a, b, c) {
    const u = { x: b.x - a.x, y: b.y - a.y, z: (b.z || 0) - (a.z || 0) };
    const v = { x: c.x - b.x, y: c.y - b.y, z: (c.z || 0) - (b.z || 0) };
    const d = Math.hypot(u.x, u.y, u.z) * Math.hypot(v.x, v.y, v.z) || 1e-9;
    return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y + u.z * v.z) / d))) * 180 / Math.PI;
  }
  function fingerCurls(lm) {
    const out = {};
    for (const f of FINGERS) {
      const [a, b, c, d] = FINGER_JOINTS[f];
      const sum = (f === "thumb" ? 0 : angle(lm[0], lm[a], lm[b])) + angle(lm[a], lm[b], lm[c]) + angle(lm[b], lm[c], lm[d]);
      out[f] = clamp012(sum / (f === "thumb" ? 100 : 230));
    }
    return out;
  }
  var PINCH = 0.33;
  function gestureName(f, pinch, curl) {
    if (!f) return null;
    const n = ["index", "middle", "ring", "pinky"].filter((k) => f[k]).length;
    if (f.thumbUp) return "thumbs-up";
    if (pinch < 0.3 && !f.middle && !f.ring && !f.pinky && (curl?.index ?? 0) < 0.75) return "pinch";
    if (n === 0) return "fist";
    if (n === 4 && f.thumb) return "open";
    if (n === 1 && f.index) return "point";
    if (n === 2 && f.index && f.middle) return "peace";
    if (n === 2 && f.index && f.pinky) return "rock";
    return null;
  }
  function describeHand(lm, side = "right", score = 1, aspect = 1) {
    const p = aspect === 1 ? lm : lm.map((q) => ({ x: q.x * aspect, y: q.y, z: (q.z || 0) * aspect }));
    const f = fingerStates(p);
    const size = dist(p[0], p[9]) || 1e-6;
    const pinch = dist3(p[4], p[8]) / size;
    const extended = { thumb: f.thumb, index: f.index, middle: f.middle, ring: f.ring, pinky: f.pinky };
    const count = FINGERS.filter((k) => extended[k]).length;
    const curl = fingerCurls(p);
    const palm = [0, 5, 9, 13, 17].map((i) => lm[i]);
    const v1 = { x: p[8].x - p[5].x, y: p[8].y - p[5].y };
    const v2 = { x: p[20].x - p[17].x, y: p[20].y - p[17].y };
    const spread = Math.abs(Math.atan2(v1.x * v2.y - v1.y * v2.x, v1.x * v2.x + v1.y * v2.y)) * 180 / Math.PI;
    return {
      side,
      score,
      landmarks: lm.map((q) => ({ x: 1 - q.x, y: q.y, z: q.z || 0 })),
      x: 1 - palm.reduce((a, q) => a + q.x, 0) / 5,
      y: palm.reduce((a, q) => a + q.y, 0) / 5,
      size,
      aspect,
      extended,
      count,
      curl,
      pinch,
      spread,
      thumbUp: f.thumbUp,
      gesture: gestureName(f, pinch, curl)
    };
  }
  function handDistance(hand, a, b) {
    const p = hand.landmarks[a], q = hand.landmarks[b];
    return Math.hypot((p.x - q.x) * (hand.aspect || 1), p.y - q.y) / (hand.size || 1e-6);
  }
  function handsFromResult(result, aspect = 1) {
    const out = [];
    (result?.landmarks || []).forEach((lm, i) => {
      if (!lm || lm.length < 21) return;
      const cat = result.handedness?.[i]?.[0] || result.handednesses?.[i]?.[0];
      const side = cat?.categoryName === "Left" ? "right" : "left";
      out.push(describeHand(lm, side, cat?.score ?? 1, aspect));
    });
    return out;
  }
  var SIM_ASPECT = 4 / 3;
  function simulatedHand({ x = 0.5, y = 0.5, curl = [0, 0, 0, 0, 0], spread = 1, touch = 0, touchAmount = 0, thumbUp = false, size = 0.17 }) {
    const L = size;
    const lm = new Array(21);
    const P = (px, py, pz = 0) => ({ x: px, y: py, z: pz });
    const wrist = P(0, 0.55 * L);
    lm[0] = wrist;
    const bases = [[-0.33, -0.42], [-0.1, -0.45], [0.12, -0.42], [0.31, -0.34]];
    const tilt = [-9, -2, 5, 12];
    const lens = [[0.42, 0.26, 0.2], [0.47, 0.3, 0.22], [0.44, 0.28, 0.21], [0.34, 0.21, 0.19]];
    const bend = [75, 100, 70];
    const fingerTip = [];
    for (let i = 0; i < 4; i++) {
      const c = curl[i + 1] ?? 0;
      const k = 5 + i * 4;
      let p = P(bases[i][0] * L, bases[i][1] * L);
      lm[k] = p;
      const a = tilt[i] * spread * Math.PI / 180;
      const u = { x: Math.sin(a), y: -Math.cos(a) };
      let th = 0;
      for (let j = 0; j < 3; j++) {
        th += bend[j] * c * Math.PI / 180;
        const len2 = lens[i][j] * L;
        p = P(p.x + u.x * Math.cos(th) * len2, p.y + u.y * Math.cos(th) * len2, p.z - Math.sin(th) * len2);
        lm[k + j + 1] = p;
      }
      fingerTip.push(p);
    }
    const tc = curl[0] ?? 0;
    if (thumbUp) {
      lm[1] = P(-0.4 * L, -0.15 * L);
      lm[2] = P(-0.45 * L, -0.5 * L);
      lm[3] = P(-0.47 * L, -0.85 * L);
      lm[4] = P(-0.48 * L, -1.2 * L);
    } else {
      lm[1] = P(-0.4 * L, 0.22 * L);
      const a0 = -52 * Math.PI / 180;
      let p = lm[1], th = 0;
      const segs = [0.42, 0.34, 0.28];
      for (let j = 0; j < 3; j++) {
        th += (j === 0 ? 50 : 45) * tc * Math.PI / 180;
        const a = a0 + th * 1.3;
        p = P(p.x + Math.sin(a) * segs[j] * L, p.y - Math.cos(a) * segs[j] * L, p.z - Math.sin(th) * 0.3 * segs[j] * L);
        lm[2 + j] = p;
      }
      if (touch >= 1 && touch <= 4 && touchAmount > 0) {
        const target = fingerTip[touch - 1];
        const tip = lm[4];
        const m = touchAmount;
        const to = P(tip.x + (target.x - tip.x) * m, tip.y + (target.y - tip.y) * m, tip.z + (target.z - tip.z) * m);
        lm[4] = to;
        lm[3] = P(lm[1].x + (to.x - lm[1].x) * 0.72 - 0.08 * L * m, lm[1].y + (to.y - lm[1].y) * 0.72, to.z * 0.7);
        lm[2] = P(lm[1].x + (to.x - lm[1].x) * 0.38 - 0.1 * L * m, lm[1].y + (to.y - lm[1].y) * 0.38, to.z * 0.3);
      }
    }
    return lm.map((p) => ({ x: x - p.x / SIM_ASPECT, y: y + p.y, z: p.z / SIM_ASPECT }));
  }
  function drawHand(ctx, hand, o = {}) {
    const W = o.width ?? ctx.canvas.width;
    const H = o.height ?? ctx.canvas.height;
    const lm = hand.landmarks;
    ctx.save();
    ctx.strokeStyle = o.color || "rgba(120, 220, 255, 0.95)";
    ctx.lineWidth = o.lineWidth || Math.max(2, W / 220);
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.moveTo(lm[a].x * W, lm[a].y * H);
      ctx.lineTo(lm[b].x * W, lm[b].y * H);
    }
    ctx.stroke();
    ctx.fillStyle = o.joints || "#ffd400";
    const r = ctx.lineWidth * 1.4;
    for (const p of lm) {
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // src/trackers/webcam.js
  var MP_VERSION = "0.10.21";
  var DEFAULT_ASSETS = {
    visionBundleUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`,
    wasmBaseUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`,
    modelAssetUrl: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    handModelAssetUrl: HAND_MODEL_URL
  };
  var WebcamTracker = class extends Emitter {
    constructor(options = {}) {
      super();
      this.options = { ...DEFAULT_ASSETS, delegate: "GPU", numFaces: 1, hands: 0, trackFace: true, maxFps: 30, width: 640, height: 480, ...options };
      this.video = null;
      this.stream = null;
      this.landmarker = null;
      this.running = false;
      this._lastVideoTime = -1;
      this._lastDetect = 0;
    }
    get kind() {
      return "webcam";
    }
    async _vision() {
      const o = this.options;
      this._visionP ?? (this._visionP = (async () => {
        const vision = await import(
          /* webpackIgnore: true */
          /* @vite-ignore */
          o.visionBundleUrl
        );
        const fileset = await vision.FilesetResolver.forVisionTasks(o.wasmBaseUrl);
        return { vision, fileset };
      })());
      return this._visionP;
    }
    /** Creates a MediaPipe task, on the GPU when possible. */
    async _create(kind, settings) {
      const o = this.options;
      const { vision, fileset } = await this._vision();
      const make = (delegate) => vision[kind].createFromOptions(fileset, {
        baseOptions: { modelAssetPath: kind === "HandLandmarker" ? o.handModelAssetUrl : o.modelAssetUrl, delegate },
        runningMode: "VIDEO",
        ...settings
      });
      try {
        return await make(o.delegate);
      } catch (err) {
        if (o.delegate === "CPU") throw err;
        console.warn("[GazeAccess] GPU delegate unavailable, falling back to CPU", err);
        return make("CPU");
      }
    }
    _createLandmarker() {
      return this._create("FaceLandmarker", {
        numFaces: this.options.numFaces,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true
      });
    }
    _createHands() {
      return this._create("HandLandmarker", {
        numHands: Math.max(1, Math.min(4, +this.options.hands || 1)),
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.35,
        minTrackingConfidence: 0.35
      });
    }
    async start() {
      if (this.running) return;
      if (!navigator.mediaDevices?.getUserMedia) {
        const message = "Camera API unavailable. The page must be served over HTTPS (or localhost).";
        this.emit("status", { state: "error", message });
        throw new Error(message);
      }
      try {
        this.emit("status", { state: "camera" });
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: this.options.width }, height: { ideal: this.options.height } },
          audio: false
        });
        const video = document.createElement("video");
        video.setAttribute("playsinline", "");
        video.muted = true;
        video.autoplay = true;
        video.srcObject = this.stream;
        this.video = video;
        this.parkVideo();
        await video.play();
        const wantFace = this.options.trackFace !== false && !this.landmarker;
        const wantHands = this.options.hands && !this.handLandmarker;
        if (wantFace || wantHands) {
          this.emit("status", { state: "loading" });
          const [face, hands] = await Promise.all([
            wantFace ? this._createLandmarker() : null,
            wantHands ? this._createHands() : null
          ]);
          if (face) this.landmarker = face;
          if (hands) this.handLandmarker = hands;
        }
        this.running = true;
        this.emit("status", { state: "running" });
        this._onVisibility ?? (this._onVisibility = () => this._schedule());
        document.addEventListener("visibilitychange", this._onVisibility);
        this._schedule();
      } catch (err) {
        this.stop();
        const message = err?.name === "NotAllowedError" ? "Camera permission was denied." : err?.name === "NotFoundError" ? "No camera found." : `Could not start eye tracking: ${err?.message || err}`;
        this.emit("status", { state: "error", message });
        throw err;
      }
    }
    /** Keeps the camera <video> in the page, invisible (needed by iOS Safari to get frames). */
    parkVideo() {
      const v = this.video;
      if (!v) return;
      v.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1";
      v.setAttribute("aria-hidden", "true");
      if (v.parentNode !== document.body) document.body.append(v);
      v.play?.().catch(() => {
      });
    }
    _schedule() {
      if (!this.running) return;
      const v = this.video;
      const id = this._loopId = (this._loopId || 0) + 1;
      const go = () => {
        if (id === this._loopId) this._tick();
      };
      const delay = 1e3 / this.options.maxFps / 2;
      if (this.options.timerLoop) setTimeout(go, delay);
      else if (document.visibilityState === "hidden") this._workerTimeout(go, delay);
      else if (v && "requestVideoFrameCallback" in v) v.requestVideoFrameCallback(go);
      else requestAnimationFrame(go);
    }
    /** setTimeout run from a small worker, which background tabs do not throttle as much. */
    _workerTimeout(fn, ms) {
      if (this._worker === void 0) {
        try {
          const src = "onmessage=(e)=>setTimeout(()=>postMessage(0),e.data)";
          const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
          this._worker = new Worker(url);
          URL.revokeObjectURL(url);
          this._worker.onmessage = () => {
            const f = this._workerFn;
            this._workerFn = null;
            f?.();
          };
        } catch (e) {
          this._worker = null;
        }
      }
      if (!this._worker) {
        setTimeout(fn, ms);
        return;
      }
      this._workerFn = fn;
      this._worker.postMessage(ms);
    }
    _tick() {
      if (!this.running) return;
      const now = performance.now();
      const v = this.video;
      if (v.readyState >= 2 && v.currentTime !== this._lastVideoTime && now - this._lastDetect >= 1e3 / this.options.maxFps - 8) {
        this._lastVideoTime = v.currentTime;
        this._lastDetect = now;
        let result;
        let hands;
        try {
          if (this.landmarker) result = this.landmarker.detectForVideo(v, now);
          if (this.handLandmarker) hands = handsFromResult(this.handLandmarker.detectForVideo(v, now), v.videoWidth / v.videoHeight || 1);
          this._errors = 0;
        } catch (err) {
          console.error("[GazeAccess] detection failed", err);
          if (++this._errors >= 5 && this.options.delegate !== "CPU" && !this._switching) {
            this._switching = true;
            this.options.delegate = "CPU";
            this.landmarker?.close?.();
            this.handLandmarker?.close?.();
            Promise.all([
              this.options.trackFace !== false ? this._createLandmarker() : null,
              this.options.hands ? this._createHands() : null
            ]).then(([f, h2]) => {
              this.landmarker = f;
              this.handLandmarker = h2;
              this._errors = 0;
            }).catch((e) => this.emit("status", { state: "error", message: `Could not start eye tracking: ${e?.message || e}` })).finally(() => {
              this._switching = false;
            });
          }
        }
        const lm = result?.faceLandmarks?.[0];
        if (lm && lm.length >= 474) {
          const { raw, blink } = extractFeatures(
            lm,
            result.faceBlendshapes?.[0]?.categories,
            result.facialTransformationMatrixes?.[0]
          );
          const facesBlendshapes = result.faceLandmarks.map((_, i) => Object.fromEntries((result.faceBlendshapes?.[i]?.categories || []).map((c) => [c.categoryName, c.score])));
          const blendshapes = facesBlendshapes[0];
          this.emit("frame", { t: now, face: true, raw, blink, blendshapes, landmarks: lm, faces: result.faceLandmarks, facesBlendshapes, faceCount: result.faceLandmarks.length, hands });
        } else {
          this.emit("frame", { t: now, face: false, faceCount: 0, hands });
        }
      }
      this._schedule();
    }
    stop() {
      this.running = false;
      if (this._onVisibility) document.removeEventListener("visibilitychange", this._onVisibility);
      this._worker?.terminate();
      this._worker = void 0;
      this._workerFn = null;
      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = null;
      if (this.video) {
        this.video.srcObject = null;
        this.video.remove();
      }
      this.video = null;
      this.emit("status", { state: "stopped" });
    }
    destroy() {
      this.stop();
      this.landmarker?.close?.();
      this.landmarker = null;
      this.handLandmarker?.close?.();
      this.handLandmarker = null;
    }
  };

  // src/trackers/mouse.js
  var HAND_HOLD = { f: "fist", v: "peace", i: "point", u: "up", g: "spread", j: 1, k: 2, l: 3, m: 4 };
  var EXPRESSIONS = {
    s: ["mouthSmileLeft", "mouthSmileRight", "cheekSquintLeft", "cheekSquintRight"],
    e: ["browOuterUpLeft", "browOuterUpRight", "browInnerUp"],
    o: ["jawOpen"],
    t: ["mouthStretchLeft", "mouthStretchRight", "mouthUpperUpLeft", "mouthUpperUpRight"]
  };
  var MouseTracker = class extends Emitter {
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
        if (e.key === "b" || e.key === "B") this.eyesClosed = e.type === "keydown";
        if (e.key === "w" || e.key === "W") this.leftClosed = e.type === "keydown";
        if (e.key === "r" || e.key === "R") this.rightClosed = e.type === "keydown";
        if (e.key === "0") this.noFace = e.type === "keydown";
        if (e.key === "2") this.twoFaces = e.type === "keydown";
        if (e.key === "+" || e.key === "=") this.closer = e.type === "keydown";
        if (e.key === "-") this.farther = e.type === "keydown";
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          this.tilt = e.type === "keydown" ? e.key === "ArrowRight" ? 1 : -1 : 0;
          e.preventDefault?.();
        }
        const k = e.key.toLowerCase();
        if (EXPRESSIONS[k]) this.expr[k] = e.type === "keydown";
      };
      this.expr = {};
      this.level = {};
    }
    get kind() {
      return "mouse";
    }
    /** Hand simulation keys. Returns true when the key was used. */
    _handKey(e) {
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return false;
      const k = e.key.toLowerCase();
      const down = e.type === "keydown";
      if (/^[0-5]$/.test(k)) {
        if (down) this.hand.count = +k;
        return true;
      }
      if (k === "h") {
        if (down && !e.repeat) this.hand.hidden = !this.hand.hidden;
        return true;
      }
      if (HAND_HOLD[k] !== void 0) {
        if (down) this.hand.held = HAND_HOLD[k];
        else if (this.hand.held === HAND_HOLD[k]) this.hand.held = null;
        return true;
      }
      return false;
    }
    /** One frame of the simulated hand: fingers move to their goal in about 0.25 s. */
    _simHand(x, y) {
      const h2 = this.hand;
      if (h2.hidden) return [];
      const held = h2.held;
      let goal = [h2.count >= 5 ? 0 : 1, h2.count >= 1 ? 0 : 1, h2.count >= 2 ? 0 : 1, h2.count >= 3 ? 0 : 1, h2.count >= 4 ? 0 : 1];
      if (held === "fist" || held === "up") goal = [1, 1, 1, 1, 1];
      if (held === "peace") goal = [1, 0, 0, 1, 1];
      if (held === "point") goal = [1, 0, 1, 1, 1];
      if (held === "up") goal[0] = 0;
      if (typeof held === "number") goal = [0, 0, 0, 0, 0].map((_, i) => i === held ? 0.45 : 0);
      const step = 4 / this.fps;
      const near = (v, g) => v < g ? Math.min(g, v + step) : Math.max(g, v - step);
      h2.curl = h2.curl.map((v, i) => near(v, goal[i]));
      h2.spread = near(h2.spread, held === "spread" ? 2.6 : 1);
      if (typeof held === "number") h2.touch = held;
      h2.touchAmount = near(h2.touchAmount, typeof held === "number" ? 1 : 0);
      if (h2.touchAmount === 0) h2.touch = 0;
      let r = { left: 0, top: 0, width: innerWidth, height: innerHeight };
      const area = typeof this.handArea === "string" ? document.querySelector(this.handArea) : this.handArea;
      if (area?.getBoundingClientRect) r = area.getBoundingClientRect();
      const lm = simulatedHand({
        x: 1 - (x - r.left) / (r.width || 1),
        y: (y - r.top) / (r.height || 1),
        curl: h2.curl,
        spread: h2.spread,
        touch: h2.touch,
        touchAmount: h2.touchAmount,
        thumbUp: held === "up" && h2.curl[1] > 0.8
      });
      return [describeHand(lm, "right", 1, SIM_ASPECT)];
    }
    async start() {
      if (this.running) return;
      this.running = true;
      addEventListener("pointermove", this._onMove, { passive: true });
      addEventListener("keydown", this._onKey);
      addEventListener("keyup", this._onKey);
      this.emit("status", { state: "running" });
      this._timer = setInterval(() => this._tick(), 1e3 / this.fps);
    }
    _gauss() {
      return Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
    }
    _tick() {
      const hands = this.hands ? this._simHand(this.x, this.y) : void 0;
      if (this.noFace) {
        this.emit("frame", { t: performance.now(), face: false, faceCount: 0, hands });
        return;
      }
      const x = this.x + this._gauss() * this.jitter;
      const y = this.y + this._gauss() * this.jitter;
      const raw = new Float64Array(RAW_KEYS.length);
      raw[RAW_INDEX.faceX] = x / innerWidth;
      raw[RAW_INDEX.faceY] = y / innerHeight;
      raw[RAW_INDEX.noseX] = x / innerWidth;
      raw[RAW_INDEX.noseY] = y / innerHeight;
      raw[RAW_INDEX.rOpen] = this.eyesClosed || this.rightClosed ? 0.02 : 0.3;
      raw[RAW_INDEX.lOpen] = this.eyesClosed || this.leftClosed ? 0.02 : 0.3;
      const goalRoll = (this.tilt || 0) * 0.6;
      this.roll = (this.roll || 0) + Math.max(-0.04, Math.min(0.04, goalRoll - (this.roll || 0)));
      raw[RAW_INDEX.roll] = this.roll;
      raw[RAW_INDEX.faceScale] = this.closer ? 0.24 : this.farther ? 0.1 : 0.15;
      const closed = this.eyesClosed ? 1 : 0;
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
      this.emit("frame", {
        blendshapes,
        t: performance.now(),
        face: true,
        raw,
        blink: { left: this.leftClosed ? 1 : closed, right: this.rightClosed ? 1 : closed },
        direct: { x, y },
        faceCount: this.twoFaces ? 2 : 1,
        hands
      });
    }
    stop() {
      this.running = false;
      clearInterval(this._timer);
      removeEventListener("pointermove", this._onMove);
      removeEventListener("keydown", this._onKey);
      removeEventListener("keyup", this._onKey);
      this.emit("status", { state: "stopped" });
    }
    destroy() {
      this.stop();
    }
  };

  // src/ui/styles.js
  var CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  --ga-accent: #ffd400; --ga-accent-ink: #111; --ga-bg: rgba(16,18,24,.94); --ga-fg: #fff;
  --ga-ok: #2ecc71; --ga-warn: #ff9f1a; --ga-bad: #ff4d4d; --ga-btn: 72px;
  position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
  font: 16px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: var(--ga-fg);
}
.cursor {
  position: fixed; left: 0; top: 0; width: 28px; height: 28px; margin: -14px 0 0 -14px;
  border-radius: 50%; border: 3px solid var(--ga-accent); background: rgba(255,212,0,.18);
  box-shadow: 0 0 0 2px rgba(0,0,0,.55); will-change: transform; display: none;
}
.cursor.on { display: block; }
.cursor.paused { border-color: #9aa; background: rgba(150,170,170,.15); }
.ring { position: fixed; left: 0; top: 0; width: 64px; height: 64px; margin: -32px 0 0 -32px; display: none; will-change: transform; }
.ring.on { display: block; }
.ring circle { fill: none; stroke-width: 7; }
.ring .track { stroke: rgba(0,0,0,.45); }
.ring.wink .bar { stroke: #4da3ff; }
.ring.wink-right .bar { stroke: #c77dff; }
.ring .bar { stroke: var(--ga-accent); stroke-linecap: round; transform: rotate(-90deg); transform-origin: 50% 50%; }
.hl {
  position: fixed; left: 0; top: 0; display: none; border: 4px solid var(--ga-accent); border-radius: 10px;
  box-shadow: 0 0 0 3px rgba(0,0,0,.6), 0 0 18px rgba(255,212,0,.6); transition: all .08s linear;
}
.hl.on { display: block; }
.hl.fire { background: rgba(255,212,0,.35); }
.toast {
  position: fixed; left: 50%; top: 16px; transform: translateX(-50%); padding: 12px 20px; border-radius: 12px;
  background: var(--ga-bg); font-size: 20px; font-weight: 600; display: none; max-width: 90vw; text-align: center;
  border: 2px solid var(--ga-accent);
}
.toast.on { display: block; }
.toolbar {
  position: fixed; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px;
  padding: 10px; background: var(--ga-bg); border-radius: 18px; pointer-events: auto; box-shadow: 0 6px 24px rgba(0,0,0,.4);
}
.toolbar.right { right: 8px; } .toolbar.left { left: 8px; }
.tb {
  width: var(--ga-btn); height: var(--ga-btn); border-radius: 14px; border: 2px solid #3a3f4b; background: #252a35;
  color: #fff; font: inherit; font-size: 12px; font-weight: 600; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px; cursor: pointer; padding: 0;
}
.tb .ic { font-size: 28px; line-height: 1; }
.tb:hover, .tb.gaze { border-color: var(--ga-accent); }
.tb.active { background: var(--ga-accent); color: var(--ga-accent-ink); }
.launcher {
  position: fixed; left: 16px; bottom: 16px; pointer-events: auto; padding: 12px 18px; border-radius: 999px;
  border: 2px solid var(--ga-accent); background: var(--ga-bg); color: #fff; font: inherit; font-weight: 700;
  font-size: 16px; cursor: pointer; display: flex; gap: 8px; align-items: center; box-shadow: 0 4px 16px rgba(0,0,0,.35);
}
.launcher:focus-visible, .tb:focus-visible, .btn:focus-visible, .key:focus-visible { outline: 4px solid #4da3ff; outline-offset: 2px; }

/* Gaze keyboard */
.kbd {
  position: fixed; left: 0; right: 0; bottom: 0; height: 44vh; min-height: 280px; background: var(--ga-bg);
  pointer-events: auto; display: none; flex-direction: column; padding: 10px; gap: 8px; border-top: 3px solid var(--ga-accent);
}
.kbd.on { display: flex; }
.kbd .preview {
  background: #fff; color: #111; border-radius: 10px; padding: 8px 14px; font-size: 24px; min-height: 48px;
  white-space: pre-wrap; overflow: hidden; text-overflow: ellipsis; word-break: break-all;
}
.kbd .preview.hint { color: #777; }
.kbd.url { height: 52vh; min-height: 330px; }
.kbd .url-row { flex: 0 0 13%; }
.kbd .sites-row { display: none; flex: 0 0 15%; }
.kbd.addr { height: 64vh; min-height: 400px; }
.kbd.addr .sites-row { display: flex; }
.key.site { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 2px; font-size: 17px; background: #1f3bb3; border-color: #4d6bff; }
.key.site .ic { font-size: 24px; line-height: 1; }
.url-input { position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.kbd .preview .caret { display: inline-block; width: 3px; height: 1em; background: #111; vertical-align: -3px; animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.kbd .rows { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.kbd .row { flex: 1; display: flex; gap: 6px; }
.key {
  flex: 1; border-radius: 10px; border: 2px solid #3a3f4b; background: #2b3140; color: #fff; font: inherit;
  font-size: clamp(16px, 2.6vw, 30px); font-weight: 600; cursor: pointer; padding: 0; min-width: 0;
}
.key.wide { flex: 2.2; } .key.xwide { flex: 5; }
.key.gaze, .key:hover { border-color: var(--ga-accent); }
.key.fn { background: #3a4152; font-size: clamp(13px, 1.6vw, 20px); }
.key.on { background: var(--ga-accent); color: var(--ga-accent-ink); }

/* Option picker for <select> */
.picker {
  position: fixed; inset: 0; background: rgba(0,0,0,.7); pointer-events: auto; display: none;
  align-items: center; justify-content: center; padding: 24px;
}
.picker.on { display: flex; }
.picker .panel { background: var(--ga-bg); border-radius: 18px; padding: 20px; max-width: 900px; width: 100%; max-height: 90vh; overflow: auto; }
.picker h2 { margin: 0 0 14px; font-size: 24px; }
.picker .opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }

.btn {
  min-height: 72px; padding: 12px 18px; border-radius: 14px; border: 2px solid #3a3f4b; background: #2b3140;
  color: #fff; font: inherit; font-size: 20px; font-weight: 600; cursor: pointer; text-align: center;
}
.btn.primary { background: var(--ga-accent); color: var(--ga-accent-ink); border-color: var(--ga-accent); }
.btn.gaze, .btn:hover { border-color: var(--ga-accent); box-shadow: 0 0 0 3px rgba(255,212,0,.4); }
.btn small { display: block; font-size: 14px; font-weight: 400; opacity: .85; margin-top: 4px; }

/* Calibration */
.cal { position: fixed; inset: 0; background: #0d0f14; pointer-events: auto; display: none; cursor: default; }
.cal.on { display: block; }
.cal.follow { cursor: none; }
.cal .intro {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; padding: 24px; text-align: center;
}
.cal h1 { font-size: clamp(24px, 3.4vw, 40px); margin: 0; }
.cal p { margin: 0; max-width: 760px; font-size: 19px; opacity: .92; }
.cal .preview { position: relative; width: 280px; aspect-ratio: 4/3; border-radius: 14px; overflow: hidden; background: #000; border: 3px solid #333; }
.cal .preview.ok { border-color: var(--ga-ok); } .cal .preview.bad { border-color: var(--ga-bad); }
.cal .preview video, .cal .preview canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); }
.cal .facestatus { font-weight: 700; }
.cal .modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; width: min(980px, 100%); }
.cal .countdown { font-size: 18px; color: var(--ga-accent); min-height: 1.4em; }
.cal .row2 { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
.cal .hint {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 20px; opacity: .8;
  text-align: center; max-width: 70vw; pointer-events: none;
}
.cal .hint.top { top: 24px; transform: translateX(-50%); }
.dot { position: absolute; left: 0; top: 0; width: 56px; height: 56px; margin: -28px 0 0 -28px; transition: transform .55s cubic-bezier(.4,.1,.2,1); }
.dot .outer { position: absolute; inset: 0; border-radius: 50%; background: var(--ga-accent); transition: transform .9s ease-in; }
.dot.collect .outer { transform: scale(.38); }
.dot .inner { position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: #000; }
.dot.done .outer { background: var(--ga-ok); }
.dot.clickable { cursor: pointer; }
.follow-ring { position: absolute; left: 0; top: 0; width: 70px; height: 70px; margin: -35px 0 0 -35px; border-radius: 50%; border: 6px solid var(--ga-accent); pointer-events: none; }
.follow-ring::after { content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: var(--ga-accent); }
.follow-ring.rec { border-color: var(--ga-bad); }
.grid-cells { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(3, 1fr); pointer-events: none; }
.grid-cells div { border: 1px dashed rgba(255,255,255,.07); }
.grid-cells div.filled { background: rgba(46,204,113,.12); }
.cal .bar-wrap { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; gap: 12px; align-items: center; }
.cal .result { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 24px; text-align: center; }
.cal .result .q { font-size: 22px; font-weight: 700; }
.cal .result .q.good { color: var(--ga-ok); } .cal .result .q.fair { color: var(--ga-warn); } .cal .result .q.poor { color: var(--ga-bad); }
.err-dot { position: absolute; width: 12px; height: 12px; margin: -6px; border-radius: 50%; background: var(--ga-bad); }
.err-line { position: absolute; height: 2px; background: rgba(255,77,77,.7); transform-origin: 0 50%; }
.tgt-dot { position: absolute; width: 16px; height: 16px; margin: -8px; border-radius: 50%; border: 3px solid var(--ga-ok); }
.center-mark { position: fixed; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%;
  border: 8px solid var(--ga-accent); box-shadow: 0 0 0 4px rgba(0,0,0,.6); display: none; z-index: 19; }
.center-mark::after { content: ''; position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px; border-radius: 50%; background: var(--ga-accent); }
.center-mark.on { display: block; }
/* Feedback layers always above the library's own panels. */
.hl { z-index: 20; } .cursor, .ring { z-index: 21; } .toast { z-index: 22; }
/* While the keyboard is open it owns the bottom of the screen. */
.root.kbd-open .toolbar, .root.kbd-open .launcher { display: none !important; }
/* Phones: a smaller toolbar and launcher so the page stays usable. */
@media (max-width: 600px) {
  .root { --ga-btn: 56px; }
  .toolbar { gap: 6px; padding: 6px; border-radius: 14px; }
  .tb { font-size: 10px; border-radius: 10px; }
  .tb .ic { font-size: 20px; }
  .launcher { font-size: 14px; padding: 10px 14px; left: 10px; bottom: 10px; }
  .toast { font-size: 16px; }
  .kbd { height: 50vh; padding: 6px; gap: 5px; }
  .kbd .rows, .kbd .row { gap: 4px; }
  .key.site { font-size: 11px; } .key.site .ic { font-size: 18px; }
}
.cam { position: fixed; width: 184px; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden; pointer-events: auto; touch-action: none;
  cursor: grab; background: #000; border: 3px solid #555; box-shadow: 0 6px 22px rgba(0,0,0,.45); transition: border-color .2s; }
.cam.bottom-left { left: 16px; bottom: 16px; } .cam.bottom-right { right: 16px; bottom: 16px; }
.cam.top-left { left: 16px; top: 72px; } .cam.top-right { right: 16px; top: 72px; }
.cam.found { border-color: #2ecc71; } .cam.lost { border-color: #ff5b5b; } .cam.hidden { display: none; }
.cam video, .cam canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.cam video { object-fit: cover; transform: scaleX(-1); }
.cam-tag { position: absolute; left: 6px; bottom: 6px; padding: 2px 8px; border-radius: 99px; background: rgba(0,0,0,.65); color: #fff; font-size: 12px; font-weight: 700; }
.cam-tag:empty { display: none; }
.cam-fold { position: absolute; top: 5px; right: 5px; width: 28px; height: 28px; border-radius: 8px; border: 0; background: rgba(0,0,0,.6); color: #fff; font: 700 16px/1 system-ui, sans-serif; cursor: pointer; }
.cam.folded { width: 44px; height: 44px; aspect-ratio: auto; border-radius: 12px; }
.cam.folded video, .cam.folded canvas, .cam.folded .cam-tag { display: none; }
.cam.folded .cam-fold { inset: 5px; width: auto; height: auto; background: none; font-size: 20px; }
@media (max-width: 600px) { .cam:not(.folded) { width: 120px; } }
@media (prefers-reduced-motion: reduce) { .hl, .dot, .dot .outer { transition: none; } .kbd .preview .caret { animation: none; } }
`;

  // src/ui/i18n.js
  var STRINGS = {
    en: {
      launcher: "Head & eye control",
      launcherStop: "Stop head & eye control",
      pause: "Pause",
      resume: "Resume",
      scrollUp: "Up",
      scrollDown: "Down",
      back: "Back",
      address: "Address",
      addressHint: "Type a web address or a search, then enter",
      keyboard: "Keyboard",
      calibrate: "Calibrate",
      center: "Center",
      centering: "Look at the centre of the screen and keep your head still\u2026",
      close: "Close",
      faceLost: "Face not detected: look at the screen",
      loading: "Loading eye tracker\u2026",
      camera: "Waiting for camera permission\u2026",
      paused: "Paused: look at \u201CResume\u201D to continue",
      space: "space",
      enter: "enter",
      clear: "clear",
      choose: "Choose an option",
      calTitle: "Eye tracking calibration",
      calIntro: "Sit comfortably, about an arm\u2019s length from the screen, with your face well lit. Keep your head still and follow the targets with your eyes.",
      calModeAuto: "Self calibration",
      calModeAutoDesc: "Look at each dot. It moves on by itself. No hands needed.",
      calModeAssisted: "Helper clicks dots",
      calModeAssistedDesc: "A helper clicks each dot (or presses Space) when the person is looking at it.",
      calModeFollow: "Helper guides with the mouse",
      calModeFollowDesc: "The person follows the mouse pointer with their eyes while the helper holds the mouse button and moves it around.",
      calAutoStart: (s) => `Self calibration starts in ${s} s`,
      calFaceOk: "Face detected",
      calFaceMissing: "No face detected: adjust the camera or lighting",
      calLookDot: "Look at the dot",
      calHelperClick: "Helper: click the dot (or press Space) while the person looks at it",
      calFollow: "Person: follow the ring with your eyes. Helper: hold the mouse button and move slowly over the whole screen. Press Enter when done.",
      calFollowCoverage: (n, total) => `Coverage ${n}/${total} areas`,
      calFinish: "Finish",
      calValidate: "Checking accuracy: keep looking at the dots",
      calResult: "Calibration done",
      calAccuracy: (px, pct) => `Average error: ${px} px (${pct}% of the screen)`,
      calQuality: { good: "Good accuracy", fair: "Fair accuracy: large buttons will work best", poor: "Low accuracy: try again, or use head pointer mode" },
      calAccept: "Continue",
      calRetry: "Calibrate again",
      calHeadMode: "Use head movement instead",
      calEyeMode: "Use eye tracking",
      calCancel: "Cancel",
      calAutoAccept: (s) => `Continuing automatically in ${s} s`,
      notCalibrated: "Calibration required",
      previewNoFace: "No face",
      previewNoHand: "No hand",
      previewHide: "Hide the camera",
      previewShow: "Show the camera"
    },
    fr: {
      launcher: "Contr\xF4le t\xEAte & yeux",
      launcherStop: "Arr\xEAter le contr\xF4le",
      pause: "Pause",
      resume: "Reprendre",
      scrollUp: "Haut",
      scrollDown: "Bas",
      back: "Retour",
      address: "Adresse",
      addressHint: "Tapez une adresse web ou une recherche, puis entr\xE9e",
      keyboard: "Clavier",
      calibrate: "Calibrer",
      center: "Centrer",
      centering: "Regardez le centre de l\u2019\xE9cran sans bouger la t\xEAte\u2026",
      close: "Fermer",
      faceLost: "Visage non d\xE9tect\xE9 : regardez l\u2019\xE9cran",
      loading: "Chargement du suivi oculaire\u2026",
      camera: "En attente de l\u2019autorisation cam\xE9ra\u2026",
      paused: "En pause : regardez \xAB Reprendre \xBB pour continuer",
      space: "espace",
      enter: "entr\xE9e",
      clear: "effacer",
      choose: "Choisissez une option",
      calTitle: "Calibration du suivi oculaire",
      calIntro: "Installez-vous confortablement, \xE0 environ un bras de l\u2019\xE9cran, le visage bien \xE9clair\xE9. Gardez la t\xEAte immobile et suivez les cibles des yeux.",
      calModeAuto: "Calibration autonome",
      calModeAutoDesc: "Regardez chaque point. Il avance tout seul. Aucune main n\xE9cessaire.",
      calModeAssisted: "L\u2019aidant clique les points",
      calModeAssistedDesc: "Un aidant clique sur chaque point (ou appuie sur Espace) quand la personne le regarde.",
      calModeFollow: "L\u2019aidant guide avec la souris",
      calModeFollowDesc: "La personne suit le pointeur des yeux pendant que l\u2019aidant maintient le bouton de la souris et le d\xE9place.",
      calAutoStart: (s) => `Calibration autonome dans ${s} s`,
      calFaceOk: "Visage d\xE9tect\xE9",
      calFaceMissing: "Aucun visage d\xE9tect\xE9 : ajustez la cam\xE9ra ou l\u2019\xE9clairage",
      calLookDot: "Regardez le point",
      calHelperClick: "Aidant : cliquez sur le point (ou Espace) quand la personne le regarde",
      calFollow: "Personne : suivez l\u2019anneau des yeux. Aidant : maintenez le bouton de la souris et d\xE9placez-la lentement sur tout l\u2019\xE9cran. Entr\xE9e pour terminer.",
      calFollowCoverage: (n, total) => `Couverture ${n}/${total} zones`,
      calFinish: "Terminer",
      calValidate: "V\xE9rification de la pr\xE9cision : continuez \xE0 regarder les points",
      calResult: "Calibration termin\xE9e",
      calAccuracy: (px, pct) => `Erreur moyenne : ${px} px (${pct} % de l\u2019\xE9cran)`,
      calQuality: { good: "Bonne pr\xE9cision", fair: "Pr\xE9cision moyenne : les grands boutons fonctionneront mieux", poor: "Pr\xE9cision faible : recommencez, ou utilisez le pointeur t\xEAte" },
      calAccept: "Continuer",
      calRetry: "Recalibrer",
      calHeadMode: "Utiliser les mouvements de t\xEAte",
      calEyeMode: "Suivi des yeux",
      calCancel: "Annuler",
      calAutoAccept: (s) => `Suite automatique dans ${s} s`,
      notCalibrated: "Calibration n\xE9cessaire",
      previewNoFace: "Aucun visage",
      previewNoHand: "Aucune main",
      previewHide: "Masquer la cam\xE9ra",
      previewShow: "Afficher la cam\xE9ra"
    }
  };
  function getStrings(lang, overrides = {}) {
    const base = STRINGS[lang] || STRINGS[(lang || "").slice(0, 2)] || STRINGS.en;
    return { ...STRINGS.en, ...base, ...overrides };
  }

  // src/ui/keyboard.js
  var LAYOUTS = {
    qwerty: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["a", "s", "d", "f", "g", "h", "j", "k", "l", "'"],
      ["{shift}", "z", "x", "c", "v", "b", "n", "m", ",", "{bksp}"],
      ["{clear}", "@", "-", "{space}", ".", "?", "{enter}", "{close}"]
    ],
    azerty: [
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
      ["a", "z", "e", "r", "t", "y", "u", "i", "o", "p"],
      ["q", "s", "d", "f", "g", "h", "j", "k", "l", "m"],
      ["{shift}", "w", "x", "c", "v", "b", "n", "\xE9", "\xE8", "{bksp}"],
      ["{clear}", "@", "\xE0", "\xE7", "{space}", "'", ".", ",", "{enter}", "{close}"]
    ]
  };
  var URL_KEYS = ["https://", "www.", ".com", ".fr", ".org", "/", ":", "_"];
  var valueSetter = (el) => {
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    return Object.getOwnPropertyDescriptor(proto, "value").set;
  };
  var GazeKeyboard = class {
    constructor(container, strings, { layout = "qwerty", onClose } = {}) {
      this.strings = strings;
      this.onClose = onClose;
      this.target = null;
      this.shift = false;
      this.el = document.createElement("div");
      this.el.className = "kbd";
      this.el.setAttribute("role", "dialog");
      this.el.setAttribute("aria-label", strings.keyboard);
      this.el.addEventListener("mousedown", (e) => e.preventDefault());
      this.preview = document.createElement("div");
      this.preview.className = "preview";
      this.rows = document.createElement("div");
      this.rows.className = "rows";
      this.urlRow = document.createElement("div");
      this.urlRow.className = "row url-row";
      for (const k of URL_KEYS) this.urlRow.append(this._key(k));
      this.el.append(this.preview, this.urlRow, this.rows);
      container.append(this.el);
      this.setLayout(layout);
    }
    setLayout(name) {
      this.layout = LAYOUTS[name] ? name : "qwerty";
      this.rows.textContent = "";
      for (const row of LAYOUTS[this.layout]) {
        const r = document.createElement("div");
        r.className = "row";
        for (const k of row) r.append(this._key(k));
        this.rows.append(r);
      }
      this._renderCase();
    }
    _key(k) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "key";
      b.dataset.gaTarget = "";
      b.dataset.key = k;
      b.dataset.repeat = "";
      const s = this.strings;
      const labels = {
        "{shift}": ["\u21E7", "fn wide"],
        "{bksp}": ["\u232B", "fn wide"],
        "{space}": [s.space, "fn xwide"],
        "{enter}": [`\u23CE ${s.enter}`, "fn wide"],
        "{close}": [`\u2715 ${s.close}`, "fn wide"],
        "{clear}": [s.clear, "fn"]
      };
      if (labels[k]) {
        b.textContent = labels[k][0];
        b.className += " " + labels[k][1];
        b.setAttribute("aria-label", k.slice(1, -1));
      } else {
        b.textContent = k;
      }
      b.addEventListener("click", () => this.press(k));
      return b;
    }
    _renderCase() {
      for (const b of this.el.querySelectorAll(".key[data-key]")) {
        const k = b.dataset.key;
        if (k === "{shift}") b.classList.toggle("on", this.shift);
        else if (!k.startsWith("{") && k.length === 1) b.textContent = this.shift ? k.toUpperCase() : k;
      }
    }
    get isOpen() {
      return this.el.classList.contains("on");
    }
    show(target) {
      this.target = target || null;
      this.shift = false;
      this._renderCase();
      this.urlRow.style.display = target?.type === "url" ? "" : "none";
      this.el.classList.toggle("url", target?.type === "url");
      this.el.classList.add("on");
      this.el.parentElement?.classList.add("kbd-open");
      if (target) {
        target.focus({ preventScroll: true });
        const r = target.getBoundingClientRect();
        const free = innerHeight - this.el.getBoundingClientRect().height;
        if (r.bottom > free - 16 || r.top < 0) scrollBy({ top: r.top - free * 0.4, behavior: "smooth" });
      }
      this._renderPreview();
    }
    hide() {
      this.el.classList.remove("on", "addr");
      this.el.parentElement?.classList.remove("kbd-open");
      this.target = null;
    }
    /**
     * Many sites (Wikipedia, React / Vue apps) replace a text field with a new one when it gets
     * focus. If the field we write into has left the page, follow the field that now has focus.
     */
    _liveTarget() {
      const t = this.target;
      if (t && !t.isConnected) {
        let a = document.activeElement;
        while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
        if (a && a !== t && isEditable(a)) this.target = a;
      }
      return this.target;
    }
    _value() {
      const t = this._liveTarget();
      if (!t) return "";
      return t.isContentEditable ? t.textContent : t.value;
    }
    _renderPreview() {
      const t = this._liveTarget();
      let v = this._value();
      if (t?.type === "password") v = "\u2022".repeat(v.length);
      this.preview.textContent = v;
      this.preview.classList.toggle("hint", !v && !!t?.placeholder);
      if (!v && t?.placeholder) this.preview.textContent = t.placeholder;
      const caret = document.createElement("span");
      caret.className = "caret";
      this.preview.append(caret);
    }
    _write(next, inputType, data) {
      const t = this.target;
      if (t.isContentEditable) {
        t.textContent = next;
      } else {
        valueSetter(t).call(t, next);
      }
      t.dispatchEvent(new InputEvent("input", { bubbles: true, composed: true, inputType, data }));
    }
    press(k) {
      const t = this._liveTarget();
      if (k === "{close}") {
        this.hide();
        this.onClose?.();
        return;
      }
      if (k === "{shift}") {
        this.shift = !this.shift;
        this._renderCase();
        return;
      }
      if (!t) return;
      const v = this._value();
      if (k === "{bksp}") {
        this._write(Array.from(v).slice(0, -1).join(""), "deleteContentBackward", null);
      } else if (k === "{clear}") {
        this._write("", "deleteContent", null);
      } else if (k === "{enter}") {
        if (t.tagName === "TEXTAREA" || t.isContentEditable) {
          this._write(v + "\n", "insertLineBreak", null);
        } else {
          const opts = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
          const proceed = t.dispatchEvent(new KeyboardEvent("keydown", opts));
          t.dispatchEvent(new KeyboardEvent("keyup", opts));
          t.dispatchEvent(new Event("change", { bubbles: true }));
          this.hide();
          this.onClose?.();
          if (proceed && t.form) t.form.requestSubmit ? t.form.requestSubmit() : t.form.submit();
          return;
        }
      } else {
        const ch = k === "{space}" ? " " : this.shift && k.length === 1 ? k.toUpperCase() : k;
        this._write(v + ch, "insertText", ch);
        if (this.shift) {
          this.shift = false;
          this._renderCase();
        }
      }
      this._renderPreview();
    }
    destroy() {
      this.el.remove();
    }
  };

  // src/ui/picker.js
  var OptionPicker = class {
    constructor(container, strings) {
      this.strings = strings;
      this.el = document.createElement("div");
      this.el.className = "picker";
      this.el.setAttribute("role", "dialog");
      this.el.innerHTML = '<div class="panel"><h2></h2><div class="opts"></div></div>';
      this.title = this.el.querySelector("h2");
      this.opts = this.el.querySelector(".opts");
      container.append(this.el);
    }
    get isOpen() {
      return this.el.classList.contains("on");
    }
    show(select) {
      this.select = select;
      const label = select.labels?.[0]?.textContent?.trim() || select.getAttribute("aria-label");
      this.title.textContent = label || this.strings.choose;
      this.opts.textContent = "";
      for (const opt of select.options) {
        if (opt.disabled || opt.hidden) continue;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn" + (opt.selected ? " primary" : "");
        b.dataset.gaTarget = "";
        b.textContent = opt.textContent;
        b.addEventListener("click", () => {
          select.value = opt.value;
          select.dispatchEvent(new Event("input", { bubbles: true }));
          select.dispatchEvent(new Event("change", { bubbles: true }));
          this.hide();
        });
        this.opts.append(b);
      }
      const close = document.createElement("button");
      close.type = "button";
      close.className = "btn";
      close.dataset.gaTarget = "";
      close.textContent = "\u2715 " + this.strings.close;
      close.addEventListener("click", () => this.hide());
      this.opts.append(close);
      this.el.classList.add("on");
    }
    hide() {
      this.el.classList.remove("on");
      this.select = null;
    }
  };

  // src/ui/calibration.js
  var POINT_SETS = {
    5: [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]],
    9: [[0.5, 0.5], [0.1, 0.1], [0.5, 0.1], [0.9, 0.1], [0.9, 0.5], [0.9, 0.9], [0.5, 0.9], [0.1, 0.9], [0.1, 0.5]],
    13: [
      [0.5, 0.5],
      [0.1, 0.1],
      [0.5, 0.1],
      [0.9, 0.1],
      [0.9, 0.5],
      [0.9, 0.9],
      [0.5, 0.9],
      [0.1, 0.9],
      [0.1, 0.5],
      [0.3, 0.3],
      [0.7, 0.3],
      [0.7, 0.7],
      [0.3, 0.7]
    ]
  };
  var VALIDATION_POINTS = [[0.3, 0.3], [0.7, 0.3], [0.5, 0.5], [0.3, 0.7], [0.7, 0.7]];
  var FOLLOW_COLS = 4;
  var FOLLOW_ROWS = 3;
  var h = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var CancelledError = class extends Error {
    constructor() {
      super("Calibration cancelled");
      this.name = "CancelledError";
    }
  };
  var Calibration = class {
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
      this.el = h("div", "cal");
      this.el.setAttribute("role", "dialog");
      this.el.setAttribute("aria-modal", "true");
      this.el.setAttribute("aria-label", strings.calTitle);
      container.append(this.el);
      this.phase = "idle";
      this._listeners = [];
      this._lastFrame = null;
      this._frameHandlers = /* @__PURE__ */ new Set();
      this._offFrame = tracker.on("frame", (f) => {
        this._lastFrame = f;
        for (const fn of this._frameHandlers) fn(f);
      });
    }
    get isOpen() {
      return this.phase !== "idle";
    }
    /** Whether gaze-driven dwell should be active on calibration buttons. */
    get gazeEnabled() {
      return (this.phase === "result" || this.phase === "intro") && this.model.isTrained;
    }
    uiTargets() {
      return this.gazeEnabled ? [...this.el.querySelectorAll("[data-ga-target]")] : [];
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
      if (this.isOpen) throw new Error("Calibration already running");
      this._cancelled = false;
      this.el.classList.add("on");
      this._listen(window, "keydown", (e) => {
        if (e.key === "Escape") this.cancel();
      });
      try {
        this.model.mode = "eyes";
        for (; ; ) {
          const chosen = mode || await this._intro();
          const previous = this.model.toJSON();
          this.model.clear();
          try {
            if (chosen === "follow") await this._follow();
            else await this._points(POINT_SETS[points] || POINT_SETS[9], chosen === "assisted");
            this.model.fit();
          } catch (err) {
            if (err instanceof CancelledError) {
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
          if (choice === "accept") return { ...stats, inputMode: "eyes" };
          if (choice === "head") return { ...stats, inputMode: "head" };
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
      this.el.textContent = "";
      this.el.className = "cal";
      this.phase = "idle";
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
      this.phase = "intro";
      this.el.textContent = "";
      const box = h("div", "intro");
      const preview = h("div", "preview");
      const canvas = h("canvas");
      const video = this.tracker.video;
      if (video) {
        video.style.cssText = "";
        preview.append(video);
        video.play?.().catch(() => {
        });
      }
      preview.append(canvas);
      const status = h("div", "facestatus", "\u2026");
      const modes = h("div", "modes");
      const countdown = h("div", "countdown");
      box.append(h("h1", null, s.calTitle), h("p", null, s.calIntro), preview, status, modes, countdown);
      const cancelBtn = h("button", "btn", s.calCancel);
      cancelBtn.type = "button";
      cancelBtn.dataset.gaTarget = "";
      box.append(cancelBtn);
      this.el.append(box);
      const detach = () => {
        if (!video) return;
        if (this.tracker.parkVideo) this.tracker.parkVideo();
        else {
          video.remove();
          video.play?.().catch(() => {
          });
        }
      };
      return new Promise((resolve, reject) => {
        let remaining = 8e3;
        let last = performance.now();
        const finish = (m) => {
          offFrames();
          clearInterval(timer);
          detach();
          resolve(m);
        };
        for (const [m, title, desc] of [
          ["auto", s.calModeAuto, s.calModeAutoDesc],
          ["assisted", s.calModeAssisted, s.calModeAssistedDesc],
          ["follow", s.calModeFollow, s.calModeFollowDesc]
        ]) {
          const b = h("button", "btn" + (m === "auto" ? " primary" : ""), title);
          b.type = "button";
          b.dataset.gaTarget = "";
          b.append(h("small", null, desc));
          b.addEventListener("click", () => finish(m));
          modes.append(b);
        }
        cancelBtn.addEventListener("click", () => {
          offFrames();
          clearInterval(timer);
          detach();
          reject(new CancelledError());
        });
        const ctx = canvas.getContext("2d");
        const offFrames = this._onFrames((f) => {
          preview.classList.toggle("ok", !!f.face);
          preview.classList.toggle("bad", !f.face);
          status.textContent = f.face ? `\u2713 ${s.calFaceOk}` : s.calFaceMissing;
          canvas.width = 320;
          canvas.height = 240;
          ctx.clearRect(0, 0, 320, 240);
          if (f.landmarks) {
            ctx.fillStyle = "#ffd400";
            for (const i of [33, 133, 263, 362, 468, 473, 159, 145, 386, 374]) {
              const p = f.landmarks[i];
              if (!p) continue;
              ctx.beginPath();
              ctx.arc(p.x * 320, p.y * 240, i >= 468 ? 4 : 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        });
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
          countdown.textContent = s.calAutoStart(Math.max(0, Math.ceil(remaining / 1e3)));
          if (remaining <= 0) finish("auto");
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
        while (performance.now() - start < ms || n < minSamples && performance.now() - start < maxMs) {
          await this._interruptibleSleep(50);
        }
      } finally {
        off();
      }
      return n;
    }
    _dot() {
      const dot2 = h("div", "dot");
      dot2.append(h("div", "outer"), h("div", "inner"));
      return dot2;
    }
    _place(dot2, fx, fy) {
      dot2.style.transform = `translate(${fx * innerWidth}px, ${fy * innerHeight}px)`;
    }
    async _points(points, assisted) {
      const s = this.strings;
      this.phase = "points";
      this.el.textContent = "";
      const hint = h("div", "hint top", assisted ? s.calHelperClick : s.calLookDot);
      const dot2 = this._dot();
      this.el.append(hint, dot2);
      this._place(dot2, 0.5, 0.5);
      await this._interruptibleSleep(assisted ? 200 : 1200);
      for (let i = 0; i < points.length; i++) {
        const [fx, fy] = points[i];
        dot2.className = "dot" + (assisted ? " clickable" : "");
        this._place(dot2, fx, fy);
        if (assisted) {
          await this._waitForHelper(dot2);
          dot2.classList.add("collect");
          await this._collect(900, fx, fy, i);
        } else {
          await this._interruptibleSleep(i === 0 ? 300 : 900);
          dot2.classList.add("collect");
          await this._collect(1100, fx, fy, i);
        }
        dot2.classList.add("done");
        await this._interruptibleSleep(150);
      }
    }
    _waitForHelper(dot2) {
      return new Promise((resolve, reject) => {
        const cleanup = () => {
          dot2.removeEventListener("pointerdown", onClick);
          removeEventListener("keydown", onKey);
          clearInterval(poll);
        };
        const onClick = (e) => {
          e.preventDefault();
          cleanup();
          resolve();
        };
        const onKey = (e) => {
          if (e.key === " " || e.key === "Enter") {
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
        dot2.addEventListener("pointerdown", onClick);
        addEventListener("keydown", onKey);
      });
    }
    // ------------------------------------------------------------- follow mode
    async _follow() {
      const s = this.strings;
      this.phase = "follow";
      this.el.textContent = "";
      this.el.classList.add("follow");
      const grid = h("div", "grid-cells");
      const cells = [];
      for (let i = 0; i < FOLLOW_COLS * FOLLOW_ROWS; i++) {
        const c = h("div");
        cells.push(c);
        grid.append(c);
      }
      const hint = h("div", "hint top", s.calFollow);
      const ring = h("div", "follow-ring");
      const bar = h("div", "bar-wrap");
      const coverage = h("span", null, s.calFollowCoverage(0, cells.length));
      const finishBtn = h("button", "btn primary", s.calFinish);
      finishBtn.type = "button";
      finishBtn.disabled = true;
      bar.append(coverage, finishBtn);
      this.el.append(grid, hint, ring, bar);
      const counts = new Array(cells.length).fill(0);
      const history2 = [];
      let down = false;
      let px = innerWidth / 2;
      let py = innerHeight / 2;
      ring.style.transform = `translate(${px}px, ${py}px)`;
      const EYE_LAG_MS = 120;
      const enough = () => counts.filter((c) => c >= 8).length >= Math.ceil(cells.length * 0.75);
      this._listen(this.el, "pointermove", (e) => {
        px = e.clientX;
        py = e.clientY;
        ring.style.transform = `translate(${px}px, ${py}px)`;
        history2.push({ t: performance.now(), x: px, y: py });
        if (history2.length > 120) history2.shift();
      });
      this._listen(this.el, "pointerdown", (e) => {
        if (e.target === finishBtn) return;
        down = true;
        ring.classList.add("rec");
      });
      this._listen(window, "pointerup", () => {
        down = false;
        ring.classList.remove("rec");
      });
      const off = this._onFrames((f) => {
        if (!down || !this._usable(f)) return;
        const t = performance.now() - EYE_LAG_MS;
        let p = history2[history2.length - 1] || { x: px, y: py };
        for (let i = history2.length - 1; i >= 0; i--) {
          if (history2[i].t <= t) {
            p = history2[i];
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
        if (counts[cell] >= 8) cells[cell].classList.add("filled");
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
          finishBtn.addEventListener("click", done);
          this._listen(window, "keydown", (e) => {
            if (e.key === "Enter") done();
          });
        });
      } finally {
        off();
        this.el.classList.remove("follow");
      }
    }
    // --------------------------------------------------------------- validation
    async _validate() {
      const s = this.strings;
      this.phase = "validate";
      this.el.textContent = "";
      const hint = h("div", "hint top", s.calValidate);
      const dot2 = this._dot();
      this.el.append(hint, dot2);
      const results = [];
      const extra = [];
      for (let i = 0; i < VALIDATION_POINTS.length; i++) {
        const [fx, fy] = VALIDATION_POINTS[i];
        dot2.className = "dot";
        this._place(dot2, fx, fy);
        await this._interruptibleSleep(1e3);
        dot2.classList.add("collect");
        const preds = [];
        const off = this._onFrames((f) => {
          if (!this._usable(f)) return;
          const p = this.predict(f.raw);
          if (p) preds.push(p);
          extra.push({ raw: f.raw, fx, fy, group: `v${i}` });
        });
        await this._interruptibleSleep(900);
        off();
        dot2.classList.add("done");
        if (preds.length) {
          const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
          results.push({
            tx: fx * innerWidth,
            ty: fy * innerHeight,
            px: med(preds.map((p) => p.x)),
            py: med(preds.map((p) => p.y))
          });
        }
      }
      const errs = results.map((r) => Math.hypot(r.px - r.tx, r.py - r.ty));
      const errorPx = errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : Infinity;
      const diag = Math.hypot(innerWidth, innerHeight);
      const errorPct = errorPx / diag * 100;
      const quality = errorPct < 6 ? "good" : errorPct < 11 ? "fair" : "poor";
      for (const e of extra) this.model.addSample(e.raw, e.fx, e.fy, e.group);
      try {
        this.model.fit();
      } catch {
      }
      return { errorPx: Math.round(errorPx), errorPct: +errorPct.toFixed(1), quality, points: results };
    }
    // ------------------------------------------------------------------ result
    _result(stats) {
      const s = this.strings;
      this.phase = "result";
      this.el.textContent = "";
      const box = h("div", "result");
      for (const r of stats.points) {
        const t = h("div", "tgt-dot");
        t.style.left = r.tx + "px";
        t.style.top = r.ty + "px";
        const e = h("div", "err-dot");
        e.style.left = r.px + "px";
        e.style.top = r.py + "px";
        const line = h("div", "err-line");
        const len2 = Math.hypot(r.px - r.tx, r.py - r.ty);
        line.style.cssText = `left:${r.tx}px;top:${r.ty}px;width:${len2}px;transform:rotate(${Math.atan2(r.py - r.ty, r.px - r.tx)}rad)`;
        this.el.append(line, t, e);
      }
      const countdown = h("div", "countdown");
      box.append(
        h("h1", null, s.calResult),
        h("div", "q " + stats.quality, s.calQuality[stats.quality]),
        h("p", null, Number.isFinite(stats.errorPx) ? s.calAccuracy(stats.errorPx, stats.errorPct) : "")
      );
      const row = h("div", "row2");
      box.append(row, countdown);
      this.el.append(box);
      return new Promise((resolve, reject) => {
        let remaining = stats.quality === "poor" ? 2e4 : 1e4;
        const finish = (v) => {
          clearInterval(timer);
          resolve(v);
        };
        const add = (label, value, primary) => {
          const b = h("button", "btn" + (primary ? " primary" : ""), label);
          b.type = "button";
          b.dataset.gaTarget = "";
          b.addEventListener("click", () => finish(value));
          row.append(b);
        };
        add(s.calAccept, "accept", stats.quality !== "poor");
        add(s.calRetry, "retry", stats.quality === "poor");
        add(s.calHeadMode, "head");
        const timer = setInterval(() => {
          if (this._cancelled) {
            clearInterval(timer);
            reject(new CancelledError());
            return;
          }
          remaining -= 250;
          countdown.textContent = s.calAutoAccept(Math.max(0, Math.ceil(remaining / 1e3)));
          if (remaining <= 0) finish("accept");
        }, 250);
      });
    }
    destroy() {
      this.cancel();
      this._offFrame?.();
      this.el.remove();
    }
  };

  // src/ui/preview.js
  var SPOTS = ["bottom-left", "bottom-right", "top-left", "top-right"];
  var OUTLINE = [
    10,
    338,
    297,
    332,
    284,
    251,
    389,
    356,
    454,
    323,
    361,
    288,
    397,
    365,
    379,
    378,
    400,
    377,
    152,
    148,
    176,
    149,
    150,
    136,
    172,
    58,
    132,
    93,
    234,
    127,
    162,
    21,
    54,
    103,
    67,
    109,
    33,
    160,
    158,
    133,
    153,
    144,
    362,
    385,
    387,
    263,
    373,
    380,
    70,
    63,
    105,
    66,
    107,
    336,
    296,
    334,
    293,
    300,
    168,
    6,
    197,
    195,
    5,
    61,
    40,
    37,
    0,
    267,
    270,
    291,
    321,
    314,
    17,
    84,
    91,
    468,
    473
  ];
  var CameraPreview = class {
    /**
     * @param {object} o
     * @param {HTMLElement} o.container element of the library's shadow root
     * @param {MediaStream} o.stream camera stream
     * @param {string|boolean} [o.position] one of SPOTS (true = bottom-left)
     * @param {number} [o.bottomOffset] extra space at the bottom (e.g. above the launcher button)
     * @param {object} o.strings { previewNoFace, previewHide, previewShow }
     */
    constructor({ container, stream, position = true, bottomOffset = 0, strings, handsOnly = false }) {
      this.strings = strings;
      this.handsOnly = handsOnly;
      const spot = SPOTS.includes(position) ? position : "bottom-left";
      const box = document.createElement("div");
      box.className = `cam ${spot}`;
      if (spot.startsWith("bottom")) box.style.bottom = `${16 + bottomOffset}px`;
      box.innerHTML = `<video muted playsinline autoplay></video><canvas></canvas>
      <span class="cam-tag"></span>
      <button class="cam-fold" type="button" aria-label="${strings.previewHide}" title="${strings.previewHide}">\u2013</button>`;
      container.append(box);
      this.box = box;
      this.video = box.querySelector("video");
      this.canvas = box.querySelector("canvas");
      this.tag = box.querySelector(".cam-tag");
      this.video.srcObject = stream;
      this.video.play?.().catch(() => {
      });
      const fold = box.querySelector(".cam-fold");
      fold.onclick = (e) => {
        e.stopPropagation();
        const folded = box.classList.toggle("folded");
        fold.textContent = folded ? "\u{1F4F7}" : "\u2013";
        fold.title = fold.ariaLabel = folded ? strings.previewShow : strings.previewHide;
      };
      this._drag(box);
    }
    /** Drag with a mouse or a finger (the helper can move it out of the way). */
    _drag(box) {
      let start = null;
      box.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".cam-fold")) return;
        const r = box.getBoundingClientRect();
        start = { x: e.clientX - r.left, y: e.clientY - r.top, id: e.pointerId };
        box.setPointerCapture(e.pointerId);
      });
      box.addEventListener("pointermove", (e) => {
        if (!start || e.pointerId !== start.id) return;
        const x = Math.min(innerWidth - box.offsetWidth, Math.max(0, e.clientX - start.x));
        const y = Math.min(innerHeight - box.offsetHeight, Math.max(0, e.clientY - start.y));
        Object.assign(box.style, { left: `${x}px`, top: `${y}px`, right: "auto", bottom: "auto" });
      });
      const end = () => start = null;
      box.addEventListener("pointerup", end);
      box.addEventListener("pointercancel", end);
    }
    /** Called with every tracker frame. */
    update(frame, hidden = false) {
      this.box.classList.toggle("hidden", hidden);
      if (hidden || this.box.classList.contains("folded")) return;
      const hands = frame.hands || [];
      const found = this.handsOnly ? hands.length > 0 : !!frame.face;
      this.box.classList.toggle("found", found);
      this.box.classList.toggle("lost", !found);
      const n = frame.faceCount || 0;
      this.tag.textContent = !found ? this.handsOnly ? this.strings.previewNoHand : this.strings.previewNoFace : !this.handsOnly && n > 1 ? `\u{1F465} ${n}` : "";
      const c = this.canvas;
      const w = this.box.clientWidth;
      const h2 = this.box.clientHeight;
      if (c.width !== w * 2) {
        c.width = w * 2;
        c.height = h2 * 2;
      }
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      const vw = this.video.videoWidth || 640;
      const vh = this.video.videoHeight || 480;
      const s = Math.max(c.width / vw, c.height / vh);
      const ox = (c.width - vw * s) / 2;
      const oy = (c.height - vh * s) / 2;
      const px = (p) => [c.width - (ox + p.x * vw * s), oy + p.y * vh * s];
      if (hands.length) {
        ctx.strokeStyle = "rgba(120, 255, 170, 0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (const h3 of hands) {
          for (const [a, b] of HAND_CONNECTIONS) {
            const [x1, y1] = px({ x: 1 - h3.landmarks[a].x, y: h3.landmarks[a].y });
            const [x2, y2] = px({ x: 1 - h3.landmarks[b].x, y: h3.landmarks[b].y });
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
          }
        }
        ctx.stroke();
      }
      const lm = frame.landmarks;
      if (!lm) return;
      ctx.fillStyle = "rgba(120, 220, 255, 0.85)";
      for (const i of OUTLINE) {
        const p = lm[i];
        if (!p) continue;
        const [x, y] = px(p);
        ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
      const nose = lm[1];
      if (nose) {
        const [x, y] = px(nose);
        ctx.fillStyle = "#ffd400";
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    destroy() {
      this.video.srcObject = null;
      this.box.remove();
    }
  };

  // src/gazeaccess.js
  var DEFAULTS = {
    /** 'webcam' | 'mouse' (simulated gaze for testing) | a custom tracker object */
    tracker: "webcam",
    /**
     * 'head': move the head to move the pointer (no calibration, very steady);
     * 'eyes': eye tracking (needs calibration, for people who cannot move their head).
     */
    inputMode: "head",
    /** Head mode: how far the pointer moves for a given head movement. */
    headSensitivity: 1,
    /** Head mode: flip directions (e.g. for a mirrored camera). */
    headInvertX: false,
    headInvertY: false,
    /** Head mode: a neutral position saved earlier ("recentered" event), to skip centring at start. */
    headCenter: null,
    /**
     * Click by pointing at something for dwellTime ms. Off by default: clicks are made by
     * closing one eye (wink). Turn on for people who cannot close one eye on its own.
     */
    dwellClick: false,
    /** Time (ms) the gaze must rest on a page element to click it (when dwellClick is on). */
    dwellTime: 1e3,
    /** Dwell time for the toolbar / dialogs of the library. */
    uiDwellTime: 800,
    /** Dwell time for keys of the gaze keyboard. */
    keyboardDwellTime: 900,
    /** Pause after a click before anything else can be clicked (ms). */
    cooldown: 500,
    /** 0 = raw, 1 = very smooth cursor. */
    smoothing: 0.6,
    /** Max distance (px) between gaze and an element for it to be selected. */
    snapRadius: 70,
    /**
     * Wink clicks: keep the LEFT eye closed for winkMs = left click, the RIGHT eye = right click
     * (the other eye stays open). The person's own left / right.
     */
    winkClicks: true,
    winkMs: 1e3,
    /** Swap the eyes if the camera reports them the wrong way round. */
    winkSwapEyes: false,
    /** Close both eyes for blinkMinMs..blinkMaxMs to click immediately. */
    blinkClick: false,
    blinkMinMs: 400,
    blinkMaxMs: 1500,
    /** Show the gaze cursor. */
    showCursor: true,
    /** Show the toolbar (pause, scroll, back, calibrate). */
    toolbar: true,
    toolbarPosition: "right",
    /** Scroll when looking at the top / bottom edge of the screen. */
    edgeScroll: false,
    scrollSpeed: 900,
    /** Open the gaze keyboard when a text field is selected. */
    keyboard: true,
    keyboardLayout: "qwerty",
    /** Big buttons shown above the address keyboard (toolbar 🌐): one wink opens the site. */
    quickSites: [
      { name: "Google", url: "https://www.google.com/", icon: "\u{1F50D}" },
      { name: "YouTube", url: "https://www.youtube.com/", icon: "\u25B6\uFE0F" },
      { name: "Facebook", url: "https://www.facebook.com/", icon: "\u{1F465}" },
      { name: "Wikip\xE9dia", url: "https://www.wikipedia.org/", icon: "\u{1F4D6}" },
      { name: "Gmail", url: "https://mail.google.com/", icon: "\u2709\uFE0F" },
      { name: "Amazon", url: "https://www.amazon.com/", icon: "\u{1F6D2}" },
      { name: "Instagram", url: "https://www.instagram.com/", icon: "\u{1F4F7}" },
      { name: "WhatsApp", url: "https://web.whatsapp.com/", icon: "\u{1F4AC}" },
      { name: "Netflix", url: "https://www.netflix.com/", icon: "\u{1F3AC}" },
      { name: "LinkedIn", url: "https://www.linkedin.com/", icon: "\u{1F4BC}" }
    ],
    /** Number of calibration points: 5, 9 or 13. */
    calibrationPoints: 9,
    /** Run calibration automatically on start when none is saved. */
    autoCalibrate: true,
    /** Floating button (for a helper using a mouse) to start / stop eye control. */
    launcher: true,
    /** Restart automatically after navigating to another page of the site. */
    resumeAcrossPages: true,
    /** Remember calibration & settings in localStorage. */
    persist: true,
    storageKey: "gazeaccess",
    /** Keyboard shortcuts for helpers: Alt+Shift+G (start/stop), C (calibrate), P (pause). */
    hotkeys: true,
    lang: typeof navigator !== "undefined" ? navigator.language : "en",
    strings: {},
    /** Where to load MediaPipe from (self-host these for offline / strict CSP sites). */
    mediapipe: {},
    /** How many faces the camera looks for (more than 1 only to know if someone else is watching). */
    maxFaces: 1,
    /** Show a small mirrored camera preview so people can see their head: true or 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'. */
    cameraPreview: false,
    /** Noise (px) added by the mouse tracker, to mimic a real eye tracker. */
    mouseJitter: 0,
    /**
     * Hand tracking: 0 = off, 1 or 2 = how many hands to find. Adds the `hand` event
     * (fingers, gestures, landmarks). Set at init. The mouse simulation gives one hand.
     */
    hands: 0,
    /**
     * false = hands only: the face is not tracked (faster), there is no head / eye pointer.
     * Set at init.
     */
    trackFace: true,
    /** Mouse simulation: the element (or CSS selector) the simulated hand moves over. */
    mouseHandArea: null
  };
  var RING_C = 2 * Math.PI * 26;
  var SETTINGS_KEYS = [
    "inputMode",
    "dwellClick",
    "dwellTime",
    "uiDwellTime",
    "keyboardDwellTime",
    "smoothing",
    "blinkClick",
    "keyboardLayout",
    "edgeScroll",
    "snapRadius",
    "showCursor",
    "toolbarPosition",
    "headSensitivity",
    "headInvertX",
    "headInvertY",
    "winkClicks",
    "winkMs",
    "winkSwapEyes"
  ];
  var GazeAccess = class extends Emitter {
    constructor(options = {}) {
      super();
      this.options = { ...DEFAULTS, ...options };
      if (this.options.persist) Object.assign(this.options, this._load()?.settings || {});
      this.strings = getStrings(this.options.lang, this.options.strings);
      this.state = "idle";
      this.model = new GazeModel({ mode: "eyes" });
      this.filter = new PointFilter(smoothingToParams(this.options.smoothing));
      this.gaze = null;
      this._dwell = null;
      this._closedSince = null;
      this._faceLostSince = null;
      this._cooldownUntil = 0;
      this._lastFrameT = 0;
      this._pose = new PoseReader();
      this._built = false;
      const saved = this.options.persist ? this._load() : null;
      if (saved?.model) {
        const m = GazeModel.fromJSON(saved.model);
        if (m) this.model = m;
      }
      this._buildLauncherOnly();
    }
    // ================================================================ public API
    get isRunning() {
      return this.state === "running" || this.state === "paused";
    }
    get isCalibrated() {
      return this.model.isTrained;
    }
    /** Start the camera and eye control. Calibrates first if needed. */
    async start() {
      if (this.state !== "idle") return;
      this._build();
      this._setState("starting");
      this.tracker = this._makeTracker();
      this._offStatus = this.tracker.on("status", (s) => this._onTrackerStatus(s));
      this._offFrame = this.tracker.on("frame", (f) => this._onFrame(f));
      try {
        await this.tracker.start();
      } catch (err) {
        this._teardownTracker();
        this._setState("idle");
        this.emit("error", err);
        throw err;
      }
      this._hideToast();
      this._syncPreview();
      this.calibration = new Calibration({
        container: this.root,
        strings: this.strings,
        tracker: this.tracker,
        model: this.model,
        predict: (raw) => this._predictPx(raw)
      });
      const noFace = this.options.trackFace === false;
      const needsCalibration = !noFace && !this.model.isTrained && this.tracker.kind !== "mouse" && this.options.inputMode !== "head";
      this._setState("running");
      if (this.options.inputMode === "head" && !noFace) {
        if (this.options.headCenter) this._headCenter = this.options.headCenter;
        else this.recenter();
      }
      if (needsCalibration && this.options.autoCalibrate) {
        try {
          await this.calibrate();
        } catch (err) {
          if (err instanceof CancelledError && !this.model.isTrained) {
            this.stop();
            return;
          }
          if (!(err instanceof CancelledError)) throw err;
        }
      } else if (needsCalibration) {
        this._toast(this.strings.notCalibrated);
      }
      this._session(true);
    }
    /** Stop eye control and release the camera. */
    stop() {
      if (this.state === "idle") return;
      this.calibration?.destroy();
      this.calibration = null;
      this.keyboard?.hide();
      this.picker?.hide();
      this._teardownTracker();
      this._resetDwell();
      this._centering = null;
      this._headCenter = null;
      this.centerEl?.classList.remove("on");
      this._session(false);
      this._setState("idle");
    }
    pause() {
      if (this.state !== "running") return;
      this._resetDwell();
      this._setState("paused");
      this._toast(this.strings.paused, 2500);
    }
    resume() {
      if (this.state !== "paused") return;
      this._setState("running");
      this._hideToast();
    }
    togglePause() {
      this.state === "paused" ? this.resume() : this.pause();
    }
    /**
     * Run calibration.
     * @param {{mode?: 'auto'|'assisted'|'follow', points?: 5|9|13, inputMode?: 'eyes'|'head'}} [opts]
     */
    async calibrate(opts = {}) {
      if (!this.calibration) throw new Error("Call start() before calibrate()");
      if (this.calibration.isOpen) return;
      const prev = this.state === "paused" ? "paused" : "running";
      this._resetDwell();
      this.keyboard?.hide();
      this.picker?.hide();
      this._setState("calibrating");
      try {
        const stats = await this.calibration.run({ points: this.options.calibrationPoints, ...opts });
        this.options.inputMode = stats.inputMode;
        this.filter.reset();
        this._save();
        this.emit("calibrated", stats);
        this._setState("running");
        if (stats.inputMode === "head") this.recenter();
        this.emit("options", this.options);
        return stats;
      } catch (err) {
        this._setState(this.tracker ? prev : "idle");
        throw err;
      }
    }
    /**
     * Head mode: measure the neutral head position. The person looks at the centre of the
     * screen for about a second. Called automatically on start; use it again if the person
     * has moved in their chair.
     */
    recenter() {
      if (!this.isRunning || this.tracker?.kind === "mouse") return;
      this._resetDwell();
      this._centering = { raws: [], until: performance.now() + 1500 };
      this.centerEl?.classList.add("on");
      this._toast(this.strings.centering);
    }
    /** Forget the saved calibration. */
    resetCalibration() {
      this.model.clear();
      this._save();
    }
    /** Change options at runtime (persisted when relevant). */
    setOptions(patch) {
      Object.assign(this.options, patch);
      if ("smoothing" in patch) this.filter.set(smoothingToParams(this.options.smoothing));
      if ("snapRadius" in patch && this.finder) this.finder.snapRadius = this.options.snapRadius;
      if ("keyboardLayout" in patch) this.keyboard?.setLayout(this.options.keyboardLayout);
      if ("toolbarPosition" in patch && this.toolbarEl) this.toolbarEl.className = `toolbar ${this.options.toolbarPosition}`;
      if ("toolbar" in patch || "showCursor" in patch) this._render();
      if ("cameraPreview" in patch) {
        this.preview?.destroy();
        this.preview = null;
        this._syncPreview();
      }
      this._save();
      if ("inputMode" in patch) {
        this._render();
        if (this.isRunning) {
          if (patch.inputMode === "head") this.recenter();
          else if (!this.model.isTrained && this.tracker?.kind !== "mouse") this.calibrate().catch(() => {
          });
        }
      }
      this.emit("options", this.options);
    }
    destroy() {
      this.stop();
      removeEventListener("keydown", this._onHotkey);
      this.finder?.destroy();
      this.host?.remove();
      this._built = false;
    }
    // =========================================================== construction
    _makeTracker() {
      const t = this.options.tracker;
      if (t && typeof t === "object") return t;
      const hands = this.options.hands === true ? 2 : +this.options.hands || 0;
      if (t === "mouse") return new MouseTracker({ jitter: this.options.mouseJitter, hands, handArea: this.options.mouseHandArea });
      return new WebcamTracker({ ...this.options.mediapipe, numFaces: this.options.maxFaces, hands, trackFace: this.options.trackFace });
    }
    /** Create or remove the camera preview to match the cameraPreview option. */
    _syncPreview() {
      const want = this.options.cameraPreview && this.tracker?.stream && this.root;
      if (!want) {
        this.preview?.destroy();
        this.preview = null;
        return;
      }
      if (this.preview) return;
      const bottom = String(this.options.cameraPreview).startsWith("top") ? 0 : this.options.launcher ? 64 : 0;
      this.preview = new CameraPreview({
        container: this.root,
        stream: this.tracker.stream,
        position: this.options.cameraPreview,
        bottomOffset: bottom,
        strings: this.strings,
        handsOnly: this.options.trackFace === false
      });
    }
    _teardownTracker() {
      this.preview?.destroy();
      this.preview = null;
      this._offFrame?.();
      this._offStatus?.();
      this.tracker?.stop();
      this.tracker = null;
    }
    _buildLauncherOnly() {
      if (typeof document === "undefined") return;
      const init2 = () => {
        this._build();
        if (this.options.hotkeys) {
          this._onHotkey = (e) => {
            if (!e.altKey || !e.shiftKey) return;
            const k = e.key.toLowerCase();
            if (k === "g") this.isRunning || this.state === "calibrating" ? this.stop() : this.start().catch(() => {
            });
            else if (k === "c" && this.calibration) {
              this.options.inputMode === "head" ? this.recenter() : this.calibrate().catch(() => {
              });
            } else if (k === "p") this.togglePause();
            else return;
            e.preventDefault();
          };
          addEventListener("keydown", this._onHotkey);
        }
      };
      if (document.body) init2();
      else addEventListener("DOMContentLoaded", init2, { once: true });
    }
    _build() {
      if (this._built) return;
      this._built = true;
      const s = this.strings;
      this.host = document.createElement("div");
      this.host.setAttribute("data-gaze-ignore", "");
      this.host.setAttribute("data-gazeaccess", "");
      this.host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;";
      const shadow = this.host.attachShadow({ mode: "open" });
      const style = document.createElement("style");
      style.textContent = CSS;
      this.root = document.createElement("div");
      this.root.className = "root";
      shadow.append(style, this.root);
      document.body.append(this.host);
      const el = (tag, cls, html) => {
        const e = document.createElement(tag);
        e.className = cls;
        if (html) e.innerHTML = html;
        this.root.append(e);
        return e;
      };
      this.hlEl = el("div", "hl");
      this.cursorEl = el("div", "cursor");
      this.ringEl = el(
        "div",
        "ring",
        `<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="26"/><circle class="bar" cx="32" cy="32" r="26" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"/></svg>`
      );
      this.ringBar = this.ringEl.querySelector(".bar");
      this.centerEl = el("div", "center-mark");
      this.toastEl = el("div", "toast");
      this.toastEl.setAttribute("role", "status");
      this.toastEl.setAttribute("aria-live", "polite");
      this.toolbarEl = el("div", `toolbar ${this.options.toolbarPosition}`);
      this.toolbarEl.setAttribute("role", "toolbar");
      this.toolbarEl.setAttribute("aria-label", "GazeAccess");
      const tb = (id, icon, label, fn, hold) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tb";
        b.dataset.gaTarget = "";
        b.dataset.action = id;
        b.innerHTML = `<span class="ic" aria-hidden="true">${icon}</span><span class="lb"></span>`;
        b.querySelector(".lb").textContent = label;
        b.setAttribute("aria-label", label);
        if (hold) {
          b._gaHold = hold;
          b.addEventListener("click", () => hold(0.35));
        } else {
          b.addEventListener("click", fn);
        }
        this.toolbarEl.append(b);
        return b;
      };
      this.pauseBtn = tb("pause", "\u23F8", s.pause, () => this.togglePause());
      tb("up", "\u25B2", s.scrollUp, null, (dt) => this._scroll(-this.options.scrollSpeed * dt));
      tb("down", "\u25BC", s.scrollDown, null, (dt) => this._scroll(this.options.scrollSpeed * dt));
      tb("back", "\u21A9", s.back, () => history.back());
      tb("url", "\u{1F310}", s.address, () => this.openAddressBar());
      this.calBtn = tb(
        "calibrate",
        "\u25CE",
        s.calibrate,
        () => this.options.inputMode === "head" ? this.recenter() : this.calibrate().catch(() => {
        })
      );
      this.keyboard = new GazeKeyboard(this.root, s, { layout: this.options.keyboardLayout });
      this.picker = new OptionPicker(this.root, s);
      if (this.options.launcher) {
        this.launcherEl = el("button", "launcher");
        this.launcherEl.type = "button";
        this.launcherEl.addEventListener("click", () => {
          if (this.state === "idle") this.start().catch(() => {
          });
          else this.stop();
        });
      }
      document.addEventListener(
        "click",
        (e) => {
          if (!this.isRunning || !this.options.keyboard || !e.isTrusted) return;
          const el2 = e.target;
          if (isEditable(el2) && !(this.keyboard.isOpen && this.keyboard.target === el2)) this.keyboard.show(el2);
        },
        true
      );
      this.finder = new TargetFinder({
        host: this.host,
        snapRadius: this.options.snapRadius,
        uiTargets: () => this._uiTargets(),
        // While the keyboard is open only its keys respond: the page scrolls under the pointer
        // when it opens, and nothing on the page must be clicked by accident while typing.
        uiExclusive: () => !!(this.calibration?.isOpen || this.picker.isOpen || this.keyboard.isOpen)
      });
      this._render();
    }
    _uiTargets() {
      if (this.calibration?.isOpen) return this.calibration.uiTargets();
      if (this.picker.isOpen) return [...this.picker.el.querySelectorAll("[data-ga-target]")];
      const list = [];
      if (this.keyboard.isOpen) list.push(...this.keyboard.el.querySelectorAll("[data-ga-target]"));
      else if (this.options.toolbar) list.push(...this.toolbarEl.querySelectorAll("[data-ga-target]"));
      return list;
    }
    // ================================================================== state
    _setState(state) {
      const prev = this.state;
      this.state = state;
      this._render();
      if (prev !== state) this.emit("state", { state, previous: prev });
    }
    _render() {
      if (!this._built) return;
      const s = this.strings;
      const active = this.state === "running" || this.state === "paused";
      this.toolbarEl.style.display = active && this.options.toolbar ? "" : "none";
      if (this.launcherEl) {
        this.launcherEl.innerHTML = '<span aria-hidden="true">\u{1F441}</span><span></span>';
        this.launcherEl.lastChild.textContent = this.state === "idle" ? s.launcher : s.launcherStop;
        this.launcherEl.style.display = this.state === "calibrating" ? "none" : "";
      }
      const paused = this.state === "paused";
      this.pauseBtn.classList.toggle("active", paused);
      this.pauseBtn.querySelector(".ic").textContent = paused ? "\u25B6" : "\u23F8";
      this.pauseBtn.querySelector(".lb").textContent = paused ? s.resume : s.pause;
      this.pauseBtn.setAttribute("aria-label", paused ? s.resume : s.pause);
      this.cursorEl.classList.toggle("paused", paused);
      const head = this.options.inputMode === "head";
      this.calBtn.querySelector(".ic").textContent = head ? "\u271B" : "\u25CE";
      this.calBtn.querySelector(".lb").textContent = head ? s.center : s.calibrate;
      this.calBtn.setAttribute("aria-label", head ? s.center : s.calibrate);
      if (!active && !this.calibration?.gazeEnabled) {
        this.cursorEl.classList.remove("on");
        this._resetDwell();
      }
    }
    _onTrackerStatus({ state, message }) {
      if (state === "loading") this._toast(this.strings.loading);
      else if (state === "camera") this._toast(this.strings.camera);
      else if (state === "error") this._toast(message, 8e3);
      this.emit("tracker", { state, message });
    }
    _toast(text, ms) {
      if (!this.toastEl) return;
      this.toastEl.textContent = text;
      this.toastEl.classList.add("on");
      clearTimeout(this._toastTimer);
      if (ms) this._toastTimer = setTimeout(() => this._hideToast(), ms);
    }
    _hideToast() {
      this.toastEl?.classList.remove("on");
    }
    // ============================================================ gaze pipeline
    _predictPx(raw) {
      const p = this.model.predict(raw);
      return p ? { x: p.fx * innerWidth, y: p.fy * innerHeight } : null;
    }
    _onFrame(f) {
      const t = f.t;
      this.preview?.update(f, this.state === "calibrating");
      if (this._handlers.get("face")?.size) {
        const head = f.raw ? Object.fromEntries(RAW_KEYS.map((k, i) => [k, f.raw[i]])) : null;
        const v = this.tracker?.video;
        const pose = head ? this._pose.read(head, f.landmarks, v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3, this.tracker?.kind === "mouse") : null;
        this.emit("face", {
          t,
          face: !!f.face,
          faceCount: f.faceCount ?? (f.face ? 1 : 0),
          head,
          pose,
          blink: f.blink || null,
          blendshapes: f.blendshapes || null
        });
      }
      if (f.hands && this._handlers.get("hand")?.size) this.emit("hand", { t, hands: f.hands });
      if (this.options.trackFace === false) return;
      const dt = this._lastFrameT ? Math.min((t - this._lastFrameT) / 1e3, 0.1) : 0;
      this._lastFrameT = t;
      const calibrating = this.state === "calibrating";
      const gazeOn = this.state === "running" || this.state === "paused" || calibrating && this.calibration?.gazeEnabled;
      if (!gazeOn) {
        this.cursorEl.classList.remove("on");
        return;
      }
      if (!f.face) {
        this._faceLostSince ?? (this._faceLostSince = t);
        if (t - this._faceLostSince > 700) {
          this.cursorEl.classList.remove("on");
          this._resetDwell();
          if (!calibrating) this._toast(this.strings.faceLost);
        }
        return;
      }
      if (this._faceLostSince !== null) {
        this._faceLostSince = null;
        if (this.toastEl.textContent === this.strings.faceLost) this._hideToast();
      }
      if (this._winkStep(f, t)) return;
      const closed = Math.min(f.blink.left, f.blink.right) > 0.55;
      if (closed) {
        this._closedSince ?? (this._closedSince = t);
        return;
      }
      if (this._closedSince !== null) {
        const d = t - this._closedSince;
        this._closedSince = null;
        if (this.options.blinkClick && d >= this.options.blinkMinMs && d <= this.options.blinkMaxMs && this._dwell?.el) {
          this._activate(this._dwell.el, this._dwell.ui, t);
        }
        this.filter.reset();
      }
      let rawPoint = f.direct;
      if (!rawPoint && this.options.inputMode === "head" && !calibrating) {
        if (this._centering) {
          this._centering.raws.push(f.raw);
          if (t < this._centering.until || this._centering.raws.length < 10) return;
          this._headCenter = headCenterFrom(this._centering.raws.slice(-20));
          this._centering = null;
          this.centerEl.classList.remove("on");
          this._hideToast();
          this.filter.reset();
          this.emit("recentered", this._headCenter);
        }
        if (!this._headCenter) {
          this.recenter();
          return;
        }
        const o = this.options;
        const h2 = headToScreen(f.raw, this._headCenter, {
          sensitivity: o.headSensitivity,
          invertX: o.headInvertX,
          invertY: o.headInvertY
        });
        rawPoint = { x: h2.fx * innerWidth, y: h2.fy * innerHeight };
      }
      rawPoint || (rawPoint = this._predictPx(f.raw));
      if (!rawPoint) return;
      const p = this.filter.filter(rawPoint, t);
      p.x = Math.min(Math.max(p.x, 0), innerWidth - 1);
      p.y = Math.min(Math.max(p.y, 0), innerHeight - 1);
      this.gaze = p;
      const hist = this._gazeHist || (this._gazeHist = []);
      hist.push({ t, x: p.x, y: p.y });
      while (hist.length > 2 && t - hist[0].t > 600) hist.shift();
      this.emit("gaze", { x: p.x, y: p.y, raw: rawPoint, t });
      if (this.options.showCursor) {
        this.cursorEl.classList.add("on");
        this.cursorEl.style.transform = `translate(${p.x}px, ${p.y}px)`;
      } else {
        this.cursorEl.classList.remove("on");
      }
      this._updateDwell(p, t, dt);
      if (this.options.edgeScroll && this.state === "running" && !this._dwell?.ui && !this.keyboard.isOpen) {
        const edge = innerHeight * 0.06;
        if (p.y < edge) this._scroll(-this.options.scrollSpeed * 0.6 * dt);
        else if (p.y > innerHeight - edge) this._scroll(this.options.scrollSpeed * 0.6 * dt);
      }
    }
    /**
     * Winks: LEFT eye closed for winkMs = left click, RIGHT eye closed = right click.
     * Openness is measured from the eyelid landmarks and compared with each eye's own "open"
     * level (learned continuously), so it works for small or droopy eyes. A normal blink closes
     * both eyes and is ignored. Returns true while a wink is in progress (pointer frozen).
     */
    _winkStep(f, t) {
      const o = this.options;
      if (!o.winkClicks) return false;
      let L;
      let R;
      if (f.raw && f.raw[RAW_INDEX.lOpen] > 0) {
        L = f.raw[RAW_INDEX.lOpen];
        R = f.raw[RAW_INDEX.rOpen];
      } else {
        L = 1 - f.blink.left;
        R = 1 - f.blink.right;
      }
      const w = (this._wink || (this._wink = new WinkDetector())).update(L, R, t, o.winkMs);
      let eye = w.eye;
      if (eye && o.winkSwapEyes) eye = eye === "left" ? "right" : "left";
      if (w.aborted) this._resetDwell();
      if (w.started) this._winkStarted(t);
      if (!eye) {
        if (this._winkRing) this.ringEl.classList.remove("on", "wink", "wink-right");
        this._winkRing = false;
        return false;
      }
      const progress = w.progress;
      if (this.gaze && progress < 1) {
        this.ringEl.classList.add("on", eye === "left" ? "wink" : "wink-right");
        this._winkRing = true;
        this.ringEl.style.transform = `translate(${this.gaze.x}px, ${this.gaze.y}px)`;
        this.ringBar.setAttribute("stroke-dashoffset", String(RING_C * (1 - progress)));
      }
      if (w.fire) {
        this.ringEl.classList.remove("on", "wink", "wink-right");
        this._winkRing = false;
        if (eye === "left") this._winkClick(t);
        else this._rightClick();
      }
      return true;
    }
    /**
     * A wink has just been detected. The head usually moves a little while an eye closes, so
     * put the pointer back where it was just before the eye started to close (≈ 250 ms ago).
     */
    _winkStarted(t) {
      const hist = this._gazeHist;
      if (!hist?.length || !this.gaze) return;
      const before = hist.find((h2) => h2.t >= t - 250) || hist[hist.length - 1];
      this.gaze = { x: before.x, y: before.y };
      if (this.options.showCursor) this.cursorEl.style.transform = `translate(${before.x}px, ${before.y}px)`;
      this._updateDwell(this.gaze, t, 0);
    }
    /**
     * Opens the on-screen keyboard to type a web address (or a search) and go there.
     * "google.fr" becomes https://google.fr; words without a dot become a Google search.
     */
    openAddressBar() {
      if (!this._urlInput) {
        const i = this._urlInput = document.createElement("input");
        i.type = "url";
        i.className = "url-input";
        i.placeholder = this.strings.addressHint;
        i.addEventListener("keydown", (e) => {
          if (e.key !== "Enter") return;
          const url = toUrl(i.value);
          if (url) location.href = url;
        });
        this.root.append(i);
      }
      if (!this._sitesRow) {
        const row = this._sitesRow = document.createElement("div");
        row.className = "row sites-row";
        for (const site of this.options.quickSites || []) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "key site";
          b.dataset.gaTarget = "";
          b.dataset.site = site.name;
          b.innerHTML = '<span class="ic" aria-hidden="true"></span><span class="nm"></span>';
          b.querySelector(".ic").textContent = site.icon || "\u{1F310}";
          b.querySelector(".nm").textContent = site.name;
          b.addEventListener("click", () => location.href = site.url);
          row.append(b);
        }
        this.keyboard.el.insertBefore(row, this.keyboard.urlRow);
      }
      this._urlInput.value = "";
      this.keyboard.show(this._urlInput);
      this.keyboard.el.classList.toggle("addr", this._sitesRow.childElementCount > 0);
      this._resetDwell();
    }
    /** Left click at the pointer: on the selected element (snapping), else on whatever is there. */
    _winkClick(t) {
      if (!this.gaze) return;
      const { x, y } = this.gaze;
      let hit = this._dwell?.el ? { el: this._dwell.el, ui: this._dwell.ui } : this.finder.find(x, y);
      if (hit && this.state === "paused" && hit.el !== this.pauseBtn) hit = null;
      if (hit) {
        this._activate(hit.el, hit.ui, t);
      } else if (this.state === "running") {
        const el = document.elementFromPoint(x, y);
        if (el && el !== this.host) this._synthClick(el);
      }
      this.emit("wink", { x, y, eye: "left", element: hit?.el || null });
    }
    /**
     * Right click at the pointer: sends the same events as a real right button
     * (pointerdown/mousedown/up with button 2, then "contextmenu"), so sites with their own
     * right-click menu react. Browsers do not let a page open their built-in context menu.
     */
    _rightClick() {
      if (!this.gaze || this.state !== "running") return;
      const { x, y } = this.gaze;
      const el = document.elementFromPoint(x, y);
      if (!el || el === this.host) return;
      this.hlEl.classList.add("fire");
      setTimeout(() => this.hlEl.classList.remove("fire"), 250);
      const init2 = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: x,
        clientY: y,
        screenX: x,
        screenY: y,
        button: 2,
        buttons: 2,
        pointerType: "mouse",
        isPrimary: true
      };
      const P = window.PointerEvent || MouseEvent;
      el.dispatchEvent(new P("pointerdown", init2));
      el.dispatchEvent(new MouseEvent("mousedown", init2));
      el.dispatchEvent(new P("pointerup", { ...init2, buttons: 0 }));
      el.dispatchEvent(new MouseEvent("mouseup", { ...init2, buttons: 0 }));
      el.dispatchEvent(new MouseEvent("contextmenu", { ...init2, buttons: 0 }));
      this.emit("rightclick", { x, y, element: el });
      this.emit("wink", { x, y, eye: "right", element: el });
    }
    _dwellTimeFor(el, ui) {
      const custom = Number(el.dataset?.gazeDwell);
      if (custom > 0) return custom;
      if (ui) return el.classList.contains("key") ? this.options.keyboardDwellTime : this.options.uiDwellTime;
      return this.options.dwellTime;
    }
    _updateDwell(p, t, dt) {
      let hit = this.finder.find(p.x, p.y);
      if (hit && this.state === "paused" && hit.el !== this.pauseBtn) hit = null;
      if (hit && !hit.ui) this._lastPageEl = hit.el;
      const d = this._dwell;
      if (!hit || hit.el !== d?.el) {
        if (d && t - (d.lostAt ?? (d.lostAt = t)) < 220) {
          this._renderDwell(d, t);
          return;
        }
        if (d?.el?.classList) d.el.classList.remove("gaze");
        this._dwell = hit ? { el: hit.el, ui: hit.ui, start: Math.max(t, this._cooldownUntil), lostAt: null, fired: false } : null;
        if (hit?.el?.classList && hit.ui) hit.el.classList.add("gaze");
        this._renderDwell(this._dwell, t);
        return;
      }
      d.lostAt = null;
      if (d.el._gaHold) {
        if (t - d.start > 300) d.el._gaHold(dt);
      } else if (this.options.dwellClick && !d.fired && t >= d.start) {
        const progress = (t - d.start) / this._dwellTimeFor(d.el, d.ui);
        if (progress >= 1) this._activate(d.el, d.ui, t);
      }
      this._renderDwell(d, t);
    }
    _renderDwell(d, t) {
      if (!d) {
        this.hlEl.classList.remove("on", "fire");
        this.ringEl.classList.remove("on");
        return;
      }
      const r = d.el.getBoundingClientRect();
      const pad = 4;
      Object.assign(this.hlEl.style, {
        transform: `translate(${r.left - pad}px, ${r.top - pad}px)`,
        width: `${r.width + pad * 2}px`,
        height: `${r.height + pad * 2}px`
      });
      this.hlEl.classList.add("on");
      const total = this._dwellTimeFor(d.el, d.ui);
      const progress = d.el._gaHold || d.fired || !this.options.dwellClick ? 0 : Math.min(Math.max((t - d.start) / total, 0), 1);
      if (progress > 0 && this.gaze) {
        this.ringEl.classList.add("on");
        this.ringEl.style.transform = `translate(${this.gaze.x}px, ${this.gaze.y}px)`;
        this.ringBar.setAttribute("stroke-dashoffset", String(RING_C * (1 - progress)));
      } else {
        this.ringEl.classList.remove("on");
      }
    }
    _resetDwell() {
      if (this._dwell?.el?.classList) this._dwell.el.classList.remove("gaze");
      this._dwell = null;
      this._renderDwell(null);
    }
    _activate(el, ui, t) {
      const d = this._dwell;
      this._cooldownUntil = t + this.options.cooldown;
      if (d && d.el === el) {
        if (ui && el.dataset.repeat !== void 0) d.start = t + this.options.cooldown;
        else d.fired = true;
      }
      this.hlEl.classList.add("fire");
      setTimeout(() => this.hlEl.classList.remove("fire"), 250);
      if (ui) {
        el.click();
        this.emit("click", { element: el, ui: true });
        return;
      }
      this.emit("click", { element: el, ui: false });
      if (el.tagName === "LABEL" && el.control && (el.control.tagName === "SELECT" || isEditable(el.control))) {
        el = el.control;
      }
      if (el.tagName === "SELECT") {
        el.focus({ preventScroll: true });
        this.picker.show(el);
        return;
      }
      if (isEditable(el)) {
        if (this.options.keyboard) {
          this.keyboard.show(el);
          this._resetDwell();
        } else el.focus();
        return;
      }
      if (this.keyboard.isOpen && !this.keyboard.el.contains(el)) this.keyboard.hide();
      this._synthClick(el);
    }
    _synthClick(el) {
      const r = el.getBoundingClientRect();
      const init2 = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2,
        button: 0,
        pointerType: "mouse",
        isPrimary: true
      };
      const P = window.PointerEvent || MouseEvent;
      el.dispatchEvent(new P("pointerdown", init2));
      el.dispatchEvent(new MouseEvent("mousedown", init2));
      if (typeof el.focus === "function") el.focus({ preventScroll: true });
      el.dispatchEvent(new P("pointerup", init2));
      el.dispatchEvent(new MouseEvent("mouseup", init2));
      if (typeof el.click === "function") el.click();
      else el.dispatchEvent(new MouseEvent("click", init2));
    }
    _scroll(dy) {
      let node = this._lastPageEl;
      while (node && node !== document.body && node !== document.documentElement) {
        const cs = getComputedStyle(node);
        if (/(auto|scroll)/.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 1) {
          const before = node.scrollTop;
          node.scrollTop += dy;
          if (node.scrollTop !== before) return;
        }
        node = node.parentElement;
      }
      scrollBy(0, dy);
    }
    // ============================================================ persistence
    _load() {
      try {
        return JSON.parse(localStorage.getItem(this.options.storageKey) || "null");
      } catch {
        return null;
      }
    }
    _save() {
      if (!this.options.persist) return;
      try {
        const settings = Object.fromEntries(SETTINGS_KEYS.map((k) => [k, this.options[k]]));
        localStorage.setItem(
          this.options.storageKey,
          JSON.stringify({ settings, model: this.model.samples.length ? this.model.toJSON() : null, savedAt: Date.now() })
        );
      } catch (err) {
        console.warn("[GazeAccess] could not save calibration", err);
      }
    }
    _session(active) {
      try {
        const k = `${this.options.storageKey}:active`;
        if (active) sessionStorage.setItem(k, "1");
        else sessionStorage.removeItem(k);
      } catch {
      }
    }
    /** Was eye control active on the previous page of this tab? */
    wasActive() {
      try {
        return sessionStorage.getItem(`${this.options.storageKey}:active`) === "1";
      } catch {
        return false;
      }
    }
  };
  function toUrl(text) {
    const v = (text || "").trim();
    if (!v) return null;
    if (/^https?:\/\/\S+$/i.test(v)) return v;
    if (!/\s/.test(v) && /^[^/]+\.[a-z]{2,}(?::\d+)?(\/.*)?$/i.test(v)) return "https://" + v;
    if (/^localhost(:\d+)?(\/.*)?$/i.test(v)) return "http://" + v;
    return "https://www.google.com/search?q=" + encodeURIComponent(v);
  }

  // src/index.js
  function init(options) {
    if (typeof window !== "undefined" && window.__gazeAccess) return window.__gazeAccess;
    const instance = new GazeAccess(options);
    if (typeof window !== "undefined") window.__gazeAccess = instance;
    return instance;
  }

  // src/browser.js
  var script = typeof document !== "undefined" ? document.currentScript : null;
  if (script && (script.hasAttribute("data-autoinit") || script.hasAttribute("data-autostart"))) {
    let extra = {};
    try {
      extra = JSON.parse(script.dataset.options || "{}");
    } catch (err) {
      console.error("[GazeAccess] invalid data-options JSON", err);
    }
    const opts = { ...extra };
    if (script.dataset.lang) opts.lang = script.dataset.lang;
    if (script.dataset.tracker) opts.tracker = script.dataset.tracker;
    const ga = init(opts);
    const go = () => {
      if (script.hasAttribute("data-autostart") || ga.options.resumeAcrossPages && ga.wasActive()) {
        ga.start().catch((err) => console.warn("[GazeAccess]", err));
      }
    };
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", go, { once: true });
    else go();
  }
  var browser_default = index_exports;
  return __toCommonJS(browser_exports);
})();
GazeAccess = GazeAccess.default;
