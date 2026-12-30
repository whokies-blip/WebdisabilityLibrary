// Music and effects of the newer games, made on the fly (no audio file). mood: { tempo, chords, scale, lead, bass }.
export function createSound(mood = {}) {
  const { tempo = 96, chords = [[45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]], pattern = [1, 3, 2, 4, 3, 2, 4, 3], lead = 'triangle', beat = 2, vol = 0.45 } = mood;
  let ac = null, film = null, out, music, noise, pull = null, muted = false, next = 0, step = 0, busy = 0; const midi = (n) => 440 * 2 ** ((n - 69) / 12), SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function start() {
    if (!ac) { ac = new AudioContext(); out = ac.createGain(); const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = vol; music.connect(out); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const o = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(); o.type = 'sawtooth'; q.type = 'lowpass'; q.frequency.value = 700; g.gain.value = 0; o.connect(q).connect(g).connect(out); o.start(); pull = { o, g }; }
    out.gain.value = muted ? 0 : 0.6; ac.resume?.();
  }
  function tone(f, t, len, { type = 'triangle', vol: v = 0.1, to = null, bus = out, soft = 0.006 } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.03); }
  function hiss(t, len, v, freq, type = 'highpass', bus = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = type; q.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + len); }
  const now = () => ac.currentTime, ok = () => ac && !muted, few = () => { const t = now(); if (t - busy < 0.018) return false; busy = t; return true; };
  return {
    /** The sounds as a stream, for the film of the game. */
    tap() { if (!ac) return null; if (!film) { film = ac.createMediaStreamDestination(); out.connect(film); } return film.stream; },
    start, tone, hiss, midi, now, ok, get muted() { return muted; }, mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 0.6; }, reset() { next = 0; step = 0; if (pull) pull.g.gain.setTargetAtTime(0, now(), 0.02); },
    /** Every frame of a run: writes the music a little ahead. n: how far in the run, more instruments join in. */
    play(n = 0) {
      if (!ac) return; const len = 60 / (tempo + Math.min(34, n * 3)) / 2; if (next < now() - 0.3) next = now() + 0.05;
      while (next < now() + 0.12) {
        const i = step % 8, ch = chords[Math.floor(step / 8) % chords.length], t = next, p = ch[pattern[i]]; if (i === 0) tone(midi(ch[0] - 12), t, len * 7, { type: 'sine', vol: 0.4, bus: music, soft: 0.02 }); if (p) { tone(midi(p + 12), t, len * 1.5, { type: lead, vol: lead === 'square' ? 0.05 : i % 4 === 0 ? 0.19 : 0.12, bus: music, soft: 0.003 }); }
        if (n >= beat - 1 && i % 4 === 0) tone(118, t, 0.18, { type: 'sine', vol: 0.5, to: 44, bus: music }); if (n >= beat && i % 2) hiss(t, 0.04, 0.07, 8000, 'highpass', music); if (n >= beat + 2 && i === 4) hiss(t, 0.15, 0.16, 1600, 'bandpass', music); if (n >= beat + 4 && i % 2 === 0) tone(midi(ch[0] + (i % 4 ? 12 : 0)), t, len * 0.9, { type: 'sawtooth', vol: 0.05, bus: music });
        step++; next += len;
      }
    },
    /** The rubber band, 0…1. */
    stretch(k) { if (!ac) return; pull.g.gain.setTargetAtTime(k > 0 ? 0.03 + 0.05 * k : 0, now(), 0.03); pull.o.frequency.setTargetAtTime(70 + 150 * k, now(), 0.04); },
    shoot(k = 1) { if (!ok()) return; const t = now(); tone(180 + 160 * k, t, 0.28, { type: 'triangle', vol: 0.35, to: 60 }); hiss(t, 0.35, 0.32 * k, 900, 'bandpass'); },
    /** A knock between two things. kind: wood, stone, glass, metal, soft. force 0…1. */
    knock(kind, force) { if (!ok() || force < 0.04 || !few()) return; const t = now(), f = Math.min(1, force); if (kind === 'glass') { tone(1900 + Math.random() * 900, t, 0.12, { type: 'sine', vol: 0.12 * f }); return; } if (kind === 'metal') { tone(420 + Math.random() * 60, t, 0.5, { type: 'triangle', vol: 0.2 * f }); tone(1130, t, 0.3, { type: 'sine', vol: 0.08 * f }); return; } if (kind === 'soft') { tone(150, t, 0.12, { type: 'sine', vol: 0.3 * f, to: 70 }); return; } const wood = kind === 'wood'; tone((wood ? 260 : 120) * (0.85 + Math.random() * 0.3), t, wood ? 0.09 : 0.16, { type: 'triangle', vol: 0.42 * f, to: wood ? 130 : 48 }); hiss(t, 0.06, 0.2 * f, wood ? 1500 : 500, 'bandpass'); },
    smash(kind) { if (!ok()) return; const t = now(); if (kind === 'glass') { for (let i = 0; i < 6; i++) tone(1500 + Math.random() * 3200, t + i * 0.018, 0.16, { type: 'sine', vol: 0.09 }); hiss(t, 0.3, 0.3, 5200); return; } hiss(t, kind === 'stone' ? 0.4 : 0.22, 0.42, kind === 'stone' ? 420 : 1100, 'bandpass'); tone(kind === 'stone' ? 95 : 190, t, 0.2, { type: 'square', vol: 0.12, to: 40 }); },
    boom() { if (!ok()) return; const t = now(); hiss(t, 1.1, 0.8, 320, 'lowpass'); tone(110, t, 0.7, { type: 'sine', vol: 0.75, to: 28 }); },
    pop(k = 0) { if (ok()) { const t = now(); tone(520 + 80 * k, t, 0.1, { type: 'sine', vol: 0.3, to: 1100 + 120 * k }); hiss(t, 0.08, 0.14, 3000); } },
    /** A star or a good thing, each one a note higher. */
    star(k = 0) { if (ok()) { const n = 74 + SCALE[k % 11]; tone(midi(n), now(), 0.4, { vol: 0.22 }); tone(midi(n + 12), now() + 0.04, 0.35, { type: 'sine', vol: 0.13 }); } },
    miss() { if (ok()) { const t = now(); tone(260, t, 0.35, { type: 'triangle', vol: 0.25, to: 110 }); tone(196, t + 0.14, 0.45, { type: 'triangle', vol: 0.22, to: 82 }); } },
    win(k = 1) { if (ok()) [69, 73, 76, 81, 85, 88].slice(0, 3 + k).forEach((n, i) => { tone(midi(n), now() + i * 0.075, 0.5, { vol: 0.2 }); tone(midi(n + 12), now() + i * 0.075, 0.3, { type: 'sine', vol: 0.08 }); }); },
    tick(k = 0) { if (ok()) tone(700 + 60 * k, now(), 0.05, { type: 'square', vol: 0.05 }); }, snip() { if (ok()) { const t = now(); hiss(t, 0.09, 0.4, 5200); tone(2300, t, 0.07, { type: 'sine', vol: 0.12, to: 900 }); } }, whoosh() { if (ok()) hiss(now(), 0.3, 0.2, 700, 'bandpass'); },
    life() { if (ok()) [81, 88, 93].forEach((n, i) => tone(midi(n), now() + i * 0.07, 0.24, { type: 'sine', vol: 0.2 })); }, zone() { if (ok()) [69, 72, 76, 81].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.5, { vol: 0.17 })); },
    record() { if (ok()) [76, 81, 84, 88, 84, 88].forEach((n, i) => tone(midi(n), now() + i * 0.09, 0.24, { type: 'square', vol: 0.08 })); }, over() { if (ok()) { hiss(now(), 1.2, 0.3, 600, 'lowpass'); [64, 60, 57, 52].forEach((n, i) => tone(midi(n), now() + 0.2 + i * 0.17, 0.5, { vol: 0.24 })); } },
  };
}
