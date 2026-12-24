# QA verification for tudo_no_vermelho_completo_3d.mp4
import json, re, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

BASE = Path(__file__).resolve().parent
OUT_MP4 = BASE / "out" / "tudo_no_vermelho_completo_3d.mp4"
FRAMES_DIR = BASE / "frames"
SHEET = BASE / "out" / "qa_contact_sheet.jpg"
FFMPEG = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
FFPROBE = r"C:\Users\vinicius_Cassio\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"

def main():
    probe = json.loads(subprocess.check_output([FFPROBE, "-v", "error", "-show_format", "-show_streams", "-of", "json", str(OUT_MP4)], text=True))
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    a = next(s for s in probe["streams"] if s["codec_type"] == "audio")
    dur = float(probe["format"]["duration"])
    print(f"VIDEO: {v['width']}x{v['height']} codec={v['codec_name']} pix_fmt={v['pix_fmt']} fps={v['r_frame_rate']} frames={v.get('nb_frames')}")
    print(f"AUDIO: codec={a['codec_name']} sr={a['sample_rate']} ch={a['channels']} br={a.get('bit_rate')}")
    print(f"DURATION: {dur:.3f}s  SIZE: {OUT_MP4.stat().st_size/(1024*1024):.2f} MB")
    vd = subprocess.run([FFMPEG, "-i", str(OUT_MP4), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    mm = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", vd)
    mx = re.search(r"max_volume:\s*([-\d.]+)\s*dB", vd)
    print(f"VOLUME: mean={mm.group(1) if mm else '?'} dB, max={mx.group(1) if mx else '?'} dB")

    lums, prev, frozen, max_fr = [], None, 0, 0
    files = sorted(FRAMES_DIR.glob("frame_*.png"))
    for fp in files:
        arr = np.asarray(Image.open(fp).convert("L").resize((90, 160)), dtype=np.float32)
        lums.append(float(arr.mean()))
        if prev is not None:
            if float(np.abs(arr - prev).mean()) < 0.08:
                frozen += 1; max_fr = max(max_fr, frozen)
            else:
                frozen = 0
        prev = arr
    print(f"FRAMES: {len(files)} | LUM min={min(lums):.1f} max={max(lums):.1f} mean={np.mean(lums):.1f} black={sum(1 for x in lums if x < 12)} max_frozen={max_fr}")

    tmp = BASE / "work" / "qa_thumbs"
    tmp.mkdir(parents=True, exist_ok=True)
    for old in tmp.glob("*.png"): old.unlink()
    tiles = []
    for i in range(15):
        ts = round(i * (dur - 0.15) / 14, 2)
        tp = tmp / f"t_{i:02d}.png"
        subprocess.run([FFMPEG, "-y", "-ss", f"{ts:.2f}", "-i", str(OUT_MP4), "-frames:v", "1", "-vf", "scale=240:426", str(tp)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        im = Image.open(tp).convert("RGB")
        dr = ImageDraw.Draw(im)
        dr.rectangle([0, 0, 82, 22], fill=(0, 0, 0))
        dr.text((5, 4), f"{ts:.2f}s", fill=(255, 240, 120))
        tiles.append(im)
    sheet = Image.new("RGB", (5 * 240, 3 * 426), (16, 12, 18))
    for i, im in enumerate(tiles): sheet.paste(im, ((i % 5) * 240, (i // 5) * 426))
    sheet.save(SHEET, quality=92)
    print(f"Saved contact sheet -> {SHEET}")

if __name__ == "__main__":
    main()
