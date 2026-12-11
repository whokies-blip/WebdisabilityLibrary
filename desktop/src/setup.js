const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const mac = /Mac/i.test(navigator.platform);
const H = FR ? `
  <h1>Bienvenue 👋</h1>
  <p id="needed" hidden><b>La caméra doit être autorisée pour que la protection fonctionne.</b></p>
  <p>HeadTrack Privacy Shield floute <b>tout votre écran</b>, toutes applications comprises, dès que vous partez, que quelqu'un regarde par-dessus votre épaule ou qu'un inconnu s'assoit à votre place. La webcam est analysée <b>uniquement sur cet ordinateur</b> : rien n'est envoyé ni enregistré.</p>
  <p><button id="allow" class="toggle">📷 Autoriser la caméra et activer</button></p>
  <p class="status" id="status"></p>
  <video id="v" autoplay muted playsinline hidden></video>
  <h2>Utilisation</h2>
  <ol>
    <li>L'application vit dans ${mac ? 'la barre des menus, en haut à droite (icône 🛡)' : 'la zone de notification, près de l\'horloge (icône 🛡)'}.</li>
    <li>Ouvrez <b>Réglages et visage…</b>, cliquez sur <b>Enregistrer mon visage</b> et regardez l'écran 4 secondes en bougeant un peu la tête et en changeant d'expression.</li>
    <li>Levez-vous : tout l'écran se floute en une fraction de seconde. Revenez : il redevient net.</li>
    <li>Options du menu : <b>Pause 10 minutes</b>, <b>verrouiller la session</b> après 30 s d'absence, <b>lancer au démarrage</b>.</li>
  </ol>
  ${mac ? '<p class="muted">Si la caméra reste refusée : Réglages Système › Confidentialité et sécurité › Caméra › activez HeadTrack Privacy Shield.</p>' : '<p class="muted">Si la caméra reste refusée : Paramètres › Confidentialité et sécurité › Caméra › autorisez les applications de bureau.</p>'}
  <p class="muted">La reconnaissance utilise un réseau de neurones de reconnaissance faciale ; elle ne détecte pas une photo ou une vidéo présentée à la caméra. Créé par Georges Antypas.</p>` : `
  <h1>Welcome 👋</h1>
  <p id="needed" hidden><b>The camera must be allowed for the protection to work.</b></p>
  <p>HeadTrack Privacy Shield blurs <b>your whole screen</b>, every app included, as soon as you leave, someone looks over your shoulder or a stranger sits in your seat. The webcam is analysed <b>only on this computer</b>: nothing is sent or recorded.</p>
  <p><button id="allow" class="toggle">📷 Allow the camera and turn on</button></p>
  <p class="status" id="status"></p>
  <video id="v" autoplay muted playsinline hidden></video>
  <h2>How to use it</h2>
  <ol>
    <li>The app lives in ${mac ? 'the menu bar, top right (🛡 icon)' : 'the notification area, near the clock (🛡 icon)'}.</li>
    <li>Open <b>Settings and face…</b>, click <b>Enrol my face</b> and look at the screen for 4 seconds, moving your head a little and changing expression.</li>
    <li>Stand up: the whole screen blurs in a fraction of a second. Come back: it clears.</li>
    <li>Menu options: <b>Pause for 10 minutes</b>, <b>lock the session</b> after 30 s away, <b>start with the computer</b>.</li>
  </ol>
  ${mac ? '<p class="muted">If the camera stays refused: System Settings › Privacy & Security › Camera › turn on HeadTrack Privacy Shield.</p>' : '<p class="muted">If the camera stays refused: Settings › Privacy & security › Camera › allow desktop apps.</p>'}
  <p class="muted">Recognition uses a face recognition neural network; it does not detect a photo or a video shown to the camera. Created by Georges Antypas.</p>`;
document.getElementById('m').innerHTML = H;
const $ = (id) => document.getElementById(id);
if (new URLSearchParams(location.search).has('needed')) $('needed').hidden = false;
const ok = FR ? '✅ Caméra autorisée, protection activée. Vous pouvez fermer cette fenêtre.' : '✅ Camera allowed, protection on. You can close this window.';
$('allow').addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const v = $('v'); v.srcObject = stream; v.hidden = false; $('status').textContent = ok;
    setTimeout(() => { stream.getTracks().forEach((t) => t.stop()); v.hidden = true; }, 3000);
    chrome.storage.local.set({ enabled: true });
  } catch (e) {
    $('status').textContent = '❌ ' + (e.name === 'NotAllowedError' ? (FR ? 'Autorisation refusée par le système (voir ci-dessous).' : 'Permission refused by the system (see below).') : e.name === 'NotFoundError' ? (FR ? 'Aucune caméra trouvée.' : 'No camera found.') : e.message);
  }
});
