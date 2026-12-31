// "Tick-Tock", for the site around it: which game, its words, its missions.
import { createGame } from '/bombe-game.js';
const MISSIONS = (t) => [
  ['bombs', 1, t('Désamorcer une première bombe', 'Defuse a first bomb')], ['wires', 3, t('Couper 3 bons fils', 'Cut 3 right wires')], ['clean', 2, t('2 bombes sans une erreur', '2 bombs without a mistake')],
  ['places', 1, t('Sauver l\'anniversaire', 'Save the birthday')], ['codes', 3, t('Trouver 3 numéros à la molette', 'Find 3 numbers with the dial')], ['row', 4, t('4 bombes de suite sans erreur', '4 bombs in a row without a mistake')],
  ['last', 1, t('Désamorcer à moins de 1,5 seconde', 'Defuse with less than 1.5 seconds left')], ['places', 2, t('Sauver la pâtisserie', 'Save the bakery')], ['puzzles', 40, t('40 énigmes en une partie', '40 puzzles in one run')],
  ['places', 3, t('Sauver le poulailler', 'Save the hen house')], ['row', 10, t('10 bombes de suite sans erreur', '10 bombs in a row without a mistake')], ['places', 5, t('Sauver la banque : 25 bombes', 'Save the bank: 25 bombs')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'bombe', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 2100, missions: MISSIONS(t), note: (d) => t(`${d} bombe${d > 1 ? 's' : ''}`, `${d} bomb${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[32, t('Nerfs d\'acier', 'Nerves of steel')], [22, t('Chef démineur', 'Head of the bomb squad')], [13, t('Démineur', 'Bomb squad')], [5, t('Bricoleur', 'Handy')], [0, t('Stagiaire', 'Trainee')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'), keys: t('À la souris ou au doigt : touchez, glissez, lâchez.', 'With the mouse or a finger: press, slide, let go.'),
    same: t('avec les mêmes bombes', 'with the same bombs'), practice: t('Bombes d\'entraînement', 'Practice bombs'), onlyDaily: t('Seules les bombes du jour comptent pour le classement.', 'Only the bombs of the day count on the leaderboard.'), playDaily: t('Jouer les bombes du jour', 'Play today\'s bombs'),
    random: t('Des bombes au hasard', 'Random bombs'), daily: t('Les bombes du jour', 'Today\'s bombs'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes bombes.', 'Your best score of the day counts. Everyone gets the same bombs.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Tic-tac ! Tu couperais le bon fil, toi ?`, `${s} points at Tick-Tock! Would you cut the right wire?`),
  },
});
