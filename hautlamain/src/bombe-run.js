// "Tick-Tock": the rules, without camera or screen. A bomb full of confetti, a clock, and a few small puzzles, each solved with another gesture.
// The panel of the bomb is 12 wide and 7 high, from its middle. A move of the hand: where it points (x, y), whether it is closed (on), and its shape.
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
import { PEOPLE } from './deco-people.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WHO = PEOPLE.map((p) => p.id), mixed = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const W = 12, H = 7, RULES = { hearts: 3, places: 5, shift: 5, open: 3, enter: 0.9, next: 0.55, safe: 1.5, boom: 2, mult: 5 };
// Shapes of the hand: 1 pinch, 2 fist, 3 open, 4 one finger, 5 two fingers (scissors), 6 three fingers
export const COLOURS = ['rouge', 'bleu', 'vert', 'jaune', 'blanc', 'violet'], KINDS = ['fils', 'touches', 'doigts', 'molette', 'mime', 'rouge', 'prises'];
/** Which puzzles a bomb may hold, from the first to the last place. */
const NEW = [['fils', 'touches', 'doigts'], ['fils', 'touches', 'doigts', 'molette'], ['fils', 'touches', 'doigts', 'molette', 'mime'], ['fils', 'touches', 'doigts', 'molette', 'mime', 'prises'], KINDS], SIZE = [1, 2, 2, 2, 3, 2, 2, 3, 3, 4, 2, 3, 3, 3, 4, 3, 3, 3, 4, 4, 3, 4, 4, 4, 5];
export const placeOf = (n) => Math.floor(n / RULES.shift) % RULES.places, isBig = (n) => n % RULES.shift === RULES.shift - 1, hardOf = (n) => Math.min(4, Math.floor(n / 5));
const crowd = (seed) => { const r = numbers((seed * 47 + 3301) >>> 0), a = mixed(r, WHO), b = mixed(r, WHO); if (a[17] === b[0]) b.push(b.shift()); return [...a, ...b]; };
export const whoAt = (seed, n) => { const l = crowd(seed); return l[n % l.length]; };

// ---- The puzzles. Each: what is drawn, what is right, how many seconds a calm player needs (secs)
const MAKE = {
  /** Wires: cut the right one with two fingers, or pinch it. rule: how it is said. */
  fils(r, h) {
    const n = Math.min(6, 3 + Math.floor((h + 1) / 1.6)), int = (a, b) => a + Math.floor(r() * (b - a + 1)), w = []; const pal = mixed(r, COLOURS); for (let i = 0; i < n; i++) w.push(h && i > 1 && r() < 0.4 ? w[int(0, i - 1)] : pal[i]); const uniq = w.filter((c) => w.filter((d) => d === c).length === 1), twice = w.filter((c, i) => w.indexOf(c) !== i), opts = []; if (uniq.length) opts.push('colour'); if (h >= 1) { opts.push('rank'); if (twice.length) opts.push('second'); } if (h >= 2) { opts.push('under'); if (uniq.length && uniq.length <= 3) opts.push('stroop', 'stroop'); } if (h >= 3) opts.push('not');
    let rule = opts[Math.floor(r() * opts.length)] || 'rank', good = 0, a = null, k = 0; if (rule === 'colour' || rule === 'stroop') { a = uniq[int(0, uniq.length - 1)]; good = w.indexOf(a); k = rule === 'stroop' ? COLOURS.filter((c) => c !== a)[int(0, 4)] : 0; } else if (rule === 'rank') { k = int(0, 1) ? int(1, n) : -int(1, Math.min(2, n)); good = k > 0 ? k - 1 : n + k; } else if (rule === 'second') { a = twice[0]; good = w.indexOf(a, w.indexOf(a) + 1); } else if (rule === 'under') { const l = w.map((c, i) => i).filter((i) => i < n - 1 && w.indexOf(w[i]) === i && w.lastIndexOf(w[i]) === i); if (l.length) { const i = l[int(0, l.length - 1)]; a = w[i]; good = i + 1; } else { rule = 'rank'; k = 2; good = 1; } }
    else if (rule === 'not') { const ws = mixed(r, COLOURS).slice(0, 4); w.length = 0; w.push(...ws); good = int(0, 3); a = mixed(r, ws.filter((_, i) => i !== good)); }
    return { wires: w, rule, a, k, good, secs: 2.9 + 0.2 * h + (rule === 'colour' ? 0 : rule === 'not' ? 1.4 : 0.7) };
  },
  /** Keys with numbers: press them in order. */
  touches(r, h) { const n = [3, 4, 5, 6, 6][h], down = h >= 1 && r() < 0.4, odd = h >= 3 && r() < 0.5, l = new Set(); while (l.size < n) l.add(1 + Math.floor(r() * [9, 20, 50, 99, 99][h])); let v = [...l], seq = [...v].sort((a, b) => a - b); if (odd) { const o = seq.filter((q) => q % 2 === 0); if (o.length >= 2 && o.length < n) seq = o; } const even = seq.length < n; if (down) seq.reverse(); return { keys: v, seq, down, even, done: 0, secs: 1.2 + 1.05 * seq.length + 0.3 * n }; },
  /** Show a number with the fingers: a sum, or things to count. */
  doigts(r, h) { const int = (a, b) => a + Math.floor(r() * (b - a + 1)), good = int(1, 3); if (r() < 0.45) { const seen = good, noise = int(1, 2 + h), icons = mixed(r, ['🌟', '🐭', '🍄', '🎈', '🐸', '🦴']), l = mixed(r, [...Array(seen).fill(icons[0]), ...Array(noise + 1).fill(icons[1]), ...Array(h > 1 ? int(1, 3) : 0).fill(icons[2])]); return { count: icons[0], items: l, good, hold: 0, secs: 2.7 + 0.12 * l.length }; } let a, b, op, c = 0; const u = r(); if (h >= 2 && u < 0.35) { b = int(2, 9); a = good * b; op = '÷'; } else if (h >= 3 && u < 0.6) { c = int(2, 6); const s = good + c, x = int(1, s - 1); a = x; b = s - x; op = '+−'; } else { b = int(1, [4, 9, 19, 38, 48][h]); a = good + b; op = '−'; } return { sum: [a, op, b, c], good, hold: 0, secs: 2.8 + 0.4 * h }; },
  /** A dial: turn the wrist, and stay on the number until it clicks. */
  molette(r, h) { const n = h < 2 ? 8 : 12, k = h < 2 ? 1 : h < 4 ? 2 : 3, l = []; while (l.length < k) { const v = 1 + Math.floor(r() * n); if (v !== (l[l.length - 1] ?? 1) && Math.abs(v - (l[l.length - 1] ?? 1)) > 1) l.push(v); } return { marks: n, codes: l, done: 0, at: 1, hold: 0, secs: 1.3 + 2.5 * k }; },
  /** Do as the drawings do: fist, open hand, scissors. From memory later on. */
  mime(r, h) { const n = [3, 3, 3, 4, 5][h], l = []; while (l.length < n) { const s = [2, 3, 5][Math.floor(r() * 3)]; if (s !== l[l.length - 1]) l.push(s); } return { moves: l, done: 0, hidden: h >= 3, secs: 1.5 + 1.1 * n + (h >= 3 ? 1.6 : 0) }; },
  /** The big red button: above all, do not press it. */
  rouge(r, h) { return { need: 2.6 + 0.35 * h, calm: 0, taunt: Math.floor(r() * 6), secs: 3.6 + 0.35 * h }; },
  /** Plugs: pinch one, take it to the socket of the same colour. */
  prises(r, h) { const n = h < 4 ? 3 : 4, c = mixed(r, COLOURS).slice(0, n); let to; do to = mixed(r, c); while (to.every((q, i) => q === c[i])); return { from: c, to, links: Array(n).fill(false), held: -1, secs: 1.6 + 2.9 * n }; },
};
/** The bomb of customer n: the same for everyone on the same day. */
export function bombFor(seed, n) {
  const r = numbers((seed * 149 + n * 8219 + 6007) >>> 0), place = placeOf(n), h = hardOf(n), pool = NEW[n < 25 ? place : 4], size = n < 25 ? SIZE[n] : Math.min(6, 4 + Math.floor((n - 25) / 10) + (isBig(n) ? 1 : 0)), list = []; let last = '';
  for (let i = 0; i < size; i++) { let k; if (i === 0 && n % RULES.shift === 0 && n < 25 && place) k = pool[pool.length - 1]; else { do k = pool[Math.floor(r() * pool.length)]; while (k === last || (k === 'rouge' && list.some((m) => m.kind === 'rouge'))); } last = k; list.push({ kind: k, h, ...MAKE[k](r, h) }); } if (n === 0) { list.length = 0; list.push({ kind: 'fils', h: 0, ...MAKE.fils(r, 0) }); }
  const need = list.reduce((a, m) => a + m.secs, 0), slow = Array.from({ length: Math.min(n, 60) }).reduce((a) => a * 0.96, 1.5); return { n, who: whoAt(seed, n), place, list, big: isBig(n), time: 2.2 + need * slow + size * 0.55 + Math.max(0, 3 - n) * 2 };
}
export const wireAt = (m, i) => ({ y: (i - (m.wires.length - 1) / 2) * -Math.min(1.25, 5.6 / m.wires.length) }), keyAt = (m, i) => { const n = m.keys.length, c = n <= 3 ? 3 : n === 4 ? 2 : 3, rows = Math.ceil(n / c), y = Math.floor(i / c), inRow = Math.min(c, n - y * c); return { x: ((i % c) - (inRow - 1) / 2) * 3.3, y: ((rows - 1) / 2 - y) * 2.7, w: 2.9, h: 2.35 }; }, plugAt = (m, i, side) => ({ x: side * 4.2, y: ((m.from.length - 1) / 2 - i) * Math.min(2.1, 6.4 / m.from.length) });

export function createRun({ seed = 1, onEvent = () => {}, from = 0 } = {}) {
  const S = { seed, t: 0, n: from, zone: 0, score: 0, lives: RULES.hearts, mult: 1, dist: 0, over: false, busy: true, phase: 'open', wait: 0, bomb: null, i: 0, m: null, time: 1, left: 1, clock: 0, x: 0, y: 0, on: false, shape: 0, hot: -1, errs: 0, leaps: 0, stats: { bombs: 0, puzzles: 0, wires: 0, clean: 0, row: 0, last: 0, places: 0, codes: 0 } };
  let was = true, row = 0, px = 0, py = 0, armed = false;
  const add = (p) => { const q = Math.round(p * S.mult); S.score += q; return q; }, copy = (b) => ({ ...b, list: b.list.map((m) => ({ ...m, links: m.links && [...m.links] })) });
  function enter(open) { S.bomb = copy(bombFor(seed, S.n)); S.zone = S.bomb.place; S.time = S.left = S.bomb.time; S.i = 0; S.m = S.bomb.list[0]; S.clock = 0; S.errs = 0; S.hot = -1; S.busy = true; S.phase = open ? 'open' : 'enter'; S.wait = open ? RULES.open : RULES.enter; if (open) onEvent('open', { place: S.zone, n: S.n }); onEvent('bomb', S.bomb); }
  function solved(d = {}) {
    S.stats.puzzles++; const gain = add(200 + 40 * S.m.h); onEvent('solved', { kind: S.m.kind, gain, i: S.i, ...d }); S.m.ok = true; S.i++; S.hot = -1; if (S.i < S.bomb.list.length) { S.phase = 'turn'; S.wait = RULES.next; S.busy = true; return; }
    const part = clamp(S.left / S.time, 0, 1), clean = !S.errs, g = add(400 * S.bomb.list.length + 1500 * part + (S.bomb.big ? 1000 : 0)); S.dist++; S.stats.bombs++; if (S.left < 1.5) S.stats.last++; if (clean) { S.stats.clean++; row++; S.stats.row = Math.max(S.stats.row, row); S.mult = Math.min(RULES.mult, S.mult + 1); } else row = 0; let life = false; if (S.bomb.big) { S.stats.places++; if (S.lives < RULES.hearts) { S.lives++; life = true; } } S.phase = 'safe'; S.wait = RULES.safe; S.busy = true; onEvent('safe', { gain: g, clean, life, big: S.bomb.big, who: S.bomb.who, left: S.left });
  }
  function wrong(d = {}) { S.errs++; S.mult = 1; row = 0; S.left -= 2 + S.time * 0.04; onEvent('wrong', { kind: S.m.kind, ...d }); }
  const boom = () => { S.lives--; S.mult = 1; row = 0; S.left = 0; S.phase = 'boom'; S.wait = RULES.boom; S.busy = true; onEvent('boom', { who: S.bomb.who, lives: S.lives, place: S.zone }); if (S.lives <= 0) { S.over = true; S.busy = false; onEvent('over', { who: S.bomb.who, n: S.n, d: S.dist, i: S.i, of: S.bomb.list.length, kind: S.m.kind }); } };
  /** The closest thing under the hand, among places; the one it is on is kept a little longer. */
  const pick = (l, far) => { let b = -1, d = 1e9; l.forEach((q, i) => { const v = far(q) - (i === S.hot ? 0.25 : 0); if (v < d) { d = v; b = i; } }); return d <= 0 ? b : -1; };
  /** m: the puzzle; shut: the hand has just closed. */
  const PLAY = {
    fils(m, shut) {
      const gap = Math.min(1.25, 5.6 / m.wires.length); S.hot = pick(m.wires.map((_, i) => wireAt(m, i)), (q) => Math.abs(S.y - q.y) - gap * 0.75); if (Math.abs(S.x) > 6.6) S.hot = -1; if (!shut || S.hot < 0 || m.cut?.includes(S.hot)) return;
      m.cut = [...(m.cut || []), S.hot]; onEvent('cut', { i: S.hot, c: m.wires[S.hot], good: S.hot === m.good }); if (S.hot === m.good) { S.stats.wires++; solved(); } else wrong({ i: S.hot });
    },
    touches(m, shut) { S.hot = pick(m.keys.map((_, i) => keyAt(m, i)), (q) => Math.max(Math.abs(S.x - q.x) - q.w / 2, Math.abs(S.y - q.y) - q.h / 2) - 0.35); if (!shut || S.hot < 0) return; const v = m.keys[S.hot], at = m.seq.indexOf(v); if (at >= 0 && at < m.done) return; if (at === m.done) { m.done++; onEvent('key', { i: S.hot, k: m.done }); if (m.done === m.seq.length) solved(); } else { m.done = 0; wrong({ i: S.hot }); } },
    doigts(m, _, dt) { const n = S.shape >= 4 ? S.shape - 3 : 0; m.first ??= n; if (n !== m.first) m.first = -1; if (n !== m.n) { m.n = n; m.hold = 0; m.told = false; } if (!n || m.told || (n === m.first && n !== m.good)) return; m.hold += dt; if (m.hold > 0.6) { m.told = true; if (n === m.good) solved({ v: n }); else wrong({ v: n }); } }, // the shape the hand already had is not an answer
    molette(m, _, dt) { m.at = clamp(S.x, 0.6, m.marks + 0.4); const near = Math.round(m.at); if (near !== m.near) { m.near = near; onEvent('click', { v: near }); } if (near === m.codes[m.done] && Math.abs(m.at - near) < 0.5) m.hold += dt; else m.hold = Math.max(0, m.hold - dt * 3); if (m.hold > 0.65) { m.hold = 0; m.done++; S.stats.codes++; onEvent('code', { v: near, k: m.done }); if (m.done === m.codes.length) solved(); } },
    mime(m, _, dt) {
      m.t = (m.t || 0) + dt; m.show = !m.hidden || m.t < 1.4 + 0.45 * m.moves.length; const s = S.shape; if (m.prev === undefined || (m.hidden && m.show)) { m.prev = s; m.s = s; m.k = 0; return; } if (s !== m.s) { m.s = s; m.k = 0; } else m.k += dt; if (m.k < 0.14) return;
      if (s === m.moves[m.done]) { m.done++; m.prev = s; onEvent('mime', { s, k: m.done }); if (m.done === m.moves.length) solved(); } else if ((s === 2 || s === 3 || s === 5) && s !== m.prev && m.k > 0.45) { m.done = 0; m.prev = s; wrong({ s }); }
    },
    rouge(m, _, dt) { S.hot = Math.abs(S.x) < 2.6 && Math.abs(S.y) < 2.6 ? 0 : -1; if (S.on || S.shape === 1 || S.shape === 2) { if (armed) { armed = false; m.calm = 0; onEvent('pressed', {}); wrong({}); } return; } armed = true; m.calm += dt; if (m.calm >= m.need) solved(); },
    prises(m, shut) {
      if (m.held < 0) { S.hot = pick(m.from.map((_, i) => ({ ...plugAt(m, i, -1), i })), (q) => (m.links[q.i] ? 9 : Math.max(Math.abs(S.x - q.x) - 2, Math.abs(S.y - q.y) - 1))); if (shut && S.hot >= 0) { m.held = S.hot; onEvent('plug', { i: m.held }); } return; }
      if (S.on) return; const i = m.held, k = pick(m.to.map((_, q) => plugAt(m, q, 1)), (q) => Math.max(Math.abs(S.x - q.x) * 0.7, Math.abs(S.y - q.y)) - 1.4); m.held = -1; if (k < 0) return onEvent('loose', { i }); if (m.to[k] !== m.from[i]) return wrong({ i, k }); m.links[i] = true; onEvent('link', { i, k }); if (m.links.every(Boolean)) solved();
    },
  };
  S.step = (dt, m) => {
    if (S.over) return; S.t += dt; if (Math.abs(m.x - px) + Math.abs(m.y - py) > 9) S.leaps++; px = m.x; py = m.y;
    if (S.wait > 0) { S.wait -= dt; was = true; armed = false; if (S.wait <= 0) { if (S.phase === 'open') { S.phase = 'enter'; S.wait = RULES.enter; } else if (S.phase === 'enter' || S.phase === 'turn') { S.m = S.bomb.list[S.i]; S.phase = 'play'; S.busy = false; onEvent('go', S.m); } else { S.n++; enter(S.n % RULES.shift === 0); } } return; }
    S.clock += dt; S.left -= dt; if (S.left <= 0) return boom(); if (m.away) { was = true; S.on = false; S.shape = 0; S.hot = -1; return; }
    S.x = m.x; S.y = m.y; S.on = !!m.on; S.shape = m.shape || 0; PLAY[S.m.kind](S.m, S.on && !was, dt); was = S.on;
  };
  enter(true); return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun), looksHuman = (S) => S.leaps <= 6 + S.t * 0.5;

/** Plays by itself. read: seconds to understand a puzzle; go: seconds for a gesture; slip: how often it gets one wrong. */
export function createPilot({ skill = 0.9, seed = 5, read = 1.9 - 1.3 * skill, go = 1.05 - 0.55 * skill, slip = 0 } = {}) {
  const r = numbers(seed * 83 + 29), out = { x: 0, y: 0, on: false, act: false, away: false, shape: 3 }; let x = 0, y = 0, key = '', mind = 0, mv = null, down = 0, rest = 0, bad = false;
  const to = (tx, ty, dt, tail) => { if (!mv) mv = { x0: x, y0: y, tx, ty, t: 0, T: Math.max(0.12, go * (0.4 + 0.07 * Math.hypot(tx - x, ty - y)) * (0.85 + 0.3 * r())) }; mv.t += dt; const u = clamp(mv.t / mv.T, 0, 1), e = u * u * (3 - 2 * u); x = mv.x0 + (mv.tx - mv.x0) * e; y = mv.y0 + (mv.ty - mv.y0) * e; if (u >= 1) { mv = null; tail(); } };
  return (S, dt) => {
    const m = S.m, k = `${S.n} ${S.i} ${S.errs} ${S.phase}`; out.shape = 3; out.on = false; if (S.phase !== 'play') { mv = null; down = 0; key = ''; const q = 1 - Math.exp(-dt * 3); x += (0 - x) * q; y += (0 - y) * q; out.x = x; out.y = y; return out; }
    if (k !== key) { key = k; mind = read * (0.45 + 0.1 * m.secs) * (S.errs ? 0.6 : 1); mv = null; down = 0; rest = 0; bad = slip > 0 && r() < slip; } if (mind > 0) { mind -= dt; if (m.kind === 'mime' && m.hidden && m.show) mind = Math.max(mind, 0.05); out.x = m.kind === 'molette' ? m.at : x; out.y = y; return out; }
    if (down > 0 && m.kind !== 'prises') { down -= dt; out.on = true; out.shape = 1; out.x = x; out.y = y; if (down <= 0) rest = 0.06; return out; } if (rest > 0) { rest -= dt; out.x = x; out.y = y; return out; }
    if (m.kind === 'fils') { let i = m.good; if (bad) i = (i + 1) % m.wires.length; to((r() - 0.5) * 2, wireAt(m, i).y + (mv ? 0 : (r() - 0.5) * 0.3), dt, () => { down = 0.12; bad = false; }); }
    else if (m.kind === 'touches') { let i = m.keys.indexOf(m.seq[m.done]); if (bad && m.done) i = (i + 1) % m.keys.length; const q = keyAt(m, i); to(q.x, q.y, dt, () => { down = 0.12; bad = false; }); }
    else if (m.kind === 'doigts') out.shape = 3 + (bad ? 1 + (m.good % 3) : m.good); else if (m.kind === 'molette') { const g = m.codes[m.done], d = g - m.at; x = m.at + clamp(d, -1, 1) * Math.min(Math.abs(d), dt * 6 / go) + (r() - 0.5) * 0.12; out.x = x; out.y = 0; return out; }
    else if (m.kind === 'mime') { rest = 0; m.pw = (m.pw || 0) + dt; if (m.pd !== m.done) { m.pd = m.done; m.pw = 0; } out.shape = m.pw > go * 0.55 ? m.moves[m.done] : (m.prev || 3); }
    else if (m.kind === 'prises') { if (m.held < 0) { const i = m.links.indexOf(false), q = plugAt(m, i, -1); if (down > 0) { down -= dt; out.on = true; } else to(q.x, q.y, dt, () => { down = 0.1; }); } else { const q = plugAt(m, m.to.indexOf(m.from[m.held]), 1); out.on = true; let let_go = false; to(q.x, q.y, dt, () => { let_go = true; }); if (let_go) { out.on = false; rest = 0.08; down = 0; } } out.shape = out.on ? 1 : 3; }
    out.x = x; out.y = y; return out;
  };
}
