// "Hands up!" as a block to put in a page: camera, pictures, sound and words during the run.
// The page keeps the menus, the scores and the names. Used by haut-la-main.html and by the site of the game.
import { createRun, createRecordedRun, pilot, RULES } from './haut-la-main-run.js';
import { createScene, PALETTES } from './haut-la-main-scene.js';
import { createSound } from './haut-la-main-sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HTML = `<canvas class="g-gl"></canvas><div class="g-flash"></div>
  <div class="hud"><div class="left"><div class="g-lives"><i>💙</i><i>💙</i><i>💙</i></div><div class="g-mult"></div></div>
    <div class="top"><div class="g-score">0</div><div class="energy"><i></i></div><div class="g-goal"></div></div>
    <div class="right"><div class="g-world"></div><div class="g-dist"></div></div>
    <div class="g-pop"></div><div class="queue"><div></div><div></div><div></div></div><div class="g-hint" role="status"></div></div>
  <div class="cam"><div class="g-stage"></div></div><div class="tools"><button type="button" class="g-mute"></button><button type="button" class="g-fs">⛶</button></div>`;

/**
 * targets(): { record: { s, d } or null, rivals: [{ s, d, name }] }, scores and distances to beat.
 * onOver(run, obstacle), onPause(why), onThumb(): the player holds a thumbs up while a menu is open.
 */
export function createGame({ root, ga, t, lang, mouse, keyboard = true, muted = false, onMute = () => {}, targets = () => ({ record: null, rivals: [] }), onOver = () => {}, onPause = () => {}, onThumb = () => {}, onRing = () => {} }) {
  root.insertAdjacentHTML('afterbegin', HTML);
  const $ = (c) => root.querySelector('.' + c), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US');
  const scene = createScene($('g-gl'), { fistLabel: t('POING', 'FIST') }), sound = createSound(); sound.mute(muted);
  const WORLD_NAMES = [t('Néon', 'Neon'), t('Ultraviolet', 'Ultraviolet'), t('Émeraude', 'Emerald'), t('Or', 'Gold'), t('Glace', 'Ice')], worldName = (i) => t(`Monde ${i + 1} : ${WORLD_NAMES[i % 5]}`, `World ${i + 1}: ${WORLD_NAMES[i % 5]}`);
  let S = null, seed = 1, state = 'menu', menu = true, beaten = false, passed = new Set(), passT = 0, clock = 0, aims = { record: null, rivals: [] };

  // ---- Head and hand → steer, duck, fingers
  const keys = new Set(), head = { steer: 0, duck: 0, seen: 0, base: null, buf: [] }, hand = { h: null, seen: 0 }, input = { steer: 0, duck: 0, fingers: null, hand: null };
  const beyond = (v, dead, full) => Math.sign(v) * clamp((Math.abs(v) - dead) / (full - dead), 0, 1);
  const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const reference = () => { if (head.buf.length < 5) return; const b = {}; for (const k of Object.keys(head.buf[0])) b[k] = median(head.buf.map((x) => x[k])); head.base = b; };
  ga.on('face', ({ face, pose, head: raw }) => {
    if (!face || !pose || !raw) return;
    const now = performance.now(), v = ga.tracker?.video, asp = v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3, c = { roll: pose.roll, yaw: pose.yaw, pitch: pose.pitch, x: raw.faceX, y: raw.faceY, s: raw.faceScale || 0.1 }, dt = Math.min(0.2, (now - head.seen) / 1000);
    head.seen = now; head.buf.push(c); if (head.buf.length > 25) head.buf.shift();
    if (!head.base) { reference(); return; }
    const b = head.base, moves = [beyond(c.roll - b.roll, 3, 14)];
    let duck = 0;
    if (!mouse) { // with the simulated head, the pointer is the hand: only the arrow keys move the head
      moves.push(beyond((b.x - c.x) / b.s, 0.25, 1.15), beyond(c.yaw - b.yaw, 9, 30));
      duck = Math.max(((c.y - b.y) / (b.s * asp) - 0.3) / 0.6, (b.pitch - c.pitch - 9) / 10);
    }
    head.steer = moves.reduce((a, m) => (Math.abs(m) > Math.abs(a) ? m : a)); head.duck = clamp(duck, 0, 1);
    if (Math.abs(head.steer) < 0.25 && head.duck < 0.25) for (const k in b) b[k] += (c[k] - b[k]) * dt * 0.08; // people settle in their chair
  });
  function readInput(dt) {
    const now = performance.now(), h = now - hand.seen < 260 ? hand.h : null, k = 1 - Math.exp(-dt * 16), gain = mouse ? 2.24 : 2.6;
    let s = now - head.seen < 900 ? head.steer : 0, d = now - head.seen < 900 ? head.duck : 0, n = h ? (h.gesture === 'fist' ? 0 : h.count) : null;
    if (keys.has('ArrowLeft')) s = -1; if (keys.has('ArrowRight')) s = 1; if (keys.has('ArrowDown')) d = 1; for (let i = 0; i <= 5; i++) if (keys.has(String(i))) n = i;
    input.steer += (s - input.steer) * k; input.duck += (d - input.duck) * k; input.fingers = n;
    input.hand = h ? { x: clamp((h.x - 0.5) * gain, -1, 1), y: clamp((0.5 - h.y) * gain, -1, 1) } : null;
    return { h, now };
  }
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea')) return; sound.start();
    if (keyboard && /^Arrow|^[0-5]$/.test(e.key)) { keys.add(e.key); if (state === 'play' && e.key.startsWith('Arrow')) e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key)); addEventListener('blur', () => keys.clear()); addEventListener('pointerdown', () => sound.start());

  // ---- Words on the screen
  const again = (el) => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); };
  const pop = (text, color = '#fff') => { const p = $('g-pop'); p.textContent = text; p.style.color = color; again(p); };
  const flash = (color) => { const f = $('g-flash'); f.style.background = `radial-gradient(circle, transparent 35%, ${color})`; again(f); };
  const arrows = { '-1': '⬅', 0: '⏺', 1: '➡' }, glyph = (o) => (o.label === 'fist' ? '✊' : o.label);
  const icon = (o) => (o.kind === 'door' ? glyph(o) : o.kind === 'bar' ? '⬇' : o.kind === 'wall' || o.open ? arrows[o.free] : o.free < 0 ? `⬅${glyph(o)}` : `${glyph(o)}➡`);
  function order(o) {
    const side = o.free < 0 ? t('à gauche', 'left') : t('à droite', 'right');
    const sum = o.label && o.label !== 'fist' && o.label.length > 1, f = o.n == null ? '' : o.n === 0 ? t('fermez le poing', 'close your fist') : sum ? t(`${o.label} = combien de doigts ?`, `${o.label} = how many fingers?`) : o.n === 5 ? t('main grande ouverte', 'open your hand wide') : t(`montrez ${o.n} doigt${o.n > 1 ? 's' : ''}`, `show ${o.n} finger${o.n > 1 ? 's' : ''}`);
    const h = o.kind === 'bar' ? t('baissez la tête', 'duck your head') : o.kind === 'door' ? '' : o.free === 0 ? t('restez au centre', 'stay in the middle') : t(`penchez la tête ${side}`, `tilt your head ${side}`);
    const s = o.kind === 'combo' ? (o.open ? h : `${h} + ${f}`) : h || f; return s[0].toUpperCase() + s.slice(1);
  }
  /** Why the run ended, in one sentence. */
  const why = (o) => (o.n != null && !o.open ? (o.n === 0 ? t('La dernière porte demandait le poing.', 'The last door wanted your fist.') : t(`La dernière porte demandait ${o.n} doigt${o.n > 1 ? 's' : ''}.`, `The last door wanted ${o.n} finger${o.n > 1 ? 's' : ''}.`)) : o.kind === 'bar' ? t('Il fallait baisser la tête.', 'You had to duck.') : t('Il fallait suivre la flèche verte avec la tête.', 'You had to follow the green arrow with your head.'));
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; }, E = Object.fromEntries(['g-score', 'g-mult', 'g-goal', 'g-hint', 'g-world', 'g-dist', 'energy'].map((k) => [k, $(k)])), slots = [...$('queue').children], hearts = [...$('g-lives').children];
  function hud(now) {
    const show = S.track.obstacles.filter((o) => o.state === 'ahead' && o.t > S.t - RULES.slack).slice(0, 3);
    slots.forEach((el, i) => { const o = show[i], done = o && o.kind === 'door' && o.open; set(el, o ? (done ? '✓' : icon(o)) : ''); el.className = (done ? 'done ' : '') + (o && el.textContent.length > 2 ? 'duo' : ''); });
    const o = show.find((x) => !(x.kind === 'door' && x.open)) || show[0], blind = o?.n != null && !o.open && o.t - S.t < 2.4 && now - hand.seen > 700 && state === 'play' && !keys.size;
    set(E['g-hint'], !o || S.hyperT > 0 ? '' : blind ? t('✋ Je ne vois pas votre main', '✋ I can\'t see your hand') : order(o));
    set(E['g-score'], num(S.score)); set(E['g-mult'], S.mult > 1 ? `×${S.mult}` : ''); hearts.forEach((h, i) => h.classList.toggle('off', i >= S.lives));
    const hy = S.hyperT > 0; E.energy.classList.toggle('on', hy); E.energy.firstElementChild.style.width = `${100 * (hy ? S.hyperT / RULES.hyper : S.energy / RULES.energy)}%`;
    set(E['g-world'], worldName(S.world.i)); set(E['g-dist'], `${num(S.dist)} m`); if (state !== 'play') return set(E['g-goal'], '');
    // The next score to beat: a rival's or one's own
    const r = aims.rivals.filter((x) => x.s >= S.score).sort((a, b) => a.s - b.s)[0], b = aims.record;
    const over = aims.rivals.filter((x) => x.s < S.score && !passed.has(x)); if (over.length) { over.forEach((x) => passed.add(x)); const top = over.sort((a, c) => c.s - a.s)[0]; if (top.s > 400 && now - passT > 2500) { passT = now; pop(t(`Vous dépassez ${top.name} !`, `You passed ${top.name}!`), '#f472b6'); sound.life(); } }
    if (b && !beaten && S.score > b.s) { beaten = true; pop(t('🏆 RECORD BATTU !', '🏆 RECORD BEATEN!'), '#ffd24a'); sound.record(); }
    set(E['g-goal'], r && !(b && S.score < b.s && b.s < r.s) ? t(`${r.name} : encore ${num(r.s - S.score + 1)}`, `${r.name}: ${num(r.s - S.score + 1)} to go`) : b && S.score <= b.s ? t(`Record : encore ${num(b.s - S.score + 1)}`, `Record: ${num(b.s - S.score + 1)} to go`) : b ? t('🏆 Nouveau record !', '🏆 New record!') : '');
  }

  // ---- What happens in the run
  function onEvent(kind, d) {
    const live = state === 'play', C = scene.colors;
    if (kind === 'open') { const x = d.kind === 'combo' ? d.free * 2 : 0; scene.burst(x, 0, d.z - S.dist, d.perfect ? C.GOLD : C.GREEN, 46, 5, 0.8, 1.2); if (live) sound.open(d.perfect); }
    if (kind === 'pass' && live) { if (d.smashed) { scene.burst(0, 0, 0.5, '#ffffff', 60, 9, 2, 2, 8); sound.dodge(); } else { if (d.o.kind !== 'door') sound.dodge(); if (performance.now() - passT > 700) pop(d.o.perfect ? t(`PARFAIT +${d.pts}`, `PERFECT +${d.pts}`) : `+${d.pts}`, d.o.perfect ? C.GOLD : '#fff'); } }
    if (kind === 'orb') { scene.burst(d.x, d.y, 0, C.GOLD, 9, 3); if (live) sound.orb(S.stats.orbs); }
    if (kind === 'hit') { scene.burst(0, 0, 0, C.RED, 130, 9, 2.2, 2.2, 6); if (live) { scene.shake(1); flash('rgba(255,30,80,.85)'); sound.hit(); if (S.lives > 0) pop(d.n != null && !d.open ? t('Raté la porte !', 'Missed the door!') : t('Touché !', 'Hit!'), C.RED); } }
    if (kind === 'hyper' && live) { flash('rgba(250,204,21,.8)'); pop(t('HYPER ! Tout se brise', 'HYPER! Smash it all'), C.GOLD); sound.hyper(); }
    if (kind === 'life' && live) { pop(t('+1 vie 💙', '+1 life 💙'), '#7dd3fc'); sound.life(); }
    if (kind === 'world' && live) { pop(worldName(d.i), PALETTES[d.i % 5].a); flash(PALETTES[d.i % 5].a + 'aa'); }
    if (kind === 'over') { if (live) { state = 'over'; thumb.armed = false; sound.over(); onOver(S, d); } else show(seed); }
  }
  function marks() {
    aims = targets(); const list = [], b = aims.record;
    if (b && b.d > 60) list.push({ dist: b.d, text: `${t('RECORD', 'RECORD')} ${num(b.s)}`, color: '#ffd24a' });
    for (const r of aims.rivals.slice(0, 10)) if (r.d > 60) list.push({ dist: r.d, text: `${r.name} ${num(r.s)}`, color: '#f472b6' });
    scene.setMarks(list);
  }
  /** The show behind the menus: the game plays by itself. */
  function show(s = seed) { seed = s; state = 'menu'; S = createRun({ seed, onEvent }); scene.setRun(S); sound.reset(); marks(); }
  function start(s = seed) {
    seed = s; reference(); input.steer = input.duck = 0; beaten = false; passed = new Set(); S = createRecordedRun({ seed, onEvent }); scene.setRun(S); sound.reset(); state = 'play'; setMenu(false); sound.start(); marks();
  }
  function pause(reason) { if (state !== 'play') return; state = 'pause'; thumb.armed = false; onPause(reason); }
  function resume() { if (state !== 'pause') return; state = 'play'; S.askResume(); setMenu(false); sound.start(); sound.reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(t('Le jeu vous attend.', 'The game is waiting for you.')); });
  function setMenu(on) { menu = on; root.classList.toggle('menu', on); }

  /** Opens the camera and waits for a face. false: no camera, or not allowed. */
  async function open(onWait = () => {}) {
    if (ga.state === 'idle') { try { await ga.start(); } catch { /* the page says it */ } if (ga.state === 'idle') return false; }
    if (mouse) return true;
    for (let first = true; performance.now() - head.seen > 600 || !head.seen; first = false) { if (first) onWait(); if (ga.state === 'idle') return false; await new Promise((r) => setTimeout(r, 80)); }
    return true;
  }

  // ---- Thumbs up, held for 0.9 s: play, without touching anything
  const thumb = { since: 0, armed: true };
  function thumbStep(h, now) {
    const up = h?.gesture === 'thumbs-up'; if (!up) { thumb.since = 0; if (h || now - hand.seen > 500) thumb.armed = true; } else if (thumb.armed && menu) thumb.since ||= now;
    const p = up && thumb.since ? clamp((now - thumb.since) / 900, 0, 1) : 0; onRing(p);
    if (p >= 1) { thumb.since = 0; thumb.armed = false; onThumb(); }
  }

  // ---- One picture
  const view = { steer: 0, duck: 0, fingers: null, hand: null, at: { x: 0.45, y: -0.1 } }, curls = [1, 0, 0, 1, 1];
  function ghostHand(n) { for (let i = 0; i < 5; i++) { const g = i === 0 ? (n === 5 ? 0 : 1) : n >= i ? 0 : 1; curls[i] += (g - curls[i]) * 0.25; } return GazeAccess.describeHand(GazeAccess.simulatedHand({ x: 0.5, y: 0.5, curl: curls }), 'right', 1, GazeAccess.SIM_ASPECT); }
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; clock += dt;
    const { h } = readInput(dt); let inp = input;
    if (state === 'play') {
      S.advance(dt, input); sound.play(S);
      if (!mouse && now - hand.seen > 3000 && now - head.seen > 3000) pause(t('Je ne vous vois plus.', 'I can\'t see you any more.'));
    } else {
      thumbStep(h, now);
      if (state === 'menu') { inp = pilot(S); S.step(dt, inp); if (S.t > 70) show(); }
    }
    const k = 1 - Math.exp(-dt * (state === 'menu' ? 9 : 30));
    if (state !== 'pause') { view.steer += (inp.steer - view.steer) * k; view.duck += (inp.duck - view.duck) * k; }
    view.fingers = inp.fingers; view.hand = state === 'menu' ? ghostHand(inp.fingers ?? 2) : h; const at = inp.hand || view.at; view.at.x += (at.x - view.at.x) * k; view.at.y += (at.y - view.at.y) * k;
    root.classList.toggle('cam-on', !mouse && ga.state !== 'idle'); if (ga.toastEl) ga.toastEl.style.visibility = state === 'play' ? 'hidden' : ''; // the game has its own messages
    const beat = (1 - (((S.t - S.world.t0) / S.world.beat) % 1)) ** 3;
    scene.frame(state === 'over' ? dt * 0.4 : state === 'pause' ? 0 : dt, view, beat, clock); hud(now);
  }

  // ---- Camera picture and buttons
  HandStage($('g-stage'), { video: 0.85, onHands(hands) { if (hands.length) { hand.h = hands[0]; hand.seen = performance.now(); } }, draw(ctx, hands, box) { const h = hands[0]; if (!h) return; const n = h.gesture === 'fist' ? '✊' : h.count; ctx.font = `900 ${box.H * 0.24}px system-ui`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.fillStyle = '#fff'; ctx.strokeText(n, box.W - 10, box.H - 4); ctx.fillText(n, box.W - 10, box.H - 4); } });
  const mute = $('g-mute'), face = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; }; face();
  mute.title = t('Son', 'Sound'); mute.setAttribute('aria-label', mute.title); mute.onclick = () => { sound.mute(!sound.muted); face(); onMute(sound.muted); };
  $('g-fs').title = t('Plein écran', 'Full screen'); $('g-fs').setAttribute('aria-label', $('g-fs').title); $('g-fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  setMenu(true); show(seed); requestAnimationFrame(frame);
  return { get S() { return S; }, get state() { return state; }, get seed() { return seed; }, input, head, hand, show, start, pause, resume, open, marks, setMenu, why, num, sound, worldName, pilot };
}
