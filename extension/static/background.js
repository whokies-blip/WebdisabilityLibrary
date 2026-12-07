// HeadTrackDisability — background service worker.
// The camera runs once, in an offscreen document; its frames are forwarded to the active tab,
// where the content script moves the pointer. Eye control keeps working across tabs and pages
// without asking for camera permission on every website.

const OFFSCREEN = 'offscreen.html';
let activeTabId = null;
let creating = null;

async function refreshActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  activeTabId = tab?.id ?? null;
}
chrome.tabs.onActivated.addListener(({ tabId }) => (activeTabId = tabId));
chrome.windows.onFocusChanged.addListener(() => refreshActiveTab());
refreshActiveTab();

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating ??= chrome.offscreen.createDocument({
    url: OFFSCREEN,
    reasons: ['USER_MEDIA'],
    justification: 'Webcam head tracking, processed locally to move the pointer.',
  });
  try {
    await creating;
  } finally {
    creating = null;
  }
}

async function startCamera() {
  await ensureOffscreen();
  const res = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'cam:start' });
  if (!res?.ok && res?.error === 'NotAllowedError') {
    // The camera has never been allowed for the extension: open the setup page.
    chrome.tabs.create({ url: chrome.runtime.getURL('setup.html?needed=1') });
  }
  return res;
}

async function stopCamera() {
  if (await chrome.offscreen.hasDocument()) await chrome.offscreen.closeDocument();
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.target === 'offscreen') return false;
  switch (msg.type) {
    case 'ht:start':
      if (sender.tab?.id != null && sender.tab.active) activeTabId = sender.tab.id;
      startCamera().then(sendResponse, (e) => sendResponse({ ok: false, error: e.name, message: e.message }));
      return true;
    case 'cam:frame':
    case 'cam:status':
      if (activeTabId != null) chrome.tabs.sendMessage(activeTabId, msg).catch(() => {});
      return false;
    case 'ht:recenter':
      if (activeTabId != null) chrome.tabs.sendMessage(activeTabId, msg).catch(() => {});
      return false;
  }
  return false;
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled && !changes.enabled.newValue) stopCamera();
});

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'toggle-head-control') return;
  const { enabled } = await chrome.storage.local.get('enabled');
  chrome.storage.local.set({ enabled: !enabled });
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: chrome.runtime.getURL('setup.html') });
});
