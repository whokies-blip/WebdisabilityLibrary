// "The Road": what joins the fingers, the rules, the picture, the words and the sounds.
import { createKit } from './kit-game.js';
import { createSound } from './kit-sound.js';
import { createScene } from './route-scene.js';
import { drawAnswer, isPicture, LANES } from './route-draw.js';
import { say } from './route-quiz.js';
import { drawGlove } from './glove.js';
import { createRun, createRecordedRun, createPilot, RULES } from './route-run.js';
const UP = [null, [1, 0, 1, 1, 1], [1, 0, 0, 1, 1], [1, 0, 0, 0, 1]];
const BOARD = `<div class="r-q"><div class="r-ask"><p class="r-text"></p><canvas class="r-show" width="900" height="200"></canvas><p class="r-step"></p></div><div class="r-bar"><i></i></div><div class="r-cards">${[1, 2, 3].map((k) => `<button type="button" class="r-card" data-k="${k}" style="--c:${LANES[k - 1]}"><canvas class="r-glove" width="176" height="216"></canvas><b class="r-ans"></b><canvas class="r-pic" width="440" height="260"></canvas></button>`).join('')}</div></div>`;

export function createGame(o) {
  const { t, lang } = o; let shown = null, face = '', tick = 0, UI = null, scene = null, late = 0;
  const ZONES = [t('Les îles', 'The islands'), t('Le désert', 'The desert'), t('La banquise', 'The ice field'), t('La ville', 'The city'), t('L\'espace', 'Space')];
  const text = (a) => (a.t ? say(a.t, lang) : ''), right = ({ q, good = q.good }) => { const a = q.opts[good]; return a.t ? t(`C'était : ${text(a)}`, `It was: ${text(a)}`) : t(`C'était la porte ${good + 1}`, `It was door ${good + 1}`); };
  const pen = document.createElement('canvas').getContext('2d');
  /** The same letters on the three cards, as large as the longest answer allows; words are never cut. */
  function fit(q) {
    if (!q.opts[0].t) return; const box = UI.cards[0].ans, w = box.clientWidth - 4, h = UI.cards[0].el.clientHeight * (UI.cards[0].el.clientWidth < 190 ? 0.44 : 0.8); if (w < 20) return; const all = q.opts.map((a) => text(a).split(/ /)), face = q.opts.every((a) => text(a).length < 5) ? 'Unbounded' : 'Figtree';
    for (let px = Math.min(h * 0.66, face === 'Figtree' ? 46 : 58); px > 9; px *= 0.94) { pen.font = `900 ${px}px ${face}, system-ui`; const ok = all.every((l) => { let n = 1, x = ''; for (const word of l) { const y = x ? `${x} ${word}` : word; if (pen.measureText(y).width <= w) x = y; else { n++; x = word; if (pen.measureText(word).width > w) return false; } } return n * px * 1.1 <= h; }); if (ok) { UI.cards.forEach((c) => { c.ans.style.fontSize = `${px.toFixed(1)}px`; c.ans.style.fontFamily = `${face}, system-ui`; }); return; } }
  }
  addEventListener('resize', () => { if (UI && shown) fit(shown); }); document.fonts?.ready.then(() => { if (UI && shown) fit(shown); });
  /** The question and its three cards. */
  function board(S, K) {
    UI ||= (() => { K.$('hud').insertAdjacentHTML('beforeend', BOARD); const $ = (c) => K.root.querySelector(c), cards = [...K.root.querySelectorAll('.r-card')].map((el, i) => { drawGlove(el.querySelector('.r-glove').getContext('2d'), { x: 90, y: 128, curl: UP[i + 1] }, 92, { cuff: '#fffdf6' }); el.tabIndex = -1; el.onclick = () => { if (K.mouse) K.pick = i + 1; }; return { el, ans: el.querySelector('.r-ans'), pic: el.querySelector('.r-pic') }; }); return { q: $('.r-q'), text: $('.r-text'), show: $('.r-show'), step: $('.r-step'), bar: $('.r-bar i'), cards }; })();
    const q = S.q; if (q !== shown) {
      shown = q; face = ''; UI.q.classList.toggle('on', !!q); if (!q) return; UI.text.textContent = say(q.ask, lang); UI.step.textContent = q.step ? say(q.step, lang) : ''; UI.q.classList.toggle('steps', !!q.step); UI.show.hidden = !q.show; UI.q.classList.toggle('shows', !!q.show); if (q.show) { const w = q.show.s ? q.show.s.length * 150 : 160, c = UI.show.getContext('2d'); UI.show.width = w; UI.show.height = 160; drawAnswer(c, q.show, 4, 4, w - 8, 152, lang); }
      UI.cards.forEach(({ el, ans, pic }, i) => { const a = q.opts[i], p = isPicture(a); ans.hidden = p; pic.hidden = !p; if (p) { const c = pic.getContext('2d'); c.clearRect(0, 0, 440, 260); drawAnswer(c, a, 8, 8, 424, 244, lang); } else ans.textContent = text(a); el.classList.toggle('done', !!q.chain?.done.includes(i)); }); fit(q);
    }
    if (!q) return; const open = S.phase !== 'ask' && S.last?.q === q, f = `${S.phase === 'ask' ? S.lane : S.last?.lane || 0}${open}${S.dash}`; if (f !== face) { face = f; UI.cards.forEach(({ el }, i) => { const mine = i + 1 === (open ? S.last.lane : S.lane); el.classList.toggle('mine', mine); el.classList.toggle('dash', mine && S.dash); el.classList.toggle('good', open && S.last.good === i); el.classList.toggle('bad', open && mine && S.last.good !== i); }); UI.q.classList.toggle('open', open); }
    UI.bar.style.transform = `scaleX(${S.phase === 'ask' ? Math.max(0, (S.gate - S.d) / Math.max(1, S.gate - S.from)).toFixed(3) : 0})`; UI.q.classList.toggle('late', S.phase === 'ask' && !S.dash && (S.gate - S.d) / S.v < 2.2);
  }
  const api = createKit({
    id: 'route', hand: 'count', html: { heart: '❤️', lives: RULES.hearts }, side: 0.15, waits: t('La question changera à votre retour.', 'The question will change when you come back.'), patience: () => 14,
    createScene: (c) => (scene = createScene(c, { lang })), sound: createSound({ tempo: 112, chords: [[48, 60, 64, 67, 72], [43, 59, 62, 67, 71], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69]], pattern: [1, 2, 3, 4, 3, 2, 4, 3], lead: 'square', beat: 1, vol: 0.4 }), createRun, createRecordedRun, createPilot: () => createPilot({ skill: 0.94, slow: 1.35, seed: Math.floor(Math.random() * 1e6) }),
    zones: ZONES, title: (S) => t(`${S.dist} juste${S.dist > 1 ? 's' : ''}`, `${S.dist} right`),
    order(S, K) {
      if (S.phase === 'wrong') return right(S.last); if (S.phase === 'ready') return t('Levez 1, 2 ou 3 doigts pour choisir votre porte', 'Hold up 1, 2 or 3 fingers to choose your door'); if (S.phase !== 'ask') return '';
      if (!K.here) return t('✋ Montrez une seule main à la caméra', '✋ Show one hand to the camera'); if (K.mouse) return S.n < 3 ? t('Touchez une réponse, ou les touches 1, 2, 3', 'Tap an answer, or press 1, 2, 3') : ''; if (S.lane && S.lane === S.held) return S.asked > 1.6 ? t('✊ Fermez la main, puis montrez votre réponse', '✊ Close your hand, then show your answer') : '';
      return S.n > 3 ? '' : !S.lane ? t('Levez 1, 2 ou 3 doigts', 'Hold up 1, 2 or 3 fingers') : t('Gardez les doigts levés : on fonce !', 'Keep your fingers up: off you go!');
    },
    hud(S, K) { board(S, K); if (K.live && S.phase === 'ask' && !S.lane) { const n = Math.floor(((S.gate - S.d) / S.v) * 2); if (n < 5 && n !== tick) { tick = n; K.sound.tick(5 - n); } } },
    onEvent(kind, d, K) {
      const { S, sound, pop, flash, live } = K; if (kind === 'ask') scene.gate(d.q, S.gate); if (kind === 'lane' && live && d.lane) sound.tick(d.lane * 3); if (kind === 'dash') sound.whoosh();
      if (kind === 'world') { scene.enter(S.zone); if (live) { sound.zone(); pop(ZONES[S.zone], '#fff'); late = performance.now(); } }
      if (kind === 'right') { S.last.good = d.q.good; scene.reveal(d.q.good, d.lane); scene.shake(0.16); sound.knock('soft', 0.8); sound.star(Math.min(10, d.streak - 1)); if (d.set) { scene.party(scene.x, S.gate + 6, 60); sound.win(2); } if (live) { flash('rgba(74,222,128,.28)'); if (d.extra) { sound.life(); pop('+1 ❤️', scene.GREEN); } else if (d.set) pop(t('DANS L\'ORDRE !', 'IN ORDER!'), scene.GOLD); else if (d.streak % 3 === 0 && d.streak <= 12) pop(`×${d.mult}`, scene.GOLD); else if (d.quick) pop(t('RAPIDE !', 'QUICK!'), '#fff'); } }
      if (kind === 'wrong') { S.last.good = d.good; scene.reveal(d.good, d.lane); scene.shake(0.8); sound.smash('stone'); sound.miss(); if (live) { flash('rgba(255,92,122,.42)'); pop(d.late ? t('TROP TARD !', 'TOO LATE!') : t('RATÉ !', 'WRONG!'), '#ffb3c1'); } }
      if (kind === 'back' && live) flash('rgba(255,255,255,.6)');
    },
    why: (d) => (d.q.opts[d.q.good].t ? `${say(d.q.ask, lang)} ${text(d.q.opts[d.q.good])}.` : t('Une dernière porte de trop.', 'One door too many.')),
    draw(c, h, box) { const n = api.input.x; if (!n) return; c.font = `900 ${box.H * 0.36}px Unbounded, system-ui`; c.textAlign = 'right'; c.textBaseline = 'bottom'; c.lineWidth = box.H * 0.05; c.lineJoin = 'round'; c.strokeStyle = 'rgba(11,8,34,.85)'; c.strokeText(n, box.W * 0.95, box.H * 0.98); c.fillStyle = LANES[n - 1]; c.fillText(n, box.W * 0.95, box.H * 0.98); },
  }, o);
  if (o.mouse) addEventListener('keydown', (e) => { if (api.state !== 'play') return; const k = { 1: 1, 2: 2, 3: 3 }[e.key], n = { Digit1: 1, Digit2: 2, Digit3: 3, Numpad1: 1, Numpad2: 2, Numpad3: 3 }[e.code], side = { ArrowLeft: 1, ArrowUp: 2, ArrowRight: 3 }[e.key]; if (k || n || side) { api.K.pick = k || n || side; e.preventDefault(); } });
  o.root.classList.toggle('touch', !!o.mouse); return api;
}
