# Feasibility and compatibility on LG webOS

Foyer is a research prototype. This page sets out what a launcher can do on LG webOS without root, what other projects have shown and what is unknown. Facts are as of December 2026.

> **Update, 13 December 2026:** Foyer now installs and runs on the reference TV as a Developer Mode app (see [install.md](install.md)).
> What was measured there, including which system calls a Developer Mode app may use, is in [feature-matrix.md](feature-matrix.md#platform).
> Measured facts override the expectations below where they differ: the installed-app list (`listLaunchPoints`) and the
> foreground-app query are **refused** to developer apps on firmware 33.31.75, while launching by ID, checking whether an app
> is installed (`getAppLoadStatus`) and reading the input list work. The Home-button helper has not been tried.

Labels: **[LG]** LG documentation, product or support pages, or LG staff on LG's developer forum. **[community]** another open-source project's code, issues or user reports. **[press]** technology press. **[inference]** Foyer's own reasoning, not evidence.

Below the update note, "Works" means documented by LG or shown by another project on other TVs; results measured on the reference TV are in the feature matrix.

## 1. Summary

**Feasible without root? Yes, within limits.** Foyer can run as a Developer Mode app: an HTML/CSS/JS launcher, optionally with a small Node service. On the reference TV's firmware line (33.31.x), launchers built this way already launch apps, list installed apps and fill an input list. A Developer Mode helper has routed the Home button to a custom launcher on the same TV series and firmware, but only until standby [community]. An open-source console launcher switches HDMI inputs (firmware not stated).

**Untested on the reference TV: everything.** That includes installation, memory and frame times, the PS5 input and console wake, the Home helper after standby and after a cold boot, and Game Mode with Foyer installed.

**The three biggest risks**

1. **Developer Mode is temporary by design.** A session lasts about 1000 hours (a community figure; LG publishes none). Ten reboots without a network also end it. When it ends, the TV uninstalls Foyer. LG staff say it is for testing, not permanent use.
2. **Taking over the Home button relies on undocumented access.** The only rootless method grabs the remote's Linux input device from inside the Developer Mode sandbox. LG has never said this is intended, and any update could close it. On the closest model tested (a 75NANO80TSA on 33.31.75), the helper stopped after standby, and its fix was never retested.
3. **A one-way platform change is coming.** LG has published webOS 26 firmware (43.xx) for a 2024 NanoCell in at least one region. It moves the engine to Chromium 132 and Node 20, it cannot be undone, and nothing has been tested on a 2024 NanoCell running it.

## 2. The reference TV and its platform

| | |
|---|---|
| Model | LG 55NANO80T6A, a **2024** NanoCell. LG labels it "webOS24 (2024)" ([LG product page](https://www.lg.com/eg_en/tvs/lg-55nano80t6a)) [LG]; "T" marks 2024 (2025 NANO80 sets end in "A"), so reports calling it a 2025 model are wrong. |
| Firmware | 33.31.75, the **webOS 25** build line (SDK 10.3.2), reached through LG's Re:New upgrade |
| Engine and services | Chromium 120 (`Chrome/120.0.6099.270`) ([LG](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine)). Node.js 16.20.2, no native add-ons ([LG](https://webostv.developer.lge.com/develop/guides/js-service-basics)) [LG] |
| Processor | "α5 AI Processor 4K Gen7". SoC, CPU, GPU and RAM unpublished; no teardown found |
| Display | 4K, 60 Hz. Web apps draw on a **1920×1080** plane; video uses a separate 3840×2160 plane ([LG](https://webostv.developer.lge.com/develop/specifications/app-resolution)) [LG] |
| Gaming | HGIG, Game Optimizer with Game Dashboard, ALLM, eARC on HDMI 2, three HDMI inputs, SIMPLINK (HDMI-CEC). VRR is not listed [LG] |
| Use | Magic Remote MR24, viewed from 2–3 m, with a PS5 on HDMI |

**Firmware mapping.** LG publishes no firmware-to-webOS table. Press and community agree: 23.xx is webOS 24, 33.xx webOS 25, 43.xx webOS 26 ([press](https://www.flatpanelshd.com/news.php?subaction=showfull&id=1759390277)). At least ten models on 33.31.75 report SDK 10.3.2, among them a 75NANO80TSA from the same series ([reports](https://github.com/Razdva122/clean-your-tv-lg-webos/blob/main/docs/compatibility-reports.json), [Glasshouse](https://rorygallagher2024.github.io/glasshouse/tested-tvs/)) [community].

**Memory.** LG staff: "We recommend less than 250MB" ([LG forum](https://forum.webostv.developer.lge.com/t/this-app-will-now-restart-to-free-up-memory/5605)) [LG]. Foyer treats this as **guidance, not a cap**. Background apps "can be terminated" when memory runs short; no API prevents it ([LG forum](https://forum.webostv.developer.lge.com/t/hosted-web-application-is-getting-killed-in-background/3958)) [LG].

### webOS 26

- **It has reached 2024 NanoCells.** LG Philippines published 43.22.77 for the 65NANO81TSA on 26 Nov 2026 ([LG PH](https://lg.com/ph/support/product/lg-65NANO81TSA.APH)) [LG]. The page has no notes, so "webOS 26" is read from the number [inference]. LG Norway's sibling page still ended at 33.31.75 on 13 Dec 2026 ([LG NO](https://www.lg.com/no/support/product/lg-55NANO81T6A.AEU)). Whether the reference TV's region gets it is unknown.
- **New runtimes.** Chromium 132 and Node 20.12.2. ACG permission declarations become testable, and mandatory for store apps from webOS 27 ([LG](https://webostv.developer.lge.com/develop/guides/acg-guide)) [LG].
- **No way back.** "Once installed, you cannot downgrade to webOS 25 again" ([FlatpanelsHD](https://www.flatpanelshd.com/news.php?subaction=showfull&id=1787298592), [Pocket-lint](https://www.pocket-lint.com/lg-tvs-webos-26-update-rollout/)) [press]. After an earlier major upgrade, Developer Mode apps crashed until the owner logged in to Developer Mode again ([LG forum](https://forum.webostv.developer.lge.com/t/webos-24-upgrade-causes-native-app-to-crash/10880)) [LG].

**Foyer supports both.** The bundle targets Chromium 120 with feature detection, never user-agent sniffing. The service is written for Node 16 without native add-ons, so it should also run on Node 20 [inference]. `requiredACG` is declared ahead of time. Foyer does not ask the owner to turn off Auto Update: staying on webOS 25 gives up security fixes, and that choice is the owner's. After **any** firmware update, the section 8 probes are rerun and the Home helper is retested before anyone relies on it.

## 3. Capabilities on the reference TV, without root

Statuses: **Works (documented)**, **Works in community launchers (untested here)**, **Needs extra setup**, **Not possible without root**. "Extra setup" usually means a JS service or native helper plus a one-time on-screen prompt to pair with SSAP, LG's remote-control websocket ("LG Connect Apps"). Pairing grants broad rights, so Foyer will request only the permissions it uses [inference]. Newer firmware closes a web page's own SSAP connection (code 1008), so the service must open it ([Hearth](https://github.com/rudra-avatar/Hearth)) [community].

| Capability | Status | Route and evidence |
|---|---|---|
| Launch apps (with parameters) | Works (documented) | Public `applicationManager/launch` ([LG ACG guide](https://webostv.developer.lge.com/develop/guides/acg-guide)) [LG] |
| List installed apps and icons | Needs extra setup (works in community launchers) | Direct `listApps` is refused; Hearth and Clean Your TV use SSAP ([Hearth](https://github.com/rudra-avatar/Hearth)) [community] |
| Switch HDMI inputs | Works in community launchers (untested here) | Launch `com.webos.app.hdmiN` (IDs undocumented by LG) ([webOS Console Home](https://github.com/testtrader1993/webos-console-home)), or SSAP `tv/switchInput` ([aiowebostv](https://github.com/home-assistant-libs/aiowebostv/blob/HEAD/aiowebostv/endpoints.py)) [community] |
| Know Foyer is hidden | Works (documented) | `visibilitychange` ([LG lifecycle](https://webostv.developer.lge.com/develop/guides/app-lifecycle-management)) [LG] |
| Know which app or input is in front | Needs extra setup | Refused over direct Luna; works over SSAP ([Home Helper](https://github.com/TheoGal/lg-homehelper)) [community] |
| Read the input list | Needs extra setup | SSAP. One 33.31.75 TV showed unplugged inputs as connected ([report](https://github.com/Razdva122/clean-your-tv-lg-webos/blob/main/docs/compatibility-reports.json)) [community] |
| Replace the Home button | Needs extra setup (community helper, untested here) | Only with a Developer Mode native helper (section 4.3) |
| Start at power-on | Needs extra setup, partial | Power On Screen offers only "Home screen" or last input ([LG help](https://www.lg.com/us/support/help-library/how-to-set-the-startup-screen-on-your-lg-tv--20155412183664)) [LG]. A helper opens its target seconds after a Quick Start+ wake, 30–45 s after a full boot [community] |
| Volume and mute | Works (documented) for steps and mute; an exact level needs extra setup | Public audio API [LG]; SSAP for an exact level [community] |
| Picture and sound settings | Reading needs extra setup; **Foyer never writes them** | SSAP can write per-input Game/ALLM presets ([bscpylgtv](https://github.com/chros73/bscpylgtv)) [community]; Foyer only opens LG's menu |
| HDMI-CEC | Not possible without root (maybe not even with it) | No public API; LG staff steered a developer away from the OSE CEC service ([LG forum](https://forum.webostv.developer.lge.com/t/ls2-api-com-service-cec-hdmi-cec-control/26491)) [LG]. CEC acts only via SIMPLINK when an input opens |
| Notifications (toasts) | Needs extra setup | SSAP `createToast` [community]; direct call unverified |
| Network fetches, sources with CORS headers | Works (documented) | The web view follows CORS ([LG FAQ](https://webostv.developer.lge.com/faq/how-to-solve-the-problem-if-cors-occurs)) [LG] |
| Network fetches, sources without CORS headers | Needs extra setup (JS service) | Packaged apps "do not have a CORS origin" ([LG forum](https://forum.webostv.developer.lge.com/t/how-are-we-supposted-to-handle-cors-with-a-non-hosted-app/28241)) [LG]. A Node service is not bound by CORS [community] |
| Local storage | Works (documented), with limits | localStorage reportedly 16 MB, per an LG sample (unverified) ([sample](https://github.com/webOS-TV-app-samples/WebStorage)); IndexedDB quota undocumented; cookies only in hosted apps [LG]. Wiped with the app |
| JS service | Works (documented) | Node 16.20.2; exits after 5 s idle unless kept active ([LG FAQ](https://webostv.developer.lge.com/develop/guides/js-service-faq)) [LG]. Foyer's is not written yet |
| Listen on the LAN (phone transfer) | Works in community launchers (untested here) | Clean Your TV opens a PIN-protected receiver for 10 minutes, rootless ([docs](https://github.com/Razdva122/clean-your-tv-lg-webos/blob/676869aa4cf75be33fc8aa72e458812fa1f7d2c7/docs/development/TV-THEMES.md#L148-L150)) [community] |
| Developer Mode persistence | Needs extra setup (renewal); permanent only with root | Section 4.1; [webosbrew: rooting](https://webosbrew.org/rooting) [community] |
| Replace the screensaver; remap keys | Not possible without root | [webosbrew: rooting](https://webosbrew.org/rooting) [community] |

## 4. Paths onto a TV

### 4.1 Developer Mode and a sideloaded IPK

LG's Developer Mode app, signed in with an LG developer account, lets a computer install IPK packages for testing ([LG: Developer Mode](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app)) [LG]. The computer (ares-cli or webOS Dev Manager) is needed only to install or update. One developer account can be active on one TV at a time ([webosbrew](https://www.webosbrew.org/devmode/)) [community].

- **Session.** LG says only that it "enables for a limited time" [LG]. Community reports confirm **1000 hours (about 41 days)** on webOS 25 ([report](https://github.com/piermark/omarchytv/issues/131)) [community]. EXTEND needs a network, and "If the session time runs out, you cannot extend the session time" [LG].
- **Ten-reboot rule.** Developer Mode is disabled "After the TV reboot ten times while the TV is not connected to a network" [LG], so keep the TV online. An unreviewed add-on claims 11 power-offs regardless of network instead ([PR #314](https://github.com/webosbrew/apps-repo/pull/314)); this contradicts LG and is unconfirmed. Quick Start+ standby probably does not count [inference].
- **Expiry.** Developer Mode apps "are uninstalled" [LG], with Foyer's settings. Foyer will show the time left, offer an exportable configuration and never assume it will survive.
- **LG's position.** LG staff: "you cannot use it for permanent use of your app"; apps install "only from the LG Content Store" ([LG forum](https://forum.webostv.developer.lge.com/t/install-my-app-forever-without-using-store-no-development-mode-just-on-my-tv/1104)) [LG]. No contract term was found, but LG can change Developer Mode at any time.
- **Security.** SSH is open (key plus passphrase), and on some 33.31.75 TVs the web inspector is reportedly reachable from the LAN ([Glasshouse](https://rorygallagher2024.github.io/glasshouse/tested-tvs/)) [community]. Use a trusted network; Foyer ships without debug flags.

Renewal without an always-on computer:

| Option | Assessment |
|---|---|
| EXTEND on the TV, prompted by Foyer's countdown | **Foyer's plan.** No third party, no reboot |
| `ares-launch com.palmdts.devmode -p '{"extend":true}'` now and then from any LAN computer | Reported to work with the TV asleep ([issue #256](https://github.com/webosbrew/dev-manager-desktop/issues/256)) [community] |
| On-TV renewer calling LG directly (Clean Your TV) | Beta; renewal on unrooted TVs "remains unverified" ([docs](https://github.com/Razdva122/clean-your-tv-lg-webos/blob/676869aa4cf75be33fc8aa72e458812fa1f7d2c7/docs/DEVELOPER-MODE-BETA.md#L5-L21)) [community] |
| Auto Dev Token Refresh | Sends the token to a third-party server ([listing](https://github.com/webosbrew/apps-repo/blob/main/packages/com.pirate.refresh.yml)); explicit consent only |
| Dev Manager's renewal script | Needs an always-on host ([PR #436](https://github.com/webosbrew/dev-manager-desktop/pull/436)) |
| "Dev Mode Forever" | Unreviewed; reboots the TV and toggles Developer Mode. Not used |

### 4.2 Homebrew Channel

An on-TV app installer. Since v0.7.2 it "Should now work on Dev Mode"; v0.8.0 (24 Nov 2026) added only root-side features ([releases](https://github.com/webosbrew/webos-homebrew-channel/releases)) [community]. Without root it only installs packages from repositories; its privileged service and update blocking need root. Its apps are still Developer Mode apps and vanish with the mode. Non-root use on 33.31.75 is undocumented, and webosbrew's Home Chooser needs root ([manifest](https://github.com/webosbrew/apps-repo/blob/main/packages/org.webosbrew.homechooser.yml)). It may later serve as a computer-free update channel; it is not part of the first test.

### 4.3 A Home helper

No LG API or setting lets an app replace Home, and the Home key never reaches an app ([LG: Magic Remote](https://webostv.developer.lge.com/develop/guides/magic-remote)) [LG].

The only rootless route is a Developer Mode **native** helper. It exclusively grabs the Magic Remote's Linux input device, swallows Home, passes every other event through and launches the chosen launcher ([relay code](https://github.com/Razdva122/clean-your-tv-lg-webos/blob/676869aa4cf75be33fc8aa72e458812fa1f7d2c7/native/prototype/relay.c#L322-L367)) [community]. An SSAP pairing shows it which app is in front, so it can return to the launcher when an app exits. [Home Helper](https://github.com/TheoGal/lg-homehelper), a fork of Clean Your TV's helper, has a launcher API: the launcher names itself as the target and receives a normal `webOSRelaunch`. Foyer will use it rather than ship a second relay, which would fight the first over the same key [inference].

What is known [community]:

- **Closest evidence: a 75NANO80TSA on 33.31.75.** Home, arrows, OK, volume, pointer and the triple-Home escape worked. Twice, the helper stopped after standby and Home opened LG Home. The fix was never retested; cold boot was never tried ([issue #155](https://github.com/Razdva122/clean-your-tv-lg-webos/issues/155)). A 2025 NANO80 on 33.31.80 routed Home; cold boot untested.
- **Home Helper itself** was tested only by its author, on a webOS 26 OLED.
- **Behaviour.** It starts 30–45 s after a full boot and stays resident through Quick Start+ standby. IR remotes cause a short LG Home flash. Without a network it cannot return to Foyer when another app exits.
- **Open issues in Clean Your TV:** Back from an app lands on LG Home ([#1034](https://github.com/Razdva122/clean-your-tv-lg-webos/issues/1034)); media keeps playing after Home ([#1033](https://github.com/Razdva122/clean-your-tv-lg-webos/issues/1033)); one model stopped opening at power-on ([#1078](https://github.com/Razdva122/clean-your-tv-lg-webos/issues/1078)).
- **Rules.** Never run two helpers. Three quick Home presses always escape.

Every rootless helper depends on the sandbox being allowed to open `/dev/input`. LG has never said whether that is intended.

### 4.4 LG Content Store

Not realistic now. Foyer is a prototype, and a Home-intercepting helper is very unlikely to pass review [inference; LG has said nothing]. Store apps need ACG declarations from webOS 27 [LG]. It stays a long-term option for a reduced Foyer without the helper.

### 4.5 What Foyer will try first

1. **The TV's own web browser** with the public preview. Nothing is installed.
2. **Developer Mode with the Foyer IPK alone.** Home stays LG's; Foyer is pinned in LG's app row or on a Quick Access key.
3. **Home Helper**, only after step 2 passes.

Step 2 uses a mechanism LG documents, leaves nothing resident and is removed from the app list. The helper adds a native process that grabs the remote and has a known standby failure on the closest model.

**Status, 13 December 2026:** step 2 is done; the repository builds the IPK ([install.md](install.md)). Step 3 waits until the standalone app has proved stable and the owner approves it separately.

## 5. Gaming and the PS5

**There is no official PlayStation API** for trophies, playtime, presence, friends or library (December 2026). Sony shares presence only with partners such as [Discord](https://discord.com/blog/playstation-discord-account-connection-linking-game-status). [PSNAWP](https://github.com/isFakeAccount/psnawp) describes itself as "an unofficial and reverse-engineered API wrapper" [community].

**Without any account (the default):**

- A **"Switch to PS5"** tile opens the PS5's HDMI input.
- SIMPLINK on the TV plus HDMI Device Link on the PS5 wake the console, with mixed reliability in third-party tests ([Kotaku](https://kotaku.com/sony-quietly-adds-hdmi-link-function-to-ps5-but-it-s-1846685537), [Tom's Guide](https://www.tomsguide.com/how-to/this-hidden-ps5-feature-could-change-how-you-use-your-console-heres-how-to-access-it)) [press]. No Sony article was found, hence "Switch", not "Turn on".
- ALLM turns on low latency by itself and locks picture settings ([LG help](https://www.lg.com/us/support/help-library/lg-tv-how-to-enable-allm-automatic-low-latency-mode-game-optimizer-and-game-dashboard-CT10000030-20154860259552)) [LG]. Foyer does nothing.
- PlayStation.Blog and PS Plus headlines come from official RSS ([feed](https://blog.playstation.com/tag/playstation-plus/feed/)). CORS headers are unconfirmed, so the service fetches them.
- Power On Screen "last input" starts the TV on the PS5 if that was the last input.

**What would need the owner's NPSSO token.** Trophies, playtime, recently played, friends, presence and library exist only through unofficial libraries such as [psn-api](https://github.com/achievements-app/psn-api). The NPSSO cookie works like a password for about two months ([Home Assistant](https://www.home-assistant.io/integrations/playstation_network/)) [community]. Sony's terms forbid bots and scripts and allow termination ([PlayStation ToS](https://www.playstation.com/en-us/legal/terms-of-service/)). psn-api targets Node 20 and is untested on Node 16 [inference]. Friends' activity is other people's data on a shared screen. **So Foyer does not do it by default**; any later integration would be opt-in, labelled unofficial, with friends off. Waking the PS5 over the network needs an always-on LAN helper ([playactor](https://github.com/dhleong/playactor)), which breaks the no-laptop rule.

**Sample stats, labelled.** Arena's hub is designed around trophy, playtime and friends cards. Without an API they can only hold **sample data**. So each card carries its own visible "Sample" label, names are obviously fictional, sample and real values never mix, and real data replaces samples when a source connects.

**Game Mode and latency safety.** No source measures any effect of a suspended web app or idle service on input lag, and RTINGS has not reviewed the 2024 NANO80. Game Mode, ALLM and HGIG run in the TV's input pipeline, which Foyer never touches: low risk, by inference. TV-build rules (the browser prototype does not yet implement them all):

1. When hidden, stop every timer and animation loop, pause media, release decoders, close sockets. **No network and no timers while another input or app is in front.**
2. On return, render from cache; LG may have killed the page.
3. The service answers the visible app only, then exits. No keep-alive; only the Home helper, if installed, stays resident.
4. Never write picture, sound or Game Mode settings; never call SSAP `setSystemSettings`.
5. Never draw over an HDMI input.
6. With the helper, Home during a game leaves the game for Foyer (a behaviour change). The helper relays TV-remote events only; the PS5 controller talks to the console [inference]. Its CPU cost is unmeasured.

## 6. Performance plan

**Unknowns.** No SoC, GPU or RAM figures, and no published frame or blur costs for webOS 25 on the α5 Gen7. Budget-TV signals [community]: launcher authors call the GPU "weak" ([CleanYourTV-WebOS](https://github.com/lasharor/cleanyourtv-WebOS/blob/0ad4256f8af42f72a7040b843574c98cf4167737/app/src/js/scenes.js#L1-L21)). Hearth on a 50UR8750PSA (33.31.75) "runs smoothly", but its rows "moved too fast" under the Magic Remote ([Hearth](https://github.com/rudra-avatar/Hearth/blob/main/docs/COMPATIBILITY.md)). A 55NANO786QA reports full TV resets when a rooted launcher starts apps, cause unknown ([#112](https://github.com/lasharor/cleanyourtv-WebOS/issues/112)).

**Budgets** (Foyer's targets, theoretical):

| Resource | Budget | Basis |
|---|---|---|
| App memory | ≤150 MB steady; never above 250 MB | LG's guidance plus a margin [LG, inference] |
| Decoded images | ≤100 MB at the worst moment, a crossfade of two backgrounds. One 1920×1080 image decodes to about 8 MB | Estimated by the [theme validator](theme-engine.md) |
| Image size | At most 1920×1080 | LG advises a low-resolution image "instead of resizing" a large one [LG] |
| Full-screen layers | The current and next background, plus a small pre-blurred plate | Only two backgrounds are ever decoded |
| Promoted layers | The focused tile and its neighbours | [inference] |
| Animation | `transform` and `opacity` only, 80–400 ms, motion set to full, gentle or off | Theme Engine bounds |
| Canvas | No full-screen loops. Effect canvases run at quarter resolution, ≤30 fps, and stop when hidden | Other launchers' practice [community] |
| Input | One focus move per frame, at most two queued ([Hush](https://github.com/subils/Hush/blob/81e8786c80c11b55b7d123b32c3a9f4883f46d4e/app/hush.js#L228-L240)); one tile per wheel notch | [community] |

**Why baked glass rather than live blur:**

- **Live blur repeats work.** `backdrop-filter` re-blurs whenever what lies beneath it changes. In Firefox it defeated picture caching, so every scroll re-rendered the page ([Mozilla bug tracker](https://bugzilla.mozilla.org/show_bug.cgi?id=1732817)).
- **Glass is costly on budget GPUs.** Luma, a rooted launcher with a native GPU renderer, timed an LG 49UN71006LB (**Mali-G31**): a full Settings redraw took 26.0 ms of GPU time, against 8.1 ms with glass skipped. Glass alone cost about **18 ms, more than a 60 Hz frame**, and frames missed vsync ([PR #364](https://github.com/ecklf/lg-luma/pull/364)) [community]. One TV, one diagnostic, not a CSS benchmark.
- **So is rebuilding panes.** APL Launcher kept its glass panes alive across focus steps. A step fell from **248 ms to 12–17 ms** in a 20× slowed preview, and from 83–100 ms to 2 ms on a Samsung M8 ([v1.3.12](https://github.com/Knikt/APL-Launcher/releases/tag/v1.3.12)) [community].

Foyer's default is a pre-blurred copy of the background aligned under each panel, with panels kept alive across focus moves. Live glass runs only if the owner turns it on, and themes cannot set `filter` or `backdrop-filter`. Foyer draws at 1920×1080, as LG specifies for web apps; on one rooted OLED a GPU effect took 7.2 ms at 1080p against 23.8 ms at 4K ([Crystal](https://github.com/xue9999/crystal-for-glasshouse/blob/e1d66e81ab75eb9793a26ea3d28626ba0abb8af5/C6H.md)) [community].

**Self-measured fallback (planned, not built).** Foyer times frames during focus moves, crossfades and Ambient. After sustained misses it steps down one level and remembers: glass live → baked → solid; motion full → gentle → off; video → still. Theme Studio shows each step and offers a reset. This follows OmarchyTV's stutter guard ([wploop.js](https://github.com/piermark/omarchytv/blob/556a9d9570a92b97f90be16c28d569f30bd42e4c/webos/app/wploop.js#L7-L25)) [community]. Thresholds will come from TV measurements; today the prototype makes only a static estimate.

**Every number on this page is theoretical until measured on the reference TV** with LG's [Resource Monitor](https://webostv.developer.lge.com/develop/tools/resource-monitor-introduction) or [Beanviser](https://webostv.developer.lge.com/develop/tools/beanviser-introduction) [LG]. Whether they work with Developer Mode apps on webOS 25 is not stated; the fallback is the web inspector plus Foyer's frame log.

## 7. Restoring LG Home and uninstalling

No path here modifies LG system files, and no report was found of a rootless Developer Mode app bricking a TV. One recoverable fault is reported: a startup error after a Developer Mode logout on a webOS 26 TV, cleared by restoring ([#949](https://github.com/Razdva122/clean-your-tv-lg-webos/issues/949)) [community].

**Browser preview.** Nothing is installed. Close the browser (optionally clear its history) and stop the server on the computer.

**Foyer (Developer Mode app)**
1. Delete Foyer from LG's app list, or from a computer with `ares-install --device <tv> --remove <Foyer app id>` or webOS Dev Manager.
2. Remove any Quick Access key assigned to Foyer.
3. Optional: turn Dev Mode Status off in the Developer Mode app; the TV reboots [LG]. Community guides say this removes every Developer Mode app (LG documents removal only on expiry). Then delete the Developer Mode app if wanted.

**Home helper**
1. Press Home three times quickly. LG Home opens; the pointer may lag for a few seconds.
2. In Home Helper's settings app, choose **Stop**. This also removes its boot task.
3. Delete both apps, `io.github.theogal.homehelper` and `io.github.theogal.homehelper.settings`. Uninstalling without stopping first does no harm ([Home Helper](https://github.com/TheoGal/lg-homehelper)) [community].
4. If changed, set All Settings > General > System > Additional Settings > Home Settings > Power On Screen back to "Home screen" [LG].
5. If Foyer was ever registered as a TV input (not the default), unregister it before uninstalling, or a phantom input remains ([Clean Your TV](https://github.com/Razdva122/clean-your-tv-lg-webos/blob/676869aa4cf75be33fc8aa72e458812fa1f7d2c7/docs/MAINTENANCE.md#L130-L144)) [community].
6. Revoke the pairing in the TV's connection settings (the exact webOS 25 menu is undocumented).
7. Restart fully: off at the wall for 30 s. Quick Start+ standby is not a restart, and Home can stay dead until one.
8. If anything persists, turn Developer Mode off and restart. Factory reset is the last resort.

## 8. TV test plan for the first approved session

Ordered from least to most invasive. Each phase needs the owner's approval; a failure stops the session there. Keep the TV online throughout (ten-reboot rule).

**Phase A: baseline, nothing installed**

| # | Probe | Measure | Pass | If it fails |
|---|---|---|---|---|
| 1 | Platform | TV Information; any 43.xx offer (do not install); Auto Update, Quick Start+, Power On Screen, SIMPLINK; PS5 port, HDMI Device Link | webOS 25 (10.3.x), 33.31.75 | On webOS 26: expect Chromium 132 / Node 20; helper evidence is weaker |
| 2 | Gaming baseline | Photograph Game Dashboard and picture mode on the PS5 input; play a familiar fast game for 10 min | Recorded | — |

**Phase B: the TV's web browser, nothing installed**

| # | Probe | Measure | Pass | If it fails |
|---|---|---|---|---|
| 3 | Open the preview | Serve the **public demo** build on the LAN for this probe only (the dev server binds to 127.0.0.1 on purpose; never a private pack); record `navigator.userAgent` | All themes render at 1920×1080, no errors | Record errors; continue only if the failure is browser-specific (the browser is not the app runtime) |
| 4 | Readability at 2–3 m | Smallest text; focus in each theme; Arabic | Owner reads all primary text and always sees focus | Raise type scale or focus contrast |
| 5 | Smoothness (indicative) | Focus moves, theme switch, Ambient | No visible stutter | Note it; phase C decides |

**Phase C: Developer Mode and the Foyer IPK**

| # | Probe | Measure | Pass | If it fails |
|---|---|---|---|---|
| 6 | Developer Mode | Owner installs it and signs in personally; record session time | Session shown (about 1000 h) | Stop; Developer Mode off |
| 7 | Install and launch | Install from a computer; cold start to first paint (3 runs); user agent | Launches every time; Back exits cleanly | Collect logs; uninstall |
| 8 | Remote | Arrows, OK, Back, pointer, wheel; which colour keys the MR24 has | Every screen works with five keys plus Back, and with the pointer | Fix before probe 9 |
| 9 | Memory | Resource Monitor or Beanviser: Home at rest; theme switch; 30 min Ambient; after YouTube | ≤150 MB at rest; peak <250 MB; no growth | Shrink images; no phase D |
| 10 | Frame time | Focus moves, crossfade, launch; baked, solid and live glass | Provisional: ~16.7 ms per frame on focus moves, none over 33 ms | Set fallback thresholds; default to solid if baked misses |
| 11 | Apps and inputs | Launch by ID; open `com.webos.app.hdmiN`; IDs vs ports; does the PS5 wake? | Right input opens | SSAP `switchInput` (probe 14) or LG's input picker |
| 12 | Hidden means idle | 10 min on the PS5 input; Foyer's timestamped log | Zero timers or requests while hidden | Blocker: fix first |
| 13 | Game Mode | Repeat probe 2 with Foyer installed | Dashboard and picture mode identical; no felt difference | Uninstall at once; report |
| 14 | Service and pairing (once written) | Pairing prompt; app list and icons; foreground app; inputs vs reality; a no-CORS feed; idle exit; PIN receiver closes after 10 min | Each works or is labelled honestly | Label it; revoke pairing |
| 15 | Renewal | Press EXTEND | Session time resets | Plan on reinstalling |
| 16 | Restore check 1 | Uninstall Foyer | Matches probes 1–2 | Developer Mode off; restart; report |

**Phase D: Home helper (after phase C, with fresh approval)**

| # | Probe | Measure | Pass | If it fails |
|---|---|---|---|---|
| 17 | Install and route | No other helper; approve pairing; target Foyer. Time Home → Foyer over 10 presses; LG Home flash?; other keys; triple-Home | Foyer every time; no lost keys; triple-Home restores LG Home | Triple-Home, Stop, uninstall |
| 18 | Standby | Quick Start+ on; 10 off/on cycles, incl. from the PS5 input and a streaming app | Home opens Foyer after every wake | Stop helper; report upstream; keep the pinned tile |
| 19 | Cold boot | Off at the wall for 30 s, twice | Routing returns (30–45 s expected); Developer Mode still on | Stop helper |
| 20 | Gaming with the helper | Repeat probe 13; Home in a game; power on to last input | Dashboard identical; no felt difference; TV lands on the PS5 | Stop and uninstall helper |
| 21 | Edge cases | Back out of an app; Home while media plays | Documented; nothing traps the owner | Document; decide |
| 22 | Restore check 2 | Full section 7 sequence | Matches baseline (Developer Mode app aside, if kept) | Developer Mode off, restart; factory reset last |

## 9. Open questions

- What silicon and RAM sit behind the α5 Gen7, and what are the real budgets?
- Do Resource Monitor and Beanviser work with Developer Mode apps on webOS 25?
- Will the reference TV get 43.xx, and will Developer Mode apps and the helper survive it?
- Does `com.webos.app.hdmiN` launch from an unrooted app on 33.31.75, match the ports, and wake the PS5?
- Does any helper survive standby and a cold boot on a 2024 NanoCell?
- What counts toward the reboot limit? Does any computer-free renewer work on 33.31.75?
- Does 33.31.75 close a page's own SSAP connection? Which menu revokes a pairing?
- Does the TV's browser share the app runtime's engine build?
- What does LG's developer agreement say about long-term personal use of Developer Mode?
