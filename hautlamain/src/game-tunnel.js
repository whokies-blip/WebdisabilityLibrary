// "Hands up!", for the site around it: which game, its words, its missions.
import { createGame } from '/game/haut-la-main-game.js';
import { missionList, titleFor, reached } from '/game/haut-la-main-missions.js';
export default ({ t }) => ({
  id: 'tunnel', createGame, keyboard: true, options: {}, gap: 70, overDelay: 850, missions: missionList(t), titleFor, reached, note: () => '',
  words: {
    idle: t('Webcam nécessaire. Le jeu clignote et va vite.', 'Webcam needed. The game flashes and moves fast.'), ready: t('Placez-vous face à la caméra, une main levée à côté du visage.', 'Face the camera, one hand up beside your face.'),
    keys: t('Touches 0 à 5 : doigts. Flèches ← → : pencher la tête. Flèche ↓ : se baisser. Souris : attraper.', 'Keys 0 to 5: fingers. Arrows ← →: tilt the head. Arrow ↓: duck. Mouse: catch.'),
    same: t('dans le même tunnel', 'in the same tunnel'), practice: t('Tunnel d\'entraînement', 'Practice tunnel'), onlyDaily: t('Seul le tunnel du jour compte pour le classement.', 'Only the tunnel of the day counts on the leaderboard.'), playDaily: t('Jouer le tunnel du jour', 'Play the tunnel of the day'),
    random: t('Un tunnel au hasard', 'A random tunnel'), daily: t('Le tunnel du jour', 'Tunnel of the day'), rule: t('Votre meilleur score du jour compte. Le tunnel est le même pour tout le monde.', 'Your best score of the day counts. The tunnel is the same for everyone.'),
    noCam: t('Vous jouez au clavier et à la souris : les scores ne comptent pas pour le classement.', 'You are playing with the keyboard and mouse: scores do not count on the leaderboard.'), noCamAd: t('Au clavier et à la souris, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the keyboard and mouse, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « Haut la main ! ». À vous ?`, `${s} points on "Hands up!". Your turn?`),
  },
});
