// HeadTrack Street View — runs in Google Maps. Turns head movements into Street View moves by
// sending the same drags a mouse would make on the panorama.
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

  // ---------- Synthetic drag on the panorama ----------
  let drag = null; // { c, x, y, cx, cy, last }
  function fire(c, type, x, y, buttons) {
    const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window };
    c.dispatchEvent(new PointerEvent('pointer' + type, o)); c.dispatchEvent(new MouseEvent('mouse' + type, o));
  }
  // Movements are queued and played as a smooth drag, at most ~30 px per frame (Maps ignores jumps).
  const pending = { x: 0, y: 0 };
  function moveBy(dx, dy) { pending.x += dx; pending.y += dy; }
  function pump() {
    const m = Math.hypot(pending.x, pending.y);
    if (drag?.ending) { if (performance.now() - drag.ending > 150) release(); }
    else if (m > 0.5) { const k = Math.min(1, 30 / m), sx = pending.x * k, sy = pending.y * k; pending.x -= sx; pending.y -= sy; dragStep(sx, sy); } else { pending.x = 0; pending.y = 0; }
    requestAnimationFrame(pump);
  }
  requestAnimationFrame(pump);
  function dragStep(dx, dy) {
    const c = pano(); if (!c) return;
    const r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (!drag || drag.c !== c) { drag = { c, x: cx, y: cy, cx, cy }; fire(c, 'down', cx, cy, 1); }
    // Re-anchor near the edges so the pointer never leaves the panorama.
    // Before lifting the pointer, hold it still: a pointer lifted while moving makes Street View
    // "fling" and keep spinning on its own.
    if (Math.abs(drag.x + dx - cx) > r.width * 0.3 || Math.abs(drag.y + dy - cy) > r.height * 0.3) { pending.x += dx; pending.y += dy; drag.ending = performance.now(); return; }
    drag.x += dx; drag.y += dy; drag.last = performance.now();
    fire(c, 'move', drag.x, drag.y, 1);
  }
  let lastDragEnd = 0;
  function release() { if (!drag) return; fire(drag.c, 'move', drag.x, drag.y, 1); fire(drag.c, 'up', drag.x, drag.y, 0); drag = null; lastDragEnd = performance.now(); }
  setInterval(() => { if (drag && !drag.ending && performance.now() - drag.last > 250) release(); }, 100);

  // Degrees per pixel of drag: about 1.8 × field of view / width, then corrected from what the address shows.
  let scale = 1, measure = null;
  const degPerPx = () => { const v = view(), c = pano(); return (1.79 * (v?.fov || 90) / (c?.getBoundingClientRect().width || innerWidth)) * scale; };

  // ---------- Head → view ----------
  // Natural mode: the view follows the head (× gain); past ±25° it keeps turning, to look all around.
  // Joystick mode: the head offset sets a turning speed.
  const target = { h: 0, p: 0 }, applied = { h: 0, p: 0 };
  let last = 0, face = false, calibrating = false, dyNow = 0, dpNow = 0, mouthSince = 0, lastStep = 0, steps = 0, zoomSteps = 0, zoomWant = 0, lastWheel = 0, zoomWait = null, zr = 1, stepWait = null;
  const EDGE = 25, DEAD = 4;
  chrome.runtime.onMessage.addListener((m) => {
    if (m.type === 'sv:thumb') { if (hudCam && settings.cam && hud?.style.display !== 'none') hudCam.src = m.src; return; }
    if (m.type === 'sv:calibrated' || m.type === 'sv:recentred') { target.h = applied.h; target.p = 0; while (zoomSteps > 0) { wheel(1); zoomSteps--; } toast(m.type === 'sv:calibrated' ? tr('🎯 Tête calibrée : tournez la tête pour regarder autour', '🎯 Head calibrated: turn your head to look around') : tr('🎯 Recentré', '🎯 Re-centred')); return; }
    if (m.type !== 'sv:head') return;
    const now = performance.now(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    face = m.face; calibrating = !!m.calibrating;
    if (!active() || !m.face || m.calibrating) { paint(m); return; }
    let dy = m.dy * (settings.invertX ? -1 : 1), dp = m.dp * (settings.invertY ? -1 : 1);
    dyNow = dy; dpNow = dp;
    const g = settings.gain;
    if (settings.mode === 'joystick') {
      const dz = (v) => (Math.abs(v) < 8 ? 0 : Math.sign(v) * Math.min(1, (Math.abs(v) - 8) / 17));
      target.h += dz(dy) * 120 * dt; target.p = clamp(target.p + dz(dp) * 60 * dt, -60, 60);
    } else {
      // The part within ±EDGE is followed; anything beyond turns the base of the view.
      target.base = (target.base ?? applied.h) + (Math.abs(dy) > EDGE ? Math.sign(dy) * (Math.abs(dy) - EDGE) * 6 * dt : 0);
      const follow = Math.abs(dy) < DEAD ? 0 : clamp(dy, -EDGE, EDGE);
      target.h = target.base + g * follow;
      target.p = clamp(g * 0.8 * (Math.abs(dp) < DEAD ? 0 : dp), -60, 60);
    }
    // After a zoom, rotation waits until the address shows the new field of view: degrees per pixel
    // depend on it, and turning with the old value would over-turn.
    if (zoomWait) { const v = view(); if ((v && v.fov !== zoomWait.fov && now - lastWheel > 600) || now - lastWheel > 2500) zoomWait = null; }
    const dH = target.h - applied.h, dP = target.p - applied.p, k = degPerPx();
    if (!zoomWait && (Math.abs(dH) > 0.3 || Math.abs(dP) > 0.3)) {
      // Dragging left turns the view right; dragging down looks up.
      const px = -dH / k, py = dP / k;
      // A measurement starts when the view is still (the address is up to date).
      if (!measure && !drag) { const v = view(); if (v) measure = { h0: v.h, sent: 0 }; }
      if (measure) measure.sent += dH;
      moveBy(px, py); applied.h = target.h; applied.p = target.p;
    }
    // Self-correction: once the drag is over and the address has caught up (~1.5 s), compare the
    // heading change asked for with the real one, and adjust the degrees-per-pixel estimate.
    if (measure && !drag && !zoomWait && pending.x === 0 && now - lastDragEnd > 1500) {
      const v = view();
      if (v && Math.abs(measure.sent) > 15) {
        let got = v.h - measure.h0; got = ((got + 540) % 360) - 180;
        if (Math.sign(got) === Math.sign(measure.sent) && Math.abs(got) > 5) scale = clamp(scale * Math.pow(clamp(Math.abs(got) / Math.abs(measure.sent), 0.5, 2), 0.6), 0.4, 2.5);
      }
      measure = null;
    }
    // Leaning towards the screen zooms in (one wheel notch per 10 % of face size), leaning back zooms out.
    if (settings.zoom && m.zr) {
      const want = clamp(Math.floor((m.zr - 1.04) / 0.1) + (m.zr > 1.04 ? 1 : 0), 0, 4);
      zoomWant = zoomSteps > want && m.zr > 1.04 + (zoomSteps - 1) * 0.1 - 0.03 ? zoomSteps : want; // a little hysteresis
      if (zoomWant !== zoomSteps && now - lastWheel > 180 && !drag && Math.hypot(pending.x, pending.y) < 0.5) { lastWheel = now; wheel(zoomWant > zoomSteps ? -1 : 1); zoomSteps += zoomWant > zoomSteps ? 1 : -1; }
      zr = m.zr;
    }
    // Mouth open (held 0.4 s): step forward, about one step per second while it stays open.
    // One step at a time: the next step waits until Street View has moved to (and loaded) the new
    // panorama, so steps never pile up into jerky jumps.
    if (stepWait) { const v = view(); if ((v && (v.lat !== stepWait.lat || v.lng !== stepWait.lng)) || now - stepWait.at > 3000) stepWait = null; }
    if (settings.forward && m.mouth > 0.4) { mouthSince ||= now; if (now - mouthSince > 400 && now - lastStep > 900 && !stepWait) { lastStep = now; stepForward(); } } else mouthSince = 0;
    paint(m);
  });
  function wheel(dir) {
    const c = pano(); if (!c) return;
    if (!zoomWait) zoomWait = { fov: view()?.fov }; measure = null; // a zoom spoils the self-correction measurement
    const r = c.getBoundingClientRect();
    c.dispatchEvent(new WheelEvent('wheel', { deltaY: dir * 100, deltaMode: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true, view: window }));
  }
  function stepForward() {
    const c = pano(); if (!c) return;
    const before = view(); if (before) stepWait = { lat: before.lat, lng: before.lng, at: performance.now() };
    c.focus?.();
    for (const type of ['keydown', 'keyup']) c.dispatchEvent(new KeyboardEvent(type, { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38, which: 38, bubbles: true, cancelable: true }));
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
  setInterval(() => { if (enabled) document.documentElement.dataset.headtrackSv = JSON.stringify({ scale: +scale.toFixed(3), applied, active: active(), face, calibrating, steps, zoomSteps, thumb: !!hudCam?.src, busy: !!drag || !!zoomWait || Math.hypot(pending.x, pending.y) > 0.5 }); }, 300);
}
