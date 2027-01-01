// "Tick-Tock": what joins the hand, the rules, the rooms and the sounds. Each puzzle reads the hand its own way: where it points, how many fingers, how it leans, which shape it makes.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createPointer, createCounter, shapeOf } from './kit-hand.js';
import { createScene } from './bombe-scene.js';
import { createRun, createRecordedRun, createPilot, RULES, W, H } from './bombe-run.js';
import { PLACES, HELP } from './bombe-words.js';
import { PEOPLE } from './deco-people.js';
const nameOf = Object.fromEntries(PEOPLE.map((p) => [p.id, p.name])), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = 180 / Math.PI;

/** How far the hand leans, in degrees, to the right on the screen: from the row of knuckles and the axis of the hand together. */
export function leanOf(h) { const L = h.landmarks, k = h.aspect || 1, half = (a) => (a > 90 ? a - 180 : a <= -90 ? a + 180 : a), rx = (L[17].x - L[5].x) * k, ry = L[17].y - L[5].y, ax = ((L[5].x + L[17].x) / 2 - L[0].x) * k, ay = (L[5].y + L[17].y) / 2 - L[0].y; const row = half(Math.atan2(ry, rx) * DEG), axis = half(Math.atan2(ax, -ay) * DEG); return Math.abs(row - axis) > 70 ? axis : (row + axis * 2) / 3; }

export function createGame(o) {
  const { t, lang } = o, L = lang === 'fr' ? 0 : 1, pointer = createPointer({ gain: 1.6, low: 0.55 }), counter = createCounter({ steady: 0.1, lost: 0.2 }), sound = createSound({ tempo: 116, chords: [[45, 57, 60, 64, 69], [45, 57, 60, 63, 68], [41, 56, 60, 65, 68], [40, 56, 59, 64, 68]], pattern: [1, 0, 1, 2, 1, 0, 3, 2], lead: 'square', beat: 2, vol: 0.3 });
  let scene = null, UI = null, card = '', beat = 0, clock = 0, trail = [], held = null, heldT = 0, was = false, shape = 3, next = 3, shapeT = 0, lean = 0, seen = new Set(), helpT = 0, help = '';
  const tick = (hi) => { if (!sound.ok()) return; const n = sound.now(); sound.tone(hi ? 1250 : 940, n, 0.035, { type: 'square', vol: 0.05 }); sound.hiss(n, 0.02, 0.1, 5200); };
  return createKit({
    id: 'bombe', hand: 'panel', html: { heart: '❤️', lives: RULES.hearts }, side: 0.2, sound, createRun, createRecordedRun, createPilot, createScene(c) { scene = createScene(c, { lang, mouse: o.mouse }); return scene; },
    warm(S, pilot) { const n = [2, 6, 11, 16, 20, 13][S.seed % 6], go = () => { S.step(1 / 60, pilot(S, 1 / 60)); S.lives = 3; S.left = Math.max(S.left, 6); }; for (let k = 0; k < 60 * 900 && S.n < n; k++) go(); for (let k = 0; k < 60; k++) go(); },
    zones: PLACES.map((p) => p.name[L]), title: (S) => t(`Bombe ${S.n + 1}`, `Bomb ${S.n + 1}`),
    read(h, dt, K) {
      const I = K.input, S = K.S, m = S?.m, kind = S?.phase === 'play' ? m.kind : ''; I.act = false; clock += dt;
      if (K.mouse) { const p = scene.onPanel(K.ptr.u, K.ptr.v), down = K.ptr.down; I.x = p.x; I.y = p.y; I.on = down; I.shape = down ? 1 : 3; const b = down && p.y < -0.9 ? Math.round(p.x / 2.5) + 1 : -1; if (kind === 'doigts') { I.shape = b >= 0 && b < 3 ? 4 + b : 3; I.on = false; } if (kind === 'mime') { I.shape = b >= 0 && b < 3 ? [2, 3, 5][b] : 0; I.on = false; } if (kind === 'molette') I.x = 1 + clamp((p.x + 5.4) / 10.8, 0, 1) * (m.marks - 1); return; }
      const fresh = h || performance.now() - K.hand.seen > 400; if (fresh) pointer.step(h, dt, scene.aspect); const n = counter.step(h, dt); if (h) { const s = shapeOf(h, shape); if (s !== next) { next = s; shapeT = 0; } else shapeT += dt; if (shapeT >= 0.05) shape = s; lean += (leanOf(h) - lean) * (1 - Math.exp(-dt * 11)); I.x = pointer.x * (W / 2 + 0.6); I.y = pointer.y * (H / 2 + 0.7); trail.push([clock, I.x, I.y]); if (trail.length > 24) trail.shift(); }
      if (pointer.on && !was && trail.length) { let i = trail.length - 1; while (i > 0 && clock - trail[i][0] < 0.1) i--; held = trail[i]; heldT = clock + 0.16; } if (!pointer.on && was && kind === 'prises') { let i = trail.length - 1; while (i > 0 && clock - trail[i][0] < 0.12) i--; if (trail[i]) { held = trail[i]; heldT = clock + 0.1; } } was = pointer.on; if (held && (kind !== 'prises' ? pointer.on || clock < heldT : clock < heldT)) { I.x = held[1]; I.y = held[2]; } else held = null; I.on = pointer.on; I.shape = kind === 'doigts' ? (n ? 3 + n : 3) : shape; if (kind === 'doigts' || kind === 'mime') I.on = false; if (kind === 'molette') { I.x = 1 + clamp((lean + 36) / 72, 0, 1) * (m.marks - 1); I.on = false; }
    },
    draw(c, h, box) { const P = h.landmarks, [ax, ay] = box.px(P[4]), [bx, by] = box.px(P[8]); c.strokeStyle = pointer.on ? '#ffd24a' : '#4ade80'; c.lineWidth = Math.max(4, box.W / 55); c.beginPath(); c.arc((ax + bx) / 2, (ay + by) / 2, box.W / (pointer.on ? 15 : 10), 0, 7); c.stroke(); },
    onStart() { card = ''; trail = []; held = null; was = false; counter.reset(); seen = new Set(); help = ''; },
    order(S, K) { if (K.live && K.waiting) return t('✋ Montrez une seule main', '✋ Show one hand'); if (!K.live || S.phase !== 'play') return ''; return S.clock < helpT ? help : S.left < 5 ? t('Vite !', 'Hurry!') : ''; },
    hud(S, K) {
      UI ||= (() => { K.$('hud').insertAdjacentHTML('beforeend', '<div class="p-vs"><b class="p-icon"></b><div><strong></strong><p></p><em></em></div></div>'); const q = (c) => K.root.querySelector(c); return { vs: q('.p-vs'), icon: q('.p-icon'), big: q('.p-vs strong'), line: q('.p-vs p'), tip: q('.p-vs em') }; })();
      UI.vs.classList.toggle('on', S.phase === 'open' && K.live); const k = `${S.zone} ${S.n}`; if (S.phase === 'open' && k !== card) { card = k; const P = PLACES[S.zone]; UI.icon.textContent = P.icon; UI.big.textContent = P.name[L]; UI.line.textContent = S.n >= 25 ? t('Heures sup : l\'horloge s\'emballe', 'Overtime: the clock runs wild') : P.tip[L]; UI.tip.textContent = t(`Bombes ${S.n + 1} à ${S.n + RULES.shift}. La dernière est énorme, elle rend un cœur.`, `Bombs ${S.n + 1} to ${S.n + RULES.shift}. The last one is huge, and gives a heart back.`); }
      if (K.live && !K.waiting && (S.phase === 'play' || S.phase === 'turn')) { const gap = S.left < 5 ? 0.25 : S.left < 10 ? 0.5 : 1, b = Math.floor(S.left / gap); if (b !== beat) { beat = b; tick(b % 2); } }
    },
    onEvent(kind, d, K) {
      const { S, pop, flash, num, live } = K; scene.event(kind, d); const [bx, by] = scene.at;
      if (kind === 'go') { if (!seen.has(d.kind)) { seen.add(d.kind); help = K.mouse && ['doigts', 'mime', 'molette'].includes(d.kind) ? (d.kind === 'molette' ? t('Glissez de gauche à droite, et restez sur le numéro', 'Slide left and right, and stay on the number') : t('Touchez la bonne case en bas', 'Press the right box below')) : HELP[d.kind][L]; helpT = S.clock + 5.5; } if (sound.ok()) sound.tone(660, sound.now(), 0.09, { type: 'sine', vol: 0.16 }); }
      if (kind === 'cut') sound.snip(); if (kind === 'key') sound.star(d.k); if (kind === 'click') sound.tick(2); if (kind === 'code') sound.knock('metal', 0.9); if (kind === 'mime') sound.pop(d.k); if (kind === 'plug') sound.tick(4); if (kind === 'link') { sound.knock('metal', 0.7); if (sound.ok()) sound.tone(1320, sound.now(), 0.12, { type: 'sine', vol: 0.14 }); } if (kind === 'loose') sound.whoosh(); if (kind === 'pressed') sound.knock('wood', 1);
      if (kind === 'wrong') { if (sound.ok()) { const n = sound.now(); sound.tone(150, n, 0.32, { type: 'sawtooth', vol: 0.16 }); sound.tone(110, n + 0.05, 0.35, { type: 'square', vol: 0.1 }); } if (live) { flash('rgba(255,59,87,.4)'); pop(d.kind === 'rouge' ? t('J\'AVAIS DIT NON !', 'I SAID NO!') : t('RATÉ : −2 s', 'WRONG: −2 s'), '#ffb3c1'); } } if (kind === 'solved') { sound.win(0); scene.rise(`+${num(d.gain)}`, bx + 4, by + 2.4, scene.GREEN, 0.75); }
      if (kind === 'safe') { sound.win(3); scene.rise(`+${num(d.gain)}`, bx, by + 1, scene.GOLD, 1.2); if (live) { flash('rgba(74,222,128,.3)'); setTimeout(() => pop(d.life ? t('LIEU SAUVÉ +1 ❤️', 'PLACE SAVED +1 ❤️') : d.big ? t('LIEU SAUVÉ !', 'PLACE SAVED!') : d.left < 1.5 ? t('IN EXTREMIS !', 'JUST IN TIME!') : d.clean ? t('SANS TREMBLER !', 'STEADY HAND!') : t('DÉSAMORCÉE !', 'DEFUSED!'), d.big || d.life ? scene.GREEN : scene.GOLD), 100); } }
      if (kind === 'boom') { sound.boom(); if (sound.ok()) for (let i = 0; i < 7; i++) sound.hiss(sound.now() + 0.1 + i * 0.07, 0.12, 0.16, 600 + i * 120, 'lowpass'); if (live) { flash('rgba(255,210,74,.7)'); if (d.lives > 0) pop(t('BOUM !', 'BOOM!'), '#fff'); } } if (kind === 'open' && live && S.n) sound.zone();
    },
    why: (d) => t(`La bombe ${d.n + 1} a explosé à l'énigme ${d.i + 1} sur ${d.of}. ${nameOf[d.who][0]} en a partout.`, `Bomb ${d.n + 1} went off on puzzle ${d.i + 1} of ${d.of}. ${nameOf[d.who][1]} is covered in it.`),
  }, o);
}
