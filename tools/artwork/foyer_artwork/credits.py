"""Licence names, attribution lines and the on-screen credits list.

Licences are SPDX identifiers (CC-BY-4.0, CC0-1.0, ...). Public-domain works without a dedication use
LicenseRef-PublicDomain.
"""
import re

PUBLIC_DOMAIN = 'LicenseRef-PublicDomain'

_NAMES = {
    'CC0-1.0': 'CC0 1.0', PUBLIC_DOMAIN: 'Public domain', 'OFL-1.1': 'SIL OFL 1.1', 'Apache-2.0': 'Apache 2.0',
}
_URLS = {
    'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
    PUBLIC_DOMAIN: 'https://creativecommons.org/publicdomain/mark/1.0/',
    'OFL-1.1': 'https://openfontlicense.org/',
    'Apache-2.0': 'https://www.apache.org/licenses/LICENSE-2.0',
}

OPEN_METEO = {
    'title': 'Weather data', 'author': 'Open-Meteo.com', 'licence': 'CC-BY-4.0', 'licenceName': 'CC BY 4.0',
    'source': 'https://open-meteo.com/', 'line': 'Weather data by Open-Meteo.com (CC BY 4.0)',
}


def spdx_from_name(name):
    """Map a licence name as Wikimedia Commons or a museum writes it ('CC BY-SA 3.0', 'Public domain', 'CC0')
    to SPDX. Returns None for anything not recognised, including non-commercial and no-derivatives licences,
    which never enter a public pack."""
    if not name:
        return None
    n = name.strip().lower().replace('_', ' ')
    if n in ('cc0', 'cc0 1.0', 'cc-zero', 'cc0 1.0 universal'):
        return 'CC0-1.0'
    if n.startswith('public domain') or n in ('pd', 'no restrictions', 'pdm') or n.startswith('pd-'):
        return PUBLIC_DOMAIN
    m = re.fullmatch(r'cc[ -]by(-sa)?[ -](\d\.\d)(?: ([a-z]{2}))?', n)
    if m:
        if m.group(3):  # ported licences (e.g. CC BY-SA 2.0 de) keep their jurisdiction
            return f'CC-BY{"-SA" if m.group(1) else ""}-{m.group(2)}-{m.group(3).upper()}'
        return f'CC-BY{"-SA" if m.group(1) else ""}-{m.group(2)}'
    return None


def licence_name(spdx):
    """'CC-BY-SA-3.0' -> 'CC BY-SA 3.0'."""
    if spdx in _NAMES:
        return _NAMES[spdx]
    m = re.fullmatch(r'CC-BY(-SA)?-(\d\.\d)(?:-([A-Z]{2}))?', spdx or '')
    if m:
        return f'CC BY{"-SA" if m.group(1) else ""} {m.group(2)}' + (f' {m.group(3)}' if m.group(3) else '')
    return spdx or ''


def licence_url(spdx):
    if spdx in _URLS:
        return _URLS[spdx]
    m = re.fullmatch(r'CC-BY(-SA)?-(\d\.\d)(?:-([A-Z]{2}))?', spdx or '')
    if m:
        kind = 'by-sa' if m.group(1) else 'by'
        return f'https://creativecommons.org/licenses/{kind}/{m.group(2)}/' + (f'{m.group(3).lower()}/' if m.group(3) else '')
    return None


def is_public_ok(spdx):
    """Licences the public demo pack accepts: public domain, CC0, CC BY and CC BY-SA (no NC, no ND, no GPL art)."""
    return spdx in (PUBLIC_DOMAIN, 'CC0-1.0') or bool(re.fullmatch(r'CC-BY(-SA)?-\d\.\d(-[A-Z]{2})?', spdx or ''))


def needs_attribution(spdx):
    return spdx not in (PUBLIC_DOMAIN, 'CC0-1.0')


def attribution(title=None, author=None, spdx=None, date=None, institution=None):
    """One credit line: 'Title (date) · Author · Institution · CC BY 4.0'. Empty parts are left out."""
    head = f'{title} ({date})' if title and date else (title or '')
    return ' · '.join(p for p in (head, author, institution, licence_name(spdx)) if p)


def _font_title(path):
    m = re.match(r'fonts/([A-Za-z]+)', path)
    return f'{re.sub(r"(?<=[a-z])(?=[A-Z])", " ", m.group(1))} typeface' if m else path


def credits_from_assets(entries, extra=(OPEN_METEO,)):
    """The credits screen list from LICENSES/assets.json entries: one row per distinct work (several files made
    from one source share a row), demo media first, then fonts, then runtime data credits.
    Each row: {title, author, licence, licenceName, source}."""
    rows, seen = [], set()
    for e in entries:
        path = e.get('path', '')
        spdx = e.get('license')
        # 'work' groups the files made from one work (a film's frames and poster, a game's screenshots)
        title = e.get('work') or e.get('title') or (_font_title(path) if path.startswith('fonts/') else path)
        author = e.get('author') or e.get('attribution', '')
        key = (title, author, spdx)
        if key in seen or (path.endswith('pack.js')):
            continue
        seen.add(key)
        rows.append({'title': title, 'author': author, 'licence': spdx, 'licenceName': licence_name(spdx),
                     'source': e.get('workSource') or e.get('source', ''),
                     'kind': 'font' if path.startswith('fonts/') else 'media'})
    rows.sort(key=lambda r: (r['kind'] == 'font', 0))
    for r in rows:
        r.pop('kind')
    return rows + [dict(x) for x in extra]
