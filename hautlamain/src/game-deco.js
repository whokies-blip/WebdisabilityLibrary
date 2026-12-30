// "Deco!", for the site around it: which game, its words, its missions.
import { createGame } from '/deco-game.js';
const MISSIONS = (t) => [
  ['rooms', 1, t('Faire emménager un premier client', 'Move a first client in')], ['full', 1, t('Exaucer toutes les envies d\'un client', 'Make every wish of a client come true')], ['items', 20, t('Poser 20 objets en une partie', 'Place 20 objects in one run')],
  ['hang', 5, t('Accrocher 5 objets aux murs', 'Hang 5 objects on the walls')], ['paint', 2, t('Changer 2 fois de murs ou de sol', 'Change the walls or the floor twice')], ['charm', 4, t('Une pièce à 4 étoiles de charme', 'A room with 4 stars of charm')],
  ['rooms', 4, t('4 clients en une partie', '4 clients in one run')], ['top', 8, t('Poser 8 objets sur des meubles', 'Put 8 objects on furniture')], ['quick', 2, t('Finir 2 pièces avec 30 secondes d\'avance', 'Finish 2 rooms with 30 seconds to spare')],
  ['streak', 4, t('4 coups de cœur de suite', '4 loves at first sight in a row')], ['charm', 5, t('Une pièce à 5 étoiles de charme', 'A room with 5 stars of charm')], ['rooms', 9, t('9 clients en une partie', '9 clients in one run')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'deco', createGame, keyboard: false, extra: t('🏠 Ma maison', '🏠 My house'), options: { trackFace: false }, gap: 1, overDelay: 1500, missions: MISSIONS(t), note: (d) => t(`${d} client${d > 1 ? 's' : ''}`, `${d} client${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[12, t('Légende de la déco', 'Decorating legend')], [9, t('Architecte', 'Architect')], [6, t('Grand décorateur', 'Great decorator')], [3, t('Décorateur', 'Decorator')], [0, t('Déménageur', 'Mover')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main ouverte devant la caméra.', 'Hold up one open hand in front of the camera.'), keys: t('À la souris : attrapez un objet, posez-le.', 'With the mouse: grab an object, put it down.'),
    same: t('avec les mêmes clients', 'with the same clients'), practice: t('Clients d\'entraînement', 'Practice clients'), onlyDaily: t('Seuls les clients du jour comptent pour le classement.', 'Only the clients of the day count on the leaderboard.'), playDaily: t('Jouer les clients du jour', 'Play the clients of the day'),
    random: t('Des clients au hasard', 'Random clients'), daily: t('Les clients du jour', 'The clients of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes clients.', 'Your best score of the day counts. Everyone gets the same clients.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Déco ! Sauras-tu loger un vampire et un yéti ?`, `${s} points at Deco! Can you house a vampire and a yeti?`),
  },
});
