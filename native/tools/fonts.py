"""Converts the web app's fonts (fonts/*.woff2, Google Fonts subsets, SIL OFL 1.1) into TrueType files for Qt.

Qt 5.12 on the TV draws a variable font only at its default instance (Saira's default is Thin) and cannot use
WOFF2, so every weight a theme uses is cut as a static instance, and each family's latin, latin-ext and arabic
subsets are merged into one file per weight and style. The fonts keep their names (none of them has a Reserved
Font Name, which the script checks) and their licence text travels with them.

Usage:  python -E -P native/tools/fonts.py [out-dir]      (default .cache/native/fonts; needs fontTools and brotli)
Writes  <out>/<Family>-<weight>[i].ttf, <out>/OFL-<family>.txt and <out>/fonts.json:
        {"format": "foyer-fonts/1", "families": {"Readex Pro": ["ReadexPro-400.ttf", ...]}}
"""
import json
import os
import re
import sys
import tempfile

from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'fonts')
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.cache', 'native', 'fonts'))

# The weights the four themes use (styles/*.css and themes/*/theme.json). Other axes are pinned:
# Bodoni Moda's optical size to 48, its look at clock and title sizes; Saira at its normal width.
CUTS = {
    'Readex Pro': {'normal': [300, 400, 500, 600]},
    'Bodoni Moda': {'normal': [400, 500], 'italic': [400, 500], 'pin': {'opsz': 48}},
    'Saira': {'normal': [400, 500, 600, 700], 'pin': {'wdth': 100}},
    'Alexandria': {'normal': [400, 500, 700]},
    'Amiri': {'normal': [400, 700], 'italic': [400]},
    'Aref Ruqaa': {'normal': [400, 700]},
}
LICENCE = {'Readex Pro': 'readexpro', 'Bodoni Moda': 'bodonimoda', 'Saira': 'saira', 'Alexandria': 'alexandria',
           'Amiri': 'amiri', 'Aref Ruqaa': 'arefruqaa'}


def faces():
    """(family, style, (wmin, wmax), file) for every @font-face in fonts.css"""
    css = open(os.path.join(SRC, 'fonts.css'), encoding='utf-8').read()
    for block in re.findall(r'@font-face\s*{([^}]*)}', css):
        fam = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        style = re.search(r'font-style:\s*(\w+)', block).group(1)
        w = [int(x) for x in re.search(r'font-weight:\s*([\d ]+);', block).group(1).split()]
        url = re.search(r'url\(([^)]+)\)', block).group(1)
        yield fam, style, (w[0], w[-1]), url


def name_family(font, family, weight, italic):
    """Give the cut the family's own name, with the weight and style Qt groups by."""
    style = {400: 'Regular', 700: 'Bold'}.get(weight, str(weight)) if not italic else ('Italic' if weight == 400 else f'{weight} Italic')
    name = font['name']
    for rec in list(name.names):
        if rec.nameID in (1, 2, 4, 6, 16, 17, 21, 22, 25):
            name.removeNames(nameID=rec.nameID)
    ps = re.sub(r'[^A-Za-z0-9]', '', family) + '-' + re.sub(r'[^A-Za-z0-9]', '', style)
    for nid, val in ((1, family), (2, style), (4, f'{family} {style}'), (6, ps), (16, family), (17, style)):
        name.setName(val, nid, 3, 1, 0x409)
    os2 = font['OS/2']
    os2.usWeightClass = weight
    os2.fsSelection = (os2.fsSelection & ~0b1100001) | (0b1 if italic else 0) | (0b100000 if weight == 700 and not italic else 0) | (0 if italic or weight == 700 else 0b1000000)
    font['head'].macStyle = (0b10 if italic else 0) | (0b1 if weight == 700 else 0)
    if 'STAT' in font:
        del font['STAT']


def check_licence_text(text, path, family):
    for m in re.finditer(r'Reserved Font Names?\s+([^.\n]+)', text):
        reserved = [x.strip(' "\'') for x in re.split(r',|\band\b', m.group(1))]
        if any(r.lower() == family.lower() for r in reserved):
            sys.exit(f'{path}: "{family}" is a Reserved Font Name; a converted copy may not keep it')


def check_licence(font, path, family):
    """A converted font is a Modified Version under the OFL: it may not use a Reserved Font Name. Aref Ruqaa reserves
    "EURM10" (the Euler font it draws on), not its own name, so only the family's own name is refused."""
    text = ' '.join(filter(None, (font['name'].getDebugName(0), font['name'].getDebugName(13))))
    for m in re.finditer(r'Reserved Font Names?\s+([^.\n]+)', text):
        reserved = [x.strip(' "\'') for x in re.split(r',|\band\b', m.group(1))]
        if any(r.lower() == family.lower() for r in reserved):
            sys.exit(f'{path}: "{family}" is a Reserved Font Name; a converted copy may not keep it')


def main():
    os.makedirs(OUT, exist_ok=True)
    by = {}
    for fam, style, wr, url in faces():
        by.setdefault((fam, style), []).append((wr, os.path.join(SRC, url)))
    families, total = {}, 0
    with tempfile.TemporaryDirectory() as tmp:
        for fam, cut in CUTS.items():
            for style in ('normal', 'italic'):
                for weight in cut.get(style, []):
                    parts = []
                    for (lo, hi), path in by.get((fam, style), []):
                        if not lo <= weight <= hi:
                            continue
                        f = TTFont(path)
                        check_licence(f, path, fam)
                        if 'fvar' in f:
                            axes = {a.axisTag: a.defaultValue for a in f['fvar'].axes}
                            axes.update(cut.get('pin', {}))
                            axes['wght'] = weight
                            f = instancer.instantiateVariableFont(f, {k: v for k, v in axes.items() if k in {a.axisTag for a in f['fvar'].axes}})
                        f.flavor = None
                        p = os.path.join(tmp, f'{len(parts)}-{os.path.basename(path)}.ttf')
                        f.save(p)
                        parts.append(p)
                    if not parts:
                        sys.exit(f'no source for {fam} {style} {weight}')
                    # Arabic first, so shared glyphs (digits, punctuation) come from the subset that shapes Arabic
                    parts.sort(key=lambda p: 0 if '-arabic-' in p else 1)
                    merged = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
                    name_family(merged, fam, weight, style == 'italic')
                    out = f"{re.sub(r'[^A-Za-z]', '', fam)}-{weight}{'i' if style == 'italic' else ''}.ttf"
                    merged.save(os.path.join(OUT, out))
                    size = os.path.getsize(os.path.join(OUT, out))
                    total += size
                    families.setdefault(fam, []).append(out)
                    print(f'font {out} {size // 1024} KB from {len(parts)} subsets')
            lic = os.path.join(ROOT, 'LICENSES', 'fonts', f'{LICENCE[fam]}-OFL.txt')
            check_licence_text(open(lic, encoding='utf-8').read().split('\n\n')[0], lic, fam)
            with open(lic, 'rb') as s, open(os.path.join(OUT, f'OFL-{LICENCE[fam]}.txt'), 'wb') as d:
                d.write(s.read())
    with open(os.path.join(OUT, 'fonts.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'format': 'foyer-fonts/1', 'families': families}, f, indent=1)
        f.write('\n')
    print(f'fonts {sum(len(v) for v in families.values())} files, {total / 1048576:.1f} MB')


if __name__ == '__main__':
    main()
