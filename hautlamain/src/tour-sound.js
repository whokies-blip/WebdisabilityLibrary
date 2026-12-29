// Music and effects of "The Tower", made on the fly (no audio file). The music fills up as the tower grows.
export function createSound() {
  let ac = null, out, music, noise, muted = false, next = 0, step = 0;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12), CHORDS = [[50, 57, 61, 64, 66], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 57, 59, 64]], SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function start() {
    if (!ac) {
      ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.5; music.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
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
    start, get muted() { return muted; }, get ready() { return !!ac; }, mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; }, reset() { next = 0; step = 0; },
    /** Called on every frame of a run: writes the music a little ahead. */
    play(S) {
      if (!ac || S.over) return; const len = 60 / (84 + Math.min(36, S.floors)) / 2; if (next < now() - 0.3) next = now() + 0.05;
      while (next < now() + 0.12) {
        const i = step % 8, bar = Math.floor(step / 8), ch = CHORDS[bar % 4], n = S.floors, t = next;
        if (i === 0) { tone(midi(ch[0] - 12), t, len * 7, { type: 'sine', vol: 0.4, bus: music, soft: 0.03 }); for (const k of ch.slice(1, 4)) tone(midi(k), t, len * 7.6, { vol: 0.07, bus: music, soft: 0.12 }); }
        if (n >= 3 && (i === 0 || i === 5)) tone(120, t, 0.2, { type: 'sine', vol: 0.6, to: 44, bus: music });
        if (n >= 6 && i % 2) hiss(t, 0.05, 0.09, 7500, 'highpass', music); if (n >= 10 && i === 4) hiss(t, 0.17, 0.2, 1500, 'bandpass', music);
        if (n >= 2) tone(midi(ch[1 + ((step * 3) % 4)] + (n >= 20 ? 24 : 12)), t, len * 1.8, { vol: 0.09, bus: music });
        if (n >= 35 && i % 2 === 0) tone(midi(ch[(step / 2) % 5] + 24), t + len / 2, len, { type: 'sine', vol: 0.07, bus: music });
        step++; next += len;
      }
    },
    grab() { if (ac) { tone(520, now(), 0.07, { type: 'square', vol: 0.07, to: 780 }); hiss(now(), 0.05, 0.12, 2500, 'bandpass'); } },
    drop() { if (ac) tone(620, now(), 0.24, { type: 'sine', vol: 0.12, to: 240 }); },
    /** k: perfect drops in a row, each one note higher. */
    land(perfect, k, heavy) { if (!ac) return; const t = now(); tone(heavy ? 82 : 130, t, heavy ? 0.4 : 0.24, { type: 'sine', vol: 0.8, to: 42 }); hiss(t, 0.12, 0.28, 700, 'lowpass'); if (perfect) { const n = 74 + SCALE[Math.min(10, k - 1)]; tone(midi(n), t, 0.5, { vol: 0.26 }); tone(midi(n + 7), t + 0.05, 0.5, { type: 'sine', vol: 0.18 }); } },
    cement() { if (ac) [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => tone(midi(n), now() + i * 0.05, 0.42, { type: 'square', vol: 0.07 })); },
    life() { if (ac) [81, 86, 90].forEach((n, i) => tone(midi(n), now() + i * 0.07, 0.24, { type: 'sine', vol: 0.2 })); },
    fall() { if (!ac) return; const t = now(); hiss(t, 1, 0.65, 380, 'lowpass'); for (let i = 0; i < 6; i++) tone(150 - i * 14, t + i * 0.09, 0.26, { type: 'sawtooth', vol: 0.16, to: 38 }); },
    miss() { if (ac) { tone(330, now(), 0.7, { type: 'sine', vol: 0.24, to: 70 }); } },
    tick() { if (ac) tone(1250, now(), 0.045, { type: 'square', vol: 0.05 }); },
    zone() { if (ac) [69, 74, 78, 81].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.5, { vol: 0.17 })); },
    record() { if (ac) [74, 78, 81, 86, 81, 86].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.24, { type: 'square', vol: 0.08 })); },
    over() { if (ac) [66, 62, 59, 54].forEach((n, i) => tone(midi(n), now() + 0.25 + i * 0.17, 0.5, { vol: 0.24 })); },
  };
}
