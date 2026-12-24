# Composites viral high-CTR Shorts typography & subtle cinema glow on top of the
# REAL 1080x1920 3D toon render (out/thumb_3d_raw.png) -> out/thumb_3d_real_viral_9x16.jpg
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

BASE = Path(__file__).resolve().parent
RAW = BASE / "out" / "thumb_3d_raw.png"
OUT = BASE / "out" / "thumb_3d_real_viral_9x16.jpg"

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\ariblk.ttf",
    r"C:\Windows\Fonts\impact.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]


def load_font(size: int):
    for fp in FONT_CANDIDATES:
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def main():
    im = Image.open(RAW).convert("RGBA")
    W, H = im.size

    # 1. Gentle cinema contrast & saturation punch (preserves cel-shading!)
    rgb = im.convert("RGB")
    rgb = ImageEnhance.Contrast(rgb).enhance(1.08)
    rgb = ImageEnhance.Color(rgb).enhance(1.16)
    im = rgb.convert("RGBA")

    # 2. Subtle dark edge vignette so foreground Boy, Bear & ALL IN! pop
    yy, xx = np.mgrid[0:H, 0:W]
    nx = (xx - W * 0.5) / (W * 0.55)
    ny = (yy - H * 0.46) / (H * 0.56)
    dist = np.sqrt(nx * nx + ny * ny)
    vig = np.clip((dist - 0.72) / 0.85, 0.0, 1.0) ** 1.5
    alpha = (vig * 135).astype(np.uint8)
    vig_layer = Image.fromarray(np.dstack([
        np.full((H, W), 24, dtype=np.uint8),
        np.full((H, W), 8, dtype=np.uint8),
        np.full((H, W), 22, dtype=np.uint8),
        alpha,
    ]), mode="RGBA")
    im = Image.alpha_composite(im, vig_layer)

    # 3. Bold viral "ALL IN!" headline in upper-middle safe zone (top 10% clear, above roulette #7!)
    text = "ALL IN!"
    font = load_font(196)
    tmp_draw = ImageDraw.Draw(im)
    bbox = tmp_draw.textbbox((0, 0), text, font=font, stroke_width=22)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (W - tw) // 2 - bbox[0]
    ty = 175 - bbox[1]

    # Soft neon red-gold outer glow behind headline
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.text((tx, ty + 8), text, font=font, fill=(255, 45, 70, 210), stroke_width=32, stroke_fill=(255, 45, 70, 210))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=22))
    im = Image.alpha_composite(im, glow)

    # Crisp dark drop shadow
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.text((tx + 6, ty + 18), text, font=font, fill=(18, 8, 16, 230), stroke_width=24, stroke_fill=(18, 8, 16, 230))
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=8))
    im = Image.alpha_composite(im, shadow)

    # Thick dark ink outline layer
    outline_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(outline_layer)
    od.text((tx, ty), text, font=font, fill=(26, 16, 22, 255), stroke_width=20, stroke_fill=(26, 16, 22, 255))
    im = Image.alpha_composite(im, outline_layer)

    # Vertical yellow -> gold gradient fill clipped strictly to text mask!
    mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(mask)
    md.text((tx, ty), text, font=font, fill=255)

    grad_arr = np.zeros((H, W, 4), dtype=np.uint8)
    y0 = max(0, ty + bbox[1])
    y1 = min(H, ty + bbox[3])
    t = np.clip((np.arange(H) - y0) / max(1, (y1 - y0)), 0.0, 1.0)[:, None]
    r = np.full((H, W), 255, dtype=np.uint8)
    g = (248 * (1 - t) + 178 * t).astype(np.uint8).repeat(W, axis=1)
    b = (92 * (1 - t) + 20 * t).astype(np.uint8).repeat(W, axis=1)
    grad_arr[..., 0] = r
    grad_arr[..., 1] = g
    grad_arr[..., 2] = b
    grad_arr[..., 3] = np.asarray(mask, dtype=np.uint8)
    grad_layer = Image.fromarray(grad_arr, mode="RGBA")
    im = Image.alpha_composite(im, grad_layer)

    # 4. Clean subtle comic sparkles around the headline (clear of letters & faces!)
    sp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    spd = ImageDraw.Draw(sp)
    for sx, sy, sr in [(115, 225, 30), (965, 215, 34), (185, 420, 22), (900, 415, 24)]:
        pts = [
            (sx, sy - sr), (sx + sr * 0.28, sy - sr * 0.28),
            (sx + sr, sy), (sx + sr * 0.28, sy + sr * 0.28),
            (sx, sy + sr), (sx - sr * 0.28, sy + sr * 0.28),
            (sx - sr, sy), (sx - sr * 0.28, sy - sr * 0.28),
        ]
        spd.polygon(pts, fill=(255, 248, 165, 255), outline=(42, 30, 33, 255), width=3)
    im = Image.alpha_composite(im, sp)

    final_rgb = im.convert("RGB")
    final_rgb.save(OUT, "JPEG", quality=93, optimize=True)
    print(f"Saved real 3D viral thumbnail -> {OUT} ({OUT.stat().st_size} bytes, {final_rgb.size})")


if __name__ == "__main__":
    main()
