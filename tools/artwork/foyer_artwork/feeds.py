"""RSS headlines for a private pack: BBC News (English and Arabic) and PlayStation.Blog. PRIVATE.

BBC feeds may be shown for personal viewing with the attribution "BBC News" and no BBC logos.
PlayStation.Blog content is for personal viewing under PlayStation's website terms. Neither is redistributed:
items go into catalogue.headlines / catalogue.gamingNews of a private pack only. Only the title, link and date
are kept (no article text, no images).
"""
import datetime as dt
import email.utils
import xml.etree.ElementTree as ET

from . import net

FEEDS = {
    'bbc-en': {'url': 'https://feeds.bbci.co.uk/news/rss.xml', 'source': 'BBC News', 'lang': 'en'},
    'bbc-ar': {'url': 'https://feeds.bbci.co.uk/arabic/rss.xml', 'source': 'BBC News', 'lang': 'ar'},
    'psblog': {'url': 'https://blog.playstation.com/feed/', 'source': 'PlayStation.Blog', 'lang': 'en'},
    'psplus': {'url': 'https://blog.playstation.com/tag/playstation-plus/feed/', 'source': 'PlayStation.Blog', 'lang': 'en',
               'tag': 'PlayStation Plus'},
}


def _iso(text):
    if not text:
        return None
    try:
        d = email.utils.parsedate_to_datetime(text.strip())
    except (TypeError, ValueError):
        return text.strip()
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone.utc)
    return d.astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def parse(xml_bytes):
    """[(title, link, pubDate ISO)] from RSS 2.0 bytes, in feed order."""
    root = ET.fromstring(xml_bytes)
    out = []
    for item in root.iter('item'):
        title = (item.findtext('title') or '').strip()
        link = (item.findtext('link') or '').strip()
        if title and link:
            out.append((title, link, _iso(item.findtext('pubDate'))))
    return out


def items(feed_id, limit, now=None):
    """The latest `limit` items of a feed in Foyer's headline shape."""
    f = FEEDS[feed_id]
    _, data = net.fetch(f['url'], headers={'Accept': 'application/rss+xml, application/xml'})
    fetched = (now or dt.datetime.now(dt.timezone.utc)).strftime('%Y-%m-%dT%H:%M:%SZ')
    rows = sorted(parse(data), key=lambda r: r[2] or '', reverse=True)[:limit]
    out = []
    for title, link, published in rows:
        x = {'source': f['source'], 'title': title, 'published': published, 'url': link, 'lang': f['lang'], 'fetchedAt': fetched,
             'feed': feed_id}
        if f.get('tag'):
            x['tag'] = f['tag']
        out.append(x)
    return out
