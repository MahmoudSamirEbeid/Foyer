# 04. Native architecture

This document describes native Foyer as it is in the code on branch `native/foundation` at `6ba8225`
(`native/appinfo.json` version **0.5.1**). It is written from the source files themselves. Use it to find your way
around before you change anything. Build, test and TV commands are in [08-BUILD-AND-DEPLOYMENT.md](08-BUILD-AND-DEPLOYMENT.md).

Related documents:

| Document | Use it for | State |
|---|---|---|
| [`../native/architecture.md`](../native/architecture.md) | The original native design: why one compiled process, the budgets, the N0–N5 plan | Partly out of date. See [§21](#21-where-the-older-documents-are-out-of-date) |
| [`../architecture.md`](../architecture.md) | The **web** build (0.3.0): `src/`, `engine/`, the platform adapter, packaging | Current for the web build. It does not describe native |
| [`../theme-engine.md`](../theme-engine.md) | The theme package format (`foyer-theme/2`), validation, signing | Current. Native reads only part of it ([§10](#10-themes-in-the-native-build)) |
| [`../native/validation.md`](../native/validation.md) | Measured results against the budgets | Authoritative for numbers |
| [`../native/home-replacement.md`](../native/home-replacement.md) | Stages 0–6 of the Home key work | Authoritative for what was tried |
| [`../native/system-replacement-feasibility.md`](../native/system-replacement-feasibility.md) | Stage V0 and the full-replacement study; the `"home": null` restore fix | Authoritative |
| [`../native/launcher-architecture.md`](../native/launcher-architecture.md) | How webOS chooses and starts its launcher | Research |
| [05-SYSTEM-INTEGRATION-FINDINGS.md](05-SYSTEM-INTEGRATION-FINDINGS.md), [07-PERFORMANCE-BASELINE.md](07-PERFORMANCE-BASELINE.md), [10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md), [13-SAFETY-AND-RECOVERY.md](13-SAFETY-AND-RECOVERY.md) | Findings, measurements, open issues, safety rules | Handover set |

Evidence labels follow the handover rules: **Verified** (read or measured on this TV), **Source** (read in code, here
Foyer's own code unless stated), **Inferred** (reasoning only), **Untested**.

---

## 1. Native Foyer in one paragraph

Native Foyer is **one compiled program**, `bin/foyer`. It is C++17 with Qt Quick 5.12.12, built for the TV's 32-bit ARM
(soft-float, glibc 2.27). It links against the TV's own Qt libraries. It reaches the Luna Service Bus by loading
`libluna-service2` with `dlopen` inside its own process. There is no Chromium, no Node and no web runtime. The
interface is QML: one Shell and one Home per theme (Premiere, Arena, Mirage, Diwan). They are fed by C++ objects that
wrap the TV's services. webOS starts it on demand and closes it when another app opens. Foyer saves its view on close and
restores it at the next start. It is a Developer Mode app with the ID `io.github.mahmoudsamirebeid.foyernative`, separate
from the web build `io.github.mahmoudsamirebeid.foyer`. The same executable also contains a Home-button helper
(`--home-helper`). That helper is **inactive**: it is not part of the architecture ([§19](#19-system-integration-classes-and-their-status)).

Why native: the web build runs in LG's web runtime. It cannot meet the start-up, memory and frame budgets, and it cannot
reach the Luna calls a launcher needs. The reasoning and the proof-of-concept numbers are in
[`../native/architecture.md`](../native/architecture.md) ("Context" and "Decision") and `private/tv-evidence/NATIVE_ARCHITECTURE.md`.

---

## 2. Repository structure

### 2.1 Top level

| Path | What it is | Used by native? |
|---|---|---|
| `native/` | The native app (below) | Yes |
| `app/`, `src/`, `styles/`, `fonts/`, `webos/` | The web build 0.3.0: entry HTML, ES modules, CSS, WOFF2 fonts, webOS `appinfo.json` and icons | `src/core/i18n.js` (strings), `src/services/*.js` (pure modules), `fonts/*.woff2` (converted), `webos/icon.png` and `largeIcon.png` |
| `engine/` | The web theme engine: `validate.js`, `checks.js`, `schema-lite.js`, `canonical.js`, `signing-node.js` | No (native does not validate or verify themes) |
| `themes/` | The four built-in theme packages (`<id>/theme.json`, `foyer-theme/2`) | Yes: each `theme.json` is copied into the package |
| `schema/`, `examples/` | JSON schema for themes; an example third-party theme (`examples/themes/courtyard`) | No (tests and validation only) |
| `demo/` | The public demo content pack (`pack.js` and `assets/`), openly licensed | Only if you pass `--pack demo` |
| `tools/` | Web build, packaging, theme validator, public-tree guard, artwork tools (`tools/artwork/`), web TV tool, memory tool, `ares.mjs` | `tools/ares.mjs` (finds the webOS CLI) |
| `tests/` | `tests/unit/*.test.mjs` (Node test runner) and `tests/e2e/reachability.e2e.mjs` (Chrome) | No native tests here; native lint and helper tests run in `build.mjs --lint` |
| `docs/`, `docs/native/`, `docs/handover/` | Documentation | — |
| `.github/` | `workflows/ci.yml` (three jobs), issue and PR templates | CI builds native with stand-in libraries |
| `LICENSES/` | `assets.json` (every media file's licence), font OFL texts | Font licences are copied with the converted fonts |
| `private/` | Git-ignored: evidence, packs, keys, dev scripts, archive | Private packs via `--pack` |
| `.cache/` | Git-ignored: toolchain (`native-toolchain/`), build output (`native/`), web IPKs (`webos/`) | Yes |

### 2.2 `native/`

| Path | Files | What it is |
|---|---|---|
| `native/appinfo.json` | 1 | App ID, version 0.5.1, `type: native`, `main: bin/foyer`, `appCategory: ["home"]`, `nativeLifeCycleInterfaceVersion: 2`. No permissions field ([§7.4](#74-permissions-and-appinfojson)) |
| `native/toolchain.json` | 1 | Pinned downloads with SHA-256 (Zig, Qt headers and host tools, GLES headers) |
| `native/src/main.cpp` | 1 | Entry point and start-up order ([§4](#4-the-entry-point-nativesrcmaincpp)) |
| `native/src/app/Foyer.h` | 1 | The `foyer` object QML sees: one pointer per service |
| `native/src/platform/` | 6 | `Host` (paths, log, marks, memory, launch parameters), `LunaBus` (the bus), `Lifecycle` (registerApp) |
| `native/src/core/` | 14 | `Store`, `Theme`, `I18n`, `Clock`, `ContentPack`, `BackdropImages`, `FrameStats`. No TV services |
| `native/src/system/` | 14 | TV services: `Apps`, `Tv` (Inputs, Audio, Power, TvSettings), `ScreenSaver`. Integration experiments: `HomeSetting`, `LauncherTest`, `HomeHelper`, `Probe` |
| `native/qml/` | 20 | `main.qml` (window), `Shell.qml`, `components/` (14), `themes/` (4 Homes) |
| `native/js/entry.js` | 1 | The list of web modules bundled into `qml/lib/foyer.js` |
| `native/helper/` | 4 | `foyer-home.c` (helper: observe and relay modes), `filter.c/.h` (Home-key and front-app rules), `test-filter.c` (host unit test) |
| `native/stubs/needed-symbols.txt` | 1 | The 381 Qt symbols Foyer imports. CI builds stand-in Qt libraries from it |
| `native/dev/` | 2 | `preview.qml` and `MockFoyer.qml`: run the QML on Windows with a fake `foyer` object |
| `native/tools/` | 8 | `build.mjs`, `tv.mjs`, `elf.mjs`, `stubs.mjs`, `jslib.mjs`, `strings.mjs`, `fonts.py`, `preview.mjs` ([08](08-BUILD-AND-DEPLOYMENT.md)) |

Size: about 7,400 lines of C++, C, QML and tools, of which 2,561 are QML (**Source**: `wc -l`, 14 Dec 2026).

### 2.3 The staged app (what the TV gets)

`node native/tools/build.mjs` stages the app into `.cache/native/stage/<appId>/`:

```
appinfo.json              from native/appinfo.json (a --test-id build changes id and title and drops appCategory)
dev.json                  only with --dev: marks a development package
icon.png, largeIcon.png   from webos/
bin/foyer                 the executable (about 861 KB), mode 0755
qml/                      native/qml/ as is, plus qml/lib/foyer.js (generated)
themes/<id>/theme.json    from themes/
i18n/strings.json         generated from src/core/i18n.js
fonts/                    converted TTFs and fonts.json, if native/tools/fonts.py was run
content/                  only with --pack DIR: the content pack (pack.js and assets/)
```

On the TV this becomes `/media/developer/apps/usr/palm/applications/<appId>/`, and Foyer writes to its `data/` folder
there (**Verified**: `native/tools/tv.mjs` reads `run.log` and `state.json` from that folder).

---

## 3. How the parts fit together

```mermaid
flowchart TB
  subgraph TV["webOS 25 (LG)"]
    SAM["applicationManager (SAM)<br/>launch, relaunch, close"]
    LS["Luna services<br/>settingsservice, eim, audio, tvpower,<br/>activitymanager, preloadmanager, config"]
    LSM["Compositor (Wayland)"]
  end
  subgraph P["bin/foyer (one process)"]
    MAIN["main.cpp<br/>start-up order, marks"]
    subgraph PL["platform/"]
      HOST["Host<br/>paths, run.log, marks, usage"]
      BUS["LunaBus<br/>dlopen libluna-service2"]
      LC["Lifecycle<br/>registerApp"]
    end
    subgraph CORE["core/"]
      STORE["Store<br/>data/state.json"]
      THEME["Theme<br/>themes/*/theme.json"]
      I18N["I18n<br/>i18n/strings.json"]
      CLK["Clock<br/>ICU Hijri"]
      PACK["ContentPack<br/>content/pack.js"]
      BD["BackdropImages<br/>image://backdrop"]
      FS["FrameStats"]
    end
    subgraph SYS["system/"]
      APPS["Apps"]
      TVS["Inputs, Audio, Power, TvSettings"]
      SS["ScreenSaver"]
      EXP["HomeSetting, LauncherTest,<br/>HomeHelper, Probe<br/>(inactive or dev-only)"]
    end
    FOY["foyer context object (Foyer.h)"]
    subgraph QML["QML"]
      WIN["main.qml (WebOSWindow)"]
      SHELL["Shell.qml"]
      HOME["themes/PresetHome.qml"]
      COMP["components/ + lib/foyer.js"]
    end
  end
  SAM -- "launch params, relaunch, close" --> LC
  LC --> MAIN
  BUS <--> LS
  APPS --> BUS
  TVS --> BUS
  SS --> BUS
  EXP --> BUS
  LC --> BUS
  CORE --> FOY
  SYS --> FOY
  PL --> FOY
  FOY --> SHELL
  WIN --> SHELL --> HOME --> COMP
  WIN <--> LSM
```

The rules that hold everywhere:

- **One process.** Every Luna call goes through `LunaBus` inside `bin/foyer`. The TV grants bus access by executable
  and app ID, so a separate binary (or the developer shell) cannot make these calls (**Verified**:
  `private/tv-evidence/LUNA_ACCESS.md`; the helper reaches the bus only because it runs from Foyer's own executable,
  [§7.2](#72-bus-name)).
- **C++ owns TV facts and files. QML owns layout and navigation.** QML never touches the file system or the bus
  directly. It calls methods on the `foyer` object.
- **Nothing runs when Foyer is not in front.** webOS closes Foyer when another app opens ([§8](#8-application-lifecycle)).
  No timers, no helper and no scheduled entry run in the normal product (**Verified**: Stage V0 process lists,
  `private/tv-evidence/v0/`).

---

## 4. The entry point (`native/src/main.cpp`)

### 4.1 Modes chosen by the first argument

| Argument | What happens | Why |
|---|---|---|
| `--home-helper ...` | Calls `foyer_home_main()` (the C helper's `main`, renamed at compile time with `-Dmain=foyer_home_main`) **before any Qt code runs**, then exits | The helper must be the same executable to keep bus access. It must also not pay Qt's start-up cost |
| `--premain` | Returns 0 at once | Measures the dynamic loader alone (Qt libraries loaded and linked before `main`) |
| anything else | The app. webOS passes a JSON launch argument whose `parameters` become `host.launchParams` | — |

### 4.2 Before Qt starts

1. The time of `main` is recorded (`tMain`).
2. `QML_DISABLE_DISK_CACHE` is **unset**, unless `FOYER_NO_QML_CACHE` is set. The TV starts every app with
   `QML_DISABLE_DISK_CACHE=1` (the start line logs it as `sam disk cache 1`), and unsetting it lets Qt reuse its
   compiled-QML cache. That saved 0.6–0.7 s per cold start (**Verified**: commit
   `c894f2e`; `../native/validation.md`).
3. Defaults are set if missing: `XDG_RUNTIME_DIR=/tmp/xdg`, `QT_QPA_PLATFORM=wayland-egl`,
   `WEBOS_WINDOW_BASE_GEOMETRY=1920x1080`. On the TV, webOS provides the real values.

### 4.3 Start-up order

| # | Step | Mark | Notes |
|---|---|---|---|
| 1 | `QGuiApplication`, then `Host` | `main`, `app` | `Host` works out `appDir` (the folder above `bin/`), `appId`, `dev`, `dataDir`, and opens `run.log` |
| 2 | `qInstallMessageHandler` | | Qt's own messages go to `run.log` as `qt-debug`, `qt-warning`, ... |
| 3 | `LunaBus::open(appId)` | `bus` | Each refused call is logged later as `refused <uri>: <error>` |
| 4 | `Lifecycle.start()` | | Subscribes to `registerApp` ([§8](#8-application-lifecycle)) |
| 5 | `LauncherTest.restorePending(...)` | | Undoes an unfinished Stage 5 test from its journal. Runs in every build ([§19](#19-system-integration-classes-and-their-status)) |
| 6 | `HomeSetting.atStart(params)` | | Trial-mode crash guard and launch requests ([§19](#19-system-integration-classes-and-their-status)) |
| 7 | `Store` loads `data/state.json` | | [§9](#9-state-persistence) |
| 8 | `I18n` loads `i18n/strings.json`, with `lang` (default `en`) and `digits` (default `arab`) from the store | | [§13](#13-translation-digits-and-right-to-left-layout) |
| 9 | `Theme` reads `themes/`. It applies the saved custom theme if `useCustom` is set and the custom theme has a `preset`. Otherwise it selects the saved `theme` (default `premiere`) | | [§10](#10-themes-in-the-native-build) |
| 10 | `loadFonts` for the theme's families | `fonts` | Loaded again on every theme change ([§12](#12-fonts)) |
| 11 | `Clock`, `ContentPack`, `Apps`, `Inputs`, `Audio`, `Power`, `TvSettings`, `FrameStats`, `Probe` | | `ContentPack` reads `content/pack.js` now. It uses `data/pack-cache.json` when the file is unchanged |
| 12 | `ScreenSaver`, installed as the application event filter, then started | | Sees every input event first ([§16](#16-ambient-mode-and-the-screensaver-request-stage-2)) |
| 13 | `HomeHelper` | | Only checks for a helper process. It starts nothing |
| 14 | The `foyer` context object is filled in (`Foyer.h`) | | |
| 15 | The close handler: flush the store, quit, and a 400 ms watchdog that calls `_exit(0)` | | [§8](#8-application-lifecycle) |
| 16 | `QQmlApplicationEngine`, with the `backdrop` image provider | `engine` | |
| 17 | Load `qml/main.qml` | `loaded` | If there is no root object: log `QML failed to load` and exit with status 2 |
| 18 | Shell's Loader finishes the theme's Home | `home` | Set from QML (`Shell.qml`) |
| 19 | First `frameSwapped` (one-shot) | `firstFrame` | Logs `first frame <ms>; marks {...}`, tells `HomeSetting` that a frame was drawn, and logs how many QML cache files exist |
| 20 | `QTimer::singleShot(0)`: `apps.start()`, `inputs.start()`, `audio.start()`, `power.start()` | | The service subscriptions start **after** the first frame is scheduled, so they never delay it |
| 21 | `exec()`. On return, `store.flush()` | | |

Marks are milliseconds since the **process** started (`Host::sinceProcessStart()`, from `/proc/self/stat` against
`CLOCK_BOOTTIME`), so they include the loader's time before `main`. A typical 0.5.0 cold start on the TV:
`main` 399, `app` 582, `bus` 589, `fonts` 642, `engine` 752, `home` 1383, `loaded` 1386, `firstFrame` 1806 ms
(**Verified**: `private/tv-evidence/stage6/cold-splash-run.log`). The budget is 1.3 s, and it is missed. The baseline
and the analysis are in [07-PERFORMANCE-BASELINE.md](07-PERFORMANCE-BASELINE.md).

---

## 5. The `foyer` object (C++ to QML boundary)

`native/src/app/Foyer.h` exposes one property per service. QML reaches everything through `foyer.<name>`.

| Property | Class (file) | Purpose | Status |
|---|---|---|---|
| `host` | `Host` (platform/Host) | `appDir`, `dataDir`, `appId`, `dev`, `onTv`, `launchParams`, `note()` (log), `usage()` (memory and CPU), `mark()`, `fileUrl()`, `readText()`, `quit()`, `sendKey()` (dev), `bakesScrim` (always true) | Product |
| `bus` | `LunaBus` status map | `{ok, name, ms, refusedNames}` | Product |
| `lifecycle` | `Lifecycle` | `relaunched(params)`, `closing(reason)` | Product |
| `store` | `Store` | `settings`, `view`, `get/set`, `setView`, `replaceSettings`, `flush` | Product |
| `theme` | `Theme` | `id`, `preset`, `tokens`, `ambient`, `current`, `available`, `select()`, `applyCustom()` | Product |
| `i18n` | `I18n` | `lang`, `digits`, `rtl`, `t`, `genres`, `tf()`, `num()`, `digitsOf()`, `date()` | Product |
| `clock` | `Clock` | Time, daypart, Gregorian and Hijri dates, minute tick | Product |
| `pack` | `ContentPack` | `loaded`, `error`, `data`, `baseUrl` | Product |
| `apps` | `Apps` | Launch points model, `foreground`, `state`, `launch()`, `checkInstalled()` | Product |
| `inputs`, `audio`, `power`, `tvSettings` | `Tv.h` classes | Input list, volume and mute, power state, read-only settings | Product |
| `frames` | `FrameStats` | Frame timing between `start()` and `stop()` | Product (used by dev steps) |
| `screenSaver` | `ScreenSaver` | Idle time, screensaver request and answer, `hold` | Product (Stage 2) |
| `probe` | `Probe` | Read-only probes, **and an arbitrary Luna call** | Dev packages only |
| `homeHelper` | `HomeHelper` | Start or stop the helper, `pressLater` | Dev packages only. Never part of the product |
| `launcherTest` | `LauncherTest` | Stage 5 write, read-back and restore tests | Writes: dev only. Restore: every build |
| `homeSetting` | `HomeSetting` | Trial mode: Home record plus a lease | **Not activated.** Reachable by launch parameters in every build ([§19](#19-system-integration-classes-and-their-status)) |

---

## 6. QML architecture

### 6.1 Window (`native/qml/main.qml`)

A `WebOSWindow` (LG's QML window type from `Eos.Window` and `WebOS.Global`) with `windowType: "_WEBOS_WINDOW_TYPE_CARD"`.
It sets two window properties that ask the compositor to deliver keys to Foyer: `_WEBOS_WINDOW_PROPERTY_KEYS_BACK` and
`_WEBOS_WINDOW_PROPERTY_KEYS_HOME` (both accepted). A third property hides the ribbon, and it is refused
(**Verified**: Stage 1, `../native/home-replacement.md`). With `KEYS_HOME`, a Home press while Foyer is in front arrives
in Foyer as a key event, not as a jump to LG Home. It hosts `Shell` and passes it the webOS Back key code
(`WebOS.Key_webOS_Back`).

### 6.2 Shell (`native/qml/Shell.qml`, 291 lines)

The Shell holds everything that is the same for every theme:

| Part | What it does |
|---|---|
| `LayoutMirroring` | Mirrors the whole tree when `foyer.i18n.rtl` (Arabic) |
| `Backdrop` | The full-screen picture behind the Home, with the Home's scrim ramps (or the Ambient ramps) |
| `Loader` for the Home | Loads `themes/<Preset>Home.qml` for `foyer.theme.preset`. Restores the saved view (`restoreView`) and sets the `home` mark |
| `useTheme(id)` | Saves the current view, switches the theme, stores `theme` in settings |
| `TopBar` | Clock and status line. Hidden when the Home has its own clock (`ownClock`, used by Mirage and Diwan) |
| Ambient Mode | Enter, leave, picture rotation, drift ([§16](#16-ambient-mode-and-the-screensaver-request-stage-2)) |
| Toast | Short messages from the Home (for example, an app that is not on this TV) |
| `saveView()` | On `lifecycle.closing` and whenever the app becomes inactive |
| Launch parameters | `from: "home-button"` or `launchType: "homeKey"` leave Ambient and go to the top. `theme` switches theme. `dev` plus `tag` run dev steps (dev packages only) |
| Keys | Back and Home handling ([§6.5](#65-navigation-focus-back-and-home)) |
| Dev step runner | [§18](#18-developer-only-tooling) |

The view is saved **per theme**. The store key is `home` for Premiere and `home.<preset>` for the others, so each Home
comes back where it was left.

### 6.3 The Homes, one per theme (`native/qml/themes/`)

Each Home is a self-contained screen for one preset. They share a small contract with the Shell:

| Function or property | Meaning |
|---|---|
| `back()` | Go up one level. Returns `false` at the top |
| `view()` / `restoreView(v)` | Return or apply a plain object describing focus (for example `{tile, hero, mem}`) |
| `kenBurns` | `false` turns off the slow push on the backdrop (Arena) |
| `ownClock` | The Home draws its own clock. The TopBar is hidden |
| `usesGlass` | The Home draws frosted panels. The Backdrop then also prepares a blurred copy |
| scrim colour and ramps | How the Backdrop darkens the picture for this Home |

| Home | Lines | Layout | Notes |
|---|---|---|---|
| `PremiereHome.qml` | 243 | Hero plus rows (featured, apps, inputs) | Restores the row it was on (`wantRow`). Has frame spikes on a row's first visit ([10](10-KNOWN-ISSUES.md)) |
| `ArenaHome.qml` | 269 | Game-first: a hero and a strip of tiles | `kenBurns: false`, scrim `#05070c`. **Never press OK on its game tiles or Play in tests**: they can open HDMI 1 ([13](13-SAFETY-AND-RECOVERY.md)) |
| `MirageHome.qml` | 308 | A dock with frosted-glass panels | `ownClock`, `usesGlass`, a slower backdrop drift (`driftMs` 30 s; the default is 20 s). No weather yet (no native weather service) |
| `DiwanHome.qml` | 298 | Arabic-first framed room with the apps as a written list | `ownClock`. Uses Amiri and Aref Ruqaa |

Visual design and the themes' intent: [16-VISUAL-DESIGN-AND-THEMES.md](16-VISUAL-DESIGN-AND-THEMES.md).

### 6.4 Components (`native/qml/components/`)

| Component | Why it exists |
|---|---|
| `HomeData.qml` | Works out, once, what every Home shows: the pack, the TV's apps and inputs, Ambient pictures, prayer times (for a default city in the file). It debounces changes at 120 ms. Without a pack it shows only what the TV reports. **Nothing is invented** |
| `Backdrop.qml`, `BackdropLayer.qml` | The full-screen picture: two layers that crossfade, a decode delay, Ken Burns, a double-buffered glass copy ([§15](#15-backdrop-scrim-and-frosted-glass)) |
| `GlassPanel.qml` | A frosted panel: a shader samples the blurred copy, with a rounded mask and veil. If there is no copy, it falls back to a plain veil |
| `RoundedImage.qml` | An image decoded at its box size, with rounded corners drawn by an SDF shader |
| `Card.qml` | A focusable tile. The focus style comes from the theme's `focus.style`: `lift-sheen` (Premiere: the card lifts, a ring appears, a sheen passes once), `ring-expand` (Arena: the ring), `underline` (Diwan). Mirage (`magnify-puck`) draws its own puck in `MirageHome.qml`. Mouse hover focuses and click opens, for the Magic Remote pointer |
| `Shelf.qml` | A horizontal `ListView` of cards (`cacheBuffer: 400`) |
| `Hero.qml`, `TopBar.qml`, `PillButton.qml`, `Shadow.qml`, `Sheen.qml`, `Scrim.qml` | Building blocks. `Scrim.qml` is the shader scrim used only in the desktop preview, because the TV gets the scrim baked into the image |
| `Ambient.qml` | The Ambient overlay: clock (orbiting every 3 minutes, to protect the panel), logo and caption |

### 6.5 Navigation, focus, Back and Home

- Each Home handles the arrow keys itself (`Keys.onUpPressed`, ...) with its own row and index logic (a `step(dir)`
  function) and moves focus with `forceActiveFocus()`. The web build's spatial picker `pickIndex`
  (`src/core/geometry.js`) is bundled into `lib/foyer.js` but no native QML file uses it today (**Source**: `grep`).
- **Back** asks the Home to go up (`home.item.back()`). At the top level, **five Backs within 3 s quit Foyer**. That way
  out always works, whatever the screen state (**Source**: `Shell.qml`). The web build's five-Back recovery behaves
  differently (it resets settings). Do not confuse them.
- **Home** (`Super_L`, `Super_R`, `Meta`, `HomePage`, `Home`): one press goes to the top of the Home. **Three presses
  within 2 s open LG Home** (`com.webos.app.home`), after stopping a relay helper if one were running (**Verified**:
  Stage 1).
- Launching an app: `foyer.apps.launch(appId, {})`. Inputs are launched the same way, as the webOS input apps
  (`com.webos.app.hdmiN`). There is no `switchTo`.

### 6.6 Shared JavaScript (`qml/lib/foyer.js`)

`native/tools/jslib.mjs` bundles `native/js/entry.js` with esbuild into one IIFE (global `FoyerLib`), with
`.pragma library`, target ES2016 and small polyfills. It self-tests the bundle in a Node `vm` before writing it. It
contains the web build's pure modules, so both builds share one implementation: `src/services/catalogue.js` (pack
loading, the `usePack` used by `HomeData`), `src/services/apps.js`, `src/services/prayer.js`, `src/core/geometry.js`
(`pickIndex`, unused so far) and `src/services/tv-apps.js` (`WEBOS_IDS`, the table that matches pack apps to webOS
app IDs). Strings come the same way: `native/tools/strings.mjs` writes
`i18n/strings.json` from `src/core/i18n.js`.

---

## 7. The Luna Service Bus (`native/src/platform/LunaBus.*`)

### 7.1 How the library is reached

- `libluna-service2.so.3` and `libglib-2.0.so.0` are opened with `dlopen` at run time. The functions are looked up by
  name: `LSRegister`, `LSGmainContextAttach`, `LSCall`, `LSCallOneReply`, `LSCallCancel`, `LSMessageGetPayload`,
  `LSErrorInit`, `LSErrorFree` and `g_main_context_default`. Nothing from them is linked or needed at build time.
  The build therefore needs only the four Qt libraries from the TV ([08](08-BUILD-AND-DEPLOYMENT.md)).
- The handle is attached to GLib's default main context. Qt's event loop on the TV runs on GLib, so replies arrive
  on the GUI thread with no extra thread (**Source**: `LunaBus.cpp`; **Verified**: the app works on the TV).

### 7.2 Bus name

Registration tries, in order: the **app ID** (the identity the TV grants permissions to), then `<appId>-<pid>`, then
anonymous. On the TV the app ID is accepted: the log shows
`bus {"ok":true,"name":"io.github.mahmoudsamirebeid.foyernative","refusedNames":""}` in about 6–11 ms (**Verified**:
`private/tv-evidence/stage6/cold-splash-run.log`). The helper process, started from Foyer's executable, asks for
`<appId>-home`, which is refused, and then registers anonymously, which is accepted. When the helper was still a
separate program (`bin/foyer-home`), both were refused (`-1027 Invalid permissions`). That is why it now lives inside
`bin/foyer` (**Verified**: `../native/home-replacement.md`, Stage 3 "Observer results";
`private/tv-evidence/stage5/lifecycle-helper.log`, whose first run is the separate program).

### 7.3 API

| Method | Behaviour |
|---|---|
| `call(uri, params, cb, timeoutMs = 5000)` | One reply (`LSCallOneReply`). After `timeoutMs` the callback gets `ok = false`, `errorText: "timeout"`. A late reply is dropped |
| `subscribe(uri, params, cb, addSubscribeKey = true)` | `LSCall` with `"subscribe": true` added. The callback runs for every message. Returns an ID |
| `cancel(id)` | `LSCallCancel` |
| `failed(uri, error)` signal | Every failed call. `main.cpp` logs it as `refused <uri>: <error>` |
| status | `{ok, name, ms, refusedNames}`, exposed as `foyer.bus` |

The callback's `ok` is true when the payload parsed **and** `returnValue` is not `false`. An unparsable payload gives
`errorText: "bad-response"`. Without a bus (on Windows, or if `dlopen` failed), every call answers asynchronously with
`errorText: "no-bus"`, so the rest of the app runs unchanged. Timeouts in use: the default 5 s; 3 s for audio writes and
`getAppLoadStatus`; 2.5 s in one ScreenSaver path; 8 s for every settings and activity-manager call in
`HomeSetting` and `LauncherTest`.

### 7.4 Permissions and `appinfo.json`

- The bus grants each call by the caller's executable and app ID. In Developer Mode, `requiredPermissions` and
  `requiredACG` in `appinfo.json` are **ignored by the installer**. This is why `appinfo.json` declares none
  (**Verified**: `private/tv-evidence/LUNA_ACCESS.md` §E).
- `appCategory: ["home"]` is what lets the Home record (`general.defaultApps.home`) name Foyer and be honoured
  (**Verified**: Stage 5). A test copy built with `--test-id` drops it on purpose.
- `nativeLifeCycleInterfaceVersion: 2` makes webOS deliver lifecycle events through `registerApp`
  (relaunch and close).

What the compiled app can call, as measured (**Verified**: `private/tv-evidence/LUNA_ACCESS.md` §G,
`private/tv-evidence/NATIVE_ARCHITECTURE.md`; details in [05-SYSTEM-INTEGRATION-FINDINGS.md](05-SYSTEM-INTEGRATION-FINDINGS.md)):

| Class | Calls | Read or write |
|---|---|---|
| `Lifecycle` | `applicationManager/registerApp` | Subscription |
| `Apps` | `listLaunchPoints` (subscribed), `getForegroundAppInfo` (subscribed), `launch`, `getAppLoadStatus` | `launch` starts an app |
| `Inputs` | `com.webos.service.eim/getAllInputStatus` (subscribed) | Read |
| `Audio` | `com.webos.audio/getVolume` (subscribed), `setVolume`, `setMuted` | **Writes volume and mute** |
| `Power` | `com.webos.service.tvpower/power/getPowerState` (subscribed) | Read |
| `TvSettings` | `settingsservice/getSystemSettings` | Read |
| `ScreenSaver` | `tvpower/power/registerScreenSaverRequest` (subscribed), `responseScreenSaverRequest` | Answers the TV's request |
| `HomeSetting` | `settingsservice/getSystemSettings` and `setSystemSettings` (`general.defaultApps`), `activitymanager/create` and `cancel` | **Writes the Home record and a scheduled entry**. Not activated |
| `LauncherTest` | Settings (`defaultApps`, `lastAppHandlerPolicy`), `applicationManager/setDefaultApp`, `config/getConfigs` and `setConfigs` (`com.webos.surfacemanager.disableHome`, volatile), `preloadmanager/getPreloadPolicy` and `setPreloadPolicy` | **Writes system settings**. Dev packages only |
| `Probe` | Many reads, and `call(uri, json)` for **any** URI | **Can write anything the app may call**. Dev packages only |

The product's only writes are app launches, volume and mute, and the screensaver answer. Everything else that writes is
an experiment ([§19](#19-system-integration-classes-and-their-status)).

---

## 8. Application lifecycle

| Event | What Foyer does | Evidence |
|---|---|---|
| Cold launch | [§4.3](#43-start-up-order). The saved view is restored when the Home loads | **Verified** |
| Relaunch while running (`registerApp` → `relaunch`) | `host.setLaunchParams(params)`. If `restore5` is present: `launcherTest.restorePending("asked by relaunch")`. Then `homeSetting.request(params)`. If the window is not active: `showFullScreen()`, then `raise()`. The Shell reacts to the new parameters (`from: "home-button"`, `theme`, `dev`) | **Verified** |
| Another app opens | webOS (SAM) sends `close` with reason `memoryReclaim` 160–440 ms after the hand-off, and kills the process about 1 s later if it is still alive | **Verified**: `private/tv-evidence/NATIVE_ARCHITECTURE.md` |
| `close` (any reason) | QML saves the view (`saveView` on `lifecycle.closing`), then C++ flushes the store and quits. A 400 ms watchdog calls `_exit(0)` if Qt does not exit in time. Writing the state took 3–17 ms | **Verified**: `../native/architecture.md` |
| Becomes inactive (pause) | `Qt.application.state` changes: the Shell saves the view and leaves Ambient Mode. `Clock.setActive(false)` stops the minute timer | **Source**: `Shell.qml`, `main.cpp` |
| Becomes active (resume) | `Clock.setActive(true)` ticks at once and re-arms the timer | **Source** |
| Window activation | The TV's Wayland ignores `requestActivate()`. `showFullScreen()` is what brings Foyer's window forward on relaunch | **Verified**: `../native/home-replacement.md` (Stage 2), commit `c9212c6` |

Why this design: the TV gives a Developer Mode app no way to stay resident. Foyer therefore treats every start as
"restore where the owner was". It keeps start-up as short as possible rather than trying to stay alive. Do not add
resident processes ([../../AGENTS.md](../../AGENTS.md) §4).

---

## 9. State persistence

All files are in the app's data folder, `<appDir>/data/`. `FOYER_DATA_DIR` overrides the location (used on Windows).

| File | Written by | Contents | When |
|---|---|---|---|
| `state.json` | `Store` | `{"format": "foyer-native-state/1", "savedAt", "settings", "view"}`. `settings`: `theme`, `lang`, `digits`, `motion`, `ambient`, `place`, `useCustom`, `custom`. `view`: one entry per Home (`home`, `home.arena`, ...) | 400 ms after a change (debounced), and on close. Atomic (`QSaveFile`) |
| `pack-cache.json` | `ContentPack` | The evaluated pack as JSON, keyed by the SHA-1 of `pack.js` | When `pack.js` changes |
| `run.log`, `run.log.1` | `Host` | The app's log ([§20](#20-error-handling-and-logging)) | Always. Rotated at 256 KB |
| `shot-<name>.jpg` | dev step `shot` | 1280×720 screenshots of Foyer's own window | Dev packages only |
| `stage5.json` | `LauncherTest` | The Stage 5 journal: test, original value, state | Only during a Stage 5 test. Removed after a restore |
| `home-setting.json` | `HomeSetting` | `{on, leaseHours, persistLease, written, original}`. The saved `original` record is kept after turning off | When trial mode is turned on or off (a `foyerHome: "off"` request writes it too) |
| `starts-without-frame` | `HomeSetting` | Count of starts with no first frame (crash guard) | Every start adds 1; the first frame resets it to 0. It acts only while trial mode is on |
| `helper.log`, `helper.log.1`, `helper.pid` | helper process | Helper observations | Only if the helper was started (dev) |

Notes:

- `Store` converts QML's `QJSValue` objects into plain values before saving. An earlier bug saved the view as `null`
  for that reason (**Source**: `Store.cpp`, commit `50a2116`).
- An unreadable or foreign `state.json` is logged, and Foyer starts fresh. It never fails to start because of it.
- Settings are only **read** in the native build: there is no settings screen yet. They change only through
  `useTheme` (the `theme:` dev step or the `theme` launch parameter) or by editing the file ([10](10-KNOWN-ISSUES.md)).
- Whether `data/` survives an app **update** is not recorded as a test. A comment in `Host.cpp` points to
  `validation.md`, but that file has no such row (**Untested**).

---

## 10. Themes in the native build

- **Source of truth:** the theme packages in `themes/<id>/theme.json`, format `foyer-theme/2`. The format, rules,
  validation and signing are in [`../theme-engine.md`](../theme-engine.md). The web build's `engine/` validates and
  verifies packages. The native build does **not**: it trusts the four built-in packages, which CI validates with
  `npm run validate:themes`.
- `Theme` (`native/src/core/Theme.cpp`) reads every `themes/*/theme.json` in the staged app, in the fixed order
  premiere, arena, mirage, diwan. It converts CSS colours `#rrggbbaa` in `tokens.color` to Qt's `#aarrggbb`.
- `select(id)` falls back to Premiere for an unknown ID. `applyCustom({id, name, preset, tokens})` deep-merges a custom
  theme's tokens over its preset. It is used only when `state.json` has `useCustom` and `custom` (no screen creates
  them yet).
- QML reads tokens through `foyer.theme.tokens`: `color`, `radius`, `type` (font families and scale), `glass`
  (material, veil, rim), `motion` (profile, focus scale, duration), `focus.style`, and `ambient` (source, clock
  placement, idle minutes).
- **Layout is not data-driven.** Each preset has its own QML Home. A third-party theme can change tokens, but its
  layout must be one of the four presets. That matches the web build's preset rule in `../theme-engine.md`.
- Not in native: theme import, export, trial, signing checks and the Theme Studio. They are listed as N3 work in
  `../native/architecture.md`.

---

## 11. Content packs

- **Format:** `foyer-pack/1`, a `pack.js` that sets `window.FOYER_PACK = {...}`, plus an `assets/` folder. The format
  is shared with the web build (`src/services/catalogue.js`, `tools/artwork/README.md`).
- **Loading** (`native/src/core/ContentPack.cpp`): `pack.js` runs in an **empty, sandboxed `QJSEngine`** that has only
  `window = {}`. `window.FOYER_PACK` is then read back as JSON. The format must be `foyer-pack/1`. `baseUrl` is the
  file URL of `pack.js`, so asset paths resolve against the pack folder. The result is cached in
  `data/pack-cache.json` under the SHA-1 of `pack.js`. Reading the private pack dropped from 98–116 ms to 15–17 ms
  with the cache (**Verified**: commit `c894f2e`). Errors: `no content pack` (no `content/pack.js`), or the
  script's own error. `HomeData` then logs `content pack not used: ...` and the Homes show only what the TV reports.
- **What is public and what is private:**

| Pack | Where | Public? | How it gets into native |
|---|---|---|---|
| Demo pack | `demo/` | Yes. Every file is licensed and listed in `LICENSES/assets.json` | `--pack demo` |
| Private pack v2 (on the TV today) | `private/foyer-private-v2/` (about 35 MB) | **No.** Copyrighted art for personal use | `--pack private/foyer-private-v2` |
| Private pack v1 | `private/foyer-private/` | No | Superseded |
| No pack | — | — | The default. The Homes then show only the TV's apps and inputs |

- `build.mjs` copies the pack into `content/`. It skips `catalogue.json`, `README.md`, `raw/` and `_raw/`. It refuses
  `*.env`, `*.key` and `*.pem` files and anything that looks like an API key. **An IPK built with `--pack` contains
  the private art and must never be published.** The workflow for building a pack is in
  [08-BUILD-AND-DEPLOYMENT.md](08-BUILD-AND-DEPLOYMENT.md).
- The catalogue in a pack (titles, games, apps with `n: [en, ar]`, photos, art, curation) is read through the shared
  `catalogue.js`. Apps are matched to the TV's launch points with `WEBOS_IDS`.

---

## 12. Fonts

- Qt 5.12 on the TV cannot read WOFF2, the format the web build ships. `native/tools/fonts.py` converts the repository's
  WOFF2 files (`fonts/`) into static TTFs in `.cache/native/fonts/`: Readex Pro, Bodoni Moda (optical size 48), Saira
  (width 100), Alexandria, Amiri and Aref Ruqaa. It makes one file per weight, merging the Arabic, Latin and
  Latin-extended subsets. It writes `fonts.json` (`foyer-fonts/1`) and copies the OFL licences. It checks the
  Reserved Font Name rule. Run it as `python -E -P native/tools/fonts.py`. It needs `fontTools` and `brotli`.
  Output: 20 files, 2.4 MB (**Verified** locally, 14 Dec 2026).
- `build.mjs` copies `.cache/native/fonts/` into the package if `fonts.json` exists. Otherwise it prints a note, and
  the app logs `fonts: no fonts.json, the TV's fonts are used`. The interface then falls back to the TV's system fonts.
- `loadFonts` (in `main.cpp`) registers only the families the current theme names (`type.display`, `type.body`,
  `type.arabic`, plus Readex Pro, plus Aref Ruqaa for Diwan). It registers more on each theme change. That keeps start-up
  and memory down.

---

## 13. Translation, digits and right-to-left layout

- `I18n` reads `i18n/strings.json` (`{format: "foyer-strings/1", strings: {key: [en, ar]}, genres}`), generated from
  the web build's `src/core/i18n.js`, so both builds share one string table.
- `lang` is `en` or `ar`, and `rtl` is true for Arabic. `digits` is `arab` (Arabic-Indic, the default) or `latn`.
  `num()` and `digitsOf()` apply the digit choice. `date()` formats with an Arabic or English `QLocale`. `tf()` fills
  `{name}` placeholders.
- **Mirroring:** the Shell sets `LayoutMirroring.enabled` and `childrenInherit` when `rtl`, so anchors and rows flip.
  Homes use `ar` to choose `titleAr` and Arabic genres. All four Homes run on the TV in English and Arabic
  (**Verified**: commit `24325ac`; screenshots in `private/tv-evidence/native-themes/*-ltr.jpg` and `*-rtl.jpg`, at
  960×540, so their origin, TV or desktop preview, is not recorded).
- **Hijri date:** `Clock` loads the TV's ICU with `dlopen` (`libicui18n.so` versions 80 down to 60; the TV has 70) and
  formats with the Umm al-Qura calendar, honouring the digit choice. Off the TV (no ICU), the Hijri date is empty
  (**Verified**: log line `hijri: ICU 70`, `private/tv-evidence/stage6/cold-splash-run.log`).
- **How the language is chosen:** only from `state.json` (`settings.lang`) at start. There is no language screen
  or launch parameter in the native build yet. The desktop preview takes `--lang ar` ([10](10-KNOWN-ISSUES.md)).

---

## 14. Artwork loading and decode limits

The TV has 1.25 GB of RAM shared with LG's own processes, and Foyer's budget is 60 MB resident. Every image is decoded
at the size it is drawn, never larger:

| Where | Limit | Why |
|---|---|---|
| Backdrop | `sourceSize` 1920×1080, `cache: false`. Decoded by `BackdropImages` with `QImageReader`'s scaled size and clip rect (cover crop). Only **one decoded backdrop** is kept; the old layer is released after the crossfade | A 1080p RGBA picture costs about 8 MB |
| Backdrop timing | Decoding starts after 450 ms on the same picture, so fast moves do not decode every picture they pass. A decode takes about 110–140 ms on the TV (**Verified**: `backdrop 115 ms movie-.../backdrop.jpg` lines in `private/tv-evidence/stage6/cold-splash-run.log`) | Decodes run on Qt's image threads (`ForceAsynchronousImageLoading`) |
| Glass copy | 480×270 | [§15](#15-backdrop-scrim-and-frosted-glass) |
| Cards, posters, icons | `RoundedImage` sets `sourceSize` to the box size and loads asynchronously | |
| Shelves | `ListView` with `cacheBuffer: 400`, so only nearby delegates exist | |
| Other apps' icons | `Apps` drops icon paths Foyer cannot read. The app sandbox denies other apps' icon files (`/media/cryptofs/apps/...` and some of `/usr/palm/applications/...`). The pack's icon or a lettered tile is used instead | **Verified**: `../native/home-replacement.md`, Stage 0 table |

Pack images are already sized for 1080p by the artwork tools: 1920×1080 backdrops and heroes, 480×270 pre-blurred
plates, and posters, tiles and icons at their drawn sizes (`tools/artwork/README.md`).

---

## 15. Backdrop, scrim and frosted glass

- **Scrim baked into the picture.** Instead of drawing a full-screen gradient shader over the backdrop every frame,
  `BackdropImages` (image provider `image://backdrop/...`) mixes the Home's scrim ramps into the pixels while decoding,
  with 8.8 fixed-point arithmetic. URL form:
  `image://backdrop/scrim/<side>/<bottom>/<top>/<rrggbb>/<mirrored>/<file url>`. The GPU then draws one opaque
  textured quad. On the PowerVR GPU that is the cheapest possible full-screen layer. `host.bakesScrim` is always true on
  this build. `Scrim.qml` (a shader) is kept for the desktop preview.
- **Frosted glass (Mirage).** `image://backdrop/glass/...` decodes the same picture at 480×270 and blurs it with three
  passes of a box blur of radius 6 in each direction, **once per picture**. `GlassPanel` then samples that small
  blurred texture in a shader, behind a rounded mask and a veil. No live blur runs per frame, so the glass costs one
  small decode and one texture sample per panel pixel. The copy is double-buffered so that a new picture never shows
  an empty panel.
- **Ken Burns:** the backdrop scales from 1.0 to 1.06 over a long animation, in full motion only, and stops once the
  layer has faded out. Arena turns it off.
- Cost on the TV: frames on Mirage stayed under 33 ms in the measured runs (**Verified**: `../native/validation.md`).
  The decode costs are in §14.

---

## 16. Ambient Mode and the screensaver request (Stage 2)

Why: LG's screensaver (and its panel protection) takes over after about 3 minutes without input. A launcher should
instead show its own calm Ambient screen. The TV lets the app in front defer the screensaver by answering its request.

- `ScreenSaver` subscribes to `tvpower/power/registerScreenSaverRequest` with `clientName` = the app ID. When the TV
  asks, Foyer answers `responseScreenSaverRequest {clientName, ack, timestamp}` within the TV's deadline of about 3 s.
  `ack` is `false` (the screensaver is held off) only when `hold` is set, the app is active, and the idle time is under
  120 minutes. After 2 hours idle, the TV's own screensaver always wins.
- `hold` is bound in the Shell to `settings.ambient !== "off"`.
- `ScreenSaver` is the application's event filter. It sees every key, mouse, wheel and touch event, keeps the idle
  time, and emits `activity` after more than 1 s of quiet.
- The Shell enters Ambient Mode when the TV asks for the screensaver (and Foyer held it off), or when its own idle
  timer (the theme's `ambient.idleMinutes`, default 10, checked every 30 s) runs out. In Ambient Mode the picture
  changes every 60 s, from the source the theme names (`featured-titles`, `game-heroes` or `daypart-photos`). The
  pictures drift slowly only for the first `driftMinutes` (default 5). After that they stay still and only crossfade,
  because a drifting picture redraws the screen 60 times a second (about 11% of one core, measured on the TV per
  the comment in `Shell.qml`). Ambient is built lazily the first time it is needed. A key press (handled in
  `Ambient.qml`) or pointer movement leaves it.
- States: `off`, `subscribing`, `ready`, `refused`, `unavailable`. The dev step `idle` logs them.
- **Verified**: Stage 2 in `../native/home-replacement.md`; screenshot `private/tv-evidence/native-v05/tv-s2-ambient.jpg`.

---

## 17. Performance instrumentation

| Tool | What it gives | Where |
|---|---|---|
| Start marks | `main`, `app`, `bus`, `fonts`, `engine`, `loaded`, `home`, `firstFrame`, in ms since process start | `run.log`: `first frame <ms>; marks {...}` |
| `start ...` log line | Version, the time of `main`, and the start environment in dev packages | `run.log` |
| QML cache count | How many compiled-QML cache files exist after the first frame | `run.log` (`caches: qml N files`) |
| `FrameStats` | Between `fstart` and `fstop`: frame count, duration, worst frame, frames over 33 and 50 ms, idle gaps (a gap over 250 ms counts as idle, not as a slow frame), the first 60 slow frames, and key-to-frame latency (`keyMs` median and maximum) | dev steps; `run.log` line `frames <label> {...}` |
| `host.usage()` | `VmRSS`, `VmHWM`, `VmSwap`, `RssAnon`, `RssFile`, `RssShmem`, `Threads`, `Pss*`, `Shared_Clean`, CPU ms | dev step `usage`; `tv.mjs mem` reads `/proc` directly |
| `tools/tv-mem.mjs` | Whole-TV memory and CPU over time, read-only | [08](08-BUILD-AND-DEPLOYMENT.md) |
| Backdrop timings | `backdrop <ms> <file>` and `backdrop glass <ms> <file>` | `run.log`, dev packages only |

Measured results and budgets: [`../native/validation.md`](../native/validation.md) and
[07-PERFORMANCE-BASELINE.md](07-PERFORMANCE-BASELINE.md). The QML disk cache works (21 files). The shader cache does
not: the TV points `QSG_PROGRAM_BINARY_STORE` at a folder that does not exist, so shaders compile on every start.
Pointing it at Foyer's own folder stored nothing in 4 launches, and that change was reverted (**Verified**:
`../native/home-replacement.md`, Stage 6; `../native/validation.md`, "Cold start (Stage 6)").

---

## 18. Developer-only tooling

### 18.1 Development packages

`build.mjs --dev` writes `dev.json` into the package. `Host.dev` is true when that file exists. A dev package:

- logs more (start environment, key codes, app state, backdrop timings);
- creates `Probe` with its powers, and allows `HomeHelper` and the `LauncherTest` writes;
- runs **dev steps** from the launch parameters `{"dev": "<steps>", "tag": "<tag>"}`. `native/tools/tv.mjs <device> dev "<steps>"` sends them.

A release package (no `--dev`) ignores `dev` parameters. **The package on the TV today (0.5.1) is a dev package.**

### 18.2 Dev steps (`Shell.qml`, `devRun`)

Steps are comma-separated. A step is `name` or `name:argument`. The run logs `dev start <tag>` and `dev done <tag>`.
Key steps wait 350 ms after each key by default.

| Step | What it does | Changes the TV? |
|---|---|---|
| `up`, `down`, `left`, `right`, `ok`, `back` | Sends the key to Foyer's own window (`host.sendKey`) | No, but `ok` activates the focused item: **an app or an input may open**. Never `ok` on Inputs, Arena game tiles or Play |
| `wait:MS` | Waits (default 500) | No |
| `gap:MS` | Sets the gap after key steps (default 350) | No |
| `shot:NAME` | Saves Foyer's window at 1280×720 to `data/shot-NAME.jpg` | No |
| `fstart`, `fstop[:LABEL]` | Frame timing ([§17](#17-performance-instrumentation)) | No |
| `usage` | Logs memory and CPU | No |
| `view` | Logs the Home's `view()` and the app state | No |
| `idle` | Logs idle time, screensaver state and request count | No |
| `theme:ID` | Switches the theme (and saves it) | Foyer's own state only |
| `ambient[:still]` | Enters Ambient Mode (`still`: no drift) | No |
| `probe[:WATCHMS]` | Read-only probes: settings keys, app info, foreground app, configs, system profile, inputs, power-on reason, memory state, preload policy, setting descriptions, input-device and file access; optionally watches app life events | No (reads) |
| `luna:BASE64` | **One arbitrary Luna call**: base64 of `luna://service/method {json}` (base64 because commas split steps) | **Can change anything** Foyer may call. Treat each one as a write |
| `ikey:home`, `ikey:back`, `ikey:CODE` | Injects a key into the remote's input device (Home 773, Back 412). It reaches the **whole TV**, not just Foyer | **Yes**: acts as a real remote press |
| `helper[:SECS]`, `helperstop` | Starts the helper in observe mode (10 to 86,400 s) or stops it | Starts a background process. **Not approved** ([13](13-SAFETY-AND-RECOVERY.md)) |
| `presslater:KEY:MS` | A detached process presses a key after a delay, outliving Foyer | **Yes** |
| `s5read:TEST` | Reads one Stage 5 value | No |
| `s5begin:TEST`, `s5noop`, `s5apply:SECS`, `s5restore`, `s5forget`, `s5journal` | The Stage 5 test path ([§19](#19-system-integration-classes-and-their-status)) | **Yes**: writes system settings. Owner approval needed |
| `homeon:HOURS`, `homeoff`, `homestatus` | Trial mode, test lease not stored (`homeon:0` is a two-minute lease) | **Yes**: Home record and a scheduled entry |

### 18.3 Desktop preview

`node native/tools/preview.mjs [--theme ID] [--lang en|ar] [--digits arab|latn] [--pack demo|DIR|none] [--steps ...] [--motion ...]`
runs the QML on Windows with `qmlscene` from the MinGW Qt. It uses `native/dev/preview.qml` and a fake `foyer` object
(`native/dev/MockFoyer.qml`). Screenshots go to `.cache/native/preview/shots/`. It is useful for layout and RTL work. It
says nothing about TV performance.

---

## 19. System-integration classes and their status

These classes exist because of the Home key and LG Home replacement work. **None of them is active on the TV today.**
The TV's settings are LG's own (Home record `"home": null`, LG Home preloaded). See
[03-CURRENT-STATE.md](03-CURRENT-STATE.md) and [05-SYSTEM-INTEGRATION-FINDINGS.md](05-SYSTEM-INTEGRATION-FINDINGS.md).

| Class | Stage | What it does | Who can trigger it | Status |
|---|---|---|---|---|
| `HomeSetting` (`native/src/system/HomeSetting.*`) | 6, trial mode | **On:** read `general.defaultApps`, save the original in `home-setting.json`, write `home` = Foyer, read it back, then arm a **lease**: an activity-manager entry `<appId>.homelease` that writes the restore record after `leaseHours` (1–168, default 24; dev `0` = 2 minutes). Every later start renews the lease, and rewrites the record if the TV dropped it. **Off:** cancel the lease, then restore with up to 6 tries. **Crash guard:** 3 starts without a first frame turn it off | Launch parameters `{"foyerHome": "on", "leaseHours": N}` (plus `"leaseTest": true` in a dev package, for a lease that is not stored) or `{"foyerHome": "off"}` or `{"restore5": true}`, in **any** build. `tv.mjs home on/off`, `tv.mjs remove`, dev steps `homeon`/`homeoff` | **Never activated** for the owner. Tested in Stage 6 with test leases. Turning it on creates a **persistent scheduler entry** (in a release build the lease is always stored), which is **not approved** |
| `LauncherTest` (`native/src/system/LauncherTest.*`) | 5 | Six tests: `home` (via `setDefaultApp`, which is refused), `homesettings` (the Home record), `homemissing` (a record that names a missing app), `lastapp` (`lastAppHandlerPolicy`), `disablehome` (volatile config), `preload` (LG Home's preload, **without** `permanent`). Each test: `begin` (journal), `noop` (write what a restore would write and check it reads back), `apply` for 5–300 s, then `restore` with up to 8 tries. The Home record has three ways back: `"home": null`, `setDefaultApp` LG Home, and the record naming LG Home. `restorePending` runs at **every** start and finishes an interrupted test. `clearOwnRecord` sets `home` to null if the record names Foyer and there is no journal | Dev steps `s5*` (dev packages only). `restore5` launch parameter (any build) | Used in Stage 5 and V0. Inactive. The restore path is product code |
| `HomeHelper` (`native/src/system/HomeHelper.*`) and `native/helper/foyer-home.c` | 3 | Starts `bin/foyer --home-helper observe <dataDir> <appId> <secs>` detached (double fork, `setsid`). The helper registers on the bus (anonymous), subscribes to the foreground app, app life events and power state, and logs Home presses from the remote's input devices to `helper.log`. **Relay** mode (grab the remote, re-emit keys, release on three taps, standby or errors, with a watchdog) exists in the C file. `running()` reads `helper.pid`. `stop()` sends SIGTERM. `pressLater()` writes one key event from a detached process | Dev steps `helper`, `helperstop`, `presslater` (dev packages only) | **Observe:** ran in Stage 3 tests (`private/tv-evidence/native-v05/helper-observe-*.log`). **Relay: never run, and nothing starts it.** The helper approach is **cancelled**: the architecture forbids helpers and watchers ([../../AGENTS.md](../../AGENTS.md) §4) |
| `native/helper/filter.c/.h` | 3 | Pure rules: Home-key filter (`fh_*`: key 773, long press 1000 ms, triple press within 2000 ms) and front-app rule (`fr_*`: 500 ms, 10 s) | Used by the helper. Host-tested by `test-filter.c` during `build.mjs --lint` | Tests pass. Not used in the product |
| `Probe` (`native/src/system/Probe.*`) | 0 | `run()`: read-only probes. `call(uri, json)`: **any** Luna call. `injectKey(code)`: writes a key event to the remote's input device | Dev steps `probe`, `luna:`, `ikey:` (dev packages only) | Research tool. `luna:` was used for V0's writes and restores (`private/dev-scripts/lunacalls.mjs`) |

**The restore defect and its fix.** Before `6ba8225`, a restore wrote the original Home record back without the `home`
key. The settings service then *reported* the record as restored, but the stored value kept Foyer and came back at the
next restart (**Verified**: Stage V0, 14 Dec 2026). `6ba8225` makes both `HomeSetting` and `LauncherTest` restore with
`"home": null` and treats a read-back without `home` as not restored. **The 0.5.1 package on the TV does not contain this
fix.** The first task in [11-REMAINING-ROADMAP.md](11-REMAINING-ROADMAP.md) (T1) is to install a build from the current
tree and confirm the fix on the TV. Details: `../native/system-replacement-feasibility.md`, "A restore defect, found
and fixed".

---

## 20. Error handling and logging

- **`run.log`** (`data/run.log`, 256 KB, then `run.log.1`) is the only diagnostic channel. Each line has a time stamp.
  `Host::note()` from QML, `Host::log()` from C++, and Qt's own messages (`qt-warning ...`) all go there.
  `tv.mjs log` reads it ([08](08-BUILD-AND-DEPLOYMENT.md)).
- **Crashes:** `Host` installs handlers for SEGV, ABRT, BUS, ILL and FPE that write `-- signal N` and a backtrace to
  the log. TERM, INT and HUP are logged without a backtrace. The process then exits.
- **Luna failures** never throw. Callbacks get `ok = false` and an `errorText` (`timeout`, `no-bus`, `bad-response`,
  or the service's own error). Services expose a `state` (`loading`, `ready`, `refused`, `unavailable`), so the
  interface can say a capability is missing rather than invent data.
- **Files:** an unreadable `state.json` means a fresh start. A broken pack means no pack. Missing `fonts.json` means
  the TV's fonts. A missing theme means Premiere. `QML failed to load` exits with status 2.
- **Exceptions are off** (`-fno-exceptions`): errors are return values and log lines.
- **System writes** (Stage 5, trial mode) are journalled before writing, read back after writing, retried on restore,
  and finished at the next start if Foyer died in between.

---

## 21. Where the older documents are out of date

Checked against commit `6ba8225`. The handover commit corrects the Hijri and `tvlib/` passages of
`../native/architecture.md` (the first two rows). The other rows were still open when this was written.

| Document and place | What it says | What the code says |
|---|---|---|
| `../native/architecture.md`, "What is reused, unchanged" and "Risks" (at `6ba8225`) | Hijri dates from a published Umm al-Qura table in a C++ `Hijri` class | `Clock.cpp` uses the TV's ICU via `dlopen`. Corrected in the handover commit |
| same, "Build" section (at `6ba8225`) | TV libraries pulled by `native/tools/pull-tv-libs.sh` | That script does not exist. Corrected in the handover commit: copied with `ares-novacom`, no script ([09-TV-ENVIRONMENT.md](09-TV-ENVIRONMENT.md)) |
| same, the diagram under "Decision" | A `ThemeEngine` class, `themes/<preset>/Home.qml`, Shell overlays, a "~0.2 MB executable" | The class is `Theme`. Homes are `qml/themes/<Preset>Home.qml`. There are no overlays yet. The executable is about 861 KB |
| same, "Decision", first paragraph | "no helper process" | The helper code exists (inactive, cancelled) |
| same, "System access" table | `Apps` uses `running`; `Inputs.switchTo(id)` | Neither exists. Inputs open with `apps.launch(appId)` |
| same, "System access" (reality labels) and "What is reused, unchanged" | Reality labels on every control; `settings-io.js`, `engine/validate.js` and the settings backup bundled | None is in native. `native/js/entry.js` bundles only `catalogue`, `apps`, `prayer`, `geometry` and `tv-apps` |
| same, "Phases" ("Status on 14 Dec 2026") | "native 0.4.0" | Current is 0.5.1 |
| `native/src/platform/Host.cpp`, comment on `m_dataDir` | Whether `data/` survives an update "is checked on the TV (docs/native/validation.md)" | `validation.md` has no such row |
| `native/src/system/LauncherTest.cpp`, comment on the `preload` test | The preload policy is volatile (kept in memory only) | Stage V0 showed that `setPreloadPolicy` with `permanent: true` survives a restart. The Stage 5 `preload` test still writes without `permanent`, so its restore would not undo a permanent change across a restart (**Inferred**). Restore a permanent change with a `permanent: true` call, as `private/dev-scripts/v0/restore.txt` did |
| `native/tools/tv.mjs`, usage line | Lists `install`, `launch`, `close`, `dev`, `log`, `mem` and `pull` | `home` and `remove` exist too (the header comment lists them) |

`../architecture.md` describes the web build and is accurate for it. It does not cover native.

---

## 22. Checklist before changing native code

1. Read [../../AGENTS.md](../../AGENTS.md) (rules and authorisation) and [13-SAFETY-AND-RECOVERY.md](13-SAFETY-AND-RECOVERY.md).
2. Use only Qt 5.12 APIs and QML that passes `qmllint` 5.12. Keep JavaScript at ES2016 (esbuild lowers the shared library, but QML files are not transformed).
3. Keep every Luna call in C++ behind a class with a `state`. Never call the bus from a second process.
4. Build with stubs and lint, then with the TV libraries ([08](08-BUILD-AND-DEPLOYMENT.md)). Measure on the TV before you call a change done.
5. If you add a Luna write, make it read back and journal it, and restore the Home record with `"home": null`.
6. Update `../native/validation.md` and [03-CURRENT-STATE.md](03-CURRENT-STATE.md) with every TV result.
