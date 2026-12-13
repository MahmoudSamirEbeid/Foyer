# Architecture

Foyer is a static web app with no framework and no runtime dependencies. It draws one 1920×1080 plane, the size of a
webOS web app's UI layer, and scales it to fit whatever window it is in. The same code runs in two places:

- **A desktop browser**, served from the repository by `tools/serve.py` as ES modules. Anything that would touch a TV
  is simulated and says so.
- **An LG webOS TV**, as a Developer Mode app: a bundle built by `tools/build.mjs`, packaged by
  `tools/package-webos.mjs` and loaded by the TV from `file://`. There, opening apps and inputs is real.

```
 app/index.html (TV)          app/preview.html (desktop preview)
          \                          /
           src/main.js   loads a content pack (foyer-pack/1), then the built-in themes
                |
           src/app.js    render · layers · actions · boot
                |
   +------------+-------------+--------------+---------------+
 screens/     overlays/      ui/            core/          themes/registry.js
 home per     Control Ctr,   top bar,       state, focus,  the four built-in
 theme, Watch Settings,      heroes, icons, input, glass,  themes
 Play, Today  Studio,        reality        perf, i18n,
              Ambient,       labels         lifecycle
              modals
                |
           services/     catalogue, apps, tv-apps, weather, prayer, theme-io,
                |        recovery, settings-io, capabilities, ...
                |                                   \
           platform/webos.js                       engine/  validate, schema-lite, checks,
                |                                           canonical (also run by tools/ and tests in Node)
           PalmServiceBridge -> LG system services (Luna)
```

## Entries

| File | Purpose |
|---|---|
| `app/index.html` | The TV experience: full screen, no development controls (`data-entry="tv"`). The build turns it into `dist/index.html`. |
| `app/preview.html` | The desktop preview: a bar with a theme switcher, a language button and "TV mode", and a key legend. Never packaged. |

Both pages hold the same layers inside `#tv`, from back to front:

| Layer | Holds |
|---|---|
| `#bg` | Two background layers that crossfade, and a scrim |
| `#top` | The top bar: clock, dates, the room switcher, weather, tools |
| `#scr` | The current screen: the theme's Home, or the Watch, Play or Today room |
| `#amb` | Ambient |
| `#ov` | An overlay: Control Center, Theme Studio or Settings |
| `#md` | A modal: details, gallery, import report, trial and recovery messages |
| `#fx` | The launch transition (the focused card grows to fill the screen) |
| `#rl` | Reality-label badges, when labels are on |
| `#toast` | Short messages, with the reality label of what just happened |

`<meta name="foyer-packs">` in each page lists the content packs to try, in order.

## Source layout (`src/`)

| Folder | What lives there |
|---|---|
| `main.js` | Loads the first content pack that exists, then the built-in theme manifests, then calls `boot()`. Without a pack it shows a "No content pack" page instead. |
| `app.js` | The hub: `render()`, overlays and modals, the action dispatcher `act()`, Back and Home, "show only the picture", the Back×5 escape, and `boot()`. |
| `core/` | `state.js` (`S`: settings saved in `localStorage`; `V`: view state for this session), `i18n.js` (every string as an `[English, Arabic]` pair), `format.js` (numbers, dates, Hijri), `focus.js` with the pure `geometry.js` (geometric five-way focus with row memory), `input.js` with the pure `keygate.js` (keys, LG key codes, pointer, wheel, key queue), `glass.js` (baked glass), `background.js` (two-layer crossfade), `motion.js` (toast, launch transition), `perf.js` (self-measured fallback), `sound.js` (Web Audio), `lifecycle.js` (sleep when hidden), `sha256.js`, `version.js`. |
| `platform/webos.js` | The only module that talks to the TV (below). |
| `services/` | `catalogue.js` (content packs), `apps.js` (Apps & Inputs rules, pure), `tv-apps.js` (known webOS app IDs, installed check, input list), `weather.js` (Open-Meteo with a cached last reading), `prayer.js` and `location.js` (prayer times computed on the device for a chosen city), `news.js`, `credits.js`, `cost.js` (theoretical cost estimate), `theme-io.js` (theme files in the app), `recovery.js`, `settings-io.js` (`foyer-settings/1` backup), `capabilities.js` (the reality register). |
| `screens/` | `premiere.js`, `game-center.js` (Arena's Home and the Play room), `mirage.js`, `diwan.js`, `cinema.js` (Watch), `today.js`. |
| `overlays/` | `control-center.js`, `settings.js`, `studio.js` (Theme Studio, import, export, trial), `ambient.js`, `modals.js`. |
| `ui/` | `topbar.js`, `heroes.js`, `artwork.js`, `icons.js` (interface glyphs only), `inputs.js`, `reality.js` (labels and badges). |
| `themes/registry.js` | The four built-in themes: names and descriptions in both languages, accent, focus grammar, and the functions that draw each Home, choose its default focus and refresh its hero. |

Styles live in `styles/` (`foyer.css` shared, `screens.css`, `today.css`, `settings.css`, and `themes/<id>.css` for each
theme's layout and look). Fonts are bundled WOFF2 files in `fonts/`.

Pure modules (focus geometry, key queue, fallback decisions, recovery decisions, Apps & Inputs rules, settings import,
prayer times, weather parsing, news, credits, the theme engine) need no page and are unit-tested in Node.

### How a screen is drawn and driven

- `render()` writes `#top` and `#scr` as HTML strings, redraws an open overlay, attaches reality labels and restores
  focus by element id. Focusing a different title or game does not redraw the screen: `queueHero()` refreshes only the
  hero and background, 260 ms after the last key press.
- Focusable elements carry `data-f`; rows carry `data-row` (row memory), vertical scrollers `data-vs`. `data-onf`
  says what focusing an element changes, `data-a="kind:value"` what OK does, and `data-cap` which reality-register entry
  describes it.
- Back walks toward Home (picture-only, Ambient, modal, Settings page, overlay, room) and stops there; it never closes
  Foyer. LG's Home key never reaches an app, so it always opens LG Home.

## Platform adapter

`src/platform/webos.js` wraps `PalmServiceBridge`, the bridge every webOS web app has, so no LG library is bundled.

- `luna(uri, params, timeout)` makes one request and takes the first answer. It rejects on `returnValue: false`, on a
  timeout, and off a TV (`no-bridge`), which is how the browser preview falls back to its simulated behaviour.
- `launchApp(id, params)` (`applicationManager/launch`), `launchInput(n)` (`com.webos.app.hdmiN`), `deviceInfo()`
  (`PalmSystem.deviceInfo`), `onRelaunch()` (`webOSRelaunch`), and `listLaunchPoints()` and `foregroundApp()`, which the
  reference TV refuses to a Developer Mode app.

`src/services/tv-apps.js` builds on it. Each catalogue app has candidate webOS IDs (`WEBOS_IDS`, extended by a pack's
`webos` field). At start Foyer hides apps from the last answer at once, then 2.5 s later asks
`applicationManager/getAppLoadStatus` which candidate is installed, stores the result in `localStorage` and redraws Home
if the set changed. `tvInputs()` reads `com.webos.service.eim/getAllInputStatus`; it works on the reference TV but the
interface does not use it yet.

When the owner presses OK, `act()` maps the item to a webOS ID (an input's port becomes `com.webos.app.hdmiN`) and, on a
TV, launches it and reports a refusal in a toast. In a browser the same action shows the simulated message with its
reality label. Which calls the reference TV allows and refuses is listed in the [feature matrix](feature-matrix.md#platform).

## Content packs

Foyer's code contains no artwork and no catalogue. A content pack is a folder with `pack.js` and its `assets/`.
`pack.js` assigns one object, `window.FOYER_PACK`, in the format `foyer-pack/1`: `assets` (games, titles, photos,
icons) and `catalogue` (apps, featured titles, rows, games, library, photos by part of the day, headlines, agenda, sports,
play history, artworks, credits). Everything after the core fields is optional; a screen without data says what is missing.

- **Loading.** `loadPack()` adds each listed URL as a classic `<script>`, which works from `file://` where `fetch` does
  not. In development the list is `private/pack.js demo/pack.js`; the build changes it to `content/pack.js`.
  `usePack()` checks the format, resolves asset paths against the pack's own URL and applies the curation.
- **The demo pack** (`demo/`) holds openly licensed photographs, paintings and open-movie art, each listed in
  `LICENSES/assets.json`. It is generated by `tools/artwork/build_demo.py`, never edited by hand.
- **Your own private pack** (see [artwork.md](artwork.md)) is built on your computer by `tools/artwork/build_pack.py`,
  lives outside the repository, is served by `tools/serve.py --private PATH` at `/private/`, and can be packaged into an
  IPK for your own TV. It never enters the repository.

A pack is a script generated by Foyer's own tools and is trusted like the app. Themes, which may come from strangers, are
the opposite: data only.

## Theme Engine

The format and its rules are in [theme-engine.md](theme-engine.md). The pieces:

| Part | Role |
|---|---|
| `schema/foyer-theme-2.schema.json` | The `foyer-theme/2` contract (JSON Schema 2020-12, closed). |
| `engine/validate.js` | Validation in layers: raw text, schema, identity, text, licences, references, contrast, layout, files, memory. Errors refuse a package; warnings allow a trial. |
| `engine/schema-lite.js`, `engine/checks.js`, `engine/canonical.js` | A dependency-free schema validator (cross-checked against Ajv in the tests), pure checks (contrast, image and font headers, versions, layout reachability), and canonical JSON with SHA-256. The same files run in the browser, in Node and in CI. |
| `engine/signing-node.js`, `tools/theme-sign.mjs` | Ed25519 signatures for packages and a signed index with rollback, freeze and revocation checks. Node only: Chromium 120 has no WebCrypto Ed25519. The app does not verify signatures yet. |
| `themes/<id>/theme.json` | The built-in themes as `foyer-theme/2` packages; `styles/themes/<id>.css` and `src/themes/registry.js` draw them. |
| `tools/validate-theme.mjs` | The command-line validator used by `npm run validate:themes` and CI. |

In the app, `src/services/theme-io.js` loads the built-in manifests (inlined by the build, fetched in development),
checks a chosen `theme.json` with `engine/validate.js` and explains each finding in both languages, exports the current
look as a manifest, and turns a theme's colour, type, radius and scale tokens into a fixed set of CSS custom properties.
Properties that decide cost (`filter`, `backdrop-filter`, blend modes, transitions) are never tokens. Only the four
built-in presets can be drawn; `grid`, `almanac` and `atelier` pass the validator but are refused with an explanation.

**Trial and recovery.** A theme is tried for 30 seconds over its built-in layout, with focus on "Go back now" for the
first 1.5 s, and is never written to saved settings while on trial. Before a theme is tried or applied,
`recovery.js` writes a pending flag. It is cleared when an applied theme has drawn two frames and run for a second, or
when a trial ends. At start, a
pending flag, or a second start within 60 s of a theme change, returns Foyer to Premiere with a message saying why.
Five presses of Back within two seconds (`input.js`) restore Premiere with default glass and motion from anywhere.

## Build

`tools/build.mjs` (`npm run build`) writes `dist/`, which Git ignores:

```
src/ + engine/                     --esbuild: one IIFE, target chrome120, minified-->  dist/foyer.js (+ .map)
themes/*/theme.json + the schema   --inlined with esbuild "define"----------------->  (inside foyer.js)
app/index.html                     --module script -> foyer.js,
                                     packs -> content/pack.js---------------------->  dist/index.html
styles/, fonts/                    --copied---------------------------------------->  dist/styles/, dist/fonts/
```

Why a bundle: webOS loads packaged apps from `file://`, where ES modules and `fetch` are blocked. The content pack stays
outside the bundle and is added as `content/` when packaging.

## webOS packaging

`tools/package-webos.mjs [--pack DIR] [--out DIR] [--no-build]` builds `dist/`, then stages:

- `dist/` without source maps;
- `webos/appinfo.json`, with the version taken from `package.json` (prerelease suffix removed);
- the launcher icons `webos/icon.png` (80×80) and `webos/largeIcon.png` (130×130), drawn by
  `tools/make-webos-icons.py`, and `webos/splash-mark.png`;
- a content pack as `content/`: the demo pack unless `--pack` names another folder.

It refuses key files and key-like strings in the staged files, then runs `ares-package` from LG's webOS CLI (found by
`tools/ares.mjs`). The IPK goes to `.cache/webos/` unless `--out` points outside the repository; a pack inside the
repository must be `demo/`. Installing is described in [install.md](install.md).

`webos/appinfo.json` declares a web app with id `io.github.mahmoudsamirebeid.foyer`, `resolution: 1920x1080`,
`disableBackHistoryAPI: true` (the Back key arrives as key code 461 and Foyer handles it) and `handlesRelaunch: true`
(opening Foyer while it runs sends `webOSRelaunch`, which returns to Home without a reload).

## TV tools

`tools/tv.mjs <device> <command>` starts `ares-inspect` for Foyer, which forwards the TV's web inspector over the
Developer Mode connection, finds Foyer's page and speaks the Chrome DevTools Protocol to it. It installs and changes
nothing on the TV. Commands: `shot`, `keys`, `eval`, `frames`, `timing` and `trace`; see
[development.md](development.md#measuring-on-a-tv). `timing` reads `window.__foyerReady`, set two frames after the first
render.

## Lifecycle

| Moment | What happens |
|---|---|
| Start | `main.js` loads the pack and themes; `boot()` restores settings, checks recovery, binds input and lifecycle, fetches weather, renders, and on a TV hides apps the TV lacks and listens for relaunch. A 3-second frame measurement runs 1.2 s later. |
| Running | A 5-second tick updates clocks, prayer times and weather age, starts the background drift after 4 s without input, and opens Ambient after two idle minutes on Home. |
| Hidden | On `visibilitychange`, Foyer sleeps: Ambient closes, a theme trial reverts, the tick does nothing, frame measurement stops, and nothing is fetched. |
| Shown again | The idle clock restarts and weather refreshes if it is due. |
| Relaunched | `webOSRelaunch` returns to Home. |

**Measured on the reference TV:** when Foyer opened YouTube, the TV closed Foyer; it was not running 30 s later, so it
used no CPU while YouTube was in front. Every return to Foyer is therefore a cold start (about 2 s to first content when
its files are cached), and anything that must survive lives in `localStorage`: settings, the installed-app answer, the
last weather reading and the recovery record. Start-up time matters more than behaviour in the background.

## Performance rules learned on the TV

Measured on the reference TV (LG 55NANO80T6A, webOS 25, Chromium 120) with `tools/tv.mjs`. The TV had about 170 MB of
memory free and 416 MB of swap in use before Foyer started.

| Rule | Why (measured) | Where |
|---|---|---|
| Never write custom properties or data attributes on the root (`#tv`) while the owner navigates. Theme variables are written only when they change; per-artwork values (`--plate`, `--px`, `--py`, `--art`) sit on the elements that use them. | One custom-property change on `#tv` restyled all 158 elements: 21–35 ms. A class change on a row or card: 1.5–5.6 ms. | `app.js` (`setVar`, `setData`), `core/background.js`, `core/glass.js` |
| Read layout in one batch, then write; run at most once per frame. | Reading each panel's position after writing the previous one forced 368 layouts in 2.6 s. After the fix, forced layouts in the same key-press trace fell from 318 ms to 38–46 ms in total. | `core/glass.js` |
| Start effects after the remote rests: the hero and backdrop change 260 ms after the last key, the background drift starts after 4 s without input, the crossfade lasts 0.5 s. | With every transition off, focus moved at 58–59 fps; with hero and backdrop hidden, at 51–54 fps; with both on, at 35–46 fps. | `app.js` (`queueHero`, the tick), `core/background.js`, `styles/foyer.css` |
| Animate only `transform` and `opacity`; decode the next background before the crossfade; keep the backdrop layer exact-size and opaque. | Full-screen layers are the remaining cost on this TV's GPU. | `core/background.js`, `styles/foyer.css` |
| Baked glass by default; `backdrop-filter` only when the owner picks live glass. | Live blur is the most expensive effect on TV GPUs ([feasibility.md](feasibility.md#6-performance-plan)); it has not been measured here. | `styles/foyer.css`, `services/capabilities.js` |
| At most two focus moves per frame; extra presses from a held key are dropped. | Keeps a slow frame from turning into a runaway focus. | `core/keygate.js`, `core/input.js` |

Together these took the worst frame while moving from 367 ms to 100–150 ms (isolated outliers up to 630 ms) and the
frame rate while moving from 17–38 to 35–46 fps; idle stays at 60 fps. The target is 55 fps or more ([roadmap](roadmap.md)).
