// HeadTrack Street View: background service worker. The camera runs once in an offscreen document;
// its head movements are forwarded to the active Google Maps tab.
const OFFSCREEN = 'offscreen.html';
const MAPS = /^https:\/\/(www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/)/;
let creating = null, activeTab = null;
async function refreshActive() { const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true }); activeTab = t || null; }
chrome.tabs.onActivated.addListener(refreshActive); chrome.tabs.onUpdated.addListener((id, ch, t) => { if (t.active) activeTab = t; }); chrome.windows.onFocusChanged.addListener(refreshActive);
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({ url: OFFSCREEN, reasons: ['USER_MEDIA'], justification: 'Webcam head tracking, processed locally, to look around Street View.' });
  try { await creating; } finally { creating = null; }
}
async function stop() { if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument(); }
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.target === 'offscreen') return false;
  if (msg.type === 'sv:head' || msg.type === 'sv:thumb' || msg.type === 'sv:calibrated' || msg.type === 'sv:recentred') {
    if (activeTab?.id != null && MAPS.test(activeTab.url || '')) chrome.tabs.sendMessage(activeTab.id, msg).catch(() => {});
    else if (!activeTab) refreshActive();
  }
  if (msg.type === 'sv:cam-error' && (msg.error === 'NotAllowedError' || msg.error === 'NotFoundError')) chrome.tabs.create({ url: chrome.runtime.getURL('setup.html?needed=1') });
  return false;
});
async function sync() { const { enabled } = await chrome.storage.local.get('enabled'); if (enabled) { await refreshActive(); ensureOffscreen(); } else stop(); chrome.action.setBadgeText({ text: enabled ? 'ON' : '' }); chrome.action.setBadgeBackgroundColor({ color: '#16a34a' }); }
chrome.storage.onChanged.addListener((c) => { if (c.enabled) sync(); });
chrome.runtime.onStartup.addListener(sync);
chrome.commands.onCommand.addListener(async (cmd) => { if (cmd !== 'toggle') return; const { enabled } = await chrome.storage.local.get('enabled'); chrome.storage.local.set({ enabled: !enabled }); });
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') }); sync(); });
