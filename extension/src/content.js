// Injected in every page: the HeadTrackDisability pointer, clicks, keyboard and toolbar.
import { GazeAccess } from '../../src/gazeaccess.js';
import { Emitter } from '../../src/core/emitter.js';

/** Receives camera frames from the extension's offscreen document. */
class ExtensionTracker extends Emitter {
  constructor() {
    super();
    this.video = null;
    this.running = false;
    this._onMsg = (m) => {
      if (!this.running) return;
      if (m.type === 'cam:frame') {
        const f = m.frame;
        // Use this page's clock: timings (dwell, winks, centring) are measured here.
        this.emit('frame', { ...f, t: performance.now(), raw: f.raw ? Float64Array.from(f.raw) : null });
      } else if (m.type === 'cam:status') {
        this.emit('status', m.status);
      }
    };
  }
  get kind() {
    return 'webcam';
  }
  async start() {
    this.running = true;
    chrome.runtime.onMessage.addListener(this._onMsg);
    this.emit('status', { state: 'loading' });
    const res = await chrome.runtime.sendMessage({ type: 'ht:start' });
    if (!res?.ok) {
      this.stop();
      const err = new Error(res?.message || 'Camera unavailable');
      err.name = res?.error || 'Error';
      this.emit('status', { state: 'error', message: err.message });
      throw err;
    }
    this.emit('status', { state: 'running' });
  }
  stop() {
    this.running = false;
    chrome.runtime.onMessage.removeListener(this._onMsg);
  }
  destroy() {
    this.stop();
  }
}

(async () => {
  if (window.top !== window || document.documentElement.hasAttribute('data-headtrack')) return;
  document.documentElement.setAttribute('data-headtrack', '');
  const store = await chrome.storage.local.get(['enabled', 'settings', 'headCenter']);
  const settings = store.settings || {};
  const ga = new GazeAccess({
    ...settings,
    inputMode: 'head',
    tracker: new ExtensionTracker(),
    launcher: false,
    persist: false,
    resumeAcrossPages: false,
    hotkeys: false,
    headCenter: store.headCenter || null,
  });
  ga.on('recentered', (c) => {
    ga.options.headCenter = c; // reused when this tab is shown again
    chrome.storage.local.set({ headCenter: c });
  });
  chrome.storage.onChanged.addListener((ch) => {
    if (ch.headCenter?.newValue) ga.options.headCenter = ch.headCenter.newValue;
  });
  ga.on('error', (e) => console.warn('[HeadTrackDisability]', e.message));

  const run = (on) => {
    if (on && ga.state === 'idle') ga.start().catch(() => {});
    else if (!on) ga.stop();
  };
  // Only the visible tab needs to run; others start when shown.
  const sync = async () => {
    const { enabled } = await chrome.storage.local.get('enabled');
    run(!!enabled && document.visibilityState === 'visible');
  };
  document.addEventListener('visibilitychange', sync);
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.settings) ga.setOptions({ ...changes.settings.newValue, inputMode: 'head' });
    if (changes.enabled) sync();
  });
  chrome.runtime.onMessage.addListener((m) => {
    if (m.type === 'ht:recenter') ga.recenter();
  });
  sync();
})();
