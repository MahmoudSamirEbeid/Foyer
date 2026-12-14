# 07. Performance baseline and history

Every performance figure measured for Foyer, by topic. Each figure gives the build, date, method and raw evidence.
The experiments behind the figures are in [06-EXPERIMENT-REGISTER.md](06-EXPERIMENT-REGISTER.md), with the same IDs
(W-, P-, N-, S-, V0-). The public summary is `../native/validation.md`. This file adds the history, the raw paths and
the caveats.

**Proof-of-concept figures (P-) are not the final app's performance.** The PoCs drew a small test scene: one row, no
theme engine, no data. The real app is slower to start and uses more memory. Its own figures are in the N-, S- and V0-
sections.

## 1. Status against the budgets

The budgets are the acceptance criteria in `../native/architecture.md`, "Performance budget". The status below is for
the real native app (0.4.0 to 0.5.1).

| Budget | Target | Best evidence on the real app | Status |
|---|---|---|---|
| Cold launch to a finished Home | Median of 5 ≤ 1.3 s | 0.4.0: 1.71 s median **to the first frame**. 0.5.x: 1.22–3.21 s first frame (26 starts, median 1.68 s for 0.5.0 and 1.82 s for 0.5.1). The finished Home (backdrop shown) comes about 0.85 s after the first frame. | **Missed** |
| Home key to Foyer in front | (no separate budget) | 1.78–2.66 s (S6-09); LG Home 0.31–0.42 s | Far behind LG Home |
| Frames | 60 fps, no frame over 33 ms in a 60 s run | Arena, Mirage and Diwan 0 frames over 33 ms; Premiere 0–3 per 3–7 s, worst 143 ms; spikes to 186 ms in the long run. Runs were 3–20 s. | **Missed** on Premiere; 60 s runs not done |
| Resident memory | ≤ 60 MB RSS, no swap | 33–55 MB settled; **peak 62.5 MB** while switching Premiere → Arena; up to 3.8 MB swapped in Ambient Mode | **Missed at one peak** |
| CPU at rest on Home | ≤ 0.5% of a core | 0.0–0.1%; 0 ticks in 20 s settled (0.5.1) | Met |
| CPU in Ambient Mode | (no separate budget) | 0.45% still; 11.2% drifting (first 5 min) | Met for still pictures |
| Resources while another app is in front | No Foyer process | No process: the TV closes Foyer every time (`memoryReclaim`) | Met (enforced by the TV) |
| Network at rest | Weather only | Not measured | Not measured |
| Package without a content pack | ≤ 8 MB | 3.2 MB (0.4.0) | Met; not re-measured for 0.5.1 |

Sources: `../native/validation.md`, `../native/architecture.md` "Status on 14 Dec 2026", and the run logs in section 6.

## 2. How to read these figures

- **The TV.**
  - LG 55NANO80T6A, webOS 25, firmware 33.31.75; 4× Cortex-A55, PowerVR GPU.
  - 1,252,012 kB of RAM, which `tv-mem.mjs` shows as 1222.7 MB.
  - A 900 MB flash swap partition, with 380–460 MB in use at rest.
  - Developer Mode, not rooted.
- **Two units are mixed in the documents.**
  - `tools/tv-mem.mjs` divides kB by 1024 (MiB), as do all `baseline/`, `native-bench/` and `native-v04/` figures.
  - The helper observer's lines, the Stage 5, 6 and 7 readings and the V0 `snap.sh` readings are in kB. The documents
    divide those by 1000.
  - So "27.9 MB" (LG Home, Stage 7) is 26.6 MiB. The difference is 2.4%. This file keeps each figure in its source's
    unit and says which.
- **RSS, PSS and swap.**
  - RSS (VmRSS) counts shared library pages in full, for every process.
  - PSS of other users' processes cannot be read in the Developer Mode jail. So every cross-process comparison is RSS.
  - Foyer can read its own PSS (`/proc/self/smaps_rollup`, dev step `usage`).
  - VmSwap is memory moved to the flash partition. It costs storage and wake-up time, not RAM.
- **GPU memory is invisible** (section 13).
- **CPU.**
  - `tv-mem.mjs` and the in-app counter give % of **one** core.
  - "System busy" (tv-mem and the observer) is % of **all four** cores.
  - The observer's `cost` lines count clock ticks at 100 Hz over 10 s: about 3,850 ticks for 4 cores.
- **Background noise.**
  - The TV always runs pqcontroller (about 10–12% of a core), audio services (about 13–20%) and surface-manager.
  - It also preloads YouTube, Netflix and the browser, whose processes wake at random. YouTube once used 89% of a core
    in a snapshot.
  - Free memory swings by up to 65 MB between runs a minute apart.
  - Treat small differences as noise.

## 3. The TV at rest

| Reading | Date, time | Method | Value | Evidence |
|---|---|---|---|---|
| Memory before Foyer | 13 Dec | `ares-device -r` | about 170 MB available, 416 MB swap in use | `private/tv-evidence/MEASUREMENTS.md` |
| 30 tv-mem snapshots | 13 Dec 18:50 – 14 Dec 11:18 | `tv-mem.mjs` (MiB) | Available 130.6–288.8 MB (typically 140–200), swap used 380.7–458.5 MB, CMA 580 MB total | `baseline/`, `native-bench/`, `native-v04/` |
| Memory manager | 14 Dec 13:00 | `memorymanager` read | 186 MB usable | `stage5/s5-read-before.log` |
| After a software restart (V0) | 14 Dec 16:37–16:57 | `snap.sh` (decimal) | 198–227 MB available, 576–639 MB swap **free**, 13.5–20.8% busy | `private/tv-evidence/v0/*after-reboot*-proc.log` |

The TV runs close to full at rest. YouTube, Netflix, the browser and LG Home are preloaded.

## 4. LG Home's own cost

LG Home is `flutter-client -i com.webos.app.home`, preloaded through CRIU and kept alive by SAM. Every reading is
**Verified** on the TV.

| When | State | Resident | Swap | CPU | Unit and method | Evidence |
|---|---|---|---|---|---|---|
| 13 Dec 18:30–19:00 | various | about 6–32 MB | 16–35 MB | — | MiB, shell probe | `MEASUREMENTS.md`, `baseline/README.md` |
| 13 Dec 19:01 | in front | 32.4 MB | 16.2 MB | — | MiB, tv-mem | `baseline/00-stock-lg-home.json` |
| 13 Dec 18:50 – 22:14 | background | 6.4–36.1 MB | 11.9–39.7 MB | — | MiB, tv-mem | `baseline/01..07`, `native-bench/mem-*.json` |
| 14 Dec 11:14–11:15 | in front, median of 3 | 32.3 MB | 15.4 MB | 1.2% of a core | MiB, tv-mem | `native-v04/cmp-lghome-*.json` |
| 14 Dec 11:11–11:18 | behind web or native | 16.5–27.8 MB | 15.2–25.9 MB | — | MiB, tv-mem | `native-v04/cmp-web-*`, `cmp-native-*` |
| 14 Dec 13:16–13:32 (Stage 5) | preloaded, same process | 28–38 MB | 14–19 MB | 133 ticks in the 10 s after Home brings it forward; 10–17 ticks when quiet | kB / 1000, observer | `stage5/lifecycle-helper.log` |
| **14 Dec 15:07 (Stage 7), "the earlier reading"** | background, about 16 h uptime | **27.9 MB** (23.6 MB anonymous) | **28.4 MB** | 26 ticks in about 19–20 s, **about 1.3% of a core**; 11 threads | kB / 1000, shell | `stage7/lghome-cost.log` |
| 14 Dec 16:09 (V0 baseline) | background, about 17.4 h uptime | 22.4 MB | 34.7 MB | 27 ticks in 20 s (about 1.35%) | kB / 1000, `snap.sh` | `v0/...baseline-1-proc.log` |
| **14 Dec 16:37–16:57 (V0, after restarts)** | background, 2–4 min uptime | **14.6–18.8 MB** | **21.4–24.1 MB** | 19–20 ticks in 20 s, **about 1% of a core** | kB / 1000, `snap.sh` | `v0/*after-reboot1*`, `*after-reboot3*` |
| 14 Dec (V0) | in front after Home, or launched by SAM | 43.9 MB; 55 MB | — | — | kB / 1000 | `../native/system-replacement-feasibility.md` (doc only) |

How to read it:

- The split between resident and swapped memory moves a lot with memory pressure. The **sum** is steadier:
  - about 40–51 MiB across the 30 tv-mem snapshots on 13 Dec and on the morning of 14 Dec;
  - about 56–57 MB (decimal) after 16–17 h of uptime and many trips to the front;
  - 37–41 MB (decimal) after a fresh restart.
- So the V0 figures are lower because LG Home had just been restored from its CRIU image, not because anything changed
  it. The "28 MB + 28 MB" reading is one sample.
- "23.6 MB private" in `../native/system-replacement-feasibility.md` is the RssAnon field: anonymous pages, not strictly
  private.
- LG Home's time to the front: 0.31 s and 0.42 s after a Home press (14 Dec 13:13 and 13:23, `stage5/*-helper.log`).
- Bringing LG Home forward costs about 1.33 CPU-seconds (133 ticks).
- Storage: LG Home sits on the read-only system image, so nothing can be reclaimed without a firmware change.

## 5. Native app: memory

All figures are **Verified** on the TV unless marked "doc only", which means no raw log was kept.

| Build, date | State | RSS | Swap | Other | Method | Evidence |
|---|---|---|---|---|---|---|
| 0.4.0, 14 Dec 10:28 | fresh launch, Premiere | 41.9 MB | 0 | CPU 0.1% | tv-mem (MiB) | `native-v04/mem-native-fresh.json` |
| 0.4.0, 14 Dec 10:23 | idle in front | 49.1 MB | 0 | CPU 0.0% | tv-mem | `native-v04/mem-native-idle.json` |
| 0.4.0, 14 Dec 11:16–11:18 | 40–130 s after a cold launch | 32.6–33.4 MB (median 32.7) | 2.1–2.3 MB | CPU 0.0% | tv-mem | `native-v04/cmp-native-*.json` |
| 0.4.0, 14 Dec 10:30 | another app in front | **no process** | — | — | tv-mem | `native-v04/mem-native-background.json` |
| 0.4.0, 14 Dec | under LG's screensaver (Inactive) | 13.5 MB | 27.8 MB | — | `/proc` | `../native/home-replacement.md` Stage 0 (doc only) |
| 0.4.x, 14 Dec | per theme after focus moves | Diwan 35.8 (peak 45.7); Premiere 47.5–52 (peak 56.0–61.0, crossfade); Arena 54.8; Mirage 54.5 | — | **peak 62.5 MB** switching Premiere → Arena | in-app `usage` (VmRSS, VmHWM) | `../native/validation.md` (doc only) |
| 0.4.x, 14 Dec | 7 rounds of moves, 2.8 min | 42.8–48.4 MB, peak 58.3 | — | no growth | in-app `usage` | `../native/validation.md` (doc only) |
| 0.5.0, 14 Dec about 12:21 | Ambient Mode, drifting | 47.6–48.5 MB | 0 | — | in-app | `../native/home-replacement.md` Stage 2 (doc only) |
| 0.5.0, 14 Dec | Ambient Mode, still | 49.5–54.2 MB | up to 3.8 MB | — | in-app | as above (doc only) |
| 0.5.1, 14 Dec 13:25 | settled after a Home-key start | 42.1–44.5 MB (kB / 1000) | 0, then 1.9–2.3 MB once LG Home came forward | — | observer `cost` lines | `stage5/lifecycle-helper.log` |
| 0.5.1, 14 Dec 13:31:59 | Premiere, 61 s after start | VmRSS 45,264 kB | 0 | **PSS 39,994 kB** (anon 24,672, file 15,322); VmHWM 51,100 kB; RssFile 20,636 kB; 5.8 CPU-s since start | in-app `usage` | `stage6/cold-splash-run.log` |
| 0.5.1, 14 Dec 14:11–14:13 | after Home-key cold starts | 44.6–44.9 MB (kB / 1000) | 0 | — | observer | `stage6/cold-splash-helper.log` |
| 0.5.1, 14 Dec 16:09 (V0) | long idle in front, about 17 h uptime | 33.0 MB | 9.9 MB | — | `snap.sh` | `v0/...baseline-1-proc.log` |
| 0.5.1, 14 Dec 16:39 (V0) | 234 s after restart 1 | 41.0 MB | — | — | `snap.sh` | `v0/...after-reboot1-b-proc.log` |

Summary for Codex:

- The real app settles at **about 42–49 MB RSS** (Premiere) and **about 40 MB PSS**.
- The theme switch is the only measured breach of the 60 MB budget. It is a peak (VmHWM): both themes' images are alive
  during the crossfade.
- Under memory pressure the TV swaps part of Foyer out: 33 MB + 10 MB swap after a long idle.

## 6. Native app: start-up

### Marks

`run.log` records milestones in ms since process start:

- `main`: everything before Foyer's code, meaning the TV's app jail and dynamic linking of Qt;
- `app`, `bus`, `fonts`, `engine`;
- `loaded` and `home`: the theme's QML built;
- `firstFrame`.

After the first frame, "qml backdrop shown" marks the finished Home with its photo. Process start itself comes after
the TV's launch work, 0.27–0.60 s after a Home press (S6-09).

### Cold starts, by build

| Build, date | Runs | First frame | `main` | First frame minus `main` (Foyer's own share) | Content pack | Backdrop after first frame | Evidence |
|---|---|---|---|---|---|---|---|
| PoC compiled, 13 Dec 22:00 | 4 | 0.98–1.10 s (median 1.04) | — | — | — | finished 1.07–1.15 s (median 1.08) | `native-bench/launch-series2-cache-on.log` |
| 0.4.0, 13–14 Dec | 5 | 1415–1820 ms (**median 1705**) | 415–711 ms (0.4.0 and 0.5.0) | — | — | about 0.8 s | `../native/validation.md` (doc only) |
| 0.5.0, 14 Dec | 5 | 1526, 1562, 1569, 1661, 1837 ms | — | — | — | — | `../native/validation.md` (doc only) |
| 0.5.0, 14 Dec 12:37–13:08 | 6 | 1219–2183 ms (median 1680) | 274–803 ms (median 389) | 945–1407 ms (median 1237) | 71–132 ms | 832–881 ms (median 859) | `stage6/cold-splash-run.log` |
| 0.5.1, 14 Dec 13:10–14:13 | 20 | 1291–3211 ms (median 1822) | 320–812 ms (median 582) | 864–2498 ms (median 1277) | 67–205 ms (median 93) | 800–1636 ms (median 855) | `stage6/cold-splash-run.log` |
| 0.5.1 with pack cache, Stage 6 | 4 | — | — | median 1.14 s (before: 1.26 s) | 15–17 ms (before: 98–116) | — | `../native/home-replacement.md` "Cold start" (doc only) |
| 0.5.1, 14 Dec 16:58 and 17:05 (V0) | 2 | 1337 and 2264 ms | 411 and 1048 ms | 926 and 1216 ms | 17 and 16 ms (cache) | 869 and 939 ms | `private/dev-scripts/v0/run-pulled.log` |

Notes on the table:

- The 0.5.x rows from `cold-splash-run.log` mix CLI launches, relaunches with dev steps, `restore5` launches and
  Home-key launches. They were not a controlled series.
- The slowest, 3.21 s at 13:26:43, was a `restore5` launch.
- The medians and ranges for these rows were computed for this handover from the log lines (`start ... main at`,
  `first frame ... marks`, `pack`, `qml backdrop shown`).

### Where the time goes

Typical 0.5.1 start: about 1.8 s to the first frame. The phases below come from 28 starts of 0.5.0 and 0.5.1 on
14 Dec, in `stage6/cold-splash-run.log` and `run-pulled.log`, computed for this handover.

| Phase | Marks | Range | Median |
|---|---|---|---|
| The TV's app jail and the loading of Qt | process start → `main` | 0.27–1.05 s | 0.58 s (0.5.1) |
| Application object, platform set-up | `main` → `app` | 56–313 ms | 173 ms |
| Luna bus registration | `app` → `bus` | 7–17 ms | 10 ms |
| Fonts | `bus` → `fonts` | 34–131 ms | 64 ms |
| Services, content pack, QML engine | `fonts` → `engine` | 29–345 ms | 103 ms |
| Building the theme's QML (Home) | `engine` → `home` | 303–1129 ms | 477 ms |
| Scene graph, shaders, first frame | `home` → `firstFrame` | 256–731 ms | 368 ms |

How to read it:

- The time before `main` grows with system load: about 0.3–0.45 s on a quiet TV, and 0.7–1.05 s right after another
  app closes. The PoC reached `main` after 0.21–0.25 s in the jail. Outside the jail a program reaches `main` in 59 ms
  (P-11).
- Ambient Mode is now built on first use, not at start-up (480 → 408 ms of QML building, S6-10).
- Shaders compile on every start, because the TV's shader cache folder does not exist and the redirect stored nothing
  (S6-11).
- **Backdrop: about 0.85 s after the first frame.** It is decoded off the main thread, after focus settles.
- **Floor:** an empty QML screen in the PoC needed 0.86–0.95 s from launch to first frame (P-11). So the 1.3 s budget
  leaves about 0.4 s for Foyer's own scene.

### Home key to Foyer (record on Foyer, 0.5.1)

| Press | To Foyer in front | To first frame | Notes | Evidence |
|---|---|---|---|---|
| 14 Dec 13:15:38, 13:25 (Stage 5, 2 runs) | 2.40 s, 2.11 s | 2.49 s, 2.25 s | LG Home control: 0.31 s, 0.42 s | `stage5/lifecycle-helper.log`, `t1d-helper.log` |
| 14 Dec 14:11:52, 14:12:38, 14:13:26 (Stage 6) | 2.66, 1.78, 2.05 s | 2.74, 1.87, 2.16 s | process start +0.60, +0.32, +0.27 s; `main` 812, 570, 453 ms | `stage6/cold-splash-helper.log`, `cold-splash-run.log` |

## 7. Native app: frames and input response

| Build, date | Workload | Result | Method | Evidence |
|---|---|---|---|---|
| 0.4.0 before the baked scrim, 14 Dec morning | moves along Premiere's Featured row, 6.6 s runs | 31–45 frames over 33 ms per run | in-app `FrameStats` | commit 50a2116 (doc only) |
| 0.4.0 after the baked scrim | same | 0–3 frames over 33 ms per run | in-app | commit 50a2116 (doc only) |
| 0.4.x, 14 Dec | Arena tiles | 0 over 33 ms, worst 32.7 ms | in-app, 3–20 s runs | `../native/validation.md` (doc only) |
| 0.4.x | Mirage dock | 0, worst 26.7 ms | in-app | as above |
| 0.4.x | Diwan list | 0, worst 29.5 ms | in-app | as above |
| 0.4.x | Premiere | 0–3 over 33 ms per 3–7 s segment; worst 143 ms on a row's first visit; 0 with keys held | in-app | as above |
| 0.4.x | 7 rounds over 2.8 min | 1–2 over 33 ms per 20 s round; single spikes to 186 ms | in-app | as above |
| 0.5.0, 14 Dec | Ambient, drifting, 65 s | 3,918 frames (60 fps), none over 33 ms, worst 29.9 ms | in-app | `../native/home-replacement.md` Stage 2 (doc only) |
| 0.5.0 | Ambient, still, 65 s | 85 frames; one 113 ms frame per picture change (its GPU upload) | in-app | as above |

**Frame-time distributions.** The in-app counter reports the count, frames over 33 ms, the worst frame and key-to-frame
times per segment. It does not export a histogram, and no per-frame data of the real app was kept. Distributions
(p95) exist only for the web build and the PoCs (section 10).

**Input response (in-app, 0.4.x, 14 Dec).** Median time from key event to the next drawn frame:

- Premiere 14–24 ms;
- Arena 24.7 ms;
- Mirage 19.3 ms;
- Diwan 8.2 ms.

Each theme had 6–43 presses. This excludes the remote, the input driver and the panel. A 60 fps camera test was
planned but never done. Source: `../native/validation.md` (doc only).

**Theme and direction switching.**

- The PoC needed 12–43 ms to the next frame, with a crossfade worst of 38 ms and an RTL switch of 31 ms (P-12).
- In the real app, the switch from Premiere to Arena peaked at 62.5 MB.
- No switch timing of the real app was kept.

## 8. Native app: CPU, idle and Ambient Mode

| Build, date | State | CPU | Method | Evidence |
|---|---|---|---|---|
| 0.4.0, 14 Dec | idle on Home | 0.0% (three runs); 0.1% just after start | tv-mem | `native-v04/cmp-native-*.json`, `mem-native-fresh.json` |
| 0.5.1, 14 Dec 13:25 | first 10 s after a Home-key start | 307 ticks = 3.07 CPU-s (system 32.7% busy, against 20.4% when LG Home comes forward) | observer | `stage5/lifecycle-helper.log` |
| 0.5.1 | next 10 s (pictures, app list) | 176 ticks | observer | as above |
| 0.5.1 | settled | **0 ticks in 20 s** | observer | as above |
| 0.5.1, 14 Dec 14:11–14:13 | three Home-key starts | 310, 315, 327 ticks, then 191, 197, 216 ticks (system 32.8–44.6% busy) | observer | `stage6/cold-splash-helper.log` |
| 0.5.1, 14 Dec 13:31 | 61 s after start | 5.82 CPU-s since process start | in-app `usage` | `stage6/cold-splash-run.log` |
| 0.5.0, 14 Dec | Ambient, drifting | 11.2% of a core | in-app | Stage 2 (doc only) |
| 0.5.0 | Ambient, still, before the fix | 2.2% | in-app | as above |
| 0.5.0 | Ambient, still, after the fix | **0.45%** | in-app | as above |

**Ambient Mode behaviour (0.5.0 and 0.5.1).**

- The TV asks about 1 s before its saver would start: 3 minutes after the last real input. Foyer showed Ambient Mode
  23 ms after holding the saver.
- Pictures drift for 5 minutes, then stay still.
- In the Stage 6 session the saver was held 9 times over 24 minutes (12:43:59–13:07:59), and 5 times later
  (13:35:59–13:47:59), with no failure (`stage6/cold-splash-run.log`).
- A multi-hour hold has not been measured.

## 9. Resource release (`memoryReclaim`)

| Build, date | Event | Result | Evidence |
|---|---|---|---|
| PoC compiled, 13 Dec | another app or input comes forward | `close` with `memoryReclaim` 160–440 ms after the hand-off; state saved and exit in 3–17 ms; killed about 1 s later if the close is ignored | `NATIVE_ARCHITECTURE.md` "Lifecycle" |
| 0.4.0, 14 Dec 10:30 | another app in front | no Foyer process | `native-v04/mem-native-background.json` |
| 0.5.x, 14 Dec | every other app launch (7 of 7) | closed; "state saved, exiting"; exit 0 | `../native/home-replacement.md`; `stage6/cold-splash-run.log` |
| 0.5.1, 14 Dec 17:03:33 (V0) | LG Content Store opened | closed within a second | `private/dev-scripts/v0/run-pulled.log` |
| Web 0.3.0, 13 Dec | YouTube opened | closed (not running 30 s later); LG Home in front does not close it | `MEASUREMENTS.md`, `baseline/README.md` |

Consequence: Foyer uses no memory, CPU or network while a game, an input or another app is in front. The price is a
cold start on every return.

## 10. Web build 0.3.0 (the fallback)

| Date, build | Measure | Value | Method | Evidence |
|---|---|---|---|---|
| 13 Dec, interim | IPK and install | 32.7 MB; 19 s | ares | `MEASUREMENTS.md` |
| 13 Dec, interim | cold start | first paint 2.32 s, first content 3.24 s, load 3.38 s | Navigation Timing (from page navigation) | `MEASUREMENTS.md` |
| 13 Dec, interim | process memory; JS heap | 30,416 kB; 9.5 MB | `ares-device -r -id`; `performance.memory` | `MEASUREMENTS.md` |
| 13 Dec, interim | idle | 60.3 fps, p95 16.7 ms | rAF sampling | `MEASUREMENTS.md` |
| 13 Dec, interim | 4 moves right | median 16.7 ms, p95 83 ms, max 367 ms | rAF | `MEASUREMENTS.md` |
| 13 Dec, 0.3.0 (34.5 MB IPK) | cold start after install | first paint 1.88 s, **first content 2.76 s**, load 3.34 s | Navigation Timing | `MEASUREMENTS.md` |
| 13 Dec, 0.3.0 | start after YouTube | first paint 1.46 s, **first content 2.05 s** | Navigation Timing | `MEASUREMENTS.md` |
| 13 Dec, 0.3.0 | memory | 38 MB after start; 69 MB after browsing | `ares-device -r -id` | `MEASUREMENTS.md` |
| 13 Dec, 0.3.0 | moving, 4 presses | **35–46 fps** (17–38 before the fixes); worst 100–150 ms (outliers to 630 ms) | rAF | `MEASUREMENTS.md` |
| 13 Dec | diagnostics | all transitions off 58–59 fps; hero and backdrop hidden 51–54 fps | rAF | `MEASUREMENTS.md` |
| 13 Dec | style cost | one custom-property change 21–35 ms; recalculation per move 46 → 11.5 ms | DevTools | `MEASUREMENTS.md` |
| 13 Dec 18:50 | idle CPU before be8e5bd | **91.5%** of a core (browser process 72.3%, renderer 19.2%) | tv-mem | `baseline/01-foyer-front-idle.json` |
| 13 Dec 18:54 – 20:46 | idle CPU after be8e5bd | **0.1%** | tv-mem | `baseline/03-foyer-idle-fixed.json`, `07-web-foyer-settled-idle.json` |
| 13 Dec 20:43 | one drift pass after the remote rests | about 94% of a core, plus surface-manager 26% | tv-mem | `baseline/06-web-foyer-front-idle.json` |
| 13 Dec 20:43–20:46 | 7 right and 7 back, 250 ms apart, 3 runs | **15.4 / 16.0 / 25.5 fps**; p95 83–150 ms; worst 233–700 ms; 20–25 frames over 50 ms | `tools/tv.mjs frames` | `baseline/README.md` |
| 13 Dec | motion off (temporary) | 47.0 and 38.7 fps; 7–12 stalls, worst 233 ms | as above | `baseline/README.md` |
| 13 Dec | resident memory | 3 WebAppMgr processes 59.8–71 MB plus about 37–38 MB swap; Foyer's own share about 44–53 MB | tv-mem | `baseline/README.md`, `06`, `07` |
| 14 Dec 11:11–11:12 | median of 3 | web engine 92.0 MB (top-20 list) or 94.5 MB (all WebAppMgr); +37 MB over LG Home alone; 0.3% CPU; 133.5 MB free | tv-mem | `native-v04/cmp-web-*.json` |

## 11. Native against web: the comparisons

Only these comparisons were run on the same TV in the same session with the same method.

**N-03 (14 Dec 11:11–11:18, median of 3, `tv-mem.mjs`, MiB):**

| | LG Home only | Web 0.3.0 | Native 0.4.0 |
|---|---|---|---|
| Free memory | 160.0 MB | 133.5 MB (−26.5) | 141.3 MB (−18.7) |
| Swap used | 416.7 MB | 402.5 MB | 419.7 MB |
| Launcher memory | 32.3 MB + 15.4 MB swap | +37 MB over the WebAppMgr baseline | 32.7 MB + 2.2 MB swap |
| Launcher CPU at rest | 1.2% | 0.3% | 0.0% |
| System busy | 14.4% | 14.6% | 16.6% (other processes) |

**P-01 (13 Dec 20:41–20:46):** the QML PoC against web 0.3.0, with the same 14-press pattern.

- Frame rate: 60 fps against 15–26 fps.
- Worst frame: 27–37 ms against 233–700 ms.
- Memory: 30.5–40 MB against Foyer's web share of 44–53 MB.

**P-07 to P-09 (13 Dec about 22:00):** the same scene as compiled, helper and web.

- Finished screen: 1.08 s, 1.22 s and 3.95 s.
- 60 s soak: 0, 0 and 69 frames over 33 ms; CPU 18.6%, 17.1% and 101%.
- Memory: 40.7 MB; 57.0 MB; +37 MB idle and +65 MB scrolling over WebAppMgr's baseline.

**Reading.**

- Native is decisively smoother.
- For start-up, the only like-for-like figures are the PoC scene's: 1.08 s against 3.95 s.
  - The real native app takes 1.7–1.8 s (median) from process start to its first frame.
  - The web build takes 2.0–2.8 s to first content, counted from page navigation, after WebAppMgr's own launch work.
  - The starting points differ, so no ratio is given.
- Its memory saving is modest: about 8 MB of free memory against the web build.
- Neither beats LG Home's 0.3–0.4 s to the front, because LG Home is preloaded.

## 12. Helper observer (Stage 3, not active)

| Variant, date | Resident | Own | Swap | CPU | Evidence |
|---|---|---|---|---|---|
| Separate program, no bus, 15 min (14 Dec 12:17:33–12:32:33) | 1.21–1.49 MB | — | 0.26 MB | 0.657 s in 900 s (0.07%) | `native-v05/helper-observe-*.log`, `stage6/cold-splash-helper.log` |
| In Foyer's executable, at start | 6.4 MB | 0.9 MB | 0 | 0.06 s to start | `../native/home-replacement.md` "Observer results" |
| In Foyer's executable, after 1–3 min | 2.4–2.6 MB | 0.1 MB | 0.8–0.85 MB | 5 ms a minute (0.008%) | as above; logs show 1.86–2.57 MB |

Relay mode was never run, so it has no figures.

## 13. GPU limitations

- **Not measurable.** The graphics device exposes no memory counters, the app holds no shareable buffers, and the
  PowerVR driver's accounting cannot be read from the Developer Mode shell. Source: `NATIVE_ARCHITECTURE.md`,
  "60 seconds of continuous scrolling".
- **Estimate (Inferred, not measured):**
  - about 8 MB of texture per 1080p backdrop, and 5 MB for ten 480×270 tiles;
  - a crossfade holds two backdrops.
- RSS does not include GPU memory. This is one reason the free-memory gap (section 11) is smaller than the RSS figures
  suggest.
- **What the GPU limits, measured indirectly.**
  - The web build stalls when compositing full-screen layers (W-03). The native app's full-screen scrim pass cost
    31–45 slow frames per run until it was baked into the image (N-01).
  - A new picture's first frame (its upload to the GPU) takes 113–115 ms in Ambient Mode.
- **Image decoding** (CPU, off the main thread):
  - each Premiere backdrop is decoded and cropped to 1920×1080 and the theme's scrim is baked in;
  - this took **107–379 ms, median 119 ms, 90th percentile 139 ms**, over 77 decodes (0.5.0 and 0.5.1, 14 Dec);
  - evidence: the `backdrop N ms` lines in `stage6/cold-splash-run.log` and `private/dev-scripts/v0/run-pulled.log`;
  - the backdrop waits 450 ms for focus to settle before decoding (N-01).

## 14. The whole TV after restarts (V0)

One reading per restart, 2–2.5 minutes after boot. Decimal MB, from `snap.sh`.

| Restart | LG Home | Available | Swap free | CPU busy, all cores (20 s) | Evidence |
|---|---|---|---|---|---|
| 1, preload on (149 s) | preloaded | 220 MB | 592 MB | 20.8% | `v0/2026-12-14T14-37-34-776Z-after-reboot1-proc.log` |
| 2, preload off (141 s) | absent | 227 MB | 639 MB | 13.5% | `v0/2026-12-14T14-42-55-772Z-after-reboot2-proc.log` |
| 3, restored (118 s) | preloaded | 198 MB | 576 MB | 14.2% | `v0/2026-12-14T14-56-50-056Z-after-reboot3-restored-proc.log` |

These are **single readings, not a controlled comparison.** The other preloaded apps and the moment of reading differ
between rows, so the difference between rows is not a measurement of LG Home. Other V0 timings:

- The TV answered the tools 54–60 s after each restart.
- The preload manager started at 67–69 s, and LG Home at 80–82 s.

## 15. Invalidated or non-comparable measurements

| Figure | Problem | Use instead |
|---|---|---|
| PoC start 1.08 s, 40.7 MB, 60 fps soak (P-07 to P-09) | The PoC scene is a subset: one row, no theme engine, no data, no hero. **Not the final app.** | Real app: 1.68–1.82 s median first frame, 42–49 MB settled, Premiere slow frames |
| QML PoC "first pixels at most 0.59–0.76 s" (P-01) | Process start was derived from whole-second boot time, so these are upper bounds off by up to 1 s. They also predate the marks. | P-07 (harness-timed) for PoCs; `run.log` marks for the app |
| Web "35–46 fps while moving" (README, CHANGELOG, feature matrix) | Four-press pattern, before be8e5bd. The later 14-press pattern on the same build gave 15–26 fps. The two patterns differ, so the figures are not comparable, and the public figure is the optimistic one. | Quote both, with their patterns |
| Web memory: 30 MB, 38 MB, 69 MB | `ares-device -r -id` reports a different quantity from `/proc` RSS | `/proc` figures: 59.8–71 MB for 3 processes, or +37 MB over the WebAppMgr baseline |
| Web engine "92.0 MB" (validation table) | Summed from tv-mem's top-20 list; the full WebAppMgr group is 94.5 MB (57.2 MB with LG Home only) | The difference, +37 MB, is the same either way |
| LG Home "28 MB + 28 MB + 1.3%" | One reading (15:07) after about 16 h of uptime. Others the same day: 22.4 + 34.7 MB; 32.3 + 15.4 MB in front. | The sum (about 56 MB late on 14 Dec; 37–41 MB after a restart) and the range in section 4 |
| V0 whole-TV rows | Single readings; other preloaded apps differ between restarts | Not a measurement of LG Home's cost |
| Any "MB" mixed across tools | MiB (tv-mem) against decimal MB (observer, `snap.sh`, Stage 5 to 7); 2.4% apart | Convert before comparing |
| Native 0.4.0 RSS: 32.7 MB (cmp) against 41.9 MB (fresh) and 49.1 MB (idle) | The same build at different moments and memory pressure. In `cmp`, 2.2 MB had been swapped out. The cause of the spread was not investigated. | Report RSS plus swap, the state and the time since launch |
| Scripted runs longer than 3 min | LG's screensaver starts 3 min after the last **real** remote press. Synthetic keys do not reset it. Snapshots during the saver include its 16–27% CPU (for example `baseline/01..04`, `07`). | Keep scripted runs under 3 min, or have the owner press keys |
| "Background" measurements of Foyer | There is no Foyer process in the background (`memoryReclaim`) | Measure the next cold start instead |
| First launch after a reinstall | The QML disk cache is empty, so the start is slower (0.5.0: 1661 and 1837 ms) | Discard it, or label it |
| `restore5` and dev-step launches | They do extra Luna work during start (13:26:43: 3.21 s) | Use plain or Home-key launches |
| Web snapshot `baseline/06` | Taken during a drift pass (WebAppMgr 76%) | `07` (settled) for idle |
| `native-v04/cmp-web-3.json` | The WebAppMgr browser process was at 97.8% (a drift pass); system 62.5% busy | The median of 3 absorbs it |
| Stage 5 and 6 "restore verified" | Not a performance figure, but readings that looked verified were wrong (the Home record) | See 06, correction |
| Cold start "1.26 → 1.14 s" and "Ambient 480 → 408 ms" (S6-10) | The "after" runs are not in the saved logs. The "before" median cannot be reproduced exactly from `cold-splash-run.log` (about 1.28 s from the candidate runs). | Treat as doc-only. V0's two cached starts (926 and 1216 ms own share) agree in size. |

## 16. Benchmark scripts and raw results

### In the repository

| Script | What it measures | How to run |
|---|---|---|
| `tools/tv-mem.mjs` | Free memory, swap, and per process RSS, swap and CPU over a window, from `/proc` in the Developer Mode shell (read-only). Groups: LG Home, Screensaver, Web engine, YouTube, surface-manager. | `node tools/tv-mem.mjs <device> --secs 10 --label <name> --json <file>` |
| `tools/tv.mjs` | Web app through the DevTools inspector: `timing` (Navigation Timing), `frames` (rAF frame times), `keys`, `eval`, `shot`, trace | `node tools/tv.mjs <device> frames ...` |
| `native/tools/tv.mjs` | Native app: `install`, `launch`, `close`, `dev` (test steps; needs a development package built with `--dev`), `log`, `mem`, `pull` (for example `run.log`), `home on/off`, `remove`. `home on` activates trial mode, which is **not approved**. | `node native/tools/tv.mjs <device> dev "wait:500,fstart,right,right,fstop,usage"` |
| `native/src/core/FrameStats.h` | In-app frame counter: frames, frames over 33 ms (gaps over 250 ms count as idle), worst frame, key-to-frame time | dev steps `fstart` and `fstop` |
| `native/src/platform/Host.cpp` (`usage`) | VmRSS, VmHWM, VmSwap, RssAnon and RssFile, PSS from `smaps_rollup`, threads, CPU ms | dev step `usage` |
| `run.log` marks | `main`, `app`, `bus`, `fonts`, `engine`, `loaded`, `home`, `firstFrame`; `backdrop N ms`; `pack` | `native/tools/tv.mjs <device> pull run.log <out>` |
| `native/helper/` (`cost` lines) | System busy, LG Home and Foyer ticks, RSS and swap, free memory, in 10 s windows after a Home press | Only through the observer (Stage 3); not active |

### Private, local only (`private/dev-scripts/`)

- `compare.sh` and `cmp-summary.mjs`: the median-of-3 comparison of LG Home, web and native (N-03). Raw results are in
  `native-v04/cmp-*.json`.
- `coldstart.mjs`: Home-key cold starts, N times (S6-09). **It writes the Home record**, with the Stage 5 safeguards.
  - The 0.5.1 on the TV restores in the non-durable form.
  - Run it only with the owner's approval, and only with a build that contains 6ba8225.
- `stage5-lifecycle.mjs`: the Stage 5 lifecycle run. It also writes the Home record.
- `removaltest.mjs` and `removaltest2.mjs`: a scheduled entry from a removed test copy (S6-08). They install and remove
  an app and create entries.
- `frames.mjs`: turns `native/tools/tv.mjs dev` output into per-segment slow-frame reports.
- `memsnap.sh`: one line of LG Home pid, free memory and swap.
- `tvsh.mjs`: runs one read-only command in the developer shell.
- `lunacalls.mjs`, plus the call lists in `v0/*.txt`: Luna calls made by Foyer (dev step `luna`).
- `v0/`:
  - `v0.mjs`: `snap` is read-only; `apply` and `restore` change the preload policy and the record.
  - `snap.sh`, `bootwatch.sh`, `monitor.sh`, `waitup.mjs`, `shot.mjs`.
  - `run-pulled.log`: Foyer's log from V0.
- `launch-web.mjs`, `ares.mjs`: helpers.
- `shoot.sh`, `shoot2.sh`: desktop Chrome captures, not the TV.

### Private archive (`private/archive/`)

- `foyer-native/`: the compiled PoC's source and `build.sh`.
  - Launch parameter `mode`: `scene`, `probe`, `probe2`, `theme`, `blank` or `launcher`. Parameter `bench`: `short` or
    `soak`.
  - Its README's relative paths predate the archive move.
- `foyer-launcher/`: the timing harness (`com.foyer.launcher`).
- `foyer-qmlpoc/`, `foyer-qmlpoc-listener.js` (the temporary local listener used in P-01), `foyer-helperpoc/`,
  `foyer-webpoc/`, `foyer-lunaprobe/`, `foyer-webprobe/`.
- `bench-out/`: the PoC IPKs plus the same raw JSON and logs as `private/tv-evidence/native-bench/`.

### Raw results

| Folder (under `private/tv-evidence/`) | Contents |
|---|---|
| `MEASUREMENTS.md`, `STATUS.md`, `baseline/` | Web build: timing, frames, memory, idle CPU, the P-01 head to head (`00`–`07` JSON) |
| `LUNA_ACCESS.md`, `luna-probe-raw.log` | P-02 to P-06 |
| `NATIVE_ARCHITECTURE.md`, `native-bench/` | P-06 to P-11: launch series, soak frames, floor, memory JSON |
| `native-themes/` | P-12 screenshots |
| `native-v04/` | N-02, N-03 JSON; screenshots |
| `native-v05/` | Stage 1 to 3 logs and screenshots |
| `stage5/`, `stage6/` | Stage 5 and 6 logs; `cold-splash-run.log` is the fullest native `run.log` (26 starts) |
| `stage7/` | Read-only study readings, including LG Home's cost |
| `v0/` | Stage V0 proc and Luna readings, boot watches, screenshots |

**Not kept as raw data** (only in documents or commit messages):

- the 0.4.0 and 0.5.0 five-launch series;
- the per-theme frames and memory, the 62.5 MB peak, the input latency and the long session;
- the Stage 2 Ambient cost windows;
- the Stage 6 "after" cold starts;
- the V0 absence readings at 128, 456, 673 and 697 s, and the 727 s idle-app launch (55 MB);
- LG Home's 43.9 MB in front, and the Store's 86 s and about 50 MB.

The likely cause is that Foyer's `run.log` on the TV was overwritten before it was pulled. When these are re-measured,
pull `run.log` straight away.

## 17. Not measured

Each item below has no measurement:

- a 60 s frame run per theme;
- a 2-hour session;
- a camera test of the cold start and the key response;
- standby and wake;
- cold boot;
- the Magic Remote pointer;
- HDMI 2 and 3;
- PS5 and Game Mode during play;
- network use at rest;
- Ambient Mode for hours;
- GPU memory;
- the cold start of the web build and of LG Home under `tv-mem` (only the Home-key timings in section 6 exist);
- the package size of 0.5.1 without a content pack.

The list and its procedures are in `../native/validation.md`.
