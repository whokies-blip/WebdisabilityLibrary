// Blocks and balls that fall, pile up and collide, in two dimensions. Shared by the games where things collapse.
// Only + - x / and square roots: the browser and the server find exactly the same fall. No sine here: a turn is kept as (c, s).
const abs = Math.abs, sqrt = Math.sqrt, min = Math.min, max = Math.max;
const SLOP = 0.012, PUSH = 0.2, PI = 3.141592653589793;

/** gravity: units per second², downwards. onHit(a, b, impulse, x, y): two things hit each other hard in this step. */
export function createWorld({ gravity = 14, iterations = 10, onHit = null, calm = 0.55 } = {}) {
  const W = { bodies: [], joints: [], t: 0, awake: true, gravity }; let ids = 0, still = 0, old = new Map(), arbs = [];
  /** { box: [w, h] } or { ball: r }, x, y, c, s, vx, vy, va, density, grip, bounce, fixed, kind, skip: a group whose members ignore each other, ghost: touches but does not push, roll: how fast it stops turning. */
  W.add = (o) => {
    const B = { id: ids++, x: 0, y: 0, c: 1, s: 0, vx: 0, vy: 0, va: 0, grip: 0.6, bounce: 0, density: 1, skip: 0, drag: 0.05, ghost: false, live: true, hit: 0, touch: 0, ...o };
    if (o.ball) { B.r = o.ball; B.area = PI * B.r * B.r; B.reach = B.r; } else { B.w = o.box[0] / 2; B.h = o.box[1] / 2; B.area = 4 * B.w * B.h; B.reach = sqrt(B.w * B.w + B.h * B.h); }
    B.m = B.area * B.density; const I = o.ball ? B.m * B.r * B.r * 0.5 : (B.m * (B.w * B.w + B.h * B.h)) / 3; B.im = B.fixed ? 0 : 1 / B.m; B.ii = B.fixed || o.upright ? 0 : 1 / I; W.bodies.push(B); if (!B.fixed) W.wake(); return B;
  };
  W.wake = () => { W.awake = true; still = 0; };
  W.remove = (B) => { if (!B.live) return; B.live = false; W.bodies.splice(W.bodies.indexOf(B), 1); W.joints = W.joints.filter((j) => j.a !== B && j.b !== B); W.wake(); };
  /** A rope (never longer than len, when: 'rope'), or a pin (the two points stay together). a may be null: a fixed point { ax, ay }. */
  W.join = (o) => { const J = { a: null, ax: 0, ay: 0, bx: 0, by: 0, len: 0, rope: false, p: 0, px: 0, py: 0, ...o }; W.joints.push(J); W.wake(); return J; };
  W.cut = (J) => { const i = W.joints.indexOf(J); if (i >= 0) W.joints.splice(i, 1); W.wake(); };
  W.at = (B, x, y) => [B.x + B.c * x - B.s * y, B.y + B.s * x + B.c * y];

  // ---- Who touches whom
  const out = []; let n = 0; const put = (x, y, nx, ny, sep, f) => { const k = out[n] || (out[n] = {}); n++; k.x = x; k.y = y; k.nx = nx; k.ny = ny; k.sep = sep; k.f = f; };
  function balls(a, b) { const dx = b.x - a.x, dy = b.y - a.y, r = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= r * r) return; const d = sqrt(d2), nx = d > 1e-9 ? dx / d : 0, ny = d > 1e-9 ? dy / d : 1; put(a.x + nx * a.r, a.y + ny * a.r, nx, ny, d - r, 0); }
  function boxBall(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, lx = a.c * dx + a.s * dy, ly = -a.s * dx + a.c * dy, qx = max(-a.w, min(a.w, lx)), qy = max(-a.h, min(a.h, ly)); let ex = lx - qx, ey = ly - qy; const d2 = ex * ex + ey * ey; if (d2 >= b.r * b.r) return;
    let sep; if (d2 > 1e-12) { const d = sqrt(d2); ex /= d; ey /= d; sep = d - b.r; } else { const px = a.w - abs(lx), py = a.h - abs(ly); if (px < py) { ex = lx < 0 ? -1 : 1; ey = 0; sep = -px - b.r; } else { ex = 0; ey = ly < 0 ? -1 : 1; sep = -py - b.r; } }
    const nx = a.c * ex - a.s * ey, ny = a.s * ex + a.c * ey; put(b.x - nx * b.r, b.y - ny * b.r, nx, ny, sep, 0);
  }
  /** Two boxes: the face that separates them best, and the edge of the other one cut to its width. */
  const E = [0, 0, 0, 0];
  function boxes(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dax = a.c * dx + a.s * dy, day = -a.s * dx + a.c * dy, dbx = b.c * dx + b.s * dy, dby = -b.s * dx + b.c * dy;
    const cc = abs(a.c * b.c + a.s * b.s), ss = abs(a.c * b.s - a.s * b.c); // |cos| and |sin| of the angle between them
    const ax = abs(dax) - a.w - cc * b.w - ss * b.h; if (ax > 0) return; const ay = abs(day) - a.h - ss * b.w - cc * b.h; if (ay > 0) return; const bx = abs(dbx) - b.w - cc * a.w - ss * a.h; if (bx > 0) return; const by = abs(dby) - b.h - ss * a.w - cc * a.h; if (by > 0) return;
    let k = 0, best = ax; if (ay > 0.95 * best + 0.01 * a.h) { k = 1; best = ay; } if (bx > 0.95 * best + 0.01 * b.w) { k = 2; best = bx; } if (by > 0.95 * best + 0.01 * b.h) { k = 3; best = by; }
    const R = k < 2 ? a : b, O = k < 2 ? b : a, along = k % 2, sign = (k === 0 ? dax : k === 1 ? day : k === 2 ? dbx : dby) > 0 ? 1 : -1; // R holds the face
    const nx = (along ? -R.s : R.c) * sign, ny = (along ? R.c : R.s) * sign, fx = k < 2 ? nx : -nx, fy = k < 2 ? ny : -ny; // f: out of R, towards O
    const face = along ? R.h : R.w, side = along ? R.w : R.h, tx = -fy, ty = fx;
    // Edge of O facing R
    const lx = -(O.c * fx + O.s * fy), ly = -(-O.s * fx + O.c * fy); let x1, y1, x2, y2, e; if (abs(lx) > abs(ly)) { const q = lx > 0 ? O.w : -O.w; x1 = q; y1 = lx > 0 ? -O.h : O.h; x2 = q; y2 = -y1; e = lx > 0 ? 0 : 2; } else { const q = ly > 0 ? O.h : -O.h; x1 = ly > 0 ? O.w : -O.w; y1 = q; x2 = -x1; y2 = q; e = ly > 0 ? 1 : 3; }
    let p1x = O.x + O.c * x1 - O.s * y1, p1y = O.y + O.s * x1 + O.c * y1, p2x = O.x + O.c * x2 - O.s * y2, p2y = O.y + O.s * x2 + O.c * y2, f1 = 0, f2 = 0;
    let t1 = (p1x - R.x) * tx + (p1y - R.y) * ty, t2 = (p2x - R.x) * tx + (p2y - R.y) * ty; const D = t2 - t1; if (abs(D) < 1e-12) return;
    const clip = (t) => (t > side ? side : t < -side ? -side : t), c1 = clip(t1), c2 = clip(t2); if ((t1 > side && t2 > side) || (t1 < -side && t2 < -side)) return;
    if (c1 !== t1) { const u = (c1 - t1) / D; E[0] = p1x + (p2x - p1x) * u; E[1] = p1y + (p2y - p1y) * u; f1 = c1 > 0 ? 1 : 2; } else { E[0] = p1x; E[1] = p1y; } if (c2 !== t2) { const u = (c2 - t1) / D; E[2] = p1x + (p2x - p1x) * u; E[3] = p1y + (p2y - p1y) * u; f2 = c2 > 0 ? 1 : 2; } else { E[2] = p2x; E[3] = p2y; }
    for (let i = 0; i < 2; i++) { const x = E[i * 2], y = E[i * 2 + 1], sep = (x - R.x) * fx + (y - R.y) * fy - face; if (sep <= 0) put(x - fx * sep, y - fy * sep, nx, ny, sep, k * 64 + e * 16 + i * 4 + (i ? f2 : f1)); }
  }
  W.touching = (a, b) => { n = 0; if (a.r && b.r) balls(a, b); else if (a.r) boxBall(b, a); else if (b.r) boxBall(a, b); else boxes(a, b); return n > 0; };

  function pairs() {
    const L = W.bodies; for (const B of L) { if (B.r) B.ex = B.ey = B.r; else { const c = abs(B.c), s = abs(B.s); B.ex = c * B.w + s * B.h; B.ey = s * B.w + c * B.h; } B.lo = B.x - B.ex; }
    for (let i = 1; i < L.length; i++) { const B = L[i]; let j = i - 1; while (j >= 0 && L[j].lo > B.lo) { L[j + 1] = L[j]; j--; } L[j + 1] = B; }
    const fresh = new Map(), list = [];
    for (let i = 0; i < L.length; i++) {
      const p = L[i], end = p.x + p.ex;
      for (let j = i + 1; j < L.length && L[j].lo <= end; j++) {
        const q = L[j]; if ((!p.im && !q.im) || (p.skip && p.skip === q.skip) || abs(p.y - q.y) > p.ey + q.ey) continue; let a = p.id < q.id ? p : q, b = a === p ? q : p; if (a.r && !b.r) { const z = a; a = b; b = z; }
        n = 0; if (a.r) balls(a, b); else if (b.r) boxBall(a, b); else boxes(a, b); if (!n) continue; if (a.ghost || b.ghost) { list.push({ a, b, ghost: true, k: [] }); continue; }
        const key = a.id * 65536 + b.id, was = old.get(key), k = []; for (let i2 = 0; i2 < n; i2++) { const o = out[i2], w = was?.k.find((z) => z.f === o.f); k.push({ x: o.x, y: o.y, nx: o.nx, ny: o.ny, sep: o.sep, f: o.f, pn: w ? w.pn : 0, pt: w ? w.pt : 0, first: !was }); }
        const A = { a, b, k, ghost: false, mu: sqrt(a.grip * b.grip), e: max(a.bounce, b.bounce), first: !was }; fresh.set(key, A); list.push(A);
      }
    }
    old = fresh; arbs = list;
  }

  W.step = (dt) => {
    W.t += dt; if (!W.awake) return; pairs(); const inv = 1 / dt, L = W.bodies;
    for (const B of L) { B.hit = 0; B.touch = 0; if (B.im) { B.vy -= gravity * (B.lift === undefined ? 1 : B.lift) * dt; const d = 1 - B.drag * dt; B.vx *= d; B.vy *= d; B.va *= 1 - (B.roll === undefined ? (B.r ? 0.9 : 0.35) : B.roll) * dt; } }
    for (const A of arbs) {
      const { a, b } = A; if (A.ghost) continue; a.touch++; b.touch++;
      for (const k of A.k) {
        k.ax = k.x - a.x; k.ay = k.y - a.y; k.bx = k.x - b.x; k.by = k.y - b.y; const rna = k.ax * k.ny - k.ay * k.nx, rnb = k.bx * k.ny - k.by * k.nx, tx = k.ny, ty = -k.nx, rta = k.ax * ty - k.ay * tx, rtb = k.bx * ty - k.by * tx;
        k.mn = 1 / (a.im + b.im + a.ii * rna * rna + b.ii * rnb * rnb); k.mt = 1 / (a.im + b.im + a.ii * rta * rta + b.ii * rtb * rtb);
        const vn = (b.vx - b.va * k.by - a.vx + a.va * k.ay) * k.nx + (b.vy + b.va * k.bx - a.vy - a.va * k.ax) * k.ny; k.v = vn; k.bias = PUSH * inv * max(0, -k.sep - SLOP); if (k.bias > 4) k.bias = 4; k.up = A.e && vn < -1.2 ? -A.e * vn : 0;
        const px = k.pn * k.nx + k.pt * tx, py = k.pn * k.ny + k.pt * ty; a.vx -= px * a.im; a.vy -= py * a.im; a.va -= a.ii * (k.ax * py - k.ay * px); b.vx += px * b.im; b.vy += py * b.im; b.va += b.ii * (k.bx * py - k.by * px);
      }
    }
    for (const J of W.joints) {
      const { a, b } = J, bx = b.c * J.bx - b.s * J.by, by = b.s * J.bx + b.c * J.by; J.rbx = bx; J.rby = by; if (a) { J.rax = a.c * J.ax - a.s * J.ay; J.ray = a.s * J.ax + a.c * J.ay; }
      const ox = a ? a.x + J.rax : J.ax, oy = a ? a.y + J.ray : J.ay, dx = b.x + bx - ox, dy = b.y + by - oy;
      if (J.rope) { const d = sqrt(dx * dx + dy * dy); J.now = d; J.on = d > J.len - 0.02; if (!J.on) { J.p = 0; continue; } J.nx = dx / d; J.ny = dy / d; const rb = bx * J.ny - by * J.nx, ra = a ? J.rax * J.ny - J.ray * J.nx : 0; J.m = 1 / (b.im + b.ii * rb * rb + (a ? a.im + a.ii * ra * ra : 0)); J.bias = 0.25 * inv * (d - J.len); if (J.bias > 6) J.bias = 6; if (d < J.len) J.bias = inv * (d - J.len) * 0.5; push(J, -J.p * J.nx, -J.p * J.ny); }
      else { const ia = a ? a.im : 0, ja = a ? a.ii : 0, rx = J.rax || 0, ry = J.ray || 0, k11 = ia + b.im + ja * ry * ry + b.ii * by * by, k12 = -ja * rx * ry - b.ii * bx * by, k22 = ia + b.im + ja * rx * rx + b.ii * bx * bx, det = 1 / (k11 * k22 - k12 * k12); J.i11 = k22 * det; J.i12 = -k12 * det; J.i22 = k11 * det; J.qx = 0.2 * inv * dx; J.qy = 0.2 * inv * dy; push(J, J.px, J.py); }
    }
    for (let i = 0; i < iterations; i++) {
      for (const J of W.joints) {
        const { a, b } = J, vx = b.vx - b.va * J.rby - (a ? a.vx - a.va * J.ray : J.vx || 0), vy = b.vy + b.va * J.rbx - (a ? a.vy + a.va * J.rax : J.vy || 0);
        if (J.rope) { if (!J.on) continue; const vn = vx * J.nx + vy * J.ny, was = J.p; J.p = max(0, was + (vn + J.bias) * J.m); const d = J.p - was; push(J, -d * J.nx, -d * J.ny); }
        else { const ex = -(vx + J.qx), ey = -(vy + J.qy), x = J.i11 * ex + J.i12 * ey, y = J.i12 * ex + J.i22 * ey; J.px += x; J.py += y; push(J, x, y); }
      }
      for (const A of arbs) {
        if (A.ghost) continue; const { a, b, mu } = A;
        for (const k of A.k) {
          let vx = b.vx - b.va * k.by - a.vx + a.va * k.ay, vy = b.vy + b.va * k.bx - a.vy - a.va * k.ax; const vn = vx * k.nx + vy * k.ny; let d = k.mn * (-vn + max(k.bias, k.up)); const was = k.pn; k.pn = max(0, was + d); d = k.pn - was;
          let px = d * k.nx, py = d * k.ny; a.vx -= px * a.im; a.vy -= py * a.im; a.va -= a.ii * (k.ax * py - k.ay * px); b.vx += px * b.im; b.vy += py * b.im; b.va += b.ii * (k.bx * py - k.by * px);
          vx = b.vx - b.va * k.by - a.vx + a.va * k.ay; vy = b.vy + b.va * k.bx - a.vy - a.va * k.ax; const tx = k.ny, ty = -k.nx, lim = mu * k.pn, wt = k.pt; k.pt = max(-lim, min(lim, wt - k.mt * (vx * tx + vy * ty))); d = k.pt - wt;
          px = d * tx; py = d * ty; a.vx -= px * a.im; a.vy -= py * a.im; a.va -= a.ii * (k.ax * py - k.ay * px); b.vx += px * b.im; b.vy += py * b.im; b.va += b.ii * (k.bx * py - k.by * px);
        }
      }
    }
    let calmNow = true;
    for (const B of L) { if (!B.im) { if (!B.mover && (B.vx || B.vy)) { B.x += B.vx * dt; B.y += B.vy * dt; calmNow = false; } continue; } B.x += B.vx * dt; B.y += B.vy * dt; const w = B.va * dt, c = B.c - B.s * w, s = B.s + B.c * w, l = 1 / sqrt(c * c + s * s); B.c = c * l; B.s = s * l; const e = B.va * B.reach; if (B.vx * B.vx + B.vy * B.vy + e * e > 0.012) calmNow = false; }
    if (calmNow) { still += dt; if (still > calm) { W.awake = false; for (const B of L) if (B.im) { B.vx = B.vy = B.va = 0; } } } else still = 0;
    if (onHit) for (const A of arbs) { if (A.ghost) { onHit(A.a, A.b, 0, 0, 0); continue; } let p = 0, x = 0, y = 0, v = 0; for (const k of A.k) { if (k.pn > p) { p = k.pn; x = k.x; y = k.y; } if (-k.v > v) v = -k.v; } if (v > 0.8) { A.a.hit = max(A.a.hit, p); A.b.hit = max(A.b.hit, p); onHit(A.a, A.b, p, x, y, v); } }
  };
  function push(J, px, py) { const { a, b } = J; b.vx += px * b.im; b.vy += py * b.im; b.va += b.ii * (J.rbx * py - J.rby * px); if (a) { a.vx -= px * a.im; a.vy -= py * a.im; a.va -= a.ii * (J.rax * py - J.ray * px); } }
  return W;
}

/** Everyone's numbers for the day: the same list from the same seed. */
export function numbers(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.in = (lo, hi) => lo + (hi - lo) * r(); r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)); r.pick = (l) => l[Math.floor(r() * l.length)]; return r; }
