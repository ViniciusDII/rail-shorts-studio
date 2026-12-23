# Generates centered bold word-by-word ASS captions matching the reference video style.
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
WORK = BASE / "work"

def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def main():
    data = json.loads((WORK / "words.json").read_text(encoding="utf-8"))
    words = data["words"]

    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,56,&H00FFFFFF,&H0000E5FF,&H0012121A,&H80000000,-1,0,0,0,100,100,0,0,1,6,2,2,40,40,255,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    # Show 1 word at a time (hard crisp swap, slight pop scale on start!)
    for i, w in enumerate(words):
        txt = w["word"].strip()
        if not txt:
            continue
        # Fix common Whisper homophone "will" -> "wheel" in sentence 1
        if i == 4 and txt.lower() == "will":
            txt = "wheel"
        start = w["start"]
        # Extend end gently to next word start to eliminate flicker gaps
        next_start = words[i + 1]["start"] if i + 1 < len(words) else w["end"] + 0.18
        end = min(next_start, w["end"] + 0.25)
        if end <= start:
            end = start + 0.12
        # Quick pop-in transform tag
        styled = r"{\fscx114\fscy114\t(0,70,\fscx100\fscy100)}" + txt
        lines.append(f"Dialogue: 0,{fmt_ass_time(start)},{fmt_ass_time(end)},Default,,0,0,0,,{styled}\n")

    out = WORK / "captions.ass"
    out.write_text("".join(lines), encoding="utf-8")
    print(f"Wrote {len(words)} caption events -> {out}")

if __name__ == "__main__":
    main()
