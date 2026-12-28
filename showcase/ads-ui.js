/* Pieces shared by the store aisle demo (rayon.html) and the store dashboard (adsmedia.html). */
window.AdsUI = (function () {
  const { t, lang } = window.SC;
  const sec = (ms) => (ms >= 60000 ? `${Math.floor(ms / 60000)} min ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}` : (ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const eur = (n) => n.toLocaleString(lang, { style: 'currency', currency: 'EUR' });
  const put = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } }; // untouched when identical: buttons stay clickable
  const PACKS = {
    cats: { price: 0.4, name: t('Catégories favorites', 'Favourite categories'), hint: t('Les rayons qui l\'attirent, avec le temps passé.', 'The categories that attract them, with the time spent.') },
    prods: { price: 0.8, name: t('Produits favoris', 'Favourite products'), hint: t('Chaque produit regardé, le temps et les prises en main.', 'Each product looked at, time and pick-ups.') },
    study: { price: 1.5, name: t('Étude comportementale', 'Behavioural study'), hint: t('Type d\'acheteur, attention, hésitations et parcours.', 'Type of shopper, attention, hesitations and journey.') },
    card: { price: 3, name: t('Identité et carte de fidélité', 'Identity and loyalty card'), hint: t('Rapprochement du visage filmé avec la photo de la carte : nom, numéro, achats habituels.', 'Match between the filmed face and the photo on the card: name, number, usual purchases.') },
  }, REPORT = 5;
  /** Likeness shown to people, from the distance between two faces (0 = identical). The match limit, 0.45, reads 60 %. */
  const likeness = (d) => Math.max(0, Math.min(100, Math.round(100 - d * 89))), LIMIT = 60;
  /** The two pictures side by side, the card, and what they tell together. cam, photo: HTML of the two heads. */
  function cardHTML(c, cam, photo) {
    const st = c.status === 'ok' ? ['#146c3b', '✓', t('Client identifié', 'Shopper identified')] : ['#7a4b00', '?', t('À confirmer', 'To be confirmed')];
    const say = { got: t('Acheté aujourd\'hui', 'Bought today'), habit: t('Achat habituel', 'Usual purchase'), win: t('Regarde sans acheter : à convaincre', 'Looks without buying: to win over'), miss: t('Pas regardé aujourd\'hui', 'Not looked at today') };
    return `<div class="rap"><figure>${cam}<figcaption>${t('Caméra du rayon', 'Aisle camera')}</figcaption></figure><div class="mid" style="color:${st[0]}"><b>${c.score} %</b><span>${t('de ressemblance', 'likeness')}</span><div class="ln"><i style="width:${c.score}%"></i><u style="left:${LIMIT}%"></u></div><strong>${st[1]} ${st[2]}</strong></div>
      <div class="lc"><div class="lt">${photo}<div><small>${t('CARTE DE FIDÉLITÉ', 'LOYALTY CARD')}</small><b>${esc(c.name)}</b><span>N° ${esc(c.no)}</span></div></div><div class="lb"><span>${esc(c.since)}</span>${c.points == null ? '' : `<span><b>${c.points.toLocaleString(lang)}</b> pts</span>`}</div></div></div>
      ${c.grants ? `<div class="gr">${t('Autorisations données à l\'inscription', 'Permissions given when joining')} : ${c.grants.map(([ok, n]) => `<span class="tg${ok ? ' habit' : ''}">${ok ? '✓' : '✕'} ${n}</span>`).join(' ')}</div>` : ''}
      ${c.checks?.length ? `<ul class="chk">${c.checks.map(([ok, a, b]) => `<li><i style="color:${ok ? '#146c3b' : '#7a4b00'}">${ok ? '✓' : '?'}</i> <b>${a}</b> ${b}</li>`).join('')}</ul>` : ''}
      ${c.rows?.length ? `<div class="tw"><table class="rt"><thead><tr><th>${t('Produit', 'Product')}</th><th>${t('Regardé aujourd\'hui', 'Looked at today')}</th><th>${t('Achats sur 3 mois', 'Purchases, 3 months')}</th><th></th></tr></thead><tbody>${c.rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${r.look ? sec(r.look) : '–'}</td><td>${r.n || '–'}</td><td><span class="tg ${r.k}">${say[r.k]}</span></td></tr>`).join('')}</tbody></table></div>` : `<div class="hint2">${t('Carte créée pendant cette session : pas encore d\'achat enregistré.', 'Card created during this session: no purchase recorded yet.')}</div>`}`;
  }
  // Facial reactions in front of a product (reactions.js). 'keen' is no expression but a steady look.
  const MOODS = {
    happy: ['😊', t('Content', 'Happy'), 1], curious: ['😮', t('Curieux', 'Curious'), 1], keen: ['👀', t('Intéressé', 'Interested'), 1],
    info: ['🧐', t('Cherche plus d\'info', 'Wants more info'), 0], bored: ['😑', t('Pas intéressé', 'Not interested'), -1], disgust: ['🤢', t('Dégoûté', 'Disgusted'), -1],
  };
  const moodSum = (list) => { const m = {}; for (const x of list) for (const k in x || {}) m[k] = (m[k] || 0) + x[k]; return m; };
  /** The reaction that says most: a real expression counts more than a steady look. */
  const topMood = (m) => Object.keys(MOODS).filter((k) => (m?.[k] || 0) >= 500).sort((a, b) => m[b] * (b === 'keen' ? 0.35 : 1) - m[a] * (a === 'keen' ? 0.35 : 1))[0] || null;
  const moodChips = (m) => Object.keys(MOODS).filter((k) => (m?.[k] || 0) >= 500).map((k) => `<span class="mood ${['neg', 'mid', 'pos'][MOODS[k][2] + 1]}">${MOODS[k][0]} ${MOODS[k][1]} <b>${sec(m[k])}</b></span>`).join(' ');
  // Apparent age and sex (age-sex.js), always an estimate. a: { sex: 'f' | 'm' | null, from, to }
  const aboutText = (a) => `${a.sex === 'f' ? t('Femme', 'Woman') : a.sex === 'm' ? t('Homme', 'Man') : t('Sexe incertain', 'Sex uncertain')}, ${a.from ? t(`${a.from}–${a.to} ans`, `${a.from}–${a.to}`) : t(`moins de ${a.to} ans`, `under ${a.to}`)}`;
  const TYPES = {
    few: ['⏳', t('Pas encore assez de données', 'Not enough data yet'), t('Il faut environ 5 secondes de regard sur des produits.', 'About 5 seconds of looking at products are needed.')],
    away: ['💭', t('Distrait', 'Distracted'), t('Il tient des produits mais regarde souvent ailleurs.', 'Holds products but often looks elsewhere.')],
    unsure: ['🤔', t('Hésitant', 'Hesitant'), t('Il repose et reprend plusieurs fois le même produit.', 'Puts the same product down and picks it up again several times.')],
    compare: ['⚖️', t('Comparateur', 'Comparer'), t('Il alterne entre plusieurs produits avant de choisir.', 'Goes back and forth between products before choosing.')],
    explore: ['🧭', t('Explorateur', 'Explorer'), t('Il regarde beaucoup de produits, peu de temps chacun.', 'Looks at many products, briefly each.')],
    sure: ['🎯', t('Décidé', 'Decided'), t('Un seul produit retient l\'essentiel de son attention.', 'One product holds most of their attention.')],
    open: ['👀', t('Curieux', 'Curious'), t('Son attention se partage entre plusieurs produits.', 'Attention is shared between several products.')],
  };
  // In order of discovery; the favourite carries a badge instead of moving up, so rows never jump.
  function favs(list) {
    const max = Math.max(1, ...list.map((x) => x.look)), top = list.reduce((a, b) => (b.look > (a?.look || 0) ? b : a), null);
    return list.length ? list.map((x) => `<div class="fav"><span>${esc(x.name)}${x === top ? ` <em>★ ${t('Favori', 'Favourite')}</em>` : ''}${x.note ? ` <small style="color:#56607a">${esc(x.note)}</small>` : ''}</span><span class="tr"><i style="width:${(x.look / max * 100).toFixed(0)}%"></i></span><span>${sec(x.look)}</span></div>`).join('') : `<div class="hint2">${t('N\'a encore regardé aucun produit', 'Has not looked at a product yet')}</div>`;
  }
  const noteOf = (x) => (x.picks > 1 ? t(`pris ${x.picks} fois`, `picked up ${x.picks} times`) : '');
  function studyHTML(d) {
    const T = TYPES[d.type], span = Math.max(5000, d.to - d.from);
    const cell = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    return `<div class="beh"><div class="type">${T[0]} ${T[1]}</div><div class="hint2">${T[2]}</div><dl>${cell(t('Temps en rayon', 'Time in aisle'), sec(d.stay))}${cell(t('Passages', 'Visits'), d.visits)}${cell(t('1ʳᵉ prise en main', 'First pick-up'), d.firstPick == null ? '–' : t(`après ${sec(d.firstPick)}`, `after ${sec(d.firstPick)}`))}${cell(t('Attention', 'Attention'), d.attention == null ? '–' : d.attention + ' %')}${cell(t('Prises en main', 'Pick-ups'), d.picks)}${cell(t('Changements de produit', 'Product switches'), d.switches)}</dl>${d.journey.length ? `<div class="hint2" style="margin-bottom:4px">${t(`Parcours : quel produit en main, sur ${sec(span)}`, `Journey: which product in hand, over ${sec(span)}`)}</div><div class="gant">${d.journey.map((j) => `<span>${esc(j.name)}</span><div>${j.spans.map(([a, b]) => `<i style="left:${((a - d.from) / span * 100).toFixed(1)}%;width:${((b - a) / span * 100).toFixed(1)}%"></i>`).join('')}</div>`).join('')}</div>` : ''}</div>`;
  }
  /** The type of shopper, from what was measured. Simple rules, not a validated study. */
  const typeOf = ({ look, hold, attention, switches, top, items }) => look < 5000 ? (hold > 8000 ? 'away' : 'few') : attention < 60 ? 'away' : switches >= 3 && items.length < switches + 1 ? 'compare' : items.some((i) => i.picks >= 3) ? 'unsure' : items.length >= 4 && look / items.length < 4000 ? 'explore' : top / look >= 0.65 ? 'sure' : 'open';
  /** A visit over time. V: { from, to, here, looks: [{ name, emoji, thumb, cat, catEmoji, a, b, look, mood, got, now }], pass: [{ cat, catEmoji, a, b }], stops (aisles with exact times, optional), back: [times], gone, pay: { ms, txt } }, all times in ms. */
  const hour = (ms, s) => new Date(ms).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', ...(s ? { second: '2-digit' } : {}) });
  const lasts = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ' ' + String(s % 60).padStart(2, '0') : ''}`; };
  function aisles(V) {
    if (V.stops) return V.stops.map((s) => ({ ...s, looks: V.looks.filter((l) => l.a >= s.a && l.a < s.b) }));
    const out = []; for (const l of V.looks) { const p = out.at(-1), back = V.back?.some((x) => p && x > p.a && x <= l.a); if (p && p.cat === l.cat && !back) { p.b = Math.max(p.b, l.b); p.looks.push(l); } else out.push({ cat: l.cat, catEmoji: l.catEmoji, a: l.a, b: l.b, looks: [l] }); }
    return out;
  }
  const pic = (l) => (l.thumb ? `<img src="${l.thumb}" alt="">` : l.emoji);
  /** The band: aisles, products and reactions on one time axis. */
  function bandHTML(V) {
    const span = Math.max(8000, V.to - V.from), at = (ms) => Math.max(0, Math.min(100, (ms - V.from) / span * 100)), A = aisles(V), short = span < 180000, GAP = 5.4;
    // Products looked at a few seconds apart are pushed aside so that they stay readable; the oldest go when there is no room left.
    const L = V.looks.slice(-Math.floor(94 / GAP)), X = L.map((l) => at((l.a + l.b) / 2)); for (let i = 0; i < X.length; i++) X[i] = Math.max(X[i], i ? X[i - 1] + GAP : 2.7); for (let i = X.length - 1; i >= 0; i--) X[i] = Math.min(X[i], i === X.length - 1 ? 97.3 : X[i + 1] - GAP);
    return `<div class="tw" tabindex="0" role="img" aria-label="${t('Trame de la visite : rayons, produits et réactions dans le temps', 'Visit timeline: aisles, products and reactions over time')}"><div class="band"><div class="ais">${A.map((s) => { const w = Math.max(.8, at(s.b) - at(s.a)); return `<span class="${s.looks.length ? '' : 'pass'}" style="left:${at(s.a).toFixed(1)}%;width:${w.toFixed(1)}%" title="${esc(s.cat)}">${w > 3.6 ? s.catEmoji : ''}${w > s.cat.length * 1.3 + 3 ? ' ' + esc(s.cat) : ''}</span>`; }).join('')}${V.pay ? `<span class="pay" style="left:${Math.min(97, Math.max(3, at(V.pay.ms))).toFixed(1)}%" title="${t('Achat', 'Purchase')}">💳</span>` : ''}</div>
      <div class="pts">${L.map((l, i) => { const m = topMood(l.mood); return `<span class="${l.got ? 'got' : ''}" style="left:${X[i].toFixed(1)}%" title="${esc(l.name)}"><i>${pic(l)}</i><u class="${m ? ['neg', 'mid', 'pos'][MOODS[m][2] + 1] : ''}">${m ? MOODS[m][0] : '·'}</u></span>`; }).join('')}</div>
      <div class="axe">${[0, .25, .5, .75, 1].map((k) => `<span style="left:${k * 100}%">${hour(V.from + span * k, short)}</span>`).join('')}</div></div></div>`;
  }
  /** The band, then the same visit told step by step. */
  function visitHTML(V) {
    const s = V.to - V.from < 180000 && !V.stops, step = (ms, ic, h, body = '', cls = '') => ({ ms, html: `<li class="${cls}"><time>${hour(ms, s)}</time><i>${ic}</i><div><b>${h}</b>${body}</div></li>` });
    const A = aisles(V).slice(-20), S = [step(V.from, '🚪', V.stops ? t('Entre dans le magasin', 'Enters the store') : t('Arrive dans le rayon', 'Arrives in the aisle')),
      ...A.map((x) => step(x.a, x.catEmoji, `${esc(x.cat)} <small>${x.looks.length ? lasts(x.b - x.a) : t('traversé sans s\'arrêter', 'walked through without stopping')}</small>`, x.looks.map((l) => `<div class="lk2"><span class="ph">${pic(l)}</span><span class="nm">${esc(l.name)}<small>${t('regardé', 'looked at')} ${sec(l.look)}</small></span><span class="rx">${moodChips(l.mood)}${l.got ? `<span class="tg got">✓ ${t('acheté', 'bought')}</span>` : l.now ? `<span class="tg">${t('en main', 'in hand')}</span>` : `<span class="tg">${t('reposé', 'put back')}</span>`}</span></div>`).join(''), x.looks.length ? '' : 'pass')),
      ...(V.back || []).map((ms) => step(ms, '🔁', t('Revient', 'Comes back'))), ...(V.pay ? [step(V.pay.ms, '💳', V.stops ? t('Passe en caisse', 'Checks out') : t('Achète', 'Buys'), `<div class="hint2">${V.pay.txt}</div>`)] : [])].sort((a, b) => a.ms - b.ms);
    if (V.here) S.push(step(V.to, '📍', t('Dans le rayon en ce moment', 'In the aisle right now'))); else S.push(step(V.to, '🚪', `${V.stops ? t('Sort du magasin', 'Leaves the store') : t('Quitte le rayon', 'Leaves the aisle')}${V.pay ? '' : ` <small>${t('sans rien acheter', 'without buying anything')}</small>`}`));
    return `<div class="hint2">${t('Durée', 'Duration')} : <b>${lasts(V.to - V.from)}</b> · ${t('rayons', 'aisles')} : <b>${new Set(aisles(V).filter((x) => x.looks.length).map((x) => x.cat)).size}</b> · ${t('produits regardés', 'products looked at')} : <b>${new Set(V.looks.map((l) => l.name)).size}</b></div>${bandHTML(V)}<ol class="way">${S.map((x) => x.html).join('')}</ol>${V.after ? `<div class="hint2">🔁 ${V.after}</div>` : ''}`;
  }
  return { aboutText, visitHTML, bandHTML, MOODS, moodSum, topMood, moodChips, cardHTML, likeness, sec, esc, eur, put, PACKS, REPORT, TYPES, favs, noteOf, studyHTML, typeOf };
})();
