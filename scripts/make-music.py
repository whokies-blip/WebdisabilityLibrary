"""Synthesised piano: J.-S. Bach, Prelude in C major BWV 846 (public-domain score).
Our own rendering, so there are no recording rights: free to use in the demo videos.
Usage: python3 scripts/make-music.py [seconds] -> docs/media/music-bach-prelude.wav
"""
import sys
import wave

import numpy as np

SR = 44100
TEMPO = 68  # quarter notes per minute
SIX = 60 / TEMPO / 4  # one sixteenth note, in seconds

# Five notes per bar: two held lower voices + the three-note arpeggio, played as
# n0 n1 n2 n3 n4 n2 n3 n4, twice per bar.
BARS = """C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|
B3 D4 G4 D5 G5|B3 C4 E4 G4 C5|A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 Bb3 E4 G4 C#5|
F3 A3 D4 A4 D5|F3 Ab3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4|D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|
C3 E3 G3 C4 E4|C3 G3 Bb3 C4 E4|F2 F3 A3 C4 E4|F#2 C3 A3 C4 Eb4|Ab2 F3 B3 C4 D4|G2 F3 G3 B3 D4|
G2 E3 G3 C4 E4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|G2 Eb3 A3 C4 F#4|G2 E3 G3 C4 G4|G2 D3 G3 C4 F4|
G2 D3 G3 B3 F4|C2 C3 G3 Bb3 E4|C2 C3 F3 A3 E4|C2 B2 G3 D4 F4"""

NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    acc = n[1:-1]
    return 12 * (int(n[-1]) + 1) + NAMES[n[0]] + acc.count('#') - acc.count('b')


def freq(m):
    return 440 * 2 ** ((m - 69) / 12)


rng = np.random.default_rng(7)


def piano(f, dur, vel):
    """Additive piano-like tone: slightly inharmonic partials, two detuned strings, faster
    decay for high partials and high notes, hammer noise at the attack."""
    n = int((dur + 0.25) * SR)
    t = np.arange(n) / SR
    t0 = 3.2 * (261.6 / f) ** 0.45
    out = np.zeros(n)
    for k in range(1, 13):
        fk = k * f * np.sqrt(1 + 0.00035 * k * k)
        if fk > SR / 2.2:
            break
        amp = vel * (1 / k ** 1.25) * (1.4 if k == 2 else 1.0) * (0.6 if k == 1 and f > 600 else 1.0)
        tau = t0 / (1 + 0.55 * (k - 1))
        env = amp * (0.65 * np.exp(-t / (0.22 * tau)) + 0.35 * np.exp(-t / tau))
        ph = rng.uniform(0, 2 * np.pi)
        out += env * (np.sin(2 * np.pi * fk * t + ph) + np.sin(2 * np.pi * fk * 1.0006 * t + ph)) * 0.5
    out *= np.minimum(1, t / 0.004)  # attack
    rel = np.clip((t - dur) / 0.18, 0, 1)
    out *= 1 - rel  # damper
    noise = rng.normal(0, 1, int(0.012 * SR)) * np.exp(-np.arange(int(0.012 * SR)) / (0.003 * SR))
    out[: len(noise)] += noise * 0.02 * vel
    return out


def render(seconds):
    bars = [b.split() for b in BARS.replace('\n', '').split('|')]
    total = int((seconds + 4) * SR)
    mix = np.zeros(total)

    def add(start, sig):
        i = int(start * SR)
        if i >= total:
            return
        sig = sig[: total - i]
        mix[i : i + len(sig)] += sig

    t = 0.0
    for b, notes in enumerate(bars + [['C2', 'C3', 'E3', 'G3', 'C4']]):
        final = b == len(bars)
        f = [freq(midi(x)) for x in notes]
        if final:
            for j, x in enumerate(f):
                add(t + j * 0.03, piano(x, 4.0, 0.55))
            t += 4
            break
        for half in range(2):
            h = t + half * 8 * SIX
            vel = 0.55 + 0.1 * rng.random()
            add(h, piano(f[0], 8 * SIX, vel * 1.1))
            add(h + SIX, piano(f[1], 7 * SIX, vel * 0.8))
            for i, idx in enumerate([2, 3, 4, 2, 3, 4]):
                accent = 1.0 if i in (0, 3) else 0.88
                add(h + (2 + i) * SIX, piano(f[idx], 2.2 * SIX, vel * 0.75 * accent))
        t += 16 * SIX
        if t > seconds + 1:
            break

    # Hall reverb: convolution with a decaying, low-passed noise tail.
    ir_len = int(2.2 * SR)
    ir = rng.normal(0, 1, ir_len) * np.exp(-np.arange(ir_len) / (0.45 * SR))
    ir = np.convolve(ir, np.ones(12) / 12, mode='same')
    ir /= np.sqrt((ir ** 2).sum())
    size = 1 << int(np.ceil(np.log2(len(mix) + ir_len)))
    wet = np.fft.irfft(np.fft.rfft(mix, size) * np.fft.rfft(ir, size), size)[: len(mix)]
    out = mix + 0.35 * wet
    out = out[: int(seconds * SR)]
    fade = int(3.5 * SR)
    out[-fade:] *= np.linspace(1, 0, fade) ** 1.5
    out[: int(0.02 * SR)] *= np.linspace(0, 1, int(0.02 * SR))
    out /= np.abs(out).max() / 0.7
    return out


if __name__ == '__main__':
    secs = float(sys.argv[1]) if len(sys.argv) > 1 else 90
    data = render(secs)
    path = 'docs/media/music-bach-prelude.wav'
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((data * 32767).astype('<i2').tobytes())
    print(path, f'{secs:.0f} s')
