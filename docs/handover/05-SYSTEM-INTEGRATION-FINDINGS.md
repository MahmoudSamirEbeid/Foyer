# 05. System integration findings

Everything learnt about how webOS 25 on the reference TV runs its launcher, and what Foyer can and cannot change. This page consolidates the results. Details and raw numbers stay in the authoritative documents:

| Document | Authoritative for |
|---|---|
| `docs/native/home-replacement.md` | Stages 0–6: probes, Home key, screensaver, helper, settings tests, trial mode |
| `docs/native/launcher-architecture.md` | The six parts of the launcher role, who decides each, routes with and without root |
| `docs/native/system-replacement-feasibility.md` | Root feasibility, storage, boot, preload, recovery, architectures A0–A4, **Stage V0 measured results** |
| `docs/native/validation.md` | Performance and lifecycle measurements of the native app |

Labels: **Verified** (measured or read on this TV), **Source** (webOS OSE source code or Home Chooser's research notes, which cover firmware 33.31.61 on emulator VMs), **Community**, **Untested/Inferred**.

Do not repeat these investigations. Everything in sections 1–8 was measured on this TV, unless it is labelled otherwise.

## 1. The launcher role has six parts; LG Home holds all of them

| Part | Decided by | Without root | With root (not approved) |
|---|---|---|---|
| App the Home key opens | Settings record `general.defaultApps.home`, read by SAM's `launchDefaultApp`; the app must declare `appCategory: ["home"]` | **Works** (Verified, Stage 5 and V0). Survives restarts (V0). | — |
| Compositor's "home app" (Home key inside it, recents, splash, nudges) | System profile `defaultApps.categories.home` | **No**: the profile service has no write method | Profile override file in `/var/webos-profile/override/` (Source, untested here) |
| App shown when an app exits (idle app) | System profile `idleApp`, chosen by `lastAppHandlerPolicy` | **No** | Same override (Source, untested) |
| First app after boot | bootd's configuration (`/etc/palm/bootd.json`, read-only) | **No** | An override file in `/var/luna/preferences/bootd.json` (Source: OSE; reported on webOS 4.10; untested on 10.x) |
| Preload | Preload manager policy | **Works** with `permanent: true` (Verified, V0) | — |
| Keep-alive and memory lists | configd base layers and SAM configuration | **No** (needs a non-volatile configd write, which is on the Never list) | configd write (Source) |

Two things are out of reach even with root, short of a firmware change:

- Foyer as a **system app**: decided only by install location, on the signed, read-only image.
- Foyer under **LG Home's ID**: the installer and SAM refuse reserved IDs in Developer Mode. Doing it would also be impersonation, which is out of scope.

## 2. Measured service behaviour, by service

### SAM (`com.webos.applicationManager`)

| Call or behaviour | Measured result | Status |
|---|---|---|
| `setDefaultApp {"category":"home","appId":<Foyer>}` | `errorCode -1`, `Denied method call "setDefaultApp" for category "/"` | **Refused** (Stage 5) |
| `launch`, `running`, `dev/running`, `getForegroundAppInfo`, `getAppInfo`, `getAppLifeEvents` (subscription), `listApps` | Answered | Works |
| `closeByAppId` on LG Home | `returnValue: true`, but the same process kept running with the same memory | **No effect** (Stage 6) |
| `closeByAppId` on Foyer while it is in front, with nothing above it | SAM launches LG Home by ID within seconds (no launch reason, `keepAlive: true`, 55 MB resident), whatever the record and the preload policy say | Verified once (V0): **the idle path** |
| Another app launches while Foyer is open | SAM closes Foyer with reason `memoryReclaim` within milliseconds; Foyer saves its view and exits 0 | Verified many times (7 of 7 on 14 Dec) |
| Home key with record = Foyer | SAM starts Foyer with `{"launchType":"homeKey","activateType":"home"}` (cold start 1.8–2.7 s) | Verified (Stage 5, Stage 6, V0) |
| Home key with record naming a missing app | Nothing happens; no fallback to LG Home | Verified (Stage 6) |
| `blockSystemApp`, `releaseBlockSystemApp`, `changeRunningAppId` | Exist (introspection); never called | Not tested by design |
| How SAM starts LG Home | `/usr/bin/flutter-client -i com.webos.app.home`, `@system_native_app: true`, as root; `preload: "full"`, `keepAlive: true`, `reason: "preload"` | Verified (read-only process reads) |

### Settings service (`com.webos.settingsservice`)

| Call | Measured result | Status |
|---|---|---|
| `getSystemSettings` (`general`, `option` categories), `getSystemSettingDesc` | Answered; some keys refused one by one | Works |
| `setSystemSettings` `general.defaultApps` with `home` | Accepted; survives restarts (V0) | **Works** |
| Writing `defaultApps` **without** `home` to undo | Reads back without `home`, but the stored value comes back at the next restart | **Unreliable: do not use** ([10](10-KNOWN-ISSUES.md), K1) |
| Writing `defaultApps` with `"home": null` to undo | Removes it durably (verified across a restart) | **Works: the only correct restore** |
| `setSystemSettings` `general.lastAppHandlerPolicy` | Accepted (`idleApp` or `lastInputApp` only); restored at once. Behaviour not tested, because the last input was HDMI 1. | Works, untested in effect |
| `powerOnScreen` | Only `todays` or `liveTv`; no value names an app | Cannot name Foyer |

### Preload manager (`com.webos.service.preloadmanager`, `/usr/bin/webos-preload-manager`)

| Call or fact | Measured result | Status |
|---|---|---|
| `getPreloadPolicy` | Refused under native 0.4.0 (`not privileged`); answered under 0.5.0 and later. Why it changed is unknown. LG Home: `preloadMode: "criu"`, `preloadType: "periodic"`, `requiredMemory: 40`, `extPolicy` full / 50 MB, `staticPriority: 2`, `isEnabled: true`. | Works |
| `setPreloadPolicy {"application":{"id":"com.webos.app.home","isEnabled":false}}` | Accepted; volatile; no effect while LG Home is loaded | Stage 6 |
| Same with `"permanent": true` | Accepted from Foyer without root; read back `false`; **kept across restarts**; LG Home not started at boot | **Works** (Verified, V0) |
| Restore: `isEnabled: true` with `permanent: true` | Kept across a restart; LG Home preloaded again at 80 s | Verified (V0) |
| Configuration files it reads | `/etc/palm/webos-preload-manager-conf.json`, a chip-specific `...-k8lpn2-conf.json`, and `/var/preferences/webos-preload-manager-conf.json` | Verified (strings in the binary) |
| Start time after boot | 56–69 s | Verified (V0) |

### Boot (bootd, `com.webos.bootManager`) and the boot snapshot

| Fact | Result | Status |
|---|---|---|
| `getBootStatus.firstAppId` after a power-on by the remote | `"com.webos.app.home"` | Verified |
| `getBootStatus.firstAppId` after a software restart (`micomPower`) | `""` (no first app; the TV opens the last input) | Verified 3 of 3 (V0) |
| Boot snapshot | Kernel resume partition and CRIU are enabled; `snapshot-resume-done: true` after every restart | Verified |
| Is LG Home inside the boot snapshot? | **No**: with preload off, LG Home was absent after a snapshot resume | Verified (V0) |
| CRIU preload images | In `/tmp/checkpoint` (RAM) | Verified |
| bootManager methods | `getBootStatus`, `firstUseDone`, `generateSignal`; no first-app setter | Verified (introspection) |
| bootd's own logic: LG Home with `{"boot":true}` only when `homeAutoLaunch` is on and the power-on reason is in its full-Home list (remote key, local key, last power-on and others) | Source (Home Chooser's notes on 33.31.61) | Consistent with V0 |

### System profile (`com.webos.service.systemprofile`)

- Only `getProfiles`, `enableProfile`, `disableProfile`, `status` and `debug/rescan`. `setProfile`, `setProfiles` and `overrideProfile` answer "Unknown method". Verified (Stage 6).
- `idleApp` = LG Home; `defaultApps.categories.home` = LG Home. The compositor subscribes to `defaultApps` and falls back to `com.webos.app.home`. Verified (read-only).
- Override files in `/var/webos-profile/override/` are the Source-documented way to change it; this needs root. Untested here.

### configd (`com.webos.service.config`)

- `getConfigs` answers.
- `setConfigs` with `"volatile": true` is accepted for `com.webos.surfacemanager.disableHome` (Stage 5): Home did nothing over another app.
- Non-volatile `setConfigs` is on the **Never** list and was never tried.
- LG Home is in SAM's `keepAliveApps` and the memory manager's `KeepOnLaunchEx` and `HomeGroup` lists (Verified, Stage 6).

### Activity manager (`com.webos.service.activitymanager`, also `com.palm.activitymanager`)

- One-shot entries created by Foyer run one Luna call with Foyer's permissions at their time, even with no Foyer process and after the creating app was removed. Verified (Stage 6, `persist: false` only).
- This is the trial mode's "lease". The owner classed it as a **scheduler workaround**: it is not part of the permanent architecture and was never activated.
- `getDetails` for Foyer's lease names: "Activity name/creator pair not found" (V0 end). No Foyer entries exist.

### Compositor (surface manager) and the remote

- Window properties `_WEBOS_ACCESS_POLICY_KEYS_HOME` and `_KEYS_BACK` are accepted on Foyer's own window. `_WEBOS_ACCESS_POLICY_RIBBON` is refused. The TV logs them as deprecated in favour of `setKeyMask()`, but they work. Verified (Stage 1).
- Its Wayland ignores `requestActivate()`. A relaunch must call `showFullScreen()`, or Qt never reports the app active. Verified (Stage 2).
- The key filter, read only and not copied:
  - Home calls `launchDefaultApp` for category `home`, unless the app in front is a home app.
  - The Apps key opens `com.webos.app.discovery` (the Content Store) directly.
  - The Settings key opens `com.palm.app.settings`.
  - No key launches `com.webos.app.home` by ID. Verified (stage 7 reading).
- The Magic Remote's input devices (`LGE M-RCU - Builtin [0]`, `[1]`) and `/dev/uinput` are readable and writable by Developer Mode apps. Home is key 773; Back is key 412. Verified (Stage 0). Foyer opens these devices only in the never-activated relay helper and in the development-only `presslater` test step.

### Screensaver and power

- `registerScreenSaverRequest` is accepted from a Developer Mode app. The TV asks about 1 s before its saver would start (3 minutes after the last real input), and Foyer may answer "not now". Verified (Stage 2).
- Synthetic test keys and relaunches do not reset the 3-minute timer; keys injected on the remote's own input device do.
- `tvpower/power/getPowerOnReason`, `getPowerState` work. `tvpower/power/reboot` is refused without a `reason`; `{"reason":"remoteKey"}` restarts the TV. The TV then reports `micomPower`. Verified (V0).

### Other services Foyer may call (Verified)

| Service | Methods measured |
|---|---|
| `com.webos.service.capture` | `executeOneShot` writes a screenshot to `/tmp`. It works only while Foyer is in front, because the call must come from Foyer. |
| `com.webos.service.eim` | `getCurrentInput`, `getLastInput` |
| `com.webos.service.update` | `getStatus`, `getUpdateHistory` (automatic network updates are happening) |
| `com.webos.memorymanager` | `getCurrentMemState` |
| `com.webos.service.config` | `getConfigs` |
| audio (Control Center, web build) | Real volume and mute (`CHANGELOG.md`, commit `bed4e06`) |

### Developer Mode limits (Verified unless marked)

- Foyer runs in the Developer Mode jail as an unprivileged user, whatever its app info says. LG Home runs as root.
- **The developer shell cannot make bus calls.** `luna-send-pub` prints nothing (exit 0) and `luna-send` is denied, so every Luna call has to come from inside Foyer's process. Recovery therefore runs through Foyer.
- The bus is granted by executable. A separate helper binary was refused (`-1027 Invalid permissions`). From Foyer's own executable, an anonymous registration works; the name `<appId>-home` does not (Stage 3).
- Other apps' icon files are not readable.
- Reserved ID prefixes (`com.webos.`, `com.palm.`, `com.lge.`) are refused in Developer Mode, and a built-in app always outranks a Developer Mode app with the same ID (Source).
- `ares-novacom` output is cut above about 100 KB, so large files must be pulled in chunks with a checksum.

## 3. What starts LG Home, and what stops it (as of Stage V0)

| Path that starts LG Home | Without root | Evidence |
|---|---|---|
| Preload manager (at boot, periodic, after a close) | **Stopped** by the permanent preload policy | Verified (V0) |
| Boot snapshot | Not a path: LG Home is not in it | Verified (V0) |
| bootd after a software restart | Not a path: no first app | Verified (V0) |
| bootd after a power-on by the remote or the TV's key | Opens LG Home as the first app (`firstAppId`) | Verified before V0. Not testable remotely. |
| SAM's idle app at an app exit with nothing above | **Still starts it.** It then stays resident (keep-alive) until the next restart | Verified (V0) |
| The Home key | Stopped by the record (Foyer opens instead) | Verified (V0) |
| Quick Start+ wake | Unknown | Deferred: needs the owner |
| First-use setup, Settings on-timer | Launch by ID (Community) | Rare; untested |

**Why genuine replacement is still incomplete:**

- The idle path and bootd's power-on path are decided by the system profile and bootd's configuration, which need root.
- Foyer is closed whenever another app opens, so in daily use the first app exit brings LG Home back. It then stays resident until the next restart.

## 4. LG Home's own footprint (Verified)

- Resident after a restart: 14.6–18.8 MB; swap 21.4–24.1 MB; CPU about 1% of one core (19–20 ticks in 20 s).
- After hours of running: about 28 MB resident, 28 MB swap, 1.3% of a core.
- In front: 44–55 MB resident.
- Storage freed by removing it: **0 bytes** without a firmware modification. It is on the read-only squashfs image, and its runtime `flutter-client` is shared with six other LG apps.

## 5. Storage layout (Verified, mount table)

| Area | Writable? |
|---|---|
| `/` system image (squashfs), including `/usr/palm/applications/com.webos.app.home` | No |
| `/etc`, `/usr`, `/lib`, `/mnt` (overlays with read-only lower layers) | No |
| `/var`, `/home` (ext4, partition 59, 750 MB) | Yes, by root and each folder's owning service |
| `/media` (ext4, partition 60, 1 GB): store and Developer Mode apps | Yes |
| `/tmp` (RAM) | Yes; cleared at boot |

## 6. Firmware and updates

- Firmware 33.31.75 (webOS SDK 10.3.2, webOS 25 software, 2024 hardware platform W24P).
- The update history shows automatic network updates. The update service was idle with no image waiting (V0).
- The next firmware, 33.31.90, is reported to close the only known root method (Community). Firmware updates were not changed: that is the owner's decision.

## 7. Supported mechanisms vs operations needing more privilege

| Supported for a Developer Mode app (no root) | Needs root or more (not approved) |
|---|---|
| Home record via `setSystemSettings` (with `appCategory: ["home"]`) | Profile override for the compositor's home app and the idle app |
| Permanent preload policy for LG Home | bootd first-app override |
| On-demand lifecycle, window key policies, screensaver deferral | Non-volatile configd writes (keep-alive and memory lists) |
| Read-only reads: processes, mounts, settings, profiles, boot status, power, update status | Install outside Developer Mode (store location, system location) or keep the Developer Mode flag after removing the Developer Mode app |
| One-shot activity-manager entries (technically possible; **rejected** by the owner as a workaround) | Anything on the system image: **firmware modification, never** |

## 8. LG Content Store dependencies

- The Store is `com.webos.app.discovery`, a system web app. The remote's Apps key opens it directly through the compositor's key filter, not through LG Home (Verified, read-only).
- Store distribution accepts web apps only (LG developer documentation). It cannot replace Developer Mode for a native launcher.
- With LG Home absent (V0, restart 2):
  - Opening the Store started a new web-app process, which kept running for at least 86 s.
  - A control run with LG Home present gave the same result.
  - LG Home was not started by opening the Store or by Back in it.
  - Earlier in the same run, the Store left SAM's running list about a minute after launch, after Foyer had been brought forward for a reading. The cause was not determined.
  - **Not verified:** the Store's screen, browsing, sign-in, install, update, removal, licences and DRM, notifications, and the regional catalogue.
- Remote screen capture of the Store is impossible: the capture call must come from Foyer, and opening the Store closes Foyer within a second.
- Reported (Community): blocking LG's main service host breaks the Store. Only ad and analytics hosts are safe to block.

The Store is a **mandatory acceptance criterion**. No stage may go further until the Store works fully with LG Home absent, checked by the owner at the TV ([11](11-REMAINING-ROADMAP.md), task T2).

## 9. Open questions

1. Does a Quick Start+ wake start LG Home when it was absent before standby? (Needs the owner.)
2. Does a power-on by the remote always run bootd's first-app path, and with what first app when preload is off? (Needs the owner.)
3. Do the permanent preload policy and the Home record survive a power cut and a firmware update?
4. Does the Store work fully with LG Home absent: account, install, update, DRM?
5. Does LG's 10.x bootd honour `/var/luna/preferences/bootd.json`? Does the profile override work on this firmware? (Both need root, so V1 is required to answer them.)
6. Why did `getPreloadPolicy` become readable between 0.4.0 and 0.5.0?
