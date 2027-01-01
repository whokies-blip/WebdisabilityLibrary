// "Chain Reaction", for the site around it: which game, its words, its missions, and the film of the longest chain.
import { createGame } from '/domino-game.js';
const MISSIONS = (t) => [
  ['levels', 1, t('Faire sonner la cloche', 'Ring the bell')], ['long', 10, t('Une réaction de 10 pièces', 'A chain of 10 pieces')], ['first', 3, t('3 cloches du premier coup', '3 bells at the first try')],
  ['levels', 4, t('Réussir 4 étagères', 'Solve 4 shelves')], ['pieces', 6, t('Remettre 6 pièces à leur place', 'Put 6 pieces back')], ['springs', 1, t('Faire sauter une bille sur un ressort', 'Bounce a marble on a spring')],
  ['row', 4, t('4 cloches de suite du premier coup', '4 bells in a row at the first try')], ['levels', 8, t('Réussir 8 étagères', 'Solve 8 shelves')], ['long', 18, t('Une réaction de 18 pièces', 'A chain of 18 pieces')],
  ['toppled', 120, t('120 pièces tombées en une partie', '120 pieces toppled in one run')], ['quick', 6, t('6 étagères très rapides', '6 very quick shelves')], ['levels', 12, t('Réussir les 12 étagères du jour', 'Solve all 12 shelves of the day')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'domino', keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1700, missions: MISSIONS(t), note: (d) => t(`${d} étagère${d > 1 ? 's' : ''}`, `${d} ${d > 1 ? 'shelves' : 'shelf'}`),
  /** The button that shares the film stands beside « Play again », only when there is a film. */
  createGame(o) {
    const game = createGame(o), b = Object.assign(document.createElement('button'), { type: 'button', className: 'soft', id: 'film', hidden: true }), acts = document.getElementById('share').parentNode; acts.append(b); const word = () => { b.textContent = t(`🎬 Ma réaction en vidéo (${game.film.best.down} pièces)`, `🎬 Film of my chain (${game.film.best.down} pieces)`); };
    setInterval(() => { const on = game.state === 'over' && !!game.film.best; if (on === !b.hidden) return; b.hidden = !on; if (on) word(); }, 200);
    b.onclick = async () => { const r = await game.film.share(t('reaction-en-chaine', 'chain-reaction'), t('Ma réaction en chaîne, posée à la main', 'My chain reaction, built by hand') + ` ${location.origin}${location.pathname}`); if (r === 'saved') { b.textContent = t('Vidéo enregistrée ✓', 'Video saved ✓'); setTimeout(() => { if (game.film.best) word(); }, 2500); } }; return game;
  },
  titleFor: (_, n) => [[12, t('Maître des dominos', 'Domino master')], [8, t('Ingénieur', 'Engineer')], [5, t('Inventeur', 'Inventor')], [2, t('Bricoleur', 'Tinkerer')], [0, t('Apprenti', 'Apprentice')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Montrez une seule main, ouverte, à la caméra.', 'Show one open hand to the camera.'),
    keys: t('Glissez les pièces avec la souris ou le doigt, puis touchez le domino qui brille.', 'Drag the pieces with the mouse or your finger, then press the glowing domino.'),
    same: t('sur les mêmes étagères', 'on the same shelves'), practice: t('Étagères d\'entraînement', 'Practice shelves'), onlyDaily: t('Seules les étagères du jour comptent pour le classement.', 'Only the shelves of the day count on the leaderboard.'), playDaily: t('Jouer les étagères du jour', 'Play the shelves of the day'),
    random: t('Des étagères au hasard', 'Random shelves'), daily: t('Les étagères du jour', 'Shelves of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes étagères.', 'Your best score of the day counts. Everyone gets the same shelves.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « Réaction en chaîne ». Jusqu'où iront vos dominos ?`, `${s} points on "Chain Reaction". How far will your dominoes go?`),
  },
});
