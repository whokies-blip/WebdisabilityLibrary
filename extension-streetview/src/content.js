// HeadTrack Street View — runs in Google Maps. Turns head movements into smooth Street View moves:
// a closed-loop drag for turning, a continuous digital zoom, and ↑ to step forward.
if (!window.__headtrackStreetView) { window.__headtrackStreetView = true; main(); }
function main() {
  const FR = (navigator.language || '').toLowerCase().startsWith('fr');
  const tr = (fr, en) => (FR ? fr : en);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let settings = { snap: true, gain: 3, invertX: false, invertY: false, forward: true, hud: true, zoom: true, cam: true };
  let enabled = false;
  chrome.storage.local.get(['enabled', 'settings']).then((s) => { enabled = !!s.enabled; settings = { ...settings, ...(s.settings || {}) }; paint(); });
  chrome.storage.onChanged.addListener((c) => { if (c.enabled) enabled = !!c.enabled.newValue; if (c.settings) settings = { ...settings, ...(c.settings.newValue || {}) }; paint(); });

  // ---------- Street View view, read from the address (…,3a,90y,123.4h,85t…) ----------
  const view = () => { const m = location.href.match(/@([-\d.]+),([-\d.]+),[\d.]+a,([\d.]+)y,([\d.]+)h,([\d.]+)t/); return m ? { lat: +m[1], lng: +m[2], fov: +m[3], h: +m[4], t: +m[5] } : null; };
  const pano = () => { const cs = [...document.querySelectorAll('canvas')].filter((c) => { const r = c.getBoundingClientRect(); return r.width > innerWidth * 0.5 && r.height > innerHeight * 0.5; }); return cs.sort((a, b) => b.width * b.height - a.width * a.height)[0] || null; };
  const active = () => enabled && !!view() && !!pano();

  // ---------- Smooth control ----------
  // Turning: a closed loop. Many times a second, the live heading (read from Street View's compass)
  // is compared with the heading the head asks for, and the view is dragged by a small amount
  // proportional to the gap. The motion is smooth (it slows down as it arrives) and anything that
  // goes astray (a "fling", a missed move) is corrected on the next frame instead of piling up.
  // Zoom: a continuous digital zoom of the panorama that follows how close the face is, without the
  // jumps of Street View's own zoom steps.
  function fire(c, type, x, y, buttons) {
    const o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window };
    c.dispatchEvent(new PointerEvent('pointer' + type, o)); c.dispatchEvent(new MouseEvent('mouse' + type, o));
  }
  const KEY_UP = ['ArrowUp', 'ArrowUp', 38];
  function tap([k, code, kc]) {
    const c = pano(); if (!c) return;
    for (const type of ['keydown', 'keyup']) c.dispatchEvent(new KeyboardEvent(type, { key: k, code, keyCode: kc, which: kc, bubbles: true, cancelable: true, composed: true }));
  }

  // Live heading: Street View's compass rotates by −heading as the view turns; the address only
  // catches up 1–2 s later. The compass gets its rotation once the view has first turned; until
  // then the view has not moved, so the address is right.
  let compassEl = null, est = null, lastTurn = 0;
  function heading() {
    if (!compassEl?.isConnected) compassEl = [...document.querySelectorAll('div[jsaction]')].find((d) => /rotate\(/.test(d.style.transform || '')) || null;
    const m = compassEl && /rotate\(([-\d.]+)deg\)/.exec(compassEl.style.transform || '');
    if (m) return ((360 - +m[1]) % 360 + 360) % 360;
    // No compass reading yet (it appears after the first turn): the address while the view is still,
    // otherwise the address plus the turning asked for since (the address lags 1–2 s behind).
    return est ?? view()?.h;
  }
  const wrap = (d) => ((d + 540) % 360) - 180;

  // One continuous synthetic drag. Before lifting the pointer it is held still for a moment, so
  // Street View does not keep spinning on its own.
  let drag = null; // { c, x, y, still }
  function dragMove(dx) {
    const c = pano(); if (!c) return;
    const r = c.getBoundingClientRect(), y = r.top + r.height / 2;
    if (drag && drag.c !== c) drag = null;
    if (!drag) {
      // Start on the side that leaves the most room for this direction (dragging left turns right).
      const x = r.left + r.width * (dx < 0 ? 0.85 : 0.15);
      drag = { c, x, y, still: 0 }; fire(c, 'down', x, y, 1);
    }
    if (drag.lift) { dragIdle(); return; }
    const nx = drag.x + dx;
    if (nx < r.left + r.width * 0.08 || nx > r.left + r.width * 0.92) { drag.lift = true; drag.still = 0; return; }
    drag.x = nx; drag.still = 0; fire(c, 'move', drag.x, drag.y, 1);
  }
  function dragIdle() {
    if (!drag) return;
    if (++drag.still >= 5) { fire(drag.c, 'move', drag.x, drag.y, 1); fire(drag.c, 'up', drag.x, drag.y, 0); drag = null; }
  }
  // While the extension drags, the real mouse moving over the page must not take part in the drag.
  for (const t of ['pointermove', 'mousemove']) addEventListener(t, (e) => { if (drag && e.isTrusted) e.stopImmediatePropagation(); }, true);
  // A real click pauses head control for a moment, so the user can use the mouse.
  let userUntil = 0;
  addEventListener('pointerdown', (e) => { if (!e.isTrusted) return; userUntil = performance.now() + 2500; if (drag) { fire(drag.c, 'up', drag.x, drag.y, 0); drag = null; } goal = null; }, true);
  const degPerPx = () => { const v = view(), c = pano(); return 1.79 * (v?.fov || 90) / (c?.getBoundingClientRect().width || innerWidth); };

  // ---------- Head → view ----------
  // Joystick: turning the head makes the view turn, faster the further it is turned.
  let goal = null; // heading the view is driven to; the joystick moves it at the chosen speed
  let joyW = 0; // joystick turning speed, °/s
  let last = 0, face = false, calibrating = false, dyNow = 0, dpNow = 0, yawS = 0, zrS = 1, zoom = 1, mouthSince = 0, lastStep = 0, steps = 0, zr = 1, stepWait = null;
  function stopAll() { goal = null; joyW = 0; }
  chrome.runtime.onMessage.addListener((m) => {
    if (m.type === 'sv:thumb') { if (hudCam && settings.cam && hud?.style.display !== 'none') hudCam.src = m.src; return; }
    if (m.type === 'sv:calibrated' || m.type === 'sv:recentred') { goal = null; yawS = 0; zrS = 1; toast(m.type === 'sv:calibrated' ? tr('🎯 Tête calibrée : tournez la tête pour regarder autour', '🎯 Head calibrated: turn your head to look around') : tr('🎯 Recentré', '🎯 Re-centred')); return; }
    if (m.type !== 'sv:head') return;
    const now = performance.now(), dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    face = m.face; calibrating = !!m.calibrating;
    if (!active() || !m.face || m.calibrating || now < userUntil) { stopAll(); paint(m); return; }
    const dyRaw = m.dy * (settings.invertX ? -1 : 1);
    // Adaptive smoothing: small jitters are smoothed strongly, real head turns pass through quickly.
    const gap = Math.abs(dyRaw - yawS), tau = 0.05 + 0.2 / (1 + gap / 3);
    yawS += (dyRaw - yawS) * (1 - Math.exp(-dt / tau));
    const dy = yawS;
    dyNow = dy; dpNow = m.dp * (settings.invertY ? -1 : 1);
    const H = heading();
    if (H == null) { stopAll(); paint(m); return; }
    // Joystick: the head offset sets a turning speed (×gain sets the top speed), with a soft start.
    const a = Math.abs(dy), top = 40 * settings.gain;
    joyW = a < 5 ? 0 : Math.sign(dy) * Math.min(1, ((a - 5) / 20) ** 1.5) * top;
    // The target heading moves at that speed; the frame loop drives the view to it, so the view
    // stops exactly where the head says stop, and any stray movement is corrected.
    goal = goal == null ? H : goal;
    goal = (goal + joyW * dt + 360) % 360;
    const lead = wrap(goal - H); if (Math.abs(lead) > 20) goal = (H + Math.sign(lead) * 20 + 360) % 360;
    // Leaning in: continuous zoom, ×1 at the calibrated distance up to ×2.5 when about 40 % closer.
    if (m.zr) { zr = m.zr; zrS += (m.zr - zrS) * (1 - Math.exp(-dt / 0.25)); }
    // Mouth open (held 0.4 s): step forward, about one step per second while it stays open.
    // One step at a time: the next step waits until Street View has moved to (and loaded) the new
    // panorama, so steps never pile up into jerky jumps.
    if (stepWait) { const v = view(); if ((v && (v.lat !== stepWait.lat || v.lng !== stepWait.lng)) || now - stepWait.at > 3000) stepWait = null; }
    if (settings.forward && m.mouth > 0.4) { mouthSince ||= now; if (now - mouthSince > 400 && now - lastStep > 900 && !stepWait) { lastStep = now; stepForward(); } } else mouthSince = 0;
    paint(m);
  });
  // The control loop, every frame.
  let lastFrame = 0, zoomEl = null;
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - (lastFrame || ts)) / 1000); lastFrame = ts;
    const on = active() && face && !calibrating && ts - last < 400 && ts >= userUntil;
    // Zoom (applied to the panorama canvas, eased).
    const zWant = on && settings.zoom ? clamp(1 + Math.max(0, zrS - 1.04) * 4.5, 1, 2.5) : 1;
    zoom += (zWant - zoom) * (1 - Math.exp(-dt / 0.15));
    if (Math.abs(zoom - zWant) < 0.002) zoom = zWant;
    const c = pano();
    if (zoomEl && zoomEl !== c) { zoomEl.style.transform = ''; zoomEl = null; }
    if (c && (zoom > 1.001 || zoomEl)) { c.style.transformOrigin = '50% 50%'; c.style.transform = zoom > 1.001 ? `scale(${zoom.toFixed(4)})` : ''; zoomEl = zoom > 1.001 ? c : null; }
    // Turning.
    let w = 0;
    if (on && goal != null) { const H = heading(); if (H != null) { const err = wrap(goal - H); w = clamp(joyW + (Math.abs(err) < 0.3 ? 0 : err * 8), -300, 300); } }
    // The digital zoom magnifies the drag too, so it is divided out.
    if (!compassEl?.isConnected) {
      const v = view();
      if (Math.abs(w) > 0.5) { lastTurn = ts; est = ((est ?? v?.h ?? 0) + w * dt + 360) % 360; }
      else if (ts - lastTurn > 2500) est = null;
    }
    const px = -(w * dt) / degPerPx() / zoom;
    if (Math.abs(px) > 0.05) dragMove(px); else dragIdle();
  }
  requestAnimationFrame(frame);
  function stepForward() {
    const c = pano(); if (!c) return;
    const before = view(); if (before) stepWait = { lat: before.lat, lng: before.lng, at: performance.now() };
    c.focus?.();
    tap(KEY_UP);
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
  let hud = null, hudDot = null, hudTxt = null, toastEl = null, hudCam = null, hudZoom = null, hudSnap = null, flashEl = null, snapHidden = false, snaps = 0, thumbK = 0;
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
      .p { display: none; align-items: center; gap: 8px; margin-top: 8px; padding: 6px 10px; border-radius: 12px; background: rgba(15,18,24,.85); color: #fff; font: 600 13px system-ui, sans-serif; }
      .p.on { display: flex; } .p i { flex: 1; height: 6px; border-radius: 3px; background: rgba(255,255,255,.25); overflow: hidden; } .p i b { display: block; height: 100%; width: 0; background: #facc15; }
      .t img { display: block; width: 168px; margin-top: 6px; border-radius: 6px; }
      .t { position: absolute; right: 0; top: calc(100% + 8px); white-space: nowrap; padding: 6px 10px; border-radius: 10px; background: rgba(15,18,24,.85); color: #fff; font: 600 13px system-ui, sans-serif; opacity: 0; transition: opacity .25s; }
    </style><div class="t"></div><img class="cam" alt=""><div class="b"><div class="j"><i class="d"></i></div><span class="s"></span><span class="z"></span></div><div class="p">👍 <i><b></b></i></div>`;
    hudDot = root.querySelector('.d'); hudTxt = root.querySelector('.s'); toastEl = root.querySelector('.t'); hudCam = root.querySelector('.cam'); hudZoom = root.querySelector('.z'); hudSnap = root.querySelector('.p');
    document.documentElement.appendChild(hud);
  }
  function toast(s, img, ms = 1800) {
    if (!hud) build(); toastEl.textContent = s;
    if (img) { const im = document.createElement('img'); im.src = img; toastEl.append(im); }
    toastEl.style.opacity = 1; clearTimeout(toast.tm); toast.tm = setTimeout(() => (toastEl.style.opacity = 0), ms);
  }
  // ---------- Thumbs-up photo ----------
  // The background takes the screenshot; the overlay is hidden for it, so the camera picture never
  // ends up in the photo. A white flash and a preview confirm it.
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m.type === 'sv:snap-hide') {
      snapHidden = true; if (hud) hud.style.visibility = 'hidden';
      requestAnimationFrame(() => requestAnimationFrame(() => reply({ ok: true }))); return true;
    }
    if (m.type === 'sv:snap-show') { snapHidden = false; if (hud) hud.style.visibility = ''; return false; }
    if (m.type === 'sv:snapped') {
      snaps++;
      flashEl ??= Object.assign(document.createElement('div'), { style: 'all: initial; position: fixed; inset: 0; background: #fff; z-index: 2147483646; pointer-events: none; opacity: 0; transition: opacity .35s;' });
      if (!flashEl.isConnected) document.documentElement.append(flashEl);
      flashEl.style.transition = 'none'; flashEl.style.opacity = '0.85';
      requestAnimationFrame(() => { flashEl.style.transition = 'opacity .45s'; flashEl.style.opacity = '0'; });
      toast(tr('📸 Photo enregistrée dans Téléchargements › HeadTrack-StreetView', '📸 Photo saved to Downloads › HeadTrack-StreetView'), m.src, 3500);
      return false;
    }
    if (m.type === 'sv:snap-failed') { toast(m.needPermission ? tr('📸 Pour la photo au pouce, cochez « Pouce levé = photo » dans le menu de l’extension', '📸 For thumbs-up photos, tick “Thumbs up = screenshot” in the extension menu') : tr('📸 Photo impossible : ', '📸 Photo failed: ') + m.message, null, 5000); return false; }
    return false;
  });
  function paint(m) {
    const show = enabled && settings.hud && !!view();
    if (!show) { if (hud) hud.style.display = 'none'; return; }
    if (!hud) build();
    hud.style.display = '';
    const R = 18;
    hudDot.style.left = `${50 + clamp(dyNow / 30, -1, 1) * R / 0.46}%`; hudDot.style.top = `${50 - clamp(dpNow / 30, -1, 1) * R / 0.46}%`;
    hudDot.style.background = !face ? '#f87171' : calibrating ? '#7dd3fc' : '#4ade80';
    hudCam.hidden = !settings.cam;
    thumbK = settings.snap === false ? 0 : (m?.thumb || 0);
    hudSnap.classList.toggle('on', thumbK > 0); hudSnap.querySelector('b').style.width = `${Math.round(thumbK * 100)}%`;
    hudZoom.textContent = zoom > 1.05 ? `🔍 ×${zoom.toFixed(1).replace('.', FR ? ',' : '.')}` : '';
    hudTxt.textContent = !face ? tr('Visage non vu', 'Face not seen') : calibrating ? tr('Tête droite… calibration', 'Head straight… calibrating') : !pano() ? tr('Ouvrez Street View', 'Open Street View') : tr('Street View · joystick', 'Street View · joystick');
  }
  // State for the end-to-end test (read from the page).
  setInterval(() => { if (enabled) document.documentElement.dataset.headtrackSv = JSON.stringify({ heading: heading() ?? null, goal, compass: !!compassEl?.isConnected, active: active(), face, calibrating, steps, zoom: +zoom.toFixed(2), thumb: !!hudCam?.src, snaps, busy: !!drag }); }, 300);
}
