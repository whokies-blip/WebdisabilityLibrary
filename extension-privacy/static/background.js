// HeadTrack Privacy Shield: background service worker.
// The camera runs once, in an offscreen document. Its decision is sent to every tab, where the
// content script shows or hides the blurred veil.
const OFFSCREEN = 'offscreen.html';
let creating = null, last = null;

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({ url: OFFSCREEN, reasons: ['USER_MEDIA'], justification: 'Webcam face detection, processed locally, to blur the screen when you leave or someone looks at it.' });
  try { await creating; } finally { creating = null; }
}
async function start() {
  await ensureOffscreen(); // the offscreen document starts the camera by itself when it loads
  injectOpenTabs();
}
// Tabs opened before the extension was installed have no content script yet: add it.
async function injectOpenTabs() {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*', 'file:///*'] });
  for (const t of tabs) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['content.js'] }).catch(() => {});
}
async function stop() {
  last = null;
  await broadcast({ type: 'priv:state', state: { blur: false, reason: '' } });
  if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
}
async function broadcast(msg) {
  const tabs = await chrome.tabs.query({});
  await Promise.all(tabs.map((t) => (t.id != null ? chrome.tabs.sendMessage(t.id, msg).catch(() => {}) : null)));
}
function badge(state) {
  const text = !state ? '' : state.paused ? '⏸' : state.blur ? '!' : '';
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: state?.blur ? '#c62828' : '#555' });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target === 'offscreen') return false;
  switch (msg.type) {
    case 'priv:state':
      last = msg.state;
      if (msg.changed) { broadcast(msg); badge(msg.state); }
      return false;
    case 'priv:cam-error':
      if (msg.error === 'NotAllowedError' || msg.error === 'NotFoundError') chrome.tabs.create({ url: chrome.runtime.getURL('setup.html?needed=1') });
      return false;
    case 'priv:config-get':
      chrome.storage.local.get(['settings', 'owner', 'pausedUntil']).then(sendResponse);
      return true;
    case 'priv:owner':
      chrome.storage.local.set({ owner: msg.owner });
      return false;
    case 'priv:get':
      sendResponse(last);
      return false;
    case 'priv:start':
      chrome.storage.local.set({ enabled: true });
      sendResponse({ ok: true });
      return false;
    case 'priv:enroll':
      ensureOffscreen().then(() => chrome.runtime.sendMessage({ target: 'offscreen', type: 'priv:enroll' })).then(sendResponse, () => sendResponse({ ok: false }));
      return true;
  }
  return false;
});

async function sync() {
  const { enabled } = await chrome.storage.local.get('enabled');
  if (enabled) start(); else stop();
  chrome.action.setTitle({ title: enabled ? 'HeadTrack Privacy Shield: on' : 'HeadTrack Privacy Shield: off' });
  if (!enabled) badge(null);
}
chrome.storage.onChanged.addListener(async (c) => {
  if (c.enabled) sync();
  if ((c.settings || c.owner || c.pausedUntil) && (await chrome.offscreen.hasDocument())) {
    const config = await chrome.storage.local.get(['settings', 'owner', 'pausedUntil']);
    chrome.runtime.sendMessage({ target: 'offscreen', type: 'priv:config', config }).catch(() => {});
  }
});
chrome.runtime.onStartup.addListener(sync);
chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'toggle-shield') return;
  const { enabled } = await chrome.storage.local.get('enabled');
  chrome.storage.local.set({ enabled: !enabled });
});
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') });
  sync();
});
