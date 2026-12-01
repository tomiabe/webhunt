# WebHunt

WebHunt is a curated directory for discovering products, tools, portfolios, and digital experiences made across Africa. Entries are selected for working well, feeling considered, and offering something worth exploring.

Live site: [webhunt.tomiabe.com](https://webhunt.tomiabe.com/)

## Getting started

Requirements: Node.js 20 or later and npm.

```sh
npm ci
npm run build
npm test
```

The build generates `site/data.json`, optimized images in `media-optimized/`, and `site/js/effects.js`. To preview the same assembled static site used by GitHub Pages:

```sh
mkdir -p /tmp/webhunt-preview
cp -r site/. /tmp/webhunt-preview/
cp -r media-optimized /tmp/webhunt-preview/media
rm -f /tmp/webhunt-preview/media/.map.json
python3 -m http.server 8000 --directory /tmp/webhunt-preview
```

Then open <http://localhost:8000>.

## Adding an entry

Create a JSON file in `content/entries/`. Use a stable unique filename and include the title, destination link, category, tags, date, short description, screenshot path, credit details, and review status. See an existing entry for the complete shape. Put original screenshots in `media/`; the build optimizes them and maps them into the static site.

`site/data.json`, `site/js/effects.js`, and `media-optimized/` are generated outputs. Edit the source entries and scripts instead of those outputs.

## Project layout

- `content/entries/` contains the directory records.
- `media/` contains original screenshots.
- `site/` contains the static app, styles, scripts, metadata, sitemap, and crawler rules.
- `scripts/` builds the entry data, optimizes screenshots, and bundles effects.
- `.github/workflows/deploy.yml` builds and deploys GitHub Pages on pushes to `main`.

## Checks

- `npm test` runs the directory data tests.
- `npm run build` prepares generated data, optimized media, and browser effects.
