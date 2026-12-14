# 06. Experiment register

Every significant experiment of the project, from the web build to Stage V0. Each experiment has an ID, and failed,
refused and never-run experiments are included. The performance figures are collected by topic in
[07-PERFORMANCE-BASELINE.md](07-PERFORMANCE-BASELINE.md). The system findings they lead to are in
[05-SYSTEM-INTEGRATION-FINDINGS.md](05-SYSTEM-INTEGRATION-FINDINGS.md), and the evidence files are indexed in
[14-EVIDENCE-INDEX.md](14-EVIDENCE-INDEX.md).

## Conventions

- **TV** means the reference TV:
  - LG 55NANO80T6A, webOS 25 (SDK 10.3.2), firmware 33.31.75;
  - 1.25 GB RAM, 4× Cortex-A55;
  - Developer Mode, not rooted.

  Every TV experiment ran on this one set.
- **Dates and times.** All dates are 2026. Times are TV local time (UTC+2) unless marked UTC.
- **Labels.**
  - **Verified:** measured or read on the TV, with raw evidence kept.
  - **Verified (doc only):** measured on the TV, but only the repository document or a commit message records it; no
    raw log was kept in `private/`.
  - **Untested:** not tried on the TV. **Inferred:** our reading of the evidence or sources, not observed. **Source**/**Community:** public source code or documentation, or community reports.
- **Current build.**
  - On the TV: native `io.github.mahmoudsamirebeid.foyernative` **0.5.1**, a development package built before commit
    6ba8225, so it lacks the restore fix.
  - In the repository: `native/foundation` at **6ba8225** (0.5.1 plus the restore fix).
  - The web build `io.github.mahmoudsamirebeid.foyer` 0.3.0 stays installed as the fallback.
- **Applies now** says whether the result still describes the current build:
  - **Yes:** it still holds.
  - **Partly:** some of it still holds.
  - **No:** superseded.
  - **Historical:** it describes a proof of concept or a past build, and is kept for the record.
- **Paths.**
  - `private/...` paths are local, Git-ignored evidence. They are not in the public repository.
  - Links such as `../native/home-replacement.md` point to the public documents.
  - `stage5/` is short for `private/tv-evidence/stage5/`. The same applies to `stage6/`, `stage7/`, `v0/`, `baseline/`,
    `native-bench/`, `native-v04/` and `native-v05/`.

### Correction that applies to every Home-record test

The Stage 5 and Stage 6 restores of the Home record (`general.defaultApps.home`) only **read** as restored:

- Foyer wrote the original record back without a `"home"` key.
- The settings service then reported the original, but the stored value kept Foyer.
- The value came back at the first restart, Stage V0 restart 1 at 16:36 on 14 Dec.

The fix is to write `"home": null`. V0 did this by hand at 16:54 and verified it across restart 3. Foyer's own restore
code got the same fix in commit 6ba8225, but it **has not run on the TV**, and the installed 0.5.1 does not contain it.
See `../native/system-replacement-feasibility.md`, "A restore defect, found and fixed".

## Index

| ID | Date | Experiment | Outcome | Applies now |
|---|---|---|---|---|
| W-00 | 12–13 Dec | Desktop prototype checks and theoretical cost estimates | Desktop only; estimates labelled theoretical | Historical |
| W-01 | 13 Dec | First install and timing of the interim web build | Cold start 3.24 s to first content, 367 ms stalls | No |
| W-02 | 13 Dec | Platform calls from the web app (PalmServiceBridge) | Launch, volume, inputs allowed; app list, foreground app, power, settings denied | Yes (web build) |
| W-03 | 13 Dec | Web frame-rate fixes and two diagnostic experiments | 35–46 fps moving (later measured 15–26 fps, see P-01) | Partly |
| W-04 | 13 Dec | Web 0.3.0 cold start and memory | 2.76 s first content cold, 2.05 s on return; 38 → 69 MB | Yes (web build) |
| W-05 | 13 Dec | Opening YouTube from the web app | The TV closed Foyer; every return is a cold start | Yes |
| W-06 | 13 Dec | Real volume and five-Back recovery | Works on the TV | Yes (web build) |
| W-07 | 13 Dec | Read-only system probe from the Developer Mode shell | LG Home native Flutter, preloaded; web Foyer about 2× LG Home's memory | Partly |
| W-08 | 13 Dec | Idle drift CPU fix (be8e5bd) | Idle web engine 91.5% → 0.1% of a core | Yes (web build) |
| P-01 | 13 Dec | QML proof of concept against web 0.3.0, head to head | 60 fps against 15–26 fps | Historical |
| P-02 | 13 Dec | LG's QML Luna plugin in a Developer Mode app | **Failed:** token 0, no call sent | Yes (finding) |
| P-03 | 13 Dec | `luna-send-pub` from a native-type app | Same set as the web app; `registerApp` refused (-1031) | Yes (finding) |
| P-04 | 13 Dec | QML screen plus node bridge | Works; 64–89 ms a call; no lifecycle registration | Historical |
| P-05 | 13 Dec | Declared permissions in appinfo | **No effect** | Yes (finding) |
| P-06 | 13 Dec | Compiled one-process app on the Luna bus | Lifecycle, app list, foreground app, power, settings all allowed | Yes |
| P-07 | 13 Dec | Launch timing, three variants | Compiled 1.08 s, helper 1.22 s, web 3.95 s to a finished screen | Historical |
| P-08 | 13 Dec | 60 s scrolling soak, three variants | Compiled 60 fps, 0 frames over 33 ms; web 69 | Historical |
| P-09 | 13 Dec | Memory of the three variants | Compiled 40.0–40.7 MB RSS, 36.3 MB PSS | Historical |
| P-10 | 13 Dec | Lifecycle under SAM | `memoryReclaim` 160–440 ms after hand-off; state saved in 3–17 ms | Yes |
| P-11 | 13 Dec | Empty-screen floor and start-up breakdown | About 0.9 s floor for any native app here | Yes (finding) |
| P-12 | 13 Dec | Theme port in the compiled PoC | All four themes load; switches 12–43 ms; WOFF2 unsupported | Partly |
| N-01 | 14 Dec | First native 0.4.0 runs; baked scrim | Frames over 33 ms: 31–45 → 0–3 per 6.6 s run | Yes |
| N-02 | 14 Dec | Native 0.4.0 memory snapshots | 41.9 MB fresh, 49.1 MB idle, no process in background | Partly |
| N-03 | 14 Dec | Median-of-3 comparison: LG Home, web, native | Native costs about 19 MB of free memory, web about 27 MB | Partly |
| N-04 | 13–14 Dec | Cold launch, five runs, 0.4.0 and 0.5.0 | **Fails** the 1.3 s budget: median 1.71 s (0.4.0) | Yes (still fails) |
| N-05 | 14 Dec | Frame rate per theme | Arena, Mirage, Diwan pass; Premiere up to 143 ms | Partly |
| N-06 | 14 Dec | Memory per theme | **Peak 62.5 MB**, over the 60 MB budget | Partly |
| N-07 | 14 Dec | Input latency, in-app counter | Median 8–25 ms key to frame | Partly |
| N-08 | 14 Dec | Long session, 2.8 min | No growth; spikes to 186 ms | Partly |
| N-09 | 13–14 Dec | Lifecycle and state restoration in the real app | Row and item restored; theme and language not measured | Yes |
| S0-01 | 13–14 Dec | Stage 0 read-only probe | Settings, profiles, input devices readable; preload policy refused under 0.4.0 | Partly |
| S0-02 | 14 Dec | SAM closes a backgrounded Foyer | `memoryReclaim` at every other app launch | Yes |
| S0-03 | 14 Dec | LG's screensaver over Foyer | 3 min after the last real press; Foyer 13.5 MB + 27.8 MB swapped | Yes |
| S1-01 | 14 Dec | Home key inside Foyer | Passes (injected); three presses open LG Home | Yes |
| S2-01 | 14 Dec | Ambient Mode, first run | **Failed:** Foyer not seen as active | No (fixed) |
| S2-02 | 14 Dec | Ambient Mode, second run and cost | Passes; 60 fps drifting at 11.2%; 0.45% still | Yes |
| S2-03 | 14 Dec | Ambient held during the Stage 6 session | 9 requests over 24 min, all held | Yes |
| S3-01 | 14 Dec | Helper as a separate program | **Refused the bus** (-1027) | Yes (finding) |
| S3-02 | 14 Dec | Observer inside Foyer's executable | Works; 7 of 7 presses seen; outlives Foyer | Historical (not active) |
| S3-03 | 14 Dec | Observer cost | 2.4–2.6 MB, 5 ms CPU a minute | Historical |
| S3-04 | 14 Dec | "An app left" rule | **First rule wrong**; corrected and re-run | Yes (in tests) |
| S3-05 | — | Relay mode | **Never run**; cancelled by the owner | — |
| S4-01 | — | Stage 4, power-on to Foyer | **Never run** | — |
| S5-00 | 14 Dec | Stage 5 reads before the tests | Records read; preload policy now answered | Yes |
| S5-1a | 14 Dec | `setDefaultApp` for Home | **Refused** | Yes |
| S5-1b | 14 Dec | Home record written through the settings service | Accepted; restore **not durable** | Yes (fix in 6ba8225) |
| S5-1c | 14 Dec | Home record without `appCategory: ["home"]` | **Home did nothing** | Yes |
| S5-1d | 14 Dec | What the Home key does with the record on Foyer | Foyer started from another app in 2.11–2.40 s | Yes |
| S5-02 | 14 Dec | `lastAppHandlerPolicy` | Accepted and restored; behaviour not tested | Yes |
| S5-03 | 14 Dec | `disableHome` (volatile) | Accepted; Home dead for 15 s; restored | Yes |
| S5-04 | 14 Dec | Restore paths (time limit, start, no journal) | All "verified"; all left `"home"` stored | No (fixed in 6ba8225) |
| S5-05 | 14 Dec | CPU and memory after a Home press | Foyer 307 ticks vs LG Home 133; settled 0 ticks | Yes |
| S6-01 | 14 Dec | Return to Foyer after an app exits, by configuration | **Not possible**; profile setters unknown | Yes |
| S6-02 | 14 Dec | Home while LG Home is in front | **Not possible**; key filter reading | Yes |
| S6-03 | 14 Dec | Home record naming a missing app | **Home does nothing** | Yes |
| S6-04 | 14 Dec | Preload off, volatile | Accepted; no effect while LG Home loaded | Yes |
| S6-05 | 14 Dec | `closeByAppId` on LG Home | **No effect**: same process kept running | Yes |
| S6-06 | 14 Dec | Foyer at power-on by configuration | **Not possible**: only two values | Yes |
| S6-07 | 14 Dec | One-shot scheduled entries | Accepted; open Foyer, restore the record | Yes |
| S6-08 | 14 Dec | Scheduled entry from a removed app | Still ran | Yes |
| S6-09 | 14 Dec | Cold start from the Home key | 1.78–2.66 s to Foyer in front | Yes |
| S6-10 | 14 Dec | Cold-start optimisation | Own share 1.26 → 1.14 s (median of 4) | Yes |
| S6-11 | 14 Dec | Shader cache redirect | **Stored nothing**; reverted | Yes |
| S6-12 | 14 Dec | Trial mode with a lease | Works with an unstored lease; off not durable | Partly |
| S6-13 | — | Trial-mode crash guard | **Never triggered** on the TV | — |
| R-01 | 14 Dec | Launcher architecture study, read-only | Profiles, boot status, records, introspection | Yes |
| R-02 | 14 Dec | Replacement feasibility study, read-only | Mounts, preload manager, LG Home cost, CRIU | Yes |
| R-03 | 14 Dec | Root method research | Desk research only; nothing downloaded or run | Yes |
| V0-01 | 14 Dec | V0 baseline | LG Home 22.4 MB + 34.7 MB swap after about 17 h | Yes |
| V0-02 | 14 Dec | Permanent preload off, LG Home loaded | Accepted; LG Home kept running | Yes |
| V0-03 | 14 Dec | CEC and update reads | CEC keys "no matched result"; update idle | Yes |
| V0-04 | 14 Dec | Last input moved to Live TV | Done on purpose; **stays** | Yes |
| V0-05 | 14 Dec | Restart without a reason | **Refused** | Yes |
| V0-06 | 14 Dec | Restart 1, preload on | LG Home by the preload manager at 82 s; Home record defect found | Yes |
| V0-07 | 14 Dec | Restart 2, preload off | LG Home absent; policy kept | Yes |
| V0-08 | 14 Dec | Home key with LG Home absent | Foyer opened (`homeKey`) | Yes |
| V0-09 | 14 Dec | LG Content Store, process level | New web process; LG Home not started | Partly |
| V0-10 | 14 Dec | Remote screen capture with the Store in front | **Impossible**: Foyer is closed | Yes |
| V0-11 | 14 Dec | SAM's idle app | LG Home launched at 727 s despite preload off | Yes |
| V0-12 | 14 Dec | Restore and restart 3 | `"home": null` and preload on, verified | Yes (TV state now) |
| V0-13 | 14 Dec | Final state and leases | No Foyer scheduled entries | Yes |
| V0-14 | 14 Dec | Foyer cold starts during V0 | 1.34 s and 2.26 s to first frame | Yes |
| V0-15 | — | Deferred V0 items | Power loss, standby, remote power-on, Store UI, PS5 | — |

---

## Web phase

### W-00. Desktop prototype checks and theoretical cost estimates

- **Objective.** Build the web launcher and its theme engine, and check layouts, focus reachability and theme data
  before any TV was available.
- **Date, build, environment.** 12–13 Dec. Web prototype up to 0.3.0. Desktop Chrome and Node only.
- **Procedure.**
  - Unit and browser tests (`tests/unit`, `tests/e2e`).
  - Theme validation with JSON Schema plus semantic checks: reachability, contrast and budget.
  - A theme cost meter inside Theme Studio.
- **Expected and actual.** Layout and data checks pass on the desktop. The cost meter gives estimates only.
- **Measurements.** None on the TV. The research notes estimated about 270 MB free memory and an 80–100 MB image budget.
  These are theoretical.
- **Errors and limitations.** Desktop Chrome is not the TV's Chromium 120 on a PowerVR GPU. The owner asked that
  theoretical estimates and desktop tests never be presented as TV performance.
- **Conclusion.** The tests are kept as CI gates. Every desktop figure was superseded by TV measurements.
- **Evidence.**
  - `../feasibility.md` (theoretical budgets), `tests/`, `.github/workflows/`.
  - `private/handover/session-summaries.md`.
- **Restored.** Not applicable.
- **Applies now.** Historical. The tests still run in CI.

### W-01. First install and timing of the interim web build

- **Objective.** First measurement of the web launcher on the TV.
- **Date, build, environment.** 13 Dec, before 17:30. Interim 0.3.0: Premiere, baked glass, full motion, private
  content pack v1. TV, Chromium 120 (WebAppMgr).
- **Procedure.**
  - Install with `ares-install`, then launch from the CLI.
  - Navigation Timing and `performance.memory` through `tools/tv.mjs` (DevTools inspector).
  - `ares-device -r -id` for process memory.
  - Frame times by `requestAnimationFrame` sampling, and a DevTools timeline trace.
- **Expected.** Smooth focus moves and a start of about 2 s.
- **Actual and measurements.**
  - IPK 32.7 MB, installed in 19 s.
  - Cold start: first paint 2.32 s, DOMContentLoaded 2.40 s, first contentful paint 3.24 s, load 3.38 s.
  - Process memory 30,416 KB (5.7%); JS heap 9.5 MB.
  - Idle 60.3 fps (p95 16.7 ms).
  - Four moves right: median 16.7 ms, p95 83 ms, **max 367 ms**, 6 frames over 50 ms. Row change: p95 83 ms, max
    217 ms.
- **Errors and limitations.**
  - The trace showed main-thread script: timer callbacks up to 211 ms, 368 forced style or layout passes in 2.6 s, and
    HTML parsing up to 89 ms a move.
  - The memory figure (`ares-device -r -id`) is not comparable with the later `/proc` RSS figures (see 07).
- **Conclusion.** A visible stall on every key. This led to W-03.
- **Evidence.** `private/tv-evidence/MEASUREMENTS.md`, "13 Dec 2026, interim build"; `private/tv-evidence/01-first-launch-home.png`.
- **Restored.** Not applicable.
- **Applies now.** No (superseded by 0.3.0).

### W-02. Platform calls from the web app (PalmServiceBridge)

- **Objective.** Find what a Developer Mode web app may call on the Luna bus.
- **Date, build, environment.** 13 Dec. Web 0.3.0 interim build. TV.
- **Procedure.** Calls from the page through PalmServiceBridge, plus `file://` reads.
- **Actual.**
  - **Allowed:**
    - `applicationManager/launch` and `getAppLoadStatus` (an installed check without launching);
    - `eim/getAllInputStatus` and `getCurrentInput`;
    - `audio/getVolume`;
    - `systemproperty/getSystemInfo` and `systemservice/time/getSystemTime`.
  - **Denied:**
    - `listLaunchPoints`, `listApps`, `getForegroundAppInfo`, `getAppInfo` and `getAppStatus`;
    - `tvpower/power/getPowerState`;
    - `settingsservice/getSystemSettings`.
  - **Blocked:** `file://` reads of system app folders and input icons.
- **Conclusion.** A web Foyer cannot list apps or see the foreground app. It checks known app IDs one by one with
  `getAppLoadStatus`.
- **Evidence.** `MEASUREMENTS.md`, "Platform calls from a Developer Mode web app".
- **Restored.** Read-only.
- **Applies now.** Yes, for web 0.3.0. The native app has wider access (P-06).

### W-03. Web frame-rate fixes and two diagnostic experiments

- **Objective.** Remove the stalls found in W-01.
- **Date, build, environment.** 13 Dec, afternoon. Web 0.3.0, the first stable build (34.5 MB IPK, private pack v2). TV.
- **Procedure.**
  - The fixes:
    - glass positions read in one pass;
    - fewer custom-property writes on the root element;
    - hero and backdrop swapped 260 ms after the remote rests;
    - Ken Burns drift only after 4 s without input;
    - crossfade 0.7 → 0.5 s.
  - Frame timing over four presses with `tools/tv.mjs frames`.
  - Two temporary experiments: every transition disabled, and hero plus backdrop hidden.
- **Expected.** Near 60 fps while moving.
- **Actual and measurements.**
  - One custom-property change on the root: 21–35 ms of style recalculation. A class change: 1.5–5.6 ms.
  - Style recalculation per move: max 46 → 11.5 ms. Forced layouts: 318 → 38–46 ms in total.
  - Worst frame while moving: 367 → 100–150 ms, with outliers up to 630 ms.
  - Frame rate while moving: **35–46 fps** (17–38 before). Idle: 60 fps.
  - Experiments: all transitions off, 58–59 fps and no frame over 50 ms. Hero and backdrop hidden: 51–54 fps.
- **Errors and limitations.**
  - The four-press pattern is short.
  - P-01 later measured the same build at 15.4–25.5 fps with a 14-press pattern (7 right, 7 back, 250 ms apart).
  - The public 35–46 fps figure (`README.md`, `CHANGELOG.md`, `docs/feature-matrix.md`) comes from this run only.
- **Conclusion.** The remaining stalls come from compositing full-screen layers on this GPU, and from system memory
  pressure. This was a main input to the native decision.
- **Evidence.** `MEASUREMENTS.md`, "first stable build"; `../../CHANGELOG.md`.
- **Restored.** The two experiments were temporary and were removed.
- **Applies now.** Partly. Web 0.3.0 is installed as the fallback, but treat 35–46 fps as optimistic (see 07).

### W-04. Web 0.3.0 cold start and memory

- **Objective.** Start-up and memory of the first stable web build.
- **Date, build, environment.** 13 Dec. Web 0.3.0 (34.5 MB IPK). TV.
- **Procedure.** Navigation Timing after install and after a return from YouTube; `ares-device -r -id`.
- **Actual and measurements.**
  - Cold start after install: first paint 1.88 s, first contentful paint 2.76 s, ready 2.76 s, load 3.34 s.
  - After returning from YouTube, with the files cached: first paint 1.46 s, first contentful paint 2.05 s, load 2.29 s.
  - Memory: 38 MB after start, 69 MB after browsing and returning (decoded images).
- **Errors and limitations.** Timing counts from page navigation. WebAppMgr's own launch work before that is not
  included. The memory method differs from `/proc` RSS (see 07).
- **Conclusion.** About 2–2.8 s to first content. This became the "web" comparison point.
- **Evidence.** `MEASUREMENTS.md`; `../../CHANGELOG.md`.
- **Restored.** Not applicable.
- **Applies now.** Yes, for the installed web build. Not re-measured since.

### W-05. Opening YouTube from the web app

- **Objective.** What happens to Foyer when it launches a heavy app.
- **Date, build, environment.** 13 Dec. Web 0.3.0. TV.
- **Procedure.** Launch YouTube from Foyer's tile (`applicationManager/launch`), then list processes after 30 s.
- **Actual.**
  - The launch was accepted.
  - Foyer was **closed by the TV** and was not running 30 s later, so it used no CPU while YouTube was in front.
  - With LG Home in front instead, Foyer stayed resident.
- **Conclusion.** Every return from a heavy app is a cold start, so start-up speed matters more than background
  behaviour. The native app later showed the same closing for every app (S0-02).
- **Evidence.** `MEASUREMENTS.md`; `private/tv-evidence/baseline/README.md`, "Does Foyer stay resident".
- **Restored.** Not applicable.
- **Applies now.** Yes.

### W-06. Real volume and five-Back recovery

- **Objective.** Check the Control Center volume and the five-Back way out on the TV.
- **Date, build, environment.** 13 Dec, about 18:23–18:26. Web 0.3.0 (commit bed4e06; documented in fcf96e5). TV.
- **Procedure.** Change the volume from the Control Center slider. Press Back five times on Arena.
- **Actual.**
  - `getVolume`, `setVolume` and `setMuted` were allowed; the volume went 12 → 13 → 12.
  - Five Back presses switched to Premiere and opened the Control Center.
  - The earlier, simulated volume (it showed 24 while the TV was at 12) was fixed.
- **Evidence.** `MEASUREMENTS.md`, "13 Dec 2026, later"; `private/tv-evidence/03-back5-recovery.png` and
  `04-cc-real-volume.png`.
- **Restored.** The volume was returned to 12.
- **Applies now.** Yes, for the web build. In the native app: see [04-NATIVE-ARCHITECTURE.md](04-NATIVE-ARCHITECTURE.md).

### W-07. Read-only system probe from the Developer Mode shell

- **Objective.** Learn how the TV runs its own launcher and how much memory is free.
- **Date, build, environment.** 13 Dec, about 18:30–19:00. TV, Developer Mode shell (`ares-novacom --run`). The jail
  user can read `/proc` for all processes.
- **Procedure.** Read `/proc`, `/proc/bus/input/devices` and library folders. Nothing written.
- **Actual.**
  - LG Home is native Flutter (`flutter-client -i com.webos.app.home`), started by SAM with reason `preload`. It used
    about 6–32 MB RSS and 16–35 MB swap across readings.
  - LG's screensaver is also native Flutter. YouTube (cobalt) is preloaded at about 83–108 MB.
  - surface-manager (Qt) uses about 28–30 MB.
  - Qt 5.12.12 and `qml-runner` are on the TV.
  - Swap is a 900 MB flash partition, with about 400–445 MB in use at rest.
  - Both remotes are present (`LGE M-RCU` Magic Remote and the IR `LGE RCU`).
  - The web Foyer held about 65–71 MB RSS and about 37 MB swap across three WebAppMgr processes.
- **Conclusion.** A web app cannot beat a native one on memory. This was the main input to the web-versus-native
  question.
- **Evidence.**
  - `MEASUREMENTS.md`, "system-integration probe".
  - `baseline/README.md`.
  - `baseline/00-stock-lg-home.json`. Its time stamp, 17:01 UTC, is 19:01 local.
- **Restored.** Read-only.
- **Applies now.** Partly. The facts hold. The memory figures are single readings (see 07).

### W-08. Idle drift CPU fix (commit be8e5bd)

- **Objective.** Stop the idle launcher from using the CPU.
- **Date, build, environment.** 13 Dec, 18:50–18:58, then rechecked at 20:43–20:46. Web 0.3.0, before and after
  be8e5bd. TV.
- **Procedure.** `tools/tv-mem.mjs` 10 s windows with Foyer idle on Home: drift on, motion off, and the fix.
- **Actual and measurements.**
  - Endless Ken Burns drift: web engine **91.5%** of one core (browser process 72.3% plus renderer 19.2%).
  - After the fix (one drift pass, then rest): **0.1%**.
  - Later finding: each 30 s drift pass after the remote rests still costs about 94% of a core, plus surface-manager
    26%.
- **Errors and limitations.** Single 10 s windows. LG's screensaver (about 16–19%) and pqcontroller (about 11%) run in
  every snapshot.
- **Conclusion.** The largest resource win of the web build.
- **Evidence.** `baseline/01..04*.json`, `06`, `07`; `baseline/README.md`; `private/tv-evidence/STATUS.md`.
- **Restored.** Not applicable (a code change).
- **Applies now.** Yes, for the web build.

---

## Native proofs of concept (13 Dec)

These were small test scenes, not Foyer. Their figures are not the final app's performance.

### P-01. QML proof of concept against web 0.3.0, head to head

- **Objective.** First like-for-like comparison of a native QML scene and the web build.
- **Date, build, environment.** 13 Dec, 20:41–20:46. `com.foyer.qmlpoc` 0.0.2 (pure QML run by the TV's
  `qml-runner`) against the installed web 0.3.0. TV.
- **Procedure.**
  - Workload: a 1080p backdrop, a frosted panel blurred from a 192×108 copy, 10 tiles with a 120 ms focus scale,
    Arabic and English text with an RTL switch, and a crossfade.
  - Pattern: 7 moves right and 7 back, 250 ms apart, three runs.
  - PoC frame times came from `frameSwapped` and were posted once to a temporary local listener in the shell, which
    was stopped afterwards.
  - The web side used `tools/tv.mjs frames`. Memory used `tv-mem.mjs`.
- **Actual and measurements.**

  | Measure | Web 0.3.0 | QML PoC |
  |---|---|---|
  | Frame rate | 15.4 / 16.0 / 25.5 fps | 60.0 / 60.0 / 60.2 fps |
  | p95 frame time | 83–150 ms | 18–19 ms |
  | Worst frame | 233–700 ms | 27–37 ms |
  | Frames over 50 ms | 20–25 | 0 |
  | Web with motion off (temporary) | 47.0 and 38.7 fps; 7–12 stalls, worst 233 ms | — |
  | Start to first pixels | 2.65 s to first content | at most 0.59–0.76 s |
  | Resident memory | Foyer's own share about 44–53 MB | 30.5–40 MB, 0–4 MB swap |
  | Settled idle CPU | 0.1% | 0% |
- **Errors and limitations.**
  - The PoC is a subset (one row, no hero, no theme engine, no data) and cannot launch apps.
  - Its start figures are upper bounds that overstate by up to 1 s: process start was derived from whole-second boot
    time.
  - The web snapshot `06` was taken during a drift pass.
- **Conclusion.** Native is decisively smoother and starts at least 3× sooner. Its memory saving is modest.
- **Evidence.** `baseline/README.md`, "Web vs native, head to head"; `baseline/05..07*.json`; `STATUS.md`.
- **Restored.** The listener was stopped. The PoC is still installed (`com.foyer.qmlpoc` 0.0.5).
- **Applies now.** Historical.

### P-02. LG's QML Luna plugin in a Developer Mode app

- **Objective.** Can a pure QML app call the Luna bus through LG's own `WebOSServices` plugin?
- **Date, build, environment.** 13 Dec, about 21:00–21:25. `com.foyer.qmlpoc` 0.0.3 and `com.foyer.lunaprobe`
  0.0.1–0.0.3, as `"type": "qml"` and as `"type": "native"` running `qml-runner`. TV.
- **Procedure.** Six calls through `Service.callService` (volume, launch points, foreground app, system info, load
  status, launch).
- **Expected.** Replies, if the plugin registers for the app.
- **Actual.** **Failed.**
  - `callService` returned token 0 for every call, and no reply came.
  - `ApplicationManagerService.connected` stayed false. The plugin never registered on the bus.
- **Errors and limitations.** The plugin logs its reason to PmLog, which the shell cannot read, so the exact error was
  not seen.
- **Conclusion.** A pure QML Foyer cannot make Luna calls on this TV.
- **Evidence.** `private/tv-evidence/LUNA_ACCESS.md`, sections A, B and F; `private/tv-evidence/luna-probe-raw.log`.
- **Restored.** The probes were removed.
- **Applies now.** Yes, as a finding. It rules out the `qml-runner` route.

### P-03. `luna-send-pub` from a native-type app

- **Objective.** What a Developer Mode native app reaches with the public bus tool.
- **Date, build, environment.** 13 Dec, evening. `com.foyer.lunaprobe`. TV.
- **Actual.**
  - Allowed: `getVolume`, `setVolume`, `getAllInputStatus`, `getAppLoadStatus`, `getSystemInfo` and `launch`.
  - Denied: `listLaunchPoints`, `listApps`, `getForegroundAppInfo`, `getAppInfo`, `getPowerState` and system settings.
  - `registerApp` was refused: `-1031 ... not privileged`.
  - `luna-send` itself is root-only.
- **Conclusion.** The same set as the web app. These denials come from calling without an app identity (see P-06).
- **Evidence.** `LUNA_ACCESS.md`, section C.
- **Restored.** Removed.
- **Applies now.** Yes, as a finding.

### P-04. QML screen plus node bridge (helper variant)

- **Objective.** A native UI with platform calls through a local node bridge.
- **Date, build, environment.** 13 Dec, evening. `com.foyer.lunaprobe` 0.0.3, then `com.foyer.helperpoc` 0.0.1. TV.
- **Actual and measurements.**
  - First frame 493 ms after QML start.
  - The bridge answered `getVolume`, `setVolume`, `getAllInputStatus` and `getAppLoadStatus` in 64–89 ms each.
  - On screen for 101 s, then it launched Foyer.
  - Memory: `qml-runner` 23.0 MB (text-only screen), node 17.5 MB, shell 0.8 MB.
  - It cannot register with SAM, so it is closed whenever another app comes forward.
- **Conclusion.** Workable, but heavier than one compiled process and without lifecycle. Dropped after P-06.
- **Evidence.** `LUNA_ACCESS.md`, section D; `private/archive/foyer-helperpoc/`, `private/archive/foyer-lunaprobe/`.
- **Restored.** `com.foyer.helperpoc` 0.0.1 is still installed.
- **Applies now.** Historical.

### P-05. Declared permissions in appinfo

- **Objective.** Do `requiredPermissions` and `requiredACG` widen a Developer Mode app's access?
- **Date, build, environment.** 13 Dec. QML probe 0.0.4 and `com.foyer.webprobe`. TV.
- **Actual.** **No effect.**
  - Both installed without complaint.
  - The QML probe still got token 0.
  - The web probe still had the app list, foreground app and app info denied.
- **Evidence.** `LUNA_ACCESS.md`, section E; `private/archive/foyer-webprobe/`.
- **Restored.** The probes were removed.
- **Applies now.** Yes, as a finding.

### P-06. Compiled one-process app on the Luna bus

- **Objective.** Can a compiled C++/Qt program that loads `libluna-service2` itself get more than the web app?
- **Date, build, environment.** 13 Dec, evening. `com.foyer.native` (early 0.0.x; 0.0.14 is installed now), built with
  Zig. TV.
- **Procedure.** Register from the app's own binary, then call each service.
- **Expected.** The same denials as P-03.
- **Actual.** Better than expected.
  - Registered under its own app ID in 4–12 ms.
  - **Allowed:**
    - `registerApp` (lifecycle: `registered`, `relaunch` and `close` events);
    - `listLaunchPoints`, `listApps` (101 ms) and `running`;
    - `getForegroundAppInfo`, also as a subscription;
    - `getAppInfo`, `getAppLoadStatus` and `launch`;
    - volume and mute (1–46 ms);
    - `getAllInputStatus`, and an input switch (HDMI 3 only);
    - `tvpower/getPowerState`, picture `getSystemSettings` and `createToast`.
  - `memorymanager/getMemoryStatus` does not exist on this firmware.
- **Conclusion.** The architecture choice: one compiled process, no helper, no root.
- **Evidence.** `private/tv-evidence/NATIVE_ARCHITECTURE.md`, "Luna access"; `LUNA_ACCESS.md`, section G;
  `../native/architecture.md`.
- **Restored.** The input was switched back from HDMI 3. HDMI 1 was never used.
- **Applies now.** Yes. The production app relies on it.

### P-07. Launch timing, three variants

- **Objective.** Cold start of the same scene as compiled, helper and web.
- **Date, build, environment.** 13 Dec, about 22:00. `com.foyer.native`, `com.foyer.helperpoc` and `com.foyer.webpoc`.
  TV.
- **Procedure.**
  - A timing harness (`com.foyer.launcher` 0.0.1, a second copy of the compiled program) sent launch requests through
    SAM.
  - Measured from the request to the first frame and to a finished screen, on the TV's clock.
  - Series 1 ran with the QML disk cache off (the TV's default, `QML_DISABLE_DISK_CACHE=1`). Series 2 ran with the
    compiled app clearing it.
- **Actual and measurements (series 2, four cold launches each).**

  | Variant | First frame | Finished screen |
  |---|---|---|
  | Compiled | 0.98–1.10 s (median 1.04) | 1.07–1.15 s (median 1.08) |
  | Helper | 0.82–1.02 s (median 0.96) | 1.07–1.45 s (median 1.22) |
  | Web | 1.61–2.43 s (median 2.16) | 3.07–4.34 s (median 3.95) |

  Series 1 (cache off): the compiled variant took 1.71–2.55 s, about 0.6–0.7 s slower in the median.
- **Conclusion.** Enabling the disk cache is worth 0.6–0.7 s. The compiled variant is about 3.6× faster than the web
  one to a finished screen.
- **Evidence.**
  - `NATIVE_ARCHITECTURE.md`, "Start-up".
  - `native-bench/launch-series1-cache-off.log` and `launch-series2-cache-on.log`. Recomputed: compiled first frames
    977–1096 ms, finished 1069–1147 ms.
- **Restored.** Not applicable. The harness is still installed (`com.foyer.launcher` 0.0.1).
- **Applies now.** Historical (the PoC scene). The real app needs 1.5–1.8 s (N-04).

### P-08. 60 s scrolling soak, three variants

- **Objective.** Sustained smoothness and CPU under continuous input.
- **Date, build, environment.** 13 Dec, about 22:00–22:16. The same three PoCs. TV.
- **Procedure.** One move every 250 ms for 60 s. Frames timed inside each app (six 10 s windows). `tv-mem.mjs`
  measured during the run and at idle afterwards.
- **Actual and measurements.**

  | Variant | Frame rate | Worst frame | Frames over 33 ms | CPU scrolling | CPU idle |
  |---|---|---|---|---|---|
  | Compiled | 60.0–60.1 fps | 23–32 ms | 0 | 18.6% | 0.0% |
  | Helper | 59.9–60.2 fps | 22–27 ms | 0 | 17.1% | 0.0% |
  | Web | 49.4–59.9 fps, stalls in the first 20 s | up to 95 ms | 69 | 101% | 0.4% |
- **Evidence.** `NATIVE_ARCHITECTURE.md`, "60 seconds of continuous scrolling"; `native-bench/soak-frames.log`;
  `native-bench/mem-*-soak.json` and `mem-*-idle.json`. The in-app CPU during the compiled soak, recomputed, was
  15.9–20.7%.
- **Restored.** Not applicable.
- **Applies now.** Historical. The real app has more layers (N-05).

### P-09. Memory of the three variants

- **Date, build, environment.** 13 Dec, about 22:00. The same PoCs. TV.
- **Actual.**
  - Compiled: 40.0–40.7 MB RSS; PSS 36.3 MB (22.5 MB private heap, 13.8 MB files); 8.3 MB of Qt library pages
    shared with the TV's other Qt programs; no swap.
  - Helper: 57.0 MB (`qml-runner` 39.9, node 16.3, shell 0.8).
  - Web: WebAppMgr holds about 44 MB RSS and 33 MB swap with no web app open. The page added about 37 MB at idle and
    65 MB while scrolling.
- **Errors and limitations.**
  - GPU memory is not measurable (no counters; the PowerVR accounting is unreadable).
  - Estimated about 8 MB a 1080p backdrop and 5 MB for 10 tiles as textures.
- **Evidence.** `NATIVE_ARCHITECTURE.md`, "Memory"; `native-bench/mem-*.json`.
- **Applies now.** Historical. The real app is 33–55 MB (N-02, N-06).

### P-10. Lifecycle under SAM

- **Objective.** What the TV does to a registered native app when something else comes forward.
- **Date, build, environment.** 13 Dec, evening. `com.foyer.native`. TV.
- **Actual and measurements.**
  - Another app or input coming forward: `close` with reason `memoryReclaim` 160–440 ms after the hand-off.
  - If the app ignores `close`, it is killed about 1 s later (last heartbeat 950 ms after `close`).
  - Saving state and exiting: 3–17 ms.
  - The web Foyer was also closed.
  - Kept running by the TV: LG Home, Netflix, YouTube (preloaded) and the HDMI 3 input app.
  - Relaunch while in front: a `relaunch` event and no restart. The next start restored the tile, direction and theme.
  - Free memory 134–204 MB; swap in use about 410–460 MB.
- **Conclusion.** The TV, not Foyer, decides residency. Foyer holds nothing while another app is in front.
- **Evidence.** `NATIVE_ARCHITECTURE.md`, "Lifecycle"; `../native/architecture.md`.
- **Applies now.** Yes (see S0-02).

### P-11. Empty-screen floor and start-up breakdown

- **Objective.** The fastest any native app can start here.
- **Date, build, environment.** 13 Dec, about 22:00. `com.foyer.native` in `blank` mode. TV.
- **Actual and measurements.**
  - Launch to first frame of an empty QML screen: 858–947 ms. Engine to first frame: 265–292 ms.
  - Breakdown for the full PoC scene:
    - system to process start: 0.19–0.28 s;
    - Developer Mode jail before `main`: 0.21–0.25 s. Outside the jail, the program reaches `main` in 59 ms;
    - Qt and Luna: 0.08 s;
    - QML and the first frame: 0.45–0.52 s;
    - empty QML: 0.27–0.29 s.
- **Conclusion.** About 0.9 s is the floor for any native app. A snapshot-first start could save at most 0.1–0.25 s.
- **Evidence.** `NATIVE_ARCHITECTURE.md`, "Start-up"; `native-bench/floor.log`.
- **Applies now.** Yes, as a floor. The real app's jail time is larger (S6-09).

### P-12. Theme port in the compiled PoC

- **Objective.** Do Foyer's theme files, fonts and Arabic layout carry over to Qt Quick?
- **Date, build, environment.** 13 Dec, about 22:26. `com.foyer.native` in `theme` mode. TV.
- **Actual.**
  - All four theme files load unchanged in QML. Colours are converted from CSS `#rrggbbaa` to Qt's order.
  - Switching theme or direction: 12–43 ms to the next frame. Crossfade worst frame 38 ms; RTL switch 31 ms.
  - Qt 5.12 on the TV cannot open WOFF2. The fonts were converted to TTF and all ten load.
  - Arabic shaping and mirroring are correct.
- **Evidence.** `NATIVE_ARCHITECTURE.md`, "Theme Engine, artwork, layouts"; `private/tv-evidence/native-themes/*.jpg`.
- **Applies now.** Partly. The real app's theme switch peaks at 62.5 MB (N-06).

---

## Native foundation (0.4.0 and 0.5.0)

### N-01. First native 0.4.0 runs and the baked scrim

- **Objective.** Smooth focus moves in the real Premiere Home.
- **Date, build, environment.** 14 Dec, morning (commit 50a2116, 10:39). Native 0.4.0 development package. TV.
- **Procedure.** In-app frame counter (`FrameStats`) over scripted moves along the Featured row (dev steps through
  `native/tools/tv.mjs dev`).
- **Actual and measurements.**
  - Backdrops get the theme's scrim baked in when decoded, instead of a full-screen scrim pass every frame.
  - Frames over 33 ms per 6.6 s run fell from 31–45 to 0–3.
  - The backdrop now waits 450 ms for focus to settle (it was 260 ms, which decoded at the remote's repeat rate).
- **Errors and limitations.** Also fixed in this commit:
  - the saved view was null (QJSValue conversion);
  - a second queued first-frame handler crashed in `QObject::disconnect`.
- **Evidence.** Commit 50a2116 message; `../native/validation.md`. **Verified (doc only):** no raw frame log kept.
- **Restored.** Not applicable.
- **Applies now.** Yes. The code is in 0.5.1 and 6ba8225.

### N-02. Native 0.4.0 memory snapshots

- **Date, build, environment.** 14 Dec, 10:23–10:30. Native 0.4.0. TV.
- **Procedure.** `tools/tv-mem.mjs`, 10 s windows.
- **Actual and measurements.**
  - Fresh start: 41.9 MB RSS, 0.1% of a core.
  - Idle: 49.1 MB, 0.0%.
  - With another app in front: **no Foyer process**.
- **Evidence.** `native-v04/mem-native-fresh.json`, `mem-native-idle.json`, `mem-native-background.json`; also
  `mem-lghome-idle.json` and `mem-web-idle.json`.
- **Applies now.** Partly. 0.5.1 is larger (42–45 MB settled; S5-05).

### N-03. Median-of-3 comparison: LG Home alone, web 0.3.0, native 0.4.0

- **Objective.** A fair side-by-side of the three launcher set-ups.
- **Date, build, environment.** 14 Dec, 11:11–11:18 (09:11–09:18 UTC). Web 0.3.0 and native 0.4.0 (Premiere). TV.
- **Procedure.**
  - `private/dev-scripts/compare.sh` ran a cold launch of each set-up's launcher.
  - `tv-mem.mjs` measured 10 s windows at about 40, 85 and 130 s after the launch, before the 3-minute screensaver.
  - An app was kept in front throughout, so the TV never fell back to HDMI 1.
  - `cmp-summary.mjs` took the medians.
- **Actual and measurements (median of 3).**

  | Set-up | Free memory | Swap used | Launcher | Launcher CPU | System busy |
  |---|---|---|---|---|---|
  | LG Home only | 160.0 MB | 416.7 MB | 32.3 MB + 15.4 MB swap | 1.2% | 14.4% |
  | Web 0.3.0 | 133.5 MB | 402.5 MB | web engine 92.0 MB (54.8 MB with LG Home only) | 0.3% | 14.6% |
  | Native 0.4.0 | 141.3 MB | 419.7 MB | 32.7 MB + 2.2 MB swap | 0.0% | 16.6% |
- **Errors and limitations.**
  - Free memory swings by up to 65 MB between runs.
  - The web engine figures come from the top-20 process list. The full WebAppMgr group gives 94.5 and 57.2 MB; the
    +37 MB difference is the same.
  - RSS excludes GPU memory.
- **Conclusion.** Against LG Home alone, native costs about 19 MB of free memory and web about 27 MB.
- **Evidence.**
  - `../native/validation.md`, "Comparison of set-ups".
  - `native-v04/cmp-{lghome,web,native}-{1,2,3}.json`.
  - `private/dev-scripts/compare.sh` and `cmp-summary.mjs`.
- **Restored.** Not applicable.
- **Applies now.** Partly. The native figure is for 0.4.0.

### N-04. Cold launch, five runs each (0.4.0 and 0.5.0)

- **Objective.** The 1.3 s cold-start budget.
- **Date, build, environment.** 13–14 Dec. Native 0.4.0, then 0.5.0. TV.
- **Procedure.** Close Foyer and launch it five times from the CLI. Read the `run.log` marks.
- **Actual and measurements.**
  - 0.4.0 first frame: 1415, 1622, 1705, 1725 and 1820 ms (median 1705).
  - 0.5.0: 1526, 1562, 1569, 1661 and 1837 ms. The last two were the first launch after a reinstall.
  - Libraries load before `main`: 415–711 ms.
  - QML built by 1.07–1.39 s; first frame about 0.4 s later; backdrop about 0.8 s after the first frame.
- **Expected.** A median of 1.3 s or less to a finished Home.
- **Errors and limitations.**
  - These ten launches are **not in the saved logs**. `stage6/cold-splash-run.log` holds other 0.5.0 launches from
    12:37–13:08: 1806, 2183, 1266, 1687, 1673 and 1219 ms.
  - The camera test from the app list was not done.
- **Conclusion.** **Fails the budget.** Foyer measures first frame, not a finished Home.
- **Evidence.** `../native/validation.md`, "Cold launch". **Verified (doc only).**
- **Applies now.** Yes: still over budget (S6-09, V0-14).

### N-05. Frame rate per theme

- **Date, build, environment.** 14 Dec, about 11:00–11:22 (commit 24325ac). Native 0.4.x with all four themes. TV.
- **Procedure.** In-app counter over scripted focus moves. Runs of 3–20 s.
- **Actual and measurements.**
  - Arena tiles: 0 frames over 33 ms (worst 32.7).
  - Mirage dock: 0 (worst 26.7).
  - Diwan list: 0 (worst 29.5).
  - Premiere: 0–3 frames over 33 ms per 3–7 s segment, worst 143 ms on the first visit to a row; 0 when keys are held.
- **Expected.** 60 fps over 60 s with no frame over 33 ms.
- **Errors and limitations.** The runs were not 60 s long. No raw frame log was kept.
- **Conclusion.** Mixed: Premiere misses.
- **Evidence.** `../native/validation.md`, "Frame rate". **Verified (doc only).**
- **Applies now.** Partly. Not re-measured on 0.5.1.

### N-06. Memory per theme

- **Date, build, environment.** 14 Dec. Native 0.4.x. TV.
- **Procedure.** Resident memory from the in-app counter (`usage` dev step: VmRSS and VmHWM) after focus moves.
- **Actual and measurements.**
  - Diwan (fresh launch) 35.8 MB, peak 45.7 MB.
  - Premiere 47.5–52 MB, peak 56.0–61.0 MB (crossfade).
  - Arena 54.8 MB; Mirage 54.5 MB.
  - **Peak 62.5 MB** while switching from Premiere to Arena: 2.5 MB over the budget.
- **Expected.** A peak of 60 MB or less.
- **Errors and limitations.** No raw log was kept. Peak is VmHWM, the high-water mark since process start.
- **Evidence.** `../native/validation.md`, "Memory per theme". **Verified (doc only).**
- **Applies now.** Partly. Not re-measured on 0.5.1.

### N-07. Input latency (in-app)

- **Date, build, environment.** 14 Dec. Native 0.4.x. TV.
- **Procedure.** Key event to the next drawn frame, from the in-app counter (`keyMs`), with 6–43 presses a theme.
- **Actual and measurements.** Median: Premiere 14–24 ms, Arena 24.7 ms, Mirage 19.3 ms, Diwan 8.2 ms.
- **Errors and limitations.**
  - This excludes the remote, the input stack and the display. The camera test (20 presses at 60 fps) was not done.
  - No raw log was kept.
- **Evidence.** `../native/validation.md`, "Input latency". **Verified (doc only).**
- **Applies now.** Partly.

### N-08. Long session (2.8 minutes)

- **Date, build, environment.** 14 Dec. Native 0.4.x. TV.
- **Procedure.** Seven rounds of scripted moves over 2.8 min.
- **Actual and measurements.**
  - Resident 42.8–48.4 MB, peak 58.3 MB, no growth.
  - 1–2 frames over 33 ms per 20 s round, with single spikes up to 186 ms (likely swap-in).
- **Expected.** Two hours with growth of 5 MB or less.
- **Errors and limitations.** LG's screensaver starts 3 min after the last *real* remote press. Synthetic keys do not
  reset it, so a scripted run cannot pass 3 min. No raw log was kept.
- **Evidence.** `../native/validation.md`, "Long session". **Verified (doc only).**
- **Applies now.** Partly. The 2-hour run is still open.

### N-09. Lifecycle and state restoration in the real app

- **Date, build, environment.** 13–14 Dec. Native 0.4.0 and 0.5.x. TV.
- **Actual.**
  - When another app launches, SAM closes Foyer (`memoryReclaim`). The log shows `close`, "state saved, exiting" and
    exit 0. The next launch restores the row and the focused item.
  - Not measured: Back and Home from a launched app, theme restore after a cold start, and language restore.
- **Evidence.**
  - `../native/validation.md`, rows "Lifecycle", "State restoration" and "Resource release".
  - `stage6/cold-splash-run.log`, for example the close at 13:54.
  - `private/dev-scripts/v0/run-pulled.log` (17:03:33).
- **Applies now.** Yes.

---

## Stage 0 to Stage 3 (native 0.4.0 and 0.5.0)

### S0-01. Stage 0 read-only probe

- **Objective.** What a native Developer Mode app can read before anything is changed.
- **Date, build, environment.** 13–14 Dec. Native 0.4.0, dev step `probe`. TV.
- **Actual.**
  - Settings answered: `homeAutoLaunch` on, `screenSaverAd` on, `screenSaverTimer` 3 minutes.
  - `getAppInfo`, `getForegroundAppInfo` and the `lifeEvent` subscription answered.
  - `config/getConfigs`, `systemprofile/getProfiles`, `eim/getCurrentInput` and `eim/getLastInput` answered.
  - `getPowerOnReason` and `memorymanager/getCurrentMemState` answered.
  - `preloadmanager/getPreloadPolicy` was **refused** (`not privileged`). Under 0.5.0 on 14 Dec it answered (why it
    changed is not known).
  - `/dev/input/event*` is readable and writable by the app user, and `/dev/uinput` is writable.
  - Other apps' icon files are not readable.
- **Evidence.**
  - `../native/home-replacement.md`, "Stage 0 results". The 0.4.0 probe log was not kept.
  - The 0.5.x probe repeats are in `stage5/s5-read-before.log` (13:00) and `stage6/cold-splash-run.log` (13:00:10).
- **Restored.** Read-only.
- **Applies now.** Partly. The preload policy now answers.

### S0-02. SAM closes a backgrounded Foyer

- **Date, build, environment.** 14 Dec. Native 0.4.0 onwards. TV.
- **Actual.**
  - Every other app launch closes Foyer with `memoryReclaim` within milliseconds.
  - 7 of 7 times on 14 Dec, and again in V0 at 17:03:33 when the Store opened.
- **Conclusion.** No Foyer process while a game, input or app is in front. The gaming requirement is met by the TV's
  policy.
- **Evidence.** `../native/home-replacement.md`, Stage 0 and Stage 5 answers; `private/dev-scripts/v0/run-pulled.log`.
- **Applies now.** Yes.

### S0-03. LG's screensaver over Foyer

- **Date, build, environment.** 14 Dec. Native 0.4.0. TV.
- **Actual.**
  - LG's saver comes over Foyer 3 minutes after the last real remote press or cold launch. Synthetic keys and
    relaunches do not restart the timer.
  - Foyer goes Inactive (Qt state 2) and gets no close event.
  - It stops drawing and is mostly swapped out: 13.5 MB resident, 27.8 MB swapped.
- **Conclusion.** This limits any scripted measurement to under 3 minutes. Stage 2 exists because of it.
- **Evidence.** `../native/home-replacement.md`, Stage 0. **Verified (doc only).**
- **Applies now.** Yes.

### S1-01. Home key inside Foyer (Stage 1)

- **Objective.** Home pressed inside Foyer stays in Foyer, and three presses still open LG Home.
- **Date, build, environment.** 14 Dec, about 12:07. Native 0.5.0. TV.
- **Procedure.**
  - Window properties `_WEBOS_ACCESS_POLICY_KEYS_BACK`, `..._HOME` and `..._RIBBON`.
  - Home (key 773) was injected on the Magic Remote's own input device, `LGE M-RCU - Builtin [0]`.
- **Actual.**
  - BACK and HOME were accepted; RIBBON was refused. The TV logs the properties as deprecated, but they work.
  - Foyer got `Key_Super_L` (scan 781), went to the top of Home and stayed active.
  - Three presses 0.4 s apart opened LG Home.
  - Back arrives as key 412.
- **Errors and limitations.** Not tested: a real press in the owner's hand, and a long press.
- **Evidence.** `../native/home-replacement.md`, "Stage 1 results"; `native-v05/tv-s1-afterhome.jpg`. The injection log
  was not kept.
- **Restored.** Nothing to restore: the properties end with the process.
- **Applies now.** Yes.

### S2-01. Ambient Mode, first run (failed)

- **Date, build, environment.** 14 Dec, before 12:21. Native 0.5.0 development build. TV.
- **Procedure.** No input for 3 minutes with Foyer in front, after Foyer had been reopened from the background.
- **Actual.** **Failed.**
  - Qt did not report Foyer as the active app, because the TV's Wayland ignores `requestActivate()`.
  - So Foyer let LG's saver through.
- **Fix.** A relaunch now calls `showFullScreen()`. Qt reported Foyer active 54 ms later.
- **Evidence.** `../native/home-replacement.md`, "Stage 2 results"; commit c9212c6.
- **Applies now.** No (fixed).

### S2-02. Ambient Mode, second run and its cost

- **Date, build, environment.** 14 Dec, about 12:21. Native 0.5.0. TV.
- **Actual.**
  - The TV asked at 3 min 13 s without input. Foyer held its saver and Ambient Mode was on 23 ms later.
  - The picture changed after 60 s. Back returned to the focused row.
- **Measurements (65 s windows).**

  | Pictures | Frames | Worst | CPU | Resident |
  |---|---|---|---|---|
  | Drifting | 3,918 (60 fps), none over 33 ms | 29.9 ms | 11.2% | 47.6–48.5 MB |
  | Still, before the fix | 740 | 115 ms | 2.2% | 54.0–54.2 MB |
  | Still, after the fix | 85 | 113 ms | 0.45% | 49.5–53.9 MB, up to 3.8 MB swap |

  The fix: a faded-out picture kept drifting for about 11 s after each change. It now stops.
- **Evidence.** `../native/home-replacement.md`, "Stage 2 results"; `native-v05/tv-s2-ambient.jpg`. The cost windows
  were not kept as raw logs: **Verified (doc only).**
- **Restored.** The subscription ends with the process.
- **Applies now.** Yes.

### S2-03. Ambient held during the Stage 6 session

- **Date, build, environment.** 14 Dec, 12:43:59–13:07:59, then 13:35:59–13:47:59. Native 0.5.0 and then 0.5.1. TV.
- **Actual.**
  - The TV asked every 3 minutes: 9 requests, idle time up to 1631 s, all held.
  - A dev relaunch at 13:00 did not reset the idle time.
  - A second hold had 5 requests, all held.
- **Errors and limitations.** Incidental to other tests. No cost windows were extracted. A multi-hour hold is still not
  measured.
- **Evidence.** `stage6/cold-splash-run.log`, `screensaver: request` lines.
- **Applies now.** Yes.

### S3-01. Helper as a separate program (refused)

- **Objective.** A small program that keeps running when Foyer is closed and watches the Home key.
- **Date, build, environment.** 14 Dec, 12:17:33. Native 0.5.0, helper `bin/foyer-home`. TV.
- **Actual.** **Refused the bus.** Both the name `<appId>-home` and an anonymous registration got
  `-1027 Invalid permissions`. The TV grants the bus by executable.
- **Evidence.** `native-v05/helper-observe-1.log`; `stage6/tA-helper.log` (a cumulative copy).
- **Applies now.** Yes, as a finding.

### S3-02. Observer inside Foyer's executable

- **Date, build, environment.** 14 Dec, 12:17–12:41. Native 0.5.0, `bin/foyer --home-helper`, read-only observer. TV.
- **Actual.**
  - The name was refused, but an anonymous registration was accepted. With it came `getForegroundAppInfo`,
    `getAppLifeEvents` and `getPowerState`.
  - It outlived Foyer through `memoryReclaim` and four reinstalls.
  - It saw 7 of 7 Home presses without grabbing the device.
  - It saw LG Home in front 81 ms after Foyer asked for it.
  - `SIGTERM` stops it in about 25 ms.
- **Evidence.** `../native/home-replacement.md`, "Observer results"; `native-v05/helper-observe-1..4.log`.
- **Restored.** Stopped. No helper runs on the TV (V0-13).
- **Applies now.** Historical. The code is in the tree but is not used: the owner chose no helper.

### S3-03. Observer cost

- **Actual.**
  - As a separate program, 15 minutes (12:17:33–12:32:33): 1.21–1.49 MB resident, 0.26 MB swap, 0.657 s of CPU in
    900 s (0.07%).
  - In Foyer's executable at start: 6.4 MB (0.9 MB its own).
  - After 1–3 minutes: 2.4–2.6 MB (0.1 MB its own), 0.8–0.85 MB swap, 5 ms of CPU a minute (0.008%).
  - Later logs show 1.86–2.57 MB.
- **Evidence.** `native-v05/helper-observe-*.log`; `stage6/cold-splash-helper.log`; `../native/home-replacement.md`.
- **Applies now.** Historical.

### S3-04. The "an app left" rule (wrong first, then corrected)

- **Actual.**
  - The first rule would have opened Foyer during ordinary switches: the front was briefly empty for 1.9 s and 3.7 s.
    It was caught by the observer before relay mode existed.
  - The new rule waits while any app other than LG Home is starting. On the TV it did nothing during empty fronts of
    3.2 s and 1.4 s, and still caught LG Home.
- **Evidence.** `../native/home-replacement.md`, "Observer results"; `native/helper/filter.c` and its tests;
  `native-v05/helper-observe-*.log`.
- **Applies now.** Yes, inside the unit tests.

### S3-05. Relay mode (never run)

- **Status.** **Never run.** Relay mode, where the helper sends Home presses to Foyer, needed separate approval and was
  never started. On 14 Dec the owner ruled out helper and scheduler mechanisms for the permanent architecture
  (`../native/launcher-architecture.md`).
- **Measurements.** None. The validation table lists every field as "not measured".
- **Applies now.** Not applicable. Do not run it without new approval.

### S4-01. Stage 4, power-on to Foyer (never run)

- **Status.** **Never run.**
  - The plan was Power On Screen set to "Last input" plus Foyer registered as an input (`eim/addDevice`).
  - Stage 6 later read the `powerOnScreen` setting's allowed values: only `todays` and `liveTv` (S6-06). This
    undercuts the plan as written.
- **Evidence.** `../native/home-replacement.md`, "Stage 4" and Stage 6 table.

---

## Stage 5. Home-key system settings (native 0.5.1, 14 Dec)

Every Stage 5 test had these safeguards:

- a journal of the original value, written before any change;
- a no-op write of the original;
- a time limit;
- a restore on the next start, and a restore without the journal.

Everything below the Home record restores was really restored. The Home record restores were not durable (see the
correction at the top).

### S5-00. Reads before the tests

- **Date.** 14 Dec, 13:00.
- **Actual.**
  - The Home record was read.
  - The memory manager reported 186 MB usable.
  - `getPreloadPolicy` answered: LG Home `criu`, `requiredMemory` 40, enabled.
- **Evidence.** `stage5/s5-read-before.log`.

### S5-1a. `setDefaultApp` for Home (refused)

- **Date.** 14 Dec, about 13:09.
- **Procedure.** `applicationManager/setDefaultApp {"category":"home", "appId": <Foyer>}`.
- **Expected.** Refused (research).
- **Actual.** **Refused:** `errorCode -1`, "Denied method call "setDefaultApp" for category "/"". Nothing changed.
- **Evidence.** `stage5/t1-setDefaultApp.log`; `../native/home-replacement.md`, Stage 5 results.
- **Restored.** Nothing changed.
- **Applies now.** Yes.

### S5-1b. Home record written through the settings service

- **Date.** 14 Dec, 13:10–13:31, six runs.
- **Procedure.** `settingsservice/setSystemSettings`, category `general`, `defaultApps` with `home` = Foyer, as Home
  Chooser does on webOS 10.
- **Expected.** Refused (research).
- **Actual.** **Accepted** and read back. The record named Foyer for 5.7, 62, 150, 139, 12 and 9 s.
- **Errors.** Each restore wrote the original **without** `"home"`. It read back as the original, but the stored value
  kept Foyer.
- **Evidence.** `stage5/t1b-settings-write.log`, `t1c-helper.log`, `t1d-helper.log`, `lifecycle-run.log`.
- **Restored.** **Not durably.** It came back at V0 restart 1 and was fixed by V0-12.
- **Applies now.** Yes. The fix is in 6ba8225; the TV's 0.5.1 lacks it.

### S5-1c. Home record without `appCategory: ["home"]`

- **Date.** 14 Dec, 13:11:49.
- **Actual.**
  - With the record on Foyer, but Foyer's app info lacking `appCategory: ["home"]`, **Home did nothing at all**.
  - With the category added and the TV's own record, Home still opened LG Home (13:23:37). The category alone changes
    nothing.
- **Evidence.** `stage5/t1c-helper.log`, `lifecycle-helper.log`; `../native/home-replacement.md`.
- **Applies now.** Yes. `native/appinfo.json` carries the category.

### S5-1d. What the Home key does with the record on Foyer

- **Date.** 14 Dec, 13:12–13:27.
- **Procedure.** The same press from the same app, with controls on the TV's own record.
- **Actual and measurements.**
  - Home over another app (the web build), 2 of 2:
    - the TV started Foyer with `launchType: "homeKey"`;
    - Foyer was in front in 2.40 s and 2.11 s (first frame 2.49 s and 2.25 s);
    - LG Home control: 0.31 s and 0.42 s.
  - Home while LG Home is in front: nothing happens, as with the TV's own record.
  - The app in front exits: **LG Home** appears 1.0 s after the screen empties (SAM's idle app, from the system
    profile).
  - LG Home stayed preloaded: the same process, 28–38 MB resident and 14–19 MB swapped.
- **Evidence.** `stage5/lifecycle-helper.log`, `lifecycle-run.log`, `lghome-control-helper.log`, `t1-control-helper.log`.
- **Applies now.** Yes.

### S5-02. `lastAppHandlerPolicy`

- **Date.** 14 Dec, 13:19.
- **Actual.** `lastInputApp` was **accepted**, read back and restored exactly after 3.8 s.
- **Errors and limitations.** The behaviour was not tested: this TV's last input was HDMI 1 (the PS5), so an app exit
  could have switched to it.
- **Evidence.** `stage5/t2-lastAppHandlerPolicy.log`.
- **Restored.** Yes, exactly.
- **Applies now.** Yes.

### S5-03. `disableHome` (volatile)

- **Date.** 14 Dec, 13:19–13:20.
- **Procedure.** `config/setConfigs` with `com.webos.surfacemanager.disableHome: true` and `volatile: true`.
- **Actual.**
  - **Accepted**, for 4.7 s and then 43.7 s.
  - Home over another app did nothing for 15 s. The observer still saw the press.
- **Evidence.** `stage5/t3-disableHome.log`, `t3b-helper.log`.
- **Restored.** Yes, exactly.
- **Applies now.** Yes, as a finding. It is not used.

### S5-04. Restore paths

- **Date.** 14 Dec, 13:10–13:31.
- **Actual.**
  - The restore was tested from the time limit, from Foyer's next start, and without the journal (13:31, `restore5`).
  - All read back as "the original, exactly". All wrote the record without `"home"`, so none was durable for the Home
    record.
  - `lastAppHandlerPolicy` and `disableHome` restored correctly.
- **Evidence.** `stage5/orphan-restore.log`; `../native/system-replacement-feasibility.md`, "A restore defect".
- **Applies now.** No. Fixed in 6ba8225 (`HomeSetting.cpp`, `LauncherTest.cpp`): the restore writes `"home": null`, and
  a read-back without `"home"` no longer counts. The fix has not run on the TV.

### S5-05. CPU and memory after a Home press

- **Date.** 14 Dec, 13:23:46–13:25:33.
- **Procedure.** Observer `cost` lines: 10 s windows of about 3,850 ticks over 4 cores.
- **Actual and measurements.**

  | 10 s after the press | System busy | LG Home | Foyer |
  |---|---|---|---|
  | LG Home comes forward (TV's record) | 20.4% | 133 ticks | 0 |
  | Foyer started by Home (record on Foyer) | 32.7% | 15 | 307 |
  | Next 10 s, same two cases | 10.3% and 19.9% | 10 and 11 | 0 and 176 |

  Once settled, Foyer used 0 ticks in 20 s at 45 MB resident with no swap.
- **Evidence.** `stage5/lifecycle-helper.log`; `../native/home-replacement.md`, "What Foyer as the Home key's app does".
- **Applies now.** Yes.

---

## Stage 6. Configuration limits, scheduled entries, cold start, trial mode (native 0.5.1, 14 Dec)

### S6-01. Return to Foyer after an app exits, by configuration

- **Date.** 14 Dec, 13:49–14:01.
- **Actual.** **Not possible.**
  - `lastAppHandlerPolicy` offers only `idleApp` and `lastInputApp`, and neither reads the Home record.
  - The idle app comes from the system profile (LG Home).
  - `systemprofile/setProfile`, `setProfiles` and `overrideProfile` answered "Unknown method".
- **Evidence.** `stage6/read1.log`, `probe3.log`.
- **Applies now.** Yes. A change needs root (V1, not approved).

### S6-02. Home while LG Home is in front

- **Actual.** **Not possible by configuration.** A read-only reading of the compositor's key filter shows that the Home
  key's app is started only when the app in front is not a home app.
- **Evidence.**
  - `../native/home-replacement.md`, Stage 6 table.
  - The Stage 6 reading was not kept; a later reading is in `stage7/keyfilter-home.log` (16:07).
  - The script itself is not copied into the repository.
- **Applies now.** Yes.

### S6-03. Home record naming a missing app

- **Date.** 14 Dec, 13:53:53–13:54:40.
- **Actual.**
  - With the record pointing at a nonexistent app ID, Home pressed over the web build at 13:54:19 **did nothing**. The
    TV does not fall back to LG Home.
  - The restore at Foyer's start read back the original. It had the same non-durable form; see the correction.
- **Evidence.** `stage6/cold-splash-run.log` (lines with `homemissing`); `stage6/tA-helper.log`.
- **Applies now.** Yes. This is what a removal or a Developer Mode expiry would leave.

### S6-04. Preload off, volatile

- **Date.** 14 Dec, 13:55:44, restored at 13:57:30.
- **Actual.** `setPreloadPolicy` with LG Home disabled (no `permanent`) was accepted and read back `false`. It had no
  effect while LG Home was loaded.
- **Evidence.** `stage6/cold-splash-run.log`.
- **Restored.** Yes, to `true`.
- **Applies now.** Superseded by V0-02 and V0-07 (`permanent: true`).

### S6-05. `closeByAppId` on LG Home (no effect)

- **Date.** 14 Dec, 13:55:48.
- **Actual.**
  - The call answered `returnValue: true`.
  - At 13:55:53 the same LG Home process was still running with the same memory. It had started 3.4 h earlier, and
    the same process was still there at V0 at 16:23.
  - LG Home is on SAM's keep-alive list and the memory manager's keep lists.
- **Evidence.** `stage6/cold-splash-run.log`; `../native/home-replacement.md`, Stage 6.
- **Restored.** Nothing changed.
- **Applies now.** Yes.

### S6-06. Foyer at power-on by configuration

- **Actual.** **Not possible.** `powerOnScreen` offers only `todays` and `liveTv`. The boot app is set in a system file.
- **Evidence.** `stage6/read1.log`; `../native/home-replacement.md`.
- **Applies now.** Yes.

### S6-07. One-shot scheduled entries

- **Date.** 14 Dec, 14:00–14:09.
- **Actual.**
  - `activitymanager/create`, one-shot, with `persist: false`, was accepted.
  - An entry that opens Foyer opened it at 14:04:44, for a 14:04:43 start.
  - An entry that writes the original Home record had the record back at 14:08:04 while Foyer was closed. It had the
    same non-durable form.
- **Evidence.** `stage6/probe3.log`, `probe4.log`, `activity-restore.log`.
- **Restored.** One-shot entries do not persist. V0-13 found no Foyer entries.
- **Applies now.** Yes. The owner later ruled out scheduler mechanisms for the permanent design.

### S6-08. Scheduled entry from a removed app

- **Date.** 14 Dec, 14:29–14:36.
- **Procedure.** A throwaway copy (`...foyertest`) created the entry and was removed with `ares-install --remove` two
  minutes before the entry's time.
- **Actual.** The entries still ran: Foyer opened at 14:32:25, and the record was restored at 14:36:13.
- **Evidence.** `stage6/removal-test.log`, `removal-restore-test.log`; `private/dev-scripts/removaltest.mjs` and
  `removaltest2.mjs`.
- **Restored.** The test copy was removed.
- **Applies now.** Yes.

### S6-09. Cold start from the Home key

- **Date.** 14 Dec, 14:11:52, 14:12:38 and 14:13:26.
- **Procedure.** `private/dev-scripts/coldstart.mjs`:
  - the record is put on Foyer with the Stage 5 safeguards;
  - Foyer is closed by opening the web app;
  - a Home press 22 s later starts it cold.
- **Actual and measurements.**

  | Press | To Foyer in front | To first frame | To process start | Start to `main` | `main` to first frame |
  |---|---|---|---|---|---|
  | 14:11:52.645 | 2.66 s | 2.74 s | 0.60 s | 0.81 s | 1.33 s |
  | 14:12:38.960 | 1.78 s | 1.87 s | 0.32 s | 0.57 s | 0.98 s |
  | 14:13:26.664 | 2.05 s | 2.16 s | 0.27 s | 0.45 s | 1.44 s |
- **Evidence.** `stage6/cold-splash-helper.log` and `cold-splash-run.log`, recomputed for this register.
- **Restored.** The record was journaled and restored, in the non-durable form.
- **Applies now.** Yes. These runs predate the pack cache.

### S6-10. Cold-start optimisation

- **Date.** 14 Dec, 14:15–14:48 (commit c894f2e).
- **Actual.**
  - The content pack's evaluated data is cached by SHA-1: 98–116 ms → 15–17 ms a start.
  - Ambient Mode's QML is built on first use: median 480 → 408 ms.
  - Foyer's own share (first frame minus `main`), median of 4: 1.26 → 1.14 s.
  - The QML disk cache works (21 files).
- **Errors and limitations.**
  - The four "after" starts are not in the saved logs.
  - The "before" median cannot be reproduced exactly from `cold-splash-run.log`; candidate runs give about 1.28 s.
  - The cache is confirmed by V0's two starts (pack 16–17 ms, "from its cache").
- **Evidence.** `../native/home-replacement.md`, "Cold start"; `private/dev-scripts/v0/run-pulled.log`.
- **Applies now.** Yes.

### S6-11. Shader cache redirect (reverted)

- **Actual.**
  - The TV points `QSG_PROGRAM_BINARY_STORE` to a folder that does not exist, so shaders compile on every start.
  - Pointing it at Foyer's own folder stored nothing in 4 launches. The change was removed.
- **Evidence.** `../native/home-replacement.md`, "Cold start". **Verified (doc only).**
- **Applies now.** Yes: shaders still compile on each start.

### S6-12. Trial mode with a lease

- **Date.** 14 Dec, 14:41–14:45.
- **Procedure.**
  - Turn trial mode on with a two-minute lease that is not stored.
  - Close Foyer with the web app and let the lease fire.
  - Start Foyer again, then turn it off. Then run `tv.mjs home off` from the computer.
- **Actual.**
  - On was verified. The lease fired, and Foyer put itself back at the next start.
  - Off was verified at the first attempt and the lease was cancelled. `home off` was verified.
  - Every "verified" off read the record back without `"home"`, so none was durable.
- **Evidence.** `stage6/trial-mode-lease-test.log`; `../native/home-replacement.md`, "Trial mode".
- **Restored.** Not durably until V0-12.
- **Applies now.** Partly. Trial mode is **not activated** and is not approved. The fixed off path has not run on the TV.

### S6-13. Trial-mode crash guard (never triggered)

- **Status.** The guard turns the setting off after three starts without a first frame. It is written and linted but
  has **never been triggered** on the TV.

---

## Read-only studies (14 Dec afternoon)

### R-01. Launcher architecture study

- **Date, build, environment.** 14 Dec, 15:02–15:16 (commit 64b9502). Native 0.5.1 dev step `luna` (read-only calls).
  TV.
- **Actual.**
  - Read:
    - `systemprofile/getProfiles`, including `defaultApps`, `idleApp` and `preloadApp`;
    - `bootManager/getBootStatus`, where `firstAppId` was LG Home;
    - `listApps`;
    - the description of each setting;
    - service introspection.
  - Some reads were refused: `getProfiles` without names, `memorymanager/getConfigs`, and some settings keys.
- **Evidence.** `stage7/read7.log` to `read11.log`; `../native/launcher-architecture.md`.
- **Restored.** Read-only.
- **Applies now.** Yes.

### R-02. Replacement feasibility study

- **Date, build, environment.** 14 Dec, 15:07–16:08 (commit a1c7b1c). TV, shell and Foyer reads.
- **Actual.**
  - Mount table: the system image is read-only squashfs; `/var` and `/media` are writable ext4.
  - Strings in the preload manager binary: a `permanent` parameter and a `/var` configuration path.
  - CRIU checkpoint folder in `/tmp`.
  - Last-app records; process lineage at about 17.4 h of uptime; the update service; introspection.
  - **LG Home's running cost at 15:07:** 27.9 MB resident (23.6 MB anonymous), 28.4 MB swap, 11 threads, 26 ticks in
    about 20 s (about 1.3% of a core).
- **Evidence.**
  - `stage7/mounts.log`, `procs.log`, `fs.log`, `var.log`, `checkpoint.log`, `lastfg.log`.
  - `stage7/preload-strings*.log`, `read12..14.log`, `lghome-cost.log`, `v0-lineage.log`, `keyfilter-*.log`.
  - `../native/system-replacement-feasibility.md`.
- **Restored.** Read-only.
- **Applies now.** Yes.

### R-03. Root method research

- **Actual.** Desk research only, from community checkers and project pages. Nothing was downloaded or run. Firmware
  33.31.75 is listed as rootable by one community method. The next firmware is reported to close it.
- **Evidence.** `../native/system-replacement-feasibility.md`, "Root on this exact TV".
- **Applies now.** Research only. V1 (root) is **not approved**.

---

## Stage V0 (14 Dec, 16:09–17:06, native 0.5.1, run remotely)

The owner approved Stage V0 and every V0 test that could run safely without anyone at the TV. There was no root, no
exploit, and no file written outside the services' own methods. Raw logs are in `private/tv-evidence/v0/`. The runner
is `private/dev-scripts/v0/v0.mjs` (`snap`, `apply`, `restore`), with `snap.sh`, `bootwatch.sh` and `monitor.sh`.

### V0-01. Baseline

- **Date.** 16:09, at about 17.4 h of uptime.
- **Actual.**
  - LG Home: 22.4 MB resident, 34.7 MB swap, 27 ticks in 20 s.
  - Foyer: 33.0 MB plus 9.9 MB swap.
  - `firstAppId`: LG Home. The Home record read **without** `"home"`.
  - A screen capture from Foyer worked (16:21).
- **Evidence.** `v0/2026-12-14T14-09-20-006Z-baseline-1-proc.log` and `...-reads-luna.log` (UTC in the names);
  `v0/shot.log`, `shot-baseline.jpg`.

### V0-02. Permanent preload off while LG Home is loaded

- **Date.** 16:22:43; set back on at 16:31:16.
- **Actual.**
  - `setPreloadPolicy` for LG Home with `isEnabled: false` and `permanent: true` was **accepted** from Foyer and read
    back `false`.
  - LG Home kept running: the same process, reason `preload`, 20.8–23.6 MB at 16:23–16:24.
- **Evidence.** `v0/t1-preload-off.log`, `t2-monitor.log`, `t2-state.log`, `t1-preload-on.log`. `t2-yt.log` is empty;
  what that step did is not recorded.
- **Restored.** Yes, at 16:31 (`isEnabled: true`, `permanent: true`).

### V0-03. CEC and update reads

- **Date.** 16:28; plus `read15` and `read16` at 16:20.
- **Actual.**
  - The CEC (SIMPLINK) key reads answered "no matched result".
  - The update service was idle, with no image waiting.
- **Evidence.** `v0/cec.log`, `read15.log`, `read16.log`.
- **Restored.** Read-only.

### V0-04. Last input moved to Live TV

- **Date.** 16:33.
- **Actual.** Live TV was opened so that a software restart would open Live TV, not HDMI 1 (the PS5).
- **Evidence.** `v0/r2-input.log`, `r2-livetv.log`.
- **Restored.** **No, on purpose: it stays Live TV.** Never switch to HDMI 1 remotely.

### V0-05. Restart without a reason (refused)

- **Date.** 16:34.
- **Actual.** `tvpower/power/reboot` with no `reason` was **refused** (-7). With `reason: "remoteKey"` it worked. The TV
  then reports the power-on reason `micomPower`.
- **Evidence.** `v0/r3-reboot1.log`.

### V0-06. Restart 1, preload on

- **Date.** 16:34–16:39.
- **Actual.**
  - The TV answered the tools again at 59.6 s of uptime.
  - The preload manager started at 69 s and LG Home at 82 s (`reason: "preload"`). bootd reported `firstAppId: ""`.
  - Readings at 149 s:
    - 220 MB available, 592 MB swap free, 20.8% busy;
    - LG Home 15.3 MB, 21.4 MB swap, 19 ticks.
  - At 234 s: LG Home 18.8 MB plus 22.2 MB swap; Foyer 41.0 MB.
  - **The Home record read `"home": <Foyer>`.** The Stage 5 and 6 value had come back, which revealed the restore
    defect.
- **Evidence.** `v0/r3-boot1-watch.log`; `v0/2026-12-14T14-37-34-776Z-after-reboot1-*.log`, `...14-39-00-152Z-after-reboot1-b-*.log`.

### V0-07. Restart 2, preload off

- **Date.** 16:39:51 (preload off, permanent), then the restart.
- **Actual.**
  - LG Home was absent at 77.9 s and at 141 s.
  - Readings at 141 s: 227 MB available, 639 MB swap free, 13.5% busy.
  - The policy survived the restart. Every restart reported `snapshot-resume-done: true`, so LG Home is not in the boot
    snapshot.
- **Evidence.** `v0/r4-preload-off.log`, `r5-boot2-watch.log`, `v0/2026-12-14T14-42-55-772Z-after-reboot2-*.log`.

### V0-08. Home key with LG Home absent

- **Actual.** With the record on Foyer, Home over Live TV **opened Foyer** (`launchType: "homeKey"`). LG Home stayed
  absent 22 s later.
- **Evidence.** `../native/system-replacement-feasibility.md`, V0 results. The Foyer log for that launch was overwritten
  before the pull (`run-pulled.log` starts at 16:58): **Verified (doc only).**

### V0-09. LG Content Store, process level

- **Date.** About 16:44–16:46 (LG Home absent), and a second check with LG Home present. **Inferred:** the second check
  is the 17:03:33 Store launch in `run-pulled.log`.
- **Actual.**
  - Opening the Store from Foyer started a new web-app process, still running 86 s later.
  - The same with LG Home present: a new web process of about 50 MB.
  - LG Home was not started by the Store or by Back in it.
  - Earlier in the run, the Store left SAM's running list a minute after launch; the cause was not determined.
- **Errors and limitations.** Not checked: what the Store showed, browsing, sign-in, install, update and remove, DRM,
  and the regional catalogue.
- **Evidence.**
  - `v0/r5-store-state.log` (running list without LG Home at 16:46).
  - `private/dev-scripts/v0/run-pulled.log` (`memoryReclaim` at 17:03:33).
  - The 86 s and about 50 MB readings are **Verified (doc only)**.
- **Applies now.** Partly. The Store is a mandatory criterion for later stages and still needs the owner at the TV.

### V0-10. Remote screen capture with the Store in front (impossible)

- **Actual.**
  - The capture call works only from Foyer: 16:21, 16:58 and 17:05, each with Foyer in front.
  - Opening the Store closes Foyer within a second (`memoryReclaim`), so no remote capture of the Store is possible.
- **Evidence.** `v0/shot.log`, `shot-final.log`, `shot-final2.log` and their JPEGs;
  `../native/system-replacement-feasibility.md`, "LG Content Store".
- **Applies now.** Yes.

### V0-11. SAM's idle app starts LG Home

- **Actual.**
  - With preload off, LG Home was absent at 78, 128, 141, 456, 673 and 697 s.
  - When Foyer, in front, was closed with nothing above it, SAM launched LG Home by ID at 727 s: no launch reason,
    `keepAlive: true`, 55 MB resident. This happened although preload was off and the record named Foyer.
- **Evidence.** `../native/system-replacement-feasibility.md`, V0 results. Only the 78 s and 141 s readings are in the raw
  logs (`r5-boot2-watch.log`, `after-reboot2`); the rest is **Verified (doc only)**.
- **Applies now.** Yes. SAM's idle app needs root to change.

### V0-12. Restore and restart 3

- **Date.** 16:54 restore; restart 3 at about 16:55.
- **Actual.**
  - Preload was turned back on (`permanent: true`) and the record was written with `"home": null`.
  - After restart 3:
    - the TV answered at 54.4 s;
    - the preload manager started at 67 s and LG Home at 80 s;
    - the record read `"home": null`.
  - Readings at 118 s: 198 MB available, 576 MB swap free, 14.2% busy; LG Home 14.6 MB, 24.1 MB swap, 20 ticks.
  - Home over Live TV brought LG Home forward, and its resident memory rose to 43.9 MB.
- **Evidence.** `v0/2026-12-14T14-54-21-302Z-restore-luna.log`, `r6-boot3-watch.log`,
  `v0/2026-12-14T14-56-50-056Z-after-reboot3-restored-*.log`. The 43.9 MB reading is **Verified (doc only)**.
- **Restored.** **Yes, durably.** This is the TV's state now.

### V0-13. Final state and leases

- **Date.** 17:05.
- **Actual.**
  - The activity manager answered "Activity name/creator pair not found" for both of Foyer's lease names.
  - No helper was running; Foyer native was in front.
- **Evidence.** `v0/r7-final-state.log`, `r8-lease.log`, `shot-final2.jpg`.

### V0-14. Foyer cold starts during V0

- **Actual.**

  | Start | `main` | First frame | First frame minus `main` | Content pack |
  |---|---|---|---|---|
  | 16:58:42 | 411 ms | 1337 ms | 926 ms | 17 ms, from cache |
  | 17:05:02 | 1048 ms | 2264 ms | 1216 ms | 16 ms, from cache |

  - At 17:01:39 the screensaver request was held and Ambient Mode came on.
  - At 17:03:33 the Store launch closed Foyer (`memoryReclaim`).
- **Evidence.** `private/dev-scripts/v0/run-pulled.log`.
- **Applies now.** Yes. Time before `main` varies from 0.4 to 1.0 s with system load.

### V0-15. Deferred: needs the owner at the TV

**Not run:**

- loss of power at the plug;
- standby and wake with Quick Start+ (nothing could wake the TV remotely);
- power-on with the remote's power key;
- the Store checks;
- PS5, HDMI, CEC, Game Mode and HDR, and the owner's other apps with LG Home absent.

See `../native/system-replacement-feasibility.md`, "Deferred".

---

## Never measured (from the validation list)

These checks have **no measurement**:

- standby and wake;
- cold boot from the plug;
- camera timing of a cold start and of key response;
- Magic Remote pointer and wheel;
- HDMI 2 and 3 round trips;
- PS5 and Game Mode during play;
- a 2-hour session;
- a stored lease across a restart and across Developer Mode expiry;
- the crash guard;
- the Store's screens.

The list is in `../native/validation.md`. The open work is in [11-REMAINING-ROADMAP.md](11-REMAINING-ROADMAP.md).
