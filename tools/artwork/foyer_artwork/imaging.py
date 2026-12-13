"""Pure image functions for a 1920x1080 TV interface. No network, no files except save_*().

Sizes follow the artwork notes (decoded memory = w x h x 4 bytes):
  full-screen 1920x1080 JPEG q80 (photos and art q82), hero band 1920x620, baked-glass plate 480x270 (pre-blurred),
  still 640x360, poster 400x600, game cover 480x720, square tile 512x512, screenshot 1280x720, logo <= 800x320.

Focus points use CSS object-position semantics: (fx, fy) in 0..1 is the share of the overflow cut from the
left/top, so (0.5, 0.5) is a centred crop and (0.5, 0.8) keeps the lower part. The same pair can be given to
CSS as object-position: fx*100% fy*100%.
"""
import colorsys
import io
import os

from PIL import Image, ImageFilter, ImageOps

from .net import longpath

# Museum masters can exceed Pillow's decompression-bomb guard (about 179 MP); they come from trusted APIs.
Image.MAX_IMAGE_PIXELS = 400_000_000

Image.MAX_IMAGE_PIXELS = 250_000_000  # museum masters reach 15,000 px

SIZES = {
    'full': (1920, 1080), 'wide': (1920, 620), 'plate': (480, 270), 'thumb': (480, 270), 'still': (640, 360),
    'poster': (400, 600), 'cover': (480, 720), 'tile': (512, 512), 'shot': (1280, 720), 'icon': (512, 512),
    'logo': (800, 320), 'artthumb': (640, 360),
}
PLATE_BLUR = 9


def _pixels(im):
    return list(im.get_flattened_data()) if hasattr(im, 'get_flattened_data') else list(im.getdata())


def to_srgb(im):
    """RGB in sRGB: EXIF orientation applied, ICC profile converted when Pillow can, alpha composited on black."""
    im = ImageOps.exif_transpose(im)
    icc = im.info.get('icc_profile')
    if icc and im.mode in ('RGB', 'RGBA', 'CMYK'):
        try:
            from PIL import ImageCms
            src = ImageCms.ImageCmsProfile(io.BytesIO(icc))
            im = ImageCms.profileToProfile(im, src, ImageCms.createProfile('sRGB'), outputMode='RGB')
        except Exception:
            pass
    if im.mode in ('I;16', 'I;16B', 'I;16L', 'I'):
        im = im.point(lambda v: v / 256).convert('L')
    if im.mode in ('RGBA', 'LA', 'PA') or (im.mode == 'P' and 'transparency' in im.info):
        im = im.convert('RGBA')
        bg = Image.new('RGBA', im.size, (0, 0, 0, 255))
        im = Image.alpha_composite(bg, im)
    return im.convert('RGB')


def cover(im, w, h, focus=(0.5, 0.5)):
    """Scale to cover w x h, then crop at the focus point (object-position semantics)."""
    fx, fy = focus
    s = max(w / im.width, h / im.height)
    sw, sh = max(w, round(im.width * s)), max(h, round(im.height * s))
    im = im.resize((sw, sh), Image.LANCZOS, reducing_gap=3.0)
    x = min(max(0, round((sw - w) * fx)), sw - w)
    y = min(max(0, round((sh - h) * fy)), sh - h)
    return im.crop((x, y, x + w, y + h))


def fit_inside(im, w, h, upscale=False):
    """Scale to fit inside w x h, keeping the aspect ratio; never crops. Smaller images stay as they are."""
    s = min(w / im.width, h / im.height)
    if s >= 1 and not upscale:
        return im.copy()
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS, reducing_gap=3.0)


def erase(im, box):
    """Paint over a box (fractions left, top, right, bottom) on a smooth background, such as a tagline on a plain
    sky: each row is filled with a blend of the pixels just left and right of the box, then softened."""
    im = im.convert('RGB').copy()
    l, t, r, b = (round(box[0] * im.width), round(box[1] * im.height), round(box[2] * im.width), round(box[3] * im.height))
    l, r = max(l, 1), min(r, im.width - 2)
    px = im.load()
    for y in range(t, b):
        a, c = px[l - 1, y], px[r + 1, y]
        for x in range(l, r + 1):
            k = (x - l + 1) / (r - l + 2)
            px[x, y] = tuple(round(a[i] * (1 - k) + c[i] * k) for i in range(3))
    pad = 4  # soften row-to-row streaks inside the box only, so nothing outside it is blurred
    region = (max(l - pad, 0), max(t - pad, 0), min(r + 1 + pad, im.width), min(b + pad, im.height))
    soft = im.crop(region).filter(ImageFilter.GaussianBlur(3))
    im.paste(soft.crop((l - region[0], t - region[1], r + 1 - region[0], b - region[1])), (l, t))
    return im


def crop_fraction(im, box):
    """Crop by fractions (left, top, right, bottom) of the image size."""
    l, t, r, b = box
    return im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))


def plate(im, focus=(0.5, 0.5)):
    """The baked-glass plate: a 480x270 pre-blurred copy, moved into place under glass panels, never blurred live."""
    return cover(im, *SIZES['plate'], focus).filter(ImageFilter.GaussianBlur(PLATE_BLUR))


def trim_bars(im, dark=8, spread=24):
    """Remove letterbox bars: rows at the top and bottom that are uniformly near black."""
    g = im.convert('L')
    w, h = g.size

    def is_bar(y):
        row = g.crop((0, y, w, y + 1)).resize((64, 1))
        v = _pixels(row)
        return sum(v) / len(v) < dark and max(v) < spread

    top, bot = 0, h
    while top < h // 3 and is_bar(top):
        top += 1
    while bot > h * 2 // 3 and is_bar(bot - 1):
        bot -= 1
    return im.crop((0, top, w, bot)) if top or bot < h else im


def luminance(c):
    """Perceived brightness 0..1 of an (r, g, b) colour (Rec. 709 weights on gamma-encoded values)."""
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255


def analyse(im):
    """accent (most saturated hue family), lum (mean brightness) and grid (8x4 brightness map, row-major).
    The grid lets the app pick a glass veil from the brightness under each panel."""
    t = im.convert('RGB').resize((64, 36), Image.BILINEAR)
    px = _pixels(t)
    best = (200, 200, 200)
    buckets = {}
    for c in px:
        hh, ss, vv = colorsys.rgb_to_hsv(*(x / 255 for x in c))
        if ss > .35 and vv > .35:
            buckets.setdefault(round(hh * 18) % 18, []).append(c)
    if buckets:
        k = max(buckets, key=lambda b: sum(colorsys.rgb_to_hsv(*(x / 255 for x in c))[1] for c in buckets[b]))
        cs = buckets[k]
        best = tuple(round(sum(c[i] for c in cs) / len(cs)) for i in range(3))
    g = t.resize((8, 4), Image.BOX)
    return {'accent': rgb_hex(best), 'lum': round(sum(luminance(c) for c in px) / len(px), 3),
            'grid': [round(luminance(c), 2) for c in _pixels(g)]}


def rgb_hex(c):
    return '#%02x%02x%02x' % tuple(max(0, min(255, round(v))) for v in c[:3])


def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def relative_luminance(c):
    """WCAG 2 relative luminance of an (r, g, b) or '#rrggbb' colour."""
    if isinstance(c, str):
        c = hex_rgb(c)

    def lin(v):
        v = v / 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = (lin(v) for v in c[:3])
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio(a, b):
    """WCAG 2 contrast ratio between two colours (1..21)."""
    la, lb = relative_luminance(a), relative_luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def dominant_tones(im, n=6):
    """[(share, (r, g, b)), ...] of the n main colours, largest share first (median cut on a small copy)."""
    small = im.convert('RGB')
    small.thumbnail((96, 96))
    q = small.quantize(n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()
    counts = sorted(q.getcolors() or [], reverse=True)
    total = sum(c for c, _ in counts) or 1
    return [(c / total, tuple(pal[i * 3:i * 3 + 3])) for c, i in counts]


def _hls(c):
    return colorsys.rgb_to_hls(*(v / 255 for v in c))


def _from_hls(h, l, s):
    return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, max(0, min(1, l)), max(0, min(1, s))))


def wall_and_ink(im, min_contrast=4.5, target=7.0):
    """Atelier's wall and text colours for a work of art.

    wall: the darkest of the work's dominant tones (each at least 8 % of the picture), taken down to a dark,
          desaturated value, so the wall belongs to the painting without competing with it.
    ink:  a light, slightly tinted colour from the lightest dominant tone, raised until it reads on the wall
          (at least min_contrast, aiming for target). Returns {'wall', 'ink', 'contrast'}.
    """
    tones = dominant_tones(im)
    major = [t for t in tones if t[0] >= 0.08] or tones[:1]
    dark = min(major, key=lambda t: relative_luminance(t[1]))[1]
    light = max(major, key=lambda t: relative_luminance(t[1]))[1]
    h, l, s = _hls(dark)
    wall_l, wall_s = min(max(l * 0.6, 0.09), 0.14), min(s, 0.45) * 0.45
    hi, li, si = _hls(light)
    ink_l, ink_s = 0.86, min(si, 0.35) * 0.45
    wall, ink = _from_hls(h, wall_l, wall_s), _from_hls(hi, ink_l, ink_s)
    while contrast_ratio(wall, ink) < target and ink_l < 0.97:
        ink_l += 0.01
        ink = _from_hls(hi, ink_l, ink_s)
    while contrast_ratio(wall, ink) < min_contrast and wall_l > 0.02:
        wall_l -= 0.01
        wall = _from_hls(h, wall_l, wall_s)
    return {'wall': rgb_hex(wall), 'ink': rgb_hex(ink), 'contrast': round(contrast_ratio(wall, ink), 2)}


def compose_on_wall(work, wall, size=(1920, 1080), safe=96):
    """The work fitted ('contain') inside the safe area and centred on a wall of the given colour, as Atelier
    shows it. Used for the plate and the luminance grid of an artwork; the pack stores the work itself."""
    w, h = size
    frame = Image.new('RGB', size, hex_rgb(wall) if isinstance(wall, str) else wall)
    art = fit_inside(work, w - 2 * safe, h - 2 * safe, upscale=True)
    frame.paste(art, ((w - art.width) // 2, (h - art.height) // 2))
    return frame


def logo_ink(im):
    """Mean brightness (0..1) of a logo's opaque pixels. Below about 0.38 the logo is dark and needs a light
    treatment over dark artwork (the pack's logoDark flag)."""
    im = im.convert('RGBA').resize((96, 40))
    px = [c for c in _pixels(im) if c[3] > 128]
    return sum(luminance(c) for c in px) / max(1, len(px))


def trim_logo(im, box=(800, 320)):
    """Crop a transparent logo to its visible pixels and fit it inside box."""
    im = im.convert('RGBA')
    bb = im.getbbox()
    if bb:
        im = im.crop(bb)
    im.thumbnail(box, Image.LANCZOS)
    return im


def open_image(path):
    """Open and fully load an image file (any path length)."""
    im = Image.open(longpath(path))
    im.load()
    return im


def save_jpeg(im, path, quality=80, subsampling=None):
    """Progressive, optimised JPEG without metadata. subsampling 0 (4:4:4) keeps gradients and text cleaner."""
    lp = longpath(path)
    os.makedirs(os.path.dirname(lp) or '.', exist_ok=True)
    kw = {'quality': quality, 'optimize': True, 'progressive': True}
    if subsampling is not None:
        kw['subsampling'] = subsampling
    im.convert('RGB').save(lp, 'JPEG', **kw)
    return path


def save_png(im, path):
    lp = longpath(path)
    os.makedirs(os.path.dirname(lp) or '.', exist_ok=True)
    im.save(lp, 'PNG', optimize=True)
    return path
