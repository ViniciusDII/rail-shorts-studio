import sys
from pathlib import Path
from PIL import Image, ImageDraw

def make_sheet(in_dir: Path, out_file: Path, cols: int = 3, label_prefix: str = "f"):
    imgs = sorted(in_dir.glob("frame_*.png"))
    if not imgs:
        print(f"No frames in {in_dir}", file=sys.stderr)
        sys.exit(1)
    # If >15 images and out_file asks for qa sheet, caller handles subset; here render all passed
    sample = Image.open(imgs[0]).convert("RGB")
    tw, th = 270, 480
    rows = (len(imgs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * th), (20, 20, 28))
    draw = ImageDraw.Draw(sheet)
    for i, p in enumerate(imgs):
        im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        r, c = divmod(i, cols)
        x, y = c * tw, r * th
        sheet.paste(im, (x, y))
        tag = p.stem.replace("frame_", label_prefix)
        draw.rectangle([x + 6, y + 6, x + 90, y + 30], fill=(16, 16, 24))
        draw.text((x + 12, y + 11), tag, fill=(255, 235, 130))
    out_file.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_file, quality=92)
    print(f"Saved contact sheet ({len(imgs)} frames) -> {out_file}")

if __name__ == "__main__":
    make_sheet(Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 3)
