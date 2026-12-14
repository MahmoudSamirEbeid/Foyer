# 11. Remaining roadmap and exact continuation point

**Superseded priorities, 14 Dec 2026.** [Permanent replacement is P0](../native/delivery.md). T1 and T9 are complete. T2 has process evidence only. T3 is deferred. T5 and T6 remain deferred except for regressions. The helper and lease activation commands below have been retired.

The original handover queue covers the following.

1. where the project stands against the owner's objective;
2. the authorisation boundaries as they stand now;
3. the prioritised TODO list;
4. the V1–V5 root roadmap;
5. the exact next engineering action.

The authoritative design for V1–V5 is `docs/native/system-replacement-feasibility.md` ("Recommended architecture: A1, proven in stages"). This page does not restate its evidence.

## 1. Where the project stands

| Part of the objective ([02](02-OWNER-REQUIREMENTS.md)) | Status |
|---|---|
| Foyer as a compiled native launcher (C++/Qt Quick, direct Luna, no Chromium) | **Done** (0.5.1 on the TV, four Homes) |
| Home key opens Foyer through webOS's own mechanism (settings record + `appCategory: ["home"]`) | **Proven**, survives restarts, **not switched on** |
| LG Home not preloaded (permanent preload policy, no root) | **Proven**, survives restarts, **not switched on** |
| LG Home never started (idle app, boot app, compositor's home) | **Blocked without root** (K3, K4) |
| No Developer Mode dependency | **Blocked**: no supported route (K5) |
| Content Store and all TV functions intact with LG Home absent | **Partly verified** (process level only) |
| Cold start fast enough to replace a preloaded launcher | **Not yet** (P1: 1.8–2.7 s vs 0.3–0.4 s) |

**Home-key redirection alone is not completion.** Without root, the best reachable state is "A0 with permanent preload off":

- the record and the preload policy are set;
- LG Home does not run after a restart until the first app exit;
- after the first app exit, SAM starts LG Home and it stays resident until the next restart.

## 2. Authorisation boundaries (as of 14 Dec 2026)

Sources: the owner's messages (`private/handover/owner-messages.md`, local only) and the decision register ([12](12-DECISION-REGISTER.md)).

### Allowed without asking again

- Building, testing and linting locally; committing and pushing **sanitised** source and docs to the public repository, after both public-tree checks pass.
- Installing, launching, closing and reinstalling **Foyer's own apps** on `lg-nano80-phase1`.
- Read-only reads on the TV: process lists, memory, logs, settings reads, service introspection, screenshots of Foyer.
- Short reversible Stage 5-style tests: write a setting, read it back, restore it at once, verify. The Home record must be restored with `"home": null`.

### Needs the owner's approval each time

- **Keeping any launcher setting changed** beyond a restore-at-once test. This covers the Home record on Foyer and LG Home's preload off.
  - The owner has said many times that the goal is **permanent** replacement, not demonstrations (owner messages 22–24, 26).
  - Their last request to "continue with all supported configuration changes" was **interrupted by the owner before any action** (message 26), and later messages moved to the migration and the handover.
  - So ask once, explicitly, before leaving either setting on.
- Software restarts of the TV. They were approved for V0, with a verified remote way back.
- Removing apps, including the five old proofs of concept.
- Stage 4: Foyer as an input (`eim/addDevice`) and the owner's power-on setting.
- Anything during a PS5 session other than measurements the owner asked for.

### Not approved (do not do)

- **Rooting, and any exploit**: downloading, installing or running one.
  - Owner message 22 approved V1 with temporary root.
  - Messages 23 and 24, minutes later, replaced it: use legitimately supported mechanisms, and **report** any operation that needs unsupported privileged access **before execution**.
  - Rooting through an exploit is such an operation. **V1 needs a fresh, explicit approval.**
- Writing to `/var/webos-profile`, `/var/luna/preferences`, `/var/preferences`, or any protected or system file.
- Boot configuration changes.
- Non-volatile `config/setConfigs`.
- Deleting LG Home or anything on the system image; firmware modification.
- Disabling system services.
- Any persistent helper, watcher, scheduler entry (including the trial-mode lease), remote interception or boot hook.
- Stage 3 relay mode (cancelled).
- Trial mode (`home on`), because it creates an activity-manager entry.
- Changing firmware-update settings, or anything that weakens the TV's security.
- Touching LingoPlay or Nova TV, or the other TV (`lg-55um7340pva`).
- Switching to HDMI 1.

## 3. Prioritised TODO list

Priorities:

- **P0**: do first; it blocks or protects everything else.
- **P1**: core to the objective.
- **P2**: quality and validation.
- **P3**: housekeeping.

### T1 (P0). Validate the `"home": null` restore fix on the TV

| | |
|---|---|
| Status | Code done in `6ba8225`; built and linted; CI green; **not run on the TV** |
| Dependencies | None. The TV reachable; Developer Mode active. |
| Files | `native/src/system/LauncherTest.cpp`, `native/src/system/HomeSetting.cpp`, `native/tools/tv.mjs`, `native/qml/Shell.qml` (dev steps) |
| Procedure | 0. Before installing, pull `home-setting.json` and `stage5.json` from the installed app's data folder (`tv.mjs pull`), so you know whether a stale saved record exists (K13). Whether `data/` survives a reinstall is untested (D18). 1. Build `node native/tools/build.mjs --libs tv --lint --dev --pack private/foyer-private-v2 --ipk` and install with `tv.mjs install`. 2. Run the Stage 5 test path only: `s5read:home`, `s5begin:homesettings`, `s5noop`, `s5apply:20`, `s5restore`, `s5read:home`. It uses an in-process timer, not the activity manager. 3. Launch with `{"restore5":true}` once with no journal and read back. 4. Read `tv.mjs log`. **Do not use `home on`**: it creates a scheduled entry. |
| Acceptance | The read-back after each restore contains `"home": null`, not just a missing key. A fourth retry writes LG Home's ID instead, by design (`LauncherTest.cpp`), and `MembershipApp` is unchanged. A read-back without `home` is reported as **not** restored. No activity-manager entry exists afterwards. |
| Blockers | None known |
| Permissions | Within the standing authorisation: Foyer install and a restore-at-once test. A confirming restart needs the owner's OK. |

### T2 (P0). The owner's at-home V0 checks

| | |
|---|---|
| Status | Deferred; needs the owner physically at the TV |
| Dependencies | T1 (so any restore uses fixed code); the owner's time |
| Files | `docs/native/system-replacement-feasibility.md` ("Deferred: needs the owner at the TV"); `private/dev-scripts/v0/` |
| Procedure | With LG Home's preload off (`permanent: true`) and after a restart, so LG Home is absent: <ul><li>Content Store: browse, sign in, install, update and remove a free app, open a licensed app, regional catalogue, notifications.</li><li>Standby and wake with Quick Start+ (1 min, 10 min); power-on with the remote's power key; power-plug loss (30 s).</li><li>PS5 on HDMI 1 (operated by the owner), Game Mode or Game Optimizer, HDR, CEC.</li><li>LingoPlay and Nova TV opened by the owner.</li></ul> Process reads after each (does LG Home appear, and by which path?); then restore or keep, per the owner. |
| Acceptance | Every item works as with LG Home present. Any LG Home start is attributed to its path (bootd, idle app, wake). |
| Blockers | The owner's presence |
| Permissions | The preload change and the restarts need the owner's go-ahead at the time, which is expected while present |

### T3 (P1). Decide and apply the rootless permanent configuration

| | |
|---|---|
| Status | Proven (V0), not applied. The owner's stated intent is permanent replacement. |
| Dependencies | T1 (a verified restore path); T2 (Store and essentials verified with LG Home absent) |
| What | Keep `general.defaultApps.home` = Foyer, and LG Home's preload off (`permanent: true`). Both are one-time writes stored by LG's own services, with no hook. |
| Files | `native/src/system/HomeSetting.cpp` today couples the record to the lease, and accepts `{"foyerHome":"on"}` from launch parameters in any build (K14): gate or remove that before any non-dev build is installed. Add a lease-free "permanent" mode, or a one-shot write path, that keeps the restore (`"home": null`, preload on) available as an emergency procedure. Update `tv.mjs`. |
| Acceptance | Both settings survive a restart and a power cut; the Home key opens Foyer from apps and inputs; recovery from the computer is verified (`tv.mjs home off` or `remove` restores both). |
| Known limits | LG Home still starts at the first app exit (K3). If Developer Mode expires, the Home key is dead until the record is cleared (K5). The owner must accept both. |
| Permissions | **Owner approval required** before leaving either setting on |

### T4 (P1). Stage V1 (root once, read only), only on approval

| | |
|---|---|
| Status | **Not approved** |
| Dependencies | T2 (Store and essentials verified); the owner's decision on the three risks (exploit risk, updates off, undo needs root again); a recovery plan |
| What | See section 4 |
| Permissions | Fresh explicit approval. Report first: root through ManifestBro is an unsupported privileged operation. |

### T5 (P1). Cold start under 1.3 s

| | |
|---|---|
| Status | Open (P1 in [10](10-KNOWN-ISSUES.md)). Foyer's own share is 1.14 s median; the TV takes 0.7–1.4 s before `main`. |
| Files | `native/src/main.cpp` (start order, marks), `native/qml/main.qml`, `native/qml/Shell.qml`, the theme Homes, `native/src/core/ContentPack.*` |
| Ideas (untried) | Load only the active theme's Home; defer the app list and pictures until after the first frame; split heavy QML; trim imports; measure each with the start marks. Not useful: redirecting the shader store (tried, reverted). |
| Acceptance | Median of 5 cold starts from the Home key ≤ 1.3 s to Foyer in front with a finished Home; no regression in frame or memory budgets |
| Permissions | Standing (Foyer installs) |

### T6 (P2). Frame and memory budgets

| | |
|---|---|
| Status | Open: P2 (Premiere first-visit spikes, worst 143 ms), P3 (62.5 MB peak at a theme switch) |
| Files | `native/qml/themes/*`, backdrop and artwork components |
| Acceptance | `docs/native/validation.md` frame-rate and memory rows pass: no frame over 33 ms in 60 s of moves; peak ≤ 60 MB |

### T7 (P2). The unmeasured validation rows

| | |
|---|---|
| Status | Open ([10](10-KNOWN-ISSUES.md) section C) |
| Acceptance | Each row in `docs/native/validation.md` has a measurement or a stated reason; many need the owner |

### T8 (P2). Native feature parity with the web build

| | |
|---|---|
| Status | Open ([16](16-VISUAL-DESIGN-AND-THEMES.md), `docs/feature-matrix.md`) |
| Acceptance | The owner agrees the web build can be retired; until then it stays installed as the fallback |

### T9 (P3). Remove the five superseded proofs of concept from the TV

Needs the owner's approval. They are `com.foyer.native`, `com.foyer.qmlpoc`, `com.foyer.webpoc`, `com.foyer.helperpoc` and `com.foyer.launcher`.

### T10 (P3). Tooling and documentation fixes

- D1: add `tools/artwork/tests/__init__.py`, or fix the documented command.
- Keep `docs/native/*.md` in step with each TV result.

### T11 (P3). Pull request #1

`native/foundation` into `main` is an open draft. Merging is the owner's decision. Keep CI green on every push.

## 4. V1–V5 (from the feasibility study; none approved)

| Stage | Root | What | Proof before the next stage |
|---|---|---|---|
| V1. Root once, read only | Yes (ManifestBro, community-reported for 33.31.75; 33.31.90 reportedly patched) | Read `bootd.json` and its override path, the profile files, LG Home's size, the preload configuration. Check whether the method installs a persistent hook; remove it if so. | Facts replace the Source/Community entries |
| V2. Profile override trial | Yes | Override file in `/var/webos-profile/override/`: home and idle app = Foyer; rescan. Test the Home key, app exits, recents, Game Mode, HDR, HDMI, the PS5 input (without switching), LingoPlay, Nova TV; restart; drill: remove and reinstall Foyer; remove the override. | Everything works; the drill recovers; removal restores LG Home exactly |
| V3. Boot and preload | Yes | `/var/luna/preferences/bootd.json` with Foyer as first app (if LG's bootd honours it), plus the preload policy; three cold boots and three Quick Start+ wakes, with process reads | LG Home's process never appears; resources measured; removal restores boot |
| V4. Developer Mode independence | Yes | Keep the `devmode_enabled` flag with the Developer Mode app removed, or a store-location install | Foyer survives restarts without a Developer Mode session; reinstall path works |
| V5. Permanent hand-over | — | Leave V2–V4 in place; firmware updates off; root persistence not kept; a written restore procedure | The owner's decision |

**The owner must decide three risks before V1:**

1. Running a third-party exploit as root.
2. Keeping firmware updates off, and so missing LG's security fixes.
3. Accepting that undoing A1 later needs root again, which works only while the firmware stays vulnerable. Factory reset is not proven to undo it.

**The minimum administrative access** for the full objective is **root once**, to write three small files on `/var`: the profile override, the bootd override and, for V4, the flag. Root persistence (Homebrew Channel's boot hook) is not needed afterwards. No supported, non-exploit route to that access exists on this firmware. LG offers none.

## 5. The exact next engineering action

**T1:**

1. Build the development IPK from the current tree and install it on `lg-nano80-phase1`.
2. Run the Stage 5 test path for the Home record (`s5read:home`, `s5begin:homesettings`, `s5noop`, `s5apply:20`, `s5restore`, `s5read:home`).
3. Confirm the read-back shows `"home": null`, and that no activity-manager entry exists.
4. Record the result in `docs/native/system-replacement-feasibility.md` (the V0 restore-defect section) and in [03](03-CURRENT-STATE.md) and [15](15-HANDOVER-VERIFICATION.md).

Before that, re-read the TV's current state read-only ([08](08-BUILD-AND-DEPLOYMENT.md)): the app in front, the Home record, the preload policy. Do it at a time the owner is not using the TV for the PS5.

Then ask the owner two questions:

- When will they be at the TV for T2?
- Do they approve T3 (keep the rootless configuration permanently)?
