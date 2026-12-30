// "Castle", for the site around it: which game, its words, its missions.
import { createGame } from '/chateau-game.js';
import { createNet } from '/chateau-net.js';
const MISSIONS = (t) => [
  ['castles', 1, t('Libérer un château', 'Free a castle')], ['ghosts', 6, t('Chasser 6 fantômes en une partie', 'Chase out 6 ghosts in one run')], ['three', 1, t('Obtenir trois étoiles sur un château', 'Get three stars on a castle')],
  ['castles', 3, t('Libérer 3 châteaux', 'Free 3 castles')], ['best', 2, t('2 fantômes d\'un seul boulet', '2 ghosts with a single cannonball')], ['blocks', 40, t('Casser 40 blocs en une partie', 'Break 40 blocks in one run')],
  ['castles', 6, t('Libérer 6 châteaux', 'Free 6 castles')], ['row', 3, t('Trois étoiles sur 3 châteaux de suite', 'Three stars on 3 castles in a row')], ['powers', 4, t('Utiliser 4 pouvoirs en une partie', 'Use 4 powers in one run')],
  ['best', 3, t('3 fantômes d\'un seul boulet', '3 ghosts with a single cannonball')], ['castles', 10, t('Libérer les 10 châteaux du jour', 'Free all 10 castles of the day')], ['stars', 25, t('25 étoiles en une partie', '25 stars in one run')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  modes: { net: createNet({ t }) },
  id: 'chateau', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1900, missions: MISSIONS(t), note: (d) => t(`${d} château${d > 1 ? 'x' : ''}`, `${d} castle${d > 1 ? 's' : ''}`),
  titleFor: (_, n) => [[10, t('Roi des châteaux', 'King of castles')], [7, t('Maître artilleur', 'Master gunner')], [4, t('Capitaine', 'Captain')], [2, t('Écuyer', 'Squire')], [0, t('Apprenti', 'Apprentice')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'),
    keys: t('Appuyez n\'importe où, tirez en arrière, relâchez. En vol, un clic déclenche le pouvoir.', 'Press anywhere, pull back, let go. In flight, a click triggers the power.'),
    same: t('sur les mêmes châteaux', 'on the same castles'), practice: t('Royaume d\'entraînement', 'Practice kingdom'), onlyDaily: t('Seuls les châteaux du jour comptent pour le classement.', 'Only the castles of the day count on the leaderboard.'), playDaily: t('Jouer les châteaux du jour', 'Play the castles of the day'),
    random: t('Des châteaux au hasard', 'Random castles'), daily: t('Les châteaux du jour', 'Castles of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde attaque les mêmes châteaux.', 'Your best score of the day counts. Everyone attacks the same castles.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « Château fort ». Combien de châteaux libérez-vous ?`, `${s} points on "Castle". How many castles can you free?`),
  },
});
