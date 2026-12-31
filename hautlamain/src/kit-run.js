// What the newer games share about a run: writing the moves of the hand down, and playing them again on the server.
// A move: where the hand is or how far it pulls (x, y), whether it holds (on), a second gesture (act), and for one game the shape it makes (shape, 0 to 7).
export const TICK = 1 / 60, SAMPLE = 5, UNIT = 0.01; // seconds per step; bytes per move (one move lasts two steps); the smallest movement
const whole = (v) => Math.max(-32000, Math.min(32000, Math.round((v || 0) / UNIT))) + 32768;
export const packMove = (m) => { const x = whole(m.x), y = whole(m.y); return [x & 255, x >> 8, y & 255, y >> 8, (m.on ? 1 : 0) | (m.act ? 2 : 0) | (m.away ? 4 : 0) | (((m.shape || 0) & 7) << 3) | (m.resume ? 128 : 0)]; };
export const unpackMove = (b, i = 0) => ({ x: ((b[i] | (b[i + 1] << 8)) - 32768) * UNIT, y: ((b[i + 2] | (b[i + 3] << 8)) - 32768) * UNIT, on: !!(b[i + 4] & 1), act: !!(b[i + 4] & 2), away: !!(b[i + 4] & 4), shape: (b[i + 4] >> 3) & 7, resume: !!(b[i + 4] & 128) });
/** The run a person plays: advance() at the rhythm of the screen, moves() for the server. held: the second gesture lasts as long as it is made, it is not a single stroke. */
export const recorded = (createRun, { held = false } = {}) => (o) => {
  const S = createRun(o), log = []; let n = 0, now = null, rest = 0, resume = false, act = false, was = false; S.lead = 0; S.moves = () => Uint8Array.from(log); S.askResume = () => { resume = true; };
  S.advance = (dt, inp) => {
    rest += dt; if (inp.act) act = true; // a short gesture between two moves is not lost
    while (rest >= TICK && !S.over) { if (n++ % 2 === 0) { const b = packMove({ ...inp, act: act || (held && !!inp.act), resume }); resume = act = false; log.push(...b); now = unpackMove(b); if (now.resume) S.resume?.(); } S.step(TICK, now); rest -= TICK; }
    was = inp.on; S.lead = S.over ? 0 : rest;
  };
  return S;
};
export const replayer = (createRun) => (seed, moves, o = {}) => {
  const S = createRun({ seed, ...o });
  for (let i = 0; i + SAMPLE <= moves.length && !S.over; i += SAMPLE) { const m = unpackMove(moves, i); if (m.resume) S.resume?.(); S.step(TICK, m); S.step(TICK, m); }
  return S;
};
