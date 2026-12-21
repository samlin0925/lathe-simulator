# Third-party notices

The simulator itself is © 2026 Sam Lin, released under the [MIT License](LICENSE).
It includes the following third-party software and fonts. The files and their license texts are in
[`src/vendor/`](src/vendor), and `tools/build.py` embeds them in `index.html`, so the app loads nothing from other sites.

| Component | Version | License | Files |
|---|---|---|---|
| [three.js](https://threejs.org/) (core, `OrbitControls`, `RoundedBoxGeometry`, `RoomEnvironment`, `BufferGeometryUtils`) | 0.160.0 | MIT, © 2010-2024 three.js authors | [`three/`](src/vendor/three), [license](src/vendor/three/LICENSE) |
| [Noto Sans TC](https://fonts.google.com/noto/specimen/Noto+Sans+TC) and [Noto Sans SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC), modified: only the characters the app uses, weights 400–900 | — | SIL Open Font License 1.1, © 2014-2021 Adobe | [`fonts/`](src/vendor/fonts), [license](src/vendor/fonts/OFL-NotoSans.txt) |
| [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono) (Latin-1 files, unmodified) | 2.5.0 | SIL Open Font License 1.1, © 2017 IBM Corp. | [`fonts/`](src/vendor/fonts), [license](src/vendor/fonts/OFL-IBMPlexMono.txt) |

Build and test tools (not part of the app): [OpenCC](https://github.com/yichen0831/opencc-python)
(Apache 2.0), [Playwright](https://playwright.dev/python/) (Apache 2.0),
[Pillow](https://python-pillow.org/) (MIT-CMU), [fontTools](https://github.com/fonttools/fonttools) (MIT), [Brotli](https://github.com/google/brotli) (MIT) and [NumPy](https://numpy.org/) (BSD).
