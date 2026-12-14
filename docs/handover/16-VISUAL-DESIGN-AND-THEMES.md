# 16. Visual design and themes

This document is for continuing Foyer's visual direction, not replacing it. It covers where the direction came from,
what each of the four themes is, how far each has been built in the web build and the native build, the rules for
type, motion, artwork and Arabic, and what is still missing. It summarises and links the authoritative documents
instead of repeating them.

Labels follow the handover's convention: **Verified** (measured or seen on the reference TV), **Source** (read in this
repository's code), **Community** (third-party reports), **Inferred** (reasoning only). Paths under `private/` are
local, Git-ignored evidence ([14](14-EVIDENCE-INDEX.md)); they never go into a public file.

## 1. Ground rules for visual work

These come from the owner's messages (`private/handover/owner-messages.md`, messages 3, 6, 7, 12, 20 and 30) and are
binding unless the owner changes them.

| Rule | Where it comes from |
|---|---|
| Keep exactly four themes: Premiere, Arena, Mirage, Diwan. Improve them instead of adding more. A new theme only if it offers something an existing theme cannot. | Owner, messages 7 and 20 (Almanac and Atelier: message 7); [docs/vision.md](../vision.md), [docs/roadmap.md](../roadmap.md) item 4 |
| Each theme is a complete visual language: layout, navigation, type, focus, material, background, motion, information hierarchy and Ambient Mode. A palette or wallpaper change is not a theme. | Owner, messages 3 and 6; [docs/vision.md](../vision.md) "Themes" |
| Almanac and Atelier are not separate themes. Their ideas go into Diwan, the Today room and an Ambient "Art" source. | [docs/roadmap.md](../roadmap.md) item 4 and Next item 6 |
| The native build must keep or improve the visual ambition (glass, cinematic backgrounds, real artwork, type, motion, focus, Arabic and RTL, Ambient Mode), tuned for the TV's GPU instead of copying expensive web effects. | Owner, message 12, section 10 |
| Arena is PlayStation-oriented but optional, and Foyer depends on no gaming platform. Simulated gaming data is always labelled. | Owner, messages 6 and 7; [docs/feasibility.md](../feasibility.md) section 5 |
| Real artwork only where its terms allow; private artwork never enters the repository or a public screenshot. | Owner, message 6; [docs/artwork.md](../artwork.md), [docs/licensing.md](../licensing.md) |
| The web build is the visual reference. Each native Home was ported from it and names its web source files in its header comment. Port, do not redesign. | **Source**: `native/qml/themes/*.qml` header comments |
| Results count only when measured on the TV. Desktop previews and Chrome tests prove layout, not smoothness. | [docs/native/validation.md](../native/validation.md), [docs/native/architecture.md](../native/architecture.md) |

## 2. Where the direction came from

| When (2026) | Artefact | What it decided | Where |
|---|---|---|---|
| 12 Dec | Design study, first round | Three directions: **Premiere** (a stage: the next film, game or briefing fills the screen), **Instrument** (a detented dial of places) and **Window** (a living landscape that follows the daylight). Premiere recommended, borrowing Instrument's wheel and Window's time awareness. Principles: "a home screen should be a foyer, not a living room", focus is light, colour suited to an LCD, speed is the luxury, quiet by default; only position, scale and opacity animate; reduced motion turns the push-in and drift off. | `private/archive/foyer-design-study.html` |
| 12 Dec | Concept prototype | Procedurally drawn art, no real artwork. | `private/archive/foyer-prototype/` |
| 13 Dec | Research and design, second round | Four themes: Premiere (default), Daylight (light editorial), Arena (game tiles) and Liquid (live blur, off by default). "Baked glass" adopted as the consensus of every fast webOS launcher. Borrow MIT-licensed techniques with credit; fork nothing. | `private/archive/foyer-report/index.html`; `private/archive/reports/Foyer webOS launcher research.md` |
| 13 Dec | Visual iteration with real artwork ("Foyer v2", the private web prototype) | Daylight and Liquid replaced by **Mirage** and **Diwan**. Each theme becomes a room with its own grammar. Mirage was first called Lumen and Diwan was first called Majlis; both were renamed because other people's MIT launchers carry those names (no code from either is reused). | `private/archive/reports/Foyer visual language and theme engine.md` (with `Foyer v2 screens/`); `private/archive/research_notes/Foyer visual language and theme engine/prototype_build.md`; prototype in `private/foyer-local/` |
| 13 Dec | Phase 4 design spec | Product structure (Home, three rooms, states, one overlay, settings), the Today room, Apps & Inputs, and two more themes, Almanac and Atelier, later folded into Diwan, Today and Ambient. | `private/archive/research_notes/Foyer product and platform research/phase4_design_spec.md` |
| 13 Dec | Public repository, web 0.3.0 | The four themes as validated `foyer-theme/2` packages; vision, theme engine and licensing documents. | Commit `8b7b738`; [docs/vision.md](../vision.md) |
| 13–14 Dec | Native build | Premiere Home (`4d38919`, `50a2116`), Arena, Mirage and Diwan Homes and frosted glass (`24325ac`), Ambient Mode (`c9212c6`). | [docs/native/architecture.md](../native/architecture.md) |

The visual-language report says "the earlier design study proposed Premiere, Daylight, Arena and Liquid". That refers
to the second round (`foyer-report/index.html`), not to `foyer-design-study.html`, whose three directions were
Premiere, Instrument and Window.

The research behind the visual language, with sources, is in `private/archive/research_notes/` (TV visual language and
motion norms, premium TV and console references, live runs of other launchers' themes, theme-system prior art,
artwork rights). The reference images there are other people's property and are kept only for study
(`visual_references/INDEX.md` says so at the top).

## 3. Principles in force

[docs/vision.md](../vision.md) is authoritative. In short:

- **A launcher first.** Apps and inputs are always one press away; everything else only improves the moment before a choice.
- **Art leads, effects follow.** The picture carries the look; glass, depth and focus light are prepared in advance and animated with transform and opacity only.
- **Bilingual by construction.** Arabic and English are equal, layouts mirror, Arabic type is sized for 3 m, the Hijri date appears where the date does.
- **Honest.** Each feature says whether it works, is simulated, is untested or is impossible (reality labels in the web build).
- **The TV comes first.** Nothing runs while another app or input is in front; Foyer never touches picture, sound or Game Mode.

## 4. The four themes

Each theme is a `foyer-theme/2` manifest in `themes/<id>/theme.json` (tokens: colours, type, radius, glass, motion,
focus, background, Ambient). The web build draws it with `src/screens/<screen>.js` and `styles/themes/<id>.css`; the
native build with `native/qml/themes/<Name>Home.qml` and the shared components in `native/qml/components/`.

### 4.1 Premiere: the screening room

| | |
|---|---|
| Intent | "Your next film fills the wall; everything else waits below it." The recommended direction of the first study, the default theme, and the theme every TV measurement started with. |
| Audience | Everyone by default; film and series watchers first. |
| Layout | Full-screen backdrop of the focused title. Hero at the start edge: an italic accent kicker ("Featured"), the title's own logo art (the Arabic logo in Arabic) or its name set large, a facts line (year, genres, runtime or seasons, rating), a two-line overview, and a "Watch on (service)" pill. Rows below that keep the hero visible: Featured, Apps, and games (web) or inputs (native). App Spotlight: focusing an app turns the hero into what streams on it. |
| Colour | Background `#000000`, ink `#f6f1e7`, dim ink at 64%, accent gold `#e8c27a`. A dark cinematic scrim from the text side, the bottom and the top. |
| Type | Bodoni Moda for display (italic for the clock and kicker), Readex Pro for text, Amiri for Arabic. |
| Focus | `lift-sheen`: the card rises 8 px and grows to 1.08, an ink ring appears, and one diagonal band of light passes over it once (0.95 s, after 0.32 s). Rows without focus sit at 82% opacity. |
| Motion and background | Full profile. The backdrop changes only after the remote rests, crossfades in 0.5 s and drifts once (Ken Burns), then stays still. |
| Ambient | The featured titles' backdrops with each title's logo at the bottom end; the clock in Bodoni italic at the bottom start. |
| Web build | Complete: Home, the Watch room's cinema layout, title details. Public screenshots: `docs/screenshots/home-premiere.jpg`, `docs/screenshots/watch-ar.jpg`. |
| Native build | **Verified on the TV** since 0.4.0 (`4d38919`, `50a2116`): hero, Featured (from the content pack), Apps (the TV's real app list) and Inputs rows, App Spotlight, Watch-on and app launch, saved view, Ambient Mode (0.5.0). The top bar shows the time and both dates only: no room tabs, weather or toolbar. Files: `PremiereHome.qml`, `Hero.qml`, `Shelf.qml`, `Card.qml`, `Sheen.qml`, `Backdrop.qml`, `TopBar.qml`. |
| Measured (native) | Key to next frame, median 14–24 ms. 0–3 frames over 33 ms per 3–7 s segment, worst 143 ms on a row's first visit; 0 while a key is held. Resident 47.5–52 MB, peak 56.0–61.0 MB during a crossfade ([validation.md](../native/validation.md), Frame rate and Memory rows). |
| Remaining | Remove the first-visit spikes (P2 in [10](10-KNOWN-ISSUES.md)); the games row, title details page and Watch room natively; the focused-app colour glow from the Phase 4 spec (section 7b; the web build only tints the Control Center's glow with the artwork's accent colour, `src/core/background.js`). |

### 4.2 Arena: the game center

| | |
|---|---|
| Intent | A PS5-style game hub that stays Foyer's own: the principles of a console home (a fixed focus anchor, only the focused tile named, an activity board) with Foyer's proportions, type and focus. It must not read as a PS5 replica (Phase 4 spec, section 7b). |
| Audience | The owner as a PS5 player; anyone who wants games first. Optional. |
| Layout | Square tiles across the top: the content pack's games, a divider, then apps. The focused tile grows to 1.5 times from its top corner, its neighbours make room, and its name appears under it. Behind: the focused game's own art. Below the tiles: the game's logo (dark logos drawn white), genres and developer, a two-line description, Play (only when a console input exists) and, in the web build, a "…" button. Underneath: cards for screenshots, "About this game" and "Plays on PlayStation 5" (which explains that Foyer switches the input and the game starts on the console). For an app: what streams on it. |
| Colour | Background `#05070c`, ink white, accent blue `#3d7bff`; the art supplies the rest. Scrim in the night colour. |
| Type | Saira for display and text, Alexandria for Arabic. |
| Focus | `ring-expand`: a white ring and the tile expansion, 320 ms. |
| Motion and background | Full profile, no Ken Burns (the game art stays still). |
| Ambient | The games' hero art, clock at the top start. |
| Web build | Complete; the same game hub is the Play room in every theme (`src/screens/game-center.js`). Public screenshot: `docs/screenshots/play-arena.jpg`. |
| Native build | **Verified on the TV** since `24325ac`: tiles, hero, logo, facts, Play, and the three cards. The cards are information only: the screenshot viewer and the About page are not native yet, so nothing pretends to open them (header of `ArenaHome.qml`). |
| Measured (native) | 0 frames over 33 ms (worst 32.7 ms); key to frame 24.7 ms median; 54.8 MB resident. Switching from Premiere to Arena peaked at 62.5 MB, over the 60 MB budget (P3). |
| Remaining | Screenshot viewer and gallery, About page, library and activity cards, the zoom-through launch (web `launchFx`). Trophies, playtime and friends stay samples (no PlayStation account is used). HDMI switching from Play is untested: automated tests must never press OK on the Inputs row, an Arena game tile or Play ([13](13-SAFETY-AND-RECOVERY.md)). |

### 4.3 Mirage: liquid glass over a living photograph

| | |
|---|---|
| Intent | A calm, photographic home: the time set large over a photograph of the time of day, frosted-glass glances, and a floating dock that magnifies as focus moves. |
| Audience | Anyone who wants the TV to look quiet and beautiful between uses. |
| Layout | A large thin clock at the top start with the Gregorian and Hijri dates. Glass glances in the middle: the next prayer with a ring that fills over the six hours before it, the weather now (web only), and a featured title (web) or what is on the focused app (native). A floating glass dock along the bottom: 96 px icons; the focused one rises and grows to 1.34, its neighbours to 1.12, its name above it, and a short glowing "puck" under it. The photograph's credit at the bottom start. |
| Colour | Background `#0a1018`, ink and accent white; a soft scrim toward the clock's corner and the bottom. |
| Type | Readex Pro throughout; the clock in Extra Light and Light. |
| Focus | `magnify-puck`, 280 ms for the dock, 320 ms for the puck. |
| Material | **Baked glass**: never a per-frame blur. Web: a 480×270 pre-blurred plate per background, painted at each panel's screen position, with a veil chosen from the background's luminance grid and a light rim (`src/core/glass.js`). Native: a small blurred copy of the backdrop made once per photograph in C++ (`BackdropImages.cpp`), sampled by `GlassPanel.qml`, decoded only for a Home that draws glass. Live blur exists only in the web build, as an owner option, and is unmeasured. |
| Background | Day-part photographs (dawn, day, dusk, night) from the content pack; one slow drift of 30 s. |
| Ambient | Day-part photographs under a glass clock card. |
| Web build | Complete. Public screenshot: `docs/screenshots/home-mirage.jpg`. |
| Native build | **Verified on the TV** since `24325ac`: clock, prayer and spotlight glances, dock, puck, frosted glass. The weather glance is left out because there is no native weather service yet (`MirageHome.qml` header; [docs/native/architecture.md](../native/architecture.md), N2). |
| Measured (native) | 0 frames over 33 ms (worst 26.7 ms); key to frame 19.3 ms median; 54.5 MB resident. |
| Remaining | A native weather service (Open-Meteo, with "Weather data by Open-Meteo.com" next to every reading, [docs/licensing.md](../licensing.md)) and the weather glance; the featured-title glance. From the research: a depth cut-out of the scene over the clock (best premium-to-cost idea found, about 8 MB per scene, nothing per frame) and per-photograph clock positions, because the large clock competes with bright areas of some photographs (`reports/Foyer visual language and theme engine.md`). |

### 4.4 Diwan: Arabic first

| | |
|---|---|
| Intent | A framed, quiet room (a majlis): the time, the Hijri date, the next prayer, a greeting, and the apps as a written list. Arabic is the first language of the composition, not a translation. |
| Audience | Arabic-speaking households and anyone who wants prayer times and the Hijri calendar at a glance. The base for a future Islamic experience (section 14). |
| Layout | A gold hairline frame with corner ornaments. The wordmark in Aref Ruqaa ("الديوان" in Arabic, "Diwan" in English) with the other language's name small and italic beside it. A large Amiri clock with the day period set small (ص or م in Arabic) and Arabic-Indic digits in Arabic; the Gregorian and Hijri dates; the greeting "حيّاكم الله" ("Welcome home"). The apps as a vertical list with small icons, fading toward the bottom. For the focused app, up to three posters of what streams on it. Along the bottom, the five prayers (sunrise left out) with the next one marked by a diamond and a countdown. The photograph's credit. |
| Colour | Night `#0d1326`, gold `#d6b06a`, sand `#efe3c8`, ink `#f3ead6`. The scrim is the night colour, deep on the list's side and along the bottom. |
| Type | Amiri for display and Arabic, Readex Pro for text (Light for the list), Aref Ruqaa for the wordmark and greeting. Type scale 1.1. |
| Focus | `underline`: a gold line grows from the start edge (400 ms), a diamond appears, the name turns gold. Nothing scales. |
| Motion, material, background | Gentle profile, solid panels (no glass). The manifest turns Ken Burns off and the native build has no drift; the web build still gives Diwan a slow 80 s drift when motion is `full` (`styles/themes/diwan.css`). Warm Egyptian photographs of the Nile and Cairo. |
| Ambient | Those photographs under a gold Amiri clock in the start corner, over the dark part of the picture. A centred clock in the prototype sat over the sun, where the veil turned the yellow olive (visual-language report). |
| Behaviour rule | Prayer times are shown on Home only. Diwan sends no notifications, and none while a game is playing (`DiwanHome.qml` header; owner, message 12). |
| Web build | Complete. Public screenshot: `docs/screenshots/home-diwan-ar.jpg` (Arabic). |
| Native build | **Verified on the TV** since `24325ac`. Line boxes follow the web build so Amiri's tall line spacing does not push the column into the prayers. Aref Ruqaa is loaded only when Diwan is chosen. Prayer times are computed on the TV for Cairo, the default; the native app has no city setting yet. |
| Measured (native) | 0 frames over 33 ms (worst 29.5 ms); key to frame 8.2 ms median; 35.8 MB after a fresh launch, peak 45.7 MB. |
| Remaining | A city and calculation-method setting; the Almanac ideas (a day sheet with Gregorian, Hijri and Coptic dates, day and night paper); the Islamic experience in section 14. |

### 4.5 What the theme tokens actually drive

The schema accepts more than each build uses today (**Source**, code read on 14 Dec 2026). Know this before changing a
`theme.json` and expecting a visible change.

| Token | Web build | Native build |
|---|---|---|
| `tokens.color` | Yes (CSS custom properties; built-in themes also set the same colours in their CSS) | Yes (`Theme.cpp` converts `#rrggbbaa` to Qt's `#aarrggbb`) |
| `tokens.type` (faces) | Imported themes only; built-in themes keep their type in CSS | Yes: decides which fonts are registered and drawn |
| `tokens.type.scale` | Yes (`--tscale`) | Yes |
| `tokens.radius.card` | Imported themes only | Not used (radii are fixed per component) |
| `tokens.motion.profile` | No: motion is the owner's global setting (`S.motion`) | Yes: `full` enables the drift and Premiere's sheen |
| `tokens.motion.focusScale` | No (each theme's CSS sets its own) | Yes, in `Card.qml` (Premiere) |
| `tokens.motion.durationMs` | No | No (durations are fixed in each QML file) |
| `tokens.glass` | No: material is the owner's global setting (`S.material`) | No: Mirage always draws frosted glass |
| `tokens.focus.style` | Registry and CSS per theme | `Card.qml` reads it |
| `ambient.source`, `ambient.clock` | Per theme in code | Yes (`Shell.qml`, `HomeData.qml`, `Ambient.qml`) |
| `ambient.idleMinutes` | No: fixed two minutes on Home | Yes (10), but the TV's own 3-minute screensaver request usually comes first |

## 5. Theme engine and schema

Authoritative: [docs/theme-engine.md](../theme-engine.md) (format, rules, validation, signing, trial and recovery) and
[docs/architecture.md](../architecture.md), "Theme Engine" (which file does what). The pieces:

| Piece | Path | Status |
|---|---|---|
| Schema (`foyer-theme/2`, JSON Schema 2020-12, closed) | `schema/foyer-theme-2.schema.json` (the only schema file) | Implemented |
| Validator, dependency-free (raw text, schema, identity, text, licences, references, contrast, layout, files, memory) | `engine/validate.js`, `engine/schema-lite.js`, `engine/checks.js`, `engine/canonical.js` | Implemented, tested (`tests/unit/theme-engine.test.mjs`, `theme-schema-ajv.test.mjs` cross-checks with Ajv) |
| Command line | `tools/validate-theme.mjs`; `npm run validate:themes` | On 14 Dec 2026, run locally: all four built-in themes and `examples/themes/courtyard` PASS (theoretical image estimate about 15.8 MB each) |
| Signatures and signed index (Ed25519) | `engine/signing-node.js`, `tools/theme-sign.mjs` | Node only; neither app verifies signatures yet |
| Built-in themes | `themes/{premiere,arena,mirage,diwan}/theme.json` | Validated in CI; copied into the native package by `native/tools/build.mjs` |
| Example custom layout | `examples/themes/courtyard/theme.json` (`grid` preset) | Passes the validator; neither build can draw `grid` layouts yet |
| Import, export, trial (web) | `src/services/theme-io.js`, `src/overlays/studio.js`, `src/services/recovery.js` | Browser only (file picker and download) |
| Native theme loading | `native/src/core/Theme.cpp`: reads every `themes/*/theme.json`, `select()` falls back to Premiere for an unknown preset; `applyCustom()` lays a stored custom theme's tokens over its preset | No import screen natively; a custom theme can only arrive through the stored settings |

Presets `almanac`, `atelier` and `grid` pass the validator but are refused by the web app with an explanation, and the
native Shell falls back to Premiere's Home for any preset it does not know (`Shell.qml`, `homes` map).

## 6. Fonts and their licences

Authoritative: [docs/licensing.md](../licensing.md) (fonts and the native build table), `LICENSES/fonts/`,
`LICENSES/assets.json` (entries `fonts/<Family>-*.woff2`) and `NOTICE`. All fonts are SIL OFL 1.1.

| Family | Used by | In `fonts/` | Native cuts (`native/tools/fonts.py`) |
|---|---|---|---|
| Readex Pro | Body text in every theme; Mirage throughout; always loaded natively | Yes (latin, latin-ext, arabic) | 300, 400, 500, 600 |
| Bodoni Moda | Premiere display, clock and kicker (italic) | Yes (latin, latin-ext) | 400, 500, upright and italic; optical size pinned to 48 |
| Amiri | Premiere and Diwan Arabic; Diwan display | Yes | 400, 700, italic 400 |
| Saira | Arena | Yes (latin, latin-ext) | 400–700; width pinned to normal (its variable default is Thin) |
| Alexandria | Arena Arabic | Yes | 400, 500, 700 |
| Aref Ruqaa | Diwan wordmark and greeting | Yes | 400, 700 |
| Markazi Text | Named by the schema and the Courtyard example; Almanac idea | **No**: licence text and `assets.json` entry exist, the WOFF2 files do not | None |
| Newsreader | Named by the schema; Atelier idea | **No**: as above | None |

How the native build uses them (**Source**): Qt 5.12 on the TV cannot read WOFF2, draws a variable font only at its
default instance, and picks one file per family name. `fonts.py` therefore cuts static weights from the WOFF2 files,
merges the Latin and Arabic subsets into one TrueType file per weight, keeps the family names (it stops if a family's
own name is a Reserved Font Name, since a converted copy is a Modified Version under the OFL) and ships each family's
licence text. `main.cpp` registers only the families the current
theme names, plus Readex Pro, plus Aref Ruqaa for Diwan; the rest load when a theme needs them. Without converted
fonts the build still works and the TV's own fonts are used.

Gap: [docs/theme-engine.md](../theme-engine.md) lists Markazi Text and Newsreader as part of the "bundled set", but
they are not in `fonts/` and the web app's `theme-io.js` treats only the six families above as bundled. A theme that
names them validates and then reports a missing font. Either add the WOFF2 files (with `fonts.css` entries and native
cuts) or correct the document.

New fonts for Diwan's future work (section 14) must be OFL, with the licence text in `LICENSES/fonts/`, an entry in
`LICENSES/assets.json`, and a row in `fonts.py`. `npm run check:secrets` fails on any font without an entry.

## 7. Motion and animation rules

Rules that hold in both builds (sources: [docs/architecture.md](../architecture.md) "Performance rules learned on the
TV", [docs/native/architecture.md](../native/architecture.md) "Rendering rules for this GPU", the design study):

1. Animate only opacity, scale and position (web: `transform` and `opacity`). No layout animation, no live blur, no per-frame scrim (the native build bakes the scrim into the decoded backdrop, which removed most dropped frames: `50a2116`).
2. Nothing moves at rest. The backdrop drifts once after a change, then stops. Ambient Mode is the only long-running animation.
3. Effects wait for the remote to rest: the web hero and backdrop change 260 ms after the last key; the native backdrop waits 450 ms before decoding, so holding a key does not decode a picture per item.
4. Decode every image at its display size, off the main thread, before it fades in.
5. One easing curve: `cubic-bezier(0.2, 0, 0, 1)`.
6. At most two focus moves per frame in the web build (`src/core/keygate.js`).

Signature values (from the CSS, the QML and the visual-language report):

| Element | Value |
|---|---|
| Premiere card focus | 1.08 scale, 8 px lift, 250 ms; sheen 0.95 s after 0.32 s |
| Arena tile | 1.5 scale with the row making room, 320 ms |
| Mirage dock | 1.34 for the focused icon, 1.12 for its neighbours, 280 ms; puck 320 ms |
| Diwan list | Gold underline 400 ms, diamond 300 ms, colour 300 ms; no scale |
| Backdrop crossfade | 0.5 s; Ambient 1.3 s |
| Drift (Ken Burns) | One pass, growing to 1.06. Native: 20 s (Mirage 30 s), none for Arena and Diwan. Web: 30 s, starting after 4 s without input; none for Arena; Diwan 80 s (only when motion is `full`) |
| Native Ambient | A new picture every 60 s, crossfading in 1.3 s; pictures drift for the first 5 minutes, then stay still; the clock block moves every 3 minutes (screen care) |
| Web Ambient | A new photograph every 90 s; each drifts once (24 s) |

**Motion profiles.** `full`, `gentle` and `off`.

- Web (**Source**): a global owner setting in Theme Studio. The system "reduce motion" preference starts Foyer at `gentle`. `gentle` drops the drift and the sheen and shortens the launch zoom (380 ms instead of 620 ms). `off` removes every transition and animation with one CSS rule (`styles/foyer.css`). Five presses of Back restore `full` (or `gentle` under reduced motion).
- Native (**Source**): there is no settings screen and no system reduced-motion signal. The stored setting `motion: "off"` stops the backdrop drift (on Home and in Ambient Mode) and the focus animation of `Card.qml` (Premiere's cards and sheen). **Gap:** only `Shell.qml` and `Card.qml` read the setting. Arena's tile growth, Mirage's dock and puck, Diwan's underline, the backdrop crossfades and the Ambient clock's moves still animate with motion off. Fix this before offering a motion setting natively.

Measured cost on the TV: [docs/native/validation.md](../native/validation.md) (frames per theme, Ambient Mode at 60 fps
drifting and 0.45% of one core still) and [07](07-PERFORMANCE-BASELINE.md).

## 8. Customisation

| What | Web build (0.3.0) | Native build (0.5.x) |
|---|---|---|
| Choose a theme | Theme Studio (gear, Control Center), with a preview card per theme | Stored setting, or the launch parameter `{"theme": "arena"}` (`Shell.qml`, `useTheme`) |
| Material (baked, solid, live) and motion (full, gentle, off) | Theme Studio | Stored `motion` only (see section 7) |
| Type size for the seating distance (2, 2.5, 3 m) | Theme Studio | No |
| Import, export, 30-second trial of a theme | Theme Studio (browser only) | No |
| App order, hidden apps, input names, which input is the console | Settings > Apps & Inputs | No (apps come from the TV's list, pack apps first) |
| Language, digits, city | Settings > Language & region | Stored `lang` and `digits` read at start; no city (Cairo) |
| Settings backup | Export and import a file (browser only) | No |
| Interface sounds, "Show only the picture", reality labels | Yes | No |
| Effects lowered automatically after slow frames, with Undo | Yes (thresholds not calibrated on the TV) | No |

Stored settings use the same keys in both builds (`native/src/core/Store.h`): `theme`, `lang`, `digits`, `motion`,
`custom`, and so on. The native build reads them from `state.json` in its data folder. Details of every web setting:
[docs/feature-matrix.md](../feature-matrix.md), "Theme Studio and Theme Engine" and "Settings".

## 9. Arabic and right-to-left

| | Web build | Native build |
|---|---|---|
| Strings | Every string an `[English, Arabic]` pair in `src/core/i18n.js`; a unit test fails on a missing half | The same strings, exported to `i18n/strings.json` at build time (`native/tools/strings.mjs`) |
| Mirroring | `dir="rtl"`, logical properties, explicit mirrored scrims (`[dir=rtl]` rules) | `LayoutMirroring` on the Shell (`Shell.qml`); the scrim and the drift's origin mirrored (`Backdrop.qml`, `Scrim.qml`); paddings that Qt does not mirror set by hand (`Hero.qml`); Left and Right swapped when stepping through Ambient pictures |
| Arabic type | About 10% larger (`--L`), letter-spacing always 0 | Each theme's Arabic face from its tokens; Diwan follows the web line boxes |
| Digits | Arabic-Indic or Latin, owner's choice | Same choice (`I18n::setDigits`) |
| Hijri date | The browser's `Intl` Umm al-Qura calendar | The TV's own ICU, opened at run time (`native/src/core/Clock.cpp`), Umm al-Qura, the same locales as the web build |
| Titles and logos | Arabic titles, overviews and logos from the pack when present | Same (`titleAr`, `overviewAr`, `logoAr`) |
| Tested | Every element reachable with the arrows in Arabic (`tests/e2e/reachability.e2e.mjs`); Arabic on the TV not measured ([feature-matrix](../feature-matrix.md)) | **Verified** for the proof of concept on 13 Dec: shaping and mirroring correct in all four themes (`private/tv-evidence/NATIVE_ARCHITECTURE.md`, `native-themes/*-rtl.jpg`). For 0.4.0, [docs/native/architecture.md](../native/architecture.md) says all four Homes ran in English and Arabic; no Arabic capture of 0.4.0 is kept in `private/tv-evidence/`. The desktop preview renders Arabic: `node native/tools/preview.mjs --lang ar`. |

How the native Hijri date works: `Clock.cpp` formats it with the TV's own ICU (`libicui18n`, looked up by version at
run time), as commit `4d38919` says; if the TV's ICU is missing, the Hijri date is left out. The committed
`docs/native/architecture.md` said a published Umm al-Qura month table was used; the handover corrects that text
([10](10-KNOWN-ISSUES.md), D5), but its layer diagram still shows a separate `Hijri` box, and there is no such class.

The native build has no language switch on screen. Language and digits come from the stored settings at start-up.

## 10. Artwork: private configuration and public demonstration assets

Authoritative: [docs/artwork.md](../artwork.md), [docs/licensing.md](../licensing.md),
[tools/artwork/README.md](../../tools/artwork/README.md), and the "Content packs" section of
[docs/architecture.md](../architecture.md).

**The rule.** Film, series and game art, app logos and service icons belong to studios, publishers and app makers.
They are used only in the owner's private content pack, on the owner's TV. They are never committed, never attached to
a release, and never shown in a public screenshot, issue or pull request. A screenshot of a private pack is itself
private.

**Content pack format** (`foyer-pack/1`): a folder with `pack.js`, which sets `window.FOYER_PACK` (assets: titles,
games, photos, icons, art; catalogue: apps, featured titles, rows, games, library, photos by part of the day, feeds,
samples, credits), and an `assets/` folder. Both builds read the same packs: the native build evaluates `pack.js` in a
sandboxed JavaScript engine and caches the result (`native/src/core/ContentPack.cpp`).

### Private (local only)

| Folder | What it holds (folder level only) |
|---|---|
| `private/foyer-private-v2/` | The current private pack: `pack.js`, `catalogue.json` and `assets/` (titles, games, icons, photos, art; 382 files, 34 MB). Its catalogue lists 20 titles, 16 games, 13 apps, 6 icons, 13 photographs and 15 artworks, plus feeds, curation and sample data. The web 0.3.0 IPK on the TV was packaged with this pack (`private/tv-evidence/MEASUREMENTS.md`; `private/tv-evidence/redeploy.sh`). |
| `private/foyer-private/` | The first private pack (pack v1: `pack.js` and `assets/`, 337 files). Used for the first TV install on 13 Dec. |
| `private/foyer-local/` | The private web prototype "Foyer v2" (`index.html`, `css/`, `js/`, `fonts/`, `assets/`), its first acquisition tools (`tools/`), the downloaded originals (`_raw/`, 849 files, 765 MB), and `keys.env`. **Never open, print or copy `keys.env`.** |

`catalogue.json` is what you edit to change the private art: TMDB ids for films and series, game names, the apps on the
TV (with names in both languages and how to find their icons), photographs from Wikimedia Commons, museum works,
feeds, curation (featured, rows, games, photographs per part of the day) and samples. The public template is
`tools/artwork/catalogue.example.json`. The builder is `tools/artwork/build_pack.py`; the keys it needs are named
`TMDB` and `SGDB` and live in a local `keys.env` that Git ignores.

Using a private pack:

- Native: `node native/tools/build.mjs ... --pack private/foyer-private-v2 --ipk` works from the permanent workspace. The staged package and IPK are private.
- Web: `tools/serve.py --private` and `tools/package-webos.mjs --pack` **refuse a pack inside the repository** (other than `demo/`). [docs/artwork.md](../artwork.md) step 4 (`--private private`) and `tools/artwork/README.md` (write the pack to `private/`) say otherwise; [docs/install.md](../install.md), [docs/development.md](../development.md), [docs/architecture.md](../architecture.md) and the tools say "outside the repository". In this workspace the packs sit in `private/`, so for the web build copy the pack to a folder outside `D:\TV\Foyer` first, or fix the tools and documents together.

### Public (in the repository)

| What | Path | Licence record |
|---|---|---|
| Demo content pack: open-movie stills and posters (Blender Studio, Xiph mirror), open-source game art, public-domain and CC photographs of Egypt, CC0 museum paintings for the planned Art source, Foyer-drawn monogram app tiles | `demo/pack.js`, `demo/assets/{titles,games,photos,art,icons}/` (173 images) | One entry per file in `LICENSES/assets.json` (author, source, licence, changes). Licences: CC0, public domain, CC BY 2.0–4.0, CC BY-SA 3.0 |
| How the demo pack is made | `tools/artwork/build_demo.py` from `tools/artwork/demo-sources.json`; checks each source's licence, crops, bakes the glass plates, draws the monograms, rewrites the `demo/` entries in `assets.json`. Never edit `demo/` by hand. | |
| Fonts | `fonts/` | `LICENSES/fonts/`, `assets.json` |
| Foyer's own launcher icons | `webos/*.png` (drawn by `tools/make-webos-icons.py`) | CC BY 4.0 entry in `assets.json` |
| Screenshots | `docs/screenshots/` (section 11) | `docs/screenshots/CREDITS.md`; CC BY 4.0, `play-arena.jpg` CC BY-SA 4.0 |

What never enters the repository, even in the demo (app and service logos, Blender film logos, Agent 327, Unsplash and
Pexels photographs, PlayStation Store images, news content, screenshots of a private pack), and why, is the table
"What never enters the repository" in [docs/licensing.md](../licensing.md).

## 11. Screenshots

**Public** (web build, desktop preview, demo pack, motion off; credits in `docs/screenshots/CREDITS.md`):
`docs/screenshots/home-premiere.jpg`, `home-mirage.jpg`, `home-diwan-ar.jpg`, `play-arena.jpg`, `today.jpg`,
`watch-ar.jpg`. There is no public screenshot of the native build yet. To make one, use the demo pack: the desktop
preview (`node native/tools/preview.mjs --theme <id> --lang en|ar`, demo pack by default) or a TV capture of a build
made with `--pack demo` (a `--dev` build's `shot:` step, pulled with `native/tools/tv.mjs pull`).

**Private** (contain private artwork; refer to them by path only, never publish):

| Path | What |
|---|---|
| `private/tv-evidence/01-first-launch-home.png`, `02-{premiere,arena,mirage,diwan}-home-en.png`, `sheet-02-themes-home.jpg` | Web 0.3.0 on the TV, 13 Dec: first launch and the four Homes in English, and a contact sheet |
| `private/tv-evidence/03-back5-recovery.png`, `04-cc-real-volume.png`, `baseline/foyer-after-opt.png` | Web build on the TV: five-Back recovery, Control Center with the real volume, Home after the idle fix |
| `private/tv-evidence/native-themes/{premiere,arena,mirage,diwan}-{ltr,rtl}.jpg` | Native proof of concept, 13 Dec: a test scene drawn with each theme's tokens, both directions (not the final Homes) |
| `private/tv-evidence/native-v04/tv-home.jpg`, `tv-home-baked.jpg`, `tv-apps.jpg`, `tv-inputs.jpg`, `tv-arena2.jpg`, `tv-arena-yotei.jpg`, `tv-mirage2.jpg`, `tv-diwan2.jpg` | Native 0.4.0 Homes on the TV, 14 Dec, English, 1280×720 captures |
| `private/tv-evidence/native-v05/tv-s1-afterhome.jpg`, `tv-s2-ambient.jpg` | Native 0.5.0: Home key inside Foyer (Stage 1); Ambient Mode in Premiere (Stage 2) |
| `private/tv-evidence/v0/shot-baseline.jpg`, `shot-final.jpg`, `shot-final2.jpg` | Stage V0 captures through the TV's capture service |
| `private/archive/reports/Foyer v2 screens/` (20) and `Foyer v2 overview.jpg` | The private web prototype in headless Chrome: every theme, rooms, Control Center, Theme Studio, Ambient, import report, reality labels, trial |
| `private/archive/research_notes/.../launcher_themes_live_screens/` (96), `competitive_screens/` (6), `visual_references/` (79, with `INDEX.md`) | Other launchers and reference interfaces, for study only |

## 12. Known visual regressions and defects

Performance items also appear in [10](10-KNOWN-ISSUES.md) (section B) and [07](07-PERFORMANCE-BASELINE.md).

| Issue | Build | Evidence | Status |
|---|---|---|---|
| Premiere: up to 3 frames over 33 ms per short segment, worst 143 ms on a row's first visit | Native 0.4.0 | [validation.md](../native/validation.md), Frame rate row. The per-run frame logs were read from the TV's `run.log` and are not kept as files in `private/` | Open (P2). Likely the first decode or GPU upload of a row's cards (**Inferred**) |
| Theme switch Premiere → Arena peaked at 62.5 MB (budget 60 MB) | Native | validation.md, Memory per theme row | Open (P3) |
| On a cold start the backdrop photograph appears about 0.8 s after the first frame, so Home shows without its picture first | Native | validation.md, Cold launch row | Open, part of the cold-start work (P1) |
| One slow frame (113–115 ms) at each Ambient picture change, the new picture's GPU upload | Native 0.5.0 | [home-replacement.md](../native/home-replacement.md), Stage 2 results | Accepted |
| Other apps' icons cannot be read (app sandbox): those apps show a lettered tile in the app's colour | Native | home-replacement.md, Stage 0 results; visible in `native-v04/tv-mirage2.jpg` and `tv-diwan2.jpg` | By design of the TV; the pack's icon is used where it has one |
| Motion "off" stops only the drift and Premiere's card animation; Arena, Mirage and Diwan focus animations, crossfades and the Ambient clock's moves keep running | Native | Code (section 7) | Open |
| Moving focus at 35–46 fps, worst frames 100–150 ms (target 55 fps) | Web 0.3.0 | [feature-matrix.md](../feature-matrix.md), Platform | Open; the web build is the fallback, not the product |
| Markazi Text and Newsreader named as bundled but absent | Both | Section 6 | Open |
| `ambient.idleMinutes` ignored by the web build (fixed two minutes) | Web | `src/app.js` | Low |
| Mirage's large clock can compete with bright areas of a photograph | Web prototype; native not checked | Visual-language report | Open idea: per-photograph clock positions or a depth cut-out |
| In the two Arena captures the divider between the first two genres is not visible, although the code draws one before every item after the first | Native | `native-v04/tv-arena2.jpg`, `tv-arena-yotei.jpg`; `Hero.qml` | Unconfirmed: a 1 px line may simply be lost in the 1280×720 capture. Check on the TV |

## 13. Remaining functionality gaps

The web build's full list is [docs/feature-matrix.md](../feature-matrix.md); the native phases are in
[docs/native/architecture.md](../native/architecture.md) ("Phases"). The native build is the product; the web build is
the fallback and the parity target ([11](11-REMAINING-ROADMAP.md), T8).

| Feature | Web 0.3.0 | Native 0.5.x | Web source to port |
|---|---|---|---|
| Rooms Watch, Play, Today and the room switcher in the top bar; red, green, yellow keys | Yes (untested on the TV) | No | `src/screens/cinema.js`, `game-center.js`, `today.js`; `src/ui/topbar.js`; `styles/screens.css`, `styles/today.css` |
| Title details page, trailers | Details yes; trailers planned | No | `src/overlays/modals.js` |
| Control Center (volume and mute, inputs, Ambient, language, Studio, "Show only the picture") | Yes; volume measured on the TV | No (the `Audio` service exists in C++) | `src/overlays/control-center.js` |
| Settings (Apps & Inputs, Language & region, Backup, Credits, About) | Yes | No | `src/overlays/settings.js`, `styles/settings.css` |
| Theme Studio, theme import, export and trial | Yes (browser only for files) | No | `src/overlays/studio.js`, `src/services/theme-io.js` |
| Weather (Mirage glance, top bar, Today) | Yes (Open-Meteo) | No native weather service | `src/services/weather.js` |
| Prayer city and method | 13 cities | Cairo only | `src/services/location.js`, `prayer.js` (already bundled into `lib/foyer.js`) |
| Reality labels on screen | Yes | No | `src/services/capabilities.js`, `src/ui/reality.js` |
| Interface sounds | Yes, off by default | No | `src/core/sound.js` |
| Recovery: five Backs | Restore Premiere with default glass and motion | Close Foyer (five Backs within 3 s at the top level); three Home presses open LG Home | `src/core/input.js`; `Shell.qml` |
| Pending-theme crash recovery | Yes | No (no theme changes on screen yet) | `src/services/recovery.js` |
| Real app list with the TV's icons | No (refused to a web app) | Yes, except unreadable icons | — |
| Ambient Mode | Yes (untested on the TV) | **Verified** (Stage 2) | — |
| Ambient Art source (public-domain paintings with a placard, wall colour from the painting) | Planned; the demo pack already carries the art | Planned | — |
| Custom `grid` layouts, Almanac and Atelier presets | Validator only | Validator only | — |
| Theme import on the TV (phone to TV), settings backup by QR code, signed theme index | Planned | Planned | [docs/roadmap.md](../roadmap.md) |

## 14. Islamic launcher research and future Diwan improvements

### What the owner asked for

In message 12 (section 11, "Diwan and Islamic Experience") and again in messages 20 and 30
(`private/handover/owner-messages.md`), the owner asked to:

- preserve the research into `Xeeomr/lg-tv-islamic-launcher` and `alequab/afnon-webos` and keep their strongest design and functional ideas available for Diwan;
- after the native architecture is established, evaluate how Diwan can become a premium, configurable Islamic TV experience, with candidate features such as accurate prayer times, Hijri dates, authenticated Hadith, the Quran, Adhkar, an optional Adhan, Islamic artwork and Ambient Mode;
- not interrupt the native migration and not build these features twice;
- avoid "religious notifications or background activity that interferes with gaming or other applications".

None of this is built yet. Diwan today has the prayer strip, the Hijri date and the greeting (section 4.4).

### Research already done (all private, read-only reviews; nothing was installed)

| Source | What it found | Where |
|---|---|---|
| Xee Launcher (`Xeeomr/lg-tv-islamic-launcher`, MIT, a Clean Your TV fork) | A rootless home replacement built on a Home helper and LG's remote-control interface; an Adhan that interrupts any app; a self-updater; a phone remote on a local port; a root edition. Tested by its author on webOS 22 only. Reported content sources with usable licences: Quran text from Tanzil (CC BY 3.0), a hadith collection (Unlicense), GeoNames cities (CC BY 4.0), credited Wikimedia wallpapers (**Community**; re-check each licence before use). Conflicts: the helper, a LAN server and a self-installer widen the attack surface, and an interrupting Adhan clashes with the PS5 and Game Mode rule. | `private/tv-evidence/STATUS.md` section 5; `private/archive/research/system-integration/native-luna-access.md`; `private/archive/research/native-migration/home-replacement.md` |
| Afnon LG Lite (`alequab/afnon-webos`, MIT, in the LG Content Store) | A store app, not a launcher: the prayer day inside a mihrab arch, offline times (adhan-js, 192 cities), the Qibla, reminders, Quran radio, live Makkah. A JS service opens it over any app at prayer time. Fonts Amiri, Alexandria, Marcellus (OFL). Its Adhan recordings have no stated licence and must never enter the public repository. Verdict: a strong design reference to draw on, not to copy; adhan-js could cross-check Foyer's prayer engine. | `STATUS.md` section 5; `private/archive/research/native-migration/luna-capabilities.md` |
| Islamic TV OS (Islamicdevcoder) | Seen running from its hosted demo: an arch-shaped prayer column with an analogue gold clock, the next prayer with a countdown, a diacritised hadith card, Arabic-Indic digits and a Hijri date. A 604-page Mushaf, 263 cities and 13 calculation methods; its Home replacement needs root. Its CSS avoids backdrop blur on webOS. | `private/archive/research_notes/Foyer product and platform research/launcher_landscape_2026.md` (and its screenshots) |
| Majlis (offensiveee/majlis, MIT) | The only premium-looking Arabic-first launcher seen: gold frame, serif clock with م, Hijri date in Arabic-Indic digits, a prayer card, Ramadan and Eid countdowns, a calm mode with a large verse, backgrounds of arches, damask, mashrabiya and Sadu. Diwan's composition was inspired by it; no code was reused. | `private/archive/research_notes/Foyer visual language and theme engine/launcher_themes_live.md` and `launcher_themes_live_screens/` (`majlis_*`) |
| Almanac (Foyer's own idea) | The Egyptian tear-off wall calendar: one sheet a day with a huge numeral, Hijri and Coptic dates, sunrise and sunset, the five prayers; warm paper by day, night paper after sunset. To be folded into Diwan and Today. | `phase4_design_spec.md` section 4; [docs/roadmap.md](../roadmap.md) item 4 |
| Atelier (Foyer's own idea) | CC0 museum works, including Egyptian and Islamic objects, shown uncropped on a wall coloured from the work, with a museum placard. Becomes Ambient's Art source. | `phase4_design_spec.md` section 5; roadmap item 6 |

The landscape study's conclusion: Foyer should not chase a religious-content product's depth; its unoccupied position
is a premium, rootless, bilingual general launcher. Diwan's Islamic features should serve that position.

### Constraints any Diwan improvement must meet

- **No interruptions.** No notifications, overlays or Adhan over another app, an HDMI input or a game by default. The TV closes Foyer whenever something else is on screen ([docs/native/architecture.md](../native/architecture.md), "Lifecycle"), so anything that sounds or shows while Foyer is closed would need a background service or a scheduled activity on the TV. That would be new persistent behaviour, which needs the owner's approval ([11](11-REMAINING-ROADMAP.md) section 2) and runs against the owner's rule above. An optional Adhan played only while Foyer is on screen needs no such service (**Inferred**).
- **Licences.** Quran text, hadith collections, city lists, recitations and artwork each need a licence that allows redistribution before they enter the public repository or demo pack; anything else belongs only in the private pack. Authenticity of hadith text is a content-sourcing decision for the owner.
- **Offline first.** Prayer times are computed on the device today (five methods in `src/services/prayer.js`: Egyptian General Authority of Survey, Umm al-Qura, the UAE, Qatar, Kuwait; 13 cities in Egypt, Saudi Arabia, the UAE, Qatar and Kuwait; Cairo checked against published times: [docs/feature-matrix.md](../feature-matrix.md), Today). More cities and methods should extend `prayer.js`, which the native build already bundles.
- **Fonts.** Any new Arabic or Quranic face must be OFL and registered as in section 6.
- **Performance.** Diwan is the lightest theme today (35.8 MB, no glass, no drift). Keep it that way.

### Suggested order (Inferred; for the owner to confirm)

1. Native foundations Diwan needs anyway: a city and calculation-method setting, and the Today room.
2. The Almanac day sheet inside Diwan and Today (Gregorian, Hijri, Coptic dates; day and night paper).
3. The Ambient Art source with CC0 Islamic and Egyptian museum works (the demo pack already has public-domain paintings).
4. Calm content on Diwan's Home: one verse or hadith a day from a licensed, authenticated source, with its reference.
5. Optional Adhan, played only while Foyer is on screen and off by default; anything beyond that goes to the owner first.

## 15. Porting map: web source to native file

When a native screen is missing, port it from these files instead of designing it again.

| Web build | Native build |
|---|---|
| `src/screens/premiere.js`, `styles/themes/premiere.css`, `styles/screens.css` | `native/qml/themes/PremiereHome.qml`, `components/Hero.qml`, `Shelf.qml`, `Card.qml`, `Sheen.qml`, `PillButton.qml` |
| `src/screens/game-center.js`, `styles/themes/arena.css` | `native/qml/themes/ArenaHome.qml` |
| `src/screens/mirage.js`, `styles/themes/mirage.css`, `src/core/glass.js` | `native/qml/themes/MirageHome.qml`, `components/GlassPanel.qml`, `Backdrop.qml`, `native/src/core/BackdropImages.cpp` |
| `src/screens/diwan.js`, `styles/themes/diwan.css` | `native/qml/themes/DiwanHome.qml` |
| `src/overlays/ambient.js`, Ambient rules in `styles/foyer.css` | `native/qml/components/Ambient.qml`, `Shell.qml` |
| `src/core/background.js`, the `#bg` rules in `styles/foyer.css` | `native/qml/components/Backdrop.qml`, `BackdropLayer.qml`, `Scrim.qml` |
| `src/core/i18n.js`; pure modules (`prayer.js`, `apps.js`, `catalogue.js` …) | Generated: `i18n/strings.json` (`native/tools/strings.mjs`), `qml/lib/foyer.js` (`native/tools/jslib.mjs`) |
| `src/screens/cinema.js`, `today.js`, `src/overlays/control-center.js`, `settings.js`, `studio.js`, `modals.js` | Not ported |

Check each port on the desktop first (`node native/tools/preview.mjs`, Qt 5.12's own `qmlscene`, demo pack), then on
the TV with a `--dev` build and `native/tools/tv.mjs dev "...,fstart,...,fstop"` against the budgets in
[docs/native/validation.md](../native/validation.md). Build and deployment steps: [08](08-BUILD-AND-DEPLOYMENT.md).
