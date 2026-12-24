# Mixes EN voice with the exact same procedural Las Vegas jazz/SFX bed and silence drop
# timings as the PT-BR version (driven by work/segments.json), then exports:
#   - work/mixed_en.wav (48kHz stereo, -14 LUFS, exact 33.17s)
#   - out/dub_pt_br.mp3 (48kHz stereo, 192k, exact 33.17s from work/mixed.wav)
#   - out/dub_pt_br.wav (48kHz stereo, exact 33.17s from work/mixed.wav)
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
OUT = BASE / "out"
OUT.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
SR = 48000


def bp(x, lo, hi):
    sos = butter(2, [lo / (SR / 2), hi / (SR / 2)], btype="band", output="sos")
    return sosfilt(sos, x).astype(np.float32)


def add_at(buf, t_sec, clip, gain=1.0):
    i0 = int(round(t_sec * SR))
    if i0 < 0 or i0 >= len(buf):
        return
    i1 = min(len(buf), i0 + len(clip))
    buf[i0:i1] += clip[: i1 - i0] * gain


def tone(freq, dur, decay=5.0, harmonics=(1.0, 0.35, 0.15)):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False, dtype=np.float32)
    sig = np.zeros_like(t)
    for idx, amp in enumerate(harmonics, 1):
        sig += amp * np.sin(2 * np.pi * freq * idx * t)
    return (sig * np.exp(-t * decay) * np.minimum(1.0, t / 0.008)).astype(np.float32)


def main():
    meta = json.loads((WORK / "segments.json").read_text(encoding="utf-8"))
    dur = float(meta["duration"])
    segs = {s["id"]: s for s in meta["segments"]}
    sil0, sil1 = float(meta["silence_gap"][0]), float(meta["silence_gap"][1])

    N = int(round(dur * SR))
    rng = np.random.default_rng(777)
    music = np.zeros(N, dtype=np.float32)
    sfx = np.zeros(N, dtype=np.float32)

    # 1. Identical upbeat swing/casino walking bassline until silence drop
    beat = 60.0 / 132.0
    bass = [130.81, 155.56, 174.61, 185.0, 196.0, 185.0, 174.61, 146.83]
    bt, step = 0.0, 0
    while bt < sil0 - 0.12:
        add_at(music, bt, tone(bass[step % len(bass)], beat * 0.9, decay=5.5), 0.32)
        hn = int(SR * 0.04)
        hat = bp(rng.standard_normal(hn).astype(np.float32), 5500, 11500) * np.exp(-np.linspace(0, 1, hn) * 9)
        add_at(music, bt, hat, 0.12)
        bt += beat
        step += 1

    # Hard cut to ABSOLUTE SILENCE at sil0..sil1!
    c0, c1 = int(sil0 * SR), int(sil1 * SR)
    fade = min(int(0.03 * SR), c0)
    music[c0 - fade : c0] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    music[c0:c1] = 0.0

    # Victorious brass jackpot fanfare from sil1 onwards!
    for off, fq, dr in [(0.0, 523.25, 0.2), (0.12, 659.25, 0.2), (0.24, 783.99, 0.25), (0.40, 1046.5, 1.8)]:
        add_at(music, sil1 + off, tone(fq, dr, decay=3.2, harmonics=(0.6, 0.3, 0.2)), 0.38)
    bt = sil1 + 1.2
    while bt < dur - 0.4:
        add_at(music, bt, tone(261.63 if step % 2 == 0 else 329.63, beat * 0.85, decay=5.0), 0.22)
        bt += beat
        step += 1

    # 2. Identical story-synced SFX!
    t_b = segs["s02"]["start"] + 0.18
    th_t = np.linspace(0, 0.18, int(SR * 0.18), endpoint=False, dtype=np.float32)
    add_at(sfx, t_b, np.sin(2 * np.pi * (110 - 60 * th_t / 0.18) * th_t) * np.exp(-th_t * 20), 0.42)

    t_slide = segs["s04"]["start"] + 0.25
    sn = int(SR * 0.9)
    add_at(sfx, t_slide, bp(rng.standard_normal(sn).astype(np.float32), 600, 2600) * np.sin(np.linspace(0, np.pi, sn, dtype=np.float32)), 0.26)
    for k in range(16):
        ct = t_slide + k * 0.055
        tt = np.linspace(0, 0.03, int(SR * 0.03), endpoint=False, dtype=np.float32)
        add_at(sfx, ct, np.sin(2 * np.pi * rng.uniform(2900, 4400) * tt) * np.exp(-tt * 140), 0.24)

    t_pop = segs["s05"]["start"]
    pt = np.linspace(0, 0.22, int(SR * 0.22), endpoint=False, dtype=np.float32)
    add_at(sfx, t_pop, np.sin(2 * np.pi * np.cumsum(220 + 680 * np.exp(-pt * 18)) / SR) * np.exp(-pt * 14), 0.36)

    t_rt = segs["s06"]["start"]
    while t_rt < sil0 - 0.05:
        prog = (t_rt - segs["s06"]["start"]) / max(0.5, sil0 - segs["s06"]["start"])
        dt = 0.055 + 0.24 * (prog ** 2.1)
        tt = np.linspace(0, 0.022, int(SR * 0.022), endpoint=False, dtype=np.float32)
        add_at(sfx, t_rt, np.sin(2 * np.pi * rng.uniform(3500, 4900) * tt) * np.exp(-tt * 220), 0.22 + 0.18 * prog)
        t_rt += dt

    # ONE decisive ceramic ball drop click INSIDE the silence gap!
    t_click = sil0 + 0.42
    for off, g in [(0.0, 0.65), (0.065, 0.35), (0.12, 0.16)]:
        tt = np.linspace(0, 0.04, int(SR * 0.04), endpoint=False, dtype=np.float32)
        add_at(sfx, t_click + off, np.sin(2 * np.pi * 4100 * tt) * np.exp(-tt * 150), g)

    for k in range(7):
        add_at(sfx, sil1 + k * 0.09, tone(1760 if k % 2 == 0 else 2093, 0.4, decay=4.5), 0.28)
    for k in range(44):
        ct = sil1 + rng.uniform(0.0, 2.2)
        tt = np.linspace(0, 0.035, int(SR * 0.035), endpoint=False, dtype=np.float32)
        add_at(sfx, ct, np.sin(2 * np.pi * rng.uniform(2600, 4800) * tt) * np.exp(-tt * 130), rng.uniform(0.10, 0.22))
    cn = int(SR * 2.2)
    cheer = bp(rng.standard_normal(cn).astype(np.float32), 450, 2900) * np.minimum(1.0, np.linspace(0, 10, cn, dtype=np.float32)) * np.linspace(1.0, 0.12, cn, dtype=np.float32)
    add_at(sfx, sil1 + 0.02, cheer, 0.30)

    # Mix EN voice & loudnorm -14 LUFS
    sr, v = wavfile.read(str(WORK / "voice_en_full.wav"))
    voice = v.astype(np.float32) / 32768.0
    n = min(len(voice), N)
    voice, music, sfx = voice[:n], music[:n], sfx[:n]
    win = int(0.08 * SR)
    abs_v = np.convolve(np.abs(voice), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = np.clip(1.0 - 0.62 * (abs_v / 0.14), 0.32, 1.0)
    mono = np.clip(voice * 0.96 + music * 0.42 * duck + sfx * 0.68, -0.95, 0.95)
    pre = WORK / "mixed_en_pre.wav"
    out_en = WORK / "mixed_en.wav"
    wavfile.write(str(pre), SR, (np.stack([mono, mono], axis=1) * 32767).astype(np.int16))
    subprocess.run([
        FFMPEG, "-y", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.5:LRA=7",
        "-ar", str(SR), "-ac", "2", str(out_en),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Mixed & normalized EN -> {out_en} ({n/SR:.3f}s)")

    # Export synced PT-BR dubbing track for YouTube Studio Multi-Language Audio
    pt_in = WORK / "mixed.wav"
    pt_mp3 = OUT / "dub_pt_br.mp3"
    pt_wav = OUT / "dub_pt_br.wav"
    subprocess.run([
        FFMPEG, "-y", "-i", str(pt_in),
        "-c:a", "libmp3lame", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
        str(pt_mp3),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    subprocess.run([
        FFMPEG, "-y", "-i", str(pt_in),
        "-c:a", "pcm_s16le", "-ar", str(SR), "-ac", "2",
        str(pt_wav),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Exported PT-BR dubbing tracks -> {pt_mp3} & {pt_wav}")


if __name__ == "__main__":
    main()
