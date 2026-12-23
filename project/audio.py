# Procedural soundtrack + SFX generator using numpy/scipy (100% free, no external samples).
# Matches the Stickman Animation Master Prompt & Style Bible rules:
# - Music STOPS cleanly at the twist line (frame 306 = 10.20s), followed by a low tension drone.
# - SFX aligned to exact frame events (camera whooshes, rail chug, boss steam rage, derail shriek + boom, win chime).
import json
import wave
from pathlib import Path
import numpy as np
from scipy import signal

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
SR = 48000
DUR = 15.0
N = int(SR * DUR)

def write_wav(path: Path, x: np.ndarray):
    x = np.clip(x, -0.99, 0.99)
    q = (x * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(q.tobytes())

def env_ad(n, att=0.008, dec=0.12):
    t = np.arange(n) / SR
    a = np.minimum(1.0, t / max(att, 1e-4))
    d = np.exp(-t / max(dec, 1e-4))
    return a * d

def lp(x, fc, order=2):
    sos = signal.butter(order, min(fc, SR * 0.45), btype="lowpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)

def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, min(hi, SR * 0.45)], btype="bandpass", fs=SR, output="sos")
    return signal.sosfilt(sos, x)

def place(buf, seg, t0, gain=1.0):
    i = int(round(t0 * SR))
    a, b = max(0, i), min(len(buf), i + len(seg))
    if b > a:
        buf[a:b] += gain * seg[a - i: b - i]

def build_music(rng):
    buf = np.zeros(N, dtype=np.float64)
    bpm = 132.0
    beat = 60.0 / bpm
    twist_t = 306 / 30.0 # 10.20s -> music STOPS here!

    # Playful western/railroad adventure bass & plucked banjo-like rhythm
    scale_bass = [110.0, 130.81, 146.83, 164.81] # A2 C3 D3 E3
    melody = [440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 392.0, 440.0]

    step = 0
    t = 0.0
    while t < twist_t - 0.08:
        # Bass pluck on every beat
        f_b = scale_bass[(step // 4) % len(scale_bass)] * (1.5 if step % 2 == 1 else 1.0)
        ln = int(SR * 0.24)
        tt = np.arange(ln) / SR
        bass = (np.sin(2 * np.pi * f_b * tt) + 0.35 * np.sin(4 * np.pi * f_b * tt)) * env_ad(ln, 0.006, 0.14)
        place(buf, bass, t, 0.28)

        # Light snare brush / train-tick offbeat
        if step % 2 == 1:
            ln_n = int(SR * 0.06)
            nz = bp(rng.standard_normal(ln_n), 1800, 6500) * env_ad(ln_n, 0.002, 0.025)
            place(buf, nz, t, 0.14)

        # Bouncy melody on eighth notes
        for sub in range(2):
            ts = t + sub * beat * 0.5
            if ts >= twist_t - 0.05:
                break
            f_m = melody[(step * 2 + sub) % len(melody)]
            ln_m = int(SR * 0.16)
            tm = np.arange(ln_m) / SR
            plk = (np.sin(2 * np.pi * f_m * tm) + 0.28 * np.sin(4 * np.pi * f_m * tm) + 0.1 * np.sin(6 * np.pi * f_m * tm))
            plk *= env_ad(ln_m, 0.004, 0.08)
            place(buf, plk, ts, 0.11 if sub == 0 else 0.08)

        step += 1
        t += beat

    # Clean hard cut fade over 40ms at twist_t
    cut_i = int(twist_t * SR)
    fade_n = int(0.04 * SR)
    buf[cut_i - fade_n:cut_i] *= np.linspace(1.0, 0.0, fade_n)
    buf[cut_i:] = 0.0

    # Low suspense drone from twist_t (10.20s) to ~12.8s, then warm victory resolve chord
    dn = int(2.6 * SR)
    td = np.arange(dn) / SR
    drone = (np.sin(2 * np.pi * 55.0 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td))
    drone *= np.minimum(1.0, td / 0.12) * np.exp(-td / 3.2)
    place(buf, lp(drone, 240), twist_t, 0.34)

    # Victory bright triad on Shot 6 (frame 384 = 12.80s)
    vn = int(2.2 * SR)
    tv = np.arange(vn) / SR
    chord = (
        np.sin(2 * np.pi * 440.0 * tv) +
        np.sin(2 * np.pi * 554.37 * tv) +
        np.sin(2 * np.pi * 659.25 * tv)
    ) / 3.0 * np.minimum(1.0, tv / 0.04) * np.exp(-tv / 1.1)
    place(buf, chord, 384 / 30.0, 0.22)

    return lp(buf, 7500)

def whoosh(rng, dur=0.28):
    n = int(SR * dur)
    nz = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    env = np.sin(np.pi * t) ** 1.4
    return bp(nz, 300, 2600) * env

def steam_puff(rng, dur=0.45):
    n = int(SR * dur)
    nz = bp(rng.standard_normal(n), 1400, 5800)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / 0.03) * np.exp(-t / 0.16)
    return nz * env

def train_chug_bed(rng, t_start, t_end, rate_hz=4.5, gain=0.14):
    buf = np.zeros(N, dtype=np.float64)
    t = t_start
    while t < t_end:
        n = int(SR * 0.11)
        ch = bp(rng.standard_normal(n), 280, 1600) * env_ad(n, 0.01, 0.045)
        place(buf, ch, t, gain)
        t += 1.0 / rate_hz
    return buf

def train_whistle(dur=0.65):
    n = int(SR * dur)
    t = np.arange(n) / SR
    env = np.minimum(1.0, t / 0.06) * np.minimum(1.0, (dur - t) / 0.12)
    sig = (np.sin(2 * np.pi * 587.3 * t) + 0.7 * np.sin(2 * np.pi * 739.99 * t) + 0.5 * np.sin(2 * np.pi * 880.0 * t)) / 2.2
    return sig * env

def metal_shriek(rng, dur=0.55):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 2400 - 900 * (t / dur) + 180 * np.sin(2 * np.pi * 19 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = 0.55 * np.sin(ph) + 0.45 * bp(rng.standard_normal(n), 1800, 6200)
    env = np.minimum(1.0, t / 0.04) * np.exp(-t / 0.25)
    return tone * env

def crash_boom(rng, dur=0.95):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(110 * np.exp(-t * 3.8) + 38) / SR) * np.exp(-t / 0.28)
    nz = lp(rng.standard_normal(n), 950) * np.exp(-t / 0.24)
    return (0.65 * sub + 0.55 * nz) * np.minimum(1.0, t / 0.008)

def chime(dur=0.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1046.5 * t) + 0.5 * np.sin(2 * np.pi * 1567.98 * t)) * env_ad(n, 0.005, 0.25)

def build_sfx(rng):
    buf = np.zeros(N, dtype=np.float64)
    # Camera transition whooshes at each cut
    for f in [78, 145, 226, 305, 383]:
        place(buf, whoosh(rng, 0.24), f / 30.0 - 0.06, 0.22)

    # Subtle rhythmic chug during race shots
    buf += train_chug_bed(rng, 2.7, 4.8, 5.0, 0.14)
    buf += train_chug_bed(rng, 7.6, 10.1, 7.2, 0.16)

    # Train whistle in wide canyon reveal
    place(buf, train_whistle(0.55), 2.85, 0.18)

    # Boss turns purple -> cartoon steam puff + pop!
    place(buf, steam_puff(rng, 0.55), 161 / 30.0, 0.36)
    place(buf, steam_puff(rng, 0.45), 178 / 30.0, 0.24)

    # Twist sting (frame 306)
    place(buf, crash_boom(rng, 0.45), 306 / 30.0, 0.28)

    # Rival flat wheels shriek off rails (frame 354..372) + big derailment boom (frame 362)
    place(buf, metal_shriek(rng, 0.52), 350 / 30.0, 0.34)
    place(buf, crash_boom(rng, 0.95), 362 / 30.0, 0.62)

    # Clean win ding on engineer's smooth curve (frame 392)
    place(buf, chime(0.7), 392 / 30.0, 0.24)
    return buf

def main():
    rng = np.random.default_rng(42)
    music = build_music(rng)
    sfx = build_sfx(rng)
    write_wav(WORK / "music.wav", music)
    write_wav(WORK / "sfx.wav", sfx)
    print(f"Wrote {WORK / 'music.wav'} and {WORK / 'sfx.wav'} ({DUR:.1f}s @ {SR}Hz)")

if __name__ == "__main__":
    main()
