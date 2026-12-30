// "Cut!", for the site around it: which game, its words, its missions.
import { createGame } from '/coupe-game.js';
const MISSIONS = (t) => [
  ['levels', 1, t('Mettre un fruit dans le panier', 'Put one fruit in the basket')], ['stars', 6, t('Attraper 6 lucioles en une partie', 'Catch 6 fireflies in one run')], ['first', 3, t('3 paniers du premier coup', '3 baskets at the first try')],
  ['levels', 4, t('Réussir 4 lianes', 'Solve 4 vines')], ['three', 3, t('3 fois les trois lucioles', 'All three fireflies, 3 times')], ['quick', 3, t('3 paniers en moins de 4 secondes', '3 baskets in under 4 seconds')],
  ['row', 3, t('Trois lucioles sur 3 lianes de suite', 'Three fireflies on 3 vines in a row')], ['levels', 8, t('Réussir 8 lianes', 'Solve 8 vines')], ['double', 1, t('Trancher deux lianes d\'un seul geste', 'Slice two vines with one stroke')],
  ['stars', 24, t('24 lucioles en une partie', '24 fireflies in one run')], ['first', 10, t('10 paniers du premier coup', '10 baskets at the first try')], ['levels', 15, t('Réussir les 15 lianes du jour', 'Solve all 15 vines of the day')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'coupe', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1700, missions: MISSIONS(t), note: (d) => t(`${d} fruit${d > 1 ? 's' : ''}`, `${d} fruit`),
  titleFor: (_, n) => [[15, t('Maître des lianes', 'Master of vines')], [10, t('Sabreur', 'Swordsman')], [6, t('Explorateur', 'Explorer')], [3, t('Cueilleur', 'Picker')], [0, t('Promeneur', 'Stroller')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez l\'index devant la caméra.', 'Hold up your index finger in front of the camera.'),
    keys: t('Un geste rapide de la souris ou du doigt tranche une liane.', 'A quick stroke of the mouse or your finger slices a vine.'),
    same: t('sur les mêmes lianes', 'on the same vines'), practice: t('Lianes d\'entraînement', 'Practice vines'), onlyDaily: t('Seules les lianes du jour comptent pour le classement.', 'Only the vines of the day count on the leaderboard.'), playDaily: t('Jouer les lianes du jour', 'Play the vines of the day'),
    random: t('Des lianes au hasard', 'Random vines'), daily: t('Les lianes du jour', 'Vines of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes lianes.', 'Your best score of the day counts. Everyone gets the same vines.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « Coupe ! ». Combien de fruits mettez-vous dans le panier ?`, `${s} points on "Cut!". How many fruits can you drop in the basket?`),
  },
});
