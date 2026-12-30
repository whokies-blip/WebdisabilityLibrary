import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../hautlamain/src/phys.js';
import { createSling, createPointer } from '../hautlamain/src/kit-hand.js';
import { packMove, unpackMove, TICK } from '../hautlamain/src/kit-run.js';

const hand = (x, y, pinch, size = 0.17) => { const L = Array.from({ length: 21 }, () => ({ x, y })); L[4] = { x: x - pinch * size * 0.5, y }; L[8] = { x: x + pinch * size * 0.5, y }; L[5] = { x, y }; return { landmarks: L, pinch, size, aspect: 4 / 3, gesture: null, x, y }; };

test('the slingshot keeps the aim from just before the fingers open', () => {
  for (const drift of [[0.02, 0.03], [-0.03, -0.02], [0, 0.05]]) {
    const g = createSling({ gain: 1.75, reach: 3 }), dt = 1 / 60; let t = 0; const at = (i) => { // 30 pictures a second
      const s = i * dt; if (s < 0.4) return hand(0.5, 0.5, 0.8); if (s < 1.4) { const k = (s - 0.4) / 1; return hand(0.5 - 0.12 * k, 0.5 + 0.05 * k, 0.2); } if (s < 1.8) return hand(0.38, 0.55, 0.2); const k = Math.min(1, (s - 1.8) / 0.16); return hand(0.38 + drift[0] * k, 0.55 + drift[1] * k, 0.2 + 0.6 * k); };
    let aim = null, shot = null; for (let i = 0; i < 160; i++) { const was = g.held; g.step(at(i - (i % 2)), dt); if (Math.abs(i * dt - 1.75) < 0.009) aim = { x: g.x, y: g.y }; if (was && !g.held) shot = { x: g.x, y: g.y }; t += dt; }
    assert.ok(shot && aim); assert.ok(Math.hypot(shot.x - aim.x, shot.y - aim.y) < 0.12, JSON.stringify({ drift, aim, shot })); assert.ok(shot.x < -1.2, 'pulled to the left');
  }
});
test('a hand that leaves the picture does not shoot', () => { const g = createSling(); for (let i = 0; i < 30; i++) g.step(hand(0.5 - i * 0.004, 0.5, 0.2), 1 / 60); assert.ok(g.held); g.step(null, 1 / 60); assert.equal(g.held, false); assert.equal(g.away, true); });
test('the pointer follows the hand and stays on the screen', () => { const g = createPointer({ tip: true }); for (let i = 0; i < 60; i++) g.step(hand(0.9, 0.2, 0.8), 1 / 60, 1.8); assert.ok(g.x > 1 && g.x <= 1.15 && g.y > 0.9); assert.equal(g.on, false); });
test('a move survives its trip to the server', () => { for (const m of [{ x: -2.37, y: 1.04, on: true }, { x: 12.5, y: -7.25, act: true }, { x: 0, y: 0, away: true, resume: true }]) { const b = Uint8Array.from(packMove(m)), u = unpackMove(b); assert.ok(Math.abs(u.x - m.x) < 0.006 && Math.abs(u.y - m.y) < 0.006); assert.equal(u.on, !!m.on); assert.equal(u.act, !!m.act); assert.equal(u.away, !!m.away); assert.equal(u.resume, !!m.resume); } });
test('blocks that rest on each other do not move, a pushed row of dominoes falls', () => {
  const W = createWorld({}); W.add({ box: [30, 1], x: 0, y: -0.5, fixed: true }); const p = []; for (let r = 0; r < 5; r++) for (let i = 0; i <= 5 - r; i++) p.push(W.add({ box: [0.9, 0.5], x: (i - (5 - r) / 2) * 0.95, y: 0.25 + r * 0.5 })); const at = p.map((b) => [b.x, b.y]); for (let i = 0; i < 300; i++) W.step(TICK); p.forEach((b, i) => assert.ok(Math.hypot(b.x - at[i][0], b.y - at[i][1]) < 0.06));
  const D = createWorld({}); D.add({ box: [40, 1], x: 0, y: -0.5, fixed: true }); const d = Array.from({ length: 12 }, (_, i) => D.add({ box: [0.2, 1.2], x: i * 0.6, y: 0.6 })); d[0].vx = 2; d[0].va = -2.5; D.wake(); for (let i = 0; i < 360; i++) D.step(TICK); assert.ok(d.every((b) => Math.abs(b.s) > 0.5));
});

test('every game of the menu has its page, its image, its words and its rules on the server', async () => {
  const { MOVES } = await import('../hautlamain/src/glove.js'), { GAMES, PADS, COUNT } = await import('../hautlamain/games.mjs'), fs = await import('node:fs'), at = (p) => new URL(`../hautlamain/${p}`, import.meta.url), service = fs.readFileSync(at('lib/service.js'), 'utf8'); assert.equal(COUNT.length > GAMES.length, true); assert.equal(new Set(GAMES.flatMap((g) => [g.fr, g.en])).size, GAMES.length * 2);
  for (const g of GAMES) { assert.ok(fs.existsSync(at(`src/${g.page}.html`))); assert.ok(fs.existsSync(at(`assets/${g.image}`)), g.image); for (const x of ['mp4', 'jpg']) assert.ok(fs.existsSync(at(`assets/clips/${g.id}.${x}`)), g.id); assert.match(g.tint, /^#[0-9a-f]{6}$/); assert.ok(PADS.some((q) => q.id === g.pad)); assert.equal(typeof MOVES[g.move], 'function'); assert.ok(fs.existsSync(at(`src/game-${g.id}.js`)), g.id); assert.match(service, new RegExp(`\\b${g.id}: \\{ dir: '`)); for (const k of ['name', 'line', 'fresh']) assert.equal(g[k].length, 2); if (g.view) { for (const [id] of g.view.moves) assert.ok(fs.readFileSync(at(`src/draw-${g.id}.js`), 'utf8').includes(`'${id}'`), id); for (const v of Object.values(g.view)) assert.ok(v.length >= 2); } }
});
