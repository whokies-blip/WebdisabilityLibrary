// "Move back a little": said during a run, in every game, when the hand fills the webcam's picture. No hand is ever refused for it.
/** How much of the picture the palm takes: wrist to middle knuckle, against the shorter side of the picture. */
export const nearness = (h) => h.size / Math.min(1, h.aspect || 1);
/** true after the hand has stayed too close for 0.8 s, false again as soon as it is clearly back. */
export function createDistance({ near = 0.36, fine = 0.31, wait = 800 } = {}) { let since = 0, on = false; return (h, now) => { const n = h ? nearness(h) : 0; if (n > near) since ||= now; else if (n < fine) { since = 0; on = false; } else if (!on) since = 0; if (since && now - since >= wait) on = true; return on; }; }
export function watchDistance(ga, root, text) {
  const el = Object.assign(document.createElement('p'), { className: 'near', hidden: true, textContent: text }), step = createDistance(); el.setAttribute('role', 'status'); root.append(el); let seen = 0;
  const show = (on) => { if (el.hidden === on) el.hidden = !on; }; ga.on('hand', (e) => { const h = e.hands?.[0]; if (h) seen = performance.now(); if (h) show(step(h, seen)); }); setInterval(() => { if (!el.hidden && performance.now() - seen > 900) show(step(null, 0)); }, 400);
}
