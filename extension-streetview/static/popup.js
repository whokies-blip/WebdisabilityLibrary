const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const L = FR ? {
  on: '▶ Activer la tête dans Street View', off: '■ Désactiver',
  help: 'Ouvrez Street View dans Google Maps. Tête droite 1 s pour calibrer, puis tournez la tête pour regarder autour. Approchez-vous de l\'écran pour zoomer. Ouvrez la bouche pour avancer. Un sourire tenu recentre. Raccourci : Alt+Maj+S.',
  natural: '👀 Regard libre', joystick: '🕹 Joystick', center: '🎯 Recentrer la tête', set: 'Réglages', gain: 'Amplification du regard :', forward: 'Bouche ouverte = avancer', ix: 'Inverser gauche / droite', iy: 'Inverser haut / bas', hud: 'Afficher la boussole', zoom: 'Zoom en s\'approchant de l\'écran', cam: 'Miniature de la caméra', setup: '📷 Réglage de la caméra', by: 'Par',
} : {
  on: '▶ Turn head control on', off: '■ Turn off',
  help: 'Open Street View in Google Maps. Keep your head straight 1 s to calibrate, then turn your head to look around. Lean towards the screen to zoom. Open your mouth to step forward. A held smile re-centres. Shortcut: Alt+Shift+S.',
  natural: '👀 Free look', joystick: '🕹 Joystick', center: '🎯 Re-centre the head', set: 'Settings', gain: 'Look amplification:', forward: 'Open mouth = step forward', ix: 'Invert left / right', iy: 'Invert up / down', hud: 'Show the compass', zoom: 'Zoom by leaning towards the screen', cam: 'Camera thumbnail', setup: '📷 Camera setup', by: 'By',
};
const $ = (id) => document.getElementById(id);
for (const [id, k] of [['help', 'help'], ['center', 'center'], ['l-set', 'set'], ['l-gain', 'gain'], ['l-forward', 'forward'], ['l-ix', 'ix'], ['l-iy', 'iy'], ['l-hud', 'hud'], ['l-zoom', 'zoom'], ['l-cam', 'cam'], ['setup', 'setup'], ['l-by', 'by']]) $(id).textContent = L[k];
$('mode').querySelector('[data-m="natural"]').textContent = L.natural; $('mode').querySelector('[data-m="joystick"]').textContent = L.joystick;
const DEF = { mode: 'natural', gain: 3, invertX: false, invertY: false, forward: true, hud: true, zoom: true, cam: true };
let st = {};
async function load() {
  st = await chrome.storage.local.get(['enabled', 'settings']); const s = { ...DEF, ...(st.settings || {}) };
  $('toggle').textContent = st.enabled ? L.off : L.on; $('toggle').classList.toggle('on', !!st.enabled);
  $('mode').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.m === s.mode));
  $('gain').value = s.gain; $('v-gain').textContent = `×${s.gain}`;
  for (const k of ['forward', 'invertX', 'invertY', 'hud', 'zoom', 'cam']) $(k).checked = s[k];
}
const save = (patch) => chrome.storage.local.set({ settings: { ...DEF, ...(st.settings || {}), ...patch } });
$('toggle').onclick = () => chrome.storage.local.set({ enabled: !st.enabled });
$('mode').onclick = (e) => { const b = e.target.closest('button'); if (b) save({ mode: b.dataset.m }); };
$('gain').oninput = () => { $('v-gain').textContent = `×${$('gain').value}`; save({ gain: +$('gain').value }); };
for (const k of ['forward', 'invertX', 'invertY', 'hud', 'zoom', 'cam']) $(k).onchange = () => save({ [k]: $(k).checked });
$('center').onclick = () => chrome.runtime.sendMessage({ target: 'offscreen', type: 'sv:recenter' }).catch(() => {});
$('setup').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') });
chrome.storage.onChanged.addListener(load);
load();
