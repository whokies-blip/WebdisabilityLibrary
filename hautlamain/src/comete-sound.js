// Music and effects of "Comet", made on the fly (no audio file). The beat follows the speed of the ship.
export function createSound() {
  let ac = null, out, music, noise, engine = null, muted = false, next = 0, step = 0;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12), BASS = [38, 38, 41, 36], CHORDS = [[62, 65, 69, 74], [62, 65, 70, 74], [65, 69, 72, 77], [60, 64, 67, 72]], SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  function start() {
    if (!ac) {
      ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.42; music.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const o = ac.createOscillator(), o2 = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o2.detune.value = 14; q.type = 'lowpass'; q.frequency.value = 260; g.gain.value = 0; o.connect(q); o2.connect(q); q.connect(g).connect(out); o.start(); o2.start(); engine = { o, o2, q, g };
    }
    out.gain.value = muted ? 0 : 0.6; ac.resume?.();
  }
  function tone(f, t, len, { type = 'triangle', vol = 0.1, to = null, bus = out, soft = 0.005 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.03);
  }
  function hiss(t, len, vol, freq, type = 'highpass', bus = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(bus); s.start(t); s.stop(t + len); }
  const now = () => ac.currentTime;
  return {
    start, get muted() { return muted; }, get ready() { return !!ac; }, mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; }, reset() { next = 0; step = 0; },
    /** The engine: silent when nothing moves. */
    hum(speed, on) { if (!engine) return; const t = now(); engine.g.gain.setTargetAtTime(on ? 0.075 : 0, t, 0.08); engine.o.frequency.setTargetAtTime(28 + speed * 0.62, t, 0.06); engine.o2.frequency.setTargetAtTime(42 + speed * 0.93, t, 0.06); engine.q.frequency.setTargetAtTime(170 + speed * 4.2, t, 0.06); },
    /** Called on every frame of a run: writes the music a little ahead. */
    play(S) {
      if (!ac || S.over) return; const len = 60 / Math.min(168, 118 + S.gates * 4) / 4; if (next < now() - 0.3) next = now() + 0.05;
      while (next < now() + 0.12) {
        const i = step % 16, bar = Math.floor(step / 16) % 4, t = next, ch = CHORDS[bar], hurry = S.time < 6;
        if (i % 4 === 0) tone(135, t, 0.17, { type: 'sine', vol: 0.75, to: 42, bus: music }); if (i % 8 === 4) hiss(t, 0.15, 0.3, 1700, 'bandpass', music); if (i % 2 === 0 || S.mult > 2) hiss(t, 0.035, i % 4 === 2 ? 0.16 : 0.07, 8000, 'highpass', music);
        if (i % 2 === 0) tone(midi(BASS[bar] + (i % 8 === 6 ? 12 : 0)), t, len * 1.7, { type: 'sawtooth', vol: 0.15, bus: music });
        if (S.mult > 1 && [0, 3, 6, 10, 12].includes(i)) tone(midi(ch[(step * 3) % 4] + 12), t, len * 2.4, { type: 'square', vol: 0.045, bus: music }); if (i === 0) for (const k of ch.slice(0, 3)) tone(midi(k), t, len * 14, { vol: 0.055, bus: music, soft: 0.08 });
        if (S.mult > 3 && i % 2) tone(midi(ch[step % 4] + 24), t, len, { vol: 0.05, bus: music }); if (hurry && i % 4 === 2) tone(midi(86), t, 0.05, { type: 'square', vol: 0.1, bus: music });
        step++; next += len;
      }
    },
    shot() { if (ac) { tone(1150, now(), 0.1, { type: 'square', vol: 0.05, to: 240 }); hiss(now(), 0.03, 0.06, 4000); } },
    spark() { if (ac) tone(1700, now(), 0.04, { type: 'triangle', vol: 0.07, to: 1200 }); },
    boom(big) { if (!ac) return; const t = now(); hiss(t, big ? 0.7 : 0.4, big ? 0.7 : 0.42, big ? 520 : 900, 'lowpass'); tone(big ? 150 : 220, t, big ? 0.5 : 0.26, { type: 'sine', vol: 0.6, to: 36 }); },
    /** k: how many good things in a row, each one note higher. */
    ring(k) { if (!ac) return; const n = 74 + SCALE[(k - 1) % 11], t = now(); tone(midi(n), t, 0.32, { vol: 0.24 }); tone(midi(n + 12), t + 0.04, 0.32, { type: 'sine', vol: 0.15 }); hiss(t, 0.35, 0.08, 2600, 'bandpass'); },
    pass() { if (ac) tone(420, now(), 0.24, { type: 'sawtooth', vol: 0.07, to: 170 }); },
    gate() { if (ac) [62, 69, 74, 77, 81, 86].forEach((n, i) => tone(midi(n), now() + i * 0.05, 0.4, { type: 'square', vol: 0.075 })); },
    hit() { if (!ac) return; const t = now(); hiss(t, 0.6, 0.7, 420, 'lowpass'); tone(190, t, 0.5, { type: 'sawtooth', vol: 0.25, to: 38 }); },
    hot() { if (ac) { tone(500, now(), 0.3, { type: 'square', vol: 0.06, to: 120 }); hiss(now(), 0.5, 0.12, 5000); } },
    first() { if (ac) [74, 77, 81, 86, 89].forEach((n, i) => tone(midi(n), now() + i * 0.07, 0.3, { vol: 0.2 })); },
    tick() { if (ac) tone(1250, now(), 0.05, { type: 'square', vol: 0.07 }); },
    record() { if (ac) [74, 78, 81, 86, 81, 86].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.24, { type: 'square', vol: 0.08 })); },
    over() { if (ac) [65, 62, 57, 50].forEach((n, i) => tone(midi(n), now() + 0.2 + i * 0.17, 0.5, { vol: 0.24 })); },
  };
}
