# LinkedIn post: introducing HeadTrack.js (technical, for developers and innovators)

The tone is that of a Google Developers announcement: a clear title, what it is, how it works under the hood, how to start, what to build, and a call to action.

Videos to attach (upload them directly to LinkedIn, not as a link):
- French: `docs/media/HeadTrack-js-fr.mp4`
- English: `docs/media/HeadTrack-js-en.mp4`

Both posts stay under LinkedIn's 3,000-character limit. Only the first 2 lines show before "…see more", so they carry the announcement and the promise.

---

## 🇫🇷 Post

Présentation de HeadTrack.js : le contrôle par la tête et les yeux, pour n'importe quelle page web, en une ligne de JavaScript.

Aujourd'hui, je publie HeadTrack.js en open source. Une bibliothèque qui transforme une simple webcam en interface : la tête déplace le pointeur, un clin d'œil clique, et votre code reçoit les données du visage en temps réel.

🔧 Sous le capot
• Vision : MediaPipe Face Landmarker, 478 points du visage et des coefficients de clignement, exécuté sur le GPU via WebGL, avec repli automatique sur le CPU.
• Signal : filtre One Euro pour un pointeur stable sans latence, aimantation sur les éléments cliquables.
• Gestes : détection du clin d'œil par œil, avec un seuil appris pour chaque personne et une hystérésis. Les clignements naturels sont ignorés.
• Confidentialité : tout tourne dans l'onglet. Aucune image n'est envoyée, aucun serveur, aucune clé d'API.
• Poids : 30 Ko gzippé, zéro dépendance, licence MIT.

⚡ Démarrer en une ligne
<script src="https://headtrackjs.vercel.app/dist/gazeaccess.min.js" data-autoinit></script>

Ou l'API, pour créer vos propres gestes :
• ht.on("wink", …) : clin d'œil gauche ou droit
• ht.on("face", …) : rotation de la tête, distance à l'écran, clignements, nombre de visages
• ht.on("gaze", …) : position du pointeur

🧪 Ce qu'on peut construire (37 démos en ligne, avec leur code)
• VR sans casque : l'image 3D suit la position des yeux, l'écran devient une fenêtre
• Santé : communication en réanimation, rééducation de la paralysie faciale, imagerie au bloc sans contact
• Heatmap d'attention pour webmasters : où les visiteurs regardent vraiment, temps par zone, premier regard
• Écran confidentiel qui se floute quand un deuxième visage apparaît
• Coach posture et santé des yeux pour le travail sur écran
• Alerte somnolence, vidéo qui se met en pause quand on détourne le regard
• Slides, partitions et recettes pilotées par clin d'œil
• Slides aux gestes des mains : balayer, zoomer à deux mains, pointeur laser au doigt
• Analyse de la posture pendant 30 minutes, avec score, courbes et conseils
• Course de voitures et gardien de but pilotés par la tête, stand de tir avec le doigt pour pistolet
• Bornes sans contact, jeux de marque, zoom automatique quand on se penche

🚀 À vous de jouer
Je cherche des développeurs, des designers, des startups et des équipes innovation qui veulent construire avec. Forkez le projet, inventez un geste, publiez votre démo avec #BuiltWithHeadTrack : je partagerai les meilleures.

👉 Démos et code : https://headtrackjs.vercel.app
👉 GitHub : https://github.com/whokies-blip/WebdisabilityLibrary

Le projet est né pour l'accessibilité (SLA, paralysie, douleurs liées à la souris). Chaque usage que vous inventerez le rendra plus robuste pour celles et ceux qui en ont besoin au quotidien.

Quel est le premier produit que vous construiriez avec ? 👇

#JavaScript #WebDev #ComputerVision #OpenSource #Innovation #BuiltWithHeadTrack

### First comment, to publish right after the post

📦 Une ligne pour l'essayer sur votre site :
<script src="https://headtrackjs.vercel.app/dist/gazeaccess.min.js" data-autoinit></script>
🧪 Les 37 démos : https://headtrackjs.vercel.app
💻 Le code (MIT) : https://github.com/whokies-blip/WebdisabilityLibrary

---

## 🇬🇧 Post

Introducing HeadTrack.js: head and eye control for any web page, in one line of JavaScript.

Today I'm open-sourcing HeadTrack.js, a library that turns an ordinary webcam into an input device: your head moves the pointer, a wink clicks, and your code gets live face data.

🔧 Under the hood
• Vision: MediaPipe Face Landmarker, 478 face landmarks plus blink coefficients, running on the GPU via WebGL, with automatic CPU fallback.
• Signal: a One Euro filter for a steady, low-latency pointer, plus snapping to clickable elements.
• Gestures: per-eye wink detection with a threshold learned for each person and hysteresis. Natural blinks are ignored.
• Privacy: everything runs in the tab. No image is uploaded, no server, no API key.
• Size: 30 KB gzipped, zero dependencies, MIT licence.

⚡ Get started in one line
<script src="https://headtrackjs.vercel.app/dist/gazeaccess.min.js" data-autoinit></script>

Or use the API to build your own gestures:
• ht.on("wink", …): left or right wink
• ht.on("face", …): head rotation, distance to the screen, blinks, number of faces
• ht.on("gaze", …): pointer position

🧪 What you can build (28 live demos, with their code)
• Headset-free VR: the 3D image follows your eyes and the screen becomes a window
• Health: an ICU communication board, facial palsy rehab, touchless imaging in the operating room
• An attention heatmap for webmasters: where visitors really look, time per zone, first look
• A privacy screen that blurs when a second face appears
• A posture and eye-health coach for screen work
• A drowsiness alarm, and video that pauses when you look away
• Slides, sheet music and recipes driven by winks
• Slides with hand gestures: swipe, two-hand zoom, finger laser pointer
• 30-minute posture analysis, with a score, charts and advice
• A car race and a goalkeeper game steered by your head, a finger-gun shooting gallery
• Touchless kiosks, branded games, auto-zoom when you lean in

🚀 Your turn
I'm looking for developers, designers, startups and innovation teams who want to build with it. Fork it, invent a gesture, share your demo with #BuiltWithHeadTrack, and I'll feature the best ones.

👉 Demos and code: https://headtrackjs.vercel.app
👉 GitHub: https://github.com/whokies-blip/WebdisabilityLibrary

The project started as an accessibility tool (ALS, paralysis, mouse-related pain). Every new use case you invent makes it more robust for the people who rely on it every day.

What's the first product you'd build with it? 👇

#JavaScript #WebDev #ComputerVision #OpenSource #Innovation #BuiltWithHeadTrack

### First comment

📦 One line to try it on your site:
<script src="https://headtrackjs.vercel.app/dist/gazeaccess.min.js" data-autoinit></script>
🧪 The 37 demos: https://headtrackjs.vercel.app
💻 The code (MIT): https://github.com/whokies-blip/WebdisabilityLibrary

---

## Tips for posting

- **Which version:** post the language of your network first, then the other one 2 or 3 days later (not the same day).
- **When:** Tuesday to Thursday, 8–10 am or 12–1 pm.
- **The first hour:** answer every comment. LinkedIn shows the post to more people if it gets comments quickly.
- **Mentions:** you can tag the MediaPipe or Google for Developers pages, since the library uses MediaPipe. A mention is a request for attention, not an endorsement: don't write anything suggesting Google supports the project.
- **The hashtag #BuiltWithHeadTrack:** repost the best demos people share with it, so that it keeps being used.
