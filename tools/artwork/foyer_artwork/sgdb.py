"""SteamGridDB (API v2): community-made game heroes, square tiles, covers and logos. PRIVATE.

Terms: personal, non-commercial use; the art is made by community members from copyrighted games, so it never
enters the public repository. Credit the uploader ("Hero art: <name> · SteamGridDB"). The key is a Bearer token
held by Client and never printed.
"""
import os
import urllib.parse

from . import net

API = 'https://www.steamgriddb.com/api/v2'
NOFUN = {'nsfw': 'false', 'humor': 'false', 'epilepsy': 'false', 'types': 'static'}
KINDS = {
    'hero': ('heroes', {'dimensions': '3840x1240,1920x620'}),
    'logo': ('logos', {'mimes': 'image/png'}),
    'cover': ('grids', {'dimensions': '600x900'}),
    'square': ('grids', {'dimensions': '1024x1024,512x512'}),
}


class Client:
    def __init__(self, key):
        if not key:
            raise ValueError('SteamGridDB key missing')
        self._key = key

    def __repr__(self):
        return 'sgdb.Client(<key hidden>)'

    def get(self, path, **q):
        url = API + path + ('?' + urllib.parse.urlencode(q) if q else '')
        return net.get_json(url, headers={'Authorization': 'Bearer ' + self._key})

    def find(self, name):
        """(game id, SteamGridDB name) for a title, or (None, None)."""
        data = self.get('/search/autocomplete/' + urllib.parse.quote(name)).get('data') or []
        return (data[0]['id'], data[0]['name']) if data else (None, None)

    def best(self, game_id, kind, pin=None):
        """The pinned image of a kind (pin: its id, or its file name without extension), else the highest-scored
        static one, as {url, author, id}, or None."""
        coll, q = KINDS[kind]
        items = self.get(f'/{coll}/game/{int(game_id)}', **NOFUN, **q).get('data') or []
        items.sort(key=lambda x: (-(x.get('score') or 0), -(x.get('upvotes') or 0)))
        if not items:
            return None
        pinned = [x for x in items if pin and (str(x.get('id')) == str(pin) or pinned_name(x.get('url')) == str(pin))]
        if pin and not pinned:
            print(f'  sgdb {kind}: pinned image {pin} not listed any more; using the highest-scored one')
        it = (pinned or items)[0]
        return {'url': it['url'], 'author': (it.get('author') or {}).get('name'), 'id': it['id']}


def pinned_name(url):
    """The file name of a SteamGridDB image URL without its extension: a stable way to pin one image."""
    return os.path.splitext(os.path.basename(urllib.parse.urlsplit(url or '').path))[0]


def download(picks, raw_dir):
    out = {}
    for kind, it in picks.items():
        if not it:
            continue
        ext = os.path.splitext(urllib.parse.urlsplit(it['url']).path)[1] or '.png'
        try:
            out[kind] = net.download(it['url'], net.versioned(os.path.join(raw_dir, kind + ext), it['url']), limit=30 * net.MB)
        except net.FetchError as e:
            print(f'  sgdb {kind}: {e}')
    return out
