"""Write a content pack (pack.js, format foyer-pack/1) and check that it is self-consistent."""
import json
import os

from .net import longpath

FORMAT = 'foyer-pack/1'
# Fields that hold asset paths: the loader in src/services/catalogue.js resolves these against the pack folder.
PATH_FIELDS = ('hero', 'wide', 'plate', 'tile', 'cover', 'logo', 'logoAr', 'shots', 'full', 'thumb', 'icon',
               'backdrop', 'still', 'still2', 'poster')
COLLECTIONS = ('games', 'titles', 'photos', 'icons', 'art')


def paths_of(item):
    for f in PATH_FIELDS:
        v = item.get(f)
        for p in (v if isinstance(v, list) else [v]):
            if isinstance(p, str) and p:
                yield f, p


def check(pack, folder=None):
    """Problems as strings: wrong format, missing files, and catalogue entries that name a missing key."""
    out = []
    if pack.get('format') != FORMAT:
        out.append(f'format is {pack.get("format")!r}, expected {FORMAT!r}')
    assets, cat = pack.get('assets', {}), pack.get('catalogue', {})
    base = os.path.join(folder, pack.get('base') or '') if folder else None
    for kind, coll in assets.items():
        for key, item in coll.items():
            for f, p in paths_of(item):
                if base and not os.path.isfile(longpath(os.path.join(base, p))):
                    out.append(f'assets.{kind}.{key}.{f}: missing file {p}')
    titles, games, photos, icons = (assets.get(k, {}) for k in ('titles', 'games', 'photos', 'icons'))
    art = assets.get('art', {})

    def need(where, keys, coll, name):
        for k in keys:
            if k not in coll:
                out.append(f'catalogue.{where}: {name} {k!r} does not exist')
    need('featured', cat.get('featured', []), titles, 'title')
    for r in cat.get('rows', []):
        need(f'rows.{r.get("id")}', r.get('items', []), titles, 'title')
    need('games', cat.get('games', []), games, 'game')
    need('library', cat.get('library', []), games, 'game')
    for part, keys in (cat.get('photosByDaypart') or {}).items():
        need(f'photosByDaypart.{part}', keys, photos, 'photo')
    for a in cat.get('apps', []):
        if a.get('icon'):
            need(f'apps.{a.get("id")}.icon', [a['icon']], icons, 'icon')
    for p, k in (cat.get('provIcons') or {}).items():
        need(f'provIcons.{p}', [k], icons, 'icon')
    need('arTitles', (cat.get('arTitles') or {}).keys(), titles, 'title')
    need('gameFacts', (cat.get('gameFacts') or {}).keys(), games, 'game')
    need('gameStats', (cat.get('gameStats') or {}).keys(), games, 'game')
    for w in cat.get('artworks', []):
        coll = assets.get(w.get('imageCollection', 'art'), {})
        need(f'artworks.{w.get("id")}', [w.get('image')], coll, 'image')
    return out


def write(pack, folder, comment):
    """Write folder/pack.js. comment goes into the first line (no secrets, no local paths)."""
    os.makedirs(folder, exist_ok=True)
    body = json.dumps(pack, ensure_ascii=False, indent=1)
    path = os.path.join(folder, 'pack.js')
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(f'/* {comment} */\nwindow.FOYER_PACK = {body};\n')
    return path


def read(path):
    """Read a pack.js written by Foyer's tools (a JSON object after 'window.FOYER_PACK =')."""
    with open(path, encoding='utf-8') as f:
        text = f.read()
    start = text.index('window.FOYER_PACK')
    body = text[text.index('=', start) + 1:].strip()
    if body.endswith(';'):
        body = body[:-1]
    return json.loads(body)


def folder_size(folder):
    return sum(os.path.getsize(longpath(os.path.join(d, f))) for d, _, fs in os.walk(longpath(folder)) for f in fs)
