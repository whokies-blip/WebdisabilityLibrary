# HeadTrackDisability

**Author: [Georges Antypas](https://www.linkedin.com/in/georges-antypas-b1129418/)** · Live demo: https://headtrackdisability.vercel.app · **10 product ideas with live demos (for entrepreneurs and developers): https://headtrackdisability.vercel.app/showcase/**

**HeadTrackDisability** (JavaScript API name: `GazeAccess`) is a JavaScript library that helps people with disabilities use the web with their **eyes** (or their **head**), using only an ordinary webcam. Any website can turn it on with one line. Everything runs in the browser: video never leaves the device.

- 🙂 **Head mouse (default)**: move or turn your head left, right, up or down and the pointer moves the same way. No calibration: look at the centre of the screen for one second at start (✛ **Center** in the toolbar re-centres).
- 👁 **Eye tracking** for people who cannot move their head, using MediaPipe Face Landmarker for iris and face landmarks.
- 🎯 **Eye calibration** in three ways:
  - **Self:** the person looks at dots that move on by themselves. No hands needed, and it starts by itself.
  - **Helper clicks:** a helper clicks each dot with a real mouse, or presses Space, when the person is looking at it.
  - **Helper guides:** the person follows the mouse pointer with their eyes while the helper holds the button and moves it over the screen.
  - After any of these, a validation pass measures accuracy and shows the error on screen.
- 🎯 Pointing at a link or button frames it in yellow; **pointing alone never clicks** by default.
- 😉 **Wink clicks** (the default way to click): close the **left eye for 1 second** = **left click**, the **right eye** = **right click** (the other eye stays open). Blue / purple rings show progress; normal blinks are ignored. The right click sends real right-button and `contextmenu` events, so sites with their own right-click menu react (browsers don't let a page open their built-in menu).
- 🖱 Optional **dwell click** (`dwellClick: true`): point at something for 1 s to click, for people who cannot close one eye on its own.
- ⌨️ Any click on a text field (wink, dwell, or a helper's real mouse) opens the on-screen keyboard.
- 🧲 **Snapping** to the nearest clickable element, **One Euro smoothing**, and tolerance for tracker noise.
- ⌨️ **Gaze keyboard** (QWERTY / AZERTY) that opens for text fields. **Large option picker** for `<select>`.
- 🧰 **Toolbar**: pause (to read without clicking), scroll up/down (while looked at), back, 🌐 **address** (type a web address or a search on the on-screen keyboard, with www. / .com / .fr keys) plus 10 big buttons for the best-known sites (Google, YouTube, Facebook, Wikipédia, Gmail, Amazon, Instagram, WhatsApp, Netflix, LinkedIn; option `quickSites`), re-centre.
- 💾 Calibration and settings are saved, and eye control **continues across pages** of the site.
- 🌍 English and French interface; strings can be overridden.
- 🧪 **Mouse simulation mode**, for testing without a camera.

## Quick start (one line)

```html
<script src="https://headtrackdisability.vercel.app/dist/gazeaccess.min.js" data-autoinit></script>
```

A **Head & eye control** button appears at the bottom-left. A helper, or a switch, presses it once. In head mode (the default), the person looks at the centre of the screen for a second, then moves the head to move the pointer. In eye mode, calibration starts automatically.

Script tag attributes:

| Attribute | Effect |
|---|---|
| `data-autoinit` | Create the instance and show the launcher button |
| `data-autostart` | Also start eye control immediately |
| `data-lang="fr"` | Interface language |
| `data-tracker="mouse"` | Simulate gaze with the mouse (testing) |
| `data-options='{"dwellTime":1200}'` | Any option, as JSON |

## JavaScript API

```js
import { init } from 'gazeaccess'; // or window.GazeAccess.init with the <script> build

const ga = init({ dwellTime: 1000, inputMode: 'head', headSensitivity: 1.2, lang: 'fr' });
await ga.start();                         // camera + calibration if needed
await ga.calibrate({ mode: 'assisted' }); // 'auto' | 'assisted' | 'follow', points: 5 | 9 | 13
ga.recenter();                            // head mode: measure the neutral head position again
ga.pause(); ga.resume(); ga.stop();
ga.setOptions({ smoothing: 0.8, inputMode: 'head' });

ga.on('gaze', ({ x, y }) => {});          // filtered gaze point (viewport px)
ga.on('click', ({ element, ui }) => {});
ga.on('calibrated', ({ errorPx, errorPct, quality }) => {});
ga.on('state', ({ state }) => {});        // idle | starting | running | paused | calibrating
ga.on('wink', ({ eye, element }) => {});  // 'left' | 'right', after a wink of winkMs
// Raw face data on every camera frame, to build your own gestures:
ga.on('face', ({ face, faceCount, head, blink }) => {
  // head: { yaw, pitch, roll, faceX, faceY, faceScale, … } (null when no face)
  // blink: { left, right } from 0 (open) to 1 (closed)
});
```

Examples built on these events (page-turner, posture coach, privacy screen, kiosk, games…) are in [`showcase/`](showcase/).

### Options

| Option | Default | Description |
|---|---|---|
| `tracker` | `'webcam'` | `'webcam'`, `'mouse'`, or a custom tracker object (emits `frame` events) |
| `inputMode` | `'head'` | `'head'` (head mouse, no calibration) or `'eyes'` (eye tracking, calibrated) |
| `headSensitivity` | `1` | Head mode: higher = smaller head movements reach the screen edges |
| `headInvertX` / `headInvertY` | `false` | Head mode: flip a direction (e.g. mirrored camera) |
| `dwellClick` | `false` | Also click by pointing for `dwellTime` ms (off: clicks only by winking) |
| `dwellTime` | `1000` | ms of pointing needed to click a page element (when `dwellClick` is on) |
| `uiDwellTime` / `keyboardDwellTime` | `800` / `900` | Same, for the toolbar / keyboard |
| `cooldown` | `500` | ms after a click before the next one |
| `smoothing` | `0.6` | 0 (raw) … 1 (very smooth) |
| `snapRadius` | `70` | px: how far the gaze can be from an element and still select it |
| `winkClicks` | `true` | Left-eye wink = left click, right-eye wink = right click |
| `winkSwapEyes` | `false` | Swap left / right if the camera reports them reversed |
| `winkMs` | `1000` | How long the wink must last (ms) |
| `maxFaces` | `1` | Faces to look for; set `2` to know (`faceCount`) when someone else is looking |
| `blinkClick` | `false` | Close both eyes 0.4–1.5 s to click |
| `edgeScroll` | `false` | Scroll when looking at the top or bottom edge |
| `quickSites` | 10 popular sites | `[{ name, url, icon }]` shown as big buttons on the address keyboard (toolbar 🌐) |
| `keyboard`, `keyboardLayout` | `true`, `'qwerty'` | Gaze keyboard (`'qwerty'` / `'azerty'`) |
| `toolbar`, `toolbarPosition` | `true`, `'right'` | Toolbar |
| `calibrationPoints` | `9` | 5, 9 or 13 |
| `launcher` | `true` | Floating start/stop button |
| `resumeAcrossPages` | `true` | Restart automatically after navigating |
| `hotkeys` | `true` | Helper shortcuts: Alt+Shift+G start/stop, C calibrate, P pause |
| `mediapipe` | CDN | `{ visionBundleUrl, wasmBaseUrl, modelAssetUrl }`: self-host them for offline use or a strict CSP |

### Making a page eye-friendly

GazeAccess works with standard HTML: links, buttons, inputs, `[role=button]`, etc. To make a page more comfortable:

- Use **big targets** (at least 60–80 px) with space between them.
- Add `data-gaze-target` to make a custom element clickable, and `data-gaze-ignore` to exclude an area.
- Use `data-gaze-dwell="1500"` to set a different dwell time on a sensitive button (delete, pay…).

## How it works

1. **Landmarks:** MediaPipe Face Landmarker gives 478 face points, including the iris centres, plus blendshapes and the head pose.
2. **Features:** these become the iris position inside each eye, the iris position between the lids, eye openness, blendshape gaze, head rotation and face position (`src/core/features.js`).
3. **Calibration:** pairs of (features, known screen point) train a **ridge regression**. Its strength is picked by leave-one-target-out cross-validation, after outlier samples are removed (`src/core/model.js`).
4. **Head mode** skips 2–3: the nose tip position relative to the neutral position, divided by face size (so the distance to the camera doesn't matter), maps directly to the screen (`headToScreen`).
5. **Pointer:** prediction, then a **One Euro filter**, then target snapping, then dwell / blink activation (`src/gazeaccess.js`).

Accuracy with a webcam is about **1.5–3 cm on screen** in eye mode, and better in head mode. Good front lighting and a camera at eye level help a lot.

## Chrome extension

`extension/` contains a Chrome extension (Manifest V3) that brings head control to **every** website, with no change to the sites. The camera runs once in an offscreen document of the extension, and MediaPipe and the face model are bundled inside it, because the Chrome Web Store forbids remotely hosted code. Settings are in the extension popup, and the shortcut **Alt+Shift+H** starts or stops head control.

```bash
npm run build:extension   # → extension/build/ (Load unpacked) + downloads/HeadTrackDisability-chrome-extension.zip
```

```bash
npm run test:extension    # loads it in Chromium with a fake camera and checks the pipeline
```

**Install for testing:** go to `chrome://extensions`, turn on Developer mode, click **Load unpacked** and select `extension/build`. Alternatively, download the zip from https://headtrackdisability.vercel.app/demo/#chrome and unzip it first.

**Publish on the Chrome Web Store:** every text to paste (FR/EN descriptions, permission justifications, privacy answers) is in [docs/chrome-web-store.md](docs/chrome-web-store.md), and the icon, screenshots and promo tiles are in `store/`. Privacy policy: https://headtrackdisability.vercel.app/demo/privacy.html

Steps:
1. Create a developer account at https://chrome.google.com/webstore/devconsole. There is a one-time fee of US$5.
2. Click **New item** and upload `downloads/HeadTrackDisability-chrome-extension.zip`.
3. Store listing: description, category **Accessibility**, the 128 px icon `extension/static/icons/icon128.png`, and at least one 1280×800 screenshot.
4. Privacy tab:
   - Single purpose: "control web pages with head movements for people who cannot use a mouse".
   - Justify the permissions: `storage` holds settings; `offscreen` runs the webcam; host permission on all sites is needed to show the pointer and click on any page.
   - Data: the camera image is processed locally and never collected or transmitted.
5. Submit for review. Review usually takes a few days.

## Development

```bash
npm install
```

```bash
npm run build      # builds dist/gazeaccess.js, gazeaccess.min.js, gazeaccess.esm.js
```

```bash
npm test           # unit tests (regression, filter, features, model)
```

```bash
npm start          # demo at http://localhost:8080/demo/
```

Camera access needs **https or localhost**.

**Phones and tablets:** the library works in Chrome on Android and Safari on iOS 15.4 and later. Put the phone on a stand: if it moves in your hand, the pointer moves too. Browser extensions do not exist on mobile Chrome or Safari, so on a phone only websites that include the script work. The demo site (`demo/`) has:

- **Start & calibrate:** start eye control, pick a calibration method, change settings.
- **Playground:** buttons, toggles, tabs, small links and an event log.
- **Accuracy game:** hit 10 targets, then see your time and a gaze heat map.
- **Form & keyboard:** text fields, drop-down list, form submission.
- **Reading & scrolling:** a long article and an inner scroll box.
- **Minimal:** the one-line integration.

End-to-end test of the demo, using mouse simulation and needing Playwright:

```bash
node test/e2e/demo.e2e.mjs
```

## Project layout

```
src/
  gazeaccess.js        main class: pipeline, dwell, toolbar, persistence
  browser.js           <script> entry (auto-init from data attributes)
  core/                features, ridge regression, model, One Euro filter, target finder
  trackers/            webcam (MediaPipe) and mouse-simulation trackers
  ui/                  calibration, keyboard, option picker, styles, translations
dist/                  built files (committed, ready to use)
demo/                  test website
showcase/              10 product ideas with live demos (for entrepreneurs and developers)
test/                  unit + end-to-end tests
```

## Author

Created by **Georges Antypas**: [LinkedIn](https://www.linkedin.com/in/georges-antypas-b1129418/)

## License

MIT © Georges Antypas. See [LICENSE](LICENSE).
