# Feature matrix

What Foyer does today, and how sure we are of it. Updated 13 December 2026 for Foyer 0.3.0-alpha.0.

| Status | Meaning |
|---|---|
| **Measured on TV** | Implemented and measured on the reference TV. Only results recorded with `tools/tv.mjs` or the webOS CLI count. |
| **Untested on TV** | Implemented and checked in desktop Chrome (unit or end-to-end tests) where a browser can show it; not yet tried or measured on a TV. |
| **Sample** | Simulated, or shown with sample data. The interface labels it. |
| **Experimental** | Code exists but is incomplete, not yet used by the interface, or not calibrated. |
| **Planned** | Not built yet. See the [roadmap](roadmap.md). |
| **Root only** | Not possible without rooting the TV. Foyer will not root anything. |

The reference TV is an LG 55NANO80T6A (2024 NanoCell) on webOS 25, firmware 33.31.75, with Chromium 120, running Foyer
as a Developer Mode app. The measured builds used Premiere with baked glass and full motion, and a private content pack
(see [artwork.md](artwork.md)) rather than the demo pack. One TV is not a compatibility claim: other models and firmware
are untested. The same statuses are shown inside Foyer as reality labels (`src/services/capabilities.js`).

## Home and rooms

| Feature | Status | Notes |
|---|---|---|
| Premiere Home: the featured title fills the wall, apps and games below | Measured on TV | Start-up, memory and frame rates under [Platform](#platform) were measured here |
| Moving focus on Home | Measured on TV | 35–46 fps while moving (target 55+), 60 fps idle; worst frame 100–150 ms. The hero and background follow focus 260 ms after the remote rests |
| Arena, Mirage and Diwan Home screens | Untested on TV | Every focusable element reachable in both languages (end-to-end test) |
| Rooms Watch, Play and Today, from the top bar | Untested on TV | |
| Red, green, yellow and blue keys open Watch, Play, Today and Ambient | Untested on TV | Key codes 403–406 |
| Back walks toward Home and never leaves Foyer | Untested on TV | Back arrives as key code 461 |
| App tiles open the app | Measured on TV | YouTube opened from Foyer's tile through `applicationManager/launch` |
| Apps the TV does not have are hidden | Measured on TV | Installed check per known app ID; five of the pack's apps were hidden on the reference TV |
| App Spotlight: what streams on the focused app in Egypt | Untested on TV | Data fixed when the content pack is built; the demo pack has none |

## Watch

| Feature | Status | Notes |
|---|---|---|
| The focused title as hero, rows of posters | Untested on TV | From the content pack |
| Title details: year, genres, runtime or seasons, rating, overview in English or Arabic | Untested on TV | TMDB data in your own pack; open-movie data in the demo pack |
| "Watch on" opens the streaming app | Untested on TV | Same launch call as app tiles (measured); opens the app's own home screen |
| Where to watch in Egypt, rent or buy | Untested on TV | TMDB watch providers (JustWatch data), fixed when your pack is built, not live |
| Open a title directly inside a streaming app | Planned | Not scheduled. Netflix's launch parameter is documented only by the community |
| Trailer in the YouTube app | Planned | Not scheduled |

## Play

| Feature | Status | Notes |
|---|---|---|
| Game hub: tiles over the game's own art, hero, about card, screenshots and gallery, library | Untested on TV | Art from the content pack |
| Play switches to the console's HDMI input | Untested on TV | Opens `com.webos.app.hdmiN` for the console's port; the TV reports `hdmi1`–`hdmi3` as installed. Not tried yet: opening the PS5's input may wake it over HDMI-CEC, so the owner will try it. Whether the console wakes depends on SIMPLINK and the console's settings, not on Foyer |
| Choose which input is the console, name inputs | Untested on TV | Settings > Apps & Inputs |
| Last played | Sample | Sample play history from the pack. Foyer cannot see which games you own or play |

Trophies, playtime and friends would need unofficial PlayStation APIs, the owner's sign-in cookie and a breach of Sony's
terms. Foyer does not do this ([feasibility.md](feasibility.md#5-gaming-and-the-ps5)).

## Today

| Feature | Status | Notes |
|---|---|---|
| Clock, Gregorian and Hijri dates | Untested on TV | Hijri from the web engine's calendar support |
| Weather now and for the next six hours | Untested on TV | Open-Meteo, called directly, credited; the last reading is kept and shown with its age when a request fails |
| All five prayer times, the next one marked | Untested on TV | Computed on the device for the chosen city, without network. Cairo checked against published times; 13 cities in Egypt, Saudi Arabia, the UAE, Qatar and Kuwait |
| Headlines, with a summary reader | Sample | The demo pack's headlines are labelled samples. Your own pack can carry real headlines fetched when it is built; live headlines on the TV need Foyer's JS service |
| Agenda | Sample | Labelled sample items |
| Calendar from a private ICS link | Planned | |
| Next match | Sample | Labelled sample fixtures |
| Up next: two to watch, one to play | Sample | From the pack's featured titles and sample play history |

## Ambient

| Feature | Status | Notes |
|---|---|---|
| Full-screen picture with the time, both dates and the next prayer | Untested on TV | After two idle minutes on Home, or from the blue key or Control Center |
| A source per theme | Untested on TV | Premiere: films; Arena: games; Diwan: its photographs; Mirage: photographs for the time of day. Left and right step with a crossfade |
| Stops when Foyer is hidden | Untested on TV | On the TV a large app closes Foyer anyway (measured) |
| Art source: public-domain paintings with a placard | Planned | The demo pack already carries CC0 and public-domain works; the interface does not show them yet |
| Replace LG's screensaver | Root only | Whether LG's screensaver covers Ambient while Foyer is open has not been observed yet |

## Control Center

| Feature | Status | Notes |
|---|---|---|
| Opens from the gear; Back closes it | Untested on TV | |
| Volume slider and mute | Measured on TV | The TV's own volume and mute, read when Control Center opens and set as the slider moves |
| Sound output, screen off | Sample | A message explains; both need the remote-control pairing |
| LG picture settings | Sample | A message only. Foyer never changes picture, sound or Game Mode settings |
| Inputs tile | Untested on TV | Opens the console's HDMI input, as in Play |
| Show only the picture | Untested on TV | Any key or click brings Foyer back |
| Interface sounds | Untested on TV | Synthesized with Web Audio, off by default; delay and volume on the TV untested |
| Ambient, Theme Studio and Settings | Untested on TV | |
| "Home opens LG Home" | Sample | Information only: Foyer never replaces Home, so the Home button always opens LG Home |

## Settings

| Feature | Status | Notes |
|---|---|---|
| A rail of pages; Back from a page returns to the rail | Untested on TV | |
| Apps & Inputs: order (move mode or pointer drop), show or hide, input names, the console | Untested on TV | Saved by Foyer; the TV's own input names do not change |
| Apps & Inputs from the TV's real input list | Experimental | The call works on the reference TV (with the owner's input names) and the adapter exists, but the page still lists the pack's inputs plus example HDMI 2 and 3 |
| Language & region: language, digits, city | Untested on TV | The city drives weather and prayer times; no GPS or IP lookup |
| Backup: export and import a settings file, with a preview of every change | Untested on TV | Uses the browser's download and file picker, which a TV app does not have |
| Backup on the TV by QR code | Planned | |
| Credits: data sources, artwork, fonts | Untested on TV | |
| About: version, content pack, reality-label legend | Untested on TV | Model and firmware are readable on the TV but not shown yet |

## Theme Studio and Theme Engine

| Feature | Status | Notes |
|---|---|---|
| Premiere, Arena, Mirage and Diwan as validated `foyer-theme/2` packages | Untested on TV | Validated in CI; Premiere is the measured theme |
| Baked glass (default) | Measured on TV | Every TV measurement used it |
| Solid glass | Untested on TV | |
| Live blur | Experimental | The costliest effect on a TV GPU; not measured |
| Motion full, gentle or off; reduced-motion preference respected | Untested on TV | Full motion was measured as part of Premiere |
| Type size for the seating distance (2, 2.5 or 3 m) | Untested on TV | |
| Cost estimate | Sample | Theoretical: decoded images at width × height × 4 bytes |
| Self-measured fallback | Experimental | Times frames for 3 s after a room or theme change; if more than 1 in 5 take over 33 ms it lowers glass, then motion, with Undo. Thresholds not calibrated on the TV |
| Theme export: the current look as a checked manifest | Untested on TV | A download, so browser only for now |
| Theme import with validation and a plain-language report in both languages | Untested on TV | Same validator as the command-line tools and CI; a file picker, so browser only for now |
| The example theme and the 30-second trial | Untested on TV | The example needs no file, so it should also work on a TV |
| Theme import on the TV (phone to TV) | Planned | |
| Recovery: a pending theme, or two starts within 60 s of a theme change, return to Premiere | Untested on TV | Tested in desktop Chrome |
| Five presses of Back restore Premiere | Measured on TV | Works while Foyer is in front; also opens Control Center |
| Custom grid layouts | Planned | The validator already checks them (bounds, overlaps, reachability); Foyer cannot draw them yet |
| Almanac and Atelier | Planned | Not separate themes: their ideas go into Diwan, Today and an Ambient Art source |
| Ed25519 signatures and a signed index with rollback, freeze and revocation checks | Experimental | Tools and tests in Node; the app does not verify signatures yet |
| A signed theme index for distribution | Planned | |

## Apps & Inputs

| Feature | Status | Notes |
|---|---|---|
| Open an installed app by its ID | Measured on TV | `applicationManager/launch`; the TV then closes Foyer for a large app |
| Check whether an app is installed, and hide it if not | Measured on TV | `applicationManager/getAppLoadStatus`, cached and checked again 2.5 s after start |
| Known app IDs per app, extendable by a pack | Untested on TV | IDs for some regional apps are unconfirmed |
| Read the TV's input list | Measured on TV | The call only; the interface does not use it yet |
| Switch HDMI inputs | Untested on TV | See Play |
| Every installed app with the TV's own icon | Planned | Refused to a Developer Mode app; needs a one-time "Allow" for LG's remote-control interface (SSAP) |
| Which app or input is in front | Planned | Refused to a Developer Mode app; also needs SSAP |
| Example inputs HDMI 2 and HDMI 3 | Sample | Shown hidden in Apps & Inputs until the real input list is used |

## Platform

| Feature | Status | Notes |
|---|---|---|
| Installs as a Developer Mode app, with no root and no system changes | Measured on TV | With a private pack: 32.7 MB staged and installed in 19 s over Wi-Fi (first build); 34.5 MB IPK (current build) |
| Start-up, memory and frame rate | Measured on TV | Below |
| Sleeps when hidden | Untested on TV | The TV closed Foyer when YouTube opened, so it used no CPU (measured). Behaviour while an HDMI input is in front is not measured |
| Relaunch returns to Home without a reload | Untested on TV | `webOSRelaunch` |
| Magic Remote pointer and wheel | Untested on TV | Works with a mouse in the browser |
| Weather fetched from the TV | Untested on TV | |
| Foyer's own JS service (feeds without CORS headers, SSAP, a phone receiver) | Planned | |
| Home button opens Foyer | Planned | Needs a Developer Mode helper; only after standalone stability and the owner's approval |
| webOS 26 | Planned | A retest once the TV is offered it |
| Permanent install without renewing Developer Mode | Root only | Developer Mode sessions expire (about 1000 hours) and expiry removes Foyer |
| Replace the screensaver, remap keys, control HDMI-CEC | Root only | |

Measured on the reference TV, 13 December 2026:

| What | Result |
|---|---|
| Cold start after install | first paint 1.88 s, first content 2.76 s, Foyer ready 2.76 s, load 3.34 s |
| Start after returning from YouTube (files cached) | first paint 1.46 s, first content 2.05 s, Foyer ready 2.01 s, load 2.29 s |
| Memory | 38 MB after start; 69 MB after browsing and returning (decoded images). The TV had about 170 MB free before Foyer started |
| Frame rate | 60 fps idle; 35–46 fps while moving focus (17–38 before the fixes in [architecture.md](architecture.md#performance-rules-learned-on-the-tv)) |
| Worst frame while moving | 100–150 ms (367 ms before the fixes); isolated outliers up to 630 ms |
| Experiments | Every transition off: 58–59 fps while moving. Hero and backdrop hidden: 51–54 fps |
| Opening YouTube from Foyer | Accepted; the TV closed Foyer, which was not running 30 s later |

Platform calls from a Developer Mode web app on the reference TV:

| Call | Result | Used by Foyer |
|---|---|---|
| `applicationManager/launch` | Allowed | Yes |
| `applicationManager/getAppLoadStatus` | Allowed: installed or not, without launching | Yes |
| `applicationManager/listLaunchPoints`, `listApps`, `getForegroundAppInfo`, `getAppInfo`, `getAppStatus` | Refused | No |
| `com.webos.service.eim/getAllInputStatus`, `getCurrentInput` | Allowed, with the owner's input names | Not yet |
| `com.webos.audio/getVolume`, `setVolume`, `setMuted` | Allowed | Yes (Control Center) |
| `tv.systemproperty/getSystemInfo`, `PalmSystem.deviceInfo` | Allowed | Not yet |
| `systemservice/time/getSystemTime` | Allowed | No |
| `tvpower/power/getPowerState`, `settingsservice/getSystemSettings` | Refused | No |
| `file://` reads of system app folders and input icons | Blocked | No |

Not yet measured on the TV: switching HDMI inputs, the pointer, Arabic layouts, long sessions, Ambient over time and
theme switching time.

## Accessibility and languages

| Feature | Status | Notes |
|---|---|---|
| Every interface string in English and Arabic | Untested on TV | A unit test fails on a missing half; native-speaker review is welcome |
| Right-to-left layouts | Untested on TV | Mirrored with logical properties; covered by the end-to-end test in Arabic. Arabic on the TV not yet measured |
| Arabic type set 10% larger; Arabic-Indic or Latin digits | Untested on TV | |
| Hijri date wherever the date is shown | Untested on TV | |
| Type scale for the seating distance | Untested on TV | Readability at 2–3 m is part of the owner's hands-on check |
| Every element reachable with the arrow keys | Untested on TV | End-to-end test over every theme, language, room, overlay and Settings page |
| Reduced motion | Untested on TV | The system preference starts Foyer at gentle motion; motion can be turned off |
| Reality labels on screen | Untested on TV | Settings > About, or the `I` key in the preview |
| Screen readers and LG Audio Guidance | Experimental | Dialog roles, labels and a polite live region for messages only; not tried with Audio Guidance |
