/*! HeadTrack.js movement CAPTCHA | (c) Georges Antypas | MIT License | https://headtrackjs.vercel.app */
var HeadTrackCaptcha = (() => {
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

  // src/captcha/browser.js
  var browser_exports = {};
  __export(browser_exports, {
    default: () => browser_default
  });

  // src/core/hands.js
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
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
  var SIM_ASPECT = 4 / 3;

  // src/captcha/gestures.js
  var clamp = (v, lo = 0, hi = 1.5) => Math.min(hi, Math.max(lo, v));
  var HEAD_TURN = 0.3;
  var HEAD_TILT = 0.22;
  function headDelta(s, n) {
    if (!s.face || !s.nose || !n) return { dx: 0, dy: 0 };
    const scale = n.scale || s.scale || 0.15;
    return { dx: (s.nose.x - n.nose.x) / scale, dy: (s.nose.y - n.nose.y) / scale };
  }
  var ratio = (checks) => checks.filter(Boolean).length / checks.length;
  function handScore(s, want) {
    const f = s.hand && fingerStates(s.hand.landmarks);
    if (!f) return 0;
    return want(f);
  }
  var GESTURES = {
    "turn-left": {
      cat: "head",
      icon: "\u2B05\uFE0F",
      fr: "Tournez la t\xEAte vers la gauche",
      en: "Turn your head to the left",
      score: (s, n) => clamp(headDelta(s, n).dx / HEAD_TURN)
    },
    "turn-right": {
      cat: "head",
      icon: "\u27A1\uFE0F",
      fr: "Tournez la t\xEAte vers la droite",
      en: "Turn your head to the right",
      score: (s, n) => clamp(-headDelta(s, n).dx / HEAD_TURN)
    },
    "look-up": {
      cat: "head",
      icon: "\u2B06\uFE0F",
      fr: "Levez la t\xEAte vers le haut",
      en: "Tilt your head up",
      score: (s, n) => clamp(-headDelta(s, n).dy / HEAD_TILT)
    },
    "look-down": {
      cat: "head",
      icon: "\u2B07\uFE0F",
      fr: "Baissez la t\xEAte",
      en: "Tilt your head down",
      score: (s, n) => clamp(headDelta(s, n).dy / HEAD_TILT)
    },
    smile: {
      cat: "face",
      icon: "\u{1F601}",
      fr: "Faites un grand sourire",
      en: "Give a big smile",
      score: (s) => s.face ? clamp(s.blend.smile / 0.6) : 0
    },
    "open-mouth": {
      cat: "face",
      icon: "\u{1F62E}",
      fr: "Ouvrez grand la bouche",
      en: "Open your mouth wide",
      score: (s) => s.face ? clamp(s.blend.jawOpen / 0.45) : 0
    },
    "raise-eyebrows": {
      cat: "face",
      icon: "\u{1F928}",
      fr: "Haussez les sourcils",
      en: "Raise your eyebrows",
      score: (s) => s.face ? clamp(s.blend.browUp / 0.55) : 0
    },
    "wink-left": {
      cat: "face",
      icon: "\u{1F609}",
      fr: "Fermez l'\u0153il gauche seulement",
      en: "Close your left eye only",
      score: (s) => s.face ? clamp(Math.min(s.blend.blinkL / 0.6, (1 - s.blend.blinkR) / 0.6)) : 0
    },
    "wink-right": {
      cat: "face",
      icon: "\u{1F609}",
      fr: "Fermez l'\u0153il droit seulement",
      en: "Close your right eye only",
      score: (s) => s.face ? clamp(Math.min(s.blend.blinkR / 0.6, (1 - s.blend.blinkL) / 0.6)) : 0
    },
    "open-hand": {
      cat: "hands",
      icon: "\u{1F590}\uFE0F",
      fr: "Montrez votre main ouverte, doigts \xE9cart\xE9s",
      en: "Show your open hand, fingers spread",
      score: (s) => handScore(s, (f) => ratio([f.thumb, f.index, f.middle, f.ring, f.pinky]))
    },
    peace: {
      cat: "hands",
      icon: "\u270C\uFE0F",
      fr: "Faites le V de la victoire (deux doigts)",
      en: "Make a V sign (two fingers)",
      score: (s) => handScore(s, (f) => ratio([f.index, f.middle, !f.ring, !f.pinky]))
    },
    "thumbs-up": {
      cat: "hands",
      icon: "\u{1F44D}",
      fr: "Levez le pouce",
      en: "Give a thumbs up",
      score: (s) => handScore(s, (f) => f.thumbUp ? 1 : ratio([f.thumb, !f.index, !f.middle, !f.ring, !f.pinky]) * 0.8)
    },
    point: {
      cat: "hands",
      icon: "\u261D\uFE0F",
      fr: "Levez seulement l'index",
      en: "Raise your index finger only",
      score: (s) => handScore(s, (f) => ratio([f.index, !f.middle, !f.ring, !f.pinky]))
    }
  };
  var CATEGORIES = ["head", "face", "hands"];
  var CLASH = { "wink-left": "wink-right", "wink-right": "wink-left" };
  function expandGestures(list = CATEGORIES) {
    const items = (Array.isArray(list) ? list : String(list).split(",")).map((x) => x.trim()).filter(Boolean);
    const ids = /* @__PURE__ */ new Set();
    for (const it of items) {
      if (GESTURES[it]) ids.add(it);
      else for (const [id, g] of Object.entries(GESTURES)) if (g.cat === it) ids.add(id);
    }
    return [...ids];
  }
  function pickGestures(count = 3, allowed = CATEGORIES, rand = Math.random) {
    var _a;
    const pool = expandGestures(allowed);
    if (!pool.length) throw new Error("HeadTrackCaptcha: no gesture allowed");
    const byCat = {};
    for (const id of pool) (byCat[_a = GESTURES[id].cat] || (byCat[_a] = [])).push(id);
    const cats = Object.keys(byCat);
    for (let i = cats.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cats[i], cats[j]] = [cats[j], cats[i]];
    }
    const out = [];
    for (let k = 0; out.length < count && k < count * 20; k++) {
      const options = byCat[cats[k % cats.length]].filter(
        (id) => !out.includes(id) && CLASH[out[out.length - 1]] !== id
      );
      if (!options.length) {
        if (out.length >= pool.length) out.push(pool[Math.floor(rand() * pool.length)]);
        continue;
      }
      out.push(options[Math.floor(rand() * options.length)]);
    }
    return out;
  }

  // src/captcha/runner.js
  var ChallengeRunner = class {
    constructor(steps, { holdMs = 600, stepTimeoutMs = 2e4, neutralFrames = 12, graceMs = 160 } = {}) {
      this.steps = steps;
      this.holdMs = holdMs;
      this.stepTimeoutMs = stepTimeoutMs;
      this.neutralFrames = neutralFrames;
      this.graceMs = graceMs;
      this.reset();
    }
    reset() {
      this.phase = "neutral";
      this.i = 0;
      this.t0 = null;
      this.neutral = null;
      this._neutralSamples = [];
      this.trace = [];
      this.reason = null;
      this._lastFace = null;
    }
    _beginStep(t) {
      this.phase = "step";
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
      if (this.phase === "neutral") {
        if (s.face && s.nose) {
          this._neutralSamples.push({ x: s.nose.x, y: s.nose.y, scale: s.scale });
          if (this._neutralSamples.length >= this.neutralFrames) {
            const med = (k) => {
              const v = this._neutralSamples.map((p) => p[k]).sort((a, b) => a - b);
              return v[v.length >> 1];
            };
            this.neutral = { nose: { x: med("x"), y: med("y") }, scale: med("scale") };
            this._beginStep(t);
          }
        }
        return this.view(0, faceMissing);
      }
      if (this.phase !== "step") return this.view(0, faceMissing);
      const id = this.steps[this.i];
      const g = GESTURES[id];
      const score = s.face ? g.score(s, this.neutral) : 0;
      if (faceMissing) {
        this._on = null;
        return this.view(score, true);
      }
      if (t - this._shown > this.stepTimeoutMs) {
        this.phase = "failed";
        this.reason = "timeout";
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
            s: downsample(this._samples, 24)
          });
          this.i++;
          if (this.i >= this.steps.length) {
            this.phase = "done";
            return this.view(score, faceMissing);
          }
          this._beginStep(t);
          return this.view(0, faceMissing);
        }
      } else if (this._on !== null && t - this._lastAbove > this.graceMs) {
        this._on = null;
      }
      return this.view(score, faceMissing);
    }
    view(score, faceMissing) {
      const holding = this.phase === "step" && this._on !== null && this._lastAbove !== null;
      return {
        phase: this.phase,
        step: this.i,
        total: this.steps.length,
        gesture: this.steps[Math.min(this.i, this.steps.length - 1)],
        armed: !!this._armed,
        score,
        progress: this.phase === "done" ? 1 : holding ? Math.min(1, (this._lastAbove - this._on) / this.holdMs) : 0,
        faceMissing,
        reason: this.reason
      };
    }
  };
  function downsample(values, n) {
    if (values.length <= n) return values.slice();
    const out = [];
    for (let k = 0; k < n; k++) out.push(values[Math.round(k * (values.length - 1) / (n - 1))]);
    const peak = Math.max(...values);
    if (!out.includes(peak)) out[out.length - 2] = peak;
    return out;
  }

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

  // src/captcha/trackers.js
  var MP_VERSION = "0.10.21";
  var CAPTCHA_ASSETS = {
    visionBundleUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`,
    wasmBaseUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`,
    faceModelUrl: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    handModelUrl: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
  };
  var NOSE_TIP = 1;
  var R_OUTER = 33;
  var L_OUTER = 263;
  function blendMap(categories) {
    const m = {};
    for (const c of categories || []) m[c.categoryName] = c.score;
    return m;
  }
  function signalsFromResults(face, hands) {
    const lm = face?.faceLandmarks?.[0];
    const hand = hands?.landmarks?.[0] ? { landmarks: hands.landmarks[0] } : null;
    if (!lm) return { face: false, faceCount: 0, hand };
    const b = blendMap(face.faceBlendshapes?.[0]?.categories);
    const r = lm[R_OUTER];
    const l = lm[L_OUTER];
    return {
      face: true,
      faceCount: face.faceLandmarks.length,
      nose: { x: lm[NOSE_TIP].x, y: lm[NOSE_TIP].y },
      scale: Math.hypot(l.x - r.x, l.y - r.y) || 0.15,
      blend: {
        smile: ((b.mouthSmileLeft || 0) + (b.mouthSmileRight || 0)) / 2,
        jawOpen: b.jawOpen || 0,
        browUp: Math.max(b.browInnerUp || 0, ((b.browOuterUpLeft || 0) + (b.browOuterUpRight || 0)) / 2),
        blinkL: b.eyeBlinkLeft || 0,
        blinkR: b.eyeBlinkRight || 0
      },
      hand
    };
  }
  var CaptchaWebcam = class extends Emitter {
    constructor(options = {}) {
      super();
      this.o = { ...CAPTCHA_ASSETS, delegate: "GPU", hands: false, maxFps: 30, ...options };
      this.video = null;
      this.running = false;
    }
    async _load() {
      const o = this.o;
      const vision = await import(
        /* webpackIgnore: true */
        /* @vite-ignore */
        o.visionBundleUrl
      );
      const fileset = await vision.FilesetResolver.forVisionTasks(o.wasmBaseUrl);
      const make = async (delegate) => {
        const face = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: o.faceModelUrl, delegate },
          runningMode: "VIDEO",
          numFaces: 2,
          outputFaceBlendshapes: true
        });
        const hands = o.hands ? await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: o.handModelUrl, delegate },
          runningMode: "VIDEO",
          numHands: 1
        }) : null;
        return { face, hands };
      };
      try {
        return await make(o.delegate);
      } catch (err) {
        if (o.delegate === "CPU") throw err;
        console.warn("[HeadTrackCaptcha] GPU unavailable, using the CPU", err);
        return make("CPU");
      }
    }
    /** @param {HTMLVideoElement} video element to show the camera in (the preview) */
    async start(video) {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw Object.assign(new Error("Camera API unavailable (the page must be served over HTTPS)."), { code: "no-camera" });
      }
      this.emit("status", { state: "camera" });
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
      } catch (err) {
        throw Object.assign(err, { code: err?.name === "NotAllowedError" ? "denied" : "no-camera" });
      }
      this.video = video;
      video.muted = true;
      video.setAttribute("playsinline", "");
      video.srcObject = this.stream;
      await video.play();
      if (!this.models) {
        this.emit("status", { state: "loading" });
        this.models = await this._load();
      }
      this.running = true;
      this.emit("status", { state: "running" });
      this._last = 0;
      this._lastVideoTime = -1;
      this._loop();
    }
    _loop() {
      if (!this.running) return;
      const v = this.video;
      const next = () => "requestVideoFrameCallback" in v ? v.requestVideoFrameCallback(() => this._tick()) : requestAnimationFrame(() => this._tick());
      this._next = next;
      next();
    }
    _tick() {
      if (!this.running) return;
      const v = this.video;
      const now = performance.now();
      if (v.readyState >= 2 && v.currentTime !== this._lastVideoTime && now - this._last >= 1e3 / this.o.maxFps) {
        this._lastVideoTime = v.currentTime;
        this._last = now;
        try {
          const face = this.models.face.detectForVideo(v, now);
          const hands = this.models.hands?.detectForVideo(v, now);
          this.emit("frame", { t: now, ...signalsFromResults(face, hands) });
        } catch (err) {
          console.error("[HeadTrackCaptcha] detection failed", err);
        }
      }
      this._next();
    }
    stop() {
      this.running = false;
      this.stream?.getTracks().forEach((t) => t.stop());
      this.stream = null;
      if (this.video) this.video.srcObject = null;
    }
    destroy() {
      this.stop();
      this.models?.face?.close?.();
      this.models?.hands?.close?.();
      this.models = null;
    }
  };
  var CaptchaMouse = class extends Emitter {
    constructor({ fps = 30 } = {}) {
      super();
      this.fps = fps;
      this.video = null;
      this.x = innerWidth / 2;
      this.y = innerHeight / 2;
      this.keys = /* @__PURE__ */ new Set();
      this.level = { smile: 0, jawOpen: 0, browUp: 0, blinkL: 0, blinkR: 0 };
      this._onMove = (e) => {
        this.x = e.clientX;
        this.y = e.clientY;
      };
      this._onKey = (e) => {
        const k = e.key.toLowerCase();
        if (e.type === "keydown") this.keys.add(k);
        else this.keys.delete(k);
      };
    }
    async start() {
      addEventListener("pointermove", this._onMove, { passive: true });
      addEventListener("keydown", this._onKey);
      addEventListener("keyup", this._onKey);
      this.running = true;
      this.emit("status", { state: "running" });
      this._timer = setInterval(() => this._tick(), 1e3 / this.fps);
    }
    _hand() {
      const k = this.keys;
      const shape = k.has("5") ? [1, 1, 1, 1, 1] : k.has("v") || k.has("2") ? [0, 1, 1, 0, 0] : k.has("1") ? [0, 1, 0, 0, 0] : k.has("t") ? "up" : null;
      return shape ? { landmarks: fakeHand(shape) } : null;
    }
    _tick() {
      const k = this.keys;
      const step = 4 / this.fps;
      const target = { smile: k.has("s"), jawOpen: k.has("o"), browUp: k.has("e"), blinkL: k.has("w"), blinkR: k.has("r") };
      for (const name in target) {
        const goal = target[name] ? 0.95 : 0.03;
        const v = this.level[name];
        this.level[name] = v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step);
      }
      const t = performance.now();
      if (k.has("0")) {
        this.emit("frame", { t, face: false, faceCount: 0, hand: null });
        return;
      }
      const dx = -((this.x - innerWidth / 2) / (innerWidth / 2)) * 0.6;
      const dy = (this.y - innerHeight / 2) / (innerHeight / 2) * 0.45;
      const scale = 0.15;
      this.emit("frame", {
        t,
        face: true,
        faceCount: 1,
        nose: { x: 0.5 + dx * scale, y: 0.5 + dy * scale },
        scale,
        blend: { ...this.level },
        hand: this._hand()
      });
    }
    stop() {
      this.running = false;
      clearInterval(this._timer);
      removeEventListener("pointermove", this._onMove);
      removeEventListener("keydown", this._onKey);
      removeEventListener("keyup", this._onKey);
    }
    destroy() {
      this.stop();
    }
  };
  function fakeHand(shape) {
    const P = (x, y) => ({ x, y, z: 0 });
    const thumbsUp = shape === "up";
    const f = thumbsUp ? [1, 0, 0, 0, 0] : shape;
    const lm = new Array(21);
    lm[0] = P(0.5, 0.8);
    const baseX = [0.44, 0.48, 0.52, 0.56];
    for (let i = 0; i < 4; i++) {
      const b = 5 + i * 4;
      const x = baseX[i];
      lm[b] = P(x, 0.65);
      if (f[i + 1]) {
        lm[b + 1] = P(x, 0.59);
        lm[b + 2] = P(x, 0.54);
        lm[b + 3] = P(x, 0.5);
      } else {
        lm[b + 1] = P(x, 0.6);
        lm[b + 2] = P(x, 0.64);
        lm[b + 3] = P(x, 0.68);
      }
    }
    lm[1] = P(0.45, 0.76);
    if (thumbsUp) {
      lm[2] = P(0.4, 0.66);
      lm[3] = P(0.39, 0.58);
      lm[4] = P(0.38, 0.5);
    } else if (f[0]) {
      lm[2] = P(0.4, 0.72);
      lm[3] = P(0.35, 0.69);
      lm[4] = P(0.3, 0.66);
    } else {
      lm[2] = P(0.44, 0.72);
      lm[3] = P(0.47, 0.7);
      lm[4] = P(0.5, 0.69);
    }
    return lm;
  }

  // src/captcha/widget.js
  var TEXT = {
    fr: {
      title: "V\xE9rification par mouvements",
      start: "Je suis humain : v\xE9rifier",
      startSub: "Quelques gestes devant la cam\xE9ra, environ 10 secondes",
      camera: "Autorisez la cam\xE9ra\u2026",
      loading: "Chargement de la d\xE9tection\u2026",
      neutral: "Regardez la cam\xE9ra, visage d\xE9tendu",
      noFace: "Placez votre visage dans le cadre",
      release: "Revenez en position neutre",
      step: (i, n) => `Geste ${i} sur ${n}`,
      done: "V\xE9rifi\xE9",
      doneSub: "Merci, vous pouvez continuer.",
      timeout: "Temps \xE9coul\xE9 pour ce geste.",
      retry: "R\xE9essayer",
      denied: "L'acc\xE8s \xE0 la cam\xE9ra a \xE9t\xE9 refus\xE9.",
      noCamera: "Aucune cam\xE9ra disponible.",
      serverError: "Impossible d'obtenir un d\xE9fi. R\xE9essayez.",
      expired: "La v\xE9rification a expir\xE9.",
      privacy: "Aucune image envoy\xE9e",
      fallback: "Pas de cam\xE9ra ?",
      fallbackMsg: "Utilisez l'autre m\xE9thode de v\xE9rification propos\xE9e par le site.",
      required: "Faites d'abord la v\xE9rification par mouvements.",
      by: "HeadTrack.js"
    },
    en: {
      title: "Movement check",
      start: "I'm human: verify",
      startSub: "A few gestures in front of the camera, about 10 seconds",
      camera: "Allow the camera\u2026",
      loading: "Loading detection\u2026",
      neutral: "Look at the camera, relaxed face",
      noFace: "Put your face in the frame",
      release: "Go back to a neutral position",
      step: (i, n) => `Gesture ${i} of ${n}`,
      done: "Verified",
      doneSub: "Thank you, you can carry on.",
      timeout: "Time is up for this gesture.",
      retry: "Try again",
      denied: "Camera access was denied.",
      noCamera: "No camera available.",
      serverError: "Could not get a challenge. Please try again.",
      expired: "The check has expired.",
      privacy: "No image is sent",
      fallback: "No camera?",
      fallbackMsg: "Use the other check offered by the site.",
      required: "Please complete the movement check first.",
      by: "HeadTrack.js"
    }
  };
  var CAPTCHA_CSS = `
:host { all: initial; display: block; max-width: 380px; font: 15px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
* { box-sizing: border-box; }
.box { --bg:#fff; --ink:#18181b; --muted:#71717a; --line:#e4e4e7; --soft:#f4f4f5; --accent:#4f6bff; --ok:#16a34a; --bad:#dc2626;
  background: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
.box.dark { --bg:#111115; --ink:#f4f4f5; --muted:#a1a1aa; --line:#2a2a31; --soft:#1b1b21; --accent:#6d8bff; --ok:#22c55e; --bad:#f87171; }
.box.shake { animation: shake .35s; }
@keyframes shake { 25% { transform: translateX(-6px) } 75% { transform: translateX(6px) } }
.start { display: flex; align-items: center; gap: 12px; width: 100%; padding: 14px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.start:focus-visible, button:focus-visible, a:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.tick { flex: none; width: 28px; height: 28px; border: 2px solid var(--line); border-radius: 6px; display: grid; place-items: center; font-size: 18px; background: var(--bg); }
.start:hover .tick { border-color: var(--accent); }
.start b { display: block; font-weight: 650; }
.start small, .sub { color: var(--muted); font-size: 13px; }
.stage { position: relative; aspect-ratio: 4 / 3; background: #000; display: none; }
.stage video { width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); display: block; }
.stage .sim { position: absolute; inset: 0; display: grid; place-items: center; font-size: 80px; background: radial-gradient(circle at 50% 40%, #2b2f45, #0c0c10); }
.stage .sim span { display: inline-block; transition: transform .08s linear; }
.stage .sim .hd { position: absolute; right: 18%; top: 34%; font-size: 52px; }
.stage .ov { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px; background: linear-gradient(transparent, rgba(0,0,0,.82)); color: #fff; }
.stage .ico { position: absolute; top: 10px; left: 10px; width: 58px; height: 58px; border-radius: 14px; background: rgba(0,0,0,.55); display: grid; place-items: center; font-size: 34px; }
.stage .cnt { position: absolute; top: 12px; right: 12px; padding: 3px 9px; border-radius: 99px; background: rgba(0,0,0,.55); color: #fff; font-size: 12px; font-weight: 600; }
.ins { font-size: 18px; font-weight: 700; }
.bar { height: 6px; border-radius: 3px; background: rgba(255,255,255,.25); margin-top: 8px; overflow: hidden; }
.bar i { display: block; height: 100%; width: 0; background: #4ade80; transition: width .08s linear; }
.dots { display: flex; gap: 5px; margin-top: 8px; }
.dots span { flex: 1; height: 4px; border-radius: 2px; background: rgba(255,255,255,.25); }
.dots span.on { background: #4ade80; }
.state { padding: 14px; display: none; align-items: center; gap: 12px; }
.state .big { font-size: 26px; }
.ok .big { color: var(--ok); } .err .big { color: var(--bad); }
.state button { margin-left: auto; padding: 7px 12px; border-radius: 8px; border: 1px solid var(--line); background: var(--soft); color: var(--ink); font: inherit; font-size: 14px; cursor: pointer; }
.foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 7px 14px; border-top: 1px solid var(--line); background: var(--soft); color: var(--muted); font-size: 12px; }
.foot a { color: var(--muted); }
.foot .by { margin-left: auto; font-weight: 600; text-decoration: none; }
.fb { display: none; padding: 8px 14px; font-size: 13px; color: var(--muted); border-top: 1px solid var(--line); }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
`;
  var b64url = (str) => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  var HeadTrackCaptcha = class {
    constructor(container, options = {}) {
      this.el = typeof container === "string" ? document.querySelector(container) : container;
      if (!this.el) throw new Error("HeadTrackCaptcha: container not found");
      const docLang = (document.documentElement.lang || navigator.language || "en").slice(0, 2);
      this.o = {
        gestures: ["head", "face", "hands"],
        steps: 3,
        holdMs: 600,
        tracker: "webcam",
        name: "headtrack-captcha-response",
        blockSubmit: true,
        expireMs: 12e4,
        theme: "light",
        lang: TEXT[docLang] ? docLang : "en",
        ...options
      };
      this.T = TEXT[this.o.lang] || TEXT.en;
      this.response = null;
      this._build();
      this._bindForm();
    }
    _build() {
      const T = this.T;
      this.root = this.el.shadowRoot || this.el.attachShadow({ mode: "open" });
      this.root.innerHTML = `<style>${CAPTCHA_CSS}</style>
      <div class="box ${this.o.theme === "dark" ? "dark" : ""}" part="box">
        <button class="start" type="button"><span class="tick" aria-hidden="true"></span><span><b>${T.start}</b><small>${T.startSub}</small></span></button>
        <div class="stage">
          ${this.o.tracker === "mouse" ? '<div class="sim" aria-hidden="true"><span class="fc">\u{1F642}</span><span class="hd"></span></div>' : '<video muted playsinline aria-hidden="true"></video>'}
          <div class="ico" aria-hidden="true"></div><div class="cnt"></div>
          <div class="ov"><div class="ins"></div><div class="bar"><i></i></div><div class="dots"></div></div>
        </div>
        <div class="state"><span class="big" aria-hidden="true"></span><span><b class="st"></b><br><span class="sub"></span></span><button type="button" class="again">${T.retry}</button></div>
        <div class="fb" role="note">${T.fallbackMsg}</div>
        <div class="foot"><span>\u{1F512} ${T.privacy}</span><a href="#" class="fbl">${T.fallback}</a><a class="by" href="https://headtrackjs.vercel.app" target="_blank" rel="noopener">${T.by}</a></div>
        <div class="sr" aria-live="polite"></div>
      </div>`;
      const $ = (s) => this.root.querySelector(s);
      this.$ = { box: $(".box"), start: $(".start"), stage: $(".stage"), video: $("video"), ico: $(".ico"), cnt: $(".cnt"), ins: $(".ins"), bar: $(".bar i"), dots: $(".dots"), state: $(".state"), big: $(".big"), st: $(".st"), sub: $(".sub"), again: $(".again"), fb: $(".fb"), fbl: $(".fbl"), live: $(".sr") };
      this.$.start.onclick = () => this.start();
      this.$.again.onclick = () => this.start();
      this.$.fbl.onclick = (e) => {
        if (this.o.fallbackUrl) return;
        e.preventDefault();
        if (this.o.onFallback) this.o.onFallback();
        else this.$.fb.style.display = "block";
        this._emit("fallback");
      };
      if (this.o.fallbackUrl) this.$.fbl.href = this.o.fallbackUrl;
    }
    _bindForm() {
      this.form = this.el.closest("form");
      if (!this.form) return;
      this.input = this.form.querySelector(`input[name="${this.o.name}"]`) || Object.assign(document.createElement("input"), { type: "hidden", name: this.o.name });
      if (!this.input.isConnected) this.el.after(this.input);
      this.input.value = "";
      if (this.o.blockSubmit) {
        this._onSubmit = (e) => {
          if (this.response) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          this._announce(this.T.required);
          this.$.box.classList.remove("shake");
          void this.$.box.offsetWidth;
          this.$.box.classList.add("shake");
          this.$.start.focus();
        };
        this.form.addEventListener("submit", this._onSubmit, true);
      }
    }
    _emit(name, detail) {
      this.el.dispatchEvent(new CustomEvent(`headtrack-captcha:${name}`, { detail, bubbles: true }));
    }
    _announce(msg) {
      this.$.live.textContent = msg;
    }
    _show(part) {
      this.$.start.style.display = part === "start" ? "flex" : "none";
      this.$.stage.style.display = part === "stage" ? "block" : "none";
      this.$.state.style.display = part === "state" ? "flex" : "none";
    }
    _state(kind, title, sub = "", retry = false) {
      this._show("state");
      this.$.state.className = `state ${kind}`;
      this.$.big.textContent = kind === "ok" ? "\u2713" : "\u2715";
      this.$.st.textContent = title;
      this.$.sub.textContent = sub;
      this.$.again.style.display = retry ? "" : "none";
      this._announce(`${title}. ${sub}`);
    }
    async _challenge() {
      if (!this.o.challengeUrl) {
        return { token: null, steps: pickGestures(this.o.steps, this.o.gestures) };
      }
      const url = new URL(this.o.challengeUrl, location.href);
      if (this.o.gestures) url.searchParams.set("gestures", expandGestures(this.o.gestures).join(","));
      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) throw Object.assign(new Error(`challenge ${res.status}`), { code: "server" });
      const data = await res.json();
      if (!data.token || !Array.isArray(data.steps)) throw Object.assign(new Error("bad challenge"), { code: "server" });
      return data;
    }
    async start() {
      if (this._busy) return;
      this._busy = true;
      this.reset(false);
      const T = this.T;
      try {
        this._show("stage");
        this.$.ins.textContent = T.camera;
        this.$.ico.textContent = "\u{1F4F7}";
        this.$.cnt.textContent = "";
        this.challenge = await this._challenge();
        const hands = this.challenge.steps.some((id) => GESTURES[id]?.cat === "hands");
        if (this.tracker?.o && hands && !this.tracker.o.hands) {
          this.tracker.destroy();
          this.tracker = null;
        }
        if (!this.tracker) {
          this.tracker = this.o.tracker === "mouse" ? new CaptchaMouse() : new CaptchaWebcam({ hands, ...this.o.assets || {} });
          this.tracker.on("status", ({ state }) => {
            if (state === "loading") this.$.ins.textContent = T.loading;
          });
        }
        this.runner = new ChallengeRunner(this.challenge.steps, { holdMs: this.o.holdMs });
        this.$.dots.innerHTML = this.challenge.steps.map(() => "<span></span>").join("");
        this._offFrame?.();
        const onFrame = (s) => this._frame(s);
        this.tracker.on("frame", onFrame);
        this._offFrame = () => this.tracker.off?.("frame", onFrame);
        await this.tracker.start(this.$.video);
      } catch (err) {
        this._busy = false;
        this.tracker?.stop();
        const code = err.code || "error";
        const msg = code === "denied" ? T.denied : code === "no-camera" ? T.noCamera : code === "server" ? T.serverError : String(err.message || err);
        this._state("err", msg, "", code !== "denied" && code !== "no-camera");
        if (code === "denied" || code === "no-camera") this.$.fb.style.display = "block";
        this.o.onError?.({ code, message: msg });
        this._emit("error", { code, message: msg });
      }
    }
    _frame(s) {
      if (!this.runner) return;
      if (this.o.tracker === "mouse") this._drawSim(s);
      const T = this.T;
      const v = this.runner.update(s.t ?? performance.now(), s);
      const g = GESTURES[v.gesture];
      if (v.phase === "neutral") {
        this.$.ico.textContent = "\u{1F642}";
        this._setIns(v.faceMissing ? T.noFace : T.neutral);
        this.$.bar.style.width = "0%";
      } else if (v.phase === "step") {
        this.$.ico.textContent = g.icon;
        this.$.cnt.textContent = T.step(v.step + 1, v.total);
        this._setIns(v.faceMissing ? T.noFace : v.armed ? g[this.o.lang] || g.en : T.release, v.armed && !v.faceMissing);
        this.$.bar.style.width = `${Math.round((v.armed ? v.progress : 0) * 100)}%`;
        [...this.$.dots.children].forEach((d, i) => d.classList.toggle("on", i < v.step));
      } else if (v.phase === "done") {
        this._finish();
      } else if (v.phase === "failed") {
        this._stopTracking();
        this._state("err", T.timeout, "", true);
        this.o.onError?.({ code: "timeout", message: T.timeout });
        this._emit("error", { code: "timeout" });
      }
    }
    /** Simulation: a face that follows the gestures, so the demo can be followed without a camera. */
    _drawSim(s) {
      const fc = this.root.querySelector(".fc");
      const hd = this.root.querySelector(".hd");
      if (!fc) return;
      if (!s.face) {
        fc.textContent = "\xB7";
        hd.textContent = "";
        return;
      }
      const b = s.blend;
      fc.textContent = b.blinkL > 0.5 && b.blinkR > 0.5 ? "\u{1F60C}" : b.blinkL > 0.5 || b.blinkR > 0.5 ? "\u{1F609}" : b.jawOpen > 0.4 ? "\u{1F62E}" : b.smile > 0.4 ? "\u{1F601}" : b.browUp > 0.4 ? "\u{1F928}" : "\u{1F642}";
      const n = this.runner?.neutral || { nose: { x: 0.5, y: 0.5 }, scale: 0.15 };
      const dx = (s.nose.x - n.nose.x) / n.scale;
      const dy = (s.nose.y - n.nose.y) / n.scale;
      fc.style.transform = `translate(${-dx * 90}px, ${dy * 90}px) rotateY(${-dx * 60}deg)`;
      const k = this.tracker?.keys;
      hd.textContent = !s.hand ? "" : k?.has("t") ? "\u{1F44D}" : k?.has("1") ? "\u261D\uFE0F" : k?.has("v") || k?.has("2") ? "\u270C\uFE0F" : "\u{1F590}\uFE0F";
    }
    _setIns(text, announce = true) {
      if (this.$.ins.textContent === text) return;
      this.$.ins.textContent = text;
      if (announce) this._announce(text);
    }
    _stopTracking() {
      this._busy = false;
      this._offFrame?.();
      this.tracker?.stop();
      this.runner = null;
    }
    _finish() {
      const trace = this.runner.trace;
      this._stopTracking();
      const payload = { v: 1, token: this.challenge.token, steps: this.challenge.steps, trace };
      this.response = b64url(JSON.stringify(payload));
      if (this.input) this.input.value = this.response;
      this._state("ok", this.T.done, this.T.doneSub);
      this.o.onSuccess?.(this.response);
      this._emit("success", { response: this.response });
      clearTimeout(this._expiry);
      if (this.o.expireMs) {
        this._expiry = setTimeout(() => {
          this.reset();
          this._announce(this.T.expired);
          this.o.onExpire?.();
          this._emit("expire");
        }, this.o.expireMs);
      }
    }
    /** The answer to send to your server, or null. */
    getResponse() {
      return this.response;
    }
    /** Back to the start button (e.g. after the server refused the answer). */
    reset(showStart = true) {
      clearTimeout(this._expiry);
      this._stopTracking();
      this.response = null;
      if (this.input) this.input.value = "";
      this.$.fb.style.display = "none";
      if (showStart) this._show("start");
    }
    destroy() {
      this.reset();
      this.tracker?.destroy();
      if (this._onSubmit) this.form.removeEventListener("submit", this._onSubmit, true);
      this.root.innerHTML = "";
    }
  };
  HeadTrackCaptcha.modes = {};
  function render(container, options = {}) {
    const Kind = options.mode && HeadTrackCaptcha.modes[options.mode] || HeadTrackCaptcha;
    return new Kind(container, options);
  }
  var parseList = (v) => v ? v.split(",").map((x) => x.trim()).filter(Boolean) : void 0;
  function autoRender(root = document) {
    return [...root.querySelectorAll(".headtrack-captcha")].filter((el) => !el._headtrackCaptcha).map((el) => {
      const d = el.dataset;
      const fn = (name) => name && typeof window[name] === "function" ? window[name] : void 0;
      const opts = {
        challengeUrl: d.challengeUrl,
        gestures: parseList(d.gestures),
        steps: d.steps ? Number(d.steps) : void 0,
        lang: d.lang,
        theme: d.theme,
        tracker: d.tracker,
        name: d.name,
        fallbackUrl: d.fallbackUrl,
        mode: d.mode,
        campaign: d.campaign,
        onSuccess: fn(d.callback),
        onError: fn(d.errorCallback),
        onExpire: fn(d.expiredCallback)
      };
      for (const k of Object.keys(opts)) if (opts[k] === void 0) delete opts[k];
      el._headtrackCaptcha = render(el, opts);
      return el._headtrackCaptcha;
    });
  }

  // src/captcha/product.js
  var PRODUCT_ASPECT = 0.75;
  var zoneDist = (p, z) => Math.hypot(p.x - z.x, (p.y - z.y) * PRODUCT_ASPECT);
  function randomLayout(rand = Math.random) {
    const okLeft = rand() < 0.5;
    const y = () => 0.32 + rand() * 0.3;
    return {
      start: { x: 0.5, y: 0.47 + rand() * 0.08 },
      ok: { x: okLeft ? 0.17 : 0.83, y: y(), r: 0.12 },
      visit: { x: okLeft ? 0.83 : 0.17, y: y(), r: 0.12 }
    };
  }
  var r3 = (v) => Math.round(v * 1e3) / 1e3;
  var ProductRunner = class {
    /**
     * @param {{start, ok, visit}} layout
     * @param {object} [o]
     * @param {number} [o.holdMs=700]   time on a target to drop the card there
     * @param {number} [o.gainX=1.1]    card movement per head turn (in eye distances)
     * @param {number} [o.gainY=1.0]
     * @param {number} [o.smooth=0.35]  0..1, higher = follows the head faster
     */
    constructor(layout, { holdMs = 700, gainX = 1.1, gainY = 1, smooth = 0.35, timeoutMs = 6e4, neutralFrames = 10 } = {}) {
      this.layout = layout;
      Object.assign(this, { holdMs, gainX, gainY, smooth, timeoutMs, neutralFrames });
      this.t0 = null;
      this.visited = 0;
      this.restart();
    }
    /** Back to the start point (e.g. after the brand panel): the head is measured again. */
    restart() {
      this.phase = "neutral";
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
      if (this.phase === "neutral") {
        if (s.face && s.nose) {
          this._samples.push({ x: s.nose.x, y: s.nose.y, scale: s.scale });
          if (this._samples.length >= this.neutralFrames) {
            const med = (k) => this._samples.map((p) => p[k]).sort((a, b) => a - b)[this._samples.length >> 1];
            this.neutral = { x: med("x"), y: med("y"), scale: med("scale") || 0.15 };
            this.phase = "drag";
            this._dragStart = t;
            this.path.push([Math.round(t - this.t0), r3(this.pos.x), r3(this.pos.y)]);
          }
        }
        return this.view(faceMissing);
      }
      if (this.phase !== "drag") return this.view(faceMissing);
      if (t - this._dragStart > this.timeoutMs) {
        this.phase = "failed";
        return this.view(faceMissing);
      }
      if (s.face && s.nose) {
        const n = this.neutral;
        const dx = (s.nose.x - n.x) / n.scale;
        const dy = (s.nose.y - n.y) / n.scale;
        const L2 = this.layout;
        const tx = Math.min(0.94, Math.max(0.06, L2.start.x - dx * this.gainX));
        const ty = Math.min(0.9, Math.max(0.1, L2.start.y + dy * this.gainY));
        let mx = (tx - this.pos.x) * this.smooth, my = (ty - this.pos.y) * this.smooth;
        const dt = Math.min(0.1, Math.max(1e-3, (t - (this._lastT ?? t - 33)) / 1e3));
        const d = Math.hypot(mx, my * PRODUCT_ASPECT), max = 2.4 * dt;
        if (d > max) {
          mx *= max / d;
          my *= max / d;
        }
        this.pos = { x: this.pos.x + mx, y: this.pos.y + my };
      }
      this._lastT = t;
      if (this.path.length < 3e3) this.path.push([Math.round(t - this.t0), r3(this.pos.x), r3(this.pos.y)]);
      const L = this.layout;
      const zone = zoneDist(this.pos, L.ok) < L.ok.r ? "ok" : zoneDist(this.pos, L.visit) < L.visit.r ? "visit" : null;
      if (zone !== this.zone) {
        this.zone = zone;
        this._zoneSince = zone ? t : null;
      }
      if (zone && t - this._zoneSince >= this.holdMs) {
        this.phase = zone;
        if (zone === "visit") this.visited++;
        if (zone === "ok") {
          this.answer = {
            path: thin(this.path, 160),
            in: Math.round(this._zoneSince - this.t0),
            ok: Math.round(t - this.t0),
            visited: this.visited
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
        progress: this.phase === "ok" || this.phase === "visit" ? 1 : this.zone && this._zoneSince !== null ? Math.min(1, (this._lastT - this._zoneSince) / this.holdMs) : 0,
        faceMissing
      };
    }
  };
  function thin(path, n) {
    if (path.length <= n) return path.slice();
    const out = [];
    for (let k = 0; k < n; k++) out.push(path[Math.round(k * (path.length - 1) / (n - 1))]);
    return out;
  }

  // src/captcha/product-widget.js
  var TEXT2 = {
    fr: {
      start: "Je suis humain : v\xE9rifier",
      startSub: "Glissez un produit avec la t\xEAte, environ 5 secondes",
      sponsored: "Sponsoris\xE9",
      camera: "Autorisez la cam\xE9ra\u2026",
      loading: "Chargement de la d\xE9tection\u2026",
      neutral: "Regardez l'\xE9cran, t\xEAte droite",
      noFace: "Placez votre visage devant la cam\xE9ra",
      drag: "Tournez la t\xEAte : glissez le produit sur \u2713",
      holdOk: "Gardez la position\u2026",
      holdVisit: (b) => `Gardez la position : fiche ${b}`,
      ok: "Je suis humain",
      visit: (b) => `D\xE9couvrir ${b}`,
      start0: "D\xE9part",
      go: (b) => `Voir sur le site de ${b} \u2197`,
      back: "\u2190 Revenir et valider",
      panelNote: "Le lien s'ouvre dans un nouvel onglet. Votre formulaire reste ici.",
      done: "V\xE9rifi\xE9",
      doneSub: (b) => `Merci ! Produit pr\xE9sent\xE9 par ${b}.`,
      timeout: "Temps \xE9coul\xE9."
    },
    en: {
      start: "I'm human: verify",
      startSub: "Slide a product with your head, about 5 seconds",
      sponsored: "Sponsored",
      camera: "Allow the camera\u2026",
      loading: "Loading detection\u2026",
      neutral: "Look at the screen, head straight",
      noFace: "Put your face in front of the camera",
      drag: "Turn your head: slide the product onto \u2713",
      holdOk: "Hold it there\u2026",
      holdVisit: (b) => `Hold it there: ${b} product page`,
      ok: "I'm human",
      visit: (b) => `Discover ${b}`,
      start0: "Start",
      go: (b) => `See it on ${b}'s website \u2197`,
      back: "\u2190 Go back and verify",
      panelNote: "The link opens in a new tab. Your form stays here.",
      done: "Verified",
      doneSub: (b) => `Thank you! Product presented by ${b}.`,
      timeout: "Time is up."
    }
  };
  var PCSS = `
:host { max-width: 440px; }
.start .spon { margin-left: auto; align-self: flex-start; font-size: 11px; color: var(--muted); border: 1px solid var(--line); border-radius: 99px; padding: 1px 7px; }
.pstage { background: radial-gradient(circle at 50% 45%, #ffffff, #eef0f6); overflow: hidden; touch-action: none; }
.dark .pstage { background: radial-gradient(circle at 50% 45%, #23232c, #121217); }
.adtop { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: 8px; padding: 7px 10px; font-size: 11.5px; color: var(--muted); z-index: 4; }
.adtop b { color: var(--ink); }
.adtop .cnt { position: static; margin-left: auto; background: none; color: var(--muted); padding: 0; font-weight: 600; }
.trail { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
.trail polyline { fill: none; stroke: var(--brand); stroke-width: .5; stroke-dasharray: 1.2 1.2; opacity: .55; vector-effect: non-scaling-stroke; }
.trail polyline { stroke-width: 2.5px; }
.pt0 { position: absolute; transform: translate(-50%, -50%); width: 14px; height: 14px; border-radius: 50%; border: 2px dashed var(--muted); z-index: 1; }
.pt0 span { display: none; position: absolute; top: 15px; left: 50%; transform: translateX(-50%); font-size: 10.5px; color: var(--muted); white-space: nowrap; }
.zone { position: absolute; transform: translate(-50%, -50%); width: 24%; aspect-ratio: 1; border-radius: 50%; display: grid; place-items: center; z-index: 2; }
.zone .ring { position: absolute; inset: 0; border-radius: 50%; border: 2.5px dashed var(--zc); background: color-mix(in srgb, var(--zc) 9%, transparent); }
.zone .prog { position: absolute; inset: -6px; border-radius: 50%; background: conic-gradient(var(--zc) calc(var(--p, 0) * 1turn), transparent 0); -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px)); mask: radial-gradient(farthest-side, transparent calc(100% - 6px), #000 calc(100% - 5px)); }
.zone .zi { font-size: 30px; font-weight: 800; color: var(--zc); line-height: 1; }
.zone .zl { position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: 12px; font-weight: 700; color: var(--zc); background: var(--bg); padding: 1px 8px; border-radius: 99px; box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.zone.ok { --zc: var(--ok); }
.zone.visit { --zc: var(--brand); }
.zone.hot .ring { border-style: solid; background: color-mix(in srgb, var(--zc) 18%, transparent); }
.zone.hot .zl { visibility: hidden; }
.pcard { position: absolute; transform: translate(-50%, -32px); display: flex; flex-direction: column; align-items: center; gap: 5px; width: 36%; z-index: 3; pointer-events: none; }
.pcard .pic { width: 64px; height: 64px; border-radius: 50%; background: #fff; box-shadow: 0 4px 14px rgba(0,0,0,.18), 0 0 0 3px var(--brand); display: grid; place-items: center; overflow: hidden; }
.pcard .pic img { width: 86%; height: 86%; object-fit: contain; }
.pcard .lab { background: var(--bg); border-radius: 9px; padding: 4px 9px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,.14); max-width: 100%; }
.pcard b { display: block; font-size: 12.5px; line-height: 1.25; color: var(--ink); }
.pcard small { display: block; font-size: 11px; color: var(--muted); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cam { position: absolute; left: 50%; top: 30px; transform: translateX(-50%); width: 19%; aspect-ratio: 4 / 3; border-radius: 9px; overflow: hidden; background: #000; z-index: 2; box-shadow: 0 2px 8px rgba(0,0,0,.25); }
.cam video { width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); display: block; }
.cam .simf { position: absolute; inset: 0; display: grid; place-items: center; font-size: 30px; background: radial-gradient(circle at 50% 40%, #2b2f45, #0c0c10); }
.cam .simf span { display: inline-block; }
.pstage .ov { padding: 8px 12px; background: rgba(17,17,21,.84); z-index: 4; }
.pstage .ins { font-size: 14.5px; font-weight: 650; }
.panel { display: none; padding: 14px; }
.panel .ph { display: flex; gap: 12px; align-items: center; }
.panel .ph .pic { flex: none; width: 76px; height: 76px; border-radius: 14px; background: #fff; border: 1px solid var(--line); display: grid; place-items: center; overflow: hidden; }
.panel .ph .pic img { width: 86%; height: 86%; object-fit: contain; }
.panel small { color: var(--muted); font-size: 12px; }
.panel .ph b { display: block; font-size: 16px; line-height: 1.25; }
.panel .price { font-weight: 800; color: var(--brand); }
.panel .tag { margin: 10px 0 4px; font-weight: 600; }
.panel ul { margin: 0 0 12px; padding-left: 18px; color: var(--muted); font-size: 14px; }
.panel .pa { display: flex; flex-wrap: wrap; gap: 8px; }
.panel .go { flex: 1 1 auto; text-align: center; padding: 10px 12px; border-radius: 9px; background: var(--brand); color: #fff; font-weight: 700; text-decoration: none; }
.panel .back { flex: 1 1 auto; padding: 10px 12px; border-radius: 9px; border: 1px solid var(--line); background: var(--soft); color: var(--ink); font: inherit; font-weight: 600; cursor: pointer; }
.panel .note { margin: 8px 0 0; font-size: 12px; color: var(--muted); }
`;
  var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var ProductCaptcha = class extends HeadTrackCaptcha {
    _build() {
      super._build();
      this.P = TEXT2[this.o.lang] || TEXT2.en;
      const P = this.P;
      const sim = this.o.tracker === "mouse";
      this.root.querySelector("style").textContent = CAPTCHA_CSS + PCSS;
      const start = this.root.querySelector(".start");
      start.innerHTML = `<span class="tick" aria-hidden="true"></span><span><b>${P.start}</b><small>${P.startSub}</small></span><span class="spon">${P.sponsored}</span>`;
      const stage = this.root.querySelector(".stage");
      stage.className = "stage pstage";
      stage.innerHTML = `
      <div class="adtop"><span>${P.sponsored} \xB7 <b class="brand"></b></span><span class="cnt"></span></div>
      <svg class="trail" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true"><polyline points=""/></svg>
      <div class="pt0" aria-hidden="true"><span>${P.start0}</span></div>
      <div class="zone ok" aria-hidden="true"><div class="ring"></div><div class="prog"></div><span class="zi">\u2713</span><span class="zl">${P.ok}</span></div>
      <div class="zone visit" aria-hidden="true"><div class="ring"></div><div class="prog"></div><span class="zi">\u2197</span><span class="zl"></span></div>
      <div class="cam" aria-hidden="true">${sim ? '<div class="simf"><span>\u{1F642}</span></div>' : "<video muted playsinline></video>"}</div>
      <div class="pcard"><div class="pic"></div><div class="lab"><b class="ptitle"></b><small class="ptag"></small></div></div>
      <div class="ov"><div class="ins"></div></div>`;
      const panel = document.createElement("div");
      panel.className = "panel";
      panel.innerHTML = `<div class="ph"><div class="pic"></div><div><small class="pbrand"></small><b class="ptitle"></b><span class="price"></span></div></div>
      <p class="tag"></p><ul></ul>
      <div class="pa"><a class="go" target="_blank" rel="noopener sponsored"></a><button type="button" class="back">${P.back}</button></div>
      <p class="note">${P.panelNote}</p>`;
      stage.after(panel);
      const $ = (s, r = this.root) => r.querySelector(s);
      Object.assign(this.$, {
        stage,
        video: $("video"),
        ins: $(".ins"),
        cnt: $(".cnt"),
        brand: $(".brand"),
        trail: $("polyline"),
        pt0: $(".pt0"),
        zok: $(".zone.ok"),
        zvisit: $(".zone.visit"),
        card: $(".pcard"),
        cam: $(".cam"),
        panel,
        bar: { style: {} },
        dots: { innerHTML: "", children: [] },
        ico: { textContent: "" }
      });
      $(".back", panel).onclick = () => this._back();
      $(".go", panel).onclick = () => {
        const detail = { product: this.product, url: this.challenge?.visitUrl };
        this.o.onVisitClick?.(detail);
        this._emit("visit-click", detail);
      };
    }
    _show(part) {
      super._show(part);
      this.$.panel.style.display = part === "panel" ? "block" : "none";
    }
    async _challenge() {
      if (!this.o.challengeUrl) {
        const p = this.o.product;
        if (!p) throw Object.assign(new Error("ProductCaptcha: a challengeUrl or a product is required"), { code: "server" });
        return { token: null, kind: "product", layout: randomLayout(), holdMs: 700, product: p, visitUrl: p.url };
      }
      const url = new URL(this.o.challengeUrl, location.href);
      url.searchParams.set("mode", "product");
      url.searchParams.set("lang", this.o.lang);
      if (this.o.campaign) url.searchParams.set("campaign", this.o.campaign);
      const res = await fetch(url, { credentials: "same-origin" });
      if (!res.ok) throw Object.assign(new Error(`challenge ${res.status}`), { code: "server" });
      const data = await res.json();
      if (data.kind !== "product" || !data.layout || !data.product) throw Object.assign(new Error("bad challenge"), { code: "server" });
      return data;
    }
    _place(el, p) {
      el.style.left = `${p.x * 100}%`;
      el.style.top = `${p.y * 100}%`;
    }
    _fillProduct() {
      const p = this.product, P = this.P, $ = this.$;
      this.root.querySelector(".box").style.setProperty("--brand", p.color || "#4f6bff");
      const pic = p.image ? `<img src="${esc(p.image)}" alt="">` : '<span style="font-size:30px">\u{1F6CD}\uFE0F</span>';
      $.brand.textContent = p.brand || "";
      this.root.querySelectorAll(".pic").forEach((el) => el.innerHTML = pic);
      this.root.querySelectorAll(".ptitle").forEach((el) => el.textContent = p.title);
      this.root.querySelector(".ptag").textContent = p.tagline || "";
      this.$.zvisit.querySelector(".zl").textContent = P.visit(p.brand || "");
      const panel = $.panel;
      panel.querySelector(".pbrand").textContent = `${p.brand || ""} \xB7 ${P.sponsored}`;
      panel.querySelector(".price").textContent = p.price || "";
      panel.querySelector(".tag").textContent = p.tagline || "";
      panel.querySelector("ul").innerHTML = (p.details || []).map((d) => `<li>${esc(d)}</li>`).join("");
      const go = panel.querySelector(".go");
      go.textContent = P.go(p.brand || "");
      if (this.challenge.visitUrl) go.href = this.challenge.visitUrl;
      go.style.display = this.challenge.visitUrl ? "" : "none";
      const L = this.challenge.layout;
      this._place($.zok, L.ok);
      this._place($.zvisit, L.visit);
      this._place($.pt0, L.start);
    }
    async start() {
      if (this._busy) return;
      this._busy = true;
      this.reset(false);
      const P = this.P;
      try {
        this._show("stage");
        this.$.ins.textContent = P.camera;
        this.challenge = await this._challenge();
        this.product = this.challenge.product;
        this._fillProduct();
        if (!this.tracker) {
          this.tracker = this.o.tracker === "mouse" ? new CaptchaMouse() : new CaptchaWebcam({ hands: false, ...this.o.assets || {} });
          this.tracker.on("status", ({ state }) => {
            if (state === "loading") this.$.ins.textContent = P.loading;
          });
        }
        this.runner = new ProductRunner(this.challenge.layout, { holdMs: this.challenge.holdMs || 700 });
        this._render(this.runner.view());
        this._offFrame?.();
        const onFrame = (s) => this._frame(s);
        this.tracker.on("frame", onFrame);
        this._offFrame = () => this.tracker.off?.("frame", onFrame);
        this._emit("impression", { product: this.product });
        this.o.onImpression?.({ product: this.product });
        await this.tracker.start(this.$.video);
      } catch (err) {
        this._busy = false;
        this.tracker?.stop();
        const T = this.T;
        const code = err.code || "error";
        const msg = code === "denied" ? T.denied : code === "no-camera" ? T.noCamera : code === "server" ? T.serverError : String(err.message || err);
        this._state("err", msg, "", code !== "denied" && code !== "no-camera");
        if (code === "denied" || code === "no-camera") this.$.fb.style.display = "block";
        this.o.onError?.({ code, message: msg });
        this._emit("error", { code, message: msg });
      }
    }
    _frame(s) {
      const r = this.runner;
      if (!r || r.phase === "visit") return;
      if (this.o.tracker === "mouse") this._drawSim(s);
      const v = r.update(s.t ?? performance.now(), s);
      this._render(v);
      if (v.phase === "ok") this._finish();
      else if (v.phase === "visit") this._openPanel();
      else if (v.phase === "failed") {
        this._stopTracking();
        this._state("err", this.P.timeout, "", true);
        this.o.onError?.({ code: "timeout", message: this.P.timeout });
        this._emit("error", { code: "timeout" });
      }
    }
    _render(v) {
      const $ = this.$, P = this.P;
      this._place($.card, v.pos);
      $.trail.setAttribute("points", this.runner.path.slice(-90).map((p) => `${p[1] * 100},${p[2] * 75}`).join(" "));
      for (const [el, z] of [[$.zok, "ok"], [$.zvisit, "visit"]]) {
        el.classList.toggle("hot", v.zone === z);
        el.style.setProperty("--p", v.zone === z ? v.progress : 0);
      }
      const text = v.phase === "neutral" ? v.faceMissing ? P.noFace : P.neutral : v.faceMissing ? P.noFace : v.zone === "ok" ? P.holdOk : v.zone === "visit" ? P.holdVisit(this.product.brand || "") : P.drag;
      this._setIns(text, v.zone !== "ok");
    }
    _drawSim(s) {
      const f = this.root.querySelector(".simf span");
      if (!f) return;
      f.textContent = s.face ? "\u{1F642}" : "\xB7";
      const n = this.runner?.neutral;
      if (!s.face || !n) return;
      const dx = (s.nose.x - n.x) / n.scale, dy = (s.nose.y - n.y) / n.scale;
      f.style.transform = `translate(${-dx * 22}px, ${dy * 22}px) rotateY(${-dx * 60}deg)`;
    }
    _openPanel() {
      this._show("panel");
      const detail = { product: this.product, url: this.challenge.visitUrl };
      this._announce(`${this.product.brand}: ${this.product.title}. ${this.product.tagline || ""}`);
      this.o.onVisit?.(detail);
      this._emit("visit", detail);
      this.$.panel.querySelector(".go").focus({ preventScroll: true });
    }
    /** From the product sheet back to the stage: the card returns to its start point. */
    _back() {
      if (!this.runner) return this.start();
      this.runner.restart();
      this._show("stage");
      this._render(this.runner.view());
    }
    _finish() {
      const a = this.runner.answer;
      this._stopTracking();
      const payload = { v: 1, kind: "product", token: this.challenge.token, campaign: this.product.id, ...a };
      this.response = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      if (this.input) this.input.value = this.response;
      this._state("ok", this.P.done, this.P.doneSub(this.product.brand || ""));
      this.o.onSuccess?.(this.response);
      this._emit("success", { response: this.response, product: this.product, visited: a.visited });
      clearTimeout(this._expiry);
      if (this.o.expireMs) {
        this._expiry = setTimeout(() => {
          this.reset();
          this._announce(this.T.expired);
          this.o.onExpire?.();
          this._emit("expire");
        }, this.o.expireMs);
      }
    }
  };
  HeadTrackCaptcha.modes.product = ProductCaptcha;

  // src/captcha/browser.js
  var api = { render, autoRender, HeadTrackCaptcha, ProductCaptcha, GESTURES, CATEGORIES, pickGestures, expandGestures, version: "1.1.0" };
  if (typeof document !== "undefined") {
    const go = () => autoRender();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
    else go();
  }
  var browser_default = api;
  return __toCommonJS(browser_exports);
})();
HeadTrackCaptcha = HeadTrackCaptcha.default;
