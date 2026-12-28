/* Pieces shared by the store aisle demo (rayon.html) and the store dashboard (adsmedia.html). */
window.AdsUI = (function () {
  const { t, lang } = window.SC;
  const sec = (ms) => (ms / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';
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
  return { MOODS, moodSum, topMood, moodChips, cardHTML, likeness, sec, esc, eur, put, PACKS, REPORT, TYPES, favs, noteOf, studyHTML, typeOf };
})();
