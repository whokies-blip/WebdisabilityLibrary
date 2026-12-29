// "The Tower": the rules, without camera or screen. A block hangs from the hand and swings; it is dropped on the tower.
// Distances: 1 is the height of a floor. Only + - * / here, so that a server playing the same moves finds the same score.
export const RULES = {
  spawnX: 4.6, spawnUp: 3.7, handX: 6.2, handLow: 1.9, handHigh: 3.9, rope: 0.85, reach: 1.45, gravity: 22, perfect: 0.16, clear: 0.6,
  release: 0.07, streak: 4, lives: 3, handSpeed: 30, resume: 2.5,
};
/** What one climbs through. */
export const ZONES = [0, 10, 20, 35, 50];
export const zoneOf = (floors) => { let z = 0; while (z + 1 < ZONES.length && floors >= ZONES[z + 1]) z++; return z; };

function random(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** A sine made of two parabolas: the same to the last digit in every browser. */
const wave = (t) => { const p = t - Math.floor(t), u = p < 0.5 ? 4 * p - 1 : 3 - 4 * p; return u * (1.5 - 0.5 * u * u); };

export const WIDTHS = [3.2, 2.9, 2.6, 2.3, 2];
/** The blocks of a seed, one after the other: everyone gets the same ones. kind: 'floor', 'steel' (three times heavier), 'gold' (narrow, double points). */
export function createPlan(seed) {
  const r = random(seed), list = []; let since = 0;
  return (i) => {
    while (list.length <= i) {
      const n = list.length, a = r(), b = r(), c = r(), d = r(), e = r(), hard = Math.min(1, n / 45); let kind = 'floor', w = n < 3 ? WIDTHS[0] : WIDTHS[Math.min(4, Math.floor(3 * hard + 1.99 * a))];
      if (n > 6 && ++since > 3 && b < 0.34) { since = 0; kind = c < 0.55 ? 'steel' : 'gold'; w = kind === 'steel' ? 2.6 : 2; }
      const wind = n < 10 || d < 0.45 ? 0 : (d < 0.725 ? -1 : 1) * Math.round((1.4 + 3 * Math.min(1, n / 60) * e) * 100) / 100;
      list.push({ n, w, kind, side: n % 2 ? -1 : 1, hue: Math.floor(e * 1000), wind, limit: n < 2 ? 12 : Math.round(clamp(6.8 - 0.09 * n, 3.6, 6.8) * 100) / 100, calm: Math.round((2.4 - 1.3 * Math.min(1, n / 35)) * 100) / 100 });
    }
    return list[i];
  };
}

/** Events: spawn, grab, drop, land {perfect, pts, off}, cement, gold, life, miss {why}, fall {from, floors}, zone, over. */
export function createRun({ seed, onEvent = () => {} }) {
  const plan = createPlan(seed), R = RULES;
  let count = 0, openFor = 0, hadOpen = true, resumes = 0, worst = null;
  const S = {
    seed, t: 0, score: 0, dist: 0, lives: R.lives, streak: 0, mult: 1, over: false, tower: [], base: 0, view: 0, sway: 0, lean: 0, leanAt: 0, block: null, x: 0, y: 0, hand: null, closed: false, reactions: [],
    stats: { floors: 0, perfect: 0, bestStreak: 0, cements: 0, steel: 0, golds: 0, falls: 0, misses: 0 },
    get floors() { return S.tower.length; }, get zone() { return zoneOf(S.tower.length); }, get left() { return S.block ? Math.max(0, 1 - S.block.age / S.block.limit) : 1; },
    /** Centre of a floor as it stands now, swinging with the tower. */
    at(i) { const n = S.tower.length, k = n > S.base ? clamp((i + 1 - S.base) / (n - S.base), 0, 1) : 0; return (S.tower[i]?.x ?? 0) + S.sway * k * k; },
    get topX() { return S.tower.length ? S.at(S.tower.length - 1) : 0; }, get topW() { return S.tower.length ? S.tower[S.tower.length - 1].w : 5; },
  };
  const spawn = () => { const p = plan(count++); S.block = { ...p, state: 'hang', x: p.side * R.spawnX, y: 0, vx: 0, vy: 0, age: 0, in: 0 }; openFor = 0; onEvent('spawn', S.block); };

  /** How close to tipping: -1 falls to the left, 0 straight, 1 falls to the right; and from which floor. */
  function balance() {
    let m = 0, mx = 0, lean = 0, at = S.base; const T = S.tower;
    for (let i = T.length - 1; i > S.base; i--) {
      const a = T[i], b = T[i - 1], k = a.w * (a.kind === 'steel' ? 3 : 1); m += k; mx += k * a.x;
      const lo = Math.max(a.x - a.w / 2, b.x - b.w / 2), hi = Math.min(a.x + a.w / 2, b.x + b.w / 2), v = (mx / m - (lo + hi) / 2) / ((hi - lo) / 2);
      if (Math.abs(v) > Math.abs(lean)) { lean = v; at = i; }
    }
    return { lean, at };
  }
  function lose(why) { S.streak = 0; S.mult = 1; S.lives--; S.stats.misses++; onEvent('miss', { why }); if (S.lives <= 0) { S.over = true; S.why = why; onEvent('over', { why }); } }

  function land(off) {
    const b = S.block, n = S.tower.length, under = S.tower[n - 1], perfect = Math.abs(off) <= R.perfect, x = (under ? under.x : 0) + (perfect ? 0 : off), before = S.zone;
    S.tower.push({ x, w: b.w, kind: b.kind, hue: b.hue, n: b.n, perfect }); const T = S.tower, B = balance();
    if (Math.abs(B.lean) > 1) { // too far out: everything above the weak floor goes, and one life
      const lost = T.splice(B.at); S.stats.falls++; S.block = null; onEvent('fall', { from: B.at, lost, side: B.lean < 0 ? -1 : 1 }); lose(lost.length > 1 ? 'balance' : 'edge'); S.lean = balance().lean; if (!S.over) spawn(); return;
    }
    S.lean = B.lean; S.leanAt = B.at; S.stats.floors++; S.dist = Math.max(S.dist, T.length);
    S.streak = perfect ? S.streak + 1 : 0; S.stats.bestStreak = Math.max(S.stats.bestStreak, S.streak); S.mult = Math.min(5, 1 + S.streak); if (perfect) S.stats.perfect++; if (b.kind === 'steel') S.stats.steel++; if (b.kind === 'gold') S.stats.golds++;
    const pts = Math.round((100 + (perfect ? 100 : 0) + 60 * S.left + 2 * T.length) * S.mult * (b.kind === 'gold' ? 2 : 1)); S.score += pts; S.block = null; onEvent('land', { perfect, pts, off, block: b, floor: T.length });
    if (S.streak && S.streak % R.streak === 0) { S.base = T.length; S.lean = 0; S.stats.cements++; const life = S.lives < R.lives; if (life) S.lives++; onEvent('cement', { life }); }
    if (S.zone > before) onEvent('zone', { i: S.zone });
    spawn();
  }

  /** After a pause: a little more time for this block, three times at most. */
  S.resume = () => { if (resumes++ < 3 && S.block) S.block.age = Math.max(0, S.block.age - R.resume); };
  /** hand: { x, y } from -1 to 1 or null, closed: true, false, or null when the hand cannot be read. */
  S.step = (dt, { hand, closed }) => {
    if (S.over) return; S.t += dt; if (!S.block) spawn(); const b = S.block, top = S.tower.length;
    S.view += (top - S.view) * Math.min(1, dt * 5); S.hand = hand;
    if (hand) { const tx = hand.x * R.handX, ty = S.view + R.handLow + (hand.y + 1) / 2 * R.handHigh, m = R.handSpeed * dt; S.x += clamp((tx - S.x) * Math.min(1, dt * 20), -m, m); S.y += clamp((ty - S.y) * Math.min(1, dt * 20), -m, m); }
    // The tower swings a little more as it grows and as it loses its balance. Cement holds what is below.
    const h = S.tower.length - S.base, amp = h < 4 ? 0 : Math.min(0.6, 0.012 * (h - 3) + 0.4 * S.lean * S.lean * Math.min(1, (h - 3) / 4)); S.amp = (S.amp || 0) + (amp - (S.amp || 0)) * Math.min(1, dt * 1.5); S.sway = S.amp * wave(S.t / 3.4);

    if (closed === false) { openFor += dt; if (openFor >= R.release) { S.closed = false; hadOpen = true; } } else if (closed) { openFor = 0; S.closed = true; }
    b.in = Math.min(1, b.in + dt * 3); if (b.state !== 'drop') b.age += dt;
    if (b.state === 'hang') {
      const hx = b.x, hy = S.view + R.spawnUp + (1 - b.in) * 5; b.y = hy - R.rope - 1; b.hook = hy; const dx = S.x - hx, dy = S.y - hy;
      if (S.closed && hadOpen && b.in > 0.6 && hand && dx * dx + dy * dy < R.reach * R.reach) { b.state = 'held'; S.reactions.push(b.age); hadOpen = false; onEvent('grab', b); }
      else if (b.age >= b.limit) { b.state = 'drop'; b.late = true; b.vx = 0; onEvent('drop', b); }
    } else if (b.state === 'held') {
      const k = b.kind === 'steel' ? 10 : 13, ax = k * (S.x - b.x) - b.calm * b.vx + b.wind; b.vx += ax * dt; b.x += b.vx * dt;
      const y = Math.max(top + R.clear, S.y - R.rope - 1); b.y += (y - b.y) * Math.min(1, dt * 16); b.hook = S.y;
      if (!S.closed || b.age >= b.limit) { b.state = 'drop'; b.late = S.closed; if (S.closed) hadOpen = false; b.vx *= 0.6; b.vy = 0; onEvent('drop', b); }
    } else {
      b.vy += R.gravity * dt; b.vx += b.wind * 0.4 * dt; const y0 = b.y; b.y -= b.vy * dt; b.x += b.vx * dt;
      if (y0 >= top && b.y < top && !b.past) { const off = b.x - S.topX; if (Math.abs(off) < (b.w + S.topW) / 2 - 0.06) { b.y = top; land(off); return; } b.past = true; }
      if (b.y < S.view - 7) { const late = b.late; S.block = null; lose(late ? 'late' : 'beside'); if (!S.over) spawn(); }
    }
  };
  return S;
}

// ---- Recorded runs: fixed steps, rounded moves. A server plays the moves again and counts the points itself.
export const TICK = 1 / 60, SAMPLE = 3; // seconds per step; bytes per move (one move lasts two steps)
const byte = (v) => clamp(Math.round(v * 100) + 100, 0, 200);
export const packMove = (m, resume) => [byte(m.hand ? m.hand.x : 0), byte(m.hand ? m.hand.y : 0), (m.closed == null ? 2 : m.closed ? 1 : 0) | (m.hand ? 4 : 0) | (resume ? 128 : 0)];
export const unpackMove = (b, i = 0) => ({ hand: b[i + 2] & 4 ? { x: (Math.min(200, b[i]) - 100) / 100, y: (Math.min(200, b[i + 1]) - 100) / 100 } : null, closed: b[i + 2] & 2 ? null : !!(b[i + 2] & 1) });
export function createRecordedRun(o) {
  const S = createRun(o), log = []; let n = 0, now = null, rest = 0, resume = false;
  S.lead = 0; S.moves = () => Uint8Array.from(log); S.askResume = () => { resume = true; };
  S.advance = (dt, inp) => {
    rest += dt;
    while (rest >= TICK && !S.over) { if (n++ % 2 === 0) { const b = packMove(inp, resume); if (resume) S.resume(); resume = false; log.push(...b); now = unpackMove(b); } S.step(TICK, now); rest -= TICK; }
    S.lead = S.over ? 0 : rest;
  };
  return S;
}
export function replay(seed, moves) {
  const S = createRun({ seed });
  for (let i = 0; i + SAMPLE <= moves.length && !S.over; i += SAMPLE) { if (moves[i + 2] & 128) S.resume(); const m = unpackMove(moves, i); S.step(TICK, m); S.step(TICK, m); }
  return S;
}
/** No hand crosses the picture and closes on a block in under a quarter of a second, again and again. */
export function looksHuman(S) { const r = [...S.reactions].sort((a, b) => a - b); return r.length < 5 || r[r.length >> 1] > 0.25; }

/** Plays by itself, for the show behind the menus and for the tests. skill 1: hardly ever misses. noise(): -1…1 */
export function createPilot({ skill = 1, noise = () => 0 } = {}) {
  let hx = 0, hy = 0.3, closed = false, key = null, wait = 0, aim = 0;
  return (S, dt) => {
    const b = S.block; if (!b) return { hand: { x: hx, y: hy }, closed: false };
    if (key !== b.n) { key = b.n; wait = 0.12 + (1 - skill) * 0.35; aim = noise() * (1 - skill) * 0.55; }
    wait -= dt; let tx = hx * RULES.handX, ty = S.y, speed = 7 + 7 * skill; const up = (y) => (y - S.view - RULES.handLow) / RULES.handHigh * 2 - 1;
    if (b.state === 'hang' && wait <= 0) { tx = b.x; ty = b.hook; const near = Math.abs(S.x - b.x) < 0.7 && Math.abs(S.y - b.hook) < 0.9; if (near && b.in > 0.7) closed = true; }
    else if (b.state === 'held') {
      const goal = S.topX + aim; tx = goal - (b.wind / 13) * skill; ty = S.floors + 2.35; if (Math.abs(b.x - S.x) > 1.2) speed *= 0.6;
      const fall = 0.3 * skill, off = b.x + b.vx * fall - goal; if (Math.abs(off) < 0.09 + (1 - skill) * 0.45 && Math.abs(b.vx) < 0.5 + (1 - skill) * 2.2 && b.y < S.floors + 0.9 || (skill < 0.95 && S.left < 0.06)) closed = false;
    } else if (b.state === 'drop') closed = false;
    const dx = clamp(tx / RULES.handX - hx, -speed * dt / RULES.handX, speed * dt / RULES.handX), dy = clamp(up(ty) - hy, -3 * dt, 3 * dt); hx = clamp(hx + dx, -1, 1); hy = clamp(hy + dy, -1, 1);
    const j = (1 - skill) * 0.03; return { hand: { x: clamp(hx + noise() * j, -1, 1), y: clamp(hy + noise() * j, -1, 1) }, closed };
  };
}
