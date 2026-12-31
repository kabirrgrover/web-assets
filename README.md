# web-assets

Reusable web components and UI pieces I build once and drop into future projects. Each asset is self-contained: copy its folder, load the file, done. No build step, no dependencies. Every asset is a standard Web Component (or a tiny class), so it works in plain HTML, React, Next, Vue or Svelte.

## Assets

| Asset | What it is | Preview |
|---|---|---|
| [fids-board](assets/fids-board) | Dot-matrix departures board. Scramble-then-settle flip animation, synthesized flap sound, dots or pixels, any color. Ships with a world clock. | <img src="assets/fids-board/demo/screenshot.png" width="320"> |
| [flip-book](assets/flip-book) | 3D page-curl book. Any HTML element is a page; drag, click, keys or autoplay. Pure CSS 3D. | <img src="assets/flip-book/demo/screenshot.png" width="320"> |
| [storefront-street](assets/storefront-street) | Endless hand-drawn street of storefronts from JSON. Seven building types, tooltips, drag to browse, night mode. | <img src="assets/storefront-street/demo/screenshot.png" width="320"> |
| [hanging-badges](assets/hanging-badges) | Team ID badges on a rope. Spring-physics sway, holographic shimmer, flip to a profile back with a QR code. | <img src="assets/hanging-badges/demo/screenshot.png" width="320"> |
| [agent-timeline](assets/agent-timeline) | Live activity timeline for AI agents. Running bars, step tooltips, approve/reject popovers, handoff links. | <img src="assets/agent-timeline/demo/screenshot.png" width="320"> |
| [topic-cards](assets/topic-cards) | Agent chat where every conversation becomes a gradient card. Swipe to fan topics out over a blurred chat, open one, or see Working and Bookmarked in a grid. | <img src="assets/topic-cards/demo/screenshot.png" width="320"> |
| [redline](assets/redline) | Chat answer that visibly edits itself. CriticMarkup passes, margin notes, moving blocks, table cleanup. | <img src="assets/redline/demo/screenshot.png" width="320"> |
| [emoji-nav](assets/emoji-nav) | Quiet nav links that light up while a 3D emoji springs in beside them. Hover, focus or current page, any side, any colors. Pure CSS motion. | <img src="assets/emoji-nav/demo/screenshot.png" width="320"> |
| [catalog-tree](assets/catalog-tree) | Portfolio catalog as a branching tree. Category pills fan out into a scattered thumbnail field on spring-animated curves; hover to lift, click for a blurred-backdrop lightbox. | <img src="assets/catalog-tree/demo/screenshot.png" width="320"> |
| [rope-scroll](assets/rope-scroll) | Horizontal scroll scene where a rope draws itself as you scroll, a sloth hangs off it, and objects sharpen out of a blur. Authoring grid with click-to-copy coordinates. | <img src="assets/rope-scroll/demo/screenshot.png" width="320"> |
| [lantern-hero](assets/lantern-hero) | Paper lanterns strung over a lake at dusk, swaying on simulated ropes. Any element marked `data-glass` becomes liquid glass that bends the live scene behind it. | <img src="assets/lantern-hero/demo/screenshot.png" width="320"> |
| [moon-calendar](assets/moon-calendar) | Spiral-bound calendar where every day shows its real moon. Pages bend over the rings with constellations on the back, and a big textured moon time-lapses to the day you point at. | <img src="assets/moon-calendar/demo/screenshot.png" width="320"> |
| [second-source](assets/second-source) | Research card where the bar is how sure the agents are, not how far along. It drops and the line splits when sources disagree, and crossing one out changes the answer. | <img src="assets/second-source/demo/screenshot.png" width="320"> |
| [pocket-widgets](assets/pocket-widgets) | Six small cards that actually work: record player, boarding pass, daily rhythm, profile menu, design huddle and share sheet. | <img src="assets/pocket-widgets/demo/screenshot.png" width="320"> |
| [dot-progress](assets/dot-progress) | Status card for deploys, imports and agent runs. Waves of small dots fall into the step list and widen with real progress. Red and stalled on failure, with retry. | <img src="assets/dot-progress/demo/screenshot.png" width="320"> |
| [crew-panel](assets/crew-panel) | Small panel that pops out of a button and floats over your app. Agent pills with dot-matrix loaders, a card of subagents with progress rings, rows that unfold into choices. | <img src="assets/crew-panel/demo/screenshot.png" width="320"> |

## Skills

Instructions an AI tool can follow to make something new in a set style. Each folder has the skill, a finished example and a demo.

| Skill | What it is | Preview |
|---|---|---|
| [off-register](skills/off-register) | One-screen animated pages in a cut-paper, misaligned screen-print style. Picks colors from the subject, writes a line the picture acts out, and opens with a drawn-in intro. | <img src="skills/off-register/demo/screenshot.png" width="320"> |

Sites I pull ideas from live in [REFERENCES.md](REFERENCES.md).

## Using an asset

Every asset folder has the same layout:

```
assets/<name>/
  <name>.js     the reusable piece
  index.html    working demo
  README.md     API, options, examples
  demo/         video, GIF preview, screenshot
```

Run any demo by serving its folder (ES modules don't load from `file://`):

```bash
cd assets/fids-board && npx serve .
```

Or load straight from this repo via jsDelivr:

```html
<!-- most assets are plain scripts -->
<script src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/flip-book/flip-book.js"></script>

<!-- fids-board is an ES module -->
<script type="module" src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/fids-board/fids-board.js"></script>
```

For production, pin a commit instead of `@main` so updates here never change a live site.

## Adding a new asset

1. Make `assets/<name>/` following the layout above.
2. Record a short demo into `demo/` (`demo.mp4`, `preview.gif`, `screenshot.png`).
3. Add a row to the table above.

## License

MIT
