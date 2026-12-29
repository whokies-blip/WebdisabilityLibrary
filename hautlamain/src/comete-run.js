// "Comet": the rules, without camera or screen. A race in space: fly with a stick, take the rings, shoot what is in the way, reach the next gate in time.
// The ship moves in a window W wide and H high around the course; `d` is the distance along it. Only + - * / and square roots here,
// so that a server playing the same moves finds the same score.
export const RULES = {
  W: 5.2, H: 3, ship: 0.42, start: 28, gate: 1000, first: 14.5, less: 0.5, least: 5, prize: 0.5, cost: 2, speed: 50, faster: 4, fastest: 96, boost: 1.45, turbo: 1.7, reach: 90, rivals: 100, fire: 0.13, heat: 0.055, cool: 0.42, safe: 1.5, resume: 1.5, slack: 1.1,
};
export const SECTORS = 5;
function random(seed) { // mulberry32
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100;
/** A sine made of parabolas: the same to the last digit in every browser. */
export const wave = (t) => { const p = t - Math.floor(t), u = p < 0.5 ? 4 * p - 1 : 3 - 4 * p; return u * (1.5 - 0.5 * u * u); };
/** Where the course goes: only for the eyes. */
export const bend = (d) => ({ x: 34 * wave(d / 1430) + 13 * wave(d / 610 + 0.3), y: 15 * wave(d / 1010 + 0.6) + 6 * wave(d / 470) });
/** Seconds won at gate number i (from 0). */
export const bonus = (i) => Math.max(RULES.least, Math.round((RULES.first - RULES.less * i) * 10) / 10);
export const cruise = (d) => Math.min(RULES.fastest, RULES.speed + (RULES.faster * d) / RULES.gate);

/** Everything on the course, in order of distance, from a seed. kinds: ring, rock, mine, wall, foe, rival */
export function createCourse(seed) {
  const r = random(seed), { W, H } = RULES, list = []; let d = 170, gx = 0, gy = 0, last = '', n = 0;
  const add = (kind, o) => { const it = { kind, n: n++, ...o, d: r2(o.d), x: r2(o.x), y: r2(o.y) }; list.push(it); return it; };
  /** The free way moves, but never faster than a hand can follow. */
  const way = (max) => { gx = clamp(gx + (r() * 2 - 1) * max, -W * 0.84, W * 0.84); gy = clamp(gy + (r() * 2 - 1) * max * 0.62, -H * 0.8, H * 0.8); };
  const PARTS = {
    rings(k) { const m = 3 + Math.floor(r() * 3); for (let i = 0; i < m; i++) { way(2.6); add('ring', { d, x: gx, y: gy, r: 1.3 }); d += 27 + k; } },
    rocks(k) { const rows = 2 + Math.floor(r() * (2 + Math.min(2, k / 3))); for (let i = 0; i < rows; i++) { way(2.5); const m = 2 + Math.floor(r() * (2 + Math.min(3, k / 2))); for (let j = 0; j < m; j++) { const s = 0.7 + r() * 0.95; let x = 0, y = 0, ok = false; for (let q = 0; q < 6 && !ok; q++) { x = (r() * 2 - 1) * (W + 0.6); y = (r() * 2 - 1) * (H + 0.5); ok = (x - gx) * (x - gx) + (y - gy) * (y - gy) > (s + 1.25) * (s + 1.25); } if (ok) add('rock', { d: d + (r() - 0.5) * 9, x, y, r: s, hp: s < 1.05 ? 2 : 0 }); } d += 40 + k; } },
    wall(k) { const m = 1 + Math.floor(r() * (1.4 + Math.min(1.6, k / 4))); for (let i = 0; i < m; i++) { const side = Math.floor(r() * 4), open = Math.max(1.9, 2.7 - k * 0.08); const o = side === 0 ? { x0: -9, x1: W - open * 1.35, y0: -9, y1: 9 } : side === 1 ? { x0: -W + open * 1.35, x1: 9, y0: -9, y1: 9 } : side === 2 ? { x0: -9, x1: 9, y0: -9, y1: H - open } : { x0: -9, x1: 9, y0: -H + open, y1: 9 }; gx = side === 0 ? W - 1.3 : side === 1 ? 1.3 - W : clamp(gx, -2, 2); gy = side === 2 ? H - 0.9 : side === 3 ? 0.9 - H : clamp(gy, -1, 1); add('wall', { d, x: gx, y: gy, side, ...o }); d += 74 + k; } },
    mines(k) { const m = 3 + Math.floor(r() * (2 + Math.min(3, k / 2))); for (let i = 0; i < m; i++) { way(2.2); const a = r() * 2 - 1, b = r() * 2 - 1; add('mine', { d, x: clamp(gx + (a < 0 ? -1.75 : 1.75) + a * 0.5, -W, W), y: clamp(gy + b * 1.6, -H, H), r: 0.5, hp: 1 }); d += 17; } },
    foes(k) { const m = 1 + Math.floor(r() * (1.5 + Math.min(1.5, k / 3))); for (let i = 0; i < m; i++) add('foe', { d: d + i * 12, x: (i - (m - 1) / 2) * 3.4 + (r() - 0.5), y: (r() * 2 - 1) * 1.6, r: 1.05, hp: 3 + Math.min(3, Math.floor(k / 3)), phase: r2(r()), ax: r2(1 + r() * 1.6), ay: r2(0.5 + r() * 0.9), wait: r2(0.7 + r() * 0.8), every: r2(Math.max(1.05, 2 - k * 0.08)) }); d += 95; },
  };
  let rival = 260, foes = 0;
  function more() {
    const k = d / RULES.gate, order = ['rings', 'rocks', 'foes', 'wall', 'mines', 'rings', 'rocks']; let p = order[Math.floor(r() * order.length)];
    if (p === last) p = order[(order.indexOf(p) + 1 + Math.floor(r() * 3)) % order.length]; if (n === 0) p = 'rings'; else if (foes++ > 3) p = 'foes'; if (p === 'foes') foes = 0; if (k < 0.5 && p === 'wall') p = 'rings';
    last = p; const from = list.length; PARTS[p](k); d += Math.max(16, 34 - k * 1.6);
    while (rival < d) { add('rival', { d: rival + 60, x: (r() * 2 - 1) * W * 0.75, y: (r() * 2 - 1) * H * 0.7, r: 0.8, hp: 4, phase: r2(r()), v: r2(0.6 + r() * 0.13), hue: Math.floor(r() * 6) }); rival += 105 + r() * 60; }
    const part = list.splice(from); part.sort((a, b) => a.d - b.d || a.n - b.n); list.push(...part);
  }
  return { list, upTo(x) { while (d < x + 400) more(); return list; } };
}

/** Events: ring, boost, shot, spark {it}, kill {it, pts}, hit {why}, near, pass {place}, gate {i, s}, sector {i}, hot, over. */
export function createRun({ seed, onEvent = () => {} }) {
  const R = RULES, course = createCourse(seed); let next = 0, resumes = 0, ready = 0, lastX = 0;
  const S = {
    seed, t: 0, score: 0, dist: 0, time: R.start, speed: 30, x: 0, y: 0, vx: 0, vy: 0, stick: { x: 0, y: 0 }, turbo: 0, safe: 0, heat: 0, hot: false, chain: 0, mult: 1, place: R.rivals, gates: 0, over: false, live: [], shots: [], balls: [], target: null, jumps: 0,
    stats: { rings: 0, kills: 0, foes: 0, passed: 0, gates: 0, bestChain: 0, hits: 0, rocks: 0 },
    get sector() { return S.gates; }, get toGate() { return (S.gates + 1) * R.gate - S.dist; }, cruise: () => cruise(S.dist),
  };
  const link = () => { S.chain++; S.mult = Math.min(5, 1 + Math.floor(S.chain / 4)); S.stats.bestChain = Math.max(S.stats.bestChain, S.chain); }, win = (p) => { const v = Math.round(p * S.mult); S.score += v; return v; };
  function hurt(why, it) { if (S.safe > 0) return; S.safe = R.safe; S.speed *= 0.42; S.time -= R.cost; S.turbo = 0; S.chain = 0; S.mult = 1; S.stats.hits++; onEvent('hit', { why, it }); }
  function overtake() { if (S.place > 1) S.place--; S.stats.passed++; onEvent('pass', { place: S.place }); }
  function destroy(it) {
    it.gone = true; link(); const foe = it.kind === 'foe', rival = it.kind === 'rival'; S.stats.kills++; if (foe) { S.stats.foes++; S.time += R.prize; } if (it.kind === 'rock') S.stats.rocks++;
    onEvent('kill', { it, pts: win(foe ? 200 : rival ? 150 : it.kind === 'mine' ? 60 : 40) }); if (rival && !it.passed) { it.passed = true; overtake(); }
  }
  /** After a pause: a moment without danger, three times at most. */
  S.resume = () => { if (resumes++ < 3) S.safe = Math.max(S.safe, R.resume); };
  const near2 = (it) => (it.x - S.x) * (it.x - S.x) + (it.y - S.y) * (it.y - S.y);

  /** stick: { x, y } from -1 to 1, or null when no hand holds it; fire: true or false. */
  S.step = (dt, { stick, fire }) => {
    if (S.over) return; S.t += dt; S.time -= dt; S.safe = Math.max(0, S.safe - dt); S.turbo = Math.max(0, S.turbo - dt);
    // ---- Ship
    if (stick) { if (Math.abs(stick.x - lastX) > 1.25) S.jumps++; lastX = stick.x; S.stick.x = stick.x; S.stick.y = stick.y; } else { S.stick.x *= 0.9; S.stick.y *= 0.9; }
    const k = Math.min(1, dt * 9), wx = clamp((S.stick.x * R.W - S.x) * 7, -17, 17), wy = clamp((S.stick.y * R.H - S.y) * 7, -13, 13); S.vx += (wx - S.vx) * k; S.vy += (wy - S.vy) * k; S.x += S.vx * dt; S.y += S.vy * dt;
    const want = cruise(S.dist) * (S.turbo > 0 ? R.boost : 1); S.speed += clamp(want - S.speed, -40 * dt, (S.turbo > 0 ? 75 : 24) * dt); const go = S.speed * dt; S.dist += go;

    // ---- What comes near
    course.upTo(S.dist); while (next < course.list.length && course.list[next].d < S.dist + 190) { const it = { ...course.list[next++] }; if (it.kind === 'foe' || it.kind === 'rival') { it.bx = it.x; it.by = it.y; it.age = 0; } if (it.kind === 'foe') { it.rel = it.d - S.dist; it.stay = 25 + 4 * wave(it.phase); } S.live.push(it); }
    for (const it of S.live) {
      if (it.gone) continue;
      if (it.kind === 'rival') { it.age += dt; it.d += it.v * cruise(S.dist) * dt; it.x = clamp(it.bx + 1.3 * wave(it.phase + it.age * 0.21), -R.W, R.W); it.y = clamp(it.by + 0.8 * wave(it.phase * 3 + it.age * 0.17), -R.H, R.H); }
      if (it.kind === 'foe') {
        it.age += dt; const leave = it.age > 11; if (leave) it.rel += 70 * dt; else it.rel += clamp(it.stay - it.rel, -58 * dt, 30 * dt); it.d = S.dist + it.rel; it.x = clamp(it.bx + it.ax * wave(it.phase + it.age * 0.19), -R.W, R.W); it.y = clamp(it.by + it.ay * wave(it.phase * 2 + it.age * 0.27), -R.H, R.H);
        if (leave && it.rel > 190) it.gone = true; if (!leave && it.rel < it.stay + 3) { it.wait -= dt; if (it.wait <= 0) { it.wait += it.every; S.balls.push({ d: it.d, x: it.x, y: it.y, tx: S.x, ty: S.y, rel: it.rel, from: it.rel, x0: it.x, y0: it.y }); onEvent('ball', it); } }
      } else {
        const z = it.d - S.dist;
        if (it.kind === 'ring') { if (z <= 0) { it.gone = true; if (near2(it) < it.r * it.r) { it.taken = true; link(); S.stats.rings++; S.turbo = R.turbo; onEvent('ring', { it, pts: win(50) }); } } }
        else if (it.kind === 'wall') { if (z <= 0) { it.gone = true; const m = R.ship * 0.7; if (S.x + m > it.x0 && S.x - m < it.x1 && S.y + m > it.y0 && S.y - m < it.y1) hurt('wall', it); else { S.score += 20; onEvent('near', it); } } }
        else { const s = it.r + R.ship * 0.75; if (z < s && z > -s && near2(it) + z * z * 0.6 < s * s) { if (it.kind !== 'rock' && it.kind !== 'rival') it.gone = true; if (it.kind === 'rival') { if (!it.bump) { it.bump = true; it.d += 9; } } hurt(it.kind, it); } }
        if (it.kind === 'rival' && !it.passed && it.d < S.dist - 1) { it.passed = true; link(); win(100); overtake(); }
        if (z < -14) it.gone = true;
      }
    }

    // ---- Shooting: straight ahead, a little help towards what is almost in line
    let best = null, bz = 1e9; for (const it of S.live) { if (it.gone || !it.hp || it.kind === 'ring') continue; const z = it.d - S.dist, a = it.r + 0.75 + z * 0.012; if (z > 3 && z < R.reach && near2(it) < a * a && z < bz) { best = it; bz = z; } } S.target = best;
    ready -= dt; if (S.hot) { S.heat -= R.cool * 1.3 * dt; if (S.heat <= 0.25) S.hot = false; } else if (!fire || ready > R.fire) S.heat = Math.max(0, S.heat - R.cool * dt);
    if (fire && !S.hot && ready <= 0) { ready = R.fire; S.heat += R.heat; S.shots.push({ x: S.x, y: S.y, d: S.dist + 1.5, it: best }); onEvent('shot', best); if (S.heat >= 1) { S.hot = true; onEvent('hot'); } }
    for (const s of S.shots) {
      const was = s.d; s.d += (S.speed + 210) * dt; const it = s.it; if (it && !it.gone) { const z = it.d - s.d, q = z > 0 ? Math.min(1, (260 * dt) / (z + 260 * dt)) : 1; s.x += (it.x - s.x) * q; s.y += (it.y - s.y) * q; }
      for (const o of S.live) { if (o.gone || !o.r || o.kind === 'ring' || o.d < was - 0.5 || o.d > s.d) continue; const a = o.r + 0.3, dx = o.x - s.x, dy = o.y - s.y; if (dx * dx + dy * dy < a * a) { s.gone = true; if (o.hp) { o.hp--; o.flash = S.t; if (!o.hp) destroy(o); else onEvent('spark', { it: o }); } else onEvent('spark', { it: o }); break; } }
      if (s.d > S.dist + R.reach + 30) s.gone = true;
    }
    for (const b of S.balls) { b.rel -= 27 * dt; b.d = S.dist + b.rel; const q = clamp(1 - b.rel / b.from, 0, 1.4); b.x = b.x0 + (b.tx - b.x0) * q; b.y = b.y0 + (b.ty - b.y0) * q; if (b.rel < 0.6 && b.rel > -0.8 && near2(b) < 0.62 * 0.62) { b.gone = true; hurt('ball', b); } if (b.rel < -9) b.gone = true; }
    if (S.live.some((x) => x.gone)) S.live = S.live.filter((x) => !x.gone); if (S.shots.some((x) => x.gone)) S.shots = S.shots.filter((x) => !x.gone); if (S.balls.some((x) => x.gone)) S.balls = S.balls.filter((x) => !x.gone);

    // ---- Gates and clock
    S.score += go * 0.4; if (S.dist >= (S.gates + 1) * R.gate) { const s = bonus(S.gates), left = Math.round(S.time * 10); S.time += s; S.gates++; S.stats.gates = S.gates; S.score += left; onEvent('gate', { i: S.gates, s, pts: left }); }
    if (S.time <= 0) { S.time = 0; S.over = true; S.score = Math.round(S.score); onEvent('over', { left: Math.ceil(S.toGate) }); }
  };
  return S;
}

// ---- Recorded runs: fixed steps, rounded moves. A server plays the moves again and counts the points itself.
export const TICK = 1 / 60, SAMPLE = 3; // seconds per step; bytes per move (one move lasts two steps)
const byte = (v) => clamp(Math.round(v * 100) + 100, 0, 200);
export const packMove = (m, resume) => [byte(m.stick ? m.stick.x : 0), byte(m.stick ? m.stick.y : 0), (m.fire ? 1 : 0) | (m.stick ? 4 : 0) | (resume ? 128 : 0)];
export const unpackMove = (b, i = 0) => ({ stick: b[i + 2] & 4 ? { x: (Math.min(200, b[i]) - 100) / 100, y: (Math.min(200, b[i + 1]) - 100) / 100 } : null, fire: !!(b[i + 2] & 1) });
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
/** No hand throws a stick from one end to the other in a thirtieth of a second, again and again. */
export function looksHuman(S) { return S.jumps <= 4 + S.t / 20; }

/** Plays by itself, for the show behind the menus and for the tests. skill 1: sees everything. noise(): -1…1 */
export function createPilot({ skill = 1, noise = () => 0 } = {}) {
  let tx = 0, ty = 0, x = 0, y = 0, wait = 0, fire = false, ox = 0, oy = 0; const { W, H } = RULES;
  return (S, dt) => {
    wait -= dt; if (wait <= 0) {
      wait = 0.07 + (1 - skill) * 0.28; ox = noise() * (1 - skill) * 1.5; oy = noise() * (1 - skill) * 1.1; const v = S.speed, horizon = v * (0.9 + 0.8 * skill); let best = 1e9;
      const aim = S.live.filter((i) => (i.kind === 'foe' || i.kind === 'rival' || i.kind === 'mine') && i.d - S.dist > 6 && i.d - S.dist < 85).sort((a, b) => (a.kind === 'foe' ? 0 : 1) - (b.kind === 'foe' ? 0 : 1) || a.d - b.d)[0], ring = S.live.find((i) => i.kind === 'ring' && i.d > S.dist + 2);
      for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) {
        const px = (i / 6 - 1) * W, py = (j / 4 - 1) * H; let c = 0.05 * (Math.abs(px - S.x) + Math.abs(py - S.y)) + 0.02 * (Math.abs(px) + Math.abs(py));
        for (const it of S.live) { const z = it.d - S.dist; if (z < -1 || z > horizon || it.kind === 'ring' || it.kind === 'foe') continue; const near = 1.3 - z / horizon; if (it.kind === 'wall') { if (px + 0.5 > it.x0 && px - 0.5 < it.x1 && py + 0.5 > it.y0 && py - 0.5 < it.y1) c += 14 * near; } else { const s = it.r + 0.85, q = (px - it.x) * (px - it.x) + (py - it.y) * (py - it.y); if (q < s * s) c += 9 * near * (1.3 - q / (s * s)); } }
        for (const b of S.balls) if (b.rel > 0) { const q = (px - b.tx) * (px - b.tx) + (py - b.ty) * (py - b.ty); if (q < 1.3) c += 7 * (1.3 - q); }
        if (ring && ring.d - S.dist < horizon * 1.2) c += 0.75 * Math.sqrt((px - ring.x) * (px - ring.x) + (py - ring.y) * (py - ring.y)); else if (aim) c += 0.42 * Math.sqrt((px - aim.x) * (px - aim.x) + (py - aim.y) * (py - aim.y));
        if (c < best) { best = c; tx = px; ty = py; }
      }
      fire = !!S.target && S.heat < 0.9 && (skill > 0.25 || noise() > -0.4);
    }
    const lim = (3.2 + 3.5 * skill) * dt; x += clamp((tx + ox) / W - x, -lim, lim); y += clamp((ty + oy) / H - y, -lim, lim); return { stick: { x: clamp(x, -1, 1), y: clamp(y, -1, 1) }, fire };
  };
}
