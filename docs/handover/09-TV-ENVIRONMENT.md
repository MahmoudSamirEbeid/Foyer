# 09. TV and development environment

Exact facts about the reference TV and the Windows development machine. All TV facts are **Verified**, read on the TV on 13–14 Dec 2026, unless labelled otherwise. Network addresses, device serials, the Wi-Fi network, the TV's unique device ID, the Developer Mode passphrase and session token, and API keys are deliberately not recorded in this repository.

## 1. The television

| Property | Value |
|---|---|
| Model | LG 55NANO80T6A (NanoCell, 55", 2024 hardware generation) |
| Board / chip | K8LPN2 (K8LP family) |
| Platform code | W24P |
| Software | webOS 25 (webOS TV SDK 10.3.2) |
| Firmware | 33.31.75 |
| CPU | 4 × ARM Cortex-A55 (CPU part `0xd05`). Userland is **32-bit ARM**. |
| ABI used for Foyer | `arm-linux-gnueabi`, **glibc 2.27, soft-float calling convention**. Code is tuned for Cortex-A53, the closest target Zig offers that suits A55. |
| GPU | PowerVR (OpenGL ES 2, EGL, Wayland). It is weak for a 4K UI; the driver's own memory accounting cannot be read from the developer shell. |
| RAM | 1.25 GB. Typically only 130–200 MB is available while LG's services run. |
| Swap | 900 MB, about 400–460 MB in use in normal operation |
| Display | 3840 × 2160 panel. Foyer renders at 1920 × 1080; the TV scales. |
| Qt on the TV | Qt 5.12.12 (QtQuick 2.12, QtGraphicalEffects, `libwebos-wayland-egl.so` platform plugin, `/usr/bin/qml-runner`) |
| Chromium on the TV | Present (the web runtime for web apps, including the Content Store). Foyer native does not use it. |
| LG Home | `com.webos.app.home`, a Flutter app run by `/usr/bin/flutter-client` as root, from the read-only system image |
| Quick Start+ | On (`option.quickStartMode`). "Off" on the remote means standby. |
| Screensaver | 3 minutes after the last real input (`option.screenSaverTimer` 3). `screenSaverAd` on. |
| Power On Screen | `todays` (the TV's own). Allowed values: `todays`, `liveTv`. |
| Home auto-launch | `general.homeAutoLaunch` on |
| Root | **Not rooted.** No root method was ever run. The rooting research is in `docs/native/system-replacement-feasibility.md` and is research only. |

### Inputs and connected devices

| Input | Device | Rule |
|---|---|---|
| HDMI 1 | **PlayStation 5** (owner's, with HDMI-CEC) | **Never switch to HDMI 1 remotely or from automation.** Never press OK on the Inputs row in Foyer, on Arena's game tiles, or on Play. The owner operates the PS5 themselves. |
| HDMI 2, 3 | Not recorded as in use | Ask the owner before testing |
| Live TV (DTV) | Antenna | The current input since Stage V0 (see [03](03-CURRENT-STATE.md)) |

Game Mode, Game Optimizer, HDR, picture and audio settings: Foyer never writes any of them. While the PS5 is in front, Foyer has no process: SAM closes it with `memoryReclaim` when another app launches. This was measured with other apps, but **not yet during a real PS5 session**.

### Developer Mode

| Item | Value |
|---|---|
| Install location of Developer Mode apps | `/media/developer/apps/usr/palm/applications/<appId>` |
| Foyer's data folder on the TV | `<app folder>/data` (`native/src/platform/Host.cpp`; the `FOYER_DATA_DIR` environment variable overrides it). It holds `run.log`, the saved view, the content-pack cache and trial-mode state. `tv.mjs log` and `tv.mjs pull` read from it. |
| Shell | `ares-novacom` (SSH), inside the Developer Mode jail. **No Luna bus calls from the shell** (`luna-send-pub` prints nothing). |
| Session expiry | Developer Mode sessions expire unless extended in LG's Developer Mode app. On expiry the TV removes Developer Mode apps. **Time left is unknown**: read it only in the Developer Mode app, never from the token file. |
| The other TV | The CLI also knows `lg-55um7340pva`, which is a **different TV. Never use it.** |

### Other projects on the same TV

**Never touch, update, remove or launch these.**

- **LingoPlay** (and its Arabic-subtitles companion app)
- **Nova TV** (`com.israa.novatv`)

## 2. Windows development machine

| Tool | Version (at handover) | Location / note |
|---|---|---|
| Windows | 11 Pro N (build 26300) | — |
| Node.js | 24.15.0 | On `PATH` |
| npm | 11.12.1 | — |
| Python | 3.14.4 | Run with `python -E -P` for project tools. The artwork tests run as a file (see [08](08-BUILD-AND-DEPLOYMENT.md)). |
| Git | 2.53.0.windows.3 | Repository config: `core.autocrlf=false`, `core.symlinks=false`; `.gitattributes` forces LF |
| GitHub CLI | `gh` 2.105.0 | Signed in as the owner; used for PR and CI status |
| webOS CLI | `@webos-tools/cli` 3.2.6, installed globally with npm | `%APPDATA%\npm\ares*.cmd`. `tools/ares.mjs` finds it. |
| TV device entry | `lg-nano80-phase1` | Stored by the CLI under `%APPDATA%\.webos\tv\` (device list). The SSH private key is in `%USERPROFILE%\.ssh\` (`lg-nano80-phase1_webos`). Never print or commit it. |
| Shells | PowerShell 5.1 and Git Bash | Scripts are POSIX-friendly Node; any shell works |

### Native toolchain (`D:\TV\Foyer\.cache\native-toolchain`, Git-ignored, about 930 MB)

| Folder | Contents | Source |
|---|---|---|
| `zig/` | Zig 0.17.1 for Windows (its Clang cross-compiler, with libc headers for glibc 2.27) | Pinned download, SHA-256 checked (`native/toolchain.json`) |
| `qt-mingw/` | Qt 5.12.12 Windows host tools: `moc.exe`, `qmllint.exe`, `qmlscene.exe` (`5.12.12/mingw73_32/bin`) | Pinned download from download.qt.io |
| `qt-linux/` | Qt 5.12.12 headers (`5.12.12/gcc_64/include`, used by every build, Windows included) and the Linux host tools (used by CI) | Pinned download |
| `gles/` | Khronos `GLES2/gl2.h`, `gl2platform.h`, `KHR/khrplatform.h` | Pinned download |
| `tvlib/` | **LG's own Qt libraries copied from the TV**: `libQt5Core/Gui/Qml/Quick.so.5.12.12`. Pulled with `ares-novacom` (base64, md5-verified). | The TV. **Proprietary to LG: never commit or publish.** |
| `dl/` | The downloaded archives (cache for `build.mjs fetch`) | — |

- Luna (`libluna-service2`) and GLib are **not** linked. Copying them from the TV gave corrupt transfers, so Foyer loads them with `dlopen` at runtime (`native/src/platform/LunaBus.cpp`). Nothing of them is needed at build time.
- `node native/tools/build.mjs fetch` rebuilds every folder except `tvlib/` from the pinned manifest.
- `tvlib/` can only come from the TV (or the existing copy). Without it, builds use the stand-in libraries (`--libs stubs`), which compile, link and lint the code. At handover the stub-linked `bin/foyer` was byte-identical to the `tvlib/`-linked one. The project's policy is still to install only builds linked against `tvlib/`, because only those check the symbol versions against LG's real libraries.

## 3. What lives outside `D:\TV\Foyer`

| Item | Where | Needed for |
|---|---|---|
| webOS CLI | `%APPDATA%\npm` (global npm package) | Install, launch, shell, logs on the TV |
| Device list | `%APPDATA%\.webos\tv\` | Naming the TV `lg-nano80-phase1` |
| SSH key for the TV | `%USERPROFILE%\.ssh\lg-nano80-phase1_webos` | The CLI's connection to the TV |
| Node, Python, Git, gh | System installs | Everything |
| GitHub sign-in | `gh` credential store | PR and CI checks; pushing |
| Zig's shared compiler cache | `%LOCALAPPDATA%\zig` (made by Zig itself) | Speed only; rebuilt automatically if deleted |
| Claude's project memory | Claude's own profile folder (not needed: its content is in these documents) | — |

Everything else, including the toolchain, private packs, artwork library, keys file, evidence and dev scripts, is inside `D:\TV\Foyer` in Git-ignored folders ([14](14-EVIDENCE-INDEX.md)).

## 4. Known environment limitations

- **The developer shell cannot call the Luna bus.** Every system call, and every recovery action that changes a setting, must run inside Foyer's own process. For example, `tv.mjs home off` launches Foyer with parameters.
- **Screen capture** works only while Foyer is in front (`capture/executeOneShot` from Foyer).
- **Large shell output** over about 100 KB is cut by `ares-novacom`. Pull files in chunks and compare checksums.
- **Synthetic keys** do not reset the screensaver timer. Keys injected on the remote's own input device do, and they count as real input.
- **The TV cannot be woken remotely** from standby (no Wake-on-LAN path was established), so standby tests need the owner.
- **Automatic firmware updates** are happening (update history). An update can change any finding in [05](05-SYSTEM-INTEGRATION-FINDINGS.md) and may remove options. After an update, re-run the read-only probes before trusting earlier results.
- **The TV is shared with daily use.** The owner may be watching or playing. Check what is in front (read-only) before any test, and never interrupt a PS5 session.
