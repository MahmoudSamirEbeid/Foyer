# Native Foyer: architecture decision

Status: accepted, 13 December 2026. The migration is phased, and the web build stays installed as the fallback until
the native build reaches parity on the TV.

## Context

A compiled proof of concept was measured on the reference TV (LG 55NANO80T6A, webOS 25, firmware 33.31.75, 1.25 GB RAM,
four Cortex-A55 cores, PowerVR, Developer Mode, no root). The same scene was built three ways and launched the same
way, through the system:

| | Compiled, one process | QML + node helper | Web app |
|---|---|---|---|
| Launch to finished screen (median of 4) | 1.08 s | 1.22 s | 3.95 s |
| 60 s of continuous scrolling | 60.0–60.1 fps, worst frame 32 ms | 59.9–60.2 fps | 49–60 fps, frames up to 95 ms |
| CPU while scrolling / idle | 18.6% of a core / 0% | 17.1% / 0% | 101% / 0.4% |
| Memory | 40.7 MB RSS, 36.3 MB PSS, no swap | 57.0 MB (two processes) | about 37 MB idle, 65 MB scrolling, on top of the web runtime |
| System access | Full launcher set (below) | Anonymous bus policy | Web policy |

A program that registers on the Luna bus under its own app ID, from its own binary, was allowed lifecycle registration,
the app list, the foreground app, launching, inputs, volume and mute, power state, system settings and toasts.

When another app or input takes the screen, the TV closes any Developer Mode app (`close`, reason `memoryReclaim`,
160–440 ms after the hand-off) and kills it about a second later if it does not exit.

## Decision

Foyer becomes **one compiled program**. Qt Quick (QML) draws the interface, and C++ handles logic and system calls. The
program talks to the Luna bus directly, in the same process. There is no Chromium, no helper process and no resident
service.

```
            foyer (one process, ~0.2 MB executable + QML + themes + fonts + content pack)
  +-------------------------------------------------------------------------------+
  |  QML (qml/)          Shell: background, top bar, screen loader, overlays       |
  |                      themes/<preset>/Home.qml   components/   lib/foyer.js     |
  |                         ^ properties, signals, invokable methods               |
  |  C++ services        Apps  Inputs  Audio  Power  TvSettings  Lifecycle         |
  |  (src/system)                    \     |     /                                 |
  |  C++ platform        LunaBus: libluna-service2 opened at run time, on Qt's     |
  |  (src/platform)      GLib main loop. Calls, subscriptions, cancel.             |
  |  C++ core            Store (state.json)  ThemeEngine  I18n  Clock (Hijri, ICU) |
  |  (src/core)          ContentPack (pack.js read in a sandboxed JS engine)       |
  +-------------------------------------------------------------------------------+
        | dlopen                                   | links (dynamic)
   libluna-service2, GLib (TV)              Qt 5.12.12 Core/Gui/Qml/Quick (TV)
```

### Lifecycle: unload and restore, never resident

The TV decides this: a Developer Mode app is closed whenever something else is on screen. Foyer works with that policy
instead of fighting it.

- `close` (any reason): write the state (3–17 ms measured), then exit. Nothing is left running: no timers, no
  network, no process.
- Launch: restore the theme, language, screen, focused item and scroll positions from `state.json` before the first
  frame. The target is the finished screen in under 1.3 s; the empty-screen floor on this TV is about 0.9 s.
- `relaunch` while visible (Home pressed again, or the Home integration relaunching Foyer): go to Home, no restart.
- The state is written atomically (temporary file, then rename), when something changes (debounced) and on `close`.

### System access

`LunaBus` is the only code that touches the bus. Services wrap one area each and expose Qt properties to QML.

| Service | Bus calls | Exposed to QML |
|---|---|---|
| `Lifecycle` | `applicationManager/registerApp` | `relaunched(params)`, `closing(reason)` |
| `Apps` | `listLaunchPoints` (subscribed), `getForegroundAppInfo` (subscribed), `running`, `launch` | `model` (icon, title, id, removable, system), `foreground`, `launch(id, params)` |
| `Inputs` | `eim/getAllInputStatus` (subscribed) | `model` (id, label, connected, appId), `switchTo(id)` |
| `Audio` | `audio/getVolume` (subscribed), `setVolume`, `setMuted` | `volume`, `muted`, `setVolume()`, `setMuted()` |
| `Power` | `tvpower/power/getPowerState` (subscribed) | `state` |
| `TvSettings` | `settingsservice/getSystemSettings` | read-only values; writes only after each key is tested on the TV |

Every control in the interface shows whether it is real, read-only or unavailable on this TV, as the web build's
reality labels already do. A capability is marked real only after it has been tested on the TV.

### Rendering rules for this GPU

- Glass is blurred once per background change, from a downscaled copy (`live: false` afterwards), never every frame.
- Animate only `opacity`, `scale` and `x`/`y`. No layout animation.
- Decode every image at the size it is shown (`sourceSize`), asynchronously. Backdrops decode at 1920×1080 at most,
  tiles at their on-screen size plus the focus scale.
- Nothing animates at rest. A slow background drift (Ken Burns) runs for a limited time after a change, then stops.
  Ambient Mode is the only long-running animation, and only after the idle timeout.
- The QML disk cache stays on: the TV starts apps with `QML_DISABLE_DISK_CACHE=1`, and Foyer clears it before the
  engine starts. That was worth 0.6–0.7 s per launch.

### What is reused, unchanged

| Web Foyer asset | How native uses it |
|---|---|
| `themes/*/theme.json` (`foyer-theme/2`) | Read by `ThemeEngine` at start, from a copy in the package. CSS colours `#rrggbbaa` are converted to Qt's `#aarrggbb`. |
| `src/core/i18n.js` (every string as `[English, Arabic]`) | Exported to `strings.json` at build time; the same keys in QML. |
| Pure modules (`prayer.js`, `apps.js`, `settings-io.js`, `geometry.js`, `engine/validate.js`…) | Bundled by esbuild into one QML JavaScript library (`lib/foyer.js`) with small polyfills, so the code and its Node tests stay the single source. |
| Content packs (`foyer-pack/1`, `pack.js`) | Read in a sandboxed JS engine (`window.FOYER_PACK`), paths resolved to files. Private packs stay private. |
| Fonts (`fonts/*.woff2`, OFL) | Converted to TTF at build time, Latin and Arabic files merged per family. Qt 5.12 on the TV cannot read WOFF2, and it picks one file per family name. |
| Settings backup (`foyer-settings/1`) | Same format, same validator. |

Hijri dates: the web build uses the browser's `Intl` Umm al-Qura calendar, which Qt 5.12 does not have. The native
`Clock` (`native/src/core/Clock.cpp`) loads the TV's own ICU library at run time (`libicui18n.so.<version>`, found with
`dlopen`) and formats the `islamic-umalqura` calendar with it, as the web build does. If ICU is not found, no Hijri date
is shown.

### Build

- Zig (Clang) cross-compiles for 32-bit ARM, glibc 2.27, soft-float, from Windows or Linux. The C++ standard library is
  linked statically, so no runtime libraries need to be installed on the TV.
- Qt 5.12.12 headers come from Qt's own archives. The graphics config is switched to OpenGL ES 2, as on the TV.
- `moc` comes from the same Qt release (5.12's moc output does not compile against newer Qt, and the other way round).
- Linking:
  - On a developer machine, the build links against the TV's own Qt libraries, copied once from the TV with
    the developer tools (`ares-novacom`, base64 with an md5 check) into `.cache/native-toolchain/tvlib/`. There is no
    script for this. They never enter Git.
  - In CI, it links against stub libraries generated from `native/stubs/needed-symbols.txt`. That file is the list of
    Qt symbols the program uses, with their versions. The resulting binary is checked for architecture, ABI, ELF
    interpreter and dependencies.
- Every download is pinned with SHA-256 in `native/toolchain.json`.
- No LG binary, Qt binary or IPK is ever committed.

### Packaging and app IDs

During the migration the native build installs as `io.github.mahmoudsamirebeid.foyernative` ("Foyer (native)"). It
lives next to the web build (`io.github.mahmoudsamirebeid.foyer`, the fallback). The native build takes over the main
ID only when it reaches parity and you approve the switch. A package with a private content pack is private, like
today's IPKs.

## Performance budget (acceptance criteria)

Measured on the TV, with the same tools as the proof of concept (`tools/tv-mem.mjs`, in-app frame timing), at every
phase:

| Measure | Budget | Proof of concept |
|---|---|---|
| Cold launch to finished Home, state restored | ≤ 1.3 s (median of 5) | 1.08 s |
| Focus moves and room changes | 60 fps, no frame over 33 ms in a 60 s run | 60.0 fps, worst 32 ms |
| Resident memory with the full feature set | ≤ 60 MB RSS, no swap | 40.7 MB |
| CPU at rest on Home | ≤ 0.5% of a core | 0.0% |
| Resources while another app or input is on screen | No Foyer process | measured (closed by the TV) |
| Network while on screen at rest | none except weather (one call per hour) | — |
| Package size without a content pack | ≤ 8 MB | 2.4 MB with fonts |

A regression against the budget is reported with the measurement. It is never hidden or estimated instead.

## Phases

| Phase | Scope | Done when |
|---|---|---|
| N0 Foundation | Build system, CI, Luna services, lifecycle, state, theme engine, strings, first Home (Premiere) | Builds reproducibly; runs on the TV; budget met for Home |
| N1 Everyday controls | Control Center (volume, mute, inputs, picture mode read-only), Apps & Inputs with the real app list | Every control real or labelled; tested on the TV |
| N2 Themes | Arena, Mirage and Diwan Homes and rooms (Watch, Play, Today) | Side-by-side screenshots against the web build on the TV |
| N3 Overlays | Settings, Theme Studio (import, export, trial), Ambient Mode, settings backup | Parity checklist complete |
| N4 Validation | Standby, cold boot, long session, input latency, pointer, PS5 and Game Mode, HDMI | All items in `docs/native/validation.md` measured |
| N5 Switch | Native takes the main app ID; the web build stays in the repository | Your approval |

Status on 14 Dec 2026 (native 0.4.0):

- **N0**: runs on the TV and restores its view. Against the budget above (details in `docs/native/validation.md`):
  - cold launch: **missed**, median 1.71 s to the first frame (5 launches) against 1.3 s;
  - frames: met on Arena, Mirage and Diwan (no frame over 33 ms); **missed** on Premiere (up to 3 frames over 33 ms
    in a few seconds of moves, worst 143 ms on a row's first visit). Runs were shorter than 60 s;
  - resident memory: 35.8–54.8 MB on the four Homes; **missed at one peak** (62.5 MB while switching themes);
  - CPU at rest: 0.0–0.1% of a core; no Foyer process while another app is in front (both measured);
  - package without a content pack: 3.2 MB.
- **N2**: all four Homes run on the TV (Premiere, Arena, Mirage, Diwan), in English and Arabic. Not done yet: the
  rooms (Watch, Play, Today), Mirage's weather glance (no native weather service yet), and the side-by-side screenshot
  comparison with the web build.
- **N1, N3, N4, N5**: not started, or partly measured as `validation.md` lists.

Home-button replacement and LG Home resource work run as a separate track (`docs/native/home-replacement.md`). Nothing
there is activated without its own safety review and your separate approval.

## Risks

| Risk | Mitigation |
|---|---|
| A firmware update narrows the bus permissions | The web build remains a working fallback; `LunaBus` logs every refused call with its error |
| The Luna library changes | Functions are looked up at run time; a missing one fails at start with a logged error, not a crash |
| Developer Mode expiry removes the app | Same as today; documented in `docs/install.md` |
| Qt 5.12 limits (no WOFF2, no `Intl`, ES2016 JavaScript) | Fonts converted at build; Hijri through the TV's ICU; JavaScript lowered by esbuild with polyfills |
| Desktop development without a TV | The QML loads on a desktop with stand-in services for layout work; the TV is still the only place results count |
