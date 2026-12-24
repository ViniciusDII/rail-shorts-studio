# Generates frame-accurate EN narration (single consistent voice: en-US-AndrewNeural)
# mapped into the exact visual windows of work/segments.json (33.17s, silence_gap 22.853..23.753s).
import asyncio
import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
import edge_tts

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
WORK.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
SR = 48000
VOICE = "en-US-AndrewNeural"

LINES = [
    ("s01", "Bro, this crazy bear sold EVERYTHING he owned... even his own clothes!", "+12%", "+2Hz"),
    ("s02", "His house, his car, his watch... and rented a tuxedo just to fly to Las Vegas.", "+12%", "+2Hz"),
    ("s03", "All to bet it on ONE single spin of roulette!", "+14%", "+3Hz"),
    ("s04", "He pushed one hundred thirty-five thousand dollars... all on red!", "+12%", "+2Hz"),
    ("s05", "The whole casino froze. Nobody could believe what they were seeing.", "+12%", "+2Hz"),
    ("s06", "The little ball spun... and spun... and everyone held their breath...", "+6%", "+1Hz"),
    ("s07", "SEVEN RED! The madman doubled it all and walked away with two hundred seventy grand!", "+15%", "+4Hz"),
    ("s08", "Brave or totally insane? Tell me, would you have the guts?", "+12%", "+2Hz"),
]


async def synth_all():
    for lid, text, rate, pitch in LINES:
        mp3 = WORK / f"en_{lid}.mp3"
        ok = False
        last_err = None
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text=text, voice=VOICE, rate=rate, pitch=pitch).save(str(mp3))
                if mp3.exists() and mp3.stat().st_size > 1024:
                    print(f"Synthesized {lid} ({VOICE}): {text}")
                    ok = True
                    break
                raise RuntimeError("Empty MP3 output")
            except Exception as e:
                last_err = e
                print(f"Retry {attempt + 1}/5 {lid}: {type(e).__name__}: {e}", flush=True)
                await asyncio.sleep(1.5)
        if not ok:
            print(f"FATAL: Failed to synthesize {lid} with {VOICE}: {last_err}", file=sys.stderr)
            sys.exit(2)


def load_mono_48k(wav_path: Path) -> np.ndarray:
    sr, data = wavfile.read(str(wav_path))
    s = data.astype(np.float32) / 32768.0 if data.dtype == np.int16 else data.astype(np.float32)
    if s.ndim > 1:
        s = s.mean(axis=1)
    return s


def trim_to_wav(mp3: Path, wav: Path):
    subprocess.run([
        FFMPEG, "-y", "-i", str(mp3),
        "-af", "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse",
        "-ar", str(SR), "-ac", "1", str(wav),
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    ref = json.loads((WORK / "segments.json").read_text(encoding="utf-8"))
    total_sec = float(ref["duration"])
    sil0, sil1 = float(ref["silence_gap"][0]), float(ref["silence_gap"][1])
    ref_segs = {s["id"]: s for s in ref["segments"]}

    asyncio.run(synth_all())

    master = np.zeros(int(round(total_sec * SR)), dtype=np.float32)
    manifest = []
    over_budget = []

    for idx, (lid, text, _, _) in enumerate(LINES):
        mp3 = WORK / f"en_{lid}.mp3"
        wav_raw = WORK / f"en_{lid}_raw.wav"
        wav_fit = WORK / f"en_{lid}.wav"
        trim_to_wav(mp3, wav_raw)

        s_raw = load_mono_48k(wav_raw)
        raw_dur = len(s_raw) / SR

        slot_start = float(ref_segs[lid]["start"])
        if lid == "s06":
            slot_max_end = sil0 - 0.04
        elif lid == "s08":
            slot_max_end = total_sec - 0.20
        else:
            nxt_id = LINES[idx + 1][0]
            slot_max_end = float(ref_segs[nxt_id]["start"]) - 0.14
        budget = slot_max_end - slot_start

        if raw_dur > budget:
            needed = raw_dur / budget
            if needed > 1.28:
                over_budget.append((lid, raw_dur, budget, needed))
            tempo = min(1.28, needed)
            print(f"  {lid}: raw={raw_dur:.3f}s > budget={budget:.3f}s -> applying atempo={tempo:.3f}x")
            subprocess.run([
                FFMPEG, "-y", "-i", str(wav_raw),
                "-af", f"atempo={tempo:.4f}",
                "-ar", str(SR), "-ac", "1", str(wav_fit),
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            s = load_mono_48k(wav_fit)
        else:
            s = s_raw
            wavfile.write(str(wav_fit), SR, (np.clip(s, -0.98, 0.98) * 32767).astype(np.int16))

        s *= 0.88 / (float(np.max(np.abs(s))) + 1e-9)
        fn = min(int(0.012 * SR), len(s) // 6)
        if fn > 0:
            s[:fn] *= np.linspace(0, 1, fn, dtype=np.float32)
            s[-fn:] *= np.linspace(1, 0, fn, dtype=np.float32)

        dur = len(s) / SR
        i0 = int(round(slot_start * SR))
        i1 = min(len(master), i0 + len(s))
        master[i0:i1] += s[: i1 - i0]

        manifest.append({
            "id": lid,
            "text": text,
            "start": round(slot_start, 3),
            "end": round(slot_start + dur, 3),
            "raw_dur": round(raw_dur, 3),
            "budget": round(budget, 3),
            "tempo": round(min(1.28, raw_dur / budget), 3) if raw_dur > budget else 1.0,
        })
        print(f"  {lid}: {slot_start:5.2f}s - {slot_start + dur:5.2f}s (budget {budget:.2f}s, raw {raw_dur:.2f}s) | {text}")

    wavfile.write(str(WORK / "voice_en_full.wav"), SR, (np.clip(master, -0.95, 0.95) * 32767).astype(np.int16))
    (WORK / "segments_en.json").write_text(json.dumps({
        "voice": VOICE,
        "duration": total_sec,
        "silence_gap": [sil0, sil1],
        "segments": manifest,
    }, indent=2, ensure_ascii=False), encoding="utf-8")

    if over_budget:
        print("\nWARNING: Lines exceeding 1.28x tempo limit:", file=sys.stderr)
        for lid, rd, bg, nd in over_budget:
            print(f"  {lid}: raw={rd:.3f}s, budget={bg:.3f}s, needed={nd:.3f}x", file=sys.stderr)
        sys.exit(3)

    print(f"\nAssembled voice_en_full.wav ({len(master)/SR:.3f}s) | SILENCE DROP: {sil0:.3f}s -> {sil1:.3f}s")


if __name__ == "__main__":
    main()
