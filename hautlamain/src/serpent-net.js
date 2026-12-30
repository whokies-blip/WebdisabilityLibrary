// "The Snake" on the network: the browser's side of the great arena. Steers our own snake at once, shows the others a blink later, smoothly.
// No screen and no camera here: the tests and the load test play through it too.
import { RULES, createSnake, createGrid, steer, lay, aim, feel, widthOf } from './serpent-run.js';
import { CHUNK, NEW, GONE, FAST, ROBOT, packPath, unpackTick } from './serpent-wire.js';
const SPEED = 5, LAG = 0.4, dist = (x, y) => Math.sqrt(x * x + y * y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createNet({ url, socket = (u) => new WebSocket(u), onEvent = () => {}, code = () => '', size = () => [14, 8], now = () => performance.now() }) {
  const N = { state: 'off', me: null, others: new Map(), fruits: new Map(), R: 40, top: [], people: 0, rank: 0, total: 0, arena: '', guest: 0, stats: { out: 0, in: 0, knocks: 0, snaps: 0 } };
  let ws = null, key = '', grid = createGrid(), wanted = '', knock = 0, sent = 0, path = [], pass = '', lastD = 0, turn = 0, wake = null;
  const say = (m) => { if (ws?.readyState === 1) { ws.send(m); N.stats.out += m.length || m.byteLength; } }, clear = () => { N.others.clear(); N.fruits.clear(); grid = createGrid(); };
  function dial(first) {
    const mine = ++turn, w = ws = socket(url); w.binaryType = 'arraybuffer'; let opened = false; clearTimeout(wake);
    w.onopen = () => { opened = true; say(JSON.stringify(first())); };
    w.onmessage = (e) => { if (mine !== turn) return; const d = e.data; if (typeof d === 'string') { N.stats.in += d.length; hear(JSON.parse(d)); } else { N.stats.in += d.byteLength; tick(unpackTick(d)); } };
    w.onerror = () => {}; w.onclose = () => { if (mine === turn) cut(opened); };
  }
  const again = (ms) => { turn++; clearTimeout(wake); try { ws?.close(); } catch { /* already closed */ } const t = turn; wake = setTimeout(() => { if (t === turn && N.state !== 'off') dial(N.state === 'back' ? () => ({ t: 'back', key }) : hello); }, ms); };
  const hello = () => { const [vw, vh] = size(), m = { t: 'hello', knock, vw, vh, code: code() || undefined }; if (wanted) m.arena = wanted; if (pass) m.pass = pass; return m; };
  /** The line is cut. Playing: come back to the same snake, quickly. Otherwise knock again. */
  function cut() {
    if (N.state === 'play') { N.state = 'back'; knock = 0; again(60); } else if (N.state === 'back' || N.state === 'knock') { if (++knock > (N.state === 'back' ? 14 : 30)) { N.state = 'off'; N.me = null; turn++; onEvent('lost', {}); } else again(N.state === 'back' ? 220 : 90 + 60 * Math.random() + Math.max(0, knock - 16) * 200); }
    else if (N.state === 'dead') ws = null;
  }
  function hear(m) {
    if (m.t === 'elsewhere') { N.stats.knocks++; if (N.state === 'dead' || N.state === 'play') N.state = 'knock'; if (wanted && ++knock > 22) { wanted = ''; knock = 0; onEvent('closed', {}); } else if (!wanted) knock++; if (N.state === 'back' && knock > 14) return cut(); return again(40 + 50 * Math.random()); }
    if (m.t === 'move') { pass = m.pass; N.state = N.me ? 'knock' : 'dead'; knock = 0; if (N.me) again(20); return; }
    if (m.t === 'you') {
      const same = N.state === 'back' && N.me; N.arena = m.code; key = m.key; N.R = m.R; N.people = m.people; knock = 0; pass = ''; wanted = ''; clear(); if (!m.alive) { N.state = 'dead'; return; }
      if (!same) { N.me = createSnake({ id: m.id, x: m.x, y: m.y, hx: m.hx, hy: m.hy, len: Math.min(m.len, RULES.start + 1), skin: m.skin, name: m.name }); N.me.more = m.len - N.me.len; N.me.speed = SPEED; N.me.near = 0; path = []; lastD = N.me.s; } N.state = 'play'; onEvent('in', { back: !!same, name: m.name }); return;
    }
    if (m.t === 'top') { N.top = m.rows.map(([id, name, len, x, y, robot]) => ({ id, name, len, x: x / 100, y: y / 100, robot: !!robot })); N.people = m.people; onEvent('top', {}); return; }
    if (m.t === 'snap') { N.stats.snaps++; if (N.me) Object.assign(N.me, { x: m.x, y: m.y, hx: m.hx, hy: m.hy }); path = []; return; }
    if (m.t === 'dead') { const S = N.me; N.state = 'dead'; N.me = null; if (S) S.alive = false; onEvent('dead', { ...m, S }); }
  }
  function tick(o) {
    if (!o) return; N.R = o.R; N.rank = o.rank || N.rank; N.total = o.total; if (N.me && o.len) N.me.more = Math.max(0, o.len - N.me.len);
    for (const s of o.snakes) {
      let S = N.others.get(s.id); if (s.flags & GONE) { if (S) { S.alive = false; N.others.delete(s.id); onEvent('gone', { S }); } continue; }
      if (s.flags & NEW) { const [x, y] = s.points[0]; S = { id: s.id, name: s.name, skin: s.skin, robot: !!(s.flags & ROBOT), X: [x], Y: [y], D: [0], from: 0, s: 0, len: s.len, alive: true, x, y, hx: 1, hy: 0, show: 0, fast: 0, near: 0, age: 0 }; N.others.set(s.id, S); s.points.shift(); } else if (!S) continue;
      S.len = s.len; S.quick = !!(s.flags & FAST); for (const [x, y] of s.points) { const d = dist(x - S.X.at(-1), y - S.Y.at(-1)); if (d < 1e-3) continue; S.s += d; S.X.push(x); S.Y.push(y); S.D.push(S.s); while (S.D[S.from] < S.s - S.len - 3) S.from++; if (S.from > 600) { S.X.splice(0, S.from); S.Y.splice(0, S.from); S.D.splice(0, S.from); S.from = 0; } grid.add(S); } if (s.flags & NEW) S.show = Math.max(0, S.s - LAG);
    }
    for (const f of o.fruits) N.fruits.set(f.id, { ...f, age: 0 }); for (const [id, by] of o.gone) { const f = N.fruits.get(id); if (!f) continue; N.fruits.delete(id); if (by) onEvent('eat', { f, by, mine: by === N.me?.id }); }
    const [a, b, c, d] = o.view; for (const [id, f] of N.fruits) { const i = Math.floor(f.x / CHUNK), j = Math.floor(f.y / CHUNK); if (i < a || i > b || j < c || j > d) N.fruits.delete(id); }
  }
  /** Where a snake was after `s` units of path. */
  function along(S, s) { let i = S.D.length - 1; while (i > S.from + 1 && S.D[i - 1] > s) i--; const j = Math.max(S.from, i - 1), k = S.D[i] > S.D[j] ? clamp((s - S.D[j]) / (S.D[i] - S.D[j]), 0, 1) : 1; S.x = S.X[j] + (S.X[i] - S.X[j]) * k; S.y = S.Y[j] + (S.Y[i] - S.Y[j]) * k; const l = dist(S.X[i] - S.X[j], S.Y[i] - S.Y[j]); if (l > 1e-6) { S.hx = (S.X[i] - S.X[j]) / l; S.hy = (S.Y[i] - S.Y[j]) / l; } }

  /** One picture. want: the direction we point, { x, y } or null. */
  N.step = (dt, want) => {
    for (const S of N.others.values()) { S.age += dt; S.fast += ((S.quick ? 1 : 0) - S.fast) * Math.min(1, dt * 6); const goal = S.s - LAG, v = SPEED * (1 + (RULES.dash - 1) * S.fast); S.show = clamp(S.show + v * dt + (goal - S.show) * Math.min(1, dt * 2.5) - v * dt * (S.show > goal ? 0.6 : 0), 0, S.s); along(S, S.show); }
    for (const f of N.fruits.values()) f.age += dt; const S = N.me; if (!S || N.state === 'dead') return;
    const calm = N.state !== 'play'; if (want && (want.x || want.y)) aim(S, want.x, want.y); if (calm) return; // the line is cut: wait on the spot
    for (let left = dt; left > 1e-5; ) { const h = Math.min(left, 1 / 60); left -= h; S.fast = clamp(S.fast + (S.near > 0.25 ? h * 5 : -h * 1.6), 0, 1); if (steer(S, h)) path.push([S.x, S.y]); if (dist(S.x, S.y) > N.R + 0.3) { S.x -= S.hx * 0.05; S.y -= S.hy * 0.05; } }
    const f = feel(S, grid, false); S.near = f.near; S.by = f.by?.S || null; const reach = widthOf(S.len) + RULES.magnet; for (const q of N.fruits.values()) if (!q.eaten && dist(q.x - S.x, q.y - S.y) < reach) { q.eaten = now(); onEvent('bite', { f: q }); } else if (q.eaten && now() - q.eaten > 1200) q.eaten = 0;
    if (now() - sent >= 48 && (path.length || S.s - lastD > 0.05)) { sent = now(); lastD = S.s; say(packPath([...path.slice(-60), [S.x, S.y]])); path = []; }
  };
  N.join = ({ arena = '' } = {}) => { if (N.state === 'dead' && ws?.readyState === 1 && !arena) { N.state = 'wait'; say(JSON.stringify({ t: 'spawn' })); return; } wanted = arena; knock = 0; N.state = 'knock'; N.me = null; clear(); again(0); };
  N.leave = () => { N.state = 'off'; N.me = null; turn++; clearTimeout(wake); try { ws?.close(); } catch { /* closed */ } ws = null; clear(); };
  N.cut = () => ws?.close(); return N;
}
