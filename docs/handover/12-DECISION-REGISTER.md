# 12. Decision register

Every significant decision in the project, oldest first, grouped by phase. The story around them is in
[01-PROJECT-HISTORY.md](01-PROJECT-HISTORY.md); the owner's standing requirements are in
[02-OWNER-REQUIREMENTS.md](02-OWNER-REQUIREMENTS.md).

**Columns**

- **ID**: `DEC-` plus a number. Use these IDs when you refer to a decision. (The `D` numbers in
  [10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md) are documentation issues, not decisions.)
- **Date**: TV local time (UTC+2). Owner messages are stored in UTC in `private/handover/owner-messages.md`; 2 h
  were added.
- **Status**, one of:
  - **approved and done**: decided and carried out. A standing rule that is still in force also has this status.
  - **approved, pending**: decided but not yet carried out.
  - **rejected**: considered and turned down.
  - **postponed**: deliberately left for later.
  - **superseded**: replaced by a later decision, named in the last column.
  - **cancelled**: approved or planned at first, then stopped.
- **By**: **owner** (stated in an owner message) or **engineering** (made by the assistant during the work and
  recorded in the repository or the private evidence). **(Inferred)** means no explicit record exists: the decision
  is read from what happened next.
- **Evidence**: "msg N" is owner message N. Repository paths are relative to the repository root. Commits are short
  hashes on `native/foundation`.

## Design and research (12–13 Dec)

| ID | Date | Decision | Status | By | Rationale | Evidence | Supersedes / superseded by |
|---|---|---|---|---|---|---|---|
| DEC-01 | 12 Dec 20:30 | First phase is design and research only: no installation, no TV changes, other projects untouched | approved and done | owner | Explore before building | msg 1 | Superseded for the TV by DEC-14 |
| DEC-02 | 12 Dec (evening) | Recommend the **Premiere** direction ("the stage"), borrowing Instrument's dial and sound ideas and Window's time awareness | approved and done | engineering; owner acceptance **(Inferred)**: no explicit choice is recorded, and the next brief carried Premiere forward | It scored best for a PS5, cinema and news user | `private/archive/foyer-design-study.html`; session summary 1 | — |
| DEC-03 | 13 Dec | **Instrument** and **Window** are not built as themes; their ideas are folded into Premiere (sounds, day parts, Today) | approved and done | engineering **(Inferred)** | The owner's later theme list (msg 6) names neither | msg 6; `docs/vision.md` | Superseded by DEC-09 (the four themes) |
| DEC-04 | 13 Dec 12:06 | Non-negotiables: no root, no LG system-file changes, no effect on Game Mode, picture or the PS5, no interference with LingoPlay or Nova TV, no laptop dependency, safe restoration, Arabic and English with RTL | approved and done (standing rule) | owner | Protect the TV and the owner's other projects | msg 2; repeated in msgs 6, 7 | "No root" narrowed by DEC-49 and DEC-50 to research only, then challenged by DEC-59; "safe restoration" narrowed by DEC-59 to an emergency path |
| DEC-05 | 13 Dec | Architecture: a **hybrid** (a new DOM web app, copied MIT-licensed parts, Home Helper installed separately) rather than a fork or a scratch build | superseded | engineering | Forks lack RTL and use old engines; Home Helper was the only rootless launcher API | `private/archive/reports/Foyer webOS launcher research.md` | Superseded by DEC-22 (native) and DEC-37 (Home key by system setting) |
| DEC-06 | 13 Dec 13:40 | Stop the procedural artwork renderer; use real artwork from providers whose terms allow it; keep restricted art private | approved and done | owner | Quality; licensing | msgs 4, 5 | — |
| DEC-07 | 13 Dec | Never take art from the PlayStation Store | approved and done (standing rule) | engineering | Its terms forbid scraping | `docs/artwork.md`; master checklist, Phase 5 | — |
| DEC-08 | 13 Dec | Rename the themes Lumen to **Mirage** and Majlis to **Diwan** | approved and done | engineering | Lumen and Majlis are existing MIT projects; no code reused | session summary 3 | — |
| DEC-09 | 13 Dec 15:51 | Product direction: a universal premium launcher, not a PlayStation or Apple TV clone. Exactly four themes: Premiere, Arena, Mirage, Diwan. Quality over count | approved and done | owner | — | msgs 6, 7 | Supersedes DEC-03 |
| DEC-10 | 13 Dec 15:51 | **Public repository** `MahmoudSamirEbeid/Foyer`; strict public/private separation (`private/` Git-ignored); commit as the owner's configured identity; no AI attribution; a guard script on the tree and the whole history | approved and done (standing rule) | owner (rules); engineering (`tools/check-public-tree.mjs`) | Public code must never leak keys, private art or LG files | msg 6; CI job `guard` | — |
| DEC-11 | 13 Dec | Structure: one Home defined by the theme, plus three rooms (Watch, Play, Today), Ambient Mode, a Control Center overlay and Settings | approved and done | engineering | Collapses the seven experiences in msg 2 into one focused product | master checklist, Phase 4; `docs/vision.md` | — |
| DEC-12 | 13 Dec | Licences: Apache-2.0 for code, CC BY 4.0 for docs, OFL for fonts, per-file licences for demo media | approved and done | engineering; owner acceptance **(Inferred)** | Permissive and compatible with the reused parts | master checklist, Phase 4; `docs/licensing.md` | — |
| DEC-13 | 13 Dec | Theme Engine 2: themes are data only (`foyer-theme/2` JSON Schema), validated, Ed25519-signed packages and index, 30-second trial, crash-loop revert | approved and done | owner (requirement, msgs 3, 6); engineering (design) | A theme must never run code; a bad theme must undo itself | `docs/theme-engine.md`; `engine/` | — |
| DEC-14 | 13 Dec 17:19 | The real TV becomes the primary validation environment; build, install and test Foyer there as a Developer Mode app; no more laptop demonstrations | approved and done | owner | Only TV results count | msg 7 | Supersedes DEC-01 for the TV |
| DEC-15 | 13 Dec 17:19 | Replace the Home button only after standalone validation **and** a separate approval | superseded | owner | Safety | msg 7 | Superseded by the stage approvals DEC-34, DEC-36, DEC-39 |
| DEC-16 | 13 Dec | **Almanac** and **Atelier** are not built as themes; their ideas move into Diwan, Today and Ambient's "Art" source. Qur'an folios and tiles are excluded from Ambient | approved and done | engineering, within msg 7's "only if sufficiently advanced" | Only a specification and schema entries existed | master checklist, Phase 5 | — |
| DEC-17 | 13 Dec | Web app ID `io.github.mahmoudsamirebeid.foyer`; the platform adapter calls `PalmServiceBridge` directly, with no LG library | approved and done | engineering | Own namespace; no LG code in the repository | master checklist, Phase 5 | — |
| DEC-18 | 13 Dec | **Web first**: Foyer 0.3.0 as the first product, packaged as a webOS web app | superseded | engineering **(Inferred)** from DEC-05 and msg 7 | The research recommended a web app; nothing native had been measured | `8b7b738` | Superseded by DEC-22 |
| DEC-19 | 13 Dec 18:44 | Add continuous integration | approved and done | owner | — | msg 8; `9f04725` | Extended by DEC-26 |
| DEC-20 | 13 Dec 19:00 | Idle motion drifts once and then rests | approved and done | engineering | Endless drift held the web engine at about 91.5% of a core; resting brought it to about 0.1% | `be8e5bd`; `private/tv-evidence/baseline/README.md` | — |

## Native architecture (13 Dec, evening)

| ID | Date | Decision | Status | By | Rationale | Evidence | Supersedes / superseded by |
|---|---|---|---|---|---|---|---|
| DEC-21 | 13 Dec 21:30 | Download a free toolchain and investigate **one compiled native app**: Qt Quick for rendering, C++ calling Luna directly, no Chromium, no separate helper. No rooting or irreversible changes | approved and done | owner | The owner challenged the claim that a QML app has no system access (msg 10) | msgs 10, 11 | — |
| DEC-22 | 13 Dec 22:41 | **Full migration to native**, phased; the web build 0.3.0 stays installed as the fallback | approved, pending (migration under way) | owner (approval); engineering (decision record "accepted 13 Dec") | 60 fps against 15–26, about 1.1 s start against 3–4 s, and system access the web app is refused. Memory was not the reason | msg 12; `docs/native/architecture.md`; `private/tv-evidence/NATIVE_ARCHITECTURE.md` | Supersedes DEC-18 |
| DEC-23 | 13 Dec (evening) | Build against **Qt 5.12.12, the TV's own libraries**; bundle no Qt | approved and done | engineering | It is what the TV runs; keeps the package small; LG's runtime files never enter the repository | `docs/native/architecture.md`; `4d38919` | — |
| DEC-24 | 13 Dec | **No Chromium** for Foyer's native build | approved and done (standing rule) | owner | Chromium's cost was the problem being solved | msgs 11, 12, 17, 20 | — |
| DEC-25 | 13 Dec (evening) | Cross-compile on **Windows with Zig** (Clang) for 32-bit ARM, glibc 2.27, soft-float; Qt headers and `moc` from Qt's own 5.12.12 archives; every download pinned by SHA-256 | approved and done | engineering | About 30 s per build, no 350 MB buildroot toolchain, reproducible | `native/toolchain.json`; `NATIVE_ARCHITECTURE.md` | — |
| DEC-26 | 13 Dec 23:38 | CI links against **stub libraries** generated from `native/stubs/needed-symbols.txt`; the TV's libraries (`.cache/native-toolchain/tvlib/`) are never committed | approved and done | engineering | Proprietary LG and Qt binaries must stay out of a public repository | `4d38919`; CI job `native` | — |
| DEC-27 | 13 Dec | Talk to Luna by loading `libluna-service2` at run time, in Foyer's own process; no node helper | approved and done | engineering | An app that registers from its own binary gets its Developer Mode role; the helper cost 17.5 MB | `private/tv-evidence/LUNA_ACCESS.md`, section G | — |
| DEC-28 | 13 Dec | Rejected: Flutter, Rust, a raw OpenGL renderer, a QML plus node design, staying resident | rejected | engineering | Flutter is not offered to third parties on webOS 25; Rust needs the same C API and a renderer; the TV closes background Developer Mode apps anyway | `NATIVE_ARCHITECTURE.md` | — |
| DEC-29 | 13 Dec | Native installs under a **separate app ID**, `io.github.mahmoudsamirebeid.foyernative`, until it reaches parity and the owner approves | approved and done (still in force) | engineering | The web fallback must stay untouched | `docs/native/architecture.md` | — |
| DEC-30 | 13 Dec 22:41 | Proof-of-concept figures (about 40 MB, 1.08 s, 60 fps) are not targets for the full app. The full app gets a measured budget: cold start ≤ 1.3 s, 60 fps with no frame over 33 ms, ≤ 60 MB, ≤ 0.5% of a core at rest, ≤ 8 MB package | approved and done | owner (msg 12); engineering (budget) | Honest reporting | `docs/native/architecture.md`, "Performance budget" | — |
| DEC-31 | 13 Dec 22:41 | Islamic features for Diwan (prayer times, Quran, Adhkar, Adhan) come after the native architecture is settled | postponed | owner | Architecture first; no interruptions during gaming | msg 12, section 11 | — |
| DEC-32 | 13 Dec 22:41 | Native work on isolated branches with green CI; `native/foundation` goes to `main` through PR #1, kept in draft; `main` stays at web 0.3.0 (`be8e5bd`) | approved, pending (merge not decided) | owner (branches, CI); engineering (draft PR) | Keep a working `main` | msg 12; `private/dev-scripts/notes/pr1-body.md` | — |

## Replacing LG Home, Stages 0 to 6 (14 Dec)

| ID | Date | Decision | Status | By | Rationale | Evidence | Supersedes / superseded by |
|---|---|---|---|---|---|---|---|
| DEC-33 | 13 Dec 23:38 | Staged plan for replacing LG Home: Stage 0 read-only probes (no approval needed), Stages 1–5 each approved separately, plus a "Never" list | superseded | engineering | Small, reversible steps | `git show 4d38919:docs/native/home-replacement.md` | Superseded by DEC-51 (the V0–V5 stages) |
| DEC-34 | 14 Dec 11:49 | **Approve Stages 1 and 2**: Foyer handles Home and Back while in front; Foyer's Ambient Mode replaces LG's screensaver while Foyer is in front | approved and done (active from 0.5.0) | owner | — | msg 14; `c9212c6` | — |
| DEC-35 | 14 Dec 12:42 | Link the Stage 3 helper into Foyer's own binary (`bin/foyer --home-helper`), observe mode only | superseded | engineering | A separate executable was refused the bus (`-1027`) | `docs/native/home-replacement.md`, Stage 3 | Superseded by DEC-38 (relay cancelled) |
| DEC-36 | 14 Dec 12:58 | **Stage 5 before Stage 3**: three reversible tests, one at a time, original saved, verified and restored at once; recovery proven first | approved and done | owner | Prefer system integration to a helper | msg 16; `15e9a5b` | — |
| DEC-37 | 14 Dec 13:37 | Add `appCategory: ["home"]` to native Foyer's app info (0.5.1); write the Home record through `setSystemSettings`, not `setDefaultApp` | approved and done | engineering | `setDefaultApp` is refused; without the category the Home key does nothing | `home-replacement.md`, Stage 5 | — |
| DEC-38 | 14 Dec 13:44 | **Stage 3 relay mode: do not proceed.** Its code stays in the tree, inactive | cancelled | owner | A resident process that intercepts the remote contradicts the single-app goal | msg 17 (also msgs 16, 18, 20) | Supersedes DEC-35 |
| DEC-39 | 14 Dec 13:44 | **Attended trial** of Foyer as the Home key's app while the owner is present | postponed | owner (approved); put on hold by msg 18 | Approved in msg 17. Msg 18 says not to activate Stage 6, and its stored lease is a persistent scheduler entry that msg 20 excludes. Never run | msgs 17, 18, 20 | — |
| DEC-40 | 14 Dec 13:44 | Preferred architecture: direct system integration, one compiled app, no persistent helper, no remote interception, no Chromium, on-demand execution | approved and done (standing rule) | owner | — | msg 17; restated in msgs 18, 20 | — |
| DEC-41 | 14 Dec 13:44 | Stage 6: look for the remaining goals through legitimate system configuration, read and restore | approved and done | owner | Avoid a watcher | msg 17; `c894f2e` | — |
| DEC-42 | 14 Dec 14:48 | Build **trial mode** (`HomeSetting`, 24 h lease, crash guard, `tv.mjs home on/off/remove`), but **do not activate it** | rejected as permanent architecture; built, never activated | owner (msg 18: "do not activate"); engineering (built) | The lease is a scheduled entry; see DEC-45 | `home-replacement.md`, Stage 6; msg 18 | — |
| DEC-43 | 14 Dec 14:48 | Cache the evaluated content pack; build Ambient on first use. Revert the shader-cache redirect | approved and done (cache); rejected (redirect) | engineering | 98–116 ms became 15–17 ms; the redirect stored nothing | `home-replacement.md`, "Cold start" | — |
| DEC-44 | 14 Dec 14:59 | **Objective is genuine replacement inside webOS**, not a launcher beside LG Home. Sort every route into genuine, partial and workaround; workarounds are not approved as the permanent architecture. No more persistent scheduler entries | approved and done (standing rule) | owner | — | msg 18 | — |
| DEC-45 | 14 Dec 15:16 | **The Stage 6 lease is classed as an external workaround**; the Stage 3 relay too. Only one launcher part is reachable without root: the Home key's app | approved and done | engineering | Scheduler-based recovery and key interception sit outside webOS's launcher mechanisms | `docs/native/launcher-architecture.md` | — |
| DEC-46 | 14 Dec | Rejected as replacement routes: volatile LG Home tuning (lost at restart, needs a boot hook); `disableHome`; `lastAppHandlerPolicy: "lastInputApp"`; Home Auto Launch off; `closeByAppId` | rejected | engineering | They remove LG's behaviour rather than replace it, or send the TV to HDMI 1, or have no effect | `launcher-architecture.md`; `system-replacement-feasibility.md` | — |
| DEC-47 | — | Stage 4 (Foyer at power-on through input registration): never started | postponed **(Inferred)** | engineering | Stage 6 found that `powerOnScreen` only offers `todays` and `liveTv`; no approval was asked | `home-replacement.md`, Stages 4 and 6 | — |

## Root and system-level feasibility (14 Dec)

| ID | Date | Decision | Status | By | Rationale | Evidence | Supersedes / superseded by |
|---|---|---|---|---|---|---|---|
| DEC-48 | 13 Dec | Root research stopped; not pursued | superseded | engineering (the sub-task was stopped by the assistant's safety checks) | — | `private/tv-evidence/STATUS.md`, section 1 | Superseded by DEC-49 |
| DEC-49 | 14 Dec 15:31 | **Comprehensive feasibility study including root, research only**: no rooting, no exploits, no protected files, no boot changes, no deletion of LG Home, no persistent workaround | approved and done | owner | Find out what genuine replacement needs | msg 19; `a1c7b1c` | Supersedes DEC-48 |
| DEC-50 | 14 Dec 15:52 | **Root is research only.** Do not root, download or run exploits without a separate approval of V1 | approved and done (standing rule) | owner (msgs 19, 20); engineering (study) | Root routes are Community-reported and untested here | `docs/native/system-replacement-feasibility.md`, "What stays forbidden" | Challenged by DEC-59; see DEC-61 |
| DEC-51 | 14 Dec 15:52 | Recommend **A1, "root once, configure once"**, proven in separately approved stages V0–V5; on any failure stop and keep A0 (no root) | approved, pending (only V0 approved) | engineering | The only design that could meet the objective without a permanent root or boot hook; unproven on webOS 10.3.2 | same, "Recommendation" | Supersedes DEC-33 |
| DEC-52 | 14 Dec 15:52 | Do not delete LG Home; no firmware modification | rejected (deletion) | owner (msgs 19, 20); engineering (finding) | 0 bytes recoverable without a firmware modification; LG Home is the only recovery path | same, "Storage" | — |
| DEC-53 | 14 Dec 16:05 | **The official LG Content Store is a mandatory acceptance criterion**; no stage beyond V0 until its functions pass with LG Home absent | approved, pending (functions untested) | owner (criterion); engineering (gate) | — | msg 20, section 6; feasibility study, "LG Content Store" | — |
| DEC-54 | 14 Dec 16:05 | **Approve Stage V0**, to run while the owner is at the TV | superseded | owner | — | msg 20 | Superseded by DEC-55 for the remote parts |
| DEC-55 | 14 Dec 16:18 | **Run the remote-safe V0 tests now**, software restarts only behind a verified remote way back; defer physical tests; restore everything afterwards; no root, no V1 | approved and done (remote parts, 16:09–17:06); deferred parts approved, pending | owner | The owner was not at home | msg 21; `private/tv-evidence/v0/` | Supersedes DEC-54 for the remote parts |
| DEC-56 | 14 Dec 16:33 | Make Live TV the last input (so restarts do not open HDMI 1) and leave it so | approved and done | engineering | A software restart opens the last input; HDMI 1 is never switched remotely | feasibility study, Stage V0; [03-CURRENT-STATE.md](03-CURRENT-STATE.md) | — |
| DEC-57 | 14 Dec 16:54 | End V0 with the TV's own settings: LG Home preloaded, Home record `"home": null`, no lease | approved and done | engineering, following msg 21 | Nothing beyond V0 was approved | `private/tv-evidence/v0/` | — |
| DEC-58 | 14 Dec 17:12 | **Fix the restore defect:** restores write `"home": null`, and a read-back without `home` no longer counts as restored | approved and done in code (`6ba8225`); approved, pending on the TV | engineering | The Stage 5 and 6 restores only read as restored | `6ba8225`; [10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md), K1 | — |

## After V0 (14 Dec)

| ID | Date | Decision | Status | By | Rationale | Evidence | Supersedes / superseded by |
|---|---|---|---|---|---|---|---|
| DEC-59 | 14 Dec 17:26 | "I approve Stage V1, including temporary root"; permanent replacement; LG Home only as an emergency recovery path | superseded | owner | — | msg 22 | Narrowed by DEC-60 |
| DEC-60 | 14 Dec 17:30–17:45 | Proceed with **legitimately supported mechanisms** only; identify the minimum administrative access; **report any operation needing elevated access through an unsupported method before executing it**; validate the corrected restore code; confirm green CI | approved, pending | owner | — | msgs 23, 24, 26 (msg 25: "Decide V1 now") | Narrows DEC-59 |
| DEC-61 | 14 Dec (after 17:45) | **V1 is not executed.** No root attempted, no exploit downloaded, no TV change after 17:06. Treated as not approved until the owner gives a fresh, explicit go-ahead after reading the V1 risks | approved and done **(Inferred)** | engineering (handover reading of msgs 22–26) | The only known root method is a public exploit, exactly the "unsupported method" msgs 23–26 say to report first | Git log and evidence end at V0; [02-OWNER-REQUIREMENTS.md](02-OWNER-REQUIREMENTS.md), section 9.4 | — |
| DEC-62 | 14 Dec 17:52 | **Permanent workspace at `D:\TV\Foyer`**: an independent clone, branch `native/foundation` at `6ba8225`, with the toolchain, private artwork and deployment resources moved in; old folders kept until verified | approved and done | owner | A stable path for the next engineer | msg 28; [03-CURRENT-STATE.md](03-CURRENT-STATE.md) | — |
| DEC-63 | 14 Dec 18:13 | **Hand the project over to Codex**: `docs/handover/` files 00–15 and `AGENTS.md` | approved, pending (being written) | owner | — | msgs 29, 30 | — |

## Standing safety decisions

| ID | Date | Decision | Status | By | Evidence |
|---|---|---|---|---|---|
| DEC-64 | 13 Dec | Never switch to HDMI 1 (the PS5) by script; input tests use HDMI 2 or 3 only | approved and done (standing rule) | engineering, serving the owner's "no effect on the PS5" requirement (msgs 2, 7, 12) | `docs/native/validation.md`, "Safety" |
| DEC-65 | 13–14 Dec | Escape hatches: five presses of Back restore Premiere (web); three presses of Home within 2 s open LG Home (native) | approved and done | engineering | `fcf96e5`; `home-replacement.md`, Stage 1 |
| DEC-66 | 14 Dec | Every TV-changing test is journaled before the write, read back, and restored on a time limit, at the next Foyer start, or by `restore5` | approved and done | owner (msg 16); engineering (`LauncherTest`) | `home-replacement.md`, Stage 5 |
| DEC-67 | 14 Dec | The five superseded proof-of-concept apps stay installed until the owner approves removing them | approved, pending | engineering | [03-CURRENT-STATE.md](03-CURRENT-STATE.md); [10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md), K10 |

## Decisions that are only inferred

DEC-02 (owner's acceptance of Premiere), DEC-03, DEC-12 (owner's acceptance of the licences), DEC-18, DEC-47
and DEC-61 have no explicit record. Confirm them with the owner if any of them matters for the next step.
