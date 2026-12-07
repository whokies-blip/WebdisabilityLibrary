/** Large, gaze-friendly replacement for the native <select> drop-down. */
export class OptionPicker {
  constructor(container, strings) {
    this.strings = strings;
    this.el = document.createElement('div');
    this.el.className = 'picker';
    this.el.setAttribute('role', 'dialog');
    this.el.innerHTML = '<div class="panel"><h2></h2><div class="opts"></div></div>';
    this.title = this.el.querySelector('h2');
    this.opts = this.el.querySelector('.opts');
    container.append(this.el);
  }

  get isOpen() {
    return this.el.classList.contains('on');
  }

  show(select) {
    this.select = select;
    const label = select.labels?.[0]?.textContent?.trim() || select.getAttribute('aria-label');
    this.title.textContent = label || this.strings.choose;
    this.opts.textContent = '';
    for (const opt of select.options) {
      if (opt.disabled || opt.hidden) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn' + (opt.selected ? ' primary' : '');
      b.dataset.gaTarget = '';
      b.textContent = opt.textContent;
      b.addEventListener('click', () => {
        select.value = opt.value;
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
        this.hide();
      });
      this.opts.append(b);
    }
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn';
    close.dataset.gaTarget = '';
    close.textContent = '✕ ' + this.strings.close;
    close.addEventListener('click', () => this.hide());
    this.opts.append(close);
    this.el.classList.add('on');
  }

  hide() {
    this.el.classList.remove('on');
    this.select = null;
  }
}
