const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const L = FR ? {
  start: '▶ Activer la protection', stop: '■ Désactiver la protection', off: 'Protection désactivée', clear: 'Écran net', blur: 'Écran flouté', paused: 'En pause',
  nobody: 'personne devant l\'écran', two: 'quelqu\'un regarde votre écran', stranger: 'visage non reconnu', verify: 'vérification du visage',
  faces0: 'Aucun visage', faces1: '1 visage', facesN: (n) => `${n} visages`, noOwner: 'Aucun visage enregistré', known: (s) => `Reconnu · ${s} %`, unknown: (s) => `Inconnu · ${s} %`,
  react: (ms) => `Dernier floutage en ${ms} ms`, reactNone: 'Pas encore de floutage',
  enroll: '🙂 Enregistrer mon visage', reenroll: '🙂 Réenregistrer', forget: '🗑 Oublier', enrolling: 'Regardez l\'écran 4 secondes : bougez un peu la tête, souriez, parlez…', old: 'Nouvelle reconnaissance faciale : réenregistrez votre visage.', loading: 'Chargement du modèle de reconnaissance…',
  enrolled: 'Visage enregistré : seul vous laissez l\'écran net.', enrollFail: 'Pas assez d\'images de face : recommencez face à la caméra, bien éclairé.', enrollNeedOn: 'Activez d\'abord la protection.',
  noOwnerHelp: 'Sans visage enregistré, n\'importe quel visage seul laisse l\'écran net.',
  pause: '⏸ Pause 10 minutes', resume: '▶ Reprendre maintenant', set: 'Réglages', delay: 'Délai si personne :', two: 'Flouter si un 2ᵉ visage apparaît', rec: 'Flouter si le visage n\'est pas reconnu',
  setup: '📷 Réglage de la caméra', by: 'Par',
} : {
  start: '▶ Turn protection on', stop: '■ Turn protection off', off: 'Protection off', clear: 'Screen clear', blur: 'Screen blurred', paused: 'Paused',
  nobody: 'nobody in front of the screen', two: 'someone is looking at your screen', stranger: 'face not recognised', verify: 'checking your face',
  faces0: 'No face', faces1: '1 face', facesN: (n) => `${n} faces`, noOwner: 'No enrolled face', known: (s) => `Recognised · ${s} %`, unknown: (s) => `Unknown · ${s} %`,
  react: (ms) => `Last blur in ${ms} ms`, reactNone: 'No blur yet',
  enroll: '🙂 Enrol my face', reenroll: '🙂 Enrol again', forget: '🗑 Forget', enrolling: 'Look at the screen for 4 seconds: move your head a little, smile, talk…', old: 'New face recognition: enrol your face again.', loading: 'Loading the recognition model…',
  enrolled: 'Face enrolled: only you keep the screen clear.', enrollFail: 'Not enough frontal frames: try again facing the camera, in good light.', enrollNeedOn: 'Turn protection on first.',
  noOwnerHelp: 'With no enrolled face, any single face keeps the screen clear.',
  pause: '⏸ Pause for 10 minutes', resume: '▶ Resume now', set: 'Settings', delay: 'Delay if nobody:', two: 'Blur when a 2nd face appears', rec: 'Blur when the face is not recognised',
  setup: '📷 Camera setup', by: 'By',
};
const $ = (id) => document.getElementById(id);
for (const [id, k] of [['l-set', 'set'], ['l-delay', 'delay'], ['l-two', 'two'], ['l-rec', 'rec'], ['setup', 'setup'], ['l-by', 'by'], ['forget', 'forget']]) $(id).textContent = L[k];

let st = {}, state = null;
const DEF = { delay: 150, two: true, rec: true };
async function load() {
  st = await chrome.storage.local.get(['enabled', 'settings', 'owner', 'pausedUntil']);
  st.oldOwner = !!st.owner && st.owner.v !== 3; if (st.oldOwner) st.owner = null; // proportions-based owners from 1.x
  const s = { ...DEF, ...(st.settings || {}) };
  $('delay').value = s.delay; $('v-delay').textContent = `${s.delay} ms`; $('two').checked = s.two; $('rec2').checked = s.rec;
  paint();
}
function paint() {
  const on = !!st.enabled, paused = (st.pausedUntil || 0) > Date.now();
  $('toggle').textContent = on ? L.stop : L.start; $('toggle').classList.toggle('on', on);
  const pill = $('st');
  if (!on) { pill.className = 'pill off'; pill.textContent = L.off; }
  else if (paused) { pill.className = 'pill off'; pill.textContent = L.paused; }
  else if (state?.blur) { pill.className = 'pill ko'; pill.textContent = `${L.blur} · ${L[state.reason] || ''}`; }
  else { pill.className = 'pill ok'; pill.textContent = L.clear; }
  const n = on && state ? state.faces : null;
  $('fi').textContent = n >= 2 ? '🙂👀' : n === 1 ? '🙂' : '∅';
  $('fc').textContent = n == null ? '–' : n === 0 ? L.faces0 : n === 1 ? L.faces1 : L.facesN(n);
  const sc = state?.score;
  $('rec').textContent = !st.owner ? (st.oldOwner ? L.old : L.noOwner) : on && state && !state.modelReady ? L.loading : !on || sc == null || n !== 1 ? '–' : sc >= 0.5 ? L.known(Math.round(sc * 100)) : L.unknown(Math.round(sc * 100));
  $('rm').style.width = `${!st.owner || sc == null || n !== 1 ? 0 : sc * 100}%`; $('rm').style.background = sc != null && sc < 0.5 ? '#d92d20' : '#22a55a';
  $('re').textContent = state?.lastReact != null ? L.react(state.lastReact) : L.reactNone;
  $('enroll').textContent = st.owner ? L.reenroll : L.enroll; $('forget').hidden = !st.owner;
  if (!$('em').dataset.busy) $('em').textContent = st.owner ? L.enrolled : st.oldOwner ? L.old : L.noOwnerHelp;
  $('pause').textContent = paused ? L.resume : L.pause; $('pause').disabled = !on;
}
$('toggle').onclick = () => chrome.storage.local.set({ enabled: !st.enabled });
$('pause').onclick = () => chrome.storage.local.set({ pausedUntil: (st.pausedUntil || 0) > Date.now() ? 0 : Date.now() + 10 * 60 * 1000 });
$('forget').onclick = () => chrome.storage.local.remove('owner');
$('enroll').onclick = async () => {
  if (!st.enabled) { $('em').textContent = L.enrollNeedOn; return; }
  $('em').dataset.busy = '1'; $('em').textContent = L.enrolling; $('ep').hidden = false; $('enroll').disabled = true;
  await chrome.runtime.sendMessage({ type: 'priv:enroll' });
};
const saveSettings = () => chrome.storage.local.set({ settings: { delay: +$('delay').value, two: $('two').checked, rec: $('rec2').checked } });
$('delay').oninput = () => { $('v-delay').textContent = `${$('delay').value} ms`; saveSettings(); };
$('two').onchange = saveSettings; $('rec2').onchange = saveSettings;
$('setup').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') });
chrome.storage.onChanged.addListener(load);
chrome.runtime.onMessage.addListener((m) => {
  if (m.type === 'priv:state') { state = m.state; paint(); }
  if (m.type === 'priv:enroll-progress') $('ep').firstElementChild.style.width = `${m.k * 100}%`;
  if (m.type === 'priv:enroll-done') { delete $('em').dataset.busy; $('ep').hidden = true; $('enroll').disabled = false; $('em').textContent = m.ok ? L.enrolled : L.enrollFail; }
});
chrome.runtime.sendMessage({ type: 'priv:get' }).then((s) => { state = s; paint(); }).catch(() => {});
load();
