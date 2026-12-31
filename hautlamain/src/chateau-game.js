// "Castle": what joins the hand, the rules, the picture and the sounds.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createScene } from './chateau-scene.js';
import * as D from './chateau-day.js';
import { CASTLES } from './chateau-words.js';
import { PEOPLE } from './deco-people.js';
const nameOf = Object.fromEntries(PEOPLE.map((p) => [p.id, p.name]));
const { RULES } = D, createPilot = (o) => D.createPilot({ ...o, skill: 1 }); // the show uses the shots that are known to work: these castles forgive nothing

export function createGame(o) {
  const { t, lang } = o, L = lang === 'fr' ? 0 : 1; let kills = 0, killT = 0, scene = null, since = 0; const words = (S) => CASTLES[S.castles[S.n]?.name] || [['', '']], held = () => nameOf[scene.who][L], tip = (S) => (words(S)[1]?.[L] || '').replaceAll('{who}', held());
  return createKit({
    id: 'chateau', hand: 'sling', sling: { gain: 1.75, reach: RULES.reach }, mouseGain: 1.5, act: true, side: 0.16, html: { heart: '❤️', lives: RULES.hearts, left: '<div class="g-balls"></div>', right: '<div class="g-stars"></div>' },
    createScene(c) { scene = createScene(c); return scene; }, warm(S) { S.visit(S.seed % RULES.castles); }, sound: createSound({ tempo: 102, chords: [[45, 57, 60, 64, 69], [43, 55, 59, 62, 67], [41, 57, 60, 65, 69], [40, 56, 59, 64, 68]], pattern: [1, 3, 4, 3, 2, 3, 4, 0], lead: 'square', beat: 2, vol: 0.42 }), createRun: D.createRun, createRecordedRun: D.createRecordedRun, createPilot,
    zones: [t('La colline', 'The hill'), t('La forêt', 'The forest'), t('La neige', 'The snow'), t('Le volcan', 'The volcano'), t('L\'aurore', 'Daybreak')], title: (S) => t(`Château ${S.n + 1}/${RULES.castles}`, `Castle ${S.n + 1}/${RULES.castles}`),
    order(S, K) {
      if (S.phase === 'fly') return S.siege.balls.some((b) => !b.used) && S.stats.powers < 3 ? (S.siege.balls[0].ball0 === 'bomb' ? t('🤏 Pincez : elle explose', '🤏 Pinch: it explodes') : t('🤏 Pincez : elle se divise', '🤏 Pinch: it splits')) : ''; if (S.phase !== 'aim') return '';
      if (S.pull.on) return Math.hypot(S.pull.x, S.pull.y) < RULES.least ? t('Tirez en arrière', 'Pull back') : S.shots < 2 ? t('Ouvrez les doigts pour lancer', 'Open your fingers to launch') : ''; if (S.shots >= 2 && S.shot === 0 && K.clock - since < 9 && tip(S)) return tip(S); return K.scene.aspect < 0.7 && !S.shots ? t('🤏 Pincez et tirez. Plus grand en tournant le téléphone', '🤏 Pinch and pull. Bigger if you turn your phone') : S.shots < 2 ? t('🤏 Pincez, tirez en arrière, ouvrez les doigts', '🤏 Pinch, pull back, open your fingers') : '';
    },
    hud(S, K) {
      K.sound.stretch(K.live && S.pull.on ? Math.min(1, Math.hypot(S.pull.x, S.pull.y) / RULES.reach) : 0); const now = S.phase === 'fly' ? S.shot - 1 : S.shot, sig = S.kinds.join() + now + S.phase; if (K.sig !== sig) { K.sig = sig; K.$('g-balls').innerHTML = S.kinds.map((k, i) => `<i class="${k}${i < S.shot ? ' used' : i === now ? ' now' : ''}"></i>`).join(''); }
      const st = S.stars.join(); if (K.st !== st) { K.st = st; const n = S.stars.reduce((a, b) => a + (b || 0), 0); K.$('g-stars').textContent = n ? `★ ${n}` : ''; } if (K.nm !== S.n) { K.nm = S.n; K.$('g-zone').textContent = ''; }
    },
    onEvent(kind, d, K) {
      const { S, scene, sound, pop, flash, num, live, clock } = K, MATTER = { g: 'glass', w: 'wood', s: 'stone', i: 'metal', x: 'wood', o: 'soft', k: 'metal', q: 'soft', v: 'soft' };
      if (kind === 'launch') { sound.shoot(d.power); kills = 0; }
      if (kind === 'knock') sound.knock(d.a.ball0 || d.b.ball0 ? (d.a.ball0 && d.b.m0 ? MATTER[d.b.m0] : MATTER[d.a.m0] || 'soft') : MATTER[(d.a.m0 && d.b.m0 === 's' ? d.b : d.a).m0] || 'soft', d.p / 22);
      if (kind === 'knock' && d.p > 14) { scene.puff(d.x, d.y, '#e8dccb', 0.9, 1, 0.2); scene.shake(Math.min(0.5, d.p / 70)); }
      if (kind === 'break') { scene.crumble(d.B); sound.smash(MATTER[d.B.m0]); if (d.B.m0 !== 'g' && d.points) scene.rise(`+${d.points}`, d.x, d.y, '#ffe9c4', 0.42); }
      if (kind === 'ghost') { scene.free(d.B); sound.pop(kills); if (clock - killT > 2.5) kills = 0; kills++; killT = clock; scene.rise(`+${num(d.points)}`, d.x, d.y + 0.6, scene.GOLD, d.B.k === 'q' ? 1.2 : 0.75); if (d.B.k === 'q') { sound.boom(); scene.shake(0.8); for (let i = 0; i < 4; i++) scene.burst(d.x, d.y, scene.GOLD, 40, 7, { up: 3 }); if (live && d.left) pop(t('LE ROI S\'ENFUIT !', 'THE KING FLEES!'), scene.GOLD); } if (live && kills > 1 && d.left) pop(kills === 2 ? t('DOUBLE !', 'DOUBLE!') : kills === 3 ? t('TRIPLE !', 'TRIPLE!') : t(`${kills} FANTÔMES !`, `${kills} GHOSTS!`), scene.GOLD); }
      if (kind === 'split') { sound.whoosh(); scene.burst(d.x, d.y, '#7ef0ff', 30, 5); } if (kind === 'boom') { sound.boom(); scene.boom(d.x, d.y); if (live) flash('rgba(255,190,90,.5)'); }
      if (kind === 'crack' && d.B.k === 'q') { sound.knock('soft', 1); scene.rise(t('AÏE !', 'OUCH!'), d.x, d.y + 1.4, '#ffb3c1', 0.7); scene.burst(d.x, d.y, '#ffd24a', 14, 4); } if (kind === 'crack' && d.B.k === 'k') { sound.knock('metal', 1); scene.rise('CLONG', d.x, d.y + 0.8, '#d5def5', 0.5); }
      if (kind === 'oops') { sound.miss(); scene.burst(d.x, d.y, '#ff5c7a', 40, 5); scene.shake(0.5); }
      if (kind === 'weak' && live) sound.tick();
      if (kind === 'won') { sound.win(d.stars); for (let i = 0; i < 5; i++) setTimeout(() => scene.burst(-4 + Math.random() * 8, 5 + Math.random() * 4, ['#ffd24a', '#7ef0ff', '#ff7eb6'][i % 3], 60, 6), i * 190); scene.rise(`+${num(d.gain)}`, 0, 6.5, '#fff', 1.1); if (live) { flash('rgba(255,210,74,.35)'); pop(d.boss ? t('LE ROI EST CHASSÉ !', 'THE KING IS GONE!') + (d.life ? ' +1 ❤️' : '') : '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) + (d.stars === 3 && d.mult > 1 ? `  ×${d.mult}` : ''), scene.GOLD); if (d.life) setTimeout(() => sound.life(), 420); } }
      if (kind === 'lost') { sound.miss(); if (live) { flash('rgba(255,92,122,.4)'); if (d.lives > 0) pop(d.oops ? t(`PARDON, ${held().toUpperCase()} !`, `SORRY, ${held().toUpperCase()}!`) : d.ghosts === 1 ? t('Il en restait un ! On recommence', 'One left! Try again') : t(`Il en restait ${d.ghosts}. On recommence`, `${d.ghosts} left. Try again`), '#ffb3c1'); } }
      if (kind === 'castle') { since = clock; if (live && !S.tries) { if (S.n && S.n % RULES.world === 0) sound.zone(); setTimeout(() => { if (K.live) pop(words(S)[0][L].toUpperCase(), '#fff'); }, S.n ? 120 : 700); } } if (kind === 'over' && d.won && live) sound.record();
    },
    why: (d, S) => (d.won ? t(`Les vingt-cinq châteaux sont libres ! ${S.stats.stars} étoiles sur 75. Personne ne devait y arriver.`, `All twenty-five castles are free! ${S.stats.stars} stars out of 75. Nobody was supposed to manage it.`) : d.oops ? t(`${words(S)[0][0]} : ${held()} n'a pas apprécié.`, `${words(S)[0][1]}: ${held()} was not amused.`) : t(`${words(S)[0][0]} a tenu bon, château ${d.n + 1} sur ${RULES.castles}.`, `${words(S)[0][1]} stood its ground, castle ${d.n + 1} of ${RULES.castles}.`)),
  }, o);
}
