# Artwork tools

Two builders share one small library (`foyer_artwork/`):

| Command | Builds | Publishable |
|---|---|---|
| `python tools/artwork/build_demo.py` | `demo/`: the public demo pack, from `demo-sources.json` | Yes: every file is openly licensed and listed in `LICENSES/assets.json` |
| `python tools/artwork/build_pack.py` | `private/`: a pack for your own TV, from your `private/catalogue.json` | **No.** Personal use only |

Both write a content pack (`pack.js`, format `foyer-pack/1`) with its `assets/` folder. The app loads `private/pack.js` when it exists and falls back to `demo/pack.js`.

## Requirements

- Python 3.10 or later with Pillow (`pip install --user pillow`). Nothing else: the HTTP calls use the standard library.
- Run the commands from the repository root. On Windows, paths over 260 characters are handled by the tools; keep your checkout path short anyway.
- Downloads are cached in `.cache/artwork-raw/` (ignored by Git). Use `--raw DIR` to keep the cache elsewhere. Never publish that folder: for a private build it holds copyrighted originals. Cached files are named after their URL, so a new pick is downloaded rather than an old file reused; delete the cache at least every six months (TMDB's limit).

## The demo pack

```sh
python tools/artwork/build_demo.py
```

`demo-sources.json` names every original: Blender Studio assets and the Xiph.org mirror of the Blender open movies, Wikimedia Commons files, and museum objects (Art Institute of Chicago, The Met, Cleveland Museum of Art, Rijksmuseum). For each item it gives the licence, the credit and the crop (`focus` is [x, y] from 0 to 1, like CSS `object-position`; `crop` is [left, top, right, bottom] from 0 to 1, applied first).

The build checks each source's licence (Commons metadata, the Blender Studio asset page, the museum's open-access flag) and refuses anything that is not CC0, public domain, CC BY or CC BY-SA. It then:

- writes `demo/pack.js` and `demo/assets/` (JPEG q78–84, progressive; 1920×1080 backdrops and heroes, 480×270 pre-blurred plates, 640×360 stills, 400×600 posters, 512×512 tiles, 480×720 covers, 1280×720 screenshots);
- fits artworks inside 1920×1080 without cropping, and computes a wall colour and a text colour (contrast at least 4.5:1, usually 7:1) for each;
- draws the app tiles itself (`foyer_artwork/monogram.py`: a neutral gradient, one Bodoni Moda initial and the name in Readex Pro; never a service's logo, colours or typeface);
- replaces every `demo/` entry in `LICENSES/assets.json` (path, licence, attribution, source, modifications) and the credits list inside the pack;
- fails when a file is over 2 MB or the folder over 25 MB.

Film logos are excluded from the Blender films' CC licences, so the demo never uses them: titles are set in Foyer's type, and posters are cropped above or below their logo (or replaced by a portrait crop of a frame). Agent 327 (CC BY-ND) is left out.

## A private pack

```sh
cp tools/artwork/catalogue.example.json private/catalogue.json   # then edit it
python tools/artwork/build_pack.py --catalogue private/catalogue.json --out private/
```

`--out` must be `private/` or a folder outside the repository. Files a previous build left in its `assets/` and the new pack no longer uses are deleted.

The private pack is sized for a 1080p TV seen from 2–3 m (`QUALITY` in `build_pack.py`): JPEG quality 76 for 1920×1080 backdrops and heroes, 80 for photos, 82 for artworks, logos fitted to 640×200 (the largest box the app draws them in), icons at 256 px. A typical pack of 20 titles, 16 games, 17 icons, 13 photos and 15 artworks is about 30 MB.

### Keys

Put your keys in `keys.env` in the repository root (Git ignores it), or pass `--keys PATH`, or set `FOYER_KEYS_FILE`:

```
TMDB=<key>
SGDB=<key>
```

`TMDB` is a TMDB API key (v3) or read access token (v4). `SGDB` is a SteamGridDB API key. Without a key, that source is skipped. The tools hand the values straight to the HTTP calls: they never print, log or write them, error messages name only the host and path, and progress output shows which keys are present as true/false.

### The catalogue

`catalogue.example.json` shows every section:

| Section | What it lists |
|---|---|
| `titles` | Films and series by TMDB id (`{"kind": "movie", "tmdb": 693134}`), or `{"kind", "search", "year"}`. Keys become `movie-693134`, `tv-95396`. |
| `games` | `{"key", "name"}`. `steam`: a Steam app id, or `true` to find it by name. `sgdb`: a SteamGridDB search name, or `false` to skip SteamGridDB. `sgdbPins`: `{hero, logo, cover, square}`, each an image id or its file name without extension, to keep a chosen image (otherwise the highest-scored one is used, and that changes as people vote). `hero`: force `shot2`, `sg_hero`... |
| `apps` | The app row, as the app expects it (`id`, `n` = [English, Arabic], `icon`, `prov`, `cap`, `sub`), plus `itunes: {term, country, seller, bundle, inset}` to fetch the icon. With `seller`, only that publisher's app is taken (look-alike apps often rank first); `bundle` (the app's bundle id) pins it exactly. |
| `icons` | Extra icons used only as provider badges: `{"id", "itunes"}`. |
| `photos` | Wikimedia Commons file names with a `focus` and an optional `title: {en, ar}`. |
| `art` | Museum works: `{"key", "museum": "aic" / "met" / "cma" / "rijks", "id", "title": {en, ar}}`, plus `backgroundCrop` ([left, top, right, bottom] fractions) only to trim the photograph's backdrop, such as a colour chart at its edge: works are never cropped. Leave out scripture (Qur'an folios, inscribed tiles, bindings): Ambient art rotates under the interface. |
| `feeds` | `headlines` and `gamingNews`: `{"feed": "bbc-en" / "bbc-ar" / "psblog" / "psplus", "limit"}`. |
| `curation` | Passed to the pack as is: `featured`, `rows`, `games`, `library`, `photosByDaypart`, `arTitles`, `gameFacts`, `provIcons`. |
| `samples` | `gameStats`, `agenda`, `sports`: marked `sample: true` in the pack. |

## Sources and their terms

Read in December 2026. This is a summary, not legal advice; see also `docs/licensing.md`.

| Source | Module | Terms | Where it may go |
|---|---|---|---|
| TMDB | `tmdb.py` | Non-commercial use with the credit "This product uses the TMDB API but is not endorsed or certified by TMDB" and the TMDB logo; cache data and images for at most **six months** (rebuild the pack before then); no rights in the images, which belong to the studios | Private pack |
| SteamGridDB | `sgdb.py` | Community uploads of copyrighted games; personal, non-commercial use; credit the uploader | Private pack |
| Steam store | `steam.py` | Publisher artwork; personal use; keep requests slow | Private pack |
| App Store icons (iTunes Search API) | `itunes.py` | Trademarks of their owners; Foyer only resizes them, never recolours or redraws them | Private pack |
| BBC News RSS | `feeds.py` | Personal viewing with the attribution "BBC News", no BBC logos; only title, link and date are kept | Private pack |
| PlayStation.Blog RSS (main feed and the PlayStation Plus tag feed) | `feeds.py` | Personal viewing under PlayStation's website terms | Private pack |
| Wikimedia Commons | `commons.py` | Each file's own licence (CC0, public domain, CC BY, CC BY-SA); credit author and licence; BY-SA files stay separate files under BY-SA | Demo or private |
| Blender Studio and the Xiph.org mirror | `blender.py` | Films CC BY 2.5–4.0 ("(CC) Blender Foundation"); logos excluded | Demo or private |
| Art Institute of Chicago, The Met, Cleveland, Rijksmuseum | `museums.py` | CC0 images of public-domain works; a courtesy caption (artist, title, date, museum) is requested | Demo or private |
| Open-Meteo (weather, at runtime) | – | CC BY 4.0: show "Weather data by Open-Meteo.com" | Credited in every pack |

The Met retired `/public/collection/v1/search` in October 2026; `museums.met_search` uses `/v1.1/search`.

Commons throttles automated downloads of original files hard (HTTP 429, ten-minute waits), so `commons.py` always downloads through the thumbnail service, at a standard width (960, 1280, 1920, 3840) or at the original's own width.

## What is private

- `private/` (the pack and your catalogue), `keys.env`, and the download cache: all ignored by Git.
- `tools/check-public-tree.mjs` fails when any of them, a key, or a personal path appears in the tree. Run it before every commit.
- Screenshots of a private pack contain the art above: keep them on your own computer.

## Pack fields added by these tools

Besides the fields the app already reads (see `src/services/catalogue.js`):

- `assets.art[key]`: `{full, thumb, plate, size, accent, lum, grid, wall, ink}`. The loader does not resolve this collection yet: its paths are relative to the pack folder.
- `assets.titles[key]`: demo titles add `titleArNote`, `free`, `watchFree: {url, label: {en, ar}}`, `licence`, `credit`, `source`; private titles add `trailers: [{key, site, name, type, official, lang, published, url}]`, `trailer`, `providersLink`, `tmdbUrl`.
- `assets.games[key]`: demo games add `nameAr`, `aboutAr`, `version`, `page`, `licence`.
- `catalogue.artworks`: placards `{id, image, imageCollection: "art", title: {en, ar}, arNote, artist, artistDates, culture, date, medium, collection, accession, license, licenseName, source, wall, ink, contrast}`.
- `catalogue.gameStats[gameKey]`: `{sample, progress, trophies: {bronze, silver, gold, platinum}, minutesPlayed, lastPlayed, friends}`.
- `catalogue.agenda`: `[{sample, day: "today", start, end, title: {en, ar}, where: {en, ar}}]`.
- `catalogue.sports`: `[{sample, id, day, competition, home, away, venue (each {en, ar}), kickoff, status: "scheduled" / "live" / "finished", minute, score: [home, away] or null}]`.
- `catalogue.headlines` and `catalogue.gamingNews`: `[{source, title, published, url, lang, fetchedAt, feed, tag}]`; demo samples add `sample`, `id`, `pair` and use `source: "Foyer sample"` and `url: null`.
- `catalogue.credits`: `[{title, author, licence, licenceName, source, line?}]`.

## Tests

```sh
cd tools/artwork/tests && python -m unittest
```

They cover image fitting, wall and text colours, the luminance grid, credit lines, pack checks, Commons thumbnail widths, the keys loader and RSS parsing. They need no network.
