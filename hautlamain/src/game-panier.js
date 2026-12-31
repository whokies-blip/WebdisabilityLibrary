// "Hoops!", for the site around it: which game, its words, its missions.
import { createGame } from '/panier-game.js';
const MISSIONS = (t) => [
  ['baskets', 1, t('Marquer un premier panier', 'Score a first basket')], ['rounds', 1, t('Réussir un premier défi', 'Win a first challenge')], ['swish', 3, t('3 paniers sans toucher le cercle', '3 baskets without touching the rim')],
  ['streak', 3, t('3 paniers de suite : en feu !', '3 baskets in a row: on fire!')], ['bank', 2, t('2 paniers avec la planche', '2 baskets off the board')], ['baskets', 20, t('20 paniers en une partie', '20 baskets in one run')],
  ['gold', 1, t('Marquer avec le ballon d\'or', 'Score with the golden ball')], ['clean', 1, t('Un défi sans rater un seul tir', 'A challenge without a single miss')], ['rounds', 4, t('4 défis en une partie', '4 challenges in one run')],
  ['buzzer', 1, t('Marquer au buzzer', 'Score at the buzzer')], ['streak', 8, t('8 paniers de suite', '8 baskets in a row')], ['rounds', 10, t('10 défis en une partie', '10 challenges in one run')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'panier', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1600, missions: MISSIONS(t), note: (d) => t(`${d} défi${d > 1 ? 's' : ''}`, `${d} challenge${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[14, t('Légende du panier', 'Hoops legend')], [9, t('Star', 'Star')], [5, t('Tireur d\'élite', 'Sharpshooter')], [2, t('Bon tireur', 'Good shooter')], [0, t('Débutant', 'Beginner')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main ouverte devant la caméra.', 'Hold up one open hand in front of the camera.'), keys: t('À la souris : appuyez, visez, lâchez.', 'With the mouse: press, aim, let go.'),
    same: t('avec les mêmes défis', 'with the same challenges'), practice: t('Défis d\'entraînement', 'Practice challenges'), onlyDaily: t('Seuls les défis du jour comptent pour le classement.', 'Only the challenges of the day count on the leaderboard.'), playDaily: t('Jouer les défis du jour', 'Play today\'s challenges'),
    random: t('Des défis au hasard', 'Random challenges'), daily: t('Les défis du jour', 'Today\'s challenges'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes défis.', 'Your best score of the day counts. Everyone gets the same challenges.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Panier ! Sauras-tu marquer par-dessus un yéti ?`, `${s} points at Hoops! Can you score over a yeti?`),
  },
});
