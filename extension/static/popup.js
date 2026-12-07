const $ = (id) => document.getElementById(id);
const DEFAULTS = { dwellClick: false, headSensitivity: 1, dwellTime: 1000, winkMs: 1000, winkClicks: true, winkSwapEyes: false, headInvertX: false, headInvertY: false, keyboardLayout: 'qwerty' };

async function load() {
  const { enabled = false, settings = {} } = await chrome.storage.local.get(['enabled', 'settings']);
  const s = { ...DEFAULTS, ...settings };
  render(enabled);
  $('sens').value = s.headSensitivity;
  $('dwell').value = s.dwellTime;
  $('winkms').value = s.winkMs;
  $('wink').checked = s.winkClicks;
  $('dwellclick').checked = s.dwellClick;
  $('swap').checked = s.winkSwapEyes;
  $('invx').checked = s.headInvertX;
  $('invy').checked = s.headInvertY;
  $('layout').value = s.keyboardLayout;
  labels();
}

function render(enabled) {
  $('toggle').textContent = enabled ? '■ Stop head control' : '▶ Start head control';
  $('toggle').classList.toggle('on', enabled);
  $('center').disabled = !enabled;
}

function labels() {
  $('v-sens').textContent = '×' + (+$('sens').value).toFixed(1);
  $('v-dwell').textContent = (+$('dwell').value / 1000).toFixed(1) + ' s';
  $('v-wink').textContent = (+$('winkms').value / 1000).toFixed(1) + ' s';
}

async function save() {
  labels();
  const settings = {
    headSensitivity: +$('sens').value,
    dwellTime: +$('dwell').value,
    winkMs: +$('winkms').value,
    winkClicks: $('wink').checked,
    dwellClick: $('dwellclick').checked,
    winkSwapEyes: $('swap').checked,
    headInvertX: $('invx').checked,
    headInvertY: $('invy').checked,
    keyboardLayout: $('layout').value,
  };
  await chrome.storage.local.set({ settings });
}

$('toggle').addEventListener('click', async () => {
  const { enabled } = await chrome.storage.local.get('enabled');
  await chrome.storage.local.set({ enabled: !enabled });
  render(!enabled);
  if (!enabled) window.close(); // let the person look at the page
});
$('center').addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'ht:recenter' });
  window.close();
});
$('setup').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') }));
for (const id of ['sens', 'dwell', 'winkms']) $(id).addEventListener('input', save);
for (const id of ['wink', 'dwellclick', 'swap', 'invx', 'invy', 'layout']) $(id).addEventListener('change', save);
load();
