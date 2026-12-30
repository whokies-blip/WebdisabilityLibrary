// "The Potter", for the site around it: which game, its words, its missions.
import { createGame } from '/potier-game.js';
const MISSIONS = (t) => [
  ['pots', 1, t('Vendre un premier vase', 'Sell a first pot')], ['pots', 4, t('Vendre 4 vases en une partie', 'Sell 4 pots in one run')], ['great', 1, t('Un vase à 90 % ou plus', 'A pot at 90% or more')],
  ['quick', 1, t('Finir avec 10 secondes d\'avance', 'Finish with 10 seconds to spare')], ['memory', 1, t('Réussir un vase de mémoire', 'Make a pot from memory')], ['whim', 1, t('Satisfaire un client qui change d\'avis', 'Please a customer who changes their mind')],
  ['streak', 3, t('3 vases de suite à 90 %', '3 pots in a row at 90%')], ['perfect', 1, t('Un chef-d\'œuvre, à 96,5 %', 'A masterpiece, at 96.5%')], ['pots', 8, t('Vendre 8 vases en une partie', 'Sell 8 pots in one run')],
  ['memory', 2, t('2 vases de mémoire en une partie', '2 pots from memory in one run')], ['pots', 12, t('Vendre 12 vases en une partie', 'Sell 12 pots in one run')], ['perfect', 3, t('3 chefs-d\'œuvre en une partie', '3 masterpieces in one run')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'potier', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1500, missions: MISSIONS(t), note: (d) => t(`${d} vase${d > 1 ? 's' : ''}`, `${d} pot${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[12, t('Main d\'or', 'Golden hand')], [9, t('Maître potier', 'Master potter')], [6, t('Potier', 'Potter')], [3, t('Compagnon', 'Journeyman')], [0, t('Apprenti', 'Apprentice')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main ouverte devant la caméra.', 'Hold up one open hand in front of the camera.'), keys: t('À la souris : attrapez la terre et tirez.', 'With the mouse: hold the clay and pull.'),
    same: t('avec les mêmes commandes', 'with the same orders'), practice: t('Commandes d\'entraînement', 'Practice orders'), onlyDaily: t('Seules les commandes du jour comptent pour le classement.', 'Only the orders of the day count on the leaderboard.'), playDaily: t('Jouer les commandes du jour', 'Play the orders of the day'),
    random: t('Des commandes au hasard', 'Random orders'), daily: t('Les commandes du jour', 'The orders of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes commandes.', 'Your best score of the day counts. Everyone gets the same orders.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points au Potier. As-tu la main plus sûre que moi ?`, `${s} points at The Potter. Is your hand steadier than mine?`),
  },
});
