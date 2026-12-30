// "Deco!": the rules, without camera or screen. Somebody moves in with a few wishes; a van brings objects; a closed hand takes one, opening it puts it down.
// The hand tells what it points at with one number (see AT): a place on the floor, on a wall, an object, a table, a crate, a button.
import { ITEMS, HUES } from './deco-items.js';
import { PEOPLE } from './deco-people.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const AT = { back: 40, left: 60, object: 80, support: 150, crate: 220, button: 240, tab: 260, none: 310 }, BUTTON = { van: 0, done: 1, prev: 2, next: 3 }, CRATES = 6, MOST = 60;
export const RULES = { hearts: 3, high: 4.7, grid: 0.25, near: 1.3, space: 2.75, some: 6, arrive: 3.4, visit: 7.5, ready: 0.8, van: 0.45, zones: 4 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), snap = (v, g) => Math.round(v / g) * g, FRONT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const PAINTS = ITEMS.filter((i) => i.kind === 'paint'), FLOORS = ITEMS.filter((i) => i.kind === 'ground');

/** The empty room: its size, a window in the back wall, a door in the left one, its colours. */
export function roomOf(r) { const W = snap(r.in(8, 9.5), 0.5), D = snap(r.in(6.5, 7.5), 0.5), plain = PAINTS.filter((p) => !p.motif && ['blanc', 'creme', 'rose', 'sauge', 'menthe', 'ciel', 'lilas', 'corail', 'moutarde', 'gris'].includes(p.col)); return { W, D, win: { u: snap(r.in(2.2, W - 2.2), 0.25), w: 2.3, y: 2.75, h: 2 }, door: { u: snap(r.in(D * 0.45, D - 1.3), 0.25), w: 1.5, h: 3.4 }, wall: r.pick(plain).id, floor: r.pick(FLOORS).id }; }
export const HOME = { W: 10, D: 8, win: { u: 5, w: 2.6, y: 2.8, h: 2.1 }, door: { u: 6, w: 1.5, h: 3.4 }, wall: PAINTS[1].id, floor: FLOORS[0].id };

// ---- Where things stand
export const itemOf = (p) => ITEMS[p.id], sizeOf = (it, r) => (r % 2 ? [it.d, it.w] : [it.w, it.d]), grounded = (p) => p.kind === 'floor';
/** The ground an object covers: [x0, z0, x1, z1]. Things on tables cover their part of the table, things on walls a thin line. */
export function boxOf(S, p) {
  const it = itemOf(p); if (p.kind === 'wall') return p.wall ? [0, p.u - it.w / 2, 0.25, p.u + it.w / 2] : [p.u - it.w / 2, 0, p.u + it.w / 2, 0.25];
  if (p.kind === 'top') { const s = S.placed.find((q) => q.uid === p.on); if (!s) return [0, 0, 0, 0]; const [cx, cz] = along(s, p.s); return [cx - it.w / 2, cz - it.d / 2, cx + it.w / 2, cz + it.d / 2]; }
  const [w, d] = sizeOf(it, p.r); return [p.x - w / 2, p.z - d / 2, p.x + w / 2, p.z + d / 2];
}
/** The point of a table at s from its middle. */
export const along = (p, s) => (p.r === 0 ? [p.x + s, p.z] : p.r === 1 ? [p.x, p.z - s] : p.r === 2 ? [p.x - s, p.z] : [p.x, p.z + s]);
const cross = (a, b) => a[0] < b[2] - 0.02 && a[2] > b[0] + 0.02 && a[1] < b[3] - 0.02 && a[3] > b[1] + 0.02;
const AROUND = (() => { const l = [[0, 0]]; for (let k = 1; k <= 7; k++) for (let a = -k; a <= k; a++) l.push([a, -k], [a, k], [-k, a], [k, a]); return l.map(([x, z]) => [x * 0.25, z * 0.25, x * x + z * z]).sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]); })();
/** Which way an object looks if nobody turned it: its back to the nearest wall. */
export const lean = (room, x, z) => (x < 2.2 && x < z ? 1 : 0);
/** A free place on the floor, as close as possible to where one points. */
export function fitFloor(S, it, x, z, r, rug = false) {
  const { W, D } = S.room, [w, d] = sizeOf(it, r); if (w > W || d > D) return null; const put = (v, s, L) => clamp(snap(clamp(v, s / 2, L - s / 2) - s / 2, RULES.grid) + s / 2, s / 2, L - s / 2), walls = S.placed.filter((p) => (rug ? p.kind === 'rug' : grounded(p))).map((p) => boxOf(S, p));
  for (const [dx, dz] of AROUND) { const cx = put(x + dx, w, W), cz = put(z + dz, d, D); if (Math.abs(cx - x) > 2.3 + w || Math.abs(cz - z) > 2.3 + d) continue; const b = [cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2]; if (!walls.some((q) => cross(b, q))) return { x: cx, z: cz, r }; } return null;
}
export function fitWall(S, it, wall, u, y) {
  const { W, D, win, door } = S.room, L = wall ? D : W, no = [wall ? [door.u - door.w / 2 - 0.1, 0, door.u + door.w / 2 + 0.1, door.h + 0.1] : [win.u - win.w / 2 - 0.15, win.y - win.h / 2 - 0.15, win.u + win.w / 2 + 0.15, win.y + win.h / 2 + 0.15], ...S.placed.filter((p) => p.kind === 'wall' && p.wall === wall).map((p) => { const q = itemOf(p); return [p.u - q.w / 2, p.y - q.h / 2, p.u + q.w / 2, p.y + q.h / 2]; })];
  for (const [du, dy] of AROUND) { const cu = clamp(snap(u + du * 1.5, 0.125), it.w / 2 + 0.1, L - it.w / 2 - 0.1), cy = clamp(snap(y + dy, 0.125), it.h / 2 + 0.5, RULES.high - it.h / 2 - 0.12), b = [cu - it.w / 2, cy - it.h / 2, cu + it.w / 2, cy + it.h / 2]; if (!no.some((q) => cross(b, q))) return { wall, u: cu, y: cy }; } return null;
}
/** A free place on a table, a shelf, a piano. */
export function fitTop(S, it, on, s) {
  const p = S.placed.find((q) => q.uid === on), t = p && itemOf(p); if (!t?.surf || it.w > t.sw + 0.05) return null; const m = (t.sw - it.w) / 2, there = S.placed.filter((q) => q.on === on).map((q) => [q.s - itemOf(q).w / 2, q.s + itemOf(q).w / 2]);
  for (let k = 0; k <= 30; k++) for (const e of k ? [1, -1] : [1]) { const c = s + e * k * 0.1; if (c < -m - 0.001 || c > m + 0.001) { if (k || m < 0) continue; } const v = clamp(c, -Math.max(0, m), Math.max(0, m)); if (!there.some(([a, b]) => v - it.w / 2 < b - 0.02 && v + it.w / 2 > a + 0.02)) return { on, s: v }; } return null;
}

// ---- What people think of it
/** The side of the largest empty square of floor. */
export function emptySpace(S) { const g = 0.25, nx = Math.round(S.room.W / g), nz = Math.round(S.room.D / g), B = S.placed.filter(grounded).map((p) => boxOf(S, p)); let best = 0, row = new Array(nx).fill(0); for (let j = 0; j < nz; j++) { const now = new Array(nx).fill(0); for (let i = 0; i < nx; i++) { const x = (i + 0.5) * g, z = (j + 0.5) * g; if (B.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) continue; now[i] = i && j ? 1 + Math.min(now[i - 1], row[i], row[i - 1]) : 1; if (now[i] > best) best = now[i]; } row = now; } return best * g; }
const gap = (a, b) => Math.max(0, a[0] - b[2], b[0] - a[2]) + Math.max(0, a[1] - b[3], b[1] - a[3]), mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
/** How a wish is going: { have, goal, ok, bad }. */
export function judge(S, [k, a, b]) {
  const L = S.placed, has = (t) => L.filter((p) => itemOf(p).tags.includes(t)), of = (have, goal) => ({ have: Math.min(have, goal), goal, ok: have >= goal });
  if (k === 'has') return of(has(a).length, 1); if (k === 'many') return of(has(a).length, b); if (k === 'hue') return of(L.filter((p) => itemOf(p).hue === a).length, b); if (k === 'style') return of(L.filter((p) => itemOf(p).style === a).length, b); if (k === 'hang') return of(L.filter((p) => p.kind === 'wall').length, a); if (k === 'walls') return of(ITEMS[S.room.wall].hue === a ? 1 : 0, 1);
  if (k === 'near' || k === 'face') { const A = has(a), B = has(b); let ok = false; for (const p of A) for (const q of B) { if (p === q) continue; const x = boxOf(S, p), y = boxOf(S, q); if (k === 'near') ok ||= gap(x, y) <= RULES.near; else if (p.kind === 'floor') { const [ax, az] = mid(x), [bx, bz] = mid(y), f = FRONT[p.r], dx = bx - ax, dz = bz - az, l = Math.sqrt(dx * dx + dz * dz); ok ||= l > 0.6 && l < 6.5 && (dx * f[0] + dz * f[1]) / l > 0.78; } } return { have: ok ? 2 : (A.length > 0) + (B.length > 0) > 1 ? 1 : Math.min(1, A.length + B.length), goal: 2, ok }; }
  if (k === 'space') { const free = emptySpace(S) >= RULES.space, n = Math.min(L.length, RULES.some); return { have: n, goal: RULES.some, ok: free && n >= RULES.some, bad: !free }; } const bad = L.some((p) => (k === 'nohue' ? itemOf(p).hue === a : itemOf(p).tags.includes(a))), n = Math.min(L.length, RULES.some); return { have: n, goal: RULES.some, ok: !bad && n >= RULES.some, bad };
}
/** The charm of a room, five stars: its colours go together, a style, enough things, of all kinds, and some life. */
export function charm(S) { const L = S.placed.map(itemOf), n = L.length, count = (f) => { const c = {}; for (const i of L) { const k = f(i); if (k) c[k] = (c[k] || 0) + 1; } return Object.values(c).sort((a, b) => b - a); }, calm = L.filter((i) => ['blanc', 'bois', 'noir', 'gris'].includes(i.hue)).length, hues = count((i) => (['blanc', 'bois', 'noir', 'gris'].includes(i.hue) ? null : i.hue)), some = (t) => L.some((i) => i.tags.includes(t)); return [n >= 6 && calm + (hues[0] || 0) + (hues[1] || 0) >= n * 0.75, n >= 6 && (count((i) => i.style)[0] || 0) >= n * 0.5, n >= 10, new Set(L.map((i) => i.cat)).size >= 6, some('plante') && some('lumiere') && L.some((i) => i.kind === 'wall')]; }

// ---- What the van brings
const fits = (w) => { const [k, a, b] = w, t = (x) => (i) => i.tags.includes(x), n = (f, c) => Array(c).fill(f); return k === 'has' ? [t(a)] : k === 'many' ? n(t(a), b) : k === 'hue' ? n((i) => i.hue === a && i.kind !== 'paint' && i.kind !== 'ground', b) : k === 'style' ? n((i) => i.style === a && i.kind !== 'paint' && i.kind !== 'ground', b) : k === 'hang' ? n((i) => i.kind === 'wall', a) : k === 'walls' ? [(i) => i.kind === 'paint' && i.hue === a] : k === 'near' || k === 'face' ? [t(a), t(b)] : []; };
export const hates = (wishes, it) => wishes.some(([k, a]) => (k === 'nohue' ? it.hue === a && it.kind !== 'paint' && it.kind !== 'ground' : k === 'notag' && it.tags.includes(a)));
export function vanOf(r, wishes) {
  const good = [], seen = new Set(), take = (list) => { const l = list.filter((i) => !seen.has(i.id)), i = r.pick(l.length ? l : list); seen.add(i.id); return i; }, cats = [...new Set(ITEMS.map((i) => i.cat))]; let table = false;
  for (const w of wishes) for (const f of fits(w)) { const list = ITEMS.filter((i) => f(i) && !hates(wishes, i)); if (!list.length) continue; const i = take(list); if (i.kind === 'top' && !i.low && !table) { table = true; good.push(take(ITEMS.filter((q) => q.surf && q.kind === 'floor' && !hates(wishes, q)))); } good.push(i); }
  for (let i = good.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [good[i], good[j]] = [good[j], good[i]]; } const out = []; let g = 0; while (out.length < 90) { if (g < good.length && out.length % 5 !== 1 && out.length % 5 !== 4) out.push(good[g++].id); else { const c = r.pick(cats); if (c === 'peinture' && r() < 0.6) continue; out.push(take(ITEMS.filter((i) => i.cat === c)).id); } if (seen.size > 420) seen.clear(); } return out;
}
/** Who comes n-th, with which wishes, and in which room. The same for everyone on one day. */
export function clientOf(seed, n) {
  const order = numbers((seed ^ 0x2bdecaf) >>> 0), list = PEOPLE.map((_, i) => i); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(order() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } const r = numbers(((seed * 41 + n * 7727) ^ 0x51ab1e) >>> 0), who = list[n % list.length], many = n < 1 ? 3 : n < 4 ? 4 : 5, love = PEOPLE[who].love.map((w) => w); for (let i = love.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [love[i], love[j]] = [love[j], love[i]]; }
  const wishes = []; for (const w of love) { if (wishes.length >= many) break; if (wishes.some((q) => clash(q, w))) continue; wishes.push(w); } let time = Math.max(55, 95 - n * 10); for (let k = 4; k < n; k++) time = Math.max(8, time * 0.89); const room = roomOf(r); if (wishes.some(([k, a]) => k === 'walls' && ITEMS[room.wall].hue === a)) room.wall = PAINTS.find((p) => !wishes.some(([k, a]) => k === 'walls' && p.hue === a)).id; return { n, who, wishes, need: Math.max(2, wishes.length - 1), time, room, van: vanOf(r, wishes) };
}
const clash = (p, q) => { const kinds = [p[0], q[0]]; if (p[0] === 'has' && ['has', 'many'].includes(q[0]) && p[1] === q[1]) return true; if (kinds.includes('space') && kinds.some((k) => k === 'hang')) return false; for (const [a, b] of [[p, q], [q, p]]) { if (a[0] === 'nohue' && ['hue', 'walls'].includes(b[0]) && a[1] === b[1]) return true; if (a[0] === 'notag' && b.includes(a[1])) return true; } return false; };

export function createRun({ seed = 1, onEvent = () => {}, from = 0, home = null }) {
  const S = { seed, home: !!home, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: !home, phase: home ? 'work' : 'arrive', wait: 0, left: 0, room: { ...HOME }, placed: [], crates: Array(CRATES).fill(-1), carry: null, client: null, wishes: [], stars: [], ready: 0, van: 0, cat: 0, page: 0, last: null, made: 0, stats: { rooms: 0, wishes: 0, full: 0, charm: 0, items: 0, hang: 0, paint: 0, top: 0, quick: 0, streak: 0 } }; let uid = 1, next = 0, was = false, turned = false, streak = 0;
  const look = (tell = true) => { const old = S.wishes; S.wishes = S.client ? S.client.wishes.map((w) => ({ w, ...judge(S, w) })) : []; S.stars = charm(S); if (tell) S.wishes.forEach((w, i) => { if (w.ok && !old[i]?.ok) onEvent('wish', { i, w }); if (!w.ok && old[i]?.ok) onEvent('unwish', { i, w }); }); };
  const list = () => ITEMS.filter((i) => i.cat === CATS_[S.cat]), fill = () => { const l = list(), pages = Math.max(1, Math.ceil(l.length / CRATES)); S.page = ((S.page % pages) + pages) % pages; S.pages = pages; for (let k = 0; k < CRATES; k++) S.crates[k] = l[S.page * CRATES + k]?.id ?? -1; };
  function arrive() { const C = S.client = clientOf(seed, S.n); S.zone = S.n % RULES.zones; S.room = { ...C.room }; S.placed = []; S.carry = null; S.phase = 'arrive'; S.busy = true; S.wait = RULES.arrive; S.left = C.time; S.ready = 0; S.mult = 1 + Math.min(3, streak); next = CRATES; for (let k = 0; k < CRATES; k++) S.crates[k] = C.van[k]; look(false); onEvent('arrive', C); }
  /** What would happen if the hand opened here. */
  function spot(c, x, y) {
    const it = ITEMS[c.id], floor = x < AT.back - 1; if (it.kind === 'paint') return x < AT.object ? { ok: true, paint: true } : null; if (it.kind === 'ground') return x < AT.object ? { ok: true, ground: true } : null;
    if (it.kind === 'wall') { if (x < AT.back - 1 || x >= AT.object) return null; const left = x >= AT.left - 2, f = fitWall(S, it, left ? 1 : 0, x - (left ? AT.left : AT.back), y); return f && { ok: true, kind: 'wall', ...f }; }
    if (it.kind === 'top' && x >= AT.support && x < AT.crate) { const p = S.placed[Math.round(x - AT.support)], f = p && fitTop(S, it, p.uid, y); return f && { ok: true, kind: 'top', ...f }; }
    if (!floor || (it.kind === 'top' && !it.low)) return null; const r = c.r ?? lean(S.room, x, y), f = fitFloor(S, it, x, y, r, it.kind === 'rug'); return f && { ok: true, kind: it.kind === 'rug' ? 'rug' : 'floor', ...f };
  }
  function grab(x) {
    if (x >= AT.crate && x < AT.crate + CRATES) { const k = Math.round(x - AT.crate), id = S.crates[k]; if (id < 0 || S.van > 0 || (S.placed.length >= MOST && !['paint', 'ground'].includes(ITEMS[id].kind))) return; S.carry = { id, slot: k, kids: [], r: null, spot: null, t: 0 }; onEvent('take', S.carry); return; }
    if (x >= AT.object && x < AT.support - 1) { const p = S.placed[Math.round(x - AT.object)]; if (!p) return; const kids = S.placed.filter((q) => q.on === p.uid); S.placed = S.placed.filter((q) => q !== p && !kids.includes(q)); S.carry = { id: p.id, slot: -1, was: p, kids, r: p.kind === 'floor' || p.kind === 'rug' ? p.r : null, spot: null, t: 0 }; look(); onEvent('take', S.carry); return; }
    const b = Math.round(x - AT.button); if (b === BUTTON.van && !S.home && S.van <= 0) { S.van = RULES.van; for (let k = 0; k < CRATES; k++) S.crates[k] = S.client.van[next++ % S.client.van.length]; onEvent('van', {}); } if (S.home && (b === BUTTON.prev || b === BUTTON.next)) { S.page += b === BUTTON.next ? 1 : -1; fill(); onEvent('page', {}); } if (S.home && b === BUTTON.done) onEvent('photo', {}); if (S.home && x >= AT.tab && x < AT.tab + CATS_.length) { S.cat = Math.round(x - AT.tab); S.page = 0; fill(); onEvent('page', {}); }
  }
  function drop(x) {
    const c = S.carry, s = c.spot, it = ITEMS[c.id]; S.carry = null; const refill = () => { if (c.slot >= 0 && !S.home) S.crates[c.slot] = S.client.van[next++ % S.client.van.length]; };
    if (s?.paint || s?.ground) { S.room[s.paint ? 'wall' : 'floor'] = c.id; refill(); S.stats.paint++; onEvent(s.paint ? 'paint' : 'ground', it); look(); return; }
    if (s) { const { ok, ...at } = s, p = { uid: c.was ? c.was.uid : uid++, id: c.id, ...at }; S.placed.push(p); for (const q of c.kids) S.placed.push(q); if (!c.was) { refill(); S.stats.items++; if (p.kind === 'wall') S.stats.hang++; if (p.kind === 'top') S.stats.top++; } onEvent('put', { p, it, fresh: !c.was }); look(); return; }
    if (c.was && x < AT.crate) { S.placed.push(c.was); for (const q of c.kids) S.placed.push(q); onEvent('back', { it }); look(); return; } onEvent(c.was ? 'bin' : 'back', { it }); look(); // back to the van, with whatever stood on it
  }
  function finish(why) {
    const ok = S.wishes.filter((w) => w.ok).length, all = ok === S.wishes.length, good = ok >= S.client.need, stars = S.stars.filter(Boolean).length; S.mult = 1 + Math.min(3, streak); let gain = 0; if (S.carry) drop(AT.crate); S.phase = 'visit'; S.busy = true; S.wait = RULES.visit; if (good) { gain = (ok * 400 + (all ? 600 : 0) + stars * 200 + (why === 'time' ? 0 : Math.floor(S.left) * 5)) * S.mult; S.score += gain; S.dist++; S.stats.rooms++; S.stats.wishes += ok; if (all) S.stats.full++; S.stats.charm = Math.max(S.stats.charm, stars); if (S.left >= 30 && why !== 'time') S.stats.quick++; streak = all ? streak + 1 : 0; S.stats.streak = Math.max(S.stats.streak, streak); } else { streak = 0; S.lives--; }
    S.last = { n: S.n, who: S.client.who, ok, of: S.wishes.length, all, good, stars, gain, why, need: S.client.need }; onEvent('visit', { ...S.last, lives: S.lives });
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; if (S.van > 0) S.van -= dt; const on = !!m.on, act = !!m.act;
    if (S.phase === 'arrive') { S.wait -= dt; if (on && !was && S.wait < RULES.arrive - 1.2) S.wait = 0; was = on; if (S.wait <= 0) { S.phase = 'work'; S.busy = false; onEvent('go', S.client); } return; }
    if (S.phase === 'visit') { S.wait -= dt; if (on && !was && S.wait < RULES.visit - 3) S.wait = 0; was = on; if (S.wait <= 0) { if (S.lives <= 0) { S.over = true; onEvent('over', { last: S.last, n: S.n }); return; } S.n++; arrive(); } return; }
    if (!S.home) S.left -= dt; if (on && !was) grab(m.x); const c = S.carry; if (c) { c.t += dt; if (act && !turned && on && !['wall', 'paint', 'ground', 'top'].includes(ITEMS[c.id].kind)) { c.r = ((c.spot?.r ?? c.r ?? 0) + 1) % 4; onEvent('turn', c); } if (on) c.spot = m.x >= AT.none ? null : spot(c, m.x, m.y); else drop(m.x); } was = on; turned = act;
    if (S.home) return; S.ready = act && !on && !S.carry && S.placed.length > 2 ? S.ready + dt : Math.max(0, S.ready - dt * 3); if (S.ready >= RULES.ready) finish('thumb'); else if (S.left <= 0) { S.left = 0; finish('time'); }
  };
  S.resume = () => { S.ready = 0; }; S.save = () => ({ v: 1, wall: S.room.wall, floor: S.room.floor, placed: S.placed.map((p) => ({ ...p })) }); S.clear = () => { S.placed = []; look(false); };
  if (home) { S.left = 1; if (Array.isArray(home.placed)) { const okay = home.placed.filter((p) => ITEMS[p.id] && p.kind); S.placed = okay.filter((p) => !p.on || okay.some((q) => q.uid === p.on)).slice(0, MOST); uid = 1 + Math.max(0, ...S.placed.map((p) => p.uid || 0)); if (ITEMS[home.wall]?.kind === 'paint') S.room.wall = home.wall; if (ITEMS[home.floor]?.kind === 'ground') S.room.floor = home.floor; } fill(); look(false); } else arrive(); return S;
}
const CATS_ = [...new Set(ITEMS.map((i) => i.cat))];
export const createRecordedRun = recorded(createRun, { held: true }), replay = replayer(createRun), looksHuman = () => true;

/** Plays by itself: reads the wishes, takes what helps, finds it a place, thumbs up. pace: seconds between two moves of the hand. */
export function createPilot({ skill = 0.9, seed = 5, pace = 1 } = {}) {
  const r = numbers(seed); let job = null, seen = null, tries = 0, idle = 0;
  const useful = (S, it) => { if (hates(S.client.wishes, it)) return 0; let v = 0; for (const { w, ok } of S.wishes) { if (ok) continue; const [k, a, b] = w, has = (t) => S.placed.some((p) => itemOf(p).tags.includes(t)); if ((k === 'has' || k === 'many') && it.tags.includes(a)) v += 3; if (k === 'hue' && it.hue === a && it.kind !== 'paint' && it.kind !== 'ground') v += 2; if (k === 'style' && it.style === a && it.kind !== 'paint' && it.kind !== 'ground') v += 2; if (k === 'hang' && it.kind === 'wall') v += 2; if (k === 'walls' && it.kind === 'paint' && it.hue === a) v += 3; if (k === 'near' || k === 'face') { if (it.tags.includes(a) && !has(a)) v += 3; if (it.tags.includes(b)) v += has(a) ? 4 : 1.5; } } return v; };
  const table = (S, it) => S.placed.findIndex((p) => fitTop(S, it, p.uid, 0));
  /** Where to put it, and which way it should look. */
  function where(S, it) {
    if (it.kind === 'paint' || it.kind === 'ground') return { x: AT.back + S.room.W * 0.3, y: 2.6 }; if (it.kind === 'wall') { for (let i = 0; i < 24; i++) { const left = r() < 0.4, L = left ? S.room.D : S.room.W, u = r.in(0.8, L - 0.8), f = fitWall(S, it, left ? 1 : 0, u, 2.6 + r() * 0.5); if (f) return { x: (left ? AT.left : AT.back) + f.u, y: f.y }; } return null; } if (it.kind === 'top') { const i = table(S, it); if (i >= 0) return { x: AT.support + i, y: r.in(-0.6, 0.6) }; if (!it.low) return null; }
    const open = S.client?.wishes.some(([k]) => k === 'space'), W = S.room.W, D = S.room.D, rug = it.kind === 'rug'; let best = null, top = -1e9;
    for (let i = 0; i < 46; i++) { const edge = r() < (open ? 0.95 : 0.6), x = edge && r() < 0.5 ? it.d / 2 : r.in(0.5, W - 0.5), z = edge && x > 1 ? it.d / 2 : r.in(0.5, D - 0.5), turn = i % 3 === 2 && it.seat ? r.int(0, 3) : null, f = fitFloor(S, it, x, z, turn ?? lean(S.room, x, z), rug); if (!f) continue; const p = { uid: -1, id: it.id, kind: rug ? 'rug' : 'floor', ...f }, T = { ...S, placed: [...S.placed, p] }; let v = r() * 0.4; for (let q = 0; q < S.client.wishes.length; q++) { const w = S.client.wishes[q], j = judge(T, w); if (j.ok) v += 6; else if (j.bad) v -= 8; else v += j.have * 0.6; } v -= rug ? 0 : f.x > W * 0.62 && f.z > D * 0.62 ? 0.5 : 0; if (rug) v -= Math.abs(f.x - W / 2) * 0.2 + Math.abs(f.z - D / 2) * 0.2; if (v > top) { top = v; best = { x: f.x, y: f.z, r: turn, want: f.r }; } } return best;
  }
  return (S, dt) => {
    const out = (x, y = 0, on = false, act = false) => ({ x, y, on, act }); if (S.phase !== 'work' || S.home) { job = null; return out(4, 4); } if (S.client !== seen) { seen = S.client; job = null; tries = 0; idle = 0.6; } const P = pace;
    if (!job) {
      idle -= dt; if (idle > 0) return out(AT.none); const done = S.wishes.filter((w) => w.ok).length, all = done === S.wishes.length, enough = S.placed.length >= 7 + 4 * skill;
      if ((all && enough) || S.placed.length > 22 || (done >= S.client.need && S.left < 14)) { job = { kind: 'done', t: 0 }; return out(4, 4); }
      let k = -1, v = 0.5; S.crates.forEach((id, i) => { const it = ITEMS[id]; if (!it) return; let q = useful(S, it); if (it.surf && !q && !hates(S.client.wishes, it) && S.crates.some((c) => ITEMS[c].kind === 'top' && useful(S, ITEMS[c]) && table(S, ITEMS[c]) < 0)) q = 2.5; if (it.kind === 'top' && !it.low && table(S, it) < 0) q = 0; if (!q && (all || S.placed.length < 4 || S.wishes.every((w) => w.ok || ['space', 'nohue', 'notag'].includes(w.w[0]))) && !hates(S.client.wishes, it) && it.kind !== 'paint' && it.kind !== 'ground' && it.w * (it.kind === 'floor' ? it.d : 0.5) < 3) q = 0.6 + r() * 0.3; if (q > v) { v = q; k = i; } });
      const spot = k >= 0 ? where(S, ITEMS[S.crates[k]]) : null; if (!spot) { job = { kind: 'van', t: 0 }; return out(AT.none); } job = { kind: 'move', t: 0, k, ...spot, id: S.crates[k] }; return out(AT.crate + k);
    }
    job.t += dt; const t = job.t / P; if (job.kind === 'done') return out(4, 4, false, t > 0.3); if (job.kind === 'van') { if (t > 0.95) { job = null; } return out(AT.button, 0, t > 0.4 && t < 0.55); }
    if (t < 0.45) return out(AT.crate + job.k); if (t < 0.65) return out(AT.crate + job.k, 0, true); if (t > 1.7) { job = null; idle = 0.12 * P; return out(4, 4); } if (t > 1.55) return out(job.x, job.y); if (!S.carry && t < 1.5) { job = null; return out(AT.none); } const c = S.carry, wrong = job.r !== null && job.r !== undefined && c?.spot && c.spot.r !== job.want && t > 0.95; return out(job.x, job.y, true, wrong && Math.floor(job.t / 0.1) % 2 === 0);
  };
}
