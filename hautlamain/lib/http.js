// /api/… → the service. The address of a visitor only counts requests in memory for a minute; it is never written down.
import crypto from 'node:crypto';
import { createService, Fail } from './service.js';
const json = (data, status = 200, cache = 'no-store') => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': cache } });
const LIMITS = { signup: 20, login: 12, score: 30, remove: 6, ticket: 60, board: 240, crowd: 120, castles: 120, mycastle: 60, build: 12, siege: 40 }; // per minute and per address

export function createHandler(getStore) {
  let service = null; const salt = crypto.randomBytes(16), hits = new Map();
  function limit(req, what) {
    const minute = Math.floor(Date.now() / 6e4), who = crypto.createHash('sha256').update(salt).update(req.headers.get('x-forwarded-for')?.split(',')[0] || 'x').digest('base64').slice(0, 12), k = `${minute} ${what} ${who}`;
    if (hits.size > 5000) for (const x of hits.keys()) if (+x.split(' ')[0] < minute) hits.delete(x);
    const n = (hits.get(k) || 0) + 1; hits.set(k, n); if (n > LIMITS[what]) throw new Fail('too_many', 429);
  }
  const ROUTES = { 'GET ticket': 'ticket', 'GET board': 'board', 'GET crowd': 'crowd', 'POST player': 'signup', 'POST login': 'login', 'POST score': 'score', 'POST remove': 'remove', 'GET castles': 'castles', 'POST mycastle': 'mycastle', 'POST build': 'build', 'POST siege': 'siege' };
  return async (req) => {
    try {
      const u = new URL(req.url, 'http://x'), what = ROUTES[`${req.method} ${(u.searchParams.get('path') || u.pathname.replace(/^\/api\/?/, '')).replace(/\/$/, '')}`];
      if (!what) return json({ error: 'not_found' }, 404); limit(req, what);
      service ??= Promise.resolve(getStore()).then((store) => createService({ store })); service.catch(() => { service = null; });
      let body = { game: u.searchParams.get('game') ?? undefined, id: u.searchParams.get('id') ?? undefined }; if (req.method === 'POST') { try { body = await req.json(); } catch { throw new Fail('bad_request'); } if (!body || typeof body !== 'object') throw new Fail('bad_request'); }
      return json(await (await service)[what](body), 200, what === 'board' || what === 'crowd' || what === 'castles' ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=20' : undefined);
    } catch (e) {
      if (e.why) console.warn('run refused:', e.why); // no name, no address
      if (e instanceof Fail) return json({ error: e.code }, e.status);
      console.error('api', e?.name, e?.message); return json({ error: 'unavailable' }, 503);
    }
  };
}
