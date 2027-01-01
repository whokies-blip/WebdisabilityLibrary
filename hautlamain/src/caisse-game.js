// "Order up!": what joins the hand, the rules, the restaurants and the sounds. The hand points at a key; a pinch presses it.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createPointer } from './kit-hand.js';
import { createScene } from './caisse-scene.js';
import { createRun, createRecordedRun, createPilot, whoAt, nextKey, RULES, W, H } from './caisse-run.js';
import { PLACES } from './caisse-menu.js';
import { TIPS } from './caisse-words.js';
import { PEOPLE } from './deco-people.js';
const nameOf = Object.fromEntries(PEOPLE.map((p) => [p.id, p.name]));

export function createGame(o) {
  const { t, lang } = o, L = lang === 'fr' ? 0 : 1, pointer = createPointer({ gain: 1.62, low: 0.55 }), sound = createSound({ tempo: 112, chords: [[45, 57, 61, 64, 68], [42, 57, 61, 64, 66], [47, 57, 62, 66, 69], [40, 56, 59, 62, 68]], pattern: [1, 0, 3, 2, 4, 0, 2, 3], lead: 'triangle', beat: 2, vol: 0.32 }); let scene = null, UI = null, beep = 0, trail = [], clock = 0, was = false, held = null, heldT = 0, card = '';
  const bip = (f, len = 0.07, vol = 0.09, type = 'square') => { if (sound.ok()) sound.tone(f, sound.now(), len, { type, vol }); }, till = () => { if (!sound.ok()) return; const n = sound.now(); sound.hiss(n, 0.07, 0.3, 2600, 'bandpass'); [1568, 2093, 2637].forEach((f, i) => sound.tone(f, n + 0.06 + i * 0.05, 0.42, { type: 'sine', vol: 0.15 })); };
  return createKit({
    id: 'caisse', hand: 'till', html: { heart: '❤️', lives: RULES.hearts }, side: 0.2, sound, createRun, createRecordedRun, createPilot,
    createScene(c) { scene = createScene(c, { lang }); scene.ahead = whoAt; return scene; },
    warm(S, pilot) { const n = [1, 7, 13, 25, 19, 8][S.seed % 6], go = () => { S.step(1 / 60, pilot(S, 1 / 60)); S.lives = 3; S.left = Math.max(S.left, 3); }; for (let k = 0; k < 60 * 900 && S.n < n; k++) go(); for (let k = 0; k < 60 * 0.75; k++) go(); },
    zones: PLACES.map((p) => p.name[L]), title: (S) => t(`Client ${S.n + 1}`, `Customer ${S.n + 1}`),
    read(h, dt, K) {
      const I = K.input; I.act = false; clock += dt; if (K.mouse) { const p = scene.onTill(K.ptr.u, K.ptr.v); I.x = p.x; I.y = p.y; I.on = K.ptr.down; return; }
      if (h || performance.now() - K.hand.seen > 400) pointer.step(h, dt, scene.aspect); if (h) { I.x = W / 2 + pointer.x * (W / 2 + 0.4); I.y = H / 2 - pointer.y * (H / 2 + 0.5); trail.push([clock, I.x, I.y]); if (trail.length > 24) trail.shift(); }
      if (pointer.on && !was && trail.length) { let i = trail.length - 1; while (i > 0 && clock - trail[i][0] < 0.1) i--; held = trail[i]; } was = pointer.on; if (pointer.on) heldT = clock + 0.08; if (held && clock < heldT) { I.x = held[1]; I.y = held[2]; } else held = null; I.on = pointer.on; // closing the fingers moves the hand a little: the key is the one from just before
    },
    draw(c, h, box) { const P = h.landmarks, [ax, ay] = box.px(P[4]), [bx, by] = box.px(P[8]); c.strokeStyle = pointer.on ? '#ffd24a' : '#4ade80'; c.lineWidth = Math.max(4, box.W / 55); c.beginPath(); c.arc((ax + bx) / 2, (ay + by) / 2, box.W / (pointer.on ? 15 : 10), 0, 7); c.stroke(); },
    onStart() { trail = []; held = null; was = false; beep = 0; card = ''; },
    order(S, K) {
      if (K.live && K.waiting) return t('✋ Montrez une seule main', '✋ Show one hand'); if (!K.live || S.phase === 'open' || S.phase === 'enter') return ''; if (S.phase === 'pay') { if (S.wrong) return t('Recomptez !', 'Count again!'); return S.stats.paid < 2 ? t('Donnez la différence, puis « Rendre »', 'Give the difference, then "Give"') : ''; } if (S.phase !== 'order') return '';
      if (S.wrong) return S.wrong.extra.length ? t('Corrigez les lignes rouges', 'Fix the red lines') : t('Il manque quelque chose', 'Something is missing'); if (S.n < 2 && S.ticket.length && nextKey(S)?.k === 'send') return t('Tout y est ? « Envoyer », en bas à droite', 'All there? "Send", bottom right'); if (S.n === 0) return !S.ticket.length ? (K.mouse ? t('Touchez le plat demandé', 'Press the dish they ask for') : t('👉 Pointez le plat, 🤏 pincez pour appuyer', '👉 Point at the dish, 🤏 pinch to press')) : t('Un plat en trop ? « Corriger »', 'One too many? "Undo"');
      const tip = TIPS[S.n]; if (tip && S.clock < 5 && S.n % RULES.shift) return tip[L]; return S.left / S.time < 0.25 ? t('Vite !', 'Hurry!') : '';
    },
    hud(S, K) {
      UI ||= (() => { K.$('hud').insertAdjacentHTML('beforeend', '<div class="p-vs"><b class="p-icon"></b><div><strong></strong><p></p><em></em></div></div>'); const q = (c) => K.root.querySelector(c); return { vs: q('.p-vs'), icon: q('.p-icon'), big: q('.p-vs strong'), line: q('.p-vs p'), tip: q('.p-vs em') }; })();
      UI.vs.classList.toggle('on', S.phase === 'open' && K.live); const k = `${S.zone} ${S.n}`; if (S.phase === 'open' && k !== card) { card = k; const P = PLACES[S.zone], tip = TIPS[Math.min(30, S.n)]; UI.icon.textContent = P.icon; UI.big.textContent = P.name[L]; UI.line.textContent = tip ? tip[L] : ''; UI.tip.textContent = t(`Clients ${S.n + 1} à ${S.n + RULES.shift}. Le dernier commande gros.`, `Customers ${S.n + 1} to ${S.n + RULES.shift}. The last one orders big.`); }
      if (K.live && !K.waiting && (S.phase === 'order' || S.phase === 'pay') && S.left < 4) { const s = Math.ceil(S.left); if (s !== beep) { beep = s; sound.tick(4 - s); } } else beep = 0;
    },
    onEvent(kind, d, K) {
      const { S, pop, flash, num, live } = K; scene.event(kind, d); const C = scene.spot;
      if (kind === 'add') bip(880); if (kind === 'opt') bip(d.on ? 988 : 740); if (kind === 'tab') bip(587, 0.05, 0.07); if (kind === 'cut') bip(440, 0.08); if (kind === 'coin' && sound.ok()) { sound.tone(1900 + 60 * d.v, sound.now(), 0.16, { type: 'sine', vol: 0.12 }); } if (kind === 'nope') bip(196, 0.14, 0.1); if (kind === 'again') sound.pop(1);
      if (kind === 'order' && sound.ok()) { const n = sound.now(); sound.tone(1318, n, 0.35, { type: 'sine', vol: 0.12 }); sound.tone(1046, n + 0.14, 0.4, { type: 'sine', vol: 0.1 }); } if (kind === 'hide') sound.whoosh(); if (kind === 'pay') till();
      if (kind === 'change') { if (sound.ok()) { const n = sound.now(); sound.tone(520, n, 0.14, { vol: 0.2 }); sound.tone(390, n + 0.13, 0.22, { vol: 0.2 }); } if (live) flash('rgba(225,29,72,.28)'); } if (kind === 'wrong') { sound.miss(); if (live) flash('rgba(255,92,122,.35)'); }
      if (kind === 'served') { till(); sound.star(Math.min(10, d.row)); scene.rise(`+${num(d.gain)}`, C.x + 1.4, C.top + 2.6, d.clean ? scene.GOLD : '#fff', 0.95); if (live) { if (d.big) { sound.win(3); flash('rgba(74,222,128,.35)'); setTimeout(() => pop(d.life ? t('SERVICE TERMINÉ +1 ❤️', 'SHIFT DONE +1 ❤️') : t('SERVICE TERMINÉ !', 'SHIFT DONE!'), scene.GREEN), 120); } else if (d.row && d.row % 5 === 0) pop(t(`${d.row} SANS ERREUR !`, `${d.row} WITHOUT A MISTAKE!`), scene.GOLD); else if (d.left > 0.62) pop(t('ÉCLAIR !', 'LIGHTNING!'), '#7ef0ff'); } }
      if (kind === 'left') { sound.miss(); if (live) { flash('rgba(255,92,122,.45)'); if (d.lives > 0) pop(t('TROP TARD !', 'TOO LATE!'), '#ffb3c1'); } } if (kind === 'open' && live && S.n) sound.zone();
    },
    why: (d) => t(`${nameOf[d.who][0]} est reparti le ventre vide. Vous avez servi ${d.d} client${d.d > 1 ? 's' : ''}.`, `${nameOf[d.who][1]} left on an empty stomach. You served ${d.d} customer${d.d === 1 ? '' : 's'}.`),
  }, o);
}
