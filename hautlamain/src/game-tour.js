// "The Tower", for the site around it: which game, its words, its missions.
import { createGame } from '/tour-game.js';
const MISSIONS = (t) => [
  ['floors', 8, t('Monter à 8 étages', 'Reach 8 floors')], ['perfect', 3, t('3 poses parfaites en une partie', '3 perfect drops in one run')], ['bestStreak', 2, t('2 poses parfaites d\'affilée', '2 perfect drops in a row')],
  ['floors', 15, t('Monter à 15 étages', 'Reach 15 floors')], ['steel', 2, t('Poser 2 blocs d\'acier en une partie', 'Drop 2 steel blocks in one run')], ['cements', 1, t('Cimenter la tour (4 parfaites d\'affilée)', 'Cement the tower (4 perfect in a row)')],
  ['golds', 2, t('Poser 2 blocs d\'or en une partie', 'Drop 2 gold blocks in one run')], ['score', 10000, t('Marquer 10 000 points', 'Score 10,000 points')], ['floors', 25, t('Monter à 25 étages, au-dessus des nuages', 'Reach 25 floors, above the clouds')],
  ['perfect', 12, t('12 poses parfaites en une partie', '12 perfect drops in one run')], ['cements', 3, t('Cimenter 3 fois en une partie', 'Cement 3 times in one run')], ['floors', 40, t('Monter à 40 étages, dans la stratosphère', 'Reach 40 floors, in the stratosphere')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'tour', createGame, keyboard: false, options: { trackFace: false }, gap: 2, overDelay: 2100, missions: MISSIONS(t), note: (d) => t(`${d} étage${d > 1 ? 's' : ''}`, `${d} floor${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[12, t('Bâtisseur de légende', 'Legendary builder')], [9, t('Architecte', 'Architect')], [6, t('Chef de chantier', 'Site manager')], [3, t('Maçon', 'Mason')], [0, t('Apprenti', 'Apprentice')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'floors' ? run.dist : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On peut jouer assis, le coude posé.', 'Webcam needed. You can play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'),
    keys: t('Appuyez sur un bloc pour l\'attraper, déplacez-le, relâchez pour le poser.', 'Press on a block to grab it, move it, release to drop it.'),
    same: t('avec les mêmes blocs', 'with the same blocks'), practice: t('Tour d\'entraînement', 'Practice tower'), onlyDaily: t('Seuls les blocs du jour comptent pour le classement.', 'Only the blocks of the day count on the leaderboard.'), playDaily: t('Jouer les blocs du jour', 'Play the blocks of the day'),
    random: t('Des blocs au hasard', 'Random blocks'), daily: t('Les blocs du jour', 'Blocks of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde reçoit les mêmes blocs.', 'Your best score of the day counts. Everyone gets the same blocks.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « La tour ». À vous ?`, `${s} points on "The Tower". Your turn?`),
  },
});
