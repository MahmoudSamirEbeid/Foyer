# Genuine LG Home replacement: feasibility study (research only)

The owner's request (14 Dec 2026) was a full feasibility study, including root, of Foyer taking LG Home's whole role. Nothing was to be executed. The targets:

- webOS invokes Foyer directly.
- LG Home is never launched, preloaded or kept resident.
- No helper, watcher, scheduler workaround, remote interception or recurring boot hook.
- Foyer releases its resources when not needed.
- No dependency on Developer Mode expiry.

Everything else stays as it is: PS5, Game Mode, HDR, HDMI, LingoPlay, Nova TV and the TV's essential services.

**Nothing was changed on the TV for this study.** The readings were read-only:

- the mount table, process list, firmware binaries and the files Developer Mode may see;
- Luna reads.

No root, no exploit and no download.

The earlier study, `launcher-architecture.md`, covers what is possible without root. This one covers the rest.

Labels used throughout:

| Label | Meaning |
|---|---|
| **Verified** | Read or measured on this TV |
| **Source** | webOS OSE source code, or Home Chooser's research notes. Home Chooser's notes cover firmware 10.3.1 (33.31.61), studied on emulator VMs, not on real TVs. |
| **Community** | Third-party reports or databases, not LG's |
| **Untested** | A reasoned possibility with no test behind it |

## Short answer

1. **Genuine replacement is technically possible on this TV only with root.**
   - Root is reported available on firmware 33.31.75 by exactly one public method (Community, untested here).
   - The next firmware, 33.31.90, is reported to close it, and webOS 26 has no known method.
2. **Root itself cannot persist without a boot hook.**
   - Homebrew Channel keeps root alive by running scripts at every boot (Community, project docs).
   - The launcher role may not need root to persist, though. Every lever that moves it is a file in the writable `/var` partition, which LG's own services read at each start.
   - So a "root once, configure once, keep no root" architecture is plausible, with no recurring hook. **Untested.**
3. **Each of those one-time levers is unverified on webOS 10.3.2.**
   - The weakest link is the boot app. An override file for bootd's configuration is shown in webOS OSE's source and was reported to work on LG's webOS 4.10. Nothing shows it on 10.x.
   - The only alternatives at boot are a per-boot overlay (ruled out) or opening the last input (HDMI 1, the PS5; ruled out).
4. **No native fallback exists.**
   - If the profile names a missing app, webOS shows a black screen on app exit and the Home key does nothing (Source).
   - Recovery needs a way back in: Developer Mode to reinstall Foyer, or root to remove the override.
   - LG documents factory reset only as "deletes apps and settings". Which paths it wipes is unknown, so it is not counted as recovery.
5. **Removing LG Home frees no storage without a firmware modification.** It lives inside the compressed, read-only system image (Verified).
   - The reclaimable resources are runtime ones, measured: about 28 MB of RAM, about 28 MB of swap and about 1.3% of one CPU core, all the time.
   - Foyer uses 42–45 MB while it is in front and nothing once another app opens (measured, `validation.md`).
6. **Developer Mode independence is not reachable without root.**
   - The LG Content Store accepts web apps only (LG).
   - With root there are three candidates, all untested: a store-location install, a system-location install (needs an LG-reserved ID prefix), or keeping the Developer Mode flag after removing the Developer Mode app.

**Recommended:** the "root once, configure once" architecture (A1 below). The owner approves it stage by stage, and each stage must prove its own recovery on this TV before the next. If a stage fails its proof, stop there and keep the current no-root set-up (A0).

## What this TV is (verified, reported by the TV)

| | |
|---|---|
| Model | 55NANO80T6A |
| Board, SoC family | K8LPN2 (LG K8LP) |
| Platform | W24P: 2024 hardware; the update service calls the product "webOSTV 24" |
| webOS | SDK 10.3.2 (webOS 25 software) |
| Firmware | 33.31.75 |
| Automatic update mode (`getNSUMode`) | `"user"`; its exact meaning is not documented |
| Memory | 1.25 GB RAM (about 130 MB available during the reading), 900 MB swap (about 400 MB in use) |

## Verified on this TV (read-only, 14 Dec 2026)

### Storage layout (from the system's own mount table)

| Area | Mounted as | Writable? |
|---|---|---|
| `/`: the system image, holding `/usr/palm/applications/com.webos.app.home` and `/usr/bin/flutter-client` | squashfs on `/dev/root` | No: a compressed, read-only image |
| `/etc` (including `/etc/palm/bootd.json`), `/usr`, `/lib`, `/mnt` | overlay with only read-only lower layers (`/overlay/bsppart` squashfs) | No |
| `/var`, `/home` | ext4 on partition 59 (750 MB, 409 MB free) | Yes, by root and the services that own each folder |
| `/media`: store and Developer Mode apps | ext4 on partition 60 (1 GB, 330 MB free) | Yes |
| `/tmp` | RAM (tmpfs) | Yes; erased at every boot |

**Storage LG Home's removal would free: 0 bytes without a firmware modification.**

- LG Home's files sit inside the compressed system image.
- Deleting them is impossible on a read-only image. Rebuilding the image without them would be a firmware modification.
- Even then, the space would not move to the writable partitions where apps live.

How much LG Home occupies inside the image could not be read: the Developer Mode jail hides `/usr/palm/applications`. Its runtime, `flutter-client`, is shared with six other LG apps, including the screen saver and LG's senior home, so it stays in any case.

### LG Home's running cost (measured)

- LG Home runs as root under `flutter-client`, kept since boot.
- RAM: 27.9 MB resident (23.6 MB private).
- Swap: 28.4 MB.
- Threads: 11.
- CPU: 26 clock ticks in 20 s while idle in the background, about 1.3% of one core.

### Preload manager (the firmware's own binary, `/usr/bin/webos-preload-manager`)

- It reads its configuration from `/etc/palm/webos-preload-manager-conf.json`, a chip-specific `...-k8lpn2-conf.json`, and **`/var/preferences/webos-preload-manager-conf.json`**, which is in the writable area.
- Its `setPreloadPolicy` method has a **`permanent`** parameter. It saves configuration and writes to DB8, LG's database.
- It also reads `preloadApp` from the system profile and limits from configd.
- Its current policy (`getPreloadPolicy`, read-only) names LG Home with `preloadMode: "criu"` and `isEnabled: true`, alongside LG Channels, Netflix, YouTube and the browser.

Two consequences:

- A permanent preload change may be possible **without root**. Foyer's earlier call to `setPreloadPolicy` was accepted (Stage 6), though only volatile and without effect while LG Home was loaded.
- Whether `permanent: true` is accepted from Foyer, persists across a restart, and stops LG Home's preload at boot are **all untested**.

### Boot and last-app records

- The CRIU service (`/usr/sbin/criu service`) is started at boot by a system script, and the kernel command line enables CRIU. LG Home is restored from a CRIU image (`reason: "preload"`).
- `bootd` reports `firstAppId: "com.webos.app.home"`.
- `/var/luna/preferences` holds two records:
  - `last_foreground_app_id.json` (currently Foyer, because the reading launched it);
  - `bootd_last_foreground_app_id.json` (readable by root only).

  How bootd uses its record is not known. It suggests bootd can bring back the last app at boot; SAM's launch reasons include `autoLastApp` (measured, Stage 6).
- The Developer Mode flag `devmode_enabled` is present, owned by the Developer Mode service.
- `/var/preferences`, `/var/webos-profile` and `/home/root` are not visible from the jail, so their contents could not be checked.

### Methods available on this firmware (introspection)

| Service | Methods (summary) |
|---|---|
| systemprofile | `getProfiles`, `enableProfile`, `disableProfile`, `status`, `debug/rescan`. No setter. |
| bootManager | `getBootStatus`, `firstUseDone`, `generateSignal`. No first-app setter. |
| applicationManager (SAM) | 68 methods: `setDefaultApp` (applications groups), `blockSystemApp` and `releaseBlockSystemApp` (private), `changeRunningAppId`, `lockApp` and others. Nothing for idle or boot app. |
| preloadmanager | `getPreloadPolicy`, `setPreloadPolicy` (with `permanent`), `setPreloadStatus` |
| config (configd) | `getConfigs`, `setConfigs` (configd.internal), `reconfigure`, `reloadConfigs`, `dump` |
| appInstallService | `install`, `installLocal`, `system/installLocal`, `remove`, `dev/install` (CLI group) and others |
| update | 45 methods, among them `getNSUMode`, `setNSUMode`, `revertSWImage` and `getUpdateHistory` |

## What genuine replacement needs, part by part

| Requirement | Lever | Root? | One-time or per boot | Evidence |
|---|---|---|---|---|
| Home key opens Foyer | Settings record `general.defaultApps.home` | No | One-time | **Verified** that it works (Stage 5). Persistence across a restart is untested. LG's account manager can wipe it at boot (Source); then SAM falls back to the profile, which the next row covers. |
| Compositor treats Foyer as home (Home key inside apps, recents, splash, voice/nudge checks) | Profile override file in `/var/webos-profile/override/`: the whole `defaultApps.categories` with `home` = Foyer | Yes | One-time file, read at each profile build (Source) | Source (Home Chooser, 10.3.1 VMs); untested here |
| App exits return to Foyer | Same override: `idleApp {"support": true, "appId": Foyer}`. SAM's last-input handler launches the profile's idle app (Source). | Yes | One-time | Source; untested here |
| LG Home not preloaded | One of three: `setPreloadPolicy` with `permanent: true`; `/var/preferences/webos-preload-manager-conf.json` (with an `allowedApps` gate); or a `preloadApp` profile override | Maybe not for the first; yes for the others | One-time | **Verified** that the binary reads that `/var` path and that the method has a `permanent` parameter. Effects untested. A profile change is ignored until the preload manager restarts (Source). |
| LG Home not kept resident | Nothing to change, if it is never started: keep-alive only turns a close into a pause, and never relaunches (Source) | — | — | Source |
| LG Home not started at boot | bootd's first app. OSE bootd replaces `/etc/palm/bootd.json` with `/var/luna/preferences/bootd.json` if that exists (Source). | Yes | One-time file **if** LG's 10.x bootd honours it | Community: worked on webOS 4.10. Untested on 10.x. |
| Not started after Quick Start+ wake, first-use setup or the on-timer | bootManager and Settings launch LG Home by ID in these paths (Community) | Yes | Unknown | Unknown on 10.x. First-use runs only after a reset; the on-timer is a user setting. |
| Foyer independent of Developer Mode | Store-location install, system-location install, or a root-kept Developer Mode flag | Yes | One-time | All untested; see "Installing Foyer outside Developer Mode" |

Two more facts about boot:

- The TV reports `snapshot-resume-done: true` (Verified): part of its state is restored from a snapshot at boot. Whether LG Home's process is part of that restored state is **unknown**. If it is, no configuration change could stop it starting at cold boot until the snapshot is rebuilt.
- bootd also keeps a root-only `bootd_last_foreground_app_id.json` (Verified). Its use on 10.x is unknown.

## Root on this exact TV (research only; nothing downloaded or run)

Sources and how much weight each carries:

- **Checker record.** webosbrew's public compatibility checker (cani.rootmy.tv, queried by model) has a record for this platform: OTA platform W24P, machine `k8lpn2`, launched with webOS 24. It is a community database, not LG.
- **Project READMEs** on GitHub.
- **LG's own documents**, where they exist.

None of it has been tested on this TV.

| Method | Status for firmware 33.31.75 | Source |
|---|---|---|
| ManifestBro | Listed as working. The checker gives 33.31.75 as the latest known rootable version; the project lists 33.31.90 as patched | Checker; project README (community) |
| SlopBro | Patched in 33.31.75 (worked up to 33.31.61) | Checker (community) |
| DangBro | Up to 33.31.61, and only on DVB-tuner models | Project page (community) |
| RootMyTV, crashd, DejaVuln, faultmanager and older | Patched, or never applied to this generation | Checker (community) |
| webOS 26 (11.x) | "No known methods" | Checker (community) |

What this means:

- **Root is reported possible on 33.31.75 by exactly one public method, untested here.** Using it means running third-party exploit code as root on the TV. That is the step that needs the owner's approval.
- **The window is closing.**
  - 33.31.90 is reported to close it.
  - A move to webOS 26 has no known method.
  - LG's Re:New programme promises this TV upgrades through webOS 28 (LG).
- **How root persists.** Homebrew Channel keeps root through a startup hook that runs scripts from `/var/lib/webosbrew/init.d` at every boot (project docs). The system image is read-only, so anything not stored in `/var` must be re-applied at each boot. No documented one-time persistent root exists on this platform. Root itself, however, does not have to persist: see the one-time route below.
- **Developer Mode on a rooted TV.** The rooted set-up removes the 1000-hour expiry; guides remove LG's Developer Mode app first (community). Whether apps in `/media/developer/apps` keep working without that app is not documented.
- **Firmware updates.** An official update removes root and Homebrew Channel; re-rooting works only if the new firmware is still vulnerable (community). Homebrew Channel can block update checks; that is a setting, not a guarantee. Whether a profile override in `/var` survives an update is not documented. `/var` is the user data partition, normally kept across updates (inferred).
- **Security** (project docs):
  - SSH starts with a known default password until a key is installed.
  - Telnet, where enabled, has no authentication.
  - A failsafe telnet shell appears after a boot-time crash.
  - Root services on a TV in the home network widen the attack surface.
- **Factory reset.** LG documents that "Reset to Initial Settings" deletes installed apps, sign-ins and personal settings. It does not document which partitions or paths are wiped. Community reports say it removes root and Homebrew Channel. Per-path behaviour, including `/var/webos-profile/override`, is **unknown**. As the owner requires, it is not counted as reliable recovery.
- **LG Content Store.** It accepts web apps only (LG developer docs). No documented route exists for a third-party native C++/Qt app, so the Store cannot replace Developer Mode for Foyer.

## Installing Foyer outside Developer Mode

| Route | Rule | Assessment |
|---|---|---|
| LG Content Store | Web apps only (LG developer docs) | Not available for a native Qt launcher |
| Keep `/media/developer/apps`, with root keeping the `devmode_enabled` flag after the Developer Mode app is removed | SAM scans the developer folder only if the flag exists when SAM starts (Source). The flag is currently owned by the Developer Mode service (Verified). | Untested. Whether anything else deletes the flag is undocumented. Simplest, because Foyer's install, update and bus roles stay as they are. |
| `/media/cryptofs/apps` (the store location) | No ID rule in SAM. Installing through appinstalld needs the oem trust level (Source). Signature checks: not found. | Untested. Copying by hand would lack the bus role files the installer writes (Untested). |
| `/media/system/apps` | Requires an ID starting `com.webos.`, `com.palm.` or `com.lge.`; the app becomes a non-removable system app (Source) | Would put Foyer in LG's reserved namespace and make it hard to remove. Not recommended. |
| Mount Foyer over LG Home's folder | Worked on webOS 9.2.2 (Community) | A mount lasts one boot only, so it needs a per-boot hook. Ruled out. |
| Firmware image with Foyer built in | The image is signed and read-only (Verified: squashfs) | Firmware modification. Ruled out. |

## Eliminating LG Home's execution

What can start LG Home, and what would stop each:

| Starts LG Home | Stopped by |
|---|---|
| bootd at a cold boot (`boot: true`, when `homeAutoLaunch` is on) | bootd override file (untested on 10.x) |
| bootManager on a Quick Start+ wake | Unknown |
| Preload manager: at boot, after a close, and periodically | Preload policy (one-time candidates above) |
| SAM's idle-app handler | Profile override |
| The Home key | Record and profile |
| First-use setup, the Settings on-timer | Rare; launches by ID |
| A boot snapshot, if LG Home is inside it | Unknown |

Not workable:

- **`homeAutoLaunch` off:** bootd then opens the last input, which here is HDMI 1, the PS5. Excluded.
- **SAM's `blockSystemApp`:** on 10.3.1 it behaves as a rescan (Community); on 8.4 blocking Home gave launch errors until reboot (Community). Untested; it risks a black screen at boot. Not recommended.

## Can one-time configuration replace recurring boot hooks?

**Probably yes for the launcher role; no for root itself.**

- **Launcher role.** The profile override, the record, the preload policy and (if honoured) the bootd override are files or records on `/var`. LG's services read them at each start. Once written, nothing has to run at boot. Untested as a set.
- **Why Home Chooser re-applies at each boot anyway** (Source): its own rules are to leave no persistent changes, to rebuild from stock each boot, and not to mask a firmware update. Its notes do not say that persistent writes fail.
- **Root itself** needs Homebrew Channel's boot hook to survive a reboot (Community). The one-time architecture therefore keeps no root after configuration: root is used once and its persistence is not kept. The consequence is that reversing the configuration later needs root again, which works only while the firmware is still vulnerable. See recovery.

## Recovery without a watcher

webOS has **no native fallback** for a missing launcher (Source):

- a profile or record naming a missing app means a dead Home key;
- an exit with nothing in front means a black screen.

What still works in that state (Inferred from where each function lives; untested):

- the remote's Settings and Input buttons;
- HDMI and the PS5;
- apps opened through voice or the input picker.

| Failure | Recovery path | Needs | Evidence |
|---|---|---|---|
| Foyer crashes at start | Foyer's own crash guard can restore only what it can write without root: the record. A broken profile override needs root. | — | Verified for the record (Stage 6) |
| Foyer removed, or Developer Mode expired | Reinstall Foyer from the computer with the developer tools: the override then works again | Developer Mode active, or the root-kept flag | Install path verified many times; expiry case untested |
| Configuration has to be undone | Delete the override (and the bootd file), rescan the profile, write `home: null`, re-enable preload | Root | Source: Home Chooser's restore, tested on VMs only |
| Firmware update removed root, and the configuration misbehaves | Re-root (only while the new firmware is vulnerable) or factory reset | — | Factory reset's effect on `/var/webos-profile` is undocumented: **not reliable** |

Therefore, before any permanent use, the recovery for each stage must be demonstrated on this TV, and two conditions must hold:

- **Developer Mode stays active**, or the root-kept flag is proven, so Foyer can always be reinstalled.
- **Firmware updates stay off** while the configuration is in place. LG's own Auto Update setting is a user setting; `getNSUMode` reads `"user"`, meaning undocumented.

## Storage

- LG Home: **0 bytes recoverable without a firmware modification** (Verified: it lives in the read-only squashfs system image).
- Its CRIU preload images are kept in `/tmp/checkpoint`. That is RAM (tmpfs), not flash.
  - Verified: the folder exists and currently holds another app's checkpoint.
  - The size of LG Home's image was not readable.
- Foyer's own footprint is in `/media/developer` (Verified partition). The content pack is private and not counted here.

## Firmware updates

- An LG update replaces the system image and removes root and Homebrew Channel (Community).
- `/var` is the user-data partition and is normally kept (Untested for the override).

Two outcomes are possible after an update:

1. The configuration survives without root. Foyer stays the launcher, but nothing can undo it until re-rooting, and 33.31.90 or later may not be rootable.
2. LG changes a service, and the configuration misbehaves.

Either way, **firmware updates must stay off** in any root architecture, and every update decision becomes the owner's: first remove the configuration (needs root), then update.

## Security

- Using the exploit runs third-party code as root once.
- Keeping root (Homebrew Channel) adds network services. SSH starts with a known default password until a key is installed; telnet has no authentication. These widen the attack surface, and they are not needed in A1 after configuration (project docs).
- A1 keeps the TV's security model as shipped once configuration is done:
  - Foyer stays a jailed, unprivileged app;
  - the override files hold only app IDs;
  - no root service remains.
- Blocking firmware updates means missing LG's security fixes. That is a real cost for a networked TV.

## Architectures compared

Resource figures are measured on this TV:

- LG Home in the background: 24–32 MB resident, plus swap, at about 1.2–1.3% of a core.
- Foyer: 42–45 MB while in front, nothing once another app opens.

| | A0. No root (today) | A1. Root once, configure once | A2. Rooted, re-applied every boot (Home Chooser's model) | A3. Per-boot mounts | A4. Modified firmware |
|---|---|---|---|---|---|
| What changes | The Home record | Four items on `/var`: profile override (home, idle app), the record, preload policy, bootd override | As A1, re-written by a boot script; LG Home closed once per boot | A mount over `bootd.json` or over LG Home's folder | A new system image |
| Foyer is the system's home and idle app | No (Home key only) | Yes | Yes | Partly | Yes |
| LG Home never started | No | Yes, **if** the bootd override works on 10.x and LG Home is not in the boot snapshot | No: it starts, then is closed | Yes | Yes |
| Recurring hook or resident helper | None | None after configuration | Boot script, plus root services | Boot script | None |
| Background RAM/swap/CPU saved vs today | 0 | About 28 MB RAM, 28 MB swap, 1.3% core | Most of it, after the first close | As A1 | As A1 |
| Developer Mode expiry | Applies | Applies, unless the flag or store install is proven | Removed by root | Removed by root | n/a |
| Reversible | Yes, verified | With root (re-rootable only while vulnerable) | While rooted | While rooted | Reflash only |
| Evidence | Verified | Source + Community; untested here | Source (VMs) | Community | Out of scope |
| Owner's constraints met | No (partial integration) | **Yes, if proven** | No (boot hook) | No (boot hook) | No (firmware modification) |

**Cost common to A1–A4.** Foyer is not preloaded (the preload manager cannot add third-party apps; Source), so each app exit cold-starts it: 1.8–2.7 s measured, versus about 0.3–0.4 s for LG Home's preloaded resume.

- Adding Foyer to the keep-alive list would keep it paused instead. That trades back about 40 MB of resident memory for speed; it is the owner's choice.

## Recommended architecture: A1, proven in stages

A1 is the smallest change that meets the owner's target:

- no firmware modification;
- no deletion;
- nothing on the read-only image;
- only a few small files on `/var` naming Foyer;
- no hook, watcher or root service left running.

Every stage below is attended, reversible, and needs its own approval. Each stage must pass its recovery drill on this TV before the next starts. A failure stops the work and leaves A0 in place.

| Stage | Root? | What it does | Proof required before moving on |
|---|---|---|---|
| V0. Boot facts without root | No | Attended restarts to learn LG Home's launch path at cold boot and at Quick Start+ wake (read-only process reads afterwards). Then one test of `setPreloadPolicy` `permanent: true` on LG Home, restored afterwards. | Which service starts LG Home (bootd, preload or snapshot); whether the permanent policy survives a restart. Restore verified. |
| V1. Root once, read-only | Yes (ManifestBro, community-reported for 33.31.75) | Gain root once; **read only**: `bootd.json`, bootd's override path, the profile files, LG Home's size, the preload configuration. Whether the method installs a persistent hook must be checked; if it does, that hook is removed afterwards. | Facts replace the Source/Community entries above. No configuration change. |
| V2. Profile override trial | Yes | Write the override (home and idle app = Foyer), rescan; test the Home key, app exits, recents, Game Mode, HDR, HDMI, the PS5 input (without switching to it), LingoPlay and Nova TV; restart and test again. Drill: remove Foyer and reinstall it. Then remove the override. | Everything works; the drill recovers; removal restores LG Home exactly. |
| V3. Boot and preload trial | Yes | Add the bootd override and the preload policy; three cold boots and three Quick Start+ wakes, with process reads. | LG Home's process never appears; RAM, swap and CPU measured; removal restores the original boot. |
| V4. Developer Mode independence | Yes | Test keeping the flag with the Developer Mode app removed, or a store-location install | Foyer survives restarts with no Developer Mode session; reinstall path still works |
| V5. Permanent hand-over | — | Leave the V2–V4 configuration in place; firmware updates off; root persistence not kept; a written restore procedure | The owner's decision |

**Before V1, the owner decides on three risks:**

- Running a third-party exploit as root. Its risk cannot be measured in advance; there are only community reports. LG does not support rooting; warranty effects were not researched.
- Keeping firmware updates off, and so missing LG's security fixes.
- Accepting that undoing A1 later needs root again. That stays possible only while the firmware is vulnerable; factory reset is not proven to undo it.

## What stays forbidden without a further approval

All of these stay forbidden:

- rooting;
- running or downloading any exploit;
- writing to `/var/webos-profile`, `/var/luna/preferences` or `/var/preferences`;
- `setPreloadPolicy` with `permanent`;
- any restart test;
- removing the Developer Mode app;
- any change to update settings;
- deleting LG Home or anything on the system image;
- any persistent workaround.
