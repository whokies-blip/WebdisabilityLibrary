# HeadTrack.js movement CAPTCHA

A CAPTCHA that people pass by **moving**: turning the head, smiling, winking, showing a hand sign. Gesture detection runs in the browser with the webcam. No image is ever sent. Your server issues a signed challenge and checks the answer.

**Live demo:** https://headtrackjs.vercel.app/showcase/captcha.html. Click "🖱 No camera" to try it without a webcam.

![The movement CAPTCHA in a sign-up form](media/headtrack-captcha.png)

- [How it works](#how-it-works)
- [Quick start (3 steps)](#quick-start-3-steps)
- [Server integrations](#server-integrations): Express, Next.js, Vercel, other languages
- [Widget reference](#widget-reference): attributes, options, JavaScript API, events
- [Gestures](#gestures)
- [Server reference](#server-reference): `createChallenge`, `verifyResponse`, failure reasons, single use
- [Security](#security): what it protects against, and what it doesn't
- [Privacy](#privacy)
- [Accessibility](#accessibility)
- [Testing without a camera](#testing-without-a-camera)
- [Self-hosting the models and CSP](#self-hosting-the-models-and-csp)

## How it works

```
 Browser                                            Your server
 ───────                                            ───────────
 1. The person clicks "I'm human: verify"  ──GET──▶ createChallenge()
                                           ◀──────  { token, steps: ["turn-left", "smile", "peace"] }
                                                    (token = the steps + expiry, signed with your secret)
 2. The camera turns on. For each step,
    the widget shows the gesture and waits
    until the person holds it for 0.6 s.
    MediaPipe runs locally: face landmarks,
    expressions and hand landmarks.
 3. The answer goes into a hidden field:
    token + timing of each gesture +
    a few detection scores (no image).
 4. The form is posted                     ──POST─▶ verifyResponse()
                                                    signature, expiry, same steps, order, human
                                                    reaction times, gradual movement, single use
                                           ◀──────  { success: true } → create the account
```

The browser never chooses the gestures, can't change them (they are signed), and can't reuse an answer (each challenge passes once).

## Quick start (3 steps)

### 1. Add the widget to your form

```html
<script src="https://headtrackjs.vercel.app/dist/headtrack-captcha.min.js" defer></script>

<form method="post" action="/signup">
  <input name="email" type="email" required>
  <div class="headtrack-captcha" data-challenge-url="/captcha/challenge"></div>
  <button>Sign up</button>
</form>
```

The widget:
- adds a hidden field `headtrack-captcha-response` to the form;
- stops the form from being sent until the check is done, and points the person to the widget;
- only turns the camera on when the person clicks it, and turns it off as soon as the check is over.

The file is about 10 KB gzipped. The MediaPipe detection (WebAssembly and models, a few MB) loads from a CDN on the first click, and the hand model only when the challenge has a hand sign. You can also host the file yourself: copy `dist/headtrack-captcha.min.js`.

### 2. Serve signed challenges

Copy [`server/headtrack-captcha.js`](../server/headtrack-captcha.js) into your project. It is a single file for Node 18 and later, with no dependencies.

Create a secret and keep it in an environment variable, never in the browser:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Then add a route that returns a challenge:

```js
import { createChallenge, verifyResponse, createMemoryNonceStore } from './headtrack-captcha.js';

const secret = process.env.HEADTRACK_CAPTCHA_SECRET;
const nonces = createMemoryNonceStore(); // see "Single use" for several servers

app.get('/captcha/challenge', (req, res) => {
  res.set('Cache-Control', 'no-store').json(createChallenge({ secret, steps: 3 }));
});
```

### 3. Check the answer

In the route that receives the form:

```js
app.post('/signup', express.urlencoded({ extended: false }), async (req, res) => {
  const result = await verifyResponse(req.body['headtrack-captcha-response'], { secret, nonces });
  if (!result.success) return res.status(400).send(`Captcha failed (${result.reason}). Please try again.`);
  // … the check passed: create the account
});
```

That's all. Without step 2, the widget still works in **client-only mode**, which is handy to try it out, but it is **not secure**: anyone can make up an answer. Always verify on the server in production.

## Server integrations

### Express

The [Quick start](#quick-start-3-steps) above is Express. For a form sent with `fetch` as JSON, read `req.body.response` (or whatever name you send) instead of the form field.

### Next.js (App Router)

`app/api/captcha/challenge/route.js`:

```js
import { createChallenge } from '@/lib/headtrack-captcha';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(createChallenge({ secret: process.env.HEADTRACK_CAPTCHA_SECRET }), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
```

In a server action, or the route that handles the form:

```js
import { verifyResponse } from '@/lib/headtrack-captcha';

export async function signup(formData) {
  'use server';
  const result = await verifyResponse(formData.get('headtrack-captcha-response'), {
    secret: process.env.HEADTRACK_CAPTCHA_SECRET,
    nonces, // a shared store: see "Single use"
  });
  if (!result.success) return { error: 'captcha' };
  // …
}
```

In a client component, render the widget once the script has loaded:

```jsx
'use client';
import Script from 'next/script';
import { useRef } from 'react';

export function Captcha() {
  const box = useRef(null);
  return (
    <>
      <Script
        src="https://headtrackjs.vercel.app/dist/headtrack-captcha.min.js"
        onLoad={() => window.HeadTrackCaptcha.render(box.current, { challengeUrl: '/api/captcha/challenge' })}
      />
      <div ref={box} />
    </>
  );
}
```

### Vercel functions (any static site)

This repository's own demo works this way: see [`api/captcha/challenge.js`](../api/captcha/challenge.js) and [`api/captcha/verify.js`](../api/captcha/verify.js). Set `HEADTRACK_CAPTCHA_SECRET` in the project's environment variables. Use a shared store for single use (see below), because each function instance has its own memory.

### Other languages (PHP, Python, Ruby…)

The checks are about 100 lines of JavaScript. You have two options:
- run the two routes as a small Node service next to your app, and have your back end call `verifyResponse` through it;
- port `verifyResponse` to your language. Tokens are `base64url(JSON) + "." + base64url(HMAC-SHA256(secret, base64url(JSON)))` and the answer is `base64url(JSON)`. The checks are listed in [Server reference](#server-reference).

## Widget reference

### HTML attributes

Every `<div class="headtrack-captcha">` becomes a captcha when the page loads.

| Attribute | Default | What it does |
|---|---|---|
| `data-challenge-url` | none (client-only mode) | Your route that returns `{ token, steps }`. The widget adds `?gestures=…` with the allowed gestures. |
| `data-gestures` | `head,face,hands` | Categories and/or gesture ids, e.g. `head,face` or `smile,turn-left,peace` |
| `data-steps` | `3` | Number of gestures in client-only mode (in server mode, the server decides) |
| `data-lang` | page language | `fr` or `en` |
| `data-theme` | `light` | `light` or `dark` |
| `data-name` | `headtrack-captcha-response` | Name of the hidden form field |
| `data-callback` | | Name of a global function called with the answer |
| `data-error-callback` | | Name of a global function called with `{ code, message }` |
| `data-expired-callback` | | Name of a global function called when the answer expires |
| `data-fallback-url` | | Where the "No camera?" link goes (your other check) |
| `data-tracker` | `webcam` | `mouse` to simulate the camera (tests only) |

### JavaScript API

```js
const captcha = HeadTrackCaptcha.render('#captcha', {
  challengeUrl: '/captcha/challenge',
  gestures: ['head', 'face'],   // categories or ids
  steps: 3,                     // client-only mode
  holdMs: 600,                  // how long each gesture is held
  lang: 'en',
  theme: 'dark',
  name: 'headtrack-captcha-response',
  blockSubmit: true,            // block the enclosing form until verified
  expireMs: 120000,             // after success, the answer expires (the widget resets)
  fallbackUrl: '/verify-by-email',
  onSuccess(response) {},
  onError({ code, message }) {}, // code: denied | no-camera | server | timeout
  onExpire() {},
  onFallback() {},              // "No camera?" clicked (when there is no fallbackUrl)
});

captcha.getResponse(); // the answer, or null
captcha.reset();       // back to the start button (e.g. the server refused the answer)
captcha.destroy();

HeadTrackCaptcha.autoRender(); // render .headtrack-captcha elements added after load
```

With a bundler, import the ES module build: `dist/headtrack-captcha.esm.js` exports `render`, `autoRender`, `HeadTrackCaptcha`, `GESTURES` and `pickGestures`.

### Events

The container dispatches DOM events, which bubble:

| Event | `detail` |
|---|---|
| `headtrack-captcha:success` | `{ response }` |
| `headtrack-captcha:error` | `{ code, message }` |
| `headtrack-captcha:expire` | |
| `headtrack-captcha:fallback` | |

### Styling

The widget lives in a Shadow DOM, so your CSS doesn't break it. Its container is 380 px wide at most and full width below that. Use `theme: 'dark'` on dark pages.

## Gestures

Each challenge mixes categories when it can: for example a head movement, a facial expression, then a hand sign. Two opposite winks never follow each other.

| Id | Category | What the person does |
|---|---|---|
| `turn-left` | head | Turns the head to their left |
| `turn-right` | head | Turns the head to their right |
| `look-up` | head | Tilts the head up |
| `look-down` | head | Tilts the head down |
| `smile` | face | Gives a big smile |
| `open-mouth` | face | Opens the mouth wide |
| `raise-eyebrows` | face | Raises the eyebrows |
| `wink-left` | face | Closes the left eye only |
| `wink-right` | face | Closes the right eye only |
| `open-hand` | hands | Shows an open hand, fingers spread |
| `peace` | hands | Makes a V sign |
| `thumbs-up` | hands | Gives a thumbs up |
| `point` | hands | Raises the index finger only |

Rules:
- each gesture must be **held for 0.6 s**;
- a step only starts counting once the person is **not** already doing that gesture and has let go of the previous one, so a pose held from the start passes nothing;
- the face must stay in front of the camera, hand signs included;
- a step times out after 20 s. The person can then try again with a new challenge.

## Server reference

### `createChallenge(options)`

| Option | Default | |
|---|---|---|
| `secret` | required | At least 16 characters; use 32 random bytes |
| `steps` | `3` | 2 to 6 gestures |
| `gestures` | all | Categories and/or ids allowed. To honour the widget's `?gestures=` parameter, pass it through, as in [`api/captcha/challenge.js`](../api/captcha/challenge.js). |
| `ttlSeconds` | `300` | Time to complete and submit |

Returns `{ token, steps, expiresAt }`. Send it as JSON with `Cache-Control: no-store`.

### `verifyResponse(response, options)`

| Option | Default | |
|---|---|---|
| `secret` | required | The same secret |
| `nonces` | none | Store with `has(id)` and `add(id, expiresAt)`, so each challenge passes only once (strongly recommended) |
| `holdMs` | `600` | The hold time the widget used |
| `minReactionMs` | `150` | Fastest believable reaction to a new instruction |

Returns `{ success: true, challengeId, steps, durationMs }` or `{ success: false, reason }`. `reason` is one of:

| Reason | Meaning |
|---|---|
| `malformed` | Not an answer from the widget |
| `bad-signature` | The challenge wasn't issued with this secret, or was changed |
| `expired` | Too late (`ttlSeconds`) |
| `wrong-steps` | The gestures done are not the ones issued |
| `incomplete` | Not every gesture was done |
| `out-of-order` | Inconsistent timing between steps |
| `too-fast` | Faster than a human reaction, or the trace claims more time than really passed since the challenge was issued |
| `not-held` | A gesture wasn't held long enough |
| `too-slow` | One step took more than a minute |
| `no-motion` | A head or face gesture jumped from "not done" to "done" without the gradual change of a real face |
| `already-used` | This challenge already passed once (replay) |

### Single use

`createMemoryNonceStore()` keeps the used challenge ids in memory. That is enough for a single Node process. With several servers or serverless functions, use a shared store, for example with Redis:

```js
const nonces = {
  has: async (id) => (await redis.exists(`htc:${id}`)) === 1,
  add: async (id, expiresAt) => redis.set(`htc:${id}`, 1, { PXAT: expiresAt }),
};
```

## Product CAPTCHA (sponsored)

A second kind of challenge, for sites that want the CAPTCHA to pay for itself. The person slides a product card (picture, **name**, tagline) with their head, from its start point:

- **onto ✓ "I'm human"** (path A): held 0.7 s there, the check passes;
- **onto the brand** (path B): the product sheet opens (price, key points) with a link to the brand's site in a new tab. "Go back and verify" puts the card back at the start.

[Live demo](https://headtrackjs.vercel.app/showcase/captcha-produit.html) (made-up brands).

```html
<div class="headtrack-captcha" data-mode="product" data-challenge-url="/captcha/challenge"></div>
```

```js
import { createProductChallenge, readChallenge, verifyResponse } from './headtrack-captcha.js';

// 1. The challenge: your ad server picks the campaign. Its URL stays on the server.
app.get('/captcha/challenge', (req, res) => {
  const c = pickCampaign();  // { id, brand, title, tagline, image, price, details: [...], color, url }
  const { url, ...shown } = c;
  const ch = createProductChallenge({ secret, campaign: shown });
  res.set('Cache-Control', 'no-store').json({ ...ch, visitUrl: '/captcha/visit?token=' + encodeURIComponent(ch.token) });
});

// 2. Path B: count the click, then go to the advertiser's page (never to a URL sent by the browser).
app.get('/captcha/visit', (req, res) => {
  const ch = readChallenge(req.query.token, secret);
  if (!ch || ch.kind !== 'product') return res.sendStatus(404);
  res.redirect(campaigns[ch.campaign].url);
});

// 3. Path A: verifyResponse() handles both kinds.
const result = await verifyResponse(req.body['headtrack-captcha-response'], { secret, nonces });
// → { success: true, kind: 'product', campaign: 'nomade', visited: true, durationMs: 3120 }
```

What the server checks: the signature and expiry, that the path starts at the start point, ends **held on the ✓ target the server placed** (its side and height are random), moves no faster than a head (no jumps), speeds up and slows down and is not a perfectly straight line (`robotic`), and that the challenge is used once. Extra failure reasons: `bad-start`, `wrong-target`, `visit-target`, `jump`, `robotic`, `wrong-kind`.

Widget options: `mode: 'product'`, `campaign` (ask for a given campaign id), `product` (client-only mode for tests), and the callbacks `onImpression`, `onVisit` (product sheet opened) and `onVisitClick` (link to the site clicked), also sent as the events `headtrack-captcha:impression`, `:visit` and `:visit-click`.

Advertisers only need counts (impressions, verified passes, sheets opened, clicks): no image or personal data is involved. Label the card as an advertisement (the widget shows "Sponsored") and keep the "No camera?" alternative.

## Security

**What it protects against:**
- simple bots and form-filling scripts, which can't run a camera and MediaPipe and produce a plausible trace;
- choosing easy gestures, changing the challenge, or reusing an old one: it is signed, expires, and passes once;
- replaying a recorded answer: single use;
- naive fakes that jump straight to "gesture done": reaction times, hold times and the gradual change of each expression are checked.

**What it does not guarantee:**
- Detection runs in the visitor's browser, so a determined attacker who rewrites the widget can send a made-up trace that passes the checks, and can automate that. The checks raise the cost; they don't make it impossible. The same is true of every CAPTCHA that runs on the client.
- It does not detect deepfakes or a video played in front of the camera.

**Recommendations:**
- always call `verifyResponse` on the server, with a `nonces` store;
- rate-limit challenge creation and form submissions per IP address or account;
- for sensitive actions (payments, account recovery), combine it with your other signals: email check, risk scoring, or a classic CAPTCHA;
- keep the secret in an environment variable and rotate it if it leaks (challenges in progress then fail, which is harmless);
- serve the page over HTTPS: browsers only open the camera on secure pages.

## Privacy

- The video is processed in the browser tab by MediaPipe and is never sent or stored. The camera turns off as soon as the check ends.
- The server receives only the gesture ids, their timing in milliseconds and a few detection scores between 0 and 1 for each gesture: no image, no face landmarks, no biometric template.
- Tell your visitors the camera is used for the check, for example in your privacy policy. You can link to the demo's [privacy policy](https://headtrackdisability.vercel.app/demo/privacy.html) as an example.

## Accessibility

A CAPTCHA must never be the only way in. WCAG 1.1.1 asks for an alternative form of CAPTCHA for different abilities.
- **Always offer another method**: set `data-fallback-url` (a check by email or SMS, or a classic CAPTCHA), or handle `onFallback`. The "No camera?" link is always shown, and the fallback message is also shown automatically when the camera is refused or missing.
- **Choose gestures for your audience**: for example `data-gestures="face"` for people who can't lift their hands, or `head,hands` for people who can't control facial expressions.
- The widget works with the keyboard (Tab, Enter), announces each instruction to screen readers through an ARIA live region, and keeps instructions short.

## Testing without a camera

Set `data-tracker="mouse"` (or `tracker: 'mouse'`). The mouse is the head: move it away from the centre of the window to turn, raise or lower the head. Hold these keys:

| Key | Gesture |
|---|---|
| `S` | smile |
| `O` | open mouth |
| `E` | raised eyebrows |
| `W` / `R` | left / right eye closed |
| `5` | open hand |
| `V` (or `2`) | V sign |
| `T` | thumbs up |
| `1` | index finger |
| `0` | no face |

This repository has an end-to-end test that solves real server challenges this way, then checks a replay is refused:

```bash
npm start
```

```bash
node test/e2e/captcha.e2e.mjs
```

The server checks themselves are covered by the unit tests (`npm test`).

## Self-hosting the models and CSP

By default, the widget loads MediaPipe from jsDelivr and the models from Google's storage. To host them yourself, for offline use or a strict Content Security Policy, pass `assets`:

```js
HeadTrackCaptcha.render('#captcha', {
  challengeUrl: '/captcha/challenge',
  assets: {
    visionBundleUrl: '/vendor/mediapipe/vision_bundle.mjs',
    wasmBaseUrl: '/vendor/mediapipe/wasm',
    faceModelUrl: '/vendor/models/face_landmarker.task',
    handModelUrl: '/vendor/models/hand_landmarker.task',
  },
});
```

The files come from the npm package `@mediapipe/tasks-vision` (version 0.10.21) and from https://storage.googleapis.com/mediapipe-models/. Otherwise, your CSP must allow `cdn.jsdelivr.net` and `storage.googleapis.com` in `script-src` and `connect-src`, plus `'wasm-unsafe-eval'`.
