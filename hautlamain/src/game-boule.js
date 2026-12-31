// "Triple Scoop", for the site around it: which game, its words, its missions.
import { createGame } from '/boule-game.js';
const MISSIONS = (t) => [
  ['served', 1, t('Servir une première glace', 'Serve a first ice cream')], ['perfect', 3, t('3 boules pile au centre', '3 scoops right in the middle')], ['clean', 1, t('Une glace sans rien faire tomber', 'An ice cream without dropping anything')],
  ['tallest', 5, t('Une tour de 5 boules', 'A tower of 5 scoops')], ['places', 1, t('Finir la plage', 'Finish the beach')], ['row', 5, t('5 boules pile au centre de suite', '5 scoops in a row right in the middle')],
  ['cherries', 2, t('Attraper 2 cerises en une partie', 'Catch 2 cherries in one run')], ['places', 2, t('Finir la fête foraine', 'Finish the funfair')], ['tallest', 7, t('Une tour de 7 boules', 'A tower of 7 scoops')],
  ['gulls', 3, t('Échapper à 3 mouettes', 'Escape 3 seagulls')], ['places', 3, t('Finir le port', 'Finish the harbour')], ['tallest', 9, t('Une tour de 9 boules', 'A tower of 9 scoops')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'boule', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1600, missions: MISSIONS(t), note: (d) => t(`${d} client${d > 1 ? 's' : ''}`, `${d} customer${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[25, t('Légende du cornet', 'Cone legend')], [16, t('Maître glacier', 'Master ice cream maker')], [10, t('Glacier', 'Ice cream maker')], [4, t('Vendeur de plage', 'Beach vendor')], [0, t('Apprenti', 'Apprentice')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'), keys: t('À la souris ou au doigt : déplacez le cornet.', 'With the mouse or a finger: move the cone.'),
    same: t('avec les mêmes clients', 'with the same customers'), practice: t('Clients d\'entraînement', 'Practice customers'), onlyDaily: t('Seuls les clients du jour comptent pour le classement.', 'Only the customers of the day count on the leaderboard.'), playDaily: t('Jouer les clients du jour', 'Play today\'s customers'),
    random: t('Des clients au hasard', 'Random customers'), daily: t('Les clients du jour', 'Today\'s customers'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes clients.', 'Your best score of the day counts. Everyone gets the same customers.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Triple boule ! Ta tour tiendrait plus longtemps que la mienne ?`, `${s} points at Triple Scoop! Would your tower stand longer than mine?`),
  },
});
