import { GESTURES, pickGestures, expandGestures } from './gestures.js';
import { ChallengeRunner } from './runner.js';
import { CaptchaWebcam, CaptchaMouse } from './trackers.js';

const TEXT = {
  fr: {
    title: 'Vérification par mouvements',
    start: 'Je suis humain : vérifier',
    startSub: 'Quelques gestes devant la caméra, environ 10 secondes',
    camera: 'Autorisez la caméra…',
    loading: 'Chargement de la détection…',
    neutral: 'Regardez la caméra, visage détendu',
    noFace: 'Placez votre visage dans le cadre',
    release: 'Revenez en position neutre',
    step: (i, n) => `Geste ${i} sur ${n}`,
    done: 'Vérifié',
    doneSub: 'Merci, vous pouvez continuer.',
    timeout: 'Temps écoulé pour ce geste.',
    retry: 'Réessayer',
    denied: "L'accès à la caméra a été refusé.",
    noCamera: 'Aucune caméra disponible.',
    serverError: 'Impossible d\'obtenir un défi. Réessayez.',
    expired: 'La vérification a expiré.',
    privacy: 'Aucune image envoyée',
    fallback: 'Pas de caméra ?',
    fallbackMsg: 'Utilisez l\'autre méthode de vérification proposée par le site.',
    required: 'Faites d\'abord la vérification par mouvements.',
    by: 'HeadTrack.js',
  },
  en: {
    title: 'Movement check',
    start: "I'm human: verify",
    startSub: 'A few gestures in front of the camera, about 10 seconds',
    camera: 'Allow the camera…',
    loading: 'Loading detection…',
    neutral: 'Look at the camera, relaxed face',
    noFace: 'Put your face in the frame',
    release: 'Go back to a neutral position',
    step: (i, n) => `Gesture ${i} of ${n}`,
    done: 'Verified',
    doneSub: 'Thank you, you can carry on.',
    timeout: 'Time is up for this gesture.',
    retry: 'Try again',
    denied: 'Camera access was denied.',
    noCamera: 'No camera available.',
    serverError: 'Could not get a challenge. Please try again.',
    expired: 'The check has expired.',
    privacy: 'No image is sent',
    fallback: 'No camera?',
    fallbackMsg: 'Use the other check offered by the site.',
    required: 'Please complete the movement check first.',
    by: 'HeadTrack.js',
  },
};

export const CAPTCHA_CSS = `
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

const b64url = (str) => btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/**
 * A movement CAPTCHA. See docs/captcha.md.
 *
 * Options:
 *  challengeUrl   GET endpoint returning { token, steps } (server mode, recommended)
 *  gestures       categories and/or gesture ids: ['head', 'face', 'hands'] (default all three)
 *  steps          number of gestures in client mode (default 3; the server decides otherwise)
 *  holdMs         how long each gesture must be held (default 600)
 *  lang           'fr' | 'en' (default: the page language)
 *  theme          'light' | 'dark' (default light)
 *  tracker        'webcam' (default) or 'mouse' (simulation for tests)
 *  name           name of the hidden form field (default 'headtrack-captcha-response')
 *  blockSubmit    stop the enclosing form from submitting until verified (default true)
 *  expireMs       time after success before the answer expires (default 120000)
 *  fallbackUrl    link for people who can't use a camera (otherwise a message is shown)
 *  onSuccess(response), onError({code, message}), onExpire(), onFallback()
 */
export class HeadTrackCaptcha {
  constructor(container, options = {}) {
    this.el = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.el) throw new Error('HeadTrackCaptcha: container not found');
    const docLang = (document.documentElement.lang || navigator.language || 'en').slice(0, 2);
    this.o = {
      gestures: ['head', 'face', 'hands'], steps: 3, holdMs: 600, tracker: 'webcam',
      name: 'headtrack-captcha-response', blockSubmit: true, expireMs: 120000, theme: 'light',
      lang: TEXT[docLang] ? docLang : 'en', ...options,
    };
    this.T = TEXT[this.o.lang] || TEXT.en;
    this.response = null;
    this._build();
    this._bindForm();
  }

  _build() {
    const T = this.T;
    this.root = this.el.shadowRoot || this.el.attachShadow({ mode: 'open' });
    this.root.innerHTML = `<style>${CAPTCHA_CSS}</style>
      <div class="box ${this.o.theme === 'dark' ? 'dark' : ''}" part="box">
        <button class="start" type="button"><span class="tick" aria-hidden="true"></span><span><b>${T.start}</b><small>${T.startSub}</small></span></button>
        <div class="stage">
          ${this.o.tracker === 'mouse' ? '<div class="sim" aria-hidden="true"><span class="fc">🙂</span><span class="hd"></span></div>' : '<video muted playsinline aria-hidden="true"></video>'}
          <div class="ico" aria-hidden="true"></div><div class="cnt"></div>
          <div class="ov"><div class="ins"></div><div class="bar"><i></i></div><div class="dots"></div></div>
        </div>
        <div class="state"><span class="big" aria-hidden="true"></span><span><b class="st"></b><br><span class="sub"></span></span><button type="button" class="again">${T.retry}</button></div>
        <div class="fb" role="note">${T.fallbackMsg}</div>
        <div class="foot"><span>🔒 ${T.privacy}</span><a href="#" class="fbl">${T.fallback}</a><a class="by" href="https://headtrackjs.vercel.app" target="_blank" rel="noopener">${T.by}</a></div>
        <div class="sr" aria-live="polite"></div>
      </div>`;
    const $ = (s) => this.root.querySelector(s);
    this.$ = { box: $('.box'), start: $('.start'), stage: $('.stage'), video: $('video'), ico: $('.ico'), cnt: $('.cnt'), ins: $('.ins'), bar: $('.bar i'), dots: $('.dots'), state: $('.state'), big: $('.big'), st: $('.st'), sub: $('.sub'), again: $('.again'), fb: $('.fb'), fbl: $('.fbl'), live: $('.sr') };
    this.$.start.onclick = () => this.start();
    this.$.again.onclick = () => this.start();
    this.$.fbl.onclick = (e) => {
      if (this.o.fallbackUrl) return; // follow the link
      e.preventDefault();
      if (this.o.onFallback) this.o.onFallback();
      else this.$.fb.style.display = 'block';
      this._emit('fallback');
    };
    if (this.o.fallbackUrl) this.$.fbl.href = this.o.fallbackUrl;
  }

  _bindForm() {
    this.form = this.el.closest('form');
    if (!this.form) return;
    this.input = this.form.querySelector(`input[name="${this.o.name}"]`) || Object.assign(document.createElement('input'), { type: 'hidden', name: this.o.name });
    if (!this.input.isConnected) this.el.after(this.input);
    this.input.value = '';
    if (this.o.blockSubmit) {
      this._onSubmit = (e) => {
        if (this.response) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this._announce(this.T.required);
        this.$.box.classList.remove('shake');
        void this.$.box.offsetWidth;
        this.$.box.classList.add('shake');
        this.$.start.focus();
      };
      this.form.addEventListener('submit', this._onSubmit, true);
    }
  }

  _emit(name, detail) {
    this.el.dispatchEvent(new CustomEvent(`headtrack-captcha:${name}`, { detail, bubbles: true }));
  }

  _announce(msg) {
    this.$.live.textContent = msg;
  }

  _show(part) {
    this.$.start.style.display = part === 'start' ? 'flex' : 'none';
    this.$.stage.style.display = part === 'stage' ? 'block' : 'none';
    this.$.state.style.display = part === 'state' ? 'flex' : 'none';
  }

  _state(kind, title, sub = '', retry = false) {
    this._show('state');
    this.$.state.className = `state ${kind}`;
    this.$.big.textContent = kind === 'ok' ? '✓' : '✕';
    this.$.st.textContent = title;
    this.$.sub.textContent = sub;
    this.$.again.style.display = retry ? '' : 'none';
    this._announce(`${title}. ${sub}`);
  }

  async _challenge() {
    if (!this.o.challengeUrl) {
      return { token: null, steps: pickGestures(this.o.steps, this.o.gestures) };
    }
    const url = new URL(this.o.challengeUrl, location.href);
    if (this.o.gestures) url.searchParams.set('gestures', expandGestures(this.o.gestures).join(','));
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw Object.assign(new Error(`challenge ${res.status}`), { code: 'server' });
    const data = await res.json();
    if (!data.token || !Array.isArray(data.steps)) throw Object.assign(new Error('bad challenge'), { code: 'server' });
    return data;
  }

  async start() {
    if (this._busy) return;
    this._busy = true;
    this.reset(false);
    const T = this.T;
    try {
      this._show('stage');
      this.$.ins.textContent = T.camera;
      this.$.ico.textContent = '📷';
      this.$.cnt.textContent = '';
      this.challenge = await this._challenge();
      const hands = this.challenge.steps.some((id) => GESTURES[id]?.cat === 'hands');
      if (this.tracker?.o && hands && !this.tracker.o.hands) {
        this.tracker.destroy(); // reload with the hand model
        this.tracker = null;
      }
      if (!this.tracker) {
        this.tracker = this.o.tracker === 'mouse' ? new CaptchaMouse() : new CaptchaWebcam({ hands, ...(this.o.assets || {}) });
        this.tracker.on('status', ({ state }) => {
          if (state === 'loading') this.$.ins.textContent = T.loading;
        });
      }
      this.runner = new ChallengeRunner(this.challenge.steps, { holdMs: this.o.holdMs });
      this.$.dots.innerHTML = this.challenge.steps.map(() => '<span></span>').join('');
      this._offFrame?.();
      const onFrame = (s) => this._frame(s);
      this.tracker.on('frame', onFrame);
      this._offFrame = () => this.tracker.off?.('frame', onFrame);
      await this.tracker.start(this.$.video);
    } catch (err) {
      this._busy = false;
      this.tracker?.stop();
      const code = err.code || 'error';
      const msg = code === 'denied' ? T.denied : code === 'no-camera' ? T.noCamera : code === 'server' ? T.serverError : String(err.message || err);
      this._state('err', msg, '', code !== 'denied' && code !== 'no-camera');
      if (code === 'denied' || code === 'no-camera') this.$.fb.style.display = 'block';
      this.o.onError?.({ code, message: msg });
      this._emit('error', { code, message: msg });
    }
  }

  _frame(s) {
    if (!this.runner) return;
    if (this.o.tracker === 'mouse') this._drawSim(s);
    const T = this.T;
    const v = this.runner.update(s.t ?? performance.now(), s);
    const g = GESTURES[v.gesture];
    if (v.phase === 'neutral') {
      this.$.ico.textContent = '🙂';
      this._setIns(v.faceMissing ? T.noFace : T.neutral);
      this.$.bar.style.width = '0%';
    } else if (v.phase === 'step') {
      this.$.ico.textContent = g.icon;
      this.$.cnt.textContent = T.step(v.step + 1, v.total);
      this._setIns(v.faceMissing ? T.noFace : v.armed ? g[this.o.lang] || g.en : T.release, v.armed && !v.faceMissing);
      this.$.bar.style.width = `${Math.round((v.armed ? v.progress : 0) * 100)}%`;
      [...this.$.dots.children].forEach((d, i) => d.classList.toggle('on', i < v.step));
    } else if (v.phase === 'done') {
      this._finish();
    } else if (v.phase === 'failed') {
      this._stopTracking();
      this._state('err', T.timeout, '', true);
      this.o.onError?.({ code: 'timeout', message: T.timeout });
      this._emit('error', { code: 'timeout' });
    }
  }

  /** Simulation: a face that follows the gestures, so the demo can be followed without a camera. */
  _drawSim(s) {
    const fc = this.root.querySelector('.fc');
    const hd = this.root.querySelector('.hd');
    if (!fc) return;
    if (!s.face) { fc.textContent = '·'; hd.textContent = ''; return; }
    const b = s.blend;
    fc.textContent = b.blinkL > 0.5 && b.blinkR > 0.5 ? '😌' : b.blinkL > 0.5 || b.blinkR > 0.5 ? '😉' : b.jawOpen > 0.4 ? '😮' : b.smile > 0.4 ? '😁' : b.browUp > 0.4 ? '🤨' : '🙂';
    const n = this.runner?.neutral || { nose: { x: 0.5, y: 0.5 }, scale: 0.15 };
    const dx = (s.nose.x - n.nose.x) / n.scale;
    const dy = (s.nose.y - n.nose.y) / n.scale;
    // The preview is a mirror: turning to your left moves the face to the left of the screen.
    fc.style.transform = `translate(${-dx * 90}px, ${dy * 90}px) rotateY(${-dx * 60}deg)`;
    const k = this.tracker?.keys;
    hd.textContent = !s.hand ? '' : k?.has('t') ? '👍' : k?.has('1') ? '☝️' : k?.has('v') || k?.has('2') ? '✌️' : '🖐️';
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
    this._state('ok', this.T.done, this.T.doneSub);
    this.o.onSuccess?.(this.response);
    this._emit('success', { response: this.response });
    clearTimeout(this._expiry);
    if (this.o.expireMs) {
      this._expiry = setTimeout(() => {
        this.reset();
        this._announce(this.T.expired);
        this.o.onExpire?.();
        this._emit('expire');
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
    if (this.input) this.input.value = '';
    this.$.fb.style.display = 'none';
    if (showStart) this._show('start');
  }

  destroy() {
    this.reset();
    this.tracker?.destroy();
    if (this._onSubmit) this.form.removeEventListener('submit', this._onSubmit, true);
    this.root.innerHTML = '';
  }
}

/** Other captcha kinds register here (e.g. modes.product, see product-widget.js). */
HeadTrackCaptcha.modes = {};

/** Create a captcha in `container` (element or CSS selector). options.mode: 'product' for the product captcha. */
export function render(container, options = {}) {
  const Kind = (options.mode && HeadTrackCaptcha.modes[options.mode]) || HeadTrackCaptcha;
  return new Kind(container, options);
}

const parseList = (v) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : undefined);

/**
 * Turn every `<div class="headtrack-captcha">` into a captcha. Options come from data attributes:
 * data-challenge-url, data-gestures, data-steps, data-lang, data-theme, data-tracker, data-name,
 * data-mode ("product" for the product captcha), data-campaign,
 * data-fallback-url, and data-callback / data-error-callback / data-expired-callback
 * (names of global functions, as with other captchas).
 */
export function autoRender(root = document) {
  return [...root.querySelectorAll('.headtrack-captcha')].filter((el) => !el._headtrackCaptcha).map((el) => {
    const d = el.dataset;
    const fn = (name) => (name && typeof window[name] === 'function' ? window[name] : undefined);
    const opts = {
      challengeUrl: d.challengeUrl,
      gestures: parseList(d.gestures),
      steps: d.steps ? Number(d.steps) : undefined,
      lang: d.lang, theme: d.theme, tracker: d.tracker, name: d.name, fallbackUrl: d.fallbackUrl,
      mode: d.mode, campaign: d.campaign,
      onSuccess: fn(d.callback), onError: fn(d.errorCallback), onExpire: fn(d.expiredCallback),
    };
    for (const k of Object.keys(opts)) if (opts[k] === undefined) delete opts[k];
    el._headtrackCaptcha = render(el, opts);
    return el._headtrackCaptcha;
  });
}
