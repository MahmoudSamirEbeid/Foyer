# 13. Safety, compatibility and recovery

How to work on the owner's TV without harming it, and how to get back from each failure. Every recovery path is marked **Tested** (on this TV), **Untested** or **Source**. No path here is guaranteed beyond what was tested. The authoritative detail is in `docs/native/system-replacement-feasibility.md` ("Recovery, as measured so far", "Recovery without a watcher", "Security") and `docs/native/home-replacement.md` (Stage 3 safeguards, Stage 6 recovery).

## 1. Rules before touching the TV

1. Use only the CLI device `lg-nano80-phase1`. Never `lg-55um7340pva`: that is another TV.
2. First read what is in front (`getForegroundAppInfo` through Foyer, or the process list). If the owner is playing on the PS5 or watching, do nothing beyond reads.
3. **Never switch to HDMI 1.** Never press OK on the Inputs row, Arena's game tiles or Play in scripted tests: they open HDMI 1, and CEC could wake the PS5.
4. **Never close the app in front with nothing above it** unless that is the test: SAM then launches LG Home (the idle app).
5. Stop only processes you started.
6. Never launch, close, update or remove LingoPlay, Nova TV or any app other than Foyer's own.
7. Every write to a system setting is journalled first, then written, read back and restored. The Home record is restored with `"home": null`, never by omitting the key (K1).
8. Before a software restart, make the last input something other than HDMI 1: a software restart opens the last input. It is now Live TV. A restart also needs the owner's OK.
9. Keep the authorisation boundaries in [11](11-REMAINING-ROADMAP.md) §2.

## 2. Recovery paths

| Failure | What the owner sees | Recovery | Status |
|---|---|---|---|
| TV stops answering the developer tools during remote work | — | A restart from Foyer: `tvpower/power/reboot {"reason":"remoteKey"}`. The TV answered again 54–60 s later. | **Tested 3 of 3** (V0). A TV that does not come back needs someone at the TV. |
| Home record names Foyer and Foyer is missing (removed, failed install, Developer Mode expired) | Home does nothing. App exits still show LG Home. | Reinstall Foyer, then `tv.mjs home off` or launch with `{"restore5":true}`; or `tv.mjs remove`, which restores before removing | Dead Home key **Tested** (Stage 6). Reinstall **Tested** many times. The `"home": null` restore from Foyer's code **Untested** (T1). Expiry itself **Untested**. |
| The owner wants LG Home on the Home key now | — | `tv.mjs home off`; or `restore5`; or three quick Home presses inside Foyer (LG Home for that moment) | Three presses **Tested** (Stage 1). Off path tested, but with the K1 defect in 0.5.1 |
| LG Home preload off and must be restored | LG Home absent until the first app exit | `setPreloadPolicy {"application":{"id":"com.webos.app.home","isEnabled":true},"permanent":true}` from Foyer, through a dev `luna:` step, as `private/dev-scripts/v0/restore.txt` did. **Not** the Stage 5 `preload` test path: it never sends `permanent`, so its restore would not undo a permanent change across a restart (`LauncherTest.cpp`). | **Tested** (V0, survived a restart) |
| Foyer crashes at start | Home over another app gives nothing, or a brief black screen, then the previous state | Trial mode's crash guard (three starts without a first frame → off), only when trial mode is on; otherwise reinstall or `restore5` | Crash guard **Untested** on the TV |
| Corrupted Foyer data | — | LG's services hold the record and the policy, not Foyer's files. `restore5` with no journal writes `"home": null`. | **Tested** (Stage 5), before the fix |
| Black screen after an app exit | — | Not possible with today's configuration: SAM opens LG Home | **Tested** once (V0). With a root profile override naming a missing Foyer, a black screen is expected (**Source**). |
| Home key fails | — | The Settings, Input and Apps keys go through the compositor's key filter and do not depend on the record | Read-only reading of the key filter; not pressed |
| Remote does not respond | — | LG ThinQ phone app (a different input device); the TV's own power button; unplug for 30 s | Only relevant to the cancelled relay helper; **Untested** |
| Power cut | — | Settings stored by LG's services are expected to persist | **Untested** (T2) |
| Firmware update | — | Unknown whether the preload policy and the record are kept | **Untested** |
| Developer Mode session expires | Foyer and the web build are removed | Re-enable Developer Mode in LG's app; reinstall from the computer; clear the record | **Untested** |
| Factory reset | — | Deletes installed apps, sign-ins and settings (LG). Its effect on `/var` overrides is undocumented. | **Not accepted as recovery** (owner's rule) |

## 3. Compatibility

- Everything was measured on firmware 33.31.75 (webOS 10.3.2) only.
- Automatic network updates are happening on this TV (update history). An update can:
  - rename or re-permission services;
  - change what a Developer Mode app may call;
  - restore LG defaults;
  - remove root options (33.31.90 is reported to close ManifestBro).
- After any firmware update, re-run the read-only probes (Stage 0 `probe` dev step) and the V0 readings before trusting [05](05-SYSTEM-INTEGRATION-FINDINGS.md).
- The remote's devices, the Home key code (773) and window property names may change with firmware. The (cancelled) helper checked them at start; the app itself does not depend on them.

## 4. Developer Mode limitations

- Developer Mode apps live in `/media/developer/apps`. They run jailed as an unprivileged user, cannot use reserved IDs, and are always outranked by a built-in app with the same ID.
- **Expiry:** sessions must be extended in LG's Developer Mode app. On expiry, Developer Mode apps are removed, Foyer and the web fallback included. Time left is unknown remotely; ask the owner to check it before any long trial.
- SAM scans the Developer Mode folder only while Developer Mode is enabled (**Source**).
- The developer shell cannot call the bus. Recovery that writes settings must go through Foyer's executable, so a broken Foyer build must be replaced first.

## 5. Security

- Any Developer Mode app on this TV can read and write the Magic Remote's input devices (**Tested**, Stage 0). Foyer does not open them, except the development-only `presslater` step and the never-activated relay.
- The native app makes no network requests: there is no network code in `native/src`, `native/qml` or `native/js`, checked at handover. Artwork is fetched on the computer by the private tools (`tools/artwork`) and shipped in the private content pack, never fetched on the TV.
- Rooting (not approved) would run third-party exploit code as root. Keeping root (Homebrew Channel) adds SSH with a known default password until a key is installed, and telnet without authentication. The A1 plan keeps no root after configuration (**Source**/**Community**).
- Turning firmware updates off means missing LG's security fixes. That is the owner's decision only.
- Never commit or publish:
  - `keys.env` or any key or token;
  - the TV's device ID, Wi-Fi name, DNS or IP;
  - the Developer Mode passphrase or session token;
  - LG's libraries (`tvlib/`);
  - private artwork, content packs or private screenshots;
  - LingoPlay or Nova TV code.

## 6. Known risks to the owner's TV today

- **Low:** the TV runs entirely on its own settings. No Foyer setting is active, no helper runs, no scheduled entry exists.
- **The installed Foyer 0.5.1 has the K1 restore bug.** Do not use its `home on`/`off`. Install a fixed build first (T1).
- **The last input is Live TV.** The owner switches back to HDMI 1 themselves.
