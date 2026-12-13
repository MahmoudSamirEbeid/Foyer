"""Foyer-drawn app tiles for the public demo: a neutral, quiet monogram plus the app's name as plain text.

These replace real app icons, which are trademarks and never ship in the public tree. The design is Foyer's
own: a soft vertical gradient in a muted tone chosen by category (never the service's brand colour), a thin
ivory hairline, one large Bodoni Moda initial and the name set in Readex Pro. Arabic text is not drawn
(this Pillow build has no complex-script shaping); the app shows the Arabic name beside the tile anyway.
"""
import glob
import os
import re

from PIL import Image, ImageDraw, ImageFilter, ImageFont

from . import imaging

# Muted gradients (top, bottom) by kind. Deliberately not any service's brand colour.
TONES = {
    'video': ((46, 49, 56), (20, 22, 26)),     # graphite
    'music': ((56, 47, 41), (26, 22, 19)),     # umber
    'sport': ((40, 50, 54), (18, 23, 26)),     # slate
    'input': ((36, 41, 58), (16, 18, 27)),     # ink
    'store': ((52, 51, 45), (24, 24, 21)),     # stone
}
IVORY = (236, 230, 218)


def _roman_latin(fonts_dir, family):
    """Path of the upright Latin subset of a bundled family (read from fonts/fonts.css, which also lists italics)."""
    css = os.path.join(fonts_dir, 'fonts.css')
    if os.path.exists(css):
        with open(css, encoding='utf-8') as f:
            for block in f.read().split('@font-face'):
                if f"'{family_names.get(family, family)}'" in block and 'font-style: normal' in block:
                    m = re.search(r'url\(([^)]+-latin-[0-9a-f]+\.woff2)\)', block)
                    if m:
                        return os.path.join(fonts_dir, m.group(1))
    paths = sorted(p for p in glob.glob(os.path.join(fonts_dir, f'{family}-latin-*.woff2')) if '-latin-ext-' not in p)
    if not paths:
        raise FileNotFoundError(f'font {family} not found in fonts/')
    return paths[0]


family_names = {'BodoniModa': 'Bodoni Moda', 'ReadexPro': 'Readex Pro'}


def _font(fonts_dir, family, size, weight=None, opsz=None):
    """Upright Latin subset of a bundled variable woff2, at the requested weight (and optical size)."""
    f = ImageFont.truetype(_roman_latin(fonts_dir, family), size)
    if weight is not None:
        try:
            axes = f.get_variation_axes()
            values = []
            for ax in axes:
                name = ax.get('name', b'')
                name = name.decode() if isinstance(name, bytes) else str(name)
                if name.lower().startswith('weight'):
                    values.append(max(ax['minimum'], min(ax['maximum'], weight)))
                elif name.lower().startswith('optical'):
                    values.append(max(ax['minimum'], min(ax['maximum'], opsz or ax['default'])))
                else:
                    values.append(ax.get('default', ax['minimum']))
            f.set_variation_by_axes(values)
        except (OSError, KeyError):
            pass
    return f


def _initial(name):
    for ch in name:
        if ch.isalnum():
            return ch.upper()
    return '·'


def tile(name, kind='video', fonts_dir='fonts', size=512, initial=None):
    """Return an RGB size x size tile: gradient, hairline frame, initial and word mark."""
    top, bottom = TONES.get(kind, TONES['store'])
    im = Image.new('RGB', (size, size))
    px = ImageDraw.Draw(im)
    for y in range(size):
        t = y / (size - 1)
        px.line([(0, y), (size, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)))
    # a faint top-left glow gives the flat tile some depth at TV distance
    glow = Image.new('L', (size, size), 0)
    ImageDraw.Draw(glow).ellipse([-size * 0.35, -size * 0.45, size * 0.75, size * 0.55], fill=34)
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.12))
    im = Image.composite(Image.new('RGB', (size, size), IVORY), im, glow)
    d = ImageDraw.Draw(im, 'RGBA')
    inset = round(size * 0.055)
    d.rounded_rectangle([inset, inset, size - inset - 1, size - inset - 1], radius=round(size * 0.07),
                        outline=IVORY + (64,), width=max(1, size // 256))
    letter = initial or _initial(name)
    serif = _font(fonts_dir, 'BodoniModa', round(size * 0.50), weight=560, opsz=28)  # sturdy hairlines at 40 px
    box = d.textbbox((0, 0), letter, font=serif)
    lw, lh = box[2] - box[0], box[3] - box[1]
    d.text(((size - lw) / 2 - box[0], size * 0.40 - lh / 2 - box[1]), letter, font=serif, fill=IVORY + (255,))
    # word mark: the plain name, shrunk to fit the frame
    fs = round(size * 0.085)
    while True:
        sans = _font(fonts_dir, 'ReadexPro', fs, weight=400)
        wb = d.textbbox((0, 0), name, font=sans)
        if wb[2] - wb[0] <= size * 0.74 or fs <= 14:
            break
        fs -= 2
    ww = wb[2] - wb[0]
    d.line([(size * 0.42, size * 0.705), (size * 0.58, size * 0.705)], fill=IVORY + (90,), width=max(1, size // 256))
    d.text(((size - ww) / 2 - wb[0], size * 0.775 - wb[1]), name, font=sans, fill=IVORY + (215,))
    return im


def accent(kind):
    top, bottom = TONES.get(kind, TONES['store'])
    return imaging.rgb_hex(tuple((a + b) // 2 for a, b in zip(top, bottom)))
