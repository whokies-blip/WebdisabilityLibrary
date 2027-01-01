// "The Wire" as a block to put in a page: camera, pictures, sound and words during the run. Same face to the page as tour-game.js.
import { createRun, createRecordedRun, createPilot, RULES, ZONES } from './fil-run.js';
import { createScene } from './fil-scene.js';
import { createSound } from './fil-sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PINCHED = 0.36, OPEN = 0.52, GAIN = 3; // GAIN: how far the ring goes when the hand moves by one palm
const HTML = `<canvas class="g-gl"></canvas><div class="g-flash"></div><div class="heat" aria-hidden="true"></div>
  <div class="hud"><div class="left"><div class="g-lives"><i>💙</i><i>💙</i><i>💙</i></div><div class="g-mult"></div></div>
    <div class="top"><div class="g-score">0</div><div class="cement"><i></i><i></i><i></i></div><div class="g-goal"></div></div>
    <div class="right"><div class="g-floors"></div><div class="g-zone"></div></div>
    <div class="g-pop"></div><div class="g-hint" role="status"></div></div>
  <div class="cam"><div class="g-stage"></div></div><div class="tools"><button type="button" class="g-mute"></button><button type="button" class="g-fs">⛶</button></div>`;

/** The hand that holds the ring. It works like a computer mouse: closing the fingers takes the ring wherever the hand is, only the movement counts, and opening them lets go to start again from a better place. */
export function createGrip() {
  const g = { held: false, dx: 0, dy: 0 }; let size = 0, fx = 0, fy = 0, rx = 0, ry = 0, on = false;
  /** h: described hand or null. */
  g.step = (h, dt) => {
    g.dx = g.dy = 0; if (!h) { on = false; g.held = false; return g; }
    const L = h.landmarks, a = h.aspect || 1, x = ((L[4].x + L[8].x) * 0.3 + L[5].x * 0.4) * a, y = (L[4].y + L[8].y) * 0.3 + L[5].y * 0.4, was = g.held; size = size ? size + (h.size - size) * Math.min(1, dt * 1.5) : h.size;
    if (h.gesture === 'fist' || h.pinch < PINCHED) g.held = true; else if (h.pinch > OPEN) g.held = false;
    if (!on || Math.hypot(x - rx, y - ry) > 0.9 * size) { on = true; fx = x; fy = y; } rx = x; ry = y; // another hand, or a bad picture: the ring does not leap
    const far = Math.hypot(x - fx, y - fy) / size, k = 1 - Math.exp(-dt * (10 + 110 * far)), mx = (x - fx) * k, my = (y - fy) * k; fx += mx; fy += my; // still hand: calm; quick hand: no delay
    if (g.held && was) { g.dx = (mx / size) * GAIN; g.dy = (-my / size) * GAIN; } return g;
  };
  return g;
}

/** Same options as the other games: targets(), onOver(run, why), onPause(why), onThumb(), onRing(progress). */
export function createGame({ root, ga, t, lang, mouse, muted = false, onMute = () => {}, targets = () => ({ record: null, rivals: [] }), onOver = () => {}, onPause = () => {}, onThumb = () => {}, onRing = () => {} }) {
  root.insertAdjacentHTML('afterbegin', HTML); root.classList.add('fil');
  const $ = (c) => root.querySelector('.' + c), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US'), scene = createScene($('g-gl')), sound = createSound(); sound.mute(muted);
  const ZONE = [t('La grande roue', 'The big wheel'), t('L\'horloger', 'The clockmaker'), t('Les lucioles', 'The fireflies'), t('Le volcan', 'The volcano'), t('L\'aurore', 'The northern lights')];
  let S = null, seed = 1, state = 'menu', menu = true, beaten = false, passed = new Set(), popT = 0, clock = 0, aims = { record: null, rivals: [] }, auto = createPilot({ skill: 0.8, noise: () => Math.random() * 2 - 1 }), side = 0, taken = false, showT = 0;

  // ---- Hand → ring
  const hand = { h: null, seen: 0 }, grip = createGrip(), input = { held: false, dx: 0, dy: 0 }, mousePos = { x: 0, y: 0, down: false, seen: false, dx: 0, dy: 0 };
  function readInput(dt) {
    const now = performance.now(), h = now - hand.seen < 260 ? hand.h : null;
    if (mouse) { const k = scene.wide / (root.clientWidth || 1); input.held = mousePos.down; input.dx = mousePos.dx * k; input.dy = -mousePos.dy * k; mousePos.dx = mousePos.dy = 0; }
    else { grip.step(h, dt); input.held = grip.held; input.dx = grip.dx; input.dy = grip.dy; }
    return { h, now, here: mouse ? mousePos.seen : !!h };
  }
  const point = (e) => { if (mousePos.down) { mousePos.dx += e.clientX - mousePos.x; mousePos.dy += e.clientY - mousePos.y; } mousePos.x = e.clientX; mousePos.y = e.clientY; mousePos.seen = true; };
  if (mouse) { root.addEventListener('pointerdown', (e) => { mousePos.down = false; point(e); mousePos.down = !e.target.closest('button, a'); }); addEventListener('pointermove', point); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { mousePos.down = false; }); addEventListener('blur', () => { mousePos.down = false; }); }
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => sound.start());

  // ---- Words on the screen
  const again = (el) => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }, pop = (text, color = '#fff') => { const p = $('g-pop'); p.textContent = text; p.style.color = color; popT = performance.now(); again(p); }, flash = (color) => { const f = $('g-flash'); f.style.background = `radial-gradient(circle, transparent 35%, ${color})`; again(f); };
  const WHY = { wire: t('L\'anneau a touché le fil.', 'The ring touched the wire.'), flame: t('La flamme vous a rattrapé.', 'The flame caught up with you.'), spark: t('Vous étiez dans l\'étincelle.', 'You were inside the spark.') };
  const why = (o) => { if (!o) return ''; const cm = Math.max(1, Math.round((o.left || 0) * 10)); return `${WHY[o.why] || ''} ${cm <= 60 ? t(`Il restait ${cm} cm avant la cloche !`, `Only ${cm} cm left to the bell!`) : ''}`.trim(); };
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; }, E = Object.fromEntries(['g-score', 'g-mult', 'g-goal', 'g-hint', 'g-floors', 'g-zone', 'heat'].map((k) => [k, $(k)])), hearts = [...$('g-lives').children], dots = [...$('cement').children];
  function order(here) {
    if (state !== 'play') return ''; if (!here && !mouse) return t('✋ Montrez une seule main à la caméra', '✋ Show one hand to the camera');
    if (!input.held) return mouse ? t('Appuyez et glissez pour prendre l\'anneau', 'Press and drag to take the ring') : S.t > 0 ? t('Pincez pour reprendre l\'anneau', 'Pinch to take the ring again') : t('Pincez le pouce et l\'index pour prendre l\'anneau', 'Pinch your thumb and index finger to take the ring');
    if (S.link > 0) return ''; if (S.fire === 0 && S.gap < 1.6) return t('La flamme arrive !', 'The flame is coming!'); const h = S.w.hot.find((x) => x.b > S.s && x.a - S.s < 2.2); if (h && S.stats.sparks < 2) return t('Attendez que l\'étincelle s\'éteigne', 'Wait for the spark to go out');
    return S.n === 0 ? t('Suivez le fil jusqu\'à la cloche, sans le toucher', 'Follow the wire to the bell, without touching it') : S.n === 1 && S.fire > 0 ? (S.w.dir < 0 ? t('← On repart dans l\'autre sens', '← Now the other way') : '') : '';
  }
  function hud(now, here) {
    set(E['g-hint'], order(here)); set(E['g-score'], num(S.score)); set(E['g-mult'], S.mult > 1 ? `×${S.mult}` : ''); hearts.forEach((h, i) => h.classList.toggle('off', i >= S.lives)); const c = S.stats.row ? ((S.stats.row - 1) % 3) + 1 : 0; dots.forEach((b, i) => b.classList.toggle('on', i < c));
    set(E['g-floors'], t(`Fil ${S.n + 1}`, `Wire ${S.n + 1}`)); set(E['g-zone'], ZONE[S.zone]); E.heat.style.opacity = state === 'play' ? clamp((2.6 - S.gap) / 2.2, 0, 1) : 0;
    if (state !== 'play') return set(E['g-goal'], '');
    const r = aims.rivals.filter((x) => x.s >= S.score).sort((a, b) => a.s - b.s)[0], b = aims.record, over = aims.rivals.filter((x) => x.s < S.score && !passed.has(x));
    if (over.length && now - popT > 900) { over.forEach((x) => passed.add(x)); const top = over.sort((a, c) => c.s - a.s)[0]; if (top.s > 400) { pop(t(`Vous dépassez ${top.name} !`, `You passed ${top.name}!`), '#f472b6'); sound.life(); } }
    if (b && !beaten && S.score > b.s && now - popT > 900) { beaten = true; pop(t('🏆 RECORD BATTU !', '🏆 RECORD BEATEN!'), scene.GOLD); sound.record(); }
    set(E['g-goal'], r && !(b && S.score < b.s && b.s < r.s) ? t(`${r.name} : encore ${num(r.s - S.score + 1)}`, `${r.name}: ${num(r.s - S.score + 1)} to go`) : b && S.score <= b.s ? t(`Record : encore ${num(b.s - S.score + 1)}`, `Record: ${num(b.s - S.score + 1)} to go`) : b ? t('🏆 Nouveau record !', '🏆 New record!') : '');
  }

  // ---- What happens in the run
  function onEvent(kind, d) {
    const live = state === 'play';
    if (kind === 'hold' && live) sound.hold(); if (kind === 'flame' && live) sound.flame();
    if (kind === 'bulb') { scene.burst(S.x, S.y, scene.GOLD, 10, 3); if (live) sound.bulb(S.chain); }
    if (kind === 'touch') { scene.burst(d.x, d.y, d.why === 'flame' ? '#ff8a2c' : '#bfe9ff', 40, 6); scene.shake(0.6); if (live) { sound.touch(d.why); flash(d.why === 'flame' ? 'rgba(255,110,30,.75)' : 'rgba(255,30,80,.7)'); pop(d.why === 'flame' ? t('Rattrapé !', 'Caught!') : d.why === 'spark' ? t('Étincelle !', 'Zapped!') : t('Touché !', 'Touched!'), scene.RED); } }
    if (kind === 'wire') { scene.nextWire(); if (live) { sound.wire(d.clean); pop(d.life ? t(`SANS FAUTE +${num(d.pts)}, +1 vie`, `FLAWLESS +${num(d.pts)}, +1 life`) : d.clean ? t(`SANS FAUTE +${num(d.pts)}`, `FLAWLESS +${num(d.pts)}`) : `+${num(d.pts)}`, d.clean ? scene.GOLD : '#fff'); if (d.life) { flash('rgba(255,210,74,.6)'); sound.life(); } } }
    if (kind === 'zone' && live) setTimeout(() => { if (state === 'play') { pop(ZONE[d.i], '#9fe8ff'); sound.zone(); } }, 850);
    if (kind === 'over') { if (live) { state = 'over'; thumb.armed = false; sound.danger(0, 0); sound.over(); onOver(S, d); } else setTimeout(() => { if (state === 'menu') show(seed); }, 2600); }
  }
  function marks() {
    aims = targets(); const list = [], b = aims.record; if (b && b.d > 2) list.push({ dist: b.d, text: `${t('RECORD', 'RECORD')} ${num(b.s)}`, color: scene.GOLD });
    for (const r of aims.rivals.slice(0, 10)) if (r.d > 2) list.push({ dist: r.d, text: `${r.name} ${num(r.s)}`, color: '#ff9fd0' }); scene.setMarks(list);
  }
  /** The show behind the menus: the game plays by itself, from the third wire on. */
  function show(s = seed) {
    seed = s; state = 'menu'; showT = 0; auto = createPilot({ skill: 0.8, noise: () => Math.random() * 2 - 1 }); let on = false; const P = createPilot({ skill: 1 }), R = createRun({ seed, onEvent: (k, d) => { if (on) onEvent(k, d); } });
    for (let i = 0; i < 60 * 60 && !(R.n >= 2 && R.s > 5) && !R.over; i++) R.step(1 / 60, P(R, 1 / 60)); S = R; scene.setRun(R); on = true; sound.reset(); marks();
  }
  function start(s = seed) { seed = s; beaten = false; passed = new Set(); popT = 0; taken = false; S = createRecordedRun({ seed, onEvent }); scene.setRun(S); sound.reset(); state = 'play'; lostT = 0; setMenu(false); sound.start(); marks(); }
  function pause(reason) { if (state !== 'play') return; state = 'pause'; thumb.armed = false; sound.danger(0, 0); onPause(reason); }
  function resume() { if (state !== 'pause') return; state = 'play'; lostT = 0; taken = false; S.askResume(); setMenu(false); sound.start(); sound.reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(t('Le fil vous attend.', 'The wire is waiting for you.')); });
  function setMenu(on) { menu = on; root.classList.toggle('menu', on); }

  /** Opens the camera and waits for its first pictures. false: no camera, or not allowed. */
  async function open(onWait = () => {}) {
    if (mouse) return true; if (ga.state === 'idle') { try { await ga.start(); } catch { /* the page says it */ } }
    for (let i = 0; i < 400 && ga.state !== 'running'; i++) { if (ga.state === 'idle') return false; if (!i) onWait(); await new Promise((r) => setTimeout(r, 80)); }
    return ga.state === 'running';
  }

  // ---- Thumbs up, held for 0.9 s: play, without touching anything
  const thumb = { since: 0, armed: true };
  function thumbStep(h, now) {
    const up = h?.gesture === 'thumbs-up'; if (!up) { thumb.since = 0; if (h || now - hand.seen > 500) thumb.armed = true; } else if (thumb.armed && menu) thumb.since ||= now;
    const p = up && thumb.since ? clamp((now - thumb.since) / 900, 0, 1) : 0; onRing(p); if (p >= 1) { thumb.since = 0; thumb.armed = false; onThumb(); }
  }

  // ---- One picture
  let pinch = 1, lostT = 0, last = performance.now();
  /** A drawn hand, for the show and for the mouse. */
  function ghostHand(closed, dt) { pinch += ((closed ? 1 : 0) - pinch) * Math.min(1, dt * 14); return GazeAccess.describeHand(GazeAccess.simulatedHand({ x: 0.5, y: 0.5, curl: [0.1, 0.12 + 0.4 * pinch, 0.16, 0.2, 0.25], touch: 1, touchAmount: pinch }), 'right', 1, GazeAccess.SIM_ASPECT); }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; clock += dt; let shown = null;
    const { h, here } = readInput(dt);
    if (state === 'play') {
      if (input.held) taken = true; lostT = here || mouse ? 0 : lostT + dt; // no hand: after a moment everything waits for it, and nothing is lost
      if (lostT < 0.6 && taken) { S.advance(dt, input); if (state === 'play') { sound.play(S); sound.danger(S.held && !S.stun ? S.off : 0, S.fire > 0 ? 0 : clamp((5 - S.gap) / 5, 0.05, 1)); } } else sound.danger(0, 0); if (lostT > 15) pause(t('Je ne vois plus votre main.', 'I can\'t see your hand any more.'));
      shown = mouse ? ghostHand(mousePos.down, dt) : h;
    } else {
      thumbStep(h, now); if (state === 'menu') { showT += dt; const m = auto(S, dt); S.step(dt, m); shown = ghostHand(true, dt); if (showT > 90) show(); }
    }
    root.classList.toggle('cam-on', !mouse && ga.state !== 'idle'); if (ga.toastEl) ga.toastEl.style.visibility = state === 'play' ? 'hidden' : '';
    const wide = root.clientWidth > 1000; side += ((menu && wide ? 0.06 : 0) - side) * Math.min(1, dt * 4);
    scene.frame(state === 'pause' || (state === 'play' && (lostT >= 0.6 || !taken)) ? 0 : dt, { hand: state === 'over' ? null : shown }, clock, { over: state === 'over' || (state === 'menu' && S.over), side }); hud(now, here);
  }

  // ---- Camera picture and buttons
  HandStage($('g-stage'), { video: 0.85, onHands(hands) { if (hands.length) { hand.h = hands[0]; hand.seen = performance.now(); } }, draw(ctx, hands, box) { const h = hands[0]; if (!h || !grip.held) return; const [ax, ay] = box.px(h.landmarks[4]), [bx, by] = box.px(h.landmarks[8]); ctx.strokeStyle = '#4ade80'; ctx.lineWidth = Math.max(4, box.W / 60); ctx.beginPath(); ctx.arc((ax + bx) / 2, (ay + by) / 2, box.W / 13, 0, 7); ctx.stroke(); } });
  const mute = $('g-mute'), face = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; }; face();
  mute.title = t('Son', 'Sound'); mute.setAttribute('aria-label', mute.title); mute.onclick = () => { sound.mute(!sound.muted); face(); onMute(sound.muted); };
  $('g-fs').title = t('Plein écran', 'Full screen'); $('g-fs').setAttribute('aria-label', $('g-fs').title); $('g-fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  setMenu(true); show(seed); requestAnimationFrame(frame);
  return { get S() { return S; }, get state() { return state; }, get seed() { return seed; }, input, hand, grip, show, start, pause, resume, open, marks, setMenu, why, num, sound, ZONES, scene, get waiting() { return lostT >= 0.6 || !taken; } };
}
