"""Unit tests for the artwork tools (no network). Run from the repository root:

    python -m unittest discover -s tools/artwork/tests -t tools/artwork
"""
import json
import os
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True  # keep __pycache__ (with local absolute paths) out of the repository
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

from PIL import Image, ImageDraw  # noqa: E402

from foyer_artwork import commons, credits, feeds, imaging, itunes, keys, monogram, net, packjs, sgdb  # noqa: E402

REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))


def gradient(w, h):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for x in range(w):
        d.line([(x, 0), (x, h)], fill=(round(255 * x / (w - 1)), 40, 90))
    return im


class Fitting(unittest.TestCase):
    def test_cover_fills_exactly(self):
        for size in ((4000, 1000), (800, 1200), (1920, 1080), (300, 200)):
            out = imaging.cover(gradient(*size), 1920, 1080)
            self.assertEqual(out.size, (1920, 1080))

    def test_cover_focus_moves_the_window(self):
        im = gradient(4000, 1000)  # red grows left to right
        left = imaging.cover(im, 400, 400, (0.0, 0.5)).getpixel((200, 200))[0]
        right = imaging.cover(im, 400, 400, (1.0, 0.5)).getpixel((200, 200))[0]
        self.assertLess(left, 40)
        self.assertGreater(right, 215)

    def test_fit_inside_never_crops(self):
        for size, box in (((3000, 1000), (1920, 1080)), ((1000, 3000), (1920, 1080)), ((5000, 5000), (640, 360))):
            out = imaging.fit_inside(gradient(*size), *box)
            self.assertLessEqual(out.width, box[0])
            self.assertLessEqual(out.height, box[1])
            self.assertTrue(out.width == box[0] or out.height == box[1])
            self.assertAlmostEqual(out.width / out.height, size[0] / size[1], delta=0.02)

    def test_fit_inside_does_not_upscale_by_default(self):
        self.assertEqual(imaging.fit_inside(gradient(800, 600), 1920, 1080).size, (800, 600))
        self.assertEqual(imaging.fit_inside(gradient(800, 600), 1920, 1080, upscale=True).size, (1440, 1080))

    def test_crop_fraction(self):
        self.assertEqual(imaging.crop_fraction(gradient(1000, 2000), (0.1, 0.25, 0.9, 0.75)).size, (800, 1000))

    def test_trim_bars_removes_letterbox(self):
        im = Image.new('RGB', (1920, 1080), (0, 0, 0))
        im.paste(gradient(1920, 800), (0, 140))
        self.assertEqual(imaging.trim_bars(im).size, (1920, 800))

    def test_plate_size(self):
        self.assertEqual(imaging.plate(gradient(1920, 1080)).size, (480, 270))

    def test_compose_on_wall_keeps_the_whole_work(self):
        frame = imaging.compose_on_wall(gradient(1000, 3000), '#101418')
        self.assertEqual(frame.size, (1920, 1080))
        self.assertEqual(frame.getpixel((5, 5)), (16, 20, 24))


class WallAndInk(unittest.TestCase):
    def check(self, im):
        r = imaging.wall_and_ink(im)
        wall, ink = imaging.hex_rgb(r['wall']), imaging.hex_rgb(r['ink'])
        self.assertGreaterEqual(imaging.contrast_ratio(wall, ink), 4.5)
        self.assertAlmostEqual(imaging.contrast_ratio(wall, ink), r['contrast'], places=1)
        self.assertLess(imaging.relative_luminance(wall), 0.05, 'the wall should be dark')
        return r

    def test_contrast_on_varied_works(self):
        self.check(gradient(600, 400))
        self.check(Image.new('RGB', (300, 300), (250, 248, 240)))   # a pale drawing
        self.check(Image.new('RGB', (300, 300), (10, 10, 12)))      # a near-black print
        im = Image.new('RGB', (300, 300), (30, 60, 140))           # indigo with gold (like the Blue Qur'an)
        ImageDraw.Draw(im).rectangle([50, 100, 250, 200], fill=(200, 160, 60))
        r = self.check(im)
        h = imaging._hls(imaging.hex_rgb(r['wall']))
        self.assertLess(h[2], 0.5, 'the wall is desaturated')

    def test_contrast_ratio_reference_values(self):
        self.assertAlmostEqual(imaging.contrast_ratio((0, 0, 0), (255, 255, 255)), 21.0, places=2)
        self.assertAlmostEqual(imaging.contrast_ratio((119, 119, 119), (255, 255, 255)), 4.48, places=2)


class Luminance(unittest.TestCase):
    def test_grid_and_mean(self):
        im = Image.new('RGB', (1920, 1080), (0, 0, 0))
        im.paste((255, 255, 255), (0, 0, 960, 1080))  # left half white
        a = imaging.analyse(im)
        self.assertEqual(len(a['grid']), 32)
        self.assertAlmostEqual(a['lum'], 0.5, delta=0.03)
        rows = [a['grid'][i * 8:(i + 1) * 8] for i in range(4)]
        for row in rows:
            self.assertGreater(min(row[:3]), 0.95)
            self.assertLess(max(row[5:]), 0.05)

    def test_accent_is_the_saturated_colour(self):
        im = Image.new('RGB', (640, 360), (128, 128, 128))
        im.paste((220, 40, 30), (0, 0, 200, 360))
        r, g, b = imaging.hex_rgb(imaging.analyse(im)['accent'])
        self.assertGreater(r, 150)
        self.assertLess(g, 90)

    def test_luminance_extremes(self):
        self.assertEqual(imaging.luminance((0, 0, 0)), 0)
        self.assertAlmostEqual(imaging.luminance((255, 255, 255)), 1.0)


class Credits(unittest.TestCase):
    def test_spdx_from_commons_names(self):
        self.assertEqual(credits.spdx_from_name('CC BY-SA 3.0'), 'CC-BY-SA-3.0')
        self.assertEqual(credits.spdx_from_name('CC BY 4.0'), 'CC-BY-4.0')
        self.assertEqual(credits.spdx_from_name('CC0'), 'CC0-1.0')
        self.assertEqual(credits.spdx_from_name('Public domain'), credits.PUBLIC_DOMAIN)
        self.assertIsNone(credits.spdx_from_name('CC BY-NC 4.0'))

    def test_only_open_licences_are_public(self):
        for ok in ('CC0-1.0', credits.PUBLIC_DOMAIN, 'CC-BY-2.0', 'CC-BY-SA-3.0', 'CC-BY-4.0'):
            self.assertTrue(credits.is_public_ok(ok), ok)
        for bad in ('CC-BY-ND-4.0', 'CC-BY-NC-4.0', 'GPL-3.0-only', None, ''):
            self.assertFalse(credits.is_public_ok(bad), bad)

    def test_attribution_line(self):
        line = credits.attribution('Sintel', 'Blender Foundation', 'CC-BY-3.0', '2010', 'Blender Institute')
        self.assertEqual(line, 'Sintel (2010) · Blender Foundation · Blender Institute · CC BY 3.0')

    def test_credits_group_files_of_one_work(self):
        entries = [
            {'path': 'fonts/ReadexPro-*.woff2', 'license': 'OFL-1.1', 'attribution': 'Copyright The Readex Pro Authors', 'source': 'https://x'},
            {'path': 'demo/assets/titles/sintel-backdrop.jpg', 'license': 'CC-BY-3.0', 'author': 'Blender Foundation', 'title': 'Sintel, frame 9311',
             'work': 'Sintel', 'workSource': 'https://studio.blender.org/projects/sintel/', 'source': 'https://media.xiph.org/a.png'},
            {'path': 'demo/assets/titles/sintel-plate.jpg', 'license': 'CC-BY-3.0', 'author': 'Blender Foundation', 'title': 'Sintel, frame 9311',
             'work': 'Sintel', 'workSource': 'https://studio.blender.org/projects/sintel/', 'source': 'https://media.xiph.org/a.png'},
            {'path': 'demo/assets/photos/luxor.jpg', 'license': 'CC-BY-4.0', 'author': 'A. Photographer', 'title': 'Luxor', 'source': 'https://c/luxor'},
            {'path': 'demo/pack.js', 'license': 'CC-BY-4.0', 'author': 'Foyer contributors', 'source': 'repo'},
        ]
        rows = credits.credits_from_assets(entries)
        titles = [r['title'] for r in rows]
        self.assertEqual(titles.count('Sintel'), 1)
        self.assertIn('Luxor', titles)
        self.assertNotIn('demo/pack.js', titles)
        self.assertLess(titles.index('Luxor'), titles.index('Readex Pro typeface'), 'media come before fonts')
        self.assertEqual(rows[-1]['author'], 'Open-Meteo.com')
        self.assertEqual(rows[-1]['licence'], 'CC-BY-4.0')
        sintel = rows[titles.index('Sintel')]
        self.assertEqual(sintel['source'], 'https://studio.blender.org/projects/sintel/')
        self.assertEqual(sintel['licenceName'], 'CC BY 3.0')


class PackAndSources(unittest.TestCase):
    def test_pack_round_trip_and_check(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, 'assets'))
            Image.new('RGB', (4, 4)).save(os.path.join(d, 'assets', 'a.jpg'))
            pack = {'format': packjs.FORMAT, 'name': 'T', 'base': '', 'assets': {
                'titles': {'t1': {'backdrop': 'assets/a.jpg'}}, 'games': {}, 'photos': {}, 'icons': {},
                'art': {'w1': {'full': 'assets/a.jpg'}}},
                'catalogue': {'featured': ['t1', 'nope'], 'artworks': [{'id': 'w1', 'image': 'w1'}], 'gameStats': {'g': {}}}}
            packjs.write(pack, d, 'test')
            back = packjs.read(os.path.join(d, 'pack.js'))
            self.assertEqual(back, pack)
            problems = packjs.check(back, d)
            self.assertEqual(len(problems), 2, problems)  # featured 'nope' and gameStats 'g'
            pack['assets']['titles']['t1']['poster'] = 'assets/missing.jpg'
            self.assertTrue(any('missing file' in p for p in packjs.check(pack, d)))

    def test_commons_thumbnail_urls(self):
        self.assertEqual(commons.thumb_url('https://upload.wikimedia.org/wikipedia/commons/a/ab/X_y.jpg', 1920),
                         'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X_y.jpg/1920px-X_y.jpg')
        self.assertEqual(commons.thumb_widths(4525, 2560)[0], 3840)
        self.assertEqual(commons.thumb_widths(1440, 2560), [1440, 1280, 960])
        self.assertNotIn(2560, commons.thumb_widths(7680, 2560))

    def test_keys_loader_never_exposes_values_in_summary(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'keys.env')
            with open(p, 'w', encoding='utf-8') as f:
                f.write('# comment\nTMDB=abc123secretvalue\nSGDB=\n')
            k = keys.load(p)
            self.assertEqual(k, {'TMDB': 'abc123secretvalue'})
            s = keys.summary(k)
            self.assertEqual(s, {'TMDB': True, 'SGDB': False})
            self.assertNotIn('abc123', json.dumps(s))
        self.assertEqual(keys.load(os.path.join(d, 'nothing.env')), {})

    def test_rss_parsing(self):
        xml = b'''<?xml version="1.0"?><rss version="2.0"><channel><title>x</title>
          <item><title>One</title><link>https://example.com/1</link><pubDate>Sat, 12 Dec 2026 07:40:00 GMT</pubDate></item>
          <item><title>Two</title><link>https://example.com/2</link><pubDate>Sat, 12 Dec 2026 09:00:00 +0200</pubDate></item>
          <item><title></title><link>https://example.com/3</link></item></channel></rss>'''
        rows = feeds.parse(xml)
        self.assertEqual([r[0] for r in rows], ['One', 'Two'])
        self.assertEqual(rows[0][2], '2026-12-12T07:40:00Z')
        self.assertEqual(rows[1][2], '2026-12-12T07:00:00Z')

    def test_monogram_tile(self):
        fonts = os.path.join(REPO, 'fonts')
        if not os.path.isdir(fonts):
            self.skipTest('fonts/ not found')
        im = monogram.tile('Example', 'music', fonts)
        self.assertEqual(im.size, (512, 512))
        self.assertEqual(im.mode, 'RGB')
        lum = [imaging.luminance(im.getpixel((x, y))) for x in range(150, 360, 6) for y in range(110, 300, 6)]
        self.assertGreater(max(lum), 0.7, 'the initial is drawn in a light ink')
        self.assertLess(imaging.luminance(im.getpixel((500, 500))), 0.15, 'the tile is dark and neutral')


class Matching(unittest.TestCase):
    RESULTS = [{'trackName': 'Authenticator for PlayStation', 'sellerName': 'A Developer'},
               {'trackName': 'PlayStation App', 'sellerName': 'PlayStation Mobile Inc.'}]

    def test_app_store_pick_needs_the_publisher(self):
        self.assertEqual(itunes.pick(self.RESULTS, 'PlayStation App', 'PlayStation Mobile')['sellerName'], 'PlayStation Mobile Inc.')
        self.assertIsNone(itunes.pick(self.RESULTS, 'PlayStation App', 'Sony'))  # never another publisher's app
        self.assertEqual(itunes.pick(self.RESULTS, 'PlayStation App')['trackName'], 'Authenticator for PlayStation')

    def test_cache_name_follows_the_url(self):
        a, b = net.versioned('raw/hero.png', 'https://x.test/1.png'), net.versioned('raw/hero.png', 'https://x.test/2.png')
        self.assertNotEqual(a, b)
        self.assertTrue(a.startswith('raw/hero-') and a.endswith('.png'))

    def test_sgdb_pin_name(self):
        self.assertEqual(sgdb.pinned_name('https://cdn2.steamgriddb.com/hero/1572e6df6cc0.png'), '1572e6df6cc0')
        self.assertEqual(sgdb.pinned_name(None), '')


if __name__ == '__main__':
    unittest.main()
