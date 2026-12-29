// The rules of "Hands up!" (haut-la-main.html), without camera, picture or sound: a tunnel made from a seed, and a run
// through it. Same seed = same tunnel, so people can compare scores and challenge each other (test/haut-la-main.test.js).

/** Tempo, length in beats, beats between two obstacles, speed (m/s). The last world repeats, a little faster each time. */
export const WORLDS = [
  { bpm: 100, beats: 40, gaps: [4], v: 17 },
  { bpm: 110, beats: 48, gaps: [4, 3], v: 20 },
  { bpm: 120, beats: 48, gaps: [3], v: 23 },
  { bpm: 128, beats: 56, gaps: [3, 2], v: 26 },
  { bpm: 134, beats: 64, gaps: [3, 2, 2], v: 29 },
];
export const RULES = {
  hold: 0.11, // s: a number of fingers counts once it is steady, so fingers passing by open nothing
  ahead: 2.6, // s: a door listens to the hand from here on
  lane: 0.5, // steer beyond which the player is in a side lane
  slack: 0.09, // s: tolerance around a wall
  safe: 1.6, // s without damage after a hit
  lives: 3, streakPerLife: 15,
  energy: 24, hyper: 6, // orbs to fill the gauge, seconds of hyper mode
  laneX: 1.7, duckY: 1.2, handX: 3.9, handY: 2.2, grab: 1.15, // metres
};
const LEAD = 6; // beats before the first obstacle
const mm = (v) => Math.round(v * 1000) / 1000; // browsers may differ on the last digit of a cosine: a run must give the same score everywhere

export function dailySeed(d = new Date()) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

function random(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/** The tunnel, made as far as needed. Obstacles: { kind: 'door' | 'wall' | 'bar' | 'combo', n: fingers, free: -1 | 0 | 1, label, t, z }. */
export function createTrack(seed) {
  const rnd = random(seed), pick = (a) => a[Math.floor(rnd() * a.length)];
  const worlds = [], obstacles = [], orbs = [];
  let t0 = 0, z0 = 0, lastN = null, last = null, orbSide = rnd() < 0.5 ? -1 : 1, orbRun = 0;
  const first = [{ kind: 'door', n: 5 }, { kind: 'wall', free: 1 }, { kind: 'door', n: 2 }, { kind: 'wall', free: -1 }, { kind: 'door', n: 0 }, { kind: 'door', n: 1 }];

  function label(n, w) {
    if (n === 0 || w < 2 || rnd() > (w === 2 ? 0.35 : 0.55)) return n === 0 ? 'fist' : String(n);
    if (n > 1 && (w < 3 || rnd() < 0.5)) { const a = 1 + Math.floor(rnd() * (n - 1)); return `${a}+${n - a}`; }
    const b = 1 + Math.floor(rnd() * 3); return `${n + b}−${b}`;
  }
  const digit = (w) => { let n; do n = pick(w === 0 ? [0, 1, 2, 5] : [0, 1, 2, 3, 4, 5]); while (n === lastN); return n; };
  function make(w, gap) {
    if (first.length) { const o = first.shift(); if (o.kind === 'door') { lastN = o.n; o.label = o.n === 0 ? 'fist' : String(o.n); } return o; }
    for (;;) {
      const r = rnd(), combo = [0, 0, 0.22, 0.3, 0.38][w], bar = w === 0 ? 0 : 0.14, wall = w === 0 ? 0.4 : 0.26;
      const kind = r < combo ? 'combo' : r < combo + bar ? 'bar' : r < combo + bar + wall ? 'wall' : 'door';
      const side = last?.free || 0;
      if (kind === 'bar' && last?.kind === 'bar') continue;
      if (kind === 'wall' || kind === 'combo') {
        const free = kind === 'combo' || w === 0 ? pick([-1, 1]) : pick([-1, 1, -1, 1, 0]);
        if (kind === 'wall' && last?.kind === 'wall' && last.free === free) continue;
        if (gap === 2 && side && free === -side) continue; // from one side to the other in under a second: too much
        if (kind === 'wall') return { kind, free };
        const n = lastN = digit(w); return { kind, free, n, label: label(n, w) };
      }
      if (kind === 'bar') return { kind };
      const n = lastN = digit(w); return { kind, n, label: label(n, w) };
    }
  }
  function addWorld() {
    const i = worlds.length, k = Math.min(i, WORLDS.length - 1), W = WORLDS[k], more = i - k;
    const bpm = Math.min(148, W.bpm + more * 4), v = W.v + more * 1.5, beat = 60 / bpm, len = W.beats * beat;
    const world = { i, bpm, beat, v, t0, z0, t1: t0 + len, z1: z0 + len * v };
    worlds.push(world);
    let b = i === 0 ? LEAD : 2;
    for (let j = 0; b < W.beats; j++) {
      const gap = W.gaps[Math.min(W.gaps.length - 1, Math.floor((b / W.beats) * W.gaps.length))];
      const o = { i: obstacles.length, world: i, ...make(k, gap), t: t0 + b * beat, gap: gap * beat, open: false, state: 'ahead' };
      o.z = z0 + b * beat * v;
      obstacles.push(o); last = o;
      // A trail of orbs before the next obstacle, for the hand. It stays on one side for a while: no hand waving in front of the face.
      if (o.i >= 2 && rnd() < 0.62) {
        if (++orbRun > 3) { orbRun = 0; orbSide = -orbSide; }
        const c = gap <= 2 ? 3 : 5, ph = rnd() * 6.28, up = rnd() * 0.5 - 0.1;
        for (let q = 0; q < c; q++) {
          const at = o.t + o.gap * (0.24 + (0.5 * q) / (c - 1)), a = ph + q * 0.7;
          if (at < world.t1) orbs.push({ t: at, z: z0 + (at - t0) * v, x: mm(orbSide * (1.9 + 0.5 * Math.cos(a))), y: mm(up + 0.8 * Math.sin(a)), state: 'ahead' });
        }
      }
      b += gap;
    }
    t0 = world.t1; z0 = world.z1;
  }
  const until = (t) => { while (t0 < t) addWorld(); };
  const worldAt = (t) => { until(t + 0.001); return worlds.find((w) => t < w.t1) || worlds[worlds.length - 1]; };
  const distAt = (t) => { const w = worldAt(Math.max(0, t)); return w.z0 + (Math.max(0, t) - w.t0) * w.v; };
  until(1);
  return { seed, worlds, obstacles, orbs, until, worldAt, distAt };
}

/**
 * A run. Each frame: step(dt, { steer: -1..1, duck: 0..1, fingers: 0..5 or null, hand: { x, y } in -1..1 or null }).
 * onEvent(type, data): open, pass, hit, orb, hyper, hyperEnd, world, life, over.
 */
export function createRun({ seed, onEvent = () => {} }) {
  const R = RULES, track = createTrack(seed);
  const S = {
    track, t: 0, dist: 0, score: 0, lives: R.lives, streak: 0, energy: 0, hyperT: 0, safeT: 0, over: false, world: track.worlds[0], x: 0, y: 0,
    stats: { doors: 0, perfect: 0, walls: 0, ducks: 0, combos: 0, orbs: 0, hypers: 0, bestStreak: 0, smashed: 0, hits: 0 },
  };
  let iO = 0, iB = 0, f = null, fSince = 0, bonus = 0, aim = null, aimT = 0, resumes = 0;
  S.reactions = []; // seconds between the moment a door listens and the moment it opens
  Object.defineProperty(S, 'mult', { get: () => Math.min(5, 1 + Math.floor(S.streak / 5)) * (S.hyperT > 0 ? 2 : 1) });
  Object.defineProperty(S, 'next', { get: () => track.obstacles[iO] });
  /** The door the hand is working on: the first closed one, whatever walls stand before it. */
  S.door = () => { for (let i = iO; i < track.obstacles.length; i++) { const o = track.obstacles[i]; if (o.t - S.t > R.ahead) return null; if (o.n != null && !o.open) return o; } return null; };
  const inLane = (free, s) => (free === 0 ? Math.abs(s) < R.lane : s * free > R.lane);

  S.step = (dt, inp) => {
    if (S.over || !(dt > 0)) return;
    S.t += dt; track.until(S.t + 6);
    const w = track.worldAt(S.t);
    if (w !== S.world) { S.world = w; onEvent('world', w); }
    S.dist = track.distAt(S.t);
    if (S.safeT > 0) S.safeT -= dt;
    if (S.hyperT > 0 && (S.hyperT -= dt) <= 0) { S.hyperT = 0; S.safeT = Math.max(S.safeT, 0.8); onEvent('hyperEnd'); }
    S.x = inp.steer * R.laneX; S.y = -inp.duck * R.duckY;

    // Fingers
    if (inp.fingers !== f) { f = inp.fingers; fSince = S.t; }
    const d = S.door();
    if (d !== aim) { aim = d; aimT = S.t; }
    if (d && f === d.n && S.t - fSince >= R.hold - 1e-9) {
      d.open = true; d.openT = S.t; S.reactions.push(S.t - aimT); d.perfect = d.t - S.t > d.gap * 0.45;
      onEvent('open', d);
    }
    // Walls, bars and doors arriving
    for (let o; (o = track.obstacles[iO]) && S.t >= o.t - R.slack;) {
      const body = o.kind === 'door' || (o.kind === 'bar' ? inp.duck > 0.5 : inLane(o.free, inp.steer));
      if (body) o.body = true;
      const smash = S.hyperT > 0 || S.safeT > 0;
      if (S.t < o.t + (o.kind === 'door' ? 0.04 : R.slack)) break;
      iO++;
      if (o.body && (o.n == null || o.open)) pass(o);
      else if (smash) { o.state = 'smashed'; S.stats.smashed++; onEvent('pass', { o, pts: 0, smashed: true }); }
      else hit(o);
      if (S.over) return;
    }
    // Orbs, caught by the hand
    for (let i = iB; i < track.orbs.length; i++) {
      const b = track.orbs[i];
      if (b.t > S.t) break;
      iB = i + 1;
      const h = inp.hand, dx = h ? S.x + h.x * R.handX - b.x : 0, dy = h ? S.y + h.y * R.handY - b.y : 0, near = S.hyperT > 0 || (h && dx * dx + dy * dy < R.grab * R.grab);
      if (!near) { b.state = 'missed'; continue; }
      b.state = 'caught'; S.stats.orbs++; bonus += 10 * S.mult;
      if (S.hyperT <= 0) { S.energy++; }
      onEvent('orb', b);
      if (S.energy >= R.energy) { S.energy = 0; S.hyperT = R.hyper; S.stats.hypers++; onEvent('hyper'); }
    }
    S.score = Math.floor(S.dist) + bonus;
  };
  /** After a pause: two seconds to find one's feet, three times at most. */
  S.resume = () => { if (resumes++ < 3) S.safeT = Math.max(S.safeT, 2); };
  function pass(o) {
    o.state = 'passed'; S.streak++; S.stats.bestStreak = Math.max(S.stats.bestStreak, S.streak);
    const base = { door: 100, wall: 80, bar: 100, combo: 200 }[o.kind], pts = Math.round(base * (o.perfect ? 1.5 : 1)) * S.mult;
    bonus += pts;
    S.stats[{ door: 'doors', wall: 'walls', bar: 'ducks', combo: 'combos' }[o.kind]]++;
    if (o.perfect) S.stats.perfect++;
    onEvent('pass', { o, pts });
    if (S.streak % R.streakPerLife === 0 && S.lives < R.lives) { S.lives++; onEvent('life'); }
  }
  function hit(o) {
    o.state = 'hit'; S.lives--; S.streak = 0; S.safeT = R.safe; S.stats.hits++;
    onEvent('hit', o);
    if (S.lives <= 0) { S.over = true; S.score = Math.floor(S.dist) + bonus; onEvent('over', o); }
  }
  return S;
}

// ---- Recorded runs: the game moves in fixed steps on rounded moves, so the same moves always give the same score.
// A server can play a run again from its moves and count the points itself, instead of trusting a number.
export const TICK = 1 / 60, SAMPLE = 5; // seconds per step; bytes per move (one move lasts two steps)
const byte = (v, k) => Math.max(0, Math.min(200, Math.round(v * 100) + k));
export const packMove = (m, resume) => [byte(m.steer, 100), Math.min(100, byte(m.duck, 0)) | (resume ? 128 : 0), (m.fingers ?? 7) | (m.hand ? 8 : 0), byte(m.hand ? m.hand.x : 0, 100), byte(m.hand ? m.hand.y : 0, 100)];
export const unpackMove = (b, i = 0) => ({ steer: (Math.min(200, b[i]) - 100) / 100, duck: Math.min(100, b[i + 1] & 127) / 100, fingers: (b[i + 2] & 7) > 5 ? null : b[i + 2] & 7, hand: b[i + 2] & 8 ? { x: (Math.min(200, b[i + 3]) - 100) / 100, y: (Math.min(200, b[i + 4]) - 100) / 100 } : null });

/** A run that remembers its moves. advance(dt, moves) on every frame; S.lead: seconds not played yet, to draw between two steps. */
export function createRecordedRun(o) {
  const S = createRun(o), log = []; let n = 0, now = null, rest = 0, resume = false;
  S.lead = 0; S.moves = () => Uint8Array.from(log); S.askResume = () => { resume = true; };
  S.advance = (dt, inp) => {
    rest += dt;
    while (rest >= TICK && !S.over) {
      if (n++ % 2 === 0) { const b = packMove(inp, resume); if (resume) S.resume(); resume = false; log.push(...b); now = unpackMove(b); }
      S.step(TICK, now); rest -= TICK;
    }
    S.lead = S.over ? 0 : rest;
  };
  return S;
}
export function replay(seed, moves) {
  const S = createRun({ seed });
  for (let i = 0; i + SAMPLE <= moves.length && !S.over; i += SAMPLE) { if (moves[i + 1] & 128) S.resume(); const m = unpackMove(moves, i); S.step(TICK, m); S.step(TICK, m); }
  return S;
}
/** Nobody shows the right fingers, camera included, in under 0.17 s again and again. */
export function looksHuman(S) { const r = [...S.reactions].sort((a, b) => a - b); return r.length < 5 || r[r.length >> 1] > 0.17; }

/** Plays by itself: the show behind the menu, and the tests. */
export function pilot(S) {
  const R = RULES, near = S.next, d = S.door(), wall = near && near.t - S.t < 0.9 ? near : null;
  const b = S.track.orbs.find((o) => o.state === 'ahead' && o.t >= S.t);
  const steer = wall && wall.free ? wall.free * 0.95 : 0, duck = wall?.kind === 'bar' ? 1 : 0;
  const hand = b && b.t - S.t < 1.2 ? { x: (b.x - steer * R.laneX) / R.handX, y: (b.y + duck * R.duckY) / R.handY } : { x: 0.45, y: -0.1 };
  return { steer, duck, fingers: d ? d.n : null, hand };
}

/** A challenge link holds the tunnel, the score to beat, how far that run went and a first name. */
export const writeChallenge = ({ seed, score, dist, name }) => [seed, score, Math.floor(dist), encodeURIComponent(name || '')].join('~');
export function readChallenge(s) {
  const m = /^(\d{1,9})~(\d{1,7})~(\d{1,6})~(.*)$/.exec(s || '');
  if (!m) return null;
  let name = ''; try { name = decodeURIComponent(m[4]); } catch { /* damaged link: no name */ }
  return { seed: +m[1], score: +m[2], dist: +m[3], name: name.replace(/[<>&"\p{C}]/gu, '').trim().slice(0, 16) };
}
