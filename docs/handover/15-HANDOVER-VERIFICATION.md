# 15. Handover verification

Checks run on 14 Dec 2026 in the permanent workspace `D:\TV\Foyer`, before the handover commit was pushed. Each result is what the command printed. Nothing on the TV was changed for the handover; the only TV contact was a read-only app list.

## Independent follow-up · 14 Dec 2026

**Verified** clean handover checkout at `3c3075c`, Git integrity, relative documentation links and three green jobs on draft PR #1 (run 49341146966). T1 passed on the installed development build with additional recovery guards. See [measurements and limits](../native/system-replacement-feasibility.md#t1-follow-up-14-dec-2026). Earlier sections describe the historical baseline.

## 1. Workspace and Git

| Check | Result |
|---|---|
| Workspace | `D:\TV\Foyer`: an independent `git clone` of `https://github.com/MahmoudSamirEbeid/Foyer.git` (`origin`) |
| Branch | `native/foundation`, tracking `origin/native/foundation` |
| Commit before the handover documents | `6ba8225cafc9e4a63a1140820b8c4e0ae4cc88ba`, equal to `origin/native/foundation` after `git fetch` |
| Repository integrity | `git fsck`: no errors |
| Working tree before the handover | Clean. The handover adds `AGENTS.md` and `docs/handover/`, and corrects four files in `docs/native/` ([10](10-KNOWN-ISSUES.md) D2, D5) |
| Local Git settings | `core.autocrlf=false`, `core.symlinks=false`. `.git/info/exclude` adds `/private/`, `/.cache/`, `keys.env`, `*.ipk` on top of `.gitignore`. |
| Independence from Claude's temporary folders | No tracked or untracked public file references them (the public-tree check rejects local application-data paths). Toolchain, packs, evidence and scripts are inside `D:\TV\Foyer`. The dev scripts use relative paths. Two archived or cached files still name the old folder, both harmless: `private/archive/foyer-native/build.sh` (superseded) and a compiled `__pycache__` file in `private/foyer-local/tools/`. |

## 2. Tests and builds (run from `D:\TV\Foyer`)

| Command | Result |
|---|---|
| `npm test` | 93 tests, 93 pass, 0 fail |
| `npm run validate:themes` | PASS: arena, diwan, mirage, premiere, `examples/themes/courtyard` |
| `npm run build` | OK |
| `npm run test:e2e` | 69 tests, 69 pass, 0 fail (115 s, local Chrome) |
| `python tools/artwork/tests/test_artwork.py` | Ran 25 tests, OK. The documented `unittest discover` form fails on Python 3.14 (D1). |
| `node native/tools/build.mjs --libs stubs --lint` | OK: `bin/foyer` 861 KB, 20 QML files linted, helper filter tests "all passed" |
| `node native/tools/build.mjs --libs tv --lint --dev --pack private/foyer-private-v2 --ipk` | OK: `.cache\native\ipk\io.github.mahmoudsamirebeid.foyernative_0.5.1_arm.ipk`, 34.5 MB, 441 staged files with the private pack |
| Independence of the native build | Both native builds were rerun with an **empty** Zig cache inside the workspace (`ZIG_GLOBAL_CACHE_DIR`, removed afterwards) and fresh stand-in libraries: **0 references** to Claude's temporary folders in the build output. Zig's default shared cache (`%LOCALAPPDATA%\zig`) still holds objects first compiled when Zig lived in the old folder. Their debug strings name that folder, but nothing reads from it. |

Helper B also ran the same commands in a scratch copy of the repository, with the same results.

## 3. CI

| Check | Result |
|---|---|
| CI on `6ba8225` (run 49318712325, pull request #1) | **All three jobs passed**: "Secrets, private paths and licences" (19 s), "Tests, themes and build" (2 min 6 s), "Native app (ARM build, stand-in Qt libraries)" (2 min 2 s) |
| CI on the handover commit | Runs when the commit is pushed to pull request #1. Its result is in the handover report to the owner; check it with `gh pr checks 1`. |

## 4. Privacy and protected resources

| Check | Result |
|---|---|
| `node tools/check-public-tree.mjs` (tracked and untracked, not ignored) | 466 files, no problems found (after the handover files were written) |
| `node tools/check-public-tree.mjs --history` | 544 file versions, no problems found |
| Same check with `FOYER_KEYS_FILE=private/foyer-local/keys.env` (searches for the actual key values) | 2 key values searched, no problems found |
| Handover text scan | No e-mail addresses, IP addresses, TV device ID, Wi-Fi name, passphrase or token. Owner pronouns are neutral. |
| Ignored and never committed | `private/` (all of it), `.cache/` (the toolchain with LG's `tvlib/`, build output), `*.ipk`, `keys.env` (confirmed with `git status --ignored`) |

## 5. Local dependencies

| Dependency | Where | Present |
|---|---|---|
| Node 24.15.0, npm 11.12.1, Python 3.14.4, Git 2.53.0, gh 2.105.0 | System | Yes |
| `npm ci` packages | `node_modules/` | Yes |
| Native toolchain (Zig 0.17.1, Qt 5.12.12 host tools and headers, GLES headers, LG's Qt libraries) | `.cache/native-toolchain/` (929 MB) | Yes |
| Converted fonts | `.cache/native/fonts/` (made by `native/tools/fonts.py`) | Yes |
| Private content pack v2 (current) and v1 | `private/foyer-private-v2/` (35 MB), `private/foyer-private/` (33 MB) | Yes |
| Artwork library, tools, keys | `private/foyer-local/` (798 MB) | Yes (the keys file was not opened or printed) |
| TV evidence, dev scripts, archive, handover records | `private/tv-evidence/` (19 MB), `private/dev-scripts/`, `private/archive/` (131 MB), `private/handover/` | Yes |
| webOS CLI 3.2.6 | `%APPDATA%\npm` | Yes |
| Device entry `lg-nano80-phase1` (and the other TV, `lg-55um7340pva`, not to be used) | `%APPDATA%\.webos\tv\novacom-devices.json` | Yes |
| SSH key for the TV | `%USERPROFILE%\.ssh\lg-nano80-phase1_webos` | Yes |

## 6. Documentation

| Check | Result |
|---|---|
| Required files `00`–`15` in `docs/handover/`, plus `16-VISUAL-DESIGN-AND-THEMES.md` | Present |
| Root `AGENTS.md` | Present |
| Relative links and repository paths in `AGENTS.md` and `docs/handover/` | All 338 relative links resolve. Of 527 repository paths named in backticks, 13 do not exist, all deliberately: build outputs created by a build (`.cache/native/preview/shots`, the web IPK, `.cache/artwork-raw`), a tool's default path (`private/catalogue.json`), shorthand (`native/helper/filter.c/.h`, `private/...`), and `native/tools/pull-tv-libs.sh`, which is named as a script that does not exist. |
| Contradictions found between older docs and the code or raw evidence | Corrected where clear (D2, D5 and the observer figures in D10); the rest are listed in [10](10-KNOWN-ISSUES.md) as D6–D22 |

## 7. What could not be transferred or verified

- **The TV's live state.** The system settings were last read at the end of Stage V0 (14 Dec, 17:06). The owner may have used the TV since. Re-read before acting.
- **Developer Mode time left.** Shown only in LG's Developer Mode app.
- **`data/home-setting.json` on the TV.** Whether a stale saved record exists is unknown (K13).
- **The `"home": null` fix on the TV.** Not run (T1).
- **Raw evidence for some documented figures.** It was lost when `run.log` on the TV was overwritten (D12). Those figures are marked "doc only" in [06](06-EXPERIMENT-REGISTER.md) and [07](07-PERFORMANCE-BASELINE.md).
- **Native Arabic on the TV.** No raw evidence (D16).
- **Claude's conversation transcripts.** They stay in Claude's own profile folder and are not copied: they contain tool output with private values. What matters from them is in `private/handover/` (the owner's messages, sanitised, and the session summaries) and in these documents.
- **Owner decisions still open:**
  - V1 (root);
  - keeping the rootless configuration permanently;
  - the attended trial and its lease;
  - firmware updates;
  - removing the old proofs of concept;
  - merging PR #1.

## 8. The previous workspace

Claude's temporary session folders still hold the original worktree and the main clone. They are no longer needed and were left untouched, as the owner asked. They are deleted with that Claude session. Delete them only after the owner has confirmed that `D:\TV\Foyer` works in Codex.
