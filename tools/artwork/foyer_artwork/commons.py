"""Wikimedia Commons: file metadata (licence, author, credit) from the MediaWiki API, and the file itself.

Commons serves thumbnails only at its standard widths (e.g. 1280, 1920, 2560, 3840) or at the original's own
width; other widths fail with HTTP 400. Original files are rate-limited hard for automated clients (HTTP 429 with
a ten-minute Retry-After after a handful of requests), so this module always downloads a thumbnail: at the
requested width, or at the original width when the original is narrower.
"""
import html
import json
import os
import re
import urllib.parse

from . import credits, net

API = 'https://commons.wikimedia.org/w/api.php?'
STANDARD_WIDTHS = (960, 1280, 1920, 3840)  # 2560 is refused (HTTP 400) for downscaling


def thumb_widths(original_width, wanted):
    """Widths to try, best first: the smallest standard width that covers `wanted`, the original's own width,
    then smaller standard widths. The thumbnail service refuses other widths with HTTP 400."""
    out = [w for w in (1920, 3840) if wanted <= w <= original_width][:1]
    if original_width <= 3840:
        out.append(original_width)
    out += [w for w in (3840, 1920, 1280, 960) if w < original_width]
    return list(dict.fromkeys(out))


def thumb_width(original_width, wanted):
    return thumb_widths(original_width, wanted)[0]


def _strip(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()


def thumb_url(original, width):
    """upload.wikimedia.org/wikipedia/commons/a/ab/Name.jpg -> .../thumb/a/ab/Name.jpg/<width>px-Name.jpg"""
    u = urllib.parse.urlsplit(original)
    m = re.match(r'^(/wikipedia/commons)/([0-9a-f])/([0-9a-f]{2})/([^/]+)$', u.path)
    if not m:
        return original
    base, a, ab, name = m.groups()
    return f'{u.scheme}://{u.netloc}{base}/thumb/{a}/{ab}/{name}/{width}px-{name}'


def file_info(title, width=None):
    """Metadata for File:<title>. width asks for a thumbnail of that standard width."""
    title = title.replace(' ', '_')
    if title.startswith('File:'):
        title = title[5:]
    q = {'action': 'query', 'titles': 'File:' + title, 'prop': 'imageinfo', 'format': 'json',
         'iiprop': 'url|size|mime|extmetadata', 'iiextmetadatafilter':
         'LicenseShortName|LicenseUrl|Artist|Credit|DateTimeOriginal|ObjectName|AttributionRequired|Attribution|UsageTerms|Copyrighted'}
    if width:
        q['iiurlwidth'] = width
    d = net.get_json(API + urllib.parse.urlencode(q))
    page = next(iter(d['query']['pages'].values()))
    if 'imageinfo' not in page:
        raise net.FetchError(f'Commons: File:{title} not found')
    ii = page['imageinfo'][0]
    if width and (ii.get('width') or 0) <= width and ii.get('url') and not ii.get('mime', '').endswith(('svg+xml', 'tiff')):
        ii['thumburl'] = thumb_url(ii['url'], thumb_width(ii['width'], width))  # through the thumbnail service
    em = {k: v.get('value') for k, v in ii.get('extmetadata', {}).items()}
    name = _strip(em.get('LicenseShortName'))
    return {
        'file': title, 'page': ii.get('descriptionurl'), 'original': ii.get('url'),
        'url': ii.get('thumburl') or ii.get('url'), 'width': ii.get('width'), 'height': ii.get('height'),
        'mime': ii.get('mime'), 'licenceName': name, 'licence': credits.spdx_from_name(name),
        'licenceUrl': em.get('LicenseUrl'), 'artist': _strip(em.get('Artist')), 'credit': _strip(em.get('Credit'))[:300],
        'attributionText': _strip(em.get('Attribution')), 'date': _strip(em.get('DateTimeOriginal'))[:40],
        'objectName': _strip(em.get('ObjectName')), 'attributionRequired': em.get('AttributionRequired'),
    }


def fetch(title, raw_dir, width=2560):
    """Download File:<title> (a standard-width thumbnail, or the original when smaller) into raw_dir.
    Returns (path, info). The metadata is cached beside the file as <name>.json."""
    safe = re.sub(r'[^A-Za-z0-9._-]+', '_', os.path.splitext(title)[0])[:40]  # short: Windows path limits
    meta_path = os.path.join(raw_dir, safe + '.json')
    info = net.cached_json(meta_path, lambda: file_info(title, width))
    if info.get('original') and info.get('width') and not info.get('mime', '').endswith(('svg+xml', 'tiff')):
        urls = [thumb_url(info['original'], w) for w in thumb_widths(info['width'], width)]
    else:
        urls = [info['url']]
    last = None
    for url in urls:
        ext = os.path.splitext(urllib.parse.urlsplit(url).path)[1].lower() or '.jpg'
        if ext not in ('.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'):
            ext = '.jpg'
        path = os.path.join(raw_dir, safe + ext)
        try:
            net.download(url, path)
            return path, info
        except net.FetchError as e:
            if e.status not in (400, 404):
                raise
            last = e
    if info.get('original'):
        path = os.path.join(raw_dir, safe + os.path.splitext(urllib.parse.urlsplit(info['original']).path)[1].lower())
        net.download(info['original'], path)  # no thumbnail at all: the original (rate-limited, slow)
        return path, info
    raise last


def search(terms, limit=20):
    """File titles matching a search (namespace 6), for exploring; not used by the build."""
    q = {'action': 'query', 'list': 'search', 'srsearch': terms, 'srnamespace': 6, 'srlimit': limit, 'format': 'json'}
    d = net.get_json(API + urllib.parse.urlencode(q))
    return [r['title'][5:] for r in d['query']['search']]


def dumps(info):
    return json.dumps(info, ensure_ascii=False)
