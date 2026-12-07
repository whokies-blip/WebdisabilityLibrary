/**
 * Finds what the user is looking at. Webcam gaze is imprecise (typically
 * 1-3 cm on screen), so instead of hit-testing a single pixel we "snap" to the
 * nearest interactive element within a radius.
 */
export const INTERACTIVE_SELECTOR = [
  'a[href]', 'button', 'input:not([type=hidden])', 'select', 'textarea', 'summary', 'label[for]', 'label:has(input, select, textarea)',
  '[role=button]', '[role=link]', '[role=checkbox]', '[role=radio]', '[role=tab]', '[role=menuitem]',
  '[role=option]', '[role=switch]', '[role=slider]', '[onclick]', '[contenteditable=""]', '[contenteditable=true]',
  '[tabindex]:not([tabindex="-1"])', '[data-gaze-target]',
].join(',');

const distToRect = (x, y, r) => {
  const dx = Math.max(r.left - x, 0, x - r.right);
  const dy = Math.max(r.top - y, 0, y - r.bottom);
  return Math.hypot(dx, dy);
};

export class TargetFinder {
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
    const markDirty = () => (this._dirty = true);
    addEventListener('scroll', markDirty, { passive: true, capture: true });
    addEventListener('resize', markDirty, { passive: true });
    this._mo = new MutationObserver(markDirty);
    this._mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'disabled'] });
    this._cleanup = () => {
      removeEventListener('scroll', markDirty, { capture: true });
      removeEventListener('resize', markDirty);
      this._mo.disconnect();
    };
  }

  destroy() {
    this._cleanup();
  }

  _pageCandidates() {
    const now = performance.now();
    if (this._cache && !this._dirty && now - this._cacheTime < 1000) return this._cache;
    if (this._cache && now - this._cacheTime < 120) return this._cache; // throttle heavy pages
    const vw = innerWidth;
    const vh = innerHeight;
    const list = [];
    for (const el of document.querySelectorAll(INTERACTIVE_SELECTOR)) {
      if (el.closest('[data-gaze-ignore]') || el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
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
    return el === hit || el.contains(hit) || hit.contains(el) || (hit.tagName === 'LABEL' && hit.control === el);
  }

  /** @returns {{el: Element, ui: boolean}|null} */
  find(x, y) {
    // 1. The library's own UI (toolbar, keyboard, calibration) always wins.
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

    // 2. Page elements: innermost element under the gaze, else the nearest one.
    const cands = this._pageCandidates();
    const scored = [];
    for (const c of cands) {
      const r = c.el.getBoundingClientRect(); // live rect: page may have animated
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
}

/** Is this element something you type into? */
export function isEditable(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') return !el.readOnly;
  if (el.tagName !== 'INPUT') return false;
  const t = (el.type || 'text').toLowerCase();
  return !el.readOnly && ['text', 'search', 'email', 'url', 'tel', 'password', 'number'].includes(t);
}
