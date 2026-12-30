// "The Wire", for the site around it: which game, its words, its missions.
import { createGame } from '/fil-game.js';
const MISSIONS = (t) => [
  ['wires', 2, t('Finir 2 fils', 'Finish 2 wires')], ['bulbs', 12, t('Allumer 12 ampoules en une partie', 'Light 12 bulbs in one run')], ['clean', 1, t('Finir un fil sans faute', 'Finish a wire without a touch')],
  ['wires', 4, t('Finir 4 fils', 'Finish 4 wires')], ['loops', 2, t('Passer 2 boucles en une partie', 'Get through 2 loops in one run')], ['bestChain', 20, t('20 ampoules d\'affilée sans toucher', '20 bulbs in a row without a touch')],
  ['clean', 3, t('3 fils sans faute en une partie', '3 flawless wires in one run')], ['score', 10000, t('Marquer 10 000 points', 'Score 10,000 points')], ['sparks', 3, t('Passer 3 étincelles en une partie', 'Get past 3 sparks in one run')],
  ['wires', 8, t('Finir 8 fils', 'Finish 8 wires')], ['bestChain', 40, t('40 ampoules d\'affilée sans toucher', '40 bulbs in a row without a touch')], ['wires', 12, t('Finir 12 fils et voir l\'aurore', 'Finish 12 wires and see the northern lights')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'fil', createGame, keyboard: false, options: { trackFace: false }, gap: 5, overDelay: 1900, missions: MISSIONS(t), note: (d) => t(`${(d / 10).toFixed(1).replace('.', ',')} m de fil`, `${(d / 10).toFixed(1)} m of wire`),
  titleFor: (_, n) => [[12, t('Main d\'or', 'Golden hand')], [9, t('Chirurgien', 'Surgeon')], [6, t('Horloger', 'Clockmaker')], [3, t('Main sûre', 'Steady hand')], [0, t('Main tremblante', 'Shaky hand')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'),
    keys: t('Appuyez n\'importe où et glissez : l\'anneau suit votre mouvement.', 'Press anywhere and drag: the ring follows your movement.'),
    same: t('sur les mêmes fils', 'on the same wires'), practice: t('Fil d\'entraînement', 'Practice wire'), onlyDaily: t('Seuls les fils du jour comptent pour le classement.', 'Only the wires of the day count on the leaderboard.'), playDaily: t('Jouer les fils du jour', 'Play the wires of the day'),
    random: t('Des fils au hasard', 'Random wires'), daily: t('Les fils du jour', 'Wires of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde suit les mêmes fils.', 'Your best score of the day counts. Everyone follows the same wires.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points au « Fil ». Votre main tremble-t-elle ?`, `${s} points on "The Wire". Is your hand steady?`),
  },
});
