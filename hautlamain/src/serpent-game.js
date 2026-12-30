// "The Snake" as a block to put in a page: camera, pictures, sound and words, for the two ways to play: alone, or in the great arena of the network. Same face to the page as fil-game.js, plus setMode().
import { createRun, createRecordedRun, createPilot, RULES, LEVELS, KINDS } from './serpent-run.js';
import { createNet } from './serpent-net.js';
import { createScene } from './serpent-scene.js';
import { createSound } from './serpent-sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), REACH = 0.45, STILL = 0.17; // in palms: the finger moves this far around its own place
const HTML = `<canvas class="g-gl"></canvas><div class="g-flash"></div>
  <div class="hud"><div class="left"><div class="g-lives"><i>💚</i><i>💚</i><i>💚</i></div><div class="g-rank"></div><div class="g-mult"></div></div>
    <div class="top"><div class="g-score">0</div><div class="g-goal"></div></div>
    <div class="right"><div class="g-floors"></div><div class="g-zone"></div><ol class="g-top"></ol><canvas class="g-map" width="220" height="220"></canvas></div>
    <div class="g-pop"></div><div class="g-hint" role="status"></div></div>
  <div class="cam"><div class="g-stage"></div></div><div class="tools"><button type="button" class="g-mute"></button><button type="button" class="g-fs">⛶</button></div>`;

/** A finger that points the way. Only its movement counts: move it to the right and the snake goes right, wherever the hand is. Its centre follows the hand, so there is nothing to set up and no need to come back. */
export function createStick() {
  const g = { x: 0, y: 0, on: false }; let size = 0, fx = 0, fy = 0, cx = 0, cy = 0, rx = 0, ry = 0;
  /** h: described hand or null. */
  g.step = (h, dt) => {
    if (!h) { g.on = false; return g; } const p = h.landmarks[8], a = h.aspect || 1, x = p.x * a, y = p.y; size = size ? size + (h.size - size) * Math.min(1, dt * 1.5) : h.size;
    if (!g.on || Math.hypot(x - rx, y - ry) > 1.6 * size) { g.on = true; fx = cx = x; fy = cy = y; cx -= g.x * REACH * size; cy += g.y * REACH * size; } rx = x; ry = y; // the hand comes back, or a bad picture: the snake keeps its way
    const far = Math.hypot(x - fx, y - fy) / size, k = 1 - Math.exp(-dt * (9 + 120 * far)); fx += (x - fx) * k; fy += (y - fy) * k; g.move((fx - cx) / size, (cy - fy) / size, (dx, dy) => { cx += dx * size; cy -= dy * size; });
    cx = clamp(cx, 0.12 * a, 0.88 * a); cy = clamp(cy, 0.1, 0.9); return g; // near the edge of the picture there is no room left to push: being there is enough
  };
  /** The same with a thumb on a phone, in shares of its reach. */
  g.move = (x, y, slide) => { const l = Math.hypot(x, y); if (l > REACH) slide(x - (x / l) * REACH, y - (y / l) * REACH); if (l > STILL) { g.x = x / l; g.y = y / l; } };
  g.face = (x, y) => { g.x = x; g.y = y; }; g.reset = () => { g.on = false; g.x = g.y = 0; }; return g;
}
/** Same options as the other games: targets(), onOver(run, why), onPause(why), onThumb(), onRing(progress); and code(): the player's code, for the arena. */
export function createGame({ root, ga, t, lang, mouse, muted = false, onMute = () => {}, targets = () => ({ record: null, rivals: [] }), onOver = () => {}, onPause = () => {}, onThumb = () => {}, onRing = () => {}, onTop = () => {}, code = () => '' }) {
  root.insertAdjacentHTML('afterbegin', HTML); root.classList.add('serpent');
  const $ = (c) => root.querySelector('.' + c), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US'), scene = createScene($('g-gl')), sound = createSound(), touch = matchMedia('(pointer: coarse)').matches; sound.mute(muted);
  const ZONE = [t('Le jardin', 'The garden'), t('Le lagon', 'The lagoon'), t('Les braises', 'The embers'), t('La banquise', 'The ice field'), t('Le cosmos', 'The cosmos')];
  let mode = 'solo', W = null, seed = 1, state = 'menu', menu = true, beaten = false, passed = new Set(), popT = 0, clock = 0, aims = { record: null, rivals: [] }, pilots = [], side = 0, lostT = 0, taken = false, showT = 0, wanted = '', jump = true, watch = null;
  const noise = () => Math.random() * 2 - 1, alone = () => mode === 'solo';

  // ---- Fingers → ways
  const seen = { h: null, at: -1e9 }, stick = createStick(), keys = new Set(), mousePos = { x: 0, y: 0, on: false }, KEYS = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }; let finger = null;
  /** Moves the stick. true: somebody is steering. */
  function readInput(dt) {
    if (!mouse) { const h = performance.now() - seen.at < 320 ? seen.h : null; stick.step(h, dt); return !!h; }
    let kx = 0, ky = 0; for (const k of keys) { kx += KEYS[k][0]; ky += KEYS[k][1]; } if (kx || ky) { stick.on = true; const l = Math.hypot(kx, ky); stick.face(kx / l, ky / l); mousePos.on = false; }
    else if (mousePos.on) { const S = mode === 'net' ? N.me : W?.snakes[0]; if (S) { const [x, y] = scene.screen(S.x, S.y), dx = mousePos.x - x, dy = y - mousePos.y, l = Math.hypot(dx, dy); if (l > 16) { stick.on = true; stick.face(dx / l, dy / l); } } }
    return stick.on || touch;
  }
  if (mouse) {
    const at = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    root.addEventListener('pointerdown', (e) => { if (e.target.closest('button, a')) return; const [x, y] = at(e); if (e.pointerType === 'mouse') Object.assign(mousePos, { x, y, on: true }); else finger = { id: e.pointerId, cx: x, cy: y }; });
    addEventListener('pointermove', (e) => { const [x, y] = at(e); if (e.pointerType === 'mouse') return void Object.assign(mousePos, { x, y, on: true }); if (finger?.id !== e.pointerId) return; const u = 90; stick.on = true; stick.move((x - finger.cx) / u, (finger.cy - y) / u, (dx, dy) => { finger.cx += dx * u; finger.cy -= dy * u; }); });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (finger?.id === e.pointerId) finger = null; }); addEventListener('keydown', (e) => { if (state === 'play' && KEYS[e.code]) { keys.add(e.code); e.preventDefault(); } }); addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  }
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => sound.start());

  // ---- Words on the screen
  const again = (el) => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }, pop = (text, color = '#fff') => { const p = $('g-pop'); p.textContent = text; p.style.color = color; popT = performance.now(); again(p); }, flash = (color) => { const f = $('g-flash'); f.style.background = `radial-gradient(circle, transparent 35%, ${color})`; again(f); };
  const WHY = { wall: t('Vous avez touché le mur.', 'You hit the wall.'), self: t('Vous vous êtes mordu la queue.', 'You bit your own tail.'), rock: t('Un rocher était sur votre route.', 'A rock was in your way.') }, why = (o) => (o ? WHY[o.why] || '' : '');
  const guest = (S) => (S.name ? (S.robot ? `🤖 ${S.name}` : S.name) : t(`Invité ${S.id}`, `Guest ${S.id}`)), set = (el, v) => { if (el.textContent !== v) el.textContent = v; }, E = Object.fromEntries(['g-score', 'g-mult', 'g-goal', 'g-hint', 'g-floors', 'g-zone', 'g-rank', 'g-top'].map((k) => [k, $(k)])), hearts = [...$('g-lives').children], map = $('g-map').getContext('2d');
  function order(seen) {
    if (state !== 'play') return ''; const lost = !seen && !mouse;
    if (mode === 'net') { if (N.state === 'back') return t('Connexion perdue, on revient…', 'Connection lost, coming back…'); if (N.state !== 'play') return t('On rejoint l\'arène…', 'Joining the arena…'); if (lost) return t('✋ Montrez votre index à la caméra', '✋ Show your index finger to the camera'); const S = N.me; if (netT < 7) return mouse ? t('Le serpent suit la souris', 'The snake follows the mouse') : t('Bougez l\'index : le serpent part dans ce sens', 'Move your index finger: the snake goes that way'); if (netT < 14) return t('Frôlez un autre serpent pour accélérer, sans le toucher', 'Skim another snake to speed up, without touching it'); return netT < 20 ? t('Barrez la route aux autres : ils deviennent des fruits', 'Cut the others off: they turn into fruit') : S.near > 0.3 ? t('Accélération !', 'Speed up!') : ''; }
    if (lost) return t('✋ Montrez votre index à la caméra', '✋ Show your index finger to the camera'); if (!taken) return mouse ? touch ? t('Glissez le doigt : le serpent part dans ce sens', 'Swipe: the snake goes that way') : t('Bougez la souris, ou les flèches : le serpent la suit', 'Move the mouse, or use the arrows: the snake follows') : t('Bougez l\'index : le serpent part dans ce sens', 'Move your index finger: the snake goes that way');
    if (W.snakes[0].stun > 0) return ''; if (W.eaten < 3) return t('Mangez les fruits, sans toucher ni le mur ni votre queue', 'Eat the fruit, without touching the wall or your tail'); if (W.stats.cuts === 0 && W.fruits.some((f) => f.kind === KINDS.scissors)) return t('Les ciseaux raccourcissent votre queue', 'Scissors shorten your tail'); return W.stats.gold === 0 && W.fruits.some((f) => f.kind === KINDS.gold) ? t('La pomme d\'or ne reste que quelques secondes', 'The golden apple only stays a few seconds') : '';
  }
  function hud(now, seen) {
    set(E['g-hint'], order(seen)); const live = state === 'play', S = mode === 'net' ? N.me : W.snakes[0];
    if (mode === 'solo') {
      set(E['g-score'], num(W.score)); const mult = Math.min(5, 1 + Math.floor(W.combo / 4)); set(E['g-mult'], mult > 1 ? `×${mult}` : ''); E['g-mult'].style.opacity = W.comboT > 1.4 || W.comboT <= 0 ? 1 : 0.35 + 0.65 * Math.abs(Math.sin(now / 90)); hearts.forEach((h, i) => h.classList.toggle('off', i >= W.lives)); set(E['g-floors'], `${((S.len + S.more) / 10).toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} m`); set(E['g-zone'], ZONE[W.level % LEVELS]);
      if (!live) return set(E['g-goal'], ''); const r = aims.rivals.filter((x) => x.s >= W.score).sort((a, b) => a.s - b.s)[0], b = aims.record, over = aims.rivals.filter((x) => x.s < W.score && !passed.has(x));
      if (over.length && now - popT > 900) { over.forEach((x) => passed.add(x)); const top = over.sort((a, c) => c.s - a.s)[0]; if (top.s > 400) { pop(t(`Vous dépassez ${top.name} !`, `You passed ${top.name}!`), '#f472b6'); sound.life(); } } if (b && !beaten && W.score > b.s && now - popT > 900) { beaten = true; pop(t('🏆 RECORD BATTU !', '🏆 RECORD BEATEN!'), scene.GOLD); sound.record(); }
      return set(E['g-goal'], r && !(b && W.score < b.s && b.s < r.s) ? t(`${r.name} : encore ${num(r.s - W.score + 1)}`, `${r.name}: ${num(r.s - W.score + 1)} to go`) : b && W.score <= b.s ? t(`Record : encore ${num(b.s - W.score + 1)}`, `Record: ${num(b.s - W.score + 1)} to go`) : b ? t('🏆 Nouveau record !', '🏆 New record!') : '');
    }
    if (mode === 'net') { set(E['g-rank'], N.me && N.rank ? t(`${N.rank}${N.rank === 1 ? 'er' : 'e'} sur ${N.total}`, `No. ${N.rank} of ${N.total}`) : ''); set(E['g-floors'], N.me ? `${((N.me.len + N.me.more) / 10).toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} m` : ''); set(E['g-zone'], ''); set(E['g-goal'], live && N.people ? t(`${N.people} joueur${N.people > 1 ? 's' : ''} en ligne`, `${N.people} player${N.people > 1 ? 's' : ''} online`) : ''); }
  }
  function top() { // the arena: the ten longest, and a small map
    E['g-top'].replaceChildren(...N.top.slice(0, 8).map((r, i) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); const me = r.id === N.me?.id; s.textContent = `${i + 1}. ${me ? t('Vous', 'You') : guest(r)}`; b.textContent = (r.len / 10).toFixed(1).replace('.', lang === 'fr' ? ',' : '.'); li.className = me ? 'me' : ''; li.append(s, b); return li; })); onTop(N);
    map.clearRect(0, 0, 220, 220); map.fillStyle = 'rgba(10,8,32,.6)'; map.strokeStyle = 'rgba(255,92,122,.9)'; map.lineWidth = 4; map.beginPath(); map.arc(110, 110, 104, 0, 7); map.fill(); map.stroke(); N.top.forEach((r, i) => { map.fillStyle = i ? 'rgba(255,255,255,.75)' : scene.GOLD; map.beginPath(); map.arc(110 + r.x * 100, 110 - r.y * 100, i ? 5 : 8, 0, 7); map.fill(); }); if (N.me) { map.fillStyle = scene.GREEN; map.beginPath(); map.arc(110 + (N.me.x / N.R) * 100, 110 - (N.me.y / N.R) * 100, 9, 0, 7); map.fill(); }
  }

  // ---- What happens in the run
  function onEvent(kind, d) {
    const live = state === 'play', me = d.S;
    if (kind === 'eat') { scene.burst(d.f.x, d.f.y, d.gold ? scene.GOLD : ['#ff5c7a', '#ffa53c', '#ff4f8a', '#a56bff'][d.f.id % 4], d.gold ? 34 : 14, d.gold ? 7 : 4.5); if (live) { if (d.gold) { sound.gold(); if (alone()) pop(`+${num(d.pts)}`, scene.GOLD); } else sound.eat(d.combo || 1); if (alone() && d.combo > 3 && d.combo % 4 === 0 && d.combo <= 16) pop(`×${Math.min(5, 1 + d.combo / 4)}`, '#7dffd6'); } }
    if (kind === 'cut') { scene.burst(d.f.x, d.f.y, '#9fe8ff', 26, 6); if (live) { sound.cut(); if (d.lose > 0.5) pop(`✂️ −${(d.lose / 10).toFixed(1).replace('.', lang === 'fr' ? ',' : '.')} m`, '#9fe8ff'); } }
    if (kind === 'crash') { scene.burst(d.x, d.y, '#fff', 30, 7); scene.shake(0.6); scene.hurt(1); if (live) { sound.crash(); flash('rgba(255,30,80,.7)'); if (d.lives > 0) pop(d.why === 'self' ? t('Mordu !', 'Bitten!') : d.why === 'rock' ? t('Rocher !', 'Rock!') : t('Le mur !', 'The wall!'), scene.RED); } }
    if (kind === 'level') { if (live) { pop(ZONE[d.n % LEVELS], '#9fe8ff'); sound.level(); } scene.setLook(d.n % LEVELS); }
    if (kind === 'dead') { scene.shatter(me); scene.shake(0.7); if (live) sound.crash(); }
    if (kind === 'over') { scene.shatter(me); if (live) { state = 'over'; thumb.armed = false; sound.near(0); sound.over(); onOver(W, d); } else setTimeout(() => { if (state === 'menu') show(seed); }, 2200); }
    if (kind === 'round') setTimeout(() => { if (state === 'menu') show(seed); }, 1800);
  }

  // ---- The arena
  let netT = 0; const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/arena`;
  const N = createNet({ url, code, size: () => scene.window(1), onEvent(kind, d) {
    const live = state === 'play' && mode === 'net', near = (o) => N.me ? clamp(1.1 - Math.hypot(o.x - N.me.x, o.y - N.me.y) / 14, 0, 1) : 0.4;
    if (kind === 'in') { if (!d.back) { jump = true; netT = 0; watch = null; stick.face(N.me.hx, N.me.hy); if (live) { sound.beep(true); } } wanted = ''; }
    if (kind === 'bite' && live) sound.eat(1 + Math.floor((N.me.len % 11)), d.f.v > 2 ? 0.7 : 0.38);
    if (kind === 'gone' && d.S.age > 0.5) { const k = near(d.S); if (k > 0) { scene.shatter(d.S); if (live) sound.pop(k); } } if (kind === 'top' && mode === 'net') top();
    if (kind === 'closed' && live) pop(t('Cette arène est fermée. En voici une autre.', 'This arena is closed. Here is another one.'));
    if (kind === 'dead' && mode === 'net') { if (d.S) { watch = { x: d.S.x, y: d.S.y, h: scene.window(1.15)[1] }; scene.shatter(d.S); } scene.shake(0.9); scene.hurt(1); if (live) { state = 'over'; thumb.armed = false; flash('rgba(255,30,80,.7)'); sound.crash(); sound.near(0); sound.over(); overT = 0; onOver(null, { mode, ...d, name: d.by ? guest(d.by) : '', rank: N.rank, total: N.total, meters: d.len / 10 }); } }
    if (kind === 'lost' && live) { state = 'over'; sound.near(0); onOver(null, { mode, lost: true }); }
  } }); let overT = 0;

  function marks() { aims = targets(); }
  /** The show behind the menus: the game plays by itself. */
  function show(s = seed) {
    seed = s; state = 'menu'; showT = 0; watch = null; if (mode !== 'net') N.leave(); const n = alone() ? 1 : 4; let live = false; pilots = Array.from({ length: n }, () => createPilot({ skill: n === 1 ? 0.95 : 0.8, noise })); const ev = onEvent;
    W = createRun({ seed: n === 1 ? seed : Math.floor(Math.random() * 1e9), players: n, onEvent: (k, d) => { if (live) ev(k, d); } }); if (n === 1) for (let i = 0; i < 60 * 40 && !(W.eaten >= 16) && !W.over; i++) W.step(1 / 60, [pilots[0](W.snakes[0], W, 1 / 60)]); live = true; scene.setLook(W.level % LEVELS, true); sound.reset(); marks();
  }
  function start(s = seed) {
    beaten = false; passed = new Set(); popT = 0; taken = false; lostT = 0; watch = null; stick.reset(); finger = null; mousePos.on = false; sound.reset(); sound.start(); state = 'play'; setMenu(false);
    if (alone()) { seed = s; W = createRecordedRun({ seed, onEvent }); scene.setLook(0, true); marks(); } else { E['g-top'].replaceChildren(); netT = 0; N.join({ arena: wanted }); }
  }
  function pause(reason) { if (state !== 'play') return; if (mode === 'net') { N.leave(); state = 'over'; sound.near(0); onOver(null, { mode, left: true }); return; } state = 'pause'; thumb.armed = false; sound.near(0); onPause(reason); }
  function resume() { if (state !== 'pause') return; state = 'play'; lostT = 0; setMenu(false); sound.start(); sound.reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(t('Le serpent vous attend.', 'The snake is waiting for you.')); if (mode === 'net') N.leave(); } });
  function setMenu(on) { menu = on; root.classList.toggle('menu', on); }
  /** 'solo', or 'net' (arena: the code of a friend's arena). */
  function setMode(m, o = {}) { if (state === 'play') return; mode = m; wanted = o.arena || ''; for (const k of ['solo', 'net']) root.classList.toggle(`m-${k}`, k === m); show(seed); }

  /** Opens the camera and waits for its first pictures. false: no camera, or not allowed. */
  async function open(onWait = () => {}) {
    if (mouse) return true; if (ga.state === 'idle') { try { await ga.start(); } catch { /* the page says it */ } }
    for (let i = 0; i < 400 && ga.state !== 'running'; i++) { if (ga.state === 'idle') return false; if (!i) onWait(); await new Promise((r) => setTimeout(r, 80)); }
    return ga.state === 'running';
  }

  // ---- Thumbs up, held for 0.9 s: play, without touching anything
  const thumb = { since: 0, armed: true };
  function thumbStep(h, now) {
    const up = h?.gesture === 'thumbs-up'; if (!up) { thumb.since = 0; if (h || now - seen.at > 500) thumb.armed = true; } else if (thumb.armed && menu) thumb.since ||= now;
    const p = up && thumb.since ? clamp((now - thumb.since) / 900, 0, 1) : 0; onRing(p); if (p >= 1) { thumb.since = 0; thumb.armed = false; onThumb(); }
  }

  // ---- One picture
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (dt <= 0) return; clock += dt; const steering = readInput(dt), live = state === 'play'; let lead = 0;
    if (live && alone()) {
      if (stick.x || stick.y) taken = true; lostT = steering || mouse ? 0 : lostT + dt; // no hand: everything waits for it, and nothing is lost
      if (lostT < 0.5 && taken) { W.advance(dt, stick); lead = W.snakes[0].stun > 0 ? 0 : W.lead * W.snakes[0].speed; if (state === 'play') sound.play(W.level); } if (lostT > 15) pause(t('Je ne vois plus votre main.', 'I can\'t see your hand any more.'));
    } else if (mode === 'net' && state !== 'menu') {
      netT += dt; let want = stick; if (live && !steering && !mouse && N.me) { lostT += dt; if (lostT > 0.5) { want = { x: N.me.hx * 0.2 - N.me.hy, y: N.me.hy * 0.2 + N.me.hx }; } } else lostT = 0; // no hand: the snake goes round in circles instead of running into something
      N.step(dt, live ? want : null); if (live && N.me) { sound.play(3); sound.near(N.me.near); } if (state === 'over' && (overT += dt) > 45 && N.state !== 'off') { N.leave(); show(seed); }
    } else if (state === 'menu') { showT += dt; W.step(dt, W.snakes.map((S, i) => (S.alive ? pilots[i](S, W, dt) : null))); if (showT > 100) show(seed); }
    if (state !== 'play') thumbStep(now - seen.at < 260 ? seen.h : null, now); else onRing(0);
    root.classList.toggle('cam-on', !mouse && ga.state !== 'idle'); if (ga.toastEl) ga.toastEl.style.visibility = live ? 'hidden' : ''; const wide = root.clientWidth > 1000; side += ((menu && wide ? 0.05 : 0) - side) * Math.min(1, dt * 4);
    const frozen = live && alone() && (lostT >= 0.5 || !taken), o = { t: W?.t, menu, side };
    if (mode === 'net' && (N.me || watch || (live && N.others.size))) {
      const S = N.me, zoom = 1 + Math.min(0.9, (S ? S.len : 0) / 160); if (S) o.eye = { x: S.x + S.hx * 1.4, y: S.y + S.hy * 1.0, h: scene.window(zoom)[1] }; else o.eye = watch || { x: 0, y: 0, h: 9 }; o.jump = jump; jump = false; o.disc = N.R; o.big = false; o.mouth = S; o.fruits = N.fruits.values(); scene.setLook(4);
      const list = [...N.others.values()]; o.snakes = [...list.map((q) => ({ S: q, f: q.fast * 0.8, name: guest(q), color: q.robot ? '#c9c3ea' : '#fff' })), ...(S ? [{ S, f: Math.max(S.near * 0.5, S.fast), name: '' }] : [])]; o.lights = S ? [S] : []; o.aims = S && live ? [{ x: S.x, y: S.y, dx: S.tx, dy: S.ty, on: steering, skin: S.skin }] : [];
    } else {
      if (mode === 'net' && live) { W.step(dt, W.snakes.map((S, i) => (S.alive ? pilots[i % pilots.length](S, W, dt) : null))); if (W.over) { const ps = pilots; W = createRun({ seed: Math.floor(Math.random() * 1e9), players: 4 }); pilots = ps.length > 3 ? ps : Array.from({ length: 4 }, () => createPilot({ skill: 0.8, noise })); } }
      const on = W.snakes.filter((S) => S.alive); o.big = true; o.follow = live && alone() ? W.snakes[0] : null; o.rocks = W.rocks; o.fruits = W.fruits; o.lights = on; for (const f of W.fruits) f.age = (f.age || 0) + dt;
      o.snakes = on.map((S) => ({ S, lead, f: S.safe > 0 && alone() ? 2 : Math.max(S.fast || 0, (alone() ? 0 : S.near || 0) * 0.6) })); const S = on[0]; o.aims = live && alone() && S ? [{ x: S.x, y: S.y, dx: stick.x || S.hx, dy: stick.y || S.hy, on: steering, skin: S.skin }] : [];
    }
    scene.frame(state === 'pause' || frozen ? Math.min(dt, 0.004) : dt, o, clock); hud(now, steering);
  }

  // ---- Camera picture and buttons
  HandStage($('g-stage'), { video: 0.85, skeleton: false, onHands(hands) { if (hands[0]) { seen.h = hands[0]; seen.at = performance.now(); } }, draw(ctx, hands, box) {
    const h = performance.now() - seen.at < 260 ? seen.h : null; if (!h) return; const [x, y] = box.px(h.landmarks[8]), r = box.W / 26; ctx.strokeStyle = scene.skin(mode === 'net' && N.me ? N.me.skin : 0); ctx.lineCap = 'round'; ctx.lineWidth = r * 0.7; ctx.beginPath(); ctx.moveTo(...box.px(h.landmarks[5])); for (const k of [6, 7, 8]) ctx.lineTo(...box.px(h.landmarks[k])); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); if (stick.x || stick.y) { ctx.beginPath(); ctx.moveTo(x + stick.x * r * 1.6, y - stick.y * r * 1.6); ctx.lineTo(x + stick.x * r * 4, y - stick.y * r * 4); ctx.stroke(); }
  } });
  const mute = $('g-mute'), face = () => { mute.textContent = sound.muted ? '🔇' : '🔊'; }; face();
  mute.title = t('Son', 'Sound'); mute.setAttribute('aria-label', mute.title); mute.onclick = () => { sound.mute(!sound.muted); face(); onMute(sound.muted); };
  $('g-fs').title = t('Plein écran', 'Full screen'); $('g-fs').setAttribute('aria-label', $('g-fs').title); $('g-fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.());
  setMenu(true); setMode('solo'); requestAnimationFrame(frame);
  return { get S() { return W; }, get state() { return state; }, get seed() { return seed; }, get mode() { return mode; }, get arena() { return N.arena; }, signed: () => !!code(), net: N, stick, seen, show, start, pause, resume, open, marks, setMenu, setMode, why, num, sound, scene, get waiting() { return lostT >= 0.5 || !taken; } };
}
