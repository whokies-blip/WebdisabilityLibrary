import { Emitter } from './core/emitter.js';
import { PointFilter, smoothingToParams } from './core/filters.js';
import { GazeModel } from './core/model.js';
import { TargetFinder, isEditable } from './core/targets.js';
import { headCenterFrom, headToScreen, RAW_INDEX, RAW_KEYS } from './core/features.js';
import { WinkDetector } from './core/wink.js';
import { PoseReader } from './core/pose.js';
import { WebcamTracker } from './trackers/webcam.js';
import { MouseTracker } from './trackers/mouse.js';
import { CSS } from './ui/styles.js';
import { getStrings } from './ui/i18n.js';
import { GazeKeyboard } from './ui/keyboard.js';
import { OptionPicker } from './ui/picker.js';
import { Calibration, CancelledError } from './ui/calibration.js';
import { CameraPreview } from './ui/preview.js';

export const DEFAULTS = {
  /** 'webcam' | 'mouse' (simulated gaze for testing) | a custom tracker object */
  tracker: 'webcam',
  /**
   * 'head': move the head to move the pointer (no calibration, very steady);
   * 'eyes': eye tracking (needs calibration, for people who cannot move their head).
   */
  inputMode: 'head',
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
  dwellTime: 1000,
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
  winkMs: 1000,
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
  toolbarPosition: 'right',
  /** Scroll when looking at the top / bottom edge of the screen. */
  edgeScroll: false,
  scrollSpeed: 900,
  /** Open the gaze keyboard when a text field is selected. */
  keyboard: true,
  keyboardLayout: 'qwerty',
  /** Big buttons shown above the address keyboard (toolbar 🌐): one wink opens the site. */
  quickSites: [
    { name: 'Google', url: 'https://www.google.com/', icon: '🔍' },
    { name: 'YouTube', url: 'https://www.youtube.com/', icon: '▶️' },
    { name: 'Facebook', url: 'https://www.facebook.com/', icon: '👥' },
    { name: 'Wikipédia', url: 'https://www.wikipedia.org/', icon: '📖' },
    { name: 'Gmail', url: 'https://mail.google.com/', icon: '✉️' },
    { name: 'Amazon', url: 'https://www.amazon.com/', icon: '🛒' },
    { name: 'Instagram', url: 'https://www.instagram.com/', icon: '📷' },
    { name: 'WhatsApp', url: 'https://web.whatsapp.com/', icon: '💬' },
    { name: 'Netflix', url: 'https://www.netflix.com/', icon: '🎬' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/', icon: '💼' },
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
  storageKey: 'gazeaccess',
  /** Keyboard shortcuts for helpers: Alt+Shift+G (start/stop), C (calibrate), P (pause). */
  hotkeys: true,
  lang: typeof navigator !== 'undefined' ? navigator.language : 'en',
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
  mouseHandArea: null,
};

const RING_C = 2 * Math.PI * 26;
const SETTINGS_KEYS = [
  'inputMode', 'dwellClick', 'dwellTime', 'uiDwellTime', 'keyboardDwellTime', 'smoothing', 'blinkClick',
  'keyboardLayout', 'edgeScroll', 'snapRadius', 'showCursor', 'toolbarPosition',
  'headSensitivity', 'headInvertX', 'headInvertY', 'winkClicks', 'winkMs', 'winkSwapEyes',
];

export class GazeAccess extends Emitter {
  constructor(options = {}) {
    super();
    this.options = { ...DEFAULTS, ...options };
    // Personal settings saved by the user win over the site's defaults.
    if (this.options.persist) Object.assign(this.options, this._load()?.settings || {});
    this.strings = getStrings(this.options.lang, this.options.strings);
    this.state = 'idle';
    this.model = new GazeModel({ mode: 'eyes' });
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
    return this.state === 'running' || this.state === 'paused';
  }

  get isCalibrated() {
    return this.model.isTrained;
  }

  /** Start the camera and eye control. Calibrates first if needed. */
  async start() {
    if (this.state !== 'idle') return;
    this._build();
    this._setState('starting');
    this.tracker = this._makeTracker();
    this._offStatus = this.tracker.on('status', (s) => this._onTrackerStatus(s));
    this._offFrame = this.tracker.on('frame', (f) => this._onFrame(f));
    try {
      await this.tracker.start();
    } catch (err) {
      this._teardownTracker();
      this._setState('idle');
      this.emit('error', err);
      throw err;
    }
    this._hideToast();
    this._syncPreview();
    this.calibration = new Calibration({
      container: this.root,
      strings: this.strings,
      tracker: this.tracker,
      model: this.model,
      predict: (raw) => this._predictPx(raw),
    });
    const noFace = this.options.trackFace === false;
    const needsCalibration = !noFace && !this.model.isTrained && this.tracker.kind !== 'mouse' && this.options.inputMode !== 'head';
    this._setState('running');
    if (this.options.inputMode === 'head' && !noFace) {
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
    if (this.state === 'idle') return;
    this.calibration?.destroy();
    this.calibration = null;
    this.keyboard?.hide();
    this.picker?.hide();
    this._teardownTracker();
    this._resetDwell();
    this._centering = null;
    this._headCenter = null;
    this.centerEl?.classList.remove('on');
    this._session(false);
    this._setState('idle');
  }

  pause() {
    if (this.state !== 'running') return;
    this._resetDwell();
    this._setState('paused');
    this._toast(this.strings.paused, 2500);
  }

  resume() {
    if (this.state !== 'paused') return;
    this._setState('running');
    this._hideToast();
  }

  togglePause() {
    this.state === 'paused' ? this.resume() : this.pause();
  }

  /**
   * Run calibration.
   * @param {{mode?: 'auto'|'assisted'|'follow', points?: 5|9|13, inputMode?: 'eyes'|'head'}} [opts]
   */
  async calibrate(opts = {}) {
    if (!this.calibration) throw new Error('Call start() before calibrate()');
    if (this.calibration.isOpen) return;
    const prev = this.state === 'paused' ? 'paused' : 'running';
    this._resetDwell();
    this.keyboard?.hide();
    this.picker?.hide();
    this._setState('calibrating');
    try {
      const stats = await this.calibration.run({ points: this.options.calibrationPoints, ...opts });
      this.options.inputMode = stats.inputMode;
      this.filter.reset();
      this._save();
      this.emit('calibrated', stats);
      this._setState('running');
      if (stats.inputMode === 'head') this.recenter();
      this.emit('options', this.options);
      return stats;
    } catch (err) {
      this._setState(this.tracker ? prev : 'idle');
      throw err;
    }
  }

  /**
   * Head mode: measure the neutral head position. The person looks at the centre of the
   * screen for about a second. Called automatically on start; use it again if the person
   * has moved in their chair.
   */
  recenter() {
    if (!this.isRunning || this.tracker?.kind === 'mouse') return; // simulated gaze needs no centre
    this._resetDwell();
    this._centering = { raws: [], until: performance.now() + 1500 };
    this.centerEl?.classList.add('on');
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
    if ('smoothing' in patch) this.filter.set(smoothingToParams(this.options.smoothing));
    if ('snapRadius' in patch && this.finder) this.finder.snapRadius = this.options.snapRadius;
    if ('keyboardLayout' in patch) this.keyboard?.setLayout(this.options.keyboardLayout);
    if ('toolbarPosition' in patch && this.toolbarEl) this.toolbarEl.className = `toolbar ${this.options.toolbarPosition}`;
    if ('toolbar' in patch || 'showCursor' in patch) this._render();
    if ('cameraPreview' in patch) {
      this.preview?.destroy();
      this.preview = null;
      this._syncPreview();
    }
    this._save();
    if ('inputMode' in patch) {
      this._render();
      if (this.isRunning) {
        if (patch.inputMode === 'head') this.recenter();
        else if (!this.model.isTrained && this.tracker?.kind !== 'mouse') this.calibrate().catch(() => {});
      }
    }
    this.emit('options', this.options);
  }

  destroy() {
    this.stop();
    removeEventListener('keydown', this._onHotkey);
    this.finder?.destroy();
    this.host?.remove();
    this._built = false;
  }

  // =========================================================== construction
  _makeTracker() {
    const t = this.options.tracker;
    if (t && typeof t === 'object') return t;
    const hands = this.options.hands === true ? 2 : +this.options.hands || 0;
    if (t === 'mouse') return new MouseTracker({ jitter: this.options.mouseJitter, hands, handArea: this.options.mouseHandArea });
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
    const bottom = String(this.options.cameraPreview).startsWith('top') ? 0 : this.options.launcher ? 64 : 0;
    this.preview = new CameraPreview({
      container: this.root,
      stream: this.tracker.stream,
      position: this.options.cameraPreview,
      bottomOffset: bottom,
      strings: this.strings,
      handsOnly: this.options.trackFace === false,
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
    if (typeof document === 'undefined') return;
    const init = () => {
      this._build();
      if (this.options.hotkeys) {
        this._onHotkey = (e) => {
          if (!e.altKey || !e.shiftKey) return;
          const k = e.key.toLowerCase();
          if (k === 'g') this.isRunning || this.state === 'calibrating' ? this.stop() : this.start().catch(() => {});
          else if (k === 'c' && this.calibration) {
            this.options.inputMode === 'head' ? this.recenter() : this.calibrate().catch(() => {});
          }
          else if (k === 'p') this.togglePause();
          else return;
          e.preventDefault();
        };
        addEventListener('keydown', this._onHotkey);
      }
    };
    if (document.body) init();
    else addEventListener('DOMContentLoaded', init, { once: true });
  }

  _build() {
    if (this._built) return;
    this._built = true;
    const s = this.strings;
    this.host = document.createElement('div');
    this.host.setAttribute('data-gaze-ignore', '');
    this.host.setAttribute('data-gazeaccess', '');
    this.host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
    const shadow = this.host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS;
    this.root = document.createElement('div');
    this.root.className = 'root';
    shadow.append(style, this.root);
    document.body.append(this.host);

    const el = (tag, cls, html) => {
      const e = document.createElement(tag);
      e.className = cls;
      if (html) e.innerHTML = html;
      this.root.append(e);
      return e;
    };
    this.hlEl = el('div', 'hl');
    this.cursorEl = el('div', 'cursor');
    this.ringEl = el(
      'div',
      'ring',
      `<svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="26"/><circle class="bar" cx="32" cy="32" r="26" stroke-dasharray="${RING_C}" stroke-dashoffset="${RING_C}"/></svg>`,
    );
    this.ringBar = this.ringEl.querySelector('.bar');
    this.centerEl = el('div', 'center-mark');
    this.toastEl = el('div', 'toast');
    this.toastEl.setAttribute('role', 'status');
    this.toastEl.setAttribute('aria-live', 'polite');

    // Toolbar
    this.toolbarEl = el('div', `toolbar ${this.options.toolbarPosition}`);
    this.toolbarEl.setAttribute('role', 'toolbar');
    this.toolbarEl.setAttribute('aria-label', 'GazeAccess');
    const tb = (id, icon, label, fn, hold) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tb';
      b.dataset.gaTarget = '';
      b.dataset.action = id;
      b.innerHTML = `<span class="ic" aria-hidden="true">${icon}</span><span class="lb"></span>`;
      b.querySelector('.lb').textContent = label;
      b.setAttribute('aria-label', label);
      if (hold) {
        b._gaHold = hold; // continuous action while looked at
        b.addEventListener('click', () => hold(0.35)); // mouse fallback: a short step
      } else {
        b.addEventListener('click', fn);
      }
      this.toolbarEl.append(b);
      return b;
    };
    this.pauseBtn = tb('pause', '⏸', s.pause, () => this.togglePause());
    tb('up', '▲', s.scrollUp, null, (dt) => this._scroll(-this.options.scrollSpeed * dt));
    tb('down', '▼', s.scrollDown, null, (dt) => this._scroll(this.options.scrollSpeed * dt));
    tb('back', '↩', s.back, () => history.back());
    tb('url', '🌐', s.address, () => this.openAddressBar());
    this.calBtn = tb('calibrate', '◎', s.calibrate, () =>
      this.options.inputMode === 'head' ? this.recenter() : this.calibrate().catch(() => {}),
    );

    this.keyboard = new GazeKeyboard(this.root, s, { layout: this.options.keyboardLayout });
    this.picker = new OptionPicker(this.root, s);

    if (this.options.launcher) {
      this.launcherEl = el('button', 'launcher');
      this.launcherEl.type = 'button';
      this.launcherEl.addEventListener('click', () => {
        if (this.state === 'idle') this.start().catch(() => {});
        else this.stop();
      });
    }

    // A click on a text field (by a helper's mouse, a switch, a touch…) also opens the keyboard.
    document.addEventListener(
      'click',
      (e) => {
        if (!this.isRunning || !this.options.keyboard || !e.isTrusted) return;
        const el = e.target;
        if (isEditable(el) && !(this.keyboard.isOpen && this.keyboard.target === el)) this.keyboard.show(el);
      },
      true,
    );

    this.finder = new TargetFinder({
      host: this.host,
      snapRadius: this.options.snapRadius,
      uiTargets: () => this._uiTargets(),
      // While the keyboard is open only its keys respond: the page scrolls under the pointer
      // when it opens, and nothing on the page must be clicked by accident while typing.
      uiExclusive: () => !!(this.calibration?.isOpen || this.picker.isOpen || this.keyboard.isOpen),
    });
    this._render();
  }

  _uiTargets() {
    if (this.calibration?.isOpen) return this.calibration.uiTargets();
    if (this.picker.isOpen) return [...this.picker.el.querySelectorAll('[data-ga-target]')];
    const list = [];
    if (this.keyboard.isOpen) list.push(...this.keyboard.el.querySelectorAll('[data-ga-target]'));
    else if (this.options.toolbar) list.push(...this.toolbarEl.querySelectorAll('[data-ga-target]'));
    return list;
  }

  // ================================================================== state
  _setState(state) {
    const prev = this.state;
    this.state = state;
    this._render();
    if (prev !== state) this.emit('state', { state, previous: prev });
  }

  _render() {
    if (!this._built) return;
    const s = this.strings;
    const active = this.state === 'running' || this.state === 'paused';
    this.toolbarEl.style.display = active && this.options.toolbar ? '' : 'none';
    if (this.launcherEl) {
      this.launcherEl.innerHTML = '<span aria-hidden="true">👁</span><span></span>';
      this.launcherEl.lastChild.textContent = this.state === 'idle' ? s.launcher : s.launcherStop;
      this.launcherEl.style.display = this.state === 'calibrating' ? 'none' : '';
    }
    const paused = this.state === 'paused';
    this.pauseBtn.classList.toggle('active', paused);
    this.pauseBtn.querySelector('.ic').textContent = paused ? '▶' : '⏸';
    this.pauseBtn.querySelector('.lb').textContent = paused ? s.resume : s.pause;
    this.pauseBtn.setAttribute('aria-label', paused ? s.resume : s.pause);
    this.cursorEl.classList.toggle('paused', paused);
    const head = this.options.inputMode === 'head';
    this.calBtn.querySelector('.ic').textContent = head ? '✛' : '◎';
    this.calBtn.querySelector('.lb').textContent = head ? s.center : s.calibrate;
    this.calBtn.setAttribute('aria-label', head ? s.center : s.calibrate);
    if (!active && !this.calibration?.gazeEnabled) {
      this.cursorEl.classList.remove('on');
      this._resetDwell();
    }
  }

  _onTrackerStatus({ state, message }) {
    if (state === 'loading') this._toast(this.strings.loading);
    else if (state === 'camera') this._toast(this.strings.camera);
    else if (state === 'error') this._toast(message, 8000);
    this.emit('tracker', { state, message });
  }

  _toast(text, ms) {
    if (!this.toastEl) return;
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    clearTimeout(this._toastTimer);
    if (ms) this._toastTimer = setTimeout(() => this._hideToast(), ms);
  }

  _hideToast() {
    this.toastEl?.classList.remove('on');
  }

  // ============================================================ gaze pipeline
  _predictPx(raw) {
    const p = this.model.predict(raw);
    return p ? { x: p.fx * innerWidth, y: p.fy * innerHeight } : null;
  }

  _onFrame(f) {
    const t = f.t;
    this.preview?.update(f, this.state === 'calibrating');
    // Raw face data for custom gestures and apps: head rotation, position, eye openness…
    if (this._handlers.get('face')?.size) {
      const head = f.raw ? Object.fromEntries(RAW_KEYS.map((k, i) => [k, f.raw[i]])) : null;
      // Head angles in degrees, from the person's point of view (see core/pose.js).
      const v = this.tracker?.video;
      const pose = head
        ? this._pose.read(head, f.landmarks, v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3, this.tracker?.kind === 'mouse')
        : null;
      this.emit('face', {
        t, face: !!f.face, faceCount: f.faceCount ?? (f.face ? 1 : 0), head, pose, blink: f.blink || null,
        blendshapes: f.blendshapes || null,
      });
    }
    // Hands (option `hands`): fingers, gesture and landmarks of each hand found.
    if (f.hands && this._handlers.get('hand')?.size) this.emit('hand', { t, hands: f.hands });
    if (this.options.trackFace === false) return; // hands only: no pointer
    const dt = this._lastFrameT ? Math.min((t - this._lastFrameT) / 1000, 0.1) : 0;
    this._lastFrameT = t;
    const calibrating = this.state === 'calibrating';
    const gazeOn = this.state === 'running' || this.state === 'paused' || (calibrating && this.calibration?.gazeEnabled);
    if (!gazeOn) {
      this.cursorEl.classList.remove('on');
      return;
    }

    // Face lost: hide the cursor and stop any dwell so nothing is clicked by accident.
    if (!f.face) {
      this._faceLostSince ??= t;
      if (t - this._faceLostSince > 700) {
        this.cursorEl.classList.remove('on');
        this._resetDwell();
        if (!calibrating) this._toast(this.strings.faceLost);
      }
      return;
    }
    if (this._faceLostSince !== null) {
      this._faceLostSince = null;
      if (this.toastEl.textContent === this.strings.faceLost) this._hideToast();
    }

    // Wink (one eye closed): click where the pointer is. The pointer is frozen meanwhile.
    if (this._winkStep(f, t)) return;

    // Blinks: the gaze is meaningless while the eyes are closed, so freeze.
    const closed = Math.min(f.blink.left, f.blink.right) > 0.55;
    if (closed) {
      this._closedSince ??= t;
      return;
    }
    if (this._closedSince !== null) {
      const d = t - this._closedSince;
      this._closedSince = null;
      if (this.options.blinkClick && d >= this.options.blinkMinMs && d <= this.options.blinkMaxMs && this._dwell?.el) {
        this._activate(this._dwell.el, this._dwell.ui, t);
      }
      this.filter.reset(); // re-converge quickly after the eyes open
    }

    let rawPoint = f.direct;
    if (!rawPoint && this.options.inputMode === 'head' && !calibrating) {
      if (this._centering) {
        // Measuring the neutral position: no pointer movement meanwhile.
        this._centering.raws.push(f.raw);
        if (t < this._centering.until || this._centering.raws.length < 10) return;
        this._headCenter = headCenterFrom(this._centering.raws.slice(-20));
        this._centering = null;
        this.centerEl.classList.remove('on');
        this._hideToast();
        this.filter.reset();
        this.emit('recentered', this._headCenter);
      }
      if (!this._headCenter) {
        this.recenter();
        return;
      }
      const o = this.options;
      const h = headToScreen(f.raw, this._headCenter, {
        sensitivity: o.headSensitivity,
        invertX: o.headInvertX,
        invertY: o.headInvertY,
      });
      rawPoint = { x: h.fx * innerWidth, y: h.fy * innerHeight };
    }
    rawPoint ||= this._predictPx(f.raw);
    if (!rawPoint) return;
    const p = this.filter.filter(rawPoint, t);
    p.x = Math.min(Math.max(p.x, 0), innerWidth - 1);
    p.y = Math.min(Math.max(p.y, 0), innerHeight - 1);
    this.gaze = p;
    const hist = (this._gazeHist ||= []);
    hist.push({ t, x: p.x, y: p.y });
    while (hist.length > 2 && t - hist[0].t > 600) hist.shift();
    this.emit('gaze', { x: p.x, y: p.y, raw: rawPoint, t });

    if (this.options.showCursor) {
      this.cursorEl.classList.add('on');
      this.cursorEl.style.transform = `translate(${p.x}px, ${p.y}px)`;
    } else {
      this.cursorEl.classList.remove('on');
    }

    this._updateDwell(p, t, dt);

    if (this.options.edgeScroll && this.state === 'running' && !this._dwell?.ui && !this.keyboard.isOpen) {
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
    const w = (this._wink ||= new WinkDetector()).update(L, R, t, o.winkMs);
    let eye = w.eye;
    if (eye && o.winkSwapEyes) eye = eye === 'left' ? 'right' : 'left';
    if (w.aborted) this._resetDwell(); // aborted: dwell restarts from zero
    if (w.started) this._winkStarted(t);
    if (!eye) {
      if (this._winkRing) this.ringEl.classList.remove('on', 'wink', 'wink-right');
      this._winkRing = false;
      return false;
    }
    const progress = w.progress;
    if (this.gaze && progress < 1) {
      this.ringEl.classList.add('on', eye === 'left' ? 'wink' : 'wink-right');
      this._winkRing = true;
      this.ringEl.style.transform = `translate(${this.gaze.x}px, ${this.gaze.y}px)`;
      this.ringBar.setAttribute('stroke-dashoffset', String(RING_C * (1 - progress)));
    }
    if (w.fire) {
      this.ringEl.classList.remove('on', 'wink', 'wink-right');
      this._winkRing = false;
      if (eye === 'left') this._winkClick(t);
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
    const before = hist.find((h) => h.t >= t - 250) || hist[hist.length - 1];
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
      const i = (this._urlInput = document.createElement('input'));
      i.type = 'url';
      i.className = 'url-input';
      i.placeholder = this.strings.addressHint;
      i.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        const url = toUrl(i.value);
        if (url) location.href = url;
      });
      this.root.append(i);
    }
    if (!this._sitesRow) {
      const row = (this._sitesRow = document.createElement('div'));
      row.className = 'row sites-row';
      for (const site of this.options.quickSites || []) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'key site';
        b.dataset.gaTarget = '';
        b.dataset.site = site.name;
        b.innerHTML = '<span class="ic" aria-hidden="true"></span><span class="nm"></span>';
        b.querySelector('.ic').textContent = site.icon || '🌐';
        b.querySelector('.nm').textContent = site.name;
        b.addEventListener('click', () => (location.href = site.url));
        row.append(b);
      }
      this.keyboard.el.insertBefore(row, this.keyboard.urlRow);
    }
    this._urlInput.value = '';
    this.keyboard.show(this._urlInput);
    this.keyboard.el.classList.toggle('addr', this._sitesRow.childElementCount > 0);
    this._resetDwell();
  }

  /** Left click at the pointer: on the selected element (snapping), else on whatever is there. */
  _winkClick(t) {
    if (!this.gaze) return;
    const { x, y } = this.gaze;
    let hit = this._dwell?.el ? { el: this._dwell.el, ui: this._dwell.ui } : this.finder.find(x, y);
    if (hit && this.state === 'paused' && hit.el !== this.pauseBtn) hit = null;
    if (hit) {
      this._activate(hit.el, hit.ui, t);
    } else if (this.state === 'running') {
      const el = document.elementFromPoint(x, y);
      if (el && el !== this.host) this._synthClick(el);
    }
    this.emit('wink', { x, y, eye: 'left', element: hit?.el || null });
  }

  /**
   * Right click at the pointer: sends the same events as a real right button
   * (pointerdown/mousedown/up with button 2, then "contextmenu"), so sites with their own
   * right-click menu react. Browsers do not let a page open their built-in context menu.
   */
  _rightClick() {
    if (!this.gaze || this.state !== 'running') return;
    const { x, y } = this.gaze;
    const el = document.elementFromPoint(x, y);
    if (!el || el === this.host) return;
    this.hlEl.classList.add('fire');
    setTimeout(() => this.hlEl.classList.remove('fire'), 250);
    const init = {
      bubbles: true, cancelable: true, composed: true, view: window,
      clientX: x, clientY: y, screenX: x, screenY: y, button: 2, buttons: 2, pointerType: 'mouse', isPrimary: true,
    };
    const P = window.PointerEvent || MouseEvent;
    el.dispatchEvent(new P('pointerdown', init));
    el.dispatchEvent(new MouseEvent('mousedown', init));
    el.dispatchEvent(new P('pointerup', { ...init, buttons: 0 }));
    el.dispatchEvent(new MouseEvent('mouseup', { ...init, buttons: 0 }));
    el.dispatchEvent(new MouseEvent('contextmenu', { ...init, buttons: 0 }));
    this.emit('rightclick', { x, y, element: el });
    this.emit('wink', { x, y, eye: 'right', element: el });
  }

  _dwellTimeFor(el, ui) {
    const custom = Number(el.dataset?.gazeDwell);
    if (custom > 0) return custom;
    if (ui) return el.classList.contains('key') ? this.options.keyboardDwellTime : this.options.uiDwellTime;
    return this.options.dwellTime;
  }

  _updateDwell(p, t, dt) {
    let hit = this.finder.find(p.x, p.y);
    // While paused, only the Resume button responds.
    if (hit && this.state === 'paused' && hit.el !== this.pauseBtn) hit = null;
    if (hit && !hit.ui) this._lastPageEl = hit.el;

    const d = this._dwell;
    if (!hit || hit.el !== d?.el) {
      // Tolerate short excursions caused by tracker noise before switching target.
      if (d && t - (d.lostAt ??= t) < 220) {
        this._renderDwell(d, t);
        return;
      }
      if (d?.el?.classList) d.el.classList.remove('gaze');
      this._dwell = hit ? { el: hit.el, ui: hit.ui, start: Math.max(t, this._cooldownUntil), lostAt: null, fired: false } : null;
      if (hit?.el?.classList && hit.ui) hit.el.classList.add('gaze');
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
      this.hlEl.classList.remove('on', 'fire');
      this.ringEl.classList.remove('on');
      return;
    }
    const r = d.el.getBoundingClientRect();
    const pad = 4;
    Object.assign(this.hlEl.style, {
      transform: `translate(${r.left - pad}px, ${r.top - pad}px)`,
      width: `${r.width + pad * 2}px`,
      height: `${r.height + pad * 2}px`,
    });
    this.hlEl.classList.add('on');
    const total = this._dwellTimeFor(d.el, d.ui);
    const progress = d.el._gaHold || d.fired || !this.options.dwellClick ? 0 : Math.min(Math.max((t - d.start) / total, 0), 1);
    if (progress > 0 && this.gaze) {
      this.ringEl.classList.add('on');
      this.ringEl.style.transform = `translate(${this.gaze.x}px, ${this.gaze.y}px)`;
      this.ringBar.setAttribute('stroke-dashoffset', String(RING_C * (1 - progress)));
    } else {
      this.ringEl.classList.remove('on');
    }
  }

  _resetDwell() {
    if (this._dwell?.el?.classList) this._dwell.el.classList.remove('gaze');
    this._dwell = null;
    this._renderDwell(null);
  }

  _activate(el, ui, t) {
    const d = this._dwell;
    this._cooldownUntil = t + this.options.cooldown;
    if (d && d.el === el) {
      if (ui && el.dataset.repeat !== undefined) d.start = t + this.options.cooldown; // keys can repeat
      else d.fired = true; // must look away before clicking the same thing again
    }
    this.hlEl.classList.add('fire');
    setTimeout(() => this.hlEl.classList.remove('fire'), 250);

    if (ui) {
      el.click();
      this.emit('click', { element: el, ui: true });
      return;
    }
    this.emit('click', { element: el, ui: false });
    // A label stands for its control: open the keyboard / picker for text fields and lists.
    if (el.tagName === 'LABEL' && el.control && (el.control.tagName === 'SELECT' || isEditable(el.control))) {
      el = el.control;
    }
    if (el.tagName === 'SELECT') {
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
    const init = {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX: r.left + r.width / 2,
      clientY: r.top + r.height / 2,
      button: 0,
      pointerType: 'mouse',
      isPrimary: true,
    };
    const P = window.PointerEvent || MouseEvent;
    el.dispatchEvent(new P('pointerdown', init));
    el.dispatchEvent(new MouseEvent('mousedown', init));
    if (typeof el.focus === 'function') el.focus({ preventScroll: true });
    el.dispatchEvent(new P('pointerup', init));
    el.dispatchEvent(new MouseEvent('mouseup', init));
    // SVG and MathML elements have no click() method.
    if (typeof el.click === 'function') el.click();
    else el.dispatchEvent(new MouseEvent('click', init));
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
      return JSON.parse(localStorage.getItem(this.options.storageKey) || 'null');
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
        JSON.stringify({ settings, model: this.model.samples.length ? this.model.toJSON() : null, savedAt: Date.now() }),
      );
    } catch (err) {
      console.warn('[GazeAccess] could not save calibration', err);
    }
  }

  _session(active) {
    try {
      const k = `${this.options.storageKey}:active`;
      if (active) sessionStorage.setItem(k, '1');
      else sessionStorage.removeItem(k);
    } catch {
      /* storage unavailable */
    }
  }

  /** Was eye control active on the previous page of this tab? */
  wasActive() {
    try {
      return sessionStorage.getItem(`${this.options.storageKey}:active`) === '1';
    } catch {
      return false;
    }
  }
}

/** Text typed in the address bar → URL to open (null if empty). */
export function toUrl(text) {
  const v = (text || '').trim();
  if (!v) return null;
  if (/^https?:\/\/\S+$/i.test(v)) return v;
  if (!/\s/.test(v) && /^[^/]+\.[a-z]{2,}(?::\d+)?(\/.*)?$/i.test(v)) return 'https://' + v;
  if (/^localhost(:\d+)?(\/.*)?$/i.test(v)) return 'http://' + v;
  return 'https://www.google.com/search?q=' + encodeURIComponent(v);
}
