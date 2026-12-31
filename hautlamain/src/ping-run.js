// "Ping!": the rules, without camera or screen. The hand is the bat. A stroke is drawn in advance as two arcs with a bounce between them, so everyone gets exactly the same ball.
// Across: x (-2.2…2.2 on the table). Up: y (0 is the table). Along: z, the player stands at +4.6, the opponent at -4.6, the net at 0.
import { PEOPLE } from './deco-people.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const END = 4.6, HALF = 2.2, REACH = 3.4, RULES = { hearts: 5, zones: 4, intro: 2.4, serve: 0.5, point: 1.15, beaten: 2.6, early: 0.05, late: 0.1, energy: 3, fast: 2.8, ladder: 12 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
/** To and fro between -1 and 1: 0 at 0, back to 0 at 1. */
const wave = (s, n) => { let u = s * n; u -= Math.floor(u); const v = u < 0.5 ? 4 * u * (1 - 2 * u) * 2 : -4 * (u - 0.5) * (1 - 2 * (u - 0.5)) * 2; return v; };
// The secret stroke of each opponent. tier: how far up the ladder; pace, legs: how fast the ball and the opponent are; often: how likely the secret stroke is
export const TRICKS = { odette: ['lob', 1, 0.85, 0.85, 0.6], basile: ['lob', 1, 0.95, 0.9, 0.35], suzanne: ['curve', 1, 0.95, 1, 0.35], blanc: ['corner', 1, 1, 0.9, 0.6], leo: ['rush', 2, 1, 1.35, 0.45], rosa: ['cactus', 2, 1, 1, 1], yvon: ['wave', 2, 1, 0.9, 0.5], zoe: ['float', 2, 0.95, 1.15, 0.5], paolo: ['heavy', 2, 1, 0.85, 0.55], rita: ['curve', 3, 1, 1, 0.75], noor: ['paint', 3, 1, 1.05, 0.4], gus: ['zigzag', 3, 1.05, 0.95, 0.5], perle: ['float', 3, 1.05, 1.1, 0.65], ines: ['double', 3, 1, 1.1, 0.4], norbert: ['skid', 4, 1.05, 0.8, 0.6], quartz: ['ghost', 4, 1.05, 1, 0.55], bip: ['laser', 4, 1.15, 1.2, 0.45], vlad: ['vanish', 4, 1.05, 1.2, 0.6] };
const WHO = PEOPLE.map((p) => p.id);
/** The opponents of the day, from the kindest to the worst, then anybody, faster and faster. */
export function ladderOf(seed) { const r = numbers((seed * 29 + 1717) >>> 0), out = []; for (const [tier, n] of [[1, 2], [2, 3], [3, 3], [4, 4]]) { const l = WHO.filter((id) => TRICKS[id][1] === tier); for (let k = 0; k < n; k++) out.push(l.splice(Math.floor(r() * l.length), 1)[0]); } const all = [...WHO]; for (let k = 0; k < 28; k++) out.push(all[Math.floor(r() * all.length)]); return out; }
/** How strong the n-th opponent is. */
export function levelOf(n, id) { const [trick, , pace, legs, often] = TRICKS[id]; let time = 1.66; for (let k = 0; k < n; k++) time *= k < 9 ? 0.915 : 0.93; return { id, trick, often: Math.min(1, often + n * 0.015), time: Math.max(0.28, time / pace), legs: (1.9 + Math.min(3.4, n * 0.24)) * legs, react: Math.max(0.14, 0.4 - n * 0.018), slip: Math.max(0.04, 0.17 - n * 0.009), wide: 0.75 + Math.min(1.35, n * 0.13), hp: 3, bat: Math.max(0.5, 0.98 - n * 0.028) }; }

/** Where a ball is, t seconds after it was struck: [x, y, z]. */
export function at(s, t) {
  let u = clamp(t / s.T, 0, 1.4); if (s.warp > 0) u = u < 1 ? mix(u, u * u, s.warp) : u; if (s.warp < 0 && u < 1) { const c = u - 0.5; u = mix(u, 4 * c * c * c + 0.5, -s.warp); } const k = s.k, F = s.from, G = s.to; let q, x, y, z;
  if (u < k) { q = u / k; x = mix(F[0], s.bx, q); z = mix(F[2], s.bz, q); y = F[1] * (1 - q) + 4 * s.h1 * q * (1 - q); } else { q = (u - k) / (1 - k); x = mix(s.bx, G[0], q); z = mix(s.bz, G[2], q); y = G[1] * q + 4 * s.h2 * q * (1 - q); }
  const all = Math.min(1, u); x += s.curve * 4 * all * (1 - all) + s.sway * wave(all, s.turns) * (1 - all * 0.35); return [x, y, z];
}
const stroke = (from, bx, bz, to, T, o = {}) => ({ from, bx, bz, to, T, k: 0.58, h1: 0.6, h2: 0.42, curve: 0, sway: 0, turns: 2, warp: 0, hide: false, big: false, ...o });

/** Where the ball would land if it were struck now: the side of the bat that meets it, and the swing. */
export function aimOf(H, bat, p, star = null) { const dx = clamp((p[0] - H.x) / bat, -1, 1), aim = dx * 1.35 + clamp(H.vx, -7, 7) * 0.27 + p[0] * 0.12; let tx = aim / (1 + Math.abs(aim) * 0.12), tz = clamp(-2.5 + clamp(-H.vy, -4, 4) * 0.22, -3.5, -1.1), on = false; if (star && Math.abs(tx - star.x) < 0.62) { tx = mix(tx, star.x, 0.75); tz = star.z; on = true; } return { x: tx, z: tz, on, dx, out: Math.abs(tx) > HALF + 0.12 }; }

export function createRun({ seed, onEvent = () => {}, from = 0 }) {
  const S = { seed, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: true, phase: 'intro', wait: 0, foe: null, hp: 0, ox: 0, goal: 0, balls: [], star: null, energy: 0, rally: 0, hand: { x: 0, y: 1.2, vx: 0, vy: 0 }, block: null, fx: '', swing: 0, leaps: 0, stats: { beaten: 0, points: 0, rally: 0, stars: 0, smash: 0, clean: 0, corner: 0, streak: 0, hits: 0 } }; const ladder = ladderOf(seed), r = numbers((seed * 53 + 911) >>> 0); let past = [], clean = true, streak = 0, id = 0, known = '';
  const add = (p, x, y, z) => { S.score += p * S.mult; onEvent('points', { p: p * S.mult, x, y, z }); };
  function enter() { S.foe = levelOf(S.n, ladder[S.n % ladder.length]); S.hp = S.foe.hp; S.zone = Math.floor(S.n / 3) % RULES.zones; S.phase = 'intro'; S.busy = true; S.wait = RULES.intro; S.ox = 0; S.goal = 0; S.balls = []; S.star = null; S.block = S.foe.trick === 'cactus' ? { x: r.in(-0.9, 0.9) } : null; S.fx = ''; clean = true; known = ''; onEvent('foe', S.foe); }
  const serve = () => { S.phase = 'serve'; S.busy = false; S.wait = RULES.serve; S.balls = []; S.rally = 0; S.goal = 0; S.fx = ''; };
  /** The opponent plays the ball from where it is. */
  function foePlays(x, y, first = false) {
    const f = S.foe, tired = Math.min(0.3, S.rally * 0.012), trick = !first && r() < f.often ? f.trick : '', side = r() < 0.5 ? -1 : 1, w = f.wide, o = {}; let px = clamp(side * r.in(0.25, 1) * w + S.hand.x * 0.15, -2.5, 2.5), py = r.in(0.75, 1.75), T = f.time * (first ? 1.18 : 1) * (1 + tired);
    if (trick === 'lob') { o.h1 = 2.3; o.h2 = 1; py = r.in(1.2, 2.2); T *= 1.22; } if (trick === 'corner') { px = side * Math.min(2.5, w * 1.5); T *= 1.05; } if (trick === 'curve') { o.curve = -side * r.in(0.9, 1.5); T *= 1.06; } if (trick === 'rush') { o.warp = 0.75; T *= 1.12; } if (trick === 'float') { o.warp = -0.6; o.h1 = 1.1; T *= 1.25; } if (trick === 'wave') { o.sway = 0.85; o.turns = 1.5; T *= 1.12; } if (trick === 'zigzag') { o.sway = 0.6; o.turns = 3; T *= 1.12; } if (trick === 'heavy') { o.big = true; o.h1 = 1.3; o.h2 = 0.85; py = r.in(1.5, 2.3); T *= 1.1; } if (trick === 'skid') { o.h2 = 0.05; py = r.in(0.32, 0.5); T *= 1.06; } if (trick === 'laser') { T *= 0.8; o.h1 = 0.42; px = side * r.in(0.2, 0.9); } if (trick === 'vanish') { o.hide = true; T *= 1.08; }
    const bz = r.in(1.7, 3), bx = mix(x, px, 0.62), s = stroke([x, clamp(y, 0.5, 1.7), -END], clamp(bx, -1.95, 1.95), bz, [px, py, END], T, o); if (trick) { S.fx = trick; if (known !== trick) { known = trick; onEvent('trick', { trick, id: f.id }); } } S.swing = 0.3; S.goal = clamp(x * 0.25, -1, 1); S.balls.push({ id: ++id, mine: false, t: 0, s, trick }); onEvent('foehit', { x, y, trick });
    if (trick === 'ghost') for (const d of [-1, 1]) { const gx = clamp(px + d * r.in(1.1, 1.7), -3, 3); S.balls.push({ id: ++id, mine: false, t: 0, ghost: true, trick, s: { ...s, bx: clamp(mix(x, gx, 0.62), -2.1, 2.1), to: [gx, r.in(0.8, 1.7), END] } }); } if (trick === 'double') { const gx = clamp(-px * 0.9, -2.2, 2.2); S.balls.push({ id: ++id, mine: false, t: -0.62, trick, second: true, s: { ...s, bx: clamp(mix(x, gx, 0.62), -1.95, 1.95), to: [gx, r.in(0.8, 1.6), END] } }); }
    if (!S.star && !first && r() < 0.62) { let sx = r.in(-1.7, 1.7); if (Math.abs(sx - S.ox) < 0.9) sx = sx > 0 ? sx - 1.5 : sx + 1.5; S.star = { x: clamp(sx, -1.75, 1.75), z: -r.in(1.6, 3.1), left: 3 }; onEvent('star', S.star); }
  }
  /** The bat meets the ball. off: how far from its middle, 0…1. */
  function strike(b, p) {
    const H = S.hand, v = Math.sqrt(H.vx * H.vx + H.vy * H.vy), power = clamp((v - 1.2) / 5, 0, 1), superb = S.energy >= RULES.energy && v > RULES.fast, { x: tx, z: tz, dx, out } = aimOf(H, S.foe.bat, p, S.star); S.rally++; S.stats.hits++; S.stats.rally = Math.max(S.stats.rally, S.rally);
    const T = superb ? 0.55 : mix(1.2, 0.74, power) * (0.62 + 0.38 * Math.min(1, S.foe.time / 1.5)), X = clamp(tx + (tx - p[0]) * 0.42, -4, 4), s = stroke(p, tx, tz, [X, superb ? 0.7 : r.in(0.7, 1.2), -END], T, { h1: superb ? 0.32 : mix(0.75, 0.42, power), h2: superb ? 0.2 : 0.36, k: 0.6 }), B = { id: ++id, mine: true, t: 0, s, out, superb, will: 'miss' };
    if (S.block && !superb) { const q = -p[2] / (tz - p[2]), nx = mix(p[0], tx, q); if (Math.abs(nx - S.block.x) < 0.27) B.blocked = true; }
    if (!out && !B.blocked) { const f = S.foe, far = Math.abs(X - S.ox), legs = 0.75 + f.legs * Math.max(0, T - f.react), slip = f.slip + S.rally * 0.012 + power * 0.1 + (Math.abs(tx) > 1.6 ? 0.08 : 0); B.will = superb ? (r() < 0.06 ? 'back' : 'miss') : far <= legs && r() > slip ? 'back' : 'miss'; S.goal = B.will === 'back' ? X : clamp(X, S.ox - legs * 0.8, S.ox + legs * 0.8); }
    S.balls.push(B); if (superb) { S.energy = 0; S.stats.smash++; } add(10 + Math.min(20, S.rally) * 2, p[0], p[1] + 0.5, p[2]); onEvent('hit', { x: p[0], y: p[1], power, superb, off: Math.abs(dx), rally: S.rally });
  }
  function point(mine, why, p = [0, 0.6, 0]) {
    if (S.phase !== 'play') return; S.phase = 'point'; S.wait = RULES.point; S.fx = ''; S.star = null; S.balls = S.balls.filter((b) => b.t / b.s.T > 0.9 || b.mine); if (mine) { streak++; S.hp--; S.stats.points++; S.stats.streak = Math.max(S.stats.streak, streak); add(100 + Math.min(30, S.rally) * 20, p[0], 1.6, -3); S.mult = 1 + Math.min(3, Math.floor(streak / 3)); } else { streak = 0; S.mult = 1; clean = false; S.lives--; } onEvent('point', { mine, why, hp: S.hp, lives: S.lives, rally: S.rally, x: p[0] });
    if (S.lives <= 0) { S.over = true; onEvent('over', { n: S.n, id: S.foe.id, why }); }
  }
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; const H = S.hand; H.x = clamp(m.x || 0, -REACH, REACH); H.y = clamp(m.y || 0, -0.2, 3); const jump = past.length ? past[past.length - 1] : [H.x, H.y]; if (Math.abs(H.x - jump[0]) + Math.abs(H.y - jump[1]) > 1.6) S.leaps++; past.push([H.x, H.y]); if (past.length > 8) past.shift(); const o = past[0], n = Math.max(1, past.length - 1) * dt; H.vx = (H.x - o[0]) / n; H.vy = (H.y - o[1]) / n; S.swing = Math.max(0, S.swing - dt); const legs = S.foe.legs * dt; S.ox += clamp(S.goal - S.ox, -legs, legs);
    if (S.phase === 'intro') { S.wait -= dt; if (S.wait <= 0) serve(); return; } if (S.phase === 'serve') { S.wait -= dt; if (S.wait <= 0) { S.phase = 'play'; foePlays(S.ox, 0.9, true); } return; } if (S.phase === 'beaten') { S.wait -= dt; if (S.wait <= 0) { S.n++; enter(); } return; }
    for (const b of S.balls) b.t += dt; if (S.phase === 'point') { S.wait -= dt; S.balls = S.balls.filter((b) => b.t < b.s.T * 1.35); if (S.wait > 0) return; if (S.hp <= 0) { S.phase = 'beaten'; S.busy = true; S.wait = RULES.beaten; S.dist = S.n - from + 1; S.stats.beaten++; if (clean) S.stats.clean++; if (clean && S.lives < RULES.hearts) S.lives++; add(500 + (clean ? 500 : 0), 0, 1.4, -3.4); onEvent('beaten', { ...S.foe, clean }); } else serve(); return; }
    for (const b of [...S.balls]) {
      if (b.gone) continue; const u = b.t / b.s.T; if (b.t < 0) continue; if (!b.bounced && (b.s.warp ? at(b.s, b.t)[2] * (b.mine ? -1 : 1) >= b.s.bz * (b.mine ? -1 : 1) : u >= b.s.k)) { b.bounced = true; onEvent('bounce', { x: b.s.bx, z: b.s.bz, mine: b.mine, out: b.out, ghost: b.ghost }); if (b.mine) { if (b.out) { b.gone = true; point(false, 'out', [b.s.bx, 0, b.s.bz]); break; } if (S.star && Math.abs(b.s.bx - S.star.x) < 0.5 && Math.abs(b.s.bz - S.star.z) < 0.5) { S.stats.stars++; S.energy = Math.min(RULES.energy, S.energy + 1); add(150, S.star.x, 0.6, S.star.z); onEvent('starred', { ...S.star, energy: S.energy }); S.star = null; } if (Math.abs(b.s.bx) > 1.6) S.stats.corner++; } }
      if (b.mine) { if (b.blocked && at(b.s, b.t)[2] < 0.15) { b.gone = true; onEvent('cactus', { x: S.block.x }); point(false, 'cactus', [S.block.x, 0.6, 0]); break; } if (u >= 1) { b.gone = true; const p = at(b.s, b.s.T); if (b.will === 'back') { S.star && --S.star.left <= 0 && (S.star = null); if (S.block && S.rally % 3 === 0) { S.block.x = r.in(-1, 1); onEvent('grow', S.block); } S.balls = S.balls.filter((q) => q !== b); foePlays(p[0], p[1]); } else { S.balls = S.balls.filter((q) => q === b || !q.mine); b.gone = true; point(true, b.superb ? 'super' : 'won', p); } break; } continue; }
      if (b.ghost) { if (u >= 0.93) { b.gone = true; onEvent('poof', { p: at(b.s, b.t) }); } continue; } if (b.t < b.s.T - RULES.early) continue; const p = at(b.s, Math.min(b.t, b.s.T)), dx = p[0] - H.x, dy = p[1] - H.y, bat = S.foe.bat; if (dx * dx + dy * dy * 0.72 <= bat * bat) { b.gone = true; S.balls = S.balls.filter((q) => q !== b && !q.ghost); S.fx = S.balls.length ? S.fx : ''; strike(b, [p[0], p[1], END]); break; } if (b.t > b.s.T + RULES.late) { b.gone = true; point(false, 'missed', p); break; }
    }
    if (S.phase === 'play') S.balls = S.balls.filter((b) => !b.gone);
  };
  S.resume = () => { if (S.phase === 'play' || S.phase === 'serve') serve(); past = []; }; enter(); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun), looksHuman = (S) => S.leaps <= 6 + S.t / 6;
/** The ball the player should look at: the next one to arrive. */
export const nextBall = (S) => S.balls.filter((b) => !b.mine && !b.ghost && !b.gone).sort((a, b) => a.s.T - a.t - (b.s.T - b.t))[0] || null;

/** Plays by itself, like a person: sees the ball a little late, goes there, not quite, and swings towards the empty side. skill 0…1. */
export function createPilot({ skill = 0.9, seed = 5 } = {}) {
  const r = numbers(seed); let x = 0, y = 1.2, seen = 0, wait = 0, ex = 0, ey = 0, side = 0, wild = false; const late = 0.44 - 0.17 * skill, speed = 4 + 6 * skill, err = 0.46 * (1 - skill) + 0.1;
  return (S, dt) => {
    const b = nextBall(S); let gx = 0, gy = 1.2, v = 3; if (b && S.phase === 'play') { if (b.id !== seen) { seen = b.id; wait = late; const e = () => (r() + r() + r() - 1.5) * err * 1.3; ex = e() + (b.s.sway || b.s.curve || b.s.hide ? e() * 0.8 : 0); ey = e() * 0.7; wild = b.trick === 'ghost' && r() > 0.55 + skill * 0.45; const want = S.star && r() < 0.75 ? S.star.x : S.ox > 0 ? -1.5 : 1.5; side = clamp(want * 0.42, -0.62, 0.62); if (S.block && r() < 0.35 + skill * 0.62) { const px = b.s.to[0], ok = (q) => Math.abs(mix(px, q * 1.35 + px * 0.12, 0.647) - S.block.x) > 0.5; for (const q of [side, -side, 0.8, -0.8, 0]) if (ok(q)) { side = q; break; } } } wait -= dt; const left = b.s.T - b.t; if (wait <= 0 && b.t > 0) { const tx = b.s.to[0] + (wild ? 1.4 : 0) + ex, ty = b.s.to[1] + ey, fire = S.energy >= RULES.energy, go = left < (fire ? 0.22 : 0.17); gx = tx - side * S.foe.bat * (go ? (fire ? 0.1 : 0.55) : 1.1) - (fire && !go ? (side < 0 ? -0.7 : 0.7) : 0); gy = ty; v = go ? speed * (fire ? 0.8 : 0.6) : speed; } else { gx = x; gy = y; } }
    const dx = gx - x, dy = gy - y, l = Math.sqrt(dx * dx + dy * dy), k = l > v * dt ? (v * dt) / l : 1; x += dx * k; y += dy * k; return { x, y, on: true, act: false };
  };
}
