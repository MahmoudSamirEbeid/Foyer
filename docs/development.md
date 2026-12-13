# Development

How to run, test, build and measure Foyer. How the code fits together is in [architecture.md](architecture.md).

## Set-up

| You need | For |
|---|---|
| Node.js 22 or later | Everything. The end-to-end test and the TV tools use Node's built-in WebSocket, which needs 22. |
| Python 3.10 or later | The development server. The artwork tools also need Pillow. |
| Google Chrome | The end-to-end test and screenshots (`tools/cdp.mjs` drives it headless). Set `CHROME` if it is not in the usual place. |
| LG's webOS CLI and a TV in Developer Mode | Only for packaging, installing and measuring on a TV: see [install.md](install.md). |

```
npm ci
```

That installs the two development dependencies, esbuild (the TV bundle) and Ajv (a test cross-check). Foyer itself has
no runtime dependencies.

## npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | `tools/serve.py` on <http://127.0.0.1:8770/> with the demo pack |
| `npm run serve` | The same on port 8771 with your own private pack (see [artwork.md](artwork.md)) from a folder next to the repository; edit the path in `package.json` or run `tools/serve.py` yourself |
| `npm test` | Unit tests (`tests/unit/*.test.mjs`, Node's test runner) |
| `npm run test:e2e` | Arrow-key reachability in headless Chrome (`tests/e2e/`) |
| `npm run validate:themes` | Validates `themes/` and `examples/themes/` with the Theme Engine |
| `npm run check:secrets` | The public-tree guard over the current files |
| `npm run check` | `test`, `validate:themes` and `check:secrets` together: run it before every commit |
| `npm run check:history` | The guard over every file version in every commit, and the commit metadata |
| `npm run build` | Builds `dist/` for the TV |
| `npm run capture` | `tools/capture.mjs <states.json> <out-folder>`: screenshots of chosen states with headless Chrome |
| `npm run pack:legacy` | One-off converter from the earlier prototype's asset files to a content pack outside the repository |

## Running the preview

```
npm run dev
```

`tools/serve.py` binds to 127.0.0.1 and serves an allow-list only: `/` is `app/index.html`, `/preview.html` the preview,
and `/src/`, `/styles/`, `/fonts/`, `/demo/`, `/engine/`, `/themes/`, `/schema/` the folders of the same name. With
`--private PATH` (or `FOYER_PRIVATE`), a pack folder outside the repository is served at `/private/`. Everything else,
including dotfiles, `*.env`, `tools/` and `tests/`, is a 404. Responses are sent with `Cache-Control: no-cache`.

Open `/preview.html` for the theme switcher and key legend, or `/` for the full-screen TV page.

| Key | Action | | Key | Action |
|---|---|---|---|---|
| Arrows | Move | | `G` | Settings |
| Enter | OK | | `C` | Control Center |
| Backspace, Escape | Back | | `S` | Theme Studio |
| `H` | Home | | `A` | Ambient |
| `1`–`4` | Watch, Play, Today, Ambient (the red, green, yellow and blue keys) | | `L` | Language |
| Mouse, wheel | Magic Remote pointer and wheel | | `I`, `T` | Reality labels, TV mode |

URL parameters open any state without saving it, which helps when testing and taking screenshots:

```
/?theme=arena&lang=ar&screen=today          theme, language, room (home, watch, play, today)
&ov=settings&page=apps                      an overlay (cc, studio, settings) and a Settings page
&modal=exth  &focus=<element id>            an action to run, an element to focus
&keys=down,down,ok  &amb=1                  keys to press, Ambient
&motion=off&material=solid&real=1&perf=0    effects, reality labels, no automatic lowering
```

## Tests

| Test | Command | Covers |
|---|---|---|
| Unit | `npm test` | Focus geometry, key queue, self-measured fallback, recovery, Apps & Inputs rules, settings import and export, cost estimate, formatting, every string in both languages, every reality-register entry complete, prayer times, weather and headlines, the Theme Engine (schema, contrast, layout, files, memory), theme import and export in the app, the schema validator against Ajv, Ed25519 signing |
| End-to-end | `npm run test:e2e` | For every theme × language × room, Control Center, Theme Studio, each Settings page, the trial, the headline reader and the import report: walks focus breadth-first with the app's own `pick()` and fails if any focusable element cannot be reached with the arrow keys. Set `FOYER_PRIVATE` to run it against your own pack. Skipped, with the reason, when Chrome or a pack is missing. |
| Themes | `npm run validate:themes` | Every built-in and example theme passes `foyer-theme/2` validation |
| Public tree | `npm run check:secrets` | Fails on credentials, private keys, key assignments, personal paths and e-mail addresses, private or raw-download folders, files over 5 MB, and media without an entry in `LICENSES/assets.json`. It reports file and rule only, never the matched text. `FOYER_KEYS_FILE=<keys.env>` also searches for your exact key values. |
| History | `npm run check:history` | The same rules over every file version in every commit, plus commit metadata |
| Artwork tools | `python -m unittest discover -s tools/artwork/tests -t tools/artwork` | The Python artwork library, without network |

CI (`.github/workflows/ci.yml`) runs the guard over the tree and the full history, then `npm ci`, the unit tests, theme
validation, the build and the end-to-end test.

## Building

```
npm run build
```

`tools/build.mjs` writes `dist/`: one minified IIFE bundle for Chromium 120 (the webOS 25 engine), the built-in theme
manifests and schema inlined, `index.html`, styles and fonts. It is made for `file://`, where ES modules and `fetch` do not
work, and it loads its content pack from `dist/content/pack.js`, which packaging adds.

## Content packs and artwork

The demo pack in `demo/` is generated by `python tools/artwork/build_demo.py` from `tools/artwork/demo-sources.json`; do
not edit it by hand. To see your own films, games and app icons, build your own private pack (see
[artwork.md](artwork.md) and `tools/artwork/README.md`). It stays outside the repository and is never committed;
screenshots in issues and pull requests must use the demo pack.

## Packaging and installing on a TV

```
node tools/package-webos.mjs                     # build, then package with the demo pack
node tools/package-webos.mjs --pack <folder>     # package with your own private pack
ares-install -d <device> .cache/webos/io.github.mahmoudsamirebeid.foyer_<version>_all.ipk
ares-launch  -d <device> io.github.mahmoudsamirebeid.foyer
```

IPKs are written to `.cache/webos/`, which Git ignores. An IPK built with a private pack contains that artwork: keep it
to yourself. Requirements, updating and removal are in [install.md](install.md).

## Measuring on a TV

`tools/tv.mjs` drives Foyer on a TV through the Developer Mode web inspector (`ares-inspect`). Foyer must be open on the
TV. Nothing is installed or changed.

```
node tools/tv.mjs <device> <command> [arguments]
```

| Command | Example | Prints |
|---|---|---|
| `timing` | `timing` | DOMContentLoaded, load, first paint, first contentful paint, `foyerReady`, JS heap, image count, user agent |
| `frames MS [keys]` | `frames 2000 right,right,right,right` | Frames sampled while the keys are pressed: count, fps, median, p95, worst, frames over 33 ms and over 50 ms |
| `keys LIST [delay]` | `keys down,down,ok` | Presses remote keys (`up down left right ok back red green yellow blue` or a key code), then the focused element, room and overlay |
| `eval EXPR` | `eval 'window.__foyer.V.screen'` | The JSON value of an expression evaluated in Foyer |
| `shot FILE` | `shot home.png` | A PNG of Foyer's own 1920×1080 surface |
| `trace MS [keys] [delay] [top]` | `trace 2500 right,right,right,right` | Time per activity and thread from a renderer timeline trace (style, layout, script, raster, GPU) |

For memory, use the webOS CLI: `ares-device -d <device> -r` for the whole TV and
`ares-device -d <device> -r -id io.github.mahmoudsamirebeid.foyer` for Foyer.

When you record a result, give the TV model, firmware and Foyer version, repeat timings at least three times, and label
each figure as measured, subjective or theoretical. Update [feature-matrix.md](feature-matrix.md) only with what you
measured.

## Coding rules

- **Both languages.** Every visible string is an `[English, Arabic]` pair, in `T` in `src/core/i18n.js` or inline as
  `L([en, ar])`; the unit tests fail on a missing half. Layouts must mirror in Arabic: use logical properties
  (`inline-start`, `inset-inline`) and never hard-code left or right for text.
- **Reality labels.** Anything that touches the TV or shows outside data carries `data-cap="<key>"`, and the key in
  `src/services/capabilities.js` states its status (works, untested on your TV, needs extra setup, not possible,
  prototype only) in both languages. Simulated actions say so in their toast. Never mark something as measured on a TV
  without a measurement; update [feature-matrix.md](feature-matrix.md) when a status changes.
- **No new runtime dependencies.** The TV bundle ships no third-party JavaScript. Talk to the TV through
  `src/platform/webos.js` only.
- **Chromium 120.** That is the webOS 25 engine. Feature-detect, never sniff the user agent; remember there is no
  WebCrypto Ed25519 and no `fetch` or ES modules from `file://` in the packaged app.
- **No `backdrop-filter` by default.** Glass is baked (a pre-blurred plate moved into place); live blur runs only when the
  owner picks it. Follow the [performance rules](architecture.md#performance-rules-learned-on-the-tv): no custom-property
  writes on the root while navigating, batch layout reads, start effects after the remote rests, animate only
  `transform` and `opacity`.
- **Remote first.** Every screen works with the arrows, OK and Back, and with the pointer. Run `npm run test:e2e`.
- **Idle when hidden.** No timers doing work, no animation and no network while another app or input is in front. Never
  change picture, sound or Game Mode settings.
- **No private material.** No keys or `keys.env`, no private pack or its screenshots, no personal paths, no third-party
  artwork. Every new image or font needs an entry in `LICENSES/assets.json`. `npm run check` enforces most of this.
- **LF line endings and UTF-8.** `.gitattributes` normalises text files to LF; configure your editor to match.
