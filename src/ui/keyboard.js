import { isEditable } from '../core/targets.js';

const LAYOUTS = {
  qwerty: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', "'"],
    ['{shift}', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '{bksp}'],
    ['{clear}', '@', '-', '{space}', '.', '?', '{enter}', '{close}'],
  ],
  azerty: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm'],
    ['{shift}', 'w', 'x', 'c', 'v', 'b', 'n', 'é', 'è', '{bksp}'],
    ['{clear}', '@', 'à', 'ç', '{space}', "'", '.', ',', '{enter}', '{close}'],
  ],
};

const URL_KEYS = ['https://', 'www.', '.com', '.fr', '.org', '/', ':', '_'];

const valueSetter = (el) => {
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  return Object.getOwnPropertyDescriptor(proto, 'value').set;
};

/**
 * On-screen keyboard operated by gaze (dwell) or by a helper's mouse.
 * Text is written into the page element that was selected with the eyes,
 * using the native value setter + input events so frameworks (React, Vue…) notice.
 */
export class GazeKeyboard {
  constructor(container, strings, { layout = 'qwerty', onClose } = {}) {
    this.strings = strings;
    this.onClose = onClose;
    this.target = null;
    this.shift = false;
    this.el = document.createElement('div');
    this.el.className = 'kbd';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', strings.keyboard);
    // Keep focus in the page input when a helper clicks keys with the mouse.
    this.el.addEventListener('mousedown', (e) => e.preventDefault());
    this.preview = document.createElement('div');
    this.preview.className = 'preview';
    this.rows = document.createElement('div');
    this.rows.className = 'rows';
    // Extra keys for web addresses, shown for URL fields (and the toolbar's address bar).
    this.urlRow = document.createElement('div');
    this.urlRow.className = 'row url-row';
    for (const k of URL_KEYS) this.urlRow.append(this._key(k));
    this.el.append(this.preview, this.urlRow, this.rows);
    container.append(this.el);
    this.setLayout(layout);
  }

  setLayout(name) {
    this.layout = LAYOUTS[name] ? name : 'qwerty';
    this.rows.textContent = '';
    for (const row of LAYOUTS[this.layout]) {
      const r = document.createElement('div');
      r.className = 'row';
      for (const k of row) r.append(this._key(k));
      this.rows.append(r);
    }
    this._renderCase();
  }

  _key(k) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'key';
    b.dataset.gaTarget = '';
    b.dataset.key = k;
    b.dataset.repeat = ''; // the same key can be typed again after another full dwell
    const s = this.strings;
    const labels = {
      '{shift}': ['⇧', 'fn wide'],
      '{bksp}': ['⌫', 'fn wide'],
      '{space}': [s.space, 'fn xwide'],
      '{enter}': [`⏎ ${s.enter}`, 'fn wide'],
      '{close}': [`✕ ${s.close}`, 'fn wide'],
      '{clear}': [s.clear, 'fn'],
    };
    if (labels[k]) {
      b.textContent = labels[k][0];
      b.className += ' ' + labels[k][1];
      b.setAttribute('aria-label', k.slice(1, -1));
    } else {
      b.textContent = k;
    }
    b.addEventListener('click', () => this.press(k));
    return b;
  }

  _renderCase() {
    for (const b of this.el.querySelectorAll('.key[data-key]')) {
      const k = b.dataset.key;
      if (k === '{shift}') b.classList.toggle('on', this.shift);
      else if (!k.startsWith('{') && k.length === 1) b.textContent = this.shift ? k.toUpperCase() : k;
    }
  }

  get isOpen() {
    return this.el.classList.contains('on');
  }

  show(target) {
    this.target = target || null;
    this.shift = false;
    this._renderCase();
    this.urlRow.style.display = target?.type === 'url' ? '' : 'none';
    this.el.classList.toggle('url', target?.type === 'url');
    this.el.classList.add('on');
    this.el.parentElement?.classList.add('kbd-open');
    if (target) {
      target.focus({ preventScroll: true });
      // Keep the field visible above the keyboard.
      const r = target.getBoundingClientRect();
      const free = innerHeight - this.el.getBoundingClientRect().height;
      if (r.bottom > free - 16 || r.top < 0) scrollBy({ top: r.top - free * 0.4, behavior: 'smooth' });
    }
    this._renderPreview();
  }

  hide() {
    this.el.classList.remove('on', 'addr');
    this.el.parentElement?.classList.remove('kbd-open');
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
    if (!t) return '';
    return t.isContentEditable ? t.textContent : t.value;
  }

  _renderPreview() {
    const t = this._liveTarget();
    let v = this._value();
    if (t?.type === 'password') v = '•'.repeat(v.length);
    this.preview.textContent = v;
    this.preview.classList.toggle('hint', !v && !!t?.placeholder);
    if (!v && t?.placeholder) this.preview.textContent = t.placeholder;
    const caret = document.createElement('span');
    caret.className = 'caret';
    this.preview.append(caret);
  }

  _write(next, inputType, data) {
    const t = this.target;
    if (t.isContentEditable) {
      t.textContent = next;
    } else {
      valueSetter(t).call(t, next);
    }
    t.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType, data }));
  }

  press(k) {
    const t = this._liveTarget();
    if (k === '{close}') {
      this.hide();
      this.onClose?.();
      return;
    }
    if (k === '{shift}') {
      this.shift = !this.shift;
      this._renderCase();
      return;
    }
    if (!t) return;
    const v = this._value();
    if (k === '{bksp}') {
      this._write(Array.from(v).slice(0, -1).join(''), 'deleteContentBackward', null);
    } else if (k === '{clear}') {
      this._write('', 'deleteContent', null);
    } else if (k === '{enter}') {
      if (t.tagName === 'TEXTAREA' || t.isContentEditable) {
        this._write(v + '\n', 'insertLineBreak', null);
      } else {
        const opts = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
        const proceed = t.dispatchEvent(new KeyboardEvent('keydown', opts));
        t.dispatchEvent(new KeyboardEvent('keyup', opts));
        t.dispatchEvent(new Event('change', { bubbles: true }));
        this.hide();
        this.onClose?.();
        if (proceed && t.form) t.form.requestSubmit ? t.form.requestSubmit() : t.form.submit();
        return;
      }
    } else {
      const ch = k === '{space}' ? ' ' : this.shift && k.length === 1 ? k.toUpperCase() : k;
      this._write(v + ch, 'insertText', ch);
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
}
