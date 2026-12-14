# Native Foyer: replacing LG Home

## P0 update · 14 Dec 2026

**Verified** on the installed native 0.5.1 development rebuild. The native role check and the host tool both returned stock Home and stock idle. One other category was present. An offline comparison using that response preserved the unrelated category. Real reassignment is untested. Home read null, preload enabled, Stage 5 journal empty, trial off and both lease names absent. No settings changed. Evidence is local in `private/tv-evidence/p0/`.

**Source.** The TV build no longer links the helper or exposes its detached commands. Old trial recovery and lease cancellation remain, without lease creation or renewal. Ordinary app launches exclude LG Home. Three Home presses now request recovery only if both live roles still belong to LG Home. A failed or ambiguous check cannot launch it. The gesture itself was not exercised. The removal tool requires a successful stock profile check through development Foyer and verified Home recovery. This is insufficient to authorise removal of a future boot target.

**Verified storage.** The owner approved removal of five obsolete Foyer prototypes. Their application directories totalled 8,304 KiB by `du -sk` and disappeared after uninstall. Exactly five IDs disappeared. Native and web Foyer remained installed. Net free-space change was not measured.

The following is historical. Helper, scheduled trial and delayed key commands are retired. See [P0 delivery](delivery.md).

Status, 14 Dec 2026:

- **Stage 0** (read-only probes): done.
- **Stages 1 and 2** (Home key inside Foyer; Ambient Mode instead of LG's screensaver): approved by the owner and
  active in native 0.5.0. Both work only while Foyer is in front and end when Foyer exits. Nothing is written to the
  TV.
- **Stage 3** (the Home-button helper): written. Only its read-only observer has run on the TV. The relay mode, which
  would have made Home open Foyer from other apps, has **never run**. The owner cancelled it on 14 Dec 2026: Stage 5's
  system setting does the same without a helper.
- **Stage 4** (Foyer at power-on): not started; needs separate approval.
- **Stage 5** (system settings, one reversible test each): done on 14 Dec 2026 and **all restored**. One route works
  without any helper: Foyer can be the app the TV opens for the Home key, through the settings record
  `general.defaultApps.home`. Keeping it on needs the owner's separate approval. Results and implications below.
- **Stage 6** (system integration without a helper; trial mode): measured on 14 Dec 2026, all restored.
  - Configuration cannot reach the remaining goals: returning to Foyer after an app exits, Home with LG Home in front, Foyer at power-on, unloading LG Home.
  - A scheduled entry in the TV's activity manager can give the Home key back to LG Home with no Foyer process running, even after Foyer is removed. That is the base of trial mode's recovery.
  - The attended trial is approved, with the owner present, and has not run yet.
  - Stage 3's relay mode is cancelled.
  - Stage 6 is **not activated**. The owner's target (14 Dec 2026) is genuine replacement without any helper, watcher or scheduler workaround, so the lease counts as an external workaround, not as permanent architecture.
- **Architecture study** (14 Dec 2026, read-only): `launcher-architecture.md`. It answers whether Foyer can take LG Home's role itself, rather than run beside it:
  - Without root, only the Home key's app can be Foyer.
  - The compositor's home app, the idle app, the boot app and keep-alive need root. The preload does not (Stage V0).
  - A system app identity, or LG Home's own ID, is out of reach even with root, short of firmware changes.
- **Feasibility study of genuine replacement** (14 Dec 2026, research only): `system-replacement-feasibility.md`.
  - Root is reported possible on 33.31.75 by one public method, untested here.
  - A "root once, configure once" design with no boot hook is plausible but unproven on webOS 10.3.2.
  - It is proposed in staged, separately approved steps.
- **Stage V0** (14 Dec 2026, run remotely, all restored): `system-replacement-feasibility.md`, "Stage V0: measured results".
  - LG Home's preload can be switched off permanently without root. After a restart LG Home then did not run until an app closed with nothing above it; SAM then launched it as the idle app.
  - It found a restore defect: a Home record written back without `"home"` reads as restored, but the stored value comes back at the next restart. The record had kept Foyer since the Stage 5 and 6 tests. It now reads `"home": null` (verified across a restart), and the code restores that way.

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
| Home button opens Foyer from any app | **Yes, with no helper** | Foyer is the Home key's app in the settings record `general.defaultApps.home`, and declares `appCategory: ["home"]`. The TV itself starts Foyer. | Measured in Stage 5 (2 of 2 presses from another app); not kept on: needs approval |
| Home button opens Foyer while LG Home is in front | **No** | LG Home keeps the Home key while it is in front, with or without the record | Measured in Stage 5 |
| Return to Foyer, not LG Home, when an app exits | Only with a watcher | The TV shows its idle app, LG Home (system profile, read-only). A watcher that only follows the app in front, without taking the remote, can open Foyer when LG Home comes forward. | Measured: LG Home 1.0 s after the screen emptied, record on Foyer. The watcher is not built as a separate mode |
| Foyer at power-on | Partly | The owner sets Power On Screen to the last input in LG's settings, and Foyer registers itself as an input | Source; registration works on this firmware per one report. Superseded by Stage 6: `powerOnScreen` offers only `todays` and `liveTv`, so not by configuration |
| Ambient Mode instead of LG's screensaver | Only while Foyer is in front | Foyer answers the TV's screensaver request with "not now" and shows its own Ambient Mode | Measured (Stage 2 results below); LG's saver over other apps cannot be replaced without root |
| LG Home never shown | Close to it | The routes above together; LG Home still runs in the background | Inferred |
| LG Home removed from memory | **No** | The TV keeps it alive by design: a keep-alive list, a re-preload within about 10 s, and an idle relaunch | Source; measured on this TV (14 Dec 2026): 24–32 MB resident plus 15–18 MB swapped out, about 1.2% of a core, whichever app is in front. Stage V0: with its preload off (`permanent: true`), LG Home is absent after a restart until the first app exit, when SAM starts it as the idle app |
| LG Home deleted from storage | **No** | It sits on the read-only, signed system image. Deleting it needs root and firmware modification, which this project does not do. | Source |
| Home button rerouted by system setting | **Yes** | `setDefaultApp` is refused, but the same record can be written through `settingsservice/setSystemSettings` | Measured in Stage 5 |
| Home key given back to LG Home with no Foyer process | **Yes** | A one-shot scheduled entry in the TV's activity manager writes the original record (trial mode's lease) | Measured in Stage 6, also after the creating app was removed |
| Exit path, Home in LG Home or power-on by configuration | **No** | Only `idleApp` or `lastInputApp`; the profile cannot be written; `powerOnScreen` is `todays` or `liveTv` | Measured in Stage 6 |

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
| `preloadmanager/getPreloadPolicy` | **Refused** under 0.4.0: `not privileged`. Under 0.5.0 on 14 Dec it answered with every preload policy, LG Home's included; why it changed is not known. Writing it was not tried. |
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

### Stage 3. The Home-button helper

This stage was planned to make Home open Foyer from Netflix, YouTube, HDMI inputs, the PS5 and every other app.
**Stage 5 found a route that needs no helper for the Home key** (below), so the relay's capture of the remote is no
longer needed for that. What is left for a helper is the case where an app exits and the TV shows LG Home.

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

> **Superseded in part (Stage 6):** `powerOnScreen` offers only `todays` and `liveTv`, so the "Last input" set-up below is not
> available on this firmware. Stage 4 was never started.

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

### Stage 5. System settings: three reversible tests

The owner approved three tests, each tried once, read back and restored at once, with Stage 3 put after them:

1. Foyer as the app the Home key opens (`setDefaultApp` for the `home` category).
2. `lastAppHandlerPolicy` set to `lastInputApp`.
3. The compositor's `disableHome` setting, written as volatile (session-only).

All three were done on 14 Dec 2026 with native 0.5.1. All are **Measured**. Every value was read back afterwards as
the TV's own: the Home record `{"MembershipApp":"com.webos.app.overlaymembership"}` with no `home` entry,
`lastAppHandlerPolicy` `"idleApp"`, and `disableHome` `false`. The Home record's read-back was misleading: the
stored `home` value came back at the next restart (Stage V0). The record now reads `"home": null`.

#### How each test was made safe

The code is `native/src/system/LauncherTest.cpp` (dev steps `s5read`, `s5begin`, `s5noop`, `s5apply`, `s5restore`).

- **Original first.** The original value is read and written to a journal (`stage5.json` in Foyer's data folder)
  before anything is written.
- **The way back is proven before the change.** The original value is written back unchanged (a no-op; for the Home record, with `"home": null`) and read
  back. The test value is written only if that no-op is accepted and reads back as the original.
- **Three restore paths:**
  - a time limit (at most 300 s) while Foyer runs;
  - every start of Foyer, from the journal (this covers a crash, or the TV closing Foyer);
  - a launch with `{"restore5": true}`, which also works with no journal. With no journal, it clears a Home record
    that names Foyer and leaves the rest of the record as it is.

  Each restore reads the value back and tries again (8 attempts, 3 different routes for the Home record) until it
  matches.
- **Checked on the TV before any test value was written:**
  - a journal, then Foyer closed and opened: restored from the journal at start;
  - the time limit: restored on time, also after Foyer had been closed and started again by the Home key;
  - `restore5` with the journal file deleted: cleared the record.

  The developer shell cannot be a fallback. `luna-send-pub` there prints nothing (exit 0) for every call, and the
  shell's user may not touch Foyer's files.
- `disableHome` was only ever written with `"volatile": true`, so a restart of the TV clears it in any case.
- The behaviour checks pressed Home from a separate short-lived process (`HomeHelper::pressLater`, development
  packages only). Foyer's own read-only observer recorded what the TV did. The app put in front was Foyer's own web
  version; nothing of the owner's was opened, and HDMI 1 was never touched.

#### Results

| Test | Call | TV's answer | Time changed | Behaviour |
|---|---|---|---|---|
| 1a | `applicationManager/setDefaultApp {"category":"home","appId":<Foyer>}` | **Refused**: `errorCode -1`, `Denied method call "setDefaultApp" for category "/"`. Nothing changed. | 0 | n/a |
| 1b | `settingsservice/setSystemSettings {"category":"general","settings":{"defaultApps":{...,"home":<Foyer>}}}`: the same record, written the way Home Chooser does on webOS 10 | **Accepted**, read back. The original record written back reads as restored, but **is not**: the stored record keeps `"home"`, and it came back at the next restart (corrected 14 Dec 2026, Stage V0). The restore now writes `"home": null`. | 5.7 s, 62 s, 150 s, 139 s, 12 s, 9 s (six runs) | Without `appCategory: ["home"]` in Foyer's app info: **Home did nothing at all** (13:11:49). With it: **Home opened Foyer** (below) |
| 2 | `setSystemSettings {"category":"general","settings":{"lastAppHandlerPolicy":"lastInputApp"}}` | **Accepted**, read back, restored exactly | 3.8 s | Not tested. This TV's last input is HDMI 1 (the PS5), so an app exit would have switched to it |
| 3 | `config/setConfigs {"configs":{"com.webos.surfacemanager.disableHome":true},"volatile":true}` | **Accepted**, read back, restored exactly | 4.7 s, then 43.7 s | Home over another app did nothing for 15 s. The observer still saw the press |

The research expected all three to be refused. Only `setDefaultApp` was. The settings service checks keys one by
one, and lets Foyer write both `defaultApps` and `lastAppHandlerPolicy`.

#### What Foyer as the Home key's app does (test 1b, measured)

Controls were run with the TV's own record: the same steps, same press, same app in front.

| Situation | TV's own record | Record on Foyer |
|---|---|---|
| Home over another app | LG Home in front in 0.31 s and 0.42 s | **Foyer started by the TV**: launch request `{"launchType":"homeKey","activateType":"home"}`. In front in 2.40 s and 2.11 s; first frame 2.49 s and 2.25 s. The other app was closed. |
| Home while LG Home is in front | Nothing happens | Nothing happens (Foyer was open behind LG Home and was not called) |
| Home while Foyer is in front | Foyer handles it (Stage 1) | Same |
| Three Home presses in Foyer | LG Home | LG Home: the escape still works |
| The app in front exits | LG Home | **LG Home**, 1.0 s after the screen emptied: the TV's idle app comes from the system profile, which cannot be changed without root |
| LG Home in memory | Preloaded | Preloaded: the same process from 13:16 to 13:32, 28–38 MB resident and 14–19 MB swapped |

CPU in the 10 s after a Home press. These are 4-core totals of about 3,850 ticks per window, read by the observer
from `/proc`.

| After the press | System busy | LG Home | Foyer |
|---|---|---|---|
| LG Home comes forward (TV's own record) | 20.4% | 133 ticks (1.33 CPU-s) | 0 |
| Foyer started by the Home key (record on Foyer) | 32.7% | 15 ticks | 307 ticks (3.07 CPU-s, including its start) |
| The following 10 s, same two cases | 10.3% and 19.9% | 10 and 11 ticks | 0 and 176 ticks |

Foyer's 176 ticks are the rest of its start-up (pictures, app list). Settled, Foyer used **0 ticks in 20 s**, at
45 MB resident and no swap.

#### The questions this stage had to answer

> Answers as of Stage 5. Stage V0 later showed that LG Home's preload can be switched off permanently without root, and
> that the record survives restarts (`system-replacement-feasibility.md`, "Stage V0: measured results").

- **Can Foyer become the actual default system launcher?** Partly. It can be the Home key's app, the record the TV
  reads when Home is pressed. It cannot be:
  - the idle app shown when an app exits (system profile `idleApp`, read-only);
  - the app started at boot (`bootd`; not tested);
  - preloaded in LG Home's place (the preload list is system configuration).
- **Can the system launch Foyer directly when Home is pressed?** Yes, from another app, with no helper (2 of 2).
  Not while LG Home is in front: LG Home keeps the key, as it does with the TV's own record.
  - Not tested: Netflix, YouTube, Live TV and the HDMI inputs (never HDMI 1).
  - **Inferred:** they behave like the tested app unless an app keeps the Home key for itself.
- **Can Foyer be launched on demand rather than stay resident?** Yes, and that is what happens.
  - The TV closes Foyer whenever another app opens (`memoryReclaim`, 7 of 7 times on 14 Dec), and the Home key
    starts it cold. So Foyer holds nothing while a game or another app is in front.
  - The cost is time: 2.1–2.4 s to Foyer, against 0.3–0.4 s to the preloaded LG Home. The 1.3 s cold-start budget
    is now the main thing between this route and an everyday replacement.
- **Can LG Home be unloaded or kept from preloading?** Not with anything tested. It stayed preloaded and remained the
  idle app throughout.
  - `preloadmanager/getPreloadPolicy` now answers with LG Home's policy: `isEnabled: true`, `preloadMode: "criu"`,
    `requiredMemory: 40`. It was refused under 0.4.0; why it changed is not known.
  - Changing that policy, or closing LG Home, would be new system changes. They were not part of the approved tests
    and were not tried.
- **Can the helper be eliminated?** For the Home key, yes: no process of Foyer's runs, and the remote is never
  taken. Two cases remain:
  - After an app exits, LG Home is shown, and pressing Home there stays in LG Home. Only a watcher can send the owner
    to Foyer then. It would follow the app in front over Luna and would not need the remote (observer cost:
    2.4–2.6 MB, 5 ms of CPU a minute).
  - Power-on and the record's survival across a restart are untested. Home Chooser reports the record can be lost at
    boot, which fails safe to LG Home.
- **Does the system-level route reduce RAM, CPU and swap?**
  - Against the Stage 3 relay: yes. It saves the helper (2.4–2.6 MB resident, 0.8 MB swapped, 5 ms of CPU a minute)
    and the risk of holding the remote.
  - Against stock LG Home: no. LG Home's 28–38 MB plus 14–19 MB of swap stay. Each Home press costs Foyer a cold start
    (3.07 CPU-s) instead of LG Home's resume (1.33 CPU-s). Foyer then costs 45 MB while it is open and nothing once
    another app opens.

#### Risks before the record is kept on (needs the owner's approval)

- **If Foyer is removed while the record names it, the Home key does nothing.** That includes Developer Mode expiring,
  which removes Developer Mode apps. Measured in Stage 6: with the record naming a missing app, Home did nothing.
  Trial mode's lease gives the Home key back within the lease time (Stage 6).
  - The TV stays usable meanwhile: exiting an app still shows LG Home.
  - Reinstalling Foyer and opening it with `{"restore5": true}` clears the record (measured).
  - An uninstall must clear the record first.
- `appCategory: ["home"]` is now in Foyer's app info. On its own it changes nothing: with it installed and the TV's own
  record, Home over an app still opened LG Home (13:23:37).
- `lastAppHandlerPolicy` and `disableHome` are not needed for this route.
  - `lastInputApp` would send app exits to HDMI 1 on this TV.
  - `disableHome` turns Home off everywhere until something opens Foyer.

### Stage 6. System integration without a helper, and trial mode

The owner approved, on 14 Dec 2026, an attended trial of Foyer as the Home key's app with the owner present, and
asked whether the remaining goals can be reached by system configuration alone: no relay, no new helper or watcher,
no root. Everything below was measured on the reference TV with native 0.5.1 on 14 Dec 2026. Every setting a test
changed was restored and read back. At the end, the Home record, `lastAppHandlerPolicy`, `disableHome` and LG
Home's preload setting all read as the TV's own values. Correction (Stage V0): the Home record only read that way; its
stored value still named Foyer and came back at the first restart. It was put right with `"home": null`.

#### What the TV's configuration allows

| Goal | Finding | Evidence |
|---|---|---|
| Return to Foyer after an app exits | **Not by configuration.** `lastAppHandlerPolicy` offers only `idleApp` and `lastInputApp`, and neither reads the Home record. The idle app comes from the system profile (`idleApp.json`: LG Home). The profile service has no method to change it: `setProfile`, `setProfiles` and `overrideProfile` all answer "Unknown method". | Measured (`getSystemSettingDesc`, `getProfiles`, empty-payload calls) |
| Home while LG Home is in front | **Not by configuration.** The compositor's key filter starts the Home key's app only when the app in front is not a "home app". When LG Home is in front, the key goes to LG Home. | Measured; read-only reading of the TV's key-filter script, which is not copied here |
| A Home record that names a missing app | **Home does nothing.** The TV does not fall back to LG Home. This is what Developer Mode expiry or a removal would leave. | Measured: record pointed at an app ID that does not exist, Home pressed over the web app, restored after 120 s |
| Stop LG Home preloading | **Accepted, volatile, no effect while LG Home is loaded.** `preloadmanager/setPreloadPolicy {"application":{"id":"com.webos.app.home","isEnabled":false}}` read back `false`; restored to `true`. With `"permanent": true` (Stage V0) it is kept across a restart, and LG Home is then not started at boot. | Measured; volatility from Home Chooser's notes (Source); permanence measured in V0 |
| Unload LG Home | **No.** `closeByAppId` for LG Home answered `returnValue: true`, but the same process (started 3.4 h earlier) kept running with the same memory. LG Home is on SAM's `keepAliveApps` and the memory manager's `KeepOnLaunchEx` and `HomeGroup` lists. Changing those lists needs a non-volatile configuration write (see Never) or root. | Measured |
| Foyer at power-on | **Not by configuration.** `powerOnScreen` offers only `todays` and `liveTv`. The boot app is set in a system file. | Measured (`getSystemSettingDesc`) |
| Give the Home key back to LG Home while Foyer is not running | **Yes.** The TV's activity manager accepts a one-shot scheduled entry from Foyer. At its time, the entry makes one Luna call with Foyer's permissions. | Measured, see below |

Scheduled entries (`com.palm.activitymanager/create`, one-shot, `persist: false` in every test):

- An entry that opens Foyer, made while Foyer then closed: Foyer opened at 14:04:44 for a 14:04:43 start.
- An entry that writes the original Home record, with the record on Foyer and Foyer closed: the record was back at 14:08:04. Foyer's journal still showed the test as applied, so the entry wrote it, not Foyer.
- The same two entries, made by a throwaway test copy of Foyer (`--test-id`) that was removed with `ares-install --remove` two minutes before the entry's time. Foyer opened at 14:32:25. The Home record was restored at 14:36:13.
- Not yet tested: whether a stored entry (`persist: true`) survives a restart, standby and Developer Mode expiry. That is part of the trial.

Volatile LG Home tuning is possible: `setPreloadPolicy`, and configuration writes with `volatile: true`. Every restart undoes it, and only something that runs at every boot could re-apply it. Nothing of Foyer's runs at boot, so these are not used.

#### Cold start

Each run below is a Home press while the record was on Foyer (a journaled test, restored), with Foyer closed beforehand by opening the web app.

| Measure | Result |
|---|---|
| Home press to Foyer in front | 2.66, 1.78 and 2.05 s |
| Home press to first frame | 0.08–0.12 s later than Foyer in front |
| Home press to process start | 0.27–0.60 s (the TV's launch) |
| Process start to `main` | 0.45–0.81 s: the TV's app jail and library loading, before any Foyer code runs |
| Foyer's own work, `main` to first frame | the rest of the time |

| Change | Before | After |
|---|---|---|
| The content pack's evaluated data is cached in Foyer's data folder, keyed by the SHA-1 of `pack.js` (`ContentPack`) | 98–116 ms per start | 15–17 ms per start |
| Ambient Mode is built the first time it starts, not at start-up | QML building, median of 4: 480 ms | 408 ms |
| Foyer's own share, first frame minus `main`, median of 4 starts each | 1.26 s | 1.14 s |

Tried and reverted: the TV sets `QSG_PROGRAM_BINARY_STORE` to `/var/cache/qsg-shader-cache`, which does not exist, so shaders compile on every start. Pointing the variable at Foyer's own cache stored nothing in 4 launches, so the change was removed. The QML disk cache does work (21 files).

Foyer is not preloaded and nothing of it stays running: the lifecycle stays on demand.

#### Trial mode (native/src/system/HomeSetting.cpp)

Not activated. The owner ruled out scheduler-based mechanisms for the permanent architecture (`launcher-architecture.md`). The code stays in the development tree, unused on the TV.


- **On** (`{"foyerHome":"on","leaseHours":24}`, or `node native/tools/tv.mjs <device> home on 24`):
  1. Foyer saves the record as it is, the original, in its data folder.
  2. It writes the record with `home` = Foyer, reads it back, and arms the lease.
- **The lease** is a one-shot scheduled entry that writes the original record back at its time. Foyer moves the entry ahead by the lease time (24 h by default, 1–168 h) every time it starts. The entry fires only if Foyer has stopped starting, for example after a removal, Developer Mode expiry, a broken update or a long time unused.
  - On the trial, the entry is stored (`persist: true`). Development tests use an entry that is not stored.
- **At each start while on:** if the record no longer names Foyer, Foyer writes it again. Two cases cause this: the lease fired, or the TV dropped the record at boot, which Home Chooser reports for some firmware.
- **Crash guard:** three starts in a row without a first frame turn the setting off before QML loads.
- **Off** (`{"foyerHome":"off"}`, `home off`, or `{"restore5":true}`):
  1. Foyer writes the original back with `"home": null` when the original had no `"home"`, retrying up to six times. The original written without `"home"` only reads as restored: the stored value comes back at the next restart (Stage V0).
  2. It reads the record back and cancels the lease.
  3. If it cannot verify the record, the setting stays on and the lease stays armed.
- **`tv.mjs remove`** gives the Home key back first, checks that it is verified, and only then removes the app.

Measured (14:41–14:45):

1. On, verified, with a two-minute lease that was not stored.
2. Foyer was closed by the web app; the lease fired.
3. At the next start, Foyer found the original record and put itself back (`on, but the record is …; setting it again`).
4. Off, verified at the first attempt; lease cancelled.
5. `tv.mjs home off` from the laptop: verified.

Those "verified" restores read the record back without `"home"`; the stored value still named Foyer (found in Stage V0).

The crash guard has not yet been triggered on the TV.

#### Recovery

| Case | What happens | Status |
|---|---|---|
| Developer Mode expires, or Foyer is removed without `tv.mjs remove` | The Home key does nothing until the lease fires: at most the lease time, 24 h by default. Exiting an app still shows LG Home. After that, Home opens LG Home. | Removal: measured with an entry that was not stored. A stored entry across expiry: trial |
| Removal with the tools | `tv.mjs remove` gives the Home key back and verifies it before removing | The off path is measured |
| Repeated failed launches | Off after three starts without a first frame | Written; not yet triggered |
| Interrupted or failed update | Either the old app stays, or none is left; if none, as removal | Inferred |
| Foyer unused for the lease time | Home opens LG Home; the next start of Foyer takes the Home key back | Measured with a two-minute lease |
| The TV drops the record at boot | Home opens LG Home until Foyer next starts | Source (Home Chooser); not seen on this TV |
| The owner wants LG Home back | Any of: `tv.mjs home off`; a launch with `{"restore5":true}`; three quick Home presses inside Foyer (LG Home for that moment); or waiting for the lease | Off: measured |

#### Attended trial checklist (the owner present; the record is kept on only for the trial)

1. Before:
   - Read the record (dev step `s5read:home`).
   - In the Developer Mode app, the owner checks that more than 24 h of session time remain.
   - Note memory with `tv.mjs mem`.
2. On: `node native/tools/tv.mjs lg-nano80-phase1 home on 24`. Expect `on (verified)`, then `lease set … kept across restarts`.
3. Home from each source; expect Foyer, cold, about 2 s:
   - Netflix, YouTube, Live TV, Settings;
   - HDMI 2 and 3 if used;
   - the PS5 on HDMI 1, operated by the owner.
4. Exit Netflix with Back. Expect LG Home, which configuration cannot change. Then Home: expect Foyer.
5. Home with LG Home in front: expect nothing.
6. Standby for 1, 10 and 60 min, then power on. Note what appears; then Home, and read the record.
7. Restart from LG's menu, and a power loss (unplug for 30 s). After each:
   - read the record;
   - start Foyer and check its log for the lease (`lease set`);
   - press Home.
8. End: `home off`, or keep it on if the owner decides. Read the record back.

The trial's results decide whether the Home key can stay on Foyer permanently. A stored lease entry is a persistent system entry, so it is created only during the trial, with the owner's approval.

### Never

These are out of scope for this project:

- root;
- writing to system files, keep-alive lists or boot configuration;
- disabling system services;
- any non-volatile write to the TV's configuration service (`config/setConfigs`);
- keeping a launcher-related setting changed without the owner's approval (Stage 5 tests restore at once);
- deleting settings records;
- changes to HDMI 1;
- anything during a PS5 session other than measurements the owner asked for.

## LG Home storage

LG Home lives at `/usr/palm/applications/com.webos.app.home` on the read-only, signed system image. Its size there is
about 28.7 to 48 MB (Source: copies made on similar firmware). It cannot be deleted, moved or compressed without root
and firmware changes. There is nothing to approve here. The saving is zero without a firmware modification
(`system-replacement-feasibility.md`, "Storage").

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
  resident and 0.07% of one core over 15 minutes (as a separate program; the in-Foyer figure is under Observer
  results). In relay mode it passes every key through unchanged except Home.
- Ambient Mode never runs: it is part of Foyer, which has no process while a game or input is in front.
- No notifications are shown, including Diwan's prayer times.
- No network requests are made, and no artwork is fetched.
- Game Mode, HDR, picture and audio settings are never written.
- HDMI 1 is never switched by Foyer.

Each claim above is measured during a real session before a release says so.
