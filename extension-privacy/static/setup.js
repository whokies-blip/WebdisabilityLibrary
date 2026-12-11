const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const H = FR ? `
  <h1>Bienvenue 👋</h1>
  <p id="needed" hidden><b>La caméra doit être autorisée pour que la protection fonctionne.</b></p>
  <p>HeadTrack Privacy Shield floute toutes vos pages web dès que vous quittez votre écran, que quelqu'un regarde par-dessus votre épaule ou qu'un inconnu s'assoit à votre place. Il utilise votre webcam : l'image est analysée <b>uniquement sur cet ordinateur</b>, rien n'est envoyé ni enregistré.</p>
  <p><button id="allow" class="toggle">📷 Autoriser la caméra</button></p>
  <p class="status" id="status"></p>
  <video id="v" autoplay muted playsinline hidden></video>
  <h2>Utilisation</h2>
  <ol>
    <li>Épinglez l'extension (menu en forme de pièce de puzzle), cliquez dessus puis sur <b>Activer la protection</b>, ou appuyez sur <b>Alt+Maj+P</b>.</li>
    <li>Cliquez sur <b>Enregistrer mon visage</b> et regardez l'écran 4 secondes en bougeant un peu la tête et en changeant d'expression : seul vous laisserez l'écran net.</li>
    <li>Levez-vous : la page se floute en une fraction de seconde. Revenez : elle redevient nette.</li>
    <li>Besoin de vous absenter sans flou (une visio, quelqu'un à côté de vous) ? <b>Pause 10 minutes</b> dans l'extension.</li>
  </ol>
  <p class="muted">La reconnaissance utilise un réseau de neurones de reconnaissance faciale ; elle ne détecte pas une photo ou une vidéo présentée à la caméra. Les pages internes de Chrome (chrome://, Chrome Web Store) ne peuvent pas être floutées par une extension.</p>
  <p class="muted">Créé par <a href="https://www.linkedin.com/in/georges-antypas-b1129418/" target="_blank" rel="noopener">Georges Antypas</a> · <a href="https://headtrackjs.vercel.app/showcase/confidentialite.html" target="_blank" rel="noopener">démo en ligne</a></p>` : `
  <h1>Welcome 👋</h1>
  <p id="needed" hidden><b>The camera must be allowed for the protection to work.</b></p>
  <p>HeadTrack Privacy Shield blurs every web page as soon as you leave your screen, someone looks over your shoulder or a stranger sits in your seat. It uses your webcam: the image is analysed <b>only on this computer</b>, nothing is sent or recorded.</p>
  <p><button id="allow" class="toggle">📷 Allow the camera</button></p>
  <p class="status" id="status"></p>
  <video id="v" autoplay muted playsinline hidden></video>
  <h2>How to use it</h2>
  <ol>
    <li>Pin the extension (puzzle-piece menu), click it and press <b>Turn protection on</b>, or press <b>Alt+Shift+P</b>.</li>
    <li>Click <b>Enrol my face</b> and look at the screen for 4 seconds, moving your head a little and changing expression: only you will keep the screen clear.</li>
    <li>Stand up: the page blurs in a fraction of a second. Come back: it clears.</li>
    <li>Need to step away without the blur (a video call, someone next to you)? <b>Pause for 10 minutes</b> in the extension.</li>
  </ol>
  <p class="muted">Recognition uses a face recognition neural network; it does not detect a photo or a video shown to the camera. Chrome's own pages (chrome://, Chrome Web Store) cannot be blurred by an extension.</p>
  <p class="muted">Created by <a href="https://www.linkedin.com/in/georges-antypas-b1129418/" target="_blank" rel="noopener">Georges Antypas</a> · <a href="https://headtrackjs.vercel.app/showcase/confidentialite.html" target="_blank" rel="noopener">online demo</a></p>`;
document.getElementById('m').innerHTML = H;
const $ = (id) => document.getElementById(id);
if (new URLSearchParams(location.search).has('needed')) $('needed').hidden = false;
const ok = FR ? '✅ Caméra autorisée. Vous pouvez fermer cet onglet et activer la protection depuis l\'icône de l\'extension.' : '✅ Camera allowed. You can close this tab and turn protection on from the extension icon.';
navigator.permissions?.query({ name: 'camera' }).then((p) => { if (p.state === 'granted') $('status').textContent = ok; }).catch(() => {});
$('allow').addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const v = $('v'); v.srcObject = stream; v.hidden = false; $('status').textContent = ok;
    setTimeout(() => { stream.getTracks().forEach((t) => t.stop()); v.hidden = true; }, 4000);
    chrome.storage.local.set({ enabled: true });
  } catch (e) {
    $('status').textContent = '❌ ' + (e.name === 'NotAllowedError'
      ? (FR ? 'Autorisation refusée. Cliquez sur l\'icône caméra dans la barre d\'adresse pour l\'autoriser, puis réessayez.' : 'Permission refused. Click the camera icon in the address bar to allow it, then try again.')
      : e.name === 'NotFoundError' ? (FR ? 'Aucune caméra trouvée.' : 'No camera found.') : e.message);
  }
});
