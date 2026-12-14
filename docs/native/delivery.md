# Native launcher delivery decisions

14 Dec 2026 · Review of the [V0 evidence](system-replacement-feasibility.md) and the [handover](../handover/11-REMAINING-ROADMAP.md). No new system privileges assumed.

## What counts as delivery

Keep one Qt Quick process, SAM lifecycle, direct Luna requests, saved view and all four Homes. Keep the web fallback installed. Test the following independently.

| Gate | Existing evidence | Required next proof |
|---|---|---|
| Home key and preload | Verified separately across software restarts. LG Home still started on last-app exit. | Keep both at stock outside an approved test. Check the complete restored settings object and absence of scheduled entries. |
| Store and essentials | Verified only at process level for Store launch. | With the owner present, check LG Home absence before **and after each case**. Stop attributing results to absence the moment it starts. Re-establish the baseline only with approval. |
| Durable install and recovery | Developer installation only. A missing Home target broke the key. | Require a platform-supported native install outside Developer Mode and a rollback independent of Foyer, developer access and firmware vulnerabilities. Verify upgrade, missing app and failed start recovery before assigning system roles. |
| System launcher roles | Source evidence for profile and boot configuration. No supported assignment demonstrated. | Require LG-supported provisioning or an equivalent documented interface for idle, compositor and boot. Confirm actual remote cold power-on separately from restart and wake. |
| Resources | Verified read-only system image. Shared services and GPU attribution remain unresolved. | Prove LG Home stays absent across transitions. Measure process, memory, swap and CPU separately. Keep unknown GPU costs explicit. Reclaiming installed system-image bytes is outside the available mechanisms. |

The V1–V5 file overrides remain hypotheses. Keeping Developer Mode enabled fails the installation gate. A rollback that requires an exploitable firmware version fails recovery. Do not advance to persistent role assignment on either basis.

## Attended verification

1. Record firmware, starting input, foreground app, Home record, preload and process baseline. Require separate approval for temporary preload changes and software restarts. Keep the Home key at LG's default for the absence test and avoid pressing it.
2. Have the owner exercise Store discovery and region, account, free installation, update, removal, licensed playback and DRM. Record unavailable cases as pending. Keep personal account data out of evidence.
3. Check settings, sound, picture, Magic Remote, Live TV, screen protection and the owner's apps. The owner operates other apps and PS5, including HDR, CEC and Game Optimizer. No remote actions during gaming without express permission.
4. Distinguish Quick Start+ short and long wake, remote power-on and power loss. The owner controls physical power. Confirm a safe input before any approved restart. Restore preload and verify the original settings even after a failed case.

## Performance track

Measure five Home-key cold launches separately from CLI launches. Report process start, first swap, backdrop promotion (fade starts), and actual visual completion separately. Shell already loads one theme. Preserve the 450 ms navigation debounce while testing earlier initial decode. Measure Premiere first visits, 60 seconds of movement, theme-switch peak RSS, swap and idle ticks. Report gaps over 250 ms separately because FrameStats excludes them from slow frames. Its 33.4 ms counter alone cannot certify a 33 ms ceiling.
