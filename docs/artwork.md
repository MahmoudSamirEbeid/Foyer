# Artwork: what ships, and how to add your own

Foyer looks its best with real posters, game art and app icons. Most of that art belongs to studios, publishers and app makers, and an API that serves an image does not give anyone the right to redistribute it. So Foyer keeps two kinds of content apart:

| | Public demo pack (`demo/`) | Private content pack (your own) |
|---|---|---|
| What | Public-domain and openly licensed photographs, paintings and open-movie stills, each with its licence and credit | Film and series art, game art and app icons fetched for your own TV |
| Where it lives | In this repository | In a folder Git ignores (`private/`), on your computer and your TV only |
| Who may see it | Anyone | You. Do not publish it, share screenshots of it, or commit it |
| Licences | Listed per file in [`LICENSES/assets.json`](../LICENSES/assets.json) | Governed by each service's terms (below) |

Foyer loads `private/pack.js` when it exists and falls back to the demo pack otherwise. Nothing in the app needs a key.

## Building a private pack

The tools in [`tools/artwork/`](../tools/artwork/) fetch art for a list of titles, games and apps that you choose, resize it for a 1920×1080 TV interface, and write a content pack into `private/`.

1. Create `keys.env` in the repository root (Git ignores it). Add only the keys you have:

   ```
   TMDB=<your TMDB API read access token or v3 key>
   SGDB=<your SteamGridDB API key>
   ```

   Keys stay on your computer. The tools send them only to the service they belong to, never print them, and never write them into the pack. The pack contains images and text only.

2. Copy `tools/artwork/catalogue.example.json` to `private/catalogue.json` and list what you want: TMDB ids for films and series, game names or ids, the apps on your TV, and your country for "where to watch".

3. Run the tools (Python 3.10+ with Pillow): see [`tools/artwork/README.md`](../tools/artwork/README.md).

4. Start Foyer with the private pack: `python tools/serve.py 8770 --private private`.

## Sources and their rules

These are the terms as read in December 2026. Re-read them before you rely on them; they change.

| Source | Gives | Key | Rules that matter here |
|---|---|---|---|
| [TMDB](https://www.themoviedb.org/api-terms-of-use) | Film and series backdrops, posters, title logos, overviews, trailers, Egyptian streaming availability (from JustWatch) | Free key | Non-commercial use; show the TMDB attribution (Foyer's credits screen does); do not keep cached data longer than six months |
| [SteamGridDB](https://www.steamgriddb.com/) | Square tiles, wide heroes and transparent logos for console games | Free key | Community-made art of copyrighted games: personal use; its terms page could not be fully read in December 2026, so treat it as non-commercial |
| Steam store media (`store.steampowered.com` CDN) | Hero, logo and screenshots for games also sold on PC | None | Publisher artwork served for the store; personal reference only |
| [iTunes Search API](https://performance-partners.apple.com/search-api) | 1024 px app icons for apps also on the App Store | None | Icons are the app makers' trademarks: display them as they are, never recolour or alter them |
| [Wikimedia Commons](https://commons.wikimedia.org/) | Photographs for Ambient and backgrounds | None | Each file has its own licence; keep the credit line. Public-domain and CC BY files may go into the public demo pack |
| Museum open access ([The Met](https://www.metmuseum.org/policies/image-resources), [Art Institute of Chicago](https://www.artic.edu/open-access)) | Paintings and objects for Atelier | None | CC0 works may be used for any purpose, including the public demo pack |

Never use the PlayStation Store as a source: Sony's website terms forbid scraping and database-building, even for personal use. Publisher press kits are for editorial coverage, not launchers.

## Screenshots

Screenshots of a private pack contain other people's artwork. Keep them private. Screenshots in this repository and its issues must use the public demo pack.
