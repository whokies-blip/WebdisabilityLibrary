// "Chain Reaction": the rules, without camera or screen. Shelves full of dominoes, balls, ramps and springs, with pieces missing. Put them back, flick the first domino, ring the bell.
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
import { RULES, RISE, chain, spot, viewOf } from './domino-chain.js';
import { POOL } from './domino-pool.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove, RULES };
export const ZONES = 4, zoneOf = (n) => Math.floor(n / 3) % ZONES;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), len = (x, y) => Math.sqrt(x * x + y * y);
/** A level: shelves [x1, x2, top], pieces [kind, x, shelf top, side], miss: which pieces the player puts back, bell [x, shelf top], dir: which way the first domino falls. */
export const readLevel = ([shelves, pieces, miss, bell, dir]) => ({ shelves, pieces, miss, bell, dir });
export const levelsOf = (seed) => { const r = numbers((seed * 31 + 7) >>> 0); return POOL.map((l) => readLevel(r.pick(l))); };

export function createRun({ seed = 1, onEvent = () => {}, levels = levelsOf(seed) } = {}) {
  const S = { seed, levels, t: 0, n: 0, zone: 0, score: 0, lives: RULES.hearts, mult: 1, over: false, won: false, phase: 'place', wait: 0, level: null, put: [], tray: [], held: null, T: null, tries: 0, clock: 0, ptr: { x: 0, y: 2, v: 0 }, dist: 0, busy: false, jumps: 0, grabs: 0, stats: { levels: 0, first: 0, row: 0, pieces: 0, toppled: 0, quick: 0, long: 0, springs: 0 } }; let k = 0, seen = false, was = false, trail = [], row = 0, hold = 0, armed = false, calm = 0, gone = 0;
  S.slot = (i) => [(i - (S.tray.length - 1) / 2) * 2.3, RULES.tray]; S.pieces = () => S.level.pieces.map((p, i) => { const j = S.level.miss.indexOf(i); return j < 0 ? p : S.put[j] ? [p[0], S.put[j][0], S.put[j][1], p[3]] : null; }); S.ready = () => S.phase === 'place' && !S.held && S.put.every(Boolean);
  const others = (j) => S.pieces().filter((p, i) => p && i !== S.level.miss[j]);
  const still = () => { S.T = chain(S.level, S.pieces().map((p) => p || ['d', -40, -40, 1]), () => {}); };
  function enter(again) { const L = (S.level = S.levels[S.n % S.levels.length]); S.view = viewOf(L); S.zone = zoneOf(S.n); if (!again) { S.tries = 0; S.clock = 0; S.put = L.miss.map(() => null); S.tray = L.miss.map((i) => [L.pieces[i][0], L.pieces[i][3]]); } else S.tries++; S.held = null; S.phase = 'place'; armed = false; hold = 0.3; still(); S.busy = false; onEvent('level', { L, again }); }
  S.resume = () => { hold = Math.max(hold, RULES.resume); seen = false; was = false; S.held = null; };
  /** Fingers that close or open move the hand: what counts is where it was just before. */
  const before = () => trail[Math.max(0, trail.length - 5)] || [S.ptr.x, S.ptr.y];
  function grab() { const [x, y] = before(); let best = null, d = RULES.reach; S.tray.forEach((q, j) => { const p = S.put[j], c = p ? [p[0], p[1] + RISE[q[0]]] : S.slot(j), e = len(c[0] - x, c[1] - y); if (e < d) { d = e; best = j; } }); if (best !== null) { S.held = { j: best, k: S.tray[best][0], side: S.tray[best][1], x, y, spot: null }; S.put[best] = null; S.grabs++; still(); onEvent('grab', { j: best }); return; } if (S.ready() && near(x, y) < 0.9) go(); }
  const near = (x, y) => { const p = S.level.pieces[0]; return len(p[1] - x, clamp(y, p[2], p[2] + RULES.d[1]) - y); };
  function go() { S.phase = 'run'; S.busy = true; let toppled = 0; S.T = chain(S.level, S.pieces(), (kind, d) => { if (kind === 'topple') toppled = d.n; if (kind === 'spring') S.stats.springs++; onEvent(kind, d); }); S.T.flick(); S.count = () => toppled; onEvent('flick', { x: S.level.pieces[0][1], y: S.level.pieces[0][2] + 0.8 }); }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const B = S.ptr; hold = Math.max(0, hold - dt); calm = Math.max(0, calm - dt);
    if (k++ % 2 === 0) {
      if (m.away) { B.v = 0; gone += 2 * TICK; if (gone > 0.5) { if (S.held) { S.held = null; still(); onEvent('back', {}); } seen = false; was = false; trail = []; } } // a picture or two without a hand: the piece stays in the fingers
      else { if (gone) { gone = 0; if (seen) { B.x = clamp(m.x, -11, 11); B.y = clamp(m.y, -4, 12); } } const x = clamp(m.x, -11, 11), y = clamp(m.y, -4, 12), ox = B.x, oy = B.y; if (!seen) { B.v = 0; seen = true; was = m.on; trail = []; } else { const d = len(x - ox, y - oy); B.v = d / (2 * TICK); if (d > 6) S.jumps++; } B.x = x; B.y = y; trail.push([x, y]); if (trail.length > 12) trail.shift();
        if (S.phase === 'place' && !hold) {
          if (m.on && !was) grab(); if (S.held && m.on) { const h = S.held; h.x = x; h.y = y; h.spot = spot(S.level, h.k, x, y - RISE[h.k] * 0.6, others(h.j)); }
          if (S.held && !m.on) { const h = S.held, [px, py] = before(), q = spot(S.level, h.k, px, py - RISE[h.k] * 0.6, others(h.j)); S.held = null; if (q) S.put[h.j] = q; still(); onEvent(q ? 'put' : 'back', { x: q ? q[0] : px, y: q ? q[1] : py, k: h.k }); armed = false; calm = 0.35; }
          else if (!m.on && !S.held && S.phase === 'place' && S.ready()) { if (!armed) armed = near(x, y) > 0.5; else if (!calm && B.v > RULES.flick && (x - ox) * S.level.dir > 0) { let close = 9; for (let i = 0; i <= 6; i++) close = Math.min(close, near(ox + ((x - ox) * i) / 6, oy + ((y - oy) * i) / 6)); if (close < 0.45) go(); } }
        } was = m.on; }
    }
    if (S.phase === 'won' || S.phase === 'lost') { if (S.phase === 'won') S.T.W.step(dt); S.wait -= dt; if (S.wait > 0) return; if (S.phase === 'won') { S.n++; if (S.n >= RULES.levels) { S.n = RULES.levels - 1; const gain = S.lives * 3000; S.score += gain; S.over = S.won = true; onEvent('over', { won: true, gain }); return; } enter(false); } else enter(true); return; }
    S.dist = S.n; if (S.phase === 'place') { if (!hold) S.clock += dt; return; } const T = S.T; T.step(dt); if (T.state === 'run') return; const down = S.count(); S.stats.long = Math.max(S.stats.long, down);
    if (T.state === 'won') { const first = !S.tries, quick = Math.round(clamp(600 - Math.max(0, S.clock - 6 - 5 * S.level.miss.length) * 20, 0, 600)), gain = (800 + down * 40 + quick + (first ? 800 : 0)) * S.mult; let extra = false; S.score += gain; S.stats.levels++; S.stats.pieces += S.level.miss.length; S.stats.toppled += down; S.dist = S.n + 1; if (quick >= 500) S.stats.quick++; if (first) { S.stats.first++; row++; S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(5, S.mult + 1); if (row % 3 === 0 && S.lives < RULES.hearts) { S.lives++; extra = true; } } else { row = 0; S.mult = 1; } S.phase = 'won'; S.wait = RULES.won; onEvent('won', { gain, first, extra, down, mult: S.mult, x: S.level.bell[0], y: S.level.bell[1] + 0.6 }); }
    else { S.lives--; S.mult = 1; row = 0; S.phase = 'lost'; S.wait = RULES.lost; onEvent('lost', { down, all: S.level.pieces.length, lives: S.lives }); if (S.lives <= 0) { S.over = true; onEvent('over', { why: 'stop', n: S.n, down }); } }
  };
  enter(false); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun);
export const looksHuman = (S) => S.jumps <= 20 + S.t * 1.5 && S.grabs <= 8 + S.t * 3;

/** Plays by itself: takes each piece from the tray, puts it back in its place, flicks the first domino. */
export function createPilot({ skill = 0.9, rand = Math.random } = {}) {
  let who = null, stage = 0, rest = 0.4, off = 0, x = 0, y = 2, tries = 0; const out = { x: 0, y: 2, on: false, act: false, away: false };
  return (S, dt) => {
    if (who !== S.level || tries !== S.tries) { who = S.level; tries = S.tries; stage = 0; rest = 0.5; } const to = (tx, ty, v = 11) => { const d = len(tx - x, ty - y), m = v * dt; if (d <= m) { x = tx; y = ty; } else { x += ((tx - x) / d) * m; y += ((ty - y) / d) * m; } out.x = x; out.y = y; return d <= m; }; if (rest > 0) { rest -= dt; return out; } if (S.phase !== 'place') { out.on = false; return out; }
    const L = S.level, j = S.put.findIndex((p, i) => !p && S.held?.j !== i); if (S.held) { const p = L.pieces[L.miss[S.held.j]]; if (to(p[1] + off, p[2] + RISE[p[0]] + 0.12)) { if (stage++ > 14) { out.on = false; stage = 0; rest = 0.25; } } return out; }
    if (j >= 0) { const q = S.slot(j); if (to(q[0], q[1]) && stage++ > 12) { out.on = true; stage = 0; off = (rand() - 0.5) * (1 - skill) * 0.9; rest = 0.15; } return out; }
    const p = L.pieces[0]; if (stage < 100) { if (to(p[1] - L.dir * 1.5, p[2] + 0.9)) stage = 100; return out; } if (to(p[1] + L.dir * 0.9, p[2] + 0.75, 16)) { stage = 0; rest = 0.6; } return out;
  };
}
