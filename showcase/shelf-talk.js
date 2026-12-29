// The conversation of "the shelf that asks why" (pourquoi.html): product picked up, put back, question, answer, help.
// No camera and no page here: products and fingers come in, the state and the result come out (test/shelf-talk.test.js).
export const REASONS = ['price', 'info', 'model'];
export const TIMES = { pick: 600, gone: 1300, ask: 14000, help: 20000, end: 3500, hold: 1200, blink: 250 };

export function createTalk({ onRecord = () => {}, onChange = () => {}, times = {} } = {}) {
  const T = { ...TIMES, ...times };
  let state = 'idle', pid = null, since = 0, reason = null, result = null, row = null; // row: the visit being written down
  let seen = null, sign = { k: '', t: 0, last: 0 }, first = '', offAt = 0, now = 0;
  const go = (s) => { state = s; since = offAt = now; sign = { k: '', t: 0, last: 0 }; first = undefined; onChange(); };
  const save = (more) => { Object.assign(row, more); onRecord({ ...row }); };
  const take = (p) => { pid = p; reason = result = null; row = { id: Symbol(), at: Date.now(), pid: p, out: 'held', reason: null, saved: false }; go('held'); };
  function putBack() { save({ out: 'back' }); go('ask'); }
  function buy() { save({ out: 'bought' }); result = 'bought'; go('end'); }
  /** r: 'price' | 'info' | 'model', or null for "no thanks" (silent: nobody answered). */
  function answer(r, silent) { if (state !== 'ask') return; reason = r; save({ reason: r || (silent ? 'silent' : 'declined') }); if (r) go('help'); else { result = silent ? null : 'declined'; go(silent ? 'idle' : 'end'); } }
  function decide(yes) { if (state !== 'help') return; if (yes) save({ saved: true }); result = yes ? 'saved' : 'left'; go('end'); }

  /** What the camera saw. held: [{ pid, basket }] or null when not checked; sign: '1' '2' '3' '5' 'up' or ''. */
  function see({ held, sign: s = '' }, t) {
    now = t; if (held && s && (state === 'ask' || state === 'help')) held = []; // a hand making a sign holds nothing
    if (held) {
      const p = held.find((h) => h.pid === (seen?.pid ?? pid)) || held[0];
      if (p) { if (seen?.pid !== p.pid) seen = { pid: p.pid, from: now }; seen.last = now; seen.basket = !!p.basket; }
      if (seen && p && now - seen.from >= T.pick && !(state === 'held' && pid === p.pid)) {
        // Hidden for a moment, not put back: the question goes away and nothing is written down.
        if (state === 'ask' && pid === p.pid) { save({ out: 'held' }); go('held'); }
        else if (state !== 'held' || pid !== p.pid) { if (state === 'held') putBack(); take(p.pid); }
      }
    }
    if (seen && now - seen.last > T.gone) { const was = seen; seen = null; if (state === 'held' && pid === was.pid) was.basket ? buy() : putBack(); }
    if (state === 'ask' || state === 'help') {
      // A sign must be held without changing. One already shown when the question comes up is not an answer to it.
      const k = seen && now - seen.last < 400 ? '' : s; if (first === undefined) first = k;
      if (k) offAt = now; if (first && (now - offAt > 350 || sign.k && now - sign.t > 400)) first = '';
      if (k && k !== first) { if (sign.k !== k) sign = { k, t: now, last: now }; sign.last = now; } else if (now - sign.last > T.blink) sign = { k: '', t: 0, last: 0 };
      if (sign.k && sign.last === now && now - sign.t >= T.hold) {
        const g = sign.k; sign = { k: '', t: 0, last: 0 };
        if (state === 'ask') { if (g === 'up') answer(REASONS[0]); else if (REASONS[g - 1]) answer(REASONS[g - 1]); else if (g === '5') answer(null); } else if (g === 'up') decide(true); else if (g === '5') decide(false);
      }
    }
    tick(t);
  }
  function tick(t) {
    now = t; const d = now - since;
    if (state === 'ask' && d > T.ask && !sign.k) answer(null, true); else if (state === 'help' && d > T.help && !sign.k) { result = 'left'; go('idle'); } else if (state === 'end' && d > T.end) go('idle');
  }
  return {
    see, tick,
    // The same actions with the mouse, a finger on the screen or the keyboard.
    take: (p, t) => { now = t; if (state === 'held') putBack(); take(p); }, putBack: (t) => { now = t; if (state === 'held') putBack(); }, buy: (t) => { now = t; if (state === 'held') buy(); },
    answer: (r, t) => { now = t; answer(r); }, decide: (y, t) => { now = t; decide(y); }, stop: () => { seen = null; if (state !== 'idle') go('idle'); },
    get state() { return state; }, get pid() { return pid; }, get reason() { return reason; }, get result() { return result; },
    /** The sign being held and how far along it is (0..1), and the share of the waiting time left. */
    get sign() { return { k: sign.k, p: sign.k ? Math.min(1, (now - sign.t) / T.hold) : 0 }; },
    get left() { const d = { ask: T.ask, help: T.help }[state]; return d ? Math.max(0, 1 - (now - since) / d) : 1; },
  };
}
