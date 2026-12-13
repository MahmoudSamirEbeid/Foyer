"""Open-access museum works: placard data, licence status and an image URL, from four public APIs (no keys).

  aic    Art Institute of Chicago  api.artic.edu; CC0 images through IIIF, at most 1686 px wide for public
         domain works. AIC asks for the caption "Artist. Title, Date. The Art Institute of Chicago."
  met    The Met                   collectionapi.metmuseum.org v1 objects; search must use /v1.1/search
         (the old /v1/search was retired on 1 Oct 2026 and returns 410). CC0 when isPublicDomain is true.
  cma    Cleveland Museum of Art   openaccess-api.clevelandart.org; CC0 when share_license_status is "CC0".
  rijks  Rijksmuseum               data.rijksmuseum.nl Linked Art search and objects; IIIF images (iiif.micr.io).

Every function returns the same shape:
  {museum, id, accession, title, artist, artistDates, date, medium, collection, page, image, licence, publicDomain}
licence is an SPDX id (CC0-1.0) or None when the work is not openly licensed; callers must refuse those.
"""
import re
import urllib.parse

from . import net

AIC_UA = {'AIC-User-Agent': net.UA}


def _split_artist(display):
    """'Eugène Fromentin (French, 1820-1876)' -> ('Eugène Fromentin', 'French, 1820–1876')."""
    if not display:
        return '', ''
    first = display.split('\n')[0].strip()
    m = re.match(r'^(.*?)\s*\((.*)\)\s*$', first)
    if m:
        return m.group(1).strip(), m.group(2).replace('-', '–').strip()
    return first, ''


def aic(object_id, width=1686):
    fields = 'id,title,image_id,artist_display,artist_title,date_display,medium_display,is_public_domain,main_reference_number,thumbnail,place_of_origin'
    d = net.get_json(f'https://api.artic.edu/api/v1/artworks/{int(object_id)}?fields={fields}', headers=AIC_UA)['data']
    artist, dates = _split_artist(d.get('artist_display'))
    image = f'https://www.artic.edu/iiif/2/{d["image_id"]}/full/{width},/0/default.jpg' if d.get('image_id') else None
    pd = bool(d.get('is_public_domain'))
    return {'museum': 'aic', 'id': d['id'], 'accession': d.get('main_reference_number'), 'title': d.get('title'),
            'artist': artist or d.get('artist_title') or '', 'artistDates': dates, 'date': d.get('date_display'),
            'medium': d.get('medium_display'), 'collection': 'The Art Institute of Chicago',
            'page': f'https://www.artic.edu/artworks/{d["id"]}', 'image': image, 'publicDomain': pd,
            'licence': 'CC0-1.0' if pd else None, 'size': [(d.get('thumbnail') or {}).get('width'), (d.get('thumbnail') or {}).get('height')]}


def met(object_id):
    d = net.get_json(f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{int(object_id)}')
    pd = bool(d.get('isPublicDomain'))
    bio = (d.get('artistDisplayBio') or '').strip()
    return {'museum': 'met', 'id': d['objectID'], 'accession': d.get('accessionNumber'), 'title': d.get('title'),
            'artist': d.get('artistDisplayName') or '', 'artistDates': bio, 'date': d.get('objectDate'),
            'medium': d.get('medium'), 'collection': 'The Metropolitan Museum of Art', 'page': d.get('objectURL'),
            'image': d.get('primaryImage') or None, 'publicDomain': pd, 'licence': 'CC0-1.0' if pd else None,
            'culture': d.get('culture') or ', '.join(x for x in (d.get('city'), d.get('country')) if x) or d.get('period') or '',
            'period': d.get('period'), 'dynasty': d.get('dynasty')}


def met_search(query, **filters):
    """Object ids for a query through /v1.1/search (offset/limit paging, at most 500 per page)."""
    q = {'q': query, 'hasImages': 'true', **filters}
    d = net.get_json('https://collectionapi.metmuseum.org/public/collection/v1.1/search?' + urllib.parse.urlencode(q))
    return d.get('objectIDs') or []


def cma(id_or_accession, size='print'):
    d = net.get_json(f'https://openaccess-api.clevelandart.org/api/artworks/{urllib.parse.quote(str(id_or_accession))}')['data']
    cc0 = d.get('share_license_status') == 'CC0'
    creators = d.get('creators') or []
    artist, dates = _split_artist(creators[0].get('description')) if creators else ('', '')
    if len(creators) > 1:
        artist = ' and '.join(_split_artist(c.get('description'))[0] for c in creators[:2])
        dates = ''
    img = (d.get('images') or {}).get(size) or (d.get('images') or {}).get('web') or {}
    return {'museum': 'cma', 'id': d.get('id'), 'accession': d.get('accession_number'), 'title': d.get('title'),
            'artist': artist, 'artistDates': dates, 'date': d.get('creation_date'), 'medium': d.get('technique'),
            'collection': 'The Cleveland Museum of Art', 'page': d.get('url'), 'image': img.get('url'),
            'publicDomain': cc0, 'licence': 'CC0-1.0' if cc0 else None, 'culture': ', '.join(d.get('culture') or []),
            'size': [img.get('width'), img.get('height')]}


def _labels(node, out):
    if isinstance(node, dict):
        if node.get('_label'):
            out.append(node['_label'])
        for v in node.values():
            _labels(v, out)
    elif isinstance(node, list):
        for v in node:
            _labels(v, out)
    return out


def rijks(object_number, width=2560):
    ld = {'Accept': 'application/ld+json'}
    s = net.get_json('https://data.rijksmuseum.nl/search/collection?' + urllib.parse.urlencode({'objectNumber': object_number}), headers=ld)
    items = s.get('orderedItems') or []
    if not items:
        raise net.FetchError(f'Rijksmuseum: {object_number} not found')
    oid = items[0]['id']
    o = net.get_json(oid, headers=ld)
    title = ''
    for n in o.get('identified_by', []):
        if n.get('type') == 'Name' and any('300388277' in (lang.get('id') or '') for lang in n.get('language', [])):
            title = title or n.get('content') or ''
    image, pd = None, False
    for s_ in o.get('subject_of', []) or []:
        for dobj in s_.get('digitally_carried_by', []) or []:
            for ap in dobj.get('access_point', []) or []:
                if 'iiif' in (ap.get('id') or ''):
                    image = ap['id']
            if any('public domain' in lab.lower() for lab in _labels(dobj.get('referred_to_by', []), [])):
                pd = True
    if image:
        image = re.sub(r'/full/[^/]+/0/default\.jpg$', f'/full/{width},/0/default.jpg', image)
    en = '300388277'  # AAT: English

    def english(nodes, aat):
        for n in nodes or []:
            if any(aat in (c.get('id') or '') for c in n.get('classified_as', [])) and \
                    any(en in (lang.get('id') or '') for lang in n.get('language') or []):
                return n.get('content') or ''
        return ''
    prod = o.get('produced_by') or {}
    artist = ''
    for part in prod.get('part', []) or []:
        line = english(part.get('referred_to_by'), '300435416')  # "painter: Hendrick Avercamp (signed by artist)"
        if line and not artist:
            artist = re.sub(r'\s*\(.*\)$', '', line.split(':', 1)[-1]).strip()
    date = ''
    for n in (prod.get('timespan') or {}).get('identified_by', []) or []:
        if any(en in (lang.get('id') or '') for lang in n.get('language') or []):
            date = n.get('content') or ''
    medium = english(o.get('referred_to_by'), '300435429')
    return {'museum': 'rijks', 'id': oid, 'accession': object_number, 'title': title, 'artist': artist, 'artistDates': '',
            'date': date, 'medium': medium, 'collection': 'Rijksmuseum, Amsterdam', 'page': f'https://www.rijksmuseum.nl/en/collection/{object_number}', 'record': oid, 'image': image,
            'publicDomain': pd, 'licence': 'CC0-1.0' if pd else None}


LOOKUP = {'aic': aic, 'met': met, 'cma': cma, 'rijks': rijks}


def lookup(museum, ident):
    return LOOKUP[museum](ident)
