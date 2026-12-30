// Brings everyone to the same arena. The host may start several machines; a note in the store says which one runs the arena.
// A player who reaches another machine is told so, and the page knocks again until it gets to the right one.
import crypto from 'node:crypto';
import { ARENA, createArena } from './arena.js';
import { unpackPath } from '../src/serpent-wire.js';
const HOME = 'arena/home.json', KNOCKS = 16, STAY = 760e3; // STAY: the host cuts a connection after 800 s

export function createHost({ store, nameOf = async () => '', secret = async () => 'local', now = Date.now, later = setTimeout, every = setInterval, stay = STAY }) {
  const arena = createArena(), since = now(); let home = null, read = 0, asking = null, timer = null, beatT = 0, mine = false;
  const sign = async (text) => crypto.createHmac('sha256', await secret()).update('arena ' + text).digest('hex').slice(0, 32), fresh = (h) => h && now() - h.at < ARENA.home;
  const look = () => { if (now() - read < 2500) return Promise.resolve(home); return (asking ??= Promise.resolve(store.get(HOME)).then((h) => { home = h; read = now(); return h; }, () => home).finally(() => { asking = null; })); };
  const note = async (at = now()) => { home = { code: arena.code, at, since, full: arena.full(), people: arena.people() }; read = now(); try { await store.put(HOME, home, { days: 1 }); } catch (e) { console.warn('arena note', e?.name); } };
  async function beat() { read = 0; const h = await look(); if (fresh(h) && h.code !== arena.code && !h.full && !(h.since > since)) { mine = false; for (const p of [...arena.players]) if (!p.gone_) moveOn(p); return; } if (!fresh(h) || h.code === arena.code || h.since > since) { mine = true; await note(); } }
  /** Sends a player to knock again, with a signed note of how long their snake is: before the host cuts the line, or when two arenas opened at the same moment. */
  async function moveOn(p) {
    const link = p.link; if (link.shut) return; const l = p.S ? Math.round(arena.total(p.S) * 10) / 10 : 0, at = now(); if (p.S) { p.S.player = null; p.S.alive = false; arena.snakes.delete(p.S.id); p.S = null; } arena.forget(p); p.left = true; link.send(JSON.stringify({ t: 'move', pass: l ? `${l}_${at}_${await sign(`${l}_${at}`)}` : '' })); link.close();
  }
  function run() { if (timer) return; timer = every(() => { arena.advance(); if (now() - beatT > ARENA.beat && arena.people()) { beatT = now() - Math.random() * 2500; beat(); } if (!arena.players.size) { clearInterval(timer); timer = null; if (mine) { mine = false; note(0); } } }, ARENA.tick); timer.unref?.(); }
  /** Should a newcomer play here? */
  async function here({ arena: wanted, knock = 0 }) {
    if (wanted) return wanted === arena.code && !arena.full(); const h = await look(); if (fresh(h) && h.code !== arena.code && !h.full && knock < KNOCKS) return false; if (arena.full()) return knock >= KNOCKS && arena.people() < ARENA.full * 1.3;
    if (!mine && (!fresh(h) || h.code === arena.code)) { mine = true; beatT = now() - ARENA.beat + 1500 + Math.random() * 1000; note(); } return true;
  }
  function connect(link) {
    let p = null, busy = false, t0 = now(), count = 0; const say = (m) => link.send(JSON.stringify(m)), away = (why = 'elsewhere') => { say({ t: why, code: arena.code }); link.close(); };
    const limit = () => later(() => { if (p && p.link === link && !p.left) moveOn(p); }, stay).unref?.();
    const ACT = {
      async hello(m) {
        if (!(await here(m))) return away(); let len; if (typeof m.pass === 'string') { const [l, at, mac] = m.pass.split('_'); if (mac === (await sign(`${l}_${at}`)) && now() - +at < 3e4) len = +l; } let name = ''; if (m.code) { try { name = await nameOf(m.code); } catch { /* plays as a guest */ } }
        if (link.shut) return; p = arena.enter(link, { name, vw: m.vw, vh: m.vh, len }); run(); limit();
      },
      async back(m) { const q = [...arena.players].find((x) => x.key === m.key); if (!q) return away(); const old = q.link; q.link = link; q.gone_ = false; p = q; old.shut = true; old.close(); if (p.S) p.S.heard = arena.t; arena.hello(p); run(); limit(); },
      async spawn() { if (p.S || p.left) return; if (!(await here({}))) { arena.forget(p); p = null; return away(); } if (p && !p.S && !link.shut) arena.begin(p); },
      async view(m) { p.vw = Math.max(5, Math.min(20, +m.vw || 14)); p.vh = Math.max(5, Math.min(20, +m.vh || 8)); },
    };
    return {
      async message(data, binary) {
        const s = now(); if (s - t0 > 1000) { t0 = s; count = 0; } if (++count > ARENA.rate) return link.close(); if (binary) { if (p && p.link === link) { const path = unpackPath(data); if (path) arena.feed(p, path); } return; }
        let m = null; try { m = JSON.parse(data.toString()); } catch { return; } if (!m || !Object.hasOwn(ACT, m.t) || busy || (['hello', 'back'].includes(m.t) ? !!p : !p || p.link !== link)) return; busy = true; try { await ACT[m.t](m); } catch (e) { console.error('arena', e?.name, e?.message); link.close(); } busy = false;
      },
      gone() { link.shut = true; if (!p || p.link !== link) return; if (p.S) { p.gone_ = true; p.S.heard = arena.t; } else arena.forget(p); },
    };
  }
  return { arena, connect, get mine() { return mine; } };
}

/** Puts the arena behind a web socket server (package ws). */
export function serveArena(wss, host) {
  wss.on('connection', (ws, req) => {
    const at = req.headers['x-forwarded-host'] || req.headers.host; let ok = false; try { ok = new URL(req.headers.origin).host === at; } catch { /* not a page */ } if (!ok) return ws.close(1008); // only the pages of this site
    const seat = host.connect({ send: (m) => { if (ws.readyState === 1) ws.send(m); }, close: () => setTimeout(() => ws.close(1000), 20), busy: () => ws.bufferedAmount > 60000 }); let alive = true;
    const beat = setInterval(() => { if (!alive) return ws.terminate(); alive = false; ws.ping(); }, 6000); ws.on('pong', () => { alive = true; }); ws.on('error', () => {}); ws.on('close', () => { clearInterval(beat); seat.gone(); }); ws.on('message', (d, binary) => seat.message(d, binary));
  });
}
