import json
import subprocess
import sys
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

BASE = Path(__file__).resolve().parent
RAW_VOICE = BASE / "voice.mp3"
VOICE_15 = BASE / "work" / "voice_15s.wav"
WORK = BASE / "work"
WORK.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FFPROBE = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"
FPS = 30
TARGET_SEC = 15.0

def get_duration(path: Path) -> float:
    out = subprocess.check_output([
        FFPROBE, "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ], text=True).strip()
    return float(out)

def main():
    if not RAW_VOICE.exists():
        print(f"Missing {RAW_VOICE}", file=sys.stderr)
        sys.exit(1)

    raw_dur = get_duration(RAW_VOICE)
    tempo = max(1.0, min(1.35, raw_dur / (TARGET_SEC - 0.12)))
    print(f"Raw voice: {raw_dur:.3f}s -> applying atempo={tempo:.4f} to hit ~{TARGET_SEC:.1f}s")

    # Produce crisp 48kHz mono WAV for mixing
    subprocess.run([
        FFMPEG, "-y", "-i", str(RAW_VOICE),
        "-filter:a", f"atempo={tempo:.5f},apad=whole_dur={TARGET_SEC:.3f}",
        "-ar", "48000", "-ac", "1", "-t", f"{TARGET_SEC:.3f}",
        str(VOICE_15)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Decode 16kHz float32 PCM directly into numpy to bypass PyAV 19 metadata_errors incompatibility
    pcm = subprocess.check_output([
        FFMPEG, "-v", "error", "-i", str(VOICE_15),
        "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", "16000", "-"
    ])
    audio_np = np.frombuffer(pcm, dtype=np.float32)

    duration = get_duration(VOICE_15)
    total_frames = round(duration * FPS)
    print(f"Final voice: {duration:.3f}s -> {total_frames} frames @ {FPS}fps")

    model = WhisperModel("base.en", device="cpu", compute_type="int8", local_files_only=True)
    segments, info = model.transcribe(audio_np, language="en", word_timestamps=True, vad_filter=False)

    words = []
    phrases = []
    for seg in segments:
        seg_words = []
        if seg.words:
            for w in seg.words:
                token = w.word.strip()
                if not token:
                    continue
                entry = {
                    "word": token,
                    "start": round(float(w.start), 3),
                    "end": round(float(w.end), 3),
                    "start_frame": round(float(w.start) * FPS),
                    "end_frame": round(float(w.end) * FPS),
                }
                words.append(entry)
                seg_words.append(entry)
        phrases.append({
            "text": seg.text.strip(),
            "start": round(float(seg.start), 3),
            "end": round(float(seg.end), 3),
            "start_frame": round(float(seg.start) * FPS),
            "end_frame": round(float(seg.end) * FPS),
            "words": seg_words,
        })

    meta = {
        "duration": round(duration, 3),
        "fps": FPS,
        "total_frames": total_frames,
        "word_count": len(words),
    }

    (WORK / "words.json").write_text(
        json.dumps({"meta": meta, "words": words}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    (WORK / "phrases.json").write_text(
        json.dumps({"meta": meta, "phrases": phrases}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    print(f"Wrote {len(words)} words across {len(phrases)} phrases to {WORK}")
    for p in phrases:
        print(f"  [{p['start_frame']:3d}-{p['end_frame']:3d}] ({p['start']:.2f}s-{p['end']:.2f}s) {p['text']}")

if __name__ == "__main__":
    main()
