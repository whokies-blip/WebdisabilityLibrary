// "Ping!": what joins the hand, the rules, the hall and the sounds. The hand is the bat.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createBat } from './kit-hand.js';
import { createScene, FX } from './ping-scene.js';
import { createRun, createRecordedRun, createPilot, RULES } from './ping-run.js';
import { PEOPLE } from './deco-people.js';
import { WORDS } from './ping-words.js';
const nameOf = Object.fromEntries(PEOPLE.map((p) => [p.id, p.name]));

export function createGame(o) {
  const { t, lang } = o, L = lang === 'fr' ? 0 : 1, bat = createBat(), sound = createSound({ tempo: 118, chords: [[45, 57, 60, 64, 69], [48, 55, 60, 64, 67], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]], pattern: [1, 0, 3, 2, 4, 0, 3, 2], lead: 'square', beat: 2, vol: 0.34 }), told = { star: 0, fire: 0, tricks: new Set() }; let scene = null, UI = null, shown = '', hint = '', hintT = 0;
  const say = (text, secs = 3) => { hint = text; hintT = performance.now() + secs * 1000; }, crowd = (k = 1) => { if (!sound.ok()) return; const n = sound.now(); for (let i = 0; i < 9; i++) sound.hiss(n + i * 0.055 + Math.random() * 0.03, 0.16, 0.1 * k, 1500 + Math.random() * 900, 'bandpass'); sound.hiss(n, 0.9, 0.09 * k, 700, 'bandpass'); }, tap = (f, v = 0.25) => { if (sound.ok()) { const n = sound.now(); sound.tone(f, n, 0.07, { type: 'triangle', vol: v, to: f * 0.7 }); sound.hiss(n, 0.03, v * 0.6, 2600, 'bandpass'); } };
  /** Noor's paint: a few blots on the screen, that run and fade. */
  function splash(root) { const box = root.querySelector('.p-paint'); if (!box) return; for (let i = 0; i < 2; i++) { const b = document.createElement('i'); b.style.cssText = `left:${18 + Math.random() * 56}%;top:${22 + Math.random() * 40}%;--c:${['#ff4fa3', '#ffd64f', '#2ec4b6', '#ff7a3c', '#6c5ce7'][Math.floor(Math.random() * 5)]};--s:${(0.75 + Math.random() * 0.6).toFixed(2)};--r:${Math.floor(Math.random() * 360)}deg`; b.addEventListener('animationend', () => b.remove()); box.append(b); } }
  return createKit({
    id: 'ping', hand: 'bat', html: { heart: '❤️', lives: RULES.hearts, left: '<div class="p-fire" aria-hidden="true"><i>★</i><i>★</i><i>★</i></div>', right: '<div class="p-foe"><b></b><span></span></div>' }, side: 0.24, waits: '', sound, createRun, createRecordedRun, createPilot,
    createScene(c) { scene = createScene(c); return scene; }, tempo: () => (scene.slow > 0 ? 0.3 : 1),
    warm(S, pilot) { const n = S.seed % 12, go = () => { S.step(1 / 60, pilot(S, 1 / 60)); S.lives = Math.max(3, S.lives); }; for (let k = 0; k < 60 * 900 && S.n < n; k++) go(); for (let k = 0; k < 60 * 6; k++) go(); },
    zones: [t('Le gymnase', 'The gym'), t('La plage', 'The beach'), t('Le toit', 'The rooftop'), t('Le grand stade', 'The big arena')], title: (S) => t(`Adversaire ${S.n + 1}`, `Opponent ${S.n + 1}`),
    read(h, dt, K) { const I = K.input; I.on = true; I.act = false; if (K.mouse) { const p = scene.point(K.ptr.u, K.ptr.v); I.x = p.x; I.y = p.y; return; } bat.step(h, dt, scene.aspect); if (bat.seen) { I.x = bat.x * 2.95; I.y = 1.2 + bat.y * 1.35; } },
    draw(c, h, box) { const L = h.landmarks, [ax, ay] = box.px(L[5]), [bx, by] = box.px(L[17]); c.strokeStyle = '#4ade80'; c.lineWidth = Math.max(4, box.W / 60); c.beginPath(); c.arc((ax + bx) / 2, (ay + by) / 2, box.W / 8, 0, 7); c.stroke(); },
    onStart() { told.star = told.fire = 0; told.tricks.clear(); hint = ''; hintT = 0; },
    order(S, K) {
      if (K.live && K.waiting) return t('✋ Montrez une seule main', '✋ Show one hand'); if (S.phase === 'intro' || S.phase === 'beaten') return ''; if (!K.live) return ''; if (S.energy >= RULES.energy) return t('🔥 Raquette en feu : donnez un grand coup !', '🔥 Your bat is on fire: hit hard!'); if (performance.now() < hintT) return hint;
      if (S.stats.hits < 3) return t('🏓 Votre main est la raquette : mettez-la dans le cercle', '🏓 Your hand is the bat: put it in the circle'); if (S.star && S.stats.stars < 1) return t('⭐ Balayez vers la gauche ou la droite pour viser l\'étoile', '⭐ Swipe left or right to aim at the star'); if (S.n === 0 && S.stats.points < 2) return t('Placez la balle là où l\'adversaire n\'est pas', 'Put the ball where your opponent is not'); return '';
    },
    hud(S, K) {
      UI ||= (() => { K.$('hud').insertAdjacentHTML('beforeend', '<div class="p-vs"><b class="p-icon"></b><div><strong></strong><p></p><em></em></div></div>'); K.root.insertAdjacentHTML('beforeend', '<div class="p-paint" aria-hidden="true"></div>'); const q = (c) => K.root.querySelector(c); return { fire: [...K.root.querySelectorAll('.p-fire i')], foe: q('.p-foe'), name: q('.p-foe b'), pips: q('.p-foe span'), vs: q('.p-vs'), icon: q('.p-icon'), big: q('.p-vs strong'), line: q('.p-vs p'), tip: q('.p-vs em') }; })();
      const id = S.foe.id, w = WORDS[id], beaten = S.phase === 'beaten', card = S.phase === 'intro' || beaten; UI.fire.forEach((e, i) => e.classList.toggle('on', i < S.energy)); UI.fire[0].parentNode.classList.toggle('full', S.energy >= RULES.energy); UI.vs.classList.toggle('on', card); const key = `${S.n} ${S.hp} ${beaten}`; if (key === shown) return; shown = key; UI.name.textContent = nameOf[id][L]; UI.pips.innerHTML = Array.from({ length: S.foe.hp }, (_, i) => `<i class="${i < S.foe.hp - S.hp ? 'won' : ''}"></i>`).join(''); UI.icon.textContent = w.icon; UI.big.textContent = nameOf[id][L]; UI.line.textContent = (beaten ? w.lost : w.hello)[L]; UI.tip.textContent = beaten ? '' : `${w.trick[L]} : ${w.tip[L].toLowerCase()}`.replace(' :', L ? ':' : '\u00a0:');
    },
    onEvent(kind, d, K) {
      const { S, pop, flash, live } = K; scene.event(kind, d);
      if (kind === 'hit') { tap(520 + Math.min(12, d.rally) * 26, 0.34 + 0.2 * d.power); if (d.superb) { sound.boom(); sound.shoot(1); if (live) { pop('SMASH !'.replace(' ', L ? '' : '\u00a0'), scene.GOLD); flash('rgba(255,210,74,.55)'); } } else if (live && d.rally && d.rally % 10 === 0) pop(t(`${d.rally} ÉCHANGES !`, `${d.rally} SHOTS!`), '#7ef0ff'); }
      if (kind === 'bounce' && !d.ghost) tap(d.out ? 240 : 880, d.out ? 0.2 : 0.13); if (kind === 'foehit') { tap(430, 0.24); if (d.trick) { sound.whoosh(); if (d.trick === 'paint') splash(K.root); if (d.trick === 'heavy') sound.knock('soft', 1); if (d.trick === 'laser') sound.tone(1500, sound.ok() ? sound.now() : 0, 0.18, { type: 'sawtooth', vol: 0.06, to: 300 }); } }
      if (kind === 'trick' && live && !told.tricks.has(d.id + S.n)) { told.tricks.add(d.id + S.n); const w = WORDS[d.id]; pop(`${w.icon} ${w.trick[L].toUpperCase()}`, FX[d.trick]); say(w.tip[L], 3.5); }
      if (kind === 'starred') { sound.star(d.energy * 2); if (live) scene.rise(d.energy >= RULES.energy ? '🔥' : `⭐ ${d.energy}/3`, d.x, 1.1, scene.GOLD, 0.6); if (d.energy >= RULES.energy) sound.life(); }
      if (kind === 'cactus') sound.knock('soft', 1);
      if (kind === 'point') { if (d.mine) { sound.win(1); crowd(1); if (live && d.why !== 'super') pop(d.rally >= 9 ? t('QUEL ÉCHANGE !', 'WHAT A RALLY!') : t('POINT !', 'POINT!'), scene.GREEN); } else { sound.miss(); if (live) { flash('rgba(255,92,122,.42)'); if (S.lives > 0) pop(d.why === 'out' ? t('DEHORS !', 'OUT!') : d.why === 'cactus' ? t('AÏE, LE CACTUS !', 'OUCH, THE CACTUS!') : t('RATÉ !', 'MISSED!'), '#ffb3c1'); if (d.why === 'out') say(t('Trop à côté : frappez la balle plus au centre', 'Too wide: hit the ball nearer the middle'), 3); } } }
      if (kind === 'beaten') { setTimeout(() => { sound.win(d.clean ? 3 : 2); crowd(1.6); }, 120); if (live) { flash('rgba(74,222,128,.35)'); pop(d.clean ? t('SANS FAUTE !', 'FLAWLESS!') : t('VICTOIRE !', 'YOU WIN!'), d.clean ? scene.GOLD : '#fff'); if (d.clean) setTimeout(() => sound.life(), 480); } }
      if (kind === 'foe' && live && S.n) { if (S.n % 3 === 0) sound.zone(); }
    },
    why: (d) => { const n = nameOf[d.id][L]; return d.why === 'out' ? t(`La dernière balle est sortie. ${n} salue le public.`, `The last ball went out. ${n} bows to the crowd.`) : d.why === 'cactus' ? t('Le cactus a eu le dernier mot.', 'The cactus had the last word.') : t(`${n} vous a eu avec « ${WORDS[d.id].trick[0]} ».`, `${n} got you with "${WORDS[d.id].trick[1]}".`); },
  }, o);
}
