// Sandbox of the HeadTrack Retail API: same routes, same fields and same errors as in the documentation, on made-up data.
import crypto from 'node:crypto';
import { ACCOUNTS, WEBHOOK_SECRET } from '../lib/accounts.js';
import { CHAIN, STORES, PRODUCTS, MEMBERS, AISLES, today, shift, validDay, visitsOf, productStats, summary, cameras } from '../lib/data.js';
class Oops extends Error { constructor(status, code, message, field) { super(message); Object.assign(this, { status, code, field }); } }
const EVENTS = ['visit.started', 'product.looked', 'member.matched', 'visit.ended', 'camera.offline'];
const csv = (rows) => { const K = Object.keys(rows[0] || {}), q = (v) => { v = v == null ? '' : String(v); if (/^[=+\-@\t]/.test(v) && Number.isNaN(+v)) v = "'" + v; return /[",\n;]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v; }; return '\ufeff' + [K.join(','), ...rows.map((r) => K.map((k) => q(r[k])).join(','))].join('\r\n') + '\r\n'; };
function days(q) {
  if (q.date && (q.from || q.to || q.days)) throw new Oops(400, 'invalid_parameter', 'Utilisez soit date, soit from et to, soit days.', 'date');
  const T = today(), chk = (k) => { if (!validDay(q[k])) throw new Oops(400, 'invalid_parameter', `${k} doit être au format AAAA-MM-JJ.`, k); if (q[k] > T) throw new Oops(400, 'invalid_parameter', `${k} est dans le futur.`, k); return q[k]; };
  if (q.date) return [chk('date')];
  if (q.from || q.to) { const to = q.to ? chk('to') : T, from = q.from ? chk('from') : to, L = []; if (from > to) throw new Oops(400, 'invalid_parameter', 'from doit précéder to.', 'from'); for (let d = from; d <= to; d = shift(d, 1)) { L.push(d); if (L.length > 31) throw new Oops(400, 'invalid_parameter', 'La période est limitée à 31 jours.', 'from'); } return L; }
  const n = q.days == null ? 1 : +q.days; if (!Number.isInteger(n) || n < 1 || n > 31) throw new Oops(400, 'invalid_parameter', 'days doit être un nombre entier entre 1 et 31.', 'days');
  return Array.from({ length: n }, (_, i) => shift(T, i - n + 1));
}
function memberRow(m, V) { const L = V.filter((v) => v.member?.id === m.id), last = L.at(-1), fav = {}; for (const v of L) for (const l of v.looks) fav[l.aisle_id] = (fav[l.aisle_id] || 0) + l.seconds; const top = Object.entries(fav).sort((a, b) => b[1] - a[1])[0]; return { id: m.id, name: m.name, card: m.card, avatar: m.avatar, joined: m.joined, consent: m.consent, visits: L.length, purchases: L.filter((v) => v.order).length, spent: Math.round(L.reduce((a, v) => a + (v.order?.total || 0), 0) * 100) / 100, favourite_aisle: top ? AISLES[top[0]] : null, last_visit: last?.started_at || null, last_visit_id: last?.id || null }; }
const CRM = {
  hubspot: (m) => ({ firstname: m.name.split(' ')[0], lastname: m.name.split(' ').slice(1).join(' '), headtrack_member_id: m.id, headtrack_visits: m.visits, headtrack_favourite_aisle: m.favourite_aisle, headtrack_last_visit: m.last_visit?.slice(0, 10), headtrack_offers_ok: m.consent.offers }),
  salesforce: (m) => ({ FirstName: m.name.split(' ')[0], LastName: m.name.split(' ').slice(1).join(' '), HeadTrack_Member_Id__c: m.id, HeadTrack_Visits__c: m.visits, HeadTrack_Favourite_Aisle__c: m.favourite_aisle, HeadTrack_Last_Visit__c: m.last_visit?.slice(0, 10), HeadTrack_Offers_Ok__c: m.consent.offers }),
};
export function route(method, path, q, body, auth) {
  const key = /^Bearer\s+(\S+)$/i.exec(auth || '')?.[1]; if (!key) throw new Oops(401, 'missing_key', 'Ajoutez l\'en-tête Authorization: Bearer <clé>.');
  const acc = ACCOUNTS.find((a) => a.key === key); if (!acc) throw new Oops(401, 'invalid_key', 'Cette clé n\'existe pas.');
  const mine = STORES.filter((s) => !acc.stores || acc.stores.includes(s.id));
  const pick = (id) => { const s = STORES.find((x) => x.id === id); if (!s) throw new Oops(404, 'not_found', `Le magasin ${id} n'existe pas.`, 'store'); if (!mine.includes(s)) throw new Oops(403, 'forbidden_store', 'Cette clé n\'a pas accès à ce magasin.', 'store'); return s; };
  const scope = () => (q.store ? [pick(q.store)] : mine), [res, id, ...more] = path.split('/').filter(Boolean), only = (...m) => { if (!m.includes(method)) throw new Oops(405, 'method_not_allowed', `Méthode ${method} non acceptée ici.`); };
  if (more.length) throw new Oops(404, 'not_found', 'Cette adresse n\'existe pas.');
  if (q.format && !(q.format === 'json' || ['visits', 'products', 'members'].includes(res) && q.format === 'csv' || res === 'members' && CRM[q.format])) throw new Oops(400, 'invalid_parameter', 'Format inconnu pour cette adresse.', 'format');
  const page = (L) => { const n = q.limit == null ? 50 : +q.limit; if (!Number.isInteger(n) || n < 1 || n > 200) throw new Oops(400, 'invalid_parameter', 'limit doit être un nombre entier entre 1 et 200.', 'limit'); const from = q.cursor ? L.findIndex((x) => x.id === q.cursor) + 1 : 0; if (q.cursor && !from) throw new Oops(400, 'invalid_parameter', 'Curseur inconnu.', 'cursor'); const D = L.slice(from, from + n); return { data: D, total: L.length, next_cursor: from + n < L.length ? D.at(-1).id : null }; };
  if (res === 'stores' && !id) { only('GET'); return { data: mine.map(({ traffic, ...s }) => ({ ...s, aisles: s.aisles.map((a) => ({ id: a, name: AISLES[a] })), cameras: s.aisles.length })), organisation: CHAIN }; }
  if (res === 'cameras' && !id) { only('GET'); return { data: scope().flatMap(cameras) }; }
  if (res === 'summary' && !id) { only('GET'); const D = days(q); return { from: D[0], to: D.at(-1), ...summary(scope(), D) }; }
  if (res === 'products' && !id) { only('GET'); const D = days(q), L = productStats(scope(), D); return q.format === 'csv' ? { csv: L.map(({ reactions, ...x }) => ({ ...x, reactions_sample: reactions?.sample ?? '' })), name: 'produits' } : { from: D[0], to: D.at(-1), data: L }; }
  if (res === 'visits' && id) { only('GET'); const m = /^vis_([a-z]{3})_(\d{4})(\d\d)(\d\d)_(\d{3})$/.exec(id), s = m && STORES.find((x) => x.id.slice(3, 6) === m[1]), d = m && `${m[2]}-${m[3]}-${m[4]}`, v = s && validDay(d) && d <= today() && visitsOf(s, d).find((x) => x.id === id); if (!v) throw new Oops(404, 'not_found', 'Cette visite n\'existe pas.'); pick(s.id); return v; }
  if (res === 'visits') {
    only('GET'); let L = scope().flatMap((s) => days(q).flatMap((d) => visitsOf(s, d))).sort((a, b) => a.started_at.localeCompare(b.started_at)); if (q.member) L = L.filter((v) => v.member?.id === q.member);
    if (q.bought != null) { if (!['true', 'false'].includes(q.bought)) throw new Oops(400, 'invalid_parameter', 'bought doit valoir true ou false.', 'bought'); L = L.filter((v) => !!v.order === (q.bought === 'true')); } if (q.order === 'desc') L.reverse();
    return q.format === 'csv' ? { csv: L.map((v) => ({ id: v.id, store_id: v.store_id, started_at: v.started_at, duration_s: v.duration_s, member_id: v.member?.id, aisles: v.aisles.map((a) => a.name).join(' > '), looks: v.looks.length, seconds_looked: Math.round(v.looks.reduce((a, l) => a + l.seconds, 0) * 10) / 10, order_id: v.order?.id, order_total: v.order?.total })), name: 'visites' } : page(L);
  }
  if (res === 'members' && !id) { only('GET'); const V = scope().flatMap((s) => days({ days: 14, ...q, ...(q.date || q.from || q.to ? { days: undefined } : {}) }).flatMap((d) => visitsOf(s, d))).sort((a, b) => a.started_at.localeCompare(b.started_at)), L = MEMBERS.map((m) => memberRow(m, V)).filter((m) => m.visits).sort((a, b) => b.visits - a.visits || a.id.localeCompare(b.id)); if (CRM[q.format]) return { data: L.map(CRM[q.format]) }; return q.format === 'csv' ? { csv: L.map(({ consent, avatar, last_visit_id, ...m }) => ({ ...m, offers_ok: consent.offers })), name: 'membres' } : page(L); }
  if (res === 'offers' && !id) {
    only('POST'); const m = MEMBERS.find((x) => x.id === body?.member_id), p = body?.percent, d = body?.valid_days ?? 7; if (!body || typeof body !== 'object') throw new Oops(400, 'invalid_body', 'Envoyez un objet JSON.'); if (!m) throw new Oops(404, 'not_found', 'Ce membre n\'existe pas.', 'member_id'); if (!m.consent.offers) throw new Oops(403, 'consent_missing', `${m.name} n'a pas accepté de recevoir des offres.`, 'member_id');
    if (!AISLES[body.aisle_id]) throw new Oops(400, 'invalid_parameter', 'aisle_id est inconnu.', 'aisle_id'); if (!Number.isInteger(p) || p < 1 || p > 50) throw new Oops(400, 'invalid_parameter', 'percent doit être un nombre entier entre 1 et 50.', 'percent'); if (!Number.isInteger(d) || d < 1 || d > 90) throw new Oops(400, 'invalid_parameter', 'valid_days doit être un nombre entier entre 1 et 90.', 'valid_days');
    return { status: 201, id: 'off_' + crypto.randomBytes(5).toString('hex'), member_id: m.id, aisle_id: body.aisle_id, percent: p, code: `${AISLES[body.aisle_id].normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase()}${p}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`, valid_until: shift(today(), d), simulated: true };
  }
  if (res === 'webhooks' && id === 'test') {
    only('POST'); const type = body?.type || 'visit.ended'; if (!EVENTS.includes(type)) throw new Oops(400, 'invalid_parameter', `type doit valoir ${EVENTS.join(', ')}.`, 'type'); const s = mine[0], V = visitsOf(s, today()), v = V.find((x) => x.member && x.order) || V[0], l = v.looks[0];
    const data = { 'visit.started': { visit_id: v.id, store_id: s.id, started_at: v.started_at }, 'product.looked': { visit_id: v.id, store_id: s.id, ...l }, 'member.matched': { visit_id: v.id, store_id: s.id, member: v.member }, 'visit.ended': v, 'camera.offline': { ...cameras(s)[0], status: 'offline' } }[type];
    const payload = JSON.stringify({ id: 'evt_' + crypto.randomBytes(6).toString('hex'), type, created_at: new Date().toISOString(), data }), ts = Math.floor(Date.now() / 1000), sig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(`${ts}.${payload}`).digest('hex'); return { headers: { 'Content-Type': 'application/json', 'HeadTrack-Signature': `t=${ts},v1=${sig}` }, body: payload, secret: WEBHOOK_SECRET, simulated: true };
  }
  throw new Oops(404, 'not_found', 'Cette adresse n\'existe pas.');
}
export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('HeadTrack-Sandbox', 'true');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    const { path = '', ...q } = req.query, one = Object.fromEntries(Object.entries(q).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])); let b; try { b = typeof req.body === 'string' ? JSON.parse(req.body || 'null') : req.body; } catch { throw new Oops(400, 'invalid_body', 'Le JSON envoyé est illisible.'); }
    const out = route(req.method, [].concat(path).join('/'), one, b, req.headers.authorization);
    if (out.csv) { res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', `attachment; filename="headtrack-${out.name}.csv"`); return res.status(200).send(csv(out.csv)); }
    const { status = 200, ...json } = out.status === 201 ? out : { ...out, status: 200 }; res.status(status).json(json);
  } catch (e) { if (!(e instanceof Oops)) { console.error(e); e = new Oops(500, 'server_error', 'Erreur interne.'); } if (e.status === 401) res.setHeader('WWW-Authenticate', 'Bearer'); res.status(e.status).json({ error: { code: e.code, message: e.message, ...(e.field ? { field: e.field } : {}) } }); }
}
