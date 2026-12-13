# Native Foyer: validation on the TV

These checks decide whether the native app may replace the web build. Every result is measured on the reference TV
(LG 55NANO80T6A, webOS 25, firmware 33.31.75). A check with no measurement says **not measured**. Results are never
estimated. A regression is recorded as measured, next to the budget it misses.

The web build (`io.github.mahmoudsamirebeid.foyer`) stays installed throughout as the fallback. The native build
installs under its own ID (`io.github.mahmoudsamirebeid.foyernative`), so either can be removed without affecting the
other.

## Tools

- `node tools/tv-mem.mjs <device> --secs 10 --label <name> --json <file>`: free memory, swap, and the resident memory,
  swap and CPU of each process over a window. It is read-only.
- The native app's log (`run.log` in its data folder): start-up milestones in milliseconds since the process started
  (`main`, `app`, `bus`, `fonts`, `engine`, `loaded`, `home`, `firstFrame`), every refused Luna call, and frame
  statistics from the in-app counter.
- A stopwatch video at 60 fps where the screen is the only source of truth: cold start to a finished Home, and key
  press to response.

## Comparison of set-ups

Each set-up is measured in the same state: TV on for 5 minutes, network up, no other app in front, and three runs of
`tv-mem.mjs` 60 s apart. The table reports the median.

| Set-up | Free memory (MemAvailable) | Swap used | Launcher resident memory | Launcher CPU at rest | Cold start to Home |
|---|---|---|---|---|---|
| LG Home only | not measured | not measured | not measured | not measured | not measured |
| Foyer web 0.3.0 | not measured | not measured | not measured | not measured | not measured |
| Native proof of concept | measured earlier: see `docs/native/architecture.md` | | 40.7 MB | 0.0% | 1.08 s |
| Native, full feature set | not measured | not measured | not measured | not measured | not measured |
| Native with the Home helper (if approved) | not measured | not measured | not measured | not measured | not measured |

## Checklist

| Area | Procedure | Passes when | Result |
|---|---|---|---|
| Cold launch | Close Foyer, launch it 5 times from the app list | Median ≤ 1.3 s to a finished Home; the view is restored | not measured |
| Lifecycle | Launch an app from Foyer, press Back, then Home | Foyer returns to the same row and item; the log shows `close` and the state saved before exit | not measured |
| State restoration | Change theme, language and row; close Foyer; open it | All three are restored | not measured |
| Standby and wake | Standby with Foyer in front, wake after 1 min, 10 min and 1 h (Quick Start+ on and off) | Foyer or the last input returns; the remote works; no LG Home flash; no stuck process | not measured |
| Cold boot | Unplug for 30 s, power on | The TV behaves as today (LG Home or the last input); nothing of Foyer is left running | not measured |
| Input latency | Video of 20 arrow presses | Response within 2 frames (33 ms) of the press on screen | not measured |
| Magic Remote | Pointer hover, click and scroll over every row; wheel; Back; long press | Focus follows the pointer; clicks open; nothing is stuck | not measured |
| Long session | Foyer in front for 2 h, then 200 scripted focus moves | Resident memory grows ≤ 5 MB; no frame over 50 ms | not measured |
| HDMI | From Foyer, open HDMI 2 and HDMI 3 (never HDMI 1), return | The input opens; Foyer has no process while the input is in front | not measured |
| PS5 and Game Mode | The owner plays for 30 min; `tv-mem.mjs` before and after | No Foyer process, no CPU and no network from Foyer during play; Game Mode, HDR and audio unchanged | not measured |
| Resource release | After each of the above, list processes | No `foyer` process unless Foyer is in front | not measured |
| Frame rate | In-app counter over 60 s of focus moves on each theme | 60 fps; no frame over 33 ms | not measured |
| Refused calls | Read the log after a full session | Every refused Luna call is listed with its error; none breaks the screen | not measured |

## Safety during validation

- Only Foyer's own apps are launched, closed or installed. No other app's state is changed.
- HDMI 1 is never selected by a script.
- No setting is written unless the step names it and the owner approved it.
- During gaming, only measurements the owner asked for run.
- Every script stops only the processes it started.
