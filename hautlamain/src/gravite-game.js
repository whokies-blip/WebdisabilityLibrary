// "Gravity": what joins the hand, the rules, the picture and the sounds.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createScene } from './gravite-scene.js';
import { createRun, createRecordedRun, createPilot, RULES } from './gravite-run.js';
const NEWS = (t) => ({ moon: t('🌑 Une lune : elle tourne, attendez le bon moment', '🌑 A moon: it turns, wait for the right moment'), push: t('🟣 La planète violette repousse la comète', '🟣 The purple planet pushes the comet away'), hole: t('🕳️ Trou noir : il attire très fort', '🕳️ Black hole: it pulls very hard'), gates: t('🌀 Entrez par une porte, sortez par l\'autre', '🌀 Go in through one gate, out through the other'), belt: t('🪨 Des rochers : trouvez le passage', '🪨 Rocks: find the way through') });

export function createGame(o) {
  const { t } = o, news = NEWS(t), WHY = { crash: t('Écrasée sur une planète.', 'Crashed on a planet.'), hole: t('Avalée par le trou noir.', 'Swallowed by the black hole.'), rock: t('Brisée sur un rocher.', 'Smashed on a rock.'), away: t('Perdue dans l\'espace.', 'Lost in space.'), late: t('La comète s\'est éteinte.', 'The comet burned out.') };
  return createKit({
    id: 'gravite', hand: 'sling', sling: { gain: 1.75, reach: RULES.reach }, mouseGain: 1.5, html: { heart: '☄️', lives: RULES.most }, side: 0.24, waits: '',
    createScene, sound: createSound({ tempo: 84, chords: [[45, 57, 60, 64, 71], [41, 57, 60, 64, 69], [48, 55, 59, 64, 67], [43, 55, 59, 62, 69]], pattern: [1, 2, 3, 4, 3, 2, 4, 2], lead: 'sine', beat: 3, vol: 0.5 }), createRun, createRecordedRun, createPilot,
    zones: [t('Le berceau', 'The cradle'), t('Les lagunes', 'The lagoons'), t('Le cœur rouge', 'The red heart'), t('Les jardins', 'The gardens'), t('Les braises', 'The embers')],
    title: (S) => t(`Système ${S.n + 1}`, `System ${S.n + 1}`), tempo: (S) => (S.phase === 'fly' && S.comet && Math.hypot(S.comet.x - S.level.star.x, S.comet.y - S.level.star.y) < S.level.star.r + 1.1 ? 0.42 : 1), // the last moment, slowed down
    order: (S, K) => { const L = S.level; if (S.phase !== 'aim') return ''; if (!S.pull.on) return S.shots < 2 ? t('🤏 Pincez, tirez en arrière, ouvrez les doigts pour lancer', '🤏 Pinch, pull back, open your fingers to launch') : S.tries < 2 && L.kinds[0] ? news[L.kinds[0]] : ''; return Math.hypot(S.pull.x, S.pull.y) < RULES.least ? t('Tirez plus loin', 'Pull further') : S.shots < 2 ? t('Ouvrez les doigts : la comète part à l\'opposé', 'Open your fingers: the comet leaves the other way') : ''; },
    hud(S, K) { K.sound.stretch(K.live && S.pull.on ? Math.min(1, Math.hypot(S.pull.x, S.pull.y) / RULES.reach) : 0); if (K.live && S.phase === 'won') S.systems.work(S.n + 1, 4, () => performance.now()); },
    onEvent(kind, d, K) {
      const { S, scene, sound, pop, flash, num, live } = K;
      if (kind === 'launch') { sound.shoot(d.power); }
      if (kind === 'spark') { scene.burst(...scene.world(d.x, d.y), scene.GOLD, 26, 4); sound.star(d.k * 2); }
      if (kind === 'graze') { scene.rise(t('Frôlée +100', 'Close +100'), ...scene.world(d.x, d.y + 0.5), '#8fe9ff', 0.5); sound.whoosh(); }
      if (kind === 'lap') { scene.rise(t('Tour complet +400', 'Full lap +400'), ...scene.world(d.x, d.y + 1), scene.GOLD, 0.6); sound.life(); }
      if (kind === 'gate') sound.whoosh();
      if (kind === 'weak' && live) sound.tick();
      if (kind === 'lost') { scene.lost(d.why, d.x, d.y); d.why === 'crash' || d.why === 'rock' ? sound.smash('stone') : sound.miss(); if (live) { flash('rgba(255,92,122,.35)'); if (d.lives > 0) pop(WHY[d.why], '#ffb3c1'); } }
      if (kind === 'won') { scene.won(); sound.win(d.all ? 3 : d.first ? 2 : 1); if (d.extra && live) setTimeout(() => sound.life(), 380); const s = S.level.star; scene.rise(`+${num(d.gain)}`, ...scene.world(s.x - 1.2, s.y + (s.y > 0.5 ? -1.7 : 1.3)), '#fff', 0.8); if (live) { flash('rgba(255,210,74,.45)'); pop(d.all && d.first ? t('TIR PARFAIT !', 'PERFECT SHOT!') : d.first ? (d.mult > 1 ? t(`DU PREMIER COUP ×${d.mult}`, `FIRST TRY ×${d.mult}`) : t('DU PREMIER COUP !', 'FIRST TRY!')) : t('ÉTOILE ALLUMÉE', 'STAR LIT'), d.first ? scene.GOLD : '#fff'); } }
      if (kind === 'system' && live && S.n % 3 === 0 && S.n) sound.zone();
    },
    why: (d) => WHY[d.why] || '',
  }, o);
}
