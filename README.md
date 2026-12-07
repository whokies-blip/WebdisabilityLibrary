# WebdisabilityLibrary · GazeAccess

**GazeAccess** is a JavaScript library that helps people with disabilities use the web with their **eyes** (or their **head**), using only an ordinary webcam. Any website can turn it on with one line. Everything runs in the browser: video never leaves the device.

- 👁 **Eye tracking or head pointer** from a webcam, using MediaPipe Face Landmarker for iris and face landmarks.
- 🎯 **Calibration** in three ways:
  - **Self:** the person looks at dots that move on by themselves. No hands needed, and it starts by itself.
  - **Helper clicks:** a helper clicks each dot with a real mouse, or presses Space, when the person is looking at it.
  - **Helper guides:** the person follows the mouse pointer with their eyes while the helper holds the button and moves it over the screen.
  - After any of these, a validation pass measures accuracy and shows the error on screen.
- 🖱 **Dwell click**: look at a link or button and a ring fills; when it's full, it clicks. You can also **blink to click**.
- 🧲 **Snapping** to the nearest clickable element, **One Euro smoothing**, and tolerance for tracker noise.
- ⌨️ **Gaze keyboard** (QWERTY / AZERTY) that opens for text fields. **Large option picker** for `<select>`.
- 🧰 **Toolbar**: pause (to read without clicking), scroll up/down (while looked at), back, recalibrate.
- 💾 Calibration and settings are saved, and eye control **continues across pages** of the site.
- 🌍 English and French interface; strings can be overridden.
- 🧪 **Mouse simulation mode**, for testing without a camera.

## Quick start (one line)

```html
<script src="dist/gazeaccess.min.js" data-autoinit></script>
```

An **Eye control** button appears at the bottom-left. A helper, or a switch, presses it once. Calibration then starts automatically.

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

const ga = init({ dwellTime: 1000, inputMode: 'eyes', lang: 'fr' });
await ga.start();                         // camera + calibration if needed
await ga.calibrate({ mode: 'assisted' }); // 'auto' | 'assisted' | 'follow', points: 5 | 9 | 13
ga.pause(); ga.resume(); ga.stop();
ga.setOptions({ smoothing: 0.8, inputMode: 'head' });

ga.on('gaze', ({ x, y }) => {});          // filtered gaze point (viewport px)
ga.on('click', ({ element, ui }) => {});
ga.on('calibrated', ({ errorPx, errorPct, quality }) => {});
ga.on('state', ({ state }) => {});        // idle | starting | running | paused | calibrating
```

### Options

| Option | Default | Description |
|---|---|---|
| `tracker` | `'webcam'` | `'webcam'`, `'mouse'`, or a custom tracker object (emits `frame` events) |
| `inputMode` | `'eyes'` | `'eyes'` or `'head'` (head pointer: steadier) |
| `dwellTime` | `1000` | ms of looking needed to click a page element |
| `uiDwellTime` / `keyboardDwellTime` | `800` / `900` | Same, for the toolbar / keyboard |
| `cooldown` | `500` | ms after a click before the next one |
| `smoothing` | `0.6` | 0 (raw) … 1 (very smooth) |
| `snapRadius` | `70` | px: how far the gaze can be from an element and still select it |
| `blinkClick` | `false` | Close both eyes 0.4–1.5 s to click |
| `edgeScroll` | `false` | Scroll when looking at the top or bottom edge |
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
4. **Gaze:** prediction, then a **One Euro filter**, then target snapping, then dwell / blink activation (`src/gazeaccess.js`).

Accuracy with a webcam is about **1.5–3 cm on screen** in eye mode, and better in head mode. Good front lighting and a camera at eye level help a lot.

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

Camera access needs **https or localhost**. The demo site (`demo/`) has:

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
test/                  unit + end-to-end tests
```

## License

MIT
