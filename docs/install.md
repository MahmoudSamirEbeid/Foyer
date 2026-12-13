# Installing Foyer on an LG TV

> Foyer is a research-stage project. It runs as an ordinary Developer Mode app: it does not replace LG Home,
> needs no root, and changes no system files. Removing it takes one command (below).

## What you need

- An LG webOS TV with **Developer Mode** turned on (LG's Developer Mode app, an LG developer account, and the TV
  and computer on the same network). See LG's guide: <https://webostv.developer.lge.com/develop/getting-started/developer-mode-app>.
- On the computer: Node.js 22 or later, and LG's webOS CLI: `npm install -g @webos-tools/cli`.
- The TV registered with the CLI: `ares-setup-device` (use the IP address and passphrase the Developer Mode app shows),
  then `ares-device -i -d <device>` should print the model and firmware.

## Build and install

```sh
npm ci
node tools/package-webos.mjs                 # builds dist/ and packages it with the demo pack
ares-install -d <device> .cache/webos/io.github.mahmoudsamirebeid.foyer_<version>_all.ipk
ares-launch  -d <device> io.github.mahmoudsamirebeid.foyer
```

Foyer then appears in the TV's app list. Open it with the remote like any app; press Home to leave it.

### Your own artwork (personal use)

The repository ships only freely licensed demo media. To use your own artwork, build a private content pack outside the
repository (see [artwork.md](artwork.md)) and package it in:

```sh
node tools/package-webos.mjs --pack ../my-foyer-pack
```

An IPK built with a private pack contains that artwork. It is written to `.cache/webos/` (ignored by Git); keep it to
yourself and never attach it to a release. Everything Foyer shows comes from inside the app, so the TV does not need
the computer once Foyer is installed. Weather is fetched directly from Open-Meteo.

## Updating

Run the same two commands again. `ares-install` replaces the installed version; Foyer's settings, kept in the app's own
storage, survive.

## Removing Foyer and getting LG Home back

Foyer never replaces LG Home, so the Home button always opens LG Home. To remove Foyer:

```sh
ares-install -d <device> --remove io.github.mahmoudsamirebeid.foyer
```

Or on the TV, open the app list, highlight Foyer and choose Delete.
When Developer Mode expires, the TV removes Foyer by itself. Nothing else on the TV changes.

## If something looks wrong

- **Five quick presses of Back** restore Foyer's default theme and settings and open the Control Center.
- If a theme you were trying out made Foyer hard to use, close Foyer (Home) and reopen it: a theme on trial never survives
  a restart.
- `node tools/tv.mjs <device> shot screen.png` captures what Foyer is drawing, and `node tools/tv.mjs <device> timing`
  prints its start-up timings, for bug reports. Both use the Developer Mode inspector and change nothing on the TV.

## Limits on webOS 25 (measured on a 2024 NanoCell, firmware 33.31.75)

| Works from a Developer Mode app | Refused |
|---|---|
| Opening installed apps by ID; checking whether an app ID is installed | The list of installed apps and their icons |
| The TV's input list with your input names (switching inputs as apps `com.webos.app.hdmiN` is implemented, not yet tried) | Which app is in front |
| Model, firmware and time zone; volume level | Picture and power settings |

Foyer therefore ships a list of known app IDs and hides apps the TV does not have. Showing every installed app with its own
icon needs a one-time "Allow" on the TV for LG's remote-control interface; that is planned (see [roadmap.md](roadmap.md)).
More detail: [feasibility.md](feasibility.md).
