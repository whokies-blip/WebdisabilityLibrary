// "Comet", for the site around it: which game, its words, its missions.
import { createGame } from '/comete-game.js';
const MISSIONS = (t) => [
  ['rings', 8, t('Passer dans 8 anneaux en une partie', 'Fly through 8 rings in one run')], ['gates', 2, t('Franchir 2 portes', 'Go through 2 gates')], ['kills', 5, t('Détruire 5 cibles en une partie', 'Destroy 5 targets in one run')],
  ['foes', 5, t('Abattre 5 ennemis en une partie', 'Shoot down 5 enemies in one run')], ['bestChain', 12, t('Enchaîner 12 réussites sans choc', 'Chain 12 good moves without a crash')], ['passed', 30, t('Dépasser 30 concurrents en une partie', 'Overtake 30 racers in one run')],
  ['gates', 6, t('Franchir 6 portes', 'Go through 6 gates')], ['score', 30000, t('Marquer 30 000 points', 'Score 30,000 points')], ['foes', 20, t('Abattre 20 ennemis en une partie', 'Shoot down 20 enemies in one run')],
  ['bestChain', 40, t('Enchaîner 40 réussites sans choc', 'Chain 40 good moves without a crash')], ['passed', 99, t('Prendre la tête de la course', 'Take the lead of the race')], ['gates', 15, t('Franchir 15 portes', 'Go through 15 gates')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'comete', createGame, keyboard: false, options: { trackFace: false }, gap: 60, overDelay: 2100, missions: MISSIONS(t), note: (d) => { const n = Math.floor(d / 1000); return n ? t(`${n} porte${n > 1 ? 's' : ''}`, `${n} gate${n === 1 ? '' : 's'}`) : ''; },
  titleFor: (_, n) => [[12, t('Légende des étoiles', 'Legend of the stars')], [9, t('As des as', 'Ace of aces')], [6, t('Pilote de chasse', 'Fighter pilot')], [3, t('Pilote', 'Pilot')], [0, t('Cadet', 'Cadet')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Montrez votre poing à la caméra, comme sur un manche.', 'Show your fist to the camera, as if holding a stick.'),
    keys: t('La souris ou le doigt pilote. Appuyez pour tirer ; au doigt, le tir part tout seul.', 'The mouse or your finger flies the ship. Press to fire; with a finger, firing is automatic.'),
    same: t('sur la même course', 'on the same course'), practice: t('Course d\'entraînement', 'Practice race'), onlyDaily: t('Seule la course du jour compte pour le classement.', 'Only the race of the day counts on the leaderboard.'), playDaily: t('Jouer la course du jour', 'Play the race of the day'),
    random: t('Une course au hasard', 'A random race'), daily: t('La course du jour', 'Race of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde vole sur la même course.', 'Your best score of the day counts. Everyone flies the same course.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points à « Comète ». À vous ?`, `${s} points on "Comet". Your turn?`),
  },
});
