# site-crew

![site-crew demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A tiny hard-hat crew that lives on your page. Buttons, cards and panels become platforms: the crew walks them, jumps gaps, climbs the sides, hammers, welds, sits on ledges and takes the occasional fall. A tower crane picks up real page elements and restacks them, and anyone standing on top goes along for the ride. Zero dependencies, no images, one canvas.

```
site-crew.js   the component (classic script)
index.html     demo: a landing page hero for a made-up construction app
demo/          walkthrough video, GIF preview, screenshot
```

## Use it

Mark what the crew can stand on:

```html
<section id="hero">
  <h1>Know what got built today</h1>
  <a class="btn" data-platform>Start a site</a>
  <form data-platform>...</form>
</section>

<script src="site-crew.js"></script>
<script>
  const crew = SiteCrew.create(document.getElementById('hero'));
</script>
```

Or straight from this repo:

```html
<script src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/site-crew/site-crew.js"></script>
```

That is enough for people. The bottom of the host is the ground.

### Add the crane

```html
<div data-crane data-mast=".95" style="position:absolute; inset:460px 5% 0 3%"></div>

<div class="column">                 <!-- 3 places tall, bottom one last -->
  <div data-slot></div>
  <div data-slot></div>
  <div data-slot><button data-lift>Block</button></div>
</div>
```

| Attribute | Notes |
| --- | --- |
| `data-platform` | Something to stand on. `data-inset="6"` lowers the walking line by 6px. |
| `data-crane` | An empty box. Its top edge is the jib and its width is the reach. `data-mast` (0 to 1) places the tower. |
| `data-slot` | A place a block can sit. Slots above each other form a column. |
| `data-lift` | A block. Put it inside a slot. |

The crane only takes blocks with nothing on top, and only sets them on the ground or on another block. Leave some slots empty or it has nowhere to go. Leave about two block heights between the tallest column and the jib.

Blocks move with CSS transforms, so your markup order never changes.

## Things to poke

- Pick someone up with the mouse, then drop or throw them. On touch, tap to make them hop.
- Click a block and the crane comes for it next.
- In the demo, log an entry and the whole crew cheers.

## Options

| Option | Default | Notes |
| --- | --- | --- |
| `count` | `14` | People on site. |
| `size` | `1` | `1` is about 38px tall. |
| `speed` | `1` | |
| `body`, `ink`, `vest` | white, navy, orange | |
| `hats` | yellow, yellow, orange, white | Cycled through the crew. Inspectors always get white. |
| `crane` | `#ffd21f` | |
| `craneRest` | `2.2` | Seconds between lifts. |
| `ground` | `0` | px between the ground line and the bottom of the host. |
| `grab` | `true` | Let people be picked up. |
| `seed` | `3` | |
| `maxDpr` | `2` | |
| `manual` | `false` | No animation loop. Call `crew.step(seconds)` yourself. |

## API

```js
crew.cheer();          // everybody celebrates
crew.lift(element);    // queue a block, returns false if it can't be moved
crew.refresh();        // re-read the page after you add, move or remove elements
crew.state();          // who is doing what, where
crew.destroy();
```

Resizing is handled for you.

## How it works

- Every person is a small state machine. At the end of a platform they weigh up what is in reach: step across, jump, drop, sit down or turn round.
- Bodies are drawn from ten joint angles, eased between poses, so any action blends into any other.
- Before a block comes down, anyone underneath runs for it. Slow ones get bounced on top.

## Accessibility and motion

- The canvas is hidden from screen readers and never blocks clicks, except when you grab someone.
- Blocks in the demo are real buttons.
- `prefers-reduced-motion` shows the crew and crane standing still.
- The loop pauses when the host is off screen.

## Credit

The idea of little people climbing over a page's own elements comes from [West Kite](https://westkite.com). The construction site, crane, code and art here are original.
