// "Triple Scoop": what joins the hand, the rules, the places and the sounds. Wherever the hand goes, the cone goes.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createGrip } from './kit-hand.js';
import { createScene } from './boule-scene.js';
import { createRun, createRecordedRun, createPilot, RULES } from './boule-run.js';
import { PEOPLE } from './deco-people.js';
const nameOf = Object.fromEntries(PEOPLE.map((p) => [p.id, p.name]));
export const PLACES = [
  { icon: '🏖️', name: ['La plage', 'The beach'], tip: ['Attrapez les boules dans l\'ordre de la bulle, de bas en haut', 'Catch the scoops in the order of the bubble, from the bottom up'] }, { icon: '🎡', name: ['La fête foraine', 'The funfair'], tip: ['Les boules zigzaguent en tombant', 'The scoops zigzag as they fall'] },
  { icon: '⚓', name: ['Le port', 'The harbour'], tip: ['Le vent pousse la tour, et une mouette vole la boule du haut', 'The wind pushes the tower, and a seagull steals the top scoop'] }, { icon: '🌵', name: ['Le désert', 'The desert'], tip: ['Ça fond ! Ne laissez pas la dernière boule attendre', 'It melts! Do not keep the last scoop waiting'] }, { icon: '🚀', name: ['L\'espace', 'Space'], tip: ['Tout flotte, et les tours sont immenses', 'Everything floats, and the towers are huge'] },
];

export function createGame(o) {
  const { t, lang } = o, L = lang === 'fr' ? 0 : 1, grip = createGrip({ gain: 1.55 }), sound = createSound({ tempo: 108, chords: [[48, 60, 64, 67, 72], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]], pattern: [1, 3, 2, 4, 3, 1, 2, 4], lead: 'triangle', beat: 2, vol: 0.34 }); let scene = null, UI = null, card = '', beep = 0;
  const plop = (k, fine) => { if (!sound.ok()) return; const n = sound.now(), f = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 988, 1175][Math.min(11, k)]; sound.tone(f * 0.6, n, 0.12, { type: 'sine', vol: 0.34, to: f }); if (fine) { sound.tone(f * 2, n + 0.05, 0.35, { type: 'sine', vol: 0.16 }); sound.tone(f * 3, n + 0.1, 0.3, { type: 'sine', vol: 0.08 }); } }, splat = () => { if (sound.ok()) { sound.hiss(sound.now(), 0.16, 0.16, 700, 'lowpass'); sound.tone(120, sound.now(), 0.1, { type: 'sine', vol: 0.16, to: 60 }); } };
  return createKit({
    id: 'boule', hand: 'cone', html: { heart: '❤️', lives: RULES.hearts }, side: 0.22, sound, createRun, createRecordedRun, createPilot, createScene(c) { scene = createScene(c); return scene; },
    warm(S, pilot) { const n = [2, 7, 4, 16, 21, 9][S.seed % 6], go = () => { S.step(1 / 60, pilot(S, 1 / 60)); S.lives = 3; S.left = Math.max(S.left, 4); }; for (let k = 0; k < 60 * 1200 && S.n < n; k++) go(); for (let k = 0; k < 60 * 1.6; k++) go(); },
    zones: PLACES.map((p) => p.name[L]), title: (S) => t(`Client ${S.n + 1}`, `Customer ${S.n + 1}`),
    read(h, dt, K) { const I = K.input; I.act = false; I.y = 0; if (K.mouse) { I.x = scene.point(K.ptr.u, K.ptr.v).x; I.on = K.ptr.down; return; } if (h || performance.now() - K.hand.seen > 400) grip.step(h, dt, scene.aspect); if (h) I.x = grip.x * 8.4; I.on = !!h; },
    draw(c, h, box) { const P = h.landmarks, [ax, ay] = box.px(P[5]), [bx, by] = box.px(P[17]), x = (ax + bx) / 2, y = (ay + by) / 2, r = box.W / 11; c.strokeStyle = '#ffd24a'; c.lineWidth = Math.max(4, box.W / 55); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); },
    onStart() { card = ''; beep = 0; },
    order(S, K) {
      if (K.live && K.waiting) return t('✋ Montrez une seule main', '✋ Show one hand'); if (!K.live || S.phase !== 'play') return ''; if (S.full()) return S.stats.served < 4 ? t('Portez-la au client… doucement !', 'Take it to the customer… gently!') : ''; if (S.gull && !S.gull.met) return t('🐦 Écartez-vous de la cible !', '🐦 Get away from the target!'); if (S.n === 0) return K.mouse ? t('Déplacez le cornet sous la boule entourée de vert', 'Move the cone under the scoop with the green ring') : t('✊ Tenez le cornet, glissez-vous sous la boule entourée de vert', '✊ Hold the cone, slide under the scoop with the green ring');
      if (S.zone === 3 && S.melt > 4 && S.tower.length) return t('🥵 Elle fond ! Vite, une autre', '🥵 It is melting! Quick, another'); if (S.wind && S.n < 13) return t('💨 Du vent', '💨 Wind'); if (S.n === 1 && !S.tower.length) return t('La flèche violette montre la prochaine boule', 'The purple arrow shows the next scoop'); if (S.n === 3 && S.tower.length > 2) return t('Plus c\'est haut, plus ça penche : gestes doux', 'The taller, the wobblier: gentle moves'); return S.left / S.time < 0.2 ? t('Vite !', 'Hurry!') : '';
    },
    hud(S, K) {
      UI ||= (() => { K.$('hud').insertAdjacentHTML('beforeend', '<div class="p-vs"><b class="p-icon"></b><div><strong></strong><p></p><em></em></div></div>'); const q = (c) => K.root.querySelector(c); return { vs: q('.p-vs'), icon: q('.p-icon'), big: q('.p-vs strong'), line: q('.p-vs p'), tip: q('.p-vs em') }; })();
      UI.vs.classList.toggle('on', S.phase === 'open' && K.live); const k = `${S.zone} ${S.n}`; if (S.phase === 'open' && k !== card) { card = k; const P = PLACES[S.zone]; UI.icon.textContent = P.icon; UI.big.textContent = P.name[L]; UI.line.textContent = S.n >= 25 ? t('Heures sup : tout se mélange', 'Overtime: anything goes') : P.tip[L]; UI.tip.textContent = t(`Clients ${S.n + 1} à ${S.n + RULES.shift}. Le dernier est gourmand, il vous rend un cœur.`, `Customers ${S.n + 1} to ${S.n + RULES.shift}. The last one is greedy, and gives a heart back.`); }
      if (K.live && !K.waiting && S.phase === 'play' && S.left < 4) { const s = Math.ceil(S.left); if (s !== beep) { beep = s; sound.tick(4 - s); } } else beep = 0;
    },
    onEvent(kind, d, K) {
      const { S, pop, flash, num, live } = K; scene.event(kind, d);
      if (kind === 'scoop') { plop(d.k - 1, d.fine); scene.rise(d.fine ? t(`PILE ! +${num(d.gain)}`, `SPOT ON! +${num(d.gain)}`) : `+${num(d.gain)}`, d.x + (d.x > 4 ? -1.6 : 1.6), d.y + 0.4, d.fine ? scene.GOLD : '#fff', d.fine ? 0.62 : 0.5); if (live && S.row && S.row % 5 === 0) pop(t(`${S.row} PILE AU CENTRE !`, `${S.row} SPOT ON!`), scene.GOLD); }
      if (kind === 'wrong') { sound.miss(); scene.rise(t('BEURK !', 'YUCK!'), d.x, d.y + 1, '#ffb3c1', 0.75); if (live) flash('rgba(255,92,122,.3)'); } if (kind === 'bounce') sound.pop(0); if (kind === 'splat') splat(); if (kind === 'near') sound.whoosh();
      if (kind === 'topple') { sound.miss(); splat(); scene.shake(0.3); if (live) pop(d.why === 'melt' ? t('FONDUE !', 'MELTED!') : t('PATATRAS !', 'OOPS!'), '#ffb3c1'); } if (kind === 'stolen') { sound.miss(); if (live) pop(t('VOLÉE !', 'STOLEN!'), '#ffb3c1'); } if (kind === 'dodged') { sound.star(3); scene.rise(t('ESQUIVÉE !', 'DODGED!'), d.x, d.y + 0.6, scene.GREEN, 0.65); } if (kind === 'cherry') { sound.star(5); scene.rise(t('🍒 +3 s', '🍒 +3 s'), d.x, d.y + 0.8, '#ff9dbb', 0.7); } if (kind === 'ice') { sound.life(); scene.rise(t('🧊 TOUR GELÉE', '🧊 FROZEN TOWER'), d.x, d.y + 0.8, '#bfeaff', 0.7); }
      if (kind === 'gull' && sound.ok()) { const n = sound.now(); for (const k of [0, 0.22]) sound.tone(1500, n + k, 0.18, { type: 'sawtooth', vol: 0.06, to: 950 }); } if (kind === 'wind' && d.w) sound.whoosh(); if (kind === 'full') { sound.life(); } if (kind === 'order' && sound.ok()) { sound.tone(1318, sound.now(), 0.35, { type: 'sine', vol: 0.12 }); sound.tone(1568, sound.now() + 0.12, 0.4, { type: 'sine', vol: 0.1 }); }
      if (kind === 'served') { sound.win(d.clean ? 3 : 1); scene.rise(`+${num(d.gain)}`, d.x - S.order.side * 2, 6, d.clean ? scene.GOLD : '#fff', 1); if (live) { if (d.big) { flash('rgba(74,222,128,.35)'); setTimeout(() => pop(d.life ? t('LIEU TERMINÉ +1 ❤️', 'PLACE DONE +1 ❤️') : t('LIEU TERMINÉ !', 'PLACE DONE!'), scene.GREEN), 120); } else if (d.clean) pop(t('SANS UNE GOUTTE !', 'NOT A DROP!'), scene.GOLD); } }
      if (kind === 'left') { sound.miss(); if (live) { flash('rgba(255,92,122,.45)'); if (d.lives > 0) pop(t('TROP TARD !', 'TOO LATE!'), '#ffb3c1'); } } if (kind === 'open' && live && S.n) sound.zone();
    },
    why: (d) => t(`${nameOf[d.who][0]} est reparti sans sa glace : il avait ${d.k} boule${d.k > 1 ? 's' : ''} sur ${d.of}.`.replace('il avait', 'il y avait'), `${nameOf[d.who][1]} left without ice cream: ${d.k} scoop${d.k === 1 ? '' : 's'} out of ${d.of}.`),
  }, o);
}
