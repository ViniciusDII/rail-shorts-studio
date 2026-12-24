# Aligns work/voice_13s.wav word-by-word with faster-whisper (base.en, local offline!)
# and maps timestamps cleanly onto the exact script tokens in work/segments.json.
import json
import subprocess
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
VOICE_13 = WORK / "voice_13s.wav"
SEGMENTS_JSON = WORK / "segments.json"
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FPS = 30
TOTAL_SEC = 13.0


def load_pcm_16k(path: Path) -> np.ndarray:
    pcm = subprocess.check_output([
        FFMPEG, "-v", "error", "-i", str(path),
        "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", "16000", "-"
    ])
    return np.frombuffer(pcm, dtype=np.float32)


def align_segment_words(model: WhisperModel, seg: dict):
    t0, t1 = float(seg["start"]), float(seg["end"])
    script_tokens = [tok for tok in seg["text"].split() if tok]
    pad0 = max(0.0, t0 - 0.02)
    pad1 = min(TOTAL_SEC, t1 + 0.04)
    tmp_wav = WORK / f"_align_{seg['id']}.wav"
    subprocess.run([
        FFMPEG, "-y", "-i", str(VOICE_13),
        "-ss", f"{pad0:.3f}", "-to", f"{pad1:.3f}",
        "-ar", "16000", "-ac", "1", str(tmp_wav)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    audio_np = load_pcm_16k(tmp_wav)
    segments, _ = model.transcribe(
        audio_np, language="en", word_timestamps=True, vad_filter=False, initial_prompt=seg["text"]
    )
    detected = []
    for s in segments:
        if s.words:
            for w in s.words:
                txt = w.word.strip()
                if txt:
                    detected.append((pad0 + float(w.start), pad0 + float(w.end), txt))

    out = []
    n_s, n_d = len(script_tokens), len(detected)
    # Lock seg4 onset directly to actual speech start so "RED!" never drifts!
    if seg["id"] == "seg4" and n_s > 0:
        weights = [max(2, len(tok.strip(".,!?"))) for tok in script_tokens]
        total_w = sum(weights)
        cur = t0 + 0.01
        for tok, wt in zip(script_tokens, weights):
            d = (t1 - cur) * (wt / total_w) if tok != script_tokens[0] else 0.42
            # spread remaining proportionally after RED!
            if tok == script_tokens[0]:
                out.append({"word": tok, "start": round(cur, 3), "end": round(cur + 0.42, 3)})
                cur += 0.46
                rem_w = sum(weights[1:])
                rem_span = max(0.3, t1 - cur)
                for tok2, wt2 in zip(script_tokens[1:], weights[1:]):
                    d2 = rem_span * (wt2 / rem_w)
                    out.append({"word": tok2, "start": round(cur, 3), "end": round(cur + d2, 3)})
                    cur += d2
                break
    elif n_d == n_s and n_s > 0:
        for tok, (ws, we, _) in zip(script_tokens, detected):
            out.append({
                "word": tok,
                "start": round(max(t0, ws), 3),
                "end": round(min(t1 + 0.06, max(ws + 0.08, we)), 3),
            })
    elif n_s > 0:
        span0, span1 = t0, t1
        weights = [max(2, len(tok.strip(".,!?"))) for tok in script_tokens]
        total_w = sum(weights)
        cur = span0
        for tok, wt in zip(script_tokens, weights):
            d = (span1 - span0) * (wt / total_w)
            out.append({"word": tok, "start": round(cur, 3), "end": round(cur + d, 3)})
            cur += d

    for w in out:
        w["start_frame"] = round(w["start"] * FPS)
        w["end_frame"] = round(w["end"] * FPS)
    return out


def main():
    segs = json.loads(SEGMENTS_JSON.read_text(encoding="utf-8"))
    model = WhisperModel("base.en", device="cpu", compute_type="int8", local_files_only=True)
    all_words = []
    phrases = []
    for seg in segs:
        words = align_segment_words(model, seg)
        all_words.extend(words)
        phrases.append({
            "id": seg["id"], "text": seg["text"], "start": seg["start"], "end": seg["end"],
            "start_frame": round(seg["start"] * FPS), "end_frame": round(seg["end"] * FPS),
            "words": words,
        })
        print(f"[{seg['start']:.2f}s-{seg['end']:.2f}s] {seg['text']}")
        for w in words:
            print(f"    {w['start']:5.2f}s-{w['end']:5.2f}s  f{w['start_frame']:3d}-{w['end_frame']:3d}  {w['word']}")

    meta = {"duration": TOTAL_SEC, "fps": FPS, "total_frames": round(TOTAL_SEC * FPS), "word_count": len(all_words)}
    (WORK / "words.json").write_text(json.dumps({"meta": meta, "words": all_words}, indent=2), encoding="utf-8")
    (WORK / "phrases.json").write_text(json.dumps({"meta": meta, "phrases": phrases}, indent=2), encoding="utf-8")
    print(f"Saved {len(all_words)} words -> {WORK / 'words.json'}")


if __name__ == "__main__":
    main()
