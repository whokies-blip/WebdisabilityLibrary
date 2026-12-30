// Music and effects of "The Wire", made on the fly (no audio file): plucked strings that get faster, a hum when the ring is about to touch, the crackle of the flame.
export function createSound() {
  let ac = null, out, music, noise, hum, humG, fireG, muted = false, next = 0, step = 0;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12), CHORDS = [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24], PATTERN = [1, 3, 2, 4, 3, 2, 4, 3];
  function start() {
    if (!ac) {
      ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.5; music.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      hum = ac.createOscillator(); hum.type = 'sawtooth'; humG = ac.createGain(); humG.gain.value = 0; const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 900; hum.connect(q).connect(humG).connect(out); hum.start();
      const crack = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), e = crack.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = (Math.random() < 0.006 ? 1 : 0.07) * (Math.random() * 2 - 1); const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = crack; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.6; fireG = ac.createGain(); fireG.gain.value = 0; s.connect(f).connect(fireG).connect(out); s.start();
    }
    out.gain.value = muted ? 0 : 0.6; ac.resume?.();
  }
  function tone(f, t, len, { type = 'triangle', vol = 0.1, to = null, bus = out, soft = 0.006 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.03);
  }
  function hiss(t, len, vol, freq, type = 'highpass', bus = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(bus); s.start(t); s.stop(t + len); }
  const now = () => ac.currentTime, bell = (n, t, vol) => { tone(midi(n), t, 1.1, { type: 'sine', vol }); tone(midi(n) * 2.76, t, 0.5, { type: 'sine', vol: vol * 0.35 }); };
  return {
    start, get muted() { return muted; }, get ready() { return !!ac; }, mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; }, reset() { next = 0; step = 0; },
    /** How close the ring is to the wire (0…1), and the flame to the ring (0 far, 1 on it). */
    danger(off, flame) { if (!ac) return; const t = now(), v = Math.max(0, (off - 0.55) / 0.45); humG.gain.setTargetAtTime(0.13 * v * v, t, 0.03); hum.frequency.setTargetAtTime(70 + 110 * v, t, 0.03); fireG.gain.setTargetAtTime(flame > 0 ? 0.12 + 0.75 * flame : 0, t, 0.08); },
    /** Called on every frame of a run: writes the music a little ahead. */
    play(S) {
      if (!ac || S.over) return; const len = 60 / (92 + Math.min(52, S.n * 5)) / 2; if (next < now() - 0.3) next = now() + 0.05;
      while (next < now() + 0.12) {
        const i = step % 8, ch = CHORDS[Math.floor(step / 8) % 4], n = S.n, t = next; if (i === 0) tone(midi(ch[0] - 12), t, len * 7, { type: 'sine', vol: 0.4, bus: music, soft: 0.02 });
        const p = ch[PATTERN[i]]; tone(midi(p + 12), t, len * 1.5, { type: 'triangle', vol: i % 4 === 0 ? 0.2 : 0.13, bus: music, soft: 0.003 }); tone(midi(p + 24), t, len * 0.6, { type: 'sine', vol: 0.05, bus: music, soft: 0.002 });
        if (n >= 1 && i % 4 === 0) tone(118, t, 0.18, { type: 'sine', vol: 0.55, to: 44, bus: music }); if (n >= 2 && i % 2) hiss(t, 0.04, 0.08, 8000, 'highpass', music); if (n >= 4 && i === 4) hiss(t, 0.15, 0.18, 1600, 'bandpass', music); if (n >= 6 && i % 2 === 0) tone(midi(ch[0] + (i % 4 ? 12 : 0)), t, len * 0.9, { type: 'sawtooth', vol: 0.06, bus: music });
        step++; next += len;
      }
    },
    hold() { if (ac) { tone(480, now(), 0.06, { type: 'square', vol: 0.05, to: 720 }); } },
    /** k: bulbs in a row, each one a note higher. */
    bulb(k) { if (ac) { const n = 69 + SCALE[(k - 1) % 11]; tone(midi(n), now(), 0.35, { vol: 0.2 }); tone(midi(n + 12), now() + 0.03, 0.3, { type: 'sine', vol: 0.12 }); } },
    touch(why) { if (!ac) return; const t = now(); if (why === 'flame') { hiss(t, 0.7, 0.6, 500, 'lowpass'); tone(200, t, 0.5, { type: 'sawtooth', vol: 0.18, to: 45 }); return; } for (let i = 0; i < 5; i++) tone(why === 'spark' ? 190 + 60 * (i % 2) : 118 + 24 * (i % 2), t + i * 0.055, 0.06, { type: 'sawtooth', vol: 0.3 }); hiss(t, 0.28, 0.35, 3200, 'highpass'); },
    wire(clean) { if (!ac) return; const t = now(); bell(81, t, 0.3); bell(88, t + 0.13, 0.24); if (clean) bell(93, t + 0.26, 0.22); },
    flame() { if (ac) hiss(now(), 0.5, 0.4, 900, 'bandpass'); },
    life() { if (ac) [81, 88, 93].forEach((n, i) => tone(midi(n), now() + i * 0.07, 0.24, { type: 'sine', vol: 0.2 })); },
    zone() { if (ac) [69, 72, 76, 81].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.5, { vol: 0.17 })); },
    record() { if (ac) [76, 81, 84, 88, 84, 88].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.24, { type: 'square', vol: 0.08 })); },
    over() { if (ac) { hiss(now(), 1.6, 0.4, 700, 'lowpass'); [64, 60, 57, 52].forEach((n, i) => tone(midi(n), now() + 0.25 + i * 0.17, 0.5, { vol: 0.24 })); } },
  };
}
