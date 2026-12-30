// "The Snake", for the site around it: which game, its words and its missions.
import { createGame } from '/serpent-game.js';
const MISSIONS = (t) => [
  ['eaten', 10, t('Manger 10 fruits en une partie', 'Eat 10 fruits in one run')], ['bestCombo', 8, t('8 fruits d\'affilée sans traîner', '8 fruits in a row without a pause')], ['gold', 1, t('Attraper une pomme d\'or', 'Catch a golden apple')],
  ['longest', 20, t('Atteindre 2 mètres', 'Reach 2 metres')], ['level', 2, t('Voir les braises', 'See the embers')], ['cuts', 2, t('Prendre 2 paires de ciseaux en une partie', 'Take 2 pairs of scissors in one run')],
  ['bestCombo', 16, t('16 fruits d\'affilée sans traîner', '16 fruits in a row without a pause')], ['score', 5000, t('Marquer 5 000 points', 'Score 5,000 points')], ['gold', 4, t('4 pommes d\'or en une partie', '4 golden apples in one run')],
  ['longest', 35, t('Atteindre 3,5 mètres', 'Reach 3.5 metres')], ['level', 5, t('Faire le tour des cinq mondes', 'Go round all five worlds')], ['score', 15000, t('Marquer 15 000 points', 'Score 15,000 points')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => {
  const metres = (v) => t(`${v.toFixed(1).replace('.', ',')} m`, `${v.toFixed(1)} m`);
  return {
    id: 'serpent', createGame, keyboard: false, options: { trackFace: false }, gap: 3, overDelay: 1900, missions: MISSIONS(t), note: (d) => metres(d / 10),
    titleFor: (_, n) => [[12, t('Dragon', 'Dragon')], [9, t('Anaconda', 'Anaconda')], [6, t('Python', 'Python')], [3, t('Couleuvre', 'Grass snake')], [0, t('Ver de terre', 'Earthworm')]].find(([k]) => n >= k)[1],
    reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : k === 'longest' ? Math.floor(run.stats.longest) : run.stats[k]),
    words: {
      idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Pointez l\'index vers le haut, devant la caméra.', 'Point your index finger up, in front of the camera.'), keys: t('Le serpent suit la souris, le doigt ou les flèches.', 'The snake follows the mouse, your finger or the arrow keys.'),
      same: t('avec les mêmes fruits', 'with the same fruit'), practice: t('Partie d\'entraînement', 'Practice run'), onlyDaily: t('Seule la partie du jour compte pour le classement.', 'Only the run of the day counts on the leaderboard.'), playDaily: t('Jouer la partie du jour', 'Play the run of the day'),
      random: t('Une partie au hasard', 'A random run'), daily: t('La partie du jour', 'The run of the day'), rule: t('Votre meilleur score du jour compte. Tout le monde a les mêmes fruits.', 'Your best score of the day counts. Everyone gets the same fruit.'),
      noCam: t('Vous jouez sans caméra : les scores ne comptent pas pour le classement.', 'You are playing without a camera: scores do not count on the leaderboard.'), noCamAd: t('À la souris, au doigt ou au clavier, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse, a finger or the keyboard, to discover the game. Scores do not count on the leaderboard.'),
      share: (s) => t(`${s} points au « Serpent ». À toi !`, `${s} points on "The Snake". Your turn!`),
    },
  };
};
