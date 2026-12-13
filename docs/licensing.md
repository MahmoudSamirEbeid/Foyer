# Licensing

This page explains what you may do with each part of this repository and why Foyer keeps some content out of it. It is a project policy, not legal advice. Terms were read in December 2026.

## Licences in this repository

| Part | Licence | Notes |
|---|---|---|
| Source code (`src/`, `engine/`, `app/`, `styles/`, `tools/`, `tests/`, `native/`) | [Apache-2.0](../LICENSE) | Permissive, with an express patent grant; §6 keeps the project name outside the licence. Matches LG's own Enact and webOS CLI. |
| Documentation (`docs/`) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Code snippets inside the docs are also Apache-2.0. |
| Built-in themes (`themes/`) | Apache-2.0 | They are part of Foyer's code base. |
| Original art and community-style themes created for Foyer | CC BY 4.0, unless a file says otherwise | |
| Fonts (`fonts/`) | [SIL OFL 1.1](../LICENSES/fonts/) | Each family's copyright line and licence text is in `LICENSES/fonts/`. |
| Demo images (`demo/`) | Each file's own licence: CC0, public domain, CC BY 2.0–4.0, CC BY-SA 3.0 | Listed per file, with author and source, in [`LICENSES/assets.json`](../LICENSES/assets.json) and on Foyer's credits screen. ShareAlike applies to those image files only, not to the code. |

`LICENSE` contains only the Apache-2.0 text, so GitHub detects the licence correctly; third-party notices live in [`NOTICE`](../NOTICE).

The name "Foyer" is covered by [TRADEMARKS.md](../TRADEMARKS.md). No trademark search has been made yet.

## What never enters the repository

| Content | Why | Where it goes instead |
|---|---|---|
| Film and series art from TMDB | TMDB's API terms allow non-commercial use with attribution and limit caching to six months; they grant no rights in the images, which belong to studios | Your private content pack |
| Game art from SteamGridDB, Steam or IGDB | Community or publisher art of copyrighted games | Your private content pack |
| PlayStation Store images | Sony's website terms forbid scraping and database-building, even for personal use | Nowhere |
| App and service icons and logos (Netflix, YouTube, Shahid, OSN+, Apple TV, Prime Video, Spotify, PlayStation, LG) | Trademarks with no licence for third-party projects; Apple, YouTube, Spotify and Amazon also forbid altering their marks | On a TV, read from the TV itself at runtime; in the demo, Foyer-drawn monograms with the name as plain text |
| News feed content (BBC News, PlayStation.Blog) | Personal viewing, with attribution; not for redistribution | Fetched for your own TV only |
| Unsplash and Pexels photographs | Their licences restrict compiling photos into a similar or wallpaper service | Not used |
| Blender film logos and Agent 327 | Film logos are excluded from the films' CC licences; Agent 327 is CC BY-ND | Titles set in Foyer's own type; Agent 327 left out |
| Screenshots of a private pack | They contain the art above | Your own computer |

## Runtime data and its credits

| Widget | Source | What the source requires | Status in Foyer |
|---|---|---|---|
| Weather | [Open-Meteo](https://open-meteo.com/en/licence) | Data CC BY 4.0; a visible "Weather data by Open-Meteo.com" next to the data; free tier non-commercial | Called directly; credit shown with every weather reading |
| Prayer times | Computed on the device (Egyptian General Authority of Survey method) | None | Works offline |
| Headlines | BBC News feeds | "BBC News" attribution, no BBC logos; feeds need Foyer's TV service because of browser cross-origin rules | Private build only; samples in the demo |
| Gaming news | PlayStation.Blog feeds | PlayStation website terms: personal viewing only | Private build only |
| Sports | TheSportsDB | Since 4 December 2026 the free key is for development and testing; publishing needs a paid plan | Not included; samples only. Users may bring their own key later |
| Calendar | Your own ICS link | Depends on the calendar | Planned; samples only |

## Dependencies

| Package | Use | Licence |
|---|---|---|
| esbuild | Bundles the TV build (development only) | MIT |
| Ajv | Cross-checks Foyer's schema validator in tests (development only) | MIT |

The TV build ships no third-party JavaScript.

### Native build (`native/`)

| Part | Use | Licence | Shipped in the package? |
|---|---|---|---|
| Qt 5.12 (Core, Gui, Qml, Quick) | The native app links against the copies already on the TV | LGPL-3.0 | No: dynamic linking to the TV's own libraries |
| Qt 5.12.12 headers, `moc`, `qmllint`, `qmlscene` (and Qt's ICU 56 libraries on Linux) | Build and desktop preview, downloaded by `native/tools/build.mjs` and pinned by SHA-256 | LGPL-3.0 / GPL-3.0 tools; ICU licence | No |
| Zig | Cross-compiler (development only) | MIT | No |
| Khronos GLES2 and KHR headers | Build only | MIT, Apache-2.0 | No |
| Fonts | The web app's OFL fonts, converted to TrueType by `native/tools/fonts.py` | SIL OFL 1.1 | Yes, with each family's licence text. The converted files keep their family names, which is allowed because no family reserves its own name. |

No LG library, header or binary is in the repository or the CI cache. CI links against stand-in libraries generated
from `native/stubs/needed-symbols.txt`, a list of the public Qt functions Foyer calls. The result is byte-identical to
linking against the TV's own libraries. The Luna service library is loaded at run time with `dlopen` and declared in
Foyer's own source, so no LG header is needed. Licences of development dependencies are checked with `npx license-checker --production=false --summary` before each release.

## Checks

`npm run check:secrets` fails when any image, font or media file lacks an entry in `LICENSES/assets.json`, and when credentials, personal paths or e-mail addresses appear in the tree. CI runs it on every commit and across the whole history. Theme packages declare an SPDX licence for themselves and for every asset; the validator refuses non-commercial and no-derivatives licences outside the private channel.
