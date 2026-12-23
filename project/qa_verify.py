# Full QA verification for the finished 15s vertical short.
import json
import re
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

BASE = Path(__file__).resolve().parent
MP4 = BASE / "out" / "why_train_wheels_are_cones_15s.mp4"
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FFPROBE = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"

def main():
    if not MP4.exists():
        print(f"Missing {MP4}", file=sys.stderr)
        sys.exit(1)

    # 1. Stream / codec / duration probe
    probe_out = subprocess.check_output([
        FFPROBE, "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", str(MP4)
    ], text=True)
    info = json.loads(probe_out)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next(s for s in info["streams"] if s["codec_type"] == "audio")
    dur = float(info["format"]["duration"])
    print(f"VIDEO: {v['width']}x{v['height']} codec={v['codec_name']} pix_fmt={v.get('pix_fmt')} fps={v.get('r_frame_rate')} frames={v.get('nb_frames')}")
    print(f"AUDIO: codec={a['codec_name']} sr={a['sample_rate']} ch={a['channels']} br={a.get('bit_rate')}")
    print(f"DURATION: {dur:.3f}s  SIZE: {MP4.stat().st_size / (1024*1024):.2f} MB")

    # 2. Volumedetect (clipping check)
    vd = subprocess.run([
        FFMPEG, "-i", str(MP4), "-af", "volumedetect", "-f", "null", "-"
    ], capture_output=True, text=True)
    mean_m = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", vd.stderr)
    max_m = re.search(r"max_volume:\s*([-\d.]+)\s*dB", vd.stderr)
    print(f"VOLUME: mean={mean_m.group(1) if mean_m else '?'} dB, max={max_m.group(1) if max_m else '?'} dB")

    # 3. Extract 15 evenly spaced frames for contact sheet + full luminance scan
    frames_dir = BASE / "frames"
    frame_files = sorted(frames_dir.glob("frame_*.png"))
    lums = []
    diffs = []
    prev_arr = None
    for p in frame_files:
        arr = np.asarray(Image.open(p).convert("L"), dtype=np.float32)
        lums.append(float(arr.mean()))
        if prev_arr is not None:
            diffs.append(float(np.abs(arr - prev_arr).mean()))
        prev_arr = arr

    print(f"FRAMES ON DISK: {len(frame_files)}")
    if lums:
        black = sum(1 for x in lums if x < 10.0)
        frozen_run = 0
        max_frozen = 0
        for d in diffs:
            if d < 0.08:
                frozen_run += 1
                max_frozen = max(max_frozen, frozen_run)
            else:
                frozen_run = 0
        print(f"LUMINANCE: min={min(lums):.1f}, max={max(lums):.1f}, mean={np.mean(lums):.1f}, black_frames={black}, max_frozen_run={max_frozen}")

    # 4. Build 5x3 QA contact sheet directly from final MP4 (so captions are visible!)
    qa_tmp = BASE / "work" / "qa_thumbs"
    qa_tmp.mkdir(parents=True, exist_ok=True)
    for old in qa_tmp.glob("*.png"):
        old.unlink()
    subprocess.run([
        FFMPEG, "-y", "-i", str(MP4),
        "-vf", "fps=1,scale=270:480",
        str(qa_tmp / "t_%02d.png")
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    thumbs = sorted(qa_tmp.glob("t_*.png"))[:15]
    cols, rows = 5, 3
    tw, th = 270, 480
    sheet = Image.new("RGB", (cols * tw, rows * th), (18, 18, 24))
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(thumbs):
        im = Image.open(p).convert("RGB")
        r, c = divmod(i, cols)
        x, y = c * tw, r * th
        sheet.paste(im, (x, y))
        draw.rectangle([x + 6, y + 6, x + 64, y + 28], fill=(16, 16, 24))
        draw.text((x + 12, y + 11), f"{i:02d}s", fill=(255, 235, 130))
    qa_out = BASE / "out" / "qa_contact_sheet.jpg"
    sheet.save(qa_out, quality=92)
    print(f"Saved QA contact sheet ({len(thumbs)} frames) -> {qa_out}")

if __name__ == "__main__":
    main()
