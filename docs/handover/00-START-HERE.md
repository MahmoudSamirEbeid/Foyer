# 00. Start here: Foyer technical handover

**Foyer** is a launcher for the owner's LG webOS TV. It began as a web app (0.3.0, still installed as the fallback) and is now a compiled native app: C++ and Qt Quick/QML on the TV's own Qt 5.12, with direct Luna Service Bus calls and no Chromium. It runs four visual themes: **Premiere**, **Arena**, **Mirage** and **Diwan**.

The owner's goal is for Foyer to **genuinely replace LG Home as the TV's only system launcher**, through webOS's own mechanisms, with no helper, watcher, scheduler, boot hook, permanent root or Developer Mode dependency ([02](02-OWNER-REQUIREMENTS.md)). That goal is **not yet reached**:

- Without root, Foyer can own the Home key and stop LG Home's preload (both proven, survive restarts, currently switched off).
- LG Home still starts as the idle app at the first app exit and at a remote power-on.
- Changing that needs root, which is **not approved**.

This handover was written on 14 Dec 2026 from the repository, the TV's recorded evidence and the owner's messages. It is the complete record; the previous engineer is not available for questions.

## Reading order

| # | Document | Read it for |
|---|---|---|
| 1 | [02-OWNER-REQUIREMENTS](02-OWNER-REQUIREMENTS.md) | What the owner wants, what must be preserved, and the rules |
| 2 | [03-CURRENT-STATE](03-CURRENT-STATE.md) | Repository vs TV, right now |
| 3 | [11-REMAINING-ROADMAP](11-REMAINING-ROADMAP.md) | Authorisation boundaries, the TODO list, **the exact next action** |
| 4 | [13-SAFETY-AND-RECOVERY](13-SAFETY-AND-RECOVERY.md) | How not to harm the TV; recovery paths |
| 5 | [05-SYSTEM-INTEGRATION-FINDINGS](05-SYSTEM-INTEGRATION-FINDINGS.md) | What webOS allows; every service result. **Do not re-investigate.** |
| 6 | [10-KNOWN-ISSUES](10-KNOWN-ISSUES.md) | Defects and gaps, with IDs |
| 7 | [04-NATIVE-ARCHITECTURE](04-NATIVE-ARCHITECTURE.md) | How the code works |
| 8 | [08-BUILD-AND-DEPLOYMENT](08-BUILD-AND-DEPLOYMENT.md) | Every command: build, test, package, install, diagnose |
| 9 | [09-TV-ENVIRONMENT](09-TV-ENVIRONMENT.md) | TV hardware and firmware, Windows tools, the toolchain |
| 10 | [01-PROJECT-HISTORY](01-PROJECT-HISTORY.md) | How it got here, and what failed |
| 11 | [12-DECISION-REGISTER](12-DECISION-REGISTER.md) | Every decision, with its status |
| 12 | [06-EXPERIMENT-REGISTER](06-EXPERIMENT-REGISTER.md) | Every experiment and its result |
| 13 | [07-PERFORMANCE-BASELINE](07-PERFORMANCE-BASELINE.md) | Every measurement and budget |
| 14 | [16-VISUAL-DESIGN-AND-THEMES](16-VISUAL-DESIGN-AND-THEMES.md) | The four themes and the visual direction to keep |
| 15 | [14-EVIDENCE-INDEX](14-EVIDENCE-INDEX.md) | Where every piece of evidence lives (public and private) |
| 16 | [15-HANDOVER-VERIFICATION](15-HANDOVER-VERIFICATION.md) | What was checked at handover, and what could not be |

The repository root [`AGENTS.md`](../../AGENTS.md) is the short operating guide for an AI engineer.

## Authoritative documents that already existed

The handover links to these and does not replace them. When a handover page and one of these disagree, the native documents win for measured TV facts. Report the contradiction.

| Document | Authoritative for |
|---|---|
| `docs/native/system-replacement-feasibility.md` | Root feasibility, the V0 results, the V1–V5 plan |
| `docs/native/launcher-architecture.md` | The six parts of the launcher role |
| `docs/native/home-replacement.md` | Stages 0–6 |
| `docs/native/validation.md` | Native performance and lifecycle checks |
| `docs/native/architecture.md` | The native architecture study (proof of concept) |
| `docs/architecture.md`, `docs/theme-engine.md`, `docs/feature-matrix.md`, `docs/vision.md` | The web build, the theme engine, features, vision |
| `docs/development.md`, `docs/install.md`, `docs/artwork.md`, `docs/licensing.md` | Development, installing, artwork, licences |
| `CHANGELOG.md` | Releases |

## One-paragraph status

- **Repository:** `D:\TV\Foyer`, branch `native/foundation`. Before the handover documents, HEAD was `6ba8225`; PR #1 is an open draft; CI is green.
- **TV:** native Foyer 0.5.1 is installed, but built *before* the `"home": null` restore fix. The web build 0.3.0 and five old proofs of concept are also installed. The TV runs on its own settings: LG Home preloaded, Home key to LG Home, no Foyer process, no scheduled entry. The last input is Live TV.
- **First job:** validate the restore fix on the TV (T1).
- **Then:**
  - the owner's at-home checks (T2);
  - the owner's decision on keeping the rootless configuration permanently (T3);
  - any root step, only with a fresh approval (T4);
  - in parallel, cold-start work (T5).

## Private material (local only)

`D:\TV\Foyer\private\` and `D:\TV\Foyer\.cache\` are Git-ignored. They hold:

- the owner's keys;
- the artwork library and content packs;
- TV evidence and screenshots;
- development scripts;
- archived research;
- the owner's full messages;
- LG's Qt libraries.

They are listed in [14](14-EVIDENCE-INDEX.md). **Nothing from them may be committed or published.**
