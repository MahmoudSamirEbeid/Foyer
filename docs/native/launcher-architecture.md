# Native Foyer: can it take LG Home's place?

Question from the owner (14 Dec 2026): can Foyer genuinely replace LG Home, so that webOS itself treats Foyer as its launcher? The limits:

- no helper, watcher, scheduler workaround, remote interception or polling;
- no parallel launcher processes;
- everything else in webOS kept as it is.

Reference TV: LG 55NANO80T6A, webOS 25, firmware 33.31.75, Developer Mode, not rooted. Labels:

- **Measured**: observed on this TV, read-only (evidence kept privately).
- **Source**: public source code or documentation, cited.
- **Inferred**: our reading of the above.

Nothing was written to the TV for this study. Nothing that would change state was called, such as `enableProfile`, `disableProfile` or `blockSystemApp`. Nothing was rooted.

The root-based route, studied in full and still research only, is in `system-replacement-feasibility.md`.

## Short answer

**Not on this TV with its current permissions.** The launcher role on webOS 25 has six parts, and LG Home holds every one of them.

**A Developer Mode app can take exactly one part:** the app the Home key opens. It does so through the TV's own mechanism, the settings record that SAM's `launchDefaultApp` reads, together with `appCategory: ["home"]` (measured, Stage 5).

**The five other parts need writes outside any app's reach:**

| Part | Where it is decided |
|---|---|
| Which app the compositor treats as "the home app" | The system profile `defaultApps` |
| The app shown after an app exits | The system profile `idleApp` |
| The first app after boot | bootd's configuration |
| Keep-alive and memory lists | configd's base layers |
| Preloading | The preload manager |

These writes need root. Two further things go beyond root:

- Foyer can never be a system app: that needs a change to the signed, read-only system image.
- Foyer can never use LG Home's identity: the installer and SAM both refuse reserved IDs from Developer Mode.

**With root, most of the role can be moved without modifying firmware.** The profile override is a file in a writable area. The rest must be re-applied at every boot, or needs a file mounted over a read-only system file. Root is outside the current authorisation. How to obtain it on this firmware was not researched; project rule.

## LG Home on this TV (measured 14 Dec 2026, read-only)

These facts come from what the TV itself reports:

- the launch descriptor SAM passed to LG Home's process;
- `applicationManager/listApps`, `bootManager/getBootStatus` and `systemprofile/getProfiles`;
- the services' own method lists (luna-service2 introspection);
- strings in the compositor's libraries, read without copying LG code.

| Property | LG Home (`com.webos.app.home`) | Foyer (`io.github.mahmoudsamirebeid.foyernative`) |
|---|---|---|
| Where it is installed | `/usr/palm/applications`, on the read-only, signed system image | `/media/developer/apps/...`, the Developer Mode partition |
| `systemApp`, `removable` | `true`, `false` | `false`, `true` |
| Runtime | `type: "flutter"`, run by `/usr/bin/flutter-client` | `type: "native"`, `bin/foyer` (Qt 5.12) |
| Process identity | **root (uid 0)**, launched with `@system_native_app: true` | uid 6113, in the Developer Mode jail |
| `trustLevel`, `privilegedJail` | `"default"`, `false` | `"default"`, `false` |
| `appCategory`, `defaultWindowType` | `["home"]`, `"card"` | `["home"]`, `"card"` |
| Other app info | `visible: false`, `noSplashOnLaunch`, `transparent`, `supportQuickStart`, `handleScreenRemoteKey`, `disableBackHistoryAPI`, `lockable: false` | Foyer's own; most are free to set |
| `requiredPermissions` | 14 groups, among them `applications.launcher`, `launcher.control`, `applications.internal`, `settings`, `system`, `database.internal` | none declared. Developer Mode apps get their access from the Developer Mode role files, not from this list. |
| How SAM starts it | `preload: "full"`, `keepAlive: true`, `reason: "preload"` (a CRIU image, restored at boot) | started on demand; the TV closes it when another app opens (`memoryReclaim`) |

The other apps that declare the home category are `com.webos.app.seniorhome` (LG's Easy/Senior Home) and Foyer. LG switches to its senior home through a system profile, `seniorMode`, not through a user setting.

### Where each part of the launcher role is decided

| Part of the role | Decided by | Can Foyer change it? |
|---|---|---|
| The app the Home key opens | The settings record `general.defaultApps.home`, read by SAM's `launchDefaultApp`. The compositor's key filter calls it. | **Yes**, through `settingsservice/setSystemSettings` (Stage 5, measured). Whether it survives a restart is not yet measured; Home Chooser reports it can be lost at boot on some firmware. |
| Which app the compositor treats as "the home app" (`isHomeApp`, `getHomeAppId`): the Home key's behaviour inside it, recents, splash, nudges, gesture UI | The **system profile** `defaultApps` (`categories.home`), which the compositor subscribes to; fallback `com.webos.app.home` | **No.** The profile service has only `getProfiles`, `enableProfile`, `disableProfile` and `status`; there is no write method. Profile files are not visible from the Developer Mode jail. |
| The app shown when the screen empties (app exit) | The system profile `idleApp` (`com.webos.app.home`); `lastAppHandlerPolicy` chooses between it and the last input | **No** (the profile is read-only). `lastInputApp` would send exits to HDMI 1. |
| The first app after boot | bootd, `firstAppId: "com.webos.app.home"` (`getBootStatus`); a system file; bootd's methods are `firstUseDone`, `generateSignal` and `getBootStatus` only | **No** |
| Power-on screen | The setting `powerOnScreen`: `todays` or `liveTv` only | No value names an app |
| Kept alive | configd `com.webos.applicationManager.keepAliveApps` | Only with a non-volatile configuration write, which is on the Never list; volatile writes are lost at the next restart |
| Memory policy | configd `com.webos.memorymanager.KeepOnLaunchEx` and `HomeGroup` | As above |
| Preloaded (CRIU image) | The preload policy: system profile `preloadApp`, plus configd `supportAppList` | `setPreloadPolicy` is volatile and has no effect while LG Home is loaded (Stage 6). With `permanent: true` it is kept across a restart, and LG Home is not started at boot; SAM still launches it as the idle app (Stage V0) |
| A system app, run as root, outside the jail | The install location: the system image | **No**: the image is read-only and signed |

SAM itself has no method to set the idle app or the boot app. Its methods `blockSystemApp` and `releaseBlockSystemApp` exist; whether Foyer may call them is not known, and they were not called. `changeRunningAppId` exists in the internal group. Using it to give Foyer LG Home's identity would be impersonation, so it is out of scope.

## How webOS decides each part (sources)

**Main caveat:** LG's home logic is closed source and is not part of webOS OSE.

- What is said here about LG firmware comes from Home Chooser's research notes (github.com/webosbrew/home-chooser, `docs/`, Apache-2.0). Those notes cover firmware 10.3.1 (33.31.61, the same webOS 25 line as this TV), read from firmware images and tested on emulator VMs.
- Where Home Chooser's notes and this TV disagree, this TV's measurement is given.

| Part | Decided by | Source |
|---|---|---|
| Home key | SAM's `getDefaultAppByCategory` in three steps: the settings record `general/defaultApps` first; then the profile `defaultApps.categories`; and the app must be installed and declare the category. There is no system-app check. A record naming a missing app fails, with no fallback. | Source (HC `research/home-key-and-home-app.md`); measured here (Stages 5 and 6) |
| Compositor home app (`isHomeApp`, `getHomeAppId`) | The profile's `defaultApps.categories.home`, followed live, not the settings record. Window type and app info play no part. | Source (HC); measured here: the compositor library subscribes to the `defaultApps` profile and falls back to `com.webos.app.home` |
| Idle app | The profile `idleApp`, read live | Source (HC `settings-app.md`); measured (`getProfiles`) |
| Profile storage | Device layers under `/etc/webos-profile/...`, merged into `/var/webos-profile/platform/profile.json`. Overrides are files in `/var/webos-profile/override/`; on 10.3.1 each second-level object is replaced whole. `debug/rescan` rebuilds the profile. The API has no setter: `enableProfile` only switches predefined profiles, such as LG's senior home. | Source (HC); measured (method list) |
| First app after boot | `/etc/palm/bootd.json`, `firstAppInNormal: com.webos.app.home`. OSE hard-codes the same ID. | Source (HC; github.com/webosose/bootd `DefaultBootSequencer.cpp`); measured (`getBootStatus`) |
| Keep-alive | configd `com.webos.applicationManager.keepAliveApps` (base layer in `/etc/configd/layers`) and SAM's configuration files | Source (github.com/webosose/sam `SAMConf.h`; HC) |
| Memory manager keep lists | Read once at its start, from its configuration files and configd | Source (HC `launcher-keepalive.md`) |
| Preload | Profile `preloadApp` and the preload manager. It cannot add a third-party app. | Source (HC); measured (`getPreloadPolicy`) |
| System app | Decided by the install location only | Source (sam `AppDescription.cpp`) |

How a Developer Mode app is limited (Source):

- **Reserved IDs.** The installer refuses IDs starting `com.webos.`, `com.palm.` or `com.lge.` in Developer Mode: "Cannnot install privileged app on developer mode" (appinstalld2 `AppCloseStep.cpp`). SAM also rejects such an app found in the Developer Mode folder (sam `AppDescription.h`, `isValidAppInfo`).
- **Duplicate IDs.** "Non dev app has always higher priority than dev apps" (sam `AppDescriptionList.cpp`). A Developer Mode app can never replace a built-in app.
- **Bus permissions.** Developer Mode roles are limited to the groups in the Developer Mode certificate (luna-service2 `hub.cpp`, `security.cpp`). On LG that is `public` plus the CLI group (HC). Foyer's write to the Home record works because LG lists `setSystemSettings` as public in a compatibility file, with a per-key allow list (HC).
  - Measured here: `setDefaultApp` is denied.
  - Measured here: `closeByAppId` on LG Home is accepted but has no effect.
- **Jail.** A Developer Mode app always runs in the Developer Mode jail, whatever `privilegedJail` says (sam `NativeContainer.cpp`). LG Home runs as root (measured).
- **App info fields.** appinfo `trustLevel` and `keepAlive` are not read by SAM for decisions (Source).

## Every route, sorted

### 1. Genuine system-level replacement

Foyer holds every part of the role in the table above, and LG Home is never booted, preloaded or kept alive. On this
TV each part except the Home key needs the system profile, boot configuration or configd defaults to name Foyer.

| Route | What it changes | What it needs | Status |
|---|---|---|---|
| R1. Profile and boot overrides | `defaultApps` and `idleApp` profiles; bootd's first app; keep-alive, memory and preload lists name Foyer | Root: writes to system configuration outside the jail | Not authorised. Mechanism documented below |
| R2. Foyer as a system app | Foyer installed beside LG Home on the system image, or LG Home's files replaced | Firmware modification: the image is read-only and signed | Out of scope (Never list) |
| R3. Foyer under LG Home's ID | An app with ID `com.webos.app.home` from outside the system image | The installer and the system image's precedence; see sources | Not legitimate: impersonation of a system app |

### 2. Partial native integration (no root)

These use the TV's own launcher mechanisms. LG Home keeps its other roles.

| Route | Effect | Status |
|---|---|---|
| N1. The Home key's app: `general.defaultApps.home` = Foyer, with `appCategory: ["home"]` | SAM starts Foyer for the Home key, from any app except LG Home itself | Measured (Stage 5); kept on only in the attended trial |
| N2. On-demand native lifecycle: SAM launches, relaunches and closes Foyer (`memoryReclaim`) | No Foyer process between uses | Measured |
| N3. Foyer's own window policies (Home and Back keys while Foyer is in front) | Foyer keeps the keys only while it is in front | Measured (Stage 1) |
| N4. Store distribution (LG Content Store) instead of Developer Mode | Would remove the Developer Mode expiry risk | **Not available:** the Store accepts web apps only (LG developer documentation; `system-replacement-feasibility.md`) |
| N5. LG's own Home settings (`homePromotion`, `aiNudge`, `screenSaverAd`, set in LG's menu) | Less background work by LG Home; does not replace it | Settings exist (read); effect not measured |

### 3. External workarounds (not approved as the permanent architecture)

| Route | Why it is a workaround |
|---|---|
| W1. Stage 3 relay helper (reads the remote, opens Foyer) | A resident process that intercepts the remote; cancelled |
| W2. A watcher that opens Foyer when LG Home comes forward | A resident process, or a recurring check |
| W3. Activity-manager entries (the Stage 6 lease, or a trigger at power-on) | Scheduler-based. The lease was only a recovery net; not activated |
| W4. Volatile tuning (`setPreloadPolicy` without `permanent`, volatile `setConfigs`) | Lost at every restart; something would have to re-apply it at boot |
| W5. `disableHome` or `lastInputApp` | Removes LG's behaviour instead of replacing it; `lastInputApp` sends exits to HDMI 1 |

## What genuine replacement would require

The levels below build on each other. They are not approved; each needs root, which needs the owner's explicit approval. Root availability for this firmware was researched afterwards (research only, nothing downloaded or run): `system-replacement-feasibility.md`.

| Level | What changes | Persistent or re-applied | Result | Remaining LG Home |
|---|---|---|---|---|
| G1 | A profile override file in `/var/webos-profile/override/` naming Foyer in `defaultApps.categories.home` (the whole `categories` object) and in `idleApp {"support": true, "appId": Foyer}`; then `debug/rescan`; plus the settings record (already possible) | Persistent: a file in a writable area, no firmware change | The compositor treats Foyer as the home app; the Home key opens Foyer everywhere; an app exit returns to Foyer. These are the TV's own mechanisms. | Still started at boot (bootd), preloaded and kept alive: about 28 MB of RAM and 28 MB of swap, about 1.3% of one core (measured) |
| G2 | G1, plus LG Home's preload off and LG Home removed from the keep-alive and memory lists | Re-applied at every boot: volatile configd writes need root and are lost at restart. The preload part can be permanent without root (Stage V0). A boot-time step runs once per boot and exits; it is not resident, but it is a hook. | LG Home freed after boot, once Foyer is in front | Booted, then released |
| G3 | G2, plus bootd's first app = Foyer | A file mounted over the read-only `/etc/palm/bootd.json` at every boot: overlaying a protected system file | LG Home never started | None in memory; it stays on the read-only image |
| — | LG Home deleted, or Foyer installed as a system app | Firmware modification | — | Never list |

### Compatibility

- Home Chooser documents the G1 mechanism for webOS 10 and later, which includes this release line. It was observed on emulator VMs, not on this TV (Source).
- Its notes do not describe changing bootd. G3 is inferred from the file's role.
- LG firmware updates can change any of this, and can remove root.

### Requirements beyond root

- **Foyer must be present at every boot and after every exit.** Developer Mode apps are scanned only while Developer Mode is enabled (sam `sam-conf.json.in`, Source). Expiry removes them.
- **Cold start on every exit.** Foyer stays on-demand, since the preload manager cannot preload a third-party app (Source). Every app exit would then cold-start Foyer, about 1.8–2.7 s (measured), instead of showing a preloaded launcher at 0.3–0.4 s.

### Risks

- **A broken or missing Foyer leaves a black screen.** An `idleApp` naming a missing app gives a black screen, with no fallback to LG Home (Source).
- **There is no automatic fallback without a watcher.** Home Chooser adds one; this project excludes it.
- **The Home record can be dropped at boot.** On 9.2.1 and later, the account manager's write at boot can race SAM and wipe `home` (Source). It has not been seen on this TV.
- **Root weakens the TV's security model.** Root shells and services must be locked down. Automatic firmware updates must be watched, because an update can undo the set-up halfway.

### Recovery (Inferred unless marked)

| Situation | Recovery |
|---|---|
| Root still available | Remove the override file, rescan, and write `"home": null` to the record (Source: Home Chooser's restore). The TV is back to LG Home. |
| G3 boot overlay | Remove the boot step; nothing on the system image was changed |
| Root lost (for example after a firmware update) and Foyer gone | The override file stays, so the idle app would be missing |
| Last resort | A factory reset, which is expected to clear `/var`, including the override |

Recovery has to be tested on this TV before any permanent use.

## What is possible now, without root (partial native integration)

The best state reachable without root has five parts:

1. Foyer is the app the Home key opens (the settings record, the TV's own mechanism).
2. Foyer starts on demand and runs no process of its own between uses.
3. Foyer keeps the Home and Back keys only while it is in front.
4. LG Home stays as the boot app, the idle app and the compositor's home. Its preload can be switched off permanently (Stage V0); SAM still starts it at the first app exit, and it then stays resident until a restart.
5. Its promotions and nudges can be switched off in LG's own Home settings (`homePromotion`, `aiNudge`, `screenSaverAd`). The effect is not measured.

Stage 6's lease is a scheduler entry. It is classed as an external workaround and is not part of the permanent architecture. It was never stored on the TV; its code remains in the development tree, unused.

Without the lease, the Home record has no automatic recovery. If Foyer is removed or Developer Mode expires while the record names it, the Home key does nothing until the record is cleared:

- with `tv.mjs home off` or `remove`;
- or by reinstalling Foyer and launching it with `{"restore5": true}`.

Exiting an app still shows LG Home meanwhile (measured).
