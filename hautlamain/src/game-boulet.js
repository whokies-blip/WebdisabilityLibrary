// "The Wrecking Ball", for the site around it: which game, its words, its missions.
import { createGame } from '/boulet-game.js';
const MISSIONS = (t) => [
  ['sites', 1, t('Raser un immeuble', 'Bring down one building')], ['blocks', 15, t('Casser 15 morceaux en une partie', 'Break 15 pieces in one run')], ['clean', 1, t('Un chantier sans toucher le voisin', 'One site without touching the neighbour')],
  ['sites', 3, t('Raser 3 immeubles', 'Bring down 3 buildings')], ['big', 6, t('6 morceaux d\'un seul élan', '6 pieces in a single swing')], ['quick', 2, t('2 chantiers finis en moitié moins de temps', '2 sites finished in half the time')],
  ['barrels', 2, t('Faire exploser 2 barils en une partie', 'Blow up 2 barrels in one run')], ['row', 4, t('4 chantiers propres de suite', '4 clean sites in a row')], ['safes', 2, t('Ouvrir 2 coffres-forts en une partie', 'Crack 2 safes in one run')],
  ['sites', 7, t('Raser 7 immeubles', 'Bring down 7 buildings')], ['big', 12, t('12 morceaux d\'un seul élan', '12 pieces in a single swing')], ['sites', 12, t('Finir les 12 chantiers du jour', 'Finish all 12 sites of the day')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'boulet', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1700, missions: MISSIONS(t), note: (d) => t(`${d} immeuble${d > 1 ? 's' : ''}`, `${d} building${d > 1 ? 's' : ''}`),
  titleFor: (_, n) => [[12, t('Roi de la démolition', 'King of demolition')], [8, t('Chef de chantier', 'Site manager')], [5, t('Grutier d\'élite', 'Ace crane driver')], [2, t('Grutier', 'Crane driver')], [0, t('Stagiaire', 'Trainee')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez l\'index devant la caméra.', 'Hold up your index finger in front of the camera.'),
    keys: t('La souris ou le doigt déplace la grue.', 'The mouse or your finger moves the crane.'),
    same: t('sur les mêmes chantiers', 'on the same sites'), practice: t('Chantier d\'entraînement', 'Practice site'), onlyDaily: t('Seuls les chantiers du jour comptent pour le classement.', 'Only the sites of the day count on the leaderboard.'), playDaily: t('Jouer les chantiers du jour', 'Play the sites of the day'),
    random: t('Des chantiers au hasard', 'Random sites'), daily: t('Les chantiers du jour', 'Sites of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde démolit les mêmes immeubles.', 'Your best score of the day counts. Everyone brings down the same buildings.'),
    noCam: t('Vous jouez à la souris ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the mouse or a finger: scores do not count on the leaderboard.'), noCamAd: t('À la souris ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points au « Boulet ». Combien d'immeubles rasez-vous sans réveiller le voisin ?`, `${s} points on "Wrecking Ball". How many buildings can you bring down without waking the neighbour?`),
  },
});
