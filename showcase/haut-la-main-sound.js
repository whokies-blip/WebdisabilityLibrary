// Music and effects of "Hands up!", made on the fly (no audio file). The music follows the game's clock: obstacles fall on the beat.
export function createSound() {
  let ac = null, out, music, noise, muted = false, step = -1, world = -1;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12);
  const CHORDS = [[45, 52, 57, 60, 64], [41, 48, 57, 60, 65], [48, 55, 60, 64, 67], [43, 50, 59, 62, 67]], KEYS = [0, 2, 3, 5, 7];
  function start() {
    if (!ac) {
      ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.55; music.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    out.gain.value = muted ? 0 : 0.6; ac.resume?.();
  }
  function tone(f, t, len, { type = 'square', vol = 0.1, to = null, cut = 0, bus = out } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    if (cut) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(Math.max(80, cut * 0.25), t + len); q.Q.value = 6; o.connect(q).connect(g); } else o.connect(g);
    g.connect(bus); o.start(t); o.stop(t + len + 0.03);
  }
  function hiss(t, len, vol, freq, bus = out, type = 'highpass') { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(bus); s.start(t); s.stop(t + len); }
  const now = () => ac.currentTime;
  return {
    start, get muted() { return muted; }, get ready() { return !!ac; },
    mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; },
    reset() { step = -1; world = -1; },
    /** Called on every frame: plays the sixteenth notes the game's clock is about to reach. */
    play(S) {
      if (!ac || S.over) return; const w = S.world, s16 = w.beat / 4;
      if (w.i !== world) { world = w.i; step = Math.floor((S.t - w.t0) / s16) - 1; }
      while (w.t0 + (step + 1) * s16 < S.t + 0.09 && w.t0 + (step + 1) * s16 < w.t1 - 1e-4) {
        step++; const t = now() + Math.max(0, w.t0 + step * s16 - S.t), i = step % 16, bar = Math.floor(step / 16), ch = CHORDS[bar % 4], key = KEYS[w.i % KEYS.length], hot = S.hyperT > 0, heat = Math.min(1, S.streak / 20);
        if (i % 4 === 0) { tone(150, t, 0.22, { type: 'sine', vol: 0.85, to: 42, bus: music }); }
        if (i % 4 === 2) hiss(t, 0.05, 0.16, 8000, music); if (i === 4 || i === 12) hiss(t, 0.16, 0.22, 1700, music, 'bandpass');
        if (i % 4 !== 0) tone(midi(ch[0] - 12 + key), t, s16 * 0.95, { type: 'sawtooth', vol: 0.3, cut: 420 + 700 * heat, bus: music });
        if (w.i > 0 || bar >= 2) tone(midi(ch[1 + ((step * 3) % 4)] + 12 + key + (hot ? 12 : 0)), t, s16 * 1.4, { type: hot ? 'square' : 'triangle', vol: hot ? 0.1 : 0.13, bus: music });
        if (i === 0) for (const n of ch.slice(1, 4)) tone(midi(n + key), t, w.beat * 3.6, { type: 'sawtooth', vol: 0.035, cut: 900 + 1500 * heat, bus: music });
      }
    },
    open(perfect) { if (!ac) return; const t = now(); [72, 76, 79, perfect ? 84 : 0].filter(Boolean).forEach((n, i) => tone(midi(n), t + i * 0.035, 0.16, { type: 'triangle', vol: 0.2 })); hiss(t, 0.12, 0.09, 3000); },
    dodge() { if (ac) { hiss(now(), 0.22, 0.2, 900, out, 'bandpass'); tone(300, now(), 0.16, { type: 'sine', vol: 0.12, to: 900 }); } },
    orb(k) { if (ac) tone(midi(76 + [0, 2, 4, 7, 9, 12][k % 6]), now(), 0.12, { type: 'sine', vol: 0.16 }); },
    hit() { if (!ac) return; const t = now(); hiss(t, 0.45, 0.6, 300, out, 'lowpass'); tone(180, t, 0.4, { type: 'sawtooth', vol: 0.3, to: 40 }); },
    hyper() { if (!ac) return; const t = now(); [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(midi(n), t + i * 0.045, 0.3, { type: 'square', vol: 0.1 })); },
    life() { if (ac) [79, 84, 88].forEach((n, i) => tone(midi(n), now() + i * 0.07, 0.2, { type: 'sine', vol: 0.2 })); },
    record() { if (ac) [72, 76, 79, 84, 79, 84].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.22, { type: 'square', vol: 0.1 })); },
    over() { if (!ac) return; const t = now(); [64, 60, 57, 52].forEach((n, i) => tone(midi(n), t + i * 0.16, 0.4, { type: 'triangle', vol: 0.25 })); },
  };
}
