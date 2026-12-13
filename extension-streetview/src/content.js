// HeadTrack Street View — runs in Google Maps. Turns head movements into Street View moves with
// the keys Street View already understands (← → to turn, + − to zoom, ↑ to step forward).
if (!window.__headtrackStreetView) { window.__headtrackStreetView = true; main(); }
function main() {
  const FR = (navigator.language || '').toLowerCase().startsWith('fr');
  const tr = (fr, en) => (FR ? fr : en);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let settings = { mode: 'natural', gain: 3, invertX: false, invertY: false, forward: true, hud: true, zoom: true, cam: true };
  let enabled = false;
  chrome.storage.local.get(['enabled', 'settings']).then((s) => { enabled = !!s.enabled; settings = { ...settings, ...(s.settings || {}) }; paint(); });
  chrome.storage.onChanged.addListener((c) => { if (c.enabled) enabled = !!c.enabled.newValue; if (c.settings) settings = { ...settings, ...(c.settings.newValue || {}) }; paint(); });

  // ---------- Street View view, read from the address (…,3a,90y,123.4h,85t…) ----------
  const view = () => { const m = location.href.match(/@([-\d.]+),([-\d.]+),[\d.]+a,([\d.]+)y,([\d.]+)h,([\d.]+)t/); return m ? { lat: +m[1], lng: +m[2], fov: +m[3], h: +m[4], t: +m[5] } : null; };
  const pano = () => { const cs = [...document.querySelectorAll('canvas')].filter((c) => { const r = c.getBoundingClientRect(); return r.width > innerWidth * 0.5 && r.height > innerHeight * 0.5; }); return cs.sort((a, b) => b.width * b.height - a.width * a.height)[0] || null; };
  const active = () => enabled && !!view() && !!pano();

  // ---------- Keyboard control (no mouse) ----------
  // Street View turns while ← / → is held (it speeds up to ~95°/s and stops as soon as the key is
  // released) and zooms one notch per + / − press. Keys never "fling" and do not depend on the zoom
  // level, unlike mouse drags.
  const KEYS = { left: ['ArrowLeft', 'ArrowLeft', 37], right: ['ArrowRight', 'ArrowRight', 39], up: ['ArrowUp', 'ArrowUp', 38], plus: ['+', 'Equal', 187], minus: ['-', 'Minus', 189] };
  function key(name, type) {
    const c = pano(); if (!c) return;
    const [k, code, kc] = KEYS[name];
    c.dispatchEvent(new KeyboardEvent(type, { key: k, code, keyCode: kc, which: kc, bubbles: true, cancelable: true, composed: true }));
  }
  let held = null; // 'left' | 'right' | null
  function hold(dir) {
    if (held === dir) return;
    if (held) key(held, 'keyup');
    held = dir; if (dir) key(dir, 'keydown');
  }
  function tap(name) { key(name, 'keydown'); setTimeout(() => key(name, 'keyup'), 60); }

  // Live heading, read from Street View's compass (it rotates by −heading as the view turns);
  // the address only catches up 1–2 s later, so it is the fallback.
  let compassEl = null;
  function heading() {
    // The compass gets its rotation only once the view has turned; until then the view has not
    // moved, so the address is up to date.
    if (!compassEl?.isConnected) compassEl = [...document.querySelectorAll('div[jsaction]')].find((d) => /rotate\(/.test(d.style.transform || '')) || null;
    const m = compassEl && /rotate\(([-\d.]+)deg\)/.exec(compassEl.style.transform || '');
    return m ? ((360 - +m[1]) % 360 + 360) % 360 : view()?.h;
  }
  const wrap = (d) => ((d + 540) % 360) - 180;

  // ---------- Head → view ----------
  // Natural mode: the view follows the head (× gain); past ±25° it keeps turning, to look all around.
  // Joystick mode: turns while the head is turned.
  let goal = null; // absolute heading the view should reach (natural mode)
  let base = null; // heading that matches a straight head
  let last = 0, face = false, calibrating = false, dyNow = 0, dpNow = 0, mouthSince = 0, lastStep = 0, steps = 0, zoomSteps = 0, zoomWant = 0, lastZoom = 0, zr = 1, stepWait = null;
  const EDGE = 25, DEAD = 4;
  function stopAll() { hold(null); goal = null; }
  chrome.runtime.onMessage.addListener((m) => {
    if (m.type === 'sv:thumb') { if (hudCam && settings.cam && hud?.style.display !== 'none') hudCam.src = m.src; return; }
    if (m.type === 'sv:calibrated' || m.type === 'sv:recentred') { hold(null); base = heading() ?? null; while (zoomSteps > 0) { tap('minus'); zoomSteps--; } toast(m.type === 'sv:calibrated' ? tr('🎯 Tête calibrée : tournez la tête pour regarder autour', '🎯 Head calibrated: turn your head to look around') : tr('🎯 Recentré', '🎯 Re-centred')); return; }
    if (m.type !== 'sv:head') return;
    const now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    face = m.face; calibrating = !!m.calibrating;
    if (!active() || !m.face || m.calibrating) { stopAll(); paint(m); return; }
    const dy = m.dy * (settings.invertX ? -1 : 1);
    dyNow = dy; dpNow = m.dp * (settings.invertY ? -1 : 1);
    const H = heading();
    if (H == null) { stopAll(); paint(m); return; }
    if (settings.mode === 'joystick') {
      hold(dy > 8 ? 'right' : dy < -8 ? 'left' : null);
    } else {
      base ??= H;
      // Beyond the edge, the base itself turns, so the view keeps going round.
      if (Math.abs(dy) > EDGE) base = (base + Math.sign(dy) * (Math.abs(dy) - EDGE) * 6 * dt + 360) % 360;
      const follow = Math.abs(dy) < DEAD ? 0 : clamp(dy, -EDGE, EDGE);
      goal = (base + settings.gain * follow + 360) % 360;
      const err = wrap(goal - H);
      // Hold the key until close to the goal (small hysteresis so it does not chatter).
      if (held ? Math.abs(err) < 2 || Math.sign(err) !== (held === 'right' ? 1 : -1) : Math.abs(err) < 5) hold(null);
      else hold(err > 0 ? 'right' : 'left');
    }
    // Leaning towards the screen zooms in (one wheel notch per 10 % of face size), leaning back zooms out.
    if (settings.zoom && m.zr) {
      const want = clamp(Math.floor((m.zr - 1.04) / 0.1) + (m.zr > 1.04 ? 1 : 0), 0, 4);
      zoomWant = zoomSteps > want && m.zr > 1.04 + (zoomSteps - 1) * 0.1 - 0.03 ? zoomSteps : want; // a little hysteresis
      if (zoomWant !== zoomSteps && now - lastZoom > 250) { lastZoom = now; tap(zoomWant > zoomSteps ? 'plus' : 'minus'); zoomSteps += zoomWant > zoomSteps ? 1 : -1; }
      zr = m.zr;
      // Street View sometimes misses a + / − press (for instance while a turn key is held): once the
      // address shows the zoom, check it matches the level asked for and correct it.
      const FOV = [90, 63, 38, 22, 15], v = view();
      if (v && !held && now - lastZoom > 1500) {
        const want = FOV[zoomSteps];
        if (v.fov > want * 1.25) { lastZoom = now; tap('plus'); } else if (v.fov < want / 1.15) { lastZoom = now; tap('minus'); }
      }
    }
    // Mouth open (held 0.4 s): step forward, about one step per second while it stays open.
    // One step at a time: the next step waits until Street View has moved to (and loaded) the new
    // panorama, so steps never pile up into jerky jumps.
    if (stepWait) { const v = view(); if ((v && (v.lat !== stepWait.lat || v.lng !== stepWait.lng)) || now - stepWait.at > 3000) stepWait = null; }
    if (settings.forward && m.mouth > 0.4) { mouthSince ||= now; if (now - mouthSince > 400 && now - lastStep > 900 && !stepWait) { lastStep = now; stepForward(); } } else mouthSince = 0;
    paint(m);
  });
  // Safety: never leave a key held if head data stops coming or the extension is turned off.
  setInterval(() => { if (held && (!active() || performance.now() - last > 300)) hold(null); }, 100);
  addEventListener('blur', () => hold(null));
  function stepForward() {
    const c = pano(); if (!c) return;
    const before = view(); if (before) stepWait = { lat: before.lat, lng: before.lng, at: performance.now() };
    c.focus?.();
    tap('up');
    steps++; toast(tr('⬆ Pas en avant', '⬆ Step forward'));
    // If the arrow key did nothing, double-click on the road ahead (what a mouse user would do).
    setTimeout(() => {
      const now = view(); if (!before || !now || now.lat !== before.lat || now.lng !== before.lng) return;
      const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.72;
      const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, view: window };
      for (const tp of ['mousedown', 'mouseup', 'click', 'mousedown', 'mouseup', 'click', 'dblclick']) c.dispatchEvent(new MouseEvent(tp, { ...o, buttons: tp === 'mousedown' ? 1 : 0, detail: tp === 'dblclick' ? 2 : 1 }));
    }, 900);
  }

  // ---------- Small HUD ----------
  let hud = null, hudDot = null, hudTxt = null, toastEl = null, hudCam = null, hudZoom = null;
  function build() {
    hud = document.createElement('headtrack-streetview');
    hud.style.cssText = 'all: initial; position: fixed; right: 16px; top: 72px; z-index: 2147483647; pointer-events: none;';
    const root = hud.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>
      .b { display: flex; gap: 10px; align-items: center; padding: 8px 12px; border-radius: 14px; background: rgba(15,18,24,.82); color: #fff; font: 600 13px/1.3 system-ui, sans-serif; box-shadow: 0 4px 18px rgba(0,0,0,.35); }
      .j { position: relative; width: 46px; height: 46px; border-radius: 50%; border: 2px solid rgba(255,255,255,.35); flex: none; }
      .j::after { content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border: 1px dashed rgba(255,255,255,.4); }
      .d { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: #4ade80; left: 50%; top: 50%; transition: background .2s; }
      .cam { display: block; width: 192px; height: 144px; border-radius: 12px; margin: 0 0 8px auto; object-fit: cover; background: #111; box-shadow: 0 4px 18px rgba(0,0,0,.35); border: 2px solid rgba(255,255,255,.25); }
      .cam[hidden] { display: none; }
      .z { margin-left: 4px; color: #fde047; }
      .t { position: absolute; right: 0; top: calc(100% + 8px); white-space: nowrap; padding: 6px 10px; border-radius: 10px; background: rgba(15,18,24,.85); color: #fff; font: 600 13px system-ui, sans-serif; opacity: 0; transition: opacity .25s; }
    </style><div class="t"></div><img class="cam" alt=""><div class="b"><div class="j"><i class="d"></i></div><span class="s"></span><span class="z"></span></div>`;
    hudDot = root.querySelector('.d'); hudTxt = root.querySelector('.s'); toastEl = root.querySelector('.t'); hudCam = root.querySelector('.cam'); hudZoom = root.querySelector('.z');
    document.documentElement.appendChild(hud);
  }
  function toast(s) { if (!hud) build(); toastEl.textContent = s; toastEl.style.opacity = 1; clearTimeout(toast.tm); toast.tm = setTimeout(() => (toastEl.style.opacity = 0), 1800); }
  function paint(m) {
    const show = enabled && settings.hud && !!view();
    if (!show) { if (hud) hud.style.display = 'none'; return; }
    if (!hud) build();
    hud.style.display = '';
    const R = 18;
    hudDot.style.left = `${50 + clamp(dyNow / 30, -1, 1) * R / 0.46}%`; hudDot.style.top = `${50 - clamp(dpNow / 30, -1, 1) * R / 0.46}%`;
    hudDot.style.background = !face ? '#f87171' : calibrating ? '#7dd3fc' : '#4ade80';
    hudCam.hidden = !settings.cam;
    hudZoom.textContent = zoomSteps ? `🔍 ×${(1 / Math.pow(0.68, zoomSteps)).toFixed(1).replace('.', FR ? ',' : '.')}` : '';
    hudTxt.textContent = !face ? tr('Visage non vu', 'Face not seen') : calibrating ? tr('Tête droite… calibration', 'Head straight… calibrating') : !pano() ? tr('Ouvrez Street View', 'Open Street View') : settings.mode === 'joystick' ? tr('Street View · joystick', 'Street View · joystick') : tr('Street View · regard libre', 'Street View · free look');
  }
  // State for the end-to-end test (read from the page).
  setInterval(() => { if (enabled) document.documentElement.dataset.headtrackSv = JSON.stringify({ heading: heading() ?? null, goal, held, compass: !!compassEl?.isConnected, active: active(), face, calibrating, steps, zoomSteps, thumb: !!hudCam?.src, busy: !!held }); }, 300);
}
