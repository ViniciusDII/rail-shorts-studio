# Generates procedural Las Vegas casino music & synchronized SFX (13.000s @ 48kHz).
# Includes an intentional HARD CUT to silence at 10.35s-11.15s right before "VERMELHO!",
# with only a single crisp ceramic ball drop "clack!" at 10.68s for maximum suspense.
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
WORK.mkdir(parents=True, exist_ok=True)
SR = 48000
DUR = 13.0
N = int(SR * DUR)


def bandpass(x, lo, hi, order=2):
    sos = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype="band", output="sos")
    return sosfilt(sos, x).astype(np.float32)


def lowpass(x, cutoff, order=2):
    sos = butter(order, cutoff / (SR / 2), btype="low", output="sos")
    return sosfilt(sos, x).astype(np.float32)


def add_at(buf, t_sec, clip, gain=1.0):
    i0 = int(round(t_sec * SR))
    if i0 >= len(buf) or i0 < 0:
        return
    i1 = min(len(buf), i0 + len(clip))
    buf[i0:i1] += clip[: i1 - i0] * gain


def synth_note(freq, dur, kind="bass"):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False, dtype=np.float32)
    env = np.exp(-t * (6.0 if kind == "bass" else 9.0)) * np.minimum(1.0, t / 0.008)
    if kind == "bass":
        sig = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
        return (sig * env * 0.55).astype(np.float32)
    elif kind == "brass":
        sig = (
            0.5 * np.sin(2 * np.pi * freq * t)
            + 0.3 * np.sin(2 * np.pi * freq * 2 * t)
            + 0.2 * np.sin(2 * np.pi * freq * 3 * t)
            + 0.1 * np.sin(2 * np.pi * freq * 4 * t)
        )
        env2 = np.exp(-t * 3.8) * np.minimum(1.0, t / 0.015)
        return (sig * env2 * 0.45).astype(np.float32)
    elif kind == "bell":
        sig = (
            np.sin(2 * np.pi * freq * t)
            + 0.45 * np.sin(2 * np.pi * freq * 2.02 * t)
            + 0.25 * np.sin(2 * np.pi * freq * 3.01 * t)
        )
        env2 = np.exp(-t * 5.2) * np.minimum(1.0, t / 0.004)
        return (sig * env2 * 0.5).astype(np.float32)
    else:
        sig = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 3 * t)
        return (sig * env * 0.4).astype(np.float32)


def synth_music(rng):
    music = np.zeros(N, dtype=np.float32)
    # Upbeat swing/casino walking bassline (BPM 132) from 0.0s to 10.35s
    beat = 60.0 / 132.0
    # C minor / jazz blues turnaround progression
    bass_freqs = [130.81, 155.56, 174.61, 185.00, 196.00, 185.00, 174.61, 146.83]
    chord_roots = [261.63, 311.13, 349.23, 392.00]
    t = 0.0
    step = 0
    while t < 10.20:
        bf = bass_freqs[step % len(bass_freqs)]
        add_at(music, t, synth_note(bf, beat * 0.9, "bass"), 0.36)
        # Swing hi-hat brush on beat and off-beat triplet
        hat_n = int(SR * 0.045)
        hat = bandpass(rng.standard_normal(hat_n).astype(np.float32), 5500, 11500) * np.exp(-np.linspace(0, 1, hat_n) * 9)
        add_at(music, t, hat, 0.14)
        if step % 2 == 1:
            add_at(music, t + beat * 0.66, hat, 0.09)
        # Jazzy piano/organ stabs every 2 beats
        if step % 2 == 0:
            cr = chord_roots[(step // 2) % len(chord_roots)]
            for ratio in [1.0, 1.189, 1.498]:
                add_at(music, t, synth_note(cr * ratio, beat * 0.42, "keys"), 0.08)
        t += beat
        step += 1

    # Rising suspense snare roll from 8.4s -> 10.28s
    rt = 8.4
    while rt < 10.28:
        prog = (rt - 8.4) / 1.88
        sn_n = int(SR * 0.05)
        sn = bandpass(rng.standard_normal(sn_n).astype(np.float32), 900, 4800) * np.exp(-np.linspace(0, 1, sn_n) * 12)
        add_at(music, rt, sn, 0.08 + 0.18 * prog)
        rt += 0.075 - 0.03 * prog

    # HARD CUT TO SILENCE at 10.35s .. 11.15s (zero bleed!)
    cut0 = int(10.33 * SR)
    cut1 = int(11.15 * SR)
    fade_len = int(0.03 * SR)
    music[cut0 - fade_len : cut0] *= np.linspace(1.0, 0.0, fade_len, dtype=np.float32)
    music[cut0:cut1] = 0.0

    # Victorious brass jackpot fanfare (11.15s .. 13.00s)!
    fanfare = [
        (11.15, 523.25, 0.18),  # C5
        (11.27, 659.25, 0.18),  # E5
        (11.39, 783.99, 0.22),  # G5
        (11.55, 1046.50, 1.35), # C6 ring!
    ]
    for ts, fq, dr in fanfare:
        add_at(music, ts, synth_note(fq, dr, "brass"), 0.42)
        add_at(music, ts, synth_note(fq * 0.5, dr, "brass"), 0.22)
    # Shimmer chord sustain
    for fq in [523.25, 659.25, 783.99, 1046.50]:
        add_at(music, 11.55, synth_note(fq, 1.35, "bell"), 0.18)

    # Gentle tail fade last 0.12s
    tail = int(0.12 * SR)
    music[-tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)
    return music


def synth_sfx(rng):
    sfx = np.zeros(N, dtype=np.float32)

    # 1. Briefcase hug thump (0.18s)
    thump_t = np.linspace(0, 0.18, int(SR * 0.18), endpoint=False, dtype=np.float32)
    thump = np.sin(2 * np.pi * (110 - 65 * thump_t / 0.18) * thump_t) * np.exp(-thump_t * 22)
    add_at(sfx, 0.18, thump, 0.42)

    # 2. Mountain of casino chips sliding across felt (3.15s - 4.10s)
    slide_n = int(SR * 0.85)
    slide = bandpass(rng.standard_normal(slide_n).astype(np.float32), 600, 2600)
    slide *= np.sin(np.linspace(0, np.pi, slide_n, dtype=np.float32))
    add_at(sfx, 3.15, slide, 0.26)
    for k in range(16):
        ct = 3.18 + k * 0.052 + rng.uniform(-0.01, 0.01)
        cl_t = np.linspace(0, 0.032, int(SR * 0.032), endpoint=False, dtype=np.float32)
        f0 = rng.uniform(2900, 4400)
        clack = (np.sin(2 * np.pi * f0 * cl_t) + 0.5 * np.sin(2 * np.pi * f0 * 1.48 * cl_t)) * np.exp(-cl_t * 140)
        add_at(sfx, ct, clack, rng.uniform(0.18, 0.34))

    # 3. Comic eye-pop shock hit (4.08s = frame 122)
    pop_t = np.linspace(0, 0.22, int(SR * 0.22), endpoint=False, dtype=np.float32)
    pop_f = 220 + 680 * np.exp(-pop_t * 18)
    pop = np.sin(2 * np.pi * np.cumsum(pop_f) / SR) * np.exp(-pop_t * 14)
    add_at(sfx, 4.08, pop, 0.36)

    # 4. Roulette wheel whirring + ivory ball clacking (6.00s - 10.30s)
    whir_n = int(SR * 4.30)
    whir = lowpass(rng.standard_normal(whir_n).astype(np.float32), 420)
    whir_env = np.sin(np.linspace(0, np.pi, whir_n, dtype=np.float32)) * 0.22
    add_at(sfx, 6.00, whir * whir_env, 0.45)

    bt = 6.05
    while bt < 10.28:
        prog = (bt - 6.05) / 4.23
        # Interval slows down exponentially as the ball loses momentum!
        dt = 0.055 + 0.24 * (prog ** 2.2)
        tick_n = int(SR * 0.022)
        tt = np.linspace(0, 0.022, tick_n, endpoint=False, dtype=np.float32)
        f_ball = rng.uniform(3400, 4900)
        tick = (
            np.sin(2 * np.pi * f_ball * tt) * 0.65
            + bandpass(rng.standard_normal(tick_n).astype(np.float32), 2000, 6500) * 0.35
        ) * np.exp(-tt * 220)
        add_at(sfx, bt, tick, 0.20 + 0.20 * prog)
        bt += dt

    # 5. ONE crisp decisive ceramic "CLACK!" as ball locks into #7 RED (10.68s inside silence!)
    for offset, gain in [(0.0, 0.62), (0.065, 0.34), (0.115, 0.16)]:
        c_t = np.linspace(0, 0.045, int(SR * 0.045), endpoint=False, dtype=np.float32)
        cl = (
            np.sin(2 * np.pi * 3800 * c_t) * 0.55
            + np.sin(2 * np.pi * 5900 * c_t) * 0.35
            + bandpass(rng.standard_normal(len(c_t)).astype(np.float32), 1800, 7500) * 0.3
        ) * np.exp(-c_t * 150)
        add_at(sfx, 10.68 + offset, cl, gain)

    # 6. Climax jackpot bells + raining poker chips + crowd cheer (11.15s - 13.00s)
    for k in range(6):
        add_at(sfx, 11.15 + k * 0.09, synth_note(1760 if k % 2 == 0 else 2093, 0.38, "bell"), 0.28)
    for k in range(42):
        ct = 11.16 + rng.uniform(0.0, 1.65)
        cl_t = np.linspace(0, 0.036, int(SR * 0.036), endpoint=False, dtype=np.float32)
        f0 = rng.uniform(2500, 4800)
        clack = np.sin(2 * np.pi * f0 * cl_t) * np.exp(-cl_t * 125)
        add_at(sfx, ct, clack, rng.uniform(0.10, 0.24))
    # Stylized cheering crowd roar (warm filtered noise swell)
    cheer_n = int(SR * 1.80)
    cheer_raw = rng.standard_normal(cheer_n).astype(np.float32)
    cheer = bandpass(cheer_raw, 450, 2900)
    c_env = np.minimum(1.0, np.linspace(0, 12, cheer_n, dtype=np.float32)) * np.linspace(1.0, 0.15, cheer_n, dtype=np.float32)
    add_at(sfx, 11.16, cheer * c_env, 0.34)

    return sfx


def main():
    rng = np.random.default_rng(42)
    music = synth_music(rng)
    sfx = synth_sfx(rng)
    wavfile.write(str(WORK / "music.wav"), SR, (np.clip(music, -0.95, 0.95) * 32767.0).astype(np.int16))
    wavfile.write(str(WORK / "sfx.wav"), SR, (np.clip(sfx, -0.95, 0.95) * 32767.0).astype(np.int16))
    print(f"Wrote music.wav and sfx.wav ({DUR}s @ {SR}Hz)")


if __name__ == "__main__":
    main()
