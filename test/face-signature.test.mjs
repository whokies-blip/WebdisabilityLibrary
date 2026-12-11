// Owner recognition logic of the privacy shield: expression gating, calm decision, score separation.
// Usage: node test/face-signature.test.mjs
import { Verifier, expressive, compare, enrolStats } from '../extension-privacy/src/face-signature.js';
let ok = true; const check = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FAIL', n, x); if (!c) ok = false; };
const v = new Verifier(); let t = 0; const step = (s, n = 1) => { for (let i = 0; i < n; i++) { t += 33; v.push(s, t); } };
check('new face starts as "verify"', v.state === 'verify');
step(0.8, 5); check('confirmed after a few good frames', v.state === 'owner');
step(0.1, 2); check('two bad frames change nothing', v.state === 'owner', v.score.toFixed(2));
step(0.8, 10); step(0.2, 30); check('1 s of low scores: still owner', v.state === 'owner');
step(0.2, 25); check('more than 1.5 s of low scores: stranger', v.state === 'stranger');
step(0.8, 12); check('back to good scores: owner again', v.state === 'owner');
check('neutral face is not expressive', !expressive({ jawOpen: 0.05, mouthSmileLeft: 0.1, browInnerUp: 0.1 }));
for (const [k, val] of [['jawOpen', 0.5], ['mouthSmileLeft', 0.7], ['browInnerUp', 0.6], ['noseSneerRight', 0.5], ['cheekSquintLeft', 0.6], ['eyeBlinkLeft', 0.9], ['mouthPucker', 0.8]]) check(`grimace (${k}) pauses the check`, expressive({ [k]: val }));
// Synthetic signatures: the same person with 1.5 % noise vs. a different person with 8 % differences.
const base = Array.from({ length: 38 }, (_, i) => 0.6 + (i % 7) * 0.15);
const noisy = (b, a) => b.map((x) => x * (1 + (Math.random() - 0.5) * 2 * a));
const owner = enrolStats(Array.from({ length: 60 }, () => noisy(base, 0.015)));
const same = Array.from({ length: 200 }, () => compare(noisy(base, 0.02), owner));
const other = Array.from({ length: 200 }, () => compare(noisy(base.map((x, i) => x * (1 + (i % 2 ? 0.08 : -0.08) * Math.random())), 0.02), owner));
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
check('same person scores high', avg(same) > 0.7, avg(same).toFixed(2));
check('different person scores low', avg(other) < 0.45, avg(other).toFixed(2));
console.log(ok ? 'ALL OK' : 'SOME FAILED'); if (!ok) process.exit(1);
