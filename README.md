# Foyer

A premium, customizable, next-generation smart TV launcher and theme ecosystem for LG webOS.

> **Research stage, not production-ready.** Foyer runs in a desktop browser and, as a Developer Mode app, on one LG TV so far ([On a TV](#on-a-tv)). Most features have been checked only in a browser. The [feature matrix](docs/feature-matrix.md) says what is measured on the TV, what is simulated and what is untested.

![Foyer's Premiere theme on Home: a film's art fills the screen, with its title, details and a row of featured films](docs/screenshots/home-premiere.jpg)

Foyer is a home screen for the TV in your living room: your apps and inputs one press away, wrapped in a visual language you choose. Each theme is a complete design (layout, typography, focus, materials, motion and Ambient Mode), not a wallpaper over the same grid. Arabic and English are equal citizens, with right-to-left layouts, Arabic type sized for three metres, and the Hijri calendar where it matters.

## Themes

| Arena (Play) | Mirage | Diwan (Arabic) |
|---|---|---|
| ![Arena: a game hub with large art](docs/screenshots/play-arena.jpg) | ![Mirage: glass over a Nile photograph with a dock](docs/screenshots/home-mirage.jpg) | ![Diwan in Arabic: time, Hijri date, apps as a list, prayer times](docs/screenshots/home-diwan-ar.jpg) |
| **Today** | **Watch (Arabic)** | |
| ![Today: weather, headlines, prayer times, up next](docs/screenshots/today.jpg) | ![Watch in Arabic: a film's art with its details](docs/screenshots/watch-ar.jpg) | |

Screenshots use only the openly licensed demo pack; credits in [docs/screenshots/CREDITS.md](docs/screenshots/CREDITS.md).

| | |
|---|---|
| **Premiere** | The screening room. Your next film fills the wall; everything else waits below it. |
| **Arena** | A game center: square tiles over the game's own art, a PS5-style game hub, activity underneath. |
| **Mirage** | Liquid glass over a living photograph, and a floating dock that magnifies as you move. |
| **Diwan** | Arabic first. A framed, quiet room: the time, the Hijri date, the next prayer, your apps as a written list. |

Two earlier theme ideas are not separate themes: Almanac's Egyptian wall calendar is being folded into Diwan and the Today room, and Atelier's public-domain paintings into an Art source for Ambient (see the [roadmap](docs/roadmap.md)).

Themes are data packages checked by the [Theme Engine](docs/theme-engine.md). A theme can change everything you see and nothing the TV does: no scripts, no remote files, readable contrast, reachable focus, a 30-second trial and a way back that a broken theme cannot block.

## What is in this repository

| | |
|---|---|
| `app/` | The TV experience (`index.html`) and the desktop preview with a theme switcher (`preview.html`) |
| `src/` | The launcher: focus engine, screens, overlays, services and the webOS platform adapter |
| `engine/` | Theme validation, contrast and header checks, signatures; no dependencies, runs in the browser and in Node |
| `schema/` | The `foyer-theme/2` JSON Schema |
| `themes/`, `examples/` | Built-in theme packages and an example custom layout |
| `demo/` | The public demo content: openly licensed photographs, paintings and open-movie art |
| `webos/` | The webOS app manifest and Foyer's launcher icons |
| `tools/` | Local server, build, webOS packaging, TV measurement, validators, signing, the public-tree guard and the artwork tools |
| `docs/` | Vision, architecture, feasibility, feature matrix, roadmap and more |

## Try it

You need Node.js 22+ and Python 3.10+.

```
git clone https://github.com/MahmoudSamirEbeid/Foyer.git
cd Foyer
npm ci
npm run dev
```

Open <http://localhost:8770/preview.html> for the preview with the theme switcher, or <http://localhost:8770/> for the full-screen TV experience. Use the arrow keys, Enter and Backspace (Back), or the mouse as a Magic Remote pointer.

The demo uses openly licensed content. To see your own films, games and app icons, build a private content pack on your computer: see [docs/artwork.md](docs/artwork.md). Private art never enters the repository.

## On a TV

Foyer now runs on one TV: an LG 55NANO80T6A (2024 NanoCell) on webOS 25 (firmware 33.31.75, Chromium 120), installed as an ordinary Developer Mode app. It needs no root, does not replace LG Home and changes no system settings; one command removes it. To try it on your own LG TV, follow the [installation guide](docs/install.md).

First measurements on that TV:

| | |
|---|---|
| Start to first content | About 2.0–2.8 s (2.05 s when returning from another app, 2.76 s on the first start after installing) |
| Frame rate | 60 fps at rest; 35–46 fps while moving focus, with occasional stalls. Being improved: the target is 55 fps or more |
| Memory | 38 MB after start, 69 MB after browsing |
| Apps | Opening apps by ID works; apps the TV does not have are hidden |

Not yet tried on the TV: switching HDMI inputs, the Magic Remote pointer, Arabic layouts and long sessions. Details are in the [feature matrix](docs/feature-matrix.md). One TV is not a compatibility claim: other models and firmware are untested.

Foyer will never require root, change picture or Game Mode settings, or keep working in the background while you watch or play. On the reference TV, opening a large app such as YouTube closes Foyer altogether. The longer-term paths and their risks (renewing Developer Mode, a helper for the Home button) are in [docs/feasibility.md](docs/feasibility.md).

## Documentation

- [Vision](docs/vision.md): what Foyer is, and is not
- [Feature matrix](docs/feature-matrix.md): measured on the TV, untested, simulated, experimental, planned
- [Installing on an LG TV](docs/install.md)
- [Architecture](docs/architecture.md) and [development](docs/development.md)
- [Theme Engine](docs/theme-engine.md)
- [Feasibility on LG webOS](docs/feasibility.md)
- [Artwork and content packs](docs/artwork.md)
- [Licensing](docs/licensing.md), [security](SECURITY.md), [releases](docs/releases.md)
- [Roadmap](docs/roadmap.md)

## Contributing

Reports from real LG TVs are the most valuable contribution right now. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

Code: [Apache License 2.0](LICENSE). Documentation in `docs/`: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (code snippets in it are Apache-2.0). Fonts: SIL Open Font License 1.1. Demo images: their own open licences, listed in [LICENSES/assets.json](LICENSES/assets.json). See [NOTICE](NOTICE) and [TRADEMARKS.md](TRADEMARKS.md).

Foyer is an independent project, not affiliated with LG Electronics or Sony Interactive Entertainment.

---

<div dir="rtl" lang="ar">

## فواييه (Foyer)

واجهة رئيسية فاخرة وقابلة للتخصيص لأجهزة تلفزيون LG بنظام webOS، بالعربية والإنجليزية على قدم المساواة.

**مشروع في مرحلة البحث، وليس منتجًا جاهزًا للاستخدام:** يعمل فواييه في متصفح الحاسوب، ويعمل الآن على تلفزيون LG واحد كتطبيق في وضع المطوّر (Developer Mode)، دون صلاحيات الجذر ودون أي تغيير في النظام. على ذلك التلفزيون يظهر المحتوى بعد نحو ٢ إلى ٢٫٨ ثانية من التشغيل، والحركة ٦٠ إطارًا في الثانية في السكون و٣٥ إلى ٤٦ إطارًا أثناء التنقل، والعمل جارٍ على تحسينها. معظم المزايا لم تُختبر إلا في المتصفح. كل ثيم تصميم كامل (التخطيط والخطوط والتركيز والمواد والحركة ووضع السكون)، والثيمات بيانات فقط لا تشغّل أي شيفرة، مع تجربة مدتها ٣٠ ثانية وطريق رجوع آمن دائمًا.

دليل التثبيت على تلفزيون LG (بالإنجليزية): [docs/install.md](docs/install.md)

</div>
