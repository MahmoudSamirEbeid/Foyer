"""App icons from Apple's public iTunes Search API (keyless). PRIVATE.

App icons are their owners' trademarks. Foyer only resizes them for a private pack: it never recolours, crops
into or redraws a mark (Apple, Google, Spotify and Amazon forbid altering their marks).
"""
import os
import urllib.parse

from . import net


def find(term, country='eg', seller='', bundle=None):
    """The App Store app for a term: {name, seller, bundle, store, art} or None. With bundle (its bundle id, the
    most reliable pin) the app is looked up directly; otherwise the search result from that seller is used."""
    if bundle:
        res = net.get_json('https://itunes.apple.com/lookup?' + urllib.parse.urlencode({'bundleId': bundle, 'country': country})).get('results') or []
        hit = next((r for r in res if r.get('bundleId') == bundle), None)
    else:
        q = {'term': term, 'entity': 'software', 'country': country, 'limit': 8}
        res = net.get_json('https://itunes.apple.com/search?' + urllib.parse.urlencode(q)).get('results') or []
        hit = pick(res, term, seller)
    if not hit:
        return None
    return {'name': hit.get('trackName'), 'seller': hit.get('sellerName'), 'bundle': hit.get('bundleId'),
            'store': (hit.get('trackViewUrl') or '').split('?')[0],
            'art': (hit.get('artworkUrl512') or hit.get('artworkUrl100') or '').replace('512x512bb', '1024x1024bb')}


def pick(results, term, seller=''):
    """The result whose publisher matches seller and whose name contains the term's first word. With a seller
    given, no match means None: the first result is often another publisher's app with a similar name."""
    first = term.split()[0].lower()
    by = lambda r: ((r.get('sellerName') or '') + ' ' + (r.get('artistName') or '')).lower()
    hit = next((r for r in results if seller.lower() in by(r) and first in (r.get('trackName') or '').lower()), None)
    if hit or seller:
        return hit
    return results[0] if results else None


def download(hit, raw_dir, name):
    ext = '.png' if hit['art'].endswith('.png') else '.jpg'
    return net.download(hit['art'], net.versioned(os.path.join(raw_dir, name + ext), hit['art']), limit=10 * net.MB)
