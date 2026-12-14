# AGENTS.md: guide for AI engineers (Codex and others)

You are taking over **Foyer**, a native launcher for the owner's LG webOS TV.

This file gives the rules. The full handover is in [`docs/handover/`](docs/handover/00-START-HERE.md). **Read it before changing anything.**

## 1. Objective

Make Foyer **genuinely replace LG Home as the TV's only system launcher**, inside webOS's own architecture.

- LG Home is functionally eliminated: no RAM, CPU, GPU, swap or storage spent on it.
- webOS manages Foyer directly as its launcher.
- No persistent helper, watcher, scheduler workaround, remote interception, recurring boot hook, permanent root, Developer Mode dependency, or Chromium in Foyer.
- The official LG Content Store keeps working fully, with discovery, install, update, removal, account, licensing and DRM. **This is a mandatory acceptance criterion.**
- So do PS5, Game Mode and Game Optimizer, HDR, HDMI and CEC, Magic Remote, picture and audio settings, Live TV, standby and wake, screen protection, LingoPlay and Nova TV.

**Redirecting the Home key alone is not completion.** Keep what is *proven* apart from what is *desired*: [`docs/handover/02-OWNER-REQUIREMENTS.md`](docs/handover/02-OWNER-REQUIREMENTS.md).

## 2. Required reading order

1. [`docs/handover/00-START-HERE.md`](docs/handover/00-START-HERE.md)
2. [`02-OWNER-REQUIREMENTS`](docs/handover/02-OWNER-REQUIREMENTS.md), [`03-CURRENT-STATE`](docs/handover/03-CURRENT-STATE.md), [`11-REMAINING-ROADMAP`](docs/handover/11-REMAINING-ROADMAP.md), [`13-SAFETY-AND-RECOVERY`](docs/handover/13-SAFETY-AND-RECOVERY.md)
3. [`05-SYSTEM-INTEGRATION-FINDINGS`](docs/handover/05-SYSTEM-INTEGRATION-FINDINGS.md), [`10-KNOWN-ISSUES`](docs/handover/10-KNOWN-ISSUES.md)
4. [`04-NATIVE-ARCHITECTURE`](docs/handover/04-NATIVE-ARCHITECTURE.md), [`08-BUILD-AND-DEPLOYMENT`](docs/handover/08-BUILD-AND-DEPLOYMENT.md), [`09-TV-ENVIRONMENT`](docs/handover/09-TV-ENVIRONMENT.md)
5. The rest of `docs/handover/` as needed; then `docs/native/*.md`, which is authoritative for measured TV facts.

## 3. Current state (14 Dec 2026)

- **Branch** `native/foundation`. PR #1 into `main` is an open draft; CI is green. `main` holds the web build.
- **Native app** `io.github.mahmoudsamirebeid.foyernative` 0.5.1. Installed on the TV as a development build, **without** commit `6ba8225`'s restore fix (Home record restored with `"home": null`).
- **Web app** `io.github.mahmoudsamirebeid.foyer` 0.3.0 is installed as the owner's fallback. **Keep it.**
- **The TV is on its own settings:** LG Home preloaded; the Home key opens LG Home; no Foyer process; no Foyer scheduled entry; the last input is Live TV.
- **Proven without root, currently off:**
  - Home key → Foyer (settings record `general.defaultApps.home` + `appCategory: ["home"]`);
  - LG Home's preload off (`setPreloadPolicy` with `permanent: true`).
  - Both survive restarts.
- **Not possible without root:**
  - the idle app shown after an app exits;
  - bootd's first app at power-on;
  - the compositor's home app;
  - independence from Developer Mode.

## 4. Architectural constraints

- **Native only:** C++17 and Qt Quick/QML on the TV's Qt **5.12.12**, 32-bit ARM, glibc 2.27, soft-float. Cross-compiled with Zig on Windows.
  - No Chromium or web runtime in the native app.
  - No Qt features newer than 5.12; QML must pass `qmllint` 5.12.
- **Luna** (`libluna-service2`) and GLib are loaded with `dlopen` at runtime (`native/src/platform/LunaBus.cpp`). Every system call goes through Foyer's own process. The developer shell cannot call the bus.
- **Lifecycle is on demand:** SAM closes Foyer (`memoryReclaim`) when another app opens. Foyer saves its view and restores it at the next start. Do not add resident processes.
- **System integration uses only the TV's own mechanisms:**
  - settings records and service policies;
  - `appCategory: ["home"]`;
  - window key policies;
  - the screensaver request.
- **Never add:**
  - a helper, watcher, poller, key interception or scheduled entry;
  - a boot hook;
  - a second launcher process.
  - The Stage 3 helper code and the trial-mode lease exist in the tree but are **not part of the architecture**. Do not activate them.
- **Performance budgets** (`docs/native/validation.md`):
  - cold start ≤ 1.3 s;
  - 60 fps with no frame over 33 ms;
  - ≤ 60 MB resident at peak;
  - 0% CPU when idle.
  - Report regressions as measured; never estimate.

## 5. Engineering standards

- Measured facts only. Label claims **Verified**, **Source**, **Community** or **Inferred/Untested**. Never show fake values or claim unverified functionality.
- Keep `docs/native/*.md` and `docs/handover/03-CURRENT-STATE.md` in step with every TV result. Record failures and regressions as plainly as successes.
- Small, reviewable commits on `native/foundation`. Use clear messages in the project's style (`git log`).
- **Commit as the repository's configured Git identity** (the owner). Never add an AI author, co-author, `Co-authored-by` trailer, "Generated with" line or AI signature to commits, PRs, issues, tags or release notes.
- Do not rewrite published history without the owner's explicit go-ahead.

## 6. Testing requirements (before every push)

```powershell
npm test
```
```powershell
npm run validate:themes
```
```powershell
npm run build
```
```powershell
npm run test:e2e
```
```powershell
node native/tools/build.mjs --libs stubs --lint
```
```powershell
node tools/check-public-tree.mjs
```
```powershell
node tools/check-public-tree.mjs --history
```

- After any change under `native/`, also build with the TV libraries: `node native/tools/build.mjs --libs tv --lint`.
- After changing the artwork tools, run `python tools/artwork/tests/test_artwork.py`.
- CI (`.github/workflows/`) runs the same checks in three jobs. Keep it green.
- **A change that affects the TV is not done until it is measured on the TV**, within the authorisation below.

## 7. Authorisation boundaries

Full detail: [`docs/handover/11-REMAINING-ROADMAP.md`](docs/handover/11-REMAINING-ROADMAP.md) §2.

### Allowed

- Local work.
- Pushing **sanitised** source and docs to the public repository, after both public-tree checks pass.
- Installing, launching, closing and reinstalling **Foyer's own apps** on device `lg-nano80-phase1`.
- Read-only reads on the TV.
- Short write → read back → restore-at-once tests of a setting, with the Home record restored as `"home": null`.

### Ask the owner first

- Keeping any launcher setting changed (the Home record on Foyer, LG Home's preload off).
- Software restarts.
- Removing apps.
- Stage 4 (input registration, power-on).
- Anything during a PS5 session.

### Forbidden without a fresh explicit approval

- Rooting or any exploit; writes to protected or system files, `/var/webos-profile`, `/var/luna/preferences` or `/var/preferences`.
- Boot configuration; non-volatile `config/setConfigs`.
- Deleting LG Home; firmware modification; disabling services.
- Persistent helpers, watchers or scheduler entries (including trial mode `home on`).
- Changing firmware-update settings or weakening security.

### Never

- Touch LingoPlay, Nova TV, the other TV `lg-55um7340pva`, or other projects in `D:\TV`.
- Switch to HDMI 1, or press OK on the Inputs row, Arena game tiles or Play.
- Stop processes you did not start.

**If an operation needs privileged access through an unsupported method, report it to the owner before doing anything.**

## 8. Repository conventions

| Path | What |
|---|---|
| `native/` | The native app: `src/` C++, `qml/`, `js/`, `helper/` (inactive), `stubs/` (CI stand-in Qt), `tools/` (`build.mjs`, `tv.mjs`, `fonts.py`), `appinfo.json`, `toolchain.json` |
| `app/`, `engine/`, `src/`, `styles/`, `webos/` | The web build (0.3.0) and its packaging |
| `themes/`, `schema/`, `examples/` | Theme packages and JSON schemas, shared by both builds |
| `tools/` | Theme validator, public-tree check, artwork tools (offline), TV memory tool, `ares.mjs` |
| `tests/` | Unit tests (`node --test`) and the browser test |
| `docs/`, `docs/native/`, `docs/handover/` | Documentation |

- Text files use LF (`.gitattributes`). Windows paths in docs use `%USERPROFILE%` or `%APPDATA%`, never a real user folder: the public-tree check rejects them.
- Run Python with `python -E -P`, except the artwork test file, which you run directly.

## 9. Protected resources (never commit, publish, print or share)

Git-ignored and local only:

| Path | Contents |
|---|---|
| `private/foyer-local/keys.env` | TMDB and SteamGridDB keys |
| `private/foyer-local/` | Artwork library and acquisition tools |
| `private/foyer-private-v2/`, `private/foyer-private/` | Content packs |
| `private/tv-evidence/` | Screenshots, logs |
| `private/dev-scripts/`, `private/archive/` | Development scripts, research archive |
| `private/handover/` | The owner's full messages and session records |
| `.cache/native-toolchain/tvlib/` | **LG's proprietary Qt libraries** |
| `*.ipk` | Packages, which can contain the private pack |

Also never publish:

- the TV's device ID, Wi-Fi name, DNS or IP;
- the Developer Mode passphrase or session token (never read the token);
- the SSH key in `%USERPROFILE%\.ssh`;
- restricted artwork;
- LingoPlay or Nova TV code.

The public v1 prototype artifact is public: never put copyrighted art in it.

## 10. Where the evidence is

[`docs/handover/14-EVIDENCE-INDEX.md`](docs/handover/14-EVIDENCE-INDEX.md) lists every public document and private evidence folder. Raw TV evidence is in `private/tv-evidence/`, by stage. The V0 logs are in `private/tv-evidence/v0/`.

## 11. What to do first

1. Verify the handover against the repository ([`15-HANDOVER-VERIFICATION.md`](docs/handover/15-HANDOVER-VERIFICATION.md)). Report any missing or contradictory information to the owner.
2. Read the TV's current state, read-only.
3. **T1:** build and install a development package from the current tree. Run the Stage 5 test path to confirm the Home record restores as `"home": null` ([`11-REMAINING-ROADMAP.md`](docs/handover/11-REMAINING-ROADMAP.md) §5). Record the result.
4. Ask the owner two questions: when they can be at the TV for T2 (the Store, standby/wake, power-on, power cut, PS5/HDR/Game Mode, LingoPlay and Nova TV with LG Home absent), and whether to keep the rootless configuration permanently (T3).
5. Meanwhile, work on cold start (T5) and the frame and memory budgets (T6).

## 12. Do not repeat these completed investigations

Their results are in [`05`](docs/handover/05-SYSTEM-INTEGRATION-FINDINGS.md) and `docs/native/`:

- Whether `setDefaultApp` works (refused).
- Whether the Home record works, survives restarts, and how to remove it (works; survives; `"home": null`).
- Whether `closeByAppId` unloads LG Home (no).
- Whether the system profile can be written without root (no write method).
- Whether `powerOnScreen` or `lastAppHandlerPolicy` can name Foyer (no; `lastInputApp` would go to HDMI 1).
- Whether `setPreloadPolicy` `permanent: true` works without root and survives restarts (yes).
- Who starts LG Home after a software restart (the preload manager, not bootd); whether it is in the boot snapshot (no); what starts it after that (SAM's idle app at an app exit).
- Whether Developer Mode apps can use reserved IDs or outrank system apps (no).
- Whether a separate helper binary can use the bus (no; only from Foyer's executable).
- Whether the remote's input devices are accessible (yes); the window key policies (work); the screensaver request (works).
- Remote restart and way back (`tvpower/power/reboot {"reason":"remoteKey"}`, 54–60 s).
- The root-method landscape for 33.31.75 (research only; ManifestBro reported working; 33.31.90 patched).
- Whether the Content Store accepts native apps (web apps only).
- Whether redirecting the shader store helps cold start (no).
