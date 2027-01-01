// "The Tower" as a block to put in a page: camera, pictures, sound and words during the run. Same face to the page as haut-la-main-game.js.
import { createRun, createRecordedRun, createPilot, RULES, ZONES } from './tour-run.js';
import { createScene } from './tour-scene.js';
import { createSound } from './tour-sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PINCHED = 0.36, OPEN = 0.52;
const HTML = `<canvas class="g-gl"></canvas><div class="g-flash"></div>
  <div class="hud"><div class="left"><div class="g-lives"><i>💙</i><i>💙</i><i>💙</i></div><div class="g-mult"></div></div>
    <div class="top"><div class="g-score">0</div><div class="cement"><i></i><i></i><i></i><i></i></div><div class="g-goal"></div></div>
    <div class="right"><div class="g-floors"></div><div class="g-zone"></div></div>
    <div class="g-pop"></div><div class="level" aria-hidden="true"><i></i><b></b></div><div class="g-hint" role="status"></div></div>
  <div class="cam"><div class="g-stage"></div></div><div class="tools"><button type="button" class="g-mute"></button><button type="button" class="g-fs">⛶</button></div>`;

/** Same options as the tunnel: targets(), onOver(run, why), onPause(why), onThumb(), onRing(progress). */
export function createGame({ root, ga, t, lang, mouse, muted = false, onMute = () => {}, targets = () => ({ record: null, rivals: [] }), onOver = () => {}, onPause = () => {}, onThumb = () => {}, onRing = () => {} }) {
  root.insertAdjacentHTML('afterbegin', HTML); root.classList.add('tower');
  const $ = (c) => root.querySelector('.' + c), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US'), scene = createScene($('g-gl')), sound = createSound(); sound.mute(muted);
  const ZONE = [t('Le quartier', 'The streets'), t('Les toits', 'The rooftops'), t('Les nuages', 'The clouds'), t('La stratosphère', 'The stratosphere'), t('L\'espace', 'Space')], floorsText = (n) => t(`${n} étage${n > 1 ? 's' : ''}`, `${n} floor${n === 1 ? '' : 's'}`);
  let S = null, seed = 1, state = 'menu', menu = true, beaten = false, passed = new Set(), popT = 0, clock = 0, aims = { record: null, rivals: [] }, auto = createPilot({ skill: 0.9, noise: () => Math.random() * 2 - 1 }), overT = 0, side = 0, tickAt = 0;

  // ---- Hand → where it is, open or closed
  const hand = { h: null, seen: 0, closed: null }, input = { hand: null, closed: null }, mousePos = { u: 0, v: 0, down: false, seen: false };
  const smooth = { x: 0, y: 0, on: false };
  function readInput(dt) {
    const now = performance.now(), h = now - hand.seen < 260 ? hand.h : null; let at = null;
    if (mouse) { const p = scene.point(mousePos.u, mousePos.v); if (mousePos.seen) { at = { x: p.x / RULES.handX, y: ((p.y - S.view - RULES.handLow) / RULES.handHigh) * 2 - 1 }; hand.closed = mousePos.down; } }
    else if (h) { at = { x: (h.x - 0.5) * 2.5, y: (0.55 - h.y) * 2.5 }; if (h.gesture === 'fist' || h.pinch < PINCHED) hand.closed = true; else if (h.pinch > OPEN) hand.closed = false; }
    if (at) { const k = smooth.on ? 1 - Math.exp(-dt * 22) : 1; smooth.x += (clamp(at.x, -1, 1) - smooth.x) * k; smooth.y += (clamp(at.y, -1, 1) - smooth.y) * k; } smooth.on = !!at;
    input.hand = at ? { x: smooth.x, y: smooth.y } : null; input.closed = at ? hand.closed : null; return { h, now };
  }
  const point = (e) => { const r = root.getBoundingClientRect(); mousePos.u = ((e.clientX - r.left) / r.width) * 2 - 1; mousePos.v = 1 - ((e.clientY - r.top) / r.height) * 2; mousePos.seen = true; };
  if (mouse) { root.addEventListener('pointermove', point); root.addEventListener('pointerdown', (e) => { point(e); mousePos.down = !e.target.closest('button, a'); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { mousePos.down = false; }); addEventListener('blur', () => { mousePos.down = false; }); }
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => sound.start());

  // ---- Words on the screen
  const again = (el) => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }, pop = (text, color = '#fff') => { const p = $('g-pop'); p.textContent = text; p.style.color = color; popT = performance.now(); again(p); }, flash = (color) => { const f = $('g-flash'); f.style.background = `radial-gradient(circle, transparent 35%, ${color})`; again(f); };
  const WHY = { balance: t('Trop de poids d\'un seul côté : la tour a basculé.', 'Too much weight on one side: the tower tipped over.'), edge: t('Le dernier bloc était trop au bord.', 'The last block was too close to the edge.'), late: t('Temps écoulé : le bloc s\'est décroché tout seul.', 'Out of time: the block came off by itself.'), beside: t('Le dernier bloc est tombé à côté.', 'The last block missed the tower.') };
  const why = (o) => WHY[o?.why] || '', set = (el, v) => { if (el.textContent !== v) el.textContent = v; }, E = Object.fromEntries(['g-score', 'g-mult', 'g-goal', 'g-hint', 'g-floors', 'g-zone', 'level'].map((k) => [k, $(k)])), hearts = [...$('g-lives').children], bags = [...$('cement').children], bubble = $('level').querySelector('b');
  function order(now) {
    const b = S.block; if (state !== 'play' || !b) return '';
    if (!input.hand) return mouse ? t('Approchez la souris du bloc', 'Move the mouse to the block') : t('✋ Montrez une seule main à la caméra', '✋ Show one hand to the camera');
    if (b.state === 'hang') return Math.abs(S.x - b.x) > 1.3 ? (S.floors < 4 ? t('Allez chercher le bloc', 'Go and get the block') : '') : S.closed && S.reactions.length === 0 ? t('Ouvrez les doigts, puis pincez le crochet', 'Open your fingers, then pinch the hook') : mouse ? t('Appuyez pour attraper', 'Press to grab') : t('Pincez le crochet', 'Pinch the hook');
    if (b.state === 'drop') return ''; if (S.left < 0.3) return t('Lâchez vite !', 'Drop it now!');
    if (b.kind === 'steel') return t('Acier : trois fois plus lourd', 'Steel: three times heavier'); if (b.kind === 'gold') return t('Or : points doublés', 'Gold: double points'); if (b.wind) return b.wind > 0 ? t('Vent vers la droite →', 'Wind to the right →') : t('← Vent vers la gauche', '← Wind to the left');
    return S.floors < 3 ? (mouse ? t('Calmez le bloc au-dessus de la tour, puis relâchez', 'Settle the block above the tower, then release') : t('Calmez le bloc au-dessus de la tour, puis ouvrez les doigts', 'Settle the block above the tower, then open your fingers')) : '';
  }
  function hud(now) {
    set(E['g-hint'], order(now)); set(E['g-score'], num(S.score)); set(E['g-mult'], S.mult > 1 ? `×${S.mult}` : ''); hearts.forEach((h, i) => h.classList.toggle('off', i >= S.lives)); const c = S.streak ? ((S.streak - 1) % RULES.streak) + 1 : 0; bags.forEach((b, i) => b.classList.toggle('on', i < c));
    set(E['g-floors'], floorsText(S.floors)); set(E['g-zone'], ZONE[S.zone]); const show = S.floors - S.base > 1; E.level.style.opacity = show ? 1 : 0; bubble.style.left = `${50 + clamp(S.lean, -1, 1) * 46}%`; const danger = Math.abs(S.lean); E.level.classList.toggle('warn', danger > 0.45); E.level.classList.toggle('bad', danger > 0.72);
    if (state !== 'play') return set(E['g-goal'], '');
    const r = aims.rivals.filter((x) => x.s >= S.score).sort((a, b) => a.s - b.s)[0], b = aims.record, over = aims.rivals.filter((x) => x.s < S.score && !passed.has(x));
    if (over.length && now - popT > 900) { over.forEach((x) => passed.add(x)); const top = over.sort((a, c) => c.s - a.s)[0]; if (top.s > 400) { pop(t(`Vous dépassez ${top.name} !`, `You passed ${top.name}!`), '#f472b6'); sound.life(); } }
    if (b && !beaten && S.score > b.s && now - popT > 900) { beaten = true; pop(t('🏆 RECORD BATTU !', '🏆 RECORD BEATEN!'), scene.GOLD); sound.record(); }
    set(E['g-goal'], r && !(b && S.score < b.s && b.s < r.s) ? t(`${r.name} : encore ${num(r.s - S.score + 1)}`, `${r.name}: ${num(r.s - S.score + 1)} to go`) : b && S.score <= b.s ? t(`Record : encore ${num(b.s - S.score + 1)}`, `Record: ${num(b.s - S.score + 1)} to go`) : b ? t('🏆 Nouveau record !', '🏆 New record!') : '');
  }

  // ---- What happens in the run
  function onEvent(kind, d) {
    const live = state === 'play';
    if (kind === 'grab' && live) sound.grab(); if (kind === 'drop' && live) { sound.drop(); if (d.late) pop(t('Trop tard !', 'Too late!'), scene.RED); }
    if (kind === 'land') { scene.land(d.block, d.perfect); if (live) { sound.land(d.perfect, S.streak, d.block.kind === 'steel'); pop(d.perfect ? t(`PARFAIT +${num(d.pts)}`, `PERFECT +${num(d.pts)}`) : `+${num(d.pts)}`, d.perfect ? scene.GOLD : '#fff'); } }
    if (kind === 'cement') { scene.cement(S.base); if (live) { flash('rgba(255,210,74,.6)'); pop(d.life ? t('CIMENTÉ ! +1 vie', 'CEMENTED! +1 life') : t('CIMENTÉ !', 'CEMENTED!'), scene.GOLD); sound.cement(); if (d.life) sound.life(); } }
    if (kind === 'fall') { const b = d.lost[d.lost.length - 1]; scene.edge(b, b.x, d.from + d.lost.length - 1, d.side); scene.fall(d.from, d.side); if (live) { sound.fall(); flash('rgba(255,30,80,.7)'); pop(d.lost.length > 1 ? t(`${d.lost.length} étages en moins !`, `${d.lost.length} floors lost!`) : t('Trop au bord !', 'Too close to the edge!'), scene.RED); } }
    if (kind === 'miss' && live && (d.why === 'beside' || d.why === 'late')) { sound.miss(); scene.shake(0.3); flash('rgba(255,30,80,.5)'); if (d.why === 'beside') pop(t('À côté !', 'Missed!'), scene.RED); }
    if (kind === 'zone' && live) { setTimeout(() => { if (state === 'play') { pop(ZONE[d.i], '#9fe8ff'); sound.zone(); } }, 750); }
    if (kind === 'over') { if (live) { state = 'over'; overT = 0; thumb.armed = false; sound.over(); onOver(S, d); } else setTimeout(() => { if (state === 'menu') show(seed); }, 2600); }
  }
  function marks() {
    aims = targets(); const list = [], b = aims.record; if (b && b.d > 2) list.push({ dist: b.d, text: `${t('RECORD', 'RECORD')} ${num(b.s)}`, color: scene.GOLD });
    for (const r of aims.rivals.slice(0, 10)) if (r.d > 2) list.push({ dist: r.d, text: `${r.name} ${num(r.s)}`, color: '#ff9fd0' }); scene.setMarks(list);
  }
  /** The show behind the menus: the game plays by itself, from a tower already started. */
  function show(s = seed) {
    seed = s; state = 'menu'; scene.setRun({ tower: [], base: 0, at: () => 0, topX: 0, topW: 5 }); auto = createPilot({ skill: 0.9, noise: () => Math.random() * 2 - 1 }); S = null; const P = createPilot({ skill: 1 }), R = createRun({ seed, onEvent: (k, d) => { if (S) onEvent(k, d); } });
    for (let i = 0; i < 60 * 60 && R.floors < 7 && !R.over; i++) R.step(1 / 60, P(R, 1 / 60)); S = R; scene.setRun(R); R.tower.forEach((b) => scene.land(b, b.perfect)); scene.calm(); sound.reset(); marks();
  }
  function start(s = seed) { seed = s; beaten = false; passed = new Set(); popT = 0; S = createRecordedRun({ seed, onEvent }); scene.setRun(S); sound.reset(); state = 'play'; lostT = 0; setMenu(false); sound.start(); marks(); }
  function pause(reason) { if (state !== 'play') return; state = 'pause'; thumb.armed = false; onPause(reason); }
  function resume() { if (state !== 'pause') return; state = 'play'; lostT = 0; S.askResume(); setMenu(false); sound.start(); sound.reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(t('La tour vous attend.', 'The tower is waiting for you.')); });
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
  let pinch = 0, lostT = 0, last = performance.now();
  /** A drawn hand, for the show and for the mouse. */
  function ghostHand(closed, dt) { pinch += ((closed ? 1 : 0) - pinch) * Math.min(1, dt * 14); return GazeAccess.describeHand(GazeAccess.simulatedHand({ x: 0.5, y: 0.5, curl: [0.1, 0.12 + 0.4 * pinch, 0.16, 0.2, 0.25], touch: 1, touchAmount: pinch }), 'right', 1, GazeAccess.SIM_ASPECT); }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; clock += dt; let shown = null;
    const { h } = readInput(dt);
    if (state === 'play') {
      lostT = input.hand ? 0 : lostT + dt; // no hand: after a moment everything waits for it, and nothing is lost
      if (lostT < 0.6 && (input.hand || S.t > 0)) { S.advance(dt, input); sound.play(S); } if (lostT > 15) pause(t('Je ne vois plus votre main.', 'I can\'t see your hand any more.'));
      const b = S.block; if (state === 'play' && b?.state !== 'drop' && S.left < 0.3 && !lostT && clock - tickAt > 0.28) { tickAt = clock; sound.tick(); }
      shown = mouse ? (mousePos.seen ? ghostHand(mousePos.down, dt) : null) : h;
      if (b?.wind && b.state === 'held' && !lostT) scene.wind(b.x, b.y + 0.5, b.wind);
    } else {
      thumbStep(h, now); if (state === 'menu') { const m = auto(S, dt); S.step(dt, m); shown = ghostHand(m.closed, dt); if (S.t > 150) show(); } else overT += dt;
    }
    root.classList.toggle('cam-on', !mouse && ga.state !== 'idle'); if (ga.toastEl) ga.toastEl.style.visibility = state === 'play' ? 'hidden' : '';
    const wide = root.clientWidth > 1000; side += ((menu && wide ? 0.13 : 0) - side) * Math.min(1, dt * 4);
    scene.frame(state === 'pause' || (state === 'play' && lostT >= 0.6) ? 0 : dt, { hand: shown }, clock, { over: state === 'over', side }); hud(now);
  }

  // ---- Camera picture and buttons
  HandStage($('g-stage'), { video: 0.85, onHands(hands) { if (hands.length) { hand.h = hands[0]; hand.seen = performance.now(); } }, draw(ctx, hands, box) { const h = hands[0]; if (!h || !hand.closed) return; const [ax, ay] = box.px(h.landmarks[4]), [bx, by] = box.px(h.landmarks[8]); ctx.strokeStyle = '#4ade80'; ctx.lineWidth = Math.max(4, box.W / 60); ctx.beginPath(); ctx.arc((ax + bx) / 2, (ay + by) / 2, box.W / 13, 0, 7); ctx.stroke(); } });
  const mute = $('g-mute'), face = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; }; face();
  mute.title = t('Son', 'Sound'); mute.setAttribute('aria-label', mute.title); mute.onclick = () => { sound.mute(!sound.muted); face(); onMute(sound.muted); };
  $('g-fs').title = t('Plein écran', 'Full screen'); $('g-fs').setAttribute('aria-label', $('g-fs').title); $('g-fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  setMenu(true); show(seed); requestAnimationFrame(frame);
  return { get S() { return S; }, get state() { return state; }, get seed() { return seed; }, input, hand, show, start, pause, resume, open, marks, setMenu, why, num, sound, ZONES, scene, get waiting() { return lostT >= 0.6; } };
}
