// The home page: the shelf of games drives the big screen. Left alone, it shows one trailer after the other, like a console in a shop window.
import { drawGlove, MOVES } from '/glove.js';
const $ = (id) => document.getElementById(id), hero = $('hero'), tv = $('tv'), tiles = [...$('shelf').querySelectorAll('a')], still = matchMedia('(prefers-reduced-motion: reduce)').matches, thrifty = navigator.connection?.saveData === true;
let at = 0, held = false, paused = still || thrifty, move = MOVES.count, since = 0, film = null;

// ---- The big screen
function show(i) {
  at = (i + tiles.length) % tiles.length; const a = tiles[at], d = a.dataset; tiles.forEach((x, k) => x.classList.toggle('on', k === at)); hero.style.setProperty('--tint', d.tint);
  $('start').href = a.href; $('start').setAttribute('aria-label', `${$('start').textContent.trim()} : ${d.name}`); $('now').firstElementChild.textContent = d.name; $('now').lastElementChild.textContent = d.act; move = MOVES[d.move]; since = performance.now();
  const old = [...tv.children], img = new Image(); img.src = `/clips/${d.clip}.jpg`; img.alt = ''; film = null; tv.append(img); const drop = () => old.forEach((x) => x.remove()); img.decode().then(drop, drop); if (!paused) play(d.clip);
}
function play(id) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = `/clips/${id}.mp4`; film = v; v.onended = () => { if (film !== v || paused) return; if (held) { v.currentTime = 0; v.play().catch(() => {}); } else show(at + 1); };
  v.oncanplay = () => { v.oncanplay = null; if (film !== v) return; tv.append(v); v.play().catch(() => {}); }; v.load();
}
const face = () => { $('pause').setAttribute('aria-pressed', paused); hero.classList.toggle('still', paused); };
$('pause').onclick = () => { paused = !paused; face(); if (paused) film?.pause(); else if (film) film.play().catch(() => {}); else play(tiles[at].dataset.clip); };
tiles.forEach((a, i) => { a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; held = true; if (i !== at) show(i); }); a.addEventListener('focus', () => { if (!a.matches(':focus-visible')) return; held = true; if (i !== at) show(i); }); });
$('shelf').addEventListener('pointerleave', () => { held = false; }); $('shelf').addEventListener('focusout', () => { held = false; });
$('shelf').addEventListener('keydown', (e) => { const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!go) return; e.preventDefault(); tiles[(tiles.indexOf(document.activeElement) + go + tiles.length) % tiles.length].focus(); });
new IntersectionObserver(([e]) => { if (!film || paused) return; if (e.isIntersecting) film.play().catch(() => {}); else film.pause(); }).observe(hero); face(); show(0);

// ---- The boxes play their own trailer under the mouse
if (!still && !thrifty) for (const box of document.querySelectorAll('.box')) {
  let v = null; const off = () => { v?.remove(); v = null; };
  box.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || v) return; v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.src = `/clips/${box.dataset.clip}.mp4`; const me = v; v.oncanplay = () => { if (v === me && !me.isConnected) { box.querySelector('.art').append(me); me.play().catch(() => {}); } }; v.load(); }); box.addEventListener('pointerleave', off);
}

// ---- The gloves. The webcam's eye follows the one in front of the big screen.
const pads = [...document.querySelectorAll('.pad canvas')].map((el) => ({ el, move: MOVES[el.dataset.move], color: el.dataset.color, on: false })), big = { el: $('glove'), on: true }, eye = $('cam').firstElementChild;
const seen = new IntersectionObserver((es) => es.forEach((e) => { const p = [...pads, big].find((x) => x.el === e.target); p.on = e.isIntersecting; })); [...pads, big].forEach((p) => seen.observe(p.el));
function paint(p, pose, reach, size, cuff) { const c = p.el.getContext('2d'), W = p.el.width, H = p.el.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); const x = W / 2 + (pose.x || 0) * W * reach, y = H * 0.6 + (pose.y || 0) * H * reach; drawGlove(c, { ...pose, x, y }, W * size, { cuff }); }
function frame(ms) {
  if (big.on) { const pose = move(still ? 1 : Math.max(0, ms - since) / 1000); paint(big, pose, 0.13, 0.36, '#4ade80'); eye.style.transform = `translate(${((pose.x || 0) * 0.5 + 0.7) * 26}%, ${((pose.y || 0) * 0.3 + 0.75) * 26}%)`; }
  for (const p of pads) if (p.on) paint(p, p.move(still ? 1 : ms / 1000), 0.12, 0.36, p.color); if (!still) requestAnimationFrame(frame);
}
for (const p of pads) paint(p, p.move(1), 0.12, 0.36, p.color); requestAnimationFrame(frame); // drawn once at least, even when nothing may move
