#!/usr/bin/env python3
"""Build a PRIVATE content pack for your own TV from a catalogue of what you watch and play.

    python tools/artwork/build_pack.py [--catalogue private/catalogue.json] [--out private/] [--keys keys.env]

Sources: TMDB (films and series, Egypt watch providers, trailers, Arabic titles), SteamGridDB and the Steam
store (game art), the iTunes Search API (app icons), Wikimedia Commons (photos), four museum APIs (CC0 art),
BBC News and PlayStation.Blog RSS (headlines). Most of this art is copyrighted or trademarked and licensed
for personal use only: the output is for your own TV and must never be committed or shared. private/ and
keys.env are ignored by Git, and tools/check-public-tree.mjs fails if either appears in the tree.

Keys (TMDB=, SGDB=) are read from keys.env (repository root, or --keys PATH) and passed straight to the HTTP
calls; they are never printed or written anywhere. See tools/artwork/README.md and catalogue.example.json.
"""
import argparse
import datetime as dt
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True  # no __pycache__ (it would hold local absolute paths) in the repository
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from foyer_artwork import (commons, credits, feeds, imaging, itunes, keys as keyfile, museums, net,  # noqa: E402
                           packjs, sgdb, steam, tmdb)

TMDB_LICENCE = 'Studio-owned artwork via the TMDB API (non-commercial, attribution, cache at most six months). Private pack only.'
# Sized for a 1080p TV seen from 2-3 m: JPEG qualities per image kind (progressive, 4:2:0), logos fitted to the
# largest box the app draws them in (.logo: 640 x 190 px), icons at 256 px (drawn at 40-160 px).
QUALITY = {'backdrop': 76, 'hero': 76, 'wide': 74, 'plate': 70, 'still': 78, 'poster': 80, 'tile': 80, 'cover': 80,
           'shot': 76, 'icon': 88, 'photo': 80, 'thumb': 76, 'art': 82, 'artThumb': 80}
LOGO_BOX = (640, 200)
ICON_SIZE = 256
CURATION = ('featured', 'rows', 'games', 'library', 'photosByDaypart', 'arTitles', 'gameFacts', 'provIcons')


def log(*a):
    print(*a, flush=True)


class Pack:
    def __init__(self, cat, out, raw, keys, country):
        self.cat, self.out, self.raw, self.country = cat, out, raw, country
        self.assets = {'games': {}, 'titles': {}, 'photos': {}, 'icons': {}, 'art': {}}
        self.tmdb = tmdb.Client(keys['TMDB']) if keys.get('TMDB') else None
        self.sgdb = sgdb.Client(keys['SGDB']) if keys.get('SGDB') else None
        self.used = set()  # sources actually used, for the credits screen

    def path(self, *parts):
        return os.path.join(self.out, 'assets', *parts)

    def rel(self, p):
        return os.path.relpath(p, self.out).replace(os.sep, '/')

    def jpg(self, im, *parts, q=80):
        return self.rel(imaging.save_jpeg(im, self.path(*parts), quality=q))

    def logo(self, src, *parts):
        im = imaging.trim_logo(imaging.open_image(src).convert('RGBA'), LOGO_BOX)
        p = imaging.save_png(im, self.path(*parts))
        return self.rel(p), [im.width, im.height], imaging.logo_ink(im) < 0.38

    # ---------- films and series ----------
    def titles(self):
        if not self.cat.get('titles'):
            return
        if not self.tmdb:
            log('titles: no TMDB key in keys.env, skipped')
            return
        for t in self.cat['titles']:
            kind = t.get('kind', 'movie')
            tid = t.get('tmdb') or self.tmdb.search(kind, t['search'], t.get('year'))
            if not tid:
                log('title not found:', t.get('search'))
                continue
            key = t.get('key') or f'{kind}-{tid}'
            try:
                x, files = self.tmdb.details(kind, tid, self.country)
            except net.FetchError as e:
                log('title', key, 'failed:', e)
                continue
            local = tmdb.download(files, os.path.join(self.raw, 'tmdb', key))
            if 'backdrop1' in local:
                im = imaging.to_srgb(imaging.open_image(local['backdrop1']))
                full = imaging.cover(im, 1920, 1080)
                x['backdrop'] = self.jpg(full, 'titles', key, 'backdrop.jpg', q=QUALITY['backdrop'])
                x['plate'] = self.jpg(imaging.plate(full), 'titles', key, 'plate.jpg', q=QUALITY['plate'])
                x['still'] = self.jpg(imaging.cover(im, 640, 360), 'titles', key, 'still.jpg', q=QUALITY['still'])
                x.update(imaging.analyse(full))
            if 'backdrop2' in local:
                x['still2'] = self.jpg(imaging.cover(imaging.to_srgb(imaging.open_image(local['backdrop2'])), 640, 360), 'titles', key, 'still2.jpg', q=QUALITY['still'])
            if 'poster' in local:
                x['poster'] = self.jpg(imaging.cover(imaging.to_srgb(imaging.open_image(local['poster'])), 400, 600), 'titles', key, 'poster.jpg', q=QUALITY['poster'])
            if 'logo' in local:
                x['logo'], x['logoSize'], x['logoDark'] = self.logo(local['logo'], 'titles', key, 'logo.png')
            if 'logoAr' in local:
                x['logoAr'], x['logoArSize'], _ = self.logo(local['logoAr'], 'titles', key, 'logo-ar.png')
            if t.get('titleAr'):
                x['titleAr'] = t['titleAr']
            x['source'], x['licence'] = 'TMDB', TMDB_LICENCE
            self.assets['titles'][key] = x
            self.used.add('tmdb')
            log('title', key, '|', x['title'], '| EG:', x[f'providers{self.country}']['flatrate'], '| trailers:', len(x['trailers']))

    # ---------- games ----------
    def games(self):
        for g in self.cat.get('games', []):
            key = g['key']
            x = {'name': g.get('name') or key}
            raw = os.path.join(self.raw, 'games', key)
            got = {}
            if g.get('steam') is True:  # find the Steam app by name
                try:
                    hits = steam.search(g['name'])
                    g = dict(g, steam=hits[0][0]) if hits else dict(g, steam=None)
                    log('game', key, 'Steam match:', hits[0][1] if hits else None)
                except net.FetchError as e:
                    log('game', key, 'steam search:', e)
                    g = dict(g, steam=None)
            if g.get('steam'):
                try:
                    facts = steam.details(g['steam'])
                    shots = facts.pop('screens')
                    x.update({k: v for k, v in facts.items() if v})
                    x['source'] = 'Steam store (publisher artwork)'
                    x['licence'] = 'Publisher-owned. Private pack only; not for redistribution.'
                    got.update(steam.download(g['steam'], os.path.join(raw, 'steam'), shots))
                    self.used.add('steam')
                except net.FetchError as e:
                    log('game', key, 'steam:', e)
            picks = {}
            if self.sgdb and g.get('sgdb', g.get('name')) and g.get('sgdb') is not False:
                try:
                    gid, _ = self.sgdb.find(g.get('sgdb') or g['name'])
                    if gid:
                        pins = g.get('sgdbPins') or {}
                        for kind in ('hero', 'logo', 'cover', 'square'):
                            picks[kind] = self.sgdb.best(gid, kind, pins.get(kind))
                        sg = sgdb.download(picks, os.path.join(raw, 'sgdb'))
                        for kind, p in sg.items():
                            got.setdefault('sg_' + kind, p)
                        if picks.get('hero'):
                            self.used.add('sgdb')
                except net.FetchError as e:
                    log('game', key, 'sgdb:', e)
            if 'source' not in x:
                x['source'] = 'SteamGridDB (community uploads)'
                x['licence'] = 'Personal, non-commercial use. Private pack only.'
            # hero: an explicit choice, else Steam's library hero, else SteamGridDB's, else the first screenshot
            hero_src, hero_from = None, None
            if g.get('hero') and got.get(g['hero']):  # 'shot2', 'sg_hero', 'hero' ...
                hero_src = got[g['hero']]
                hero_from = 'screenshot' if g['hero'].startswith('shot') else 'sgdb' if g['hero'] == 'sg_hero' else 'library_hero'
            elif got.get('hero'):
                hero_src, hero_from = got['hero'], 'library_hero'
            elif got.get('sg_hero'):
                hero_src, hero_from = got['sg_hero'], 'sgdb'
            elif got.get('shot1'):
                hero_src, hero_from = got['shot1'], 'screenshot'
            if hero_src:
                im = imaging.trim_bars(imaging.to_srgb(imaging.open_image(hero_src)))
                full = imaging.cover(im, 1920, 1080)
                x['hero'] = self.jpg(full, 'games', key, 'hero.jpg', q=QUALITY['hero'])
                x['wide'] = self.jpg(imaging.cover(im, 1920, 620), 'games', key, 'wide.jpg', q=QUALITY['wide'])
                x['plate'] = self.jpg(imaging.plate(full), 'games', key, 'plate.jpg', q=QUALITY['plate'])
                x['tile'] = self.jpg(imaging.cover(im, 512, 512), 'games', key, 'tile.jpg', q=QUALITY['tile'])
                x.update(imaging.analyse(full))
                x['heroFrom'] = hero_from
            if got.get('sg_square'):
                x['tile'] = self.jpg(imaging.cover(imaging.to_srgb(imaging.open_image(got['sg_square'])), 512, 512), 'games', key, 'tile.jpg', q=QUALITY['tile'])
            cover_src = got.get('cover') or got.get('cover1x') or got.get('sg_cover')
            if cover_src:
                x['cover'] = self.jpg(imaging.cover(imaging.to_srgb(imaging.open_image(cover_src)), 480, 720), 'games', key, 'cover.jpg', q=QUALITY['cover'])
            logo_src = got.get('logo') or got.get('sg_logo')
            if logo_src:
                x['logo'], x['logoSize'], x['logoDark'] = self.logo(logo_src, 'games', key, 'logo.png')
            shots = [self.jpg(imaging.cover(imaging.trim_bars(imaging.to_srgb(imaging.open_image(got[f'shot{i}']))), 1280, 720), 'games', key, f'shot{i}.jpg', q=QUALITY['shot'])
                     for i in range(1, 5) if got.get(f'shot{i}')]
            if shots:
                x['shots'] = shots
            if picks:  # the hero credit only when the hero shown is SteamGridDB's (the app prints "Hero art: <name> · SteamGridDB")
                x['credits'] = {k: (v or {}).get('author') for k, v in picks.items() if v and (k != 'hero' or x.get('heroFrom') == 'sgdb')}
            self.assets['games'][key] = x
            log('game', key, '|', x['name'], '| hero from', x.get('heroFrom'), '| logo', bool(x.get('logo')), '| shots', len(shots))

    # ---------- app icons ----------
    def icons(self):
        # app tiles, plus icons used only for provider badges (catalogue "icons": [{id, itunes}])
        for a in self.cat.get('apps', []) + self.cat.get('icons', []):
            q = a.get('itunes')
            if not q:
                continue
            q = {'term': q} if isinstance(q, str) else q
            try:
                hit = itunes.find(q.get('term', ''), q.get('country', self.country.lower()), q.get('seller', ''), q.get('bundle'))
                if not hit:
                    log('icon', a['id'], 'not found')
                    continue
                p = itunes.download(hit, os.path.join(self.raw, 'itunes'), a.get('icon') or a['id'])
            except net.FetchError as e:
                log('icon', a['id'], e)
                continue
            im = imaging.to_srgb(imaging.open_image(p))
            if q.get('inset'):  # only trims the App Store padding; the mark itself is never altered or recoloured
                i = round(im.width * q['inset'])
                im = im.crop((i, i, im.width - i, im.height - i))
            ikey = a.get('icon') or a['id']
            self.assets['icons'][ikey] = {
                'icon': self.jpg(im.resize((ICON_SIZE, ICON_SIZE), imaging.Image.LANCZOS), 'icons', ikey + '.jpg', q=QUALITY['icon']),
                'name': hit['name'], 'by': hit['seller'], 'accent': imaging.analyse(im)['accent'],
                'source': 'App Store listing icon (iTunes Search API)', 'licence': 'Trademark of its owner. Private pack only.'}
            self.used.add('itunes')
            log('icon', ikey, '|', hit['name'], '|', hit['seller'])

    # ---------- photos ----------
    def photos(self):
        for p in self.cat.get('photos', []):
            key = p['key']
            try:
                path, info = commons.fetch(p['commons'], os.path.join(self.raw, 'commons'), width=2560)
            except net.FetchError as e:
                log('photo', key, e)
                continue
            if not credits.is_public_ok(info['licence']):
                log('photo', key, 'skipped: licence', info['licenceName'])
                continue
            im = imaging.to_srgb(imaging.open_image(path))
            focus = tuple(p.get('focus', (0.5, 0.5)))
            full = imaging.cover(im, 1920, 1080, focus)
            title = p.get('title') or {}
            x = {'full': self.jpg(full, 'photos', key + '.jpg', q=QUALITY['photo']), 'plate': self.jpg(imaging.plate(full), 'photos', key + '-plate.jpg', q=QUALITY['plate']),
                 'thumb': self.jpg(imaging.cover(im, 480, 270, focus), 'photos', key + '-thumb.jpg', q=QUALITY['thumb']),
                 'credit': (p.get('author') or info['artist'].split('\n')[0])[:80], 'licence': credits.licence_name(info['licence']),
                 'page': info['page'], 'title': title.get('en') or info['file'].replace('_', ' ').rsplit('.', 1)[0]}
            if title.get('ar'):
                x['titleAr'] = title['ar']
            x.update(imaging.analyse(full))
            self.assets['photos'][key] = x
            self.used.add('commons')
            log('photo', key, info['licence'])

    # ---------- museum art ----------
    def art(self):
        out = []
        for a in self.cat.get('art', []):
            key = a['key']
            try:
                d = museums.lookup(a['museum'], a['id'])
                if d.get('licence') != 'CC0-1.0' or not d.get('image'):
                    log('art', key, 'skipped: not open access')
                    continue
                path = os.path.join(self.raw, 'museums', f'{a["museum"]}-{str(a["id"]).replace(".", "-")}.jpg')
                net.download(d['image'], path, limit=120 * net.MB, headers=museums.AIC_UA if a['museum'] == 'aic' else None)
            except net.FetchError as e:
                log('art', key, e)
                continue
            work = imaging.to_srgb(imaging.open_image(path))
            if a.get('backgroundCrop'):  # only the photograph's backdrop, e.g. a colour chart at its edge; never the work
                work = imaging.crop_fraction(work, a['backgroundCrop'])
            colours = imaging.wall_and_ink(work)
            wall = imaging.compose_on_wall(work, colours['wall'])
            full = imaging.fit_inside(work, 1920, 1080)
            x = {'full': self.jpg(full, 'art', key + '.jpg', q=QUALITY['art']), 'thumb': self.jpg(imaging.fit_inside(work, 640, 360), 'art', key + '-thumb.jpg', q=QUALITY['artThumb']),
                 'plate': self.jpg(imaging.plate(wall), 'art', key + '-plate.jpg', q=QUALITY['plate']), 'size': list(full.size),
                 'wall': colours['wall'], 'ink': colours['ink']}
            x.update(imaging.analyse(wall))
            self.assets['art'][key] = x
            title = a.get('title') or {}
            out.append({'id': key, 'image': key, 'imageCollection': 'art',
                        'title': {'en': title.get('en') or d['title'], 'ar': title.get('ar')},
                        'arNote': 'translation by Foyer' if title.get('ar') else None,
                        'artist': d['artist'] or None, 'artistDates': d.get('artistDates') or None, 'culture': d.get('culture') or None,
                        'date': d.get('date') or None, 'medium': d.get('medium') or None, 'collection': d['collection'],
                        'accession': d.get('accession'), 'license': 'CC0-1.0', 'licenseName': 'CC0 1.0', 'source': d['page'],
                        'wall': colours['wall'], 'ink': colours['ink'], 'contrast': colours['contrast']})
            self.used.add('museums')
            log('art', key, colours)
        return out

    # ---------- feeds ----------
    def news(self):
        out = {}
        for field in ('headlines', 'gamingNews'):
            rows = []
            for f in (self.cat.get('feeds') or {}).get(field, []):
                try:
                    rows += feeds.items(f['feed'], f.get('limit', 6))
                    self.used.add(feeds.FEEDS[f['feed']]['source'])
                except (net.FetchError, ValueError, SyntaxError) as e:
                    log('feed', f['feed'], e)
            out[field] = rows
            log(field, len(rows))
        return out

    def credits(self, art_rows):
        rows = []
        if 'tmdb' in self.used:
            rows.append({'title': 'Film and series data and images', 'author': 'TMDB', 'licence': None,
                         'licenceName': 'TMDB API terms', 'source': 'https://www.themoviedb.org/', 'line': tmdb.ATTRIBUTION})
        if 'sgdb' in self.used:
            names = sorted({n for g in self.assets['games'].values() for n in (g.get('credits') or {}).values() if n})
            rows.append({'title': 'Game artwork', 'author': ', '.join(names), 'licence': None, 'licenceName': 'SteamGridDB community uploads',
                         'source': 'https://www.steamgriddb.com/'})
        if 'steam' in self.used:
            rows.append({'title': 'Game artwork and facts', 'author': 'the games’ publishers', 'licence': None,
                         'licenceName': 'Steam store, personal use', 'source': 'https://store.steampowered.com/'})
        if 'itunes' in self.used:
            rows.append({'title': 'App icons', 'author': 'their owners (trademarks)', 'licence': None, 'licenceName': 'App Store listings',
                         'source': 'https://apps.apple.com/'})
        for k, p in self.assets['photos'].items():
            rows.append({'title': p['title'], 'author': p['credit'], 'licence': p['licence'], 'licenceName': p['licence'], 'source': p['page']})
        for w in art_rows:
            rows.append({'title': w['title']['en'], 'author': w['artist'] or w.get('culture') or '', 'licence': 'CC0-1.0',
                         'licenceName': 'CC0 1.0', 'source': w['source']})
        for src in ('BBC News', 'PlayStation.Blog'):
            if src in self.used:
                rows.append({'title': 'Headlines', 'author': src, 'licence': None, 'licenceName': 'personal viewing',
                             'source': 'https://www.bbc.com/news' if src == 'BBC News' else 'https://blog.playstation.com/'})
        return rows + [dict(credits.OPEN_METEO)]


def samples(cat):
    s = cat.get('samples') or {}
    stats = {k: {'sample': True, **v} for k, v in (s.get('gameStats') or {}).items()}
    agenda = [{'sample': True, 'day': 'today', **e} for e in s.get('agenda', [])]
    sports = [{'sample': True, 'id': f'm{i}', 'day': 'today', **e} for i, e in enumerate(s.get('sports', []), 1)]
    return stats, agenda, sports


def prune(pack, out):
    """Delete files under out/assets that the pack no longer refers to (left by an earlier build); returns the count."""
    used = set()
    def walk(v):
        if isinstance(v, str) and v.startswith('assets/'):
            used.add(os.path.normcase(os.path.normpath(os.path.join(out, v))))
        elif isinstance(v, dict):
            for x in v.values():
                walk(x)
        elif isinstance(v, list):
            for x in v:
                walk(x)
    walk(pack['assets'])
    gone = 0
    for d, _, fs in os.walk(net.longpath(os.path.join(out, 'assets'))):
        for f in fs:
            full = os.path.join(d, f)
            plain = full[4:] if full.startswith('\\\\?\\') else full
            if os.path.normcase(os.path.normpath(plain)) not in used:
                os.remove(full)
                gone += 1
    return gone


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--catalogue', default=os.path.join(REPO, 'private', 'catalogue.json'))
    ap.add_argument('--out', default=os.path.join(REPO, 'private'))
    ap.add_argument('--keys', default=os.environ.get('FOYER_KEYS_FILE') or keyfile.default_path(REPO))
    ap.add_argument('--raw', default=os.path.join(REPO, '.cache', 'artwork-raw'), help='download cache (private, never published)')
    ap.add_argument('--name', default=None)
    args = ap.parse_args(argv)
    out = os.path.abspath(args.out)
    if os.path.commonpath([out, os.path.abspath(REPO)]) == os.path.abspath(REPO) and \
            os.path.relpath(out, REPO).replace(os.sep, '/').split('/')[0] not in ('private',):
        sys.exit('build_pack: --out must be private/ or a folder outside the repository (the pack is not publishable)')
    with open(args.catalogue, encoding='utf-8') as f:
        cat = json.load(f)
    k = keyfile.load(args.keys)
    log('keys present:', keyfile.summary(k))
    country = cat.get('country', 'EG')
    p = Pack(cat, out, args.raw, k, country)
    p.titles()
    p.games()
    p.icons()
    p.photos()
    art_rows = p.art()
    news = p.news()
    stats, agenda, sports = samples(cat)

    curation = cat.get('curation') or {}
    catalogue = {'apps': [{f: v for f, v in a.items() if f not in ('itunes',)} for a in cat.get('apps', [])]}
    for a in catalogue['apps']:
        if a.get('icon') and a['icon'] not in p.assets['icons']:
            a['icon'] = None
    for f in CURATION:
        if f in curation:
            catalogue[f] = curation[f]
    catalogue.update({'artworks': art_rows, 'gameStats': stats, 'agenda': agenda, 'sports': sports,
                      'headlines': news['headlines'], 'gamingNews': news['gamingNews'], 'credits': p.credits(art_rows)})
    built = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    pack = {'format': packjs.FORMAT, 'name': args.name or cat.get('name') or 'Private pack', 'base': '', 'private': True,
            'builtAt': built, 'country': country, 'assets': p.assets, 'catalogue': catalogue}
    stale = prune(pack, out)
    if stale:
        log('removed', stale, 'files left by an earlier build')
    problems = packjs.check(pack, out)
    for x in problems:
        log('check:', x)
    packjs.write(pack, out, f'PRIVATE Foyer content pack built {built} by tools/artwork/build_pack.py. Personal use only: '
                            'contains copyrighted and trademarked art; never commit or share. TMDB data: refresh within six months.')
    log(f'pack: {len(p.assets["titles"])} titles, {len(p.assets["games"])} games, {len(p.assets["icons"])} icons, '
        f'{len(p.assets["photos"])} photos, {len(p.assets["art"])} artworks; {packjs.folder_size(out) / net.MB:.1f} MB; '
        f'{len(problems)} problems')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
