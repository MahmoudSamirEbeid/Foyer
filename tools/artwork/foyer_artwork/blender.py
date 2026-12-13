"""Blender Studio open movies: press assets from studio.blender.org (film frames, posters) and single frames
from the Xiph.org media mirror of the older films.

Licences (read on each film's licensing page or README): the films are CC BY (2.5 to 4.0), with the
attribution "(CC) Blender Foundation | studio.blender.org" (Spring: "cloud.blender.org/spring"). All logos
(Blender, the film's own logo, Creative Commons, sponsors) are excluded from the licence: never use them as
artwork, and crop them out of posters. Agent 327 is CC BY-ND and must not be used at all.
"""
import html
import io
import os
import re
import zipfile

from PIL import Image

from . import net

STUDIO = 'https://studio.blender.org'


def studio_asset(asset_id):
    """Title, licence, author and download path of a Blender Studio asset (the gallery modal, no login)."""
    s = net.get_text(f'{STUDIO}/projects/api/assets/{int(asset_id)}/')
    text = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
    if 'Login to view this content' in text:
        raise net.FetchError(f'Blender Studio asset {asset_id} needs a subscription')
    lic = re.search(r'License (CC-[A-Z-]+(?: \d\.\d)?)', text)
    dl = re.search(r'(/download-source/[^"\s]+)', s)
    title = text.split(' ', 1)[0] if text else ''
    m = re.search(r'<h[1-4][^>]*>\s*([^<]+?)\s*</h', s)
    if m:
        title = html.unescape(m.group(1)).strip()
    return {'id': int(asset_id), 'title': title, 'licence': lic.group(1) if lic else None,
            'download': STUDIO + html.unescape(dl.group(1)) if dl else None,
            'page': None, 'text': text[:400]}


def fetch_asset(asset_id, raw_dir, project=None):
    """Download a Blender Studio asset (an image or a zip of frames) into raw_dir. Returns (path, info)."""
    info = net.cached_json(os.path.join(raw_dir, f'asset-{int(asset_id)}.json'), lambda: studio_asset(asset_id))
    if project:
        info['page'] = f'{STUDIO}/projects/{project}/gallery/?asset={int(asset_id)}'
    if not info.get('download'):
        raise net.FetchError(f'Blender Studio asset {asset_id}: no free download')
    ext = os.path.splitext(info['download'])[1].lower() or '.bin'
    path = os.path.join(raw_dir, f'asset-{int(asset_id)}{ext}')
    net.download(info['download'], path, limit=200 * net.MB, expect=('image/', 'application/', 'binary/'))
    return path, info


IMAGE_EXT = ('.png', '.jpg', '.jpeg', '.webp', '.tif', '.tiff', '.exr')


def zip_images(zip_path):
    """Image members of a zip, sorted. Read in memory only: nothing from the archive is written to disk."""
    with zipfile.ZipFile(net.longpath(zip_path)) as z:
        return sorted(n for n in z.namelist() if n.lower().endswith(IMAGE_EXT) and not n.startswith('__MACOSX'))


def zip_image(zip_path, member):
    """Open one image of a zip by its exact member name."""
    with zipfile.ZipFile(net.longpath(zip_path)) as z:
        if member not in z.namelist():
            raise KeyError(f'{os.path.basename(zip_path)} has no member {member!r}')
        info = z.getinfo(member)
        if info.file_size > 400 * net.MB:
            raise ValueError(f'{member}: too large')
        data = z.read(member)
    im = Image.open(io.BytesIO(data))
    im.load()
    return im


def fetch_frame(url, raw_dir):
    """One frame from a direct URL (e.g. the Xiph.org PNG sequences). Returns the local path."""
    parts = url.rstrip('/').split('/')
    name = re.sub(r'[^A-Za-z0-9._-]+', '_', f'{parts[-2][:14]}-{parts[-1][-22:]}')  # short: Windows path limits
    return net.download(url, os.path.join(raw_dir, name), limit=80 * net.MB)
