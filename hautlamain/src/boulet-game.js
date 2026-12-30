// "The Wrecking Ball": what joins the hand, the rules, the picture and the sounds.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createScene } from './boulet-scene.js';
import { createRun, createRecordedRun, createPilot, RULES } from './boulet-run.js';
const HARD = { brick: 'stone', concrete: 'stone', glass: 'glass', barrel: 'metal', safe: 'metal' };

export function createGame(o) {
  const { t } = o, secs = (S) => Math.max(0, Math.ceil(S.left)); let lastTick = 0, lastKnock = 0;
  return createKit({
    id: 'boulet', hand: 'tip', pointer: { gain: 1.7, low: 0.33 }, html: { heart: '🏠', lives: RULES.hearts, top: '<div class="b-time"><i></i><b></b></div>' }, side: 0.26, waits: '',
    map: (p, S, G) => ({ x: Math.max(RULES.left, Math.min(RULES.right, p.x * (G.aspect < 0.9 ? 8 : 9.6))), y: RULES.low + ((p.y + 1) / 2) * (RULES.high - RULES.low) }),
    createScene, sound: createSound({ tempo: 104, chords: [[40, 52, 59, 64, 67], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [38, 54, 57, 62, 66]], pattern: [1, 3, 2, 4, 1, 3, 4, 2], lead: 'square', beat: 4, vol: 0.4 }), createRun, createRecordedRun, createPilot,
    zones: [t('Au petit matin', 'Early morning'), t('En plein midi', 'High noon'), t('Au coucher du soleil', 'At sunset'), t('De nuit', 'By night')],
    title: (S) => t(`Chantier ${S.n + 1}`, `Site ${S.n + 1}`), tempo: (S) => (S.phase === 'won' && S.wait > RULES.won - 0.45 ? 0.35 : 1),
    order(S, K) {
      if (S.phase !== 'work') return ''; if (K.live && K.waiting) return t('☝️ Montrez votre index', '☝️ Show your index finger'); if (S.n === 0 && S.up === S.tall) return t('☝️ L\'index déplace la grue : donnez de l\'élan à la boule', '☝️ Your index moves the crane: get the ball swinging'); if (S.n === 0) return t('Tout doit tomber sous la ligne', 'Everything must fall below the line');
      if (S.left < 10 && S.up) return t(`Vite, encore ${S.up} !`, `Quick, ${S.up} left!`); if (S.up && S.up <= 2) return t(S.up > 1 ? 'Plus que 2 morceaux !' : 'Plus qu\'un morceau !', S.up > 1 ? 'Only 2 pieces left!' : 'Only one piece left!'); if (S.n === 1 && S.site.near.length) return t('🏠 Le voisin habite là : ne le touchez pas avec la boule', '🏠 The neighbour lives there: keep the ball away'); if (S.n === 4 && S.near.length > 1) return t('Un voisin de chaque côté : petits élans', 'A neighbour on each side: small swings'); return '';
    },
    hud(S, K) { const s = S.phase === 'work' ? secs(S) : 0, k = Math.max(0, Math.min(1, S.left / S.site.secs)), b = K.$('b-time'); b.lastChild.textContent = S.phase === 'work' ? String(s) : ''; b.firstChild.style.transform = `scaleX(${S.phase === 'work' ? k.toFixed(3) : 0})`; b.classList.toggle('low', S.phase === 'work' && s <= 10); if (K.live && !K.waiting && S.phase === 'work' && s <= 5 && s !== lastTick) { lastTick = s; K.sound.tick(); } },
    onEvent(kind, d, K) {
      const { S, scene, sound, pop, flash, num, live } = K;
      if (kind === 'knock') { const now = performance.now(); if (now - lastKnock < 45) return; lastKnock = now; const m = d.a?.m0 || d.b?.m0; sound.knock(d.ball ? 'metal' : HARD[m] || 'stone', Math.min(1, d.p / 26)); if (d.ball && d.p > 12) { scene.shake(Math.min(0.5, d.p / 70)); scene.burst(d.x, d.y, '#ffe0a0', 12, 5); } else if (d.p > 9 && d.y < 0.4) scene.puff(d.x, 0.2, '#cfc6bf', 1.3, 1, 0.4); }
      if (kind === 'crack') scene.puff(d.x, d.y, '#d8cfc8', 0.8, 1, 0.3);
      if (kind === 'break' || kind === 'away') { if (kind === 'break') { scene.crumble(d.B); sound.smash(HARD[d.B.m0]); } if (d.B.m0 === 'safe') { scene.rise(`💰 +${num(d.points)}`, d.x, d.y + 0.6, scene.GOLD, 0.85); sound.star(8); } else scene.rise(`+${num(d.points)}`, d.x, d.y + 0.3, '#fff', 0.42); if (live && (d.combo === 6 || d.combo === 10 || d.combo === 15)) { pop(d.combo > 9 ? t(`TOUT S'ÉCROULE ×${d.combo}`, `IT ALL COMES DOWN ×${d.combo}`) : t(`QUEL COUP ! ×${d.combo}`, `WHAT A HIT! ×${d.combo}`), scene.GOLD); sound.star(d.combo); } }
      if (kind === 'boom') { scene.boom(d.x, d.y, 0.8); sound.boom(); }
      if (kind === 'ouch') { scene.ouch(d.o); scene.rise(['😡', '😱', '🤬'][S.lives % 3], d.o.x, d.o.h * 2 + 1, '#fff', 1.5); sound.miss(); if (live) { flash('rgba(255,92,122,.5)'); if (d.lives > 0) pop(t('AÏE, LE VOISIN !', 'OUCH, THE NEIGHBOUR!'), '#ffb3c1'); } }
      if (kind === 'won') { sound.win(d.clean ? 3 : 1); if (live) { flash('rgba(74,222,128,.4)'); pop(d.extra ? t('TERRAIN RASÉ +1 🏠', 'ALL CLEAR +1 🏠') : d.clean ? (d.mult > 2 ? t(`TRAVAIL PROPRE ×${d.mult}`, `CLEAN JOB ×${d.mult}`) : t('TRAVAIL PROPRE !', 'CLEAN JOB!')) : t('TERRAIN RASÉ !', 'ALL CLEAR!'), d.clean ? scene.GOLD : '#fff'); if (d.extra) setTimeout(() => sound.life(), 380); } const x = S.site.blocks[0].x; scene.rise(`+${num(d.gain)}`, x, 5.2, '#fff', 0.9); for (let i = 0; i < 3; i++) scene.burst(x + (i - 1) * 2.2, 2.4, [scene.GOLD, scene.GREEN, '#7ef0ff'][i], 30, 5, { up: 4 }); }
      if (kind === 'lost') { sound.miss(); if (live) { flash('rgba(255,92,122,.4)'); if (d.lives > 0) pop(d.left === 1 ? t('IL RESTAIT UN MORCEAU !', 'JUST ONE PIECE LEFT!') : t('TEMPS ÉCOULÉ', 'TIME IS UP'), '#ffb3c1'); } }
      if (kind === 'site' && live && S.n % 3 === 0 && S.n) sound.zone();
    },
    why: (d) => (d.why === 'near' ? t('Le voisin a appelé la mairie.', 'The neighbour called the town hall.') : d.left === 1 ? t('Il restait juste un morceau !', 'There was just one piece left!') : t(`Il restait ${d.left} morceaux.`, `There were ${d.left} pieces left.`)),
  }, o);
}
