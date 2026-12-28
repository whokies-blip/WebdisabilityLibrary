// Pieces shared by the site (at build time) and the client space (in the browser).
import { face } from './faces.js';
export { face };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** French typography on the text of an HTML string: no line break before : ; ? ! » %, real apostrophes. Code is left alone. */
export const typo = (html) => html.split(/(<(pre|code|script|style)\b[\s\S]*?<\/\2>|<[^>]+>)/).map((x, i) => (i % 3 === 0 ? x.replace(/ ([:;?!»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\p{L})(?:'|&#39;)(?=\p{L})/gu, '$1’') : i % 3 === 1 ? x : '')).join('');
export const num = (x, d = 0) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const eur = (x) => Number(x).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
export const pct = (x) => (x == null ? '–' : num(x * 100) + ' %');
export const secs = (s) => (!s ? '0 s' : s < 60 ? num(s, s < 10 ? 1 : 0) + ' s' : s < 3600 ? `${Math.floor(s / 60)} min${Math.round(s % 60) ? ' ' + String(Math.floor(s % 60)).padStart(2, '0') : ''}` : `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, '0')}`);
export const clock = (iso) => iso.slice(11, 16).replace(':', ' h ');
export const plural = (n, a, b = a + 's') => `${num(n)} ${n > 1 ? b : a}`;
export const MOODS = { happy: ['😊', 'Content', 'good'], curious: ['😮', 'Curieux', 'good'], interested: ['👀', 'Intéressé', 'good'], info: ['🧐', 'Cherche une info', 'ask'], bored: ['😑', 'Pas intéressé', 'bad'], disgust: ['🤢', 'Dégoûté', 'bad'] };
export const AISLE = { drink: '🥤', food: '🍪', beauty: '🧴', fresh: '🍎', tech: '🎧', home: '🕯️' };
export const PICS = { prd_eau: '🍋', prd_jus: '🍊', prd_the: '🍑', prd_cafe: '🫘', prd_biscuit: '🍪', prd_tablette: '🍫', prd_cereales: '🥣', prd_pate: '🌰', prd_creme: '💧', prd_shampooing: '🧴', prd_douche: '🚿', prd_dentifrice: '🪥', prd_pommes: '🍎', prd_yaourt: '🥛', prd_salade: '🥗', prd_ecouteurs: '🎧', prd_batterie: '🔋', prd_enceinte: '🔊', prd_bougie: '🕯️', prd_mug: '☕', prd_lessive: '🧺' };
export const PROFILES = { passing: 'De passage', explores: 'Explore', decided: 'Décidé', compares: 'Compare', browses: 'Flâne' };
/** Attention from 0 to 4: the colour of the light rail under the products. */
export const heat = (v, max) => (v <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((v / max) * 4))));
export const chip = (r) => (r ? `<span class="chip ${MOODS[r.type][2]}">${MOODS[r.type][0]} ${MOODS[r.type][1]}</span>` : '');
export const who = (v) => (v.member ? v.member.name : `Visite ${+v.id.slice(-3)}`);
export const portrait = (m, cls = 'face') => (m ? face(m.avatar, cls) : `<svg class="${cls}" viewBox="0 0 100 100" role="img" aria-label="Visite anonyme"><circle cx="50" cy="50" r="50" fill="#e3e3e8"/><circle cx="50" cy="41" r="16" fill="#a9a9b2"/><path d="M20 88Q24 62 50 62Q76 62 80 88A50 50 0 0 1 20 88Z" fill="#a9a9b2"/></svg>`);
const ms = (iso) => Date.parse(iso);
/** The visit on one time axis: aisles, then what was looked at, then the reaction. */
export function band(v) {
  const A = ms(v.started_at), Z = ms(v.ended_at), at = (t) => ((ms(t) - A) / (Z - A)) * 100, GAP = 6.9, X = v.looks.map((l) => at(l.at));
  for (let i = 0; i < X.length; i++) X[i] = Math.max(X[i], i ? X[i - 1] + GAP : 3.2); for (let i = X.length - 1; i >= 0; i--) X[i] = Math.min(X[i], i === X.length - 1 ? 96.8 : X[i + 1] - GAP);
  const top = Math.max(...v.looks.map((l) => l.seconds), 6);
  return `<div class="bandw" tabindex="0" role="img" aria-label="Trame de la visite : ${esc(v.aisles.map((a) => a.name).join(', '))}"><div class="band"><div class="b-a">${v.aisles.map((a) => { const w = at(a.left_at) - at(a.entered_at); return `<span class="${a.stopped ? '' : 'pass'}" style="left:${at(a.entered_at).toFixed(2)}%;width:${w.toFixed(2)}%" title="${esc(a.name)}">${w > 5 ? AISLE[a.id] : ''}${w > a.name.length * 1.15 + 4 ? ' ' + esc(a.name) : ''}</span>`; }).join('')}${v.order ? `<span class="pay" style="left:${Math.min(96, at(v.order.paid_at)).toFixed(2)}%" title="Passage en caisse">💳</span>` : ''}</div>
<div class="b-l">${v.looks.map((l, i) => `<span class="${l.bought ? 'got' : ''}" style="left:${X[i].toFixed(2)}%" title="${esc(l.product)}, ${secs(l.seconds)}"><i>${PICS[l.product_id]}</i><b class="h${heat(l.seconds, top)}"></b><u>${l.reaction ? MOODS[l.reaction.type][0] : ''}</u></span>`).join('')}</div>
<div class="b-t"><span>${clock(v.started_at)}</span><span>${clock(new Date((A + Z) / 2 + 36e5 * +v.started_at.slice(-5, -3)).toISOString())}</span><span>${clock(v.ended_at)}</span></div></div></div>`;
}
/** The same visit, step by step. */
export function steps(v) {
  const S = [`<li><time>${clock(v.started_at)}</time><i>→</i><div><b>Entrée</b></div></li>`]; let done = new Set();
  v.aisles.forEach((a, k) => { const L = v.looks.filter((l, i) => { const ok = !done.has(i) && l.aisle_id === a.id && l.at >= a.entered_at && l.at <= a.left_at; if (ok) done.add(i); return ok; }); S.push(`<li class="${L.length ? '' : 'pass'}"><time>${clock(a.entered_at)}</time><i>${AISLE[a.id]}</i><div><b>${esc(a.name)}</b> <small>${L.length ? secs((ms(a.left_at) - ms(a.entered_at)) / 1000) : 'traversé sans s\'arrêter'}</small>${L.map((l) => `<div class="look"><span>${PICS[l.product_id]}</span><span>${esc(l.product)}<small>regardé ${secs(l.seconds)}</small></span><span>${chip(l.reaction)}${l.bought ? '<span class="chip buy">Acheté</span>' : l.picked_up ? '<span class="chip">Reposé</span>' : ''}</span></div>`).join('')}</div></li>`); });
  if (v.order) S.push(`<li><time>${clock(v.order.paid_at)}</time><i>💳</i><div><b>Passage en caisse</b> <small>${eur(v.order.total)}</small><p>${esc(v.order.items.map((i) => i.product).join(', '))}</p></div></li>`);
  S.push(`<li><time>${clock(v.ended_at)}</time><i>←</i><div><b>Sortie</b>${v.order ? '' : ' <small>sans rien acheter</small>'}</div></li>`); return `<ol class="steps">${S.join('')}</ol>`;
}
/** The shelf: one place per product, always the same, with its light rail. */
export function shelf(products, metric = 'attention_s', cell = null, tag = 'button') {
  const F = { attention_s: secs, pick_ups: num, buyers: num }, max = Math.max(1, ...products.map((p) => p[metric] || 0)), G = new Map(); for (const p of [...products].sort((a, b) => Object.keys(PICS).indexOf(a.product_id) - Object.keys(PICS).indexOf(b.product_id))) { if (!G.has(p.aisle_id)) G.set(p.aisle_id, []); G.get(p.aisle_id).push(p); }
  return `<div class="shelf">${[...G].map(([a, L]) => `<section><h3>${AISLE[a]} ${esc(L[0].aisle)}</h3><div class="row">${L.map((p) => `<${tag} class="spot" ${tag === 'button' ? `type="button" data-p="${p.product_id}" aria-pressed="${cell === p.product_id}"` : ''}><i>${PICS[p.product_id]}</i><span>${esc(p.product)}</span><b>${F[metric](p[metric])}</b><em class="h${heat(p[metric], max)}"></em></${tag}>`).join('')}</div></section>`).join('')}</div>`;
}
