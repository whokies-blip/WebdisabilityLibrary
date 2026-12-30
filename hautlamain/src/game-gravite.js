// "Gravity", for the site around it: which game, its words, its missions.
import { createGame } from '/gravite-game.js';
const MISSIONS = (t) => [
  ['systems', 2, t('Allumer 2 étoiles', 'Light 2 stars')], ['sparks', 5, t('Ramasser 5 éclats en une partie', 'Collect 5 sparks in one run')], ['first', 1, t('Réussir du premier coup', 'Succeed on the first try')],
  ['systems', 5, t('Allumer 5 étoiles', 'Light 5 stars')], ['graze', 5, t('Frôler 5 planètes sans s\'écraser', 'Skim 5 planets without crashing')], ['full', 2, t('Prendre les 3 éclats d\'un système, 2 fois', 'Take all 3 sparks of a system, twice')],
  ['streak', 3, t('3 réussites du premier coup d\'affilée', '3 first tries in a row')], ['score', 10000, t('Marquer 10 000 points', 'Score 10,000 points')], ['laps', 1, t('Faire un tour complet autour d\'une planète', 'Go all the way round a planet')],
  ['systems', 10, t('Allumer 10 étoiles', 'Light 10 stars')], ['streak', 5, t('5 réussites du premier coup d\'affilée', '5 first tries in a row')], ['systems', 15, t('Allumer 15 étoiles', 'Light 15 stars')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'gravite', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1500, missions: MISSIONS(t), note: (d) => t(`${d} étoile${d > 1 ? 's' : ''}`, `${d} star${d > 1 ? 's' : ''}`),
  titleFor: (_, n) => [[15, t('Maître des orbites', 'Master of orbits')], [10, t('Astronome', 'Astronomer')], [6, t('Navigateur', 'Navigator')], [3, t('Artilleur', 'Gunner')], [0, t('Rêveur', 'Dreamer')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'),
    keys: t('Appuyez n\'importe où, tirez en arrière, relâchez.', 'Press anywhere, pull back, let go.'),
    same: t('sur les mêmes planètes', 'on the same planets'), practice: t('Ciel d\'entraînement', 'Practice sky'), onlyDaily: t('Seul le ciel du jour compte pour le classement.', 'Only the sky of the day counts on the leaderboard.'), playDaily: t('Jouer le ciel du jour', 'Play the sky of the day'),
    random: t('Un ciel au hasard', 'A random sky'), daily: t('Le ciel du jour', 'The sky of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes planètes.', 'Your best score of the day counts. Everyone has the same planets.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « Gravité ». Vous visez mieux que moi ?`, `${s} points on "Gravity". Is your aim better than mine?`),
  },
});
