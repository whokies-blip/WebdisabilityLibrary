import { HeadTrackCaptcha, CAPTCHA_CSS } from './widget.js';
import { ProductRunner, randomLayout } from './product.js';
import { CaptchaWebcam, CaptchaMouse } from './trackers.js';

const TEXT = {
  fr: {
    start: 'Je suis humain : vérifier',
    startSub: 'Glissez un produit avec la tête, environ 5 secondes',
    sponsored: 'Sponsorisé',
    camera: 'Autorisez la caméra…',
    loading: 'Chargement de la détection…',
    neutral: 'Regardez l\'écran, tête droite',
    noFace: 'Placez votre visage devant la caméra',
    drag: 'Tournez la tête : glissez le produit sur ✓',
    holdOk: 'Gardez la position…',
    holdVisit: (b) => `Gardez la position : fiche ${b}`,
    ok: 'Je suis humain',
    visit: (b) => `Découvrir ${b}`,
    start0: 'Départ',
    go: (b) => `Voir sur le site de ${b} ↗`,
    back: '← Revenir et valider',
    panelNote: 'Le lien s\'ouvre dans un nouvel onglet. Votre formulaire reste ici.',
    done: 'Vérifié',
    doneSub: (b) => `Merci ! Produit présenté par ${b}.`,
    timeout: 'Temps écoulé.',
  },
  en: {
    start: "I'm human: verify",
    startSub: 'Slide a product with your head, about 5 seconds',
    sponsored: 'Sponsored',
    camera: 'Allow the camera…',
    loading: 'Loading detection…',
    neutral: 'Look at the screen, head straight',
    noFace: 'Put your face in front of the camera',
    drag: 'Turn your head: slide the product onto ✓',
    holdOk: 'Hold it there…',
    holdVisit: (b) => `Hold it there: ${b} product page`,
    ok: "I'm human",
    visit: (b) => `Discover ${b}`,
    start0: 'Start',
    go: (b) => `See it on ${b}'s website ↗`,
    back: '← Go back and verify',
    panelNote: 'The link opens in a new tab. Your form stays here.',
    done: 'Verified',
    doneSub: (b) => `Thank you! Product presented by ${b}.`,
    timeout: 'Time is up.',
  },
};

const PCSS = `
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

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Product CAPTCHA ("sponsored" mode): the person slides a product card with their head from the
 * start point onto ✓ to pass, or onto the brand target to see the product sheet and a link to
 * the brand's site. See docs/captcha.md.
 *
 * Extra options (on top of HeadTrackCaptcha's):
 *  mode: 'product'
 *  challengeUrl   GET route returning a product challenge (?mode=product&lang=…[&campaign=…])
 *  campaign       ask the server for this campaign id
 *  product        client-only mode (tests): { id, brand, title, tagline, image, price, details, color, url }
 *  onVisit({ product, url })   the person opened the product sheet (path B)
 *  onVisitClick({ product, url }) they clicked through to the brand's site
 */
export class ProductCaptcha extends HeadTrackCaptcha {
  _build() {
    super._build();
    this.P = TEXT[this.o.lang] || TEXT.en;
    const P = this.P;
    const sim = this.o.tracker === 'mouse';
    this.root.querySelector('style').textContent = CAPTCHA_CSS + PCSS;
    const start = this.root.querySelector('.start');
    start.innerHTML = `<span class="tick" aria-hidden="true"></span><span><b>${P.start}</b><small>${P.startSub}</small></span><span class="spon">${P.sponsored}</span>`;
    const stage = this.root.querySelector('.stage');
    stage.className = 'stage pstage';
    stage.innerHTML = `
      <div class="adtop"><span>${P.sponsored} · <b class="brand"></b></span><span class="cnt"></span></div>
      <svg class="trail" viewBox="0 0 100 75" preserveAspectRatio="none" aria-hidden="true"><polyline points=""/></svg>
      <div class="pt0" aria-hidden="true"><span>${P.start0}</span></div>
      <div class="zone ok" aria-hidden="true"><div class="ring"></div><div class="prog"></div><span class="zi">✓</span><span class="zl">${P.ok}</span></div>
      <div class="zone visit" aria-hidden="true"><div class="ring"></div><div class="prog"></div><span class="zi">↗</span><span class="zl"></span></div>
      <div class="cam" aria-hidden="true">${sim ? '<div class="simf"><span>🙂</span></div>' : '<video muted playsinline></video>'}</div>
      <div class="pcard"><div class="pic"></div><div class="lab"><b class="ptitle"></b><small class="ptag"></small></div></div>
      <div class="ov"><div class="ins"></div></div>`;
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.innerHTML = `<div class="ph"><div class="pic"></div><div><small class="pbrand"></small><b class="ptitle"></b><span class="price"></span></div></div>
      <p class="tag"></p><ul></ul>
      <div class="pa"><a class="go" target="_blank" rel="noopener sponsored"></a><button type="button" class="back">${P.back}</button></div>
      <p class="note">${P.panelNote}</p>`;
    stage.after(panel);
    const $ = (s, r = this.root) => r.querySelector(s);
    Object.assign(this.$, {
      stage, video: $('video'), ins: $('.ins'), cnt: $('.cnt'), brand: $('.brand'), trail: $('polyline'), pt0: $('.pt0'),
      zok: $('.zone.ok'), zvisit: $('.zone.visit'), card: $('.pcard'), cam: $('.cam'), panel,
      bar: { style: {} }, dots: { innerHTML: '', children: [] }, ico: { textContent: '' },
    });
    $('.back', panel).onclick = () => this._back();
    $('.go', panel).onclick = () => {
      const detail = { product: this.product, url: this.challenge?.visitUrl };
      this.o.onVisitClick?.(detail);
      this._emit('visit-click', detail);
    };
  }

  _show(part) {
    super._show(part);
    this.$.panel.style.display = part === 'panel' ? 'block' : 'none';
  }

  async _challenge() {
    if (!this.o.challengeUrl) {
      const p = this.o.product;
      if (!p) throw Object.assign(new Error('ProductCaptcha: a challengeUrl or a product is required'), { code: 'server' });
      return { token: null, kind: 'product', layout: randomLayout(), holdMs: 700, product: p, visitUrl: p.url };
    }
    const url = new URL(this.o.challengeUrl, location.href);
    url.searchParams.set('mode', 'product');
    url.searchParams.set('lang', this.o.lang);
    if (this.o.campaign) url.searchParams.set('campaign', this.o.campaign);
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw Object.assign(new Error(`challenge ${res.status}`), { code: 'server' });
    const data = await res.json();
    if (data.kind !== 'product' || !data.layout || !data.product) throw Object.assign(new Error('bad challenge'), { code: 'server' });
    return data;
  }

  _place(el, p) {
    el.style.left = `${p.x * 100}%`;
    el.style.top = `${p.y * 100}%`;
  }

  _fillProduct() {
    const p = this.product, P = this.P, $ = this.$;
    this.root.querySelector('.box').style.setProperty('--brand', p.color || '#4f6bff');
    const pic = p.image ? `<img src="${esc(p.image)}" alt="">` : '<span style="font-size:30px">🛍️</span>';
    $.brand.textContent = p.brand || '';
    this.root.querySelectorAll('.pic').forEach((el) => (el.innerHTML = pic));
    this.root.querySelectorAll('.ptitle').forEach((el) => (el.textContent = p.title));
    this.root.querySelector('.ptag').textContent = p.tagline || '';
    this.$.zvisit.querySelector('.zl').textContent = P.visit(p.brand || '');
    const panel = $.panel;
    panel.querySelector('.pbrand').textContent = `${p.brand || ''} · ${P.sponsored}`;
    panel.querySelector('.price').textContent = p.price || '';
    panel.querySelector('.tag').textContent = p.tagline || '';
    panel.querySelector('ul').innerHTML = (p.details || []).map((d) => `<li>${esc(d)}</li>`).join('');
    const go = panel.querySelector('.go');
    go.textContent = P.go(p.brand || '');
    if (this.challenge.visitUrl) go.href = this.challenge.visitUrl;
    go.style.display = this.challenge.visitUrl ? '' : 'none';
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
      this._show('stage');
      this.$.ins.textContent = P.camera;
      this.challenge = await this._challenge();
      this.product = this.challenge.product;
      this._fillProduct();
      if (!this.tracker) {
        this.tracker = this.o.tracker === 'mouse' ? new CaptchaMouse() : new CaptchaWebcam({ hands: false, ...(this.o.assets || {}) });
        this.tracker.on('status', ({ state }) => {
          if (state === 'loading') this.$.ins.textContent = P.loading;
        });
      }
      this.runner = new ProductRunner(this.challenge.layout, { holdMs: this.challenge.holdMs || 700 });
      this._render(this.runner.view());
      this._offFrame?.();
      const onFrame = (s) => this._frame(s);
      this.tracker.on('frame', onFrame);
      this._offFrame = () => this.tracker.off?.('frame', onFrame);
      this._emit('impression', { product: this.product });
      this.o.onImpression?.({ product: this.product });
      await this.tracker.start(this.$.video);
    } catch (err) {
      this._busy = false;
      this.tracker?.stop();
      const T = this.T;
      const code = err.code || 'error';
      const msg = code === 'denied' ? T.denied : code === 'no-camera' ? T.noCamera : code === 'server' ? T.serverError : String(err.message || err);
      this._state('err', msg, '', code !== 'denied' && code !== 'no-camera');
      if (code === 'denied' || code === 'no-camera') this.$.fb.style.display = 'block';
      this.o.onError?.({ code, message: msg });
      this._emit('error', { code, message: msg });
    }
  }

  _frame(s) {
    const r = this.runner;
    if (!r || r.phase === 'visit') return;
    if (this.o.tracker === 'mouse') this._drawSim(s);
    const v = r.update(s.t ?? performance.now(), s);
    this._render(v);
    if (v.phase === 'ok') this._finish();
    else if (v.phase === 'visit') this._openPanel();
    else if (v.phase === 'failed') {
      this._stopTracking();
      this._state('err', this.P.timeout, '', true);
      this.o.onError?.({ code: 'timeout', message: this.P.timeout });
      this._emit('error', { code: 'timeout' });
    }
  }

  _render(v) {
    const $ = this.$, P = this.P;
    this._place($.card, v.pos);
    $.trail.setAttribute('points', this.runner.path.slice(-90).map((p) => `${p[1] * 100},${p[2] * 75}`).join(' '));
    for (const [el, z] of [[$.zok, 'ok'], [$.zvisit, 'visit']]) {
      el.classList.toggle('hot', v.zone === z);
      el.style.setProperty('--p', v.zone === z ? v.progress : 0);
    }
    const text = v.phase === 'neutral' ? (v.faceMissing ? P.noFace : P.neutral)
      : v.faceMissing ? P.noFace
        : v.zone === 'ok' ? P.holdOk
          : v.zone === 'visit' ? P.holdVisit(this.product.brand || '')
            : P.drag;
    this._setIns(text, v.zone !== 'ok');
  }

  _drawSim(s) {
    const f = this.root.querySelector('.simf span');
    if (!f) return;
    f.textContent = s.face ? '🙂' : '·';
    const n = this.runner?.neutral;
    if (!s.face || !n) return;
    const dx = (s.nose.x - n.x) / n.scale, dy = (s.nose.y - n.y) / n.scale;
    f.style.transform = `translate(${-dx * 22}px, ${dy * 22}px) rotateY(${-dx * 60}deg)`;
  }

  _openPanel() {
    this._show('panel');
    const detail = { product: this.product, url: this.challenge.visitUrl };
    this._announce(`${this.product.brand}: ${this.product.title}. ${this.product.tagline || ''}`);
    this.o.onVisit?.(detail);
    this._emit('visit', detail);
    this.$.panel.querySelector('.go').focus({ preventScroll: true });
  }

  /** From the product sheet back to the stage: the card returns to its start point. */
  _back() {
    if (!this.runner) return this.start();
    this.runner.restart();
    this._show('stage');
    this._render(this.runner.view());
  }

  _finish() {
    const a = this.runner.answer;
    this._stopTracking();
    const payload = { v: 1, kind: 'product', token: this.challenge.token, campaign: this.product.id, ...a };
    this.response = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (this.input) this.input.value = this.response;
    this._state('ok', this.P.done, this.P.doneSub(this.product.brand || ''));
    this.o.onSuccess?.(this.response);
    this._emit('success', { response: this.response, product: this.product, visited: a.visited });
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
}

HeadTrackCaptcha.modes.product = ProductCaptcha;
