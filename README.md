# Quantum Frequency Records — QFMusic

Official website for Quantum Frequency Records: artists, music, videos, news and the label story.

Live site: https://quantumfrequencyrecords.github.io/QFMusic/

## How it works

Static site served by GitHub Pages. `index.html` is the landing page;
`site.html` is the hash-routed app (`#/home`, `#/artists`, `#/music`, …).

Content is data-first JSON under `data/`, indexed by `data/manifest.json` —
one record per artist, member, song, album, video, news story, show or
gallery item. Adding content = add a JSON record + a manifest entry.
Images ship as base64-wrapped SVG files under `assets/images/`.

The bottom music player (`js/player.js`) plays songs from the label's
YouTube channel, pinned across pages, with minimize/unpin controls.

## Updating

Edit the JSON/JS/CSS, bump the `?v=` cache version in `site.html`,
`index.html` and module imports, then push to `main`. GitHub Pages
deploys automatically; verify the live page after pushing.
