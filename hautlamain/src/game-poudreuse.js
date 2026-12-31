// "Powder", for the site around it: which game, its words, its missions.
import { createGame } from '/poudreuse-game.js';
const MISSIONS = (t) => [
  ['metres', 300, t('Descendre 300 mètres', 'Ride down 300 metres')], ['stars', 25, t('Attraper 25 étoiles', 'Catch 25 stars')], ['tricks', 1, t('Réussir une première figure', 'Land a first trick')],
  ['slalom', 1, t('Un slalom parfait', 'One perfect slalom')], ['passed', 3, t('Dépasser 3 personnes', 'Pass 3 people')], ['turns', 360, t('Un tour complet en l\'air', 'A full turn in the air')],
  ['metres', 1000, t('1 000 mètres en une descente', '1,000 metres in one ride')], ['rail', 20, t('Glisser 20 mètres sur un tronc', 'Slide 20 metres along a log')], ['clean', 600, t('600 mètres sans tomber', '600 metres without a fall')],
  ['leap', 1, t('Sauter par-dessus quelqu\'un', 'Jump right over someone')], ['turns', 720, t('Deux tours en un saut', 'Two turns in one jump')], ['metres', 2500, t('2 500 mètres en une descente', '2,500 metres in one ride')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'poudreuse', createGame, keyboard: false, pick: true, options: { trackFace: false }, gap: 60, overDelay: 2300, missions: MISSIONS(t), note: (d) => `${d} m`,
  titleFor: (_, n) => [[3000, t('Légende des neiges', 'Snow legend')], [2000, t('Freerider', 'Freerider')], [1200, t('Surfeur', 'Rider')], [500, t('Bon glisseur', 'Good slider')], [0, t('Flocon', 'Snowflake')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main ouverte devant la caméra.', 'Hold up one open hand in front of the camera.'), keys: t('À la souris : gauche et droite pour tourner, cliquez puis lâchez pour sauter.', 'With the mouse: left and right to turn, click then let go to jump.'),
    same: t('sur la même piste', 'on the same slope'), practice: t('Piste d\'entraînement', 'Practice slope'), onlyDaily: t('Seule la piste du jour compte pour le classement.', 'Only the slope of the day counts on the leaderboard.'), playDaily: t('Jouer la piste du jour', 'Play today\'s slope'),
    random: t('Une piste au hasard', 'A random slope'), daily: t('La piste du jour', 'Today\'s slope'), rule: t('Votre meilleur score du jour compte. Tout le monde a la même piste.', 'Your best score of the day counts. Everyone gets the same slope.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Poudreuse ! Sauras-tu semer l'avalanche ?`, `${s} points at Powder! Can you outrun the avalanche?`),
  },
});
