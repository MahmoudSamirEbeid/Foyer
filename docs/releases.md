# Versions and releases

## Version numbers

Foyer uses [Semantic Versioning](https://semver.org/). While the version starts with 0, any minor release (0.3 → 0.4) may change behaviour, the content-pack format or the theme format; patch releases (0.3.0 → 0.3.1) only fix things.

| Range | Meaning |
|---|---|
| `0.x.y-alpha.n` | Research prototype. Installs on a TV in Developer Mode; measured on one TV, not yet stable enough for daily use. |
| `0.x.y-beta.n` | Used daily on the reference TV for at least two weeks without a recovery event, with results in [feature-matrix.md](feature-matrix.md). |
| `0.x.y` | Tested on the reference TV (LG 55NANO80T6A, webOS 25) with measured memory and responsiveness. |
| `1.0.0` | Installable without a computer staying on, recovers safely from any theme, documented on more than one TV. |

The theme format has its own version (`foyer-theme/2`) and each package declares the Foyer versions it supports (`"engine": "^0.3"`).

## Releases

- Releases are tagged `vX.Y.Z` on `main` and published as GitHub releases with notes taken from [CHANGELOG.md](../CHANGELOG.md).
- A release attaches the built `dist/` folder as a zip. There is no TV package (IPK) until a beta has been tested on a TV.
- Every release must pass CI: unit tests, theme validation, the public-tree guard over the full history, the build, and the arrow-key reachability test.
- Release notes state plainly what was tested where: in a desktop browser, or on which TV and firmware.
