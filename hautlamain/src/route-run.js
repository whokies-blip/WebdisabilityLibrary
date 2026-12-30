// "The Road": the rules, without camera or screen. A world that moves forward, a fork, a question, three doors: hold up 1, 2 or 3 fingers.
// Nothing is final before the door: while the fingers stay still the runner dashes, and changing one's mind only costs the time it takes.
import { createQuiz } from './route-quiz.js';
import { numbers } from './phys.js';
import { TICK, SAMPLE, UNIT, packMove, unpackMove, recorded, replayer } from './kit-run.js';
export { TICK, SAMPLE, UNIT, packMove, unpackMove };
export const RULES = { hearts: 3, hold: 0.55, read: 0.6, dash: 2.5, ready: 1.7, after: 17, link: 9, fall: 1.9, speed: 12.5, fast: 21, worlds: 5, life: 10, best: 5 };
export const paceOf = (n) => (n < 39 ? 1 - 0.0115 * n : Math.max(0.36, 0.55 - 0.0027 * (n - 39))), speedOf = (n) => Math.min(RULES.fast, RULES.speed + n * 0.2);
/** Each run draws its own questions: with the same ones all day, learning the answers by heart would be enough to win. The ticket of the run gives them, so nobody chooses. */
export function seedOf(ticket) { let h = 2166136261; for (let i = 0; i < ticket.length; i++) h = Math.imul(h ^ ticket.charCodeAt(i), 16777619); return 1e8 + ((h >>> 0) % 8e8); }

export function createRun({ seed, onEvent = () => {} }) {
  const Q = createQuiz(seed), S = { seed, t: 0, n: 0, d: 0, v: RULES.speed, gate: 0, from: 0, phase: 'ready', wait: RULES.ready, q: null, T: 1, asked: 0, lane: 0, held: 0, still: 0, chosen: 0, dash: false, score: 0, lives: RULES.hearts, streak: 0, mult: 1, dist: 0, world: 0, zone: 0, over: false, busy: false, last: null, react: [], stats: { right: 0, quick: 0, sum: 0, know: 0, shape: 0, sets: 0, row: 0, world: 0, lost: 0 } }; let at = 0;
  const ask = () => {
    const q = Q.at(at++); if (q.world !== S.world) { S.world = q.world; S.zone = q.world % RULES.worlds; S.stats.world = q.world; onEvent('world', { w: q.world }); }
    S.q = q; S.T = q.time * paceOf(S.n); S.v = speedOf(S.n); S.from = S.d; S.gate = S.d + S.T * S.v; S.phase = 'ask'; S.asked = 0; S.held = S.lane; S.still = 0; S.chosen = 0; S.dash = false; onEvent('ask', { q, n: S.n });
  };
  function door() {
    const q = S.q, lane = S.lane, right = lane === q.good + 1, left = lane ? 1 - Math.min(1, S.chosen / S.T) : 0; S.last = { q, lane, right }; S.dash = false; S.d = S.gate;
    if (right) {
      const step = q.chain?.i ?? -1, set = step === 2; S.streak++; S.dist++; S.mult = Math.min(RULES.best, 1 + Math.floor(S.streak / 3)); const quick = S.chosen < 2.2 && step < 1, gain = (step > 0 ? 80 : 100 + Math.round(100 * left)) * S.mult + (set ? 200 : 0); S.score += gain; S.react.push(S.chosen);
      const T = S.stats; T.right++; T.row = Math.max(T.row, S.streak); if (quick) T.quick++; if (q.kind !== 'order') T[q.kind]++; if (set) T.sets++; let extra = false; if (S.streak % RULES.life === 0 && S.lives < RULES.hearts) { S.lives++; extra = true; }
      S.phase = 'right'; S.wait = (step >= 0 && step < 2 ? RULES.link : RULES.after) / (S.v * 1.15); onEvent('right', { q, lane, gain, quick, set, extra, mult: S.mult, streak: S.streak });
    } else {
      S.lives--; S.streak = 0; S.mult = 1; S.stats.lost++; S.phase = 'wrong'; S.wait = RULES.fall; while (Q.at(at).chain && Q.at(at).chain.id === q.chain?.id) at++; // the rest of the set is lost
      onEvent('wrong', { q, lane, good: q.good, late: !lane, lives: S.lives });
    }
    S.n++;
  }
  /** inp.x: the number of fingers, 0…3. */
  S.step = (dt, inp) => {
    if (S.over) return; S.t += dt; S.busy = true; const lane = Math.max(0, Math.min(3, Math.round(inp?.x || 0)));
    if (lane !== S.lane) { S.lane = lane; if (S.phase === 'ask') { S.held = 0; S.chosen = S.asked; S.still = 0; if (S.dash) S.dash = false; } onEvent('lane', { lane }); }
    if (S.phase === 'ask') {
      S.asked += dt; const own = S.lane && S.lane !== S.held; S.still = own ? S.still + dt : 0; const dash = !!own && S.still >= RULES.hold && S.asked > RULES.read; if (dash && !S.dash) onEvent('dash', { lane }); S.dash = dash; // fingers already up when the question came choose the door, but do not hurry
      S.d += S.v * dt * (dash ? RULES.dash : 1); if (S.d >= S.gate) door(); return;
    }
    S.wait -= dt; if (S.phase === 'ready') S.d += S.v * dt; if (S.phase === 'right') S.d += S.v * 1.15 * dt; if (S.phase === 'wrong') S.d += S.v * dt * Math.max(0, 1 - (RULES.fall - S.wait) * 1.1);
    if (S.wait > 0) return; if (S.phase === 'wrong') { if (S.lives <= 0) { S.over = true; S.phase = 'over'; onEvent('over', { q: S.last.q, lane: S.last.lane, late: !S.last.lane }); return; } S.d = S.gate + RULES.after; onEvent('back', {}); }
    ask();
  };
  /** After a pause: another question, so that nobody stops the clock to look the answer up. */
  S.resume = () => { if (S.phase !== 'ask') return; while (Q.at(at).chain && Q.at(at).chain.id === S.q.chain?.id) at++; S.q = null; S.phase = 'ready'; S.wait = 1.2; S.dash = false; onEvent('skip', {}); };
  return S;
}
export const createRecordedRun = recorded(createRun), replay = replayer(createRun);
/** Reading a question and answering takes a person some time. */
export function looksHuman(S) { const l = S.react; if (l.length < 8) return true; const a = [...l].sort((x, y) => x - y); return a[Math.floor(a.length / 2)] > 0.45; }

/** Plays by itself: the show behind the menu, the tests. */
export function createPilot({ skill = 0.9, seed = 7, slow = 1 } = {}) {
  const r = numbers(seed); let q = null, lane = 0, wait = 0; return (S, dt) => { if (S.phase !== 'ask') return { x: q && S.phase === 'right' ? lane : 0, on: false }; if (S.q !== q) { q = S.q; lane = 0; wait = (q.chain?.i > 0 ? 0.35 : 0.9 + r() * 1.3) * slow; } wait -= dt; if (!lane && wait <= 0) lane = 1 + (r() < skill ? q.good : (q.good + 1 + Math.floor(r() * 2)) % 3); return { x: lane, on: lane > 0 }; };
}
