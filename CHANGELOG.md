# Changelog

All notable changes to Foyer are listed here. Versions follow [Semantic Versioning](https://semver.org/); see [docs/releases.md](docs/releases.md).

## [Unreleased]

### Added
- First public version of the code, restructured from the private prototype into ES modules with unit tests.
- Full-screen TV entry (`app/index.html`) without development controls; the desktop preview with theme switcher and key legend is `app/preview.html`.
- Content packs: Foyer's code no longer contains any artwork or catalogue. It loads a private pack when present and the public demo pack otherwise.
- Theme Engine 2: the `foyer-theme/2` JSON Schema, a dependency-free validator (references, contrast, layout reachability, licences, file hashes and headers, memory estimate), Ed25519 signatures for packages and a signed index with rollback, freeze and revocation checks.
- Built-in themes Premiere, Arena, Mirage and Diwan as validated theme packages; an example custom-layout theme.
- A guard that fails CI on credentials, private paths, personal addresses, AI attribution in commit metadata, or media without a licence entry, across the full Git history.
- Rooms: Home plus Watch, Play and Today, reached from the top bar or the red, green and yellow keys (blue opens Ambient). Back walks toward Home and stops there.
- Today room: the time with Gregorian and Hijri dates, weather now and for the next six hours (the last reading is kept with its age), all five prayer times computed on the device, headlines with a summary reader, agenda, next match and "up next". Sample items are labelled.
- Settings, opened from Control Center: Theme Studio; Apps & Inputs (order, show or hide, input names, which input is the console); Language & region (language, digits, city for weather and prayer times); Backup (export and import a settings file, with a preview of every change); Credits; About (version, content pack, reality-label legend).
- Theme import and export: export writes the current look as a `foyer-theme/2` manifest checked before download; import checks a chosen `theme.json` with the same validator as the command-line tools and explains each finding in English and Arabic. A passing theme on a built-in layout can be tried for 30 seconds.
- Recovery: a pending-theme flag returns Foyer to Premiere if it restarts during a trial or before a new theme has run cleanly, or starts twice within 60 seconds of a theme change. Five presses of Back within two seconds restore Premiere with default glass and motion from anywhere.
- Comfort: a key queue (at most two focus moves per frame); a self-measured fallback that lowers glass, then motion, after too many slow frames, with Undo; optional synthesized interface sounds, off by default; "Show only the picture".
- webOS packaging: `tools/package-webos.mjs` builds an IPK from `dist/`, `webos/appinfo.json`, Foyer's own launcher icons and a content pack (the demo pack unless another is given); IPKs are written to `.cache/webos/`. Installation guide in `docs/install.md`.
- Platform adapter `src/platform/webos.js` over PalmServiceBridge: on a TV, tiles open apps by ID, inputs open as `com.webos.app.hdmiN`, and apps the TV does not have are hidden after an installed check. In a browser the same actions stay simulated.
- `tools/tv.mjs`: screenshots, remote key presses, expressions, frame-time sampling, start-up timings and timeline traces on a TV through the Developer Mode inspector.
- Demo pack and artwork tools: `tools/artwork/` builds the public demo pack from openly licensed sources (licence checks, crops, pre-blurred plates, monogram app tiles, `LICENSES/assets.json` entries) and, separately, a private pack for your own TV.
- Documentation: architecture, development, feature matrix and roadmap.

### Changed
- Performance fixes driven by the first TV measurements: glass panel positions are read in one pass and written only when they change; per-artwork values moved off the root element onto the elements that use them, and the root's theme variables and data attributes are written only when they change; the hero and backdrop change 260 ms after the remote rests; the background drift starts only after 4 s without input; the crossfade is 0.5 s instead of 0.7 s; the backdrop layer is exact-size and opaque.

### Tested on a TV
- First installation on an LG 55NANO80T6A (webOS 25, firmware 33.31.75, Chromium 120) as a Developer Mode app.
- Measured: first content 2.76 s after installing and 2.05 s when returning from another app; 60 fps at rest; 35–46 fps while moving focus (17–38 before the fixes above), worst frame 100–150 ms (367 ms before); 38 MB of memory after start, 69 MB after browsing.
- Opening apps by ID and checking whether an app is installed work; the input list is readable. The installed-app list, the app in front, and picture and power settings are refused to a Developer Mode app. The TV closes Foyer when a large app opens.
- Not yet tested on a TV: switching HDMI inputs, the pointer, Arabic layouts, long sessions, Ambient over time and theme switching time.

## Before the public repository

Two private prototypes preceded this repository (December 2026): a concept prototype with procedurally drawn art, and a visual prototype with licensed-for-personal-use artwork. Their history is not included, because it contains artwork that cannot be redistributed; their design decisions are recorded in [docs/vision.md](docs/vision.md) and [docs/theme-engine.md](docs/theme-engine.md).
