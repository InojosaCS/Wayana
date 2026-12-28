# The lightweight web edition

The [Spanish game](https://inojosacs.github.io/puerto-ordaz-play/) and [English game](https://inojosacs.github.io/puerto-ordaz-play/en/) share the same assets and saves. The [Spanish guide](https://inojosacs.github.io/puerto-ordaz-play/guia/) and [English guide](https://inojosacs.github.io/puerto-ordaz-play/en/guide/) are static HTML. Players can look up routes, missions and controls without starting WebGL. The game opens directly, and the map menu links back to the guide.

## Build and verify

With the normal checkout, Node, Python 3.10+ and WebP's `cwebp` on the path, use a fresh staging directory. Keep it separate from the source checkout.

```sh
npm ci
npm run check
stage=$(mktemp -d)
npm run build:web -- "$stage"
npm run test:web -- "$stage"
```

The portable `Puerto-Ordaz.html` retains the original assets and four recordings. The Pages repository receives the contents of the staging directory including `.nojekyll`. Use its existing project path. The [builder](../tools/web_build.py) defines the public URL, localized titles, canonical links, language alternates and structured data. The [guide](../tools/web_guide.py) defines routes. Each fragment opens a game state. Only the four actual pages belong in [sitemap.xml](https://inojosacs.github.io/puerto-ordaz-play/sitemap.xml).

The build checks a 2.7 MB transfer budget at gzip level 6 for the game without audio. Classic scripts stay in their original order and each file must be under 2 MB before compression. The [map encoder](../tools/web_map.py) packs coordinate differences into short integers. The [web test](../tests/web.cjs) decodes and compares the original rows, checks all four URLs and validates local links and radio loading. Real transfer sizes depend on content encoding and browser cache state.

The [service worker](../tools/web/sw.js) scopes its cache to this project, reads from the HTTP cache to avoid downloading the core again, and prefers online navigation for updates. Reloading offline depends on browser support, available storage and a successful first load. Music is opt-in on a new web visit. Existing radio settings take precedence. Sound files are requested only when used. For fully offline audio, use the portable file.

The font subset retains the original license. To regenerate with FontTools and Brotli installed, run

```sh
python3 -m fontTools.subset game/nunito.woff2 --flavor=woff2 --unicodes=U+0000-00FF,U+0100-017F,U+2000-206F,U+20AC,U+2212,U+2190-2199 --output-file=tools/web/nunito-latin.woff2
```

## Search visibility

Check the four live pages after publishing. The guide is available with JavaScript disabled. A verified owner can add the URL-prefix property `https://inojosacs.github.io/puerto-ordaz-play/` in [Search Console](https://search.google.com/search-console/), submit `sitemap.xml`, and use URL Inspection on the game and guide. Keep any Google verification file in subsequent deployments. The shared host controls the origin's robots.txt. [Google explains crawling and indexing](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) and the limits of a crawl request.
