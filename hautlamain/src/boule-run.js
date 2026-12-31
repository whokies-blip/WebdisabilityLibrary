// "Triple Scoop": the rules, without camera or screen. The hand holds a cone; scoops fall; the customer wants theirs in order, from the bottom up.
// The taller the tower, the more it sways. Once it is complete, it has to be carried to the customer. Only + − × ÷ and square roots: the same on every computer.
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
import { PEOPLE } from './deco-people.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WHO = PEOPLE.map((p) => p.id), mixed = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const RIM = 2.5, R = 0.66, STEP = 0.96, TOP = 15.2, WIDE = 6.4, SIDE = 7.2, RULES = { hearts: 3, places: 5, shift: 5, open: 3, enter: 0.8, served: 1.25, gone: 1.5, mult: 5 };
export const FLAVOURS = ['fraise', 'vanille', 'chocolat', 'menthe', 'citron', 'myrtille', 'framboise', 'pistache', 'caramel', 'mangue'];
const LONG = [2, 3, 3, 4, 5, 4, 4, 5, 5, 6, 5, 5, 6, 6, 7, 6, 6, 7, 7, 8, 7, 7, 8, 8, 9];
export const placeOf = (n) => Math.floor(n / RULES.shift) % RULES.places, isBig = (n) => n % RULES.shift === RULES.shift - 1;
const crowd = (seed) => { const r = numbers((seed * 43 + 1511) >>> 0), a = mixed(r, WHO), b = mixed(r, WHO); if (a[17] === b[0]) b.push(b.shift()); return [...a, ...b]; };
export const whoAt = (seed, n) => { const l = crowd(seed); return l[n % l.length]; };
/** A triangle wave with round corners, -1…1. */
const wave = (t) => { let u = t + 0.25 - Math.floor(t + 0.25); u = u < 0.5 ? u * 4 - 1 : 3 - u * 4; return u * (1.5 - 0.5 * u * u); };
/** How hard customer n is: speed of the scoops, time between two, how many flavours, patience for each scoop. */
export function levelOf(n) { const k = Math.min(n, 25) / 25, over = Math.max(0, n - 24); return { size: LONG[n] ?? Math.min(12, 8 + Math.floor((n - 25) / 5) + (isBig(n) ? 1 : 0)), fall: 5 + 2.8 * k + 0.12 * over, gap: 0.92 - 0.36 * k - Math.min(0.24, 0.012 * over), kinds: Math.min(FLAVOURS.length, 3 + Math.floor(n / 2)), each: Math.max(1.1, 4.4 - 2.1 * k - 0.06 * over) }; }
/** What customer n wants: the same for everyone on the same day. */
export function orderFor(seed, n) {
  const r = numbers((seed * 137 + n * 7331 + 5003) >>> 0), L = levelOf(n), place = placeOf(n), all = mixed(r, FLAVOURS.slice(0, Math.max(3, L.kinds))), menu = all.slice(0, clamp(2 + Math.floor(n / 3) + 1, 3, 6)), want = []; for (let i = 0; i < L.size; i++) { let f = menu[Math.floor(r() * menu.length)]; if (f === want[i - 1] && (f === want[i - 2] || r() < 0.6)) f = menu[(menu.indexOf(f) + 1) % menu.length]; want.push(f); }
  return { n, who: whoAt(seed, n), place, want, menu, big: isBig(n), side: r() < 0.5 ? -1 : 1, time: 6 + L.size * L.each + (place === 2 || place === 4 ? 3 : 0), ...L };
}

export function createRun({ seed = 1, onEvent = () => {}, from = 0 } = {}) {
  const S = { seed, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: true, phase: 'open', wait: 0, order: null, time: 1, left: 1, clock: 0, x: 0, vx: 0, lean: 0, spin: 0, tower: [], falling: [], gull: null, wind: 0, frozen: 0, melt: 0, row: 0, leaps: 0, stats: { served: 0, scoops: 0, perfect: 0, row: 0, tallest: 0, clean: 0, places: 0, cherries: 0, gulls: 0 } };
  let r = null, next = 0, id = 0, dropped = 0, px = 0, since = 0, gullT = 0, gust = 0;
  function enter(open) { S.order = orderFor(seed, S.n); r = numbers((seed * 211 + S.n * 6151 + 77) >>> 0); S.zone = S.order.place; S.time = S.left = S.order.time; S.clock = 0; S.tower = []; S.falling = []; S.gull = null; S.wind = 0; S.frozen = 0; S.melt = 0; S.lean = S.spin = 0; dropped = 0; since = 9; next = 0.15; gullT = 6.5; gust = 2.5; S.busy = true; S.phase = open ? 'open' : 'enter'; S.wait = open ? RULES.open : RULES.enter; if (open) onEvent('open', { place: S.zone, n: S.n }); onEvent('customer', S.order); }
  /** The middle of scoop i, or of the place where the next one goes. */
  S.at = (i) => { const T = S.tower[Math.min(i, S.tower.length - 1)], k = i + 1; return [S.x + (T ? T.off : 0) + S.lean * k * k * 0.05, RIM + 0.4 + i * STEP]; };
  S.need = () => S.order.want[S.tower.length]; S.full = () => S.tower.length >= S.order.want.length;
  const add = (p) => { const q = Math.round(p * S.mult); S.score += q; return q; };
  const lose = () => { S.lives--; S.mult = 1; S.row = 0; S.phase = 'gone'; S.wait = RULES.gone; S.busy = true; onEvent('left', { who: S.order.who, lives: S.lives }); if (S.lives <= 0) { S.over = true; S.busy = false; onEvent('over', { who: S.order.who, n: S.n, d: S.dist, k: S.tower.length, of: S.order.want.length }); } };
  function served() { const o = S.order, part = clamp(S.left / S.time, 0, 1), clean = !dropped, gain = add(250 * o.want.length + 1200 * part + (clean ? 400 : 0) + (o.big ? 1000 : 0)); S.dist++; S.stats.served++; if (clean) S.stats.clean++; let life = false; if (o.big) { S.stats.places++; if (S.lives < RULES.hearts) { S.lives++; life = true; } } S.falling = []; S.gull = null; S.phase = 'served'; S.wait = RULES.served; S.busy = true; onEvent('served', { gain, clean, life, big: o.big, who: o.who, left: part, x: S.x, k: o.want.length }); }
  /** Everything from scoop i up slides off. */
  function topple(i, dir, why) { const lost = S.tower.slice(i).map((T, k) => { const [x, y] = S.at(i + k); return { f: T.f, x, y }; }); S.tower.length = i; dropped += lost.length; S.mult = 1; S.row = 0; S.spin *= 0.3; S.lean *= 0.4; onEvent('topple', { lost, dir, why }); }
  function drop() {
    const o = S.order, need = S.need(), up = S.falling.some((q) => q.f === need && q.y > S.at(S.tower.length)[1] + 1.5); let x = 0; const last = S.falling[S.falling.length - 1]; for (let k = 0; k < 8; k++) { x = r.in(-WIDE, WIDE); if (!last || Math.abs(x - last.x) > 2.3) break; }
    const u = r(); let f = !up && (since >= 2 || u < 0.62) ? need : o.menu[Math.floor(r() * o.menu.length)]; if (f === need) since = 0; else since++; const v = r(); if (!S.full() && since > 0) { if (v > 0.965) f = 'cerise'; else if (v > 0.945 && S.n > 2) f = 'glacon'; }
    S.falling.push({ id: ++id, f, x, x0: x, y: TOP, t: 0, amp: S.zone === 1 || (S.n >= 25 && v < 0.4) ? r.in(0.6, 1.6) : S.zone === 4 ? r.in(0, 0.8) : 0, pace: r.in(0.28, 0.5), v: o.fall * (S.zone === 4 ? 0.8 : 1) * r.in(0.92, 1.12) });
  }
  function land(q, top) {
    const dx = q.x - top; if (q.f === 'cerise') { S.stats.cherries++; S.left = Math.min(S.time, S.left + 3); return onEvent('cherry', { gain: add(300), x: q.x, y: q.y }); } if (q.f === 'glacon') { S.frozen = 6; return onEvent('ice', { x: q.x, y: q.y }); }
    if (S.full() || q.f !== S.need()) { if (S.full()) return onEvent('bounce', q); S.left -= 1.5 + S.time * 0.05; S.mult = 1; S.row = 0; dropped++; S.spin += (dx < 0 ? 1 : -1) * 2.2; return onEvent('wrong', { ...q, need: S.need() }); }
    const fine = Math.abs(dx) < 0.24, before = S.tower[S.tower.length - 1]?.off || 0; S.tower.push({ f: q.f, off: before + clamp(dx, -R, R) * (fine ? 0.2 : 0.42) }); S.spin += dx * 1.5; S.melt = 0; S.stats.scoops++; S.stats.tallest = Math.max(S.stats.tallest, S.tower.length); if (fine) { S.stats.perfect++; S.row++; S.stats.row = Math.max(S.stats.row, S.row); if (S.row % 3 === 0) S.mult = Math.min(RULES.mult, S.mult + 1); } else S.row = 0; const [x, y] = S.at(S.tower.length - 1); onEvent('scoop', { f: q.f, fine, gain: add(fine ? 200 : 100), x, y, k: S.tower.length }); if (S.full()) onEvent('full', { side: S.order.side });
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const goal = clamp(m.away ? S.x : m.x, -SIDE - 0.4, SIDE + 0.4); if (Math.abs(goal - px) > 5) S.leaps++; px = goal; const a = (goal - S.x) * 170 - S.vx * 25; S.vx += a * dt; S.x += S.vx * dt;
    // The tower: a spring that gets softer with every scoop, pushed by the hand and by the wind, pulled down by its own leaning
    const k = S.tower.length, soft = 1 / (1 + 0.42 * k), tilt = k ? S.tower[k - 1].off : 0; if (S.frozen > 0) { S.frozen -= dt; S.lean *= 1 - 3 * dt; S.spin = 0; } else if (k) { const pull = -46 * soft * S.lean - 1.9 * S.spin - a * 0.25 * (0.5 + 0.12 * k) + S.wind * 1.2 + tilt * 5; S.spin += pull * dt; S.lean += S.spin * dt; } else S.lean = S.spin = 0;
    if (S.wait > 0) { S.wait -= dt; if (S.wait <= 0) { if (S.phase === 'open') { S.phase = 'enter'; S.wait = RULES.enter; } else if (S.phase === 'enter') { S.phase = 'play'; S.busy = false; onEvent('order', S.order); } else { S.n++; enter(S.n % RULES.shift === 0); } } return; }
    S.clock += dt; S.left -= dt; if (S.left <= 0) return lose();
    for (let i = 0; i < k; i++) { const rel = (S.tower[i].off - (i ? S.tower[i - 1].off : 0)) + S.lean * 0.05 * (2 * i + 1); if (Math.abs(rel) > (i ? 0.56 : 0.9)) { topple(i, rel > 0 ? 1 : -1, 'lean'); break; } }
    if (S.zone === 2 || (S.n >= 25 && S.n % 3 === 0)) { gust -= dt; if (gust <= 0) { S.wind = S.wind ? 0 : (r() < 0.5 ? -1 : 1) * r.in(3.5, 7); gust = S.wind ? r.in(1.2, 2.2) : r.in(1.6, 3); onEvent('wind', { w: S.wind }); } gullT -= dt; if (!S.gull && gullT <= 0 && S.tower.length > 1) { const s = r() < 0.5 ? -1 : 1; const [x, y] = S.at(S.tower.length - 1); S.gull = { x: -s * 12, y: 12.5, s, t: 0, tx: x, ty: y, met: false, got: null }; gullT = r.in(8, 12); onEvent('gull', S.gull); } }
    if (S.gull) { // it looks for its prey, chooses a place (the target is drawn), dives there, and leaves: one has to be somewhere else
      const G = S.gull; G.t += dt; const u = G.t, go = (x0, y0, x1, y1, q) => { G.x = x0 + (x1 - x0) * q; G.y = y0 + (y1 - y0) * q; }; if (u < 0.6) { if (S.tower.length) [G.tx, G.ty] = S.at(S.tower.length - 1); } if (u < 1.35) go(-G.s * 12, 12.5, G.tx - G.s * 3.6, G.ty + 4, u / 1.35); else if (u < 1.8) go(G.tx - G.s * 3.6, G.ty + 4, G.tx, G.ty, (u - 1.35) / 0.45); else { if (!G.met) { G.met = true; if (S.tower.length) { const [x, y] = S.at(S.tower.length - 1); if (Math.abs(x - G.tx) < 1.1) { G.got = S.tower.pop().f; dropped++; S.mult = 1; S.row = 0; onEvent('stolen', { f: G.got, x, y }); } } if (!G.got) { S.stats.gulls++; onEvent('dodged', { x: G.tx, y: G.ty }); } } go(G.tx, G.ty, G.tx + G.s * 13, G.ty + 6, (u - 1.8) / 1.5); if (u > 3.3) S.gull = null; }
    }
    if (S.zone === 3 || (S.n >= 25 && S.n % 3 === 1)) { if (S.tower.length && S.frozen <= 0) { S.melt += dt; if (S.melt > 6.5) { S.melt = 0; topple(S.tower.length - 1, S.lean > 0 ? 1 : -1, 'melt'); } } }
    if (!S.full()) { next -= dt; if (next <= 0) { drop(); next += S.order.gap; } } else if (Math.abs(S.x - S.order.side * SIDE) < 1.5) return served();
    const [tx, ty] = S.at(S.tower.length); for (const q of S.falling) { q.t += dt; const was = q.y; q.y -= q.v * dt; if (S.wind) q.x0 += S.wind * 0.12 * dt; q.x = q.x0 + (q.amp ? q.amp * wave(q.t * q.pace) : 0); if (!q.done && was > ty && q.y <= ty) { const w = S.tower.length ? 0.92 : 1.12; if (Math.abs(q.x - tx) < w) { q.done = true; land(q, tx); break; } if (Math.abs(q.x - tx) < w + 0.35) onEvent('near', q); } } S.falling = S.falling.filter((q) => !q.done && q.y > -0.6 || (!q.done && onEvent('splat', q)));
  };
  enter(true); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun), looksHuman = (S) => S.leaps <= 6 + S.t * 0.25;

/** Plays by itself. skill 0…1: how fast and how precisely the hand goes, how well it sees what to avoid. */
export function createPilot({ skill = 0.9, seed = 5 } = {}) {
  const r = numbers(seed * 89 + 7), out = { x: 0, y: 0, on: true, act: false, away: false }; let x = 0, v = 0, aim = null, slip = 0, late = 0, shake = 0, t = 0;
  return (S, dt) => {
    let to = x; const k = S.tower.length, [tx, ty] = S.at(k), sway = tx - S.x; if (S.phase === 'play') {
      if (S.full()) to = S.order.side * (SIDE + 0.2); else { const need = S.need(), l = S.falling.filter((q) => q.f === need && q.y > ty + 0.1).sort((a, b) => a.y - b.y), good = l.find((q) => Math.abs(q.x - tx) / (3 + 6 * skill) < (q.y - ty) / q.v + 0.1) || null; if (good && good.id !== aim) { aim = good.id; slip = (r() + r() + r() - 1.5) * (1 - skill) * 1.7; late = 0.34 * (1 - skill) + 0.05; } late -= dt; const place = (q) => { const T = (q.y - ty) / q.v; return q.amp ? q.x + (q.x - (q.lx ?? q.x)) / dt * Math.min(T, 0.12) : q.x; }; if (good && late <= 0) to = place(good) + slip - sway; for (const q of S.falling) q.lx = q.x;
        for (const q of S.falling) { if (q === good || q.f === 'cerise' || q.f === 'glacon') continue; const T = (q.y - ty) / q.v; if (T > 0 && T < 0.25 + 0.45 * skill && Math.abs(q.x - tx) < 1.15 && Math.abs(q.x - (to + sway)) < 1.15 && r() < 0.2 + 0.8 * skill) { const g = good && (good.y - ty) / good.v < T + 0.12; if (!g) to = q.x + (tx >= q.x ? 1.35 : -1.35) - sway; } } }
      if (S.gull && !S.gull.met && S.gull.t > 0.62 + 0.7 * (1 - skill)) { const w = S.gull.tx; if (Math.abs(to + sway - w) < 1.5) to = w + (Math.abs(w) > 4 ? -Math.sign(w) : tx >= w ? 1 : -1) * 1.75 - sway; }
    }
    const calm = 1 / (1 + 0.16 * Math.max(0, k - 2) * (0.4 + 0.6 * skill)), top = (4.5 + 7.5 * skill) * calm * (S.full() ? 0.75 : 1), d = clamp(to, -SIDE - 0.3, SIDE + 0.3) - x, vv = clamp(d * (4 + 4 * skill), -top, top); v += clamp(vv - v, -dt * 60 * calm, dt * 60 * calm); x += v * dt; t -= dt; if (t <= 0) { t = 0.09; shake = (r() - 0.5) * (0.34 - 0.2 * skill); } out.x = x + shake; return out;
  };
}
