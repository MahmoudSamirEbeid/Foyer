# 02. Owner requirements and expectations

This file states what the owner wants, what they require to be preserved, how they want results measured, which rules
are never relaxed, and exactly what is and is not authorised today. It is taken from the owner's own messages
(`private/handover/owner-messages.md`, private; cited as "owner message N") and checked against the repository.
Where the owner's wording changed over time, the latest message wins, and the change is noted.

Read it before touching the TV or the architecture. If something here seems to conflict with a later instruction
from the owner, ask the owner.

## 1. The ultimate objective

**Foyer must genuinely replace LG Home as the sole system launcher, inside webOS's own mechanisms.** It is not a
launcher running beside LG Home, and it is not a visual cover over LG Home. The owner set this out in owner messages
12, 18, 20 and 30, and repeated it in messages 22, 23, 24 and 26. The reason the project moved to compiled C++/Qt
was to make this possible (owner messages 18 and 20).

The final target, as listed in owner message 30 (section 2) and owner message 20 (sections 1 and 2):

| # | Target |
|---|---|
| 1 | Complete functional elimination of LG Home: it never runs during normal operation |
| 2 | Foyer holds **all launcher roles**: the app the Home key opens; the compositor's designated home app; the app shown after another app exits; the launcher shown when the TV starts; native lifecycle and memory-management integration; appropriate start-up and preload behaviour |
| 3 | No unnecessary LG Home RAM, CPU, GPU, swap or storage consumption |
| 4 | Direct native webOS lifecycle integration: webOS itself starts, resumes and closes Foyer |
| 5 | No persistent helper |
| 6 | No watcher |
| 7 | No scheduler-based workaround |
| 8 | No remote-control interception |
| 9 | No artificial polling and no recurring activation |
| 10 | No recurring boot hook |
| 11 | No permanent root dependency |
| 12 | No Developer Mode dependency |
| 13 | No Chromium for Foyer |
| 14 | Maximum resource efficiency; Foyer releases its resources whenever it is not needed, and is on demand rather than permanently resident wherever possible (owner messages 16, 19, 20) |
| 15 | **Permanent** replacement, not repeated temporary demonstrations followed by restoring LG Home (owner messages 22, 23, 24, 26). LG Home is kept only as an emergency recovery path, not as part of the normal architecture (owner message 22) |

Specific behaviour the owner expects (owner messages 14 and 20): pressing Home from Netflix, YouTube, the LG Content
Store, the PS5, Live TV, an HDMI input or any other app opens Foyer directly through webOS; exiting an app returns to
Foyer, not LG Home; start-up, standby and wake behave naturally through webOS, with no external interception.

**Home-button redirection alone is NOT completion.** The owner said so in owner messages 16, 17 and 30, and in substance in 18 and 20. Stage
5's result (the Home key opens Foyer) is partial native integration. Do not describe any partial result as complete
replacement (owner message 20, section 15).

**What is not wanted:** replacing the whole webOS operating system (owner messages 18 and 20). Its essential
services, drivers, HDMI, HDR, Game Mode, audio, applications and security stay.

**The owner's acceptance criteria** (owner message 20, "Final Acceptance Criteria"): Foyer is the genuine and sole
system launcher; LG Home never runs in normal operation and consumes no RAM, CPU, GPU or swap; unnecessary LG Home
storage is recovered where meaningful and safe; the official LG Content Store, official apps and DRM work; all
essential TV functions remain; Home, app exits, start-up, standby and wake behave naturally through webOS; no helper,
watcher, scheduler workaround or recurring boot hook; no permanent root or Developer Mode dependency; excellent native
performance and visual quality; verified recovery. The owner noted these are targets, not a claim that all are
achievable.

### How the requirements changed over time

| Topic | Earlier | Now |
|---|---|---|
| Root | "No root access" was non-negotiable (owner messages 2, 6, 7) | Investigate maximum rootless capability first (message 12); root studied as research only (message 19); "root once, configure once" to be investigated, not executed (message 20); V1 with temporary root approved in message 22, then limited to supported mechanisms in messages 23, 24 and 26 (see section 7). Permanent root is never wanted |
| Restoring LG Home | "Safe and straightforward restoration of the original LG interface" (messages 2, 6) | An emergency recovery procedure for critical failures only; restoring LG Home is not part of the normal architecture (message 22). Recovery must still be verified (message 20, section 11) |
| Home button | Only after standalone validation and a separate approval (message 7) | The primary objective is complete everyday replacement (message 14), achieved by system integration, not a helper (messages 16–18) |
| LG Home's storage | Keep it for emergency recovery if its footprint is insignificant (message 12) | Remove unnecessary components where beneficial and safe (message 20); do not confuse physical removal with functional elimination. Finding: 0 bytes recoverable without a firmware modification |
| Architecture | Web launcher with an optional helper (13 Dec) | One compiled native program, no Chromium, no persistent helper (messages 11, 12, 17) |

## 2. Desired outcome against what is proven today

Status as of 14 Dec 2026, 17:06 (end of Stage V0). The TV is currently back in its stock state: LG Home answers the
Home key and is preloaded ([03-CURRENT-STATE.md](03-CURRENT-STATE.md)). Labels as in the shared conventions:
**Verified**, **Source**, **Community**, **Untested**, **Inferred**.

| Desired outcome | Status | Evidence |
|---|---|---|
| Home key opens Foyer from other apps | **Proven, not kept on.** Verified from Foyer's web build (Stage 5, 2 of 2) and from Live TV (Stage V0). Untested from Netflix, YouTube, HDMI inputs and the PS5. Takes 1.78–2.66 s against 0.31–0.42 s for LG Home | [../native/home-replacement.md](../native/home-replacement.md), Stages 5 and 6 |
| Home key opens Foyer while LG Home is in front | **Not possible without root.** LG Home keeps the key while it is the compositor's home app (Verified) | same, Stage 5; [05](05-SYSTEM-INTEGRATION-FINDINGS.md) |
| Foyer is the compositor's home app | **Not possible without root.** Decided by the read-only system profile; a `/var` override is the Source-documented route, untested here | [../native/launcher-architecture.md](../native/launcher-architecture.md) |
| App exits return to Foyer | **Not possible without root.** SAM launches the profile's idle app, LG Home (Verified in Stage 6 and V0) | same; [../native/system-replacement-feasibility.md](../native/system-replacement-feasibility.md), Stage V0 |
| Foyer at TV start-up | **Not reached.** No setting names an app (`powerOnScreen` is `todays` or `liveTv`). After a software restart bootd starts no app; after a remote power-on it started LG Home. A bootd override needs root and is untested on webOS 10.x | same |
| On-demand native lifecycle | **Proven** (Verified): SAM launches Foyer, closes it with `memoryReclaim` when another app opens, and Foyer restores its view | [../native/validation.md](../native/validation.md) |
| LG Home not preloaded | **Proven without root, currently switched off** (Verified, V0: `permanent: true` survives a restart; LG Home not started at boot). Re-enabled at the end of V0 | `system-replacement-feasibility.md`, Stage V0 |
| LG Home never runs | **Not reached.** SAM's idle-app path starts it at the first app exit, and keep-alive then holds it until a restart (Verified) | same |
| Zero LG Home RAM, CPU, GPU and swap | **Not reached.** In the background: 14.6–18.8 MB RSS and 21–24 MB swap after a restart, about 28 MB RSS and 28 MB swap and 1.3% of a core after hours. GPU memory is not measurable from the developer shell | same, "Resources"; [07](07-PERFORMANCE-BASELINE.md) |
| LG Home storage recovered | **Not possible without a firmware modification** (0 bytes; it is inside the read-only squashfs image, Verified) | same, "Storage" |
| No helper, watcher, scheduler, interception, polling | **Met by the current state.** Nothing of Foyer runs between uses; no scheduled entries exist (Verified, V0). The Stage 3 relay never ran; the lease was never stored | [03](03-CURRENT-STATE.md) |
| No recurring boot hook, no permanent root | **Met today** (never rooted). The recommended A1 design keeps no hook and no root after configuration, but is unproven | `system-replacement-feasibility.md`, "Architectures compared" |
| No Developer Mode dependency | **Not reached.** Foyer is a Developer Mode app; the Content Store accepts web apps only (LG); the root routes are untested | same, "Installing Foyer outside Developer Mode" |
| No Chromium for Foyer | **Met by the native build.** The web build (0.3.0) stays installed only as the fallback | [../native/architecture.md](../native/architecture.md) |
| Maximum efficiency | **Partly.** Idle CPU 0.0–0.1%; no process while another app is in front; 60 fps with no frame over 33 ms on Arena, Mirage, Diwan. **Missed:** cold start 1.42–1.84 s to the first frame (medians 1.71 s and 1.57 s) against a 1.3 s budget; Premiere has slow frames; one 62.5 MB peak against 60 MB | [../native/validation.md](../native/validation.md), [10](10-KNOWN-ISSUES.md) |
| Permanent replacement | **Not reached.** Every test so far was restored | [03](03-CURRENT-STATE.md) |
| LG Content Store fully working with LG Home absent | **Launch verified at process level only.** Functions untested | `system-replacement-feasibility.md`, "LG Content Store" |
| All essential TV functions with LG Home absent | **Untested** (deferred; needs the owner) | same, "Deferred" |
| Verified recovery | **Partly.** Remote restart 3 of 3; reinstall plus `restore5` verified; `"home": null` verified across a restart. Developer Mode expiry, power cut and firmware update untested. Factory reset is not counted | same, "Recovery, as measured so far"; [13](13-SAFETY-AND-RECOVERY.md) |

Proof-of-concept figures (about 40 MB, 1.08 s) are not the full app's performance. Never present them as such
(owner message 12, section 2).

## 3. Mandatory preservation requirements

The owner is replacing LG Home, not webOS (owner messages 18 and 20). Every item below must keep working, and no
stage may go further while one is broken or unchecked with LG Home absent.

### 3.1 The official LG Content Store: a MANDATORY acceptance criterion

Owner message 20, section 6, and owner message 30, section 3. This is not optional. Foyer must give seamless native
access to, and the final validation must show working while LG Home is not running:

- the official LG Content Store itself;
- app discovery and browsing;
- installation;
- updates;
- removal, and installed-app management;
- LG account sign-in;
- official app licensing;
- DRM-protected apps;
- app notifications;
- the regional store.

Rules: never replace the Store with an unofficial store or sideloading; never remove anything the Store needs;
investigate the dependency between LG Home, the Store, app management, account services and shared libraries before
any change. Status: the Store launches with LG Home absent (process level, Verified); nothing else is verified.
Engineering gate: no stage goes beyond V0 until these checks pass with LG Home absent
(`system-replacement-feasibility.md`, "LG Content Store").

### 3.2 Everything else to preserve

From owner messages 2, 6, 7, 12 (section 14), 18, 19, 20 (section 7) and 30 (section 3):

| Function | Status with LG Home absent |
|---|---|
| PS5 performance and compatibility | Untested; HDMI 1 is never switched remotely |
| Game Mode and Game Optimizer | Untested; Foyer never writes them |
| HDR and supported picture formats; picture quality and picture settings | Untested; Foyer never writes them |
| HDMI inputs, HDMI-CEC and Simplink | Untested |
| Magic Remote: pointer, wheel, voice, physical buttons | Untested (the Settings, Input and Apps keys do not go through the Home record: Verified read-only) |
| Audio and audio settings | Untested |
| Live TV | Opened during V0 with LG Home absent (process level) |
| Standby and wake; automatic power management | Untested; needs the owner |
| Screen protection | Foyer's Ambient Mode protects the screen only while Foyer is in front |
| Netflix, YouTube, Shahid, TOD, Disney+, Prime Video and other apps; official authentication and DRM | Untested |
| LG account services; notifications; system settings; Bluetooth and Wi-Fi | Untested |
| Firmware and security updates, wherever safely compatible | Not changed; the update decision is the owner's (section 6) |
| Essential webOS services | Never disabled |
| **LingoPlay** and **Nova TV** (the owner's other projects) | Never touched, modified, launched or included |

## 4. Product and experience requirements (still standing)

- **Four themes, quality over quantity:** Premiere, Arena, Mirage and Diwan, each a complete design with its own layout,
  navigation, type, focus, materials, motion and Ambient Mode, not a palette swap (owner messages 6, 7, 12, 20). No
  new theme unless it offers something an existing one cannot. See [16-VISUAL-DESIGN-AND-THEMES.md](16-VISUAL-DESIGN-AND-THEMES.md).
- **Visual ambition is not sacrificed for memory alone** (owner message 12, section 10); effects are tuned for this
  TV's GPU rather than copied from the web.
- **Arabic and English as equals**, correct RTL, typography readable from 2–3 m on the 55-inch screen; full Magic
  Remote use (5-way, pointer, wheel, Back).
- **Real artwork**, legitimately sourced; restricted art stays private (owner messages 4, 6, 7).
- **Theme Engine:** data-only, validated, signed where appropriate, with trial and automatic recovery; never
  executable code from untrusted themes (owner messages 6, 7).
- **Honesty:** clearly distinguish working, simulated, untested and unavailable controls; never show fake values
  (owner messages 12, 20).
- **Gaming:** zero unnecessary consumption while the PS5 or any other app is in front; no background animation,
  artwork processing, network traffic or notifications then (owner messages 12, 20). Today this is met by the TV
  closing Foyer (Verified).
- **Diwan and the Islamic experience:** a later enhancement (prayer times, Hijri dates, Quran, Adhkar, optional Adhan)
  after the native architecture is settled, with no religious notifications or background activity that interrupt
  gaming or other apps (owner message 12, section 11).
- **LingoPlay and Nova TV** are optional launch targets only; Foyer never depends on them (owner messages 6, 7).
- **Advertising and telemetry:** investigate supported options; do not disable services without understanding their
  dependencies and getting approval (owner message 12, section 7).

## 5. Measurement expectations

From owner messages 7 (section 6), 11, 12 (section 12) and 20 (section 8):

- **Measure the whole TV before and after every meaningful change.** Metrics: available system RAM; RSS and PSS;
  private and shared memory; swap; CPU; GPU and texture memory where measurable; storage; background network traffic;
  start-up time; input latency; frame rate and frame-time consistency; idle and background consumption; resource
  release while an HDMI input is in front; standby and recovery reliability.
- **Compare like with like:** stock LG Home; the web Foyer; the native proof of concept; native Foyer with the full
  feature set; native Foyer with Home replacement and resource optimisations.
- **Targets:** smooth 60 fps navigation and negligible idle CPU (owner message 20); the engineering budget in
  [../native/architecture.md](../native/architecture.md) ("Performance budget": cold launch ≤ 1.3 s, 60 fps with no
  frame over 33 ms, ≤ 60 MB resident, ≤ 0.5% of a core at rest, no Foyer process behind other apps).
- **Never fake a value.** Label each figure as measured on the TV, subjective, theoretical or unavailable. Desktop
  browser tests and estimates are never TV results (owner messages 3, 6, 7).
- **Report regressions** with the measurement, next to the budget they miss. Never hide them or replace them with
  estimates (owner message 12).
- Tools and current figures: [07-PERFORMANCE-BASELINE.md](07-PERFORMANCE-BASELINE.md) and
  [../native/validation.md](../native/validation.md).

## 6. Security and publishing rules

The repository is public. From owner messages 6, 7, 12 (section 15) and 20 (section 14):

- **Never publish** the TMDB or SteamGridDB keys, `keys.env`, any token or credential, sensitive local
  configuration, restricted third-party artwork, private screenshots that cannot be redistributed, LG's libraries
  or proprietary files, or LingoPlay or Nova TV code. Private material stays in `private/` (Git-ignored).
- **The TV's Qt and LG libraries** (`.cache/native-toolchain/tvlib/`) are never committed. CI links against stand-in
  libraries instead. Review the toolchain and proprietary runtime dependencies before publishing native build
  instructions or binaries (owner message 12).
- **Audit** public files and the whole Git history for secrets and restricted assets; `node tools/check-public-tree.mjs`
  (and `--history`) must pass.
- **Git identity:** commit with the owner's configured Git identity. Do not set or override the identity.
- **No AI attribution, ever:** do not add Claude, Anthropic, Codex, OpenAI or any other AI assistant as author,
  committer, co-author or contributor; no `Co-authored-by` trailers for AI; no promotional or "generated with" lines in
  commits, pull requests, issues, release notes or tags. Keep legally required third-party notices and genuine human
  attribution (owner messages 6, 7, 12, 20).
- **No misleading claims** about the development history; do not advertise simulated or unverified features as
  working; keep the "research stage" label until the TV proves otherwise (owner message 6).
- **Do not modify** unrelated repositories or the global Git configuration (owner message 6).
- **Firmware updates and security settings:** do not disable firmware updates or weaken system security without a
  separate decision from the owner (owner message 20, section 12).
- **No purchases or costs** without approval (owner messages 6, 7).

## 7. TV safety rules

These come from the owner's instructions and from incidents and findings during the project. They apply to every
session that touches the TV. Details and procedures: [13-SAFETY-AND-RECOVERY.md](13-SAFETY-AND-RECOVERY.md).

| Rule | Why |
|---|---|
| **Never switch to HDMI 1** (the PS5), by script or remotely | Project rule (`docs/native/validation.md`, "Safety"), serving the owner's requirement that nothing affects the PS5 (owner messages 2, 7, 12). Switching to it can wake the console over HDMI-CEC (Inferred). HDMI tests use HDMI 2 or 3 only; the PS5 input is the owner's to operate |
| **Never press OK on the Inputs row, an Arena game tile or Play** | Each can start an input, including HDMI 1 (Inferred from what those controls do) |
| **Never close the foreground app unless another app is coming forward** | An exit with nothing in front makes SAM launch the idle app (LG Home); with a missing idle app it would be a black screen (Verified in V0; Source) |
| **Stop only processes you started**, by their ID | Owner message 7, section 13: never stop unrelated processes |
| **Never touch LingoPlay or Nova TV**, or their apps on the TV | Owner messages 1, 2, 6, 7, 12, 20 |
| **Software restarts only with a proven remote way back**; defer anything that needs physical presence | Owner message 21 |
| **During a PS5 session, no TV operations** except measurements the owner asked for | Owner message 12 (the PS5 pause) |
| **Every TV-changing test is journaled, read back and restored**, unless the owner approved keeping it | Owner message 16; `home-replacement.md`, Stage 5 |
| **Use the `lg-nano80-phase1` device entry only** | The other configured entry is a different TV ([03](03-CURRENT-STATE.md)) |
| **Do not read the Developer Mode session token file** on the TV | Project rule ([03](03-CURRENT-STATE.md), "Developer Mode") |
| **Coordinate computer resources** with LingoPlay work: no heavy parallel builds, do not stop unrelated processes | Owner messages 7 (section 13), 12 |

## 8. Recovery requirements

Owner message 20, section 11, and owner message 19: complete replacement must never make the TV unrecoverable.
Recovery must not rely on LG Home staying resident or on a permanent watcher, and must be **verified on this TV**
before any irreversible or privileged change. A factory reset that merely "should work" does not count. It must cover:
Foyer failing to start; corrupted configuration; interrupted installation; failed updates; missing Foyer files;
Developer Mode expiry during migration; loss of root; power loss; firmware updates; black screens; a failed Home
button. Current status per case: [13-SAFETY-AND-RECOVERY.md](13-SAFETY-AND-RECOVERY.md).

Before proposing any privileged or irreversible change, present (owner message 12, section 13): the exact affected
components, verified firmware compatibility, measurable benefits, security implications, dependencies, failure
scenarios, backup needs, a verified restoration procedure, and whether a safer alternative gives the same benefit.

## 9. Exact current authorisation boundaries

Authorisation is per stage and per action. An approval of one step does not carry over to the next.

### 9.1 Approved and done

| Item | Owner message |
|---|---|
| Research, design, prototypes, artwork download within terms | 1–6 |
| Public repository; publishing sanitised, legally distributable files | 6, 7 |
| Building, installing, launching, testing and reinstalling Foyer on the TV in Developer Mode | 7 |
| Downloading the free toolchain; compiling, installing and testing native proofs of concept | 11 |
| The native migration, keeping the web build as the fallback | 12, 13 |
| Stage 0 read-only probes (needed no approval) | plan in `4d38919` |
| Stages 1 and 2 (Home key and Ambient Mode while Foyer is in front; active in native 0.5.0 and later) | 14 |
| Stage 5's three reversible tests, each restored | 16 |
| Stage 6 measurements by system configuration, all restored (the Home record only durably from Stage V0 on: [10](10-KNOWN-ISSUES.md) K1) | 17 |
| The architecture study and the feasibility study including root, research only | 18, 19 |
| Stage V0, the parts that could run remotely, all restored | 20, 21 |
| The permanent workspace at `D:\TV\Foyer` | 28 |
| This handover | 30 |

### 9.2 Approved, but needs the owner present or a specific condition

| Item | Condition | Owner message |
|---|---|---|
| Stage V0's deferred tests: power-plug loss; standby and wake (Quick Start+); power-on with the remote's power key; the Content Store's functions with LG Home absent; PS5, HDMI, CEC, Game Mode, HDR, LingoPlay and Nova TV with LG Home absent | The owner at the TV | 20 (section 10), 21 |
| Anything on HDMI 1 or the PS5; Magic Remote pointer and real-remote checks | The owner operates them (project rule for HDMI 1; the owner's PS5 requirement) | 2, 12, 21 |
| Validating the corrected restore code (`6ba8225`) on the TV | Install a build from `6ba8225` or later; journaled, read-back and restored as in Stage 5; a restart to confirm it needs the owner's OK (the remote-restart approval covered V0) | 24 (interrupted before any action; the validation itself is within the standing authorisation) |
| The attended trial of Foyer as the Home key's app | The owner present. Approved in message 17, but its stored lease is a persistent scheduler entry, which messages 18 and 20 put out of bounds. **Ask the owner before running it**, and run it without the lease unless they approve the lease | 17, 18, 20 |

### 9.3 Not approved

| Item | Source |
|---|---|
| **Stage V1 and everything after it**: rooting, downloading or running any exploit (see 9.4) | 20 (section 13), 23, 24, 26 |
| Writing protected system files or boot configuration; writes to `/var/webos-profile`, `/var/luna/preferences`, `/var/preferences` | 19, 20 |
| Deleting LG Home or anything on the system image; firmware modification | 12, 19, 20 |
| Disabling essential system services | 12, 20 |
| Permanent root | 20, 22 |
| New persistent scheduler entries; activating trial mode or its lease (Stage 6) | 18, 20 |
| Activating a helper or watcher; Stage 3 relay mode (cancelled) | 16, 17, 20 |
| Keeping a launcher-related setting changed permanently (Home record on Foyer, LG Home's preload off) | 20 ("permanent system launcher replacement"); see 9.4 |
| Stage 4 (Foyer at power-on through input registration): not started | plan; separate approval |
| Changing firmware-update settings | 20 (section 12) |
| Removing the Developer Mode app | feasibility study, "What stays forbidden" |
| Non-volatile configuration-service writes (`config/setConfigs`) | `home-replacement.md`, "Never" |
| Removing the five superseded proof-of-concept apps from the TV | TV change; ask first ([03](03-CURRENT-STATE.md)) |
| Touching LingoPlay or Nova TV | 1, 2, 6, 7, 12, 20 |
| Switching to HDMI 1 by script or remotely | Project rule (`docs/native/validation.md`, "Safety"), from msgs 2 and 12 |
| Purchases or costs; publishing private assets or credentials | 6, 7 |

### 9.4 Open authorisation questions for the owner

These are genuinely ambiguous in the record. Do not resolve them by assumption; ask the owner.

1. **Stage V1 (temporary root).** Owner message 22 approved V1 "including temporary root". Within minutes, messages
   23, 24 and 26 asked to proceed with **legitimately supported mechanisms** and to **report** any operation that needs
   elevated access through an unsupported method **before execution**; message 25 says only "Decide V1 now". The only
   known root method for this firmware is a public exploit (Community), which is such an operation. No root was
   attempted. **Treat V1 as not approved for execution** until the owner, having read the risks in
   [../native/system-replacement-feasibility.md](../native/system-replacement-feasibility.md) ("Before V1, the owner
   decides on three risks"), gives a fresh, explicit go-ahead.
2. **Keeping the rootless configuration permanently.** Messages 23, 24 and 26 ask for "all supported implementation and
   configuration changes available within the current permissions" and for permanent replacement rather than
   demonstrations. The rootless part of that is A0: the Home record on Foyer plus LG Home's preload off with
   `permanent: true`. Message 20 lists "permanent system launcher replacement" as not approved and was not explicitly
   lifted. The risk is real: with the record on Foyer, if Foyer is removed or Developer Mode expires, the Home key does
   nothing until the record is cleared, and without the rejected lease there is no automatic recovery
   ([10-KNOWN-ISSUES.md](10-KNOWN-ISSUES.md), K5). Ask before keeping either setting on.
3. **The attended trial and its lease** (see 9.2).
4. **Firmware updates.** Any root-based design needs updates kept off; the owner has not decided this.

## 10. How the owner wants the work done

From owner messages 6, 7, 10, 12, 17, 19, 20, 22–24, 26 and 30:

- Act as the responsible senior engineer: challenge assumptions (the owner's and your own), reject weak ideas, and
  recommend a better route when the evidence supports it.
- Evidence first: test on the TV rather than trust community reports. Owner message 10 is the reference case: a
  "no system access" claim based on reports was wrong for native apps.
- Separate verified facts from source findings, community reports and theory, every time.
- Do not repeat completed research or validation; continue from the recorded state
  ([11-REMAINING-ROADMAP.md](11-REMAINING-ROADMAP.md)).
- If something is impossible on this exact TV and firmware, say precisely why, and whether a legitimate alternative
  exists. Do not keep proposing external workarounds that contradict the objective (owner message 20, section 15).
- Stop only for genuine technical blockers, serious safety risks or changes that need a separate approval (owner
  message 22); otherwise continue within the boundaries above.
- Concise, evidence-based documentation; no laptop demonstrations as deliverables (owner message 7).
