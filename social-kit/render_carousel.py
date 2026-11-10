"""Render an SDP carousel in 4:5 (Instagram/X) and 9:16 (TikTok) from a JSON spec.

Usage: python3 render_carousel.py spec.json out_dir

spec.json is a list of slides; each slide is a list of text blocks:
  [{"text": "...", "style": "headline|title|body|label|small|big", "color": "purple|white|pink|gray", "gap": 24}]
Only "text" is required. Output: out_dir/4x5/slide-N.png and out_dir/9x16/slide-N.png
"""
from PIL import Image, ImageDraw, ImageFont
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
COLORS = {"bg": "#08080f", "white": "#ffffff", "purple": "#d4a0ff", "pink": "#f7b5d6", "gray": "#a599ae"}
STYLES = {  # style: (weight, size, default color, default gap)
    "big":      ("Bold", 160, "pink", 0),
    "headline": ("Bold", 100, "purple", 24),
    "title":    ("Bold", 80, "white", 40),
    "body":     ("Medium", 52, "white", 24),
    "label":    ("Medium", 40, "pink", 14),
    "small":    ("Regular", 34, "gray", 8),
}
SIZES = {  # name: (W, H, right margin for TikTok buttons, footer offset, vertical shift)
    "4x5": (1080, 1350, 0, 96, -20),
    "9x16": (1080, 1920, 130, 520, -120),
}
PAD = 96


def font(weight, size):
    return ImageFont.truetype(f"{HERE}/fonts/Poppins-{weight}.ttf", size)


def wrap(draw, text, f, width):
    lines, cur = [], ""
    for w in text.split():
        t = f"{cur} {w}".strip()
        if draw.textlength(t, font=f) <= width or not cur:
            cur = t
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def render(slides, out_dir):
    for size, (W, H, right, foot, shift) in SIZES.items():
        os.makedirs(f"{out_dir}/{size}", exist_ok=True)
        for i, blocks in enumerate(slides, 1):
            img = Image.new("RGB", (W, H), COLORS["bg"])
            d = ImageDraw.Draw(img)
            laid = []
            for b in blocks:
                weight, sz, color, gap = STYLES[b.get("style", "body")]
                f = font(weight, sz)
                laid.append((wrap(d, b["text"], f, W - 2 * PAD - right), f, int(sz * 1.22),
                             COLORS[b.get("color", color)], b.get("gap", gap)))
            laid[-1] = laid[-1][:4] + (0,)
            total = sum(len(l) * lh + gap for l, _, lh, _, gap in laid)
            y = (H - total) // 2 + shift
            d.rounded_rectangle([PAD, y - 64, PAD + 120, y - 52], radius=6, fill=COLORS["pink"])
            for lines, f, lh, color, gap in laid:
                for line in lines:
                    d.text((PAD, y), line, font=f, fill=color)
                    y += lh
                y += gap
            small = font("Regular", 28)
            last = i == len(slides)
            d.text((PAD, H - foot), "@stacysdigitalplayground", font=small, fill=COLORS["gray"], anchor="ls")
            d.text((W - PAD - right, H - foot), f"{i}/{len(slides)}" + ("" if last else "  swipe >"),
                   font=small, fill=COLORS["gray" if last else "pink"], anchor="rs")
            img.save(f"{out_dir}/{size}/slide-{i}.png", optimize=True)

    # Contact sheet so Claude can eyeball the set in one image
    ims = [Image.open(f"{out_dir}/4x5/slide-{i}.png") for i in range(1, len(slides) + 1)]
    sheet = Image.new("RGB", (1100 * len(ims), 1350), "#333")
    for i, im in enumerate(ims):
        sheet.paste(im, (i * 1100, 0))
    sheet.resize((sheet.width // 4, sheet.height // 4)).save(f"{out_dir}/preview.png")


if __name__ == "__main__":
    with open(sys.argv[1]) as fh:
        render(json.load(fh), sys.argv[2])
    print("rendered", sys.argv[2])
