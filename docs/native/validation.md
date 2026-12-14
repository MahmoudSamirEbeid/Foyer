# Native Foyer: validation on the TV

## Final TV cleanup

14 Dec 2026. Development and testing ended at the owner's request. This supersedes the installation instructions and earlier status below.

- Before removal, both launcher profiles pointed to LG Home. The Home setting was explicitly null, membership unchanged, preload enabled, last-app policy `idleApp` and `disableHome` false. No setting needed another write. The Stage 5 journal was empty, the trial was off and both recovery activity names were absent.
- Closed native Foyer and confirmed LG Home was running. The webOS uninstaller removed the web and native packages. Exactly those two entries disappeared. The five prototypes were already absent.
- Subsequent checks found no Foyer ID in the developer application list, no matching process or helper, and no Foyer-named application, package, service, data or cache path in developer storage. The known temporary capture was absent. The owner confirmed that pressing Home opened a responsive LG Home.
- The checks cannot certify individual records in shared web storage or inaccessible system locations. No shared cache was cleared. Developer Mode, unrelated apps, accounts and settings were left alone. The local recovery archive passed its SHA-256 check.

These checks decide whether the native app may replace the web build. Every result is measured on the reference TV
(LG 55NANO80T6A, webOS 25, firmware 33.31.75). A check with no measurement says **not measured**. Results are never
estimated. A regression is recorded as measured, next to the budget it misses.

The web build (`io.github.mahmoudsamirebeid.foyer`) stays installed throughout as the fallback. The native build
installs under its own ID (`io.github.mahmoudsamirebeid.foyernative`), so either can be removed without affecting the
other.

## T1 update · 14 Dec 2026

**Verified** one same-version native 0.5.1 reinstall retained the inactive trial file byte for byte. This does not establish retention across removal, version changes or Developer Mode expiry. See [T1](system-replacement-feasibility.md#t1-follow-up-14-dec-2026).

## Initial backdrop experiment · 14 Dec 2026

**Verified** on native 0.5.1 development builds, private v2 pack, same saved view. Three CLI process launches per variant after an initial launch, closing Foyer between runs. The baseline preceded the T2 restart. Both variants followed it with preload restored. Timing uses the first-frame mark and the log timestamps of that mark and the last backdrop promotion. Promotion starts the fade. It does not measure final pixels on screen.

| Variant | First frame ms | First frame to last promotion ms | Decodes per launch |
|---|---|---|---|
| Existing 450 ms debounce | 1124.8, 1077.5, 943.7 | 878, 890, 935 | 1, 1, 1 |
| Immediate first request, rejected | 1277.5, 967.7, 1076.4 | 933, 893, 854 | 2, 2, 2 |
| Skip first delay when apps are ready | 993, 1001.7, 1003 | 448, 470, 421 | 1, 1, 1 |

Median delay fell from 890 to 448 ms. Median process start to promotion was 1441 ms in the retained build. This still exceeds 1300 ms before fade completion. No five-run Home-key result, frame or memory certification, or per-theme comparison from this experiment. Navigation retains 450 ms. Local logs in `private/tv-evidence/t1/` (read-base, read-fast, read-ready).

## Tools

- `node tools/tv-mem.mjs <device> --secs 10 --label <name> --json <file>`: free memory, swap, and the resident memory,
  swap and CPU of each process over a window. It is read-only.
- The native app's log (`run.log` in its data folder): start-up milestones in milliseconds since the process started
  (`main`, `app`, `bus`, `fonts`, `engine`, `loaded`, `home`, `firstFrame`), every refused Luna call, and frame
  statistics from the in-app counter.
- A stopwatch video at 60 fps where the screen is the only source of truth: cold start to a finished Home, and key
  press to response.

## Comparison of set-ups

Each set-up was measured three times with `tv-mem.mjs` (10 s windows, about 40, 85 and 130 s after a cold launch of
the set-up's launcher, before LG's 3-minute screensaver), on 14 Dec 2026. The order kept an app in front throughout.
The table gives the median of the three runs.

| Set-up | Free memory (MemAvailable) | Swap used | Launcher resident memory | Launcher CPU at rest | System CPU busy | Cold start to Home |
|---|---|---|---|---|---|---|
| LG Home only | 160.0 MB | 416.7 MB | LG Home 32.3 MB (+15.4 MB swapped) | 1.2% | 14.4% | not measured |
| Foyer web 0.3.0 | 133.5 MB | 402.5 MB | web engine 92.0 MB in all (54.8 MB with LG Home only, so about +37 MB for Foyer) | 0.3% | 14.6% | not measured |
| Native proof of concept | measured earlier: see `docs/native/architecture.md` | | 40.7 MB | 0.0% | | 1.08 s |
| Native 0.4.0, Premiere Home | 141.3 MB | 419.7 MB | 32.7 MB (+2.2 MB swapped) | 0.0% | 16.6% | 1.71 s to the first frame (median of 5) |
| Native 0.5.0 plus the helper's read-only observer | not measured | not measured | Foyer as above; helper 2.4–2.6 MB, of which 0.1 MB its own (6.4 MB at start) | helper 0.008% | not measured | as native 0.5.0 |
| Native with the helper relaying Home (needs approval) | not measured | not measured | not measured | not measured | not measured | not measured |
| Native 0.5.1 as the Home key's app (Stage 5 test, restored) | 145.7 → 160.6 MB in the 10 s after Home with LG Home; 150.7 → 186.7 MB with Foyer | not measured | Foyer 42–45 MB while open, none once another app opens; LG Home stays (28–38 MB, +14–19 MB swapped); no helper | Foyer 0 ticks in 20 s, settled | 32.7% in the 10 s after Home (LG Home: 20.4%) | 2.11 s and 2.40 s from the Home press to Foyer in front |

How to read it:

- LG Home stays resident in every set-up (24–32 MB, about 1.2% of a core): the TV keeps it alive.
- Against LG Home alone, native Foyer takes about 19 MB of free memory and the web build about 27 MB. That gap is
  smaller than the resident figures suggest: resident memory does not count GPU memory, and both launchers draw a
  full-screen picture. Free memory also swings by up to 65 MB between runs (for example while the TV's preloaded
  Netflix process wakes), which is why the median is reported.
- System CPU is mostly the TV's own audio and picture services (about 12% of one core). Foyer itself used 0.0%;
  the higher figure in the native row comes from other processes.
- Cold start for the web build and LG Home was not measured in this run.

## Checklist

Results are from native 0.4.0 on 13–14 Dec 2026 unless a row says otherwise. Native 0.5.0 (14 Dec 2026) adds the
Home key inside Foyer, Ambient Mode and the helper's observer; its rows say so.

| Area | Procedure | Passes when | Result |
|---|---|---|---|
| Cold launch | Close Foyer, launch it 5 times from the app list | Median ≤ 1.3 s to a finished Home; the view is restored | **Fails the budget.** 0.5.0: first frame 1526, 1562, 1569, 1661 and 1837 ms (the last two were the first launch after a reinstall). 0.4.0: first frame 1415, 1622, 1705, 1725 and 1820 ms on five cold launches (median 1705 ms; the proof of concept took 1.08 s). The marks show where: Qt's libraries are loaded and linked before `main` (415–711 ms), the theme's QML is built by 1.07–1.39 s, and the first frame follows about 0.4 s later. The backdrop photo appears about 0.8 s after the first frame. View restored: yes. Not yet measured from the app list with a camera. |
| Lifecycle | Launch an app from Foyer, press Back, then Home | Foyer returns to the same row and item; the log shows `close` and the state saved before exit | **Partly measured.** When another app launches, SAM closes Foyer at once (`memoryReclaim`); the log shows `close`, "state saved, exiting" and exit 0; the next launch restores the row and item. Back and Home from a launched app: not measured. |
| State restoration | Change theme, language and row; close Foyer; open it | All three are restored | **Partly measured.** Row and focused item: restored. Theme is saved when it changes; its restore after a cold start and the language: not measured. |
| Home key inside Foyer (Stage 1) | Home on the remote's input device while Foyer is in front; then three quick presses | Foyer stays in front and goes to the top of Home; three presses open LG Home | **Passes (0.5.0, injected on the remote's own device).** Foyer stayed active and LG Home did not open; three presses 0.4 s apart opened LG Home. A real remote press and a long press: not measured. |
| Ambient Mode (Stage 2) | No input for 3 minutes with Foyer in front | Foyer's Ambient Mode instead of LG's screensaver; Back returns to the same row | **Passes (0.5.0).** The TV asked at 3 min 13 s, Foyer held its saver back and showed Ambient Mode 23 ms later; Back returned to the focused row. 65 s windows: drifting pictures 60 fps, worst frame 29.9 ms, 11.2% of one core; still pictures (after 5 minutes) 0.45% of one core, one 113 ms frame at each picture change. Resident 47.6–54.2 MB. The first run failed (Foyer not seen as active after a reopen) and was fixed. Hours-long hold: not measured. |
| Standby and wake | Standby with Foyer in front, wake after 1 min, 10 min and 1 h (Quick Start+ on and off) | Foyer or the last input returns; the remote works; no LG Home flash; no stuck process | not measured (needs the owner's remote) |
| Cold boot | Unplug for 30 s, power on | The TV behaves as today (LG Home or the last input); nothing of Foyer is left running | not measured |
| Input latency | Video of 20 arrow presses | Response within 2 frames (33 ms) of the press on screen | **In-app only.** Key to the next drawn frame, median: Premiere 14–24 ms, Arena 24.7 ms, Mirage 19.3 ms, Diwan 8.2 ms (6–43 presses each). The camera test: not measured. |
| Magic Remote | Pointer hover, click and scroll over every row; wheel; Back; long press | Focus follows the pointer; clicks open; nothing is stuck | not measured |
| Long session | Foyer in front for 2 h, then 200 scripted focus moves | Resident memory grows ≤ 5 MB; no frame over 50 ms | **Partly measured.** 7 rounds of scripted moves over 2.8 min: resident 42.8–48.4 MB, peak 58.3 MB, no growth; 1–2 frames over 33 ms per 20 s round, with single spikes up to 186 ms (likely swap-in under system memory pressure). LG's screensaver starts 3 min after the last real remote press, so a 2 h scripted run needs the owner present or Stage 2 (screensaver deferral, needs approval). |
| HDMI | From Foyer, open HDMI 2 and HDMI 3 (never HDMI 1), return | The input opens; Foyer has no process while the input is in front | not measured |
| PS5 and Game Mode | The owner plays for 30 min; `tv-mem.mjs` before and after | No Foyer process, no CPU and no network from Foyer during play; Game Mode, HDR and audio unchanged | not measured during play. Foyer is closed by the TV whenever another app launches (measured), so no Foyer process can run during play. |
| Resource release | After each of the above, list processes | No `foyer` process unless Foyer is in front | **Passes where measured:** no `foyer` process after another app launched. |
| Frame rate | In-app counter over 60 s of focus moves on each theme | 60 fps; no frame over 33 ms | **Mixed.** Arena tiles: 0 frames over 33 ms (worst 32.7). Mirage dock: 0 (worst 26.7). Diwan list: 0 (worst 29.5). Premiere: 0–3 frames over 33 ms per 3–7 s segment, worst 143 ms on the first visit to a row; 0 when keys are held. Runs were 3–20 s, not 60 s. |
| Memory per theme | Resident memory after focus moves, from the in-app counter | ≤ 60 MB peak | Diwan (fresh launch) 35.8 MB, peak 45.7 MB. Premiere 47.5–52 MB, peak 56.0–61.0 MB (crossfade). Arena 54.8 MB. Mirage 54.5 MB. **Peak 62.5 MB** while switching from Premiere to Arena: over the budget by 2.5 MB. |
| Refused calls | Read the log after a full session | Every refused Luna call is listed with its error; none breaks the screen | 0.4.0: `preloadmanager/getPreloadPolicy` (`not privileged`), from the read-only probe; under 0.5.0 the same call answered. 0.5.1, Stage 5: `applicationManager/setDefaultApp` (`Denied method call "setDefaultApp" for category "/"`); nothing changed. The screen was unaffected. |
| Home key as a system setting (Stage 5) | Each of three settings: original read and kept in a journal, written back unchanged, test value written, read back, restored | Every value reads back as the TV's own afterwards; the restore works from the time limit, from Foyer's start and without the journal | **Passes, with a correction.** `lastAppHandlerPolicy` and `disableHome` restored exactly. The Home record only read back as restored: written without `"home"`, the stored value came back at the next restart (found in Stage V0, 14 Dec 2026; the restore now writes `"home": null`, verified across a restart). Home record on Foyer: Home over another app started Foyer (2 of 2, `launchType "homeKey"`); with LG Home in front, Home did nothing, as with the TV's own record. Details in `home-replacement.md`, Stage 5 |
| Cold start (Stage 6) | Home press with the record on Foyer; cold starts after opening the web app; marks from Foyer's log | Foyer's own share falls and nothing of Foyer stays running | **Better, modestly.** Home to Foyer in front 1.78–2.66 s. Of that, 0.27–0.60 s is the TV's launch and 0.45–0.81 s the TV's app jail before `main`. Foyer's own share, median, 1.26 → 1.14 s: content pack cached, 98–116 → 15–17 ms; Ambient built on first use, 480 → 408 ms. Shaders still compile on each start (the TV's shader store folder does not exist). |
| Trial mode and recovery (Stage 6) | On → lease fires with Foyer closed → next start puts the record back → off; `tv.mjs home off`; a scheduled entry from a removed test copy | The record is the TV's own after each off; the lease works without Foyer running | **Passes** with a lease that was not stored, except that each off restored the Home record without `"home"`, which is not durable (corrected in Stage V0: the restore now writes `"home": null`; not yet run on the TV). A stored lease across a restart and Developer Mode expiry, and the crash guard, are still to test (attended trial) |

## Safety during validation

- Only Foyer's own apps are launched, closed or installed. No other app's state is changed.
- HDMI 1 is never selected by a script.
- No setting is written unless the step names it and the owner approved it.
- During gaming, only measurements the owner asked for run.
- Every script stops only the processes it started.
