# Vision

Foyer is a home screen for LG webOS televisions that feels designed rather than assembled: one that you would choose for how it looks and how calm it is to use, and that you can make your own without breaking anything.

## What Foyer is

- **A launcher first.** Your apps and inputs are always one press away. Everything else is there to make the moment before you pick something better, never to slow it down.
- **A design system for the living room.** Themes are complete visual languages (layout, typography, focus, materials, motion, Ambient Mode), not wallpapers over the same grid.
- **Bilingual by construction.** Arabic and English are equal. Layouts mirror correctly, Arabic type is sized for reading at three metres, and dates come with the Hijri calendar where it matters.
- **Honest.** Every feature says whether it works, is simulated, is untested on a TV or is not possible, and the interface can show those labels on screen.

## What Foyer is not

- Not a PlayStation, Steam or Apple TV look-alike. Gaming is one room among three, and one theme (Arena) leans into it for people who want that.
- Not a wallpaper pack or a generic grid of coloured tiles.
- Not a website pretending to be a TV: no scrolling pages, no hover-only controls, no tiny text, no browser chrome.
- Not a root tool. Foyer never modifies the TV's system, never touches picture or Game Mode settings, and stays idle while you play or watch.

## Product structure

A remote makes every extra top-level destination expensive, so Foyer keeps the structure shallow:

| Layer | Contents | Reached by |
|---|---|---|
| Home | Defined by the theme; apps and inputs always present | Start, or Back until you arrive |
| Three rooms | **Watch** (films and series, where to stream them), **Play** (your console and games), **Today** (time, weather, prayer times, headlines, agenda) | The room switcher in the top bar, or the red, green and yellow keys |
| States | **Ambient** (when idle, or the blue key), theme **trial** | Automatic, or from Theme Studio |
| Overlay | **Control Center**: inputs, theme, Ambient, language, Studio | The gear in the top bar |
| Settings | **Theme Studio**, **Apps & Inputs**, language, location, reality labels, credits | Control Center |

No room is more than two presses from Home. Back always walks towards Home and stops there.

This replaces an earlier, flatter proposal (Home, Cinema, Gaming, Information, Ambient, Control Center, Theme Studio and app management as equal destinations). Equal destinations would turn the top bar into a row of icons to scroll through; grouping them into rooms, states, an overlay and settings keeps every common action within two presses.

## Themes

| Theme | Direction | Signature |
|---|---|---|
| **Premiere** | Cinematic luxury | The next film fills the wall; Bodoni titles; light lifts the focused poster |
| **Arena** | Gaming | Square tiles over the game's own art, a PS5-style game hub, an expanding ring of focus |
| **Mirage** | Adaptive glass | Liquid glass over a living photograph, a floating dock that magnifies |
| **Diwan** | Arabic-first | A framed, quiet room: the time, the Hijri date, the next prayer, apps as a written list |


Two further directions were designed, Almanac (an Egyptian wall calendar) and Atelier (public-domain art on a wall coloured from the painting). Rather than adding themes, their best ideas are being folded into Diwan, the Today room and an Ambient "Art" source; see [roadmap.md](roadmap.md).

Quality over count: each theme must earn its place with a different layout, navigation behaviour, type, focus, material and motion. Community themes use the same [Theme Engine](theme-engine.md) and cannot run code.

## Principles

1. **The remote decides.** Every screen works with five keys and Back, and with the Magic Remote pointer. Focus is always visible from three metres.
2. **One effect, for a reason.** Glass where it separates layers, motion where it shows what changed, colour from the content. Nothing that costs memory without earning it.
3. **The TV comes first.** No background work while an input or app is in front. No change to picture, sound or Game Mode. Always a way back to LG's own home.
4. **Real content, honestly sourced.** The private build uses artwork its owner may use personally; the public repository ships only art anyone may redistribute.
5. **Measured, not assumed.** Performance numbers in this repository are theoretical until they are measured on a TV, and they say so.
