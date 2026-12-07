# Chrome Web Store: everything to fill in

Package to upload: `downloads/HeadTrackDisability-chrome-extension.zip`. It is bilingual: English is the default language and French is included, so the Store shows a French listing to French users.

Images (all in `store/`):

| Store field | File | Size |
|---|---|---|
| Store icon | `store/icon-store-128.png` | 128×128 (96 px artwork + transparent margin) |
| Screenshots (1 to 5) | `store/en/screenshot-1…5-1280x800.jpg` and `store/fr/…` (also in .png) | 1280×800, no transparency |
| Small promo tile | `store/en/promo-small-440x280.png` and `store/fr/…` | 440×280 |
| Marquee promo tile (optional) | `store/en/promo-marquee-1400x560.png` and `store/fr/…` | 1400×560 |

To regenerate them, run `npm start`, then `node scripts/make-icons.mjs` and `node scripts/make-store-assets.mjs`.

In the developer console, use the language menu at the top of the **Store listing** tab to switch between English and French. Each language has its own description and images.

---

## 1. "Package" tab

Upload the zip. The name, short description and icon come from the zip:

- EN: **HeadTrackDisability – Head mouse & wink click**: "Control any website with your head: move it to move the pointer, close one eye for 1 s to click. For people who can't use a mouse."
- FR: **HeadTrackDisability – Souris tête & clic d'œil**: "Contrôlez tout site avec la tête : le pointeur suit, fermez un œil 1 s pour cliquer. Pour qui ne peut pas utiliser de souris."

## 2. "Store listing" tab

**Category:** Accessibility · **Language:** English (and French)

**Official / homepage URL:** https://headtrackdisability.vercel.app
**Support URL:** https://headtrackdisability.vercel.app/demo/

**YouTube video (optional):** upload `docs/media/HeadTrackDisability-demo-en.mp4` (or `-fr`) to YouTube, then paste the link.

### Description: English

```
HeadTrackDisability turns an ordinary webcam into a mouse, for people who cannot use their hands: paralysis, ALS, muscular dystrophy, stroke, cerebral palsy, spinal cord injury, tremor…

It works on every website, with no change to the sites.

HOW IT WORKS
🙂 Move your head: the pointer follows. Left, right, up, down.
🎯 A yellow frame shows the link or button that will be clicked. The pointer snaps to nearby buttons, so small targets are easy to reach.
😉 Close your LEFT eye for 1 second = left click.
😉 Close your RIGHT eye for 1 second = right click.
   Normal blinks are ignored. Pointing alone never clicks, so you can read in peace.
⌨️ A large on-screen keyboard opens on text fields (QWERTY or AZERTY): point at a key, close one eye, the letter is typed.
📋 Drop-down lists open as large, easy-to-select buttons.
↕ A toolbar on every page: scroll up and down, go back, pause, re-centre.
🌐 "Address" button: open Google, YouTube, Facebook, Wikipedia, Gmail, Amazon, Instagram, WhatsApp, Netflix or LinkedIn with one wink, or type any address or search.

SETTINGS
• Pointer speed
• Wink duration
• Option to also click by pointing (for people who cannot close one eye on its own)
• Swap the eyes, invert directions
• Keyboard layout
• Shortcut Alt+Shift+H to start or stop

GETTING STARTED
1. Click the extension icon, then "Start head control".
2. Allow the camera the first time.
3. Look at the centre of the screen for one second: that is your neutral position. "Re-centre" in the toolbar measures it again.
A helper can do these steps once with a mouse.

PRIVACY
🔒 Everything happens on your computer. The camera image is analysed locally (Google MediaPipe, included in the extension) and is never recorded or sent anywhere. No account, no analytics, no advertising.

For website owners: the same tool exists as a free JavaScript library, one line to add to your site. See headtrackdisability.vercel.app

Tips: light your face from the front, avoid a bright window behind you, and place the camera at eye level.

Free and open source (MIT). Created by Georges Antypas. Feedback from users, occupational therapists and associations is very welcome.
```

### Description: Français

```
HeadTrackDisability transforme une simple webcam en souris, pour les personnes qui ne peuvent pas se servir de leurs mains : paralysie, SLA (maladie de Charcot), myopathie, AVC, infirmité motrice cérébrale, blessure de la moelle épinière, tremblements…

Elle fonctionne sur tous les sites web, sans les modifier.

COMMENT ÇA MARCHE
🙂 Bougez la tête : le pointeur suit. Gauche, droite, haut, bas.
🎯 Un cadre jaune montre le lien ou le bouton qui sera cliqué. Le pointeur s'aimante aux boutons proches : les petites cibles sont faciles à atteindre.
😉 Fermez l'œil GAUCHE 1 seconde = clic gauche.
😉 Fermez l'œil DROIT 1 seconde = clic droit.
   Les clignements normaux sont ignorés. Pointer seul ne clique jamais : vous pouvez lire tranquillement.
⌨️ Un grand clavier à l'écran s'ouvre sur les champs texte (AZERTY ou QWERTY) : pointez une touche, fermez un œil, la lettre est tapée.
📋 Les listes déroulantes s'ouvrent en grands boutons faciles à choisir.
↕ Une barre d'outils sur chaque page : défiler vers le haut et le bas, revenir en arrière, pause, recentrer.
🌐 Bouton « Adresse » : ouvrez Google, YouTube, Facebook, Wikipédia, Gmail, Amazon, Instagram, WhatsApp, Netflix ou LinkedIn d'un clin d'œil, ou tapez n'importe quelle adresse ou recherche.

RÉGLAGES
• Vitesse du pointeur
• Durée du clin d'œil
• Option pour cliquer aussi en pointant (pour les personnes qui ne peuvent pas fermer un seul œil)
• Inverser les yeux, inverser les directions
• Disposition du clavier
• Raccourci Alt+Maj+H pour démarrer ou arrêter

POUR COMMENCER
1. Cliquez sur l'icône de l'extension, puis « Start head control » (le menu de l'extension est en anglais).
2. Autorisez la caméra la première fois.
3. Regardez le centre de l'écran une seconde : c'est votre position neutre. « Centrer » dans la barre d'outils la mesure à nouveau.
Un aidant peut faire ces étapes une fois avec la souris.

CONFIDENTIALITÉ
🔒 Tout se passe sur votre ordinateur. L'image de la caméra est analysée localement (Google MediaPipe, inclus dans l'extension) et n'est jamais enregistrée ni envoyée. Pas de compte, pas de statistiques, pas de publicité.

Pour les propriétaires de sites : le même outil existe en bibliothèque JavaScript gratuite, une ligne à ajouter sur votre site. Voir headtrackdisability.vercel.app

Conseils : éclairez votre visage de face, évitez une fenêtre lumineuse derrière vous et placez la caméra à hauteur des yeux.

Gratuit et open source (MIT). Créé par Georges Antypas. Les retours des utilisateurs, ergothérapeutes et associations sont les bienvenus.
```

## 3. "Privacy" tab

The console only accepts English here.

**Single purpose description**

```
Lets people who cannot use a mouse control web pages with head movements and eye winks captured by the webcam: head movement moves an on-screen pointer, closing one eye for one second clicks, and an on-screen keyboard types into text fields.
```

**Permission justification**

- `storage`:
  ```
  Saves the user's settings (pointer speed, wink duration, keyboard layout, on/off state) and their neutral head position on the device, so they persist between pages and sessions.
  ```
- `offscreen`:
  ```
  The webcam and the face-landmark model (MediaPipe, bundled in the package) run in one offscreen document, so the camera is opened once for the whole browser instead of on every page, and keeps working when the user changes tabs.
  ```
- Host permission (content script on all URLs):
  ```
  The user must be able to control any website they visit. The content script draws the head-controlled pointer, the on-screen keyboard and the toolbar on the page, and clicks the element the user selects. It does not read or send page content.
  ```

**Are you using remote code?** No, I am not using remote code. Justification, if asked:
```
All JavaScript, the MediaPipe WebAssembly runtime and the face model are included in the package. Nothing is downloaded at run time.
```

**Data usage:** check **none** of the data types. The camera image is processed only on the device and never collected or transmitted. Then check the three certifications:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL:** https://headtrackdisability.vercel.app/demo/privacy.html

## 4. "Distribution" tab

- Free, Public, All regions.

## 5. Test instructions for the reviewer (if asked)

```
1. Click the extension icon, then "Start head control". Allow the camera.
2. Open any website. Look at the centre of the screen for one second.
3. Move your head to move the pointer. Close your left eye for 1 second to left-click, your right eye for right-click.
4. Click a text field: the on-screen keyboard opens.
No account or login is needed. Shortcut: Alt+Shift+H.
```

## Before each new upload

Increase `"version"` in `extension/static/manifest.json` (for example 1.0.0 → 1.0.1), then run `npm run build:extension`.
