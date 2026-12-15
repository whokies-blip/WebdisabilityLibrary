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
  if (msg.type === 'sv:snap') snap();
  if (msg.type === 'sv:cam-error' && (msg.error === 'NotAllowedError' || msg.error === 'NotFoundError')) chrome.tabs.create({ url: chrome.runtime.getURL('setup.html?needed=1') });
  return false;
});
// Photo of the screen (thumbs up): the extension's own overlay is hidden first, so the camera
// thumbnail never ends up in the picture; the PNG goes to Downloads/HeadTrack-StreetView/.
let snapping = false;
async function snap() {
  if (snapping) return null; snapping = true;
  try {
    const { enabled, settings } = await chrome.storage.local.get(['enabled', 'settings']);
    if (!enabled || settings?.snap === false) return null;
    // Chrome only lets an extension photograph a tab with the "all sites" access, asked for once
    // from the extension's menu (a thumbs up cannot ask for it).
    if (!(await chrome.permissions.contains({ origins: ['<all_urls>'] }))) {
      await refreshActive();
      if (activeTab?.id != null) chrome.tabs.sendMessage(activeTab.id, { type: 'sv:snap-failed', needPermission: true }).catch(() => {});
      return null;
    }
    await refreshActive();
    const tab = activeTab; if (!tab || !MAPS.test(tab.url || '')) return null;
    await chrome.tabs.sendMessage(tab.id, { type: 'sv:snap-hide' }).catch(() => {});
    let src;
    try { src = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }); }
    finally { chrome.tabs.sendMessage(tab.id, { type: 'sv:snap-show' }).catch(() => {}); }
    const m = /@([-\d.]+),([-\d.]+)/.exec(tab.url || ''), d = new Date(), p = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
    const filename = `HeadTrack-StreetView/streetview${m ? `_${(+m[1]).toFixed(5)}_${(+m[2]).toFixed(5)}` : ''}_${stamp}.png`;
    const id = await chrome.downloads.download({ url: src, filename, saveAs: false, conflictAction: 'uniquify' });
    chrome.tabs.sendMessage(tab.id, { type: 'sv:snapped', src, filename }).catch(() => {});
    return { id, filename };
  } catch (e) {
    if (activeTab?.id != null) chrome.tabs.sendMessage(activeTab.id, { type: 'sv:snap-failed', message: e?.message || String(e) }).catch(() => {});
    return null;
  } finally { snapping = false; }
}
self.__snap = snap; // for the end-to-end test

async function sync() { const { enabled } = await chrome.storage.local.get('enabled'); if (enabled) { await refreshActive(); ensureOffscreen(); } else stop(); chrome.action.setBadgeText({ text: enabled ? 'ON' : '' }); chrome.action.setBadgeBackgroundColor({ color: '#16a34a' }); }
chrome.storage.onChanged.addListener((c) => { if (c.enabled) sync(); });
chrome.runtime.onStartup.addListener(sync);
chrome.commands.onCommand.addListener(async (cmd) => { if (cmd !== 'toggle') return; const { enabled } = await chrome.storage.local.get('enabled'); chrome.storage.local.set({ enabled: !enabled }); });
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') }); sync(); });
