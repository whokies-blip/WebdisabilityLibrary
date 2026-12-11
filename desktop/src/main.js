// HeadTrack Privacy Shield — desktop app (Windows, macOS, Linux).
// - a hidden "detector" window runs the webcam + MediaPipe and decides (same code as the Chrome extension);
// - one transparent, always-on-top veil window per screen blurs everything behind it (macOS vibrancy,
//   Windows 11 acrylic; a dark veil elsewhere);
// - a tray / menu bar icon gives the settings. Nothing leaves the computer.
const { app, BrowserWindow, Tray, Menu, nativeImage, screen, ipcMain, protocol, net, session, systemPreferences, shell, powerMonitor } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { execFile } = require('node:child_process');

const FR = () => (app.getLocale() || '').toLowerCase().startsWith('fr');
const ROOT = __dirname; // the assembled app folder (detector.js, vendor/, popup.html…)
if (process.env.HTPS_FAKE_CAMERA) { app.commandLine.appendSwitch('use-fake-device-for-media-stream'); app.commandLine.appendSwitch('use-fake-ui-for-media-stream'); }
if (process.env.HTPS_USER_DATA) app.setPath('userData', process.env.HTPS_USER_DATA);
if (!app.requestSingleInstanceLock()) app.quit();

// Files are served from app://shield/…, a secure origin where fetch and WebAssembly work.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

// ---------------- Storage (a JSON file, same keys as chrome.storage.local in the extension) ----------------
const STORE = () => path.join(app.getPath('userData'), 'settings.json');
let store = {};
function loadStore() { try { store = JSON.parse(fs.readFileSync(STORE(), 'utf8')); } catch { store = {}; } }
function saveStore() { fs.mkdirSync(path.dirname(STORE()), { recursive: true }); fs.writeFileSync(STORE(), JSON.stringify(store)); }
function setStore(obj) {
  const changes = {};
  for (const [k, v] of Object.entries(obj)) { changes[k] = { oldValue: store[k], newValue: v }; if (v === undefined) delete store[k]; else store[k] = v; }
  saveStore();
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('storage:changed', changes);
  onStoreChanged(changes);
}

// ---------------- Windows ----------------
let detector = null, panel = null, setupWin = null, tray = null, last = null;
const veils = new Map(); // display id -> BrowserWindow
const isWin10 = process.platform === 'win32' && Number(os.release().split('.')[2] || 0) < 22000;
const prefs = { preload: path.join(ROOT, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false, backgroundThrottling: false };

function startDetector() {
  if (detector && !detector.isDestroyed()) return;
  detector = new BrowserWindow({ show: false, width: 320, height: 240, webPreferences: prefs });
  detector.loadURL('app://shield/detector.html');
  detector.on('closed', () => { detector = null; });
}
function stopDetector() { if (detector && !detector.isDestroyed()) detector.destroy(); detector = null; last = null; applyVeil(null); }

function makeVeil(d) {
  const opts = {
    x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
    frame: false, transparent: true, resizable: false, movable: false, focusable: false, skipTaskbar: true, hasShadow: false,
    alwaysOnTop: true, fullscreenable: false, show: false, backgroundColor: '#00000000', webPreferences: prefs,
  };
  // Native blur of whatever is behind the window.
  if (process.platform === 'darwin') Object.assign(opts, { vibrancy: 'fullscreen-ui', visualEffectState: 'active' });
  else if (process.platform === 'win32' && !isWin10) Object.assign(opts, { backgroundMaterial: 'acrylic' });
  const w = new BrowserWindow(opts);
  w.setAlwaysOnTop(true, 'screen-saver');
  w.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  w.setIgnoreMouseEvents(true);
  w.loadURL(`app://shield/veil.html?opaque=${process.platform === 'darwin' || (process.platform === 'win32' && !isWin10) ? 0 : 1}`);
  veils.set(d.id, w);
  return w;
}
function syncVeils() {
  const ds = screen.getAllDisplays(), ids = new Set(ds.map((d) => d.id));
  for (const [id, w] of veils) if (!ids.has(id)) { w.destroy(); veils.delete(id); }
  for (const d of ds) { const w = veils.get(d.id) || makeVeil(d); w.setBounds(d.bounds); }
}
let veilOn = false, blurredSince = 0, lockTimer = null;
function applyVeil(state) {
  const on = !!state?.blur;
  for (const w of veils.values()) w.webContents.send('veil:state', state || { blur: false });
  if (on === veilOn) return;
  veilOn = on;
  for (const w of veils.values()) {
    if (on) { w.setIgnoreMouseEvents(false); w.showInactive(); w.setAlwaysOnTop(true, 'screen-saver'); w.moveTop(); }
    else { w.setIgnoreMouseEvents(true); w.hide(); }
  }
  // Optional: lock the session after a while with nobody in front.
  clearTimeout(lockTimer);
  if (on && state.reason === 'nobody' && store.settings?.lockAfter > 0) lockTimer = setTimeout(lockSession, store.settings.lockAfter * 1000);
  updateTray();
}
function lockSession() {
  if (process.platform === 'win32') execFile('rundll32.exe', ['user32.dll,LockWorkStation']);
  else if (process.platform === 'darwin') execFile('pmset', ['displaysleepnow']); // locks when "require password" is on (default)
  else execFile('loginctl', ['lock-session']);
}

function openPanel() {
  if (panel && !panel.isDestroyed()) { panel.show(); panel.focus(); return; }
  panel = new BrowserWindow({ width: 360, height: 760, resizable: false, minimizable: false, maximizable: false, fullscreenable: false, title: 'HeadTrack Privacy Shield', autoHideMenuBar: true, webPreferences: prefs });
  panel.loadURL('app://shield/popup.html');
  panel.on('closed', () => { panel = null; });
}
function openSetup(needed) {
  if (setupWin && !setupWin.isDestroyed()) { setupWin.show(); setupWin.focus(); return; }
  setupWin = new BrowserWindow({ width: 820, height: 760, title: 'HeadTrack Privacy Shield', autoHideMenuBar: true, webPreferences: prefs });
  setupWin.loadURL(`app://shield/setup.html${needed ? '?needed=1' : ''}`);
  setupWin.on('closed', () => { setupWin = null; });
}

// ---------------- Tray ----------------
function trayIcon() {
  const f = process.platform === 'darwin' ? 'trayTemplate.png' : 'tray.png';
  const img = nativeImage.createFromPath(path.join(ROOT, 'icons', f));
  if (process.platform === 'darwin') img.setTemplateImage(true);
  return img;
}
function updateTray() {
  if (!tray) return;
  const fr = FR(), on = !!store.enabled, paused = (store.pausedUntil || 0) > Date.now();
  const status = !on ? (fr ? 'Protection désactivée' : 'Protection off') : paused ? (fr ? 'En pause' : 'Paused') : veilOn ? (fr ? 'Écran flouté' : 'Screen blurred') : (fr ? 'Écran net' : 'Screen clear');
  tray.setToolTip(`HeadTrack Privacy Shield · ${status}`);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: status, enabled: false },
    { type: 'separator' },
    { label: on ? (fr ? 'Désactiver la protection' : 'Turn protection off') : (fr ? 'Activer la protection' : 'Turn protection on'), click: () => setStore({ enabled: !on }) },
    { label: paused ? (fr ? 'Reprendre maintenant' : 'Resume now') : (fr ? 'Pause 10 minutes' : 'Pause for 10 minutes'), enabled: on, click: () => setStore({ pausedUntil: paused ? 0 : Date.now() + 600000 }) },
    { label: fr ? 'Réglages et visage…' : 'Settings and face…', click: openPanel },
    { type: 'separator' },
    { label: fr ? 'Verrouiller la session après 30 s d\'absence' : 'Lock the session after 30 s away', type: 'checkbox', checked: (store.settings?.lockAfter || 0) > 0, click: (i) => setStore({ settings: { ...(store.settings || {}), lockAfter: i.checked ? 30 : 0 } }) },
    { label: fr ? 'Lancer au démarrage de l\'ordinateur' : 'Start with the computer', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked, openAsHidden: true }) },
    { label: fr ? 'Réglage de la caméra…' : 'Camera setup…', click: () => openSetup(false) },
    { type: 'separator' },
    { label: fr ? 'Quitter' : 'Quit', click: () => { app.isQuitting = true; app.quit(); } },
  ]));
}

// ---------------- Messages (the chrome.runtime shim of preload.js lands here) ----------------
function broadcast(msg, except) {
  const veilWcs = new Set([...veils.values()].map((v) => v.webContents));
  for (const w of BrowserWindow.getAllWindows()) if (w.webContents !== except && !veilWcs.has(w.webContents)) w.webContents.send('rt:msg', msg);
}
ipcMain.handle('storage:get', (_e, keys) => {
  if (keys == null) return { ...store };
  const list = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys);
  return Object.fromEntries(list.filter((k) => k in store).map((k) => [k, store[k]]));
});
ipcMain.handle('storage:set', (_e, obj) => { setStore(obj); });
ipcMain.handle('storage:remove', (_e, keys) => { setStore(Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map((k) => [k, undefined]))); });
ipcMain.handle('tabs:create', (_e, url) => { if (/setup\.html/.test(url)) openSetup(/needed/.test(url)); else shell.openExternal(url); });
ipcMain.handle('rt:send', (e, msg) => {
  switch (msg.type) {
    case 'priv:state':
      last = msg.state; applyVeil(msg.state); broadcast(msg, e.sender); return;
    case 'priv:get': return last;
    case 'priv:config-get': return { settings: store.settings, owner: store.owner, pausedUntil: store.pausedUntil };
    case 'priv:owner': setStore({ owner: msg.owner }); return;
    case 'priv:cam-error': if (msg.error === 'NotAllowedError' || msg.error === 'NotFoundError') openSetup(true); return;
    case 'priv:enroll': if (detector) detector.webContents.send('rt:msg', { target: 'offscreen', type: 'priv:enroll' }); return { ok: true };
    default: broadcast(msg, e.sender); return;
  }
});
function onStoreChanged(c) {
  if (c.enabled) { if (store.enabled) startDetector(); else stopDetector(); }
  if ((c.settings || c.owner || c.pausedUntil) && detector) detector.webContents.send('rt:msg', { target: 'offscreen', type: 'priv:config', config: { settings: store.settings, owner: store.owner, pausedUntil: store.pausedUntil } });
  updateTray();
}

app.whenReady().then(async () => {
  loadStore();
  protocol.handle('app', (req) => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  // The camera is allowed for our own pages only.
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' && wc.getURL().startsWith('app://shield/')));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => perm === 'media' && (wc?.getURL() || '').startsWith('app://shield/'));
  if (process.platform === 'darwin') { app.dock?.hide(); try { await systemPreferences.askForMediaAccess('camera'); } catch {} }
  tray = new Tray(trayIcon());
  tray.on('click', () => (process.platform === 'darwin' ? tray.popUpContextMenu() : openPanel()));
  syncVeils();
  screen.on('display-added', syncVeils); screen.on('display-removed', syncVeils); screen.on('display-metrics-changed', syncVeils);
  powerMonitor.on('resume', () => { if (store.enabled) { stopDetector(); startDetector(); } }); // the camera is lost after sleep
  updateTray();
  if (store.firstRunDone !== true) { setStore({ firstRunDone: true }); openSetup(false); }
  if (store.enabled) startDetector();
  if (process.env.HTPS_TEST) global.__test = { openPanel, setStore, get store() { return store; }, get last() { return last; }, get veilOn() { return veilOn; }, veils, get detector() { return detector; } };
});
// Links (footer, help) open in the default browser, never inside the app.
app.on('web-contents-created', (_e, wc) => wc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }));
app.on('window-all-closed', (e) => e.preventDefault?.()); // keep running in the tray
app.on('second-instance', openPanel);
