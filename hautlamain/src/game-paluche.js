// "Paluche", for the site around it: which game, its words, its missions.
import { createGame } from '/paluche-game.js';
const MISSIONS = (t) => [
  ['stages', 1, t('Finir la première étape', 'Finish the first stage')], ['kills', 5, t('Écraser 5 chaussettes ou mites en une partie', 'Squash 5 socks or moths in one run')], ['stars', 1, t('Trouver une étoile cachée', 'Find a hidden star')],
  ['bosses', 1, t('Battre le premier Gantelet', 'Beat the first Gauntlet')], ['smash', 10, t('Casser 10 savons du poing', 'Smash 10 bars of soap with your fist')], ['float', 5, t('Planer 5 secondes en une partie', 'Float for 5 seconds in one run')],
  ['clean', 2, t('Finir 2 étapes sans être touché', 'Finish 2 stages untouched')], ['lamps', 3, t('Allumer 3 lampes', 'Light 3 lamps')], ['buttons', 100, t('Ramasser 100 boutons dorés', 'Collect 100 golden buttons')],
  ['perfect', 1, t('Toutes les étoiles d\'une étape', 'Every star of one stage')], ['stages', 6, t('Finir la buanderie', 'Finish the wash house')], ['bosses', 4, t('Réunir la paire', 'Bring the pair together')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => ({
  id: 'paluche', createGame, keyboard: false, options: { trackFace: false }, gap: 1, overDelay: 1900, missions: MISSIONS(t), note: (d) => t(`${d} étape${d > 1 ? 's' : ''}`, `${d} stage${d === 1 ? '' : 's'}`),
  titleFor: (_, n) => [[12, t('Gant de légende', 'Legendary glove')], [9, t('Maître du linge', 'Master of laundry')], [6, t('Fine lame', 'Sharp hand')], [3, t('Petit doigt', 'Little finger')], [0, t('Moufle', 'Mitten')]].find(([k]) => n >= k)[1],
  reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : run.stats[k]),
  words: {
    idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Levez une main ouverte devant la caméra.', 'Hold up one open hand in front of the camera.'), keys: t('Flèches pour marcher, Espace pour sauter.', 'Arrows to walk, Space to jump.'),
    same: t('sur le même parcours', 'on the same course'), practice: t('Parcours d\'entraînement', 'Practice course'), onlyDaily: t('Seul le parcours du jour compte pour le classement.', 'Only the course of the day counts on the leaderboard.'), playDaily: t('Jouer le parcours du jour', 'Play the course of the day'),
    random: t('Un parcours au hasard', 'A random course'), daily: t('Le parcours du jour', 'The course of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a le même parcours.', 'Your best score of the day counts. Everyone gets the same course.'),
    noCam: t('Vous jouez au clavier ou au doigt : les scores ne comptent pas pour le classement.', 'You are playing with the keyboard or a finger: scores do not count on the leaderboard.'), noCamAd: t('Au clavier ou au doigt, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the keyboard or a finger, to discover the game. Scores do not count on the leaderboard.'),
    share: (s) => t(`${s} points avec Paluche. Jusqu'où ira ta main ?`, `${s} points with Paluche. How far will your hand go?`),
  },
});
