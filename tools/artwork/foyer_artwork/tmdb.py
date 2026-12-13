"""TMDB (api.themoviedb.org v3): film and series metadata, artwork, Egypt watch providers and trailers. PRIVATE.

Terms (read December 2026): non-commercial use; show "This product uses the TMDB API but is not endorsed or
certified by TMDB" with the TMDB logo near the credits; cache data and images for at most six months; TMDB grants
no rights in the images (they belong to the studios). Output goes to a private pack only, never to the repo.

The key is an API key (v3, sent as a query parameter) or a read access token (v4, starts with "eyJ", sent as a
Bearer header). It is held by Client and never printed: errors name only the host and path.
"""
import os
import urllib.parse

from . import net

API = 'https://api.themoviedb.org/3'
IMG = 'https://image.tmdb.org/t/p/'
ATTRIBUTION = 'This product uses the TMDB API but is not endorsed or certified by TMDB.'


class Client:
    def __init__(self, key):
        if not key:
            raise ValueError('TMDB key missing')
        self._key = key

    def __repr__(self):
        return 'tmdb.Client(<key hidden>)'

    def get(self, path, **q):
        headers = {'Accept': 'application/json'}
        if self._key.startswith('eyJ'):
            headers['Authorization'] = 'Bearer ' + self._key
        else:
            q['api_key'] = self._key
        return net.get_json(API + path + '?' + urllib.parse.urlencode(q), headers=headers)

    def search(self, kind, query, year=None):
        q = {'query': query}
        if year:
            q['year' if kind == 'movie' else 'first_air_date_year'] = year
        res = self.get(f'/search/{kind}', **q).get('results') or []
        return res[0]['id'] if res else None

    def details(self, kind, tid, country='EG'):
        """Metadata in Foyer's title shape, plus the image file paths to download and the trailers."""
        d = self.get(f'/{kind}/{int(tid)}', language='en-US',
                     append_to_response='images,watch/providers,translations,videos',
                     include_image_language='en,ar,null', include_video_language='en,ar,null')
        ar = next((t['data'] for t in d.get('translations', {}).get('translations', [])
                   if t.get('iso_639_1') == 'ar' and (t['data'].get('title') or t['data'].get('name') or t['data'].get('overview'))), {})
        im = d.get('images', {})
        backdrops = sorted([b for b in im.get('backdrops', []) if b.get('iso_639_1') is None],
                           key=lambda b: (-b.get('vote_average', 0), -b.get('width', 0))) or im.get('backdrops', [])
        logos = sorted([x for x in im.get('logos', []) if x.get('iso_639_1') == 'en' and x['file_path'].endswith('.png')],
                       key=lambda x: -x.get('vote_average', 0))
        logos_ar = sorted([x for x in im.get('logos', []) if x.get('iso_639_1') == 'ar' and x['file_path'].endswith('.png')],
                          key=lambda x: -x.get('vote_average', 0))
        posters = sorted([p for p in im.get('posters', []) if p.get('iso_639_1') == 'en'],
                         key=lambda p: -p.get('vote_average', 0)) or im.get('posters', [])
        eg = (d.get('watch/providers') or {}).get('results', {}).get(country, {})
        videos = [v for v in (d.get('videos') or {}).get('results', []) if v.get('site') == 'YouTube' and v.get('type') in ('Trailer', 'Teaser')]
        videos.sort(key=lambda v: v.get('published_at') or '', reverse=True)  # newest first, then by preference
        videos.sort(key=lambda v: (v.get('type') != 'Trailer', not v.get('official'), v.get('iso_639_1') not in ('en', None)))
        trailers = [{'key': v['key'], 'site': 'YouTube', 'name': v.get('name'), 'type': v.get('type'), 'official': bool(v.get('official')),
                     'lang': v.get('iso_639_1'), 'published': v.get('published_at'),
                     'url': f'https://www.youtube.com/watch?v={v["key"]}'} for v in videos[:4]]
        x = {
            'kind': kind, 'id': d['id'], 'title': d.get('title') or d.get('name'),
            'titleAr': ar.get('title') or ar.get('name') or None, 'overview': d.get('overview'), 'overviewAr': ar.get('overview') or None,
            'year': (d.get('release_date') or d.get('first_air_date') or '')[:4], 'genres': [g['name'] for g in d.get('genres', [])],
            'runtime': d.get('runtime') or (d.get('episode_run_time') or [None])[0], 'seasons': d.get('number_of_seasons'),
            'vote': d.get('vote_average'), 'original_language': d.get('original_language'),
            f'providers{country}': {t: [p['provider_name'] for p in eg.get(t, [])] for t in ('flatrate', 'rent', 'buy', 'ads')},
            'providersLink': eg.get('link'), 'trailers': trailers, 'trailer': trailers[0]['key'] if trailers else None,
            'tmdbUrl': f'https://www.themoviedb.org/{kind}/{d["id"]}',
        }
        files = {}
        for i, b in enumerate(backdrops[:2], 1):
            files[f'backdrop{i}'] = IMG + 'original' + b['file_path']
        if posters:
            files['poster'] = IMG + 'w780' + posters[0]['file_path']
        if logos:
            files['logo'] = IMG + 'w780' + logos[0]['file_path']
        if logos_ar:
            files['logoAr'] = IMG + 'w780' + logos_ar[0]['file_path']
        return x, files


def download(files, raw_dir):
    """Image files (TMDB image CDN needs no key). Returns {role: local path}."""
    out = {}
    for role, url in files.items():
        ext = os.path.splitext(urllib.parse.urlsplit(url).path)[1] or '.jpg'
        try:
            out[role] = net.download(url, net.versioned(os.path.join(raw_dir, role + ext), url), limit=30 * net.MB)
        except net.FetchError as e:
            print(f'  tmdb image {role}: {e}')
    return out
