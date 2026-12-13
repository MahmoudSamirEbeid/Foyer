# Roadmap

In priority order, for the reference TV (LG 55NANO80T6A, webOS 25). There are no dates. Each item says what "done"
means; today's figures are in the [feature matrix](feature-matrix.md), and TV measurements use `tools/tv.mjs`
([development.md](development.md#measuring-on-a-tv)).

## Now

| # | Item | Done when |
|---|---|---|
| 1 | **Smoothness on the reference TV.** Today: 35–46 fps while moving focus, worst frames 100–150 ms. Turning every transition off gave 58–59 fps, so the remaining cost is in full-screen layers during transitions. | Moving focus on every Home screen and room runs at 55 fps or more, with no frame over 50 ms, with default glass and motion (`frames` with four presses, three runs each). |
| 2 | **Start-up under 2 s.** Today: first content at 2.76 s after install and 2.05 s after returning from another app. Because the TV closes Foyer when a large app opens, every return is a cold start. | First content and "Foyer ready" under 2.0 s on a cold start, median of three runs (`timing`). |
| 3 | **Owner hands-on findings.** The owner uses Foyer on the TV with the remote and the pointer, in English and Arabic, and tries HDMI switching (it may wake the PS5 over HDMI-CEC, so the owner does it). | Every finding is fixed or filed as an issue, and the pointer, Arabic and HDMI results are recorded in the feature matrix. |
| 4 | **Refine the four themes: Premiere, Arena, Mirage, Diwan.** Almanac's ideas (one sheet a day with Gregorian, Hijri and Coptic dates; day and night paper) go into Diwan and Today. Atelier's (a public-domain painting on a wall coloured from it, with a placard) become Ambient's Art source (Next). No new theme unless it adds something an existing theme cannot. | Each theme meets item 1 on the TV and passes the owner's readability check at 2–3 m in both languages, and the documentation describes four themes. |

## Next

| # | Item | Done when |
|---|---|---|
| 5 | **Real app list and icons through a one-time "Allow".** A small JS service inside the IPK pairs with the TV's remote-control interface (SSAP) after the owner presses Allow once, then reads the installed apps with their icons and the app in front. | On the reference TV, Home and Apps & Inputs show every installed app with the TV's own icon; declining the prompt leaves today's behaviour; the service exits when idle; revoking the pairing is documented. |
| 6 | **Ambient Art source.** Public-domain paintings (the demo pack already carries them) on a wall coloured from the painting, with a museum-style placard. | Ambient offers Art in every theme, credits each work, and stays within the memory budget on the TV. |
| 7 | **Settings backup by QR code on the TV.** | Settings > Backup on the TV shows a QR code a phone can use to keep the settings file, and importing it on the TV shows the same preview of changes as in the browser. |
| 8 | **Theme import on the TV.** A receiver in the JS service opens only when the owner chooses it, shows a QR code and a six-digit PIN, accepts at most 10 MB for 10 minutes, then closes. | A `theme.json` sent from a phone is checked with the same validator, explained in both languages and tried with the 30-second trial, on the reference TV. |

## Later

| # | Item | Done when |
|---|---|---|
| 9 | **Home-button helper.** Only after Foyer has run reliably as a standalone app in daily use, and only with the owner's explicit approval. It would use an existing helper rather than a second one. | The Home button opens Foyer after every wake from standby and after a cold boot, triple-Home always restores LG Home, and gaming is unchanged (probes 17–22 in [feasibility.md](feasibility.md#8-tv-test-plan-for-the-first-approved-session)). |
| 10 | **Signed theme index.** | Foyer's JS service verifies a signed index (rollback, freeze and revocation checks) before offering a theme from it, and the index lists at least one reviewed theme. |
| 11 | **webOS 26 retest.** The update to webOS 26 (Chromium 132, Node 20) cannot be undone, so it is the owner's choice. | Once the reference TV runs webOS 26, the measurements in the feature matrix are repeated and every difference is recorded. |

## Not on the roadmap

Rooting the TV, changing picture, sound or Game Mode settings, unofficial PlayStation APIs, and anything that keeps
working in the background while you watch or play.
