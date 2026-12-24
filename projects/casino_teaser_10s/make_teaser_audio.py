# Generates a punchy 10.000s English teaser narration (en-US-AndrewNeural) + word alignment
# + procedural cinema Las Vegas music/SFX mix (ducked, -14 LUFS) for casino_teaser_10s!
import asyncio
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
import edge_tts
from faster_whisper import WhisperModel

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
WORK.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
SR = 48000
DUR = 10.00
VOICE = "en-US-AndrewNeural"

LINES = [
    ("t01", 0.12, 2.28, "He bet one hundred thirty-five grand... on ONE spin!", "+15%", "+2Hz"),
    ("t02", 2.45, 4.30, "House, car, clothes — sold it ALL for Vegas!", "+16%", "+3Hz"),
    ("t03", 4.50, 6.20, "The whole casino froze!", "+14%", "+2Hz"),
    ("t04", 6.45, 7.88, "One ball... SEVEN RED!", "+12%", "+4Hz"),
    ("t05", 8.05, 9.85, "Doubled EVERYTHING in ten seconds!", "+16%", "+4Hz"),
]


async def synth_all():
    for lid, _, _, text, rate, pitch in LINES:
        mp3 = WORK / f"{lid}.mp3"
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text=text, voice=VOICE, rate=rate, pitch=pitch).save(str(mp3))
                if mp3.exists() and mp3.stat().st_size > 1000:
                    print(f"Synthesized {lid}: {text}")
                    break
            except Exception as e:
                print(f"Retry {attempt+1} {lid}: {e}")
                await asyncio.sleep(1.2)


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


def fmt_ass(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def main():
    asyncio.run(synth_all())
    N = int(round(DUR * SR))
    voice = np.zeros(N, dtype=np.float32)
    manifest = []

    for lid, t0, tmax, text, _, _ in LINES:
        mp3 = WORK / f"{lid}.mp3"
        wraw = WORK / f"{lid}_raw.wav"
        wfit = WORK / f"{lid}.wav"
        subprocess.run([
            FFMPEG, "-y", "-i", str(mp3),
            "-af", "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.015,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03,areverse",
            "-ar", str(SR), "-ac", "1", str(wraw),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        _, d = wavfile.read(str(wraw))
        s = d.astype(np.float32) / 32768.0
        raw_dur = len(s) / SR
        budget = tmax - t0
        if raw_dur > budget:
            tempo = min(1.38, raw_dur / budget)
            subprocess.run([
                FFMPEG, "-y", "-i", str(wraw), "-af", f"atempo={tempo:.4f}",
                "-ar", str(SR), "-ac", "1", str(wfit),
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            _, d = wavfile.read(str(wfit))
            s = d.astype(np.float32) / 32768.0
        s *= 0.88 / (float(np.max(np.abs(s))) + 1e-9)
        dur = len(s) / SR
        add_at(voice, t0, s, 1.0)
        manifest.append({"id": lid, "text": text, "start": round(t0, 3), "end": round(t0 + dur, 3)})
        print(f"  {lid}: {t0:.2f}s -> {t0+dur:.2f}s (raw {raw_dur:.2f}s, budget {budget:.2f}s)")

    wavfile.write(str(WORK / "voice_teaser.wav"), SR, (np.clip(voice, -0.95, 0.95) * 32767).astype(np.int16))
    (WORK / "segments.json").write_text(json.dumps({"duration": DUR, "segments": manifest}, indent=2), encoding="utf-8")

    # Word-by-word alignment -> captions.ass
    model = WhisperModel("base", device="cpu", compute_type="int8")
    all_words = []
    for seg in manifest:
        t0, t1 = seg["start"], seg["end"]
        tokens = [tok for tok in seg["text"].split() if tok not in {"—", "-"}]
        weights = [max(2, len(tok.strip(".,!?"))) for tok in tokens]
        tw = sum(weights)
        cur = t0
        for tok, wt in zip(tokens, weights):
            dw = (t1 - t0) * (wt / tw)
            all_words.append({"word": tok, "start": round(cur, 3), "end": round(cur + dw, 3)})
            cur += dw

    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,68,&H00FFFFFF,&H0000E5FF,&H00121018,&H80000000,-1,0,0,0,100,100,0,0,1,8,4,2,36,36,210,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = [header]
    for i, w in enumerate(all_words):
        txt = w["word"]
        st = w["start"]
        nxt = all_words[i + 1]["start"] if i + 1 < len(all_words) else w["end"] + 0.16
        en = min(nxt, w["end"] + 0.20)
        clean = txt.upper().strip(".,!?")
        if clean in {"SEVEN", "RED"}:
            styled = r"{\c&H003838FF&\3c&H0000E5FF&\fscx136\fscy136\t(0,85,\fscx110\fscy110)}" + txt
        elif clean in {"ONE", "ALL", "VEGAS", "EVERYTHING", "GRAND"}:
            styled = r"{\c&H0048E0FF&\3c&H00121018&\fscx124\fscy124\t(0,80,\fscx106\fscy106)}" + txt
        else:
            styled = r"{\fscx114\fscy114\t(0,65,\fscx100\fscy100)}" + txt
        ev.append(f"Dialogue: 0,{fmt_ass(st)},{fmt_ass(en)},Default,,0,0,0,,{styled}\n")
    (WORK / "captions.ass").write_text("".join(ev), encoding="utf-8")

    # Music + crisp SFX bed with dramatic beat stop at 7.15-7.65s!
    rng = np.random.default_rng(135)
    music = np.zeros(N, dtype=np.float32)
    sfx = np.zeros(N, dtype=np.float32)
    beat = 60.0 / 136.0
    bass = [130.81, 155.56, 174.61, 185.0, 196.0, 185.0, 174.61, 146.83]
    bt, step = 0.0, 0
    while bt < 7.05:
        add_at(music, bt, tone(bass[step % len(bass)], beat * 0.9, decay=5.2), 0.34)
        hn = int(SR * 0.035)
        add_at(music, bt, bp(rng.standard_normal(hn).astype(np.float32), 5500, 11500) * np.exp(-np.linspace(0, 1, hn) * 9), 0.14)
        bt += beat
        step += 1

    # Hard breath drop before "SEVEN RED!"
    c0, c1 = int(7.05 * SR), int(7.85 * SR)
    music[c0 - int(0.03 * SR):c0] *= np.linspace(1.0, 0.0, int(0.03 * SR), dtype=np.float32)
    music[c0:c1] = 0.0
    # Jackpot brass hit
    for off, fq, dr in [(0.0, 523.25, 0.25), (0.10, 659.25, 0.25), (0.20, 783.99, 0.30), (0.34, 1046.5, 1.5)]:
        add_at(music, 7.85 + off, tone(fq, dr, decay=2.9, harmonics=(0.65, 0.35, 0.20)), 0.42)

    # Chip slide at 2.55s
    sn = int(SR * 0.75)
    add_at(sfx, 2.55, bp(rng.standard_normal(sn).astype(np.float32), 600, 2600) * np.sin(np.linspace(0, np.pi, sn, dtype=np.float32)), 0.26)
    for k in range(12):
        tt = np.linspace(0, 0.028, int(SR * 0.028), endpoint=False, dtype=np.float32)
        add_at(sfx, 2.55 + k * 0.055, np.sin(2 * np.pi * rng.uniform(2900, 4400) * tt) * np.exp(-tt * 140), 0.24)
    # Roulette ball clicks 6.35 -> 7.38
    t_rt = 6.35
    while t_rt < 7.38:
        prog = (t_rt - 6.35) / 1.03
        tt = np.linspace(0, 0.020, int(SR * 0.020), endpoint=False, dtype=np.float32)
        add_at(sfx, t_rt, np.sin(2 * np.pi * rng.uniform(3500, 4900) * tt) * np.exp(-tt * 220), 0.25 + 0.18 * prog)
        t_rt += 0.05 + 0.18 * (prog ** 2)
    # Ball drop ceramic click in silence!
    for off, g in [(0.0, 0.70), (0.06, 0.36)]:
        tt = np.linspace(0, 0.036, int(SR * 0.036), endpoint=False, dtype=np.float32)
        add_at(sfx, 7.45 + off, np.sin(2 * np.pi * 4100 * tt) * np.exp(-tt * 150), g)
    # Jackpot bells + cheer + raining chips at 7.85s
    for k in range(6):
        add_at(sfx, 7.85 + k * 0.09, tone(1760 if k % 2 == 0 else 2093, 0.38, decay=4.5), 0.28)
    cn = int(SR * 1.9)
    add_at(sfx, 7.88, bp(rng.standard_normal(cn).astype(np.float32), 450, 2900) * np.minimum(1.0, np.linspace(0, 10, cn, dtype=np.float32)) * np.linspace(1.0, 0.15, cn, dtype=np.float32), 0.30)

    win = int(0.08 * SR)
    abs_v = np.convolve(np.abs(voice), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = np.clip(1.0 - 0.62 * (abs_v / 0.14), 0.32, 1.0)
    mono = np.clip(voice * 0.96 + music * 0.42 * duck + sfx * 0.66, -0.95, 0.95)
    pre = WORK / "mixed_pre.wav"
    out = WORK / "mixed.wav"
    wavfile.write(str(pre), SR, (np.stack([mono, mono], axis=1) * 32767).astype(np.int16))
    subprocess.run([
        FFMPEG, "-y", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.5:LRA=7",
        "-ar", str(SR), "-ac", "2", str(out),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Done! Mixed teaser audio -> {out} ({DUR:.2f}s), {len(all_words)} words.")


if __name__ == "__main__":
    main()
