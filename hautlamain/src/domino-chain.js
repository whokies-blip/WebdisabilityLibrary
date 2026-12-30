// "Chain Reaction": the pieces and what happens when the first domino falls. Shared by the game, the server and tools/domino-pool.mjs, which makes the levels.
import { createWorld } from './phys.js';
import { TICK } from './kit-run.js';
export const RULES = { hearts: 4, levels: 12, gravity: 14, d: [0.22, 1.15], ball: 0.38, ramp: [2.2, 0.16, 0.42], spring: [1.15, 0.36], bell: 0.42, flick: 6, reach: 1.05, most: 16, won: 2.2, lost: 1.2, resume: 0.4, tray: -1.55, shelf: 0.24 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y), RC = 1 / Math.sqrt(1 + RULES.ramp[2] * RULES.ramp[2]), RS = RULES.ramp[2] * RC;
/** Half of the width a piece takes, and how high its middle is above the shelf. */
export const HALF = { d: RULES.d[0] / 2, b: RULES.ball, r: (RULES.ramp[0] / 2) * RC, s: RULES.spring[0] / 2 }, RISE = { d: RULES.d[1] / 2, b: RULES.ball, r: (RULES.ramp[0] / 2) * RS + (RULES.ramp[1] / 2) * RC, s: RULES.spring[1] / 2 };
/** A level: shelves [x1, x2, top], pieces [kind, x, shelf top, side], miss: which pieces the player puts back, bell [x, shelf top], dir: which way the first domino falls. */
const TALL = { d: RULES.d[1], b: 2 * RULES.ball, r: RULES.ramp[0] * RS + 0.2, s: RULES.spring[1] };
export function free(L, kind, x, y, others) { for (const o of others) { if (Math.abs(o[2] - y) > (o[2] > y ? TALL[kind] : TALL[o[0]]) - 0.02) continue; if (Math.abs(o[1] - x) < HALF[kind] + HALF[o[0]] + 0.03) return false; } if (Math.abs(L.bell[1] - y) < 0.1 && Math.abs(L.bell[0] - x) < HALF[kind] + RULES.bell) return false; return true; }
/** Where a piece held at (x, y) would stand: on the shelf just below, at the nearest free place. */
export function spot(L, kind, x, y, others) {
  let best = null; for (const [a, b, top] of L.shelves) { if (x < a - 0.35 || x > b + 0.35 || top > y + 0.55) continue; if (!best || top > best[2]) best = [a, b, top]; } if (!best || y - best[2] > 3.4) return null; const [a, b, top] = best, half = kind === 'r' ? 0.5 : kind === 'b' ? 0.1 : HALF[kind], w = Math.round(clamp(x, a + half, b - half) / 0.05) * 0.05;
  for (let i = 0; i <= 14; i++) for (const s of i ? [1, -1] : [1]) { const q = Math.round((w + s * i * 0.05) * 100) / 100; if (q < a + half - 0.001 || q > b - half + 0.001) continue; if (free(L, kind, q, top, others)) return [q, top]; } return null;
}
/** The chain at work. pieces: [kind, x, top, side]. flick() starts it, step() lets it run. */
export function chain(L, pieces, onEvent = () => {}) {
  const moved = new Set(); let rung = false, quiet = 0, t = 0, on = false;
  const W = createWorld({ gravity: RULES.gravity, iterations: 10, calm: 0.5, onHit(a, b, p, x, y, v) { if (!on) return; const u = a.p ? a : b, w = u === a ? b : a; if (w.isBell || u.isBell) { if (!rung && (u.p || w.p)) { rung = true; onEvent('bell', { x: L.bell[0], y: L.bell[1] + 0.5 }); } return; } if (w.k === 's' || u.k === 's') { onEvent('spring', { x, y, o: w.k === 's' ? w : u }); return; } if (v > 0.8) onEvent('hit', { x, y, v, a: u.k, b: w.k }); } });
  for (const [a, b, top] of L.shelves) W.add({ box: [b - a, RULES.shelf], x: (a + b) / 2, y: top - RULES.shelf / 2, fixed: true, grip: 3, k: 'shelf' });
  const bodies = pieces.map((p, i) => { const [k, x, top, side] = p, y = top + RISE[k]; if (k === 'd') return W.add({ box: RULES.d, x, y, density: 1, grip: 0.4, p, i, k }); if (k === 'b') return W.add({ ball: RULES.ball, x, y, density: 0.8, grip: 0.02, bounce: 0.1, drag: 0.01, roll: 0.05, p, i, k }); if (k === 'r') return W.add({ box: [RULES.ramp[0], RULES.ramp[1]], x, y, c: RC, s: -side * RS, fixed: true, grip: 3, i, k }); return W.add({ box: RULES.spring, x, y, fixed: true, grip: 0.3, bounce: 1.28, i, k }); });
  W.add({ ball: RULES.bell, x: L.bell[0], y: L.bell[1] + 0.55, fixed: true, ghost: true, isBell: true, k: 'bell' }); const home = bodies.map((b) => [b.x, b.y]);
  const T = { W, bodies, moved, get rung() { return rung; }, get t() { return t; }, state: 'still', flick() { on = true; T.state = 'run'; const b = bodies[0]; b.va = -L.dir * 2.4; b.vx = L.dir * 1.3; W.wake(); }, step(dt) { if (T.state !== 'run') return; t += dt; W.step(dt); bodies.forEach((b, i) => { if (!moved.has(i) && (Math.abs(b.x - home[i][0]) > 0.12 || Math.abs(b.y - home[i][1]) > 0.12)) { moved.add(i); onEvent('topple', { i, b, n: moved.size }); } }); if (rung) { T.state = 'won'; return; } let busy = 0; for (const b of bodies) if (b.im) { const e = Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.va) * 0.4; if (b.y > -4 && e > 0.12) busy++; } quiet = busy ? 0 : quiet + dt; if (quiet > 0.7 || t > RULES.most) T.state = 'lost'; } }; return T;
}
/** Does it ring? */
export function rings(L, pieces, watch = null) { const T = chain(L, pieces); T.flick(); while (T.state === 'run') { T.step(TICK); watch?.(T); } return T.state === 'won' ? T : null; }

/** What must be in sight: the middle, the height, the width. */
export const viewOf = (L) => { const top = Math.max(...L.shelves.map((s) => s[2])) + 2.5, low = -2.6, wide = 2 * Math.max(5.6, ...L.shelves.map((s) => Math.max(-s[0], s[1]))) + 1.6; return top - low < 7.4 ? [low + 3.5, 7.4, wide] : [(top + low) / 2 + 0.1, top - low + 0.3, wide]; };
