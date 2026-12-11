// HeadTrack Privacy Shield: the veil shown over every page. It only receives the decision
// (blur or not, and why); it never sees the camera.
const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const T = FR
  ? { nobody: ['🔒', 'Personne devant l\'écran', 'L\'écran se floute dès que vous partez. Revenez devant la caméra.'], two: ['👀', 'Quelqu\'un regarde votre écran', 'Un deuxième visage est visible derrière vous.'], stranger: ['🚫', 'Visage non reconnu', 'Cette personne n\'est pas le propriétaire du poste.'], verify: ['🪪', 'Vérification du visage…', 'Regardez l\'écran une seconde, visage détendu.'], brand: 'HeadTrack Privacy Shield' }
  : { nobody: ['🔒', 'Nobody in front of the screen', 'The screen blurs as soon as you leave. Come back in front of the camera.'], two: ['👀', 'Someone is looking at your screen', 'A second face is visible behind you.'], stranger: ['🚫', 'Face not recognised', 'This person is not the owner of this computer.'], verify: ['🪪', 'Checking your face…', 'Look at the screen for a second, relaxed face.'], brand: 'HeadTrack Privacy Shield' };

// Injected at most once per page (declared content script, or added to tabs already open at install).
if (!window.__headtrackPrivacyShield) { window.__headtrackPrivacyShield = true; main(); }
function main() {
let host = null, veil = null, current = '';
function build() {
  host = document.createElement('headtrack-privacy-shield');
  host.style.cssText = 'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>
    .v { position: fixed; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; text-align: center;
      background: rgba(8,12,20,.5); backdrop-filter: blur(30px) saturate(.5); -webkit-backdrop-filter: blur(30px) saturate(.5);
      color: #fff; font: 800 26px/1.3 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; text-shadow: 0 2px 12px #000;
      opacity: 0; transition: opacity .08s linear; pointer-events: none; }
    .v.on { opacity: 1; pointer-events: auto; }
    .em { font-size: 72px; line-height: 1.1; }
    small { font-weight: 500; font-size: 15px; opacity: .85; max-width: 520px; text-shadow: none; }
    .b { position: absolute; bottom: 16px; font: 600 12px system-ui, sans-serif; opacity: .6; text-shadow: none; }
  </style><div class="v" role="alert" aria-live="assertive"><span class="em"></span><span class="t"></span><small></small><span class="b">🛡 ${T.brand}</span></div>`;
  veil = root.querySelector('.v');
  (document.documentElement || document).appendChild(host);
}
function apply(state) {
  const r = state?.blur ? state.reason : '';
  if (r === current && host?.isConnected) return;
  current = r;
  if (!host || !host.isConnected) build();
  if (r && T[r]) {
    const [em, title, sub] = T[r];
    veil.querySelector('.em').textContent = em; veil.querySelector('.t').textContent = title; veil.querySelector('small').textContent = sub;
  }
  veil.classList.toggle('on', !!r);
  host.style.pointerEvents = r ? 'auto' : 'none'; // while blurred, clicks do not reach the page
}
chrome.runtime.onMessage.addListener((msg) => { if (msg.type === 'priv:state') apply(msg.state); });
// A page opened while protection is on asks for the current state at once.
chrome.runtime.sendMessage({ type: 'priv:get' }).then((s) => s && apply(s)).catch(() => {});
}
