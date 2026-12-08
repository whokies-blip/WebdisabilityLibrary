export const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.root {
  --ga-accent: #ffd400; --ga-accent-ink: #111; --ga-bg: rgba(16,18,24,.94); --ga-fg: #fff;
  --ga-ok: #2ecc71; --ga-warn: #ff9f1a; --ga-bad: #ff4d4d; --ga-btn: 72px;
  position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
  font: 16px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: var(--ga-fg);
}
.cursor {
  position: fixed; left: 0; top: 0; width: 28px; height: 28px; margin: -14px 0 0 -14px;
  border-radius: 50%; border: 3px solid var(--ga-accent); background: rgba(255,212,0,.18);
  box-shadow: 0 0 0 2px rgba(0,0,0,.55); will-change: transform; display: none;
}
.cursor.on { display: block; }
.cursor.paused { border-color: #9aa; background: rgba(150,170,170,.15); }
.ring { position: fixed; left: 0; top: 0; width: 64px; height: 64px; margin: -32px 0 0 -32px; display: none; will-change: transform; }
.ring.on { display: block; }
.ring circle { fill: none; stroke-width: 7; }
.ring .track { stroke: rgba(0,0,0,.45); }
.ring.wink .bar { stroke: #4da3ff; }
.ring.wink-right .bar { stroke: #c77dff; }
.ring .bar { stroke: var(--ga-accent); stroke-linecap: round; transform: rotate(-90deg); transform-origin: 50% 50%; }
.hl {
  position: fixed; left: 0; top: 0; display: none; border: 4px solid var(--ga-accent); border-radius: 10px;
  box-shadow: 0 0 0 3px rgba(0,0,0,.6), 0 0 18px rgba(255,212,0,.6); transition: all .08s linear;
}
.hl.on { display: block; }
.hl.fire { background: rgba(255,212,0,.35); }
.toast {
  position: fixed; left: 50%; top: 16px; transform: translateX(-50%); padding: 12px 20px; border-radius: 12px;
  background: var(--ga-bg); font-size: 20px; font-weight: 600; display: none; max-width: 90vw; text-align: center;
  border: 2px solid var(--ga-accent);
}
.toast.on { display: block; }
.toolbar {
  position: fixed; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px;
  padding: 10px; background: var(--ga-bg); border-radius: 18px; pointer-events: auto; box-shadow: 0 6px 24px rgba(0,0,0,.4);
}
.toolbar.right { right: 8px; } .toolbar.left { left: 8px; }
.tb {
  width: var(--ga-btn); height: var(--ga-btn); border-radius: 14px; border: 2px solid #3a3f4b; background: #252a35;
  color: #fff; font: inherit; font-size: 12px; font-weight: 600; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 2px; cursor: pointer; padding: 0;
}
.tb .ic { font-size: 28px; line-height: 1; }
.tb:hover, .tb.gaze { border-color: var(--ga-accent); }
.tb.active { background: var(--ga-accent); color: var(--ga-accent-ink); }
.launcher {
  position: fixed; left: 16px; bottom: 16px; pointer-events: auto; padding: 12px 18px; border-radius: 999px;
  border: 2px solid var(--ga-accent); background: var(--ga-bg); color: #fff; font: inherit; font-weight: 700;
  font-size: 16px; cursor: pointer; display: flex; gap: 8px; align-items: center; box-shadow: 0 4px 16px rgba(0,0,0,.35);
}
.launcher:focus-visible, .tb:focus-visible, .btn:focus-visible, .key:focus-visible { outline: 4px solid #4da3ff; outline-offset: 2px; }

/* Gaze keyboard */
.kbd {
  position: fixed; left: 0; right: 0; bottom: 0; height: 44vh; min-height: 280px; background: var(--ga-bg);
  pointer-events: auto; display: none; flex-direction: column; padding: 10px; gap: 8px; border-top: 3px solid var(--ga-accent);
}
.kbd.on { display: flex; }
.kbd .preview {
  background: #fff; color: #111; border-radius: 10px; padding: 8px 14px; font-size: 24px; min-height: 48px;
  white-space: pre-wrap; overflow: hidden; text-overflow: ellipsis; word-break: break-all;
}
.kbd .preview.hint { color: #777; }
.kbd.url { height: 52vh; min-height: 330px; }
.kbd .url-row { flex: 0 0 13%; }
.kbd .sites-row { display: none; flex: 0 0 15%; }
.kbd.addr { height: 64vh; min-height: 400px; }
.kbd.addr .sites-row { display: flex; }
.key.site { display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 2px; font-size: 17px; background: #1f3bb3; border-color: #4d6bff; }
.key.site .ic { font-size: 24px; line-height: 1; }
.url-input { position: fixed; top: 0; left: 0; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.kbd .preview .caret { display: inline-block; width: 3px; height: 1em; background: #111; vertical-align: -3px; animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.kbd .rows { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.kbd .row { flex: 1; display: flex; gap: 6px; }
.key {
  flex: 1; border-radius: 10px; border: 2px solid #3a3f4b; background: #2b3140; color: #fff; font: inherit;
  font-size: clamp(16px, 2.6vw, 30px); font-weight: 600; cursor: pointer; padding: 0; min-width: 0;
}
.key.wide { flex: 2.2; } .key.xwide { flex: 5; }
.key.gaze, .key:hover { border-color: var(--ga-accent); }
.key.fn { background: #3a4152; font-size: clamp(13px, 1.6vw, 20px); }
.key.on { background: var(--ga-accent); color: var(--ga-accent-ink); }

/* Option picker for <select> */
.picker {
  position: fixed; inset: 0; background: rgba(0,0,0,.7); pointer-events: auto; display: none;
  align-items: center; justify-content: center; padding: 24px;
}
.picker.on { display: flex; }
.picker .panel { background: var(--ga-bg); border-radius: 18px; padding: 20px; max-width: 900px; width: 100%; max-height: 90vh; overflow: auto; }
.picker h2 { margin: 0 0 14px; font-size: 24px; }
.picker .opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; }

.btn {
  min-height: 72px; padding: 12px 18px; border-radius: 14px; border: 2px solid #3a3f4b; background: #2b3140;
  color: #fff; font: inherit; font-size: 20px; font-weight: 600; cursor: pointer; text-align: center;
}
.btn.primary { background: var(--ga-accent); color: var(--ga-accent-ink); border-color: var(--ga-accent); }
.btn.gaze, .btn:hover { border-color: var(--ga-accent); box-shadow: 0 0 0 3px rgba(255,212,0,.4); }
.btn small { display: block; font-size: 14px; font-weight: 400; opacity: .85; margin-top: 4px; }

/* Calibration */
.cal { position: fixed; inset: 0; background: #0d0f14; pointer-events: auto; display: none; cursor: default; }
.cal.on { display: block; }
.cal.follow { cursor: none; }
.cal .intro {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 18px; padding: 24px; text-align: center;
}
.cal h1 { font-size: clamp(24px, 3.4vw, 40px); margin: 0; }
.cal p { margin: 0; max-width: 760px; font-size: 19px; opacity: .92; }
.cal .preview { position: relative; width: 280px; aspect-ratio: 4/3; border-radius: 14px; overflow: hidden; background: #000; border: 3px solid #333; }
.cal .preview.ok { border-color: var(--ga-ok); } .cal .preview.bad { border-color: var(--ga-bad); }
.cal .preview video, .cal .preview canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); }
.cal .facestatus { font-weight: 700; }
.cal .modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; width: min(980px, 100%); }
.cal .countdown { font-size: 18px; color: var(--ga-accent); min-height: 1.4em; }
.cal .row2 { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
.cal .hint {
  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-size: 20px; opacity: .8;
  text-align: center; max-width: 70vw; pointer-events: none;
}
.cal .hint.top { top: 24px; transform: translateX(-50%); }
.dot { position: absolute; left: 0; top: 0; width: 56px; height: 56px; margin: -28px 0 0 -28px; transition: transform .55s cubic-bezier(.4,.1,.2,1); }
.dot .outer { position: absolute; inset: 0; border-radius: 50%; background: var(--ga-accent); transition: transform .9s ease-in; }
.dot.collect .outer { transform: scale(.38); }
.dot .inner { position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: #000; }
.dot.done .outer { background: var(--ga-ok); }
.dot.clickable { cursor: pointer; }
.follow-ring { position: absolute; left: 0; top: 0; width: 70px; height: 70px; margin: -35px 0 0 -35px; border-radius: 50%; border: 6px solid var(--ga-accent); pointer-events: none; }
.follow-ring::after { content: ''; position: absolute; left: 50%; top: 50%; width: 10px; height: 10px; margin: -5px; border-radius: 50%; background: var(--ga-accent); }
.follow-ring.rec { border-color: var(--ga-bad); }
.grid-cells { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(3, 1fr); pointer-events: none; }
.grid-cells div { border: 1px dashed rgba(255,255,255,.07); }
.grid-cells div.filled { background: rgba(46,204,113,.12); }
.cal .bar-wrap { position: absolute; left: 50%; bottom: 24px; transform: translateX(-50%); display: flex; gap: 12px; align-items: center; }
.cal .result { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 24px; text-align: center; }
.cal .result .q { font-size: 22px; font-weight: 700; }
.cal .result .q.good { color: var(--ga-ok); } .cal .result .q.fair { color: var(--ga-warn); } .cal .result .q.poor { color: var(--ga-bad); }
.err-dot { position: absolute; width: 12px; height: 12px; margin: -6px; border-radius: 50%; background: var(--ga-bad); }
.err-line { position: absolute; height: 2px; background: rgba(255,77,77,.7); transform-origin: 0 50%; }
.tgt-dot { position: absolute; width: 16px; height: 16px; margin: -8px; border-radius: 50%; border: 3px solid var(--ga-ok); }
.center-mark { position: fixed; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%;
  border: 8px solid var(--ga-accent); box-shadow: 0 0 0 4px rgba(0,0,0,.6); display: none; z-index: 19; }
.center-mark::after { content: ''; position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px; border-radius: 50%; background: var(--ga-accent); }
.center-mark.on { display: block; }
/* Feedback layers always above the library's own panels. */
.hl { z-index: 20; } .cursor, .ring { z-index: 21; } .toast { z-index: 22; }
/* While the keyboard is open it owns the bottom of the screen. */
.root.kbd-open .toolbar, .root.kbd-open .launcher { display: none !important; }
/* Phones: a smaller toolbar and launcher so the page stays usable. */
@media (max-width: 600px) {
  .root { --ga-btn: 56px; }
  .toolbar { gap: 6px; padding: 6px; border-radius: 14px; }
  .tb { font-size: 10px; border-radius: 10px; }
  .tb .ic { font-size: 20px; }
  .launcher { font-size: 14px; padding: 10px 14px; left: 10px; bottom: 10px; }
  .toast { font-size: 16px; }
  .kbd { height: 50vh; padding: 6px; gap: 5px; }
  .kbd .rows, .kbd .row { gap: 4px; }
  .key.site { font-size: 11px; } .key.site .ic { font-size: 18px; }
}
.cam { position: fixed; width: 184px; aspect-ratio: 4 / 3; border-radius: 14px; overflow: hidden; pointer-events: auto; touch-action: none;
  cursor: grab; background: #000; border: 3px solid #555; box-shadow: 0 6px 22px rgba(0,0,0,.45); transition: border-color .2s; }
.cam.bottom-left { left: 16px; bottom: 16px; } .cam.bottom-right { right: 16px; bottom: 16px; }
.cam.top-left { left: 16px; top: 72px; } .cam.top-right { right: 16px; top: 72px; }
.cam.found { border-color: #2ecc71; } .cam.lost { border-color: #ff5b5b; } .cam.hidden { display: none; }
.cam video, .cam canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.cam video { object-fit: cover; transform: scaleX(-1); }
.cam-tag { position: absolute; left: 6px; bottom: 6px; padding: 2px 8px; border-radius: 99px; background: rgba(0,0,0,.65); color: #fff; font-size: 12px; font-weight: 700; }
.cam-tag:empty { display: none; }
.cam-fold { position: absolute; top: 5px; right: 5px; width: 28px; height: 28px; border-radius: 8px; border: 0; background: rgba(0,0,0,.6); color: #fff; font: 700 16px/1 system-ui, sans-serif; cursor: pointer; }
.cam.folded { width: 44px; height: 44px; aspect-ratio: auto; border-radius: 12px; }
.cam.folded video, .cam.folded canvas, .cam.folded .cam-tag { display: none; }
.cam.folded .cam-fold { inset: 5px; width: auto; height: auto; background: none; font-size: 20px; }
@media (max-width: 600px) { .cam:not(.folded) { width: 120px; } }
@media (prefers-reduced-motion: reduce) { .hl, .dot, .dot .outer { transition: none; } .kbd .preview .caret { animation: none; } }
`;
