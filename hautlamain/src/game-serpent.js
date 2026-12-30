// "The Snake", for the site around it: which game, its words, its missions, and its arena.
import { createGame } from '/serpent-game.js';
const MISSIONS = (t) => [
  ['eaten', 10, t('Manger 10 fruits en une partie', 'Eat 10 fruits in one run')], ['bestCombo', 8, t('8 fruits d\'affilée sans traîner', '8 fruits in a row without a pause')], ['gold', 1, t('Attraper une pomme d\'or', 'Catch a golden apple')],
  ['longest', 20, t('Atteindre 2 mètres', 'Reach 2 metres')], ['level', 2, t('Voir les braises', 'See the embers')], ['cuts', 2, t('Prendre 2 paires de ciseaux en une partie', 'Take 2 pairs of scissors in one run')],
  ['bestCombo', 16, t('16 fruits d\'affilée sans traîner', '16 fruits in a row without a pause')], ['score', 5000, t('Marquer 5 000 points', 'Score 5,000 points')], ['gold', 4, t('4 pommes d\'or en une partie', '4 golden apples in one run')],
  ['longest', 35, t('Atteindre 3,5 mètres', 'Reach 3.5 metres')], ['level', 5, t('Faire le tour des cinq mondes', 'Go round all five worlds')], ['score', 15000, t('Marquer 15 000 points', 'Score 15,000 points')],
].map(([k, goal, text], i) => ({ i, k, goal, text }));
export default ({ t }) => {
  const metres = (v) => t(`${v.toFixed(1).replace('.', ',')} m`, `${v.toFixed(1)} m`), name = (r) => (r.name ? (r.robot ? `🤖 ${r.name}` : r.name) : t(`Invité ${r.id}`, `Guest ${r.id}`));
  const WHY = { wall: t('Vous avez touché le bord de l\'arène.', 'You hit the edge of the arena.'), away: t('Vous étiez parti trop longtemps.', 'You were away for too long.') };
  return {
    id: 'serpent', createGame, keyboard: false, options: { trackFace: false }, gap: 3, overDelay: 1900, missions: MISSIONS(t), note: (d) => metres(d / 10),
    titleFor: (_, n) => [[12, t('Dragon', 'Dragon')], [9, t('Anaconda', 'Anaconda')], [6, t('Python', 'Python')], [3, t('Couleuvre', 'Grass snake')], [0, t('Ver de terre', 'Earthworm')]].find(([k]) => n >= k)[1],
    reached: (run, k) => (!run ? 0 : k === 'score' ? run.score : k === 'longest' ? Math.floor(run.stats.longest) : run.stats[k]),
    words: {
      idle: t('Webcam nécessaire. On joue assis, le coude posé.', 'Webcam needed. Play seated, elbow on the table.'), ready: t('Pointez l\'index vers le haut, devant la caméra.', 'Point your index finger up, in front of the camera.'), keys: t('Le serpent suit la souris, le doigt ou les flèches.', 'The snake follows the mouse, your finger or the arrow keys.'),
      same: t('avec les mêmes fruits', 'with the same fruit'), practice: t('Partie d\'entraînement', 'Practice run'), onlyDaily: t('Seule la partie du jour compte pour le classement.', 'Only the run of the day counts on the leaderboard.'), playDaily: t('Jouer la partie du jour', 'Play the run of the day'),
      random: t('Une partie au hasard', 'A random run'), daily: t('La partie du jour', 'The run of the day'), rule: t('Votre meilleur score du jour compte, en jouant seul. Tout le monde a les mêmes fruits.', 'Your best score of the day counts, playing alone. Everyone gets the same fruit.'),
      noCam: t('Vous jouez sans caméra : les scores ne comptent pas pour le classement.', 'You are playing without a camera: scores do not count on the leaderboard.'), noCamAd: t('À la souris, au doigt ou au clavier, pour découvrir le jeu. Les scores ne comptent pas pour le classement.', 'With the mouse, a finger or the keyboard, to discover the game. Scores do not count on the leaderboard.'),
      share: (s) => t(`${s} points au « Serpent ». À toi !`, `${s} points on "The Snake". Your turn!`),
    },
    modes: {
      net: {
        say: t('Une seule arène, tous les joueurs du moment. Devenez le plus long.', 'One arena, everyone who is playing right now. Become the longest.'), idle: t('Sans compte. Votre image reste sur votre appareil.', 'No account. Your picture stays on your device.'), keys: t('Le serpent suit la souris, le doigt ou les flèches.', 'The snake follows the mouse, your finger or the arrow keys.'), share: t('Rejoins-moi dans l\'arène du Serpent !', 'Join me in the Snake arena!'),
        over: (o, { place }) => (o.lost ? [t('Coupé', 'Cut off'), t('La connexion à l\'arène a été perdue. Vérifiez votre réseau et rejouez.', 'The connection to the arena was lost. Check your network and play again.')] : o.left ? ['Pause', t('Vous avez quitté l\'arène en changeant de page.', 'You left the arena when you switched pages.')] : [metres(o.meters), o.why === 'body' ? t(`${o.name} vous a barré la route. Vous étiez ${place(o.rank).replace('1re', '1er')} sur ${o.total}.`, `${o.name} cut you off. You were ${place(o.rank)} out of ${o.total}.`) : `${WHY[o.why] || ''} ${t(`Vous étiez ${place(o.rank).replace('1re', '1er')} sur ${o.total}.`, `You were ${place(o.rank)} out of ${o.total}.`)}`, o.kills ? t(`Vous avez fait tomber ${o.kills} serpent${o.kills > 1 ? 's' : ''}.`, `You brought down ${o.kills} snake${o.kills > 1 ? 's' : ''}.`) : '']),
        panel: (g, { crowd, N }) => { const top = g.net.top.slice(0, N), n = g.net.state !== 'off' && g.net.people ? g.net.people : crowd; return { title: t('L\'arène', 'The arena'), count: n ? t(`${n} joueur${n > 1 ? 's' : ''} en ligne`, `${n} player${n > 1 ? 's' : ''} online`) : '', rows: top.length ? top.map((r, i) => ({ i: i + 1, name: r.id === g.net.me?.id ? t('Vous', 'You') : name(r), v: metres(r.len / 10) })) : Array.from({ length: N }, (_, i) => ({ i: i + 1, name: t('Place libre', 'Free spot'), free: true })), text: t('Les robots 🤖 laissent leur place dès que des joueurs arrivent. Avec un pseudo, les autres vous reconnaissent.', 'Robots 🤖 give up their spots as players come in. With a nickname, the others know who you are.'), act: g.signed?.() ? t('Inviter des amis', 'Invite friends') : t('Choisir un pseudo', 'Pick a nickname') }; },
      },
    },
  };
};
