// The leaderboards of the games: tickets, players, scores. One account, one leaderboard per game. Knows nothing about HTTP; `store` is a Blob store or a folder.
// The browser never sends a score: it sends its moves, and the run is played again here to count the points.
import crypto from 'node:crypto';
import * as tunnel from '../../showcase/haut-la-main-run.js';
import * as tour from '../src/tour-run.js';
import * as comete from '../src/comete-run.js';
import * as fil from '../src/fil-run.js';
import * as serpent from '../src/serpent-run.js';
import * as gravite from '../src/gravite-run.js';
import * as chateau from '../src/chateau-day.js';
import * as boulet from '../src/boulet-run.js';
import * as coupe from '../src/coupe-run.js';
import * as domino from '../src/domino-run.js';
import * as route from '../src/route-run.js';
import * as paluche from '../src/paluche-run.js';
import * as potier from '../src/potier-run.js';
import * as deco from '../src/deco-run.js';
import * as ping from '../src/ping-run.js';
import * as poudreuse from '../src/poudreuse-run.js';
import * as panier from '../src/panier-run.js';
import { CAMPAIGNS, active } from '../src/sponsors-list.js';
import * as caisse from '../src/caisse-run.js';
import * as boule from '../src/boule-run.js';
import * as bombe from '../src/bombe-run.js';
import { nameKey, checkName } from './names.js';
import { ADMIN } from './admin-key.js'; import { LANGS } from '../langs.mjs';

export class Fail extends Error { constructor(code, status = 400, why = '') { super(code); this.code = code; this.status = status; this.why = why; } }
const refuse = (why) => new Fail('run_refused', 400, why);
const DAY = 864e5, KEEP_SCORES = 40, KEEP_PLAYER = 365, TICKET_LIFE = 6 * 36e5, MAX_MOVES = 1.2e6, BIG = 99999999;
const GAMES = { bombe: { dir: 'bombe', rules: bombe }, boule: { dir: 'boule', rules: boule }, caisse: { dir: 'caisse', rules: caisse }, panier: { dir: 'panier', rules: panier }, poudreuse: { dir: 'poudreuse', rules: poudreuse }, ping: { dir: 'ping', rules: ping }, tunnel: { dir: 'board', rules: tunnel }, tour: { dir: 'tour', rules: tour }, comete: { dir: 'comete', rules: comete }, fil: { dir: 'fil', rules: fil }, serpent: { dir: 'serpent', rules: serpent }, gravite: { dir: 'gravite', rules: gravite }, chateau: { dir: 'chateau', rules: chateau }, boulet: { dir: 'boulet', rules: boulet }, coupe: { dir: 'coupe', rules: coupe }, domino: { dir: 'domino', rules: domino }, route: { dir: 'route', rules: route }, paluche: { dir: 'paluche', rules: paluche }, potier: { dir: 'potier', rules: potier }, deco: { dir: 'deco', rules: deco } }; // rules: replay, looksHuman, and how moves are written: SAMPLE bytes for two steps of TICK seconds
const gameOf = (g) => { const k = g ?? 'tunnel'; if (typeof k !== 'string' || !Object.hasOwn(GAMES, k)) throw new Fail('bad_request'); return GAMES[k]; };
const ABC = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // no 0/O, 1/I/L, U: easy to copy by hand

const PARIS = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
export const parisDay = (ms) => PARIS.format(ms).replace(/-/g, '');
const utc = (day) => Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8)), shift = (day, n) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10).replace(/-/g, '');
/** Monday to `day`. */
export const weekOf = (day) => { const n = (new Date(utc(day)).getUTCDay() + 6) % 7; return Array.from({ length: n + 1 }, (_, i) => shift(day, i - n)); };
/** The moment the next tunnel opens: midnight in Paris, whatever the clocks do that night. */
export function nextDay(ms) { const d = parisDay(ms); let a = ms, b = ms + 26 * 36e5; while (b - a > 500) { const m = (a + b) / 2; if (parisDay(m) === d) a = m; else b = m; } return Math.round(b / 1000) * 1000; }

export function createService({ store, now = Date.now, random = crypto.randomBytes, campaigns = CAMPAIGNS, admin = ADMIN }) {
  let keyP = null; const memo = new Map(), sums = new Map();
  /** A secret made by the server itself on first use, kept in the private store. */
  const key = () => (keyP ??= (async () => {
    const k = await store.get('config/key.json'); if (k) return k.k;
    try { await store.put('config/key.json', { k: crypto.randomBytes(32).toString('hex') }, { once: true }); } catch (e) { if (e.code !== 'exists') throw e; }
    return (await store.get('config/key.json')).k;
  })().catch((e) => { keyP = null; throw e; }));
  const sign = async (text, n = 32) => crypto.createHmac('sha256', await key()).update(text).digest('hex').slice(0, n);
  const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const letters = (n) => { let s = ''; while (s.length < n) for (const b of random(n)) if (b < 240 && s.length < n) s += ABC[b % 30]; return s; };
  const show = (code) => code.match(/.{4}/g).join('-');
  const nameFile = async (name) => `names/${await sign('name ' + nameKey(name), 24)}.json`;

  async function auth(code) {
    const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 16) throw new Fail('code_wrong', 401);
    const p = await store.get(`players/${c.slice(0, 6)}.json`); if (!p || !same(p.h, await sign('code ' + c, 64))) throw new Fail('code_wrong', 401);
    if (now() - p.at > 30 * DAY) { p.at = now(); await Promise.all([store.put(`players/${p.id}.json`, p, { days: KEEP_PLAYER }), store.put(await nameFile(p.name), { id: p.id }, { days: KEEP_PLAYER })]); } // still playing: kept for another year
    return p;
  }

  /** Plays a run again from its ticket and its moves. */
  async function checkRun({ ticket, moves, rules }) {
    const [day, at, nonce, mac] = String(ticket || '').split('.'), body = `${day}.${at}.${nonce}`;
    if (!mac || !same(mac, await sign('ticket ' + body))) throw refuse('ticket');
    const age = now() - +at; if (age > TICKET_LIFE || ![parisDay(now()), shift(parisDay(now()), -1)].includes(day)) throw new Fail('run_old');
    if (typeof moves !== 'string' || moves.length > MAX_MOVES * 1.34) throw refuse('size');
    const m = new Uint8Array(Buffer.from(moves, 'base64')), secs = (m.length / rules.SAMPLE) * 2 * rules.TICK;
    if (!m.length || m.length % rules.SAMPLE) throw refuse('size'); if (secs * 1000 > age + 4000) throw refuse(`${Math.round(secs)} s of moves, ticket ${Math.round(age / 1000)} s old`); // no run can last longer than the time since its ticket
    const S = rules.replay(rules.seedOf ? rules.seedOf(String(ticket)) : +day, m); if (!S.over) throw refuse(`not over after ${Math.round(secs)} s, ${S.score} points`); if (!rules.looksHuman(S)) throw refuse('faster than a person'); return S;
  }

  /** The castles players put online until the end of 2026, and who attacked them: shown nowhere any more, erased with the account, or by themselves after a year. */
  const oldCastles = async (p) => { const mine = await store.list(`castles/${p.id}/`), ids = new Set(mine.map((x) => x.split('/')[2].split('~')[0])); return [...mine, ...(await store.list('sieges/')).filter((x) => { const [, castle, f] = x.split('/'); return f.startsWith(`${p.id}~`) || ids.has(castle); })]; };

  // One file per player and day, named so that the list comes out ranked.
  const entry = (path) => { const [day, f] = path.split('/').slice(1), [r, d, id, n] = f.replace('.json', '').split('~'); return { path, day, id, s: BIG - +r, d: +d, n: Buffer.from(n, 'base64url').toString() }; };
  const file = (dir, day, p, s, d) => `${dir}/${day}/${String(BIG - s).padStart(8, '0')}~${d}~${p.id}~${Buffer.from(p.name).toString('base64url')}.json`;
  const only = (list) => { const seen = new Set(); return list.sort((a, b) => b.s - a.s || (a.path < b.path ? -1 : 1)).filter((e) => !seen.has(e.id) && seen.add(e.id)); };
  const read = async (dir, day) => (await store.list(`${dir}/${day}/`)).map(entry);
  async function dayBoard(dir, day, today) {
    const at = `${dir}/${day}`, m = memo.get(at); if (m && now() - m.at < (day === today ? 5e3 : 3e5)) return m.list;
    const list = only(await read(dir, day)); memo.set(at, { at: now(), list }); if (memo.size > 40) memo.delete(memo.keys().next().value); return list;
  }
  const rows = (list) => list.slice(0, 100).map(({ n, s, d, k }) => ({ n, s, d, k }));
  function pack(day, list) { return { rows: rows(list), total: list.length, scores: list.slice(0, 3000).map((e) => e.s) }; }

  return {
    sign, // a word only this site can write
    async ticket() { const day = parisDay(now()), body = `${day}.${Math.floor(now())}.${letters(8)}`; return { day, ticket: `${body}.${await sign('ticket ' + body)}` }; },

    async board({ game } = {}) {
      const { dir } = gameOf(game), day = parisDay(now()), days = weekOf(day), y = shift(day, -1), lists = await Promise.all([...new Set([y, ...days])].map(async (d) => [d, await dayBoard(dir, d, day)])), by = Object.fromEntries(lists), sum = new Map();
      for (const d of days) for (const e of by[d]) { const w = sum.get(e.id) || { id: e.id, n: e.n, s: 0, d: 0, k: 0, path: e.id }; w.n = e.n; w.s += e.s; w.d += e.d; w.k++; sum.set(e.id, w); }
      const champ = by[y][0];
      return { day, next: nextDay(now()), today: pack(day, by[day]), week: pack(day, only([...sum.values()])), champion: champ ? { n: champ.n, s: champ.s } : null };
    },

    async signup({ name, consent }) {
      if (consent !== true) throw new Fail('consent'); const n = checkName(name); if (n.error) throw new Fail(n.error);
      const code = letters(16), id = code.slice(0, 6), p = { id, name: n.name, h: await sign('code ' + code, 64), at: now(), since: now() }, nf = await nameFile(p.name);
      try { await store.put(nf, { id }, { once: true, days: KEEP_PLAYER }); } catch (e) { if (e.code === 'exists') throw new Fail('name_taken', 409); throw e; }
      try { await store.put(`players/${id}.json`, p, { once: true, days: KEEP_PLAYER }); } catch (e) { await store.del([nf]); throw e; }
      return { name: p.name, code: show(code) };
    },
    async login({ code }) { return { name: (await auth(code)).name }; },

    async score({ code, ticket, moves, game }) {
      const { dir, rules } = gameOf(game), p = await auth(code), S = await checkRun({ ticket, moves, rules }), day = ticket.split('.')[0];
      const s = Math.min(BIG, S.score), d = Math.floor(S.dist), list = await read(dir, day), mine = list.filter((e) => e.id === p.id).sort((a, b) => b.s - a.s), best = mine[0]?.s || 0;
      let after = list;
      if (s > best) {
        const f = file(dir, day, p, s, d); await store.put(f, {}, { days: KEEP_SCORES }); if (mine.length) await store.del(mine.map((e) => e.path));
        after = [...list.filter((e) => e.id !== p.id), entry(f)];
      }
      after = only(after); memo.set(`${dir}/${day}`, { at: now(), list: after });
      return { day, score: s, best: Math.max(s, best), before: best, rank: 1 + after.findIndex((e) => e.id === p.id), today: pack(day, after) };
    },

    /** One run played with a brand in sight, or one click on it. Nothing says who: a day, a game, and a word drawn at random. */
    async pub({ c, game, kind }) {
      gameOf(game); if (kind !== 'partie' && kind !== 'clic') throw new Fail('bad_request'); const day = parisDay(now()), on = active(campaigns, game, day); if (!on || on.id !== c) throw new Fail('not_found', 404);
      await store.put(`pub/${on.id}/${day}~${game}~${kind}~${letters(10)}.json`, {}, { days: 400 }); return { ok: true };
    },
    /** A run has been played. `country` is given by the host, never by the page. Nothing says who played. */
    async run({ game, lang, mode, country }) {
      if (game === undefined) throw new Fail('bad_request'); gameOf(game); if (!LANGS.includes(lang) || !['main', 'souris'].includes(mode)) throw new Fail('bad_request');
      await store.put(`parties/${parisDay(now())}/${game}~${/^[A-Z]{2}$/.test(country || '') ? country : 'ZZ'}~${lang}~${mode}~${letters(10)}.json`, {}, { days: 400 }); return { ok: true };
    },
    /** For the owner: the runs of each day, by game, country, language, hand or mouse. A day that is over is added up once into a single file, and its small files go. */
    async admin({ key: k }) {
      if (!same(crypto.createHash('sha256').update(String(k || '')).digest('hex'), admin)) throw new Fail('not_found', 404); const m = memo.get('admin'); if (m && now() - m.at < 15e3) return m.list;
      const today = parisDay(now()), yesterday = shift(today, -1), raw = {}, done = (await store.list('parties-jour/')).map((p) => p.slice(13, 21)), days = {}; for (const p of await store.list('parties/')) (raw[p.split('/')[1]] ||= []).push(p);
      const add = (ps) => { const o = {}; for (const p of ps) { const q = p.split('/')[2].split('~').slice(0, 4).join('~'); o[q] = (o[q] || 0) + 1; } return o; }, past = Object.keys(raw).filter((d) => d < yesterday).sort(), some = past.slice(0, 20);
      for (const d of some) { if (!done.includes(d)) { await store.put(`parties-jour/${d}.json`, add(raw[d])); done.push(d); } await store.del(raw[d]); delete raw[d]; } // already added up: an earlier try stopped before tidying
      for (const d of Object.keys(raw)) if (!done.includes(d)) days[d] = add(raw[d]); const old = done.filter((d) => d > shift(today, -730)); for (let i = 0; i < old.length; i += 40) await Promise.all(old.slice(i, i + 40).map(async (d) => { sums.has(d) || sums.set(d, (await store.get(`parties-jour/${d}.json`)) || {}); days[d] = sums.get(d); }));
      const list = { today, days, more: past.length > some.length }; memo.set('admin', { at: now(), list }); return list;
    },
    /** What a brand may read with its key: how many runs and clicks, by day and by game. */
    async bilan({ c, key: k }) {
      const on = campaigns.find((x) => x.id === c), h = crypto.createHash('sha256').update(String(k || '')).digest('hex'); if (!on || !same(h, on.key)) throw new Fail('not_found', 404); const m = memo.get(`pub/${c}`); if (m && now() - m.at < 6e4) return m.list;
      const days = {}, games = {}, sum = { partie: 0, clic: 0 }; for (const p of await store.list(`pub/${on.id}/`)) { const [day, game, kind] = p.split('/')[2].split('~'); if (!(kind in sum)) continue; sum[kind]++; (days[day] ||= { partie: 0, clic: 0 })[kind]++; (games[game] ||= { partie: 0, clic: 0 })[kind]++; } const list = { name: on.name, from: on.from, to: on.to, sum, days, games }; memo.set(`pub/${c}`, { at: now(), list }); return list;
    },

    async remove({ code }) {
      const p = await auth(code), all = (await Promise.all(Object.values(GAMES).map((g) => store.list(`${g.dir}/`)))).flat().filter((x) => entry(x).id === p.id);
      await store.del([...all, ...(await oldCastles(p)), await nameFile(p.name), `players/${p.id}.json`]); memo.clear(); return { removed: true };
    },
  };
}
