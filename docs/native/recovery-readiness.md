# Permanent launcher recovery readiness

14 Dec 2026 · **Hold protected changes.** The owner authorised investigation and preparation for temporary administrative access. The owner requested a verified recovery plan before irreversible work. No elevated session, protected change, restart or firmware change took place in this check.

## Verified on this TV

The webOS CLI reported LG 55NANO80T6A, firmware 33.31.75 and SDK 10.3.2. LG Home was running and native Foyer was absent in the process sample. No Stage 5 journal was present. The legacy trial record was off.

The local recovery archive covers native Foyer 0.5.1 at source revision `7b09cc5`. All 441 regular application payload files in the IPK matched their installed counterparts by SHA-256. The two saved state files matched the TV separately. The archive includes a source bundle, a package, the two state files, an installed hash inventory and a manifest. It excludes generated caches, other applications, account data, system configuration and DRM. Keep it private.

**Verified local rehearsal.** Extract the archive into an empty local directory. Compare every manifest entry with the extracted file's SHA-256. Parse the state format and trial flag. Clone the extracted Git bundle on `native/foundation`, compare its revision with the manifest and run `git fsck --full`. All passed. This rehearsal did not reinstall software on the TV or demonstrate recovery from a failed boot. A hash next to the archive checks corruption, not authenticity against malicious replacement.

## Recovery required before assigning roles

1. Obtain LG confirmation of an authorised provisioning and recovery route for this retail model and firmware. Require access independent of Foyer, LG Home, a live developer session and retained root. A repair route that requires navigating a failed launcher does not qualify.
2. Obtain a vendor-supported export of the original launcher assignments, preload policy, power-on selection and installed-package registration. Include layer precedence, absent overrides and service-managed metadata. A merged profile response alone cannot reconstruct the original layers. Keep protected material private. Do not extract credentials, device secrets or DRM keys.
3. Have the provider demonstrate restoration on an equivalent test unit or supported recovery environment with the replacement unavailable, developer access disabled and no elevated session left running. Require a successful cold start, working stock Home, app exit, Store login and licensed playback. Verify the process also works after an official update. A failed rehearsal blocks deployment.
4. Validate installation and update of Foyer under its own ID outside Developer Mode, including Luna identity, writable state, lifecycle, uninstall and recovery. Verify it still starts without administrative access. Only then consider reversible role trials under separate change approval.
5. Stop on a missing launcher, black screen, incorrect role, lost category, unexpected LG Home execution or failure of an essential TV function. Use the proven independent recovery route to restore stock roles and preload before removing the replacement. Verify original settings, boot, Store and inputs. Until step 3 succeeds, this is a proposed recovery sequence.

**Risks.** A missing idle target can strand the screen. A developer package may disappear. Unverified changes can affect updates, licensing and recovery. LG's [factory reset guidance](https://www.lg.com/us/support/help-library/how-to-reset-your-lg-tv-to-factory-settings--20155565123582) describes loss of settings, accounts and downloaded apps. It does not demonstrate restoration of these protected roles. An official firmware download alone is not a verified rollback.

## Service inquiry ready for owner review

For LG technical support or the [webOS partnership contact](https://webostv.developer.lge.com/contact). No inquiry has been sent.

> On a retail LG 55NANO80T6A running 33.31.75, is there an LG-authorised method to register a native Qt application under its own ID outside Developer Mode, with normal application lifecycle and service permissions? Can LG provision that application as compositor Home, last-app idle target and first app on remote power-on, with stock Home neither started nor preloaded? We require normal firmware updates, LG Content Store, account, licensing and DRM support. Can you provide a documented way to export and restore the original assignments if neither launcher starts and Developer Mode is unavailable? Please specify model eligibility, signing requirements, temporary service access and how to verify its revocation.
