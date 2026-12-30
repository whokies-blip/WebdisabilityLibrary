// "Cut!": what joins the hand, the rules, the picture and the sounds.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createScene } from './coupe-scene.js';
import { createRun, createRecordedRun, createPilot, newsOf, RULES } from './coupe-run.js';

export function createGame(o) {
  const { t } = o; let swept = 0;
  const NEWS = { one: t('☝️ Tranchez la liane d\'un geste rapide de l\'index', '☝️ Slice the vine with a quick flick of your index'), two: t('Deux lianes : la première donne de l\'élan', 'Two vines: the first one makes it swing'), shroom: t('🍄 Le champignon fait rebondir', '🍄 The mushroom makes it bounce'), plank: t('La branche fait glisser', 'The branch makes it slide'), swing: t('Il se balance : attendez le bon moment', 'It is swinging: wait for the right moment'), move: t('🧺 Le panier roule : visez où il sera', '🧺 The basket rolls: aim where it will be'), bubble: t('🫧 La bulle le fait monter. Tranchez-la pour le lâcher', '🫧 The bubble lifts it. Slice it to let go'), thorn: t('Les ronces font éclater le fruit', 'Brambles burst the fruit'), rock: t('🪨 La pierre peut pousser le fruit', '🪨 The rock can push the fruit') };
  const WHY = { ground: t('Le fruit est tombé à côté.', 'The fruit fell beside the basket.'), thorn: t('Les ronces ont fait éclater le fruit.', 'The brambles burst the fruit.'), sky: t('La bulle l\'a emporté trop haut.', 'The bubble carried it too high.'), stuck: t('Le fruit est resté coincé.', 'The fruit got stuck.') };
  return createKit({
    id: 'coupe', hand: 'tip', pointer: { gain: 1.7, low: 0.33 }, html: { heart: '❤️', lives: RULES.hearts, top: '<div class="c-stars"><i></i><i></i><i></i></div>' }, side: 0.24, waits: '',
    map: (p, S, G) => ({ x: p.x * (G.aspect < 0.9 ? 7.4 : 8.6), y: 4.9 + p.y * 5.6 }),
    createScene, sound: createSound({ tempo: 96, chords: [[48, 60, 64, 67, 71], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 55, 59, 62, 67]], pattern: [1, 3, 2, 4, 3, 1, 4, 2], lead: 'triangle', beat: 2, vol: 0.45 }), createRun, createRecordedRun, createPilot,
    zones: [t('La clairière', 'The clearing'), t('Le lagon', 'The lagoon'), t('Le soir', 'The evening'), t('La nuit', 'The night'), t('Les orchidées', 'The orchids')],
    title: (S) => t(`Liane ${S.n + 1}`, `Vine ${S.n + 1}`), tempo: (S) => { const f = S.T.fruit, b = S.level.basket; return S.phase === 'cut' && f.vy < -2 && f.y - b.y < 1.5 && f.y > b.y - 0.2 && Math.abs(f.x - b.x) < 2.4 ? 0.45 : 1; }, // the last moment, slowed down
    order(S, K) { if (S.phase !== 'cut') return ''; if (K.live && K.waiting) return t('☝️ Montrez votre index', '☝️ Show your index finger'); const cut = S.T.ropes.some((r) => r.cut); if (K.live && !cut && S.n < 2 && S.blade.v > 3 && S.blade.v < RULES.sharp) return t('Plus vite, comme un coup de sabre', 'Faster, like the stroke of a sword'); if (S.T.bubble?.on && !S.T.bubble.gone && S.n < 10) return t('Tranchez la bulle pour lâcher le fruit', 'Slice the bubble to drop the fruit'); return !cut && S.tries < 2 ? NEWS[newsOf(S.n)] || '' : ''; },
    hud(S, K) { const l = K.$('c-stars').children; for (let i = 0; i < 3; i++) l[i].classList.toggle('on', i < S.T.got.filter(Boolean).length); if (K.live && S.blade.sharp && performance.now() - swept > 260) { swept = performance.now(); K.sound.whoosh(); } },
    onEvent(kind, d, K) {
      const { S, scene, sound, pop, flash, num, live } = K;
      if (kind === 'cut') { scene.cut(d.i, d.at, d.dx, d.dy); sound.snip(); }
      if (kind === 'pop') { scene.popped(d.x, d.y); sound.pop(); }
      if (kind === 'bubble') sound.star(2);
      if (kind === 'bump') { scene.bump(d.o); if (d.kind === 'shroom') { sound.pop(); scene.burst(d.x, d.y, '#ff9ab0', 14, 4); } else sound.knock(d.kind === 'rock' ? 'stone' : 'wood', Math.min(1, d.v / 9)); }
      if (kind === 'star') { scene.burst(d.x, d.y, scene.GOLD, 28, 4); sound.star(d.n * 2); }
      if (kind === 'lost') { if (d.why === 'thorn' || d.why === 'ground') { scene.splat(d.x, Math.max(-0.1, d.y)); sound.smash('soft'); } else sound.miss(); if (live) { flash('rgba(255,92,122,.4)'); if (d.lives > 0) pop(d.why === 'thorn' ? t('AÏE, LES RONCES !', 'OUCH, BRAMBLES!') : d.why === 'sky' ? t('ENVOLÉ !', 'FLOWN AWAY!') : d.why === 'stuck' ? t('COINCÉ !', 'STUCK!') : t('À CÔTÉ !', 'MISSED!'), '#ffb3c1'); } }
      if (kind === 'won') { sound.win(d.stars); if (d.extra && live) setTimeout(() => sound.life(), 380); for (let i = 0; i < d.stars + 1; i++) scene.burst(d.x + (i - 1.5) * 0.7, d.y + 0.4, [scene.GOLD, '#b6ff7a', '#ff9ad0', '#8ff0ff'][i], 26, 5, { up: 4 }); scene.rise(`+${num(d.gain)}`, d.x, d.y + 1.5, '#fff', 0.75); if (live) { flash('rgba(255,228,92,.35)'); pop(d.extra ? t('PARFAIT +1 ❤️', 'PERFECT +1 ❤️') : d.stars === 3 ? (d.mult > 2 ? t(`PARFAIT ×${d.mult}`, `PERFECT ×${d.mult}`) : t('PARFAIT !', 'PERFECT!')) : d.stars === 2 ? t('BIEN JOUÉ !', 'WELL DONE!') : t('DANS LE PANIER !', 'IN THE BASKET!'), d.stars === 3 ? scene.GOLD : '#fff'); } }
      if (kind === 'level' && live && !d.again && S.n % 3 === 0 && S.n) sound.zone();
    },
    why: (d) => WHY[d.why] || '',
  }, o);
}
