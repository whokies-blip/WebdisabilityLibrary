# LinkedIn post for developers: technical integration

LinkedIn does not render code blocks, so the snippets below are kept short and on their own lines. Tip: post a screenshot of the code (for example `docs/media/address-keyboard-preview.png` or one of the `store/en/screenshot-*.jpg`) or the demo video with it, and put the links in the first comment.

---

## 🇬🇧 English

👩‍💻 Developers: make your website usable with the head and the eyes, in 1 line of code.

I recently shared HeadTrackDisability, a free open-source library that turns a webcam into a mouse for people who cannot use their hands. Here is the technical side.

⚡ 1. The one-line integration
Add this before </body>:

<script src="https://headtrackdisability.vercel.app/dist/gazeaccess.min.js" data-autoinit data-lang="en"></script>

A "Head & eye control" button appears. The user moves their head to move the pointer and closes the left eye for 1 s to left-click, the right eye to right-click. A large on-screen keyboard opens on text fields, and a toolbar adds scroll, back, pause and a web-address bar.

🧩 2. ES module + API

import { init } from "https://headtrackdisability.vercel.app/dist/gazeaccess.esm.js";

const ga = init({ lang: "en", headSensitivity: 1.2, winkMs: 800, keyboardLayout: "qwerty" });
await ga.start();

ga.on("click", ({ element }) => …);
ga.on("rightclick", ({ element }) => …);
ga.on("gaze", ({ x, y }) => …);

Other methods: pause(), resume(), stop(), recenter(), setOptions({…}).

🏷 3. Make your page friendlier, with HTML only
• data-gaze-target → makes a custom element clickable
• data-gaze-ignore → excludes an area
• data-gaze-dwell="1500" → a longer pointing time on a sensitive button (delete, pay), for users who click by pointing (dwellClick: true)
• Large buttons (60–80 px) with space between them help a lot

It works with plain HTML, React, Vue or Angular: clicks are real DOM events, and typed text goes through the native value setter plus input events, so framework state updates.

🛠 Under the hood
• MediaPipe Face Landmarker (478 face points, run in WebAssembly in the browser)
• Head mode: nose position relative to a neutral pose, normalised by face size, then a One Euro filter
• Winks: eyelid openness compared with each eye's own baseline, with hysteresis and a short grace period, so normal blinks are ignored
• Snapping to the nearest clickable element, all in a Shadow DOM (no CSS conflicts)
• 23 KB gzipped, no dependencies, MIT licence

🔒 Privacy: the video never leaves the device. No server and no tracking. For a strict CSP or offline use, you can host MediaPipe yourself with the mediapipe: { visionBundleUrl, wasmBaseUrl, modelAssetUrl } option.

🧪 Testing without a camera: add data-tracker="mouse" and the mouse simulates the head (W = left wink, R = right wink).

Can't change the site? The Chrome extension brings the same thing to every website.

Accessibility shouldn't be an extra feature. If you have 5 minutes, try it on your site and send me your feedback, issues or PRs 🙏

▶️ Demo: https://headtrackdisability.vercel.app
💻 Code: https://github.com/whokies-blip/WebdisabilityLibrary

#Accessibility #A11y #WebDev #JavaScript #Frontend #OpenSource #React #InclusiveDesign #WCAG

---

## 🇫🇷 Français

👩‍💻 Développeurs : rendez votre site utilisable avec la tête et les yeux, en 1 ligne de code.

J'ai récemment présenté HeadTrackDisability, une bibliothèque gratuite et open source qui transforme une webcam en souris pour les personnes qui ne peuvent pas utiliser leurs mains. Voici le côté technique.

⚡ 1. L'intégration en une ligne
À ajouter avant </body> :

<script src="https://headtrackdisability.vercel.app/dist/gazeaccess.min.js" data-autoinit data-lang="fr"></script>

Un bouton « Contrôle tête & yeux » apparaît. L'utilisateur bouge la tête pour déplacer le pointeur, ferme l'œil gauche 1 s pour un clic gauche et l'œil droit pour un clic droit. Un grand clavier à l'écran s'ouvre sur les champs texte, et une barre d'outils ajoute défilement, retour, pause et une barre d'adresse.

🧩 2. Module ES + API

import { init } from "https://headtrackdisability.vercel.app/dist/gazeaccess.esm.js";

const ga = init({ lang: "fr", headSensitivity: 1.2, winkMs: 800, keyboardLayout: "azerty" });
await ga.start();

ga.on("click", ({ element }) => …);
ga.on("rightclick", ({ element }) => …);
ga.on("gaze", ({ x, y }) => …);

Autres méthodes : pause(), resume(), stop(), recenter(), setOptions({…}).

🏷 3. Rendre la page plus confortable, en HTML seulement
• data-gaze-target → rend cliquable un élément personnalisé
• data-gaze-ignore → exclut une zone
• data-gaze-dwell="1500" → un temps de pointage plus long sur un bouton sensible (supprimer, payer), pour ceux qui cliquent en pointant (dwellClick: true)
• Des boutons larges (60–80 px) et espacés aident beaucoup

Ça marche avec du HTML simple, React, Vue ou Angular : les clics sont de vrais événements DOM, et le texte tapé passe par le setter natif de value plus des événements input, donc l'état des frameworks se met à jour.

🛠 Sous le capot
• MediaPipe Face Landmarker (478 points du visage, en WebAssembly dans le navigateur)
• Mode tête : position du nez par rapport à une pose neutre, normalisée par la taille du visage, puis un filtre One Euro
• Clins d'œil : ouverture de chaque paupière comparée à sa propre référence, avec hystérésis et une courte tolérance, pour ignorer les clignements normaux
• Aimantation vers l'élément cliquable le plus proche, le tout dans un Shadow DOM (aucun conflit CSS)
• 23 Ko gzippé, sans dépendance, licence MIT

🔒 Confidentialité : la vidéo ne quitte jamais l'appareil. Aucun serveur, aucun pistage. Pour une CSP stricte ou un usage hors ligne, vous pouvez héberger MediaPipe vous-même avec l'option mediapipe: { visionBundleUrl, wasmBaseUrl, modelAssetUrl }.

🧪 Tester sans caméra : ajoutez data-tracker="mouse" et la souris simule la tête (W = clin d'œil gauche, R = droit).

Vous ne pouvez pas modifier le site ? L'extension Chrome apporte la même chose sur tous les sites.

L'accessibilité ne devrait pas être une option. Si vous avez 5 minutes, essayez-la sur votre site et envoyez-moi vos retours, issues ou PR 🙏

▶️ Démo : https://headtrackdisability.vercel.app
💻 Code : https://github.com/whokies-blip/WebdisabilityLibrary

#Accessibilité #A11y #DéveloppementWeb #JavaScript #Frontend #OpenSource #React #InclusiveDesign #RGAA
