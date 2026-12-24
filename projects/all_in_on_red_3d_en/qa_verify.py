# QA verification for "Tudo no vermelho" (13.000s, 390 frames, 720x1280, 30fps)
import json
import re
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

BASE = Path(__file__).resolve().parent
OUT_MP4 = BASE / "out" / "all_in_on_red_3d_en_13s.mp4"
FRAMES_DIR = BASE / "frames"
SHEET = BASE / "out" / "qa_contact_sheet.jpg"
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FFPROBE = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"


def main():
    assert OUT_MP4.exists(), f"Missing {OUT_MP4}"
    probe = json.loads(subprocess.check_output([
        FFPROBE, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(OUT_MP4)
    ], text=True))

    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    a = next(s for s in probe["streams"] if s["codec_type"] == "audio")
    dur = float(probe["format"]["duration"])
    size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"VIDEO: {v['width']}x{v['height']} codec={v['codec_name']} pix_fmt={v['pix_fmt']} fps={v['r_frame_rate']} frames={v.get('nb_frames')}")
    print(f"AUDIO: codec={a['codec_name']} sr={a['sample_rate']} ch={a['channels']} br={a.get('bit_rate')}")
    print(f"DURATION: {dur:.3f}s  SIZE: {size_mb:.2f} MB")

    # volumedetect
    vd = subprocess.run([
        FFMPEG, "-i", str(OUT_MP4), "-af", "volumedetect", "-f", "null", "-"
    ], capture_output=True, text=True).stderr
    mean_m = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", vd)
    max_m = re.search(r"max_volume:\s*([-\d.]+)\s*dB", vd)
    print(f"VOLUME: mean={mean_m.group(1) if mean_m else '?'} dB, max={max_m.group(1) if max_m else '?'} dB")

    # Luminance & frozen-frame check across rendered frames
    frame_files = sorted(FRAMES_DIR.glob("frame_*.png"))
    print(f"FRAMES ON DISK: {len(frame_files)}")
    lums = []
    diffs = []
    prev = None
    for fp in frame_files:
        im = Image.open(fp).convert("L").resize((90, 160))
        arr = np.asarray(im, dtype=np.float32)
        lums.append(float(arr.mean()))
        if prev is not None:
            diffs.append(float(np.abs(arr - prev).mean()))
        prev = arr

    black = sum(1 for x in lums if x < 12.0)
    max_jump = max((abs(lums[i] - lums[i - 1]) for i in range(1, len(lums))), default=0.0)
    frozen_run = 0
    max_frozen = 0
    for d in diffs:
        if d < 0.08:
            frozen_run += 1
            max_frozen = max(max_frozen, frozen_run)
        else:
            frozen_run = 0
    print(f"LUMINANCE: min={min(lums):.1f}, max={max(lums):.1f}, mean={np.mean(lums):.1f}, max_jump={max_jump:.1f}, black_frames={black}, max_frozen_run={max_frozen}")

    # Build 5x3 QA contact sheet from the FINAL encoded MP4 (includes burned-in captions!)
    tmp_dir = BASE / "work" / "qa_thumbs"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    for old in tmp_dir.glob("*.png"):
        old.unlink()
    sample_times = [round(i * (dur - 0.15) / 14, 3) for i in range(15)]
    tiles = []
    for idx, ts in enumerate(sample_times):
        tp = tmp_dir / f"t_{idx:02d}.png"
        subprocess.run([
            FFMPEG, "-y", "-ss", f"{ts:.3f}", "-i", str(OUT_MP4),
            "-frames:v", "1", "-vf", "scale=240:426", str(tp)
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        im = Image.open(tp).convert("RGB")
        draw = ImageDraw.Draw(im)
        draw.rectangle([0, 0, 86, 22], fill=(0, 0, 0))
        draw.text((5, 4), f"{ts:.2f}s", fill=(255, 240, 120))
        tiles.append(im)

    cols, rows = 5, 3
    sheet = Image.new("RGB", (cols * 240, rows * 426), (12, 10, 16))
    for i, im in enumerate(tiles):
        sheet.paste(im, ((i % cols) * 240, (i // cols) * 426))
    sheet.save(SHEET, quality=92)
    print(f"Saved QA contact sheet (15 frames) -> {SHEET}")


if __name__ == "__main__":
    main()

