# Contributing

Thank you for helping make Foyer better. It is a research-stage project with one maintainer, so small, focused contributions are the easiest to accept.

## Ways to help

- **Test on a TV.** The most valuable contribution right now is a careful report from a real LG TV: model, firmware, what you ran and what happened. Use the bug report form and choose "On an LG TV".
- **Design and themes.** Build a `foyer-theme/2` package (see [docs/theme-engine.md](docs/theme-engine.md)) and share it with the theme submission form.
- **Arabic.** Review Arabic text, typography and right-to-left layouts. Native-speaker review is always welcome.
- **Code.** Fix a bug or take an issue labelled `good first issue`.

## Setting up

You need Node.js 22 or later, Python 3.10 or later, and Google Chrome for the end-to-end tests.

```
npm ci
npm run dev            # serves the app at http://localhost:8770 with the demo pack
npm run check          # unit tests, theme validation, public-tree guard
npm run test:e2e       # arrow-key reachability in headless Chrome
npm run build          # bundles the TV build into dist/
```

See [docs/development.md](docs/development.md) for the code layout, content packs and the private artwork tools.

## Rules for every change

1. **Remote first.** Everything must work with the arrow keys, OK and Back, and with the Magic Remote pointer. Run `npm run test:e2e`.
2. **Both languages.** Every visible string needs English and Arabic, and layouts must mirror correctly.
3. **No unsupported claims.** Describe features as they are: works, simulated, untested on a TV, or not possible. Update [docs/feature-matrix.md](docs/feature-matrix.md) when that changes.
4. **No private material.** Never commit keys, `keys.env`, personal paths, or artwork you may not redistribute. Screenshots must use the demo pack. CI enforces this.
5. **Licence every asset.** New images or fonts need an entry in [LICENSES/assets.json](LICENSES/assets.json) with licence, author and source. Only public-domain, CC0, CC BY, CC BY-SA and OFL material is accepted.
6. **TV safety.** No change may touch picture, sound or Game Mode settings, run work in the background while another app or input is in front, or require root.

## Pull requests

Fill in the pull request checklist. Keep the history readable: one topic per pull request, with commit messages that say what changed and why. By contributing you agree that code you contribute is licensed under the [Apache License 2.0](LICENSE), documentation under CC BY 4.0, and original artwork or themes under CC BY 4.0 unless you state another open licence.
