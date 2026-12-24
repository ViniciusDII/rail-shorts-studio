# Generates punchy word-by-word ASS captions in English (lower third, bold white + thick outline,
# highlights "RED!" in blazing red & gold!)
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
Style: Default,Arial Black,68,&H00FFFFFF,&H0000E5FF,&H00101018,&H80000000,-1,0,0,0,100,100,0,0,1,8,3,2,36,36,238,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header]
    for i, w in enumerate(words):
        txt = w["word"].strip()
        if not txt:
            continue
        start = float(w["start"])
        next_start = float(words[i + 1]["start"]) if i + 1 < len(words) else float(w["end"]) + 0.16
        end = min(next_start, float(w["end"]) + 0.24)
        if end <= start:
            end = start + 0.12

        if "RED" in txt.upper() and i >= len(words) - 6:
            styled = r"{\c&H003838FF&\3c&H0000E5FF&\fscx136\fscy136\t(0,90,\fscx110\fscy110)}" + txt
        else:
            styled = r"{\fscx116\fscy116\t(0,70,\fscx100\fscy100)}" + txt
        lines.append(f"Dialogue: 0,{fmt_ass_time(start)},{fmt_ass_time(end)},Default,,0,0,0,,{styled}\n")

    out = WORK / "captions.ass"
    out.write_text("".join(lines), encoding="utf-8")
    print(f"Wrote {len(words)} caption events -> {out}")


if __name__ == "__main__":
    main()
