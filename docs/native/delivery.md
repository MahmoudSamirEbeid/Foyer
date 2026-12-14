# Native launcher delivery decisions

14 Dec 2026 · Review of the [V0 evidence](system-replacement-feasibility.md) and the [handover](../handover/11-REMAINING-ROADMAP.md). The owner authorised temporary access investigation and preparation. [Recovery readiness](recovery-readiness.md) records the verified backup and outstanding requirements.

## P0 · Permanent replacement

The owner prioritised system replacement above theme changes and performance tuning. Preserve the current four themes and all validated fixes. The target is one native launcher managed directly by webOS, no LG Home execution, no runtime helper or scheduler, and no dependency on Developer Mode or ongoing administrative access.

### Shortest candidate path

1. **V1 and V4 together.** Establish a supported way to provision this native ID with the installed application's bus identity, lifecycle registration, writable data and upgrade rights outside Developer Mode. In parallel, obtain read-only confirmation of the target firmware's profile layering, first-app selection, and independent rollback facilities. Installation and profile authority are distinct. A file copy alone proves neither.
2. **V2.** After durable provisioning and independent recovery are proven, test one reversible role assignment for both compositor Home and SAM idle. Preserve the entire category map. Test whether the null Home record already routes to the profile through SAM. Only add a separate record if necessary. Verify exit, relaunch, recents, Home, missing-target recovery and unrelated categories.
3. **V3.** Use the measured preload policy. First test whether remote power-on follows the new profile without a separate boot change. This is untested. If it still names LG Home, require a supported first-app assignment. An OSE boot override is a candidate only if the TV actually reads it. Test wake, power loss and updates separately. Confirm LG Home never runs during any transition, including launch failures.
4. **V5.** Require all acceptance cases below, including the Store, then verify rollback without Foyer running before retaining any changes. Preserve firmware updates. Recovery that relies on vulnerable firmware does not qualify.

**Access boundary.** No supported provisioner or privileged session is available in this workspace. LG documents a [partnership inquiry channel](https://webostv.developer.lge.com/contact). Its existence does not establish that LG will grant launcher rights. Request the minimum facilities below. Do not send an inquiry without owner approval.

| Facility | Minimum operation | Failure to exclude |
|---|---|---|
| Native installation | LG-authorised installer handling identity, signing, app registration and service roles outside developer storage | Package disappears, cannot use Luna, or cannot update |
| Inspection | Read effective and source profiles, boot selection and existing overrides through an authorised service session or vendor export | Wrong precedence, unsupported boot format, unavailable recovery |
| Role assignment | Scoped ability to change and restore Home and idle, and first app only if needed | Black screen, lost categories, disabled input or Store |
| Recovery | Restore the original layers and package independently of Foyer and Developer Mode, even after an update | A failed launcher prevents repair |

Temporary administrative rights are a means to obtain those facilities, not proof they work. The documented protected-file route remains untested. It requires separate owner approval for privileged inspection, protected writes, restarts and recovery drills. No exploit, service disablement, security downgrade, boot hook or firmware change is part of the selected path.

### Implementation and verification

Use `node native/tools/tv.mjs lg-nano80-phase1 roles` when the TV is free. This brings development Foyer forward and reads the two effective roles. It returns a summary only. `launcher-profile.mjs` models the expected post-change response in memory. It preserves all other fields and compares candidate replies against the original baseline. It does not produce a boot file, install an override or substitute for a backup. The command's two-role result cannot prove boot, Store, preload or installation status.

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

## Deferred performance track

Measure five Home-key cold launches separately from CLI launches. Report process start, first swap, backdrop promotion (fade starts), and actual visual completion separately. Shell already loads one theme. Preserve the 450 ms navigation debounce while testing earlier initial decode. Measure Premiere first visits, 60 seconds of movement, theme-switch peak RSS, swap and idle ticks. Report gaps over 250 ms separately because FrameStats excludes them from slow frames. Its 33.4 ms counter alone cannot certify a 33 ms ceiling.
