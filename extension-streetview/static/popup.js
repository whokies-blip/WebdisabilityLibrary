const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const L = FR ? {
  on: '▶ Activer la tête dans Street View', off: '■ Désactiver',
  help: 'Ouvrez Street View dans Google Maps. Tête droite 1 s pour calibrer, puis tournez la tête pour faire tourner la vue : plus vous la tournez, plus ça va vite ; tête droite, la vue s\'arrête. Approchez-vous de l\'écran pour zoomer. Ouvrez la bouche pour avancer. Pouce levé : photo de l\'écran. Un sourire tenu recentre. Raccourci : Alt+Maj+S.',
  natural: '👀 Regard libre', joystick: '🕹 Joystick', center: '🎯 Recentrer la tête', set: 'Réglages', gain: 'Vitesse de rotation max :', forward: 'Bouche ouverte = avancer', snap: 'Pouce levé 👍 = photo de l\'écran', ix: 'Inverser gauche / droite', iy: 'Inverser haut / bas', hud: 'Afficher la boussole', zoom: 'Zoom en s\'approchant de l\'écran', cam: 'Miniature de la caméra', setup: '📷 Réglage de la caméra', by: 'Par',
} : {
  on: '▶ Turn head control on', off: '■ Turn off',
  help: 'Open Street View in Google Maps. Keep your head straight 1 s to calibrate, then turn your head to turn the view: the further you turn it, the faster it goes; head straight, it stops. Lean towards the screen to zoom. Open your mouth to step forward. Thumbs up: screenshot. A held smile re-centres. Shortcut: Alt+Shift+S.',
  natural: '👀 Free look', joystick: '🕹 Joystick', center: '🎯 Re-centre the head', set: 'Settings', gain: 'Top turning speed:', forward: 'Open mouth = step forward', snap: 'Thumbs up 👍 = screenshot', ix: 'Invert left / right', iy: 'Invert up / down', hud: 'Show the compass', zoom: 'Zoom by leaning towards the screen', cam: 'Camera thumbnail', setup: '📷 Camera setup', by: 'By',
};
const $ = (id) => document.getElementById(id);
for (const [id, k] of [['help', 'help'], ['center', 'center'], ['l-set', 'set'], ['l-gain', 'gain'], ['l-forward', 'forward'], ['l-snap', 'snap'], ['l-ix', 'ix'], ['l-hud', 'hud'], ['l-zoom', 'zoom'], ['l-cam', 'cam'], ['setup', 'setup'], ['l-by', 'by']]) $(id).textContent = L[k];
const DEF = { snap: true, gain: 3, invertX: false, invertY: false, forward: true, hud: true, zoom: true, cam: true };
let st = {};
async function load() {
  st = await chrome.storage.local.get(['enabled', 'settings']); const s = { ...DEF, ...(st.settings || {}) };
  $('toggle').textContent = st.enabled ? L.off : L.on; $('toggle').classList.toggle('on', !!st.enabled);
  $('gain').value = s.gain; $('v-gain').textContent = `${40 * s.gain}°/s`;
  for (const k of ['forward', 'invertX', 'hud', 'zoom', 'cam']) $(k).checked = s[k];
  $('snap').checked = s.snap && (await chrome.permissions.contains({ origins: ['<all_urls>'] }));
}
const save = (patch) => chrome.storage.local.set({ settings: { ...DEF, ...(st.settings || {}), ...patch } });
$('toggle').onclick = () => chrome.storage.local.set({ enabled: !st.enabled });
$('gain').oninput = () => { $('v-gain').textContent = `${40 * $('gain').value}°/s`; save({ gain: +$('gain').value }); };
for (const k of ['forward', 'invertX', 'hud', 'zoom', 'cam']) $(k).onchange = () => save({ [k]: $(k).checked });
// Photographing the tab needs Chrome's "all sites" access: asked here, once, on a click.
$('snap').onchange = async () => {
  if ($('snap').checked && !(await chrome.permissions.request({ origins: ['<all_urls>'] }))) { $('snap').checked = false; return; }
  save({ snap: $('snap').checked });
};
$('center').onclick = () => chrome.runtime.sendMessage({ target: 'offscreen', type: 'sv:recenter' }).catch(() => {});
$('setup').onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') });
chrome.storage.onChanged.addListener(load);
load();
