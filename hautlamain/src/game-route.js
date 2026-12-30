// "The Road", for the site around it: which game, its words, its missions.
import { createGame } from '/route-game.js';
import { seedOf } from '/route-run.js';
const MISSIONS = (t) => [
  ['right', 3, t('3 bonnes réponses en une partie', '3 right answers in one run')], ['sets', 1, t('Remettre 3 choses dans l\'ordre', 'Put 3 things in order')], ['quick', 3, t('3 réponses en moins de 2 secondes', '3 answers in under 2 seconds')],
  ['world', 1, t('Atteindre le désert', 'Reach the desert')], ['sum', 5, t('5 calculs justes en une partie', '5 right sums in one run')], ['row', 10, t('10 bonnes réponses de suite', '10 right answers in a row')],
  ['shape', 6, t('6 énigmes de formes en une partie', '6 shape puzzles in one run')], ['world', 3, t('Voir la ville la nuit', 'See the city by night')], ['know', 10, t('10 questions de culture en une partie', '10 knowledge questions in one run')],
  ['row', 20, t('20 bonnes réponses de suite', '20 right answers in a row')], ['quick', 25, t('25 réponses en moins de 2 secondes', '25 answers in under 2 seconds')], ['world', 5, t('Faire le tour des cinq mondes', 'Go round all five worlds')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'route', createGame, seedOf, keyboard: false, options: { trackFace: false }, gap: 2, overDelay: 2100, missions: MISSIONS(t), note: (d) => t(`${d} juste${d > 1 ? 's' : ''}`, `${d} right`),
  titleFor: (_, n) => [[12, t('Génie', 'Genius')], [9, t('Professeur', 'Professor')], [6, t('Premier de la classe', 'Top of the class')], [3, t('Curieux', 'Curious mind')], [0, t('Nouveau', 'Newcomer')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main devant la caméra.', 'Hold up one hand in front of the camera.'), keys: t('Touchez une réponse, ou appuyez sur 1, 2 ou 3.', 'Tap an answer, or press 1, 2 or 3.'),
    same: t('avec les mêmes questions', 'with the same questions'), practice: t('Route d\'entraînement', 'Practice road'), onlyDaily: t('Un défi ne compte pas pour le classement du jour.', 'A challenge does not count on the leaderboard of the day.'), playDaily: t('Jouer pour le classement', 'Play for the leaderboard'),
    random: t('Une route d\'entraînement', 'A practice road'), daily: t('Jouer pour le classement', 'Play for the leaderboard'), rule: t('Votre meilleur score du jour compte. Les questions changent à chaque partie, sinon il suffirait de les apprendre.', 'Your best score of the day counts. The questions change every run: otherwise you could learn them by heart.'),
    noCam: t('Vous jouez sans caméra : les scores ne comptent pas pour le classement.', 'You are playing without a camera: scores do not count on the leaderboard.'), noCamAd: t('Au doigt, à la souris ou au clavier, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With a finger, the mouse or the keyboard, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points sur « La route ». Et toi, tu tiens combien de questions ?`, `${s} points on "The Road". How many questions can you last?`),
  },
});
