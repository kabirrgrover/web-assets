# lantern-hero

![lantern-hero demo](demo/preview.gif)

Full walkthrough: [demo/demo.mp4](demo/demo.mp4)

A hero background of paper lanterns strung over a lake at dusk, with live liquid glass. Lanterns hang on simulated ropes, sway in the wind, light up one by one and reflect in the water. Any element you mark `data-glass` becomes a pane that bends the moving scene behind it. No images, no dependencies: everything is generated in WebGL.

```
lantern-hero.js   the component (classic script)
index.html        demo: a landing page hero with glass dropdowns
demo/             walkthrough video, GIF preview, screenshot
```

## Use it

```html
<section class="hero" style="height: 100svh">
  <nav>...</nav>
  <h1>We'll leave the lights on.</h1>
  <button data-glass style="border-radius: 23px">Lights out</button>
</section>

<script src="lantern-hero.js"></script>
<script>
  const hero = LanternHero.create(document.querySelector('.hero'));
</script>
```

Or straight from this repo:

```html
<script src="https://cdn.jsdelivr.net/gh/kabirrgrover/web-assets@main/assets/lantern-hero/lantern-hero.js"></script>
```

The canvas goes behind your content. Give the hero a height, and don't give it a background of its own.

## Things to poke

- Move the pointer through the lanterns to push them.
- Click a lantern and it flares and throws embers.
- Click the water for a ripple. Click empty sky for a gust.

## Glass

Add `data-glass` to any element inside the hero. The pane follows the element's box and `border-radius`, fades in when the element is visible and out when it is hidden (`display: none` or `visibility: hidden`). Leave the element's own background empty or nearly transparent.

Give several elements the same name and they share one pane, which slides and resizes from one to the next. That is how the demo's dropdowns work:

```html
<ul class="menu" data-glass="menu">...</ul>
<ul class="menu" data-glass="menu">...</ul>
```

Up to 6 panes. Call `hero.refresh()` after adding or removing `data-glass`.

## Options

| Option | Default | Notes |
| --- | --- | --- |
| `colors` | red, amber, cream, rose | Paper colors, up to 4 hex values. |
| `sky` | `['#0b2233', '#1f5562', '#f0a068']` | Top, middle, horizon. |
| `hills`, `water` | `#0c2027`, `#0a2028` | Silhouettes and lake. Keep the water dark if copy sits on it. |
| `waterline` | `0.66` | Where the lake starts, as a fraction of the height. |
| `strings` | 6 strings | See below. |
| `clearTop` | `78` | World units at the top kept free of lanterns so a nav stays readable. |
| `wind` | `1` | `0` is still air. |
| `embers` | `1` | `0` turns off drifting embers. |
| `lit` | `true` | Start by lighting up, or start dark. |
| `glass` | see below | Look of the panes. |
| `seed` | `7` | Different number, different arrangement. |
| `maxDpr` | `2` | Lower it to render fewer pixels. |
| `manual` | `false` | No animation loop. Call `hero.step(seconds)` yourself. |

### `strings[]`

`{ from: [x, y], to: [x, y], sag, depth, size, gap }`

`from` and `to` are fractions of the hero, and can sit outside it. `sag` is a fraction of the height. `depth` runs from 0 (far) to 1 (near); under 0.5 is drawn soft and dim. `size` (lantern radius) and `gap` are in world units, where the hero is about 900 tall. List far strings first.

### `glass`

| Key | Default | Notes |
| --- | --- | --- |
| `bezel` | `26` | Width of the curved edge in px. |
| `thickness` | `78` | How far the edge throws the image. |
| `ior` | `1.5` | Index of refraction. |
| `dispersion` | `0.05` | Color fringing. |
| `frost` | `1.4` | Slight blur, helps text on top. |
| `tint` | `0.24` | Darkening, 0 to 1. |

## API

```js
const hero = LanternHero.create(el, options);
hero.setLit(false);   // put them out, or back on with true
hero.isLit();
hero.refresh();       // rescan [data-glass]
hero.step(1 / 60);    // advance by hand (with manual: true)
hero.destroy();
```

## React / Next

```jsx
'use client';
import { useEffect, useRef } from 'react';

export default function Hero({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const hero = window.LanternHero.create(ref.current);
    return () => hero.destroy();
  }, []);
  return <section ref={ref} style={{ height: '100svh' }}>{children}</section>;
}
```

Load `lantern-hero.js` once with a script tag or `next/script`.

## Accessibility and motion

- The canvas is hidden from screen readers. Your markup stays normal DOM.
- `prefers-reduced-motion` shows a still, fully lit scene. Glass still works, it just appears without a transition.
- The loop pauses when the hero is off screen.
- Without WebGL you get a gradient sky and `backdrop-filter` panes.

## Credit

The idea of a glass menu refracting a living scene comes from a [blossom hero](https://claude.ai/artifact/NkpmRTV68aMZjqFs44UdBP) for a brand called Runcycle. The code, art and copy here are original.
