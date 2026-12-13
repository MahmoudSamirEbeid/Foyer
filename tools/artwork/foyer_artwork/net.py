"""HTTP for the artwork tools.

One generic User-Agent, a minimum gap between requests to the same host, retries on 429 and 5xx (honouring
Retry-After), a size limit on every response, and a download cache on disk.

Keys never appear in anything this module prints or raises: error messages name the host and path only,
never the query string, and callers pass keys in headers wherever the service allows it.
"""
import hashlib
import json
import os
import random
import time
import urllib.error
import urllib.parse
import urllib.request

UA = 'FoyerPrototype/0.1 (personal TV launcher prototype)'
MB = 1024 * 1024

# Seconds between two requests to the same host. Wikimedia asks bots to be gentle; museum APIs allow far more.
PACE = {
    'commons.wikimedia.org': 2.0, 'upload.wikimedia.org': 1.0, 'api.artic.edu': 1.0, 'www.artic.edu': 1.0,
    'collectionapi.metmuseum.org': 0.5, 'images.metmuseum.org': 0.5, 'openaccess-api.clevelandart.org': 0.5,
    'studio.blender.org': 1.2, 'media.xiph.org': 0.5, 'api.themoviedb.org': 0.3, 'image.tmdb.org': 0.2,
    'www.steamgriddb.com': 0.4, 'store.steampowered.com': 1.5, 'itunes.apple.com': 1.0, 'feeds.bbci.co.uk': 1.0,
    'blog.playstation.com': 2.0,
}
_last = {}


def longpath(p):
    """Absolute path that Windows accepts beyond 260 characters (extended-length prefix); unchanged elsewhere."""
    if os.name != 'nt' or not p:
        return p
    p = os.path.abspath(p)
    if len(p) < 240 or p.startswith('\\\\?\\'):
        return p
    return '\\\\?\\' + p


class FetchError(Exception):
    """A request failed. The message never contains a query string."""

    def __init__(self, message, status=None):
        super().__init__(message)
        self.status = status


def where(url):
    """host/path of a URL, for messages: never the query, which may carry a key."""
    u = urllib.parse.urlsplit(url)
    return f'{u.netloc}{u.path}'


def _pace(host):
    gap = PACE.get(host, 0.6)
    wait = _last.get(host, 0) + gap - time.monotonic()
    if wait > 0:
        time.sleep(wait)
    _last[host] = time.monotonic()


def fetch(url, headers=None, limit=40 * MB, timeout=60, retries=4):
    """GET a URL. Returns (content_type, bytes). Raises FetchError."""
    host = urllib.parse.urlsplit(url).netloc
    hdr = {'User-Agent': UA, 'Accept-Encoding': 'identity'}
    hdr.update(headers or {})
    for attempt in range(retries + 1):
        _pace(host)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=hdr), timeout=timeout) as r:
                data = r.read(limit + 1)
                if len(data) > limit:
                    raise FetchError(f'{where(url)}: larger than {limit // MB} MB')
                return r.headers.get('Content-Type', ''), data
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < retries:
                try:
                    wait = int(e.headers.get('Retry-After') or 0)
                except ValueError:
                    wait = 0
                time.sleep(min(max(wait, 3 * 2 ** attempt), 90) + random.random())  # honour Retry-After, capped
                continue
            raise FetchError(f'{where(url)}: HTTP {e.code}', e.code) from None
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if attempt < retries:
                time.sleep(3 * 2 ** attempt)
                continue
            reason = getattr(e, 'reason', e)
            raise FetchError(f'{where(url)}: {type(reason).__name__}') from None
    raise FetchError(f'{where(url)}: gave up')


def get_json(url, headers=None, **kw):
    ct, data = fetch(url, dict({'Accept': 'application/json'}, **(headers or {})), **kw)
    try:
        return json.loads(data.decode('utf-8'))
    except ValueError:
        raise FetchError(f'{where(url)}: not JSON ({ct.split(";")[0]})') from None


def get_text(url, headers=None, **kw):
    ct, data = fetch(url, headers, **kw)
    return data.decode('utf-8', 'replace')


def versioned(path, url):
    """path with a short hash of url before the extension, so a cached file is reused only for the same URL
    (a role name such as "hero.png" alone would keep serving last month's pick)."""
    stem, ext = os.path.splitext(path)
    return f'{stem}-{hashlib.md5(url.encode()).hexdigest()[:8]}{ext}'


def download(url, path, limit=60 * MB, expect=('image/',), headers=None, refresh=False):
    """Download to path unless it is already there. Checks the content type. Returns path."""
    lp = longpath(path)
    if os.path.exists(lp) and os.path.getsize(lp) and not refresh:
        return path
    ct, data = fetch(url, headers, limit=limit, timeout=180)
    if expect and not any(ct.startswith(e) for e in expect):
        raise FetchError(f'{where(url)}: unexpected content type {ct.split(";")[0]}')
    os.makedirs(os.path.dirname(lp), exist_ok=True)
    with open(lp + '.part', 'wb') as f:
        f.write(data)
    os.replace(lp + '.part', lp)
    return path


def cached_json(path, produce, max_age_days=None):
    """Read JSON from path, or call produce() and store its result there."""
    lp = longpath(path)
    if os.path.exists(lp):
        if max_age_days is None or time.time() - os.path.getmtime(lp) < max_age_days * 86400:
            with open(lp, encoding='utf-8') as f:
                return json.load(f)
    value = produce()
    os.makedirs(os.path.dirname(lp), exist_ok=True)
    with open(lp, 'w', encoding='utf-8') as f:
        json.dump(value, f, ensure_ascii=False, indent=1)
    return value
