// "Comet" as a block to put in a page: the hand as a flight stick, pictures, sound and words during the run. Same face to the page as tour-game.js.
import { createRun, createRecordedRun, createPilot, RULES, SECTORS } from './comete-run.js';
import { createScene } from './comete-scene.js';
import { createSound } from './comete-sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), REACH = { x: 1.25, y: 0.95 }; // how far the fist goes for the whole stick, in palm lengths
const HTML = `<canvas class="g-gl"></canvas><div class="g-flash"></div>
  <div class="hud"><div class="left"><div class="g-place"></div><div class="g-mult"></div></div>
    <div class="top"><div class="g-time">0</div><div class="way" aria-hidden="true"><i></i></div><div class="g-goal"></div></div>
    <div class="right"><div class="g-score">0</div><div class="g-zone"></div></div>
    <div class="g-pop"></div><div class="g-hint" role="status"></div></div>
  <div class="cam"><div class="g-stage"></div></div><div class="tools"><button type="button" class="g-mute"></button><button type="button" class="g-fs">⛶</button></div>`;

/** How far the tip of the thumb is from the folded index and middle fingers, in palm lengths: up to 0.3 in a fist, 0.7 and more when raised, whichever way the hand leans. */
export function thumbOut(h) {
  const L = h.landmarks, a = h.aspect || 1, T = L[4]; let best = 9;
  for (const [i, j] of [[5, 6], [6, 7], [9, 10], [10, 11]]) { const p = L[i], ux = (L[j].x - p.x) * a, uy = L[j].y - p.y, tx = (T.x - p.x) * a, ty = T.y - p.y, k = clamp((tx * ux + ty * uy) / (ux * ux + uy * uy || 1e-9), 0, 1); best = Math.min(best, Math.hypot(tx - ux * k, ty - uy * k)); }
  return best / (h.size || 1e-6);
}
/** The hand that holds the stick. The middle of the stick is where the fist closed; tilting the wrist or moving the forearm both push it. */
export function createStick() {
  const s = { held: false, fire: false, x: 0, y: 0 }; let cx = 0.5, cy = 0.5, size = 0, shut = 0, open = 0, fireT = 0, fx = 0, fy = 0;
  /** h: described hand or null. */
  s.step = (h, dt) => {
    if (!h) { shut = 0; s.fire = false; fireT = 0; return s; }
    const L = h.landmarks, a = h.aspect || 1, kx = ((L[5].x + L[9].x + L[13].x + L[17].x) / 4) * a, ky = (L[5].y + L[9].y + L[13].y + L[17].y) / 4, e = h.extended, out = [e.index, e.middle, e.ring, e.pinky].filter(Boolean).length, wideOpen = out >= 3 && (e.middle || e.ring);
    size = size ? size + (h.size - size) * Math.min(1, dt * 2) : h.size; open = wideOpen ? open + dt : 0; shut = !wideOpen && !e.middle && !e.ring && !e.pinky ? shut + dt : 0;
    if (s.held && open > 0.22) { s.held = false; s.fire = false; fireT = 0; } if (!s.held && shut > 0.07) { s.held = true; size = h.size; cx = kx; cy = ky; fx = fy = 0; }
    if (!s.held) return s;
    const rx = REACH.x * size, ry = REACH.y * size; let x = (kx - cx) / rx, y = (cy - ky) / ry; // too far: the middle follows, so that coming back answers at once
    if (Math.abs(x) > 1.12) { cx = kx - Math.sign(x) * 1.12 * rx; x = Math.sign(x) * 1.12; } if (Math.abs(y) > 1.12) { cy = ky + Math.sign(y) * 1.12 * ry; y = Math.sign(y) * 1.12; }
    const far = Math.hypot(x - fx, y - fy), k = 1 - Math.exp(-dt * (9 + 90 * far)); fx += (x - fx) * k; fy += (y - fy) * k; // still hand: calm; quick hand: no delay
    s.x = clamp(fx, -1, 1); s.y = clamp(fy, -1, 1); if ((thumbOut(h) > (s.fire ? 0.38 : 0.45) || (e.index && !e.middle && !e.ring)) && !wideOpen) fireT = 0.12; else fireT = Math.max(0, fireT - dt); s.fire = fireT > 0; return s;
  };
  s.release = () => { s.held = s.fire = false; s.x = s.y = 0; shut = open = 0; }; return s;
}

/** Same options as the other games: targets(), onOver(run, why), onPause(why), onThumb(), onRing(progress). */
export function createGame({ root, ga, t, lang, mouse, muted = false, onMute = () => {}, targets = () => ({ record: null, rivals: [] }), onOver = () => {}, onPause = () => {}, onThumb = () => {}, onRing = () => {} }) {
  root.insertAdjacentHTML('afterbegin', HTML); root.classList.add('comete');
  const $ = (c) => root.querySelector('.' + c), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US'), scene = createScene($('g-gl')), sound = createSound(); sound.mute(muted);
  const ZONE = [t('L\'orbite des anneaux', 'The Ring Orbit'), t('La ceinture bleue', 'The Blue Belt'), t('La nébuleuse rose', 'The Pink Nebula'), t('Les géantes de glace', 'The Ice Giants'), t('Le soleil rouge', 'The Red Sun')], nth = (n) => (lang === 'fr' ? `${n}${n === 1 ? 're' : 'e'}` : `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`);
  let S = null, seed = 1, state = 'menu', menu = true, beaten = false, passed = new Set(), popT = 0, clock = 0, aims = { record: null, rivals: [] }, auto = createPilot({ skill: 0.95, noise: () => Math.random() * 2 - 1 }), side = 0, tickAt = 0, shots = 0, showT = 0;

  // ---- Hand → stick
  const hand = { h: null, seen: 0, at: 0 }, stick = createStick(), input = { stick: null, fire: false }, ptr = { u: 0, v: 0, down: false, touch: false, seen: false }, keys = new Set();
  function readInput(dt) {
    const now = performance.now(), h = now - hand.seen < 260 ? hand.h : null; input.stick = null; input.fire = false;
    if (mouse) {
      const kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0), ky = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0); if (kx || ky) { ptr.u = clamp(ptr.u + kx * dt * 1.7, -0.7, 0.7); ptr.v = clamp(ptr.v + ky * dt * 1.7, -0.7, 0.7); ptr.seen = true; }
      if (ptr.seen) { input.stick = scene.point(ptr.u, ptr.v); input.fire = keys.has(' ') || (ptr.touch ? ptr.down && !!S?.target : ptr.down); }
    } else if (h) { stick.step(h, dt); if (stick.held) { input.stick = { x: stick.x, y: stick.y }; input.fire = stick.fire; } } else if (now - hand.seen > 450) stick.release(); else if (stick.held) { input.stick = { x: stick.x, y: stick.y }; input.fire = stick.fire; }
    return { h, now };
  }
  if (mouse) {
    const point = (e) => { const r = root.getBoundingClientRect(); ptr.u = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.v = 1 - ((e.clientY - r.top) / r.height) * 2 + (e.pointerType === 'touch' ? 0.22 : 0); ptr.touch = e.pointerType === 'touch'; ptr.seen = true; };
    root.addEventListener('pointermove', point); root.addEventListener('pointerdown', (e) => { point(e); ptr.down = !e.target.closest('button, a'); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { ptr.down = false; }); addEventListener('blur', () => { ptr.down = false; keys.clear(); });
    addEventListener('keydown', (e) => { if (state !== 'play' || !(e.key === ' ' || e.key.startsWith('Arrow'))) return; e.preventDefault(); keys.add(e.key); }); addEventListener('keyup', (e) => keys.delete(e.key));
  }
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => sound.start());

  // ---- Words on the screen
  const again = (el) => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }, pop = (text, color = '#fff', strong = true) => { const now = performance.now(); if (!strong && now - popT < 700) return; const p = $('g-pop'); p.textContent = text; p.style.color = color; popT = strong ? now : popT; again(p); }, flash = (color) => { const f = $('g-flash'); f.style.background = `radial-gradient(circle, transparent 35%, ${color})`; again(f); };
  const why = (o) => { if (!o) return ''; const secs = (o.left / Math.max(40, S.cruise())), n = lang === 'fr' ? secs.toFixed(1).replace('.', ',') : secs.toFixed(1); return secs < 6 ? t(`Temps écoulé, à ${n} seconde${secs >= 2 ? 's' : ''} de la porte !`, `Out of time, ${n} second${n === '1.0' ? '' : 's'} from the gate!`) : t('Temps écoulé avant la porte suivante.', 'Out of time before the next gate.'); };
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; }, E = Object.fromEntries(['g-score', 'g-mult', 'g-goal', 'g-hint', 'g-place', 'g-zone', 'g-time'].map((k) => [k, $(k)])), way = $('way').firstElementChild;
  function order() {
    if (state !== 'play') return '';
    if (!input.stick) return mouse ? t('Bougez la souris pour piloter', 'Move the mouse to fly') : hand.h && performance.now() - hand.seen < 260 ? t('✊ Fermez le poing pour prendre le manche', '✊ Close your fist to take the stick') : t('✊ Montrez votre poing à la caméra', '✊ Show your fist to the camera');
    if (S.hot) return t('Canon trop chaud !', 'Cannon too hot!'); if (S.t < 6) return mouse ? t('Passez dans les anneaux d\'or', 'Fly through the gold rings') : t('Votre poing est le manche : visez les anneaux d\'or', 'Your fist is the stick: aim for the gold rings');
    if (S.target && shots < 4) return mouse ? (ptr.touch ? '' : t('Appuyez pour tirer', 'Press to fire')) : t('👍 Levez le pouce pour tirer', '👍 Raise your thumb to fire'); return '';
  }
  function hud(now) {
    set(E['g-hint'], order()); set(E['g-score'], num(S.score)); set(E['g-mult'], S.mult > 1 ? `×${S.mult}` : ''); set(E['g-place'], nth(S.place)); set(E['g-zone'], ZONE[S.gates % SECTORS]); const T = Math.max(0, S.time); set(E['g-time'], T < 10 ? (Math.ceil(T * 10) / 10).toFixed(1).replace('.', lang === 'fr' ? ',' : '.') : String(Math.ceil(T))); E['g-time'].classList.toggle('low', T < 6 && state === 'play'); way.style.width = `${100 * clamp(1 - S.toGate / RULES.gate, 0, 1)}%`;
    if (state !== 'play') return set(E['g-goal'], '');
    const r = aims.rivals.filter((x) => x.s >= S.score).sort((a, b) => a.s - b.s)[0], b = aims.record, over = aims.rivals.filter((x) => x.s < S.score && !passed.has(x));
    if (over.length && now - popT > 900) { over.forEach((x) => passed.add(x)); const top = over.sort((a, c) => c.s - a.s)[0]; if (top.s > 800) { pop(t(`Vous dépassez ${top.name} !`, `You passed ${top.name}!`), '#f472b6'); sound.first(); } }
    if (b && !beaten && S.score > b.s && now - popT > 900) { beaten = true; pop(t('🏆 RECORD BATTU !', '🏆 RECORD BEATEN!'), scene.GOLD); sound.record(); }
    set(E['g-goal'], r && !(b && S.score < b.s && b.s < r.s) ? t(`${r.name} : encore ${num(r.s - S.score + 1)}`, `${r.name}: ${num(r.s - S.score + 1)} to go`) : b && S.score <= b.s ? t(`Record : encore ${num(b.s - S.score + 1)}`, `Record: ${num(b.s - S.score + 1)} to go`) : b ? t('🏆 Nouveau record !', '🏆 New record!') : '');
  }

  // ---- What happens in the run
  function onEvent(kind, d) {
    const live = state === 'play';
    if (kind === 'shot') { scene.kick(); if (live) { shots++; sound.shot(); } }
    if (kind === 'spark') { scene.spark(d.it); if (live) sound.spark(); }
    if (kind === 'kill') { const big = d.it.kind === 'foe' || d.it.kind === 'rival'; scene.boom(d.it, d.it.kind === 'foe' ? '#ff5c7a' : d.it.kind === 'rival' ? scene.PAINT[d.it.hue] : d.it.kind === 'mine' ? '#ff9a4a' : '#ff8fd6', big); if (live) { sound.boom(big); pop(d.it.kind === 'foe' ? t(`ENNEMI DÉTRUIT +${num(d.pts)}`, `ENEMY DESTROYED +${num(d.pts)}`) : `+${num(d.pts)}`, d.it.kind === 'foe' ? scene.GOLD : '#fff', d.it.kind === 'foe'); } }
    if (kind === 'ring') { scene.ring(d.it); if (live) { sound.ring(S.chain); pop(t(`TURBO +${num(d.pts)}`, `TURBO +${num(d.pts)}`), scene.GOLD, false); } }
    if (kind === 'pass' && live) { sound.pass(); if (d.place === 1) { pop(t('VOUS ÊTES EN TÊTE !', 'YOU ARE IN THE LEAD!'), scene.GOLD); sound.first(); } else if (d.place % 10 === 0) pop(t(`${nth(d.place)} place !`, `${nth(d.place)} place!`), '#9fe8ff'); }
    if (kind === 'hit') { scene.crash(); if (live) { sound.hit(); flash('rgba(255,30,80,.7)'); const s = String(RULES.cost); pop({ ball: t(`TOUCHÉ ! −${s} s`, `HIT! −${s} s`) }[d.why] || t(`CHOC ! −${s} s`, `CRASH! −${s} s`), scene.RED); } }
    if (kind === 'gate') { scene.gate(); if (live) { sound.gate(); flash('rgba(125,255,214,.45)'); const s = lang === 'fr' ? String(d.s).replace('.', ',') : d.s; pop(t(`PORTE ${d.i} : +${s} s`, `GATE ${d.i}: +${s} s`), '#7dffd6'); setTimeout(() => { if (state === 'play' && performance.now() - popT > 900) pop(ZONE[S.gates % SECTORS], '#9fe8ff', false); }, 1300); } }
    if (kind === 'hot' && live) sound.hot();
    if (kind === 'over') { if (live) { state = 'over'; thumb.armed = false; sound.over(); sound.hum(0, false); onOver(S, d); } else setTimeout(() => { if (state === 'menu') show(seed); }, 1200); }
  }
  function marks() {
    aims = targets(); const list = [], b = aims.record; if (b && b.d > 200) list.push({ dist: b.d, text: `RECORD ${num(b.s)}`, color: scene.GOLD });
    for (const r of aims.rivals.slice(0, 10)) if (r.d > 200) list.push({ dist: r.d, text: `${r.name} ${num(r.s)}`, color: '#ff9fd0' }); scene.setMarks(list);
  }
  /** The show behind the menus: the ship flies by itself, already on its way. */
  function show(s = seed) {
    seed = s; state = 'menu'; S = null; showT = 0; auto = createPilot({ skill: 0.95, noise: () => Math.random() * 2 - 1 }); const P = createPilot({ skill: 1 }), R = createRun({ seed, onEvent: (k, d) => { if (S) onEvent(k, d); } }); for (let i = 0; i < 60 * 7; i++) R.step(1 / 60, P(R, 1 / 60)); S = R; scene.setRun(R); sound.reset(); marks();
  }
  function start(s = seed) { seed = s; beaten = false; passed = new Set(); popT = 0; shots = 0; S = createRecordedRun({ seed, onEvent }); scene.setRun(S); sound.reset(); state = 'play'; lostT = 0; stick.release(); if (ptr.touch) ptr.seen = false; setMenu(false); sound.start(); marks(); }
  function pause(reason) { if (state !== 'play') return; state = 'pause'; thumb.armed = false; sound.hum(0, false); onPause(reason); }
  function resume() { if (state !== 'pause') return; state = 'play'; lostT = 0; stick.release(); S.askResume(); setMenu(false); sound.start(); sound.reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(t('Votre vaisseau vous attend.', 'Your ship is waiting for you.')); });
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
  let press = 0, lostT = 0, last = performance.now();
  /** A drawn fist, for the show and for the mouse. */
  function ghostHand(fire, dt) { press += ((fire ? 1 : 0) - press) * Math.min(1, dt * 16); return GazeAccess.describeHand(GazeAccess.simulatedHand({ x: 0.5, y: 0.5, curl: [1 - press, 1, 1, 1, 1], thumbUp: press > 0.5 }), 'right', 1, GazeAccess.SIM_ASPECT); }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; clock += dt; let shown = null, fire = false;
    const { h } = readInput(dt);
    if (state === 'play') {
      lostT = input.stick ? 0 : lostT + dt; // nobody holds the stick: after a moment everything waits, and nothing is lost
      const go = input.stick ? true : S.t > 0 && lostT < 0.5; if (go) { S.advance(dt, input); if (state === 'play') { sound.play(S); sound.hum(S.speed, true); } } else sound.hum(0, false); if (lostT > 15 && state === 'play') pause(t('Je ne vois plus votre poing.', 'I can\'t see your fist any more.'));
      if (state === 'play' && S.time < 5 && go && clock - tickAt > (S.time < 2.5 ? 0.25 : 0.5)) { tickAt = clock; sound.tick(); } fire = input.fire && !S.hot; shown = mouse ? (ptr.seen ? ghostHand(fire, dt) : null) : h;
    } else { thumbStep(h, now); if (state === 'menu') { S.step(dt, auto(S, dt)); showT += dt; if (showT > 90) show(); } }
    root.classList.toggle('cam-on', !mouse && ga.state !== 'idle'); if (ga.toastEl) ga.toastEl.style.visibility = state === 'play' ? 'hidden' : '';
    const wide = root.clientWidth > 1000; side += ((menu && wide ? 0.12 : 0) - side) * Math.min(1, dt * 4); const waiting = state === 'pause' || (state === 'play' && (lostT >= 0.5 || !(S.t > 0)));
    scene.frame(waiting ? 0 : dt, { hand: shown, fire, held: !!input.stick }, clock, { over: state === 'over', side, wait: waiting, play: state === 'play' }); hud(now);
  }

  // ---- Camera picture and buttons
  HandStage($('g-stage'), { video: 0.85, onHands(hands) { if (hands.length) { hand.h = hands[0]; hand.seen = performance.now(); } }, draw(ctx, hands, box) { const h = hands[0]; if (!h || !stick.held) return; const [x, y] = box.px(h.landmarks[9]); ctx.strokeStyle = stick.fire ? '#ff5c7a' : '#4ade80'; ctx.lineWidth = Math.max(4, box.W / 60); ctx.beginPath(); ctx.arc(x, y, box.W / 8, 0, 7); ctx.stroke(); } });
  const mute = $('g-mute'), face = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; }; face();
  mute.title = t('Son', 'Sound'); mute.setAttribute('aria-label', mute.title); mute.onclick = () => { sound.mute(!sound.muted); face(); onMute(sound.muted); };
  $('g-fs').title = t('Plein écran', 'Full screen'); $('g-fs').setAttribute('aria-label', $('g-fs').title); $('g-fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  setMenu(true); show(seed); requestAnimationFrame(frame);
  return { get S() { return S; }, get state() { return state; }, get seed() { return seed; }, input, hand, stick, show, start, pause, resume, open, marks, setMenu, why, num, sound, scene, get waiting() { return lostT >= 0.5; } };
}
