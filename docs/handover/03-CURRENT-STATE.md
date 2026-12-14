# 03. Current state (handover snapshot, 14 Dec 2026)

## Final status · 14 Dec 2026

**Development and experiments stopped at the owner's request.** Native and web Foyer were uninstalled. All five prototypes had already been removed. The owner verified LG Home with the remote. The local project and private backups remain intact. See the [final cleanup record](../native/validation.md#final-tv-cleanup). All earlier deployment plans and installed-state descriptions below are historical.

## Update after handover · 14 Dec 2026

**Recovery preparation.** The owner authorised temporary administrative access investigation and preparation. Live model, firmware and SDK were confirmed. A private native Foyer backup passed a local restoration rehearsal. Independent TV recovery, temporary access and non-developer installation remain unverified. No protected configuration changed. See [recovery readiness](../native/recovery-readiness.md).

**Latest P0 state.** Native 0.5.1 reinstalled without the helper or trial activation. Both effective launcher roles still belong to LG Home. The Home record is null and preload is on. No lease found. Native Foyer was closed after read-only verification. Five obsolete prototypes were removed with owner approval. The web fallback and current native build remain. See [P0 evidence](../native/home-replacement.md) and [current priorities](../native/delivery.md). No privileged action or additional restart.

**Verified** at T1. Native 0.5.1 was reinstalled with the null restore fix and recovery guards. Stage 5 passed, Home is explicitly null, membership unchanged, preload enabled, trial off and both lease names absent. No restart. See [T1 evidence](../native/system-replacement-feasibility.md#t1-follow-up-14-dec-2026) and [delivery decisions](../native/delivery.md). The original snapshot below predates this update.

**T2 update.** The owner switched from HDMI 1 to Live TV before one approved software restart. Foyer opened the Store at the owner's request. The Store process ran with LG Home and Foyer absent in sampled reads. Only process checks count. Store functionality and the rest of T2 remain open. Preload was restored and read back enabled, Home null, membership unchanged. T3 is deferred pending compatibility testing. See [attended Store test](../native/system-replacement-feasibility.md#attended-store-test--14-dec-2026).

**Installed after T2.** Development 0.5.1 now includes the [initial backdrop change](../native/validation.md#initial-backdrop-experiment--14-dec-2026) and the CI-compatible JSON comparison. Final checks found preload enabled, explicit Home null, membership intact, empty Stage 5 journal, trial off and neither lease name present. Foyer was closed. LG Home was running and native Foyer was absent at the final process check.

This page separates three things that are easy to confuse:

1. what is in the repository;
2. what is installed on the TV;
3. what the TV's system settings are.

Last TV reading: the app list was read (read-only) at handover time on 14 Dec 2026. The system settings were last read at the end of Stage V0, 14 Dec 2026 17:06 TV time. The owner may have used the TV since. Re-read before acting; see [08](08-BUILD-AND-DEPLOYMENT.md).

## 1. Repository

| Item | State |
|---|---|
| Permanent workspace | `D:\TV\Foyer`, an independent clone. Nothing depends on Claude's temporary session folders. |
| Remote | `origin` = `https://github.com/MahmoudSamirEbeid/Foyer.git` (public) |
| Working branch | `native/foundation`, tracking `origin/native/foundation` |
| Commit at handover (before the handover documents) | `6ba8225` "Stage V0: measured results, and restore the Home record with "home": null" |
| Pull request | #1, `native/foundation` into `main`, **open, draft** |
| `main` | `be8e5bd`: the web launcher line (Foyer 0.3.0) |
| CI on `6ba8225` | All three jobs green: secrets, private paths and licences; tests, themes and build; native ARM build with stand-in Qt libraries ([15](15-HANDOVER-VERIFICATION.md)) |
| Native app version in the tree | `native/appinfo.json`: `io.github.mahmoudsamirebeid.foyernative` 0.5.1, `type: "native"`, `appCategory: ["home"]` |
| Web app version in the tree | `package.json` 0.3.0-alpha.0. The web package on the TV reports 0.3.0. |

### Changes in the repository that the TV has NOT run

| Commit | Change | Status |
|---|---|---|
| `6ba8225` | `native/src/system/HomeSetting.cpp` and `LauncherTest.cpp` restore the Home record with `"home": null` instead of removing the key. The no-op check writes the same. A read-back without `"home"` no longer counts as restored. | Built and QML-linted with both stub and TV libraries; CI green. **Not installed or run on the TV.** It is the first thing to validate ([11](11-REMAINING-ROADMAP.md), task T1). |
| `6ba8225`, `a1c7b1c`, `64b9502` | Documentation only (V0 results, feasibility study, architecture study) | — |

The installed 0.5.1 was built during Stage 6, from the tree committed as `c894f2e`. The package carries no commit ID, so this comes from the session record, not from the TV. Its trial-mode and Stage 5 restore code still has the defect described in [10](10-KNOWN-ISSUES.md), issue K1. That code is only reachable through development commands; nothing runs it by itself.

## 2. Installed on the TV (Developer Mode apps, read-only list, 14 Dec 2026)

| App ID | Title | Version | Role |
|---|---|---|---|
| `io.github.mahmoudsamirebeid.foyernative` | Foyer (native) | 0.5.1 | **The current product.** A development package (built with `--dev`, so it accepts test commands in its launch parameters). Built during Stage 6 (see below); content pack `private/foyer-private-v2`. |
| `io.github.mahmoudsamirebeid.foyer` | Foyer | 0.3.0 | The web build. **Keep it: it is the owner's fallback.** |
| `com.foyer.native` | Foyer Native PoC | 0.0.14 | Old proof of concept, superseded |
| `com.foyer.qmlpoc` | Foyer QML PoC | 0.0.5 | Old proof of concept, superseded |
| `com.foyer.webpoc` | Foyer Web PoC | 0.0.2 | Old proof of concept, superseded |
| `com.foyer.helperpoc` | Foyer Helper PoC | 0.0.1 | Old proof of concept, superseded |
| `com.foyer.launcher` | Foyer Launch Harness | 0.0.1 | Old test harness, superseded |

Two other Developer Mode apps on the TV belong to the owner's other projects (Nova TV, and an Arabic-subtitles app from the LingoPlay family). **Never touch, update, remove or launch them.**

Removing the five superseded proofs of concept would free Developer Mode storage. That is a TV change and needs the owner's approval ([11](11-REMAINING-ROADMAP.md), task T9).

## 3. TV system settings (last read 14 Dec 2026, 17:06, end of Stage V0)

| Setting | Value | Is it the TV's own value? |
|---|---|---|
| LG Home preload (`preloadmanager/getPreloadPolicy`, `com.webos.app.home`) | `isEnabled: true` (written with `permanent: true` at 16:54) | Yes. Verified across a restart: LG Home preloaded at 80 s. |
| Home record (`settingsservice` `general.defaultApps`) | `{"MembershipApp":"com.webos.app.overlaymembership","home":null}` | Yes in effect: `null` means unset, so LG Home answers the Home key. Verified across a restart and by a Home press. Before 16:54 the record only *read* as original; its stored value still named Foyer ([10](10-KNOWN-ISSUES.md), K1). |
| `general.homeAutoLaunch` | `on` | Yes (never written) |
| `general.powerOnScreen` | `todays` | Yes (never written) |
| `option.quickStartMode` (Quick Start+) | `on` | Yes (never written) |
| `general.lastAppHandlerPolicy` | `idleApp` | Yes: written once in Stage 5, restored at once and read back. A plain value with no stored-key issue. |
| `com.webos.surfacemanager.disableHome` (configd) | `false` | Yes: only ever written as volatile, and the TV has restarted three times since. |
| Current input | **Live TV (DTV)** | **No.** It was HDMI 1 (the PS5). It was changed on purpose before the V0 restarts, because a software restart opens the last input. HDMI 1 is never switched to remotely; the owner switches back themselves. |
| Foyer scheduled entries (activity manager) | None (`getDetails` answers "Activity name/creator pair not found" for Foyer's lease names) | Yes |
| Foyer background processes | None. The Stage 3 helper's observer ran only in time-limited sessions on 14 Dec; relay mode never ran. | Yes |
| Power-on reason after the last restart | `micomPower` (software restart) | — |

**No temporary test configuration remains on the TV.** Every Stage 5, Stage 6 and Stage V0 change is restored and read back. The Home record is now correct across restarts (`"home": null`).

## 4. Developer Mode

- Foyer is installed through Developer Mode (`/media/developer/apps`). Developer Mode sessions expire unless the owner extends them in LG's Developer Mode app; on expiry the TV removes Developer Mode apps.
- Session time left: **unknown.** It is shown only in LG's Developer Mode app on the TV. The session token file on the TV is never read; that is a project rule.
- The TV's device entry for the webOS CLI is named `lg-nano80-phase1` ([09](09-TV-ENVIRONMENT.md)). The other entry, `lg-55um7340pva`, is a different TV: **never use it.**

## 5. What works today, and what does not

| Capability | Today |
|---|---|
| Foyer native runs all four Homes (Premiere, Arena, Mirage, Diwan) on the TV | Yes ([16](16-VISUAL-DESIGN-AND-THEMES.md), `docs/native/validation.md`) |
| Home key inside Foyer stays in Foyer (Stage 1) | Yes, while Foyer is in front |
| Foyer's Ambient Mode instead of LG's screensaver (Stage 2) | Yes, while Foyer is in front |
| Home key opens Foyer from other apps | Proven (Stage 5, Stage V0), but **switched off**: the record is `null` |
| LG Home not preloaded | Proven possible without root (Stage V0), but **switched off**: preload is enabled |
| App exit returns to Foyer; Foyer at boot; Foyer as the compositor's home | **Not possible without root** ([05](05-SYSTEM-INTEGRATION-FINDINGS.md)) |
| Independence from Developer Mode | **Not reached** |
| LG Content Store with LG Home absent | Launch verified at process level only ([05](05-SYSTEM-INTEGRATION-FINDINGS.md), section 9) |

The project is **not complete**. The owner's target is genuine replacement of LG Home as the system launcher ([02](02-OWNER-REQUIREMENTS.md)). Home-key redirection alone does not count as completion.
