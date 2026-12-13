"""Draw Foyer's webOS launcher icons (webos/icon.png 80x80, webos/largeIcon.png 130x130).

The mark is an arched doorway with warm light inside: a foyer is the room you enter first.
Drawn at 8x and reduced, so edges stay clean at launcher sizes. Needs Pillow.
The output is Foyer-original artwork under CC BY 4.0 (see LICENSES/assets.json).

    python tools/make-webos-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "webos"
INK_TOP, INK_BOTTOM = (16, 22, 38), (6, 9, 18)
GOLD = (232, 194, 122)
LIGHT_HIGH, LIGHT_LOW = (255, 236, 196), (232, 170, 92)


def vertical(size, top, bottom):
    img = Image.new("RGB", size)
    w, h = size
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        for x in range(w):
            px[x, y] = c
    return img


def arch_mask(size, box, radius_ratio=0.5):
    """A doorway: a rectangle whose top is a full semicircle."""
    m = Image.new("L", size, 0)
    d = ImageDraw.Draw(m)
    x0, y0, x1, y1 = box
    r = (x1 - x0) * radius_ratio
    d.ellipse((x0, y0, x1, y0 + 2 * r), fill=255)
    d.rectangle((x0, y0 + r, x1, y1), fill=255)
    return m


def icon(px):
    s = 8
    big = px * s
    size = (big, big)
    base = vertical(size, INK_TOP, INK_BOTTOM).convert("RGBA")

    # doorway proportions, centred, standing on a threshold line
    w = big * 0.42
    x0 = (big - w) / 2
    x1 = x0 + w
    y0 = big * 0.20
    y1 = big * 0.78
    stroke = max(big * 0.035, s * 2)

    # warm light inside the door, brighter at the floor
    light = vertical(size, LIGHT_LOW, LIGHT_HIGH).convert("RGBA")
    inner = arch_mask(size, (x0 + stroke, y0 + stroke, x1 - stroke, y1))
    glow = arch_mask(size, (x0 - stroke * 2, y0 - stroke * 2, x1 + stroke * 2, y1)).filter(ImageFilter.GaussianBlur(big * 0.06))
    halo = Image.new("RGBA", size, LIGHT_LOW + (0,))
    halo.putalpha(glow.point(lambda v: int(v * 0.35)))
    base = Image.alpha_composite(base, halo)
    base.paste(light, (0, 0), inner)

    # gold frame
    outer = arch_mask(size, (x0, y0, x1, y1))
    frame = Image.new("L", size, 0)
    frame.paste(outer, (0, 0))
    frame.paste(0, (0, 0), inner)
    base.paste(Image.new("RGBA", size, GOLD + (255,)), (0, 0), frame)

    # threshold: light spilling onto the floor
    d = ImageDraw.Draw(base)
    d.rectangle((big * 0.22, y1, big * 0.78, y1 + stroke * 0.9), fill=GOLD + (255,))
    spill = Image.new("L", size, 0)
    ImageDraw.Draw(spill).polygon([(x0 + stroke, y1 + stroke), (x1 - stroke, y1 + stroke), (big * 0.86, big * 0.95), (big * 0.14, big * 0.95)], fill=110)
    spill = spill.filter(ImageFilter.GaussianBlur(big * 0.03))
    warm = Image.new("RGBA", size, LIGHT_LOW + (0,))
    warm.putalpha(spill)
    base = Image.alpha_composite(base, warm)

    return base.resize((px, px), Image.LANCZOS).convert("RGB")


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, px in (("icon.png", 80), ("largeIcon.png", 130), ("splash-mark.png", 256)):
        icon(px).save(OUT / name, optimize=True)
        print("wrote", (OUT / name).relative_to(ROOT))
