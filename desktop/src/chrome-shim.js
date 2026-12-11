// Copies the preload's chrome.* shim onto window.chrome (which Chromium already defines).
window.chrome = window.chrome || {};
for (const k of Object.keys(window.__htpsChrome || {})) window.chrome[k] = window.__htpsChrome[k];
