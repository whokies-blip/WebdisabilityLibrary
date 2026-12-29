// The twelve missions of "Hands up!", three open at a time, and the titles they earn. t(french, english)
export const missionList = (t) => [
  ['doors', 8, t('Ouvrir 8 portes en une partie', 'Open 8 doors in one run')], ['orbs', 10, t('Attraper 10 orbes en une partie', 'Catch 10 orbs in one run')], ['walls', 6, t('Esquiver 6 murs en une partie', 'Dodge 6 walls in one run')],
  ['world', 2, t('Atteindre le monde 2', 'Reach world 2')], ['hypers', 1, t('Déclencher le mode HYPER', 'Trigger HYPER mode')], ['bestStreak', 15, t('15 obstacles d\'affilée', '15 obstacles in a row')],
  ['ducks', 4, t('Se baisser 4 fois sous les lasers', 'Duck under lasers 4 times')], ['world', 3, t('Atteindre le monde 3', 'Reach world 3')], ['perfect', 12, t('12 portes « parfaites » en une partie', '12 "perfect" doors in one run')],
  ['combos', 8, t('8 combos tête + doigts en une partie', '8 head + finger combos in one run')], ['score', 15000, t('Marquer 15 000 points', 'Score 15,000 points')], ['world', 5, t('Atteindre le monde 5', 'Reach world 5')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export const titleFor = (t, stars) => [[12, t('Légende', 'Legend')], [9, t('Maître', 'Master')], [6, t('Virtuose', 'Virtuoso')], [3, t('Agile', 'Agile')], [0, t('Débutant', 'Beginner')]].find(([n]) => stars >= n)[1];
export const reached = (run, k) => (!run ? 0 : k === 'world' ? run.world.i + 1 : k === 'score' ? run.score : run.stats[k]);
export const openMissions = (list, stars) => list.filter((m) => !stars.includes(m.i)).slice(0, 3);
/** The missions this run completes. */
export const wonBy = (list, stars, run) => openMissions(list, stars).filter((m) => reached(run, m.k) >= m.goal);
