// The site around a game: menu, leaderboard, optional account, stars. The page says which game: <html data-game>.
import { readChallenge, writeChallenge } from '/game/haut-la-main-run.js';
import { openMissions } from '/game/haut-la-main-missions.js';

const lang = document.documentElement.lang === 'en' ? 'en' : 'fr', t = (fr, en) => (lang === 'fr' ? fr : en), $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), num = (n) => Math.round(n).toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-US');
const place = (n) => (lang === 'fr' ? `${num(n)}${n === 1 ? 're' : 'e'}` : `${num(n)}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`);
const params = new URLSearchParams(location.search), keyboard = params.has('clavier'), KEY = 'haut-la-main';
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window: nothing is remembered */ } } };
const G = (await import(`/game-${document.documentElement.dataset.game}.js`)).default({ t }), W = G.words;
// One account and one sound setting for every game; stars and records for each. Another tab may have the other game open: read again before writing.
const FRESH = { stars: [], runs: 0, best: {} }, first = store.get(), own = G.id === 'tunnel' ? first : first[G.id] || {}, save = { muted: !!first.muted, me: first.me || null, stars: own.stars || FRESH.stars, runs: own.runs || FRESH.runs, best: own.best || FRESH.best };
const keep = () => { const { stars, runs, best } = save, mine = { stars, runs, best }; store.set({ ...store.get(), muted: save.muted, ...(G.id === 'tunnel' ? mine : { [G.id]: mine }) }); }, keepMe = () => store.set({ ...store.get(), me: save.me });

// ---- Server
const ERRORS = {
  name_length: t('Le pseudo doit avoir entre 2 et 16 caractères.', 'The nickname must have 2 to 16 characters.'), name_letters: t('Utilisez des lettres et des chiffres, avec au moins une lettre.', 'Use letters and digits, with at least one letter.'),
  name_private: t('Ne mettez ni numéro de téléphone ni adresse.', 'Do not use a phone number or an address.'), name_refused: t('Ce pseudo n\'est pas accepté. Choisissez-en un autre.', 'This nickname is not allowed. Pick another one.'), name_taken: t('Ce pseudo est déjà pris.', 'This nickname is taken.'),
  castle_wrong: t('Ce château ne tient pas debout tout seul.', 'This castle does not stand by itself.'), castle_holds: t('Ce château doit pouvoir tomber.', 'This castle must be able to fall.'), castle_gone: t('Ce château a été remplacé par son propriétaire.', 'The owner has replaced this castle.'), castle_mine: t('C\'est votre propre château.', 'This is your own castle.'),
  consent: t('Cochez la case pour apparaître au classement.', 'Tick the box to appear on the leaderboard.'), code_wrong: t('Ce code ne correspond à aucun compte.', 'No account matches this code.'), too_many: t('Trop d\'essais. Attendez une minute.', 'Too many tries. Wait a minute.'),
  run_old: t('Cette partie est trop ancienne pour le classement.', 'This run is too old for the leaderboard.'), run_refused: t('Le serveur n\'a pas pu vérifier cette partie. Elle ne compte pas au classement.', 'The server could not check this run. It does not count on the leaderboard.'),
}, OFFLINE = t('Le classement ne répond pas. Réessayez dans un instant.', 'The leaderboard is not answering. Try again in a moment.'), say = (code) => ERRORS[code] || OFFLINE;
async function call(path, body) {
  let r, d; try { r = await fetch(`/api/${path}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: path === 'ticket' ? 'no-store' : 'default' }); d = await r.json(); } catch { throw Object.assign(new Error('offline'), { code: 'offline' }); }
  if (!r.ok) throw Object.assign(new Error(d.error), { code: d.error }); return d;
}
let skew = 0; const clock = () => Date.now() + skew; // the server's time: many computers are set wrong
const PARIS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }), parisDay = () => PARIS.format(clock()).replace(/-/g, '');
let board = null, boardDown = false, ticket = null, mine = null; // mine: { day, best, rank } as the server last said
async function getTicket() { if (ticket && ticket.day === parisDay() && Date.now() - ticket.at < 4 * 36e5) return ticket; try { const k = await call('ticket'), off = +k.ticket.split('.')[1] - Date.now(); skew = Math.abs(off) > 5000 ? off : 0; ticket = { ...k, at: Date.now() }; } catch { ticket = null; } return ticket; }
async function getBoard() { try { const b = await call(`board?game=${G.id}`); if (mine && mine.day === b.day && board?.day === b.day && !b.today.rows.some((r) => r.n === save.me?.name && r.s >= mine.best) && mine.rank <= 100) b.today = board.today; board = b; boardDown = false; } catch { boardDown = true; } render(); }
const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return btoa(s); };

// ---- Game
const defi = readChallenge(params.get('defi')); let day = parisDay(), seed = defi ? defi.seed : +day, last = null; // last: the run just played
window.SC = { t, lang };
const ga = window.ga = GazeAccess.init({
  tracker: keyboard ? 'mouse' : 'webcam', lang, launcher: false, persist: false, resumeAcrossPages: false, hotkeys: false, mouseJitter: 0, hands: 1, headCenter: { x: 0.5, y: 0.5, scale: 0.15 }, mouseHandArea: '#game', toolbar: false, showCursor: false, winkClicks: false, keyboard: false, cameraPreview: false, ...G.options,
  mediapipe: { visionBundleUrl: '/vendor/vision_bundle.mjs', wasmBaseUrl: '/vendor/wasm', modelAssetUrl: '/vendor/face_landmarker.task', handModelAssetUrl: '/vendor/hand_landmarker.task' },
});
const isDaily = () => seed === +day, best = () => save.best[seed] || null, rival = () => (defi && defi.seed === seed ? { s: defi.score, d: defi.dist, name: defi.name || t('Votre ami', 'Your friend') } : null);
/** Whose lines to draw in the tunnel: the best first, well apart from each other. */
function rivals() {
  const out = rival() ? [rival()] : []; if (!isDaily() || board?.day !== day) return out;
  for (const r of board.today.rows) if (r.n !== save.me?.name && out.length < 10 && out.every((o) => Math.abs(o.d - r.d) >= G.gap)) out.push({ s: r.s, d: r.d, name: r.n }); return out;
}
let game = null; const other = () => (G.modes && game && game.mode !== 'solo' ? game.mode : null); // several players: no ticket, no score of the day
try {
  game = G.createGame({ root: $('game'), ga, t, lang, mouse: keyboard, keyboard: keyboard && G.keyboard, muted: save.muted, onMute: (v) => { save.muted = v; keep(); }, code: () => save.me?.code || '', onTop: () => { if (other()) othersPanel(); }, targets: () => ({ record: best(), rivals: rivals() }), onOver: (S, o) => (S && !other() ? finish(S, o) : othersOver(o, S)), onPause: paused, onThumb: () => { if (!$('join').open) go(); }, onRing: (p) => { const r = $('ring').style; r.strokeDashoffset = 100 - 100 * p; r.opacity = p > 0 ? 1 : 0; } });
} catch (e) { console.error(e); $('play').disabled = true; $('note').textContent = t('Votre navigateur n\'affiche pas la 3D. Essayez avec Chrome, Edge, Firefox ou Safari à jour.', 'Your browser cannot show 3D. Try an up-to-date Chrome, Edge, Firefox or Safari.'); }

const playing = (on) => { $('screen').hidden = on; game.setMenu(!on); document.body.classList.toggle('playing', on); document.documentElement.style.overflow = on ? 'hidden' : ''; if (on) scrollTo({ top: 0, behavior: 'instant' }); };
const label = () => { $('play').textContent = game.state === 'pause' ? t('Reprendre', 'Resume') : other() && G.modes[game.mode].play ? G.modes[game.mode].play() : game.state === 'over' ? t('Rejouer', 'Play again') : t('Jouer', 'Play'); };
let going = false;
async function go() {
  if (!game || going || game.state === 'play' || game.state === 'hold') return; if (game.state === 'pause') { playing(true); return game.resume(); }
  going = true; $('play').disabled = true; $('play').textContent = ga.state === 'idle' ? t('Un instant…', 'One moment…') : $('play').textContent;
  if (ga.state === 'idle' && !keyboard) $('note').textContent = t('Autorisez la caméra : son image reste sur votre appareil. Le premier chargement prend quelques secondes.', 'Allow the camera: its picture stays on your device. The first load takes a few seconds.');
  const [ok] = await Promise.all([game.open(() => { $('note').textContent = W.ready; }), Promise.race([getTicket(), new Promise((r) => setTimeout(r, 1500))])]);
  going = false; $('play').disabled = false; label(); newDay();
  if (!ok) { $('note').textContent = t('La caméra n\'est pas disponible. Autorisez-la dans votre navigateur, ou choisissez « Jouer sans caméra » plus bas.', 'The camera is not available. Allow it in your browser, or choose "Play without a camera" further down.'); return; }
  if (document.hidden) return; if (other()) { G.modes[game.mode].before?.(); playing(true); return game.start(seed); } save.runs++; keep(); last = null; playing(true); game.start(seed);
}

function finish(S, o) {
  const b = best(), r = rival(), s = S.score, d = Math.floor(S.dist), won = openMissions(MISSIONS, save.stars).filter((m) => G.reached(S, m.k) >= m.goal).map((m) => { save.stars.push(m.i); return m.text; });
  last = { S, day: String(seed), s, moves: S.moves(), ticket: ticket && +ticket.day === seed && !keyboard ? ticket.ticket : null, state: 'idle' };
  if (!b || s > b.s) { save.best[seed] = { s, d }; for (const k of Object.keys(save.best).slice(0, -12)) if (+k !== seed) delete save.best[k]; } keep();
  $('title').textContent = num(s); $('title').className = 'score';
  $('say').innerHTML = r && s > r.s ? t(`Vous battez <b>${esc(r.name)}</b> de ${num(s - r.s)} points !`, `You beat <b>${esc(r.name)}</b> by ${num(s - r.s)} points!`) : b && s > b.s ? t(`Nouveau record : <b>+${num(s - b.s)}</b> points !`, `New record: <b>+${num(s - b.s)}</b> points!`) : r ? t(`Encore <b>${num(r.s - s + 1)}</b> points et vous battez ${esc(r.name)}.`, `<b>${num(r.s - s + 1)}</b> more points and you beat ${esc(r.name)}.`) : b ? t(`À <b>${num(b.s - s)}</b> points de votre record.`, `<b>${num(b.s - s)}</b> points from your record.`) : game.why(o);
  $('note').textContent = won.length ? `⭐ ${won.join(', ')}` : save.runs % 6 === 0 ? t('Bras fatigué ? Changez de main, ou faites une pause.', 'Arm tired? Switch hands, or take a break.') : b || r ? game.why(o) : '';
  $('thumb-t').textContent = keyboard ? t('ou appuyez sur Espace', 'or press Space') : t('ou levez le pouce pour rejouer', 'or hold a thumbs up to play again'); $('share').hidden = false; label(); stars();
  if (save.me && last.ticket) send(); else render();
  setTimeout(() => { if (game.state === 'over') playing(false); }, G.overDelay);
}
async function send() {
  const run = last; if (!run?.ticket || !save.me || run.state === 'sending' || run.state === 'done') return; run.state = 'sending'; render();
  try { const r = await call('score', { game: G.id, code: save.me.code, ticket: run.ticket, moves: b64(run.moves) }); run.state = 'done'; mine = { day: r.day, best: r.best, rank: r.rank }; if (board && r.day === board.day) board.today = r.today; else getBoard(); }
  catch (e) { run.state = e.code === 'run_old' || e.code === 'run_refused' ? 'refused' : 'failed'; run.error = say(e.code); if (e.code === 'code_wrong') { save.me = null; mine = null; keepMe(); } }
  render(); chip(); game.marks();
}
function paused(why) { $('title').textContent = 'Pause'; $('title').className = ''; $('kicker').textContent = ''; $('say').textContent = why; $('note').textContent = ''; $('share').hidden = true; $('thumb-t').textContent = keyboard ? t('ou appuyez sur Espace', 'or press Space') : t('ou levez le pouce pour reprendre', 'or hold a thumbs up to resume'); label(); playing(false); }
const FIRST = { title: $('title').innerHTML, say: $('say').innerHTML };
function menu() {
  if (other()) return othersMenu(); const r = rival(); last = null; $('title').className = ''; $('title').innerHTML = r ? t('Défi !', 'Challenge!') : FIRST.title; $('share').hidden = true; $('note').textContent = keyboard ? W.keys : '';
  $('say').innerHTML = r ? t(`${esc(r.name)} vous attend à <b>${num(r.s)}</b> points, ${W.same}.`, `${esc(r.name)} is waiting at <b>${num(r.s)}</b> points, ${W.same}.`) : FIRST.say;
  $('thumb-t').textContent = keyboard ? t('ou appuyez sur Espace', 'or press Space') : ga.state === 'idle' ? W.idle : t('ou levez le pouce pour jouer', 'or hold a thumbs up to play');
  game?.show(seed); if (game) label(); render(); stars();
}

// ---- Several players: the arena of the network, for the games that have one
let crowd = null; // how many people are in the arena
const invite = async () => {
  const b = $('invite'), url = `${location.origin}${location.pathname}?arene${game.arena ? `=${game.arena}` : ''}`; if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ url, text: G.modes.net.share }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); b.textContent = t('Lien copié', 'Link copied'); setTimeout(() => { b.textContent = t('Inviter des amis', 'Invite friends'); }, 2200); } catch { prompt(t('Copiez ce lien :', 'Copy this link:'), url); }
};
function modeButtons() {
  if (!G.modes) return; for (const b of $('modes').children) b.setAttribute('aria-checked', String(b.dataset.mode === game.mode)); $('sub-solo').hidden = game.mode !== 'solo'; $('sub-net').hidden = game.mode !== 'net';
}
function choose(mode) { if (game.state === 'play') return; if (rival() && mode === 'solo') seed = defi.seed; game.setMode(mode); menu(); modeButtons(); if (mode === 'net') (G.modes.net.enter || getCrowd)(); }
async function getCrowd() { try { crowd = (await call('crowd')).people; } catch { crowd = null; } if (other() === 'net') othersPanel(); }
function othersMenu() {
  const m = G.modes[game.mode]; last = null; $('title').className = ''; if (m.title) $('title').textContent = m.title(); else $('title').innerHTML = FIRST.title; $('say').textContent = m.title ? m.say() : m.say; $('note').textContent = keyboard ? m.keys : ''; m.show?.(); $('share').hidden = true; $('thumb-t').textContent = keyboard ? t('ou appuyez sur Espace', 'or press Space') : ga.state === 'idle' ? m.idle : t('ou levez le pouce pour jouer', 'or hold a thumbs up to play'); label(); render(); stars();
}
function othersOver(o, S) {
  const [title, say, note] = G.modes[game.mode].over(o, { num, place }, S); $('title').textContent = title; $('title').className = 'score'; $('say').textContent = say; $('note').textContent = note || ''; $('thumb-t').textContent = keyboard ? t('ou appuyez sur Espace', 'or press Space') : t('ou levez le pouce pour rejouer', 'or hold a thumbs up to play again'); $('share').hidden = true; label(); render(); setTimeout(() => { if (game.state === 'over') playing(false); }, o.left || o.lost ? 0 : G.overDelay);
}
/** The words of the last run changed: the server has answered. */
function othersSay([title, say, note]) { $('title').textContent = title; $('say').textContent = say; $('note').textContent = note || ''; label(); render(); }
function othersPanel() {
  const m = G.modes[game.mode], N = matchMedia('(max-width: 1000px)').matches ? 3 : 5, p = m.panel(game, { crowd, N }); $('kicker').textContent = ''; $('p-title').textContent = p.title; $('p-count').textContent = p.count || ''; $('p-text').textContent = p.text; $('p-foot').classList.remove('call');
  $('p-rank').innerHTML = p.rows.slice(0, N).map((r) => `<li class="${r.me ? 'me' : ''}${r.free ? 'free' : ''}"><i>${r.i}</i><span>${esc(r.name)}</span><b>${esc(r.v ?? '')}</b></li>`).join(''); p.rows.slice(0, N).forEach((r, i) => { const li = $('p-rank').children[i]; if (r.act) { li.classList.add('do'); li.onclick = r.act; } }); $('p-act').textContent = p.act; $('p-act').onclick = p.fn || (save.me ? invite : () => dialog('new')); $('p-foot').classList.toggle('call', !!p.big);
}
if (G.modes) { for (const b of $('modes').children) b.onclick = () => choose(b.dataset.mode); if (!G.modes.net.attach) $('invite').onclick = invite; }

// ---- Leaderboard
const row = (r, i, me) => `<li class="${me ? 'me' : ''}"><i class="${i === 1 ? 'first' : ''}${i > 999 ? ' long' : ''}">${i}</i><span>${esc(r.n)}${r.k ? `<small>${r.k} ${t(r.k > 1 ? 'jours' : 'jour', r.k > 1 ? 'days' : 'day')}</small>` : r.d && G.note(r.d) ? `<small>${G.note(r.d)}</small>` : ''}</span><b>${num(r.s)}</b></li>`;
const free = (i) => `<li class="free"><i>${i}</i><span>${t('Place libre', 'Free spot')}</span><b></b></li>`;
function myRank() { if (!save.me || !board) return null; const i = board.today.rows.findIndex((r) => r.n === save.me.name); return i >= 0 ? i + 1 : mine && mine.day === board.day ? mine.rank : null; }
let tab = 'today', shown = 20;
function render() {
  const small = matchMedia('(max-width: 1000px)').matches, N = small ? 3 : 5, today = board?.today, me = myRank(), list = [];
  $('p-count').textContent = today?.total ? t(`${num(today.total)} joueur${today.total > 1 ? 's' : ''}`, `${num(today.total)} player${today.total > 1 ? 's' : ''}`) : '';
  if (today) {
    const mineRow = me && (today.rows[me - 1] || { n: save.me.name, s: mine.best });
    if (me && me > N) { for (let i = 1; i <= N - 2; i++) list.push(row(today.rows[i - 1], i)); if (today.rows[me - 2]) list.push(row(today.rows[me - 2], me - 1)); list.push(row(mineRow, me, true)); }
    else for (let i = 1; i <= N; i++) list.push(today.rows[i - 1] ? row(today.rows[i - 1], i, i === me) : free(i));
  } else for (let i = 1; i <= N; i++) list.push(`<li class="free"><i>${i}</i><span>${boardDown ? '' : '…'}</span><b></b></li>`);
  $('p-rank').innerHTML = list.join('');

  const over = !!last, would = today && last && last.s > 0 ? 1 + today.scores.filter((s) => s > last.s).length : null, foot = (text, act, fn, big) => { $('p-text').textContent = text; $('p-act').textContent = act; $('p-act').onclick = fn; $('p-foot').classList.toggle('call', !!big); };
  const see = [t('Voir tout le classement', 'See the whole leaderboard'), () => $('classement').scrollIntoView()], join = [t('S\'inscrire au classement', 'Join the leaderboard'), () => dialog('new')];
  $('kicker').textContent = !over ? (rival() ? '' : isDaily() ? '' : W.practice) : last.state === 'sending' ? t('Vérification du score…', 'Checking the score…') : last.state === 'done' && me ? t(`${place(me)} place aujourd'hui`, `${place(me)} today`) : keyboard ? t('Partie sans caméra', 'Run without a camera') : !isDaily() ? t('Partie d\'entraînement', 'Practice run') : t('Partie terminée', 'Run over');
  if (over && keyboard) foot(t('Sans caméra, le score ne compte pas pour le classement.', 'Without a camera, the score does not count on the leaderboard.'), ...see);
  else if (over && !isDaily()) foot(W.onlyDaily, W.playDaily, () => { seed = +day; menu(); });
  else if (over && (last.state === 'failed' || last.state === 'refused')) foot(last.error, last.state === 'failed' && save.me ? t('Renvoyer mon score', 'Send my score again') : see[0], last.state === 'failed' && save.me ? send : see[1]);
  else if (over && !save.me && last.ticket && would) foot(t(`Avec ${num(last.s)} points, vous prendriez la ${place(would)} place.`, `With ${num(last.s)} points, you would take ${place(would)} place.`), t('Garder ma place', 'Keep my spot'), () => dialog('new'), true);
  else if (over && !last.ticket) foot(t('Le classement ne répondait pas au départ : cette partie ne compte pas.', 'The leaderboard was not answering at the start: this run does not count.'), ...see);
  else if (boardDown && !today) foot(t('Le classement ne répond pas. Vous pouvez jouer quand même.', 'The leaderboard is not answering. You can play anyway.'), t('Réessayer', 'Try again'), getBoard);
  else if (!save.me) foot(t('Jouer est libre. L\'inscription sert seulement à entrer au classement.', 'Playing is free. Signing up only puts you on the leaderboard.'), ...join);
  else if (me) foot(t(`${save.me.name}, vous êtes à la ${place(me)} place sur ${num(today.total)}.`, `${save.me.name}, you are in ${place(me)} place out of ${num(today.total)}.`), ...see);
  else foot(t(`${save.me.name}, pas encore de score aujourd'hui.`, `${save.me.name}, no score yet today.`), ...see);

  if (other()) othersPanel(); else if (G.modes) $('p-title').textContent = t('Aujourd\'hui', 'Today');

  // The whole list
  const b = board?.[tab], mineAt = b && save.me ? b.rows.findIndex((r) => r.n === save.me.name) : -1, full = [];
  if (b) { for (let i = 0; i < Math.max(5, Math.min(shown, b.rows.length)); i++) full.push(b.rows[i] ? row(b.rows[i], i + 1, i === mineAt) : free(i + 1)); const at = mineAt >= shown ? mineAt : tab === 'today' && me > 100 ? me - 1 : -1; if (at >= 0) full.push(row(b.rows[at] || { n: save.me.name, s: mine.best }, at + 1, true).replace('class="me"', 'class="me gap"')); }
  else for (let i = 1; i <= 5; i++) full.push(`<li class="free"><i>${i}</i><span></span><b></b></li>`);
  $('full').innerHTML = full.join(''); $('more').hidden = !b || b.rows.length <= shown;
  for (const k of ['today', 'week']) $(`tab-${k}`).setAttribute('aria-selected', String(tab === k));
  $('champ').textContent = board?.champion ? `${board.champion.n}, ${num(board.champion.s)}` : t('Personne', 'Nobody');
  $('rule').textContent = tab === 'today' ? W.rule : t('On additionne vos meilleurs scores de chaque jour, depuis lundi. Revenir chaque jour rapporte gros.', 'Your best scores of each day add up, since Monday. Coming back every day pays off.');
}
for (const k of ['today', 'week']) $(`tab-${k}`).onclick = () => { tab = k; shown = 20; render(); };
$('more').onclick = () => { shown += 40; render(); };
function newDay() { // midnight in Paris: another tunnel, an empty leaderboard
  const now = parisDay(); if (now === day || game?.state === 'play') return; const was = isDaily(); day = now; mine = null; if (ticket?.day !== day) ticket = null; if (was) { seed = +day; if (game?.state === 'menu') menu(); } getBoard();
}
setInterval(() => {
  newDay(); const left = Math.max(0, Math.floor(((board?.next || 0) - clock()) / 1000)), p = (n) => String(n).padStart(2, '0'); $('clock').textContent = board ? `${p(Math.floor(left / 3600))}:${p(Math.floor(left / 60) % 60)}:${p(left % 60)}` : '--:--:--';
}, 1000);
setInterval(() => { if (!document.hidden && game?.state !== 'play') getBoard(); }, 30000);

// ---- Account, only for those who want one
const code = () => save.me?.code || '';
function chip() { $('chip').textContent = save.me ? save.me.name : t('S\'inscrire', 'Sign up'); }
function dialog(view) {
  for (const v of ['new', 'old', 'me']) $(`j-${v}`).hidden = v !== view; for (const e of ['j-err', 'l-err', 'me-err']) $(e).textContent = '';
  if (view === 'me') { const r = myRank(); $('me-name').textContent = save.me.name; $('me-code').value = code(); $('me-rank').textContent = r ? t(`${place(r)} place aujourd'hui, ${num(board.today.rows[r - 1]?.s ?? mine.best)} points`, `${place(r)} place today, ${num(board.today.rows[r - 1]?.s ?? mine.best)} points`) : t('Pas encore de score aujourd\'hui', 'No score yet today'); $('me-del').textContent = t('Supprimer mon compte', 'Delete my account'); delete $('me-del').dataset.sure; }
  if (view === 'new') $('j-why').textContent = last?.ticket && isDaily() ? t(`Votre partie à ${num(last.s)} points sera comptée.`, `Your run of ${num(last.s)} points will count.`) : t('C\'est facultatif : on peut jouer sans.', 'This is optional: you can play without it.');
  if (!$('join').open) $('join').showModal(); if (view !== 'me') $(view === 'new' ? 'j-name' : 'l-code').focus();
}
{ const m = document.querySelector('details.games'); addEventListener('pointerdown', (e) => { if (m.open && !m.contains(e.target)) m.open = false; }); addEventListener('keydown', (e) => { if (e.key === 'Escape') m.open = false; }); }
$('chip').onclick = () => dialog(save.me ? 'me' : 'new'); $('j-have').onclick = () => dialog('old'); $('j-back').onclick = () => dialog('new'); $('me-ok').onclick = () => $('join').close();
$('join').addEventListener('click', (e) => { if (e.target === $('join')) { const r = $('join').getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) $('join').close(); } });
function form(id, err, act) { $(id).onsubmit = async (e) => { e.preventDefault(); const b = $(id).querySelector('button'); b.disabled = true; $(err).textContent = ''; try { await act(); } catch (x) { $(err).textContent = say(x.code); } b.disabled = false; }; }
form('j-form', 'j-err', async () => { const r = await call('player', { name: $('j-name').value, consent: $('j-ok').checked }); save.me = { name: r.name, code: r.code }; mine = null; keepMe(); chip(); render(); dialog('me'); G.modes?.net.signed?.(); if (last) { await send(); if ($('join').open && !$('j-me').hidden) dialog('me'); } });
form('l-form', 'l-err', async () => { const r = await call('login', { code: $('l-code').value }); save.me = { name: r.name, code: $('l-code').value.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/.{4}/g).join('-') }; mine = null; $('l-code').value = ''; keepMe(); chip(); await getBoard(); dialog('me'); G.modes?.net.signed?.(); if (last) await send(); });
$('me-copy').onclick = async () => { const b = $('me-copy'), old = t('Copier', 'Copy'); try { await navigator.clipboard.writeText(code()); b.textContent = t('Copié', 'Copied'); setTimeout(() => { b.textContent = old; }, 1800); } catch { $('me-code').select(); } };
$('me-out').onclick = () => { save.me = null; mine = null; keepMe(); chip(); render(); $('join').close(); };
$('me-del').onclick = async () => {
  const b = $('me-del'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('Tout effacer, pour de bon ?', 'Erase everything, for good?'); return; }
  b.disabled = true; try { await call('remove', { code: code() }); const n = save.me.name; save.me = null; mine = null; keepMe(); if (board) for (const k of ['today', 'week']) { board[k].rows = board[k].rows.filter((r) => r.n !== n); } if (last) last.state = 'idle'; chip(); render(); $('join').close(); } catch (e) { $('me-err').textContent = say(e.code); } b.disabled = false;
};

// ---- Stars, practice, sharing
const MISSIONS = G.missions;
addEventListener('storage', (e) => { if (e.key !== KEY) return; const me = store.get().me || null; if (me?.code !== save.me?.code) { save.me = me; mine = null; if ($('join').open) $('join').close(); chip(); getBoard(); } }); // signed in or out in another tab
function stars() {
  const open = openMissions(MISSIONS, save.stars); $('stars-t').textContent = `${G.titleFor(t, save.stars.length)}, ${save.stars.length} ${t(save.stars.length > 1 ? 'étoiles' : 'étoile', save.stars.length === 1 ? 'star' : 'stars')} ${t('sur', 'out of')} 12. ${t('Gardées dans ce navigateur, sans compte.', 'Kept in this browser, no account needed.')}`;
  $('missions').innerHTML = open.length ? open.map(({ k, goal, text }) => { const v = Math.min(goal, G.reached(last?.S, k)); return `<div class="mission"><span>${text}<small>${num(v)} / ${num(goal)}</small></span><em><i style="width:${(100 * v) / goal}%"></i></em></div>`; }).join('') : `<p>${t('Toutes les missions sont réussies. Respect.', 'All missions done. Respect.')}</p>`;
  $('random').textContent = isDaily() ? W.random : W.daily;
}
$('random').onclick = () => { if (game?.state === 'play') return; if (other()) { game.setMode('solo'); modeButtons(); } seed = isDaily() ? 1e8 + Math.floor(Math.random() * 8e8) : +day; menu(); scrollTo({ top: 0 }); };
if (keyboard) { $('keys').textContent = t('Revenir à la caméra', 'Back to the camera'); $('keys').href = location.pathname; }
$('keys-t').textContent = keyboard ? W.noCam : W.noCamAd;
$('share').onclick = async () => {
  const b = $('share'), top = best(); if (!top) return; const url = `${location.origin}${location.pathname}?defi=${writeChallenge({ seed, score: top.s, dist: top.d, name: save.me?.name || '' })}`, back = () => setTimeout(() => { b.textContent = t('Défier un ami', 'Challenge a friend'); }, 2200);
  if (matchMedia('(pointer: coarse)').matches && navigator.share) { try { await navigator.share({ url, text: W.share(num(top.s)) }); } catch { /* closed */ } return; }
  try { await navigator.clipboard.writeText(url); b.textContent = t('Lien copié', 'Link copied'); back(); } catch { prompt(t('Copiez ce lien :', 'Copy this link:'), url); }
};
$('play').onclick = go;
addEventListener('keydown', (e) => { if (e.key === ' ' && !e.repeat && !$('join').open && scrollY < innerHeight / 2 && !e.target.closest?.('button, a, input')) { e.preventDefault(); go(); } });
addEventListener('resize', render);
if (game) G.modes?.net.attach?.({ game, call, save, say, dialog, esc, num, choose, go, menu, modeButtons, othersSay, othersPanel, b64, playing, run: () => ticket?.ticket || null });
chip(); if (G.modes && game && params.has('arene')) { game.setMode('net', { arena: (params.get('arene') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) }); getCrowd(); } menu(); if (game) modeButtons(); if (game) G.modes?.net.boot?.(params); getBoard(); getTicket().then(newDay); window.hlm = game; window.hlmSite = { get board() { return board; }, get last() { return last; }, getBoard };
