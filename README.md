# HeadTrack.js (HeadTrackDisability)

**Control the web with your head and eyes, in one line of JavaScript.** A webcam is all it takes: the head moves the pointer, a wink clicks, and your code gets live face data. Everything runs in the browser; no image ever leaves the device.

**Author: [Georges Antypas](https://www.linkedin.com/in/georges-antypas-b1129418/)** · MIT licence · 30 KB gzipped · zero dependencies

| | |
|---|---|
| 🧪 **Developer site, 45 live demos with their code** | https://headtrackjs.vercel.app |
| ♿ **Accessibility demo** (head mouse, eye tracking, gaze keyboard) | https://headtrackdisability.vercel.app |
| 🧩 **Chrome extension**, head control on every website | [see below](#chrome-extension) |
| 🎬 **Videos** (1 min 20 s) | [English](docs/media/HeadTrack-js-en.mp4) · [Français](docs/media/HeadTrack-js-fr.mp4) |

[![HeadTrack.js: the developer site](docs/media/headtrack-js-home.png)](https://headtrackjs.vercel.app)

```html
<script src="https://headtrackjs.vercel.app/dist/gazeaccess.min.js" data-autoinit></script>
```

The library started as an accessibility tool: **HeadTrackDisability** (JavaScript API name: `GazeAccess`) helps people with disabilities (ALS, paralysis, mouse-related pain) use the web with their **eyes** or their **head**. The same engine also gives developers raw face data (head rotation, distance to the screen, blinks, number of faces) to build new products.

## What you can build: 45 live demos

Every demo works **without a camera** too: click 🖱 *No camera* and the mouse simulates the head (hold `W` / `R` for a left / right wink, `B` to blink). Each demo's source is a single HTML file in [`showcase/`](showcase/).

| Demo | What it does | Built on |
|---|---|---|
| [Headset-free VR](https://headtrackjs.vercel.app/showcase/vr.html) | The 3D scene follows your eyes: the screen becomes a window (off-axis projection, three.js) | `face` → `faceX`, `faceY`, `faceScale` |
| [Attention heatmap](https://headtrackjs.vercel.app/showcase/heatmap.html) | Where visitors really look on a page: heatmap, time per zone, time to first look, JSON export | `gaze` |
| [Video eye tracking](https://headtrackjs.vercel.app/showcase/regard-video.html) | Paste a YouTube video (or open a file), calibrate the gaze and watch: gaze points are tied to each second of the video, giving a heatmap per second, the hottest area with a capture of it (from a shared tab for YouTube), a focus chart, several viewers and CSV / JSON export | `gaze` + `calibrate({ inputMode: "eyes" })` |
| [Shoulder-surfing shield](https://headtrackjs.vercel.app/showcase/confidentialite.html) | Blurs the whole screen (or only the sensitive area) with a full-page backdrop blur: about 150 ms after nobody is in front (adjustable), at once when a second face appears, and when the face in front is not the enrolled owner (neural face recognition (face-api ResNet-34, 128-number descriptors robust to expressions, faces aligned with the MediaPipe landmarks): every frame is judged, grimaces included, "owner" needs 3 good checks and expires after 1.5 s, any change of face starts again from "checking"; stored locally as numbers only) | `face` → `faceCount` + tracker `frame` landmarks |
| [Eye health and posture](https://headtrackjs.vercel.app/showcase/sante.html) | Blink rate, distance to the screen, slouching, 20-20-20 breaks | `face` → `blink`, `faceScale`, `pitch` |
| [Drowsiness alert](https://headtrackjs.vercel.app/showcase/vigilance.html) | Alarm when the eyes stay closed more than 1.5 s | `face` → `blink` |
| [Attention-aware video](https://headtrackjs.vercel.app/showcase/video.html) | Pauses when you look away, resumes when you come back | `face` → `yaw`, `faceCount` |
| [Lean-to-zoom](https://headtrackjs.vercel.app/showcase/zoom.html) | Text grows when you lean in to read | `face` → `faceScale` |
| [3D shop window](https://headtrackjs.vercel.app/showcase/parallaxe.html) | Parallax product display that moves with the head | `gaze` |
| [Remote-free slides](https://headtrackjs.vercel.app/showcase/slides.html) | Wink to change slides | `wink` |
| [Wink page-turner](https://headtrackjs.vercel.app/showcase/partition.html) | Sheet music for musicians with busy hands | `wink` |
| [Hands-free recipe](https://headtrackjs.vercel.app/showcase/cuisine.html) | A kitchen robot screen: swipe to change step, thumbs up for heating, V sign for the mixer, pinch to adjust, fist to stop | `hand` |
| [Hands-free reading](https://headtrackjs.vercel.app/showcase/lecture.html) | Scrolls as your eyes reach the bottom | `edgeScroll` |
| [Touchless kiosk](https://headtrackjs.vercel.app/showcase/borne.html) | Order at a public terminal without touching it | `dwellClick` |
| [Head-controlled game](https://headtrackjs.vercel.app/showcase/jeu.html) | Branded mini game played with the head | `gaze` + `wink` |
| [ICU communication board](https://headtrackjs.vercel.app/showcase/communication.html) | A ventilated or ALS patient says what they need: head pointer, wink to choose, nod for yes and shake for no, nurse call, read aloud | `face`, `wink` |
| [Facial palsy rehab](https://headtrackjs.vercel.app/showcase/visage.html) | Mirror exercises with the left and right sides measured separately, a symmetry score and progress | `face` → `blendshapes` |
| [Touchless OR imaging](https://headtrackjs.vercel.app/showcase/bloc.html) | Browse a CT scan by looking at the edges, wink to zoom or change the window, close the eyes to lock | `gaze`, `wink`, `face` → `blink` |
| [Neck mobility](https://headtrackjs.vercel.app/showcase/nuque.html) | Measures the 6 neck movements in degrees with spoken instructions, left / right symmetry and progress | `face` → `pose` |
| [Vestibular rehab](https://headtrackjs.vercel.app/showcase/vertiges.html) | Gaze stabilisation exercise (VOR x1): a metronome sets the pace, each head turn is checked for speed and range | `face` → `pose` |
| [Spatial neglect](https://headtrackjs.vercel.app/showcase/negligence.html) | Star cancellation test and training with the head as pointer: missed areas, exploration path, centre of cancellation | `gaze` |
| [Remote motor consultation](https://headtrackjs.vercel.app/showcase/consultation.html) | The doctor builds a sequence of movements (blink, raise an arm, turn the head, finger-to-nose…); each step is measured: reaction time, range, hold, drift, left/right asymmetry, with CSV export and a patient link | `face` → `pose`, `blendshapes` + MediaPipe body pose |
| [Hand rehab](https://headtrackjs.vercel.app/showcase/main-reeduc.html) | Fist, thumb to each finger, finger spreading: the bend of each finger, repetitions and progress | `hand` → `curl`, `spread` |
| [Tremor measurement](https://headtrackjs.vercel.app/showcase/tremblement.html) | 10 seconds with the hand held out: tremor frequency (Hz), amplitude (mm), spectrum and log | `hand` → `landmarks` |
| [Fingerspelling](https://headtrackjs.vercel.app/showcase/signes.html) | 12 sign-language letters recognised, with finger-by-finger corrections and words to spell | `hand` → `extended`, `curl` |
| [Answer with your fingers](https://headtrackjs.vercel.app/showcase/compter.html) | Sums, quiz or mood scale answered by holding up 0 to 10 fingers | `hand` → `count` |
| [Rock, paper, scissors](https://headtrackjs.vercel.app/showcase/chifoumi.html) | Against a computer that learns your habits; thumbs up to play again | `hand` → `gesture` |
| [Draw in the air](https://headtrackjs.vercel.app/showcase/dessin.html) | The index draws, the fist erases; trace over letters with a score | `hand` → `landmarks`, `gesture` |
| [Stop nail biting](https://headtrackjs.vercel.app/showcase/ongles.html) | A beep each time a fingertip stays at the mouth; episodes counted, time without biting, which fingers, meal-break pause and a 7-day history | `hand` → `landmarks` + face landmarks (mouth) |
| [Stop touching your face](https://headtrackjs.vercel.app/showcase/stop-visage.html) | A beep when a fingertip stays on a chosen zone of the face (eyes, nose, mouth, cheeks, forehead, chin); presets for hygiene, skin and eyes, stats per zone and a 7-day history | `hand` → `landmarks` + face landmarks |
| [Guided beauty routine](https://headtrackjs.vercel.app/showcase/routine.html) | Arrows drawn on the face (they follow the head) show which way to apply a cream or make-up, zone by zone; the fingertips are tracked to count strokes the right way, wrong way or sideways, taps around the eyes, time and coverage per zone, then a report with advice | `hand` → `landmarks` + face landmarks |
| [The shelf that asks why](https://headtrackjs.vercel.app/showcase/pourquoi.html) | Put a product back: the shelf asks why, the shopper answers with 1, 2 or 3 fingers (too expensive, missing information, wrong model) and gets a cheaper product, the information or the other versions at once; a thumb up means "I'll take it". The store sees the reasons per product (made-up figures plus the visitor's own answers). No face model is loaded: hands and products only, everything else is blurred. `showcase/shelf-eyes.js` sees, `showcase/shelf-talk.js` runs the conversation (tested frame by frame). Products taught in the store aisle demo are recognised too. Works by clicking as well |
| [Store aisle](https://headtrackjs.vercel.app/showcase/rayon.html) | Hold a product in front of the camera: it is recognised (common objects out of the box, your own products after 10 seconds of teaching, in two steps (close up, then held in the hand): about twenty pictures are kept, background and hand erased; the empty hand is learnt once, so it is never taken for a product) and the manager's screen, also in a second window, shows each visitor's head, ID, products, looked-at time and interest; a visitor who comes back keeps their ID. The face is read at the same time, per product and per shopper (`showcase/reactions.js`: happy, curious, interested, wants more info, not interested, disgusted, against the person's own neutral face learnt silently; an expression is not a feeling, and it has its own permission). Apparent age (a 15-year range) and sex are estimated too (`showcase/age-sex.js`, several readings per person, sex "uncertain" below 80%; right 96% of the time on FairFace adults, less for women and Black people); the store's dashboard shows them on each shopper's sheet, with the favourite products by sex and by age, with their own permission. A Shopper screen tab greets identified members by first name, then shows the price, reviews and a matching product for what is in hand, with 10% off after 12 seconds of hesitation (made-up prices and reviews); the Advertiser tab simulates an advertiser buying favourite categories, favourite products and a behavioural study of consenting visitors, with their picture; `showcase/adsmedia.html` is the store's own dashboard, filled with 24 made-up shoppers (drawn faces) and joined live by the visitors of the aisle demo: a visit timeline per shopper (aisles, products looked at, reactions, checkout), shelf heat map, orders, purchase history, and promo codes by category for identified members who left without buying and accepted them (simulated, nothing is sent). Shoppers join a loyalty programme with separate, withdrawable permissions (recognition by photo, product tracking, sharing with advertisers); card photos (taken on the spot or from a file) are matched with the faces seen in the aisle, which gives the shopper a name. Shops in the EU generally need explicit consent for this | `frame` → `faces`, `hands`; MediaPipe object detector, interactive segmenter and image embedder; face-api descriptors |
| [Shop that reads reactions](https://headtrackjs.vercel.app/showcase/boutique.html) | A detailed e-commerce site (filters, search, product pages with variants, reviews and cart) that classifies the shopper's face as curious, disgusted, not interested or looking for info, streams `{ID_CUSTOMER, ID_PRODUCT, FACE_GESTURE}` as JSON and re-ranks products and the layout live; on the product list, the mouse shows which product interests the customer (with a heatmap) and the reaction applies to it | `face` → `blendshapes`, `pose`; mouse events |
| [Air instrument](https://headtrackjs.vercel.app/showcase/theremine.html) | Theremin-like: hand height = note, fist = silence, follow a nursery rhyme | `hand` → `y`, `curl` |
| [Teleoperated defence humanoid robot](https://headtrackjs.vercel.app/showcase/robot.html) | Defence demonstrator (fictional training scenario) in a realistic 3D site: the head is the walking joystick and aims the robot camera, the arms copy the operator (MediaPipe body model), the fingers copy the hands. Fire mode: the hand moves the reticle and a thumb–index pinch fires, only once the command post has authorised it (human in the loop). Hostile combatants that spot, advance and shoot, buried IEDs found by the robot's detector (blow them up from a distance), mortar strikes with a warning ring, armour, ammunition. Supervised autonomy (patrol, go to a point clicked on the tactical map, return to base, with obstacle avoidance and an automatic stop on a detected IED). A command post panel shows the simulated C2 data link: tactical map, orders and acknowledgements, telemetry, contact / IED / damage reports, latency, losses and rate | `face` (head pose + blendshapes) + `hand` + MediaPipe pose |
| [Slides with hand gestures](https://headtrackjs.vercel.app/showcase/slides-mains.html) | Swipe an open hand to change slides, pinch with both hands and spread them to zoom, one pinch to pan, index out for a laser pointer, fist to zoom out | `hand` → `x`, `y`, `gesture`, `pinch`, `landmarks[8]` |
| [30-minute posture analysis](https://headtrackjs.vercel.app/showcase/posture.html) | Records 5 to 60 minutes of work: posture score, time bent, slumped or too close, blinks a minute, breaks; minute-by-minute charts, advice, history and CSV | `face` → `head.faceScale`, `head.faceY`, `pose.pitch`, `pose.roll`, `blink` |
| [Hands up!](https://headtrackjs.vercel.app/showcase/haut-la-main.html) | A reflex game in a neon tunnel: show the number on the door with your fingers, dodge lasers by tilting or lowering your head, catch orbs with your hand; one tunnel a day, missions, challenge links | `hand` → `count`, `x`, `y`, `landmarks`; `face` → `pose`, `head` |
| [Finger-gun shooting gallery](https://headtrackjs.vercel.app/showcase/pistolet.html) | Aim with your index and middle fingers, press your thumb onto them to shoot, fist to reload; balloons, bottles, moving targets, 60 s and a leaderboard; recoil-flick and auto-fire modes | `hand` → `extended`, `landmarks[4]`, `[8]`, `[12]`, `gesture` |
| [Head-steered car race](https://headtrackjs.vercel.app/showcase/course.html) | Tilt your head to steer, open your mouth for turbo, smile to start; 60-second race with a leaderboard | `face` → `pose.roll`, `blendshapes.jawOpen` |
| [Goalkeeper](https://headtrackjs.vercel.app/showcase/gardien.html) | Your gloves follow your head: stop 10 shots from the computer, or from a friend on the keyboard | `gaze` |
| [Street View with your head](https://headtrackjs.vercel.app/showcase/streetview.html) | Arrow keys walk, turning your head turns the view (joystick or direct); Google Street View with your API key, or a built-in 3D city | `face` → `pose.yaw`, `pose.pitch` |
| [Movement CAPTCHA](https://headtrackjs.vercel.app/showcase/captcha.html) | Pass a CAPTCHA with head moves, a smile or a hand sign; verified by your server ([guide](docs/captcha.md)) | `headtrack-captcha.js` |
| [Sponsored product CAPTCHA](https://headtrackjs.vercel.app/showcase/captcha-produit.html) | Slide a product with your head: onto ✓ to pass, onto the brand for its product sheet and website ([guide](docs/captcha.md#product-captcha-sponsored)) | `headtrack-captcha.js`, `data-mode="product"` |

[![Attention heatmap demo](docs/media/headtrack-js-heatmap.png)](https://headtrackjs.vercel.app/showcase/heatmap.html)

Build something with it? Share it with **#BuiltWithHeadTrack**.

## Movement CAPTCHA

A drop-in CAPTCHA that people pass by **moving** instead of clicking traffic lights: the widget asks for 3 random gestures (a head movement, a facial expression, a hand sign), detects them in the browser with the webcam, and your server checks the signed answer. No image is sent.

[![The movement CAPTCHA in a sign-up form](docs/media/headtrack-captcha.png)](https://headtrackjs.vercel.app/showcase/captcha.html)

```html
<script src="https://headtrackjs.vercel.app/dist/headtrack-captcha.min.js" defer></script>

<form method="post" action="/signup">
  <div class="headtrack-captcha" data-challenge-url="/captcha/challenge"></div>
  <button>Sign up</button>
</form>
```

```js
// Server (Node 18+, no dependencies): copy server/headtrack-captcha.js
import { createChallenge, verifyResponse, createMemoryNonceStore } from './headtrack-captcha.js';
const secret = process.env.HEADTRACK_CAPTCHA_SECRET;
const nonces = createMemoryNonceStore();

app.get('/captcha/challenge', (req, res) => res.json(createChallenge({ secret })));
app.post('/signup', async (req, res) => {
  const result = await verifyResponse(req.body['headtrack-captcha-response'], { secret, nonces });
  if (!result.success) return res.status(400).send(result.reason);
  // …
});
```

13 gestures in 3 categories (`head`, `face`, `hands`) that you can restrict, light and dark themes, French and English, form integration, keyboard and screen-reader support, and a "No camera?" fallback link. **Full guide:** [docs/captcha.md](docs/captcha.md) (Express, Next.js, Vercel, other languages, security, privacy, accessibility).

## Accessibility features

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
ga.on('face', ({ face, faceCount, head, pose, blink, blendshapes }) => {
  // pose: head angles in degrees, from the person's point of view (null when no face):
  //   yaw > 0 = turned to their right, pitch > 0 = chin up, roll > 0 = right ear towards the right shoulder
  // head: raw features { yaw, pitch, roll (radians), faceX, faceY, faceScale, … }
  // blink: { left, right } from 0 (open) to 1 (closed)
  // blendshapes: { mouthSmileLeft, browOuterUpRight, jawOpen, … } 52 MediaPipe expression scores, 0 to 1
});
// Hands (option hands: 1 or 2), on every camera frame:
ga.on('hand', ({ hands }) => {
  for (const h of hands) {
    // h.side: 'left' | 'right' (the person's own hand)
    // h.gesture: 'fist' | 'open' | 'point' | 'peace' | 'thumbs-up' | 'pinch' | 'rock' | null
    // h.count: fingers held up (0-5); h.extended: { thumb, index, middle, ring, pinky } booleans
    // h.curl: { thumb, index, … } 0 (straight) to 1 (bent); h.pinch: thumb-index distance / palm size (touching below 0.33)
    // h.spread: degrees between index and little finger; h.x, h.y: palm centre (0..1, mirrored like a mirror)
    // h.landmarks: the 21 MediaPipe points, mirrored, x and y from 0 to 1; h.size: palm length, as a share of the image height
    // h.aspect: camera width / height. To measure on the landmarks yourself, multiply x by it, or use GazeAccess.handDistance
  }
});
// Helpers: GazeAccess.drawHand(ctx, hand, { width, height }), GazeAccess.simulatedHand({ curl, … }),
// GazeAccess.handDistance(hand, 4, 12): thumb tip to middle finger tip, in palm lengths
```

Hands only (no face, no pointer), e.g. for a gesture game:

```js
const ga = GazeAccess.init({ hands: 1, trackFace: false, toolbar: false, showCursor: false });
await ga.start();
ga.on('hand', ({ hands }) => hands[0]?.gesture === 'thumbs-up' && like());
```

In mouse simulation (`tracker: 'mouse'`) a hand follows the pointer: hold <kbd>F</kbd> fist, <kbd>V</kbd> V sign, <kbd>I</kbd> index, <kbd>U</kbd> thumbs up, <kbd>G</kbd> fingers apart, <kbd>J</kbd>–<kbd>M</kbd> thumb on index…little finger; type <kbd>0</kbd>–<kbd>5</kbd> to hold up that many fingers.

The [45 demos above](#what-you-can-build-45-live-demos) are all built on these events; their code is in [`showcase/`](showcase/).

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
| `cameraPreview` | `false` | Show a small mirrored webcam preview so people see their head (`true`, or `'bottom-left'`, `'bottom-right'`, `'top-left'`, `'top-right'`); it can be dragged and folded |
| `hands` | `0` | Hand tracking: `1` or `2` hands to find. Adds the `hand` event (fingers, gesture, landmarks). Set at init |
| `trackFace` | `true` | `false` = hands only: faster, no head / eye pointer. Set at init |
| `mouseHandArea` | `null` | Mouse simulation: element (or selector) the simulated hand moves over |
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
| `mediapipe` | CDN | `{ visionBundleUrl, wasmBaseUrl, modelAssetUrl, handModelAssetUrl }`: self-host them for offline use or a strict CSP |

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

## HeadTrack Retail site

`retail/` is a separate website, deployed as its own Vercel project: https://headtrack-retail.vercel.app. It presents the store offer (audiences, services, integrations, privacy), documents its API with a live sandbox, and opens a client space for a store or a chain. All stores, shoppers and numbers are made up. See [`retail/README.md`](retail/README.md).

## The site of the hand games

**Kamcade** (`hautlamain/`) is a separate website, deployed as its own Vercel project: https://haut-la-main.vercel.app. It was called "Haut la main" before; the folder, the project and the keys kept in the players' browsers (`haut-la-main…`) keep that name, so that nobody loses a record. Its home page presents the PC as a games console: the webcam is the sensor, the hands are the controllers. The games: https://haut-la-main.vercel.app/le-tunnel (the neon tunnel), https://haut-la-main.vercel.app/la-tour (a balancing game: pinch a block, let it settle, open your fingers above the tower), https://haut-la-main.vercel.app/comete (a race in space: the fist is the flight stick, the thumb fires), https://haut-la-main.vercel.app/le-fil (a steady-hand game: pinch the ring, follow the wire without touching it, before the flame catches you; only the movement of the hand counts, like a computer mouse, so there is nothing to calibrate) and https://haut-la-main.vercel.app/le-serpent (the index finger leads a snake of light). The newer games share one base and are listed below. All but the tunnel use the hand only: the face model is not loaded. Anyone plays without an account; signing up is optional and only puts a player on the online leaderboard (a nickname, no email, no password: a player code opens the account elsewhere).

- https://haut-la-main.vercel.app/deco: people move in with a few wishes, a van brings objects, a closed hand takes one and opening it puts it down; twisting the wrist turns it, a thumb up lets the person in. A second way to play, "My house", has no clock and the whole catalogue. `src/deco-items.js` holds the 535 objects (size, colour, style, use), `src/deco-people.js` the 18 people and their wishes, `src/deco-run.js` the rules (where things may stand, how wishes are judged, the van, a robot decorator), `src/deco-models.js` draws every object from boxes, cylinders and balls, `src/deco-figures.js` the people and pets, `src/deco-scene.js` the room. The hand tells the rules what it points at with one number (`AT` in `src/deco-run.js`).
- https://haut-la-main.vercel.app/ping: the hand is a table tennis bat. `src/ping-run.js` holds the rules (a stroke is two arcs drawn in advance, with a bounce between them, so the server replays exactly the same ball), the eighteen opponents and their secret strokes, and a robot player; `src/ping-scene.js` the four halls; `src/ping-words.js` what the opponents say. The characters come from `src/deco-figures.js`. `createBat` in `src/kit-hand.js` follows the row of knuckles and carries it on by 70 ms, because a webcam is always a little late.
- https://haut-la-main.vercel.app/poudreuse: the hand is a snowboard: it leans to turn, closes to crouch, opens to jump. `src/poudreuse-run.js` makes the slope of the day piece by piece and holds the rules (falls, tricks, the avalanche that keeps getting faster) and a robot rider; `src/poudreuse-scene.js` draws a mountain that turns around the rider. `createTilt` in `src/kit-hand.js` reads the lean from the row of knuckles and the axis of the hand together, and learns the angle a closed hand adds for each person. A game with `pick` in its site file lets the player choose a character.
- https://haut-la-main.vercel.app/partenaires: how a brand can present a game, and a try with its own logo, which never leaves its browser. Campaigns live in `hautlamain/src/sponsors-list.js` (empty: nothing is shown). To add one: `cd hautlamain && node tools/partner.mjs "Name" https://link 20270201 20270228 panier,ping "#e5383b" logo.svg "French line" "English line"`, then build, look, commit and deploy; the command prints the private address of the brand's report once. `src/sponsor.js` draws the boards in seven sceneries and the line in the menu and at the end of a run, always marked as advertising, always served by this site. Only numbers are kept: runs and clicks, by day and by game. No advertising script runs on a page that can open the camera.
- QR codes: `cd hautlamain && node tools/qr.mjs <folder>` makes, for each game, a film (`.mp4`, to show on a screen) and a picture (`.png`, to print) with the game behind the code and Kamcade in the middle. They hold `/q/<game>` (`lib/short.js`), an address that never changes and opens the game in the language of the phone. `SITE=https://… ` makes them for another address. The look was chosen by reading the films with three programs, small, tilted, blurred, dark and washed out: read them again after changing it.
- https://haut-la-main.vercel.app/admin: the owner's page, runs played by day, country, language and game. It opens with a private link made by `node tools/admin.mjs` (only the fingerprint of the key is in `lib/admin-key.js`; running it again closes the former link). `src/count.js` counts a run after five seconds of real play; the server adds the country given by the host and keeps nothing about the player. Days that are over are added up into one file each.
- https://haut-la-main.vercel.app/tic-tac: a bomb full of confetti and seven small puzzles, each read from the hand its own way: where it points, a pinch, how many fingers, how it leans, which shape it makes. `src/bombe-run.js` holds the puzzles and their single answers; the shape the hand already had when a puzzle comes, and the ones it goes through, are never counted as mistakes. A move now also carries the shape of the hand (three spare bits in `src/kit-run.js`, always 0 in the other games).
- https://haut-la-main.vercel.app/triple-boule: a fist holds a cone, scoops fall, and the tower sways more with every one of them. `src/boule-run.js` holds the tower (a spring that gets softer as it grows, pushed by the hand and the wind) and the customers; a test checks that the trembling of a webcam never brings a tower down, and that a brutal move does.
- https://haut-la-main.vercel.app/chaud-devant: the touch till of a restaurant, with nothing to touch: the hand points at a key, a pinch presses it. The key is the one from a tenth of a second before the fingers close, because closing them moves the hand. `src/caisse-menu.js` holds the five menus (98 dishes), `src/caisse-run.js` the orders (the same for everyone each day) and the till, `src/caisse-words.js` how the customers say them, in French and in English. The patience of the customers was set with simulated players, from hesitant to very quick; it shrinks without end, so nobody finishes.
- https://haut-la-main.vercel.app/panier: a closed hand holds the ball, where it is decides where the ball comes down, opening it shoots: a webcam reads a place well, and a speed badly. `src/panier-run.js` holds the rules (the flight, the rim, the board, eighteen challenges), tuned with robots as clumsy as a first try; `src/panier-scene.js` the hoop on wheels; `src/halls.js` the courts it shares with Ping!. The hoop turns green when a shot let go now would fall in, and `test/panier.test.js` checks that green tells the truth.
- https://haut-la-main.vercel.app/le-potier: clay spins on a wheel; a closed hand holds the wall (pinch: fine, fist: wide), moving it shapes the pot, opening it lets go, and a thumb up drops the kiln. `src/potier-models.js` holds the 26 outlines, `src/potier-run.js` the rules (a pot is a pile of slices, compared with the model by the surface they share) and a robot potter, `src/potier-scene.js` the workshop. `createGrip` in `src/kit-hand.js` reads the hold from the row of knuckles, which does not move when the fingers close or open.
- https://haut-la-main.vercel.app/paluche: a platform game whose hero is a glove that takes the shape of the player's hand: move the hand to walk, pinch to jump, fist to roll and smash, open hand to float above a void, index to throw sparks; bosses play rock, paper, scissors. `src/paluche-map.js` holds the 38 pieces of level as text, `src/paluche-run.js` the rules, the twelve stages of the day and a robot that looks ahead (it plays behind the menu, and the tests use it to prove that every piece can be passed), `src/glove3d.js` the articulated glove, `src/paluche-scene.js` the four worlds. `shapeOf` and `createPuppet` in `src/kit-hand.js` read the five shapes and the walking, with nothing to set up.
- https://haut-la-main.vercel.app/la-route: a glove runs on two fingers, the road crumbles behind it, and every fork asks a question: hold up 1, 2 or 3 fingers to choose a door. `src/route-pool.js` holds the written questions (French and English), capitals, flags and things to put in order; `src/route-quiz.js` makes sums and shape puzzles and builds each run; `src/route-draw.js` draws the answers. Each run draws new questions from its ticket (`seedOf` in `src/route-run.js`), otherwise the answers of the day could be learnt by heart.
- https://haut-la-main.vercel.app/gravite: launch a comet with a slingshot, planets bend its way to the dark star. Every system is tried with 180 launches while it is made, and kept only when a small share of them succeeds.
- https://haut-la-main.vercel.app/chateau-fort: a slingshot, a few cannonballs, haunted castles to bring down. Twenty-five a day in five worlds, each with something new: rock and gunpowder, then wind, armour and flying ghosts, then windmills, gates and iron, then someone to spare; a king at the end of each. `hautlamain/tools/castles.mjs` draws them from twenty-five plans, plays each one dozens of times with a plain player to measure how hard it is, and keeps those that fit their place on the road and that can be won with the cannonballs given; `src/chateau-pool.js` is what it wrote. `test/chateau.test.js` checks that they stand, that they fall, and that the road does get harder.
- https://haut-la-main.vercel.app/le-boulet: the index finger moves a crane, a wrecking ball swings behind it, everything must fall under a line, the neighbour's house must not be touched. Twelve buildings a day, drawn again when one would fall by itself.
- https://haut-la-main.vercel.app/coupe: the index finger slices vines, the fruit must land in the basket. Fifteen levels a day. The generator hangs things at random, tries cuts, puts the basket where a good one lands, and keeps the level when a cut a little early or late still works.
- https://haut-la-main.vercel.app/reaction-en-chaine: dominoes, marbles, ramps and springs on shelves, some pieces missing. Pinch them back into place, flick the first domino, the bell must ring. Twelve levels a day, picked from `src/domino-pool.js`. `node tools/domino-pool.mjs` makes that file: it builds chains with the real physics, keeps those that ring, and takes away pieces that are each needed. At the end, the player can share a film of the longest chain (`src/kit-film.js`: the drawn game only, never the camera, nothing is sent).
- `hautlamain/games.mjs` lists every game: address, name, picture, and the text of the page for those made from `src/page.html`. Menu, "other games" and sitemap follow from it.
- The newer games share a base: `src/kit-hand.js` (slingshot, pointer), `src/kit-run.js` (moves written down and played again), `src/kit-scene.js` (stage), `src/kit-sound.js`, `src/kit-game.js` (camera, thumbs up, pause, words) and `src/phys.js` (blocks, balls and ropes that fall the same way in every browser and on the server) and `src/kit-blocks.js` (materials, rubble). A game adds `X-run.js` (rules), `X-scene.js`, `X-game.js`, `game-X.js` (words, missions) and `draw-X.js` (the three drawings).
- The home page is `src/home.html`, `home.css` and `home.js`; `src/glove.js` draws the cartoon gloves. The trailers in `assets/clips/` are filmed from the games themselves, which play alone behind their menu: `node tools/trailers.mjs film <folder> [game]` (needs the local site, Playwright and ffmpeg). Old links to `/?defi=…` lead to `/le-tunnel` (`vercel.json`).
- `src/consent.js` shows the cookie banner. Visits are counted with Vercel Web Analytics only after "Accept"; the script is not even loaded before. It also removes what follows the `?` in the address, because challenge links hold a nickname. The choice lasts six months and can be changed at the bottom of every page.
- The tunnel is shared with the showcase (`showcase/haut-la-main-*.js`): `hautlamain/build.mjs` copies it, with the camera models, libraries and fonts, so that visitors load nothing from another site.
- The browser never sends a score. It sends the moves of the run, and `hautlamain/lib/service.js` plays the run again to count the points. The rules of each game are a module without camera or screen (`showcase/haut-la-main-run.js`, `hautlamain/src/tour-run.js`, `hautlamain/src/comete-run.js`, `hautlamain/src/fil-run.js`, `hautlamain/src/serpent-run.js`, `hautlamain/src/gravite-run.js`, `hautlamain/src/chateau-run.js`, `hautlamain/src/boulet-run.js`, `hautlamain/src/coupe-run.js`, `hautlamain/src/domino-run.js`, `hautlamain/src/route-run.js`) that runs in both places. Everyone gets the same tunnel, blocks, course, wires and fruit each day (Paris time); the week adds up the best score of each day.
- Players and scores live in a private Vercel Blob store (`BLOB_READ_WRITE_TOKEN`, set by Vercel): `names/`, `players/` (erased after a year without playing), `board/<day>/` for the tunnel, `tour/<day>/` for the tower, `comete/<day>/` for the race, `fil/<day>/` for the wire and `serpent/<day>/` for the snake, and a folder with the name of the game for the newer ones, `route/` for The Road (erased after 40 days). To remove a player by hand, delete their files in `board/`, `tour/`, `comete/`, `fil/` and `serpent/`; the end of each file name is the nickname in base64.
- Every game is played alone. Scores are shared: one leaderboard per game, and challenge links that carry the same course and the score to beat. There were online modes (an arena for The Snake, castles built by players) until the end of 2026; they are in the history of the repository.
- `CONTACT_EMAIL` (optional environment variable) shows a contact address on the privacy page.
- Locally: `cd hautlamain && npm install && node build.mjs && node dev.mjs` → http://localhost:8091, with scores kept in memory.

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

### Privacy shield extension

`extension-privacy/` is a second extension, **HeadTrack Privacy Shield**: the [shoulder-surfing shield demo](https://headtrackjs.vercel.app/showcase/confidentialite.html) on every website. It blurs every tab with a full-page veil about 150 ms after nobody is in front of the screen, at once when a second face appears, and when the face in front is not the enrolled owner, recognised by a face recognition neural network bundled in the extension. Same architecture: camera and MediaPipe in an offscreen document (which only gets settings through messages, as offscreen documents have no `chrome.storage`), the decision is sent to a content script in each tab. Popup: on / off, status, enrol or forget the face, pause 10 minutes, delay and rules. Shortcut **Alt+Shift+P**.

```bash
npm run build:privacy-extension   # → extension-privacy/build/ (Load unpacked) + downloads/HeadTrack-Privacy-Shield-chrome-extension.zip
```

```bash
npm run test:privacy-extension    # fake camera with no face: the veil must appear on a normal website, pause and stop must lift it
```

```bash
node test/face-verifier.test.mjs  # recognition decisions: grimaces cannot keep a stranger in, recognition expires
```

`test/e2e/privacy-recognition.e2e.mjs` runs the extension on fake-camera videos made from photos: on test photos of one man in very different conditions (light, angle, smile, face paint) the descriptor distance to his enrolment was 0.33–0.46, and 57 other people were at 0.52 or more (median 0.70). The owner threshold is 0.45, a stranger is declared above 0.5.

### Street View extension

`extension-streetview/` is a third extension, **HeadTrack Street View**: look around Google Maps Street View by moving your head. Download: https://headtrackjs.vercel.app/downloads/HeadTrack-StreetView-chrome-extension.zip (unzip, `chrome://extensions`, Developer mode, Load unpacked).

- **Joystick**: turning the head turns the view, faster the further it is turned (soft start from 5°, top speed adjustable, 120°/s by default); head straight, it stops.
- **Lean towards the screen to zoom**: a continuous digital zoom of the panorama (×1 to ×2.5) that follows how close the face is; lean back to zoom out.
- Open your mouth (held 0.4 s) to step forward: each step waits until the new panorama has loaded, so steps don't pile up. A held smile re-centres the head. Shortcut **Alt+Shift+S**.
- **Thumbs up 👍** (held 0.6 s, with a progress bar in the overlay): a screenshot of the Street View tab is saved as a PNG in `Downloads/HeadTrack-StreetView/` (file name with the coordinates and time); the overlay is hidden for the shot, a flash and a preview confirm it. Chrome only lets an extension photograph a tab with the "all sites" access, so it is optional and asked for once when "Thumbs up = screenshot" is ticked in the menu. The hand model (MediaPipe hand landmarker) is bundled.
- A **camera thumbnail** (mirrored, about 8 fps) shows in the page above the compass; it can be hidden in the popup.
- How: the camera runs in an offscreen document (head pose relative to the neutral position); in the Maps tab a content script runs a closed loop every frame: it reads the live heading from Street View's compass, compares it with the heading the head asks for, and drags the panorama by an amount proportional to the gap (smooth, eases in at the end; a stray "fling" is corrected on the next frame instead of piling up). Head jitter is smoothed adaptively and the centre is soft. While it drags, the real mouse is kept out of the drag; a real click pauses head control for 2.5 s. Looking up and down is not available.

```bash
npm run build:streetview-extension   # → extension-streetview/build/ + downloads/HeadTrack-StreetView-chrome-extension.zip
```

```bash
npm run test:streetview-extension    # opens real Google Maps Street View, sends head movements, reads the heading and pitch in the address
```

### Desktop app (Windows, macOS)

`desktop/` turns the privacy shield into a desktop app with **Electron**: it blurs the **whole screen, every app included**, not only web pages. It reuses the extension's code as is (detector, recognition, settings panel) through a small `chrome.*` shim in `desktop/src/preload.js`.

- A hidden window runs the webcam + MediaPipe and decides; one transparent, always-on-top veil window per screen blurs what is behind it (macOS vibrancy, Windows 11 acrylic, a dark veil on Windows 10 and Linux).
- A menu bar (macOS) or notification area (Windows) icon: on / off, pause 10 minutes, settings and face enrolment, lock the session after 30 s away, start with the computer.
- Camera allowed for the app's own pages only; nothing leaves the computer.

```bash
node scripts/build-desktop.js            # assembles desktop/app/ from extension-privacy/ + desktop/src/
```

```bash
cd desktop && npm install && npx electron app    # run it
```

```bash
xvfb-run -a node test/e2e/desktop.e2e.mjs desktop/node_modules/electron/dist/electron   # fake camera: setup, veil, panel, pause, stop
```

Installers are built by GitHub Actions ([.github/workflows/desktop.yml](.github/workflows/desktop.yml)): Actions tab › **Desktop app** › **Run workflow**, then download the `.dmg` (Apple Silicon and Intel) and the Windows `.exe` from the run's artifacts. Pushing a tag `desktop-v1.1.0` also attaches them to a GitHub release. Without signing secrets they are unsigned: on macOS, right-click › Open the first time; on Windows, "More info › Run anyway". To sign, add the secrets listed at the top of the workflow (Apple Developer ID + notarisation, Windows code-signing certificate).

## Development

```bash
npm install
```

```bash
npm run build      # builds dist/gazeaccess.js, gazeaccess.min.js, gazeaccess.esm.js
```

```bash
npm test           # unit tests (regression, filter, features, model, captcha)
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
src/captcha/           movement CAPTCHA widget (dist/headtrack-captcha.js)
server/                CAPTCHA server checks (Node, no dependencies)
api/                   Vercel functions for the CAPTCHA demo
showcase/              HeadTrack.js developer site: 45 product demos (one HTML file each)
scripts/               video recording (Playwright) and build helpers
docs/                  LinkedIn posts, Chrome Web Store texts, videos and screenshots
test/                  unit + end-to-end tests
```

## Author

Created by **Georges Antypas**: [LinkedIn](https://www.linkedin.com/in/georges-antypas-b1129418/)

## License

MIT © Georges Antypas. See [LICENSE](LICENSE).
