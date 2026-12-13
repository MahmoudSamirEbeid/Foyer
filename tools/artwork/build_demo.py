#!/usr/bin/env python3
"""Build Foyer's public demo pack (demo/pack.js and demo/assets/) from tools/artwork/demo-sources.json.

    python tools/artwork/build_demo.py [--raw DIR] [--out demo] [--offline]

Every image comes from an openly licensed original named in the manifest (Blender Studio, the Xiph.org
mirror of the Blender films, Wikimedia Commons, and four museum open-access APIs). The licence each source
reports is checked against the manifest before anything is written. App tiles are drawn by Foyer
(monogram.py). The script also rewrites the demo/ entries of LICENSES/assets.json (one per file) and the
credits list inside the pack, and refuses to finish when a file is over 2 MB or the folder over 25 MB.

Raw downloads are cached in --raw (default .cache/artwork-raw, which git ignores); nothing there is published.
No keys are needed.
"""
import argparse
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True  # no __pycache__ (it would hold local absolute paths) in the repository
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from foyer_artwork import blender, commons, credits, imaging, monogram, museums, net, packjs  # noqa: E402

MAX_FILE = 2 * net.MB
MAX_TOTAL = 25 * net.MB
STAMP = '2026-12-12T08:00:00Z'  # "fetched" time of the sample headlines (fixed, so builds are reproducible)


class BuildError(Exception):
    pass


def ratio_name(w, h):
    for name, r in (('16:9', 16 / 9), ('2:3', 2 / 3), ('1:1', 1.0)):
        if abs(w / h - r) < 0.01:
            return name
    return f'{w}:{h}'


class Builder:
    def __init__(self, manifest, out, raw, fonts, offline=False):
        self.m = manifest
        self.out = out
        self.raw = raw
        self.fonts = fonts
        self.offline = offline
        self.entries = []      # LICENSES/assets.json entries for demo/
        self.cache = {}        # loaded sources by key

    # ---------- sources ----------
    def load(self, spec, work):
        """(RGB image, meta) for a manifest image spec. meta: licence, author, title, date, institution, source."""
        key = json.dumps(spec, sort_keys=True)
        if key in self.cache:
            im, meta = self.cache[key]
            return im.copy(), dict(meta)
        kind = spec['from']
        if kind == 'commons':
            path, info = commons.fetch(spec['file'], os.path.join(self.raw, 'commons'), width=2560)
            lic = info['licence']
            if not credits.is_public_ok(lic):
                raise BuildError(f'{spec["file"]}: licence {info["licenceName"]!r} is not allowed in the public tree')
            if work.get('licence') and work.get('strict') and lic != work['licence']:
                raise BuildError(f'{spec["file"]}: Commons says {lic}, manifest says {work["licence"]}')
            im = imaging.open_image(path)
            meta = {'licence': lic, 'author': spec.get('author') or info['artist'][:120] or work.get('author', ''),
                    'title': spec.get('title') or info.get('objectName') or os.path.splitext(info['file'])[0].replace('_', ' '),
                    'date': spec.get('date') or info.get('date', '')[:10], 'source': info['page'],
                    'origin': 'Wikimedia Commons'}
        elif kind == 'blender':
            path, info = blender.fetch_asset(spec['asset'], os.path.join(self.raw, 'blender'), spec.get('project'))
            if not (info.get('licence') or '').replace(' ', '-').startswith('CC-BY') or 'ND' in (info.get('licence') or ''):
                raise BuildError(f'Blender Studio asset {spec["asset"]}: licence {info.get("licence")!r}')
            im = blender.zip_image(path, spec['member']) if spec.get('member') else imaging.open_image(path)
            meta = {'licence': work['licence'], 'author': work.get('author', 'Blender Foundation'),
                    'title': info.get('title') or work['title']['en'], 'date': work.get('year', ''),
                    'source': info['page'], 'origin': 'Blender Studio'}
            if spec.get('member'):
                meta['title'] = f'{work["title"]["en"]}, frame {os.path.splitext(os.path.basename(spec["member"]))[0]}'
        elif kind == 'url':
            path = blender.fetch_frame(spec['url'], os.path.join(self.raw, 'xiph'))
            im = imaging.open_image(path)
            frame = os.path.splitext(spec['url'].rsplit('/', 1)[-1])[0].rsplit('_', 1)[-1].lstrip('0')
            meta = {'licence': work['licence'], 'author': work.get('author', ''), 'date': work.get('year', ''),
                    'title': f'{work["title"]["en"]}, frame {frame}', 'source': spec['url'], 'origin': 'Xiph.org media mirror'}
        else:
            raise BuildError(f'unknown source type {kind!r}')
        im = imaging.to_srgb(im)
        self.cache[key] = (im, meta)
        return im.copy(), dict(meta)

    # ---------- output ----------
    def emit(self, im, rel, meta, modifications, work=None, quality=80, png=False, subsampling=None):
        """Save an output image (rel to the pack folder) and record its licence entry."""
        path = os.path.join(self.out, rel)
        if png:
            imaging.save_png(im, path)
        else:
            imaging.save_jpeg(im, path, quality=quality, subsampling=subsampling)
        size = os.path.getsize(net.longpath(path))
        if size > MAX_FILE:
            raise BuildError(f'{rel}: {size // 1024} KB is over the 2 MB limit')
        entry = {'path': 'demo/' + rel.replace(os.sep, '/'), 'license': meta['licence'],
                 'attribution': meta.get('notice') or credits.attribution(meta.get('title'), meta.get('author'), meta['licence'],
                                                                          meta.get('date'), meta.get('institution')),
                 'title': meta.get('title', ''), 'author': meta.get('author', '')}
        for k in ('date', 'institution'):
            if meta.get(k):
                entry[k] = meta[k]
        entry['source'] = meta['source']
        url = credits.licence_url(meta['licence'])
        if url:
            entry['licenseUrl'] = url
        entry['modifications'] = modifications
        if work:
            entry['work'] = work.get('name')
            entry['workSource'] = work.get('source')
        self.entries.append(entry)
        return rel.replace(os.sep, '/')

    @staticmethod
    def describe(src, out_size, *, frame=False, note=None, blurred=False, fitted=False, trimmed=False, cropped=False):
        w, h = out_size
        parts = ['frame from the film'] if frame else []
        if trimmed:
            parts.append('letterbox bars removed')
        if note:
            parts.append(note.replace('cropped', 'cropped', 1))
        if fitted:
            parts.append(f'resized to fit {w}×{h}, not cropped')
        else:
            sw, sh = src
            if cropped or abs(sw / sh - w / h) > 0.01:
                parts.append(f'cropped to {ratio_name(w, h)}')
            parts.append(f'resized to {w}×{h}' if (sw, sh) != (w, h) else f'kept at {w}×{h}')
        if blurred:
            parts.append('blurred')
        return ', '.join(parts)

    def prepare(self, spec, work):
        im, meta = self.load(spec, work)
        trimmed = cropped = False
        if spec.get('trim'):
            t = imaging.trim_bars(im)
            trimmed = t.size != im.size
            im = t
        for box in spec.get('erase') or []:
            im = imaging.erase(im, box)
        if spec.get('crop'):
            im = imaging.crop_fraction(im, spec['crop'])
            cropped = True
        meta.update({k: v for k, v in (('notice', work.get('notice')), ('institution', work.get('institution'))) if v})
        return im, meta, {'trimmed': trimmed, 'cropped': cropped, 'note': spec.get('note')}

    # ---------- sections ----------
    def titles(self):
        out = {}
        label = self.m['watchFree']
        for t in self.m['titles']:
            k = t['key']
            work = {'name': t['title']['en'], 'source': t['page']}
            x = {'kind': t['kind'], 'title': t['title']['en'], 'titleAr': t['title']['ar'], 'titleArNote': 'translation by Foyer',
                 'overview': t['overview']['en'], 'overviewAr': t['overview']['ar'], 'year': t['year'], 'genres': t['genres']}
            if t.get('runtime'):
                x['runtime'] = t['runtime']
            for role, spec in t['images'].items():
                im, meta, how = self.prepare(spec, t)
                frame = spec['from'] == 'url' or bool(spec.get('member')) or 'screenshot' in spec.get('file', '').lower()
                focus = tuple(spec.get('focus', (0.5, 0.5)))
                if role == 'backdrop':
                    full = imaging.cover(im, 1920, 1080, focus)
                    x['backdrop'] = self.emit(full, f'assets/titles/{k}-backdrop.jpg', meta,
                                              self.describe(im.size, (1920, 1080), frame=frame, **how), work)
                    x['plate'] = self.emit(imaging.plate(full), f'assets/titles/{k}-plate.jpg', meta,
                                           self.describe(im.size, (480, 270), frame=frame, blurred=True, **how), work)
                    x.update(imaging.analyse(full))
                elif role in ('still', 'still2'):
                    x[role] = self.emit(imaging.cover(im, 640, 360, focus), f'assets/titles/{k}-{role}.jpg', meta,
                                        self.describe(im.size, (640, 360), frame=frame, **how), work, quality=82)
                elif role == 'poster':
                    if frame:
                        how['note'] = 'portrait crop used as a poster (no logo-free poster exists)'
                    else:
                        how['note'] = 'official poster, ' + (spec.get('note') or 'cropped')
                    x['poster'] = self.emit(imaging.cover(im, 400, 600, focus), f'assets/titles/{k}-poster.jpg', meta,
                                            self.describe(im.size, (400, 600), frame=frame, **how), work, quality=84)
            x.update({'licence': credits.licence_name(t['licence']), 'credit': t['notice'], 'source': t['page'],
                      'free': True, 'watchFree': {'url': t['page'], 'label': label}})
            out[k] = x
            print('title', k, flush=True)
        return out

    def games(self):
        out = {}
        for g in self.m['games']:
            k = g['key']
            work = {'name': f'{g["name"]} screenshots', 'source': g['page']}
            x = {'name': g['name'], 'nameAr': g['nameAr'], 'dev': g['dev'], 'released': g['released'], 'version': g['version'],
                 'genres': g['genres'], 'about': g['about']['en'], 'aboutAr': g['about']['ar'], 'page': g['page']}
            imgs = g['images']
            im, meta, how = self.prepare(imgs['hero'], g)
            full = imaging.cover(im, 1920, 1080, tuple(imgs['hero'].get('focus', (0.5, 0.5))))
            x['hero'] = self.emit(full, f'assets/games/{k}-hero.jpg', meta, self.describe(im.size, (1920, 1080), **how), work)
            x['plate'] = self.emit(imaging.plate(full), f'assets/games/{k}-plate.jpg', meta,
                                   self.describe(im.size, (480, 270), blurred=True, **how), work)
            x.update(imaging.analyse(full))
            hero_meta = meta
            im, meta, how = self.prepare(imgs['tile'], g)
            x['tile'] = self.emit(imaging.cover(im, 512, 512, tuple(imgs['tile'].get('focus', (0.5, 0.5)))), f'assets/games/{k}-tile.jpg',
                                  meta, self.describe(im.size, (512, 512), **how), work, quality=84)
            im, meta, how = self.prepare(imgs['cover'], g)
            x['cover'] = self.emit(imaging.cover(im, 480, 720, tuple(imgs['cover'].get('focus', (0.5, 0.5)))), f'assets/games/{k}-cover.jpg',
                                   meta, self.describe(im.size, (480, 720), **how), work, quality=84)
            shots = []
            for i, spec in enumerate(imgs['shots'], 1):
                im, meta, how = self.prepare(spec, g)
                shots.append(self.emit(imaging.cover(im, 1280, 720, tuple(spec.get('focus', (0.5, 0.5)))), f'assets/games/{k}-shot{i}.jpg',
                                       meta, self.describe(im.size, (1280, 720), **how), work, quality=78))
            x['shots'] = shots
            x['licence'] = credits.licence_name(hero_meta['licence'])
            x['source'] = f'Screenshot: {hero_meta["author"]} · {x["licence"]} · {hero_meta["origin"]}'
            out[k] = x
            print('game', k, flush=True)
        return out

    def photos(self):
        out = {}
        for p in self.m['photos']:
            k = p['key']
            spec = {'from': 'commons', 'file': p['file'], **({'author': p['author']} if p.get('author') else {})}
            im, meta, how = self.prepare(spec, p)
            focus = tuple(p.get('focus', (0.5, 0.5)))
            full = imaging.cover(im, 1920, 1080, focus)
            x = {'full': self.emit(full, f'assets/photos/{k}.jpg', meta, self.describe(im.size, (1920, 1080), **how)),
                 'plate': self.emit(imaging.plate(full), f'assets/photos/{k}-plate.jpg', meta,
                                    self.describe(im.size, (480, 270), blurred=True, **how)),
                 'thumb': self.emit(imaging.cover(im, 480, 270, focus), f'assets/photos/{k}-thumb.jpg', meta,
                                    self.describe(im.size, (480, 270), **how), quality=78),
                 'title': p['title']['en'], 'titleAr': p['title']['ar'], 'titleArNote': 'translation by Foyer',
                 'credit': meta['author'], 'licence': credits.licence_name(meta['licence']), 'page': meta['source']}
            x.update(imaging.analyse(full))
            out[k] = x
            print('photo', k, meta['licence'], flush=True)
        return out

    def art(self):
        assets, placards = {}, []
        for a in self.m['art']:
            k = a['key']
            d = museums.lookup(a['museum'], a['id'])
            if d.get('licence') != 'CC0-1.0' or not d.get('image'):
                raise BuildError(f'{a["museum"]} {a["id"]}: not an open-access CC0 image')
            ext = '.jpg'
            path = os.path.join(self.raw, 'museums', f'{a["museum"]}-{str(a["id"]).replace(".", "-")}{ext}')
            hdr = museums.AIC_UA if a['museum'] == 'aic' else None
            net.download(d['image'], path, limit=120 * net.MB, headers=hdr)
            work = imaging.to_srgb(imaging.open_image(path))
            margin = a.get('backgroundCrop')  # only the photograph's backdrop, e.g. a colour chart at its edge; never the work
            if margin:
                work = imaging.crop_fraction(work, margin)
            colours = imaging.wall_and_ink(work)
            meta = {'licence': 'CC0-1.0', 'author': d['artist'] or (d.get('culture') or ''), 'title': d['title'],
                    'date': d.get('date') or '', 'institution': d['collection'], 'source': d['page']}
            full = imaging.fit_inside(work, 1920, 1080)
            thumb = imaging.fit_inside(work, 640, 360)
            wall = imaging.compose_on_wall(work, colours['wall'])
            pre = 'colour chart at the edge of the photograph trimmed (the work itself is whole), ' if margin else ''
            x = {'full': self.emit(full, f'assets/art/{k}.jpg', meta, pre + self.describe(work.size, full.size, fitted=True), quality=84),
                 'thumb': self.emit(thumb, f'assets/art/{k}-thumb.jpg', meta, pre + self.describe(work.size, thumb.size, fitted=True), quality=82),
                 'plate': self.emit(imaging.plate(wall), f'assets/art/{k}-plate.jpg', meta,
                                    'the whole work, resized onto a plain wall colour taken from it, reduced to 480×270 and blurred'),
                 'size': list(full.size)}
            x.update(imaging.analyse(wall))
            x.update({'wall': colours['wall'], 'ink': colours['ink']})
            assets[k] = x
            placards.append({
                'id': k, 'image': k, 'imageCollection': 'art',
                'title': {'en': a['title']['en'], 'ar': a['title']['ar']}, 'arNote': 'translation by Foyer',
                'artist': d['artist'] or None, 'artistDates': d.get('artistDates') or None, 'culture': d.get('culture') or None,
                'date': d.get('date') or None, 'medium': d.get('medium') or None, 'collection': d['collection'],
                'accession': d.get('accession'), 'license': 'CC0-1.0', 'licenseName': 'CC0 1.0', 'source': d['page'],
                'wall': colours['wall'], 'ink': colours['ink'], 'contrast': colours['contrast']})
            print('art', k, colours, flush=True)
        return assets, placards

    def icons(self):
        out, apps = {}, []
        for a in self.m['apps']:
            im = monogram.tile(a['n'][0], a.get('kind', 'video'), self.fonts, initial=a.get('initial'))
            meta = {'licence': 'CC-BY-4.0', 'author': 'Foyer contributors', 'title': f'{a["n"][0]} tile (Foyer monogram)',
                    'source': 'Foyer repository: tools/artwork/foyer_artwork/monogram.py'}
            ikey = a.get('icon') or a['id']
            rel = self.emit(im, f'assets/icons/{ikey}.png', meta,
                            'original Foyer artwork drawn by tools/artwork/foyer_artwork/monogram.py (Bodoni Moda and Readex Pro, OFL)',
                            png=True)
            out[ikey] = {'icon': rel, 'name': a['n'][0], 'by': 'Foyer', 'accent': monogram.accent(a.get('kind', 'video')),
                            'licence': 'CC BY 4.0', 'source': 'Foyer monogram (no service logo)'}
            app = {'id': a['id'], 'n': a['n'], 'icon': ikey, 'cap': a['cap']}
            for f in ('sub', 'kind', 'prov'):
                if a.get(f) and not (f == 'kind' and a[f] != 'input'):
                    app[f] = a[f]
            apps.append(app)
        return out, apps

    def samples(self):
        s = self.m['samples']
        stats = {k: {'sample': True, **v} for k, v in s['gameStats'].items()}
        agenda = [{'sample': True, 'day': 'today', **e} for e in s['agenda']]
        sports = [{'sample': True, 'id': f'm{i}', 'day': 'today', **e} for i, e in enumerate(s['sports'], 1)]
        heads = []
        for h in s['headlines']:
            for lang in ('en', 'ar'):
                heads.append({'sample': True, 'id': f'{h["id"]}-{lang}', 'pair': h['id'], 'source': 'Foyer sample', 'lang': lang,
                              'title': h['title'][lang], 'published': h['published'], 'url': None, 'fetchedAt': STAMP})
        return stats, agenda, sports, heads


def update_licences(path, entries):
    with open(path, encoding='utf-8') as f:
        doc = json.load(f)
    keep = [e for e in doc['entries'] if not str(e.get('path', '')).startswith('demo/')]
    doc['entries'] = keep + entries
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
        f.write('\n')
    return doc['entries']


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--manifest', default=os.path.join(HERE, 'demo-sources.json'))
    ap.add_argument('--out', default=os.path.join(REPO, 'demo'))
    ap.add_argument('--raw', default=os.path.join(REPO, '.cache', 'artwork-raw'), help='download cache (never published)')
    ap.add_argument('--licences', default=os.path.join(REPO, 'LICENSES', 'assets.json'))
    ap.add_argument('--fonts', default=os.path.join(REPO, 'fonts'))
    args = ap.parse_args(argv)
    with open(args.manifest, encoding='utf-8') as f:
        m = json.load(f)

    staging = args.out + '.tmp'
    if os.path.isdir(staging):
        shutil.rmtree(staging)
    b = Builder(m, staging, args.raw, args.fonts)
    titles = b.titles()
    games = b.games()
    photos = b.photos()
    art, artworks = b.art()
    icons, apps = b.icons()
    stats, agenda, sports, heads = b.samples()

    catalogue = {
        'apps': apps, 'featured': m['featured'], 'rows': m['rows'], 'games': m['gamesOrder'], 'library': m['gamesOrder'],
        'photosByDaypart': m['photosByDaypart'], 'arTitles': {}, 'gameFacts': {}, 'provIcons': {},
        'artworks': artworks, 'gameStats': stats, 'agenda': agenda, 'sports': sports, 'headlines': heads,
    }
    pack = {'format': packjs.FORMAT, 'name': 'Foyer demo', 'base': '',
            'about': 'Openly licensed demo content: Blender open movies, open-source games, Wikimedia Commons and NASA '
                     'photographs of Egypt, and CC0 museum works. Every file is listed with its licence in LICENSES/assets.json.',
            'assets': {'games': games, 'titles': titles, 'photos': photos, 'icons': icons, 'art': art},
            'catalogue': catalogue}
    entries = list(b.entries) + [{
        'path': 'demo/pack.js', 'license': 'CC-BY-4.0', 'attribution': 'Foyer contributors (texts and curation); '
        'museum data CC0 from the Art Institute of Chicago, The Met, the Cleveland Museum of Art and the Rijksmuseum',
        'title': 'Foyer demo content pack', 'author': 'Foyer contributors',
        'source': 'Foyer repository: tools/artwork/demo-sources.json',
        'licenseUrl': credits.licence_url('CC-BY-4.0'),
        'modifications': 'generated by tools/artwork/build_demo.py'}]
    all_entries = entries
    if os.path.exists(args.licences):
        with open(args.licences, encoding='utf-8') as f:
            all_entries = [e for e in json.load(f)['entries'] if not str(e.get('path', '')).startswith('demo/')] + entries
    catalogue['credits'] = credits.credits_from_assets([e for e in all_entries if not e['path'].startswith('demo/assets/icons/')])

    problems = packjs.check(pack, staging)
    if problems:
        raise BuildError('pack check failed:\n  ' + '\n  '.join(problems))
    packjs.write(pack, staging, 'Foyer demo pack, generated by tools/artwork/build_demo.py from demo-sources.json. Do not edit by hand.')
    total = packjs.folder_size(staging)
    if total > MAX_TOTAL:
        raise BuildError(f'demo is {total / net.MB:.1f} MB, over the 25 MB budget')
    if os.path.isdir(args.out):
        shutil.rmtree(args.out)
    os.replace(staging, args.out)
    if os.path.exists(args.licences):
        update_licences(args.licences, entries)
    print(f'demo: {len(titles)} titles, {len(games)} games, {len(photos)} photos, {len(art)} artworks, {len(icons)} tiles; '
          f'{len(entries)} files, {total / net.MB:.1f} MB')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (BuildError, net.FetchError) as e:
        print(f'build_demo: {e}', file=sys.stderr)
        sys.exit(1)
