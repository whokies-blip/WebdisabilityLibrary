// "Order up!": the rules, without camera or screen. A customer says what they want; the hand points at the keys of a till, a pinch presses.
// The till is 16 wide and 10 high, from its top left corner: a move of the hand is a place on it, so the server can press the same keys again.
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
import { DISHES, PLACES, COINS } from './caisse-menu.js';
import { PEOPLE } from './deco-people.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const W = 16, H = 10, RULES = { hearts: 3, places: 5, shift: 6, open: 3.2, enter: 0.7, served: 0.95, gone: 1.5, lines: 7, mult: 5 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WHO = PEOPLE.map((p) => p.id), mix = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- What the customers ask for. k: how many dishes; q: at most how many of each; o: how many extras; g: how many people at the table.
// no: a dish they do NOT want; fix: they correct themselves; change: they change their mind later; fade: they say it once; shuffle: the keys have moved; pay: give the change; same: "the same for me"; big: the last one of a shift.
const STEPS = [
  { k: 1 }, { k: 2 }, { k: 2, q: 2 }, { k: 3, q: 2 }, { k: 3, q: 3, no: 1 }, { k: 5, q: 3, big: 1 },
  { k: 2 }, { k: 2, o: 1 }, { k: 3, o: 1, q: 2 }, { k: 3, q: 2, fix: 1 }, { k: 3, o: 2, no: 1 }, { k: 5, o: 2, q: 2, big: 1 },
  { k: 2, pay: 1 }, { k: 3, change: 1 }, { k: 3, o: 2, no: 1, q: 2 }, { k: 3, change: 1, pay: 1 }, { k: 4, q: 3, fix: 1, o: 1 }, { k: 5, o: 2, change: 1, pay: 1, big: 1 },
  { k: 2, q: 2, fade: 1 }, { k: 3, q: 2, fade: 1 }, { k: 3, q: 2, o: 1, shuffle: 1 }, { k: 3, o: 2, fade: 1 }, { k: 4, q: 3, fix: 1, shuffle: 1 }, { k: 5, q: 3, o: 1, fade: 1, shuffle: 1, big: 1 },
  { g: 2, k: 1, same: 1 }, { g: 2, k: 2, pay: 1 }, { k: 4, change: 1, no: 1 }, { g: 2, k: 2, same: 1, fade: 1 }, { g: 3, k: 1, same: 1, pay: 1 }, { g: 3, k: 2, same: 1, change: 1, pay: 1, big: 1 },
];
/** How long one gesture may take, from the first customer to the thirtieth, then less and less. */
export const paceOf = (n) => 2.75 - 1.75 * (Math.min(n, 30) / 30) ** 0.62;
export const keyOf = (id, opts) => id + (opts.length ? '+' + [...opts].sort().join('') : '');
export const placeOf = (n, seed = 0) => (n < 30 ? Math.floor(n / RULES.shift) : (Math.floor(n / RULES.shift) * 2 + (seed % 5)) % RULES.places);
const crowd = (seed) => { const r = numbers((seed * 41 + 977) >>> 0), a = mix(r, WHO), b = mix(r, WHO); if (a[17] === b[0]) b.push(b.shift()); return [...a, ...b]; };

/** Who comes as customer n. */
export const whoAt = (seed, n) => { const l = crowd(seed); return l[n % l.length]; };
/** The order of customer n: the same for everyone on the same day. */
export function orderFor(seed, n) {
  const r = numbers((seed * 131 + n * 7919 + 4099) >>> 0), int = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = (l) => l[Math.floor(r() * l.length)], place = placeOf(n, seed), P = PLACES[place], last = n % RULES.shift === RULES.shift - 1; let T = STEPS[n];
  if (!T) { const all = mix(r, ['no', 'fix', 'change', 'fade', 'shuffle', 'pay', 'same']).slice(0, last ? 3 : 2), k = last ? 5 : int(3, 4); T = { k, q: 3, o: P.options ? 2 : 0, big: last ? 1 : 0 }; for (const x of all) T[x] = 1; if (T.same) { T.g = 2; T.k = last ? 3 : 2; } }
  const names = crowd(seed), who = names[n % names.length], others = mix(r, WHO.filter((w) => w !== who)), used = new Set(), main = P.options?.page ?? 0; let extras = T.o || 0;
  const dish = (page) => { const l = P.pages[page].dishes.filter((d) => !used.has(d)); if (!l.length) return null; const d = pick(l); used.add(d); return d; };
  const line = (first) => { let id = null; for (let i = 0; i < 9 && !id; i++) id = dish(first ? main : int(0, P.pages.length - 1)); const L = { id, q: T.q && r() < 0.55 ? int(2, T.q) : 1, opts: [] }, O = P.options; if (O && O.one) { if (DISHES[id].cook) L.opts = [int(0, 3)]; } else if (O && extras > 0 && P.pages[main].dishes.includes(id)) { L.opts = [int(0, 3)]; extras--; if (extras > 0 && r() < 0.35) { L.opts = [L.opts[0], (L.opts[0] + int(1, 3)) % 4]; extras--; } } return L; };
  const guests = Array.from({ length: T.g || 1 }, (_, i) => ({ who: i ? others[i - 1] : who, lines: [], same: false }));
  guests.forEach((g, i) => { if (i && T.same && (i === guests.length - 1)) { g.same = true; if (T.k > 1) g.lines = [line(false)]; return; } for (let k = 0; k < T.k; k++) g.lines.push(line(k === 0 || (extras > 1 && !P.options?.one))); });
  const all = guests.flatMap((g) => g.lines), o = { n, who, place, guests, big: !!T.big, no: null, fix: null, change: null, fade: 0, shuffle: null, pay: 0 }; if (T.q && T.q > 1 && all.every((l) => l.q === 1)) all[int(0, all.length - 1)].q = 2;
  if (T.no) { const near = P.pages.find((p) => p.dishes.includes(all[0].id)); o.no = pick(near.dishes.filter((d) => !used.has(d))); if (o.no) used.add(o.no); }
  if (T.fix) { const L = pick(all), was = L.q; L.q = int(2, 3); void was; o.fix = { id: L.id, from: L.q === 2 ? pick([1, 3]) : pick([1, 2]) }; }
  if (T.change) { const free = guests[guests.length - 1].lines.filter((l) => l.id !== o.fix?.id), L = free[free.length - 1]; if (L) { const page = P.pages.find((p) => p.dishes.includes(L.id)), l = page.dishes.filter((d) => !used.has(d) && !DISHES[d].cook); if (l.length) { L.q = 1; const into = pick(l); used.add(into); o.change = { out: L.id, into }; } } }
  if (T.fade) o.fade = 2.6 + 0.85 * all.length + 0.4 * all.reduce((a, l) => a + l.opts.length, 0) + (guests.length > 1 ? 0.8 : 0);
  if (T.shuffle) o.shuffle = P.pages.map((p) => mix(r, p.dishes)); if (T.pay) { const sum = Math.max(total(wantOf(o)), total(wantOf(o, true))), up = [10, 20, 50, 100, 200, 500].find((x) => x > sum) || Math.ceil((sum + 1) / 100) * 100; o.pay = up - sum > 60 ? sum + int(3, 28) : up; }
  return o;
}
/** Everything the table wants, as dish+extras → how many. changed: once they changed their mind. */
export function wantOf(o, changed = false) {
  const m = new Map(), add = (id, opts, q) => { const k = keyOf(id, opts); m.set(k, (m.get(k) || 0) + q); };
  o.guests.forEach((g, i) => { for (const list of g.same ? [o.guests[i - 1].lines, g.lines] : [g.lines]) for (const L of list) { if (changed && o.change && L.id === o.change.out) add(o.change.into, [], L.q); else add(L.id, L.opts, L.q); } }); return m;
}
export const total = (m) => { let s = 0; for (const [k, q] of m) s += DISHES[k.split('+')[0]].price * q; return s; };
export const giveBack = (v) => { const l = []; for (const c of COINS) while (v >= c) { l.push(c); v -= c; } return l; };
/** The fewest gestures an order takes. */
export function gestures(o) {
  const P = PLACES[o.place], pages = new Set(); let n = 1; for (const [k, q] of wantOf(o, !!o.change)) { const [id, opts = ''] = k.split('+'); n += q + opts.length; pages.add(P.pages.findIndex((p) => p.dishes.includes(id))); } n += pages.size - (pages.has(0) ? 1 : 0); if (o.change) n += 2; if (o.pay) n += 1 + giveBack(o.pay - total(wantOf(o, !!o.change))).length; return n;
}
export const patience = (o) => { const L = o.guests.reduce((a, g) => a + g.lines.length + (g.same ? 1 : 0), 0); return (2.2 + 0.5 * L + (o.no ? 0.5 : 0) + (o.fix ? 0.6 : 0) + (o.change ? 1.4 : 0) + (o.shuffle ? 1.4 : 0) + (o.pay ? 2.4 : 0) + gestures(o) * paceOf(o.n) + Math.max(0, 4 - o.n) * 1.5) * 0.97 ** Math.max(0, o.n - 29); };

// ---- The keys. A key: { k: what it is, x, y: its middle, w, h, ... }
const X0 = 0.25, X1 = 10.55, R0 = 10.85, R1 = 15.75, box = (k, a, b, c, d, more) => ({ k, x: (a + c) / 2, y: (b + d) / 2, w: c - a, h: d - b, ...more });
export function keysOf(S) {
  const l = [], P = PLACES[S.order.place], G = 0.15;
  if (S.phase === 'pay') COINS.forEach((v, i) => { const w = (X1 - X0 + G) / 3, a = X0 + (i % 3) * w, b = 4.1 + Math.floor(i / 3) * 2.9; l.push(box('coin', a, b, a + w - G, b + 2.75, { v })); });
  else {
    const many = P.pages.length > 1, dishes = S.order.shuffle ? S.order.shuffle[S.page] : P.pages[S.page].dishes, w = (X1 - X0 + G) / 4, top = many ? 2.55 : 1.05, h = many ? 2.9 : 2.97;
    if (many) P.pages.forEach((p, i) => { const q = (X1 - X0 + G) / P.pages.length, a = X0 + i * q; l.push(box('tab', a, 1.05, a + q - G, 2.4, { i })); });
    dishes.forEach((id, i) => { const a = X0 + (i % 4) * w, b = top + Math.floor(i / 4) * h; l.push(box('dish', a, b, a + w - G, b + h - G, { id })); });
    if (P.options && P.options.page === S.page) P.options.list.forEach((o, i) => { const a = X0 + i * w; l.push(box('opt', a, 8.35, a + w - G, 9.8, { i })); });
    S.ticket.forEach((L, i) => l.push(box('line', R0, 1.05 + i * 0.8, R1, 1.05 + i * 0.8 + 0.77, { i }))); if (S.order.fade) l.push(box('again', R0, 6.7, R1, 7.5));
  }
  l.push(box('back', R0, 8.2, 12.5, 9.8)); l.push(box('send', 12.65, 8.2, R1, 9.8)); return l;
}
const far = (q, x, y) => Math.max(0, Math.abs(x - q.x) - q.w / 2, Math.abs(y - q.y) - q.h / 2), nameOf = (q) => q.k + (q.id ?? q.i ?? q.v ?? '');

export function createRun({ seed = 1, onEvent = () => {}, from = 0 } = {}) {
  const S = { seed, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: true, phase: 'open', wait: 0, order: null, time: 1, left: 1, clock: 0, page: 0, ticket: [], cur: -1, given: [], keys: [], hot: null, seen: true, said: 0, changed: false, errs: 0, wrong: null, version: 0, presses: 0, leaps: 0, stats: { served: 0, perfect: 0, row: 0, fast: 0, paid: 0, dishes: 0, kings: 0, places: 0 } };
  let was = true, row = 0, typed = 0, lastX = 0, lastY = 0, lastT = -9; const fresh = () => { S.keys = keysOf(S); S.version++; if (S.hot) S.hot = S.keys.find((q) => nameOf(q) === nameOf(S.hot)) || null; };
  function enter(open) { S.order = orderFor(seed, S.n); S.zone = S.order.place; S.time = S.left = patience(S.order); S.page = 0; S.ticket = []; S.cur = -1; S.given = []; S.changed = false; S.errs = 0; S.wrong = null; S.clock = 0; typed = 0; S.seen = true; S.said = 0; S.busy = true; S.phase = open ? 'open' : 'enter'; S.wait = open ? RULES.open : RULES.enter; fresh(); if (open) onEvent('open', { place: S.zone, n: S.n }); onEvent('customer', S.order); }
  S.want = () => wantOf(S.order, S.changed); S.total = () => S.ticket.reduce((a, L) => a + DISHES[L.id].price * L.q, 0); S.due = () => S.order.pay - total(S.want()); S.back = () => S.given.reduce((a, b) => a + b, 0);
  const lose = () => { S.lives--; S.mult = 1; row = 0; S.phase = 'gone'; S.wait = RULES.gone; S.busy = true; onEvent('left', { who: S.order.who, lives: S.lives }); if (S.lives <= 0) { S.over = true; S.busy = false; onEvent('over', { who: S.order.who, n: S.n, d: S.dist }); } };
  function done() {
    const o = S.order, units = [...S.want().values()].reduce((a, b) => a + b, 0), part = clamp(S.left / S.time, 0, 1), clean = !S.errs, gain = Math.round((150 * units + 1000 * part + (o.pay ? 300 : 0) + (o.big ? 1000 : 0) + 20 * S.n) * S.mult), fast = part > 0.5; S.score += gain; S.dist++; S.stats.served++; S.stats.dishes += units; if (o.pay) S.stats.paid++; if (fast) S.stats.fast++;
    if (clean) { S.stats.perfect++; row++; S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(RULES.mult, S.mult + 1); } else { row = 0; } let life = false; if (o.big) { S.stats.places++; if (S.lives < RULES.hearts) { S.lives++; life = true; } } S.phase = 'served'; S.wait = RULES.served; S.busy = true; onEvent('served', { gain, clean, fast, life, big: o.big, who: o.who, row, left: part });
  }
  function bad(d) { S.errs++; S.mult = 1; row = 0; S.left -= 1 + S.time * 0.08; S.wrong = { t: 1.6, ...d }; S.version++; onEvent('wrong', S.wrong); }
  function send() {
    if (S.phase === 'pay') { const due = S.due(), b = S.back(); if (b === due) return done(); S.given = []; fresh(); return bad({ over: b - due, extra: [], missing: 0 }); }
    if (!S.ticket.length) return onEvent('nope', {}); const want = S.want(), have = new Map(), extra = []; for (const L of S.ticket) { const k = keyOf(L.id, L.opts); have.set(k, (have.get(k) || 0) + L.q); } S.ticket.forEach((L, i) => { const k = keyOf(L.id, L.opts); if ((have.get(k) || 0) > (want.get(k) || 0)) extra.push(i); }); let missing = 0; for (const [k, q] of want) missing += Math.max(0, q - (have.get(k) || 0));
    if (extra.length || missing) return bad({ extra, missing }); if (S.order.pay) { S.phase = 'pay'; S.given = []; S.hot = null; fresh(); return onEvent('pay', { due: S.due() }); } done();
  }
  function press(q) {
    S.presses++; const O = PLACES[S.order.place].options; onEvent('press', q);
    if (q.k === 'tab') { if (S.page !== q.i) { S.page = q.i; fresh(); onEvent('tab', q); } }
    else if (q.k === 'dish') { let i = S.cur >= 0 && S.ticket[S.cur]?.id === q.id && !S.ticket[S.cur].opts.length ? S.cur : S.ticket.findIndex((L) => L.id === q.id && !L.opts.length); if (i < 0) { if (S.ticket.length >= RULES.lines) return onEvent('nope', q); S.ticket.push({ id: q.id, opts: [], q: 1 }); i = S.ticket.length - 1; } else if (S.ticket[i].q >= 9) return onEvent('nope', q); else S.ticket[i].q++; S.cur = i; S.wrong = null; fresh(); onEvent('add', { id: q.id, key: q }); }
    else if (q.k === 'opt') { const L = S.ticket[S.cur]; if (!L || !(O.one ? DISHES[L.id].cook : PLACES[S.order.place].pages[O.page].dishes.includes(L.id))) return onEvent('nope', q); L.opts = L.opts.includes(q.i) ? L.opts.filter((v) => v !== q.i) : O.one ? [q.i] : [...L.opts, q.i]; const k = keyOf(L.id, L.opts), twin = S.ticket.findIndex((l) => l !== L && keyOf(l.id, l.opts) === k); if (twin >= 0) { S.ticket[twin].q += L.q; S.ticket.splice(S.cur, 1); S.cur = S.ticket.findIndex((l) => keyOf(l.id, l.opts) === k); } S.wrong = null; fresh(); onEvent('opt', { i: q.i, on: L.opts.includes(q.i) }); }
    else if (q.k === 'line' || (q.k === 'back' && S.phase === 'order')) { const i = q.k === 'line' ? q.i : S.cur >= 0 ? S.cur : S.ticket.length - 1, L = S.ticket[i]; if (!L) return onEvent('nope', q); if (--L.q <= 0) S.ticket.splice(i, 1); S.cur = S.ticket.length ? Math.min(i, S.ticket.length - 1) : -1; S.wrong = null; fresh(); onEvent('cut', { id: L.id }); }
    else if (q.k === 'back') { if (!S.given.length) return onEvent('nope', q); S.given.pop(); fresh(); onEvent('cut', {}); }
    else if (q.k === 'coin') { if (S.given.length >= 14) return onEvent('nope', q); S.given.push(q.v); S.wrong = null; fresh(); onEvent('coin', q); }
    else if (q.k === 'again') { if (S.seen) return; S.seen = true; S.said = Math.max(0, S.order.fade - 2.4); S.left -= S.time * 0.06; S.version++; onEvent('again', {}); }
    else if (q.k === 'send') send();
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; if (S.wrong && (S.wrong.t -= dt) <= 0) { S.wrong = null; S.version++; }
    if (S.wait > 0) { S.wait -= dt; was = true; S.hot = null; if (S.wait <= 0) { if (S.phase === 'open') { S.phase = 'enter'; S.wait = RULES.enter; } else if (S.phase === 'enter') { S.phase = 'order'; S.busy = false; onEvent('order', S.order); } else { S.n++; enter(S.n % RULES.shift === 0); } } return; }
    S.clock += dt; S.left -= dt; if (S.phase === 'order') { S.said += dt; if (S.order.fade && S.seen && S.said >= S.order.fade) { S.seen = false; S.version++; onEvent('hide', {}); } if (S.order.change && !S.changed && ((S.ticket.some((L) => L.id === S.order.change.out) && (typed += dt) > 0.5) || S.clock > S.time * 0.4)) { // just after their dish was keyed in, of course
      S.changed = true; S.seen = true; S.said = 0; S.version++; onEvent('change', S.order.change); } }
    if (S.left <= 0) return lose();
    const x = clamp(m.x, -1, W + 1), y = clamp(m.y, -1, H + 1); if (m.away) { S.hot = null; was = true; return; } let best = S.hot, d = best ? far(best, x, y) - 0.22 : 0.5; for (const q of S.keys) { const v = far(q, x, y); if (v < d) { d = v; best = q; } } S.hot = best && d < 0.5 ? best : null;
    if (m.on && !was && S.hot) { const j = Math.hypot(x - lastX, y - lastY); if (j > 2.5 && S.t - lastT < 0.12) S.leaps++; lastX = x; lastY = y; lastT = S.t; press(S.hot); } was = m.on;
  };
  enter(true); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun), looksHuman = (S) => S.leaps <= 3 && S.presses <= 8 + S.t * 4.5;

/** The next key to press to give the table what it wants, or nothing. */
export function nextKey(S) {
    const K = S.keys, find = (k, v) => K.find((q) => q.k === k && (v === undefined || (q.id ?? q.i ?? q.v) === v)); if (S.phase === 'pay') { const due = S.due() - S.back(); return due < 0 ? find('back') : due === 0 ? find('send') : find('coin', giveBack(due)[0]); }
    const want = S.want(), P = PLACES[S.order.place], left = new Map(want); for (let i = 0; i < S.ticket.length; i++) { const L = S.ticket[i], k = keyOf(L.id, L.opts), v = left.get(k) || 0; if (v >= L.q) { left.set(k, v - L.q); continue; } if (i === S.cur && !L.opts.length && !left.get(L.id) && [...left].some(([q, c]) => c > L.q && q.startsWith(L.id + '+')) && find('dish', L.id)) return find('dish', L.id); if (i === S.cur && !L.opts.length) { const to = [...left].find(([q, c]) => c >= L.q && q.startsWith(L.id + '+')); if (to) { const o = find('opt', +to[0].split('+')[1][0]); if (o) return o; } } if (i === S.cur && L.opts.length) { const to = [...left].find(([q, c]) => c >= L.q && q.startsWith(L.id + '+') && L.opts.every((v) => q.split('+')[1].includes(String(v)))); if (to) { const o = find('opt', [...to[0].split('+')[1]].map(Number).find((v) => !L.opts.includes(v))); if (o) return o; } } if (i === S.cur && [...left].some(([q, c]) => c > L.q && q.split('+')[0] === L.id) && !L.opts.length) return find('dish', L.id) || find('tab', P.pages.findIndex((p) => p.dishes.includes(L.id))); return find('line', i); }
    const todo = [...left].filter(([, q]) => q > 0).map(([k]) => k.split('+')[0]); if (!todo.length) return find('send'); const here = todo.find((id) => find('dish', id)); return here ? find('dish', here) : find('tab', P.pages.findIndex((p) => p.dishes.includes(todo[0])));
  }
/** Plays by itself. read: seconds to take in an order; go: seconds to reach and press a key; slip: how often the wrong key is pressed. */
export function createPilot({ skill = 0.9, seed = 5, read = 1.5 - skill, go = 1.05 - 0.55 * skill, slip = 0 } = {}) {
  const r = numbers(seed * 97 + 13); let x = 5, y = 6, n = -1, mind = 0, move = null, down = 0, phase = '', noted = false; const out = { x, y, on: false, act: false, away: false };
  return (S, dt) => {
    out.act = false; out.on = down > 0; if (S.phase !== phase || S.n !== n) { if (S.n !== n || S.phase === 'pay') { const o = S.order; mind = read * (S.phase === 'pay' ? 0.9 : 0.5 + 0.28 * o.guests.reduce((a, g) => a + g.lines.length, 0) + (o.shuffle ? 0.6 : 0) + (o.fix || o.no ? 0.3 : 0)); } n = S.n; phase = S.phase; noted = false; move = null; }
    if (S.changed && !noted) { noted = true; mind = Math.max(mind, read * 0.7); move = null; } if (S.phase !== 'order' && S.phase !== 'pay') { down = 0; out.on = false; const q = 1 - Math.exp(-dt * 2); x += (5.4 - x) * q; y += (6 - y) * q; out.x = x; out.y = y; return out; }
    if (down > 0) { down -= dt; out.on = down > 0; return out; } if (mind > 0) { mind -= dt; out.x = x; out.y = y; return out; }
    if (!move) { let q = nextKey(S); if (!q) return out; if (slip && r() < slip && q.k === 'dish') { const l = S.keys.filter((k) => k.k === 'dish' && k !== q); q = l[Math.floor(r() * l.length)]; } const tx = q.x + (r() - 0.5) * q.w * 0.3, ty = q.y + (r() - 0.5) * q.h * 0.3, d = Math.hypot(tx - x, ty - y); move = { x0: x, y0: y, tx, ty, t: 0, T: Math.max(0.12, (go - 0.16) * (0.55 + 0.09 * d) * (0.85 + 0.3 * r())) }; }
    move.t += dt; const u = clamp(move.t / move.T, 0, 1), e = u * u * u * (10 - 15 * u + 6 * u * u); x = move.x0 + (move.tx - move.x0) * e; y = move.y0 + (move.ty - move.y0) * e; out.x = x; out.y = y; if (u >= 1) { down = 0.1; out.on = true; move = null; mind = 0.06; } return out;
  };
}
