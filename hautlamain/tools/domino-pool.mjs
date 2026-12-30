// Makes hautlamain/src/domino-pool.js: levels of "Chain Reaction" built piece by piece with the real physics, tried, then stripped of a few pieces.
// node tools/domino-pool.mjs [levels per step] [first seed]
import fs from 'node:fs'; import os from 'node:os'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { numbers } from '../src/phys.js'; import { rings, free, RULES, HALF } from '../src/domino-chain.js';
const [,, EACH = 24, SEED = 1, OUT = new URL('../src/domino-pool.js', import.meta.url).pathname] = process.argv, R2 = (v) => Math.round(v * 100) / 100, STEPS = RULES.levels;
/** A chain from the first domino to the bell: rows of dominoes and balls, shelf under shelf, ramps that turn the ball round, springs over a hole. */
function build(r, n) {
  const floors = n < 2 ? 1 : n < 7 ? 2 : r() < 0.4 ? 2 : 3, step = 3.1, L = { shelves: [], pieces: [], miss: [], bell: [60, 0], dir: r() < 0.5 ? 1 : -1 }; let dir = L.dir, top = R2((floors - 1) * step), x = -dir * r.in(5.6, 6.6); const P = L.pieces, start = x - dir * 0.7; let from = start;
  const row = (k, gap) => { for (let i = 0; i < k; i++) { P.push(['d', R2(x), top, dir]); x += dir * gap; } }, room = () => 7 - dir * x; // what is left before the side of the room
  for (let f = 0; f < floors; f++) {
    const gap = r.in(0.5, 0.72), last = f === floors - 1; row(n < 1 ? r.int(6, 9) : r.int(f ? 2 : 3, last ? 5 : 6), gap);
    if (room() > 4.6 && r() < (n < 1 ? 0 : 0.75)) { x += dir * (HALF.b + 0.02 - gap / 2 + 0.1); P.push(['b', R2(x), top, dir]); if (n > 4 && room() > 6 && r() < 0.6) { // a hole with a spring in it
        const edge = R2(x + dir * r.in(0.8, 1.4)), low = R2(top - 1.25); L.shelves.push([Math.min(from, edge), Math.max(from, edge), top]); L.shelves.push([-90, -89, -9]); const ball = P.length - 1, seenAt = []; rings(L, P, (T) => seenAt.push([T.bodies[ball].x, T.bodies[ball].y])); L.shelves.pop(); const down = seenAt.find((p) => p[1] < low + RULES.spring[1] + RULES.ball); if (!down) return null; const sx = R2(down[0] + dir * 0.05); if (Math.abs(sx) > 6 || (sx - edge) * dir < 0.75) return null; P.push(['s', sx, low, dir]); L.shelves.push([R2(sx - 0.75), R2(sx + 0.75), low]);
        const way = []; rings(L, P, (T) => way.push([T.bodies[ball].x, T.bodies[ball].y, T.bodies[ball].vy])); const low1 = way.findIndex((p, i) => i > 2 && p[2] > 1 && way[i - 1][2] < 0), land = way.slice(low1).find((p) => p[2] < 0 && p[1] < top + RULES.ball + 0.12); if (low1 < 0 || !land || (land[0] - sx) * dir < 0.9) return null; from = R2(land[0] - dir * 0.75); x = land[0] + dir * r.in(1.1, 1.7); if (Math.abs(x) > 5.6) return null; row(r.int(2, 4), r.in(0.5, 0.68)); }
      else { x += dir * r.in(1, 2.2); if (room() > 2.2) row(r.int(2, 5), r.in(0.5, 0.7)); } }
    if (room() < 0.4) return null;
    if (last) { x += dir * r.in(0.25, 0.55); L.bell = [R2(x), top]; const end = R2(x + dir * 0.75); if (Math.abs(end) > 7.4) return null; L.shelves.push([Math.min(from, end), Math.max(from, end), top]); break; }
    x += dir * r.in(0.12, 0.2); P.push(['b', R2(x), top, dir]); const edge = R2(x + dir * r.in(0.5, 1)); if (Math.abs(edge) > 5.7) return null; L.shelves.push([Math.min(from, edge), Math.max(from, edge), top]); top = R2(top - step);
    const rx = R2(edge + dir * r.in(0.35, 0.7)); P.push(['r', rx, top, -dir]); from = R2(rx + dir * 1.3); if (Math.abs(from) > 7.4) return null; dir = -dir; x = rx + dir * r.in(1.6, 2.4);
  }
  if (floors === 1) { const [a, b] = L.shelves[0], m = R2((a + b) / 2); L.shelves = [[a - m, b - m, L.shelves[0][2]]]; for (const p of P) p[1] = R2(p[1] - m); L.bell[0] = R2(L.bell[0] - m); } // a single shelf stands in the middle
  for (const p of P) if (Math.abs(p[1]) > 7.1) return null; for (let i = 0; i < P.length; i++) if (!free(L, P[i][0], P[i][1], P[i][2], P.filter((_, j) => j !== i))) return null; return P.length <= 26 ? L : null;
}
const without = (L, m) => L.pieces.map((p, i) => (m.includes(i) ? ['d', -40, -40, 1] : p)), key = (L) => L.pieces.map((p) => p[0]).join('') + L.miss + L.dir;
function strip(r, L, n) {
  const want = n < 2 ? 1 : n < 5 ? 2 : n < 9 ? 3 : 4, can = L.pieces.map((p, i) => i).filter((i) => i > 0), pick = []; for (const k of ['s', 'r', 'b']) { const l = can.filter((i) => L.pieces[i][0] === k); if (l.length && r() < (k === 'r' ? 0.55 : 0.75)) pick.push(r.pick(l)); } while (pick.length < want) { const i = r.pick(can); if (!pick.includes(i)) pick.push(i); } pick.length = want; pick.sort((a, b) => a - b);
  if (n === 0 && L.pieces[pick[0]][0] !== 'd') return false; if (n === 1 && L.pieces[pick[0]][0] !== 'b') return false; for (const i of pick) if (rings(L, without(L, [i]))) return false; // each one is needed
  let good = 0, all = 0; for (const i of pick) for (const d of [-0.15, 0.15, -0.08, 0.08]) { const P = L.pieces.map((p) => [...p]); P[i][1] = R2(P[i][1] + d); all++; if (!free(L, P[i][0], P[i][1], P[i][2], P.filter((_, j) => j !== i)) || rings(L, P)) good++; } if (good < all * (n < 4 ? 0.9 : 0.75)) return false; L.miss = pick; return true;
}
/** All the levels of one step, from easy (0) to hard (11). */
function make(n) { const l = [], seen = new Set(); let go = 0; for (; l.length < +EACH && go < 6000; go++) { const r = numbers((+SEED * 7919 + n * 104729 + go * 31) >>> 0), L = build(r, n); if (!L || L.pieces.length < 5 + n * 0.9) continue; if (n > 5 && l.length % 2 && !L.pieces.some((p) => p[0] === 's')) continue; const T = rings(L, L.pieces); if (!T || T.moved.size < L.pieces.filter((p) => p[0] === 'd' || p[0] === 'b').length - 1 || T.t < 1 + n * 0.12 || T.t > 13) continue; if (!strip(r, L, n) || seen.has(key(L))) continue; seen.add(key(L)); L.time = R2(T.t); l.push(L); }
  const mean = (f) => (l.reduce((a, L) => a + f(L), 0) / l.length).toFixed(1); return { l, line: `${n}: ${l.length} in ${go}, ${mean((L) => L.pieces.length)} pieces, ${mean((L) => L.miss.length)} missing, ${mean((L) => L.time)} s, ${l.filter((L) => L.pieces.some((p) => p[0] === 's')).length} springs, ${l.filter((L) => L.shelves.length > 1).length} with several shelves` }; }
if (!isMainThread) parentPort.postMessage(make(workerData));
else {
  const pool = []; let next = 0; await Promise.all(Array.from({ length: Math.min(4, os.availableParallelism()) }, async () => { while (next < STEPS) { const n = next++; pool[n] = (await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: n, argv: process.argv.slice(2) }); w.on('message', (m) => { console.log(m.line); ok(m); }); w.on('error', no); })).l; } }));
  fs.writeFileSync(OUT, `// Made by tools/domino-pool.mjs: ${pool.map((l) => l.length).join(', ')} levels, from easy to hard. [shelves [x1, x2, top], pieces [kind, x, top, side], missing pieces, bell [x, top], way of the first fall]\nexport const POOL = [\n${pool.map((l) => `  [${l.map((L) => JSON.stringify([L.shelves.map((s) => s.map(R2)), L.pieces, L.miss, L.bell, L.dir])).join(',\n   ')}],`).join('\n')}\n];\n`); console.log(fs.statSync(OUT).size, 'bytes');
}
