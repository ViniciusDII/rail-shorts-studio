# Generates the 5 energetic English voiceover segments with edge-tts (en-US-AndrewNeural),
# fits each into its exact timeline window with an intentional DEAD SILENCE drop at
# 10.35s - 11.15s right before "RED!", and writes work/voice_13s.wav (48kHz mono, 13.000s).
import asyncio
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
import edge_tts

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
WORK.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FFPROBE = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"

VOICE = "en-US-AndrewNeural"
SR = 48000
TOTAL_SEC = 13.0

SEGMENTS = [
    ("seg0", 0.04, 2.94, "This crazy guy sold everything, even his own clothes...", "+12%", "+2Hz"),
    ("seg1", 3.00, 5.92, "to bet it all on one single spin.", "+14%", "+2Hz"),
    ("seg2", 6.00, 8.92, "One hundred thirty-five thousand dollars on red.", "+15%", "+3Hz"),
    ("seg3", 9.00, 10.34, "The ball spun, and spun...", "+10%", "+4Hz"),
    ("seg4", 11.15, 12.92, "RED! The madman doubled everything!", "+16%", "+6Hz"),
]


def get_duration(path: Path) -> float:
    out = subprocess.check_output([
        FFPROBE, "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ], text=True).strip()
    return float(out)


async def synth_all():
    voices = [VOICE, "en-US-GuyNeural", "en-US-ChristopherNeural"]
    for seg_id, _, _, text, rate, pitch in SEGMENTS:
        mp3_path = WORK / f"{seg_id}.mp3"
        last_err = None
        for attempt in range(4):
            v = voices[min(attempt, len(voices) - 1)]
            try:
                comm = edge_tts.Communicate(text=text, voice=v, rate=rate, pitch=pitch)
                await comm.save(str(mp3_path))
                print(f"Synthesized {seg_id} ({v}): {text}")
                last_err = None
                break
            except Exception as e:
                last_err = e
                print(f"Retry {attempt+1} for {seg_id} ({v}): {type(e).__name__}")
                await asyncio.sleep(1.5)
        if last_err is not None:
            raise last_err


def trim_and_fit(mp3_path: Path, wav_path: Path, target_max: float):
    trimmed = WORK / (wav_path.stem + "_trim.wav")
    subprocess.run([
        FFMPEG, "-y", "-i", str(mp3_path),
        "-af", "silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse",
        "-ar", str(SR), "-ac", "1", str(trimmed)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    dur = get_duration(trimmed)
    tempo = 1.0
    if dur > target_max:
        tempo = min(1.38, dur / target_max)
    elif dur < target_max * 0.72 and target_max >= 2.0:
        tempo = max(0.95, dur / (target_max * 0.85))

    subprocess.run([
        FFMPEG, "-y", "-i", str(trimmed),
        "-af", f"atempo={tempo:.5f}",
        "-ar", str(SR), "-ac", "1", str(wav_path)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    final_dur = get_duration(wav_path)
    print(f"  {wav_path.name}: raw={dur:.3f}s target_max={target_max:.3f}s tempo={tempo:.3f} final={final_dur:.3f}s")
    return final_dur


def main():
    asyncio.run(synth_all())
    master = np.zeros(int(SR * TOTAL_SEC), dtype=np.float32)
    manifest = []

    for seg_id, t0, t1, text, _, _ in SEGMENTS:
        mp3_path = WORK / f"{seg_id}.mp3"
        wav_path = WORK / f"{seg_id}.wav"
        trim_and_fit(mp3_path, wav_path, t1 - t0)
        sr_read, data = wavfile.read(str(wav_path))
        assert sr_read == SR
        samples = data.astype(np.float32) / 32768.0 if data.dtype == np.int16 else data.astype(np.float32)
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        peak = float(np.max(np.abs(samples)) + 1e-9)
        samples = samples * (0.88 / peak)
        fade_n = min(int(0.015 * SR), len(samples) // 6)
        if fade_n > 0:
            samples[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
            samples[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)

        idx0 = int(round(t0 * SR))
        idx1 = min(len(master), idx0 + len(samples))
        master[idx0:idx1] += samples[: idx1 - idx0]
        manifest.append({
            "id": seg_id,
            "text": text,
            "start": round(t0, 3),
            "end": round(t0 + (idx1 - idx0) / SR, 3),
            "window_end": round(t1, 3),
        })

    master = np.clip(master, -0.95, 0.95)
    out_wav = WORK / "voice_13s.wav"
    wavfile.write(str(out_wav), SR, (master * 32767.0).astype(np.int16))
    (WORK / "segments.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {out_wav} ({len(master)/SR:.3f}s)")


if __name__ == "__main__":
    main()
