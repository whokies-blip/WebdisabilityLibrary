// The newer games as a block to put in a page: camera, hand, words during the run, pause, thumbs up. Each game brings its rules, its picture and its words (spec).
import { createSling, createPointer, createCounter } from './kit-hand.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), HTML = (o) => `<canvas class="g-gl"></canvas><div class="g-flash"></div>
  <div class="hud"><div class="left"><div class="g-lives">${`<i>${o.heart || '💙'}</i>`.repeat(o.lives || 0)}</div><div class="g-mult"></div>${o.left || ''}</div>
    <div class="top"><div class="g-score">0</div>${o.top || ''}<div class="g-goal"></div></div>
    <div class="right"><div class="g-floors"></div><div class="g-zone"></div>${o.right || ''}</div>
    <div class="g-pop"></div><div class="g-hint" role="status"></div></div>
  <div class="cam"><div class="g-stage"></div></div><div class="tools"><button type="button" class="g-mute"></button><button type="button" class="g-fs">⛶</button></div>`;

/** spec: { id, html, hand: 'sling' | 'pinch' | 'tip' | 'count', sling, createScene, sound, createRun, createRecordedRun, createPilot, warm, zones, title(S), order(S, k), hud(S, set, k), onEvent(kind, d, k), draw(ctx, h, box), map(p, S): pointer → place in the game, why, wait, read(h, dt, K): the game reads the hand itself } */
export function createKit(spec, { root, ga, t, lang, mouse, muted = false, onMute = () => {}, targets = () => ({ record: null, rivals: [] }), onOver = () => {}, onPause = () => {}, onThumb = () => {}, onRing = () => {} }) {
  root.insertAdjacentHTML('afterbegin', HTML(spec.html || {})); root.classList.add('kit', spec.id);
  const $ = (c) => root.querySelector('.' + c), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US'), scene = spec.createScene($('g-gl')), sound = spec.sound; sound.mute(muted);
  let S = null, seed = 1, state = 'menu', menu = true, beaten = false, passed = new Set(), popT = 0, clock = 0, aims = { record: null, rivals: [] }, auto = null, side = 0, taken = false, showT = 0, lostT = 0;

  // ---- Hand or mouse → input
  const hand = { h: null, seen: 0 }, pull = { x: 0, y: 0 }, sling = createSling(spec.sling), counter = createCounter(), pointer = createPointer({ tip: spec.hand === 'tip', ...spec.pointer }), input = { x: 0, y: 0, on: false, act: false, away: true }, M = { u: 0, v: 0, x: 0, y: 0, x0: 0, y0: 0, down: false, seen: false }, reach = spec.sling?.reach || 3;
  function readInput(dt) {
    const now = performance.now(), h = now - hand.seen < 260 ? hand.h : null, wasOn = input.on;
    if (spec.read) { spec.read(h, dt, K); input.away = !h && !mouse; if (mouse) M.seen = true; }
    else if (spec.hand === 'sling') {
      if (mouse) { const k = scene.wide / (root.clientWidth || 1), px = (M.x - M.x0) * k * (spec.mouseGain || 1), py = -(M.y - M.y0) * k * (spec.mouseGain || 1), l = Math.hypot(px, py), q = l > reach ? reach / l : 1; if (M.down || input.on) { pull.x = px * q; pull.y = py * q; } input.on = M.down; input.away = !M.seen; }
      else { sling.step(h, dt); pull.x = sling.x; pull.y = sling.y; input.on = sling.held; input.away = !h || sling.away; }
      input.x = scene.turned ? pull.y : pull.x; input.y = scene.turned ? -pull.x : pull.y;
    } else if (spec.hand === 'count') { input.x = mouse ? K.pick || 0 : counter.step(h, dt); input.y = 0; input.on = input.x > 0; input.away = !h && !mouse; if (mouse) M.seen = true; }
    else {
      if (mouse) { const p = scene.point(M.u, M.v); input.x = p.x; input.y = p.y; input.on = M.down; input.away = !M.seen; }
      else { pointer.step(h, dt, scene.aspect); const p = spec.map(pointer, S, scene); if (h) { input.x = p.x; input.y = p.y; } input.on = pointer.on; input.away = !h; }
    }
    if (!spec.read) input.act = !!spec.act && input.on && !wasOn; return { h, now, here: mouse ? M.seen : !!h };
  }
  const point = (e) => { const r = root.getBoundingClientRect(); M.x = e.clientX; M.y = e.clientY; M.u = ((e.clientX - r.left) / r.width) * 2 - 1; M.v = 1 - ((e.clientY - r.top) / r.height) * 2; M.seen = true; };
  if (mouse) { root.addEventListener('pointerdown', (e) => { point(e); if (e.target.closest('button, a')) return; M.x0 = M.x; M.y0 = M.y; M.down = true; }); addEventListener('pointermove', point); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { M.down = false; }); addEventListener('blur', () => { M.down = false; }); }
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => sound.start());

  // ---- Words on the screen
  const again = (el) => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }, pop = (text, color = '#fff') => { const p = $('g-pop'); p.textContent = text; p.style.color = color; popT = performance.now(); again(p); }, flash = (color) => { const f = $('g-flash'); f.style.background = `radial-gradient(circle, transparent 35%, ${color})`; again(f); };
  const set = (c, v) => { const el = (E[c] ||= $(c)); if (el && el.textContent !== v) el.textContent = v; }, E = {}, hearts = [...$('g-lives').children];
  const K = { t, num, scene, sound, input, mouse, pop, flash, set, $, root, get live() { return state === 'play'; }, get state() { return state; }, get S() { return S; }, get clock() { return clock; }, seed: () => seed, ga, hand, ptr: M };
  function hud(now, here) {
    set('g-hint', state !== 'play' ? '' : !here && !mouse && !S.busy ? t('✋ Montrez une seule main à la caméra', '✋ Show one hand to the camera') : spec.order(S, K) || ''); set('g-score', num(S.score)); set('g-mult', S.mult > 1 ? `×${S.mult}` : ''); hearts.forEach((h, i) => h.classList.toggle('off', i >= S.lives)); set('g-floors', spec.title(S, K)); set('g-zone', spec.zones ? spec.zones[S.zone % spec.zones.length] : ''); spec.hud?.(S, K);
    if (state !== 'play') return set('g-goal', '');
    const r = aims.rivals.filter((x) => x.s >= S.score).sort((a, b) => a.s - b.s)[0], b = aims.record, over = aims.rivals.filter((x) => x.s < S.score && !passed.has(x));
    if (over.length && now - popT > 1100) { over.forEach((x) => passed.add(x)); const top = over.sort((a, c) => c.s - a.s)[0]; if (top.s > 400) { pop(t(`Vous dépassez ${top.name} !`, `You passed ${top.name}!`), '#f472b6'); sound.life(); } }
    if (b && !beaten && S.score > b.s && now - popT > 1100) { beaten = true; pop(t('🏆 RECORD BATTU !', '🏆 RECORD BEATEN!'), scene.GOLD); sound.record(); }
    set('g-goal', r && !(b && S.score < b.s && b.s < r.s) ? t(`${r.name} : encore ${num(r.s - S.score + 1)}`, `${r.name}: ${num(r.s - S.score + 1)} to go`) : b && S.score <= b.s ? t(`Record : encore ${num(b.s - S.score + 1)}`, `Record: ${num(b.s - S.score + 1)} to go`) : b ? t('🏆 Nouveau record !', '🏆 New record!') : '');
  }

  // ---- The run
  function onEvent(kind, d) {
    spec.onEvent(kind, d, K); if (kind !== 'over') return;
    if (state === 'play') { state = 'over'; thumb.armed = false; sound.stretch(0); sound.over(); onOver(S, d); } else setTimeout(() => { if (state === 'menu' && S.over) show(seed); }, 2600);
  }
  const marks = () => { aims = targets(); };
  /** The show behind the menus: the game plays by itself. */
  function show(s = seed) { seed = s; state = 'menu'; showT = 0; let on = false, R = null; R = spec.createRun({ seed, onEvent: (k, d) => { if (on && S === R) onEvent(k, d); }, ...spec.showWith }); auto = spec.createPilot({ skill: 0.9 }); spec.warm?.(R, spec.createPilot({ skill: 1 })); S = R; scene.setRun(R); on = true; sound.reset(); marks(); }
  function start(s = seed) { seed = s; beaten = false; passed = new Set(); popT = 0; taken = false; let R = null; R = spec.createRecordedRun({ seed, onEvent: (k, d) => { if (R && S === R) onEvent(k, d); }, ...(spec.runWith?.() || {}) }); S = R; scene.setRun(S); sound.reset(); state = 'play'; lostT = 0; M.down = false; counter.reset(); K.pick = 0; setMenu(false); sound.start(); marks(); spec.onStart?.(S, K); }
  function pause(reason) { if (state !== 'play') return; state = 'pause'; thumb.armed = false; sound.stretch(0); onPause(reason); }
  function resume() { if (state !== 'pause') return; state = 'play'; lostT = 0; taken = false; counter.reset(); S.askResume(); setMenu(false); sound.start(); sound.reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(spec.waits); }); function setMenu(on) { menu = on; root.classList.toggle('menu', on); }
  /** Opens the camera and waits for its first pictures. false: no camera, or not allowed. */
  async function open(onWait = () => {}) { if (mouse) return true; if (ga.state === 'idle') { try { await ga.start(); } catch { /* the page says it */ } } for (let i = 0; i < 400 && ga.state !== 'running'; i++) { if (ga.state === 'idle') return false; if (!i) onWait(); await new Promise((r) => setTimeout(r, 80)); } return ga.state === 'running'; }

  // ---- Thumbs up, held for 0.9 s: play, without touching anything
  const thumb = { since: 0, armed: true };
  function thumbStep(h, now) { const up = h?.gesture === 'thumbs-up'; if (!up) { thumb.since = 0; if (h || now - hand.seen > 500) thumb.armed = true; } else if (thumb.armed && menu) thumb.since ||= now; const p = up && thumb.since ? clamp((now - thumb.since) / 900, 0, 1) : 0; onRing(p); if (p >= 1) { thumb.since = 0; thumb.armed = false; onThumb(); } }

  // ---- One picture
  let pinch = 0, last = performance.now(); const GA = window.GazeAccess;
  /** A drawn hand, for the show and for the mouse. */
  function ghost(closed, dt) { pinch += ((closed ? 1 : 0) - pinch) * Math.min(1, dt * 14); return spec.hand === 'count' ? GA.describeHand(GA.simulatedHand({ x: 0.5, y: 0.5, curl: [[1, 1, 1, 1, 1], [1, 0, 1, 1, 1], [1, 0, 0, 1, 1], [1, 0, 0, 0, 1]][input.x || 0] }), 'right', 1, GA.SIM_ASPECT) : spec.hand === 'tip' ? GA.describeHand(GA.simulatedHand({ x: 0.5, y: 0.5, curl: [0.8, 0, 1, 1, 1] }), 'right', 1, GA.SIM_ASPECT) : GA.describeHand(GA.simulatedHand({ x: 0.5, y: 0.5, curl: [0.1, 0.12 + 0.4 * pinch, 0.16, 0.2, 0.25], touch: 1, touchAmount: pinch }), 'right', 1, GA.SIM_ASPECT); }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; clock += dt; let shown = null, inp = input, k = dt; const { h, here } = readInput(dt);
    if (state === 'play') {
      if (here && (input.on || spec.hand !== 'sling' || S.busy)) taken = true; lostT = here || mouse ? 0 : lostT + dt; const wait = (lostT >= 0.6 || !taken) && !S.busy; k = wait ? 0 : dt * (spec.tempo?.(S) ?? 1); if (k) S.advance(k, input); if (state === 'play') { sound.play(S.n); spec.sing?.(S, K); if (lostT > (spec.patience?.() ?? (S.busy ? Infinity : 15))) pause(t('Je ne vois plus votre main.', 'I can\'t see your hand any more.')); }
      shown = mouse ? ghost(M.down, dt) : h; K.waiting = wait;
    } else { thumbStep(h, now); if (state === 'menu') { showT += dt; inp = auto(S, dt); S.step(dt, inp); shown = ghost(inp.on, dt); if (showT > 120) show(); } }
    K.here = here; root.classList.toggle('cam-on', !mouse && ga.state !== 'idle'); if (ga.toastEl) ga.toastEl.style.visibility = state === 'play' ? 'hidden' : '';
    const wide = root.clientWidth > 1000; side += ((menu && wide ? spec.side ?? 0.28 : 0) - side) * Math.min(1, dt * 4); scene.frame(state === 'pause' ? 0 : k, { hand: state === 'over' || state === 'pause' ? null : shown, input: inp, waiting: state === 'play' && !!K.waiting }, clock, { over: state === 'over', side, menu, live: state === 'play', real: dt }); hud(now, here);
  }

  // ---- Camera picture and buttons
  window.HandStage($('g-stage'), { video: 0.85, onHands(hands) { if (hands.length) { hand.h = hands[0]; hand.seen = performance.now(); } }, draw(ctx, hands, box) { const h = hands[0]; if (h) (spec.draw || ((c, q) => { if (!input.on) return; const [ax, ay] = box.px(q.landmarks[4]), [bx, by] = box.px(q.landmarks[8]); c.strokeStyle = '#4ade80'; c.lineWidth = Math.max(4, box.W / 60); c.beginPath(); c.arc((ax + bx) / 2, (ay + by) / 2, box.W / 13, 0, 7); c.stroke(); }))(ctx, h, box); } });
  const mute = $('g-mute'), face = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; }; face(); mute.title = t('Son', 'Sound'); mute.setAttribute('aria-label', mute.title); mute.onclick = () => { sound.mute(!sound.muted); face(); onMute(sound.muted); };
  $('g-fs').title = t('Plein écran', 'Full screen'); $('g-fs').setAttribute('aria-label', $('g-fs').title); $('g-fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  setMenu(true); show(seed); requestAnimationFrame(frame);
  const api = { get S() { return S; }, get state() { return state; }, get seed() { return seed; }, input, hand, sling, pointer, show, start, pause, resume, open, marks, setMenu, why: (o) => (o ? spec.why?.(o, S, K) || '' : ''), num, sound, scene, K, get waiting() { return (lostT >= 0.6 || !taken) && !S.busy; } }; spec.ready?.(api, K); return api;
}
