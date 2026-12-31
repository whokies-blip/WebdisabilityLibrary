// "Ping!", for the site around it: which game, its words, its missions.
import { createGame } from '/ping-game.js';
const MISSIONS = (t) => [
  ['points', 1, t('Gagner un premier point', 'Win a first point')], ['beaten', 1, t('Battre un premier adversaire', 'Beat a first opponent')], ['stars', 3, t('Toucher 3 étoiles', 'Hit 3 stars')],
  ['rally', 8, t('Un échange de 8 coups', 'A rally of 8 shots')], ['smash', 1, t('Réussir un smash en feu', 'Land a flaming smash')], ['clean', 1, t('Battre quelqu\'un sans perdre un point', 'Beat someone without losing a point')],
  ['beaten', 4, t('Battre 4 adversaires en une partie', 'Beat 4 opponents in one run')], ['streak', 7, t('Gagner 7 points de suite', 'Win 7 points in a row')], ['corner', 10, t('Viser 10 fois le bord de la table', 'Aim for the edge of the table 10 times')],
  ['rally', 15, t('Un échange de 15 coups', 'A rally of 15 shots')], ['smash', 5, t('5 smashs en feu en une partie', '5 flaming smashes in one run')], ['beaten', 10, t('Battre 10 adversaires en une partie', 'Beat 10 opponents in one run')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'ping', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1400, missions: MISSIONS(t), note: (d) => t(`${d} battu${d > 1 ? 's' : ''}`, `${d} beaten`),
  titleFor: (_, n) => [[15, t('Légende du ping', 'Ping legend')], [10, t('Champion', 'Champion')], [6, t('Pro', 'Pro')], [3, t('Bon joueur', 'Good player')], [0, t('Débutant', 'Beginner')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis ou debout, à un mètre de l\'écran.', 'Webcam needed. Play seated or standing, a metre from the screen.'), ready: t('Levez une main ouverte devant la caméra.', 'Hold up one open hand in front of the camera.'), keys: t('À la souris : la raquette suit le pointeur.', 'With the mouse: the bat follows the pointer.'),
    same: t('avec les mêmes adversaires', 'with the same opponents'), practice: t('Match d\'entraînement', 'Practice match'), onlyDaily: t('Seul le tournoi du jour compte pour le classement.', 'Only the tournament of the day counts on the leaderboard.'), playDaily: t('Jouer le tournoi du jour', 'Play today\'s tournament'),
    random: t('Un tournoi au hasard', 'A random tournament'), daily: t('Le tournoi du jour', 'Today\'s tournament'), rule: t('Votre meilleur score du jour compte. Tout le monde affronte les mêmes adversaires.', 'Your best score of the day counts. Everyone faces the same opponents.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Ping ! Sauras-tu battre un vampire au ping-pong ?`, `${s} points at Ping! Can you beat a vampire at table tennis?`),
  },
});
