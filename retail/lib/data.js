// Demonstration data of the sandbox API. Everything is made up: no real store, no real shopper.
// The same store and the same day always give the same data.
export const CHAIN = { id: 'org_demo', name: 'Maison Lumen', demo: true };
export const STORES = [
  { id: 'st_lyon', name: 'Lyon Bellecour', type: 'boutique', city: 'Lyon', opens: 10, closes: 19, aisles: ['beauty', 'home', 'food', 'tech'], traffic: 46 },
  { id: 'st_paris', name: 'Paris Marais', type: 'boutique', city: 'Paris', opens: 10, closes: 20, aisles: ['beauty', 'home', 'tech', 'drink'], traffic: 72 },
  { id: 'st_lille', name: 'Lille Centre', type: 'supermarket', city: 'Lille', opens: 9, closes: 20, aisles: ['drink', 'food', 'fresh', 'beauty', 'home'], traffic: 118 },
  { id: 'st_bordeaux', name: 'Bordeaux Quais', type: 'popup', city: 'Bordeaux', opens: 11, closes: 19, aisles: ['food', 'drink'], traffic: 38 },
  { id: 'st_nantes', name: 'Salon de Nantes', type: 'event', city: 'Nantes', opens: 9, closes: 18, aisles: ['tech', 'drink'], traffic: 94 },
];
export const AISLES = { drink: 'Boissons', food: 'Épicerie sucrée', beauty: 'Hygiène et beauté', fresh: 'Fruits et frais', tech: 'High-tech', home: 'Maison' };
// Sum of `pull` (how much it attracts) and `sell` (how often a look ends in a purchase) gives each product its story.
const P = (id, name, aisle, price, pull, sell, mood) => ({ id, name, aisle, price, pull, sell, mood });
export const PRODUCTS = [
  P('prd_eau', 'Eau pétillante citron', 'drink', 1.2, .5, .62, 'happy'), P('prd_jus', 'Jus d\'orange pressé', 'drink', 3.4, .7, .4, 'happy'), P('prd_the', 'Thé glacé pêche', 'drink', 2.1, .6, .5, 'curious'), P('prd_cafe', 'Café en grains', 'drink', 8.9, 1, .22, 'info'),
  P('prd_biscuit', 'Biscuits au chocolat', 'food', 2.6, .9, .6, 'happy'), P('prd_tablette', 'Tablette noir 70 %', 'food', 3.2, .6, .5, 'curious'), P('prd_cereales', 'Céréales miel', 'food', 4.1, .5, .16, 'disgust'), P('prd_pate', 'Pâte à tartiner', 'food', 4.8, 1.1, .26, 'curious'),
  P('prd_creme', 'Crème hydratante', 'beauty', 12.9, .9, .42, 'happy'), P('prd_shampooing', 'Shampooing doux', 'beauty', 6.5, 1.1, .18, 'info'), P('prd_douche', 'Gel douche amande', 'beauty', 3.9, .5, .55, 'happy'), P('prd_dentifrice', 'Dentifrice menthe', 'beauty', 2.8, .3, .3, 'disgust'),
  P('prd_pommes', 'Pommes croquantes', 'fresh', 3.1, .6, .66, 'happy'), P('prd_yaourt', 'Yaourt grec', 'fresh', 2.9, .5, .5, 'curious'), P('prd_salade', 'Salade composée', 'fresh', 4.5, .7, .3, 'info'),
  P('prd_ecouteurs', 'Écouteurs sans fil', 'tech', 49.9, 1.3, .12, 'info'), P('prd_batterie', 'Batterie externe', 'tech', 24.9, .6, .34, 'curious'), P('prd_enceinte', 'Enceinte portable', 'tech', 39.9, 1, .24, 'happy'),
  P('prd_bougie', 'Bougie vanille', 'home', 9.9, 1, .4, 'happy'), P('prd_mug', 'Mug en céramique', 'home', 7.5, .7, .36, 'curious'), P('prd_lessive', 'Lessive écologique', 'home', 11.9, .4, .45, 'info'),
];
const FIRST = ['Camille', 'Lucas', 'Inès', 'Moussa', 'Théo', 'Françoise', 'Awa', 'Karim', 'Élise', 'Priya', 'Noé', 'Fatou', 'Léa', 'Bernard', 'Denise', 'Hugo', 'Tom', 'Jade', 'Binta', 'Idriss', 'Monique', 'Chloé', 'Samuel', 'Yasmine'];
/** About two members per daily visitor of each store. Permissions are separate; recognition is never needed to be a member. */
export const MEMBERS = STORES.flatMap((s, k) => Array.from({ length: Math.round(s.traffic * 1.6) }, (_, n) => ({ s, k, n }))).map(({ s, n }, i) => ({
  id: 'mem_' + (4100 + i), name: `${FIRST[(n * 7 + s.traffic) % 24]} ${'ABCDEFGHIJKLMNOPRSTV'[(n * 3 + i) % 20]}.`, card: '0427 ' + String(1180 + i * 11).padStart(4, '0'), avatar: (n * 7 + s.traffic) % 24, home_store: s.id, joined: `2026-${String(1 + i % 11).padStart(2, '0')}-${String(3 + (i * 7) % 24).padStart(2, '0')}`,
  consent: { visits: i % 9 !== 4, recognition: i % 3 !== 1, reactions: i % 5 < 3, offers: i % 4 !== 3 },
}));
const LOCAL = Object.fromEntries(STORES.map((s) => [s.id, MEMBERS.filter((m) => m.home_store === s.id && m.consent.visits)]));
function rng(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const round = (x, k = 1) => Math.round(x * 10 ** k) / 10 ** k;
// Paris time: demo stores are all in France
export function today() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); }
export function shift(day, n) { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const validDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s + 'T12:00:00Z')) && new Date(s + 'T12:00:00Z').toISOString().slice(0, 10) === s;
function offset(day) { const d = new Date(day + 'T12:00:00Z'); const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', hour12: false }).format(d); return h - 12; }
const cache = new Map();
/** Every visit of a store on one day. The day is complete, whatever the time: this is a demonstration. */
export function visitsOf(store, day) {
  const key = store.id + day; if (cache.has(key)) return cache.get(key);
  const r = rng(key), wd = new Date(day + 'T12:00:00Z').getUTCDay(), n = Math.round(store.traffic * [.55, .8, .85, 1, .95, 1.15, 1.4][wd] * (.9 + r() * .2)), off = offset(day), z = `+0${off}:00`;
  const list = PRODUCTS.filter((p) => store.aisles.includes(p.aisle)), span = (store.closes - store.opens) * 3600, out = [], used = new Set();
  const iso = (s) => new Date(Date.parse(day + 'T00:00:00Z') + Math.round(s) * 1000).toISOString().slice(0, 19) + z;
  for (let i = 0; i < n; i++) {
    // Two busy times: around noon and at the end of the afternoon
    const peak = r() < .45 ? .3 : .76; let s = store.opens * 3600 + Math.max(.004, Math.min(.94, r() < .3 ? r() * .94 : peak + (r() + r() - 1) * .17)) * span;
    let member = null; if (r() < .32) { const L = LOCAL[store.id], m = L[Math.floor(r() * r() * L.length)]; if (!used.has(m.id)) { used.add(m.id); member = m; } }
    const start = s, aisles = [], looks = []; const way = [...store.aisles].sort(() => r() - .5).slice(0, 1 + Math.floor(r() * Math.min(3, store.aisles.length))); s += 20 + r() * 50;
    for (const a of way) {
      const in_ = s, L = list.filter((p) => p.aisle === a), stop = r() > .16; s += 6 + r() * 12;
      if (stop) for (let k = 0, m = 1 + Math.floor(r() * 2.6); k < m; k++) {
        const w = L.map((p) => p.pull * (.4 + r())), p = L[w.indexOf(Math.max(...w))]; if (looks.some((l) => l.p === p) && r() < .7) continue;
        const sec = round(1.4 + r() * r() * 16 * p.pull + r() * 2.5), picked = sec > 3 && r() < .7; let mood = null;
        if (member?.consent.reactions && sec > 2) { const x = r(); mood = x < .58 ? p.mood : x < .72 ? 'interested' : x < .82 ? 'happy' : x < .92 ? 'curious' : 'bored'; }
        looks.push({ p, a, at: s, sec, picked, mood, moodSec: mood ? round(Math.min(sec, .6 + sec * (.25 + r() * .45))) : 0 }); s += sec + 5 + r() * 14;
      }
      aisles.push({ a, in: in_, out: s += 3 + r() * 6 }); s += 9 + r() * 26;
    }
    if (!aisles.some((x) => looks.some((l) => l.a === x.a))) { const p = list.find((q) => q.aisle === aisles[0].a); looks.push({ p, a: p.aisle, at: aisles[0].in + 3, sec: 1.8, picked: false, mood: null, moodSec: 0 }); }
    const items = []; for (const l of looks) if (l.picked && !items.includes(l.p) && r() < l.p.sell * (member ? 1.35 : 1)) { items.push(l.p); l.bought = true; }
    const pay = items.length ? s + 40 + r() * 150 : null, end = (pay || s) + 15 + r() * 40, total = round(items.reduce((x, p) => x + p.price, 0), 2);
    const T = looks.reduce((x, l) => x + l.sec, 0), top = Math.max(...looks.map((l) => l.sec)), picks = looks.filter((l) => l.picked).length;
    out.push({ start, v: {
      id: `vis_${store.id.slice(3, 6)}_${day.replaceAll('-', '')}`, store_id: store.id, date: day, started_at: iso(start), ended_at: iso(end), duration_s: Math.round(end - start),
      member: member && { id: member.id, name: member.name, avatar: member.avatar, matched_by: member.consent.recognition ? 'face' : 'card' },
      profile: T < 5 ? 'passing' : looks.length >= 4 ? 'explores' : top / T > .68 ? 'decided' : picks > 1 ? 'compares' : 'browses',
      aisles: aisles.map((x) => ({ id: x.a, name: AISLES[x.a], entered_at: iso(x.in), left_at: iso(x.out), stopped: looks.some((l) => l.a === x.a) })),
      looks: looks.map((l) => ({ product_id: l.p.id, product: l.p.name, aisle_id: l.a, at: iso(l.at), seconds: l.sec, picked_up: l.picked, reaction: l.mood ? { type: l.mood, seconds: l.moodSec } : null, bought: !!l.bought })),
      order: items.length ? { id: `ord_${store.id.slice(3, 6)}_${day.slice(5).replace('-', '')}`, paid_at: iso(pay), total, currency: 'EUR', items: items.map((p) => ({ product_id: p.id, product: p.name, quantity: 1, price: p.price })) } : null,
    } });
  }
  const res = out.sort((a, b) => a.start - b.start).map(({ v }, i) => { const n = '_' + String(i + 1).padStart(3, '0'); v.id += n; if (v.order) v.order.id += n; return v; }); // numbered in order of arrival
  if (cache.size > 400) cache.clear(); cache.set(key, res); return res;
}
export const MIN_SAMPLE = 5; // reactions are never given for fewer people
export function productStats(stores, days) {
  const M = new Map();
  for (const s of stores) for (const p of PRODUCTS) if (s.aisles.includes(p.aisle) && !M.has(p.id)) M.set(p.id, { product_id: p.id, product: p.name, aisle_id: p.aisle, aisle: AISLES[p.aisle], price: p.price, attention_s: 0, visitors: 0, pick_ups: 0, buyers: 0, r: {}, n: 0 });
  for (const s of stores) for (const d of days) for (const v of visitsOf(s, d)) { const seen = new Set(), rd = new Set(); for (const l of v.looks) { const x = M.get(l.product_id); x.attention_s += l.seconds; if (!seen.has(l.product_id)) { seen.add(l.product_id); x.visitors++; } if (l.picked_up) x.pick_ups++; if (l.bought) x.buyers++; if (l.reaction) { x.r[l.reaction.type] = (x.r[l.reaction.type] || 0) + 1; if (!rd.has(l.product_id)) { rd.add(l.product_id); x.n++; } } } }
  return [...M.values()].map(({ r, n, ...x }) => ({ ...x, attention_s: round(x.attention_s), conversion: x.visitors ? round(x.buyers / x.visitors, 3) : null, reactions: n >= MIN_SAMPLE ? { sample: n, counts: r } : null })).sort((a, b) => b.attention_s - a.attention_s);
}
export function summary(stores, days) {
  const one = (list) => { const N = list.length, buy = list.filter((v) => v.order); return { visits: N, members: list.filter((v) => v.member).length, buyers: buy.length, conversion: N ? round(buy.length / N, 3) : null, revenue: round(buy.reduce((a, v) => a + v.order.total, 0), 2), attention_s: round(list.reduce((a, v) => a + v.looks.reduce((b, l) => b + l.seconds, 0), 0)), average_visit_s: N ? Math.round(list.reduce((a, v) => a + v.duration_s, 0) / N) : null, pick_ups: list.reduce((a, v) => a + v.looks.filter((l) => l.picked_up).length, 0) }; };
  const all = stores.flatMap((s) => days.map((d) => ({ s, d, L: visitsOf(s, d) }))), flat = all.flatMap((x) => x.L), hours = {}; for (let h = Math.min(...stores.map((s) => s.opens)); h < Math.max(...stores.map((s) => s.closes)); h++) hours[h] = 0;
  for (const v of flat) { const h = +v.started_at.slice(11, 13); hours[h] = (hours[h] || 0) + 1; }
  return { ...one(flat), by_hour: Object.entries(hours).map(([hour, visits]) => ({ hour: +hour, visits })), by_day: days.map((d) => ({ date: d, ...one(all.filter((x) => x.d === d).flatMap((x) => x.L)) })), by_store: stores.map((s) => ({ store_id: s.id, name: s.name, type: s.type, ...one(all.filter((x) => x.s === s).flatMap((x) => x.L)) })) };
}
export function cameras(store) { return store.aisles.map((a, i) => ({ id: `cam_${store.id.slice(3, 6)}_${i + 1}`, store_id: store.id, aisle_id: a, aisle: AISLES[a], status: store.id === 'st_lille' && i === 3 ? 'offline' : 'online', products_ready: PRODUCTS.filter((p) => p.aisle === a).length })); }
