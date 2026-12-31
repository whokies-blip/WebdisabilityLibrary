// "Order up!", for the site around it: which game, its words, its missions.
import { createGame } from '/caisse-game.js';
const MISSIONS = (t) => [
  ['served', 1, t('Servir un premier client', 'Serve a first customer')], ['row', 3, t('3 commandes sans erreur de suite', '3 orders in a row without a mistake')], ['fast', 3, t('3 clients servis en un éclair', '3 customers served in a flash')],
  ['places', 1, t('Finir le service du Snack', 'Finish the shift at the Burger Bar')], ['dishes', 30, t('30 plats en une partie', '30 dishes in one run')], ['paid', 1, t('Rendre la monnaie sans se tromper', 'Give the right change')],
  ['places', 2, t('Finir le service de la Pizzeria', 'Finish the shift at the Pizzeria')], ['row', 10, t('10 commandes sans erreur de suite', '10 orders in a row without a mistake')], ['score', 60000, t('60 000 points en une partie', '60,000 points in one run')],
  ['places', 3, t('Finir le service du Salon de thé', 'Finish the shift at the Tea Room')], ['paid', 6, t('Rendre la monnaie 6 fois en une partie', 'Give change 6 times in one run')], ['served', 30, t('Tenir les cinq restaurants : 30 clients', 'Hold all five restaurants: 30 customers')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'caisse', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1600, missions: MISSIONS(t), note: (d) => t(`${d} client${d > 1 ? 's' : ''}`, `${d} customer${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[40, t('Légende du service', 'Service legend')], [30, t('Maître d\'hôtel', 'Maître d\'')], [18, t('Chef de rang', 'Head waiter')], [6, t('Serveur', 'Waiter')], [0, t('À l\'essai', 'On trial')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'), keys: t('À la souris ou au doigt : touchez les plats demandés.', 'With the mouse or a finger: press the dishes they ask for.'),
    same: t('avec les mêmes clients', 'with the same customers'), practice: t('Service d\'entraînement', 'Practice shift'), onlyDaily: t('Seul le service du jour compte pour le classement.', 'Only the shift of the day counts on the leaderboard.'), playDaily: t('Jouer le service du jour', 'Play today\'s shift'),
    random: t('Des clients au hasard', 'Random customers'), daily: t('Le service du jour', 'Today\'s shift'), rule: t('Votre meilleur score du jour compte. Tout le monde sert les mêmes clients.', 'Your best score of the day counts. Everyone serves the same customers.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à Chaud devant ! Tiendrais-tu la caisse plus longtemps que moi ?`, `${s} points at Order up! Could you hold the till longer than me?`),
  },
});
