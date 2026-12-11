// A small chrome.* shim, so the detector, the panel and the setup page are the very same files as in
// the Chrome extension. Storage and messages go to the main process.
const { contextBridge, ipcRenderer } = require('electron');
const msgListeners = new Set(), storageListeners = new Set();
ipcRenderer.on('rt:msg', (_e, msg) => { for (const fn of msgListeners) try { fn(msg, {}, () => {}); } catch (err) { console.error(err); } });
ipcRenderer.on('storage:changed', (_e, changes) => { for (const fn of storageListeners) try { fn(changes, 'local'); } catch (err) { console.error(err); } });
const veilListeners = new Set();
ipcRenderer.on('veil:state', (_e, s) => { for (const fn of veilListeners) fn(s); });
// window.chrome already exists in Chromium: expose the shim under another name, chrome-shim.js copies it in.
contextBridge.exposeInMainWorld('__htpsChrome', {
  runtime: {
    getURL: (p) => new URL(p, 'app://shield/').href,
    sendMessage: (msg) => ipcRenderer.invoke('rt:send', msg),
    onMessage: { addListener: (fn) => { msgListeners.add(fn); }, removeListener: (fn) => { msgListeners.delete(fn); } }, // return nothing: a Set cannot cross the bridge
  },
  storage: {
    local: {
      get: (keys) => ipcRenderer.invoke('storage:get', keys),
      set: (obj) => ipcRenderer.invoke('storage:set', obj),
      remove: (keys) => ipcRenderer.invoke('storage:remove', keys),
    },
    onChanged: { addListener: (fn) => { storageListeners.add(fn); } },
  },
  tabs: { create: ({ url }) => ipcRenderer.invoke('tabs:create', url) },
});
contextBridge.exposeInMainWorld('veil', { onState: (fn) => { veilListeners.add(fn); } });
