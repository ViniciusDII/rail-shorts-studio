# Aligns work/voice_en_full.wav word-by-word with faster-whisper (EN), creates bold ASS captions
# for burning into the video, and generates clean SRT files for both EN and PT-BR on YouTube!
import json
import subprocess
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"
OUT = BASE / "out"
OUT.mkdir(parents=True, exist_ok=True)
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"


def load_pcm_16k(path: Path) -> np.ndarray:
    pcm = subprocess.check_output([
        FFMPEG, "-v", "error", "-i", str(path),
        "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", "16000", "-"
    ])
    return np.frombuffer(pcm, dtype=np.float32)


def fmt_ass(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def fmt_srt(sec: float) -> str:
    sec = max(0.0, sec)
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_srt(segments: list[dict], path: Path):
    blocks = []
    for i, seg in enumerate(segments, 1):
        blocks.append(f"{i}\n{fmt_srt(float(seg['start']))} --> {fmt_srt(float(seg['end']))}\n{seg['text']}\n")
    path.write_text("\n".join(blocks), encoding="utf-8")
    print(f"Wrote SRT ({len(segments)} cues) -> {path}")


def main():
    seg_en = json.loads((WORK / "segments_en.json").read_text(encoding="utf-8"))
    seg_pt = json.loads((WORK / "segments.json").read_text(encoding="utf-8"))
    dur = float(seg_en["duration"])
    voice_wav = WORK / "voice_en_full.wav"
    model = WhisperModel("base", device="cpu", compute_type="int8")

    all_words = []
    for seg in seg_en["segments"]:
        t0, t1 = float(seg["start"]), float(seg["end"])
        tokens = [tok for tok in seg["text"].split() if tok]
        pad0, pad1 = max(0.0, t0 - 0.02), min(dur, t1 + 0.04)
        tmp = WORK / f"_al_en_{seg['id']}.wav"
        subprocess.run([
            FFMPEG, "-y", "-i", str(voice_wav),
            "-ss", f"{pad0:.3f}", "-to", f"{pad1:.3f}",
            "-ar", "16000", "-ac", "1", str(tmp),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        audio_np = load_pcm_16k(tmp)
        segs_w, _ = model.transcribe(audio_np, language="en", word_timestamps=True, vad_filter=False, initial_prompt=seg["text"])
        det = []
        for s in segs_w:
            if s.words:
                for w in s.words:
                    if w.word.strip():
                        det.append((pad0 + float(w.start), pad0 + float(w.end)))

        if seg["id"] == "s07":
            # Lock shout onset directly at segment start (23.753s) so "SEVEN RED!" hits on the exact boom!
            weights = [max(2, len(tok.strip(".,!?"))) for tok in tokens]
            tw = sum(weights)
            cur = t0
            for tok, wt in zip(tokens, weights):
                d = (t1 - t0) * (wt / tw)
                all_words.append({"word": tok, "start": round(cur, 3), "end": round(cur + d, 3)})
                cur += d
        elif len(det) == len(tokens) and len(tokens) > 0:
            for tok, (ws, we) in zip(tokens, det):
                all_words.append({"word": tok, "start": round(max(t0, ws), 3), "end": round(min(t1 + 0.05, max(ws + 0.08, we)), 3)})
        else:
            weights = [max(2, len(tok.strip(".,!?"))) for tok in tokens]
            tw = sum(weights)
            cur = t0
            for tok, wt in zip(tokens, weights):
                d = (t1 - t0) * (wt / tw)
                all_words.append({"word": tok, "start": round(cur, 3), "end": round(cur + d, 3)})
                cur += d

        tmp.unlink(missing_ok=True)

    (WORK / "words_en.json").write_text(json.dumps({"duration": dur, "words": all_words}, indent=2, ensure_ascii=False), encoding="utf-8")

    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,68,&H00FFFFFF,&H0000E5FF,&H00121018,&H80000000,-1,0,0,0,100,100,0,0,1,8,3,2,36,36,225,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    for i, w in enumerate(all_words):
        txt = w["word"]
        st = w["start"]
        nxt = all_words[i + 1]["start"] if i + 1 < len(all_words) else w["end"] + 0.2
        en = min(nxt, w["end"] + 0.22)
        if en <= st:
            en = st + 0.1
        clean = txt.upper().strip(".,!?")
        if clean in {"SEVEN", "RED"} and st > 15.0:
            styled = r"{\c&H003838FF&\3c&H0000E5FF&\fscx134\fscy134\t(0,90,\fscx110\fscy110)}" + txt
        elif clean in {"EVERYTHING", "VEGAS", "ONE", "THOUSAND", "GRAND", "DOUBLED"}:
            styled = r"{\c&H0048E0FF&\3c&H00121018&\fscx124\fscy124\t(0,80,\fscx106\fscy106)}" + txt
        else:
            styled = r"{\fscx114\fscy114\t(0,65,\fscx100\fscy100)}" + txt
        lines.append(f"Dialogue: 0,{fmt_ass(st)},{fmt_ass(en)},Default,,0,0,0,,{styled}\n")

    (WORK / "captions_en.ass").write_text("".join(lines), encoding="utf-8")
    print(f"Aligned {len(all_words)} EN words -> captions_en.ass ({dur:.2f}s)")

    write_srt(seg_en["segments"], OUT / "captions_en.srt")
    write_srt(seg_pt["segments"], OUT / "captions_pt.srt")


if __name__ == "__main__":
    main()
