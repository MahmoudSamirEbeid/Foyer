# 10. Known issues

Every known defect, limitation and gap at handover, with its status. IDs are stable; refer to them in commits and in the roadmap ([11](11-REMAINING-ROADMAP.md)).

Severity:

- **High**: can leave the TV in a wrong state, or blocks the owner's objective.
- **Medium**: wrong or missing behaviour with a workaround.
- **Low**: cosmetic, documentation or tooling.

## A. System integration and safety

| ID | Severity | Issue | Status | Evidence |
|---|---|---|---|---|
| K1 | **High** | **Non-durable Home-record restore.** Writing `general.defaultApps` back without the `home` key reads back as restored, but the stored `home` value comes back at the next restart. The Stage 5 and Stage 6 "restores" were therefore not real: the stored value kept naming Foyer from Stage 6 on. It took effect at the first V0 restart (16:36), so between 16:36 and 16:54 the Home key would have opened Foyer; only test presses were made in that time. | **Fixed in code** (`6ba8225`: `HomeSetting::restoreRecord()` and `LauncherTest` write `"home": null`; a read-back without `home` no longer counts as restored). **The TV's record is already corrected** (`"home": null`, verified across a restart). T1 verified Stage 5 on the TV. Trial verification also needed an exact comparison, now fixed in source only. | `docs/native/system-replacement-feasibility.md`, Stage V0; `private/tv-evidence/v0/` |
| K2 | **High** | **The installed 0.5.1 still has the K1 bug.** Its `home off`, `restore5` and `tv.mjs remove` paths would leave the stored value naming Foyer. The private scripts `private/dev-scripts/coldstart.mjs` and `stage5-lifecycle.mjs` also write the Home record: do not run them before T1, and never without a restore-at-once plan. | Open until T1 installs a build from `6ba8225` or later. Until then, do not use `home on`/`off` on the TV. | — |
| K3 | **High** (objective) | **SAM's idle app is LG Home.** When an app exits with nothing above it, SAM launches LG Home by ID. It then stays resident (keep-alive) until the next restart. Cannot be changed without root (system profile `idleApp`). | Blocked: needs V1 (root), which is not approved | [05](05-SYSTEM-INTEGRATION-FINDINGS.md) §3 |
| K4 | **High** (objective) | **bootd opens LG Home at a remote or power-key power-on** (`firstAppId: "com.webos.app.home"`), and at Quick Start+ wake (untested). | Blocked: needs root; untested with preload off | [05](05-SYSTEM-INTEGRATION-FINDINGS.md) §2 |
| K5 | **High** (objective) | **Foyer depends on Developer Mode.** On session expiry the TV removes Foyer. If the Home record still names Foyer then, the Home key does nothing until the record is cleared. There is no automatic recovery without the rejected lease. | Open. No supported route out of Developer Mode for a native launcher (the Store accepts web apps only). | [05](05-SYSTEM-INTEGRATION-FINDINGS.md) §8, [13](13-SAFETY-AND-RECOVERY.md) |
| K6 | Medium | **Home over LG Home does nothing** when the record names Foyer, because LG Home keeps the key while it is in front. | By design of the TV; only changes if Foyer becomes the compositor's home app (root) | `home-replacement.md`, Stage 5 |
| K7 | Medium | **Content Store verified only at process level** with LG Home absent | Open: needs the owner at the TV (task T2) | [05](05-SYSTEM-INTEGRATION-FINDINGS.md) §8 |
| K8 | Medium | **Untested:** power cut, standby/wake, remote power-on, PS5/HDMI/Game Mode/HDR with LG Home absent | Open: needs the owner (task T2) | Stage V0 |
| K9 | Medium | **The trial-mode crash guard** (three starts without a first frame turn trial mode off) has never been triggered on the TV | Open; low priority, because trial mode is not part of the permanent architecture | `home-replacement.md`, Stage 6 |
| K10 | Low | **Superseded proof-of-concept apps** (5) are still installed in Developer Mode | Removal needs the owner's approval (task T9) | [03](03-CURRENT-STATE.md) |
| K11 | Low | **The last input is Live TV, not HDMI 1** (changed for the V0 restarts) | The owner switches back; never automated | [03](03-CURRENT-STATE.md) |
| K12 | Medium | **`tv.mjs home off` and `remove` can report a false failure** (Inferred from `HomeSetting::turnOff` and `tv.mjs`). If trial mode never saved an original and the record does not name Foyer, Foyer logs no matching line. `tv.mjs` then reports no answer within 30 s, and `remove` refuses to remove the app. | Open; fix with T3 |
| K13 | Medium | **A stale saved record can be written back** (Inferred from `HomeSetting::save/load/turnOff`). `data/home-setting.json` keeps `original` after turning off. A later `home off`, `restore5` or `remove` writes that saved `defaultApps` back, even when the record no longer names Foyer, and may overwrite newer values. The installed 0.5.1 may hold such a file from Stage 6; its contents are unknown. | T1 confirmed a saved original. Inactive snapshots are now ignored. Verified no-journal recovery with trial off. |
| K14 | **High** (for a release build) | **Trial mode turns on from launch parameters in any build** (`HomeSetting::request`, the relaunch handler in `main.cpp`). `{"foyerHome":"on"}` works in a non-dev build, and there the lease is always stored: a persistent scheduler entry, which the owner rejected. | Source: activation and renewal gated to development builds. No trial activation tested. |
| K15 | Medium | **The Stage 5 `preload` test restores without `permanent`** (`LauncherTest.cpp`), so it cannot undo a permanent preload change across a restart. The code comment calls the policy volatile, which V0 disproved. | Open: add `permanent: true` to the write and the restore, or retire the path. Until then use the `luna:` step ([13](13-SAFETY-AND-RECOVERY.md)). |
| K16 | Low | **The development package's `luna:` step can make any Luna call the app is allowed,** from launch parameters (`Shell.qml`, `Probe.cpp`) | By design for development; never ship `--dev` builds as the product |

## B. Performance (budgets from `docs/native/validation.md`)

| ID | Severity | Issue | Measured | Status |
|---|---|---|---|---|
| P1 | **High** | **Cold start misses the 1.3 s budget.** It matters most now that every Home press cold-starts Foyer: there is no preload for third-party apps. | First frame: 0.4.0 median 1.71 s; 0.5.1 median 1.82 s over 20 starts ([07](07-PERFORMANCE-BASELINE.md)). From a Home press: 1.78–2.66 s to Foyer in front, against 0.31–0.42 s for the preloaded LG Home. Before `main` (TV launch, jail, Qt loading): 0.27–1.05 s depending on load. Foyer's own share: 1.14 s median after the Stage 6 changes. | Open (task T5). Untried ideas: fewer QML types at start, lazy Homes per theme, a smaller first-frame scene. Redirecting the shader store was tried and reverted. |
| P2 | Medium | **Premiere frame spikes on a row's first visit** (worst 143 ms; 0–3 frames over 33 ms per segment) | `validation.md` Frame rate row | Open (task T6) |
| P3 | Medium | **Theme switch peak 62.5 MB**, over the 60 MB budget, when switching from Premiere to Arena | `validation.md` Memory row | Open (task T6) |
| P4 | Low | **Occasional 113–186 ms frames:** in Ambient Mode at a picture change (the GPU upload), and in long sessions (likely swap-in) | `validation.md` | Accepted for Ambient Mode; watch for long sessions |
| P5 | Low | **Shaders compile on every start:** the TV's `QSG_PROGRAM_BINARY_STORE` points at a folder that does not exist | Stage 6 | Accepted; redirecting it stored nothing |

## C. Validation gaps (not measured)

Taken from `docs/native/validation.md`. Each needs the owner or a long attended run.

- Cold start timed from the app list with a camera.
- Lifecycle: Back and Home from a launched app.
- Theme and language restore after a cold start.
- Real remote presses and long presses (Stage 1); Magic Remote pointer, click, wheel and scroll.
- Standby and wake; cold boot after a power cut.
- HDMI 2/3 round trip; a 30-minute PS5 session with `tv-mem.mjs` before and after.
- A two-hour session; Ambient Mode held for hours, and its 2-hour limit.
- Input latency measured with a camera (only the in-app figure exists: 8–25 ms median).

## D. Product gaps (functionality)

See [16](16-VISUAL-DESIGN-AND-THEMES.md) and `docs/feature-matrix.md` for the full matrix. The main ones:

- The native build has the four Homes, Ambient Mode and the app list. It has **no settings screen yet**: theme, language and digits come from the stored `state.json`, or a `{"theme": ...}` launch parameter. Rooms such as Watch, Play and Today, the full Control Center and some settings overlays exist in the web build, but not yet natively.
- **Motion off is only partly honoured natively:** only `Shell.qml` (drift) and `components/Card.qml` (Premiere cards) read it. The focus animations of Arena, Mirage and Diwan, the crossfades and the Ambient clock moves ignore it, and reduced motion is not detected.
- **Prayer times have no city setting natively:** one fixed city (`native/qml/components/HomeData.qml`). The web build has 13 cities and 5 methods.
- **The backdrop photo appears about 0.8 s after the first frame** on a cold start (part of P1).
- **No public screenshot of the native build.** Make them with the demo pack (`native/tools/preview.mjs`, or a TV build with `--pack demo`), never with the private pack.
- **Theme tokens that a build ignores:**
  - `ambient.idleMinutes`: the web build uses a fixed 120 s;
  - the Ambient photo interval: 90 s on the web, 60 s natively;
  - Diwan's `kenBurns: false`: the web build still drifts;
  - `motion.durationMs`: unused in both builds;
  - `focusScale`: unused on the web.
- **The Courtyard example theme uses the `grid` preset,** which neither build draws, although the theme validates.
- Other apps' icons cannot be read: the sandbox denies it. Foyer shows the content pack's icon or a lettered tile.
- The web build remains installed as the owner's fallback. Retiring it is the owner's decision.

## E. Documentation and tooling

| ID | Issue | Status |
|---|---|---|
| D1 | `docs/development.md` gives `python -m unittest discover` for the artwork tests. On Python 3.14 it fails ("Start directory is not importable") because `tools/artwork/tests/` has no `__init__.py`. Running `python tools/artwork/tests/test_artwork.py` works (25 tests). | Open: add `__init__.py` or change the documented command (task T10) |
| D2 | `docs/native/validation.md` (Stage 5 and trial-mode rows) and the Stage 5 summary in `home-replacement.md` called the Home record restore exact. K1 shows it was not durable. | Corrected in the handover commit |
| D3 | `private/archive/foyer-native/build.sh` (an archived prototype script) still names the old session folder | Superseded; not used |
| D4 | Some research documents predate Stage V0 and say `setPreloadPolicy` is volatile. With `permanent: true`, it is not. | The V0 section and `launcher-architecture.md` carry the correction; read V0 as authoritative |
| D5 | `docs/native/architecture.md` cited a script `native/tools/pull-tv-libs.sh` that does not exist, and described a C++ Umm al-Qura table where the code uses the TV's ICU (`Clock.cpp`). `launcher-architecture.md` said root availability was not researched, and called Store distribution possible. `home-replacement.md` had an outdated storage sentence and power-on row. | Corrected in the handover commit |
| D6 | `README.md`, `docs/vision.md` and `docs/roadmap.md` describe the web era: "not a root tool", no native or V-stage roadmap, web-era figures | Open (task T10): update them to point at `docs/native/` and `docs/handover/`, without promising root |
| D7 | `CHANGELOG.md` has no native versions (0.4.0–0.5.1), and the repository has no tags | Open (task T10) |
| D8 | `private/tv-evidence/stage7/` holds the read-only readings for the architecture and feasibility studies (14 Dec, 15:02–16:08). There was no "Stage 7"; the folder name is historical. | Documented in [14](14-EVIDENCE-INDEX.md) and [01](01-PROJECT-HISTORY.md) |
| D9 | `private/tv-evidence/STATUS.md` (13 Dec) is outdated on root research, unloading LG Home and Developer Mode independence | Superseded by `docs/native/` and this handover; kept as history |
| D10 | Figures in the older docs that the raw evidence does not support. The observer ran 15 minutes, not 12, and its memory is 1.9–2.6 MB in the raw logs: both corrected. Others are not corrected: the web engine is 92.0 MB from the top-20 list against 94.5 MB for the full group; "23.6 MB private" is RssAnon; "24–32 MB in every set-up" has a 16.5 MB run; the Stage 6 "before" median of 1.26 s cannot be reproduced (about 1.28 s); "after hours of running" is a single reading. Units are mixed: tv-mem reports MiB, other readings kB/1000. | [07](07-PERFORMANCE-BASELINE.md) §15 lists each with its raw source. Treat 07 as authoritative for numbers. |
| D11 | The public web frame rate of 35–46 fps (README, CHANGELOG, feature matrix) comes from a 4-press run. A 7+7-press run of the same build gave 15.4–25.5 fps. | Open (task T10): quote both, or the lower one, with the method |
| D12 | **Raw evidence is lost for many `validation.md` figures:** `run.log` on the TV is overwritten at each start, and several runs were not pulled first. These figures are documented but cannot be re-checked ([07](07-PERFORMANCE-BASELINE.md), [06](06-EXPERIMENT-REGISTER.md)). | Process rule from now on: pull `run.log` (`tv.mjs pull run.log <file>`) right after each test, into `private/tv-evidence/<stage>/` |
| D13 | `private/archive/foyer-native/README.md` uses paths from before the archive move | Archive only; harmless |
| D14 | `docs/theme-engine.md` lists Markazi Text and Newsreader as bundled fonts, and `LICENSES/` has entries for both, but `fonts/` does not ship them (the font tools list six families). A theme naming them validates, then falls back. | Open: ship them or remove them from the docs and the validator's list |
| D15 | **The private pack's location conflicts with the web tools.** `tools/serve.py --private` and `tools/package-webos.mjs --pack` refuse a pack inside the repository (a deliberate safeguard), and `docs/artwork.md` and `tools/artwork/README.md` disagree about it. The permanent workspace keeps the packs in `private/foyer-private-v2/`, which is inside the repository but Git-ignored. The native build (`build.mjs --pack`) is not affected. `private/tv-evidence/redeploy.sh` assumes the old sibling-folder layout and no longer works. | Workaround: for the web build with the private pack, copy the pack to a folder outside the repository and pass that. **Do not weaken the check.** Fix the two docs (task T10). |
| D16 | Native Arabic on the TV has no raw evidence: no Arabic screenshot of native 0.4.0 or later, and how Arabic was set on the TV is not recorded | Re-check on the TV with `state.json` set to Arabic, and keep a screenshot privately |
| D17 | `docs/native/architecture.md` (the 13 Dec study) also has these errors: it names a `ThemeEngine` class (the class is `Theme`) and `themes/<preset>/Home.qml` (the file is `qml/themes/<Preset>Home.qml`); it lists Shell overlays that do not exist; it gives a "~0.2 MB executable" (the executable is about 861 KB); it says "no helper process"; it lists `Apps.running` and `Inputs.switchTo`, which do not exist; it lists bundled JS modules that native does not bundle; and it says "native 0.4.0". | Open: mark the document as the original study, and point to [04](04-NATIVE-ARCHITECTURE.md) for the current code (task T10) |
| D18 | `native/src/platform/Host.cpp` says whether `data/` survives an update "is checked on the TV" in `validation.md`. It is not; this is untested. | Open |
| D19 | Tooling gaps: `build.mjs` has no `--help` and ignores unknown options; a typo runs a full build and replaces the stage. `tv.mjs install` ignores `--test-id` IPKs. `tv.mjs`'s usage line omits `home` and `remove`. | Open, low |
| D20 | CI runs on pull requests and on `main` only, not on pushes to other branches (`.github/workflows/ci.yml`). PR #1 covers `native/foundation` today. | Note |
| D21 | The artwork download cache (`.cache/artwork-raw/`) is absent, so rebuilding the pack downloads everything again, using the network and the keys. TMDB's caching terms mean the v2 pack, built 13 Dec 2026, needs a rebuild by about June 2027 (`tools/artwork/README.md`). | Note for the owner |
| D22 | There are no automated native tests beyond the helper's host filter test and `qmllint`; behaviour is checked on the TV by hand and by the dev steps | Open (improvement) |
