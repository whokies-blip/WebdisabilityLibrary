// Music and effects of "The Snake", made on the fly (no audio file): a round bass and marimbas that get faster, crunches, and a wind when a body is close.
export function createSound() {
  let ac = null, out, music, noise, wind, windG, muted = false, next = 0, step = 0;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12), CHORDS = [[45, 57, 61, 64, 69], [42, 57, 61, 66, 69], [38, 54, 57, 62, 66], [40, 56, 59, 64, 68]], SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], PLAY = [[1, 0, 1, 1, 0, 1, 1, 0], [1, 1, 0, 1, 0, 1, 0, 1]];
  function start() {
    if (!ac) {
      ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.5; music.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 1.4; wind = f; windG = ac.createGain(); windG.gain.value = 0; s.connect(f).connect(windG).connect(out); s.start();
    }
    out.gain.value = muted ? 0 : 0.6; ac.resume?.();
  }
  function tone(f, t, len, { type = 'triangle', vol = 0.1, to = null, bus = out, soft = 0.006 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.03);
  }
  function hiss(t, len, vol, freq, type = 'highpass', bus = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(bus); s.start(t); s.stop(t + len); }
  const now = () => ac.currentTime;
  return {
    start, get muted() { return muted; }, get ready() { return !!ac; }, mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; }, reset() { next = 0; step = 0; if (windG) windG.gain.setTargetAtTime(0, ac.currentTime, 0.05); },
    /** How close another body is, 0…1. */
    near(v) { if (!ac) return; const t = now(); windG.gain.setTargetAtTime(0.5 * v * v, t, 0.05); wind.frequency.setTargetAtTime(900 + 2200 * v, t, 0.05); },
    /** Called on every frame of a run: writes the music a little ahead. n: how far the run is, 0…8. */
    play(n) {
      if (!ac) return; const len = 60 / (96 + Math.min(56, n * 7)) / 2; if (next < now() - 0.3) next = now() + 0.05;
      while (next < now() + 0.12) {
        const i = step % 8, bar = Math.floor(step / 8), ch = CHORDS[bar % 4], t = next; if (i === 0 || i === 3 || i === 6) tone(midi(ch[0] - (i === 6 ? 0 : 12)), t, len * 1.7, { type: 'triangle', vol: 0.42, bus: music, soft: 0.01 });
        if (PLAY[bar % 2][i]) { const p = ch[1 + ((step * 5 + bar) % 4)] + 12; tone(midi(p), t, 0.22, { type: 'sine', vol: 0.24, bus: music, soft: 0.002 }); tone(midi(p) * 3.9, t, 0.05, { type: 'sine', vol: 0.05, bus: music, soft: 0.001 }); }
        if (i % 4 === 0) tone(125, t, 0.17, { type: 'sine', vol: 0.6, to: 44, bus: music }); if (i % 2) hiss(t, 0.035, 0.07, 8500, 'highpass', music); if (n >= 2 && i === 4) hiss(t, 0.13, 0.2, 1700, 'bandpass', music); if (n >= 4 && i % 2 === 0) tone(midi(ch[1 + (i / 2)] + 24), t, len * 0.8, { type: 'square', vol: 0.025, bus: music });
        step++; next += len;
      }
    },
    /** k: fruits in a row, each one a note higher. */
    eat(k = 1, quiet = 1) { if (!ac) return; const t = now(), n = 64 + SCALE[Math.min(10, k - 1) % 11]; tone(midi(n), t, 0.09, { type: 'square', vol: 0.09 * quiet, to: midi(n + 7) }); tone(midi(n + 12), t + 0.05, 0.22, { type: 'sine', vol: 0.2 * quiet }); hiss(t, 0.05, 0.16 * quiet, 2600, 'bandpass'); },
    gold() { if (ac) [76, 81, 85, 88, 93].forEach((n, i) => tone(midi(n), now() + i * 0.05, 0.3, { type: 'sine', vol: 0.18 })); },
    cut() { if (!ac) return; const t = now(); for (const d of [0, 0.09]) hiss(t + d, 0.06, 0.4, 5200, 'highpass'); tone(620, t + 0.12, 0.25, { vol: 0.16, to: 240 }); },
    crash() { if (!ac) return; const t = now(); hiss(t, 0.45, 0.55, 700, 'lowpass'); tone(190, t, 0.4, { type: 'sawtooth', vol: 0.22, to: 42 }); hiss(t, 0.12, 0.3, 3400, 'highpass'); },
    pop(quiet = 0.5) { if (!ac) return; const t = now(); tone(340, t, 0.14, { type: 'sine', vol: 0.28 * quiet, to: 90 }); hiss(t, 0.2, 0.3 * quiet, 1500, 'bandpass'); },
    beep(last) { if (ac) tone(midi(last ? 88 : 76), now(), last ? 0.4 : 0.14, { type: 'square', vol: 0.1 }); },
    life() { if (ac) [81, 88, 93].forEach((n, i) => tone(midi(n), now() + i * 0.07, 0.24, { type: 'sine', vol: 0.2 })); },
    level() { if (ac) [64, 69, 73, 76, 81].forEach((n, i) => tone(midi(n), now() + i * 0.08, 0.45, { vol: 0.17 })); },
    record() { if (ac) [76, 81, 84, 88, 84, 88].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.24, { type: 'square', vol: 0.08 })); },
    over() { if (ac) { hiss(now(), 1.4, 0.35, 700, 'lowpass'); [64, 60, 57, 52].forEach((n, i) => tone(midi(n), now() + 0.2 + i * 0.17, 0.5, { vol: 0.24 })); } },
  };
}
