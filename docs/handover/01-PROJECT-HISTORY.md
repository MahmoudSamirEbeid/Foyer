# 01. Project history

This is the whole Foyer journey in order, from the first design request on 12 Dec 2026 to Stage V0 and the move to
`D:\TV\Foyer` on 14 Dec 2026. For each phase it says what was decided, what was discovered, what failed and why, and
which assumptions were later disproven. It summarises; the authoritative details stay in the linked documents.

How to read it:

- **Times** are TV local time (UTC+2). The owner's messages are stored with UTC times in
  `private/handover/owner-messages.md`; they are converted here. Commit times come from `git log` and are already local.
- **"Owner message N"** means message N in `private/handover/owner-messages.md` (private, Git-ignored). The owner's
  words are described, not copied.
- **Labels:** **Verified** (measured or read on the reference TV), **Source** (webOS OSE source code or Home
  Chooser's research notes), **Community** (third-party reports), **Inferred** or **Untested** (reasoning only).
- Requirements are in [02-OWNER-REQUIREMENTS.md](02-OWNER-REQUIREMENTS.md); every decision has an ID in
  [12-DECISION-REGISTER.md](12-DECISION-REGISTER.md); experiments in [06-EXPERIMENT-REGISTER.md](06-EXPERIMENT-REGISTER.md);
  numbers in [07-PERFORMANCE-BASELINE.md](07-PERFORMANCE-BASELINE.md).

The reference TV throughout: LG 55NANO80T6A (2024 NanoCell), firmware 33.31.75, webOS 25 software (SDK 10.3.2),
1.25 GB RAM, four Cortex-A55 cores, PowerVR GPU, Developer Mode, never rooted. Details: [09-TV-ENVIRONMENT.md](09-TV-ENVIRONMENT.md).

## Timeline at a glance

| When (local) | Event | Source |
|---|---|---|
| 12 Dec 20:30 | Owner asks for a design study of a luxurious custom launcher; design only (owner message 1) | owner messages |
| 12 Dec evening | Design study: vision, three directions (Premiere, Instrument, Window), feasibility, recommendation | `private/archive/foyer-design-study.html` |
| 13 Dec 12:06 | Owner widens the research: named launchers, seven experiences, three architectures, non-negotiables (message 2) | owner messages |
| 13 Dec | Research report; v1 prototype; firmware found to be webOS 25, not 24 | `private/archive/reports/Foyer webOS launcher research.md` |
| 13 Dec 13:12–13:43 | Second visual iteration; procedural art stopped; real artwork (messages 3–5) | owner messages |
| 13 Dec afternoon | Private V2 prototype with real art; Premiere, Arena, Mirage, Diwan | `private/archive/reports/Foyer visual language and theme engine.md` |
| 13 Dec 15:51 | Product direction and public repository (message 6) | owner messages |
| 13 Dec 17:19 | TV becomes the primary validation environment; install on the TV authorised (message 7) | owner messages |
| 13 Dec 18:17 | Commit `8b7b738`: Foyer 0.3.0, web launcher, theme engine, webOS packaging | `git log` |
| 13 Dec 18:28–19:00 | Real volume, five-Back recovery, CI, idle-CPU fix (`bed4e06`, `fcf96e5`, `9f04725`, `be8e5bd`) | `git log` |
| 13 Dec 20:57 | Owner challenges the claim that a QML app has no system access (message 10) | owner messages |
| 13 Dec 20:57–21:30 | Luna probes; a QML plus node-helper proof of concept | `private/tv-evidence/LUNA_ACCESS.md`, `luna-probe-raw.log` |
| 13 Dec 21:30 | Toolchain download and compiled native investigation approved (message 11) | owner messages |
| 13 Dec 21:30–22:32 | Compiled one-process proof of concept built with Zig and measured against the helper and web versions | `private/tv-evidence/NATIVE_ARCHITECTURE.md`, `native-bench/` |
| 13 Dec 22:41 | Full native migration approved; "maximum LG Home replacement" set as the goal; TV work paused for a PS5 session (message 12) | owner messages |
| 13 Dec 23:38 | Commit `4d38919`: native foundation 0.4.0 (not yet run on the TV) | `git log` |
| 14 Dec 09:36 | Owner back; TV work resumes (message 13) | owner messages |
| 14 Dec 10:39–11:22 | Native on the TV; all four Homes; Stage 0 probes (`50a2116`, `24325ac`) | `git log` |
| 14 Dec 11:49 | Stages 1 and 2 approved (message 14) | owner messages |
| 14 Dec 12:42 | Commit `c9212c6`: native 0.5.0, Stages 1–2 active, Stage 3 helper observe-only | `git log` |
| 14 Dec 12:58 | Stage 5 before Stage 3; no relay (message 16) | owner messages |
| 14 Dec 13:37 | Commit `15e9a5b`: Stage 5, Foyer as the Home key's app, tested and restored (0.5.1) | `git log` |
| 14 Dec 13:44 | Attended trial approved; Stage 3 relay not to proceed (message 17) | owner messages |
| 14 Dec 14:48 | Commit `c894f2e`: Stage 6, configuration limits, trial mode with a lease, faster cold start | `git log` |
| 14 Dec 14:59 | Owner: genuine replacement only; no Stage 6 activation (message 18) | owner messages |
| 14 Dec 15:16 | Commit `64b9502`: architecture study, the six parts of the launcher role | `git log` |
| 14 Dec 15:31 | Root feasibility study requested, research only (message 19) | owner messages |
| 14 Dec 15:52 | Commit `a1c7b1c`: feasibility study, A0–A4, "root once, configure once", stages V0–V5 | `git log` |
| 14 Dec 16:05–16:18 | Stage V0 approved, then its remote parts approved (messages 20, 21) | owner messages |
| 14 Dec 16:09–17:06 | Stage V0 run remotely; three software restarts; all restored | `private/tv-evidence/v0/` |
| 14 Dec 17:12 | Commit `6ba8225`: V0 results and the restore fix (`"home": null`) | `git log` |
| 14 Dec 17:26–17:45 | Messages about Stage V1 (22–26); nothing executed | owner messages |
| 14 Dec 17:52 | Permanent clone at `D:\TV\Foyer` requested (message 28) | owner messages |
| 14 Dec 18:13 | Handover to Codex requested (message 30) | owner messages |

## Phase 1. The first design request (12 Dec)

**What the owner wanted (owner message 1).** The owner describes themself as a PS5 gamer, a cinema enthusiast and a news
follower. They asked for the most luxurious, visually striking and fluid custom home launcher possible for their LG
55NANO80T6A, benchmarked against Apple TV, PS5, Xbox and Google TV, with an original identity. They asked for a creative
vision, three distinct design directions, a feasibility assessment and a recommendation, and named Hearth and Home
Helper as possible technical foundations without root. It was a design and research phase only: no installation, no
TV changes, existing projects untouched.

**What was delivered.** A single-page design study (`private/archive/foyer-design-study.html`; also published to the
owner as a private page). Its thesis: a home screen should be a foyer, not a living room. Its three directions:

| Direction | Idea | Fate |
|---|---|---|
| **Premiere: the stage** | The next film, game or briefing fills the screen like an opening title | Recommended. Survives as the Premiere theme and as the spine of the product |
| **Instrument: the precision object** | A machined dial of the seven most-used places, tuned for speed, with a sound palette | Not built as a theme. Its wheel-as-dial and sound ideas were to be borrowed (optional interface sounds exist in the web build) |
| **Window: the room's light** | The screen follows the real sun and weather, with the morning's news on the glass | Not built as a theme. Its time awareness was to be borrowed (day parts, Today room) |

The recommendation was "Build Premiere, and borrow two ideas", on Hearth's plumbing and Home Helper, with no root. The
session ended by asking whether to go with Premiere. No answer is recorded: the owner's next message moved straight to
a wider brief (Inferred: Premiere was accepted by being carried forward).

**Assumptions at this point that were later disproven:**

- The TV runs webOS 24 with Chromium 108. Disproven on 13 Dec: firmware 33.31.75 is the webOS 25 line (SDK 10.3.2,
  Chromium 120, Node 16.20.2).
- Hearth's plumbing plus Home Helper would carry the product. Both were set aside: the web stack itself was later
  replaced, and the Home key was later reached through a system setting with no helper.

## Phase 2. Research into existing launchers (13 Dec, morning)

**Owner message 2 (12:06)** asked for a much wider study. Named projects: APL Launcher (Liquid Glass, Control Center),
Luma, Clean Your TV (rootless Home button), the Couch, Horizon and Bloom themes, Hearth, Simple LG Launcher, Aerial
Home and webOS Console Home, plus "anything superior". It proposed seven experiences (Home, Gaming Hub, Cinema Hub,
News Hub, Ambient Mode, Control Center, Theme Studio), a comparison of three architectures (from scratch, fork,
hybrid), PS5, PSN, LingoPlay and Nova TV integration, licence review, a feature matrix and a high-fidelity browser
prototype. It set the first non-negotiables: no root, no modification of LG system files, no effect on Game Mode,
picture or the PS5, no interference with LingoPlay or Nova TV, no always-on laptop, safe restoration of the original
LG interface, Arabic and English with RTL, full Magic Remote use, performance before effects, and no unverified claims.
A PlayStation Game Center reference image was mentioned; it never arrived (session summary 2).

**What was found** (`private/archive/reports/Foyer webOS launcher research.md`, with notes in
`private/archive/research_notes/Foyer webOS launcher research/`; nine repositories read at pinned commits):

- **Platform correction.** 33.31.75 is webOS 25 (four agreeing sources). Chromium 120 and Node 16.20.2.
- **About 25 launchers exist; none is rootless, bilingual and cinematic.** That gap became Foyer's reason to exist.
- Of the named projects only Hearth, Clean Your TV's no-root edition, APL's core app, Console Home and Home Helper run
  without root. Luma, Simple LG Launcher, Aerial Home's current branch and the Couch, Horizon and Bloom themes need root.
- **"Clean Your TV" is two unrelated projects.** Couch, Horizon and Bloom belong to a root-only project; their CSS
  techniques are portable, the themes are not.
- **Every rootless Home takeover rests on one trick:** a Developer Mode native helper grabs the Magic Remote's input
  device, swallows Home and re-injects every other key. Clean Your TV's helper is tied to its own app; only Home
  Helper exposes a launcher API, and nobody had reported it on webOS 24/25, a 2024 model or a NanoCell. Clean Your
  TV had an unconfirmed standby bug on a 75NANO80TSA on the same firmware (Community).
- **Developer Mode is the real dependency:** about 1,000 hours per session; on expiry the TV uninstalls every
  Developer Mode app.
- **Architecture recommendation:** a hybrid (new DOM web app, copied MIT-licensed parts, Home Helper installed
  separately) beats forking (no RTL, old engines, weekly churn) or starting from nothing.
- **Product structure:** the seven experiences collapse into one Home and three rooms.

A v1 interactive prototype followed (`private/archive/foyer-prototype/`): Home, Games, Cinema, News and Ambient,
Control Center and Theme Studio, four themes (Premiere, Daylight, Arena, Liquid), English and Arabic, all data
simulated and labelled.

## Phase 3. Visual iterations and real artwork (13 Dec, midday)

- **Owner message 3 (13:12):** the technical base was promising, but visually it felt like "a well-designed website".
  He asked for a far more ambitious second iteration (cinematic art, real icons and game covers, richer glass,
  a Gaming Hub close to the PlayStation reference, a premium Ambient Mode, genuinely distinct themes), a full-screen
  preview mode, honest labels on theoretical performance tiers, and a real theme system with import and export.
- **Owner message 4 (13:40):** stop the procedural artwork renderer at once; use real, professional artwork from
  providers (SteamGridDB, IGDB, TMDB, Unsplash, Pexels, official brand assets), check their terms, keep restricted
  art private. **Message 5 (13:43):** approved; proceed.

**Result:** the private V2 prototype (`private/foyer-local/`, served only on localhost). TMDB and SteamGridDB keys live
in a local `keys.env` that is never printed or committed. Themes became Premiere, Arena, **Lumen** and **Majlis**; the
last two were renamed **Mirage** and **Diwan** because Lumen and Majlis are existing MIT projects (no code was reused
from either). "Baked" glass (a pre-blurred plate plus a luminance veil) became the default material; live blur became
opt-in. Report: `private/archive/reports/Foyer visual language and theme engine.md`.

**Failed or abandoned:** the procedural renderer (owner's call: "not an artwork generation engine"); the PlayStation
Store as an art source (its terms forbid scraping, so it is never used).

## Phase 4. Product direction and the public repository (13 Dec, afternoon)

**Owner message 6 (15:51)** fixed the product direction: a universal, premium, customisable LG webOS launcher; not a
PlayStation launcher, not an Apple TV clone, not a website pretending to be a TV. Keep the four themes and prefer
quality over count. It also asked for a **public GitHub repository** (`MahmoudSamirEbeid/Foyer`) with strict
public/private separation, the owner's own Git identity, no AI attribution, and an honest "research stage" label.

**Decisions** (`private/archive/FOYER_MASTER_CHECKLIST.md`, "Phase 4 decisions"):

- Structure: Home (defined by the theme) plus three rooms (Watch, Play, Today), states (Ambient, theme trial), a
  Control Center overlay and Settings. Rationale in [../vision.md](../vision.md).
- Two more theme directions were specified: **Almanac** (an Egyptian wall calendar) and **Atelier** (public-domain art
  on a wall coloured from the painting).
- Licence: Apache-2.0 for code, CC BY 4.0 for docs, OFL for fonts, per-file licences for demo media.
- Theme Engine 2 in `engine/`: the `foyer-theme/2` JSON Schema, a dependency-free validator, Ed25519 signatures for
  packages and a signed index, a 30-second trial and crash-loop revert. Themes are data only and cannot run code
  ([../theme-engine.md](../theme-engine.md)).
- A guard (`tools/check-public-tree.mjs`) that fails on credentials, private paths, addresses and AI attribution,
  across the full Git history.

## Phase 5. First TV deployment: the web build, Foyer 0.3.0 (13 Dec, 17:19 to 19:00)

**Owner message 7 (17:19)** changed the strategy: stop laptop demonstrations; the real TV becomes the primary
development and validation environment; install Foyer on the TV as a standalone Developer Mode app; four excellent
themes over twenty average ones; Home-button replacement only after standalone validation **and** a separate approval.
It authorised building, installing, testing and updating Foyer on the TV, and refused rooting, LG system-file changes
and any interference with LingoPlay or Nova TV.

**Decisions:** Almanac and Atelier had only a specification and schema entries, so they were not built as themes;
their ideas move into Diwan, Today and an Ambient "Art" source. Qur'an folios and tiles are excluded from Ambient art.
App ID `io.github.mahmoudsamirebeid.foyer`. A platform adapter talks to LG's `PalmServiceBridge` directly, with no LG
library (master checklist, Phase 5).

**What the web build is.** A bilingual web launcher in ES modules: a focus engine, rooms (Home, Watch, Play, Today),
Ambient, Control Center, Settings and Theme Studio; four themes as validated packages; a content pack loaded at
start (the public demo pack, or a private pack built by `tools/artwork/` with the owner's TMDB and SteamGridDB keys);
webOS packaging (`tools/package-webos.mjs`); and TV tools (`tools/tv.mjs` through the Developer Mode inspector,
`tools/tv-mem.mjs` reading `/proc`). At the stable checkpoint: 93 unit and 69 end-to-end tests. Details:
[../architecture.md](../architecture.md), [../../CHANGELOG.md](../../CHANGELOG.md), and
[16-VISUAL-DESIGN-AND-THEMES.md](16-VISUAL-DESIGN-AND-THEMES.md).

**Commits:** `8b7b738` (18:17) Foyer 0.3.0; `b69a3fd` standalone IPK path done; `bed4e06` real volume and mute in
Control Center; `fcf96e5` five-Back recovery measured; `9f04725` CI (owner message 8 at 18:44: "Done, add CI");
`be8e5bd` (19:00) the idle launcher rests. `main` still points at `be8e5bd`.

**Discovered on the TV** (`private/tv-evidence/MEASUREMENTS.md`, Verified):

- First contentful paint 3.24 s after a cold launch (2.76 s after the fixes). Moving focus first ran at 17–38 fps,
  with stalls up to 367 ms; the cause was main-thread script (style recalculation and forced layouts), not the glass.
  Fixes brought it to 35–46 fps.
- The endless background drift held the web engine at about 91.5% of one core while idle; drifting once and then
  resting brought it to about 0.1% (`be8e5bd`).
- A Developer Mode web app may launch apps by ID, check whether an app is installed, read the input list, and read
  and set the volume. It is **refused** the app list, the foreground app, app info, power state and settings.
- The TV **closes Foyer** when a large app opens, so every return is a cold start.
- LG Home is a native Flutter app (`flutter-client`), started by SAM with reason `preload`. The TV ships Qt 5.12.12,
  `qml-runner` and LG's Wayland plugin. The Magic Remote appears as a Linux input device.

**Assumptions disproven here:** that memory would be the deciding factor between web and native (smoothness was);
that Foyer could be "lighter than LG Home" on the web stack (a Chromium app held 65–71 MB RSS plus about 37 MB of
swap, about double LG Home's footprint).

## Phase 6. The measurement that drove the native decision (13 Dec, evening)

**Web against a QML proof of concept** (`private/tv-evidence/baseline/README.md`, Verified; same scene, same moves):

| | Web Foyer 0.3.0 | QML PoC (`com.foyer.qmlpoc`) |
|---|---|---|
| Scrolling | 15–26 fps, worst frame 233–700 ms | 60 fps, worst frame 27–37 ms |
| Start to first pixels | 2.65 s | at most 0.6–0.8 s |
| Resident memory | about 44–53 MB of Foyer's own | 30–40 MB |

**The status claim and the owner's challenge.** The first status report said a pure QML app "cannot launch apps or
control volume" because LG gives it no system access. **Owner message 10 (20:57)** asked for the exact evidence: what
was tested, which errors, whether the limit was QML, `qml-runner`, Developer Mode, registration or the sandbox, and
whether native C++ or Rust had been tried. He refused a hybrid architecture built on an unverified assumption.

**The Luna probes** (`private/tv-evidence/LUNA_ACCESS.md`, Verified; probe apps `com.foyer.qmlpoc`,
`com.foyer.lunaprobe`, `com.foyer.webprobe`):

1. LG's own QML plugin inside `qml-runner` returned token 0 for every call, as `type: "qml"` and as `type: "native"`.
   It never registers on the bus for a Developer Mode app ID. The claim was based on community reports from rooted
   TVs; this was the first non-rooted measurement.
2. A `type: "native"` app calling `luna-send-pub` from its jail reached the public bus with the **same** rights as the
   web app (launch, volume, inputs allowed; app list, foreground app, power, settings denied), because the call carries
   no app identity. `registerApp` was refused ("not privileged").
3. Declaring `requiredPermissions` and `requiredACG` in app info changed nothing.
4. A QML screen plus a small node bridge worked (launch and volume in 64–89 ms) but could not register its lifecycle.

**Owner message 11 (21:30)** approved downloading a free toolchain and investigating a **single compiled native
application**: Qt Quick for rendering, C++ calling the Luna bus directly, no Chromium and no separate helper. It also
asked whether unloading Foyer completely while the PS5 runs, then restoring it almost instantly, would beat staying
resident.

**The compiled proof of concept** (`com.foyer.native`, source in `private/archive/foyer-native/`, results in
`private/tv-evidence/NATIVE_ARCHITECTURE.md`, Verified):

- Built on Windows with **Zig 0.17.1** (Clang) for 32-bit ARM, glibc 2.27, soft-float, linked against the **TV's own
  Qt 5.12.12** libraries, with `libluna-service2` opened at run time. About 30 s to build; a 198 KB executable. The
  350 MB buildroot toolchain was not needed.
- It registered on the bus **under its own app ID from its own binary**, and every launcher call was allowed:
  lifecycle (`registerApp`), the app list, the foreground app (also as a subscription), app info, power state, system
  settings, toasts, volume, mute and input switching (tested on the empty HDMI 3 only). Why: an app that registers
  from its own executable gets its app's Developer Mode role; anonymous `luna-send-pub` does not.
- **Lifecycle:** when another app or input comes forward the TV closes it (`close`, reason `memoryReclaim`, 160–440 ms
  later) and kills it about 1 s later if it ignores the close. Saving state and exiting takes 3–17 ms. The same
  happened to the web build. Staying resident is decided by the TV, not by Foyer.
- **Start-up**, launched through SAM by a timing harness (`com.foyer.launcher`): finished screen median 1.08 s
  (compiled), 1.22 s (QML plus node helper, `com.foyer.helperpoc`), 3.95 s (same scene as a web app,
  `com.foyer.webpoc`). The TV starts apps with `QML_DISABLE_DISK_CACHE=1`; clearing it saved 0.6–0.7 s per launch.
- **60 s scrolling:** compiled 60.0–60.1 fps, no frame over 33 ms, 18.6% of a core, 0% idle. Web: 101% of a core and
  69 frames over 33 ms.
- **Memory:** compiled 40.0–40.7 MB RSS (36.3 MB PSS), no swap; helper variant 57.0 MB in two processes.
- **The 17.5 MB node helper can go**, completely, for system calls.
- Flutter was dropped (LG's SDK for third-party apps targets webOS 26 and later). Rust would need the same Luna C API
  and still a renderer: no gain.

**Why native was chosen.** Not memory (the saving is modest and a full app grows), but smoothness (60 fps against
15–26), start-up (about 1.1 s against 3–4 s) and system access (lifecycle, app list, foreground app, power state).
See [../native/architecture.md](../native/architecture.md), "Decision".

**Owner message 12 (22:41)** approved a phased migration to one compiled native program (Qt Quick/QML, C++, direct
Luna, no Chromium, no persistent node helper, no unnecessary background processes), keeping the web build as the
fallback. It also set a new **ultimate objective**: Foyer as the primary TV interface and, where technically
achievable, the only active launcher, with LG Home not loading or consuming resources. It asked to re-check every
earlier "impossible" conclusion, to measure LG Home's storage, and to make resource use while gaming as close to zero
as possible. At the end of the same message the owner paused all TV work while they played on the PS5.

**Assumptions disproven in this phase:**

- "A QML or native Developer Mode app gets no Luna access" (community reports): wrong for native apps.
- "Every Developer Mode app has the web app's permissions; `registerApp` will be refused": wrong for an app that
  registers from its own binary (`LUNA_ACCESS.md`, section G).
- "Declared permissions in app info grant access": the Developer Mode installer ignores them.

## Phase 7. Native foundation, 0.4.0 (13 Dec 23:38 to 14 Dec 11:22)

**Commit `4d38919` (23:38), "native: foundation for the compiled Qt Quick app".** C++ and QML on Qt 5.12, cross-compiled
with Zig; services for the Luna bus, lifecycle (unload on close, restore on launch), state, theme engine, strings,
clock with the Hijri date, content pack, apps, inputs, audio, power and frame timing; a first Home (Premiere); reuse
of web themes, strings and pure JS modules through generators; fonts converted to TrueType (Qt 5.12 cannot read
WOFF2). Every download pinned by SHA-256 in `native/toolchain.json`. **CI links against stand-in libraries** generated
from `native/stubs/needed-symbols.txt`, so no LG or Qt binary is ever committed. It installs as
`io.github.mahmoudsamirebeid.foyernative` beside the web build. Docs: the architecture decision, the staged plan
for replacing LG Home (nothing active) and the TV validation list. It had **not yet run on the TV** (the PS5 pause).

**The original staged plan** (`git show 4d38919:docs/native/home-replacement.md`): Stage 0 read-only probes; Stage 1
Home key inside Foyer; Stage 2 screensaver deferral and Ambient Mode; Stage 3 a detached helper that grabs the remote
("the main step"); Stage 4 power-on to Foyer through input registration; Stage 5 three settings "expected to be
refused"; and a Never list (root, system files, keep-alive lists, boot configuration, non-volatile configuration
writes, HDMI 1).

**Owner message 13 (09:36)** ended the pause. **Commit `50a2116` (10:39)** recorded the first runs on the TV: backdrops
pre-darkened once at decode instead of a full-screen scrim every frame (frames over 33 ms fell from 31–45 to 0–3 per
run), a 450 ms backdrop debounce, a saved view that had been null, a first-frame handler that crashed when run twice,
the read-only `Probe` and the `native/tools/tv.mjs` runner. **Commit `24325ac` (11:22)** added native Arena, Mirage and
Diwan Homes in English and Arabic, the frosted `GlassPanel`, and the first measured validation, including the
regressions: cold start median 1.71 s against a 1.3 s budget, slow frames on Premiere, one 62.5 MB peak against a 60 MB
budget ([../native/validation.md](../native/validation.md)).

**Stage 0 results** (Verified, [../native/home-replacement.md](../native/home-replacement.md), "Stage 0 results"):
settings, app info and lifecycle subscriptions answered; `preloadmanager/getPreloadPolicy` was refused under 0.4.0 but
answered under 0.5.0 (the reason is not known); the remote's input devices and `/dev/uinput` are readable and writable
by any Developer Mode app; other apps' icon files are not readable. Two lifecycle facts: SAM ends a backgrounded Foyer
at once (`memoryReclaim`), which meets the gaming requirement by the TV's own policy; and LG's screensaver comes over
Foyer after 3 minutes without a real remote press.

**Disproven:** the proof of concept's 1.08 s is not the full app's cold start (1.42–1.84 s to the first frame for 0.4.0 and 0.5.0; medians 1.71 s and 1.57 s). PoC
numbers were never a promise for the complete application.

## Phase 8. Stages 1 to 3, native 0.5.0 (14 Dec, 11:49 to 12:58)

**Owner message 14 (11:49)** approved Stages 1 and 2, and restated the primary objective: from any app or input, the
Home button should open Foyer instead of LG Home. He asked how many stages remained, what blocked activation, and
whether the Home helper could be native and light.

**Commit `c9212c6` (12:42), native 0.5.0** (Verified, `home-replacement.md`, Stages 1–3):

- **Stage 1 works.** Foyer's window claims the Home and Back keys (`_WEBOS_ACCESS_POLICY_KEYS_HOME`/`_BACK`
  accepted; `_WEBOS_ACCESS_POLICY_RIBBON` refused). Home inside Foyer returns to the top of Home; three presses within
  2 s open LG Home.
- **Stage 2 works.** Foyer answers the TV's screensaver request while it is the active app and shows its own Ambient
  Mode. The **first run failed**: after a reopen, Qt never reported Foyer active because the TV's Wayland ignores
  `requestActivate()`. Fix: a relaunch calls `showFullScreen()` again. Drifting pictures cost 11.2% of a core; after 5
  minutes they stop (0.45%). A faded-out picture that kept drifting was also fixed.
- **Stage 3, the helper, observe only.** Plain C in `native/helper/`. As a **separate executable it was refused the
  system bus** (`-1027 Invalid permissions`): the TV grants the bus per executable. So it is linked into Foyer's own
  binary and runs as `bin/foyer --home-helper`. Its read-only observer outlived Foyer, saw 7 of 7 Home presses and
  every app change, and cost 0.1 MB of its own memory and 5 ms of CPU a minute. **Its first rule for "an app left"
  was wrong**: the front is briefly empty during ordinary app switches, so relay mode would have opened Foyer in the
  middle of a switch. The rule was rewritten and is tested with sequences recorded on the TV. Relay mode (grab the
  remote, drop Home, re-inject the rest) was written and host-tested but **never started**.

**Owner message 15 (12:55)** asked whether the helper was a temporary bridge or a permanent component, and stated the
goal as genuine system-level replacement with a single native app and no unnecessary persistent processes. **Owner
message 16 (12:58)** approved running Stage 5 before Stage 3: three reversible tests, one at a time, with the original
saved, each result verified and restored at once, and a recovery mechanism proven first. Stage 3 relay mode, rooting
and irreversible changes stayed off.

## Phase 9. Stage 5: the Home key as a system setting (14 Dec, 12:58 to 13:37)

The research and the original plan expected all three tests to be refused. Only one was. Verified, native 0.5.1,
[../native/home-replacement.md](../native/home-replacement.md), "Stage 5":

| Test | Result |
|---|---|
| `applicationManager/setDefaultApp` (home category) | **Refused**: `Denied method call "setDefaultApp" for category "/"` |
| The same record, `general.defaultApps.home`, written through `settingsservice/setSystemSettings` | **Accepted.** With `appCategory: ["home"]` in Foyer's app info, the Home key started Foyer from another app (2 of 2, launch type `homeKey`), cold, with **no helper**. Without the category, Home did nothing at all |
| `general.lastAppHandlerPolicy` = `lastInputApp` | Accepted and restored; behaviour not tested (the last input was HDMI 1, the PS5) |
| `com.webos.surfacemanager.disableHome`, volatile | Accepted and restored; Home over another app did nothing |

What it showed:

- Foyer took 2.11 and 2.40 s from the Home press to being in front, against 0.31–0.42 s for the preloaded LG Home.
- With LG Home in front, Home does nothing (LG Home keeps the key). After an app exits, the TV still shows LG Home
  (its idle app). LG Home stayed preloaded (28–38 MB resident plus 14–19 MB swapped).
- Foyer stays on demand: the TV closed it each time another app opened (7 of 7), and settled Foyer used 0 CPU ticks.
- For the Home key, the helper can be eliminated.

The test harness (`native/src/system/LauncherTest.cpp`) journals the original before any write, proves the way back
with an unchanged write first, and restores on a time limit, at every Foyer start, or on a `restore5` launch.

**Disproven:** "a Developer Mode app cannot reroute the Home key without a helper"; "all three settings will be
refused". **Not yet known then, and wrong:** that the restore was durable (see Phase 13).

## Phase 10. Stage 6: configuration limits, trial mode and the lease (14 Dec, 13:44 to 14:48)

**Owner message 17 (13:44)** called Stage 5 proof that native integration was the right direction. They approved an
**attended trial** of Foyer as the Home key's app while they are physically present, set the preferred architecture
(direct system integration, a single compiled app, no persistent helper, no remote interception, no Chromium, on-demand
execution), said **not to proceed with Stage 3 relay mode**, and asked whether the remaining goals could be reached by
legitimate system configuration rather than a watcher: returning to Foyer after app exits, Home over LG Home,
persistence across standby and restart, automatic startup, stopping LG Home's preload, unloading LG Home. He also asked
for recovery covering Developer Mode expiry, removal, failed launches and interrupted updates.

**Commit `c894f2e` (14:48)** (Verified, `home-replacement.md`, "Stage 6"; all changes restored):

- **Not reachable by configuration:** return after an app exit (`lastAppHandlerPolicy` offers only `idleApp` and
  `lastInputApp`; the idle app comes from the read-only system profile, whose service has no write method); Home with
  LG Home in front (the compositor's key filter gives the key to the home app); Foyer at power-on (`powerOnScreen`
  offers only `todays` and `liveTv`); unloading LG Home (`closeByAppId` answered true and the same process kept
  running).
- **A Home record naming a missing app makes Home do nothing.** There is no fallback to LG Home.
- **`setPreloadPolicy` for LG Home was accepted**, but it was believed to be volatile only and had no effect while LG
  Home was loaded.
- **A one-shot activity-manager entry** runs one Luna call with Foyer's permissions while no Foyer process runs, even
  after the app that made it was removed.
- **Trial mode** (`native/src/system/HomeSetting.cpp`): Foyer becomes the Home key's app on request; every start renews
  a 24 h **lease** (that scheduled entry) that gives the key back to LG Home if Foyer stops starting; a crash guard
  turns it off after three starts without a first frame; `tv.mjs home on|off` and a `remove` that gives the key back
  first. Measured only with a two-minute lease that was not stored.
- **Cold start:** the evaluated content pack is cached by SHA-1 (98–116 ms to 15–17 ms) and Ambient is built on first
  use. Foyer's own share fell from 1.26 to 1.14 s (median); the whole Home press still took 1.78–2.66 s, of which
  0.7–1.4 s is the TV's launch and app jail before `main`.
- **Tried and reverted:** pointing `QSG_PROGRAM_BINARY_STORE` at Foyer's own cache (the TV's shader store folder does
  not exist) stored nothing in four launches.

The attended trial itself **never ran**.

**Disproven later:** "`setPreloadPolicy` is always volatile" (Phase 13). **Also wrong, found later:** every
"verified" restore of the Home record in this stage only read as restored.

## Phase 11. Genuine replacement, not redirection: the architecture study (14 Dec, 14:59 to 15:16)

**Owner message 18 (14:59)** clarified the fundamental objective: not a third-party launcher beside LG Home, but Foyer
**taking LG Home's role inside webOS**, invoked by webOS's own launcher mechanisms, with no persistent helper, no
watcher, no scheduler-based workaround, no remote interception, no polling or recurring activation, and no parallel
launcher processes. Essential webOS services, drivers, HDMI, HDR, Game Mode, audio, apps and security stay. He asked
for every route to be sorted into genuine replacement, partial native integration and external workarounds, stated
that workarounds are not approved as the permanent architecture, and said **not to activate Stage 6** or create more
persistent scheduler entries.

**Commit `64b9502` (15:16)**, [../native/launcher-architecture.md](../native/launcher-architecture.md) (read-only
study; Verified, Source and Inferred):

- The launcher role has **six parts**, and LG Home holds all of them: the Home key's app; the compositor's home app;
  the idle app shown after an app exits; the first app after boot; keep-alive and memory lists; preloading.
  [05-SYSTEM-INTEGRATION-FINDINGS.md](05-SYSTEM-INTEGRATION-FINDINGS.md) has the full table.
- **Without root, a Developer Mode app can take exactly one part:** the Home key's app.
- With root, most of the role could move through files in the writable `/var` (a system-profile override), but the
  boot app and keep-alive need either per-boot re-application or an overlay of a read-only file.
- A system-app identity, or LG Home's own ID, is out of reach short of firmware changes: the installer refuses
  reserved ID prefixes in Developer Mode and built-in apps always outrank developer apps (Source).
- **The Stage 6 lease is classed as an external workaround** and stays inactive. Stage 3's relay is a workaround and is
  cancelled.

## Phase 12. The root feasibility study (14 Dec, 15:31 to 15:52)

Some history first. On 13 Dec a root-research sub-task was stopped by the assistant's safety checks and not pursued
(`private/tv-evidence/STATUS.md`, section 1), and the first studies stated that obtaining root "was not researched;
project rule". **Owner message 19 (15:31)** then asked for a comprehensive feasibility study of genuine replacement
**including a root-based architecture**, for research and planning only: no rooting, no exploits, no protected files,
no boot changes, no deletion of LG Home, no persistent workaround. He added that a factory reset that merely "should
work" is not evidence of recovery.

**Commit `a1c7b1c` (15:52)**, [../native/system-replacement-feasibility.md](../native/system-replacement-feasibility.md)
(read-only TV readings, webOS OSE sources, Home Chooser's notes and webosbrew's public compatibility data). The raw
read-only readings for both studies, 15:02–16:08, are in `private/tv-evidence/stage7/`. That folder name is only a
label for the readings; there is no "Stage 7" in the plan.

- Genuine replacement is possible on this TV only with root. Root is reported available on 33.31.75 by exactly one
  public method (Community, untested); 33.31.90 is reported to close it, and webOS 26 has no known method.
- Root itself does not persist without a boot hook, but every lever that moves the launcher role is a file or record
  in `/var` that LG's services read at each start, so **"root once, configure once, keep no root"** is plausible.
  Untested on webOS 10.3.2; the boot app is the weakest link.
- webOS has no native fallback for a missing launcher: a missing idle app gives a black screen, a missing Home app a
  dead Home key (Source).
- **Removing LG Home frees 0 bytes of storage** without a firmware modification: it lives in the compressed,
  read-only squashfs system image (Verified). The reclaimable cost is runtime only: about 28 MB of RAM, 28 MB of swap
  and 1.3% of a core after hours of running.
- Developer Mode independence is not reachable without root: the LG Content Store accepts web apps only (LG).
- Five architectures compared (A0 no root, A1 root once, A2 Home Chooser's per-boot model, A3 per-boot mounts, A4
  modified firmware). **Recommended: A1**, proven in separately approved stages V0–V5, each with a recovery drill on
  the TV; on any failure, stop and keep A0.
- The preload manager's binary showed a `permanent` parameter on `setPreloadPolicy` and a writable `/var` config path.
  That led directly to V0.

## Phase 13. Stage V0, run remotely (14 Dec, 16:05 to 17:12)

**Owner message 20 (16:05)** approved Stage V0, to be run when they confirmed they were at the TV, and restated the whole
target in detail: Foyer as the sole system launcher in all six roles, complete elimination of LG Home's execution and
preload, zero LG Home RAM, CPU, GPU and swap, no helper, watcher, scheduler, interception, polling, recurring boot
hook, permanent root or Developer Mode dependency, no Chromium. It made the **official LG Content Store a mandatory
acceptance criterion**, listed every TV function to preserve, set recovery and firmware-update expectations, and
listed what stays unapproved (V1 rooting, exploits, protected files, boot configuration, permanent launcher
replacement, deleting LG Home, firmware changes, disabling services, permanent root, new persistent scheduler entries,
helper or watcher activation). **Owner message 21 (16:18)**: they were not home yet; run every V0 test that is safe
remotely, with software restarts only behind a verified remote way back; defer only what needs physical presence;
restore everything afterwards.

**What ran** (Verified, `private/tv-evidence/v0/`; `system-replacement-feasibility.md`, "Stage V0: measured results"):
a read-only baseline at 16:09, the first change at 16:22, three software restarts
(`tvpower/power/reboot` with a `reason`; the call without one is refused), everything restored by 17:06.

1. LG Home's preload set off with `permanent: true`; set back on about nine minutes later.
2. Live TV opened so that the last input became Live TV instead of HDMI 1 (a software restart opens the last input).
   It stays Live TV; HDMI 1 is never switched to remotely.
3. Restart 1 with the TV's own settings; restart 2 with the preload off; restart 3 restored.

**Results:**

- **A remote way back works:** the TV answered the developer tools 54–60 s after each restart (3 of 3).
- **LG Home's preload can be switched off permanently without root.** Accepted from a Developer Mode app, kept across a
  restart, and LG Home was then not started at boot.
- **LG Home is not in the boot snapshot.** After a software restart bootd opened no app; the preload manager started
  LG Home at 80–82 s. (After a power-on by the remote, bootd had reported LG Home as its first app.)
- **With the preload off LG Home stayed absent for 11 minutes**, through a Home press (which opened Foyer, as the
  record then named Foyer), the Content Store and Back, until Foyer was closed with nothing above it: **SAM then
  launched LG Home as the idle app**, whatever the record and the preload policy said.
- **The Content Store opened with LG Home absent**, checked at process level only. The Apps key opens it through the
  compositor's key filter, not through LG Home. Its functions need the owner at the TV.
- **No Foyer scheduled entries exist** on the TV.

**The restore defect.** After restart 1 the Home record named Foyer, although Stages 5 and 6 had "restored" it. Their
restores wrote the original record back **without** the `home` key; the settings service then reported the original,
so the restores counted as verified, but the stored value kept `home` and a restart brought it back. From 16:36 until
16:54 the Home key would have opened Foyer (only test presses were made). Writing `"home": null` removes it for good,
verified across restart 3 (Home Chooser restores the same way, Source). **Commit `6ba8225` (17:12)** makes both trial
mode and the Stage 5 tests restore with `"home": null`, and a read-back without `home` no longer counts as restored.
The fix is built and in CI, **not yet run on the TV**; the installed 0.5.1 predates it
([10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md), K1 and K2).

**Deferred because they need the owner at the TV:** power-plug loss, standby and wake with Quick Start+, power-on with
the remote's power key, the Content Store's functions (browse, sign-in, install, update, remove, licences, DRM,
notifications, regional catalogue), and the PS5, HDMI, CEC, Game Mode, HDR, LingoPlay and Nova TV with LG Home absent.

**Disproven by V0:**

- "`setPreloadPolicy` is always volatile" (Home Chooser's notes, and our own Stage 6 reading). With `permanent: true`
  it persists.
- "The Stage 5 and 6 restores were durable." They only read as restored.
- "bootd starts LG Home at every boot" (Source, for 10.3.1). After a software restart it starts no app.
- "LG Home is part of the boot snapshot." It is not.
- "Without root nothing can stop LG Home from running." It can be kept from starting at boot; SAM's idle-app path
  still starts it at the first app exit.

## Phase 14. After V0: the V1 messages, the permanent workspace and the handover (14 Dec, 17:26 to 18:13)

- **Owner message 22 (17:26)** approved Stage V1 **including temporary root**, and stated that the objective is
  permanent and complete replacement, with LG Home kept only as an emergency recovery path, not restored as part of
  the normal architecture.
- **Owner messages 23 (17:30), 24 (17:32) and 26 (17:45)** restated the objective (complete functional elimination of
  LG Home, Foyer managed directly by webOS, no helper, watcher, scheduler or boot hook, independence from Developer
  Mode, full Content Store, PS5, Game Mode, HDR, HDMI, LingoPlay and Nova TV), and asked to proceed with
  **legitimately supported mechanisms**, to identify the minimum administrative access V1 needs, and to **report**
  any operation needing elevated access through an unsupported method **before** executing it. Message 24 also asked
  to validate the corrected restore code and confirm green CI. **Message 25** reads only "Decide V1 now".
- **What happened:** no root was attempted, no exploit was downloaded or run, and nothing on the TV was changed after
  17:06. The handover treats V1 as **not approved for execution**: rooting through a public exploit is exactly the
  kind of unsupported elevated access that messages 23, 24 and 26 say must be reported first. See
  [02-OWNER-REQUIREMENTS.md](02-OWNER-REQUIREMENTS.md), "Open authorisation questions", and
  [12-DECISION-REGISTER.md](12-DECISION-REGISTER.md), DEC-59 to DEC-61.
- **Owner message 27 (17:50)** asked where the native worktree was, to open it in Codex. **Message 28 (17:52)** asked
  for a permanent, independent clone at `D:\TV\Foyer` (branch `native/foundation` at `6ba8225`), with the toolchain,
  private artwork and deployment resources moved in, and the old folders kept until verified. **Message 29** is the
  owner's draft opening prompt for Codex. **Message 30 (18:13)** asked for this handover.

## Assumptions that were later disproven

| # | Assumption | Held | Disproven by | Evidence |
|---|---|---|---|---|
| 1 | The TV runs webOS 24 with Chromium 108 | 12 Dec | Research, 13 Dec: webOS 25, Chromium 120, Node 16.20.2 | research report, first section |
| 2 | Clean Your TV's Home helper can be pointed at Foyer | 12 Dec | Its controller launches only its own app ID | research report |
| 3 | Memory decides web against native | 13 Dec | Smoothness and start-up decided; the memory saving is modest | `private/tv-evidence/STATUS.md`, section 2 |
| 4 | A QML or native Developer Mode app gets no Luna access | 13 Dec | Native apps reach the bus; LG's QML plugin alone cannot register | `LUNA_ACCESS.md` |
| 5 | Every Developer Mode app gets the web app's permissions; `registerApp` will be refused | 13 Dec | A compiled app registering from its own binary gets lifecycle, app list, foreground app, power and settings | `LUNA_ACCESS.md` G, `NATIVE_ARCHITECTURE.md` |
| 6 | `requiredPermissions` / `requiredACG` in app info widen access | 13 Dec | Ignored by the Developer Mode installer | `LUNA_ACCESS.md` E |
| 7 | Foyer could stay resident behind other apps | 13 Dec | The TV closes any Developer Mode app (`memoryReclaim`) | `NATIVE_ARCHITECTURE.md` |
| 8 | The PoC's 1.08 s start applies to the full app | 13 Dec | Native 0.4.0/0.5.0: 1.42–1.84 s to the first frame | [../native/validation.md](../native/validation.md) |
| 9 | The Home helper can be its own small executable | 13 Dec | The bus is granted per executable; a separate one was refused | `home-replacement.md`, Stage 3 |
| 10 | "Nothing in front" means an app has exited | 14 Dec | The front is briefly empty in ordinary switches (1.9–3.7 s) | `home-replacement.md`, observer results |
| 11 | `requestActivate()` brings Foyer's window forward | 14 Dec | The TV's Wayland ignores it; `showFullScreen()` works | `home-replacement.md`, Stage 2 |
| 12 | A Developer Mode app can call `setDefaultApp` | 13–14 Dec | Refused; the same record is writable through `setSystemSettings` | `home-replacement.md`, Stage 5 |
| 13 | All three Stage 5 settings will be refused | 13 Dec | Only `setDefaultApp` was | same |
| 14 | A Home record naming a missing app falls back to LG Home | 14 Dec | Home does nothing | `home-replacement.md`, Stage 6 |
| 15 | `closeByAppId` unloads LG Home (Home Chooser: re-preloaded in about 10 s) | 14 Dec | Accepted, but the same process kept running | same |
| 16 | The Stage 5 and Stage 6 restores of the Home record were durable | 14 Dec | Only read as restored; the stored value returned at restart | `system-replacement-feasibility.md`, "A restore defect" |
| 17 | `setPreloadPolicy` is always volatile | 14 Dec | `permanent: true` persists across a restart | same, Stage V0 |
| 18 | bootd starts LG Home at every boot; LG Home is in the boot snapshot | 14 Dec | After a software restart bootd starts no app; the preload manager starts LG Home | same, Stage V0 |
| 19 | LG Home cannot be kept from running without root | 13–14 Dec | It can be kept from booting; SAM's idle app still starts it at the first exit | same, Stage V0 |
| 20 | The Content Store needs LG Home | 14 Dec | It launches with LG Home absent (process level only) | same, "LG Content Store" |
| 21 | Store distribution could free Foyer from Developer Mode | 14 Dec | The Store accepts web apps only | same, "Installing Foyer outside Developer Mode" |

## Approaches that failed or were abandoned

| Approach | Why it was dropped | Evidence |
|---|---|---|
| Procedural artwork renderer | The owner wanted real, professional art | owner message 4 |
| PlayStation Store as an art source | Its terms forbid scraping | [../artwork.md](../artwork.md) |
| Almanac and Atelier as separate themes | Only a specification existed; their ideas fold into Diwan, Today and Ambient | master checklist, Phase 5 |
| Web launcher as the product | 15–26 fps while moving, 3–4 s starts, a restricted permission set | Phase 6 |
| Pure QML app with LG's QML Luna plugin | Token 0 for every call; never registers | `LUNA_ACCESS.md` A, B |
| QML plus a node bridge helper | Works, but 57 MB in two processes and no lifecycle registration | `NATIVE_ARCHITECTURE.md` |
| Flutter | Not available to third-party apps on webOS 25 | same |
| Third-party Home Helper | Superseded by Foyer's own helper, then by the Stage 5 system setting | Phases 8–9 |
| Stage 3 relay helper | A resident process that intercepts the remote; cancelled by the owner | owner message 17 |
| Trial mode with a scheduled lease | Scheduler-based; classed as an external workaround; never activated | owner message 18, `launcher-architecture.md` |
| Volatile LG Home tuning | Lost at every restart; would need a boot hook | `home-replacement.md`, Stage 6 |
| `disableHome`, `lastAppHandlerPolicy: "lastInputApp"`, `homeAutoLaunch` off | Remove LG's behaviour instead of replacing it; the last two send the TV to HDMI 1 | `launcher-architecture.md`, `system-replacement-feasibility.md` |
| Redirecting the shader cache | Stored nothing in four launches | `home-replacement.md`, Stage 6 |
| Deleting LG Home to save storage | 0 bytes recoverable without a firmware modification | `system-replacement-feasibility.md`, "Storage" |

## Outstanding technical questions

1. Does a system-profile override in `/var/webos-profile/override/` make Foyer the compositor's home app and the idle
   app on webOS 10.3.2? (Source for 10.3.1 on emulator VMs; untested here; needs root.)
2. Does LG's 10.x bootd honour a `/var/luna/preferences/bootd.json` override? (Community for webOS 4.10 only.)
3. With the preload off, what starts LG Home at a power-on with the remote's power key, and after a Quick Start+ wake?
4. Do the Home record and the permanent preload policy survive standby and wake, a power cut, and a firmware update?
5. Does the LG Content Store work fully with LG Home absent: browsing, sign-in, install, update, removal, licences,
   DRM, notifications and the regional catalogue? Why did the Store close about a minute after launch in one V0 run?
6. Does the Home key open Foyer from Netflix, YouTube, the HDMI inputs and the PS5 with the record on Foyer? (Tested
   only from Foyer's web build and Live TV.)
7. Can Foyer become independent of Developer Mode (a root-kept `devmode_enabled` flag, or a store-location install)?
8. Can the Home-press-to-Foyer time approach LG Home's 0.3–0.4 s? The TV's launch and app jail alone take 0.7–1.4 s,
   Foyer cannot be preloaded (Source), and shaders compile at every start because the TV's shader store folder is
   missing.
9. Why was `getPreloadPolicy` refused under 0.4.0 and answered under 0.5.0?
10. Does the account manager's boot-time write wipe the Home record on this TV, as Home Chooser reports for some
    firmware? Not seen in three restarts.
11. Could Foyer registered as an input (`eim/addDevice`, the Stage 4 idea) together with `lastAppHandlerPolicy:
    "lastInputApp"` return app exits to Foyer without root? Untested, and risky because the last input is normally
    HDMI 1 (Inferred).
12. What does the TV do when Foyer keeps deferring the screensaver for hours?
13. What would the one reported root method install, and can any persistent hook it leaves be removed? What does a
    factory reset clear under `/var`? (Both unknown; neither may be tested without approval.)
14. GPU and texture memory per process cannot be read from the Developer Mode shell. Is there any other way to measure
    it?
15. What changes when the TV moves to webOS 26 (Chromium 132, Node 20, a different permission model), which cannot be
    undone?
