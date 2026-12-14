# Native Foyer: replacing LG Home

Status: **research and plan only. Nothing in this document is active on any TV.** Each stage below that changes TV
state runs only after its own safety review and the owner's separate approval. That includes stages that are easy to
undo.

Reference TV: LG 55NANO80T6A, webOS 25, firmware 33.31.75, 1.25 GB RAM, Developer Mode, not rooted. Findings come
from public sources (LG and webOS OSE documentation, open-source launchers and their issue trackers). Each claim
carries one of these labels:

- **Source**: a document, source file or issue says so.
- **Inferred**: our reading of the sources; not yet observed on this TV.
- **Measured**: observed on the reference TV.

## What is possible without root

| Goal | Rootless? | How | Evidence |
|---|---|---|---|
| Home button opens Foyer while Foyer is in front | Likely | Window properties `_WEBOS_ACCESS_POLICY_KEYS_HOME` and `_WEBOS_ACCESS_POLICY_RIBBON` on Foyer's own window | Source (other native apps use them); effect on webOS 25 inferred |
| Home button opens Foyer from any app | Yes, with a helper | A small detached helper reads the Magic Remote, holds back only the Home key and launches Foyer. All other keys pass through unchanged. | Source: the MIT-licensed Home Helper and Clean Your TV no-root mode, reported working on webOS 25 sets |
| Return to Foyer, not LG Home, when an app exits | Mostly | The helper watches the foreground app and launches Foyer within about 1 s, before the TV's own relaunch of LG Home | Source (26 of 26 exits on one set); not measured here |
| Foyer at power-on | Partly | The owner sets Power On Screen to the last input in LG's settings, and Foyer registers itself as an input | Source; registration works on this firmware per one report |
| Ambient Mode instead of LG's screensaver | Only while Foyer is in front | Foyer defers the screensaver while it is on screen and shows its own Ambient Mode | Source; LG's saver over other apps cannot be replaced without root |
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

- **Parts:** two window properties on Foyer's own window, set when the window is created.
- **Benefit:** pressing Home inside Foyer stays in Foyer. No LG Home ribbon appears.
- **Security:** none. The properties apply to Foyer's window only, and only while it exists.
- **Dependencies:** the compositor reads the properties when Foyer's window takes focus.
- **Failure:** the TV ignores them, and Home behaves as it does today.
- **Undo:** nothing to undo. The properties end when Foyer exits.

### Stage 2. Screensaver deferral and Ambient Mode

- **Parts:** a `registerScreenSaverRequest` subscription. Foyer answers "not now" only while it is visible and in
  front.
- **Benefit:** Foyer's own Ambient Mode replaces LG's screensaver whenever Foyer is the screen.
- **Failure:** a missed answer within the TV's deadline (about 3 s), in which case LG's saver starts as usual.
- **Undo:** the subscription ends with the process.
- **Rule:** deferral stops while a game, HDMI input or video app is in front. Foyer is closed then anyway.

### Stage 3. Detached helper (the main step)

- **Parts:**
  - A second, very small native program (about 100 KB, no Qt, no window).
  - It is started by Foyer and leaves Foyer's process group, so the TV's app manager does not end it with Foyer.
  - It holds an exclusive read on the Magic Remote's input device and drops the Home key only.
  - It writes every other key to the remote's second input device unchanged. This is the same design as the
    MIT-licensed Home Helper, rewritten here.
  - It subscribes to foreground changes and launches Foyer when the foreground empties.
- **Benefit:** Home opens Foyer from any app, input or game. LG Home does not flash.
- **Resource rule:** the helper blocks on input; it does not poll. Target: under 1 MB resident and 0% CPU when idle.
  It is measured during a PS5 session before approval is asked.
- **Gaming rule:** during HDMI and Game Mode it passes every key through untouched. The only exception is Home, and
  only if the owner wants Home to open Foyer during games.
- **Dependencies:**
  - the remote's input device being readable and its second device writable from the Developer Mode sandbox
    (Stage 0 confirms this);
  - the app manager allowing `launch` from the helper.
- **Failure scenarios and safeguards:**
  - **Helper stuck while holding the remote.** All remote keys are lost. A 2 s watchdog releases the grab. Pressing
    Home three times quickly releases it by hand. A lost-events signal from the kernel releases it too.
  - **Remote frozen after standby.** This is reported on this model family. The helper releases the remote before
    standby and grabs it again on wake. Standby is tested 20 times before approval is asked.
  - **Helper killed under memory pressure.** The kernel drops the grab as soon as the program ends, so the remote
    simply returns to normal.
  - **Developer Mode expiry.** The TV removes the app, and the helper goes with it.
- **Undo:** stop the helper, or turn the TV off and on. Nothing it does persists.
- **Backup:** none needed. It changes no files or settings.

### Stage 4. Power-on to Foyer

- **Parts:**
  - The owner sets Power On Screen to "Last input" in LG's settings, under General › System › Additional Settings ›
    Home Settings.
  - Foyer registers itself as an input with `eim/addDevice` (`supportGIP: true` in its app info).
  - Optionally, a scheduled activity starts the helper after a cold boot.
- **Benefit:** the TV opens Foyer at power-on and LG Home is never shown.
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
- The helper from Stage 3, if approved, sleeps on the remote's input and uses no CPU.
- No notifications are shown, including Diwan's prayer times.
- No network requests are made, and no artwork is fetched.
- Game Mode, HDR, picture and audio settings are never written.
- HDMI 1 is never switched by Foyer.

Each claim above is measured during a real session before a release says so.
