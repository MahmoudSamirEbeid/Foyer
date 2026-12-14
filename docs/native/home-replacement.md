# Native Foyer: replacing LG Home

Status, 14 Dec 2026:

- **Stage 0** (read-only probes): done.
- **Stages 1 and 2** (Home key inside Foyer; Ambient Mode instead of LG's screensaver): approved by the owner and
  active in native 0.5.0. Both work only while Foyer is in front and end when Foyer exits. Nothing is written to the
  TV.
- **Stage 3** (the Home-button helper): written. Only its read-only observer has run on the TV. The relay mode, which
  is what makes Home open Foyer from other apps, has **never run** and needs the owner's separate approval.
- **Stage 4** (Foyer at power-on): not started; needs separate approval.

Each stage that changes TV state runs only after its own safety review and the owner's separate approval. That
includes stages that are easy to undo.

Reference TV: LG 55NANO80T6A, webOS 25, firmware 33.31.75, 1.25 GB RAM, Developer Mode, not rooted. Findings come
from public sources (LG and webOS OSE documentation, open-source launchers and their issue trackers). Each claim
carries one of these labels:

- **Source**: a document, source file or issue says so.
- **Inferred**: our reading of the sources; not yet observed on this TV.
- **Measured**: observed on the reference TV.

## What is possible without root

| Goal | Rootless? | How | Evidence |
|---|---|---|---|
| Home button stays in Foyer while Foyer is in front | **Yes** | Window property `_WEBOS_ACCESS_POLICY_KEYS_HOME` on Foyer's own window | Measured (Stage 1 results below) |
| Home button opens Foyer from any app | Yes, with a helper | A small detached helper reads the Magic Remote, holds back only the Home key and launches Foyer. All other keys pass through unchanged. | Source: the MIT-licensed Home Helper and Clean Your TV no-root mode, reported working on webOS 25 sets |
| Return to Foyer, not LG Home, when an app exits | Mostly | The helper watches the foreground app and launches Foyer within about 1 s, before the TV's own relaunch of LG Home | Source (26 of 26 exits on one set); not measured here |
| Foyer at power-on | Partly | The owner sets Power On Screen to the last input in LG's settings, and Foyer registers itself as an input | Source; registration works on this firmware per one report |
| Ambient Mode instead of LG's screensaver | Only while Foyer is in front | Foyer answers the TV's screensaver request with "not now" and shows its own Ambient Mode | Measured (Stage 2 results below); LG's saver over other apps cannot be replaced without root |
| LG Home never shown | Close to it | The routes above together; LG Home still runs in the background | Inferred |
| LG Home removed from memory | **No** | The TV keeps it alive by design: a keep-alive list, a re-preload within about 10 s, and an idle relaunch | Source; measured on this TV (14 Dec 2026): 24–32 MB resident plus 15–18 MB swapped out, about 1.2% of a core, whichever app is in front |
| LG Home deleted from storage | **No** | It sits on the read-only, signed system image. Deleting it needs root and firmware modification, which this project does not do. | Source |
| Home button rerouted by system setting | Unknown, probably refused | `setDefaultApp` for the `home` category, one test call | Source says Developer Mode apps lack the permission; our compiled app already has some calls that source lists as restricted, so one call settles it |

LG Home cannot be unloaded or deleted rootlessly, so the target is that it is **never seen and never in front**. While
it sits mostly in swap it costs little RAM.

## Stages

Each stage lists its parts, its benefit, its dependencies, how it can fail, and how to undo it. Stage 0 needs no
approval because it only reads. Every later stage starts only on the owner's word.

### Stage 0. Read-only probes

Run from the native app's own process. Every reply is logged. Nothing on the TV changes.

- Settings the app may read: `homeAutoLaunch`, `homePromotion`, `quickStartMode`, `screenSaverTimer`, `defaultApps`.
  The refused keys map out the permission list.
- `getAppLifeEvents` and `getForegroundAppInfo` subscriptions. Exit an app by hand and time the gap before LG Home
  appears. This measures how long the helper would have to act.
- `getAppInfo` for LG Home and for Foyer.
- The remote's input devices: names, permissions and one Home press, read only, with no grab. Also whether
  `/dev/uinput` is writable.
- `getPowerState` while LG's screensaver starts.

Benefit: replaces every **Inferred** in the table above with a measurement. Failure mode: a call is refused, which is
logged and changes nothing.

#### Stage 0 results (measured 13–14 Dec 2026, native 0.4.0, dev step `probe`)

All of these are **Measured**. Nothing was written, grabbed or injected.

| Probe | Result |
|---|---|
| `settingsservice/getSystemSettings`, `getSystemSettingDesc` | Answered. `general.homeAutoLaunch` on, `screenSaverAd` on, `option.screenSaverTimer` 3 (minutes). |
| `applicationManager/getAppInfo`, `getForegroundAppInfo`, `lifeEvent` subscription | Answered. Foyer sees every app coming forward and leaving, so a helper could time the gap before LG Home. |
| `config/getConfigs`, `systemprofile/getProfiles`, `eim/getCurrentInput`, `eim/getLastInput` | Answered. |
| `tvpower/power/getPowerOnReason`, `memorymanager/getCurrentMemState` | Answered (read-only). |
| `preloadmanager/getPreloadPolicy` | **Refused**: `not privileged`. LG Home's preload policy cannot be read, and so cannot be changed, without root. |
| Remote's input devices (`/dev/input/event*`) | Present, and readable and writable by the app's user. `/dev/uinput` is writable. So the Stage 3 helper is technically possible without root. It is also a security fact: any Developer Mode app on this TV can read the remote. Foyer opens none of these devices. |
| Other apps' icon files (`/media/cryptofs/apps/...`, some of `/usr/palm/applications/...`) | **Not readable** (the app sandbox). Foyer shows the content pack's icon where it has one, and otherwise a lettered tile in the app's own colour. It does not work around this. |

Two lifecycle facts found while measuring change the plan:

- **SAM ends a backgrounded Foyer at once.** When any other app launches, SAM closes native Foyer with reason
  `memoryReclaim` within milliseconds. Foyer saves its view and exits 0; the next launch restores it (measured: the
  focused row and item came back). So Foyer holds no memory, CPU or network while a game, an input or another app is
  in front. That is the gaming requirement, met by the TV's own policy.
- **LG's screensaver comes over Foyer** 3 minutes after the last real remote press or cold launch. Synthetic test keys
  and relaunches of a running Foyer do not restart that timer. Foyer goes Inactive (Qt state 2), gets no close event,
  stops drawing and is mostly swapped out (measured: 13.5 MB resident, 27.8 MB swapped). Stage 2 below is the only
  rootless way to show Foyer's Ambient Mode instead, and only while Foyer is in front.

### Stage 1. Home key while Foyer is in front

- **Parts:** window properties on Foyer's own window, set when the window is created (`native/qml/main.qml`).
- **Benefit:** pressing Home inside Foyer stays in Foyer. No LG Home ribbon appears.
- **Security:** none. The properties apply to Foyer's window only, and only while it exists.
- **Dependencies:** the compositor reads the properties when Foyer's window takes focus.
- **Failure:** the TV ignores them, and Home behaves as it does today.
- **Undo:** nothing to undo. The properties end when Foyer exits.
- **Way out:** three Home presses within 2 seconds open LG Home.

#### Stage 1 results (measured 14 Dec 2026, native 0.5.0)

- `_WEBOS_ACCESS_POLICY_KEYS_BACK` and `_WEBOS_ACCESS_POLICY_KEYS_HOME` are accepted; `_WEBOS_ACCESS_POLICY_RIBBON`
  is refused. The TV logs that the properties are deprecated in favour of `setKeyMask()`, but they take effect.
- Home was sent on the Magic Remote's own input device (`LGE M-RCU - Builtin [0]`, key 773), the same path a real
  press takes. Foyer received it (Qt `Key_Super_L`, scan 781) and went back to the top of Home. LG Home did not open
  and Foyer stayed the active app.
- Three Home presses 0.4 s apart opened LG Home, and Foyer went to the background. The way out works.
- Back arrives as the webOS Back key (412, Qt `0x1200003`).
- Not yet checked: a real remote in the owner's hand, and a long press of Home.

### Stage 2. Screensaver deferral and Ambient Mode

- **Parts:** a `registerScreenSaverRequest` subscription (`native/src/system/ScreenSaver.cpp`). Foyer answers "not
  now" only while it is the active app, the owner has not turned Ambient Mode off, and the last input was less than
  2 hours ago. Otherwise it lets the TV's saver start.
- **Benefit:** Foyer's own Ambient Mode replaces LG's screensaver whenever Foyer is the screen.
- **Failure:** a missed answer within the TV's deadline (about 3 s), in which case LG's saver starts as usual.
- **Undo:** the subscription ends with the process. The setting "Ambient Mode: off" turns it off.
- **Rule:** deferral stops while a game, HDMI input or video app is in front. Foyer is closed then anyway.
- **Screen care:** the clock block moves between four positions every 3 minutes; the picture changes every minute.
  After 5 minutes the pictures stop drifting (`driftMinutes` in the theme), so the screen redraws only when something
  changes.

#### Stage 2 results (measured 14 Dec 2026, native 0.5.0)

- The TV accepts the subscription from the Developer Mode app.
- The TV asks about 1 s before its saver would start, 3 minutes after the last input.
- **First run failed.** Foyer had been reopened from the background, and Qt did not report it as the active app (the
  TV's Wayland ignores `requestActivate()`), so Foyer let the TV's saver through. Fix: reopening now asks for full
  screen again, which brings the window forward; Qt reported Foyer active 54 ms later.
- **Second run passed.** At 3 min 13 s without input the TV asked; Foyer answered "not now" and Ambient Mode was on
  23 ms later. LG's saver did not start. The picture changed after 60 s. Back left Ambient Mode and returned to the
  row that had focus.
- Cost in Ambient Mode, 65 s windows:

  | Pictures | Frames | Worst frame | CPU (one core) | Resident memory |
  |---|---|---|---|---|
  | Drifting | 3,918 (60 fps), none over 33 ms | 29.9 ms | 11.2% | 47.6–48.5 MB, no swap |
  | Still (first run, before the fix below) | 740 | 115 ms, at the picture change | 2.2% | 54.0–54.2 MB, no swap |
  | Still (after the fix) | 85, nearly all of them the one picture change | 113 ms, at the picture change | 0.45% | 49.5–53.9 MB, up to 3.8 MB swapped |

  A faded-out picture kept drifting, so the screen kept redrawing for about 11 s after each change. It now stops when
  it fades out. The one slow frame is the new picture's first frame (its upload to the GPU); nothing else moves on
  screen at that moment.
- Not yet checked: what the TV does when Foyer keeps saying "not now" for hours, and the 2-hour limit.

### Stage 3. The Home-button helper (the main step)

This is the stage that makes Home open Foyer from Netflix, YouTube, HDMI inputs, the PS5 and every other app.

- **Parts:**
  - `native/helper/foyer-home.c` and `native/helper/filter.c`: plain C, no Qt, no window, no network.
  - It is linked into Foyer's own executable and runs as `bin/foyer --home-helper <mode> ...`. It cannot be a program
    of its own: the TV grants the system bus by executable, and refused a separate one (measured below).
  - Foyer starts it (`native/src/system/HomeHelper.cpp`) with two forks and `setsid`, so it leaves Foyer's process
    group and session. The TV closes Foyer whenever another app opens; the helper has to outlive that.
  - Two modes:
    - **observe**, read-only: it reads the remote's Home presses without taking the remote, and logs the app in
      front, power changes and its own cost. Development packages only, for a set time of at most 24 hours.
    - **relay**: it takes the Magic Remote's input device for itself (`EVIOCGRAB` on `LGE M-RCU - Builtin [0]`),
      drops Home and opens Foyer instead, and writes every other event unchanged to the remote's second input device
      (`[1]`). When the app in front closes and the TV is about to show LG Home, it opens Foyer. **Nothing in Foyer
      starts this mode** until the owner approves it.
- **Benefit:** Home opens Foyer from any app or input, and LG Home is not shown when an app exits.
- **Cost target:** under 1 MB of its own memory; no measurable CPU while idle. It waits on the remote; the only
  timer is a one-second watchdog, plus a 100 ms timer that runs only while Home is held down in relay mode (and a
  half-second check while nothing is in front). Measured in observe mode: 0.1 MB of its own, 5 ms of CPU a minute.

#### Safeguards in relay mode

| Risk | Safeguard | Checked |
|---|---|---|
| The owner wants LG Home | Three Home presses within 2 s: the helper lets go of the remote, opens LG Home and exits. Inside Foyer, the same three presses stop the helper before Foyer opens LG Home | Host tests (`native/helper/test-filter.c`); on the TV: not yet |
| An ordinary app switch leaves nothing in front for a moment | Foyer opens only when nothing is in front and no app other than LG Home is starting | Host tests with sequences recorded on the TV; observe mode on the TV (no wrong decision in 2 switches with the final rule; the first rule made 1 wrong decision in 2) |
| LG's long-press Home function | A press held for 1 s is passed to the TV as a normal press | Host tests; on the TV: not yet |
| The helper stalls while it holds the remote | A 4-second watchdog (`alarm`) ends the process; the kernel then releases the remote at once | Code review; on the TV: not yet |
| The kernel drops remote events | The helper stops and releases the remote | Code review |
| The remote freezes after standby (reported on this model family) | The helper releases the remote when the TV leaves the Active power state, and takes it again on wake | On the TV: not yet; 20 standby cycles are part of the attended test |
| A key is held when the helper starts or stops | It takes the remote only when no key is held, and releases every key it holds when it stops | Code review |
| A fault opens Foyer in a loop | At most 4 openings a minute | Code review |
| The second device is not a copy of the first | Relay starts only when both devices have the same capabilities | Code review |
| Memory pressure | If the TV ends the helper, the kernel releases the remote and the TV behaves as it does today | Kernel behaviour |
| Privacy | Only Home presses are logged by name; other keys are counted, never logged | Code review; the observer's log on the TV shows no other keys |

#### Dependencies

- The remote's input devices are readable and writable from the Developer Mode sandbox (measured in Stage 0).
- The helper may use the system bus from Foyer's executable (measured below).
- `applicationManager/launch` is allowed from the helper (relay mode; not yet tested, because it is the relay's
  action).
- The helper outlives Foyer when the TV closes Foyer (measured below).

#### Firmware compatibility

Tested only on webOS 25, firmware 33.31.75. A firmware update could rename the remote's devices, change the Home key
code or remove the permissions above. The helper checks the device names and capabilities when it starts and does
nothing if they differ. After any firmware update the observer runs again before relay mode is used.

#### Security

- Every Developer Mode app on this TV can read and write the remote's input devices (measured). That is how the TV is
  built; the helper does not add the permission, it uses it.
- The helper has the same rights as Foyer: no root, no system files, no settings, no network.
- It keeps no record of keys other than Home.

#### Failure scenarios and what the owner sees

| Scenario | What the owner sees | Recovery |
|---|---|---|
| Helper crashes or is ended | Home opens LG Home again, as today | None needed; Foyer restarts the helper the next time it opens (after approval) |
| Helper stalls | The remote does nothing for up to 4 s, then works normally | Automatic (watchdog) |
| Remote does not respond after wake | No response to the Magic Remote | Three Home presses; otherwise the LG ThinQ phone app's remote (a different input device the helper never takes), or the TV's own power button; then unplug for 30 s |
| Foyer removed or Developer Mode expires | Home opens LG Home | None needed |

#### Backup and restoration

- **Backup:** none needed. The helper writes only its own log and pid file in Foyer's data folder, and changes no
  setting or system file.
- **Restoration, in order:** (1) three quick Home presses; (2) the setting in Foyer that turns the helper off (to be
  added with relay mode); (3) unplug the TV for 30 seconds. Nothing of Stage 3 starts by itself after a restart, so
  step 3 always restores the TV exactly as it was.
- Each step is tried on the TV during the attended relay test, with the owner holding the remote, before persistent
  use is asked for.

#### Observer results

Measured 14 Dec 2026, native 0.5.0, read-only: the helper grabbed nothing, wrote nothing to the remote and opened
no app.

- **A separate program is refused the bus.** As its own executable (`bin/foyer-home`), both the name `<appId>-home`
  and an anonymous registration were refused (`-1027 Invalid permissions`). Run from Foyer's executable, the name is
  still refused but an anonymous registration is accepted, and with it `getForegroundAppInfo`, `getAppLifeEvents`
  and `getPowerState`.
- **It outlives Foyer.** It kept running when the TV closed Foyer because another app opened (`memoryReclaim`), and
  through four reinstalls of Foyer.
- **It sees every Home press** on the Magic Remote's device without taking it: 7 of 7 presses, each with the app in
  front at that moment.
- **It sees app changes as they happen**: LG Home in front 81 ms after Foyer asked for it.
- **Cost:**

  | | Resident | Of which its own | Swapped | CPU |
  |---|---|---|---|---|
  | Separate program (no bus), 15 min | 1.2–1.5 MB | not measured | 0.25 MB | 0.66 s in 900 s (0.07% of one core) |
  | In Foyer's executable, at start | 6.4 MB | 0.9 MB | 0 | 0.06 s to start |
  | In Foyer's executable, after 1–3 min | 2.4–2.6 MB | 0.1 MB | 0.8–0.85 MB | 5 ms a minute (0.008% of one core) |

  Most of the resident figure is Qt's library pages, which the executable maps although the helper never uses
  them. They are the same pages Foyer uses, and the TV can drop them at any time.
- **The first rule for "an app left" was wrong, and the observer caught it before it could do harm.** The front is
  briefly empty during ordinary switches (1.9 s and 3.7 s measured), and a closing app can report "foreground" after
  it has stopped. Relay mode would have opened Foyer in the middle of a switch. The rule now waits while any app
  other than LG Home is starting (`fr_*` in `native/helper/filter.c`), and the recorded sequences are part of its
  tests. With the new rule, the same switches ran again on the TV: the front was empty for 3.2 s and 1.4 s, and the
  helper correctly did nothing; LG Home coming forward was still caught.
- Foyer stops it with `SIGTERM` in about 25 ms; its time limit ends it cleanly.
- Not yet observed: an app exiting by itself (Back out of Netflix), standby and wake, HDMI inputs, a PS5 session, and
  a real remote.

### Stage 4. Power-on to Foyer

- **Parts:**
  - The owner sets Power On Screen to "Last input" in LG's settings, under General › System › Additional Settings ›
    Home Settings.
  - Foyer registers itself as an input with `eim/addDevice` (`supportGIP: true` in its app info).
  - Optionally, a scheduled activity starts the helper after a cold boot.
- **Benefit:** the TV opens Foyer at power-on and LG Home is never shown.
- **Relation to Stage 3:** with Quick Start+ on, "off" is standby and the helper keeps running, so on wake it can open
  Foyer when the TV shows LG Home. Stage 4 is only needed after a full power cut or a restart, when nothing of
  Foyer runs until it is opened once.
- **Security:** an input entry and one user setting; no system file changes.
- **Failure:** the input entry survives if Foyer is uninstalled or Developer Mode expires. The TV then shows an empty
  input. Foyer's uninstall steps remove the entry with `eim/deleteDevice` first.
- **Undo:** `eim/deleteDevice` for Foyer, and Power On Screen back to "Home".

### Stage 5. Tests expected to be refused (one call each)

- `setDefaultApp` for the `home` category.
- `lastAppHandlerPolicy` set to `lastInputApp`.
- The compositor's `disableHome` setting, written as volatile (session-only).

If one is allowed, the Home key could go to Foyer with no helper at all. Each has a failure mode that must be planned
for first: **if Foyer is removed while the setting points to it, the Home key does nothing.** So each test is undone
in the same session. The non-volatile form of `disableHome` is never used, because it survives reboots.

### Never

These are out of scope for this project:

- root;
- writing to system files, keep-alive lists or boot configuration;
- disabling system services;
- any non-volatile configuration write;
- deleting settings records;
- changes to HDMI 1;
- anything during a PS5 session other than measurements the owner asked for.

## LG Home storage

LG Home lives at `/usr/palm/applications/com.webos.app.home` on the read-only, signed system image. Its size there is
about 28.7 to 48 MB (Source: copies made on similar firmware). It cannot be deleted, moved or compressed without root
and firmware changes. There is nothing to approve here. The saving is zero unless the project changes its rules on
root, which it does not plan to.

## Advertising and data collection

Without root, the supported options are LG's own settings and the home network. All of these are the owner's choices,
made in LG's menus or on the router:

| What | Where | Effect | Risk |
|---|---|---|---|
| Home promotions off | `general.homePromotion` (public setting); also in LG's menus | No promotional tiles in LG Home | None |
| Screensaver ads and AI nudges off | LG's menus (not public settings) | Fewer promotional pop-ups | None |
| Viewing information (ACR) and interest-based ads off | LG's User Agreements menu | Stops content recognition and ad targeting | None known |
| Ad and analytics hosts blocked on the router | Router or DNS filter | Network quiet | Blocking LG's main service host is reported to break the Content Store; only the ad and analytics hosts are safe |

Measured on this TV: `screenSaverAd` is on, so LG's screensaver may show advertising after 3 minutes without input.
Turning it off is the owner's choice in LG's menus; Foyer does not write it.

These remove network traffic and clutter. They do not measurably change free RAM (Source; not measured here).
Stopping LG's background services needs root and risks breaking voice, the Content Store or memory management. This
project does not do it.

## Gaming

While the PS5 or any HDMI source is in front:

- Foyer has no process: the TV closes it (`memoryReclaim`) the moment another app launches. Measured with the proof of
  concept and again with native 0.4.0; not yet measured during a real PS5 session.
- The helper from Stage 3, if approved, waits on the remote's input. Its read-only observer measured 1.2–1.5 MB
  resident and 0.07% of one core over 12 minutes (as a separate program; the in-Foyer figure is under Observer
  results). In relay mode it passes every key through unchanged except Home.
- Ambient Mode never runs: it is part of Foyer, which has no process while a game or input is in front.
- No notifications are shown, including Diwan's prayer times.
- No network requests are made, and no artwork is fetched.
- Game Mode, HDR, picture and audio settings are never written.
- HDMI 1 is never switched by Foyer.

Each claim above is measured during a real session before a release says so.
