// A brand in a game: boards in the scenery, and a line in the menu and at the end of a run. Always marked as advertising, always served by this site:
// no script, no picture and no tracker from anywhere else. The brand never receives anything about a player, and nothing is ever shown in the middle of a move.
import { CAMPAIGNS, active } from './sponsors-list.js';
const TRY = 'haut-la-main-essai', fr = document.documentElement.lang === 'fr', t = (a, b) => (fr ? a : b), game = document.documentElement.dataset.game, params = new URLSearchParams(location.search);
/** A brand trying its own logo: kept in its browser only, for a day. */
const trial = () => { if (!params.has('essai')) return null; try { const v = JSON.parse(localStorage.getItem(TRY)); return v && Date.now() - v.at < 864e5 && typeof v.name === 'string' && (!v.logo || /^data:image\/(png|webp);base64,/.test(v.logo)) ? { id: '', name: v.name.slice(0, 40), color: /^#[\da-f]{6}$/i.test(v.color) ? v.color : '#e5383b', logo: v.logo || '', link: '', line: ['', ''], trial: true } : null; } catch { return null; } };
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/-/g, '');
export const campaign = trial() || active(CAMPAIGNS, game, day);
const light = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255 > 0.6; };

/** The picture of a board: the colour of the brand, its logo (or its name), and the word that says what this is. */
export function paint(g, w, h, c, img) {
  const ink = light(c.color) ? '#14101f' : '#ffffff', small = Math.max(11, Math.min(w, h) * 0.13), pad = Math.min(w, h) * 0.12; g.clearRect(0, 0, w, h); g.fillStyle = c.color; g.fillRect(0, 0, w, h); const bw = w - pad * 2, bh = h - pad * 2 - small * 1.1;
  if (img?.width) { const k = Math.min(bw / img.width, bh / img.height), iw = img.width * k, ih = img.height * k; g.drawImage(img, (w - iw) / 2, pad + (bh - ih) / 2, iw, ih); } else { // the name alone: on one line, or one word per line when that makes it larger
    const fit = (l) => { g.font = '800 100px Unbounded, system-ui'; return Math.min((bh / (l.length * 1.14)) * 0.9, (100 * bw) / Math.max(1, ...l.map((x) => g.measureText(x).width))); }, words = c.name.split(/\s+/).filter(Boolean), one = [c.name], l = words.length > 1 && words.length < 5 && fit(words) > fit(one) ? words : one, s = fit(l); g.font = `800 ${s}px Unbounded, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; l.forEach((x, i) => g.fillText(x, w / 2, pad + bh / 2 + (i - (l.length - 1) / 2) * s * 1.14));
  }
  g.globalAlpha = 0.72; g.font = `600 ${small}px Figtree, system-ui`; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = ink; g.fillText(t('Publicité', 'Advertisement'), w - pad * 0.7, h - pad * 0.62); g.globalAlpha = 1;
}
let logo = null; const waiting = new Set(), again = () => { for (const f of waiting) f(); }; if (campaign?.logo) { const i = new Image(); i.onload = () => { logo = i; again(); }; i.src = campaign.logo; } if (campaign) document.fonts?.load?.('800 40px Unbounded').then(again).catch(() => {});
/** A canvas that repaints itself once the logo and the letters are there. */
export function art(w, h, then = () => {}) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), f = () => { paint(c.getContext('2d'), w, h, campaign, logo); then(); }; f(); waiting.add(f); return c; }
/** A board for the scenery of a game, w by h, its foot at y = 0; null when nobody presents the game. */
export function board(THREE, w, h, { frame = '#1d1a2b', foot = 0, basic = true } = {}) {
  if (!campaign) return null; const k = Math.min(160, 1400 / Math.max(w, h)), g = new THREE.Group(); let map = null; map = new THREE.CanvasTexture(art(Math.round(w * k), Math.round(h * k), () => { if (map) map.needsUpdate = true; })); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), basic ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshLambertMaterial({ map })), m = new THREE.MeshLambertMaterial({ color: frame }), b = Math.min(w, h) * 0.05 + 0.03, back = new THREE.Mesh(new THREE.BoxGeometry(w + b * 2, h + b * 2, 0.12), m); face.position.set(0, h / 2 + b + foot, 0.07); back.position.set(0, h / 2 + b + foot, 0); back.castShadow = true; g.add(back, face);
  if (foot) for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, foot + 0.1, 0.16), m); p.position.set(s * w * 0.36, foot / 2, 0); g.add(p); } return g;
}

// ---- Around the game: the line in the menu, and the numbers for the report
const tell = (kind) => { if (campaign && !campaign.trial) try { navigator.sendBeacon('/api/pub', new Blob([JSON.stringify({ c: campaign.id, game, kind })], { type: 'application/json' })); } catch { /* not counted */ } };
/** A run has been played with the brand in sight. Only that is counted: no name, no address, no score. */
export const played = () => tell('partie');
export function mount(panel) {
  if (!campaign || !panel) return; const a = document.createElement(campaign.link ? 'a' : 'div'); a.className = 'spon'; if (campaign.link) { a.href = campaign.link; a.target = '_blank'; a.rel = 'sponsored noopener'; a.addEventListener('click', () => tell('clic')); }
  const s = document.createElement('span'), m = document.createElement('small'), b = document.createElement('b'), e = document.createElement('em'); m.textContent = t('Publicité', 'Advertisement'); b.textContent = t(`Présenté par ${campaign.name}`, `Presented by ${campaign.name}`); e.textContent = campaign.line?.[fr ? 0 : 1] || ''; s.append(m, b, e); const c = art(360, 240); c.setAttribute('aria-hidden', 'true'); a.append(c, s); panel.append(a);
  if (!campaign.trial) return; document.body.classList.add('essai'); const bar = document.createElement('div'); bar.className = 'essai-bar'; bar.innerHTML = `<p><b></b><span>${t('Aperçu : le jeu joue tout seul. Vous seul voyez ce logo.', 'Preview: the game plays by itself. Only you can see this logo.')}</span></p><button type="button">${t('Jouer', 'Play')}</button><a href="${t('/partenaires#essai', '/en/partners#essai')}">${t('Changer de jeu', 'Another game')}</a>`; bar.querySelector('b').textContent = campaign.name; bar.querySelector('button').onclick = () => { document.body.classList.remove('essai'); bar.remove(); document.getElementById('play')?.click(); }; document.getElementById('game').append(bar);
}
