// "Chain Reaction": what joins the hand, the rules, the picture and the sounds.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createFilm } from './kit-film.js';
import { createScene } from './domino-scene.js';
import { createRun, createRecordedRun, createPilot, RULES } from './domino-run.js';
const SCALE = [0, 2, 4, 7, 9];

export function createGame(o) {
  const { t } = o, sound = createSound({ tempo: 84, chords: [[48, 55, 60, 64, 71], [45, 57, 60, 64, 67], [41, 57, 60, 65, 72], [43, 55, 59, 62, 69]], pattern: [1, 0, 3, 2, 0, 4, 3, 0], lead: 'triangle', beat: 4, vol: 0.32 }), film = createFilm({ sound, mark: location.hostname }), known = new Set(); let canvas = null, last = null;
  const NEWS = { d: t('🤏 Attrapez le domino en bas, posez-le dans le trou', '🤏 Pinch the domino below, put it in the gap'), b: t('La bille roule jusqu\'aux dominos suivants', 'The marble rolls to the next dominoes'), r: t('La rampe attrape la bille et la renvoie', 'The ramp catches the marble and sends it back'), s: t('Le ressort fait sauter la bille par-dessus le trou', 'The spring throws the marble over the gap') };
  const api = createKit({
    id: 'domino', hand: 'pinch', pointer: { gain: 1.7, low: 0.42 }, html: { heart: '❤️', lives: RULES.hearts, top: '<div class="d-count"></div>' }, side: 0.24, waits: '', sound,
    map: (p, S, G) => ({ x: p.x * Math.min(G.wide / 2, 8.4), y: S.view[0] + (p.y * S.view[1]) / 2 }),
    createScene(c) { canvas = c; const s = createScene(c), f = s.frame; s.frame = (...a) => { f(...a); film.frame(canvas); }; return s; }, createRun, createRecordedRun, createPilot,
    zones: [t('L\'atelier', 'The workshop'), t('La chambre', 'The bedroom'), t('Le salon', 'The living room'), t('Le grenier, la nuit', 'The attic at night')],
    title: (S) => t(`Étagère ${S.n + 1}`, `Shelf ${S.n + 1}`), // the last moment before the bell, slowed down
    tempo: (S) => (S.phase === 'run' && S.T.bodies.some((b, i) => b.im && S.T.moved.has(i) && Math.abs(b.x - S.level.bell[0]) < 1.5 && Math.abs(b.y - S.level.bell[1] - 0.5) < 0.6) ? 0.5 : 1),
    order(S, K) {
      if (S.phase !== 'place') return ''; if (K.live && K.waiting) return t('✋ Montrez une seule main', '✋ Show one hand'); if (S.held) return S.n < 2 ? (S.held.spot ? t('Ouvrez les doigts pour la poser', 'Open your fingers to put it down') : t('Amenez-la au-dessus d\'une étagère', 'Bring it above a shelf')) : '';
      if (S.ready()) return S.n < 4 || S.tries ? t('👉 Poussez d\'un coup sec le domino qui brille', '👉 Flick the glowing domino') : ''; if (S.tries >= 2) return t('Les places claires sont une aide', 'The pale shapes show you where'); const k = S.level.miss.map((i, j) => (S.put[j] ? '' : S.level.pieces[i][0])).find((q) => q && !known.has(q)); return k ? NEWS[k] : '';
    },
    hud(S, K) { K.set('d-count', S.phase === 'place' ? '' : `${S.count?.() || 0} / ${S.level.pieces.filter((p) => p[0] === 'd' || p[0] === 'b').length}`); },
    onEvent(kind, d, K) {
      const { S, scene, pop, flash, num, live } = K;
      if (kind === 'grab') sound.tick(3); if (kind === 'back') sound.tick(0);
      if (kind === 'put') { known.add(d.k); scene.put(d); sound.knock('wood', 0.7); }
      if (kind === 'flick') { sound.whoosh(); scene.burst(d.x, d.y, scene.GOLD, 16, 3); last = null; if (live) film.start(canvas); }
      if (kind === 'topple') { scene.topple(d); if (sound.ok()) { const n = d.n - 1; sound.tone(sound.midi(62 + SCALE[n % 5] + 12 * Math.min(2, Math.floor(n / 5) % 4)), sound.now(), 0.42, { vol: 0.17 }); } sound.knock('wood', 0.25); }
      if (kind === 'hit' && d.a !== 'd') sound.knock('stone', Math.min(0.5, d.v / 12)); if (kind === 'spring') { scene.spring(d); sound.pop(2); }
      if (kind === 'bell') { scene.ringBell(); if (sound.ok()) for (const [f, v, l] of [[1318, 0.3, 1.6], [2637, 0.14, 1.1], [3520, 0.07, 0.8]]) sound.tone(f, sound.now(), l, { type: 'sine', vol: v, soft: 0.002 }); }
      if (kind === 'won') { last = { rank: 1000 + d.down, down: d.down }; sound.win(d.first ? 3 : 1); if (d.extra && live) setTimeout(() => sound.life(), 380); scene.rise(`+${num(d.gain)}`, d.x, d.y + 1.3, '#fff', 0.75); if (live) { flash('rgba(255,228,92,.35)'); pop(d.extra ? t('DU PREMIER COUP +1 ❤️', 'FIRST TRY +1 ❤️') : d.first ? (d.mult > 2 ? t(`DU PREMIER COUP ×${d.mult}`, `FIRST TRY ×${d.mult}`) : t('DU PREMIER COUP !', 'FIRST TRY!')) : t('DING !', 'DING!'), d.first ? scene.GOLD : '#fff'); } }
      if (kind === 'lost') { last = { rank: d.down, down: d.down }; sound.miss(); if (live) { flash('rgba(255,92,122,.35)'); if (d.lives > 0) pop(d.all - d.down <= 4 ? t('PRESQUE !', 'SO CLOSE!') : t('ÇA S\'ARRÊTE LÀ !', 'IT STOPPED!'), '#ffb3c1'); } }
      if (kind === 'level' || kind === 'over') film.stop(last); if (kind === 'level' && live && !d.again && S.n % 3 === 0 && S.n) sound.zone();
    },
    onStart() { film.clear(); }, why: () => t('La réaction s\'est arrêtée avant la cloche.', 'The chain stopped before the bell.'),
  }, o);
  return Object.assign(api, { film });
}
