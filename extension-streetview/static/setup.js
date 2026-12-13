const FR = (navigator.language || '').toLowerCase().startsWith('fr');
document.getElementById('m').innerHTML = FR ? `
  <h1>Bienvenue 👋</h1>
  <p id="needed" hidden><b>La caméra doit être autorisée pour piloter Street View à la tête.</b></p>
  <p>HeadTrack Street View vous permet de regarder autour de vous dans Google Maps Street View en bougeant simplement la tête, comme si vous y étiez. Il utilise votre webcam : l'image est analysée <b>uniquement sur cet ordinateur</b>, rien n'est envoyé.</p>
  <p><button id="allow" class="toggle">📷 Autoriser la caméra et activer</button></p>
  <p class="status" id="status"></p>
  <video id="v" autoplay muted playsinline hidden></video>
  <h2>Utilisation</h2>
  <ol>
    <li>Ouvrez <a href="https://www.google.com/maps" target="_blank" rel="noopener">Google Maps</a> et passez en Street View (glissez le petit bonhomme jaune sur une rue).</li>
    <li>Gardez la tête droite face à l'écran une seconde : c'est la position neutre.</li>
    <li><b>Tournez la tête</b> à gauche ou à droite pour regarder autour, <b>levez ou baissez-la</b> pour regarder en haut ou en bas. Allez plus loin que 25° et la vue continue de tourner.</li>
    <li><b>Approchez-vous de l'écran</b> pour zoomer, reculez pour dézoomer.</li>
    <li><b>Ouvrez la bouche</b> pour avancer d'un pas. Un <b>sourire tenu</b> recentre la tête.</li>
    <li>Mode <b>joystick</b> dans l'extension : la tête donne une vitesse de rotation au lieu d'une direction.</li>
  </ol>
  <p class="muted">Créé par <a href="https://www.linkedin.com/in/georges-antypas-b1129418/" target="_blank" rel="noopener">Georges Antypas</a>. Extension indépendante, non affiliée à Google.</p>` : `
  <h1>Welcome 👋</h1>
  <p id="needed" hidden><b>The camera must be allowed to drive Street View with your head.</b></p>
  <p>HeadTrack Street View lets you look around Google Maps Street View just by moving your head, as if you were there. It uses your webcam: the image is analysed <b>only on this computer</b>, nothing is sent.</p>
  <p><button id="allow" class="toggle">📷 Allow the camera and turn on</button></p>
  <p class="status" id="status"></p>
  <video id="v" autoplay muted playsinline hidden></video>
  <h2>How to use it</h2>
  <ol>
    <li>Open <a href="https://www.google.com/maps" target="_blank" rel="noopener">Google Maps</a> and switch to Street View (drag the yellow figure onto a street).</li>
    <li>Keep your head straight at the screen for a second: that is the neutral position.</li>
    <li><b>Turn your head</b> left or right to look around, <b>raise or lower it</b> to look up or down. Go past 25° and the view keeps turning.</li>
    <li><b>Lean towards the screen</b> to zoom in, lean back to zoom out.</li>
    <li><b>Open your mouth</b> to step forward. A <b>held smile</b> re-centres the head.</li>
    <li><b>Joystick</b> mode in the extension: the head gives a turning speed instead of a direction.</li>
  </ol>
  <p class="muted">Created by <a href="https://www.linkedin.com/in/georges-antypas-b1129418/" target="_blank" rel="noopener">Georges Antypas</a>. Independent extension, not affiliated with Google.</p>`;
const $ = (id) => document.getElementById(id);
if (new URLSearchParams(location.search).has('needed')) $('needed').hidden = false;
const ok = FR ? '✅ Caméra autorisée, pilotage activé. Ouvrez Street View dans Google Maps.' : '✅ Camera allowed, head control on. Open Street View in Google Maps.';
$('allow').addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const v = $('v'); v.srcObject = stream; v.hidden = false; $('status').textContent = ok;
    setTimeout(() => { stream.getTracks().forEach((t) => t.stop()); v.hidden = true; }, 3000);
    chrome.storage.local.set({ enabled: true });
  } catch (e) {
    $('status').textContent = '❌ ' + (e.name === 'NotAllowedError' ? (FR ? 'Autorisation refusée : cliquez sur l\'icône caméra dans la barre d\'adresse pour l\'autoriser.' : 'Permission refused: click the camera icon in the address bar to allow it.') : e.message);
  }
});
