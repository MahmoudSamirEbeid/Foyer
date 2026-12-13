# Theme Engine

A Foyer theme changes how the TV looks and moves: layout, type, colour, materials, focus and Ambient Mode. It never changes what the TV can do. Themes are data, so a theme from a stranger can make Foyer look bad but cannot run code, read your apps, call the network or lock you out.

This page describes the `foyer-theme/2` format and what checks it, signs it and recovers from it. Each section says whether the part is **implemented** (in this repository, with tests), **in the prototype** (works in the browser preview, not yet in a TV build) or **planned**.

## Rules that never bend

| Rule | Why | Status |
|---|---|---|
| No scripts, no author CSS, no HTML | CSS alone can leak data through selectors and `url()`; theme stores that allowed code have shipped malware | Implemented: the schema has no field that could carry code, and the validator also scans the raw text for code-like content |
| No remote references | A theme that fetches a URL can track or attack whoever views it | Implemented: assets are files inside the package, referenced as `asset:<id>`; links are allowed only as attribution text that Foyer never opens |
| Images are JPEG, PNG or WebP; fonts are WOFF2 | Fewer decoders means a smaller attack surface; SVG can carry script | Implemented: magic bytes, header dimensions and SHA-256 are checked before anything decodes |
| Text must be readable at 3 m | A theme can be ugly but not unusable | Implemented: WCAG contrast of at least 4.5:1 for text and 3:1 for focus |
| The owner can always get back | A broken theme must never trap anyone | Trial with automatic revert in the prototype; crash-loop revert and the Back-key escape are planned |

## Package

A package is a folder (or an uncompressed zip of one) with:

```
theme.json        the manifest, at most 64 KB
theme.sig         optional Ed25519 signature
assets/           images and fonts named in theme.json, each pinned by SHA-256
```

Nothing else is allowed. Symbolic links are refused. Limits: 8 MB per image, 2 MB per font, 32 MB per package, 3840×2160 per image.

## Manifest

The full contract is [schema/foyer-theme-2.schema.json](../schema/foyer-theme-2.schema.json) (JSON Schema 2020-12, closed with `unevaluatedProperties: false`). A minimal theme:

```json
{
  "format": "foyer-theme/2",
  "id": "org.example.courtyard",
  "version": "1.0.0",
  "engine": "^0.3",
  "name": { "en": "Courtyard", "ar": "الفناء" },
  "author": { "name": "Example author" },
  "license": "CC0-1.0",
  "preset": "grid",
  "tokens": { "color": { "background": "#14110f", "ink": "#f2ece4", "accent": "#c9a36b" } }
}
```

| Field | Meaning |
|---|---|
| `id` | Reverse-domain id. `foyer.*` is reserved for built-in themes. |
| `version`, `engine` | Semantic version of the theme and the Foyer versions it was written for (`^0.3`, `>=0.3 <1`). Foyer refuses a package written for another major line. |
| `name`, `description` | Required in English and Arabic. Plain text only: no markup, no URLs, no bidirectional override characters (the right-to-left mark stays allowed). |
| `license`, `assets[].license` | SPDX expressions. Non-commercial and no-derivatives licences are accepted only in the private channel and are never published. |
| `preset` | `premiere`, `arena`, `mirage`, `diwan`, `almanac`, `atelier` or `grid`. Built-in presets bring their own layout and focus grammar; `grid` takes a custom layout. |
| `layout` | Only with `grid`: a 12×8 (at most) grid of slots filled from a closed list of components. |
| `tokens` | Colours (hex only), radii, typefaces, glass, motion and focus style. |
| `background`, `ambient` | Where pictures come from: the focused artwork, photos by time of day, the theme's own images, or a plain colour; plus the Ambient clock position. |
| `fonts`, `assets` | Packaged fonts and images with hash, type, licence and attribution. |
| `budget` | The author's own memory budget, checked against Foyer's estimate. |

### Tokens instead of CSS

Foyer turns tokens into CSS custom properties through fixed templates. Properties that decide cost (`filter`, `backdrop-filter`, blend modes, transitions) are not tokens at all: the engine's material and motion settings own them, so a theme can choose "baked glass, gentle motion" but cannot invent an expensive effect.

| Token group | Values |
|---|---|
| `color` | `background`, `surface`, `ink`, `inkDim`, `accent`, `focus` as `#rrggbb` or `#rrggbbaa` |
| `radius` | `card` 0–48, `pill` 0–999 |
| `type` | Display, body and Arabic faces from the bundled set (Readex Pro, Bodoni Moda, Amiri, Saira, Aref Ruqaa, Alexandria, Markazi Text, Newsreader) or a packaged font; `scale` 0.9–1.3 |
| `glass` | `material`: `baked` (pre-blurred plate, cheap), `solid`, `live` (real blur, costly: used only if the owner turns it on); `veil` 0–0.9; `rim` |
| `motion` | `profile` `full` / `gentle` / `off`; `focusScale` 1–1.15; `durationMs` 80–400 |
| `focus` | `lift-sheen`, `ring-expand`, `magnify-puck`, `underline`, `frame-light`, `invert`, `outline` |

### Layout grammar

Slots are placed with `colStart`/`colEnd`/`rowStart`/`rowEnd` on a logical grid. Start and end are logical, so the same theme mirrors correctly in Arabic without any extra rules. Components: `clock`, `hero`, `app-row`, `app-grid`, `dock`, `app-list`, `input-row`, `weather`, `prayer`, `now-playing`, `headlines`, `calendar`, `spacer`.

Focus is never authored. Foyer derives it from geometry, and each focusable slot remembers its last item. The validator rejects a layout when slots overlap, leave the grid, or list no apps, or when a focusable slot cannot be reached with the arrow keys. See [examples/themes/courtyard](../examples/themes/courtyard/theme.json).

## Validation

`npm run validate:themes` or `node tools/validate-theme.mjs [--channel builtin|public|private] <folder>`. Implemented in [engine/](../engine/), with no dependencies, so the same code can run in the browser, in CI and in the TV's Node 16 service.

| Layer | Checks |
|---|---|
| Raw text | Size; nothing that looks like script, `url(`, `@import` or `expression(` |
| Schema | Every field typed and bounded; unknown fields refused |
| Identity | Reserved ids; engine range against the running Foyer version |
| Text | Markup, URLs and bidirectional overrides; warning when the Arabic name has no Arabic letters |
| Licences | Restricted licences refused outside the private channel |
| References | Every `asset:` exists and is the right kind; unused assets warned |
| Colour | Text 4.5:1, secondary text 3:1 (warning below 4.5:1), focus 3:1 |
| Layout | Bounds, overlaps, an app slot, arrow-key reachability |
| Files | Only allowed paths; listed, hashed, sniffed and size-checked; no SVG or GIF |
| Memory | Decoded size of the worst moment (a crossfade: the two largest images), against 100 MB and the theme's own budget |

Memory figures are **theoretical**. They will be calibrated once Foyer runs on a TV with LG's Resource Monitor; LG staff recommend apps stay below about 250 MB in total.

## Signing and distribution

Implemented in [engine/signing-node.js](../engine/signing-node.js) and [tools/theme-sign.mjs](../tools/theme-sign.mjs), with tests. Verification runs in Node, not in the page, because the browser engine of webOS 25 (Chromium 120) has no WebCrypto Ed25519.

- **Package signatures** cover a statement `{kind, id, version, digest}`, where the digest is the SHA-256 of the canonical `theme.json` (sorted keys). The manifest pins every asset's hash, so the signature covers the assets too.
- **The index** (`foyer-index/1`) lists packages by digest and carries a serial that only grows, a 30-day expiry, the signing keys, a slot for the next key, and revocations (`hard` removes and reverts, `soft` warns). This defends against rollback, freeze and mix-and-match attacks.
- **Channels** (planned): built-in (always offline), stable (reviewed and signed), beta, and sideloaded (hash-pinned, labelled unreviewed, trial forced). Updates are never automatic.
- **Phone-to-TV transfer** (planned): a receiver that opens only when the owner chooses "Receive from phone", shows a QR code and a six-digit PIN, accepts at most 10 MB from the local network for 10 minutes, and closes. Export is a QR code or a one-time download link.

## Trial, recovery and the escape hatch

| Safeguard | Status |
|---|---|
| 30-second trial with Keep / Go back now; focus starts on Go back now; automatic revert | In the prototype |
| `pendingTheme` flag: if Foyer restarts during a trial, or reloads twice within 60 s after a theme change, it returns to the built-in default | Planned for the TV build |
| Host-owned escape: five quick presses of Back always restore the built-in look | Planned |
| Trust surfaces (trial bar, PIN entry, install confirmation) use fixed host styling a theme cannot change | In the prototype for the trial bar |
| Static cost estimate before applying: heavy themes force the trial | Estimate in the prototype; enforcement planned |

## Compatibility

- `foyer-theme/2` packages declare the Foyer versions they support. Within a major line (and within a minor line before 1.0), new optional fields may appear; old packages keep working because unknown values are never required.
- A future `foyer-theme/3` will ship with a converter; Foyer will keep reading `/2` for at least one major version after.
- The built-in themes are themselves `foyer-theme/2` packages in [themes/](../themes/) and pass the same validator.
