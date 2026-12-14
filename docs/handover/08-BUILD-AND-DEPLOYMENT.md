# 08. Build, test, package, deploy and diagnose

Every command here runs from the repository root, `D:\TV\Foyer`, in **Git Bash or PowerShell** on Windows. Commands
are given in a form that works in both, unless marked. The code they run is described in
[04-NATIVE-ARCHITECTURE.md](04-NATIVE-ARCHITECTURE.md). The machine and the TV are described in
[09-TV-ENVIRONMENT.md](09-TV-ENVIRONMENT.md). The rules for touching the TV are in
[13-SAFETY-AND-RECOVERY.md](13-SAFETY-AND-RECOVERY.md) and [`../../AGENTS.md`](../../AGENTS.md) §7.

## 0. Safety classes

Every command below carries one of these classes:

| Class | Meaning | Allowed without asking? |
|---|---|---|
| **LOCAL** | Runs on the computer only. May download from the internet (toolchain, artwork) | Yes |
| **TV-READ** | Contacts the TV over the Developer Mode link and only reads | Yes, but first check what is in front: do nothing beyond reads while the owner is watching or playing |
| **TV-APP** | Installs, launches, closes or relaunches **Foyer's own** app. It changes what is on screen | Yes for Foyer's own apps on `lg-nano80-phase1` ([../../AGENTS.md](../../AGENTS.md) §7). Never during a PS5 session |
| **TV-SYSTEM** | Changes a TV system setting, creates a scheduled entry, injects remote keys, restarts the TV, or removes an app | **No. Needs the owner's approval** each time, under [13-SAFETY-AND-RECOVERY.md](13-SAFETY-AND-RECOVERY.md) and [11-REMAINING-ROADMAP.md](11-REMAINING-ROADMAP.md) §2 |

Standing rules for every TV command:

- Use only the device `lg-nano80-phase1`. The CLI also knows `lg-55um7340pva`, which is **another TV**: never use it.
- Never switch to HDMI 1. In scripted key steps, never press `ok` on the Inputs row, Arena's game tiles or Play.
- Never launch, close or remove any app that is not Foyer's (LingoPlay, Nova TV and the rest belong to other projects).
- Closing Foyer while nothing else is open makes the TV launch LG Home. That is harmless, but it changes the screen.

---

## 1. Prerequisites

### 1.1 Software on the computer

| Tool | Version used | Needed for | Check |
|---|---|---|---|
| Node.js | 24.15.0 (`package.json` requires 22 or later; CI uses 22) | Everything | `node -v` |
| npm | 11.12.1 | Dependencies, the webOS CLI | `npm -v` |
| Python | 3.14.4 | Font conversion, artwork tools, dev servers | `python --version` |
| Python packages | `fontTools` (4.69.1) and `brotli` for `native/tools/fonts.py`; `Pillow` (13.0.0) for `tools/artwork/` | Fonts, packs | `python -c "import fontTools, brotli, PIL"` |
| Google Chrome | Any recent | `npm run test:e2e` only. Found at the usual install path, or set `CHROME` | — |
| webOS CLI | `@webos-tools/cli` 3.2.6, global | Packaging (`ares-package`) and every TV command | `npm ls -g @webos-tools/cli` |
| Git, `gh` | 2.53, 2.105 | Version control, PR and CI status | — |

Install the project's Node dependencies once (**LOCAL**). It installs `esbuild` and `ajv` exactly as locked:

```sh
npm ci
```

Install the webOS CLI globally (**LOCAL**):

```sh
npm install -g @webos-tools/cli
```

It lands in `%APPDATA%\npm\node_modules\@webos-tools\cli`, with `ares-*.cmd` shims in `%APPDATA%\npm`. The repository's
tools do not depend on `PATH`. `tools/ares.mjs` asks `npm root -g` for the global folder and runs
`@webos-tools/cli/bin/<tool>.js` with the current Node. That way, paths with spaces pass through unchanged.

Run Python tools with `python -E -P` (ignore the environment and the current folder). The artwork test file is the
exception: run it directly ([§5](#5-tests)).

### 1.2 The TV device entry

| Item | Where | Notes |
|---|---|---|
| Device name | `lg-nano80-phase1` | Created with `ares-setup-device` |
| Device list | `%APPDATA%\.webos\tv\novacom-devices.json` (with `.bak-*` backups) | It also holds the SSH key's **passphrase field**. **Never print, open in a shared view, commit or copy this file.** |
| SSH private key | `%USERPROFILE%\.ssh\lg-nano80-phase1_webos` | Never print or commit |

To check that the entry exists, run `ares-setup-device --list` (**LOCAL**; it reads the CLI's own list. That it does
not contact the TV is **Inferred**). It prints names and addresses: do not paste its output into any document.

`ares-device -i -d lg-nano80-phase1` (**TV-READ**) prints the model and firmware. It is the simplest way to confirm the
Developer Mode link works.

If Developer Mode has expired, the TV removes Foyer and the web build. Re-enabling it and setting up the device again
are the owner's steps ([13](13-SAFETY-AND-RECOVERY.md) §4, [09](09-TV-ENVIRONMENT.md)).

---

## 2. The native toolchain

### 2.1 What it is

`native/toolchain.json` pins every download with its SHA-256. `node native/tools/build.mjs fetch` downloads, verifies
and unpacks them into the toolchain folder.

| ID | For hosts | Unpacked to | Contents |
|---|---|---|---|
| `zig` | win32-x64, linux-x64 | `zig/` | Zig 0.17.1: Clang, linker, and glibc 2.27 headers for `arm-linux-gnueabi` |
| `qt-headers`, `qt-declarative-headers` | both | `qt-linux/5.12.12/gcc_64/include` | Qt 5.12.12 Linux desktop headers. **On Windows too**: they are the include files for the ARM build |
| `qt-icu-linux` | linux-x64 | `qt-linux/` | ICU for the Linux host tools (CI) |
| `qt-base-mingw`, `qt-declarative-mingw`, `mingw-runtime` | win32-x64 | `qt-mingw/5.12.12/mingw73_32/` | Windows host tools: `moc.exe`, `qmllint.exe`, `qmlscene.exe` (preview) and their DLLs |
| `khronos-gl2`, `khronos-gl2platform`, `khronos-khrplatform` | both | `gles/` | `GLES2/gl2.h`, `GLES2/gl2platform.h`, `KHR/khrplatform.h` |

On Windows, archives are unpacked with `C:\Windows\System32\tar.exe` (bsdtar, which reads zip and 7z), taking only
the listed members. On Linux, `7z` or `tar` is used. A marker file `.done-<id>-<sha12>[-<members hash>]` skips
finished items, so re-running `fetch` is cheap.

### 2.2 Commands

```sh
node native/tools/build.mjs fetch
```

**LOCAL** (downloads from ziglang.org, download.qt.io and raw.githubusercontent.com for the Khronos headers). It stops
on any SHA-256 mismatch.

The toolchain folder is `.cache/native-toolchain/` by default (about 930 MB, Git-ignored). Set `FOYER_TOOLCHAIN` to use
another folder, for example a shared copy:

```powershell
$env:FOYER_TOOLCHAIN = 'D:\TV\Foyer\.cache\native-toolchain'; node native/tools/build.mjs --libs stubs --lint
```
```sh
FOYER_TOOLCHAIN='D:\TV\Foyer\.cache\native-toolchain' node native/tools/build.mjs --libs stubs --lint
```

### 2.3 The TV's Qt libraries (`tvlib/`)

`.cache/native-toolchain/tvlib/` holds exactly four files copied from the TV: `libQt5Core.so.5.12.12`,
`libQt5Gui.so.5.12.12`, `libQt5Qml.so.5.12.12` and `libQt5Quick.so.5.12.12`. They are **LG's proprietary binaries**:
never commit, publish or attach them. `fetch` does not recreate them. If they are lost, they can only be copied from
the TV again. [09-TV-ENVIRONMENT.md](09-TV-ENVIRONMENT.md) records that they were pulled with `ares-novacom` in base64
with an md5 check. The script that did it is not in the repository ([§10](#10-known-gaps-in-the-tooling)). Without
`tvlib/`, build with `--libs stubs`.

Luna and GLib are not needed at build time: Foyer opens them with `dlopen` on the TV.

---

## 3. Building native Foyer

### 3.1 Options

`native/tools/build.mjs` has **no `--help`**. Unknown options are ignored and a normal build runs. The option list is
the comment at the top of the file.

| Option | Effect |
|---|---|
| `fetch` (as the only argument) | Download the toolchain ([§2](#2-the-native-toolchain)) |
| `--libs tv` | Link against `tvlib/`. **Default when `tvlib/libQt5Core.so.5.12.12` exists** |
| `--libs stubs` | Link against stand-in libraries made by `native/tools/stubs.mjs` from `native/stubs/needed-symbols.txt` (used by CI, which has no LG files) |
| `--jobs N` | Compile N files at once. Default 1, to keep the machine quiet. `--jobs 4` is a good choice |
| `--lint` | Also build and run the helper's host test (`native/helper/test-filter.c`), then run `qmllint` on every QML file |
| `--dev` | Write `dev.json` into the package: a **development package** that accepts dev steps and test commands ([04](04-NATIVE-ARCHITECTURE.md) §18) |
| `--test-id ID` | With `--dev` only. Package under another app ID (`a-z`, `0-9`, dots), title "(test copy)", and no `appCategory`. Used for throwaway copies, for example a removal test |
| `--pack DIR` | Copy a content pack (a folder with `pack.js`) into `content/`. **The package is then private** if the pack is |
| `--ipk` | Package the staged app with `ares-package --no-minify`, then set mode 0755 on `bin/foyer` inside the IPK (ares-package drops it) |
| `--needed` | Rewrite `native/stubs/needed-symbols.txt` from the binary. Needs `--libs tv` |

### 3.2 What a build does

1. Patches Qt's `qtgui-config.h` for the TV's Qt (OpenGL ES 2, no Vulkan, `wayland-egl`) into `.cache/native/qtcfg/`.
2. Runs `moc` on every header with `Q_OBJECT` or `Q_GADGET` (only when the header changed).
3. Compiles `native/src/**/*.cpp` with `zig c++ -target arm-linux-gnueabi.2.27 -mcpu=cortex_a53`, C++17, without
   exceptions.
4. Builds the helper (`native/helper/*.c`) into the same executable. With `--lint`, it first runs the helper's
   filter tests on the computer ("test filter: all passed").
5. Links `bin/foyer` against the four Qt libraries plus `libdl` and `libpthread`, with the C++ runtime linked statically.
6. Checks the ELF: 32-bit ARM, EABI 5, soft-float, interpreter `/lib/ld-linux.so.3`, only allowed libraries
   (`libQt5Quick/Qml/Gui/Core.so.5`, `libdl`, `libpthread`, `libm`, `libc`, `ld-linux`), glibc 2.27 or older. It
   stops if any rule fails.
7. With `--lint`: `qmllint` (Qt 5.12) on all 20 QML files.
8. Stages the app into `.cache/native/stage/<appId>/` ([04](04-NATIVE-ARCHITECTURE.md) §2.3). It generates
   `i18n/strings.json` (`native/tools/strings.mjs`) and `qml/lib/foyer.js` (`native/tools/jslib.mjs`, esbuild), and
   copies converted fonts if they exist. It **refuses** to stage `*.env`, `*.key` or `*.pem` files and anything that
   looks like an API key next to `TMDB`, `SGDB` or `api_key`.
9. With `--ipk`: packages and fixes the executable bit.

Each build **replaces** `.cache/native/stage/<appId>/` and `.cache/native/bin/foyer`. The staged folder always matches
the last build's options, so a stub build after a private dev build wipes the private stage. The last IPK stays in
`.cache/native/ipk/` until it is rebuilt.

### 3.3 Output

| Path | Contents |
|---|---|
| `.cache/native/bin/foyer` | The executable (about 861 KB) |
| `.cache/native/obj/`, `moc/`, `qtcfg/`, `stubs/`, `helper/` | Intermediate files |
| `.cache/native/fonts/` | Converted fonts (from `fonts.py`, not from `build.mjs`) |
| `.cache/native/stage/<appId>/` | The app folder, as installed |
| `.cache/native/ipk/<appId>_<version>_arm.ipk` | The package. **It contains the pack if `--pack` was used**: never attach it to a release |
| `.cache/native/preview/shots/` | Desktop preview screenshots |

### 3.4 Recipes

All are **LOCAL**.

Convert the fonts first (once, or after the WOFF2 files change). Without this step the app uses the TV's fonts:

```sh
python -E -P native/tools/fonts.py
```

The same check CI runs (stand-in libraries, QML lint):

```sh
node native/tools/build.mjs --libs stubs --lint --jobs 4
```

Verified on 14 Dec 2026: passed in about 1 min 51 s. The output included "test filter: all passed", "link bin/foyer
861 KB", "lint 20 QML files", and a staged app of 30 files (fonts not yet converted in that copy). The stub-linked binary was byte-identical (same md5) to the
one linked against `tvlib/`.

A build against the TV's libraries (do this after any change under `native/`):

```sh
node native/tools/build.mjs --libs tv --lint --jobs 4
```

A development package with the owner's private pack, ready to install. This is how the build on the TV today was made
(Inferred from `.cache/native/stage/`, which holds `dev.json` and `content/`):

```sh
node native/tools/build.mjs --libs tv --dev --pack private/foyer-private-v2 --ipk --jobs 4
```

A package without dev steps and without any pack (shows only the TV's own apps and inputs):

```sh
node native/tools/build.mjs --libs tv --ipk --jobs 4
```

A package with the public demo pack:

```sh
node native/tools/build.mjs --libs tv --pack demo --ipk --jobs 4
```

A throwaway test copy under another ID (it never offers itself as the Home app):

```sh
node native/tools/build.mjs --libs tv --dev --test-id io.github.mahmoudsamirebeid.foyertest --ipk --jobs 4
```

Refresh the stand-in symbol list after the C++ starts using a Qt function it did not use before. Without this, CI's
stub link fails with an undefined symbol. Then commit `native/stubs/needed-symbols.txt` (it lists only symbol names,
not LG code):

```sh
node native/tools/build.mjs --libs tv --needed
```

Check any binary against the TV's rules:

```sh
node native/tools/elf.mjs check .cache/native/bin/foyer
```

To change the version, edit `version` in `native/appinfo.json`. The native version is not taken from `package.json`.

### 3.5 Desktop preview (Windows only)

**LOCAL.** It runs the QML in `qmlscene` from the MinGW Qt, with a fake `foyer` object (`native/dev/MockFoyer.qml`):

```sh
node native/tools/preview.mjs --theme mirage --lang ar --digits arab --pack demo
```

Options: `--theme premiere|arena|mirage|diwan`, `--lang en|ar`, `--digits arab|latn`, `--pack demo|<dir>|none`,
`--steps ...` (keys, waits and shots), `--motion ...`. Screenshots go to `.cache/native/preview/shots/`. The preview
shows layout and right-to-left behaviour. It shows nothing about TV performance. Screenshots made with a private pack
contain private art: keep them out of Git.

---

## 4. The web build (0.3.0)

The web build is the owner's installed fallback. It shares themes, strings and pure modules with native. Details are in
[`../architecture.md`](../architecture.md), [`../development.md`](../development.md) and [`../install.md`](../install.md).

| Command | Class | What it does |
|---|---|---|
| `npm run build` | LOCAL | Bundles `src/` with esbuild into `dist/foyer.js`, plus `dist/index.html`, `dist/styles/` and `dist/fonts/`. It prints "Add the content pack as dist/content/pack.js" |
| `npm run dev` | LOCAL | `python tools/serve.py 8770`: the app at `http://localhost:8770/`, with `demo/pack.js`, or a private pack via `python tools/serve.py 8770 --private PATH` |
| `npm run serve` | LOCAL | The same on port 8771 |
| `node tools/package-webos.mjs [--pack DIR] [--out DIR] [--no-build]` | LOCAL | Builds `dist/` (unless `--no-build`), stages it with `webos/appinfo.json` (version from `package.json`, here 0.3.0) and writes `.cache/webos/io.github.mahmoudsamirebeid.foyer_0.3.0_all.ipk`. `--out` must be outside the repository or under `.cache/` |
| `ares-install -d lg-nano80-phase1 .cache/webos/io.github.mahmoudsamirebeid.foyer_0.3.0_all.ipk` | TV-APP | Reinstalls the web build. It is the owner's fallback: **do not remove it** |
| `node tools/tv.mjs lg-nano80-phase1 shot FILE.png` / `timing` / `eval 'expr'` / `frames MS [keys]` / `trace MS keys` | TV-READ (`eval` runs any code in the web app: treat it as TV-APP) | Measures the **web** build through `ares-inspect` and the DevTools protocol. `FOYER_APP_ID` overrides the app ID. It does not work with native Foyer, which has no web inspector |
| `node tools/tv.mjs lg-nano80-phase1 keys k1,k2,...` | TV-APP | Presses keys inside the web build. `ok` can open an app or an input: same rules as above |

`package-webos.mjs` refuses a pack that lies inside the repository unless it is `demo/`. The private packs now live in
`private/`, inside the repository, so `--pack private/foyer-private-v2` is refused for the **web** package
([§10](#10-known-gaps-in-the-tooling)). The native `build.mjs` accepts it.

---

## 5. Tests

All **LOCAL**. Results are from 14 Dec 2026 on this machine (Node 24.15.0, Python 3.14.4).

| Command | What it checks | Result |
|---|---|---|
| `npm test` | `node --test tests/unit/*.test.mjs`: theme engine, schema, signing, i18n, prayer times, focus, settings, cost, format | 93 of 93 pass |
| `npm run validate:themes` | `node tools/validate-theme.mjs themes examples/themes`: every theme package | Pass: arena, diwan, mirage, premiere, `examples/themes/courtyard` |
| `npm run build` | The web bundle builds | Pass (`dist/foyer.js` 222.6 KB from 56 modules) |
| `npm run test:e2e` | `tests/e2e/reachability.e2e.mjs`: serves the app and checks, in Chrome, that every focusable element is reachable with the arrow keys, in every theme, language and modal | 69 of 69 pass, about 2 minutes. Needs Chrome (`CHROME=<path>` to choose one). `FOYER_PRIVATE=<pack folder>` uses a private pack |
| `node native/tools/build.mjs --libs stubs --lint` | Native compile, link, ELF rules, helper filter tests, `qmllint` | Pass ([§3.4](#34-recipes)) |
| `node tools/check-public-tree.mjs` | Every file Git would publish (tracked and untracked, not ignored): forbidden paths (`private/`, `keys.env`, `*.env`, `_raw/`, key files), secrets (key shapes, and a `TMDB` or `SGDB` name assigned a value in env syntax), absolute user-folder paths, local application-data paths, e-mail addresses, and media without a licence entry. It reports the file and the rule, never the matched text | Must pass before every commit |
| `node tools/check-public-tree.mjs --history` | The same over every file version in every commit, and the commit metadata | Must pass before every push |
| `FOYER_KEYS_FILE=private/foyer-local/keys.env node tools/check-public-tree.mjs` (Git Bash) | Also searches for the exact key values. The tool reads the file itself and never prints values | Optional. Do not open the keys file yourself |
| `npm run check` | `npm test`, `validate:themes` and `check-public-tree` in one | — |
| `python tools/artwork/tests/test_artwork.py` | The artwork library: image fitting, colours, credits, pack checks, keys loader, RSS parsing. No network | 25 tests OK |

The artwork tests can also run with `cd tools/artwork/tests && python -m unittest` (as `tools/artwork/README.md`
says: 25 OK). The form in `../development.md`,
`python -m unittest discover -s tools/artwork/tests -t tools/artwork`, **fails on Python 3.14** with "Start directory is
not importable", because `tools/artwork/tests/` has no `__init__.py` ([10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md) D1).

The full set before every push, as `../../AGENTS.md` §6 lists it:

```sh
npm test
npm run validate:themes
npm run build
npm run test:e2e
node native/tools/build.mjs --libs stubs --lint
node tools/check-public-tree.mjs
node tools/check-public-tree.mjs --history
```

There are no automated tests of native behaviour on the TV. Native correctness on the TV is checked with dev steps
([§7](#7-deploying-to-the-tv-with-nativetoolstvmjs)) and recorded in `../native/validation.md`.

---

## 6. Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main` and on every pull request (not on pushes to other branches). It uses
Ubuntu and Node 22, actions pinned by commit SHA, read-only permissions, and it cancels older runs of the same ref.

| Job | Steps |
|---|---|
| `guard`: Secrets, private paths and licences | Checkout with full history; `node tools/check-public-tree.mjs`; `node tools/check-public-tree.mjs --history` |
| `test`: Tests, themes and build | `npm ci`; `npm test`; `npm run validate:themes`; `npm run build`; `npm run test:e2e` with `CHROME=google-chrome` |
| `native`: Native app (ARM build, stand-in Qt libraries) | `npm ci`; cache `.cache/native-toolchain` keyed on `native/toolchain.json`; install `p7zip-full` if `7z` is missing; `node native/tools/build.mjs fetch`; `node native/tools/build.mjs --libs stubs --lint` |

CI never sees LG's libraries. It links against stubs generated from `native/stubs/needed-symbols.txt` (381 symbols:
319 from QtCore, 34 QtGui, 19 QtQml, 9 QtQuick). Refresh that file with `--needed` ([§3.4](#34-recipes)) whenever the C++
starts importing a new Qt symbol. On `6ba8225` all three jobs were green (lead's note, [03-CURRENT-STATE.md](03-CURRENT-STATE.md)).
Check with `gh pr checks 1` or `gh run list`.

---

## 7. Deploying to the TV with `native/tools/tv.mjs`

```
node native/tools/tv.mjs <device> <command> [args]
```

Run with no arguments, it prints a usage line and exits with status 2, without contacting the TV (**Verified**). The
usage line omits `home` and `remove`. The header comment in the file is complete. Every command uses the webOS CLI
(`ares-install`, `ares-launch`, `ares-novacom --run`) on `<device>`. The app ID and version come from
`native/appinfo.json`. On the TV, the app folder is `/media/developer/apps/usr/palm/applications/<appId>/`.

| Command | What it does | Class |
|---|---|---|
| `install` | `ares-install` of `.cache/native/ipk/<appId>_<version>_arm.ipk` (the ID and version in `native/appinfo.json`; a `--test-id` IPK is **not** picked up) | **TV-APP** |
| `launch [JSON]` | `ares-launch`, optionally with parameters (`-p JSON`). Brings Foyer to the front | **TV-APP**. Parameters can make it **TV-SYSTEM**: `{"foyerHome":"on"}`, `{"foyerHome":"off"}` and `{"restore5":true}` write the Home record in any build |
| `close` | `ares-launch --close` for Foyer | **TV-APP**. With nothing else open, the TV then launches LG Home |
| `dev "STEPS"` | Relaunches a `--dev` package with `{"dev": STEPS, "tag": <unique>}`. It waits for an estimate of the run time, polls `run.log` every 2 s (up to 30 s more) for `dev done <tag>`, and prints the run's log lines. Default steps: `shot:now` | **TV-APP** for keys, shots, frames, `usage`, `view`, `idle`, `probe`, `theme`, `ambient`. **TV-SYSTEM** for `luna:`, `ikey:`, `presslater:`, `helper`, `s5begin`/`s5noop`/`s5apply`/`s5restore`, `homeon`/`homeoff` ([04](04-NATIVE-ARCHITECTURE.md) §18.2) |
| `log [N]` | The last N lines of `data/run.log` (default 40, maximum 400), lines cut to 240 characters, Qt's start-up noise removed | **TV-READ** |
| `mem` | For every `foyer` process: command line, `VmRSS`, `RssAnon`, `RssFile`, `VmSwap`, `VmHWM`, `Threads`, CPU ticks; plus the TV's `MemAvailable` and `SwapFree` | **TV-READ** |
| `pull NAME FILE` | Copies `data/NAME` (a plain file name such as `run.log`, `state.json`, `shot-apps.jpg`) to `FILE` on the computer. It sends base64 in 400-line chunks and checks the md5 | **TV-READ** |
| `home on [HOURS]` | Launches Foyer with `{"foyerHome":"on","leaseHours":HOURS}` (default 24). Waits up to 30 s for `home setting: on (verified` in the log | **TV-SYSTEM. Not approved**: it writes the Home record **and creates a persistent scheduler entry** (the lease) |
| `home off` | Launches Foyer with `{"foyerHome":"off"}`. Waits for `home setting: off (... verified after ...` | **TV-SYSTEM**: writes the Home record (a restore). See the warnings below |
| `remove` | Runs `home off`. Only if that is verified, it runs `ares-install --remove` for Foyer | **TV-SYSTEM**. Removing apps needs the owner's approval |

Quoting JSON parameters: in Git Bash use single quotes, for example
`node native/tools/tv.mjs lg-nano80-phase1 launch '{"theme":"arena"}'` (**TV-APP**). Windows PowerShell 5.1 drops
inner double quotes when it calls a native program, so there escape them:
`node native/tools/tv.mjs lg-nano80-phase1 launch '{\"theme\":\"arena\"}'` (general PowerShell 5.1 behaviour, not
specific to Foyer). Dev step strings have no quotes and work the same in both shells.

Warnings that come from reading the code (**Inferred**, not tried):

- The package on the TV is **0.5.1, without the `"home": null` fix**. With it, `home off`, `remove` and `restore5` can
  restore the Home record in the defective way (reads as restored, comes back at the next restart). Install a build of
  the current tree before relying on any of them ([11-REMAINING-ROADMAP.md](11-REMAINING-ROADMAP.md) T1).
- `HomeSetting` keeps the original record it saved in `data/home-setting.json`, even after it is turned off. A later
  `home off` or `remove` writes that saved record back, even when the Home record does not name Foyer. If the saved
  record is old, it can overwrite newer `defaultApps` values.
- If no record was ever saved and the Home record does not name Foyer, `home off` logs no line that `tv.mjs` waits
  for. It then reports "no answer from Foyer in 30 s", and `remove` refuses to remove the app. Use
  `ares-install -d lg-nano80-phase1 --remove io.github.mahmoudsamirebeid.foyernative` instead, with the owner's approval.

### 7.1 Typical sessions

Install and open a development build (**TV-APP**):

```sh
node native/tools/build.mjs --libs tv --dev --pack private/foyer-private-v2 --ipk --jobs 4
node native/tools/tv.mjs lg-nano80-phase1 install
node native/tools/tv.mjs lg-nano80-phase1 launch
node native/tools/tv.mjs lg-nano80-phase1 log 60
```

Measure a navigation (**TV-APP**; the steps do not press `ok`):

```sh
node native/tools/tv.mjs lg-nano80-phase1 dev "wait:1500,fstart,right,right,down,left,fstop:nav,usage,shot:nav"
node native/tools/tv.mjs lg-nano80-phase1 pull shot-nav.jpg private/tv-evidence/shot-nav.jpg
node native/tools/tv.mjs lg-nano80-phase1 mem
```

Save screenshots and logs from a private pack under `private/` (for example `private/tv-evidence/<stage>/`), never in a
tracked folder: they show private art.

Read-only system reads use the dev step `probe`, which logs read-only Luna replies and file checks (**TV-APP**: the
run relaunches Foyer into the front; the probes themselves only read):

```sh
node native/tools/tv.mjs lg-nano80-phase1 dev "probe"
```

The cold-start and Stage 5 procedures are in `../native/home-replacement.md` and
[11-REMAINING-ROADMAP.md](11-REMAINING-ROADMAP.md) §5 (the exact next action, T1). They are not repeated here.

### 7.2 Raw CLI commands that are useful

| Command | Class |
|---|---|
| `ares-device -i -d lg-nano80-phase1` | TV-READ |
| `ares-install -d lg-nano80-phase1 --list` | TV-READ |
| `ares-launch -d lg-nano80-phase1 --running` | TV-READ |
| `node tools/tv-mem.mjs lg-nano80-phase1 --secs 10 --label idle --json private/tv-evidence/mem-idle.json --top 20` | TV-READ (whole-TV memory and CPU sample) |
| `ares-novacom -d lg-nano80-phase1 --run "<shell command>"` | TV-READ only if the command only reads. The developer shell is an unprivileged user |
| `ares-install -d lg-nano80-phase1 --remove <id>` | TV-SYSTEM (owner approval). Never for apps that are not Foyer's |

---

## 8. The private content pack

The owner's own artwork (films, series, games, app icons, photos, art) is built into a **private** pack. It is for the
owner's TV only. It is never committed or shared, and nor is any IPK, screenshot or cache that contains it. The tools
and the licensing summary are in `tools/artwork/README.md` and [`../artwork.md`](../artwork.md).

| Item | Where |
|---|---|
| Builder | `tools/artwork/build_pack.py` (public code; output private) |
| Catalogue of what the owner watches and plays | `private/foyer-private-v2/catalogue.json` (the example format is `tools/artwork/catalogue.example.json`) |
| Keys file (`TMDB` and `SGDB` key names) | `private/foyer-local/keys.env`. **Never open, print or copy it** |
| Current pack | `private/foyer-private-v2/` (`pack.js`, `assets/`; "Foyer private v2", built 13 Dec 2026, about 35 MB) |
| Previous pack | `private/foyer-private/` |
| Older acquisition tools and the artwork library | `private/foyer-local/` |
| Download cache | `.cache/artwork-raw/` by default (absent at handover; `--raw DIR` to choose another) |

Rebuild the pack (**LOCAL**, uses the network and the keys). Requires Pillow:

```sh
python tools/artwork/build_pack.py --catalogue private/foyer-private-v2/catalogue.json --out private/foyer-private-v2 --keys private/foyer-local/keys.env
```

Options: `--catalogue PATH` (default `private/catalogue.json`), `--out DIR` (default `private/`; it **must** be under
`private/` or outside the repository, or the tool exits), `--keys PATH` (default `FOYER_KEYS_FILE`, else `keys.env` at
the repository root), `--raw DIR`, `--name TEXT`. The tool prints only whether each key is present, never its value.
It deletes asset files that the new pack no longer uses. It exits with status 1 if the pack check finds problems.
TMDB's terms allow caching for at most six months, so rebuild before mid-2027.

Then build native with it (`--pack private/foyer-private-v2`, [§3.4](#34-recipes)). The public demo pack is rebuilt with
`python tools/artwork/build_demo.py`. Its output in `demo/` is public and listed in `LICENSES/assets.json`.

---

## 9. Diagnostics

| Need | How | Class |
|---|---|---|
| Foyer's log | `node native/tools/tv.mjs lg-nano80-phase1 log 200`. The whole file: `pull run.log private/tv-evidence/run.log` (and `run.log.1`, the previous 256 KB) | TV-READ |
| Start-up timing | The `first frame <ms>; marks {...}` line in the log ([04](04-NATIVE-ARCHITECTURE.md) §17) | TV-READ |
| Bus status and refusals | `bus {...}` and `refused <uri>: <error>` lines | TV-READ |
| Crashes | `-- signal N` and a backtrace in `run.log` | TV-READ |
| Saved state | `pull state.json private/tv-evidence/state.json` | TV-READ |
| Trial-mode or Stage 5 state | `pull home-setting.json ...`, `pull stage5.json ...`; or the dev steps `homestatus`, `s5journal` | TV-READ |
| Helper log (if it ever ran) | `pull helper.log ...` | TV-READ |
| Memory | `tv.mjs mem`, dev step `usage`, `tools/tv-mem.mjs` | TV-READ |

Limits of the Developer Mode link (**Verified** during the project):

- **The developer shell cannot use the Luna bus.** Calls from the shell do not get through: `luna-send-pub` prints
  nothing. Every Luna read or write must run inside Foyer (dev step `probe` or `luna:`), and its reply is read back
  from `run.log` ([09-TV-ENVIRONMENT.md](09-TV-ENVIRONMENT.md) §4).
- **Large outputs get cut.** Output through `ares-novacom --run` loses data above about 100 KB. `tv.mjs log` therefore
  caps the line count and width, and `tv.mjs pull` sends files in 400-line base64 chunks checked with md5. Do the
  same for any large read: split it, and checksum it.
- Developer Mode gives no root. The shell cannot read other apps' folders or protected system files.
- `tv.mjs dev` needs Foyer to be a `--dev` package. If no `dev done` line appears, it says so: check that the
  package is a dev build and that Foyer is in front.

---

## 10. Known gaps in the tooling

| Gap | Source |
|---|---|
| No script for copying `tvlib/` from the TV is in the repository. At `6ba8225`, `../native/architecture.md` ("Build") names `native/tools/pull-tv-libs.sh`, which does not exist (corrected in the handover commit) | `native/tools/`, `../native/architecture.md` |
| `tv.mjs` usage line omits `home` and `remove` | `native/tools/tv.mjs` |
| `tv.mjs install` ignores `--test-id` packages; install them with `ares-install` directly | `native/tools/tv.mjs` |
| `tv.mjs home off` and `remove` can report "no answer" when trial mode was never used ([§7](#7-deploying-to-the-tv-with-nativetoolstvmjs)) | `HomeSetting.cpp` `turnOff`, `tv.mjs` |
| `build.mjs` has no `--help`, and it ignores unknown options | `native/tools/build.mjs` |
| `package-webos.mjs` refuses packs under `private/`, where the private packs now live | `tools/package-webos.mjs` |
| `../development.md` gives an artwork test command that fails on Python 3.14 | [10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md) D1 |
| CI does not run on pushes to branches other than `main` (only on PRs) | `.github/workflows/ci.yml` |

---

## 11. Private development scripts (`private/dev-scripts/`)

These are **ad-hoc scripts** written during the TV studies. They are not part of the product, not reviewed, not
tested, and not in Git. Several of them **change the TV**. Read a script before running it, and run nothing marked
TV-SYSTEM without the owner's approval.

| Script | Arguments | What it does | Class |
|---|---|---|---|
| `tvsh.mjs` | `<repo>/tools <device> "<shell command>"` | Runs one command in the developer shell through `ares-novacom --run` and prints the output. Meant for reads | TV-READ if the command only reads |
| `lunacalls.mjs` | `<repo> <device> <calls.txt> [out.log]` | Each non-comment line of `calls.txt` (`luna://service/method {json}`) becomes a `luna:` dev step. It runs them through `native/tools/tv.mjs dev`, pulls `run.log`, and prints the replies (`probe call` lines) | **TV-SYSTEM** whenever the list contains a write |
| `ares.mjs` | `<repo>/tools <ares-tool> [args]` | Runs any `ares-*` tool the way the repository's tools do | Depends on the tool |
| `v0/v0.mjs` | `snap <label>`, `apply`, `restore` | Stage V0 runner, with the device fixed to `lg-nano80-phase1`. Output goes to `private/tv-evidence/v0/`. `snap`: process and memory reads (`snap.sh`) and Luna reads (`reads.txt`). `apply`: turns LG Home's preload off **permanently** and sets the Home record to Foyer native. `restore`: preload back on (permanent) and the record restored with `"home": null`. Each change is read back | `snap`: TV-READ. `apply`, `restore`: **TV-SYSTEM** |
| `v0/shot.mjs` | `<label> [--nocapture]` | Takes a screenshot of the whole screen with the TV's capture service (as Foyer, through `lunacalls.mjs` and `shot.txt`) into `/tmp/foyer-v0-shot.jpg`, then pulls it in chunks with md5. `--nocapture` only pulls the last capture | TV-APP (relaunches Foyer); the capture is a read |
| `v0/waitup.mjs` | `[seconds]` (default 480) | Polls the developer shell every 15 s until the TV answers, then prints its uptime (used after restarts) | TV-READ |
| `v0/*.txt` | — | Call lists for `lunacalls.mjs`. Reads: `reads.txt`, `state.txt`, `input.txt`, `cec.txt`, `lease.txt`. Writes: `apply.txt`, `restore.txt`, `preload-off.txt`, `preload-on.txt`. App launches: `livetv.txt`, `yt.txt`. Screenshot: `shot.txt`. **`reboot.txt` restarts the TV** | Mixed. `reboot.txt` is TV-SYSTEM |
| `v0/snap.sh`, `v0/monitor.sh`, `v0/bootwatch.sh`, `memsnap.sh` | — | Shell snippets for process and memory sampling | TV-READ |
| `coldstart.mjs` | `<worktree> <device> <N> <label> <outdir>` | Cold-start timing with the Home record on Foyer (Stage 5 safeguards), then a restore | **TV-SYSTEM** |
| `stage5-lifecycle.mjs`, `removaltest.mjs`, `removaltest2.mjs` | `<worktree> <device>` | The Stage 5 lifecycle run, and the "does a scheduled entry survive the app's removal" tests with a `--test-id` copy | **TV-SYSTEM** |
| `launch-web.mjs` | `<toolsDir> <device>` | Launches the web build | TV-APP |
| `frames.mjs`, `cmp-summary.mjs` | stdin; `<evidence dir>` | Summarise `tv.mjs dev` output and `tv-mem.mjs` JSON | LOCAL |
| `compare.sh` | — | Median-of-three idle comparison: web build, LG Home alone, native. It launches and closes apps, LG Home included | TV-APP (and LG Home) |
| `notes/` | — | Drafts of documentation sections and pull-request text | LOCAL |
| `*.cjs`, `shoot*.sh`, `dl.sh`, `check_feeds.sh` | — | One-off edit, screenshot, download and feed-check scripts from the web-build period | LOCAL |

The V0 changes are already restored ([03-CURRENT-STATE.md](03-CURRENT-STATE.md)). Running `v0.mjs apply` again, or
`reboot.txt`, is a new system change and needs a fresh approval.
