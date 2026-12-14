# 14. Evidence index

Where every piece of evidence behind the handover lives, so any claim can be checked independently. Public evidence is
in the repository. Private evidence is in `private/` inside `D:\TV\Foyer`: it is Git-ignored, stays on this computer,
and is never committed, pushed, attached to a release or quoted at length. Refer to it only by its repository-relative
path.

Counts and sizes were measured on 14 Dec 2026 with `find -type f | wc -l` and `du -sh` from the repository root. Sizes
are rounded as `du` prints them.

## 1. How to check a claim

1. Find the claim's label in the handover document: **Verified** (measured or read on the TV), **Source** (read in
   code), **Community** (third-party report), **Inferred** or **Untested**.
2. For a **Verified** claim, open the public document it cites (usually [validation.md](../native/validation.md),
   [home-replacement.md](../native/home-replacement.md) or [system-replacement-feasibility.md](../native/system-replacement-feasibility.md)),
   then the raw evidence for that stage in section 3.1 below.
3. For a **Source** claim, read the file named, at the commit named in section 2.4.
4. Where a document and the raw evidence disagree, the raw evidence wins. Session summaries (`private/handover/session-summaries.md`) are secondary sources.
5. Never re-run a TV experiment to check a claim without the approvals in [11](11-REMAINING-ROADMAP.md) section 2 and the rules in [13](13-SAFETY-AND-RECOVERY.md) section 1.

## 2. Public evidence (in the repository)

### 2.1 `docs/`

| Document | Lines | Authoritative for |
|---|---|---|
| [vision.md](../vision.md) | 55 | What Foyer is: a launcher first, the four themes and their intent, product structure (Home, rooms, states), five principles |
| [feasibility.md](../feasibility.md) | 265 | What a webOS app can and cannot do on this TV class (web build era): permissions, app list, inputs, PS5 honesty, performance plan, research sources |
| [architecture.md](../architecture.md) | 224 | The web build's structure: modules, state, content packs, Theme Engine pieces, and the performance rules learned on the TV |
| [feature-matrix.md](../feature-matrix.md) | 199 | Status of every web 0.3.0 feature (measured on TV, untested, simulated, planned, impossible), with the TV measurements of 13 Dec |
| [roadmap.md](../roadmap.md) | 36 | Web-era roadmap: Now (smoothness, start-up, owner check, refining the four themes), Next, Later |
| [theme-engine.md](../theme-engine.md) | 121 | The `foyer-theme/2` package format, tokens, layout grammar, validation layers, signing, trial and recovery |
| [artwork.md](../artwork.md) | 50 | Public demo art versus private art; how to build a private content pack; art sources and their terms |
| [licensing.md](../licensing.md) | 70 | Licences of code, fonts, demo media and data; what never enters the repository; the native build's third-party table |
| [install.md](../install.md) | 72 | Installing the web build on an LG TV (Developer Mode, IPK, private pack outside the repository) |
| [development.md](../development.md) | 159 | Local development of the web build: commands, tests, TV tools, packaging |
| [releases.md](../releases.md) | 21 | Version numbering and what a release contains |
| `screenshots/` and [CREDITS.md](../screenshots/CREDITS.md) | — | Six public screenshots of the web build with the demo pack, and their credits |

### 2.2 `docs/native/`

| Document | Lines | Authoritative for |
|---|---|---|
| [architecture.md](../native/architecture.md) | 177 | Why native Qt Quick and C++; the layers, the build (Zig cross-compile, Qt 5.12 on the TV), lifecycle, rendering rules, phases N0–N5 and their status |
| [validation.md](../native/validation.md) | 81 | Every native measurement against its budget: idle memory and CPU versus LG Home and the web build, cold start, latency, frames and memory per theme, Ambient |
| [home-replacement.md](../native/home-replacement.md) | 596 | Stages 0–6 of making Foyer the TV's Home: method, safeguards, results, restore steps, and Stage V0 |
| [launcher-architecture.md](../native/launcher-architecture.md) | 202 | Whether Foyer can take LG Home's place on webOS 25: how the TV picks and keeps its launcher (read-only study) |
| [system-replacement-feasibility.md](../native/system-replacement-feasibility.md) | 466 | Feasibility of a genuine replacement (research only): routes A1 and beyond, what each needs, and "A restore defect, found and fixed" |

At the time of writing, `architecture.md`, `home-replacement.md`, `launcher-architecture.md` and `validation.md` in
`docs/native/` had uncommitted handover corrections ([10](10-KNOWN-ISSUES.md), D2 and D5). Compare with the committed
text, for example `git diff native/foundation -- docs/native/`, when a figure or statement seems to differ.

### 2.3 Other public files

| File | What it is evidence for |
|---|---|
| [README.md](../../README.md) | The public description of Foyer (web build 0.3.0 era) |
| [AGENTS.md](../../AGENTS.md) | Rules for AI engineers taking over (new at handover, not yet committed when this was written) |
| [CHANGELOG.md](../../CHANGELOG.md) | Changes to the web build. It has no native entries: use the commits in 2.4 for the native build |
| `CONTRIBUTING.md`, `SECURITY.md`, `TRADEMARKS.md`, `CODE_OF_CONDUCT.md` | Project policies |
| `LICENSE`, `NOTICE`, `LICENSES/` (`assets.json`, `fonts/`) | Licence of the code; credit and licence of every media file and font |
| [tools/artwork/README.md](../../tools/artwork/README.md) | How the demo and private packs are built |
| `.github/workflows/ci.yml` | What CI checks on every push (guard, tests, theme validation, build, browser test) |
| `tests/` | Unit tests (`tests/unit/`) and the browser reachability test (`tests/e2e/`) |
| `tools/tv-mem.mjs`, `tools/tv.mjs`, `native/tools/tv.mjs` | The measurement and TV tools that produced the figures in `validation.md` |
| `themes/`, `schema/`, `engine/`, `examples/themes/` | The theme manifests, schema and validator (`npm run validate:themes`) |

### 2.4 Commits

`git log --all` on 14 Dec 2026. Times are the author's local time (UTC+2). `main` (also `origin/main`) is at `be8e5bd`
(6 commits). `native/foundation` (also `origin/native/foundation`) is at `6ba8225` (15 commits, including all of
`main`). Read any claim's code with `git show <hash>`.

| Commit | Date | Subject |
|---|---|---|
| `8b7b738` | 13 Dec 18:17 | Foyer 0.3.0: launcher, theme engine and webOS packaging |
| `b69a3fd` | 13 Dec 18:22 | docs: record that the standalone IPK path is done |
| `bed4e06` | 13 Dec 18:28 | Control Center: the TV's real volume and mute; hide the LG Home tile without a helper |
| `fcf96e5` | 13 Dec 18:29 | docs: volume and five-Back recovery measured on the TV |
| `9f04725` | 13 Dec 18:44 | ci: guard, tests, theme validation, build and browser test on every push |
| `be8e5bd` | 13 Dec 19:00 | perf: rest the idle launcher; a TV memory/CPU tool (tip of `main`) |
| `4d38919` | 13 Dec 23:38 | native: foundation for the compiled Qt Quick app |
| `50a2116` | 14 Dec 10:39 | native: smooth navigation on the TV, saved view, read-only probe and TV test runner |
| `24325ac` | 14 Dec 11:22 | native: Arena, Mirage and Diwan Homes on the TV; frosted glass; measured validation |
| `c9212c6` | 14 Dec 12:42 | native 0.5.0: Home inside Foyer, Ambient Mode, Home-button helper (observe only) |
| `15e9a5b` | 14 Dec 13:37 | Stage 5: Foyer as the Home key's app, tested and restored |
| `c894f2e` | 14 Dec 14:48 | Native: Stage 6, trial mode with a lease, faster cold start |
| `64b9502` | 14 Dec 15:16 | Docs: can Foyer take LG Home's place on webOS 25? |
| `a1c7b1c` | 14 Dec 15:52 | Docs: feasibility study of genuine LG Home replacement |
| `6ba8225` | 14 Dec 17:12 | Stage V0: measured results, and restore the Home record with "home": null (tip of `native/foundation`) |

Uncommitted when this was written: `docs/handover/`, `AGENTS.md` and the four `docs/native/` corrections above.

## 3. Private evidence (local only, Git-ignored, never published)

`private/` holds 2,556 files, 1015 MB. Nothing in it may be committed, pushed, pasted into an issue, or shown in a
public screenshot. Do not open `private/foyer-local/keys.env`.

| Folder | Files | Size | What | Relied on by |
|---|---|---|---|---|
| `private/tv-evidence/` | 153 | 19 MB | Raw readings, logs and screenshots from the TV, by stage | [01](01-PROJECT-HISTORY.md), [03](03-CURRENT-STATE.md), [05](05-SYSTEM-INTEGRATION-FINDINGS.md), [06](06-EXPERIMENT-REGISTER.md), [07](07-PERFORMANCE-BASELINE.md), [10](10-KNOWN-ISSUES.md), [12](12-DECISION-REGISTER.md), [13](13-SAFETY-AND-RECOVERY.md), [16](16-VISUAL-DESIGN-AND-THEMES.md) |
| `private/archive/` | 373 | 131 MB | Research, design studies, reports, the master checklist, raw benchmark output and every proof-of-concept app | [01](01-PROJECT-HISTORY.md), [04](04-NATIVE-ARCHITECTURE.md), [06](06-EXPERIMENT-REGISTER.md), [10](10-KNOWN-ISSUES.md), [12](12-DECISION-REGISTER.md), [16](16-VISUAL-DESIGN-AND-THEMES.md) |
| `private/dev-scripts/` | 70 | 904 KB | One-off measurement and test scripts, Luna call lists, draft document sections | [06](06-EXPERIMENT-REGISTER.md), [07](07-PERFORMANCE-BASELINE.md), [08](08-BUILD-AND-DEPLOYMENT.md), [11](11-REMAINING-ROADMAP.md), [12](12-DECISION-REGISTER.md) |
| `private/handover/` | 4 | 184 KB | The owner's messages, the session summaries, a copy of Claude's project memory | [01](01-PROJECT-HISTORY.md), [02](02-OWNER-REQUIREMENTS.md), [06](06-EXPERIMENT-REGISTER.md), [11](11-REMAINING-ROADMAP.md), [12](12-DECISION-REGISTER.md), [16](16-VISUAL-DESIGN-AND-THEMES.md) |
| `private/foyer-local/` | 1,234 | 798 MB | The private web prototype "Foyer v2", its first art tools, the downloaded originals and the keys file | [01](01-PROJECT-HISTORY.md), [16](16-VISUAL-DESIGN-AND-THEMES.md) |
| `private/foyer-private-v2/` | 384 | 35 MB | The current private content pack | [03](03-CURRENT-STATE.md), [08](08-BUILD-AND-DEPLOYMENT.md), [11](11-REMAINING-ROADMAP.md), [16](16-VISUAL-DESIGN-AND-THEMES.md) |
| `private/foyer-private/` | 338 | 33 MB | The first private content pack | [16](16-VISUAL-DESIGN-AND-THEMES.md) |

"Relied on by" combines the documents that cite the folder by path and the documents whose topic depends on it.
Documents 04, 07, 08 and 15 were not yet written when this index was made, so their entries are by topic.

### 3.1 `private/tv-evidence/` (153 files, 19 MB)

Top-level files (15):

| File | What |
|---|---|
| `STATUS.md` | Status and assessment as of 13 Dec: what works, what is blocked without root, the realistic path; section 5 reviews the two Islamic TV launchers |
| `MEASUREMENTS.md` | Web 0.3.0 measurement log on the TV: install, start-up, frames, memory, the private pack versions used |
| `NATIVE_ARCHITECTURE.md` | Results of the compiled native proof of concept (13 Dec): start-up, memory, Luna access, theme-token test scenes |
| `LUNA_ACCESS.md` | Which Luna services answer which app type (web, QML, native) on this TV |
| `HOME_BUTTON_PLAN.md` | The Home-button helper plan (not activated) |
| `luna-probe-raw.log` | Raw replies from the QML probe's Luna calls (timestamps, replies, timeouts) |
| `redeploy.sh` | Packages the web build with private pack v2, reinstalls and launches it on `lg-nano80-phase1` |
| `01-first-launch-home.png` | Web 0.3.0, first launch on the TV (private art) |
| `02-{premiere,arena,mirage,diwan}-home-en.png`, `sheet-02-themes-home.jpg` | Web 0.3.0, the four Homes in English, and a contact sheet (private art) |
| `03-back5-recovery.png`, `04-cc-real-volume.png` | Web build: five-Back recovery; Control Center with the TV's real volume |

Subfolders:

| Folder | Files, size | Stage and date | Kind of files | Relied on by |
|---|---|---|---|---|
| `baseline/` | 11, 2.1 MB | Web 0.3.0 performance baseline, 13 Dec | `tv-mem.mjs` JSON snapshots (`00-stock-lg-home` to `07-web-foyer-settled-idle`: LG Home alone, web Foyer in front, motion off, idle before and after the fix, Ambient, QML proof of concept), `README.md` with the summary and the first web-versus-native comparison, one screenshot | 01, 06, 07, 12 |
| `native-bench/` | 11, 240 KB | Native proof-of-concept benchmarks, 13 Dec | Launch series with the cache off and on, the empty-screen floor, idle and soak memory JSON for web, helper and native proofs of concept, a soak frame log | 04, 06, 07 |
| `native-themes/` | 8, 936 KB | Native proof of concept, 13 Dec | Screenshots of a test scene drawn with each theme's tokens, left-to-right and right-to-left (`<theme>-ltr.jpg`, `<theme>-rtl.jpg`) | 06, 16 |
| `native-v04/` | 22, 856 KB | Native 0.4.0, 14 Dec | `cmp-{lghome,native,web}-1..3.json` (median-of-three idle comparison), `mem-*.json`, eight TV screenshots of the Homes, apps and inputs (private art) | 03, 07, 16 |
| `native-v05/` | 6, 208 KB | Native 0.5.0, Stages 1–3, 14 Dec | `helper-observe-1..4.log` (the Home-button helper in observe-only mode), screenshots after Home inside Foyer and of Ambient Mode | 05, 06, 16 |
| `stage5/` | 13, 181 KB | Stage 5 (Home record on Foyer), 14 Dec | Logs: reads before, settings-write tests `t1`–`t3`, helper logs, lifecycle run, orphan restore. Contains Luna replies | 05, 06, 13 |
| `stage6/` | 11, 376 KB | Stage 6 (trial mode, cold start), 14 Dec | Logs: trial-mode lease test, cold-start splash runs, app-removal tests of a scheduled entry, activity restore, probes. Contains Luna replies | 05, 06, 07, 13 |
| `stage7/` | 21, 349 KB | Read-only readings for the two feasibility studies, 14 Dec. There was no "Stage 7": the name is historical ([10](10-KNOWN-ISSUES.md), D8) | Logs: mounts, filesystem, process lists, preload-manager strings, key filter for Home and Apps, last foreground app, LG Home's cost, `read7`–`read14`, `/var`, V0 lineage, checkpoint. May contain text read from LG system files: never quote it | 01, 04, 05 |
| `v0/` | 35, 416 KB | Stage V0 (preload policy and restarts), 14 Dec | Timestamped snapshots (`*-proc.log` process and memory reads, `*-reads-luna.log` Luna replies) at baseline, after restarts 1–3 and after restore; run logs `r2`–`r8` (input, Live TV, boot watch, restart, preload off, stored state, lease, final state); CEC, `t1`/`t2` tests, `read15`/`read16`; three screenshots through the TV's capture service | 01, 05, 06, 10, 12, 13, 16 |

### 3.2 `private/archive/` (373 files, 131 MB)

| Path | Files, size | What |
|---|---|---|
| `FOYER_MASTER_CHECKLIST.md` | 1, 9 KB | The master checklist of 13 Dec: owner constraints, phases and their status |
| `foyer-design-study.html` | 1, 57 KB | The first design study (12 Dec): directions Premiere, Instrument and Window; the recommendation and design system |
| `foyer-report/index.html` | 1, 116 KB | Research and design, second round (13 Dec): Premiere, Daylight, Arena, Liquid; baked glass |
| `foyer-prototype/` | 5, 140 KB | The first concept prototype (procedural art, no real artwork) |
| `reports/` | 23, 4.9 MB | `Foyer visual language and theme engine.md` (theme grammar, glass, motion, Ambient), `Foyer webOS launcher research.md` (the launcher landscape and platform research), `Foyer v2 overview.jpg` and `Foyer v2 screens/` (20 captures of the private web prototype; private art) |
| `research/` | 6, 200 KB | `native-migration/` (`home-replacement.md`, `luna-capabilities.md`) and `system-integration/` (`native-luna-access.md`, `native-runtimes.md`, `root.md`, `rootless-replacement.md`): research behind the native and system-integration decisions |
| `research_notes/Foyer product and platform research/` | 91, 103 MB | Launcher landscape 2026, the Phase 4 design spec (Today, Apps & Inputs, Almanac, Atelier), premium TV design references, PS5 feasibility, public asset licensing, webOS feasibility; `competitive_screens/` (6) and `visual_references/` (79, other people's images, study only, with `INDEX.md`) |
| `research_notes/Foyer visual language and theme engine/` | 102, 3.7 MB | TV visual language, theme-system prior art, artwork providers and rights, the prototype build notes, live runs of other launchers' themes with `launcher_themes_live_screens/` (96) |
| `research_notes/Foyer webOS launcher research/` | 7, 452 KB | Cinematic and gaming launchers, Clean Your TV and the Home button, control APIs and content sources, Hearth, Luma and Simple launcher, landscape and frameworks, PS5, PSN, LingoPlay and Nova TV, TV platform constraints |
| `bench-out/` | 16, 8.3 MB | Raw proof-of-concept benchmark output (the same logs and JSON as `tv-evidence/native-bench/`) and the IPKs measured (`com.foyer.helperpoc_0.0.1`, `com.foyer.launcher_0.0.1`, `com.foyer.native_0.0.14`, and `helper`, `launcher`, `native`, `web` builds) |
| `check/` | 2, 40 KB | A generated copy of the native build's JavaScript library (`foyer.js`) and `strings.json`, kept from a check |
| `foyer-native/` | 45, 2.9 MB | The compiled native proof of concept (`com.foyer.native` 0.0.14): Qt Quick plus direct Luna calls; README, build script |
| `foyer-qmlpoc/` | 16, 1.4 MB | The QML proof of concept (`com.foyer.qmlpoc` 0.0.5, app type `qml`) with its Luna probe |
| `foyer-qmlpoc-out/` | 10, 4.1 MB | IPKs of the QML proof of concept (0.0.3–0.0.5), the Luna probe (0.0.1–0.0.3) and the web probe |
| `foyer-qmlpoc-listener.js` | 1, 1 KB | A throwaway listener for the proof of concept's frame reports |
| `foyer-lunaprobe/` | 5, 17 KB | Native Luna probe (`com.foyer.lunaprobe` 0.0.3): which services answer a native app |
| `foyer-helperpoc/` | 18, 1.4 MB | The "helper" architecture candidate (`com.foyer.helperpoc` 0.0.1): the TV's own QML runner drawing the scene, with a small Node bridge for an allow-list of Luna calls. Not the Home-button helper |
| `foyer-launcher/` | 5, 213 KB | "Foyer Launch Harness" (`com.foyer.launcher` 0.0.1): asks the TV to launch a target app and records the time to the target's first frame |
| `foyer-webpoc/` | 15, 1.4 MB | Web proof of concept (`com.foyer.webpoc` 0.0.2) |
| `foyer-webprobe/` | 3, 9 KB | Web probe (`com.foyer.webprobe` 0.0.1): what a web app may call |

### 3.3 `private/dev-scripts/` (70 files, 904 KB)

Most take the repository's `tools/` folder (or a worktree) and the device name as arguments. They are evidence of how
each measurement was made, not supported tools: read them before running any, and follow [13](13-SAFETY-AND-RECOVERY.md).

| Script | What it does or measures |
|---|---|
| `ares.mjs` | Runs a webOS CLI tool the way the repository's tools do |
| `tvsh.mjs` | Runs one read-only command in the TV's developer shell |
| `lunacalls.mjs` | Runs a list of Luna calls inside Foyer (dev step `luna`) and prints the replies from Foyer's log |
| `frames.mjs` | Reads `tv.mjs dev` output and prints each frame segment's slow frames against the key before them |
| `compare.sh`, `cmp-summary.mjs` | Median-of-three idle comparison on the TV (web 0.3.0, LG Home alone, native) and its summary |
| `memsnap.sh` | A memory and LG Home snapshot |
| `coldstart.mjs` | Home-key cold-start timing, with the Stage 5 safeguards (journal, time limit, restore) |
| `stage5-lifecycle.mjs` | The Stage 5 lifecycle run, every step logged with the computer's clock |
| `removaltest.mjs`, `removaltest2.mjs` | Whether a scheduled entry made by an app still runs after that app is removed (a throwaway test copy of Foyer) |
| `launch-web.mjs` | Launches the web build, to see what the helper does when the TV closes the native build |
| `calm.cjs`, `integrate.cjs`, `prepublish.cjs`, `scope-vars.cjs`, `tokens.cjs` | One-off source-editing scripts used while tuning the web build and preparing it for publication |
| `packone.cjs`, `packsum.cjs` | Inspect a content pack's `pack.js` |
| `check_feeds.sh` | Checks news feeds for reachability and cross-origin access |
| `dl.sh` | Downloads a list of files (used for the visual references) |
| `shoot.sh`, `shoot2.sh` | Headless Chrome captures of the private web prototype's screens |
| `v0/v0.mjs` | Stage V0 runner: `snap` (read-only process, memory and Luna reads), `apply` and `restore` (the two approved V0 changes, read back) |
| `v0/shot.mjs`, `v0/waitup.mjs` | A screenshot through the TV's capture service; waits until the TV's shell answers after a restart |
| `v0/bootwatch.sh`, `v0/monitor.sh`, `v0/snap.sh` | Temporary on-TV samplers: launcher processes after boot; LG Home, free memory and swap every 3 s; a snapshot |
| `v0/*.txt`, `v0/run-pulled.log` | The Luna call lists V0 used (apply, restore, reads, state, preload on and off, input, Live TV, CEC, lease, restart, YouTube, screenshot) and a pulled run log |
| `notes/` (27) | Draft sections of the public documents (`arch-*`, `feas-*`, `stage5-doc`, `stage6-doc`, `v0-section`, pull-request bodies, `replacement-sources`, `root-feasibility`, `rights`, `report.md`, a copy of the launcher research report) and copies of third-party READMEs and changelogs used as sources (Free My TV, Couch, Hearth, Home Helper, Flutter for webOS, a Node crypto note) |

### 3.4 `private/handover/` (4 files, 184 KB)

| File | What |
|---|---|
| `README.md` | How to read the other three files; notes on messages 22–26 (Stage V1 is not approved), 29 and 30 |
| `owner-messages.md` | Every message the owner sent, numbered 1–30, with UTC times. Sanitised (no e-mail or IP addresses). The decision register and the requirements cite these numbers |
| `session-summaries.md` | Engineering summaries written at context compaction. It holds only two, from 12 and 13 Dec; later work is recorded in the commits and in `tv-evidence/` |
| `claude-memory-foyer-tv-deployment.md` | A copy of the previous engineer's project memory (which device to use, what was authorised when) |

### 3.5 Private art and packs (folder level only)

| Folder | Files, size | What |
|---|---|---|
| `private/foyer-private-v2/` | 384, 35 MB | Private content pack v2: `pack.js`, `catalogue.json` (the list to edit), `assets/` (titles, games, icons, photos, art; 382 files, 34 MB). Used for the web IPK on the TV (`redeploy.sh`) and usable with `native/tools/build.mjs --pack` |
| `private/foyer-private/` | 338, 33 MB | Private content pack v1: `pack.js` and `assets/` (337 files) |
| `private/foyer-local/` | 1,234, 798 MB | The private web prototype "Foyer v2": `index.html`, `css/` (2), `js/` (3), `fonts/` (28), `assets/` (338, 33 MB); `tools/` (11 first-generation fetch scripts); `_raw/` (849 files, 765 MB: downloaded originals, by source); `keys.env` (**never open**); `.gitignore` |

The art in these folders belongs to studios, publishers and app makers. Do not list individual titles in any public
file, and never copy these folders into the repository's tracked tree.

## 4. Git-ignored build output inside the repository

Not evidence, but present and large. All are rebuilt by the tools.

| Folder | Files, size | What |
|---|---|---|
| `.cache/native-toolchain/` | 22,708, 929 MB | Zig, Qt 5.12 for the TV and for Windows, GLES headers, the TV's libraries for linking, downloads |
| `.cache/native/` | 539, 91 MB | Native build output: objects, converted fonts, the staged app and `ipk/io.github.mahmoudsamirebeid.foyernative_0.5.1_arm.ipk` (built with a private pack: private) |
| `dist/` | 39, 1.9 MB | The web build |
| `node_modules/` | — | npm dependencies |

## 5. Outside the repository folder

| Item | Where | What, and the rule |
|---|---|---|
| webOS CLI | `%APPDATA%\npm` (`ares-*.cmd`, `node_modules\@webos-tools\cli`, version 3.2.6) | Installs, launches and opens a shell on the TV. `tools/ares.mjs` finds it |
| Device list | `%APPDATA%\.webos\tv\novacom-devices.json` | Names the TV `lg-nano80-phase1`. It also lists emulators and another TV that must never be used. Backup copies next to it were made by another project's tools: leave them. It contains addresses: never print or commit it |
| SSH key for the TV | `%USERPROFILE%\.ssh\lg-nano80-phase1_webos` | The CLI's key for the TV. Other files in that folder belong to other devices. Never print, copy or commit any of them |
| Claude's project memory | `%USERPROFILE%\.claude\projects\<workspace>\memory\` (`MEMORY.md` and `foyer-tv-deployment.md`) | The previous engineer's notes: which device to use, what was authorised and what still needs approval. Its content is carried into [09](09-TV-ENVIRONMENT.md), [11](11-REMAINING-ROADMAP.md) and [13](13-SAFETY-AND-RECOVERY.md), and a copy is in `private/handover/` |

The TV itself is the remaining source: its state can be read only through the tools and rules in
[08](08-BUILD-AND-DEPLOYMENT.md), [09](09-TV-ENVIRONMENT.md) and [13](13-SAFETY-AND-RECOVERY.md).

## 6. Evidence that does not exist

Claims that rest on these cannot be re-checked from files; re-measure them if they matter.

| Missing | Affects |
|---|---|
| Raw per-theme frame logs of native 0.4.0 (Premiere's 143 ms worst frame, the other themes' worst frames). They were read from Foyer's log on the TV; only the proof of concept's `soak-frames.log` is kept | [validation.md](../native/validation.md) "Frame rate"; [07](07-PERFORMANCE-BASELINE.md); [16](16-VISUAL-DESIGN-AND-THEMES.md) section 12 |
| A screenshot of native 0.4.0 or later in Arabic. `native-v04/` captures are English; `native-themes/*-rtl.jpg` are the proof of concept's test scene | The Arabic half of "all four Homes run on the TV in English and Arabic" ([native architecture](../native/architecture.md), N2) |
| A record of which private pack (v1 or v2) is inside the installed native 0.5.1 | [03](03-CURRENT-STATE.md) |
| Session summaries after 13 Dec 13:55 UTC | Use the commits and `tv-evidence/` instead |
| Any public screenshot of the native build | [16](16-VISUAL-DESIGN-AND-THEMES.md) section 11 |
