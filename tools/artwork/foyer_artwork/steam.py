"""Steam store: game facts and publisher library art (hero, logo, 600x900 cover, screenshots). Keyless. PRIVATE.

The art belongs to the publishers; Foyer uses it only in a private pack on your own TV. The store API is
rate-limited (about 200 requests per five minutes), so requests are paced.
"""
import os
import urllib.parse

from . import net

HOSTS = ('https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{id}/{f}',
         'https://cdn.cloudflare.steamstatic.com/steam/apps/{id}/{f}')
LIBRARY = {'hero': 'library_hero.jpg', 'logo': 'logo.png', 'cover': 'library_600x900_2x.jpg', 'cover1x': 'library_600x900.jpg',
           'header': 'header.jpg'}


def search(term, cc='US'):
    """[(appid, name)] for a store search."""
    d = net.get_json('https://store.steampowered.com/api/storesearch/?' + urllib.parse.urlencode({'term': term, 'l': 'english', 'cc': cc}))
    return [(i['id'], i['name']) for i in d.get('items', [])]


def details(appid, cc='US'):
    """Facts in Foyer's game shape (name, genres, dev, pub, released, about, store) plus screenshot URLs."""
    d = net.get_json(f'https://store.steampowered.com/api/appdetails?appids={int(appid)}&cc={cc}&l=english')
    info = (d.get(str(appid)) or {}).get('data') or {}
    if not info:
        raise net.FetchError(f'Steam app {appid}: no store data')
    return {
        'name': info.get('name'), 'genres': [g['description'] for g in info.get('genres', [])],
        'dev': (info.get('developers') or [None])[0], 'pub': (info.get('publishers') or [None])[0],
        'released': (info.get('release_date') or {}).get('date'), 'about': info.get('short_description'),
        'store': f'https://store.steampowered.com/app/{int(appid)}/',
        'screens': [s['path_full'] for s in info.get('screenshots', [])[:6]],
    }


def download(appid, raw_dir, shots=()):
    """Library art and up to four screenshots. Returns {role: local path}."""
    out = {}
    for role, f in LIBRARY.items():
        for h in HOSTS:
            try:
                out[role] = net.download(h.format(id=int(appid), f=f), os.path.join(raw_dir, f), limit=20 * net.MB)
                break
            except net.FetchError:
                continue
    for i, u in enumerate(list(shots)[:4], 1):
        try:
            out[f'shot{i}'] = net.download(u, net.versioned(os.path.join(raw_dir, f'shot{i}.jpg'), u), limit=20 * net.MB)
        except net.FetchError as e:
            print(f'  steam shot {i}: {e}')
    return out
