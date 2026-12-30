// The castles built by players. One castle per account; building a new one replaces it. A castle goes in only with the moves of its own author bringing it down.
// Everything a list must show is written in the names of the files, so that one listing is enough.
import { checkCastle, readCastle, writeCastle, looksHuman, replayWith, siegeOf, SAMPLE, TICK } from '../src/chateau-run.js';
const LIFE = 365, b64 = (s) => Buffer.from(s).toString('base64url'), un = (s) => Buffer.from(s, 'base64url').toString();
const siegeRules = (code) => ({ replay: replayWith(() => siegeOf(code)), looksHuman, SAMPLE, TICK });

export function createCastles({ store, now, auth, checkRun, Fail }) {
  let memo = null;
  const castleFile = (p, id, code) => `castles/${p.id}/${id}~${now()}~${b64(p.name)}~${code}.json`, siegeFile = (castle, p, won, shots, secs) => `sieges/${castle}/${p.id}~${won ? 1 : 0}~${shots}~${Math.round(secs)}~${now()}~${b64(p.name)}.json`;
  const castle = (path) => { const [, owner, f] = path.split('/'), [id, at, n, code] = f.replace('.json', '').split('~'); return { path, owner, id, at: +at, n: un(n), code }; }, siege = (path) => { const [, id, f] = path.split('/'), [who, won, shots, secs, at, n] = f.replace('.json', '').split('~'); return { path, id, who, won: won === '1', shots: +shots, secs: +secs, at: +at, n: un(n) }; };
  /** Every castle with what happened to it. Read again after ten seconds. */
  async function all(fresh = false) {
    if (memo && !fresh && now() - memo.at < 1e4) return memo.list; const [c, s] = await Promise.all([store.list('castles/'), store.list('sieges/')]), by = new Map(); for (const path of c) { const k = castle(path); k.sieges = []; by.set(k.id, k); } for (const path of s) { const k = siege(path); by.get(k.id)?.sieges.push(k); }
    const seen = new Set(), list = [...by.values()].sort((a, b) => b.at - a.at).filter((k) => !seen.has(k.owner) && seen.add(k.owner)); memo = { at: now(), list }; return list;
  }
  const show = (k) => { const tries = new Set(k.sieges.map((s) => s.who)).size, falls = new Set(k.sieges.filter((s) => s.won).map((s) => s.who)).size; return { id: k.id, n: k.n, code: k.code, at: k.at, tries, falls }; };
  return {
    /** The castles one can attack: at most 300, the newest and the ones that hold best. id: the castle of a link, always in the list, even put online a second ago. */
    async castles({ id } = {}) { let k = await all(); if (typeof id === 'string' && /^\w{6,24}$/.test(id) && !k.some((x) => x.id === id) && now() - memo.at > 1000) k = await all(true); const l = k.map(show), asked = l.filter((x) => x.id === id), best = [...l].sort((a, b) => b.tries - b.falls - (a.tries - a.falls)).slice(0, 100), ids = new Set(best.map((k) => k.id)); const out = [...best, ...l.filter((k) => !ids.has(k.id)).slice(0, 200)]; return { castles: [...asked.filter((x) => !out.includes(x)), ...out], total: l.length }; },
    /** My castle, and who came. */
    async mycastle({ code }) { const p = await auth(code), l = await all(true), k = l.find((x) => x.owner === p.id), done = [...new Set(l.flatMap((x) => x.sieges.filter((s) => s.who === p.id && s.won).map((s) => s.id)))]; if (!k) return { castle: null, done }; const has = new Map(l.map((x) => [x.owner, x.id])), won = new Map(); for (const s of [...k.sieges].sort((a, b) => a.at - b.at)) { const w = won.get(s.who); if (!w || (s.won && !w.won)) won.set(s.who, s); } return { castle: { ...show(k), visits: [...won.values()].sort((a, b) => b.at - a.at).slice(0, 30).map((s) => ({ n: s.n, won: s.won, shots: s.shots, at: s.at, castle: has.get(s.who) || null })) }, done }; },
    /** Puts my castle online: `moves` is the run in which I bring it down myself. */
    async build({ code, ticket, moves, castle: text }) {
      const p = await auth(code), pieces = typeof text === 'string' && text.length <= 120 && text.length % 4 === 0 ? readCastle(text) : null; if (!pieces || checkCastle(pieces) || writeCastle(pieces) !== text) throw new Fail('castle_wrong'); const S = await checkRun({ ticket, moves, rules: siegeRules(text) }); if (S.siege.moved > 0.25) throw new Fail('castle_wrong'); if (!S.won) throw new Fail('castle_holds');
      const old = (await store.list(`castles/${p.id}/`)).map(castle), id = `${p.id}${now().toString(36)}`; await store.put(castleFile(p, id, text), {}, { days: LIFE }); const gone = [...old.map((k) => k.path), ...(await Promise.all(old.map((k) => store.list(`sieges/${k.id}/`)))).flat()]; if (gone.length) await store.del(gone); memo = null; return { id };
    },
    /** Tells how an attack ended. One line per player and castle: the first win stays. */
    async siege({ code, ticket, moves, id }) {
      const p = await auth(code), k = (await all()).find((x) => x.id === id) || (await all(true)).find((x) => x.id === id); if (!k) throw new Fail('castle_gone', 404); if (k.owner === p.id) throw new Fail('castle_mine'); const S = await checkRun({ ticket, moves, rules: siegeRules(k.code) }), before = (await store.list(`sieges/${k.id}/${p.id}~`)).map(siege);
      if (!before.some((s) => s.won || !S.won)) { const f = siegeFile(k.id, p, S.won, S.shot, S.t); await store.put(f, {}, { days: LIFE }); if (before.length) await store.del(before.map((s) => s.path)); k.sieges = [...k.sieges.filter((s) => s.who !== p.id), siege(f)]; } return { won: S.won, ...show(k) };
    },
    /** Everything that names this player. */
    async files(p) { const mine = await store.list(`castles/${p.id}/`), s = (await store.list('sieges/')).filter((x) => siege(x).who === p.id || mine.some((m) => castle(m).id === siege(x).id)); memo = null; return [...mine, ...s]; },
  };
}
